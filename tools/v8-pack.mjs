// Own packing and unpacking of 1C binaries, no platform needed: .cf, .cfe, .epf, .erf
// to the XML export of Designer/ibcmd and back.
//
//   node tools/v8-pack.mjs unpack <file.cf|.cfe|.epf|.erf> <out dir> [--format=83|85|854] [--parent=<file.cf>] [--like=designer]
//   node tools/v8-pack.mjs pack <export dir> <file.cf|.cfe|.epf|.erf> [--format=83|85|854] [--source=<original binary>] [--parent=<file.cf>]
//
// --format   the platform whose export is written or read (8.3.27: 83, 8.5.1: 85, 8.5.4: 854); by default the stored
//            version (unpack) or the version of the export's root file (pack: 2.21 → 85, 2.22 → 854)
// --parent   extension unpack and pack: resolve references to the parent configuration
// --context  metadata context for packing, as a path, a semicolon-separated list, or auto
// --like     designer: an external file's export as Designer writes it in an empty base (types and storages
//            of the configuration dropped); by default as ibcmd (their ids kept, a pack back keeps them)
// --platform-language  ru or en for automatically generated CF chart labels (default: the host locale)
// --source   pack: the original binary; streams the export did not change keep their bytes and versions
// --version-proof  capture hashes and detached data for an unchanged export;
//                  includes embedded spreadsheet objects and, for CFE, record layouts
// --require-property-roundtrip  reject CF or CFE XML properties the builder cannot preserve
// --ibcmd-projection  extension unpack: write the parent's projection into borrowed 2.22 forms as ibcmd does
//                     (a parent command sharing an own command's ID as an interceptor); by default the extension as it is
// --require-complete  fail on partial unpack or pack without leaving a partial result
// --hash=<json>   strict unpack to raw SHA-256 digests without writing XML; also supports --version-proof
// --hashes=<json> save raw SHA-256 digests during a strict unpack that also needs the XML files
// --notes    a file for every note (the console shows the first 40)
// Exit code: 0 everything carried over, 1 an error, 2 a bad call, 3 written with notes (part of the data is not carried over)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { DOMParser } from './pure-xml-dom.mjs';
import { inflateRaw } from './v8-container.mjs';
import { unpack as unpackConfigurationFile, requireEmptyExport, exportConfiguration } from './v8-cf-unpack.mjs';

const require = createRequire(import.meta.url);
globalThis.window = globalThis;
if (!globalThis.DOMParser) globalThis.DOMParser = DOMParser;
const { exportPath } = require('../web/v8-unpack-reader.js');
const X = require('../web/v8-export.js');
require('../web/v8-form-export.js');
require('../web/v8-cf-rules.js');
require('../web/v8-cf-export.js');
for (const script of ['xml-util', 'template-preview', 'template-markup', 'template-chart-schema', 'template-chart-export', 'template-export']) require(`../web/${script}.js`);

const kindOf = (file) => (path.extname(file).slice(1) || '').toLowerCase();

function walk(dir, base = dir, out = []) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p, base, out);
        else out.push(path.relative(base, p).split(path.sep).join('/'));
    }
    return out;
}
/* folders this process has made: an unpack writes files one by one, and a recursive mkdir per file is a tenth of its time;
 * a folder removed since (a caller cleared the output and unpacks again) is made anew when its file cannot be written */
const madeFolders = new Set();
function writeTree(out, files, onWritten) {
    let n = 0;
    // The names come from the binary: every one is checked to stay in the folder before the first is written.
    const list = Object.entries(files).map(([name, data]) => [name, data, exportPath(out, name)]);
    for (const [name, data, p] of list) {
        const folder = path.dirname(p);
        if (!madeFolders.has(folder)) {
            fs.mkdirSync(folder, { recursive: true });
            madeFolders.add(folder);
        }
        const bytes = typeof data === 'string' ? data : Buffer.from(data.buffer || data, data.byteOffset || 0, data.length);
        try {
            fs.writeFileSync(p, bytes);
        } catch (error) {
            if (error.code !== 'ENOENT') throw error;
            fs.mkdirSync(folder, { recursive: true });
            fs.writeFileSync(p, bytes);
        }
        if (onWritten) onWritten(name, bytes);
        n++;
    }
    return n;
}

async function prepareParent(file, format, { checkLayout, formNames } = {}) {
    let prepared;
    await unpackConfigurationFile(file, format, { checkLayout, formNames, only: () => false, noRoot: true,
        onPrepared: (p) => { prepared = p; } });
    return prepared;
}

export async function unpackFile(file, out, opts = {}) {
    requireEmptyExport(out);
    const kind = kindOf(file);
    const parentExport = opts.parent && fs.statSync(opts.parent).isDirectory();
    if (opts.requireComplete || opts.ibcmdProjection || parentExport || ((kind === 'epf' || kind === 'erf') && opts.versionProof !== undefined)) {
        const files = await require('../web/v8-pack-cli.js').unpackComplete(file, out, opts);
        return { files, notes: [] };
    }
    let parentPrepared;
    const prepare = opts.parent ? async (format, formNames) => parentPrepared ??= await prepareParent(opts.parent, format, { formNames }) : undefined;
    const proof = opts.versionProof === undefined ? null
        : require('../web/v8-pack-cli.js').createVersionProof(file, out, opts.versionProof);
    if (kind === 'epf' || kind === 'erf') {
        const res = await X.unpackExternal(new Uint8Array(fs.readFileSync(file)), { inflateRaw: (b, max) => inflateRaw(b, max), format: opts.format,
            like: opts.like, platformModuleLineEndings: true });
        return { files: writeTree(out, res.files), notes: res.notes };
    }
    if (kind !== 'cf' && kind !== 'cfe') throw new Error('Неизвестный вид файла: ' + file);
    /* without a parent or a version proof the objects go to worker threads with asynchronous writes: the same bytes,
     * УТ 11.6 in 40 s instead of 147 s (one thread spends 40 % of its time in writeFileSync and mkdirSync) */
    if (!opts.parent && !proof) {
        const res = await exportConfiguration(file, { format: opts.format, out, platformLanguage: opts.platformLanguage });
        return { files: res.written, notes: res.notes };
    }
    let written = 0;
    const res = await unpackConfigurationFile(file, opts.format, {
        ...proof?.options,
        materializeSpreadsheetCharts: true,
        platformModuleLineEndings: true,
        platformLanguage: opts.platformLanguage,
        out, withParent: !!opts.parent || undefined,
        prepareParent: prepare,
        onFile(name, data) { written += writeTree(out, { [name]: data }, proof?.record); },
    });
    written += writeTree(out, res.files || {}, proof?.record);
    if (proof) await proof.finish(res, { parent: opts.parent, prepareParent: prepare });
    return { files: res.written || written, notes: res.notes };
}

/* packing lives in web/ (embedded into BSLEdit, which runs it for its own assembly) */
export async function packDir(dir, file, opts = {}) {
    const verifyParent = opts.parent && !fs.statSync(opts.parent).isDirectory()
        ? (format) => prepareParent(opts.parent, format, { checkLayout: opts.requireComplete }) : undefined;
    return require('../web/v8-pack-cli.js').packDir(dir, file, { ...opts, prepareParent: verifyParent });
}

// Resolve existing ancestors too: an export or report may not exist yet.
function canonical(file) {
    const absolute = path.resolve(file);
    if (fs.lstatSync(absolute, { throwIfNoEntry: false })) return fs.realpathSync.native(absolute);
    const parent = path.dirname(absolute);
    if (parent === absolute) throw new Error('Path root is unavailable: ' + absolute);
    return path.join(canonical(parent), path.basename(absolute));
}

function validateNotes(file, protectedPaths) {
    const report = canonical(file);
    const reportStat = fs.statSync(report, { bigint: true, throwIfNoEntry: false });
    for (const candidate of protectedPaths.filter(Boolean)) {
        const protectedPath = canonical(candidate);
        const relative = path.relative(protectedPath, report);
        const existing = fs.statSync(protectedPath, { bigint: true, throwIfNoEntry: false });
        const sameFile = reportStat && existing && reportStat.dev === existing.dev && reportStat.ino === existing.ino;
        if (sameFile || !relative || (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith('..' + path.sep))) {
            throw new Error('--notes должен указывать на отдельный файл вне входных и выходных путей: ' + file);
        }
    }
}

if (process.argv[1] && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
    const args = process.argv.slice(2), pos = args.filter((a) => !a.startsWith('--'));
    const opt = (k) => { const a = args.find((x) => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : undefined; };
    const [cmd, from, to] = pos;
    const hashOnly = opt('hash'), recordHashes = opt('hashes');
    const usage = 'usage:\n  node tools/v8-pack.mjs unpack <file.cf|.cfe|.epf|.erf> <out dir>|--hash=<json> [--format=83|85|854] [--parent=<file.cf|export dir>] [--like=designer] [--platform-language=ru|en] [--version-proof=<json>] [--ibcmd-projection] [--require-complete [--hashes=<json>]]\n  node tools/v8-pack.mjs pack <export dir> <file.cf|.cfe|.epf|.erf> [--format=83|85|854] [--source=<original binary>] [--parent=<file.cf|export dir>] [--version-proof=<json>] [--require-complete] [--require-property-roundtrip]';
    if (!from || !['unpack', 'pack'].includes(cmd) || (hashOnly ? cmd !== 'unpack' || to || recordHashes : !to)) {
        console.error(usage);
        process.exit(2);
    }
    /* a big configuration (конфигурация А, КА: 100 thousand files and more) needs more than the default heap of 4 GB: the tool restarts itself
     * with a heap of up to 60 % of the machine's memory (at most 32 GB), unless a heap was given */
    const v8 = await import('node:v8'), os = await import('node:os');
    const want = Math.min(32768, Math.floor(os.totalmem() * 0.6 / 1048576));
    if (!process.env.V8PACK_HEAP && v8.getHeapStatistics().heap_size_limit < want * 1048576 * 0.9 && !process.execArgv.some((a) => /max-old-space-size/.test(a))) {
        const { spawnSync } = await import('node:child_process');
        const r = spawnSync(process.execPath, ['--max-old-space-size=' + want, ...process.execArgv, ...process.argv.slice(1)], { stdio: 'inherit', env: { ...process.env, V8PACK_HEAP: String(want) } });
        process.exit(r.status === null ? 1 : r.status);
    }
    const t0 = Date.now();
    const options = { format: opt('format'), parent: opt('parent'), like: opt('like'), versionProof: opt('version-proof'), platformLanguage: opt('platform-language'),
        requireComplete: Boolean(hashOnly) || args.includes('--require-complete'), requirePropertyRoundtrip: args.includes('--require-property-roundtrip'),
        ibcmdProjection: args.includes('--ibcmd-projection') };
    let notesFile;
    try {
        if (opt('notes')) {
            validateNotes(opt('notes'), [from, to, hashOnly, recordHashes, options.versionProof, options.parent, opt('source'),
                ...(opt('context') || '').split(';')]);
            notesFile = opt('notes');
        }
        const hashesFile = hashOnly || recordHashes;
        const hashes = hashesFile ? new Map() : null;
        if (hashes) {
            if (cmd !== 'unpack' || !options.requireComplete) throw new Error('--hashes requires unpack --require-complete');
            if (options.versionProof !== undefined) {
                const resolvedOutput = file => {
                    const resolved = path.resolve(file);
                    const real = path.join(fs.realpathSync.native(path.dirname(resolved)), path.basename(resolved));
                    return process.platform === 'win32' ? real.toLowerCase() : real;
                };
                if (resolvedOutput(hashesFile) === resolvedOutput(options.versionProof)) {
                    throw new Error('Снимок версий и хеши должны записываться в разные файлы.');
                }
            }
            if (to) {
                const rel = path.relative(to, hashesFile);
                if (!rel || (!path.isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + path.sep))) {
                    throw new Error('--hashes must be outside the export directory');
                }
            }
            if (fs.existsSync(hashesFile)) throw new Error('Hash output already exists');
            options.onFileDigest = (name, digest) => hashes.set(name, digest);
        }
        const res = cmd === 'unpack'
            ? await unpackFile(from, to, options)
            : await packDir(from, to, { ...options, source: opt('source'), context: opt('context') });
        if (hashes) fs.writeFileSync(hashesFile, JSON.stringify({ files: Object.fromEntries(hashes) }) + '\n', { flag: 'wx' });
        console.log(cmd === 'unpack' ? `files ${res.files}` : `bytes ${res.bytes} format ${res.format}`, `notes ${res.notes.length}`, `${((Date.now() - t0) / 1000).toFixed(1)} s`);
        const warnings = (res.queryWarnings ?? []).map(message => 'Предупреждение: ' + message);
        if (notesFile) fs.writeFileSync(notesFile, res.notes.concat(warnings).map((n) => n + '\n').join(''));
        for (const message of warnings) console.log(message);
        for (const n of res.notes.slice(0, 40)) console.log('  ' + n);
        if (res.notes.length > 40) console.log(`  … ещё ${res.notes.length - 40}`);
        // 3: the file is written, but not everything was carried over (docs/v8conv.md)
        if (res.notes.length) process.exitCode = 3;
    } catch (e) {
        console.error(typeof e?.code === 'string' && /^OWN_(?:PACK|UNPACK)_/.test(e.code) ? e.code + ': ' + e.message : e && e.stack || e);
        if (notesFile && Array.isArray(e?.notes)) fs.writeFileSync(notesFile, e.notes.join('\n') + '\n');
        process.exit(1);
    }
}
