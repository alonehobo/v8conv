// Own unpacking of a .cf/.cfe in node (web/v8-cf-export.js): the files of an
// export by Designer/ibcmd, no platform needed.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import reader from '../web/v8-unpack-reader.js';

export const unpack = reader.unpack;
const usage = 'usage: node tools/v8-cf-unpack.mjs <file.cf|.cfe> <out dir> [--hashes=<json>] | --hash=<json> | --check=<reference dir> [--format=83|85|854] [--platform-language=ru|en] [--workers=N] [--normalized]';

const textDecoder = new TextDecoder();
export function normalized(data) {
    const s = typeof data === 'string' ? data : textDecoder.decode(data);
    return s.replace(/^﻿/, '').replaceAll('\r\n', '\n');
}
export function isText(file) { return /\.(xml|bsl|txt|html)$/i.test(file); }
/* a file's hash: text by its normalized lines, the rest by its bytes */
export function fileHash(file, data) { return crypto.createHash('sha256').update(isText(file) ? normalized(data) : data).digest('hex'); }

export async function hashExport(directory, normalize = false) {
    const hashes = new Map(), batch = [];
    const smallFileLimit = 1024 ** 2, batchSize = 16;

    async function fileDigest(name, file, size) {
        const digest = crypto.createHash('sha256');
        if (normalize && isText(name)) digest.update(normalized(await fs.promises.readFile(file)));
        else if (size <= smallFileLimit) digest.update(await fs.promises.readFile(file));
        else for await (const chunk of fs.createReadStream(file)) digest.update(chunk);
        return [name, digest.digest('hex')];
    }

    async function flush() {
        // A few small reads can overlap. Keep the large files sequential to
        // bound peak memory, including normalized text that is read whole.
        let largeFile = Promise.resolve();
        const settled = await Promise.allSettled(batch.splice(0).map(async ([name, file]) => {
            const { size } = await fs.promises.stat(file);
            if (size <= smallFileLimit) return fileDigest(name, file, size);
            const next = largeFile.then(() => fileDigest(name, file, size));
            largeFile = next.catch(() => {});
            return next;
        }));
        // Wait for every read before returning an error. The caller may remove
        // the export immediately, and open handles would prevent that on Windows.
        for (const item of settled) {
            if (item.status === 'rejected') throw item.reason;
            hashes.set(...item.value);
        }
    }

    async function visit(dir, prefix = '') {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const file = path.join(dir, entry.name), name = prefix + entry.name;
            if (entry.isDirectory()) await visit(file, name + '/');
            else if (entry.isFile()) {
                batch.push([name, file]);
                if (batch.length === batchSize) await flush();
            }
        }
    }
    await visit(directory);
    if (batch.length) await flush();
    return hashes;
}

export function compareExportHashes(reference, candidate) {
    const result = { referenceFiles: reference.size, equal: 0, missing: [], extra: [], changed: [] };
    for (const name of [...reference.keys()].sort()) {
        if (!candidate.has(name)) result.missing.push(name);
        else if (reference.get(name) === candidate.get(name)) result.equal++;
        else result.changed.push(name);
    }
    result.extra = [...candidate.keys()].filter(name => !reference.has(name)).sort();
    return result;
}

function hashWriter(normalize) {
    const hashes = new Map();
    let configurationName;
    return {
        save(name, data) {
            reader.exportPath('.', name);
            if (name === 'Configuration.xml') configurationName = /<Name>([^<]+)<\/Name>/.exec(normalized(data))?.[1];
            const bytes = normalize && typeof data === 'string' ? Buffer.from(data) : data;
            hashes.set(name, normalize ? fileHash(name, bytes) : crypto.createHash('sha256').update(bytes).digest('hex'));
        },
        onLargeFile(name, digest) { hashes.set(name, digest); },
        finish() { return { hashes, configurationName }; },
    };
}

/* the files of an export into a folder: tens of thousands of files in thousands of folders */
function folderWriter(out) {
    /* each folder is made once, below a parent already made; another thread may have made it meanwhile */
    out = path.resolve(out);
    const made = new Map();
    const folder = (dir) => {
        if (made.has(dir)) return made.get(dir);
        const parent = path.dirname(dir);
        if (parent === dir) return Promise.resolve();
        const ready = dir === out ? fs.promises.mkdir(dir, { recursive: true }) : folder(parent).then(async () => {
            try { await fs.promises.mkdir(dir); }
            catch (error) {
                if (error.code !== 'EEXIST' || !(await fs.promises.stat(dir)).isDirectory()) throw error;
            }
        });
        made.set(dir, ready);
        return ready;
    };
    /* Keep writes in flight while decoding, with backpressure when the disk falls behind. */
    const queue = [];
    const concurrentWrites = 16, pendingLimit = 64, byteLimit = 64 * 1024 ** 2;
    let running = 0, bytes = 0, failed = null, drained = null;
    // Each worker awaits the file callback before offering the next file.
    let resume = null;
    const saturated = () => queue.length >= pendingLimit || bytes >= byteLimit;
    const pump = () => {
        while (running < concurrentWrites && queue.length && !failed) {
            const [p, data, size] = queue.shift();
            running++;
            folder(path.dirname(p)).then(() => fs.promises.writeFile(p, data)).catch((e) => { failed ||= e; }).finally(() => {
                running--;
                bytes -= size;
                pump();
                if (resume && (failed || !saturated())) {
                    const release = resume;
                    resume = null;
                    release();
                }
                if (!running && (!queue.length || failed) && drained) drained();
            });
        }
    };
    return {
        save(name, data) {
            if (failed) throw failed;
            const p = reader.exportPath(out, name);
            const size = typeof data === 'string' ? data.length * 2 : data.byteLength;
            bytes += size;
            queue.push([p, data, size]);
            pump();
            if (saturated()) return new Promise((resolve) => { resume = resolve; });
        },
        async finish() {
            if (running || (queue.length && !failed)) await new Promise((resolve) => { drained = resolve; });
            if (failed) throw failed;
        },
    };
}

/* one thread's share: the first reads the names of the whole configuration, writes its own files and hands the names to the others;
 * each takes the next object from the shared counter */
async function exportShare({ file, fmt, out, platformLanguage, recordHashes, normalize, counter, root, prepared }, onPrepared) {
    const writer = out ? folderWriter(out) : null;
    const digests = !out || recordHashes ? hashWriter(normalize) : null;
    const save = (name, data) => {
        digests?.save(name, data);
        return writer?.save(name, data);
    };
    const next = counter && new Int32Array(counter);
    const res = await unpack(file, fmt, {
        out, onFile: save, onLargeFile: digests?.onLargeFile, materializeSpreadsheetCharts: true, platformLanguage,
        platformModuleLineEndings: true,
        ...(next && { claim: () => Promise.resolve(Atomics.add(next, 0, 1)),
            noRoot: !root, prepared, formIndex: false, onPrepared: root ? onPrepared : null }),
    });
    for (const [name, data] of Object.entries(res.files || {})) await save(name, data);
    await writer?.finish();
    return { written: res.written || Object.keys(res.files || {}).length, notes: res.notes, ...digests?.finish() };
}

/* the objects in threads: the forms and the rest of an object take most of the time, each object is its own */
function threaded(options, count) {
    const counter = new SharedArrayBuffer(4), workers = [];
    // A worker rejects process-wide flags such as --max-old-space-size; its heap limit goes through resourceLimits.
    const heap = process.execArgv.map(arg => /^--max-old-space-size=(\d+)$/.exec(arg)?.[1]).find(Boolean);
    const execArgv = process.execArgv.filter((arg, index, args) =>
        arg !== '--input-type' && !arg.startsWith('--input-type=') && args[index - 1] !== '--input-type' &&
        !arg.startsWith('--max-old-space-size'));
    const resourceLimits = heap ? { maxOldGenerationSizeMb: Number(heap) } : undefined;
    return new Promise((resolve, reject) => {
        let left = count, written = 0, notes = [], configurationName, stopped = false;
        const hashes = !options.out || options.recordHashes ? new Map() : null;
        const stop = (e) => { if (stopped) return; stopped = true; for (const w of workers) w.terminate(); reject(e); };
        const start = (data) => {
            const w = new Worker(fileURLToPath(import.meta.url), { execArgv, resourceLimits, workerData: { ...options, counter, ...data } });
            workers.push(w);
            let completed = false;
            w.on('message', (m) => {
                if (m.cmd === 'prepared') { for (let i = 1; i < count; i++) start({ prepared: m.prepared }); return; }
                if (m.cmd === 'failed') { stop(new Error(m.error)); return; }
                completed = true;
                written += m.written;
                /* the first thread's notes first: the configuration's own, then the objects' */
                notes = data.root ? m.notes.concat(notes) : notes.concat(m.notes);
                if (m.hashes) for (const [name, digest] of m.hashes) hashes.set(name, digest);
                if (m.configurationName) configurationName = m.configurationName;
                if (!--left) resolve({ written, notes, hashes, configurationName });
            });
            w.on('error', stop);
            w.on('exit', (code) => { if (code || !completed) stop(new Error('Поток распаковки завершился без результата (код ' + code + ')')); });
        };
        start({ root: true });
    });
}

export function requireEmptyExport(out) {
    if (out && fs.existsSync(out) && fs.readdirSync(out).length) {
        throw new Error('Каталог выгрузки не пуст: ' + out);
    }
}

export function exportConfiguration(file, { format: fmt, out, workers, platformLanguage, recordHashes = false, normalize = false } = {}) {
    requireEmptyExport(out);
    /* Small files finish before workers start. Allow 4 GB for each worker. */
    const auto = fs.statSync(file).size < 32 * 1024 * 1024 ? 1
        : Math.max(1, Math.min(4, os.availableParallelism() - 1, Math.floor(os.freemem() / (4 * 1024 ** 3))));
    const count = Math.max(1, Math.floor(Number(workers ?? auto)) || 1);
    const options = { file, fmt, out, platformLanguage, recordHashes, normalize };
    return count > 1 ? threaded(options, count) : exportShare(options);
}

if (!isMainThread && workerData?.counter) {
    exportShare(workerData, (p) => parentPort.postMessage({ cmd: 'prepared', prepared: p }))
        .then((r) => parentPort.postMessage({ cmd: 'done', ...r }), (e) => parentPort.postMessage({ cmd: 'failed', error: e?.stack || String(e) }));
} else if (process.argv[1] && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
    const args = process.argv.slice(2);
    const [file, out] = args.filter((a) => !a.startsWith('--'));
    const option = (name) => args.find((a) => a.startsWith('--' + name + '='))?.slice(name.length + 3);
    const hash = option('hash'), check = option('check'), hashes = option('hashes');
    const normalize = args.includes('--normalized');
    if (!file || [out, hash, check].filter(Boolean).length !== 1 || (hashes && !out)) {
        console.error(usage);
        process.exit(2);
    }
    if (hashes) {
        const relative = path.relative(out, hashes);
        if (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith('..' + path.sep)) {
            throw new Error('--hashes must be outside the export directory');
        }
    }
    const manifest = hash || hashes;
    if (manifest && fs.existsSync(manifest)) throw new Error('Hash output already exists');
    const res = await exportConfiguration(file, { out, recordHashes: Boolean(hashes),
        format: option('format'), workers: option('workers'), platformLanguage: option('platform-language'), normalize });
    if (manifest) {
        const files = Object.fromEntries([...res.hashes.keys()].sort().map(name => [name, res.hashes.get(name)]));
        fs.writeFileSync(manifest, JSON.stringify({ files, configurationName: res.configurationName, notes: res.notes }, null, 2) + '\n', { flag: 'wx' });
    }
    if (check) {
        const comparison = compareExportHashes(await hashExport(check, normalize), res.hashes);
        console.log(JSON.stringify({ ...comparison, notes: res.notes }, null, 2));
        if (comparison.missing.length || comparison.extra.length || comparison.changed.length) process.exitCode = 1;
    } else if (out) {
        console.log('files', res.written, 'notes', res.notes.length);
        for (const n of res.notes.slice(0, 30)) console.log('  ' + n);
    }
}
