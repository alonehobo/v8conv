/* BSLEdit's own packing of an XML export into .cf/.cfe/.epf/.erf, no platform needed: what the
 * assembly of BSLEdit and of build assemble (MCP) run under Node when the packer chosen is our own
 * (epfunpack.cpp, Job::AssembleOwn). It lies in web/ because that tree is embedded into the binary;
 * tools/v8-pack.mjs is the same packing for the command line of the repository.
 *
 *   node v8-pack-cli.js pack <export dir> <file.cf|.cfe|.epf|.erf> [--root=<Name.xml>] [--format=83|85|854]
 *                                                                 [--source=<original binary>] [--parent=<file.cf>] [--notes=<file>]
 *
 * --root    an external object: its root XML in the export dir (the folder may hold other objects)
 * --format  8.3.27 (83), 8.5.1 (85), or 8.5.4 (854); by default the version of the export's root file (2.21 → 85, 2.22 → 854)
 * --source  the original binary: streams the export did not change keep their bytes and versions
 * --parent  resolve the borrowed metadata and stream references of a CFE
 * --version-proof  detached proof for an unchanged export, including embedded spreadsheet objects
 * --notes   a file for every note of what was not translated
 * --require-complete  reject untranslated data and verify packed CFE streams when the proof lists them
 * --platform-export  unpack: the export the platform gives of the infobase the file is loaded into
 * --update-stage  unpack a .cf/.cfe over an existing export: only the files that differ are written, through this folder
 * --like    designer: the export is Designer's (the pairs of a stored Map in their stored order); by default ibcmd's
 * The exit code is 0 when the file is written, 1 on an error (the message on stderr). */
'use strict';
var fs = require('fs');
var path = require('path');
var zlib = require('zlib');
var crypto = require('crypto');
var Readable = require('stream').Readable;
var Transform = require('stream').Transform;
var pipeline = require('stream/promises').pipeline;

/* Every module the packing loads, named here so that the pack embedded into BSLEdit keeps them beside the
 * viewer's bundle (tools/pack-assets.mjs keeps only the scripts some packed file names in quotes). */
/* form-item-properties.js first: v8-form-export.js takes it from the page, and under Node from packages/ of the
 * repository, which an embedded copy does not have */
var MODULES = ['form-item-properties.js', 'v8-container.js', 'v8-export.js', 'v8-form-export.js', 'v8-form-names.js', 'v8-form-rules.js',
    'v8-form-versions.js', 'v8-html-normalize.js', 'v8-flowchart-xml.js', 'v8-geo-xml.js', 'v8-planner-xml.js', 'v8-cf-rules.js', 'v8-cf-export.js',
    'v8-template-xml.js', 'v8-form-skeletons.js', 'v8-form-build.js', 'v8-build.js', 'v8-cf-skeletons.js', 'v8-cf-build.js',
    'ordinary-form-element-defaults.js', 'v8-module-layout.js', 'v8-module-source-layout.js', 'v8-record-layout.js', 'v8-unpack-reader.js',
    'v8-metadata-context.js', 'v8-cf-physical-layout.js'];
var TEMPLATES = ['xml-util.js', 'template-preview.js', 'template-markup.js', 'template-chart-schema.js', 'template-chart-export.js', 'template-export.js'];

if (!globalThis.window) globalThis.window = globalThis;
/* a spreadsheet template is built through a DOM: without it the template was left out of the file with a note */
if (!globalThis.DOMParser) globalThis.DOMParser = require('./pure-xml-dom.js').DOMParser;
MODULES.forEach(function (m) { require('./' + m); });
TEMPLATES.forEach(function (s) {
    try { require('./' + s); } catch (e) { /* templates of a chart or a spreadsheet are then noted, not built */ }
});
var C = require('./v8-container.js');

function validCfBraceLayout(layout) {
    return ['record', 'form', 'form-full-lines', 'form-unwrapped'].includes(layout?.serializer) &&
        layout.spreadsheet === undefined && layout.parent === undefined && require('./v8-record-layout.js').validLayout(layout);
}
var CfPhysicalLayout = require('./v8-cf-physical-layout.js');

function validSpreadsheetRows(value) {
    if (Array.isArray(value)) return value.every(function (index, i, rows) {
        return Number.isSafeInteger(index) && index >= 0 && (i === 0 || index > rows[i - 1]);
    });
    return value && typeof value === 'object' && Object.keys(value).length === 1 &&
        Array.isArray(value.missingRanges) && value.missingRanges.every(function (range, i, ranges) {
            return Array.isArray(range) && range.length === 2 && range.every(Number.isSafeInteger) &&
                range[0] >= 0 && range[1] >= range[0] && (i === 0 || range[0] > ranges[i - 1][1]);
        });
}

function derDsaSignature(value) {
    if (typeof value !== 'string' || value.length > 96 || !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) return false;
    var bytes = Buffer.from(value, 'base64');
    if (bytes.toString('base64') !== value || bytes[0] !== 0x30 || bytes[1] !== bytes.length - 2) return false;
    var at = 2;
    for (var i = 0; i < 2; i++) {
        var length = bytes[at + 1], first = bytes[at + 2], next = at + 2 + length;
        if (bytes[at] !== 2 || !length || next > bytes.length || first >= 0x80 ||
            (length > 1 && first === 0 && bytes[at + 3] < 0x80)) return false;
        at = next;
    }
    return at === bytes.length;
}
var EMPTY_MOBILE_COMPANION = Buffer.from('\uFEFF{0,"",""}');
function mobileCompanionRecord(mobile, signature) {
    if (!mobile) return null;
    if (signature === null) return EMPTY_MOBILE_COMPANION;
    if (!derDsaSignature(signature)) return null;
    var X = require('./v8-export.js');
    try {
        var main = X.parse(Buffer.from(mobile).toString('utf8')), key = main[1] && main[1].s;
        if (main[0] !== '2' || typeof key !== 'string' || key.length > 4096 || !derDsaSignature(main[2] && main[2].s)) return null;
        var der = Buffer.from(key, 'base64');
        if (der.toString('base64') !== key ||
            crypto.createPublicKey({ key: der, format: 'der', type: 'spki' }).asymmetricKeyType !== 'dsa') return null;
        return Buffer.from('\uFEFF' + require('./v8-build.js').brace(['0', { s: key }, { s: signature }]), 'utf8');
    } catch (error) { return null; }
}
function describeMobileCompanionSignature(raw, mobile) {
    if (raw.length > 8192) return undefined;
    if (Buffer.from(raw).equals(EMPTY_MOBILE_COMPANION)) return null;
    try {
        var record = require('./v8-export.js').parse(Buffer.from(raw).toString('utf8'));
        var signature = record[2] && record[2].s, built = mobileCompanionRecord(mobile, signature);
        return built && built.equals(Buffer.from(raw)) ? signature : undefined;
    } catch (error) { return undefined; }
}

var TEXT = /\.(xml|bsl|txt|html|htm|css|js|json|xsd|wsdl)$/i;
/* a vendor record of a snapshot: one as it is, several as a non-empty list; null for an empty list */
function vendorList(value) {
    if (value === undefined) return [];
    if (!Array.isArray(value)) return [value];
    return value.length ? value : null;
}
function kindOf(file) { return (path.extname(file).slice(1) || '').toLowerCase(); }
/* the same deflate in the thread pool of libuv: the streams of an external object are deflated side by side */
function deflateRawAsync(b) {
    return new Promise(function (resolve, reject) {
        zlib.deflateRaw(Buffer.from(b), function (error, out) { if (error) reject(error); else resolve(new Uint8Array(out)); });
    });
}
function skipped(f) { return /^\.git/.test(f) || /(^|\/)\.git(\/|$)/.test(f) || f === 'README.md'; }

/* A file's name as the export's XML names it (NFC) → its name on disk: macOS keeps names in NFD as they were
 * copied (й, ё decomposed), the XML refers to them composed. */
var onDisk = new Map();
function exportPath(dir, f) {
    var p = path.join(dir, f);
    return onDisk.get(path.resolve(p)) || p;
}
function walk(dir, base, out) {
    base = base || dir; out = out || [];
    fs.readdirSync(dir, { withFileTypes: true }).forEach(function (e) {
        // The editor can create or remove job snapshots while a build is running.
        if (dir === base && e.name.toLowerCase() === '.bsledit') return;
        var p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p, base, out);
        else {
            var rel = path.relative(base, p).split(path.sep).join('/'), nfc = rel.normalize('NFC');
            if (nfc !== rel) onDisk.set(path.resolve(base, nfc), path.resolve(p));
            out.push(nfc);
        }
    });
    return out;
}
/* an external object: its root XML and its own folder, whatever else lies beside them */
function externalNames(dir, rootXml) {
    if (!rootXml) return walk(dir).filter(function (f) { return !skipped(f); });
    var stem = rootXml.replace(/\.xml$/i, ''), own = path.join(dir, stem);
    var names = [rootXml];
    if (fs.existsSync(own)) walk(own).forEach(function (f) { if (!skipped(f)) names.push(stem + '/' + f); });
    return names;
}
/* a file of an export as the build takes it: text by its extension, bytes otherwise (also read so by web/v8-template-pool.js) */
function readExportFile(dir, f) {
    var data = fs.readFileSync(exportPath(dir, f), TEXT.test(f) ? 'utf8' : null);
    if (data === '' && /\.xml$/i.test(f)) throw Object.assign(new Error(f + ': XML: пустой файл'), { code: 'OWN_PACK_XML' });
    return data;
}
/* Platform dumps have CRLF. A detached snapshot describes the original LF positions. */
function restoreModuleLineEndings(name, data, endings) {
    if (!endings) return data;
    var line = 0, at = 0;
    var restored = data.replace(/\r\n/g, function (ending) {
        if (line++ !== endings[at]) return ending;
        at++;
        return '\n';
    });
    if (at !== endings.length) throw new Error('Некорректные окончания строк модуля в снимке версий: ' + name);
    return restored;
}
/* Read large exports one file at a time. External objects retain the files they have read. */
function lazyTree(dir, proof, selectedNames, moduleLineEndings) {
    var names = selectedNames || walk(dir).filter(function (f) { return !skipped(f); });
    var known = new Set(names), cache = !proof && selectedNames && new Map();
    var unverified = proof && new Set(names);
    function mismatch(f) { throw new Error('Выгрузка отличается от снимка: ' + f); }
    function read(f) {
        if (cache) {
            if (!cache.has(f)) cache.set(f, readExportFile(dir, f));
            return cache.get(f);
        }
        var endings = moduleLineEndings && Object.hasOwn(moduleLineEndings, f) && moduleLineEndings[f];
        if (!proof) return restoreModuleLineEndings(f, readExportFile(dir, f), endings);
        var data = fs.readFileSync(exportPath(dir, f));
        if (crypto.createHash('sha256').update(data).digest('hex') !== proof.files[f]) mismatch(f);
        unverified.delete(f);
        return TEXT.test(f) ? restoreModuleLineEndings(f, data.toString('utf8'), endings) : data;
    }
    function verifyFile(name, chunk) {
        var fd = fs.openSync(exportPath(dir, name), 'r'), hash = crypto.createHash('sha256');
        try {
            for (var count; (count = fs.readSync(fd, chunk, 0, chunk.length, null)) > 0;) hash.update(chunk.subarray(0, count));
        } finally { fs.closeSync(fd); }
        if (hash.digest('hex') !== proof.files[name]) mismatch(name);
        unverified.delete(name);
    }
    if (proof) {
        for (var f of Object.keys(proof.files)) if (!known.has(f)) mismatch(f);
        for (var name of names) {
            if (!Object.hasOwn(proof.files, name) || !/^[0-9a-f]{64}$/.test(proof.files[name])) mismatch(name);
        }
        var chunk = Buffer.alloc(1024 * 1024);
        var roots = selectedNames ? selectedNames.filter(function (name) { return /^[^/]+\.xml$/i.test(name); })
            : ['Configuration.xml', 'ConfigDumpInfo.xml'];
        if (selectedNames && roots.length !== 1) throw new Error('Снимок внешнего объекта требует один корневой XML.');
        for (var root of roots) verifyFile(root, chunk);
    }
    var files = new Proxy({}, {
        get: function (_, k) { return typeof k === 'string' && known.has(k) ? read(k) : undefined; },
        has: function (_, k) { return known.has(k); },
        ownKeys: function () { return names; },
        getOwnPropertyDescriptor: function (_, k) {
            // Object.keys inspects descriptors without invoking their getters.
            if (known.has(k)) return { enumerable: true, configurable: true, get: function () { return read(k); } };
        },
        set: function () { throw new Error('the export tree is read-only'); }
    });
    return {
        files: files,
        markVerified: function (name) { unverified?.delete(name); },
        verifyRemaining: function () {
            if (!unverified?.size) return;
            var chunk = Buffer.alloc(1024 * 1024);
            for (var name of unverified) verifyFile(name, chunk);
        }
    };
}
/* Root XML version selects the platform format. A later version than the known ones is not guessed at. */
function checkExportVersion(files, rootXml) {
    var root = rootXml || Object.keys(files).find(function (f) { return /^[^/]+\.xml$/.test(f) && f !== 'ConfigDumpInfo.xml'; });
    var version = root && /<MetaDataObject\b[^>]*?\sversion="([^"]*)"/.exec(String(files[root]).slice(0, 4000))?.[1];
    var known = /^2\.(\d+)$/.exec(version ?? '2.20');
    if (!known || Number(known[1]) > 22) {
        throw Object.assign(new Error('Версия формата выгрузки ' + version + ' (' + root + ') не поддерживается: известны версии до 2.22. Укажите --format, чтобы собрать выгрузку как известный формат.'),
            { code: 'OWN_PACK_FORMAT' });
    }
}
/* What the export holds must be what the file's extension names: the container of another kind would be built without a word. */
function checkExportKind(files, kind, rootXml) {
    var root = kind === 'cf' || kind === 'cfe' ? 'Configuration.xml'
        : rootXml || Object.keys(files).find(function (f) { return /^[^/]+\.xml$/.test(f) && f !== 'ConfigDumpInfo.xml'; });
    var text = root && files[root];
    if (typeof text !== 'string') return;
    var tag = /<MetaDataObject\b[^>]*>\s*<([\w:]+)/.exec(text)?.[1];
    if (!tag) return;
    var actual = { ExternalDataProcessor: 'epf', ExternalReport: 'erf',
        Configuration: /<ConfigurationExtensionPurpose>|<ObjectBelonging>/.test(text) ? 'cfe' : 'cf' }[tag];
    var names = { cf: 'конфигурации', cfe: 'расширения', epf: 'внешней обработки', erf: 'внешнего отчёта' };
    if (actual && actual !== kind) {
        throw Object.assign(new Error('Выгрузка ' + names[actual] + ' собирается в .' + actual + ', а не в .' + kind + ' (' + root + ').'), { code: 'OWN_PACK_KIND' });
    }
}
function exportFormat(files, rootXml) {
    var root = rootXml || Object.keys(files).find(function (f) { return /^[^/]+\.xml$/.test(f) && f !== 'ConfigDumpInfo.xml'; });
    var head = root ? String(files[root]).slice(0, 2000) : '';
    return /version="2\.22"/.test(head) ? '854' : /version="2\.21"/.test(head) ? '85' : '83';
}
function readExact(fd, at, count, file) {
    var bytes = Buffer.allocUnsafe(count);
    for (var done = 0; done < count;) {
        var n = fs.readSync(fd, bytes, done, count - done, at + done);
        if (!n) throw new Error('Неполное чтение ' + file);
        done += n;
    }
    return bytes;
}
function openReader(file) {
    var fd = fs.openSync(file, 'r');
    return {
        fd: fd,
        reader: { size: fs.fstatSync(fd).size, read: function (at, count) { return readExact(fd, at, count, file); } }
    };
}

function readParentRecord(box, stream) {
    if (!box || !box.has(stream)) return null;
    var bytes = box.read(stream);
    try { return zlib.inflateRawSync(bytes, { maxOutputLength: 1 << 30 }); } catch (error) { return bytes; }
}

function packedExtensionStreams(payload, indexedDigests) {
    var hashes = Object.create(null);
    for (var entry of payload.entries) {
        if (entry.name !== 'configinfo') {
            var data = entry.hasData ? payload.read(entry) : null;
            hashes[entry.name] = data ? crypto.createHash('sha256').update(data).digest('hex') : null;
            if (indexedDigests && data) indexedDigests[entry.name] = crypto.createHash('sha1').update(data).digest('base64');
        }
    }
    return hashes;
}

function validEntryTimestamps(timestamps) {
    if (!timestamps || Array.isArray(timestamps) || typeof timestamps !== 'object') return false;
    return Object.values(timestamps).every(function (pair) {
        return Array.isArray(pair) && pair.length === 2 && pair.every(function (tick) {
            return typeof tick === 'string' && /^(?:0|[1-9]\d{0,19})$/.test(tick) && BigInt(tick) <= 0xffffffffffffffffn;
        });
    });
}

function matchesContainerEntryNames(names, streams, extra) {
    return !!streams && Array.isArray(names) && names.length === Object.keys(streams).length + (extra ? 1 : 0) &&
        new Set(names).size === names.length && names.every(function (name) {
            return typeof name === 'string' && (name === extra || Object.hasOwn(streams, name));
        });
}

var maxRootSignatureLength = 16384;
function validRootSignature(value, required = false) {
    if (typeof value !== 'string' || value.length > maxRootSignatureLength || !/^[A-Za-z0-9+/=\r\n]*$/.test(value)) return false;
    var signature = value.replace(/[\r\n]/g, '');
    return (!required || signature.length > 0) && Buffer.from(signature, 'base64').toString('base64') === signature;
}

function validExtensionConfigInfo(info, streams) {
    if (!info || !streams || !Array.isArray(info.order) || info.order.length !== Object.keys(streams).length ||
        new Set(info.order).size !== info.order.length || !info.order.every(function (name) { return typeof name === 'string' && Object.hasOwn(streams, name); }) ||
        typeof info.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(info.sha256) ||
        !validRootSignature(info.signature)) return false;
    var version = info.version, value = version?.[2];
    if (!Array.isArray(version) || version.length !== 3 || version[1] !== '0' || !Array.isArray(value) ||
        typeof value[0] !== 'string') return false;
    // The legacy index also permits the native marker 1.
    const platformVersion = /^[1-9]\d{4}$/.test(value[0]);
    if (version[0] === '216') return value.length === 2 && value[1] === '0' && (value[0] === '1' || platformVersion);
    return platformVersion && version[0] === '217' && value.length === 3 && value[1] === '1' && Array.isArray(value[2]) && value[2].length === 1 &&
        typeof value[2][0] === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value[2][0]);
}

function matchesTocLayout(payload, reader, storageOrder, tocPageSize, interleavedToc) {
    if (!payload.tocParts?.length || payload.header.pageSize !== 512) return false;
    var entries = payload.entries.map(function (entry) {
        return { name: entry.name, size: entry.hasData ? entry.size : undefined };
    });
    var plan;
    try { plan = C.layoutOf(payload.format, entries, { storageOrder, tocPageSize, interleavedToc }); }
    catch (error) {
        if (error.code === 'E_OVERFLOW') return false;
        throw error;
    }
    if (plan.toc.pages.length !== payload.tocParts.length) return false;
    if (interleavedToc && (plan.size + payload.base !== reader.size || !plan.items.every(function (item, index) {
        var entry = payload.entries[index];
        return item.header.at === entry.headerAddress && (item.data?.at ?? null) === entry.dataAddress;
    }))) return false;
    var wide = payload.format === 64, digits = wide ? 16 : 8;
    var hex = function (value) {
        var text = value.toString(16).padStart(digits, '0');
        return wide ? text.toUpperCase() : text;
    };
    return plan.toc.pages.every(function (page, index, pages) {
        var [offset, length] = payload.tocParts[index];
        var expected = '\r\n' + hex(index === 0 ? plan.toc.size : 0) + ' ' + hex(page.block) +
            ' ' + hex(pages[index + 1]?.at ?? (wide ? 0xffffffffffffffffn : 0x7fffffff)) + ' \r\n';
        var address = payload.base + page.at;
        return offset === address + expected.length && length === page.take &&
            Buffer.from(reader.read(address, expected.length)).toString('ascii') === expected;
    });
}

function describeContainerEntries(payload) {
    return {
        entryTimestamps: Object.fromEntries(payload.entries.map(function (entry) {
            return [entry.name, [String(entry.created), String(entry.modified)]];
        })),
        storageOrder: payload.entries.slice().sort(function (a, b) { return a.headerAddress - b.headerAddress; })
            .map(function (entry) { return entry.name; }),
        containerHeader: { version: payload.header.version, reserved: payload.header.reserved },
    };
}

function describeCfContainer(box, reader) {
    var payload = box.payload;
    if (box.layout !== 'wrapped64' || payload.header.pageSize !== 512) return null;
    var details = describeContainerEntries(payload);
    var physical = CfPhysicalLayout.describe(box, reader);
    if (physical) details.cfPhysicalLayout = physical;
    var interleaved = payload.tocParts.length > 1;
    if (matchesTocLayout(payload, reader, details.storageOrder, 65536, interleaved)) {
        details.tocPageSize = 65536;
        if (interleaved) details.interleavedToc = true;
    }
    return details;
}

function describeExtensionConfigInfo(payload, streams, indexedDigests) {
    var data = payload.read('configinfo'), bytes, header, list;
    var X = require('./v8-export.js'), B = require('./v8-build.js');
    try {
        bytes = zlib.inflateRawSync(data, { maxOutputLength: 32 * 1024 * 1024 });
        var text = bytes.toString('utf8');
        var root = /\{2,([0-9a-f-]{36}),([A-Za-z0-9+/=\r\n]*)\},\r\n/.exec(text);
        if (!root) return;
        header = X.parse(text.slice(0, root.index).replace(/,\r\n$/, ''));
        list = X.parse(text.slice(root.index + root[0].length));
    } catch { return; }
    if (!Array.isArray(header) || header.length !== 2 || header[0] !== '0' || !Array.isArray(list) ||
        list[0] !== String(Object.keys(streams).length) || list.length !== 1 + 2 * +list[0]) return;
    var order = [];
    for (var i = 1; i < list.length; i += 2) {
        if (typeof list[i]?.s !== 'string' || indexedDigests[list[i].s] === undefined || indexedDigests[list[i].s] !== list[i + 1]) return;
        order.push(list[i].s);
    }
    var info = { version: header[1], signature: root[2], order: order, sha256: crypto.createHash('sha256').update(data).digest('hex') };
    if (!validExtensionConfigInfo(info, streams) || !bytes.equals(Buffer.from('\ufeff' + B.brace(header) + ',\r\n' + root[0] + B.brace(list)))) return;
    // Only promise the index when its stored representation can be reproduced.
    if (require('./v8-cf-build.js')._.reproduceExtensionConfigInfo(bytes, info.sha256)) return info;
}

function checkPackedExtensionStreams(bytes, expected, checkNotes) {
    var actual = packedExtensionStreams(C.openCf(bytes).payload);
    var notes = [];
    for (var [name, hash] of Object.entries(expected)) {
        if (!Object.hasOwn(actual, name)) notes.push('В собранном CFE отсутствует поток из снимка версий: ' + name);
        else if (actual[name] !== hash) notes.push('Поток собранного CFE отличается от снимка версий: ' + name);
    }
    for (var name of Object.keys(actual)) {
        if (!Object.hasOwn(expected, name)) notes.push('В собранном CFE есть поток вне снимка версий: ' + name);
    }
    checkNotes(notes);
}

async function prepareParent(box, format) {
    var prepared, CF = require('./v8-cf-export.js');
    await CF.unpackConfiguration({
        names: function () { return box.names(); },
        has: function (name) { return box.has(name); },
        load: function (name) { return Promise.resolve(readParentRecord(box, name)); }
    }, {
        format: format,
        only: function () { return false; },
        noRoot: true,
        onPrepared: function (result) { prepared = result; }
    });
    return prepared;
}

// ---------------------------------------------------------------- the metadata context (web/v8-metadata-context.js)

/* The context of an external object or an extension: XML exports of a configuration (folders with Configuration.xml)
 * and .cf/.cfe files. Of an export only the objects a file refers to are read (`only`); a binary is read whole once
 * and its index kept in the temporary folder by its size and time. */
var CONTEXT_CACHE_VERSION = 1;
function contextCacheFile(source) {
    var key = crypto.createHash('sha1').update(path.resolve(source).toLowerCase()).digest('hex');
    return path.join(require('os').tmpdir(), 'bsledit-metadata-context', key + '.json');
}
function fileStamp(file) {
    try { var st = fs.statSync(file); return st.size + ':' + Math.round(st.mtimeMs); } catch (e) { return '-'; }
}
async function readContextCache(source, valid) {
    try {
        var cached = JSON.parse(fs.readFileSync(contextCacheFile(source), 'utf8'));
        if (cached && cached.version === CONTEXT_CACHE_VERSION && await valid(cached)) return cached.index;
    } catch (e) { /* none or broken: scanned again */ }
    return null;
}
function writeContextCache(source, value) {
    try {
        var file = contextCacheFile(source);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, JSON.stringify(Object.assign({ version: CONTEXT_CACHE_VERSION }, value)));
    } catch (e) { /* a cache only: read again next time */ }
}
/* only: the objects wanted ('Catalog.X' or 'Catalog.X#id'): of an export just their files are read */
async function loadContextSource(source, format, only) {
    var MC = require('./v8-metadata-context.js');
    var st;
    try { st = fs.statSync(source); } catch (e) { throw new Error('Контекст метаданных не найден: ' + source); }
    if (st.isDirectory()) {
        return MC.fromExport(function (rel) { try { return fs.readFileSync(path.join(source, rel), 'utf8'); } catch (e) { return null; } }, source, only);
    }
    var kind = kindOf(source);
    if (kind !== 'cf' && kind !== 'cfe') throw new Error('Контекст метаданных — каталог выгрузки, .cf или .cfe: ' + source);
    var stamp = fileStamp(source);
    var hit = await readContextCache(source, function (c) { return c.stamp === stamp; });
    if (hit) return hit;
    var prepared, reader = require('./v8-unpack-reader.js');
    await reader.unpack(source, format || '83', { noRoot: true, only: function () { return false; },
        onPrepared: function (value) { prepared = value; } });
    if (!prepared) throw new Error('Не прочитан контекст метаданных: ' + source);
    var built = MC.fromPrepared(prepared, source, kind);
    writeContextCache(source, { stamp: stamp, index: built });
    return built;
}
async function loadMetadataContext(sources, format, only) {
    var MC = require('./v8-metadata-context.js'), list = [];
    for (var source of sources) list.push(await loadContextSource(source, format, only));
    return MC.merge(list);
}
/* The sources of a context: given ones (separated by ";"), or "auto" for the place of the export:
 * `metadataContext` of the nearest .v8-project.json (a path or a list of them, relative to that file), else the
 * configuration of the project or base the export lies in (<root>/src/cf with <root>/src/cfe/*). An extension's
 * own folder never counts as its context. */
function resolveContextSources(spec, exportDir) {
    if (!spec) return [];
    if (spec !== 'auto') return String(spec).split(';').map(function (s) { return s.trim(); }).filter(Boolean).map(function (s) { return path.resolve(s); });
    var self = path.resolve(exportDir);
    for (var dir = self; ; dir = path.dirname(dir)) {
        var descriptor = path.join(dir, '.v8-project.json');
        if (fs.existsSync(descriptor)) {
            var declared;
            try { declared = JSON.parse(fs.readFileSync(descriptor, 'utf8').replace(/^﻿/, '')).metadataContext; } catch (e) { declared = undefined; }
            if (typeof declared === 'string') declared = [declared];
            if (Array.isArray(declared)) return declared.filter(function (s) { return typeof s === 'string' && s; }).map(function (s) { return path.resolve(dir, s); });
        }
        var cf = path.join(dir, 'src', 'cf');
        if (fs.existsSync(path.join(cf, 'Configuration.xml')) && path.resolve(cf) !== self) {
            var out = [cf], cfe = path.join(dir, 'src', 'cfe');
            try {
                fs.readdirSync(cfe, { withFileTypes: true }).forEach(function (e) {
                    var x = path.join(cfe, e.name);
                    if (e.isDirectory() && x !== self && !self.startsWith(x + path.sep) && fs.existsSync(path.join(x, 'Configuration.xml'))) out.push(x);
                });
            } catch (e) { /* no extensions */ }
            return out;
        }
        if (path.dirname(dir) === dir) return [];
    }
}
/* a folder with the XML export of a configuration (not of an extension) */
function isConfigurationExport(dir) {
    try {
        var head = fs.readFileSync(path.join(dir, 'Configuration.xml'), 'utf8');
        var at = head.indexOf('<ChildObjects');
        return !/<ConfigurationExtensionPurpose>/.test(at < 0 ? head : head.slice(0, at));
    } catch (e) { return false; }
}
/* the parent index of an extension from the context index alone: names, types and predefined items */
function preparedOfContext(index) {
    return { names: index.names, types: index.types, predefined: index.predefined,
        objects: Object.keys(index.objects).map(function (id) { var o = index.objects[id]; return { id: id, cls: o.cls, kind: o.kind, name: o.name, belong: '0' }; }) };
}
/* The parent index of an extension from an XML export of its configuration. What the index keeps of an adopted
 * object (its forms' commands, main types, table sources, …) is read from the binary as the CF parent gives it:
 * the export's Configuration.xml with the adopted objects alone is built into an in-memory CF by our own packing
 * and read back. Named style items can also be referenced without being adopted. */
async function parentPreparedFromExport(exportDir, format, adoptedKeys, streams, referencedKeys) {
    var wanted = new Set(adoptedKeys || []);
    if (streams?.size && fs.existsSync(path.join(exportDir, 'ConfigDumpInfo.xml'))) {
        // A snapshot can reference a parent module outside the adopted objects.
        var ids = new Set(Array.from(streams, function (stream) { return stream.split('.')[0]; }));
        var dump = readExportFile(exportDir, 'ConfigDumpInfo.xml');
        for (var match of dump.matchAll(/<Metadata\b[^>]*\bname="([^".]+\.[^."<>]+)(?:\.[^"]*)?"[^>]*\bid="([a-f0-9-]{36})(?:\.[^"]*)?"/gi)) {
            if (ids.has(match[2].toLowerCase())) wanted.add(match[1]);
        }
    }
    var cfg = fs.readFileSync(path.join(exportDir, 'Configuration.xml'), 'utf8');
    var at = cfg.indexOf('<ChildObjects>'), end = cfg.indexOf('</ChildObjects>', at);
    // An attribute can be of a type the extension does not adopt: the platform takes it by the configuration's id.
    var references = new Set([...wanted, ...(referencedKeys || [])]);
    if (at >= 0 && end >= 0) {
        for (var style of cfg.slice(at, end).matchAll(/<StyleItem>([^<]+)<\/StyleItem>/g)) {
            references.add('StyleItem.' + style[1].trim());
        }
    }
    var base = preparedOfContext(await loadContextSource(exportDir, format, references));
    base.compatibilityMode = require('./v8-cf-export.js')._.xmlCompatibilityMode(at < 0 ? cfg : cfg.slice(0, at));
    if (!wanted.size || at < 0 || end < 0) return base;
    var MC = require('./v8-metadata-context.js');
    var names = ['Configuration.xml'];
    var children = cfg.slice(at + '<ChildObjects>'.length, end).replace(/[ \t]*<(\w+)>([^<]+)<\/\1>\r?\n?/g, function (line, kind, name) {
        name = name.trim();
        // Languages supply the synonyms of all retained descriptors.
        if (kind !== 'Language' && !wanted.has(kind + '.' + name)) return '';
        var dir = MC.DIRS[kind];
        if (dir) {
            var relative = dir + '/' + name, from = path.join(exportDir, relative);
            if (fs.existsSync(from + '.xml')) names.push(relative + '.xml');
            if (fs.existsSync(from)) walk(from, exportDir, names);
        }
        return line;
    });
    var projected = cfg.slice(0, at) + '<ChildObjects>' + children + cfg.slice(end);
    var files = new Proxy(lazyTree(exportDir, null, names.filter(function (name) { return !skipped(name); })).files, {
        get: function (target, key) { return key === 'Configuration.xml' ? projected : target[key]; }
    });
    var result = await buildDirectory(exportDir, 'parent.cf', { format: format }, files);
    var payload = C.openCf(result.built.bytes).payload;
    var prepared = await prepareParent(payload, format);
    if (!prepared) return base;
    if (streams) prepared.parentPayload = payload;
    prepared.compatibilityMode = base.compatibilityMode;
    ['names', 'types', 'predefined'].forEach(function (k) { prepared[k] = Object.assign({}, base[k], prepared[k]); });
    var known = new Set((prepared.objects || []).map(function (o) { return o.id; }));
    prepared.objects = (prepared.objects || []).concat(base.objects.filter(function (o) { return !known.has(o.id); }));
    return prepared;
}
/* the objects of the configuration an external binary refers to: its copyinfo names them */
function copyinfoObjects(file) {
    var box = C.openCf(new Uint8Array(fs.readFileSync(file))).payload;
    if (!box.has('copyinfo')) return new Set();
    var raw = box.read('copyinfo');
    try { raw = zlib.inflateRawSync(raw); } catch (e) { /* stored */ }
    return require('./v8-metadata-context.js').wantedOfCopyinfo(Buffer.from(raw).toString('utf8'));
}
/* The context of an external binary as the page's own unpacking takes it (epf-own-unpack.js): only the objects its
 * copyinfo names, whatever the sources hold; null without a context. */
async function contextOfBinary(file, spec, format) {
    var sources = resolveContextSources(spec, path.dirname(path.resolve(file)));
    if (!sources.length) return null;
    var wanted = copyinfoObjects(file);
    if (!wanted.size) return null;
    var index = await loadMetadataContext(sources, format || '83', wanted);
    var ids = new Set(Array.from(wanted).map(function (k) { return (k.split('#')[1] || '').toLowerCase(); }).filter(Boolean));
    var names = new Set(Array.from(wanted).map(function (k) { return k.split('#')[0]; }));
    var objects = {};
    Object.keys(index.objects).forEach(function (id) {
        var o = index.objects[id];
        if (ids.has(id) || names.has(o.kind + '.' + o.name)) objects[id] = o;
    });
    var out = { types: {}, typeOf: {}, objects: objects, names: {}, predefined: {}, sources: index.sources };
    Object.keys(index.typeOf).forEach(function (t) { if (objects[index.typeOf[t]]) { out.types[t] = index.types[t]; out.typeOf[t] = index.typeOf[t]; } });
    return out;
}
/* the adopted objects of an extension: Kind.Name of each, from its export or its binary */
function adoptedOfExport(dir) {
    var out = [], cfg;
    try { cfg = fs.readFileSync(path.join(dir, 'Configuration.xml'), 'utf8'); } catch (e) { return out; }
    var MC = require('./v8-metadata-context.js'), at = cfg.indexOf('<ChildObjects>'), re = /<(\w+)>([^<]+)<\/\1>/g, m;
    re.lastIndex = at < 0 ? cfg.length : at;
    while ((m = re.exec(cfg))) {
        var kind = m[1], name = m[2].trim(), folder = MC.DIRS[kind];
        if (!folder) continue;
        try {
            var head = fs.readFileSync(path.join(dir, folder, name + '.xml'), 'utf8');
            var child = head.indexOf('<ChildObjects');
            if (/<ObjectBelonging>Adopted<\/ObjectBelonging>/.test(child < 0 ? head : head.slice(0, child))) out.push(kind + '.' + name);
        } catch (e) { /* no descriptor */ }
    }
    return out;
}
async function adoptedOfBinary(file, format) {
    var prepared, reader = require('./v8-unpack-reader.js');
    await reader.unpack(file, format || '83', { noRoot: true, only: function () { return false; }, onPrepared: function (value) { prepared = value; } });
    return ((prepared && prepared.objects) || []).filter(function (o) { return o.belong === '1'; }).map(function (o) { return o.kind + '.' + o.name; });
}

function adoptedStreams(files, names, box) {
    var donors = new Map(), suffixes = new Map(), parseXml = require('./v8-build.js').parseXml;
    for (var streamName of names) {
        var m = /^([a-f0-9-]{36})(\.[a-f0-9]+)$/i.exec(streamName);
        if (!m) continue;
        if (!suffixes.has(m[1])) suffixes.set(m[1], []);
        suffixes.get(m[1]).push(m[2]);
    }
    for (var name of Object.keys(files)) {
        if (!name.endsWith('.xml') || !name.includes('/') || /(?:^|\/)Ext\//.test(name)) continue;
        var object = parseXml(files[name])?.kids.find(function (node) { return node.attrs.uuid; });
        if (!object) continue;
        var properties = object.kids.find(function (node) { return node.tag === 'Properties'; });
        var origin = properties?.kids.find(function (node) { return node.tag === 'ExtendedConfigurationObject'; });
        if (!origin) continue;
        for (var suffix of suffixes.get(object.attrs.uuid) || []) {
            var id = object.attrs.uuid + suffix, stream = origin.text + suffix;
            if (box.has(stream)) donors.set(id, stream);
        }
    }
    return donors;
}

function referencedParentStreams(records, modules) {
    var streams = new Set();
    for (var layouts of [records, modules]) {
        for (var layout of Object.values(layouts || {})) {
            if (layout.parent) streams.add(layout.parent.stream);
            if (!layout.segments) continue;
            for (var source of layout.sources) {
                if (source.scope === 'parent') streams.add(source.stream);
            }
        }
    }
    return streams;
}

function stageOutput(file, write) {
    var output = path.resolve(file), directory = path.dirname(output);
    fs.mkdirSync(directory, { recursive: true });
    var temporary = path.join(directory, '.v8-pack-' + require('crypto').randomUUID() + '.tmp');
    var fd = fs.openSync(temporary, 'wx'), size;
    try {
        try {
            size = write({
                resize: function (length) { fs.ftruncateSync(fd, length); },
                write: function (at, bytes) {
                    for (var offset = 0; offset < bytes.length;) {
                        var written = fs.writeSync(fd, bytes, offset, Math.min(1 << 30, bytes.length - offset), at + offset);
                        if (!written) throw new Error('Не удалось записать бинарник: ' + output);
                        offset += written;
                    }
                }
            });
        } finally {
            fs.closeSync(fd);
        }
        return { temporary: temporary, output: output, size: size };
    } catch (err) {
        try { fs.unlinkSync(temporary); } catch (cleanupError) { /* Keep the original write error. */ }
        throw err;
    }
}

/* the workers of the template pools stop with the build, whatever its end */
async function buildDirectory(dir, file, opts, inputFiles) {
    var pools = [];
    try {
        var result = await buildDirectoryWith(dir, file, opts, pools, inputFiles);
        rejectMalformed(dir, file, opts, result.built.notes);
        return result;
    } catch (error) {
        rejectMalformed(dir, file, opts, [error.message].concat(error.notes || []), error);
        throw error;
    } finally { pools.forEach(function (pool) { pool.close(); }); }
}
/* A cut or broken XML file fails the build and names itself: without this the note or the error tells only what the parser met.
 * The files are read again only when a message is about XML, so a sound export pays nothing. */
function rejectMalformed(dir, file, opts, messages, cause) {
    if (cause?.code === 'OWN_PACK_XML' || !(messages || []).some(function (m) { return /XML: |Malformed XML|ошибки XML/.test(m); })) return;
    var parseXml = require('./v8-build.js').parseXml, found = null;
    var names = externalNames(dir, /^cfe?$/.test(kindOf(file)) ? undefined : opts?.root);
    for (var name of names) {
        if (!/\.xml$/i.test(name)) continue;
        try { parseXml(readExportFile(dir, name)); } catch (error) {
            found ??= name + ': ' + error.message;
            if (messages.some(function (m) { return m.includes(error.message); })) { found = name + ': ' + error.message; break; }
        }
    }
    if (found) throw Object.assign(new Error(found, { cause: cause }), { code: 'OWN_PACK_XML' });
}
async function buildDirectoryWith(dir, file, opts, pools, inputFiles) {
    opts = opts || {};
    var kind = kindOf(file), config = kind === 'cf' || kind === 'cfe';
    var contextSources = resolveContextSources(opts.context, opts.contextRoot || dir);
    var parentSource = kind === 'cfe' ? opts.parent || (!opts.prepareParent && contextSources.find(function (s) {
        return kindOf(s) === 'cf' || isConfigurationExport(s);
    })) : undefined;
    if (!config && kind !== 'epf' && kind !== 'erf') throw new Error('Неизвестный вид файла: ' + file);
    var proof = null;
    if (opts.versionProof !== undefined) {
        if (opts.source) throw new Error('Снимок версий применим только при сборке без --source.');
        proof = JSON.parse(fs.readFileSync(opts.versionProof, 'utf8'));
        var version = config ? kind === 'cfe' ? 2 : 1 : 3;
        if (!proof || proof.version !== version || !/^(83|85|854)$/.test(proof.format) ||
            !proof.files || Array.isArray(proof.files) || typeof proof.files !== 'object' ||
            (config ? !Object.hasOwn(proof.files, 'Configuration.xml') || !Object.hasOwn(proof.files, 'ConfigDumpInfo.xml') : proof.kind !== kind)) {
            throw new Error('Некорректный снимок версий.');
        }
        if (opts.format && proof.format !== opts.format) throw new Error('Формат сборки отличается от формата снимка версий.');
        if (proof.moduleLineEndings !== undefined && (!proof.moduleLineEndings ||
            Array.isArray(proof.moduleLineEndings) || typeof proof.moduleLineEndings !== 'object' ||
            !Object.entries(proof.moduleLineEndings).every(function ([name, endings]) {
                return /\.bsl$/i.test(name) && Object.hasOwn(proof.files, name) && Array.isArray(endings) && endings.length > 0 &&
                    endings.every(function (line, index) { return Number.isSafeInteger(line) && line >= 0 && (!index || line > endings[index - 1]); });
            }))) throw new Error('Некорректные окончания строк модулей в снимке версий.');
        if (proof.deletedObjects !== undefined && (kind !== 'cf' || typeof proof.deletedObjects !== 'string' ||
            !require('./v8-cf-export.js')._.deletedObjectsRecord(proof.deletedObjects))) {
            throw new Error('Некорректный список удалённых объектов в снимке версий CF.');
        }
        if (proof.configurationVersion !== undefined && (kind !== 'cf' ||
            !require('./v8-cf-export.js')._.configurationVersionRecord(proof.configurationVersion?.record, proof.configurationVersion?.stamp, proof.format))) {
            throw new Error('Некорректная запись версии конфигурации в снимке CF.');
        }
        var guid = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}';
        /* one vendor: an object (a name); several (bsl-build-sources#9): a list of them */
        var omittedArchives = vendorList(proof.omittedVendorArchive);
        if (proof.omittedVendorArchive !== undefined &&
            (kind !== 'cf' || proof.vendorStream !== undefined || !Object.hasOwn(proof.files, 'Ext/ParentConfigurations.bin') || !omittedArchives ||
             !omittedArchives.every(function (name) { return typeof name === 'string' && new RegExp('^' + guid + '\\.' + guid + '$').test(name); }))) {
            throw new Error('Некорректный пропущенный архив поставщика в снимке CF.');
        }
        if (proof.vendorStream !== undefined) {
            var vendors = vendorList(proof.vendorStream);
            if (kind !== 'cf' || !vendors || !vendors.every(function (vendor) {
                return vendor && typeof vendor.path === 'string' && /^Ext\/ParentConfigurations\/[^/]+\.cf$/.test(vendor.path) &&
                    Object.hasOwn(proof.files, vendor.path) && typeof vendor.name === 'string' &&
                    new RegExp('^' + guid + '\\.' + guid + '$').test(vendor.name) && typeof vendor.digest === 'string' &&
                    /^[0-9a-f]{64}$/.test(vendor.digest) && typeof vendor.stamp === 'string' && new RegExp('^' + guid + '$').test(vendor.stamp);
            })) {
                throw new Error('Некорректная версия потока конфигурации поставщика в снимке CF.');
            }
        }
        if (proof.streams !== undefined && (kind !== 'cfe' || !proof.streams || Array.isArray(proof.streams) ||
            typeof proof.streams !== 'object' || !Object.keys(proof.streams).length ||
            !Object.entries(proof.streams).every(function ([name, hash]) {
                return name && name !== 'configinfo' && (hash === null || typeof hash === 'string' && /^[0-9a-f]{64}$/.test(hash));
            }))) throw new Error('Некорректные хеши потоков в снимке версий CFE.');
        if (proof.entryTimestamps !== undefined && (!config || !validEntryTimestamps(proof.entryTimestamps) ||
            (kind === 'cf' ? !Object.hasOwn(proof.entryTimestamps, 'versions') :
                !matchesContainerEntryNames(Object.keys(proof.entryTimestamps), proof.streams, 'configinfo')))) {
            throw new Error('Некорректные метки времени контейнера в снимке версий.');
        }
        if (proof.containerHeader !== undefined && (!config || !proof.containerHeader ||
            ![proof.containerHeader.version, proof.containerHeader.reserved].every(function (field) {
                return Number.isInteger(field) && field >= 0 && field <= 0xffffffff;
            }))) throw new Error('Некорректный заголовок контейнера в снимке версий.');
        if (proof.storageOrder !== undefined && (!config || !matchesContainerEntryNames(proof.storageOrder,
            kind === 'cf' ? proof.entryTimestamps : proof.streams, kind === 'cfe' ? 'configinfo' : undefined))) {
            throw new Error('Некорректный порядок размещения элементов в снимке версий.');
        }
        if (proof.tocPageSize !== undefined && (kind !== 'cf' || proof.tocPageSize !== 65536 || !proof.storageOrder)) {
            throw new Error('Некорректный размер страницы оглавления в снимке версий CF.');
        }
        if (proof.cfStreamDigests !== undefined && (kind !== 'cf' || !proof.cfStreamDigests ||
            typeof proof.cfStreamDigests !== 'object' || Array.isArray(proof.cfStreamDigests) ||
            !Object.entries(proof.cfStreamDigests).every(function ([name, pair]) {
                return name && Array.isArray(pair) && pair.length === 2 &&
                    pair.every(function (hash) { return typeof hash === 'string' && /^[0-9a-f]{64}$/.test(hash); });
            }))) throw new Error('Некорректные хеши потоков CF в снимке версий.');
        if (proof.cfRootSignature !== undefined && (kind !== 'cf' || !proof.cfStreamDigests?.root ||
            !validRootSignature(proof.cfRootSignature, true))) {
            throw new Error('Некорректная подпись корневого указателя CF в снимке версий.');
        }
        if (proof.cfReferenceOrders !== undefined && (kind !== 'cf' || !proof.cfReferenceOrders ||
            Array.isArray(proof.cfReferenceOrders) || typeof proof.cfReferenceOrders !== 'object' ||
            !Object.entries(proof.cfReferenceOrders).every(function ([name, order]) {
                return /^[0-9a-f-]{36}\.[1f]$/.test(name) && Object.hasOwn(proof.cfStreamDigests || {}, name) &&
                    require('./v8-record-layout.js').validCfReferenceOrder(order, name.endsWith('.1'));
            }))) throw new Error('Некорректный порядок ссылок в снимке версий CF.');
        if (proof.cfModuleLayouts !== undefined) {
            var validModuleLayout = require('./v8-module-layout.js').validLayout;
            if (kind !== 'cf' || !proof.cfModuleLayouts || typeof proof.cfModuleLayouts !== 'object' ||
                Array.isArray(proof.cfModuleLayouts) || !Object.entries(proof.cfModuleLayouts).every(function ([name, layout]) {
                    return /^[0-9a-f-]{36}\.[0-9a-f]+$/.test(name) && Object.hasOwn(proof.cfStreamDigests || {}, name) &&
                        layout?.parent === undefined && layout?.segments === undefined &&
                        validModuleLayout(layout);
                })) throw new Error('Некорректное описание модуля CF в снимке версий.');
        }
        if (proof.cfLegacyStyleLayouts !== undefined && (kind !== 'cf' || !proof.cfLegacyStyleLayouts ||
            typeof proof.cfLegacyStyleLayouts !== 'object' || Array.isArray(proof.cfLegacyStyleLayouts) ||
            !Object.entries(proof.cfLegacyStyleLayouts).every(function ([name, layout]) {
                return /^[0-9a-f-]{36}\.0$/.test(name) && Object.hasOwn(proof.cfStreamDigests || {}, name) &&
                    require('./v8-cf-build.js')._.validCfLegacyStyleLayout(layout);
            }))) throw new Error('Некорректное описание стиля CF в снимке версий.');
        if (proof.cfCharacteristicPredefinedLayouts !== undefined && (kind !== 'cf' || !proof.cfCharacteristicPredefinedLayouts ||
            typeof proof.cfCharacteristicPredefinedLayouts !== 'object' || Array.isArray(proof.cfCharacteristicPredefinedLayouts) ||
            !Object.entries(proof.cfCharacteristicPredefinedLayouts).every(function ([name, layout]) {
                return /^[0-9a-f-]{36}\.7$/.test(name) && Object.hasOwn(proof.cfStreamDigests || {}, name) &&
                    require('./v8-cf-build.js')._.validCfCharacteristicPredefinedLayout(layout);
            }))) throw new Error('Некорректное описание предопределённых характеристик CF в снимке версий.');
        if (proof.cfVersionSystemStamps !== undefined && (kind !== 'cf' || !proof.cfStreamDigests?.versions ||
            !Array.isArray(proof.cfVersionSystemStamps) || proof.cfVersionSystemStamps.length !== 3 ||
            !proof.cfVersionSystemStamps.every(function (stamp) {
                return typeof stamp === 'string' && new RegExp('^' + guid + '$').test(stamp);
            }))) throw new Error('Некорректные служебные версии потоков CF в снимке версий.');
        for (var field of ['cfLegacyReportStreams', 'cfLegacyFormStreams']) {
            var legacyStreams = proof[field];
            if (legacyStreams !== undefined && (kind !== 'cf' || !Array.isArray(legacyStreams) ||
                new Set(legacyStreams).size !== legacyStreams.length ||
                !legacyStreams.every(function (id) {
                    return typeof id === 'string' && new RegExp('^' + guid + '$').test(id) && Object.hasOwn(proof.cfStreamDigests || {}, id);
                }))) throw new Error('Некорректный список старых дескрипторов CF в снимке версий: ' + field);
        }
        if (proof.cfEmptyFormSettingsStreams !== undefined && (kind !== 'cf' || !Array.isArray(proof.cfEmptyFormSettingsStreams) ||
            new Set(proof.cfEmptyFormSettingsStreams).size !== proof.cfEmptyFormSettingsStreams.length ||
            !proof.cfEmptyFormSettingsStreams.every(function (id) {
                return typeof id === 'string' && new RegExp('^' + guid + '\\.0$').test(id) && Object.hasOwn(proof.cfStreamDigests || {}, id);
            }))) throw new Error('Некорректный список пустых настроек форм CF в снимке версий.');
        if (proof.cfObjectLayouts !== undefined && (kind !== 'cf' || !proof.cfObjectLayouts ||
            Array.isArray(proof.cfObjectLayouts) || typeof proof.cfObjectLayouts !== 'object' ||
            !Object.entries(proof.cfObjectLayouts).every(function ([name, layout]) {
                var identifier = new RegExp('^' + guid + '$');
                if (!identifier.test(name) || !Object.hasOwn(proof.cfStreamDigests || {}, name)) return false;
                if (layout?.kind === 'StyleItem') return layout.members === undefined;
                return (layout?.kind === 'Enum' || layout?.kind === 'DataProcessor') &&
                    Array.isArray(layout.members) && layout.members.length && new Set(layout.members).size === layout.members.length &&
                    layout.members.every(function (id) { return typeof id === 'string' && identifier.test(id); });
            }))) throw new Error('Некорректная разметка дескрипторов CF в снимке версий.');
        if (proof.cfLegacyDescriptors !== undefined && (kind !== 'cf' || !proof.cfLegacyDescriptors ||
            Array.isArray(proof.cfLegacyDescriptors) || typeof proof.cfLegacyDescriptors !== 'object' ||
            !Object.entries(proof.cfLegacyDescriptors).every(function ([name, layout]) {
                return new RegExp('^' + guid + '$').test(name) && Object.hasOwn(proof.cfStreamDigests || {}, name) &&
                    require('./v8-cf-build.js')._.validCfLegacyDescriptor(layout);
            }))) throw new Error('Некорректная разметка старых дескрипторов CF в снимке версий.');
        if (proof.cfFormLayouts !== undefined && (kind !== 'cf' || !proof.cfFormLayouts ||
            Array.isArray(proof.cfFormLayouts) || typeof proof.cfFormLayouts !== 'object' ||
            !Object.entries(proof.cfFormLayouts).every(function ([name, layout]) {
                return new RegExp('^' + guid + '\\.0$').test(name) && Object.hasOwn(proof.cfStreamDigests || {}, name) &&
                    validCfBraceLayout(layout);
            }))) throw new Error('Некорректная разметка форм CF в снимке версий.');
        if (proof.cfDescriptorLayouts !== undefined && (kind !== 'cf' || !proof.cfDescriptorLayouts ||
            Array.isArray(proof.cfDescriptorLayouts) || typeof proof.cfDescriptorLayouts !== 'object' ||
            !Object.entries(proof.cfDescriptorLayouts).every(function ([name, layout]) {
                return new RegExp('^' + guid + '(?:\\.[b78])?$').test(name) && Object.hasOwn(proof.cfStreamDigests || {}, name) && validCfBraceLayout(layout);
            }))) throw new Error('Некорректная разметка записей метаданных CF в снимке версий.');
        if (proof.cfPictureBase64Tails !== undefined && (kind !== 'cf' || !Array.isArray(proof.cfPictureBase64Tails) ||
            new Set(proof.cfPictureBase64Tails).size !== proof.cfPictureBase64Tails.length ||
            !proof.cfPictureBase64Tails.every(function (name) {
                return typeof name === 'string' && new RegExp('^' + guid + '\\.[012c]$').test(name) &&
                    Object.hasOwn(proof.cfStreamDigests || {}, name);
            }))) throw new Error('Некорректный список переносов Base64 у картинок CF в снимке версий.');
        if (proof.cfAggregateLayouts !== undefined && (kind !== 'cf' || !proof.cfAggregateLayouts ||
            Array.isArray(proof.cfAggregateLayouts) || typeof proof.cfAggregateLayouts !== 'object' ||
            !Object.entries(proof.cfAggregateLayouts).every(function ([name, layout]) {
                return new RegExp('^' + guid + '\\.3$').test(name) && Object.hasOwn(proof.cfStreamDigests || {}, name) &&
                    require('./v8-cf-build.js')._.validCfAggregateLayout(layout);
            }))) throw new Error('Некорректная разметка агрегатов CF в снимке версий.');
        if (proof.cfCatalogPredefinedLayouts !== undefined && (kind !== 'cf' || !proof.cfCatalogPredefinedLayouts ||
            Array.isArray(proof.cfCatalogPredefinedLayouts) || typeof proof.cfCatalogPredefinedLayouts !== 'object' ||
            !Object.entries(proof.cfCatalogPredefinedLayouts).every(function ([name, layout]) {
                return new RegExp('^' + guid + '\\.1c$').test(name) && Object.hasOwn(proof.cfStreamDigests || {}, name) &&
                    require('./v8-cf-build.js')._.validCfCatalogPredefinedLayout(layout);
            }))) throw new Error('Некорректная разметка предопределённых элементов справочников CF в снимке версий.');
        if (proof.cfTemplateLayouts !== undefined && (kind !== 'cf' || !proof.cfTemplateLayouts ||
            Array.isArray(proof.cfTemplateLayouts) || typeof proof.cfTemplateLayouts !== 'object' ||
            !Object.entries(proof.cfTemplateLayouts).every(function ([name, layout]) {
                return new RegExp('^' + guid + '\\.0$').test(name) && Object.hasOwn(proof.cfStreamDigests || {}, name) &&
                    (['dcs-xml', 'dcs-plain-xml', 'appearance-template-xml', 'html-template'].includes(layout?.serializer) || layout?.spreadsheet !== undefined) && !layout?.parent &&
                    require('./v8-record-layout.js').validLayout(layout);
            }))) throw new Error('Некорректная разметка макетов CF в снимке версий.');
        if (proof.cfHelpLayouts !== undefined && (kind !== 'cf' || !proof.cfHelpLayouts ||
            Array.isArray(proof.cfHelpLayouts) || typeof proof.cfHelpLayouts !== 'object' ||
            !Object.entries(proof.cfHelpLayouts).every(function ([name, layout]) {
                return new RegExp('^' + guid + '\\.[0-9]+$').test(name) && Object.hasOwn(proof.cfStreamDigests || {}, name) &&
                    layout?.serializer === 'html-template' && require('./v8-record-layout.js').validLayout(layout);
            }))) throw new Error('Некорректная разметка справки CF в снимке версий.');
        if (proof.cfRegisterResources !== undefined && (kind !== 'cf' || !proof.cfRegisterResources ||
            Array.isArray(proof.cfRegisterResources) || typeof proof.cfRegisterResources !== 'object' ||
            !Object.entries(proof.cfRegisterResources).every(function ([name, ids]) {
                var identifier = new RegExp('^' + guid + '$');
                return identifier.test(name) && Object.hasOwn(proof.cfStreamDigests || {}, name) &&
                    Array.isArray(ids) && ids.length && new Set(ids).size === ids.length &&
                    ids.every(function (id) { return typeof id === 'string' && identifier.test(id); });
            }))) throw new Error('Некорректный список ресурсов регистров CF в снимке версий.');
        if (proof.cfRoleLayouts !== undefined && (kind !== 'cf' || !proof.cfRoleLayouts || Array.isArray(proof.cfRoleLayouts) ||
            typeof proof.cfRoleLayouts !== 'object' || !Object.entries(proof.cfRoleLayouts).every(function ([name, layout]) {
                return new RegExp('^' + guid + '\\.0$').test(name) && Object.hasOwn(proof.cfStreamDigests || {}, name) &&
                    require('./v8-record-layout.js').validCfRoleLayout(layout);
            }))) throw new Error('Некорректный порядок строк прав CF в снимке версий.');
        if (proof.cfRootLayout !== undefined) {
            var rootLayout = proof.cfRootLayout;
            if (kind !== 'cf' || !rootLayout || typeof rootLayout.name !== 'string' ||
                !new RegExp('^' + guid + '$').test(rootLayout.name) || !Object.hasOwn(proof.cfStreamDigests || {}, rootLayout.name) ||
                !require('./v8-record-layout.js').validCfRootLayout(rootLayout.layout)) {
                throw new Error('Некорректная разметка корневой записи CF в снимке версий.');
            }
        }
        if (proof.cfPhysicalLayout !== undefined && (kind !== 'cf' || !CfPhysicalLayout.valid(proof.cfPhysicalLayout))) {
            throw new Error('Некорректное физическое размещение страниц CF в снимке версий.');
        }
        if (proof.extensionPhysicalLayout !== undefined && (kind !== 'cfe' || !CfPhysicalLayout.valid(proof.extensionPhysicalLayout))) {
            throw new Error('Некорректное физическое размещение страниц CFE в снимке версий.');
        }
        if (proof.extensionConfigInfo !== undefined && (kind !== 'cfe' || !validExtensionConfigInfo(proof.extensionConfigInfo, proof.streams))) {
            throw new Error('Некорректный configinfo в снимке версий CFE.');
        }
        if (proof.interleavedToc !== undefined && (!config || proof.interleavedToc !== true || !proof.storageOrder ||
            (kind === 'cf' && !proof.tocPageSize))) {
            throw new Error('Некорректное размещение оглавления в снимке версий.');
        }
        for (var [legacy, location] of [['legacyCommonModules', /^CommonModules\/[^/]+\.xml$/],
            ['legacyCommonPictures', /^CommonPictures\/[^/]+\.xml$/], ['legacyStyleItems', /^StyleItems\/[^/]+\.xml$/]]) {
            var descriptors = proof[legacy];
            if (descriptors !== undefined && (kind !== 'cf' || !descriptors ||
                Array.isArray(descriptors) || typeof descriptors !== 'object' ||
                !Object.entries(descriptors).every(function (entry) {
                    return location.test(entry[0]) && Object.hasOwn(proof.files, entry[0]) &&
                    Array.isArray(entry[1]) && entry[1].every(function (id) {
                        return typeof id === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id);
                    });
                }))) throw new Error('Некорректное описание старых записей в снимке версий CF: ' + legacy);
        }
        if (proof.legacyCommandGroups !== undefined && (kind !== 'cf' || !Array.isArray(proof.legacyCommandGroups) ||
            new Set(proof.legacyCommandGroups).size !== proof.legacyCommandGroups.length ||
            !proof.legacyCommandGroups.every(function (name) {
                return typeof name === 'string' && /^CommandGroups\/[^/]+\.xml$/.test(name) && Object.hasOwn(proof.files, name);
            }))) throw new Error('Некорректное описание групп команд в снимке версий CF.');
        if (proof.zeroCommandGroupHashes !== undefined && (kind !== 'cf' || proof.format !== '854' ||
            !proof.zeroCommandGroupHashes || Array.isArray(proof.zeroCommandGroupHashes) ||
            typeof proof.zeroCommandGroupHashes !== 'object' ||
            !Object.entries(proof.zeroCommandGroupHashes).every(function ([name, hash]) {
                return proof.legacyCommandGroups?.includes(name) && typeof hash === 'string' && /^[0-9a-f]{64}$/.test(hash);
            }))) throw new Error('Некорректные хеши групп команд с нулевой версией в снимке CF.');
        if (proof.zeroHelpHashes !== undefined && (kind !== 'cf' || proof.format !== '854' ||
            !proof.zeroHelpHashes || Array.isArray(proof.zeroHelpHashes) || typeof proof.zeroHelpHashes !== 'object' ||
            !Object.entries(proof.zeroHelpHashes).every(function ([id, hash]) {
                return /^[0-9a-f-]{36}\.[0-9a-f]+$/.test(id) && typeof hash === 'string' && /^[0-9a-f]{64}$/.test(hash);
            }))) throw new Error('Некорректные хеши справки с нулевой версией в снимке CF.');
        if (proof.spreadsheetRows !== undefined && (kind !== 'cf' || !proof.spreadsheetRows ||
            Array.isArray(proof.spreadsheetRows) || typeof proof.spreadsheetRows !== 'object' ||
            !Object.entries(proof.spreadsheetRows).every(function (entry) {
                return /\/Ext\/Template\.xml$/.test(entry[0]) && Object.hasOwn(proof.files, entry[0]) &&
                    validSpreadsheetRows(entry[1]);
            }))) throw new Error('Некорректное описание строк макетов в снимке версий CF.');
        if (proof.wsdlNamespaceLayouts !== undefined) {
            var validWsdlLayout = require('./v8-cf-export.js')._.validWsdlNamespaceLayout;
            if (!proof.wsdlNamespaceLayouts || Array.isArray(proof.wsdlNamespaceLayouts) ||
                typeof proof.wsdlNamespaceLayouts !== 'object' ||
                !Object.entries(proof.wsdlNamespaceLayouts).every(function ([name, layout]) {
                    return /^WSReferences\/[^/]+\/Ext\/WSDefinition\.xml$/.test(name) &&
                        Object.hasOwn(proof.files, name) && validWsdlLayout(layout);
                })) throw new Error('Некорректное описание пространств имён WSDL в снимке версий.');
        }
        if (proof.dcsPictureCollisions !== undefined) {
            var collisions = proof.dcsPictureCollisions;
            if (!['85', '854'].includes(proof.format) || !collisions || Array.isArray(collisions) || typeof collisions !== 'object' ||
                !Object.entries(collisions).every(function ([name, pictures]) {
                    return /\/Ext\/Template\.xml$/.test(name) && Object.hasOwn(proof.files, name) &&
                        pictures && !Array.isArray(pictures) && typeof pictures === 'object' &&
                        Object.entries(pictures).every(function ([file, values]) {
                            return /^value\.[a-z0-9]+$/i.test(file) && Object.hasOwn(proof.files, name.slice(0, -4) + '/' + file) &&
                                Array.isArray(values) && values.length > 1 && values.at(-1) === null && values.some(Boolean) &&
                                values.every(function (value) {
                                    return value === null || (typeof value === 'string' && value.length % 4 === 0 &&
                                        /^[A-Za-z0-9+/]+={0,2}$/.test(value));
                                });
                        });
                })) throw new Error('Некорректное описание картинок СКД в снимке версий.');
        }
        // Retain the original snapshot key for role records not fully represented in XML.
        if (proof.lineNumberRights !== undefined && (kind !== 'cf' || !proof.lineNumberRights ||
            Array.isArray(proof.lineNumberRights) || typeof proof.lineNumberRights !== 'object' ||
            !Object.entries(proof.lineNumberRights).every(function ([name, rights]) {
                return /^Roles\/[^/]+\/Ext\/Rights\.xml$/.test(name) && Object.hasOwn(proof.files, name) &&
                    Array.isArray(rights) && rights.length > 0 && rights.every(function (right) {
                        var role = require('./v8-cf-export.js')._;
                        return role.hiddenRoleRight(right) || role.staleConfigurationRoleRight(right);
                    });
            }))) throw new Error('Некорректное описание скрытых прав в снимке версий CF.');
        if (proof.unresolvedRoleRights !== undefined && kind === 'cfe' && !parentSource) {
            throw new Error('Для записей прав на отсутствующие объекты в снимке CFE требуется --parent.');
        }
        if (proof.unresolvedRoleRights !== undefined && (!proof.unresolvedRoleRights ||
            Array.isArray(proof.unresolvedRoleRights) || typeof proof.unresolvedRoleRights !== 'object' ||
            !Object.entries(proof.unresolvedRoleRights).every(function ([name, rows]) {
                return /^Roles\/[^/]+\/Ext\/Rights\.xml$/.test(name) && Object.hasOwn(proof.files, name) &&
                    Array.isArray(rows) && rows.length > 0 && rows.every(function (entry, index) {
                        return Array.isArray(entry) && entry.length === 2 && Number.isSafeInteger(entry[0]) &&
                            entry[0] >= 0 && (index === 0 || entry[0] > rows[index - 1][0]) &&
                            require('./v8-cf-export.js')._.unresolvedRoleRight(entry[1], kind === 'cfe');
                    });
            }))) throw new Error('Некорректные записи прав на отсутствующие объекты в снимке версий.');
        if (proof.unresolvedExchangeContent !== undefined && (kind !== 'cf' || !proof.unresolvedExchangeContent ||
            Array.isArray(proof.unresolvedExchangeContent) || typeof proof.unresolvedExchangeContent !== 'object' ||
            !Object.entries(proof.unresolvedExchangeContent).every(function ([name, items]) {
                return /^ExchangePlans\/[^/]+\/Ext\/Content\.xml$/.test(name) && Object.hasOwn(proof.files, name) &&
                    require('./v8-cf-export.js')._.validExchangeContentOrder(items);
            }))) throw new Error('Некорректный состав плана обмена в снимке версий CF.');
        if (proof.extensionExchangeChanges !== undefined && (kind !== 'cfe' || !proof.extensionExchangeChanges ||
            Array.isArray(proof.extensionExchangeChanges) || typeof proof.extensionExchangeChanges !== 'object' ||
            !Object.entries(proof.extensionExchangeChanges).every(function ([name, rows]) {
                return /^ExchangePlans\/[^/]+\/Ext\/Content\.xml$/.test(name) && Object.hasOwn(proof.files, name) &&
                    require('./v8-cf-export.js')._.validExchangeContentOrder(rows, ['1', '2']);
            }))) throw new Error('Некорректные изменения состава плана обмена в снимке версий CFE.');
        if (proof.detachedFormFields !== undefined && (kind !== 'cf' || !proof.detachedFormFields ||
            typeof proof.detachedFormFields !== 'object' || Array.isArray(proof.detachedFormFields) ||
            !Object.entries(proof.detachedFormFields).every(function ([name, rows]) {
                return /\/Ext\/Form\.xml$/.test(name) && Object.hasOwn(proof.files, name) &&
                    require('./v8-form-export.js')._.validDetachedFormFields(rows);
            }))) throw new Error('Некорректные неразрешённые поля формы в снимке версий CF.');
        if (proof.spreadsheetGroupLevels !== undefined && (kind !== 'cf' || !proof.spreadsheetGroupLevels ||
            Array.isArray(proof.spreadsheetGroupLevels) || typeof proof.spreadsheetGroupLevels !== 'object' ||
            !Object.entries(proof.spreadsheetGroupLevels).every(function (entry) {
                return /\/Ext\/Template\.xml$/.test(entry[0]) && Object.hasOwn(proof.files, entry[0]) &&
                    Array.isArray(entry[1]) && entry[1].length && entry[1].every(function (level) {
                        return Number.isSafeInteger(level) && level >= 0;
                    });
            }))) throw new Error('Некорректные уровни групп макета в снимке версий CF.');
        if (proof.spreadsheetViewFlags !== undefined && (kind !== 'cf' || !proof.spreadsheetViewFlags ||
            typeof proof.spreadsheetViewFlags !== 'object' || Array.isArray(proof.spreadsheetViewFlags) ||
            !Object.entries(proof.spreadsheetViewFlags).every(function ([name, views]) {
                return /\/Ext\/Template\.xml$/.test(name) && Object.hasOwn(proof.files, name) && views &&
                    typeof views === 'object' && !Array.isArray(views) && Object.keys(views).length > 0 &&
                    Object.entries(views).every(function ([sheet, flags]) {
                        return (sheet === 'sheet' || sheet === 'base') && Array.isArray(flags) && flags.length === 3 &&
                            flags.every(function (flag) { return flag === 0 || flag === 1; });
                    });
            }))) throw new Error('Некорректные флаги вида макета в снимке версий CF.');
        if (proof.spreadsheetChartIds !== undefined) {
            var validChartIds = require('./v8-template-xml.js').validSpreadsheetChartIds;
            if (kind !== 'cf' || !proof.spreadsheetChartIds ||
                Array.isArray(proof.spreadsheetChartIds) || typeof proof.spreadsheetChartIds !== 'object' ||
                !Object.entries(proof.spreadsheetChartIds).every(function ([name, drawings]) {
                    return /\/Ext\/Template\.xml$/.test(name) && Object.hasOwn(proof.files, name) &&
                        drawings && typeof drawings === 'object' && !Array.isArray(drawings) &&
                        Object.keys(drawings).length > 0 && Object.entries(drawings).every(function ([id, layout]) {
                            return /^(?:base\/)?\d+$/.test(id) && validChartIds(layout) &&
                                layout.length === (proof.format === '854' ? 4 : 5);
                        });
                })) throw new Error('Некорректные номера рядов и точек диаграммы в снимке версий CF.');
        }
        if (proof.spreadsheetObjects !== undefined) {
            var objectRecord = require('./v8-template-xml.js').embeddedObjectRecord;
            if (!proof.spreadsheetObjects || Array.isArray(proof.spreadsheetObjects) ||
                typeof proof.spreadsheetObjects !== 'object' || !Object.entries(proof.spreadsheetObjects).every(function (entry) {
                    return /\/Ext\/Template\.xml$/.test(entry[0]) && Object.hasOwn(proof.files, entry[0]) &&
                        entry[1] && typeof entry[1] === 'object' && !Array.isArray(entry[1]) &&
                        Object.entries(entry[1]).every(function (object) { return /^\d+$/.test(object[0]) && objectRecord(object[1]); });
                })) throw new Error('Некорректное описание встроенных объектов в снимке версий.');
        }
        if (proof.predefinedCodeLengths !== undefined && (kind !== 'cf' || !proof.predefinedCodeLengths ||
            Array.isArray(proof.predefinedCodeLengths) || typeof proof.predefinedCodeLengths !== 'object' ||
            !Object.entries(proof.predefinedCodeLengths).every(function (entry) {
                return /^ChartsOfCharacteristicTypes\/[^/]+\/Ext\/Predefined\.xml$/.test(entry[0]) &&
                    Object.hasOwn(proof.files, entry[0]) && typeof entry[1] === 'string' && /^[1-9]\d*$/.test(entry[1]);
            }))) throw new Error('Некорректная длина кода предопределённых элементов в снимке версий CF.');
        if (proof.mobileCompanionSignature !== undefined && (kind !== 'cf' ||
            !Object.hasOwn(proof.files, 'Ext/MobileClientSignature.bin') ||
            proof.mobileCompanionSignature !== null && !derDsaSignature(proof.mobileCompanionSignature))) {
            throw new Error('Некорректное дополнение к подписи мобильного клиента в снимке версий CF.');
        }
        if (kind === 'cfe') {
            var validLayout = require('./v8-module-layout.js').validLayout;
            var validSegmentLayout = require('./v8-module-source-layout.js').validSegmentLayout;
            if (!proof.modules || Array.isArray(proof.modules) || typeof proof.modules !== 'object' ||
                !Object.entries(proof.modules).every(function (entry) {
                    var module = entry[1];
                    return /^[0-9a-f-]{36}\.[0-9a-f]+$/.test(entry[0]) &&
                        (module?.segments === undefined ? validLayout(module) : validSegmentLayout(module));
                })) throw new Error('Некорректные описания модулей в снимке версий CFE.');
            var validRecord = require('./v8-record-layout.js').validLayout;
            if (proof.records !== undefined && (!proof.records || Array.isArray(proof.records) || typeof proof.records !== 'object' ||
                !Object.entries(proof.records).every(function (entry) {
                    return /^[0-9a-f-]{36}(?:\.[0-9a-f]+)?$/.test(entry[0]) && validRecord(entry[1]);
                }))) throw new Error('Некорректные описания записей в снимке версий CFE.');
        }
    }
    var input = inputFiles ? null : lazyTree(dir, proof, config ? undefined : externalNames(dir, opts.root),
        proof ? proof.moduleLineEndings : opts.moduleLineEndings);
    var files = inputFiles || input.files;
    checkExportKind(files, kind, opts.root);
    if (!opts.format) checkExportVersion(files, config ? 'Configuration.xml' : opts.root);
    var format = opts.format || exportFormat(files, config ? null : opts.root), built;
    if (proof && proof.format !== format) throw new Error('Формат сборки отличается от формата снимка версий.');
    /* spreadsheet templates are built ahead in worker threads; a version proof checks every read, so it builds them in place */
    var templatePool = proof || inputFiles || process.env.V8PACK_WORKERS === '0' ? null : function (spec) {
        var pool = require('./v8-template-pool.js').start(dir, spec, opts.templatePoolOptions);
        if (pool) pools.push(pool);
        return pool;
    };
    /* the metadata context: --context=<sources>|auto; an extension takes its parent from it when --parent is not given.
     * --context-root: where "auto" searches when the export is a copy (a task's snapshot) of the one in the project */
    if (!config) {
        /* only the objects the export names by its types are read from the context */
        var context = contextSources.length ? await loadMetadataContext(contextSources, format, require('./v8-metadata-context.js').wantedOfTexts(
            Object.keys(files).filter(function (f) { return /\.xml$/i.test(f); }).map(function (f) {
                var v = files[f];
                return typeof v === 'string' ? v : v ? Buffer.from(v).toString('utf8') : '';
            }))) : null;
        /* with a context a configuration type (Kind.Name) it does not know is an error of its own: the platform would not know it either */
        var checkExternalNotes = !context ? opts.checkNotes : function (notes) {
            var unknown = notes.filter(function (n) { return /тип [^\s:]+:[A-Za-z]+\.\S+ не переводится/.test(n); });
            if (unknown.length) {
                throw Object.assign(new Error(unknown[0].replace(/ не переводится$/, '') + ' — нет в контексте метаданных ' + contextSources.join('; ') +
                    (unknown.length > 1 ? ' (таких типов: ' + unknown.length + ')' : '')), { code: 'OWN_PACK_CONTEXT_TYPE', notes: unknown });
            }
            if (opts.checkNotes) opts.checkNotes(notes);
        };
        built = await require('./v8-build.js').buildExternal(files, { format: format, deflateRaw: deflateRawAsync, deflateConcurrency: 8, like: opts.like,
            requireComplete: opts.requireComplete || !!proof, checkNotes: checkExternalNotes, templatePool: templatePool, context: context,
            spreadsheetObjects: proof?.spreadsheetObjects });
        if (context) checkExternalNotes(built.notes || []);
        if (proof && built.notes?.length) {
            throw Object.assign(new Error(built.notes[0]), { code: 'OWN_PACK_INCOMPLETE', notes: built.notes });
        }
    } else {
        var o = { format: format, compactStreams: !opts.source, requirePropertyRoundtrip: opts.requirePropertyRoundtrip, templatePool: templatePool }, src = null, parent = null;
        /* a third of a big CF's build is deflate: in worker threads beside the build (the same bytes) */
        if (!proof && process.env.V8PACK_WORKERS !== '0') o.deflatePool = function () {
            var pool = require('./v8-deflate-pool.js').start();
            pools.push(pool);
            return pool;
        };
        if (proof) o.wsdlNamespaceLayouts = proof.wsdlNamespaceLayouts;
        o.spreadsheetObjects = proof ? proof.spreadsheetObjects : opts.spreadsheetObjects;
        o.unresolvedRoleRights = proof ? proof.unresolvedRoleRights : opts.unresolvedRoleRights;
        o.dcsPictureCollisions = proof ? proof.dcsPictureCollisions : opts.dcsPictureCollisions;
        if (kind === 'cf' && opts.writeCf) o.writeCf = function (prefix, entries, options) {
            return opts.writeCf(prefix, entries, options, proof?.cfPhysicalLayout);
        };
        if (proof) {
            o.entryTimestamps = proof.entryTimestamps;
            o.containerHeader = proof.containerHeader;
            o.storageOrder = proof.storageOrder;
            o.tocPageSize = proof.tocPageSize;
            o.interleavedToc = proof.interleavedToc;
            o.cfStreamDigests = proof.cfStreamDigests;
            o.cfModuleLayouts = proof.cfModuleLayouts;
            o.cfVersionSystemStamps = proof.cfVersionSystemStamps;
            o.cfRootSignature = proof.cfRootSignature;
            o.cfReferenceOrders = proof.cfReferenceOrders;
            o.cfRootLayout = proof.cfRootLayout;
            o.cfLegacyReportStreams = proof.cfLegacyReportStreams;
            o.cfLegacyFormStreams = proof.cfLegacyFormStreams;
            o.cfEmptyFormSettingsStreams = proof.cfEmptyFormSettingsStreams;
            o.cfRegisterResources = proof.cfRegisterResources;
            o.cfTemplateLayouts = proof.cfTemplateLayouts;
            o.cfHelpLayouts = proof.cfHelpLayouts;
            o.cfFormLayouts = proof.cfFormLayouts;
            o.cfObjectLayouts = proof.cfObjectLayouts;
            o.cfLegacyDescriptors = proof.cfLegacyDescriptors;
            o.cfDescriptorLayouts = proof.cfDescriptorLayouts;
            o.cfPictureBase64Tails = proof.cfPictureBase64Tails;
            o.cfAggregateLayouts = proof.cfAggregateLayouts;
            o.cfCatalogPredefinedLayouts = proof.cfCatalogPredefinedLayouts;
            o.cfCharacteristicPredefinedLayouts = proof.cfCharacteristicPredefinedLayouts;
            o.cfLegacyStyleLayouts = proof.cfLegacyStyleLayouts;
            o.cfRoleLayouts = proof.cfRoleLayouts;
        }
        o.checkNotes = opts.checkNotes;
        o.requireComplete = opts.requireComplete;
        if (kind === 'cf' && !opts.source && opts.stageParent) {
            o.stageParent = async function (relative, name) {
                var staged = await opts.stageParent(relative, name, proof?.files[relative]);
                input.markVerified(relative);
                var vendor = (vendorList(proof?.vendorStream) || []).find(function (v) { return v.path === relative && v.name === name; });
                /* the stream as the snapshot has it: its stamp, and the root's signature may stay */
                if (vendor && vendor.digest === staged.digest.toString('hex')) { staged.version = vendor.stamp; staged.exact = true; }
                return staged;
            };
        }
        if (proof && kind === 'cf') {
            o.retainIndexedVersions = true;
            o.omittedVendorArchive = proof.omittedVendorArchive;
            o.deletedObjects = proof.deletedObjects;
            o.configurationVersion = proof.configurationVersion;
            o.spreadsheetRows = proof.spreadsheetRows;
            o.spreadsheetGroupLevels = proof.spreadsheetGroupLevels;
            o.spreadsheetChartIds = proof.spreadsheetChartIds;
            o.spreadsheetViewFlags = proof.spreadsheetViewFlags;
            o.detachedFormFields = proof.detachedFormFields;
            o.legacyCommonModules = proof.legacyCommonModules;
            o.legacyCommonPictures = proof.legacyCommonPictures;
            o.legacyCommandGroups = proof.legacyCommandGroups;
            o.zeroCommandGroupHashes = proof.zeroCommandGroupHashes;
            o.zeroHelpHashes = proof.zeroHelpHashes;
            o.legacyStyleItems = proof.legacyStyleItems;
            o.lineNumberRights = proof.lineNumberRights;
            o.unresolvedExchangeContent = proof.unresolvedExchangeContent;
            o.predefinedCodeLengths = proof.predefinedCodeLengths;
            if (proof.mobileCompanionSignature !== undefined) {
                o.mobileCompanionRecord = mobileCompanionRecord(files['Ext/MobileClientSignature.bin'], proof.mobileCompanionSignature);
                if (!o.mobileCompanionRecord) throw new Error('Дополнение к подписи мобильного клиента не соответствует записи подписи.');
            }
        }
        if (kind === 'cfe') {
            o.moduleLayouts = proof ? proof.modules : opts.moduleLayouts;
            o.extensionExchangeChanges = proof ? proof.extensionExchangeChanges : opts.extensionExchangeChanges;
            if (proof) {
                o.recordLayouts = proof.records;
                o.extensionStreamHashes = proof.streams;
                o.extensionConfigInfo = proof.extensionConfigInfo;
            }
            o.detachedVersionProof = !!proof || opts.describingVersionProof === true;
        }
        var parentStreams = referencedParentStreams(o.recordLayouts, o.moduleLayouts);
        var parentIsExport = parentSource && fs.statSync(parentSource).isDirectory();
        if (kind === 'cfe' && opts.prepareParent) o.parentPrepared = await opts.prepareParent(format);
        else if (parentIsExport) o.parentPrepared = await parentPreparedFromExport(parentSource, format, adoptedOfExport(dir),
            parentStreams.size || opts.describingVersionProof ? parentStreams : undefined,
            require('./v8-metadata-context.js').wantedOfTexts(Object.keys(files).filter(function (f) { return /\.xml$/i.test(f); }).map(function (f) {
                var v = files[f];
                return typeof v === 'string' ? v : v ? Buffer.from(v).toString('utf8') : '';
            })));
        try {
            if (opts.source) src = openReader(opts.source);
            if (src) o.versionSource = C.openCfReader(src.reader, { checkLayout: opts.requireComplete }).payload;
            if (proof && parentStreams.size && !parentSource) throw new Error('Для ссылок в снимке версий CFE требуется --parent.');
            if (parentIsExport && parentStreams.size) {
                var payload = o.parentPrepared?.parentPayload;
                for (var stream of parentStreams) {
                    if (payload?.has(stream)) continue;
                    var message = 'В XML-выгрузке родителя отсутствует поток ' + stream + ', требуемый снимком CFE.';
                    throw Object.assign(new Error(message), { code: 'OWN_PACK_INCOMPLETE', notes: [message] });
                }
                o.readParentRecord = function (stream) { return readParentRecord(payload, stream); };
            } else if (parentSource && !parentIsExport && (parentStreams.size || !opts.prepareParent)) {
                parent = openReader(parentSource);
                var box = C.openCfReader(parent.reader, { checkLayout: opts.requireComplete }).payload;
                if (!opts.prepareParent) o.parentPrepared = await prepareParent(box, format);
                if (parentStreams.size) o.readParentRecord = function (stream) { return readParentRecord(box, stream); };
            }
            built = await require('./v8-cf-build.js').buildConfiguration(files, o);
        } finally {
            if (src) fs.closeSync(src.fd);
            if (parent) fs.closeSync(parent.fd);
        }
    }
    // Inputs not used by the codec still belong to the proof. Check them before publishing.
    input?.verifyRemaining();
    if (opts.requireComplete && proof?.streams) checkPackedExtensionStreams(built.bytes, proof.streams, opts.checkNotes);
    if (proof?.extensionPhysicalLayout) {
        var payload = C.openCf(built.bytes).payload, physicalBytes;
        var entries = payload.entries.map(function (entry) { return { name: entry.name, data: payload.read(entry) }; });
        var restored = CfPhysicalLayout.replay(Buffer.alloc(0), entries, proof.extensionPhysicalLayout, {
            resize: function (size) { physicalBytes = Buffer.alloc(size); },
            write: function (at, bytes) { physicalBytes.set(bytes, at); }
        }, 32);
        if (restored !== undefined) built.bytes = physicalBytes;
        else if (opts.requireComplete) throw new Error('Физическое размещение собранного CFE отличается от снимка версий.');
    }
    return opts.describingVersionProof ? { built: built, format: format, files: files, parentPayload: o?.parentPrepared?.parentPayload } : { built: built, format: format };
}
async function packDir(dir, file, opts) {
    var staged = [], output;
    function tap(hash) {
        return new Transform({ transform: function (chunk, encoding, done) { hash.update(chunk); done(null, chunk); } });
    }
    function vendorDeflater(level) {
        var pako = require('./pako.min.js');
        var compressor = new pako.Deflate({ raw: true, level: level, memLevel: 9, chunkSize: 1 << 18 });
        function compress(chunk, finish, done) {
            try {
                if (!compressor.push(chunk, finish)) throw new Error(compressor.msg || 'Не удалось сжать конфигурацию поставщика.');
                done();
            } catch (error) {
                done(error);
            }
        }
        var stream = new Transform({
            transform: function (chunk, encoding, done) { compress(chunk, false, done); },
            flush: function (done) { compress(new Uint8Array(0), true, done); },
        });
        compressor.onData = function (chunk) { stream.push(chunk); };
        return stream;
    }
    function checkNotes(notes) {
        if (opts.requireComplete && notes.length) {
            throw Object.assign(new Error(notes[0] + (notes.length > 1 ? ' (замечаний: ' + notes.length + ')' : '')),
                { code: 'OWN_PACK_INCOMPLETE', notes: notes.slice() });
        }
    }
    async function stageParent(relative, name, expectedHash) {
        var source = openReader(path.join(dir, relative));
        try {
            require('./v8-cf-build.js').validateVendorConfiguration(source.reader, relative);
            var folder = path.dirname(path.resolve(file));
            fs.mkdirSync(folder, { recursive: true });
            var stage = { dir: fs.mkdtempSync(path.join(folder, '.v8-vendor-')) };
            staged.push(stage);
            var stagedFile = stage.file = path.join(stage.dir, 'vendor.deflate');
            function* chunks() {
                var step = 1 << 22;
                for (var at = 0; at < source.reader.size; at += step) {
                    yield source.reader.read(at, Math.min(step, source.reader.size - at));
                }
            }
            var digest = crypto.createHash('sha256').update(name).update('\0');
            var chain = [Readable.from(chunks(), { objectMode: false })];
            var inputHash = expectedHash && crypto.createHash('sha256');
            if (inputHash) chain.push(tap(inputHash));
            // The vendor CF and its enclosing stream use different Deflate levels.
            chain.push(vendorDeflater(9), vendorDeflater(6), tap(digest),
                fs.createWriteStream(stagedFile, { flags: 'wx' }));
            await pipeline(...chain);
            if (inputHash && inputHash.digest('hex') !== expectedHash) throw new Error('Выгрузка отличается от снимка: ' + relative);
            var stagedFd = stage.fd = fs.openSync(stagedFile, 'r');
            return { size: fs.fstatSync(stagedFd).size, digest: digest.digest(), read: function (at, count) {
                return readExact(stagedFd, at, count, stagedFile);
            } };
        } finally {
            fs.closeSync(source.fd);
        }
    }
    try {
        var result = await buildDirectory(dir, file, { ...opts, stageParent: stageParent, checkNotes: checkNotes,
            writeCf: function (prefix, entries, options, physicalLayout) {
                output = stageOutput(file, function (sink) {
                    var restored = physicalLayout && CfPhysicalLayout.replay(prefix, entries, physicalLayout, sink);
                    return restored ?? C.writeWrapped(prefix, entries, options, sink);
                });
                return output.size;
            } }), built = result.built;
        var notes = built.notes || [];
        checkNotes(notes);
        if (!output) output = stageOutput(file, function (sink) { sink.write(0, built.bytes); return built.bytes.length; });
        // The completed build has closed its input handles. On Windows this
        // allows the output path to replace the original passed as --source.
        fs.renameSync(output.temporary, output.output);
        return { bytes: output.size, notes: notes, queryWarnings: built.queryWarnings || [], format: result.format };
    } finally {
        if (output && fs.existsSync(output.temporary)) fs.unlinkSync(output.temporary);
        for (var stage of staged) {
            if (stage.fd !== undefined) fs.closeSync(stage.fd);
            if (stage.file && fs.existsSync(stage.file)) fs.unlinkSync(stage.file);
            fs.rmdirSync(stage.dir);
        }
    }
}

async function describeExtensionLayouts(dir, source, opts, inputFiles) {
    var result = await buildDirectory(dir, source, { ...opts, describingVersionProof: true }, inputFiles);
    var files = result.files, handle = openReader(source), parent = null;
    try {
        var originalBox = C.openCfReader(handle.reader);
        var original = originalBox.payload, rebuilt = C.openCf(result.built.bytes).payload;
        var records = Object.create(null), modules = Object.create(null);
        // Verify every projection against the original stream before publishing the snapshot.
        var projectedDesignReferences = opts.projectedDesignReferences;
        var projectedStreams = new Set(opts.projectedStreams ?? opts.projectedFormStreams);
        if (projectedDesignReferences) {
            for (var streamName of projectedDesignReferences.keys()) projectedStreams.add(streamName);
        }
        var layout = require('./v8-record-layout.js'), moduleLayout = require('./v8-module-layout.js'), pako = require('./pako.min.js');
        var sourceLayout = require('./v8-module-source-layout.js'), unmatchedModules = new Map(), verifiedModules = new Map();
        var parentBox, donors;
        if (result.parentPayload) parentBox = result.parentPayload;
        else if (opts.parent && !fs.statSync(opts.parent).isDirectory()) {
            parent = openReader(opts.parent);
            parentBox = C.openCfReader(parent.reader).payload;
        }
        if (parentBox) donors = adoptedStreams(files, new Set(rebuilt.names()), parentBox);
        var languageCodes = new Set();
        var parseXml = require('./v8-build.js').parseXml;
        for (var name of Object.keys(files)) {
            if (!/^Languages\/[^/]+\.xml$/.test(name)) continue;
            var doc = parseXml(files[name]);
            var language = doc?.kids.find(function (node) { return node.tag === 'Language'; });
            var properties = language?.kids.find(function (node) { return node.tag === 'Properties'; });
            var code = properties?.kids.find(function (node) { return node.tag === 'LanguageCode'; });
            if (code) languageCodes.add(code.text);
        }
        for (var entry of rebuilt.entries) {
            if (!/^[0-9a-f-]{36}(?:\.[0-9a-f]+)?$/.test(entry.name) || !original.has(entry.name)) continue;
            var actual = Buffer.from(rebuilt.read(entry)), expected = Buffer.from(original.read(entry.name));
            if (actual.equals(expected)) {
                projectedStreams.delete(entry.name);
                if (Object.hasOwn(opts.moduleLayouts || {}, entry.name)) {
                    var exact = readParentRecord(rebuilt, entry.name);
                    if (exact) verifiedModules.set(entry.name, exact);
                }
                continue;
            }
            var rawActual, rawExpected;
            try {
                rawActual = zlib.inflateRawSync(actual, { maxOutputLength: 1 << 30 });
                rawExpected = zlib.inflateRawSync(expected, { maxOutputLength: 1 << 30 });
            } catch { continue; }
            var aliases = projectedDesignReferences?.get(entry.name);
            var record = layout.createLayout(rawActual, rawExpected, languageCodes, null, result.built.templateTypeNames, aliases, result.built.metadataNames), bytes = null;
            var moduleRecord = !record && moduleLayout.describePlainModule(rawActual, rawExpected);
            var stream = !record && !moduleRecord && donors?.get(entry.name);
            if (stream) {
                bytes = readParentRecord(parentBox, stream);
                if (stream.endsWith('.0')) record = layout.createLayout(rawActual, rawExpected, languageCodes, { stream: stream, bytes: bytes }, result.built.templateTypeNames, aliases, result.built.metadataNames);
                if (!record) {
                    moduleRecord = moduleLayout.describeParentModule(rawExpected, bytes, stream);
                    if (moduleRecord) {
                        var restored = moduleLayout.restoreModule(rawActual, moduleRecord, bytes);
                        if (!restored || !rawExpected.equals(restored)) moduleRecord = null;
                    }
                }
            }
            if (!record && !moduleRecord) {
                var pages = sourceLayout.modulePages(rawExpected);
                if (pages) unmatchedModules.set(entry.name, { ...pages, rawActual: rawActual, rawExpected: rawExpected, packed: expected });
                continue;
            }
            if (!Buffer.from(pako.deflateRaw(rawExpected, { level: 6, memLevel: 9 })).equals(expected) &&
                (!record || !zlib.deflateRawSync(rawExpected, { level: 6 }).equals(expected)) &&
                !Buffer.from(pako.deflateRaw(rawExpected, { level: 6, memLevel: 8 })).equals(expected)) continue;
            if (record) {
                var materialized = layout.restoreRecord(rawActual, record, bytes, result.built.templateTypeNames, result.built.metadataNames);
                if (materialized && rawExpected.equals(materialized)) {
                    records[entry.name] = record;
                    projectedStreams.delete(entry.name);
                }
            }
            if (moduleRecord) {
                var materializedModule = moduleLayout.restoreModule(rawActual, moduleRecord, bytes);
                if (materializedModule && rawExpected.equals(materializedModule)) {
                    modules[entry.name] = moduleRecord;
                    verifiedModules.set(entry.name, materializedModule);
                }
            }
        }
        function readSegmentSource(source) {
            var box = source.scope === 'parent' ? parentBox : Object.hasOwn(records, source.stream) ? original : rebuilt;
            return readParentRecord(box, source.stream);
        }
        var parentNonModules = new Set();
        function* segmentSources(onlyScope) {
            for (var [scope, box] of [['extension', rebuilt], ['parent', parentBox]]) {
                if (!box || onlyScope && scope !== onlyScope) continue;
                for (var entry of box.entries) {
                    if (!/^[a-f0-9-]{36}(?:\.[a-f0-9]+)?$/i.test(entry.name) || entry.size > (1 << 20)) continue;
                    // The page search needs module containers. Logical searches can still use other streams.
                    if (onlyScope === 'parent' && parentNonModules.has(entry.name)) continue;
                    var raw = readSegmentSource({ scope: scope, stream: entry.name });
                    if (scope === 'parent' && raw && C.formatAt(raw, 0) !== 32) {
                        parentNonModules.add(entry.name);
                        if (onlyScope === 'parent') continue;
                    }
                    yield { scope: scope, stream: entry.name, raw: raw };
                }
            }
        }
        function acceptModuleLayouts(segmentLayouts, readSource, independent) {
            for (var [id, segments] of segmentLayouts) {
                var candidate = unmatchedModules.get(id);
                var reconstructed = sourceLayout.restoreModuleSegments(candidate.rawActual, segments, readSource);
                if (reconstructed && candidate.rawExpected.equals(reconstructed) &&
                    candidate.packed.equals(pako.deflateRaw(reconstructed, { level: 6, memLevel: 9 }))) {
                    modules[id] = segments;
                    unmatchedModules.delete(id);
                    if (independent) verifiedModules.set(id, reconstructed);
                }
            }
        }
        acceptModuleLayouts(sourceLayout.findEntryModuleLayouts(unmatchedModules), readSegmentSource, true);
        var incomplete = new Map();
        for (var search of [{}, {
            matchLength: 8, spreadsheets: true, parentPages: !!parentBox, entryPages: true, htmlPages: true, incomplete: incomplete,
        }]) {
            acceptModuleLayouts(sourceLayout.findModuleSegments(unmatchedModules, segmentSources, search), readSegmentSource, true);
        }
        var dependentLayouts = sourceLayout.findSiblingModuleSegments(unmatchedModules, verifiedModules, incomplete);
        acceptModuleLayouts(dependentLayouts, function (source) {
            return sourceLayout.isSiblingPage(source) ? verifiedModules.get(source.stream) : readSegmentSource(source);
        }, false);
        for (var [id, candidate] of unmatchedModules) {
            var padding = moduleLayout.describeModulePadding(candidate.rawActual, candidate.rawExpected);
            if (padding && candidate.packed.equals(pako.deflateRaw(candidate.rawExpected, { level: 6, memLevel: 9 }))) {
                modules[id] = padding;
            }
        }
        if (projectedStreams.size) {
            throw unpackIncomplete('Снимок не восстанавливает исходную запись ' +
                projectedStreams.values().next().value + '.');
        }
        var container = describeContainerEntries(original);
        var indexedDigests = Object.create(null), streams = packedExtensionStreams(original, indexedDigests);
        var configInfo = describeExtensionConfigInfo(original, streams, indexedDigests);
        return { ...container, records: records, modules: modules, streams: streams,
            extensionConfigInfo: configInfo,
            extensionPhysicalLayout: configInfo && originalBox.layout === 'plain32' ? CfPhysicalLayout.describe(originalBox, handle.reader) : undefined,
            interleavedToc: original.format === 32 && original.base === 0 && original.tocParts.length > 1 &&
                matchesTocLayout(original, handle.reader, container.storageOrder, 512, true) };
    } finally {
        fs.closeSync(handle.fd);
        if (parent) fs.closeSync(parent.fd);
    }
}
/* A big configuration (конфигурация А, КА: 100 thousand files and more) needs more than the default heap of 4 GB: the
 * script restarts itself with a heap of up to 60 % of the machine's memory (at most 32 GB), unless one was given.
 * Returns true when the restarted copy did the work (its exit code is already set). */
function relaunchWithHeap() {
    var v8 = require('v8'), os = require('os');
    var want = Math.min(32768, Math.floor(os.totalmem() * 0.6 / 1048576));
    if (process.env.V8PACK_HEAP || v8.getHeapStatistics().heap_size_limit >= want * 1048576 * 0.9 ||
        process.execArgv.some(function (a) { return /max-old-space-size/.test(a); })) return false;
    var r = require('child_process').spawnSync(process.execPath, ['--max-old-space-size=' + want].concat(process.execArgv, process.argv.slice(1)),
        { stdio: 'inherit', env: Object.assign({}, process.env, { V8PACK_HEAP: String(want) }) });
    process.exitCode = r.status === null ? 1 : r.status;
    return true;
}

function unpackIncomplete(reason) {
    return Object.assign(new Error(reason), { code: 'OWN_UNPACK_INCOMPLETE' });
}

/* Compile just the descriptors against the same configuration index as pack. */
async function describeCfDescriptorLayouts(source, files, proof, convertedRoot) {
    var handle = openReader(source), records = Object.create(null);
    var layout = require('./v8-record-layout.js');
    try {
        var original = C.openCfReader(handle.reader).payload;
        await require('./v8-cf-build.js').buildConfiguration(files, {
            ...proof, retainIndexedVersions: true, detachedVersionProof: true,
            onCfDescriptor: function (name, compiled, types) {
                // Restoring the old root can undo an explicitly requested platform upgrade.
                if (name === convertedRoot) return;
                var digest = proof.cfStreamDigests?.[name]?.[0];
                if (!digest || !original.has(name) || crypto.createHash('sha256').update(compiled).digest('hex') === digest) return;
                var expected;
                try { expected = zlib.inflateRawSync(original.read(name), { maxOutputLength: 16 * 1024 * 1024 }); }
                catch { return; }
                if (crypto.createHash('sha256').update(expected).digest('hex') !== digest) return;
                var record = layout.createLayout(compiled, expected, undefined, null, types);
                var restored = validCfBraceLayout(record) && layout.restoreRecord(compiled, record, null, types);
                if (restored && expected.equals(restored)) records[name] = record;
            }
        });
    } finally {
        fs.closeSync(handle.fd);
    }
    return records;
}

/* An extension exported as ibcmd projects it, without a snapshot to keep what the projection hides: the parent's
 * commands and parameters in borrowed 2.22 forms, shadowed choice paths, exchange changes, design references and role
 * rights on objects the extension does not name. */
function ibcmdProjectionOptions() {
    function drop() {}
    return { platformRoleXml: true, onProjectedFormValue: drop, onExtensionExchangeChanges: drop, onProjectedDesignReference: drop,
        onUnresolvedRoleRights: drop };
}

/* The detached proof describes the data that XML cannot carry by itself. */
function createVersionProof(file, out, destination, projectValues) {
    var kind = kindOf(file);
    var external = kind === 'epf' || kind === 'erf';
    if (!external && kind !== 'cf' && kind !== 'cfe') throw new Error('Неизвестный вид бинарника для снимка версий.');
    if (out !== undefined) {
        var relative = path.relative(path.resolve(out), path.resolve(destination));
        if (!relative || (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith('..' + path.sep))) {
            throw new Error('Файл снимка версий должен находиться вне каталога выгрузки.');
        }
        if (fs.existsSync(out) && fs.readdirSync(out).length) throw new Error('Для снимка версий требуется пустой каталог выгрузки.');
    }
    if (fs.existsSync(destination)) throw new Error('Файл снимка версий уже существует.');
    var extension = kind === 'cfe', files = Object.create(null);
    // CFE layout detection rebuilds the exported content. Keep it in memory in hash mode.
    var inputFiles = extension && out === undefined ? Object.create(null) : undefined;
    var descriptorFiles = kind === 'cf' ? Object.create(null) : null;
    var anyRef = Buffer.from('cfg:AnyRef<'), anyIBRef = Buffer.from('cfg:AnyIBRef');
    var details = Object.create(null), options = {};
    var projectedStreams = new Set();
    var projectedDesignReferences = new Map();
    var vendorStreams = [], omittedVendorArchives = [], cfContainer, rootDescriptor, vendorVersions = new Map();
    function collect(event, field) {
        var entries = details[field] = Object.create(null);
        options[event] = function (name, value) { entries[name] = value; };
    }
    collect('onWsdlNamespaceLayout', 'wsdlNamespaceLayouts');
    collect('onDcsPictureCollisions', 'dcsPictureCollisions');
    collect('onUnresolvedRoleRights', 'unresolvedRoleRights');
    collect('onModuleLineEndings', 'moduleLineEndings');
    collect('onSpreadsheetObjects', 'spreadsheetObjects');
    if (extension) {
        options.preserveFormColumnGroups = true;
        options.detachShadowedColumns = require('./v8-record-layout.js').canDetachShadowedColumns;
        // The detached layout can recover denials omitted by the platform's XML projection.
        options.platformRoleXml = true;
        if (projectValues) {
            options.onProjectedFormValue = function (stream) { projectedStreams.add(stream); };
            collect('onExtensionExchangeChanges', 'extensionExchangeChanges');
            var captureExchangeChanges = options.onExtensionExchangeChanges;
            options.onExtensionExchangeChanges = function (name, value, stream) {
                captureExchangeChanges(name, value);
                projectedStreams.add(stream);
            };
            options.onProjectedDesignReference = function (stream, ref) {
                if (!projectedDesignReferences.has(stream)) projectedDesignReferences.set(stream, new Set());
                projectedDesignReferences.get(stream).add(ref);
            };
        }
        collect('onModuleLayout', 'modules');
    } else if (!external) {
        options.onContainer = function (box, reader) { cfContainer = describeCfContainer(box, reader); };
        options.onCfVersionStamps = function (stamps) { details.cfVersionSystemStamps = stamps; };
        var cfStreamDigests = details.cfStreamDigests = Object.create(null), cfModuleLayouts = details.cfModuleLayouts = Object.create(null);
        var cfReferenceOrders = details.cfReferenceOrders = Object.create(null);
        options.onCfReferenceOrder = function (name, tree, exchange) {
            if (!Object.hasOwn(cfStreamDigests, name)) return;
            var order = require('./v8-record-layout.js').describeCfReferenceOrder(tree, exchange);
            if (order) cfReferenceOrders[name] = order;
        };
        var legacyReports = details.cfLegacyReportStreams = [], legacyForms = details.cfLegacyFormStreams = [];
        var roleLayouts = details.cfRoleLayouts = Object.create(null);
        var legacyStyles = details.cfLegacyStyleLayouts = Object.create(null);
        options.onCfLegacyStyleLayout = function (stream, tree) {
            if (!Object.hasOwn(cfStreamDigests, stream)) return;
            var layout = require('./v8-cf-build.js')._.describeCfLegacyStyleLayout(tree);
            if (layout) legacyStyles[stream] = layout;
        };
        options.preserveModulePadding = true;
        var registerResources = details.cfRegisterResources = Object.create(null);
        var templateLayouts = details.cfTemplateLayouts = Object.create(null), formLayouts = details.cfFormLayouts = Object.create(null);
        var namesById, typesById, idsByName, templateTypes, formContext;
        function prepareLayoutIndexes(ctx) {
            if (namesById !== ctx.names || typesById !== ctx.types) {
                namesById = ctx.names;
                typesById = ctx.types;
                idsByName = Object.assign(Object.create(null), Object.fromEntries(
                    Object.entries(namesById).map(function ([id, name]) { return [name, id]; })
                ));
                ctx.duplicateMemberNames?.forEach(function (id, name) { idsByName[name] = id; });
                formContext = undefined;
                templateTypes = Object.fromEntries(Object.entries(typesById).map(function ([id, name]) {
                    return [name.split(':').pop(), id];
                }));
                var anyRef = '280f5f0e-9c8a-49cc-bf6d-4d296cc17a63';
                templateTypes.AnyRef = templateTypes.AnyIBRef = anyRef;
            }
        }
        options.onCfTemplateLayout = function (type, stream, original, dir, name, exported, ctx) {
            if (!Object.hasOwn(cfStreamDigests, stream) || !exported[dir + 'Ext/Template.xml'] && !exported[dir + 'Ext/Template.bin']) return;
            prepareLayoutIndexes(ctx);
            var binary = require('./v8-cf-build.js')._;
            var context = { ...details, fmt: ctx.fmt, files: exported, ids: idsByName, retainIndexedVersions: true,
                filesWithPrefix: function (prefix) { return Object.keys(exported).filter(function (file) { return file.startsWith(prefix); }); } };
            context.templateReferences = binary.templateReferencesOf(context, ctx.compat, templateTypes);
            var refs = binary.templateRefs(context, null, type, dir);
            var compiled = require('./v8-build.js')._.templateStream(type, exported, dir, name, [], refs);
            if (!(compiled instanceof Uint8Array) || Buffer.from(original).equals(compiled)) return;
            var record = require('./v8-record-layout.js');
            var layout = record.createLayout(compiled, original, undefined, null, typesById);
            var restored = (['dcs-xml', 'dcs-plain-xml', 'appearance-template-xml', 'html-template'].includes(layout?.serializer) || layout?.spreadsheet !== undefined) &&
                record.restoreRecord(compiled, layout, null, typesById);
            if (restored && Buffer.from(original).equals(restored)) templateLayouts[stream] = layout;
        };
        var helpLayouts = details.cfHelpLayouts = Object.create(null);
        options.onCfHelpLayout = function (stream, original, ext, exported, ctx) {
            if (!Object.hasOwn(cfStreamDigests, stream) || !exported[ext + 'Help.xml']) return;
            prepareLayoutIndexes(ctx);
            var binary = require('./v8-cf-build.js')._, notes = [];
            var helpCtx = { ids: idsByName };
            var text = require('./v8-build.js')._.helpStream(exported, ext, notes, function (page) {
                return binary.helpLinks(page, helpCtx);
            }, null, ctx.compat > 0 && ctx.compat < 80300);
            var compiled = Buffer.from('\ufeff' + text), bytes = Buffer.from(original);
            if (notes.length || bytes.equals(compiled)) return;
            var record = require('./v8-record-layout.js');
            var layout = record.createLayout(compiled, bytes);
            var restored = layout?.serializer === 'html-template' && record.restoreRecord(compiled, layout);
            if (restored && bytes.equals(restored)) helpLayouts[stream] = layout;
        };
        var aggregateLayouts = details.cfAggregateLayouts = Object.create(null);
        options.onCfAggregateLayout = function (stream, tree) {
            if (!Object.hasOwn(cfStreamDigests, stream)) return;
            var layout = require('./v8-cf-build.js')._.describeCfAggregateLayout(tree);
            if (layout) aggregateLayouts[stream] = layout;
        };
        var catalogPredefinedLayouts = details.cfCatalogPredefinedLayouts = Object.create(null);
        options.onCfCatalogPredefinedLayout = function (stream, tree) {
            if (!Object.hasOwn(cfStreamDigests, stream)) return;
            var layout = require('./v8-cf-build.js')._.describeCfCatalogPredefinedLayout(tree);
            if (layout) catalogPredefinedLayouts[stream] = layout;
        };
        var characteristicLayouts = details.cfCharacteristicPredefinedLayouts = Object.create(null);
        options.onCfCharacteristicPredefinedLayout = function (stream, tree) {
            if (!Object.hasOwn(cfStreamDigests, stream)) return;
            var layout = require('./v8-cf-build.js')._.describeCfCharacteristicPredefinedLayout(tree);
            if (layout) characteristicLayouts[stream] = layout;
        };
        options.onCfFormLayout = function (id, original, dir, exported, ctx) {
            var stream = id + '.0', full = ctx.names[id];
            if (!full || !Object.hasOwn(cfStreamDigests, stream) || !exported[dir + 'Form.xml']) return;
            prepareLayoutIndexes(ctx);
            var binary = require('./v8-cf-build.js')._;
            formContext ||= binary.formCaptureContext(ctx, idsByName, templateTypes);
            var context = { ...formContext, files: exported, streams: [], queryWarnings: [], detachedFormFields: details.detachedFormFields,
                cfStreamDigests: cfStreamDigests, cfEmptyFormSettingsStreams: emptyFormSettingsIds };
            var notes = [];
            try { binary.formContent(context, id, dir, full, notes, full, false); } catch { return; }
            var text = context.streams[0]?.text;
            if (notes.length || typeof text !== 'string') return;
            var compiled = Buffer.from('\ufeff' + text);
            if (Buffer.from(original).equals(compiled)) return;
            var record = require('./v8-record-layout.js'), layout = record.createLayout(compiled, original, undefined, null, typesById);
            // A form can keep strings that its XML no longer shows (stale column names, older texts): the snapshot stores them.
            if (!layout) layout = record.createLayout(compiled, original, undefined, null, typesById, undefined, undefined, { detachedStrings: true });
            var restored = validCfBraceLayout(layout) && record.restoreRecord(compiled, layout, null, typesById);
            if (restored && Buffer.from(original).equals(restored)) formLayouts[stream] = layout;
        };
        var objectLayouts = details.cfObjectLayouts = Object.create(null);
        var legacyDescriptors = details.cfLegacyDescriptors = Object.create(null);
        options.onCfObjectLayout = function (name, kind, tree, profile) {
            if (!Object.hasOwn(cfStreamDigests, name)) return;
            var descriptor = require('./v8-cf-build.js')._;
            var layout = descriptor.describeCfObjectLayout(kind, tree);
            if (layout) objectLayouts[name] = layout;
            if (profile === '854') {
                var legacy = descriptor.describeCfLegacyDescriptor(kind, tree, name);
                if (legacy) legacyDescriptors[name] = legacy;
            }
        };
        options.onCfRegisterResource = function (name, id) {
            if (Object.hasOwn(cfStreamDigests, name)) (registerResources[name] ||= []).push(id);
        };
        var emptyFormSettingsStreams = details.cfEmptyFormSettingsStreams = [], emptyFormSettingsIds = new Set();
        var emptyFormSettings = require('./v8-form-build.js').emptyFormSettings('83', false).b64;
        options.onCfFormSettings = function (name, cell) {
            if (cell?.b64 === emptyFormSettings && Object.hasOwn(cfStreamDigests, name) && !emptyFormSettingsIds.has(name)) {
                emptyFormSettingsIds.add(name);
                emptyFormSettingsStreams.push(name);
            }
        };
        options.onCfLegacyForm = function (name) {
            if (Object.hasOwn(cfStreamDigests, name)) legacyForms.push(name);
        };
        options.onCfLegacyReport = function (name) {
            if (Object.hasOwn(cfStreamDigests, name)) legacyReports.push(name);
        };
        options.onCfRoleLayout = function (name, tree, projectedRights, configurationId) {
            if (!Object.hasOwn(cfStreamDigests, name)) return;
            var layout = require('./v8-record-layout.js').describeCfRoleLayout(tree, projectedRights, configurationId);
            if (layout) roleLayouts[name] = layout;
        };
        options.onCfRoot = function (name, tree, sourceProfile) {
            rootDescriptor = { name: name, profile: sourceProfile };
            if (!Object.hasOwn(cfStreamDigests, name)) return;
            var layout = require('./v8-record-layout.js').describeCfRootLayout(tree);
            if (layout) details.cfRootLayout = { name: name, layout: layout };
        };
        options.onModuleLayout = function (name, layout) {
            if (/^[0-9a-f-]{36}\.[0-9a-f]+$/.test(name) && Object.hasOwn(cfStreamDigests, name)) cfModuleLayouts[name] = layout;
        };
        var pictureTails = details.cfPictureBase64Tails = [];
        var pictureTail = Buffer.from('\r\r\n}\r\n}\r\n}');
        options.onDeflatedStream = function (name, bytes, packed) {
            if (!Object.hasOwn(cfStreamDigests, name)) {
                cfStreamDigests[name] = [bytes, packed].map(function (data) {
                    return crypto.createHash('sha256').update(data).digest('hex');
                });
                if (name === 'root' && bytes.length <= maxRootSignatureLength + 44) {
                    var pointer = Buffer.from(bytes).toString('utf8');
                    var signature = /^\ufeff\{2,[0-9a-f-]{36},([A-Za-z0-9+/=\r\n]+)\}$/.exec(pointer)?.[1];
                    if (validRootSignature(signature, true)) details.cfRootSignature = signature;
                }
                if (/^[0-9a-f-]{36}\.[012c]$/.test(name)) {
                    var data = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
                    if (data.subarray(-pictureTail.length).equals(pictureTail) &&
                        /^\ufeff\{1,\r\n\{[01],0,-?\d+,-?\d+\},\r\n\{\r\n\{#base64:/.test(data.toString('utf8', 0, 96))) pictureTails.push(name);
                }
            }
        };
        options.onVendorStream = function (path, name, digest) { vendorStreams.push({ path, name, digest }); };
        options.onOmittedVendorArchive = function (name) { omittedVendorArchives.push(name); };
        options.onVendorVersion = function (name, stamp) { vendorVersions.set(name, stamp); };
        options.onConfigurationVersion = function (record, stamp) { details.configurationVersion = { record: record, stamp: stamp }; };
        options.onDeletedObjects = function (record) {
            var value = record.replace(/^\ufeff/, '');
            if (require('./v8-cf-export.js')._.deletedObjectsRecord(value)) details.deletedObjects = value;
        };
        collect('onSpreadsheetRows', 'spreadsheetRows');
        collect('onSpreadsheetGroupLevels', 'spreadsheetGroupLevels');
        collect('onSpreadsheetChartIds', 'spreadsheetChartIds');
        collect('onSpreadsheetViewFlags', 'spreadsheetViewFlags');
        collect('onLegacyCommonModule', 'legacyCommonModules');
        collect('onLegacyCommonPicture', 'legacyCommonPictures');
        collect('onLegacyStyleItem', 'legacyStyleItems');
        collect('onLineNumberRights', 'lineNumberRights');
        collect('onUnresolvedExchangeContent', 'unresolvedExchangeContent');
        collect('onDetachedFormFields', 'detachedFormFields');
        collect('onPredefinedCodeLength', 'predefinedCodeLengths');
        var commandGroups = details.legacyCommandGroups = [];
        options.onLegacyCommandGroup = function (name) { commandGroups.push(name); };
        var zeroCommandGroupHashes = details.zeroCommandGroupHashes = Object.create(null);
        options.onZeroCommandGroupVersion = function (name, id, bytes) {
            if (!bytes) return false;
            var E = require('./v8-cf-export.js'), X = require('./v8-export.js'), B = require('./v8-build.js');
            var original = Buffer.from(bytes), record;
            try { record = E._.recordOf(X.parse(original.toString('utf8')), id, false); }
            catch { return false; }
            if (!record || record.sig !== '3/7') return false;
            var rebuilt = Buffer.from('\ufeff' + B.brace(E._.legacyCommandGroupRecord(record, id)));
            if (!original.equals(rebuilt)) return false;
            zeroCommandGroupHashes[name] = crypto.createHash('sha256').update(original).digest('hex');
            return true;
        };
        var zeroHelpHashes = details.zeroHelpHashes = Object.create(null);
        options.onZeroHelpVersion = function (id, bytes, help, legacyLineBreaks) {
            var notes = [], B = require('./v8-build.js');
            var rebuilt = Buffer.from('\ufeff' + B._.helpStream(help, 'Ext/', notes, null, null, legacyLineBreaks));
            var digest = crypto.createHash('sha256').update(bytes).digest('hex');
            if (notes.length || !rebuilt.equals(bytes) && (!helpLayouts[id] || cfStreamDigests[id]?.[0] !== digest)) return false;
            zeroHelpHashes[id] = digest;
            return true;
        };
        options.onMobileCompanionSignature = function (record, mobile) {
            details.mobileCompanionSignature = describeMobileCompanionSignature(record, mobile);
        };
    }
    options.onLargeFile = function (name, hash) { files[name] = hash; };
    return {
        options: options,
        record: function (name, data) {
            var digest = crypto.createHash('sha256').update(data).digest('hex');
            files[name] = digest;
            if (inputFiles) {
                var bytes = Buffer.from(data);
                inputFiles[name] = TEXT.test(name) ? restoreModuleLineEndings(name, bytes.toString('utf8'), details.moduleLineEndings[name]) : bytes;
            }
            if (descriptorFiles) {
                if (/\.xml$/.test(name)) {
                    var text = typeof data === 'string';
                    var xml = text ? data : Buffer.from(data.buffer, data.byteOffset, data.byteLength);
                    // The home page and a business process scheme are records that the descriptor pass builds as well.
                    if (!/(^|\/)Ext\//.test(name) || /\/Ext\/Predefined\.xml$/.test(name) || name === 'Ext/ClientApplicationInterface.xml' ||
                        name === 'Ext/HomePageWorkArea.xml' || /^BusinessProcesses\/[^/]+\/Ext\/Flowchart\.xml$/.test(name)) {
                        descriptorFiles[name] = xml.toString('utf8');
                    }
                    // Only the presence of these type spellings affects the metadata version.
                    else {
                        var typeMarkers = (xml.includes(text ? 'cfg:AnyIBRef' : anyIBRef) ? 'cfg:AnyIBRef ' : '') +
                            (xml.includes(text ? 'cfg:AnyRef<' : anyRef) ? 'cfg:AnyRef<' : '');
                        if (typeMarkers) descriptorFiles[name] = typeMarkers;
                    }
                } else if (/\/Ext\/Form\.bin$/.test(name)) descriptorFiles[name] = true;
            }
            return digest;
        },
        async finish(result, opts = {}) {
            if (!external && (result.kind !== (extension ? 'ConfigurationExtension' : 'Configuration') || !files['ConfigDumpInfo.xml'])) {
                var note = result.notes.find(note => note.startsWith('ConfigDumpInfo.xml:'));
                throw new Error('Тип бинарника или индекс выгрузки не соответствуют снимку версий.' + (note ? ' ' + note : ''));
            }
            var proof = { version: external ? 3 : extension ? 2 : 1, format: result.format, files: files };
            if (external) proof.kind = kind;
            else if (!extension) Object.assign(proof, cfContainer);
            var stamped = vendorStreams.filter(function (v) { return vendorVersions.has(v.name); })
                .map(function (v) { return { ...v, stamp: vendorVersions.get(v.name) }; });
            /* one vendor keeps the snapshot of before: an object, a name */
            if (stamped.length) proof.vendorStream = stamped.length === 1 ? stamped[0] : stamped;
            if (omittedVendorArchives.length) proof.omittedVendorArchive = omittedVendorArchives.length === 1 ? omittedVendorArchives[0] : omittedVendorArchives;
            for (var [name, data] of Object.entries(details)) {
                if (name === 'mobileCompanionSignature' && data === null) proof[name] = null;
                else if (data && Object.keys(data).length) proof[name] = ['legacyCommandGroups', 'cfLegacyReportStreams', 'cfLegacyFormStreams', 'cfEmptyFormSettingsStreams', 'cfPictureBase64Tails'].includes(name) ? data.sort() : data;
            }
            if (descriptorFiles) {
                try {
                    var convertedRoot = rootDescriptor && rootDescriptor.profile !== result.format ? rootDescriptor.name : undefined;
                    var descriptors = await describeCfDescriptorLayouts(file, descriptorFiles, proof, convertedRoot);
                    if (Object.keys(descriptors).length) proof.cfDescriptorLayouts = descriptors;
                } catch (error) {
                    // A valid XML export can still contain a descriptor the assembler does not support.
                    if (!/^OWN_PACK_/.test(error.code || '')) throw error;
                }
            }
            if (extension) {
                proof.modules = details.modules;
                try {
                    var layouts = await describeExtensionLayouts(out, file, {
                        format: result.format, moduleLayouts: proof.modules, prepareParent: opts.prepareParent,
                        parent: opts.parent, dcsPictureCollisions: details.dcsPictureCollisions,
                        unresolvedRoleRights: proof.unresolvedRoleRights, moduleLineEndings: proof.moduleLineEndings,
                        spreadsheetObjects: proof.spreadsheetObjects, projectedStreams: projectedStreams,
                        projectedDesignReferences: projectedDesignReferences, extensionExchangeChanges: proof.extensionExchangeChanges
                    }, inputFiles);
                    proof.records = layouts.records;
                    proof.streams = layouts.streams;
                    proof.entryTimestamps = layouts.entryTimestamps;
                    proof.containerHeader = layouts.containerHeader;
                    proof.storageOrder = layouts.storageOrder;
                    if (layouts.interleavedToc) proof.interleavedToc = true;
                    if (layouts.extensionConfigInfo) proof.extensionConfigInfo = layouts.extensionConfigInfo;
                    if (layouts.extensionPhysicalLayout) proof.extensionPhysicalLayout = layouts.extensionPhysicalLayout;
                    Object.assign(proof.modules, layouts.modules);
                } catch (error) {
                    result.notes.push('Описания записей CFE не сохранены: ' + error.message);
                }
            }
            if (opts.requireComplete && result.notes.length) throw unpackIncomplete(result.notes[0]);
            if (opts.verifyInputs) opts.verifyInputs();
            var target = path.toNamespacedPath(path.resolve(destination));
            var fd = fs.openSync(target, 'wx');
            try {
                try { fs.writeFileSync(fd, JSON.stringify(proof) + '\n'); }
                finally { fs.closeSync(fd); }
            } catch (error) {
                removeTree(target);
                throw error;
            }
        }
    };
}

/* fs.rmSync of Node 24 on Windows leaves a path with Cyrillic letters in place without an error: what is left is removed one by one */
function removeTree(target) {
    fs.rmSync(target, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
    (function remove(item) {
        var stat = fs.lstatSync(item, { throwIfNoEntry: false });
        if (!stat) return;
        if (!stat.isDirectory()) { fs.unlinkSync(item); return; }
        fs.readdirSync(item).forEach(function (name) { remove(path.join(item, name)); });
        fs.rmdirSync(item);
    })(target);
}

async function unpackComplete(file, out, opts = {}) {
    var { format, versionProof, parent: parentFile } = opts;
    // ibcmd projects its parent into an extension's 2.22 forms (a parent command sharing an own command's ID becomes an
    // interceptor). The default export keeps the extension as it is; the snapshot or this option asks for ibcmd's projection.
    var ibcmdProjection = versionProof !== undefined || opts.ibcmdProjection === true || opts.platformExport === true;
    var suffix = path.extname(file).toLowerCase();
    var kinds = { '.cf': 'Configuration', '.cfe': 'ConfigurationExtension', '.epf': 'ExternalDataProcessor', '.erf': 'ExternalReport' };
    if (!Object.hasOwn(kinds, suffix)) throw new Error('Неизвестный вид бинарника.');
    if (format && !['83', '85', '854'].includes(format)) throw new Error('Неизвестный профиль выгрузки.');
    var contextSources = resolveContextSources(opts.context, opts.contextRoot || path.dirname(path.resolve(file)));
    /* an extension without --parent takes the first configuration of its context */
    if (parentFile === undefined && suffix === '.cfe' && !opts.prepareParent) {
        parentFile = contextSources.find(function (s) { return kindOf(s) === 'cf' || isConfigurationExport(s); });
    }
    var parentIsExport = parentFile !== undefined && isConfigurationExport(parentFile);
    if (parentFile !== undefined && (suffix !== '.cfe' || (kindOf(parentFile) !== 'cf' && !parentIsExport))) {
        throw new Error('--parent=<file.cf|каталог выгрузки> применяется только для распаковки CFE.');
    }
    var reader = require('./v8-unpack-reader.js');
    var prepare = opts.prepareParent;
    if (parentFile && !prepare && parentIsExport) {
        var parentFromExport;
        prepare = function (profile) {
            return parentFromExport ||= adoptedOfBinary(file, profile).then(function (adopted) {
                return parentPreparedFromExport(parentFile, profile, adopted, ibcmdProjection ? new Set() : undefined);
            });
        };
    } else if (parentFile && !prepare) {
        var parentContext;
        prepare = function (profile, formNames) {
            return parentContext ||= (async function () {
                var metadata;
                var configuration = await reader.unpack(parentFile, profile, {
                    checkLayout: true,
                    noRoot: true,
                    only: function () { return false; },
                    formNames: formNames,
                    formProjectionRecords: ibcmdProjection && (!format || format === '854'),
                    onPrepared: function (value) { metadata = value; }
                });
                if (configuration.kind !== 'Configuration' || !metadata) {
                    throw new Error('Файл --parent не является основной конфигурацией.');
                }
                return metadata;
            })();
        };
    }
    function inputStamp(input) {
        var st = fs.statSync(input, { bigint: true });
        return [st.dev, st.ino, st.size, st.mtimeNs, st.ctimeNs].join(':');
    }
    var inputs = [file].concat(parentFile ? [parentFile] : []);
    var stamps = inputs.map(inputStamp);
    function verifyInputs() {
        if (inputs.some(function (input, index) { return inputStamp(input) !== stamps[index]; })) {
            throw unpackIncomplete('Исходный файл изменился во время распаковки.');
        }
    }
    var digestOnly = out === undefined && typeof opts.onFileDigest === 'function';
    var target = digestOnly ? undefined : path.resolve(out);
    var parent = digestOnly ? null : fs.realpathSync.native(path.toNamespacedPath(path.dirname(target)));
    var directory = digestOnly ? undefined : path.toNamespacedPath(path.join(parent, path.basename(target)));
    var proof = versionProof === undefined ? null : createVersionProof(file, target, versionProof, true);
    // An empty folder made by the caller is taken as it is (v8conv gives a temporary one).
    var existing = directory !== undefined && fs.existsSync(directory);
    if (existing && fs.readdirSync(directory).length) throw Object.assign(new Error('Каталог выгрузки не пуст: ' + out), { code: 'EEXIST' });
    if (directory && !existing) fs.mkdirSync(directory);
    var complete = false, files = 0, created = new Set([directory]);
    var names = digestOnly ? new Set() : null, folders = digestOnly ? new Set() : null;
    var present = digestOnly ? new Set() : null;
    var kept = new Set();   // files `unchanged` found in the export being updated
    function register(name, size) {
        var key = process.platform === 'win32' ? name.toLowerCase() : name;
        if (names.has(key) || folders.has(key)) throw unpackIncomplete('Повторный путь выгрузки ' + name + '.');
        for (var end = key.lastIndexOf('/'); end >= 0; end = key.lastIndexOf('/', end - 1)) {
            var folder = key.slice(0, end);
            if (names.has(folder)) throw unpackIncomplete('Файл используется как каталог выгрузки ' + name + '.');
            if (folders.has(folder)) break;
            folders.add(folder);
        }
        names.add(key);
        if (size) present.add(name);
    }
    function write(name, data) {
        var target = reader.exportPath(directory || '.', name);
        if (opts.unchanged && opts.unchanged(name, data)) kept.add(name);
        else if (digestOnly) register(name, data.length);
        else {
            var folder = path.dirname(target);
            if (!created.has(folder)) {
                fs.mkdirSync(folder, { recursive: true });
                created.add(folder);
            }
            fs.writeFileSync(target, data, { flag: 'wx' });
        }
        var digest = proof && proof.record(name, data);
        if (opts.onFileDigest) opts.onFileDigest(name, digest || crypto.createHash('sha256').update(data).digest('hex'));
        files++;
    }
    /* The rows of a role on objects the configuration no longer has: the platform leaves them out of its export
     * without a word. Only the forms checked against it pass (unresolvedRoleRight), another one is refused as before. */
    var platformDrops = opts.platformExport && !proof ? { onUnresolvedRoleRights: function () {}, platformExport: true } : null;
    try {
        var external = suffix === '.epf' || suffix === '.erf';
        var embedded = external && proof ? new Map() : null;
        var result = external
            ? await require('./v8-export.js').unpackExternal(fs.readFileSync(file), { inflateRaw: reader.inflateRaw, format: format, like: opts.like, requireComplete: true,
                platformModuleLineEndings: true, onSpreadsheetObjects: embedded && function (name, objects) { embedded.set(name, objects); },
                context: contextSources.length ? await loadMetadataContext(contextSources, format, copyinfoObjects(file)) : null })
            : await reader.unpack(file, format, { ...(!proof && ibcmdProjection && suffix === '.cfe' ? ibcmdProjectionOptions() : null),
                ...proof?.options, ...platformDrops, platformLanguage: opts.platformLanguage, platformModuleLineEndings: true,
                requireComplete: !opts.allNotes, out: directory, onFile: write,
                withParent: !!prepare || undefined, prepareParent: prepare,
                onLargeFile: function (name, hash) {
                    if (digestOnly) register(name, 1);
                    if (proof) proof.options.onLargeFile(name, hash);
                    if (opts.onFileDigest) opts.onFileDigest(name, hash);
                    files++;
                }
            });
        if (result.kind !== kinds[suffix]) throw unpackIncomplete('Тип результата не совпадает с видом исходного файла.');
        if (opts.allNotes) opts.allNotes.push.apply(opts.allNotes, result.notes);   // tools: every note instead of a refusal
        else if (result.notes.length) throw unpackIncomplete(result.notes[0] + (result.notes.length > 1 ? ' (замечаний: ' + result.notes.length + ')' : ''));
        var stem = path.basename(file, path.extname(file));
        function outputName(name) {
            if (external && name === result.name + '.xml') return stem + '.xml';
            if (external && name.startsWith(result.name + '/')) return stem + name.slice(result.name.length);
            return name;
        }
        for (var [name, data] of Object.entries(result.files)) write(outputName(name), data);
        if (embedded) for (var [name, objects] of embedded) proof.options.onSpreadsheetObjects(outputName(name), objects);
        var roots = external ? [stem + '.xml'] : ['Configuration.xml', 'ConfigDumpInfo.xml'];
        for (var name of roots) {
            var target = reader.exportPath(directory || '.', name);
            var exists = digestOnly ? present.has(name) : kept.has(name) || fs.existsSync(target) && fs.statSync(target).size;
            if (!exists) throw unpackIncomplete('Отсутствует обязательный файл ' + name + '.');
        }
        if (proof) await proof.finish(result, { ...opts, parent: parentFile, prepareParent: prepare, verifyInputs: verifyInputs, requireComplete: true });
        else verifyInputs();
        complete = true;
        return files;
    } finally {
        if (!complete && directory) {
            removeTree(directory);
            if (existing) fs.mkdirSync(directory);
        }
    }
}

async function main(argv) {
    var pos = argv.filter(function (a) { return !a.startsWith('--'); });
    function opt(k) { var a = argv.find(function (x) { return x.startsWith('--' + k + '='); }); return a ? a.slice(k.length + 3) : undefined; }
    /* context <file.epf|.erf> [--context=…] [--out=<json>]: the context index of a binary for the page's unpacking */
    if (pos[0] === 'context' && pos[1]) {
        try {
            var index = await contextOfBinary(pos[1], opt('context') || 'auto', opt('format'));
            var text = JSON.stringify(index);
            if (opt('out')) fs.writeFileSync(opt('out'), text); else console.log(text);
        } catch (e) {
            console.error(e && e.message || String(e));
            process.exitCode = 1;
        }
        return;
    }
    if (!['pack', 'unpack'].includes(pos[0]) || !pos[1] || !pos[2]) {
        console.error('usage: node v8-pack-cli.js pack <export dir> <file.cf|.cfe|.epf|.erf> [--root=<Name.xml>] [--format=83|85|854] [--source=<binary>] [--parent=<file.cf|export dir>] [--context=<export dir|file.cf|file.cfe>[;…]|auto] [--context-root=<dir auto searches from>] [--version-proof=<json>] [--notes=<file>] [--require-property-roundtrip] [--require-complete]');
        console.error('       node v8-pack-cli.js unpack <file.cf|.cfe|.epf|.erf> <new export dir> [--format=83|85|854] [--parent=<file.cf|export dir>] [--context=<export dir|file.cf|file.cfe>[;…]|auto] [--context-root=<dir auto searches from>] [--like=designer] [--version-proof=<json>] [--platform-export] [--update-stage=<new dir>]');
        process.exitCode = 2;
        return;
    }
    if (relaunchWithHeap()) return;
    var t0 = Date.now();
    try {
        if (pos[0] === 'unpack' && opt('update-stage')) {
            var updated = await require('./v8-export-update.js').updateExport(pos[1], pos[2], opt('update-stage'), { format: opt('format'), parent: opt('parent'), platformLanguage: opt('platform-language'), workers: Number(opt('workers')) || 0 });
            console.log('Файлов ' + updated.files + ', записано ' + updated.changed + ', удалено ' + updated.deleted);
            return;
        }
        if (pos[0] === 'unpack') {
            console.log('files ' + await unpackComplete(pos[1], pos[2], { format: opt('format'), parent: opt('parent'), versionProof: opt('version-proof'), platformLanguage: opt('platform-language'), context: opt('context'), contextRoot: opt('context-root'), like: opt('like'), platformExport: argv.includes('--platform-export') }));
            return;
        }
        var res = await packDir(pos[1], pos[2], { root: opt('root'), format: opt('format'), source: opt('source'), parent: opt('parent'), like: opt('like'), context: opt('context'), contextRoot: opt('context-root'),
            versionProof: opt('version-proof'), requirePropertyRoundtrip: argv.includes('--require-property-roundtrip'),
            requireComplete: argv.includes('--require-complete') });
        console.log('bytes ' + res.bytes + ' format ' + res.format + ' notes ' + res.notes.length + ' ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
        var warnings = res.queryWarnings.map(function (message) { return 'Предупреждение: ' + message; });
        if (opt('notes')) fs.writeFileSync(opt('notes'), res.notes.concat(warnings).map(function (n) { return n + '\n'; }).join(''));
        warnings.forEach(function (message) { console.log(message); });
        res.notes.slice(0, 40).forEach(function (n) { console.log('  ' + n); });
        if (res.notes.length > 40) console.log('  … ещё ' + (res.notes.length - 40));
    } catch (e) {
        console.error(typeof e?.code === 'string' && /^OWN_(?:PACK|UNPACK)_/.test(e.code) ? e.code + ': ' + e.message : e && e.stack || String(e));
        process.exitCode = 1;
        if (opt('notes') && Array.isArray(e?.notes)) fs.writeFileSync(opt('notes'), e.notes.join('\n') + '\n');
    }
}

module.exports = { packDir: packDir, contextOfBinary: contextOfBinary, loadMetadataContext: loadMetadataContext, loadContextSource: loadContextSource, resolveContextSources: resolveContextSources, unpackComplete: unpackComplete, exportFormat: exportFormat, readExportFile: readExportFile, describeExtensionLayouts: describeExtensionLayouts,
    createVersionProof: createVersionProof,
    describeMobileCompanionSignature: describeMobileCompanionSignature,
    codecAssets: ['v8-pack-cli.js', 'v8-export-update.js', 'v8-template-pool.js', 'pure-xml-dom.js', 'pako.min.js', 'query-builder-core.js', ...MODULES, ...TEMPLATES] };
if (require.main === module) main(process.argv.slice(2));
