'use strict';

const { createHash } = require('node:crypto');
const C = require('./v8-container.js');
const { openModule, paddingOf, restoreModule, validLayout, validTimestamps, moduleHeaderLayout } = require('./v8-module-layout.js');
const { pageHeaderText, entryHeaderBytes } = C._;

const MAX_PAGE_SIZE = 512;
const MIN_MATCH_LENGTH = 8;
const MIN_ANCHOR_LENGTH = 6;
const MAX_DENSE_STATES = 1 << 17;
const DENSE_PREFIX_STATES = 1 << 15;
const MAX_HTML_PAGES = 128;
const PAGES = ['info', 'text'];
const PARENT_PAGES = ['page-info', 'page-text'];
const SIBLING_PAGES = ['sibling-info', 'sibling-text'];
const SPREADSHEET_HEADER = Buffer.from('MOXCEL\x00');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const offset = value => Number.isSafeInteger(value) && value >= 0;
const LAST_PAGE = 0x7fffffff;
const EMBEDDED_ENTRY_NAMES = ['info', 'text', '$Stream$'];
const PAGE_HEADER_SIZE = pageHeaderText(0, 0, LAST_PAGE, 8).length;
const MIN_HEADER_SUFFIX = 8;
const ENTRY_NAME_OFFSET = 20;
const EMBEDDED_ENTRY_HEADER = /\r\n(00000020|00000028) \1 7fffffff \r\n/g;
const UTF8_BOM = Buffer.from('\uFEFF');
const MODULE_DATA_HEADER = /^\r\n([a-f0-9]{8}) ([a-f0-9]{8}) 7fffffff \r\n$/;
const TERMINAL_PAGE_HEADER = /\r\n([a-f0-9]{8}) ([a-f0-9]{8}) 7fffffff \r\n/g;

function embeddedEntrySize(entry) {
    if (entry.kind === 'terminal') return PAGE_HEADER_SIZE;
    const metadataSize = ENTRY_NAME_OFFSET + 4 + 2 * entry.name.length;
    if (entry.kind === 'metadata') return entry.wrapperLength + metadataSize;
    const headerSize = 2 * PAGE_HEADER_SIZE + metadataSize;
    return headerSize + (entry.inlineInfo ? entry.size : entry.utf8Bom ? UTF8_BOM.length : 0);
}

function validEntryPage(entry) {
    if (entry?.kind === 'metadata') {
        return offset(entry.at) && EMBEDDED_ENTRY_NAMES.includes(entry.name) && validTimestamps(entry.timestamps) &&
            Number.isInteger(entry.wrapperLength) && MIN_HEADER_SUFFIX <= entry.wrapperLength &&
            (entry.wrapperLength === PAGE_HEADER_SIZE || entry.at === 0 && entry.wrapperLength < PAGE_HEADER_SIZE) &&
            entry.at + embeddedEntrySize(entry) <= MAX_PAGE_SIZE;
    }
    if (entry?.kind === 'terminal') {
        return offset(entry.at) && entry.at + PAGE_HEADER_SIZE <= MAX_PAGE_SIZE && offset(entry.size) && entry.size < LAST_PAGE &&
            (entry.capacity === entry.size || entry.capacity === Math.max(MAX_PAGE_SIZE, entry.size));
    }
    return entry && offset(entry.at) && EMBEDDED_ENTRY_NAMES.includes(entry.name) && validTimestamps(entry.timestamps) &&
        Number.isInteger(entry.size) && entry.size > 0 && entry.size < LAST_PAGE &&
        (entry.inlineInfo === undefined || entry.inlineInfo === true && entry.name === 'info' && entry.size < MAX_PAGE_SIZE) &&
        (entry.utf8Bom === undefined || entry.utf8Bom === true && entry.name === 'text' && entry.size >= UTF8_BOM.length) &&
        entry.at + embeddedEntrySize(entry) <= MAX_PAGE_SIZE;
}

function validEntryPages(pages) {
    return pages === undefined || Array.isArray(pages) && pages.length === PAGES.length &&
        pages.every(page => Array.isArray(page) && page.length <= Math.floor(MAX_PAGE_SIZE / PAGE_HEADER_SIZE) &&
            page.every((entry, i) => validEntryPage(entry) &&
                (i === 0 || page[i - 1].at + embeddedEntrySize(page[i - 1]) <= entry.at)));
}

function embeddedEntryBytes(entry, info) {
    if (entry.kind === 'terminal') return Buffer.from(pageHeaderText(entry.size, entry.capacity, LAST_PAGE, 8));
    const [created, modified] = entry.timestamps.map(BigInt);
    const header = entryHeaderBytes(entry.name, created, modified, 0);
    const wrapper = pageHeaderText(header.length, header.length, LAST_PAGE, 8);
    if (entry.kind === 'metadata') return Buffer.concat([Buffer.from(wrapper.slice(-entry.wrapperLength)), header]);
    const body = pageHeaderText(entry.size, Math.max(MAX_PAGE_SIZE, entry.size), LAST_PAGE, 8);
    const parts = [Buffer.from(wrapper), header, Buffer.from(body)];
    if (entry.inlineInfo) parts.push(info);
    if (entry.utf8Bom) parts.push(UTF8_BOM);
    return Buffer.concat(parts);
}

function canCoverEntry(region, at, end) {
    return end <= region.bytes.length && region.covered.subarray(at, end).some(byte => !byte) &&
        !region.entryPages.some(entry => entry.at < end && at < entry.at + embeddedEntrySize(entry));
}

function coverEntryMetadata(region, bytes) {
    for (const name of EMBEDDED_ENTRY_NAMES) {
        const label = Buffer.from(name, 'utf16le'), length = ENTRY_NAME_OFFSET + label.length + 4;
        for (let found = bytes.indexOf(label, ENTRY_NAME_OFFSET + MIN_HEADER_SUFFIX); found >= 0;
            found = bytes.indexOf(label, found + 1)) {
            const metadataAt = found - ENTRY_NAME_OFFSET, end = metadataAt + length;
            const at = Math.max(0, metadataAt - PAGE_HEADER_SIZE);
            if (!canCoverEntry(region, at, end)) continue;
            const entry = { at, kind: 'metadata', wrapperLength: metadataAt - at, name,
                timestamps: [bytes.readBigUInt64LE(metadataAt).toString(), bytes.readBigUInt64LE(metadataAt + 8).toString()] };
            if (!embeddedEntryBytes(entry).equals(bytes.subarray(at, end))) continue;
            region.covered.fill(1, at, end);
            region.entryPages.push(entry);
        }
    }
}

/* The unused part of a module page can retain earlier stream headers.
 * Prefer complete entries before recovering their isolated pieces. */
function coverEntryPages(region, info) {
    if (region.covered.every(byte => byte)) return;
    const bytes = Buffer.from(region.bytes);
    const serialized = bytes.toString('latin1');
    for (const marker of serialized.matchAll(EMBEDDED_ENTRY_HEADER)) {
        const at = marker.index, entrySize = parseInt(marker[1], 16);
        const dataHeaderAt = at + PAGE_HEADER_SIZE + entrySize, end = dataHeaderAt + PAGE_HEADER_SIZE;
        if (end > bytes.length) continue;
        const entryHeader = bytes.subarray(at + PAGE_HEADER_SIZE, dataHeaderAt);
        const name = entryHeader.toString('utf16le', ENTRY_NAME_OFFSET, entrySize - 4);
        const match = MODULE_DATA_HEADER.exec(bytes.toString('ascii', dataHeaderAt, end));
        if (!match || !EMBEDDED_ENTRY_NAMES.includes(name)) continue;
        const size = parseInt(match[1], 16), entry = { at, name, size,
            timestamps: [entryHeader.readBigUInt64LE(0).toString(), entryHeader.readBigUInt64LE(8).toString()] };
        if (name === 'info' && size === info.length && bytes.subarray(end, end + size).equals(info)) entry.inlineInfo = true;
        if (name === 'text' && size >= UTF8_BOM.length && bytes.subarray(end, end + UTF8_BOM.length).equals(UTF8_BOM)) entry.utf8Bom = true;
        if (!validEntryPage(entry)) continue;
        const data = embeddedEntryBytes(entry, info), to = at + data.length;
        const previous = region.entryPages.at(-1);
        if (previous && previous.at + embeddedEntrySize(previous) > at) continue;
        if (!data.equals(bytes.subarray(at, to)) || region.covered.subarray(at, to).every(byte => byte)) continue;
        region.covered.fill(1, at, to);
        region.entryPages.push(entry);
    }
    coverEntryMetadata(region, bytes);
    for (const marker of serialized.matchAll(TERMINAL_PAGE_HEADER)) {
        const at = marker.index, end = at + PAGE_HEADER_SIZE;
        if (!canCoverEntry(region, at, end)) continue;
        const entry = { at, kind: 'terminal', size: parseInt(marker[1], 16), capacity: parseInt(marker[2], 16) };
        if (!validEntryPage(entry)) continue;
        region.covered.fill(1, at, end);
        region.entryPages.push(entry);
    }
    region.entryPages.sort((a, b) => a.at - b.at);
}

function hasLongSegment(page, at) {
    return page.some(segment => Array.isArray(segment) && segment[1] >= MIN_MATCH_LENGTH &&
        segment[0] <= at && at < segment[0] + segment[1]);
}

function isSiblingPage(source) {
    return source.scope === 'extension' && SIBLING_PAGES.includes(source.kind);
}

function validSegmentLayout(layout) {
    if (!layout) return false;
    const { sources, segments, entryPages } = layout;
    return validLayout(layout) && layout.textOffset === -1 && layout.parent === undefined &&
        validEntryPages(entryPages) && Array.isArray(sources) && sources.length <= 2 * MAX_PAGE_SIZE &&
        sources.every(source => source && ['extension', 'parent'].includes(source.scope) &&
            (['text', 'record', 'spreadsheet'].includes(source.kind) ||
                source.kind === 'html' && offset(source.page) && source.page < MAX_HTML_PAGES &&
                    (source.lineEndings === undefined || source.lineEndings === 'lf') ||
                source.scope === 'parent' && PARENT_PAGES.includes(source.kind) || isSiblingPage(source)) &&
            typeof source.stream === 'string' &&
            /^[a-f0-9-]{36}(?:\.[a-f0-9]+)?$/i.test(source.stream) &&
            typeof source.sha256 === 'string' && /^[a-f0-9]{64}$/.test(source.sha256)) &&
        Array.isArray(segments) && segments.length === PAGES.length &&
        segments.every((page, index) => Array.isArray(page) && page.length <= MAX_PAGE_SIZE && page.every(segment => {
            if (!Array.isArray(segment) || segment.length !== 4 || !segment.every(offset)) return false;
            const [at, length, source, start] = segment;
            if (at + length > MAX_PAGE_SIZE || source >= sources.length) return false;
            if (isSiblingPage(sources[source])) return length >= MIN_MATCH_LENGTH && start + length <= MAX_PAGE_SIZE;
            const { kind } = sources[source];
            if (PARENT_PAGES.includes(kind)) {
                return kind === PARENT_PAGES[index] && (length >= MIN_MATCH_LENGTH ||
                    length > 0 && page.length === 1 && at === 0 && start === 0 ||
                    length >= MIN_ANCHOR_LENGTH && hasLongSegment(page, at));
            }
            const entries = entryPages?.[index] ?? [];
            const anchored = position => hasLongSegment(page, position) || entries.some(entry =>
                entry.at <= position && position < entry.at + embeddedEntrySize(entry));
            return length >= MIN_MATCH_LENGTH ||
                length > 0 && page.length === 1 && !entries.length && at === 0 && kind === 'text' ||
                length >= MIN_ANCHOR_LENGTH && anchored(at) && anchored(at + length - 1);
        })) &&
        (segments.some(page => page.length) || entryPages?.some(page => page.length) === true);
}

function logicalSource(bytes, allowSpreadsheet) {
    if (!bytes || bytes.length < 4) return null;
    if (bytes[0] === 0xff && bytes[1] === 0xff && bytes[2] === 0xff && bytes[3] === 0x7f) {
        try {
            const module = C.open(bytes);
            if (module.has('info') && module.has('text')) return { kind: 'text', data: Buffer.from(module.read('text')) };
        } catch { return null; }
    }
    if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf && (bytes[3] === 0x7b || bytes[3] === 0x3c)) {
        return { kind: 'record', data: bytes };
    }
    if (allowSpreadsheet && bytes[0] === SPREADSHEET_HEADER[0] &&
        Buffer.from(bytes.subarray(0, SPREADSHEET_HEADER.length)).equals(SPREADSHEET_HEADER)) return { kind: 'spreadsheet', data: bytes };
    return null;
}

function* htmlSourcePages(bytes) {
    const raw = bytes && Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (!raw || !/^\uFEFF\{5,\d+,"[\w-]+",/.test(raw.subarray(0, 64).toString('utf8'))) return;
    let fields;
    try { fields = require('./v8-export.js').parse(raw.toString('utf8')); } catch { return; }
    const count = Number(fields?.[1]);
    if (fields?.[0] !== '5' || !Number.isInteger(count) || count < 1 || count > MAX_HTML_PAGES || fields.length < 2 + 2 * count) return;
    for (let page = 0; page < count; page++) {
        const language = fields[2 + 2 * page]?.s, blob = fields[3 + 2 * page]?.b64;
        if (!language || !/^[\w-]+$/.test(language) || typeof blob !== 'string') continue;
        const data = Buffer.from(blob, 'base64');
        if (/^(?:\uFEFF)?\s*<(?:!doctype|html|head|body|p|div)\b/i.test(data.subarray(0, 96).toString('utf8'))) {
            yield { kind: 'html', page, data };
            if (data.includes('\r\n')) {
                const lf = Buffer.from(data.toString('latin1').replace(/\r\n/g, '\n'), 'latin1');
                yield { kind: 'html', page, lineEndings: 'lf', data: lf };
            }
        }
    }
}

function* logicalDonors(readSources, spreadsheets, htmlPages) {
    for (const { scope, stream, raw } of readSources()) {
        const logical = logicalSource(raw, spreadsheets);
        if (!logical) continue;
        yield { scope, stream, ...logical };
        if (htmlPages && logical.kind === 'record') {
            for (const page of htmlSourcePages(raw)) yield { scope, stream, ...page };
        }
    }
}

function donorReference({ data, ...source }) {
    return { ...source, sha256: digest(data) };
}

function contentOf(box) {
    return PAGES.map(name => Buffer.from(box.read(name)));
}

function pageSource(bytes, box, index) {
    const range = paddingOf(box, PAGES[index]);
    return range && range[1] <= bytes.length ? bytes.subarray(...range) : null;
}

function restoreModuleSegments(bytes, layout, readSource) {
    if (!bytes || !validSegmentLayout(layout)) return null;
    const output = restoreModule(bytes, { timestamps: layout.timestamps, textOffset: -1, toc: layout.toc });
    if (!output) return null;
    const module = C.open(output);
    const sources = layout.sources.map(source => {
        const raw = readSource(source), sibling = isSiblingPage(source);
        const index = (sibling ? SIBLING_PAGES : PARENT_PAGES).indexOf(source.kind);
        if (index >= 0) {
            const donor = raw && openModule(raw);
            if (!donor || !sibling && !contentOf(donor).every((data, i) => data.equals(module.read(PAGES[i])))) return null;
            const page = pageSource(raw, donor, index);
            return page && digest(page) === source.sha256 ? page : null;
        }
        if (source.kind === 'html') {
            for (const { page, lineEndings, data } of htmlSourcePages(raw)) {
                if (page === source.page && lineEndings === source.lineEndings) return digest(data) === source.sha256 ? data : null;
            }
            return null;
        }
        const logical = logicalSource(raw, source.kind === 'spreadsheet');
        if (logical && logical.kind === source.kind && digest(logical.data) === source.sha256) return logical.data;
        if (source.kind !== 'text' || !raw) return null;
        // A module donor can be restored to plain UTF-8 before dependent layouts run.
        if (digest(raw) === source.sha256) return raw;
        const withBom = Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), raw]);
        return digest(withBom) === source.sha256 ? withBom : null;
    });
    if (sources.some(source => !source)) return null;
    for (const [index, page] of layout.segments.entries()) {
        const entries = layout.entryPages?.[index] ?? [];
        if (!page.length && !entries.length) continue;
        const range = paddingOf(module, PAGES[index]);
        if (!range || range[1] > output.length) return null;
        const paddingLength = range[1] - range[0];
        const info = entries.length ? module.read('info') : null;
        for (const entry of entries) {
            if (entry.inlineInfo && info.length !== entry.size) return null;
            const data = embeddedEntryBytes(entry, info);
            if (entry.at + data.length > paddingLength) return null;
            output.set(data, range[0] + entry.at);
        }
        for (const [at, length, source, start] of [...page].sort((a, b) =>
            Number(a[1] < MIN_MATCH_LENGTH) - Number(b[1] < MIN_MATCH_LENGTH))) {
            const data = sources[source];
            if (at + length > paddingLength || start > data.length - length) return null;
            if (length < MIN_MATCH_LENGTH) {
                if (page.length === 1 && !entries.length) {
                    if (length !== paddingLength) return null;
                } else {
                    const parentSuffix = PARENT_PAGES.includes(layout.sources[source].kind);
                    if (data[start] !== output[range[0] + at] ||
                        (parentSuffix ? at + length !== paddingLength :
                            data[start + length - 1] !== output[range[0] + at + length - 1])) return null;
                }
            }
            output.set(data.subarray(start, start + length), range[0] + at);
        }
    }
    return output;
}

function modulePages(bytes) {
    const box = openModule(bytes);
    if (!box) return null;
    const pages = PAGES.map((_, index) => pageSource(bytes, box, index) ?? new Uint8Array());
    return { ...moduleHeaderLayout(box), pages, contents: contentOf(box) };
}

function makeTransitions(trie) {
    const denseOnly = trie.length <= MAX_DENSE_STATES;
    const dense = new Uint32Array(256 * (denseOnly ? trie.length : DENSE_PREFIX_STATES));
    // In a large trie, match the common prefixes with a table and keep deeper states sparse.
    const rows = denseOnly ? null : new Int32Array(trie.length).fill(-1);
    const failures = new Uint32Array(trie.length), queue = [0];
    const rowOf = state => rows ? rows[state] : state;
    function follow(state, byte) {
        for (;;) {
            const row = rowOf(state);
            if (row >= 0) return dense[row * 256 + byte];
            const next = trie[state].get(byte);
            if (next !== undefined) return next;
            state = failures[state];
        }
    }
    for (let i = 0; i < queue.length; i++) {
        const state = queue[i], failure = failures[state];
        if (rows && i < DENSE_PREFIX_STATES) rows[state] = i;
        const row = rowOf(state), base = row * 256;
        if (state && row >= 0) {
            // Breadth-first order places each failure state before its dependent row.
            const fallback = rowOf(failure) * 256;
            dense.copyWithin(base, fallback, fallback + 256);
        }
        for (const [byte, next] of trie[state]) {
            if (row >= 0) dense[base + byte] = next;
            if (state) failures[next] = follow(failure, byte);
            queue.push(next);
        }
    }
    return denseOnly ? (state, byte) => dense[state * 256 + byte] : follow;
}

function makeLayout(regions, headerLayout) {
    if (regions.some(region => region.covered.some(byte => !byte))) return null;
    const sources = new Map();
    function segment(part) {
        if (!sources.has(part.source)) sources.set(part.source, sources.size);
        return [part.from, part.to - part.from, sources.get(part.source), part.start];
    }
    const segments = regions.map(region => {
        const parts = region.parts.sort((a, b) => b.to - a.to || a.from - b.from), output = [];
        for (let at = 0; at < region.bytes.length;) {
            if (!region.bytes[at]) { at++; continue; }
            const part = parts.find(p => p.from <= at && p.to > at);
            if (!part) { at++; continue; }
            output.push(segment(part));
            at = part.to;
        }
        output.push(...region.anchors.map(segment));
        return output;
    });
    const layout = { ...headerLayout, textOffset: -1, sources: [...sources.keys()], segments };
    const entryPages = regions.map(region => region.entryPages);
    if (entryPages.some(page => page.length)) layout.entryPages = entryPages;
    return layout;
}

function uncoveredRegion(bytes) {
    return { bytes, covered: Uint8Array.from(bytes, byte => Number(!byte)), parts: [], anchors: [], entryPages: [] };
}

function pageAnchors({ bytes, covered }) {
    if (covered.every(byte => byte)) return [];
    const possible = covered.slice(), candidates = [];
    for (let length = MIN_ANCHOR_LENGTH; length < MIN_MATCH_LENGTH; length++) {
        for (let from = 0; from <= bytes.length - length; from++) {
            const to = from + length;
            if (!bytes[from] || !bytes[to - 1] || !covered[from] || !covered[to - 1] ||
                covered.subarray(from, to).every(byte => byte)) continue;
            possible.fill(1, from, to);
            candidates.push({ from, to, bytes: bytes.subarray(from, to) });
        }
    }
    return possible.every(byte => byte) ? candidates : null;
}

function anchorIndex(gaps) {
    const patterns = new Set();
    for (const candidates of gaps.values()) {
        for (const candidate of candidates) {
            candidate.pattern = Buffer.from(candidate.bytes).toString('latin1');
            patterns.add(candidate.pattern);
        }
    }
    // Buffer.indexOf is faster for a small number of anchors. Larger searches
    // scan each donor once for all six-byte prefixes and check the optional seventh byte.
    if (patterns.size < 128) return null;
    const trie = [new Map()], matches = [];
    for (const pattern of patterns) {
        let state = 0;
        for (let i = 0; i < MIN_ANCHOR_LENGTH; i++) {
            const byte = pattern.charCodeAt(i);
            if (!trie[state].has(byte)) {
                trie[state].set(byte, trie.length);
                trie.push(new Map());
            }
            state = trie[state].get(byte);
        }
        (matches[state] ??= []).push(pattern);
    }
    const nextState = makeTransitions(trie);
    return function findAnchors(bytes) {
        const found = new Map();
        let state = 0;
        for (let i = 0; i < bytes.length; i++) {
            state = nextState(state, bytes[i]);
            const matchesAt = matches[state];
            if (!matchesAt) continue;
            for (const pattern of matchesAt) {
                if (pattern.length > MIN_ANCHOR_LENGTH && pattern.charCodeAt(MIN_ANCHOR_LENGTH) !== bytes[i + 1]) continue;
                if (!found.has(pattern)) found.set(pattern, i + 1 - MIN_ANCHOR_LENGTH);
            }
        }
        return found;
    };
}

function matchAnchors(targets, readSources, spreadsheets, htmlPages) {
    const gaps = new Map();
    for (const { regions } of targets.values()) {
        const candidates = regions.map(pageAnchors);
        if (candidates.some(list => !list)) continue;
        candidates.forEach((list, index) => {
            if (list.length) gaps.set(regions[index], list);
        });
    }
    if (!gaps.size) return;
    const findAnchors = anchorIndex(gaps);
    for (const donor of logicalDonors(readSources, spreadsheets, htmlPages)) {
        const { data } = donor;
        const bytes = Buffer.isBuffer(data) ? data : Buffer.from(data.buffer, data.byteOffset, data.byteLength);
        const found = findAnchors?.(bytes);
        if (found && !found.size) continue;
        let source;
        for (const [region, candidates] of gaps) {
            const { covered } = region;
            for (const candidate of candidates) {
                const { from, to } = candidate;
                if (covered.subarray(from, to).every(byte => byte)) continue;
                const start = found ? found.get(candidate.pattern) ?? -1 : bytes.indexOf(candidate.bytes);
                if (start < 0) continue;
                source ??= donorReference(donor);
                covered.fill(1, from, to);
                region.anchors.push({ from, to, source, start });
            }
            if (covered.every(byte => byte)) gaps.delete(region);
        }
        if (!gaps.size) break;
    }
}

function matchPageFragments(region, donor, sourceRef, minNonzero = 0) {
    const { bytes, covered, parts } = region;
    for (let at = 0; at + MIN_MATCH_LENGTH <= bytes.length; at++) {
        if (covered.subarray(at, at + MIN_MATCH_LENGTH).every(byte => byte)) continue;
        let from = at, to = at + MIN_MATCH_LENGTH;
        const seed = bytes.subarray(from, to);
        if (minNonzero && seed.filter(Boolean).length < minNonzero) continue;
        let start = donor.indexOf(seed);
        if (start < 0) continue;
        while (from > 0 && start > 0 && bytes[from - 1] === donor[start - 1]) { from--; start--; }
        while (to < bytes.length && start + to - from < donor.length && bytes[to] === donor[start + to - from]) to++;
        covered.fill(1, from, to);
        parts.push({ from, to, start, source: sourceRef() });
    }
}

function matchParentPage(region, donor, sourceRef) {
    const { bytes, covered, parts, anchors } = region;
    if (donor.equals(bytes)) {
        covered.fill(1);
        parts.push({ from: 0, to: bytes.length, start: 0, source: sourceRef() });
        return;
    }
    matchPageFragments(region, donor, sourceRef);
    if (covered.at(-1)) return;
    const suffixes = region.suffixes ??= new Map();
    for (let length = MIN_ANCHOR_LENGTH; length < MIN_MATCH_LENGTH && length < bytes.length; length++) {
        const from = bytes.length - length;
        if (!bytes[from]) continue;
        if (!suffixes.has(from)) {
            const start = donor.indexOf(bytes.subarray(from));
            if (start >= 0) suffixes.set(from, { from, to: bytes.length, start, source: sourceRef() });
        }
        if (!suffixes.has(from) || !parts.some(part => part.from <= from && from < part.to && part.to - part.from >= MIN_MATCH_LENGTH)) continue;
        anchors.push(suffixes.get(from));
        covered.fill(1, from);
        break;
    }
}

function findParentPages(targets, readSources) {
    const pending = new Set(), bySize = new Map();
    for (const [id, { regions, contents }] of targets) {
        if (regions.every(region => region.covered.every(byte => byte))) continue;
        const size = contents.map(data => data.length).join(':');
        if (!bySize.has(size)) bySize.set(size, []);
        bySize.get(size).push({ id, regions, contents });
        pending.add(id);
    }
    if (!pending.size) return;
    for (const { scope, stream, raw } of readSources('parent')) {
        if (scope !== 'parent') continue;
        const box = raw && openModule(raw);
        if (!box) continue;
        const size = box.entries.map(entry => entry.size).join(':'), candidates = bySize.get(size);
        if (!candidates) continue;
        const contents = contentOf(box), pages = PAGES.map((_, i) => pageSource(raw, box, i)), refs = [];
        for (const { id, regions, contents: expected } of candidates) {
            if (!pending.has(id) || !contents.every((value, index) => value.equals(expected[index]))) continue;
            for (const [index, region] of regions.entries()) {
                const page = pages[index];
                if (!page || region.covered.every(byte => byte)) continue;
                const donor = Buffer.isBuffer(page) ? page : Buffer.from(page.buffer, page.byteOffset, page.byteLength);
                matchParentPage(region, donor, () => refs[index] ??= { scope, stream, kind: PARENT_PAGES[index], sha256: digest(page) });
            }
            if (regions.every(region => region.covered.every(byte => byte))) pending.delete(id);
        }
        if (!pending.size) break;
    }
}

/* An intact entry header can be restored without looking up a source stream. */
function findEntryModuleLayouts(records) {
    const layouts = new Map();
    for (const [id, { pages, contents, timestamps, toc }] of records) {
        const regions = pages.map(uncoveredRegion);
        for (const region of regions) coverEntryPages(region, contents[0]);
        const layout = makeLayout(regions, toc === undefined ? { timestamps } : { timestamps, toc });
        if (layout && validSegmentLayout(layout)) layouts.set(id, layout);
    }
    return layouts;
}

/* Read only pages from streams that the first assembly pass verified. */
function findSiblingModuleSegments(records, verifiedModules, incomplete = new Map()) {
    if (!records.size || !verifiedModules.size) return new Map();
    const donors = [];
    for (const [stream, raw] of verifiedModules) {
        const pages = modulePages(raw)?.pages ?? [];
        for (const [index, bytes] of pages.entries()) {
            if (!bytes.some(Boolean)) continue;
            const data = Buffer.from(bytes);
            donors.push({ data, source: { scope: 'extension', stream, kind: SIBLING_PAGES[index], sha256: digest(data) } });
        }
    }
    const layouts = new Map();
    for (const [id, { pages, timestamps, toc }] of records) {
        const regions = incomplete.get(id) ?? pages.map(uncoveredRegion);
        for (const region of regions) {
            for (const { data, source } of donors) {
                if (region.covered.every(Boolean)) break;
                if (source.stream !== id) matchPageFragments(region, data, () => source, MIN_MATCH_LENGTH / 2);
            }
        }
        const layout = makeLayout(regions, toc === undefined ? { timestamps } : { timestamps, toc });
        if (layout?.sources.some(isSiblingPage) && validSegmentLayout(layout)) layouts.set(id, layout);
    }
    return layouts;
}

/* The fixed-length matcher searches logical source streams once. A shorter
 * page tail must match a complete fragment of module text. A short fragment
 * in a larger page needs already matched bytes at both ends. Every nonzero
 * padding byte must occur in a source fragment. A supplied parent can also
 * provide a page fragment from a module with identical logical contents.
 * The snapshot keeps ranges, source hashes, and typed fields for recognized
 * embedded entry headers. The caller verifies the rebuilt stream. */
function findModuleSegments(records, readSources, {
    matchLength = 12, spreadsheets = false, parentPages = false, entryPages = false, htmlPages = false, incomplete,
} = {}) {
    if (!records.size) return new Map();
    const trie = [new Map()], matches = [[]], targets = new Map(), shortTails = new Set();
    const uncovered = new Set();
    let pendingMatches = 0;
    for (const [id, { pages, contents, timestamps, toc }] of records) {
        const headerLayout = toc === undefined ? { timestamps } : { timestamps, toc };
        const regions = pages.map(uncoveredRegion);
        targets.set(id, { regions, headerLayout, contents });
        for (const region of regions) {
            if (!region.covered.every(Boolean)) {
                uncovered.add(region);
                if (region.bytes.length < MIN_MATCH_LENGTH) shortTails.add(region);
            }
            for (let at = 0; at + matchLength <= region.bytes.length; at++) {
                const candidate = region.bytes.subarray(at, at + matchLength);
                if (candidate.filter(byte => byte !== 0).length < matchLength / 2) continue;
                let state = 0;
                for (const byte of candidate) {
                    let next = trie[state].get(byte);
                    if (next === undefined) {
                        next = trie.length;
                        trie[state].set(byte, next);
                        trie.push(new Map());
                        matches.push([]);
                    }
                    state = next;
                }
                if (!matches[state].length) pendingMatches++;
                matches[state].push({ region, at });
            }
        }
    }
    const nextState = pendingMatches ? makeTransitions(trie) : null;
    if (!pendingMatches && !shortTails.size && !parentPages && !entryPages) return new Map();
    donorSearch: for (const donor of uncovered.size && (pendingMatches || shortTails.size) ?
        logicalDonors(readSources, spreadsheets, htmlPages) : []) {
        const { kind, data } = donor;
        let source, state = 0;
        if (kind === 'text') {
            for (const region of shortTails) {
                const start = data.indexOf(region.bytes);
                if (start < 0) continue;
                source ??= donorReference(donor);
                region.covered.fill(1);
                region.parts.push({ from: 0, to: region.bytes.length, source, start });
                shortTails.delete(region);
                uncovered.delete(region);
                if (!uncovered.size || !pendingMatches && !shortTails.size) break donorSearch;
            }
        }
        if (!pendingMatches) continue;
        for (let i = 0; i < data.length; i++) {
            state = nextState(state, data[i]);
            const found = matches[state];
            if (!found.length) continue;
            for (const { region, at } of found) {
                if (!uncovered.has(region)) continue;
                const { bytes, covered } = region;
                let from = at, to = at + matchLength, start = i + 1 - matchLength;
                while (from > 0 && start > 0 && bytes[from - 1] === data[start - 1]) { from--; start--; }
                while (to < bytes.length && start + to - from < data.length && bytes[to] === data[start + to - from]) to++;
                if (covered.subarray(from, to).every(byte => byte)) continue;
                source ??= donorReference(donor);
                covered.fill(1, from, to);
                region.parts.push({ from, to, source, start });
                if (covered.every(Boolean)) {
                    uncovered.delete(region);
                    if (!uncovered.size) break donorSearch;
                }
            }
            found.length = 0;
            // Each matching state is used once. Remaining gaps may still need the page or anchor passes.
            if (--pendingMatches === 0) {
                if (!shortTails.size) break donorSearch;
                break;
            }
        }
    }
    if (matchLength === MIN_MATCH_LENGTH) matchAnchors(targets, readSources, spreadsheets, htmlPages);
    if (parentPages) findParentPages(targets, readSources);
    if (entryPages) {
        const partial = new Map();
        for (const [id, target] of targets) {
            for (const region of target.regions) coverEntryPages(region, target.contents[0]);
            if (target.regions.some(region => region.entryPages.length) &&
                target.regions.some(region => region.covered.some(byte => !byte))) partial.set(id, target);
        }
        if (matchLength === MIN_MATCH_LENGTH) matchAnchors(partial, readSources, spreadsheets, htmlPages);
    }
    const layouts = new Map();
    for (const [id, { regions, headerLayout }] of targets) {
        const layout = makeLayout(regions, headerLayout);
        if (layout && validSegmentLayout(layout)) layouts.set(id, layout);
        if (!layout) incomplete?.set(id, regions);
    }
    return layouts;
}

module.exports = { findEntryModuleLayouts, findModuleSegments, findSiblingModuleSegments, isSiblingPage, modulePages, validSegmentLayout, restoreModuleSegments };
