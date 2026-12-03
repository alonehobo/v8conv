'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const { Readable, Transform, Writable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const C = require('./v8-container.js');
const X = require('./v8-export.js');
require('./v8-form-export.js');
require('./v8-cf-rules.js');
// Platform style item names: a style name kept in list settings that names no item is lost on load.
require('./xml-util.js');
const CF = require('./v8-cf-export.js');

function exportPath(directory, name) {
    const parts = name.split('/');
    if (parts.some(part => !part || part === '.' || part === '..' || /[\\:*?"<>|\x00-\x1f]|[. ]$/.test(part) ||
        /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(part))) {
        throw new Error('Недопустимый путь в выгрузке: ' + name);
    }
    return path.join(directory, ...parts);
}

function inflateRaw(bytes, maxOutputLength) {
    const result = zlib.inflateRawSync(bytes, { maxOutputLength, info: true });
    if (result.engine.bytesWritten !== bytes.length) throw new Error('Лишние байты после потока deflate');
    return result.buffer;
}

function readAt(fd, position, length) {
    const bytes = Buffer.allocUnsafe(length);
    for (let done = 0; done < length;) {
        const read = fs.readSync(fd, bytes, done, length - done, position + done);
        if (!read) throw new Error('Неполное чтение контейнера с позиции ' + position);
        done += read;
    }
    return bytes;
}

// Container validation needs random access. Only large embedded vendor files
// exceed this memory budget and need a temporary copy.
async function checkVendorStream(chain) {
    const maxMemory = 64 * 1024 ** 2, chunks = [];
    let size = 0, directory, file;
    try {
        const sink = new Writable({
            write(chunk, _, done) {
                size += chunk.length;
                if (size <= maxMemory) {
                    chunks.push(chunk);
                    done();
                    return;
                }
                (async () => {
                    if (!file) {
                        directory = await fs.promises.mkdtemp(path.join(fs.realpathSync(os.tmpdir()), 'v8-vendor-check-'));
                        file = await fs.promises.open(path.join(directory, 'vendor.cf'), 'wx+');
                        for (const part of chunks) await file.writeFile(part);
                        chunks.length = 0;
                    }
                    await file.writeFile(chunk);
                })().then(() => done(), done);
            },
        });
        await pipeline(...chain, sink);
        if (file) C.checkConfigurationContainer({ size, read: (position, length) => readAt(file.fd, position, length) });
        else {
            const bytes = Buffer.concat(chunks, size);
            C.checkConfigurationContainer({ size, read: (position, length) => bytes.subarray(position, position + length) });
        }
    } finally {
        try { await file?.close(); }
        finally {
            if (directory) {
                await fs.promises.rm(path.join(directory, 'vendor.cf'), { force: true });
                await fs.promises.rmdir(directory);
            }
        }
    }
}

async function unpack(file, format, opts) {
    const options = { ...opts };
    if (options.onFile && options.platformModuleLineEndings) {
        const { onFile, onModuleLineEndings } = options;
        options.onFile = (name, data) => onFile(name, X._.platformModuleText(name, data, onModuleLineEndings));
    }
    if (options.platformLanguage !== undefined && !['ru', 'en'].includes(options.platformLanguage)) {
        throw new Error('Язык интерфейса платформы должен быть ru или en.');
    }
    if (options.platformLanguage === undefined && (options.requireComplete || options.materializeSpreadsheetCharts)) {
        const language = new Intl.Locale(Intl.DateTimeFormat().resolvedOptions().locale).language;
        if (language === 'ru' || language === 'en') options.platformLanguage = language;
    }
    const fd = fs.openSync(file, 'r');
    try {
        const reader = { size: fs.fstatSync(fd).size, read: (position, length) => readAt(fd, position, length) };
        const container = C.openCfReader(reader, { checkLayout: opts?.requireComplete || opts?.checkLayout });
        opts?.onContainer?.(container, reader);
        const box = container.payload;
        const byName = Object.create(null);
        for (const e of box.entries) byName[e.name] = e;
        const moduleLayout = opts?.onModuleLayout && require('./v8-module-layout.js');
        const load = (n) => {
            const e = byName[n];
            if (!e) return Promise.resolve(null);
            const s = box.read(e);
            if (!s.length) return Promise.resolve(s);
            let data;
            try { data = inflateRaw(s, 1 << 30); } catch { data = s; }
            if (data !== s) opts?.onDeflatedStream?.(n, data, s);
            if (moduleLayout && /\.[0-9a-f]+$/.test(n)) {
                const layout = moduleLayout.describeModule(data) || (opts.preserveModulePadding && moduleLayout.describeModulePadding(data, data));
                if (layout) opts.onModuleLayout(n, layout);
            }
            return Promise.resolve(data);
        };
        /* an element of gigabytes (the vendor's configuration of a supported one): streamed from its pages to the file, inflated on the way */
        const saveLarge = opts && (opts.out || opts.onLargeFile) ? async (n, rel) => {
            const entry = byName[n];
            if (!entry) return;
            const parts = box.parts(entry), target = exportPath(opts.out || '.', rel);
            // Inspect a bounded prefix across pages. Each nested layer needs only its own prefix.
            const probeLimit = 16 * 1024, prefix = [];
            let needed = probeLimit;
            for (const [offset, length] of parts) {
                const count = Math.min(needed, length);
                prefix.push(readAt(fd, offset, count));
                if (!(needed -= count)) break;
            }
            let steps = 0, probe = Buffer.concat(prefix);
            while (steps < 3 && !C.formatAt(probe, 0)) {
                probe = zlib.inflateRawSync(probe, {
                    finishFlush: zlib.constants.Z_SYNC_FLUSH, maxOutputLength: 32 * 1024 ** 2,
                }).subarray(0, probeLimit);
                steps++;
            }
            if (!C.formatAt(probe, 0)) throw new Error('Некорректный контейнер конфигурации поставщика');
            function* chunks() {
                const step = 1 << 24;
                for (const [offset, length] of parts) {
                    for (let at = 0; at < length; at += step) yield readAt(fd, offset + at, Math.min(step, length - at));
                }
            }
            const chain = [Readable.from(chunks(), { objectMode: false })];
            const packedHash = opts.onVendorStream && crypto.createHash('sha256').update(n).update('\0');
            if (packedHash) chain.push(new Transform({
                transform(chunk, _, done) { packedHash.update(chunk); done(null, chunk); }
            }));
            const layers = [];
            for (let k = 0; k < steps; k++) {
                const layer = { inputBytes: 0, inflater: zlib.createInflateRaw() };
                layers.push(layer);
                chain.push(new Transform({
                    transform(chunk, _, done) { layer.inputBytes += chunk.length; done(null, chunk); }
                }), layer.inflater);
            }
            const hash = opts.onLargeFile && crypto.createHash('sha256');
            if (hash) chain.push(new Transform({
                transform(chunk, _, done) { hash.update(chunk); done(null, chunk); }
            }));
            function checkLayers() {
                // A raw inflater can finish successfully while ignoring trailing input.
                for (const layer of layers) {
                    if (layer.inflater.bytesWritten !== layer.inputBytes) throw new Error('Лишние байты после потока deflate');
                }
            }
            if (!opts.out) {
                await checkVendorStream(chain);
                checkLayers();
                opts.onLargeFile(rel, hash.digest('hex'));
                if (packedHash) opts.onVendorStream(rel, n, packedHash.digest('hex'));
                return;
            }
            fs.mkdirSync(path.dirname(target), { recursive: true });
            const staged = target + '.' + crypto.randomUUID() + '.tmp';
            try {
                await pipeline(...chain, fs.createWriteStream(staged, { flags: 'wx' }));
                checkLayers();
                const vendor = fs.openSync(staged, 'r');
                try {
                    C.checkConfigurationContainer({
                        size: fs.fstatSync(vendor).size,
                        read: (position, length) => readAt(vendor, position, length)
                    });
                } finally {
                    fs.closeSync(vendor);
                }
                await fs.promises.rename(staged, target);
            } catch (error) {
                await fs.promises.rm(staged, { force: true });
                throw error;
            }
            if (hash) opts.onLargeFile(rel, hash.digest('hex'));
            if (packedHash) opts.onVendorStream(rel, n, packedHash.digest('hex'));
        } : null;
        return await CF.unpackConfiguration({ names: () => Object.keys(byName), has: (n) => n in byName, load }, { format, saveLarge, ...options });
    } finally { fs.closeSync(fd); }
}

module.exports = { unpack, exportPath, inflateRaw };
