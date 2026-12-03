'use strict';

const C = require('./v8-container.js');
const { createHash } = require('node:crypto');
const PAGE_HEADER = 31;
const PAGE_SIZE = 512;
const NAMES = ['info', 'text'];
const PLAIN_UTF8 = 'utf8-with-bom';
const PLAIN_UTF8_NO_BOM = 'utf8-no-bom';
const RESERVED_TOC_PAGE = 'reserved-page';
const MAX_TICKS = (1n << 64n) - 1n;
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const validOffset = offset => Number.isSafeInteger(offset) && offset >= -1;
const validPagePadding = value => typeof value === 'string' && value.length > 0 &&
    value.length <= Math.ceil(PAGE_SIZE / 3) * 4 && /^[A-Za-z0-9+/]+={0,2}$/.test(value) &&
    Buffer.from(value, 'base64').toString('base64') === value && Buffer.from(value, 'base64').length <= PAGE_SIZE;

function validTimestamps(pair) {
    return Array.isArray(pair) && pair.length === 2 && pair.every(ticks =>
        typeof ticks === 'string' && /^\d{1,20}$/.test(ticks) && BigInt(ticks) <= MAX_TICKS);
}

function validLayout(value) {
    if (value?.encoding === PLAIN_UTF8 || value?.encoding === PLAIN_UTF8_NO_BOM) return Object.keys(value).length === 1;
    return value && validOffset(value.textOffset) &&
        (value.toc === undefined || value.toc === RESERVED_TOC_PAGE) &&
        Array.isArray(value.timestamps) && value.timestamps.length === NAMES.length &&
        value.timestamps.every(validTimestamps) &&
        (value.pagePadding === undefined || (value.textOffset === -1 && value.parent === undefined &&
            value.segments === undefined && Array.isArray(value.pagePadding) && value.pagePadding.length === NAMES.length &&
            value.pagePadding.every(part => part === null || validPagePadding(part)) &&
            value.pagePadding.some(part => part !== null))) &&
        (value.parent === undefined || (value.textOffset === -1 && value.parent &&
            typeof value.parent.stream === 'string' && /^[a-f0-9-]{36}\.[a-f0-9]+$/i.test(value.parent.stream) &&
            typeof value.parent.sha256 === 'string' && /^[a-f0-9]{64}$/.test(value.parent.sha256) &&
            Array.isArray(value.parent.offsets) && value.parent.offsets.length === NAMES.length &&
            value.parent.offsets.every(validOffset) && value.parent.offsets.some(offset => offset >= 0)));
}

function openModule(bytes) {
    if (bytes.length < 16 || bytes[0] !== 255 || bytes[1] !== 255 || bytes[2] !== 255 || bytes[3] !== 127) return null;
    try {
        const box = C.open(bytes);
        if (box.format === 32 && box.header.pageSize === PAGE_SIZE && !box.freePages &&
            box.entries.length === NAMES.length && box.entries.every((entry, i) => entry.name === NAMES[i] && entry.hasData) &&
            box.entries[0].size < PAGE_SIZE) return box;
    } catch { /* Other compact containers may have the same signature. */ }
    return null;
}

function paddingOf(box, name) {
    const entry = box.get(name);
    if (entry.size >= PAGE_SIZE) return null;
    const dataStart = entry.dataAddress + PAGE_HEADER;
    return [dataStart + entry.size, dataStart + PAGE_SIZE];
}

function moduleHeaderLayout(box) {
    const timestamps = box.entries.map(entry => [String(entry.created), String(entry.modified)]);
    return box.header.version === 2 ? { timestamps, toc: RESERVED_TOC_PAGE } : { timestamps };
}

function rebuildModule(box, layout, text) {
    const offsets = layout.parent?.offsets || [layout.textOffset, -1];
    const reserveTocPage = layout.toc === RESERVED_TOC_PAGE;
    const bytes = C.write(32, NAMES.map((name, i) => ({
        name, data: box.read(name),
        created: BigInt(layout.timestamps[i][0]), modified: BigInt(layout.timestamps[i][1]),
    })), { header: { version: reserveTocPage ? 2 : 1 }, compactToc: true, reserveTocPage });
    if (offsets.some(offset => offset >= 0)) {
        const output = C.open(bytes);
        for (const [i, name] of NAMES.entries()) {
            if (offsets[i] < 0) continue;
            const range = paddingOf(output, name);
            if (!range || range[1] > bytes.length || offsets[i] > text.length - (range[1] - range[0])) return null;
            bytes.set(text.subarray(offsets[i], offsets[i] + range[1] - range[0]), range[0]);
        }
    }
    if (layout.pagePadding) {
        const output = C.open(bytes);
        for (const [i, part] of layout.pagePadding.entries()) {
            if (part === null) continue;
            const range = paddingOf(output, NAMES[i]);
            const padding = Buffer.from(part, 'base64');
            if (!range || range[1] > bytes.length || padding.length !== range[1] - range[0]) return null;
            bytes.set(padding, range[0]);
        }
    }
    return bytes;
}

function describeModule(bytes) {
    const box = openModule(bytes);
    if (!box) return null;
    const [start, end] = paddingOf(box, 'info');
    if (end > bytes.length) return null;
    const padding = bytes.subarray(start, end);
    const hasPadding = padding.some(byte => byte !== 0);
    const text = box.read('text');
    const textOffset = hasPadding ? Buffer.from(text).indexOf(padding) : -1;
    if (hasPadding && textOffset < 0) return null;
    const layout = { ...moduleHeaderLayout(box), textOffset };
    if (!hasPadding && !layout.toc && layout.timestamps.every(pair => pair.every(ticks => ticks === '0'))) return null;
    const reconstructed = rebuildModule(box, layout, text);
    return reconstructed && Buffer.from(reconstructed).equals(Buffer.from(bytes)) ? layout : null;
}

/* Source offsets refer only to the logical text of the matching parent module. */
function describeParentModule(bytes, parentBytes, stream) {
    const box = openModule(bytes), parent = parentBytes && openModule(parentBytes);
    if (!box || !parent) return null;
    const text = Buffer.from(parent.read('text')), offsets = [];
    for (const name of NAMES) {
        const range = paddingOf(box, name);
        if (range && range[1] > bytes.length) return null;
        const padding = range && bytes.subarray(range[0], range[1]);
        const used = padding && padding.some(byte => byte !== 0);
        const offset = used ? text.indexOf(padding) : -1;
        if (used && offset < 0) return null;
        offsets.push(offset);
    }
    const layout = {
        ...moduleHeaderLayout(box),
        textOffset: -1,
        parent: { stream, sha256: digest(text), offsets },
    };
    if (!validLayout(layout)) return null;
    const rebuilt = rebuildModule(box, layout, text);
    return rebuilt && Buffer.from(rebuilt).equals(Buffer.from(bytes)) ? layout : null;
}

/* Preserve the unused portions of short pages when no logical source covers them.
 * The module's info and text are still rebuilt from the export. */
function describeModulePadding(compiled, original) {
    const box = openModule(original);
    if (!box || !openModule(compiled)) return null;
    const pagePadding = NAMES.map(name => {
        const range = paddingOf(box, name);
        if (!range || range[1] > original.length) return null;
        const padding = original.subarray(...range);
        return padding.some(byte => byte !== 0) ? Buffer.from(padding).toString('base64') : null;
    });
    const layout = { ...moduleHeaderLayout(box), textOffset: -1, pagePadding };
    const restored = restoreModule(compiled, layout);
    return restored && Buffer.from(restored).equals(Buffer.from(original)) ? layout : null;
}

function plainModuleText(box) {
    const text = box.read('text');
    return text[0] === 0xef && text[1] === 0xbb && text[2] === 0xbf ? text : null;
}

function describePlainModule(compiled, original) {
    const box = openModule(compiled), text = box && plainModuleText(box);
    if (!text) return null;
    if (Buffer.from(text).equals(original)) return { encoding: PLAIN_UTF8 };
    return Buffer.from(text.subarray(3)).equals(original) ? { encoding: PLAIN_UTF8_NO_BOM } : null;
}

function restoreModule(bytes, layout, parentBytes) {
    const box = validLayout(layout) && openModule(bytes);
    if (!box) return null;
    if (layout.encoding === PLAIN_UTF8) return plainModuleText(box);
    if (layout.encoding === PLAIN_UTF8_NO_BOM) return plainModuleText(box)?.subarray(3) ?? null;
    if (!layout.parent) return rebuildModule(box, layout, box.read('text'));
    const parent = parentBytes && openModule(parentBytes);
    if (!parent) return null;
    const text = parent.read('text');
    return digest(text) === layout.parent.sha256 ? rebuildModule(box, layout, text) : null;
}

module.exports = { describeModule, describeParentModule, describePlainModule, describeModulePadding, restoreModule, validLayout, validTimestamps, openModule, paddingOf, moduleHeaderLayout };
