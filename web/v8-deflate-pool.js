/* The streams of a configuration deflated in worker threads while the build goes on (Node only). web/v8-pack-cli.js
 * passes start() as opts.deflatePool to web/v8-cf-build.js: a compact build submits each stream's bytes and gets a
 * ticket, pack() takes the deflated bytes by it. The build stays synchronous, as in web/v8-template-pool.js: results come
 * through receiveMessageOnPort, the waits are Atomics.wait; the bytes in flight are bounded, so a big configuration
 * (КА: 136 thousand streams) is not held whole. The same zlib settings as deflateRawSync in the build: the same bytes. */
'use strict';
var wt = require('worker_threads');
var zlib = require('zlib');
var os = require('os');
/* shared Int32Array: a signal counter */
var SIGNAL = 0;
var IN_FLIGHT_LIMIT = 256 * 1024 * 1024, WAIT_LIMIT_MS = 120000;
var LEVEL = 6;

/* opts.workers: the number of threads (by default the cores but one, at most 8). */
function start(opts) {
    opts = opts || {};
    var cores = os.availableParallelism ? os.availableParallelism() : os.cpus().length;
    var count = Math.max(1, opts.workers || Math.min(8, cores - 1));
    var shared = new Int32Array(new SharedArrayBuffer(4));
    var ports = [], workers = [], results = new Map(), failure = null;
    var next = 0, inFlight = 0;
    for (var n = 0; n < count; n++) {
        var channel = new wt.MessageChannel();
        var worker = new wt.Worker(__filename, {
            workerData: { v8DeflatePool: true, shared: shared.buffer, port: channel.port2 },
            transferList: [channel.port2]
        });
        worker.unref();
        worker.on('error', function (error) { failure = failure || error; });
        workers.push(worker);
        ports.push(channel.port1);
    }
    function drain() {
        for (var p = 0; p < ports.length; p++) {
            for (var m; (m = wt.receiveMessageOnPort(ports[p]));) {
                inFlight -= m.message.size;
                results.set(m.message.i, m.message);
            }
        }
    }
    /* until done() or a failure; a worker signals each result */
    function waitFor(done) {
        var since = Date.now();
        for (;;) {
            var signal = Atomics.load(shared, SIGNAL);
            drain();
            if (done()) return;
            if (failure) throw failure;
            if (Date.now() - since > WAIT_LIMIT_MS) throw new Error('Поток сжатия не ответил за ' + WAIT_LIMIT_MS / 1000 + ' с');
            Atomics.wait(shared, SIGNAL, signal, 1000);
        }
    }
    return {
        workers: count,
        submit: function (bytes) {
            if (inFlight > IN_FLIGHT_LIMIT) waitFor(function () { return inFlight <= IN_FLIGHT_LIMIT; });
            /* the worker owns what it gets: a view into a larger buffer is copied, never sent whole */
            var own = bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength && !(bytes.buffer instanceof SharedArrayBuffer)
                ? bytes : new Uint8Array(bytes);
            var i = next++;
            inFlight += own.byteLength;
            ports[i % count].postMessage({ i: i, bytes: own }, [own.buffer]);
            return i;
        },
        take: function (ticket) {
            if (!results.has(ticket)) waitFor(function () { return results.has(ticket); });
            var message = results.get(ticket);
            results.delete(ticket);
            if (message.error) throw new Error('Сжатие потока: ' + message.error);
            return message.packed;
        },
        close: function () {
            ports.forEach(function (p) { p.close(); });
            workers.forEach(function (w) { w.terminate().catch(function () {}); });
            ports = []; workers = [];
            results.clear();
        }
    };
}

if (!wt.isMainThread && wt.workerData && wt.workerData.v8DeflatePool) {
    (function () {
        var shared = new Int32Array(wt.workerData.shared), port = wt.workerData.port;
        port.on('message', function (m) {
            var reply;
            try {
                var out = zlib.deflateRawSync(m.bytes, { level: LEVEL });
                /* a Buffer may share a pooled ArrayBuffer: send a copy of its own */
                var packed = new Uint8Array(out.byteLength);
                packed.set(out);
                reply = { i: m.i, size: m.bytes.byteLength, packed: packed };
                port.postMessage(reply, [packed.buffer]);
            } catch (error) {
                port.postMessage({ i: m.i, size: m.bytes.byteLength, error: String(error && error.message || error) });
            }
            Atomics.add(shared, SIGNAL, 1);
            Atomics.notify(shared, SIGNAL);
        });
    })();
}

module.exports = { start: start };
