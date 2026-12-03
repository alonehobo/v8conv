/* The spreadsheet templates of a pack built ahead in worker threads (Node only). web/v8-pack-cli.js passes start() as
 * opts.templatePool to web/v8-build.js (an external object) and web/v8-cf-build.js (a configuration); the build hands it
 * the jobs once its references are known and asks take(dir, name, notes) where it would build a template itself. A worker
 * runs the very code the build would (templatePoolJob, externalPoolJob) on the files it reads from the export folder,
 * and take gives its stream and pushes its notes in their place; undefined means "build it here": not a job, another
 * name, a job no worker has started yet (the caller takes it rather than wait), a worker that failed or did not answer.
 * The build stays synchronous: results come through receiveMessageOnPort, the waits are Atomics.wait. */
'use strict';
var wt = require('worker_threads');
var fs = require('fs');
var path = require('path');
var os = require('os');

/* shared Int32Array: the next job to claim, a signal counter, the kilobytes of results not taken yet, then a state per job */
var NEXT = 0, SIGNAL = 1, HELD = 2, STATES = 3;
var FREE = 0, WORKER = 1, DONE = 2, CALLER = 3;
var HELD_LIMIT_KB = 256 * 1024, WAIT_LIMIT_MS = 120000;
/* below this much template XML the workers' start (each loads the whole pack, ~0.3 s) costs more than they save */
var MIN_BYTES = 1024 * 1024;

function filesOf(dir, names, read) {
    var known = new Set(names);
    return new Proxy({}, {
        get: function (_, k) { return typeof k === 'string' && known.has(k) ? read(dir, k) : undefined; },
        has: function (_, k) { return known.has(k); },
        ownKeys: function () { return names; },
        getOwnPropertyDescriptor: function (_, k) {
            if (known.has(k)) return { enumerable: true, configurable: true, get: function () { return read(dir, k); } };
        },
        set: function () { throw new Error('the export tree is read-only'); }
    });
}
function kilobytes(stream) {
    if (stream == null) return 0;
    return Math.ceil((typeof stream === 'string' ? stream.length * 2 : stream.byteLength) / 1024);
}

/* `dir`: the export folder; `spec`: { mode: 'configuration' | 'external', jobs: [{ dir, name, files }], ... };
 * `opts`: minBytes, workers, callerBuilds (false: wait for a worker even on a job none has started; for tests).
 * null when the jobs are too few or too small to be worth workers. */
function start(dir, spec, opts) {
    opts = opts || {};
    var jobs = spec && spec.jobs || [];
    if (jobs.length < 2) return null;
    var bytes = 0;
    jobs.forEach(function (j) {
        try { bytes += fs.statSync(path.join(dir, j.dir + 'Ext/Template.xml')).size; } catch (e) { /* the build notes it */ }
    });
    if (bytes < (opts.minBytes != null ? opts.minBytes : MIN_BYTES)) return null;
    var count = Math.max(1, Math.min(jobs.length, opts.workers || Math.min(8, (os.availableParallelism ? os.availableParallelism() : os.cpus().length) - 1)));
    var shared = new Int32Array(new SharedArrayBuffer(4 * (STATES + jobs.length)));
    var index = new Map(), results = new Map(), ports = [], workers = [], stats = { worker: 0, here: 0, failed: 0, waitMs: 0 };
    jobs.forEach(function (j, i) { index.set(j.dir, i); });
    for (var n = 0; n < count; n++) {
        var channel = new wt.MessageChannel();
        var worker = new wt.Worker(__filename, {
            workerData: { v8TemplatePool: true, dir: dir, spec: spec, shared: shared.buffer, port: channel.port2 },
            transferList: [channel.port2]
        });
        worker.unref();
        worker.on('error', function () { /* its jobs stay unstarted or time out: the caller builds them */ });
        workers.push(worker);
        ports.push(channel.port1);
    }
    function drain() {
        for (var p = 0; p < ports.length; p++) {
            for (var m; (m = wt.receiveMessageOnPort(ports[p]));) results.set(m.message.i, m.message);
        }
    }
    function release(message) {
        Atomics.sub(shared, HELD, message.kb || 0);
        Atomics.add(shared, SIGNAL, 1);
        Atomics.notify(shared, SIGNAL);
    }
    return {
        workers: count,
        stats: stats,
        take: function (jobDir, name, notes) {
            var i = index.get(jobDir);
            if (i === undefined || jobs[i].name !== name) return undefined;
            index.delete(jobDir);
            if (opts.callerBuilds !== false && Atomics.compareExchange(shared, STATES + i, FREE, CALLER) === FREE) { stats.here++; return undefined; }
            var since = Date.now();
            for (;;) {
                drain();
                if (results.has(i)) break;
                var signal = Atomics.load(shared, SIGNAL);
                drain();
                if (results.has(i)) break;
                if (Date.now() - since > WAIT_LIMIT_MS) { stats.failed++; return undefined; }
                Atomics.wait(shared, SIGNAL, signal, 1000);
            }
            stats.waitMs += Date.now() - since;
            var message = results.get(i);
            results.delete(i);
            release(message);
            if (message.failed !== undefined) { stats.failed++; return undefined; }
            stats.worker++;
            message.notes.forEach(function (note) { notes.push(note); });
            return message.stream;
        },
        close: function () {
            if (process.env.V8PACK_POOL_STATS && workers.length) {
                process.stderr.write('template pool: ' + jobs.length + ' jobs, ' + count + ' workers; from workers ' + stats.worker +
                    ', built here ' + stats.here + ', failed ' + stats.failed + ', waited ' + stats.waitMs + ' ms\n');
            }
            Atomics.store(shared, NEXT, jobs.length);
            Atomics.add(shared, SIGNAL, 1);
            Atomics.notify(shared, SIGNAL);
            ports.forEach(function (p) { p.close(); });
            workers.forEach(function (w) { w.terminate().catch(function () {}); });
            ports = []; workers = [];
            results.clear();
        }
    };
}

if (!wt.isMainThread && wt.workerData && wt.workerData.v8TemplatePool) {
    (function () {
        var d = wt.workerData, shared = new Int32Array(d.shared), port = d.port, jobs = d.spec.jobs;
        var read = require('./v8-pack-cli.js').readExportFile;
        var run = d.spec.mode === 'configuration' ? require('./v8-cf-build.js')._.templatePoolJob : require('./v8-build.js')._.externalPoolJob;
        for (;;) {
            while (Atomics.load(shared, HELD) > HELD_LIMIT_KB && Atomics.load(shared, NEXT) < jobs.length) {
                Atomics.wait(shared, SIGNAL, Atomics.load(shared, SIGNAL), 1000);
            }
            var i = Atomics.add(shared, NEXT, 1);
            if (i >= jobs.length) break;
            if (Atomics.compareExchange(shared, STATES + i, FREE, WORKER) !== FREE) continue;
            var message, transfer = [];
            try {
                var r = run(d.spec, jobs[i], filesOf(d.dir, jobs[i].files, read));
                message = { i: i, stream: r.stream, notes: r.notes, kb: kilobytes(r.stream) };
                var s = r.stream;
                if (s instanceof Uint8Array && s.byteOffset === 0 && s.buffer.byteLength === s.byteLength && !(s.buffer instanceof SharedArrayBuffer)) transfer.push(s.buffer);
            } catch (e) {
                message = { i: i, failed: String(e && e.message || e), kb: 0 };
            }
            Atomics.add(shared, HELD, message.kb);
            port.postMessage(message, transfer);
            Atomics.store(shared, STATES + i, DONE);
            Atomics.add(shared, SIGNAL, 1);
            Atomics.notify(shared, SIGNAL);
        }
        port.close();
    })();
}

module.exports = { start: start };
