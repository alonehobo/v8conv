/* A .cf/.cfe unpacked over the XML export it came to before (Node only): web/v8-pack-cli.js unpack --update-stage=<dir>,
 * what «Базы 1С» does after a load instead of the platform's export (basesvc.cpp, Runner::UpdateOwn).
 *
 * The whole file is converted and checked first, strictly: one note refuses it. Meanwhile each result is compared with the
 * file of the export, and only those that differ are written, into `stage` (a new folder of the same volume). Then the export
 * is touched: changed files replaced, those the configuration no longer has deleted, equal ones left with their time, so git
 * has nothing to read again. An update broken off midway leaves no ConfigDumpInfo.xml: the folder does not pass for a whole export.
 *
 * A big configuration is converted in threads, as tools/v8-cf-unpack.mjs does: the first reads the names of the whole
 * configuration, checks the index of versions and writes the root files, then each takes the next object. */
'use strict';
var fs = require('fs');
var os = require('os');
var path = require('path');
var crypto = require('crypto');
var wt = require('worker_threads');
var INFO = 'ConfigDumpInfo.xml', ROOT = 'Configuration.xml';
var THREADED_FROM = 32 * 1024 * 1024, WORKER_MEMORY = 4 * 1024 * 1024 * 1024, WORKERS = 6;

function incomplete(reason) { return Object.assign(new Error(reason), { code: 'OWN_UNPACK_INCOMPLETE' }); }

/* The files of an export the platform never writes: they stay (PreservedConfigExportEntry of epfunpack.cpp). */
function preservedEntry(name) { return /^\.git(?:attributes|ignore)?$|\.md$/i.test(name); }

function exportEntries(root) {
    var files = new Set();
    (function visit(dir, prefix) {
        fs.readdirSync(dir, { withFileTypes: true }).forEach(function (entry) {
            if (!prefix && preservedEntry(entry.name)) return;
            if (entry.isDirectory()) visit(path.join(dir, entry.name), prefix + entry.name + '/');
            else files.add(prefix + entry.name);
        });
    })(root, '');
    return files;
}

async function fileDigest(file) {
    var hash = crypto.createHash('sha256');
    for await (var chunk of fs.createReadStream(file)) hash.update(chunk);
    return hash.digest('hex');
}

/* fs.rmSync of this Node leaves paths in Cyrillic where they are and says nothing: one by one. */
function remove(item) {
    var stat = fs.lstatSync(item, { throwIfNoEntry: false });
    if (!stat) return;
    if (!stat.isDirectory()) { fs.unlinkSync(item); return; }
    fs.readdirSync(item).forEach(function (name) { remove(path.join(item, name)); });
    fs.rmdirSync(item);
}

/* name, data → true when the export has this very file */
function comparer(target) {
    var exportPath = require('./v8-unpack-reader.js').exportPath;
    return function (name, data) {
        var old;
        try { old = fs.readFileSync(exportPath(target, name)); }
        catch (e) { if (e.code === 'ENOENT' || e.code === 'ENOTDIR' || e.code === 'EISDIR') return false; throw e; }
        return old.equals(typeof data === 'string' ? Buffer.from(data) : data);
    };
}

/* The share of one thread: the names it converted, those that differ lie in the stage. */
async function share(data, onPrepared) {
    require('./v8-pack-cli.js');   // the converter's modules
    var reader = require('./v8-unpack-reader.js'), same = comparer(data.target), next = new Int32Array(data.counter);
    var names = [], large = [], folders = new Set();
    function save(name, bytes) {
        names.push(name);
        if (same(name, bytes)) return;
        var file = reader.exportPath(data.stage, name), dir = path.dirname(file);
        if (!folders.has(dir)) { fs.mkdirSync(dir, { recursive: true }); folders.add(dir); }
        fs.writeFileSync(file, bytes, { flag: 'wx' });
    }
    var result = await reader.unpack(data.file, data.format, {
        requireComplete: !data.allNotes, materializeSpreadsheetCharts: true,
        platformModuleLineEndings: true, platformLanguage: data.platformLanguage,
        onUnresolvedRoleRights: function () {}, platformExport: true,
        out: data.stage, onFile: save, onLargeFile: function (name, hash) { names.push(name); large.push([name, hash]); },
        claim: function () { return Promise.resolve(Atomics.add(next, 0, 1)); },
        noRoot: !data.root, prepared: data.prepared, formIndex: false, onPrepared: data.root ? onPrepared : null
    });
    Object.entries(result.files || {}).forEach(function (entry) { save(entry[0], entry[1]); });
    return { kind: result.kind, notes: result.notes, names: names, large: large };
}

function threaded(options, count) {
    var counter = new SharedArrayBuffer(4), workers = [];
    return new Promise(function (resolve, reject) {
        var left = count, names = [], large = [], stopped = false;
        function stop(error) {
            if (stopped) return;
            stopped = true;
            Promise.all(workers.map(function (w) { return w.terminate(); })).then(function () { reject(error); }, reject);
        }
        function start(data) {
            var done = false, worker = new wt.Worker(__filename, {
                execArgv: [],   // the heap goes through resourceLimits, process-wide flags a worker refuses
                resourceLimits: { maxOldGenerationSizeMb: WORKER_MEMORY / 1048576 },
                workerData: Object.assign({ v8ExportUpdate: true, counter: counter }, options, data, { allNotes: !!options.allNotes })
            });
            workers.push(worker);
            worker.on('message', function (m) {
                if (m.cmd === 'prepared') { for (var i = 1; i < count; i++) start({ prepared: m.prepared }); return; }
                if (m.cmd === 'failed') { stop(Object.assign(new Error(m.error), { code: m.code })); return; }
                if (options.allNotes) options.allNotes.push.apply(options.allNotes, m.notes);
                else if (m.notes.length) { stop(incomplete(m.notes[0])); return; }
                if (m.kind !== 'Configuration' && !options.allNotes) { stop(incomplete('Тип результата не совпадает с видом исходного файла.')); return; }
                done = true;
                for (var name of m.names) names.push(name);
                for (var item of m.large) large.push(item);
                if (!--left) resolve({ names: names, large: large });
            });
            worker.on('error', stop);
            worker.on('exit', function (code) { if (code || !done) stop(new Error('Поток распаковки завершился без результата (код ' + code + ')')); });
        }
        start({ root: true });
    });
}

async function convert(file, stage, target, opts) {
    var cf = /\.cf$/i.test(file);
    var count = opts.workers || (!cf || fs.statSync(file).size < THREADED_FROM ? 1
        : Math.max(1, Math.min(WORKERS, os.availableParallelism() - 1, Math.floor(os.freemem() / WORKER_MEMORY))));
    if (cf && count > 1) {
        fs.mkdirSync(stage);
        return threaded({ file: file, format: opts.format, stage: stage, target: target, platformLanguage: opts.platformLanguage, allNotes: opts.allNotes }, count);
    }
    var same = comparer(target), names = [], large = [], small = new Set();
    await require('./v8-pack-cli.js').unpackComplete(file, stage, {
        format: opts.format, parent: opts.parent, platformLanguage: opts.platformLanguage, platformExport: true,
        unchanged: function (name, data) { names.push(name); small.add(name); return same(name, data); },
        onFileDigest: function (name, hash) { if (!small.has(name)) { names.push(name); large.push([name, hash]); } }
    });
    return { names: names, large: large };
}

function apply(target, stage, changed, stale) {
    var exportPath = require('./v8-unpack-reader.js').exportPath;
    var info = exportPath(target, INFO), kept = changed.includes(INFO) ? null : fs.readFileSync(info);
    remove(info);
    stale.forEach(function (name) {
        if (name === INFO) return;
        remove(exportPath(target, name));
        // a folder of another case goes with its files, and the new one is made as the configuration names it
        for (var dir = path.dirname(name); dir !== '.'; dir = path.dirname(dir)) {
            var full = path.join(target, dir);
            if (fs.readdirSync(full).length) break;
            fs.rmdirSync(full);
        }
    });
    changed.forEach(function (name) {
        if (name === INFO) return;
        var to = exportPath(target, name);
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.renameSync(exportPath(stage, name), to);
    });
    if (kept) fs.writeFileSync(info, kept);
    else fs.renameSync(exportPath(stage, INFO), info);
}

/* → { files, changed, deleted }; opts: format, parent (a .cfe's configuration), platformLanguage, workers.
 * For the check against the platform (tools/own-unpack-parity.mjs): compare — the export stays, names of the files that
 * differ and of the extra ones come back, the former in the stage; allNotes — an array for every note instead of a refusal. */
async function updateExport(file, out, stageDir, opts) {
    opts = opts || {};
    if (!/\.cfe?$/i.test(file)) throw new Error('Обновление выгрузки — только для CF и CFE.');
    // Without its configuration an extension converts with no note but not as the platform exports it.
    if (/\.cfe$/i.test(file) && !opts.parent) throw incomplete('Для выгрузки расширения нужна его конфигурация.');
    var target = path.toNamespacedPath(path.resolve(out)), stage = path.toNamespacedPath(path.resolve(stageDir));
    if (fs.existsSync(stage)) throw new Error('Временный каталог уже есть: ' + stageDir);
    function stamp() { var s = fs.statSync(file, { bigint: true }); return [s.dev, s.ino, s.size, s.mtimeNs].join(':'); }
    var source = stamp();
    fs.mkdirSync(target, { recursive: true });
    try {
        var before = exportEntries(target), result = await convert(file, stage, target, opts);
        var exportPath = require('./v8-unpack-reader.js').exportPath, folded = new Set(), seen = new Set(result.names);
        result.names.forEach(function (name) {
            if (folded.has(name.toLowerCase())) throw incomplete('Повторный путь выгрузки ' + name + '.');
            folded.add(name.toLowerCase());
        });
        [ROOT, INFO].forEach(function (name) { if (!seen.has(name) && !opts.allNotes) throw incomplete('Отсутствует обязательный файл ' + name + '.'); });
        for (var [name, hash] of result.large) {
            var fresh = exportPath(stage, name), old = exportPath(target, name);
            if (before.has(name) && fs.statSync(old).size === fs.statSync(fresh).size && await fileDigest(old) === hash) fs.unlinkSync(fresh);
        }
        var staged = exportEntries(stage), stale = Array.from(before).filter(function (name) { return !seen.has(name); });
        // An equal file under a name of another case: it is made again as the configuration names it.
        for (name of seen) if (!staged.has(name) && !before.has(name)) {
            var copy = exportPath(stage, name);
            fs.mkdirSync(path.dirname(copy), { recursive: true });
            fs.copyFileSync(exportPath(target, name), copy);
            staged.add(name);
        }
        if (stamp() !== source) throw incomplete('Исходный файл изменился во время распаковки.');
        if (opts.compare) return { files: seen.size, changed: Array.from(staged), deleted: stale };
        if (staged.size || stale.length) apply(target, stage, Array.from(staged), stale);
        return { files: seen.size, changed: staged.size, deleted: stale.length };
    } finally {
        if (!opts.compare) remove(stage);
    }
}

module.exports = { updateExport: updateExport, remove: remove };

if (!wt.isMainThread && wt.workerData && wt.workerData.v8ExportUpdate) {
    share(wt.workerData, function (p) { wt.parentPort.postMessage({ cmd: 'prepared', prepared: p }); })
        .then(function (r) { wt.parentPort.postMessage(Object.assign({ cmd: 'done' }, r)); },
            function (e) { wt.parentPort.postMessage({ cmd: 'failed', code: e && e.code, error: e && e.message || String(e) }); });
}
