'use strict';

const { createHash } = require('node:crypto');
const { openCheckedReader } = require('./v8-container.js');

const MAX_LAYOUT_BYTES = 1024 * 1024;
const MAX_LAYOUT_SECTIONS = 4096;
const MAX_OVERHEAD = 8 * 1024 * 1024;
const READ_LIMITS = { maxDocument: MAX_OVERHEAD, maxPages: MAX_LAYOUT_SECTIONS * 4 };
const ZEROES = Buffer.alloc(4096);
const LIVE_DATA = range => range.kind === 'pageData' && range.owner === 'entryData';

function fitsLayout(size, used) {
    return Number.isSafeInteger(size) && size >= used && size - used <= MAX_OVERHEAD;
}

function describe(box, reader) {
    const format = box.layout === 'wrapped64' ? 64 : box.layout === 'plain32' ? 32 : null;
    const endOfChain = format === 64 ? 0xffffffffffffffffn : 0x7fffffffn;
    if (!format || BigInt(box.payload.header.first) === endOfChain) return undefined;
    const { base } = box.payload;
    const size = reader.size - base, used = box.payload.entries.reduce((total, entry) => total + entry.size, 0);
    if (!fitsLayout(size, used)) return undefined;
    let payload;
    try {
        payload = openCheckedReader(reader, { format, base, streamData: true, includeByteLayout: true, limits: READ_LIMITS });
    } catch (error) {
        if (error.name !== 'V8ContainerError') throw error;
        return undefined;
    }
    if (payload.extent !== size) return undefined;
    const sections = [];
    let stored = 0;
    function saveAllocation(from, to) {
        for (let at = from; at < to; at += ZEROES.length) {
            const data = Buffer.from(reader.read(base + at, Math.min(ZEROES.length, to - at)));
            let first = 0, end = data.length;
            while (first < end && data[first] === 0) first++;
            if (first === end) continue;
            while (data[end - 1] === 0) end--;
            stored += end - first;
            if (stored > MAX_LAYOUT_BYTES || sections.length === MAX_LAYOUT_SECTIONS) return false;
            sections.push([at + first, data.subarray(first, end).toString('base64')]);
        }
        return true;
    }
    let from = 0;
    for (const range of payload.byteLayout) {
        if (!LIVE_DATA(range)) continue;
        if (!saveAllocation(from, range.start)) return undefined;
        from = range.end;
    }
    if (!saveAllocation(from, size)) return undefined;
    const hash = createHash('sha256');
    for (let at = 0; at < reader.size; at += 1 << 20) hash.update(reader.read(at, Math.min(1 << 20, reader.size - at)));
    return { size, sha256: hash.digest('hex'), sections };
}

function decode(layout) {
    if (!layout || !Number.isSafeInteger(layout.size) || layout.size < 75 ||
        typeof layout.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(layout.sha256) ||
        !Array.isArray(layout.sections) || !layout.sections.length || layout.sections.length > MAX_LAYOUT_SECTIONS) return null;
    let total = 0, previousEnd = 0;
    const sections = [];
    for (const section of layout.sections) {
        if (!Array.isArray(section) || section.length !== 2) return null;
        const [start, encoded] = section;
        if (!Number.isSafeInteger(start) || start < previousEnd || typeof encoded !== 'string' ||
            !encoded.length || encoded.length > Math.ceil(ZEROES.length / 3) * 4) return null;
        const data = Buffer.from(encoded, 'base64');
        const end = start + data.length;
        total += data.length;
        if (end > layout.size || total > MAX_LAYOUT_BYTES || data.length > ZEROES.length ||
            data.toString('base64') !== encoded || !data[0] || !data.at(-1)) return null;
        sections.push({ start, end, data });
        previousEnd = end;
    }
    return sections;
}

function sparseReader(size, sections) {
    return { size, read(start, length) {
        const data = Buffer.alloc(length);
        let lo = 0, hi = sections.length;
        while (lo < hi) {
            const mid = (lo + hi) >>> 1;
            if (sections[mid].end <= start) lo = mid + 1;
            else hi = mid;
        }
        for (let i = lo; i < sections.length && sections[i].start < start + length; i++) {
            const section = sections[i], begin = Math.max(start, section.start);
            section.data.copy(data, begin - start, begin - section.start, Math.min(section.end, start + length) - section.start);
        }
        return data;
    } };
}

function replay(prefix, entries, layout, sink, format = 64) {
    const sections = decode(layout);
    if (!sections || entries.some(entry => !(entry.data instanceof Uint8Array))) return undefined;
    const { size } = layout, used = entries.reduce((total, entry) => total + entry.data.length, 0);
    if (!fitsLayout(size, used)) return undefined;
    let payload;
    try {
        payload = openCheckedReader(sparseReader(size, sections), {
            format, streamData: true, limits: READ_LIMITS,
        });
    } catch (error) {
        if (error.name !== 'V8ContainerError') throw error;
        return undefined;
    }
    if (payload.extent !== size || !payload.freePages || payload.entries.length !== entries.length ||
        new Set(entries.map(entry => entry.name)).size !== entries.length) return undefined;
    const pieces = sections.slice();
    for (const entry of entries) {
        const stored = payload.get(entry.name);
        if (!stored?.hasData || stored.size !== entry.data.length) return undefined;
        let offset = 0;
        for (const [start, length] of payload.parts(stored)) {
            pieces.push({ start, end: start + length, data: entry.data.subarray(offset, offset + length) });
            offset += length;
        }
    }
    pieces.sort((a, b) => a.start - b.start);
    const hash = createHash('sha256').update(prefix);
    let at = 0;
    function zerosUntil(end) {
        while (at < end) {
            const length = Math.min(end - at, ZEROES.length);
            hash.update(ZEROES.subarray(0, length));
            at += length;
        }
    }
    for (const piece of pieces) {
        // No snapshot section may replace a byte of a rebuilt stream.
        if (piece.start < at) return undefined;
        zerosUntil(piece.start);
        hash.update(piece.data);
        at = piece.end;
    }
    zerosUntil(size);
    if (hash.digest('hex') !== layout.sha256) return undefined;

    sink.resize(prefix.length + size);
    sink.write(0, prefix);
    for (const piece of pieces) sink.write(prefix.length + piece.start, piece.data);
    return prefix.length + size;
}

module.exports = { describe, replay, valid: layout => decode(layout) !== null };
