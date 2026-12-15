/* The binary container of 1C files (.cf, .cfe, .epf, .erf and the containers
 * inside them): our own reader and writer, no external code.
 *
 * A container is a file header, a table of contents and documents. A document
 * is a chain of pages; a page is "\r\n<size> <block> <next> \r\n" with fields
 * of 8 hex digits (32-bit format) or 16 (64-bit) and `block` bytes of body.
 * The first page's `size` is the document's length; `next` is the address of
 * the next page or the "none" value (7fffffff / ffffffffffffffff). Addresses
 * are offsets from the container's start.
 *   file header   32-bit: 4 × u32 (16 bytes);  64-bit: u64 + 3 × u32 (20 bytes)
 *                 field 1 — the head of the free pages (none when there are
 *                 none), field 2 — the page size, fields 3–4 kept as read
 *   contents      the document right after the file header: per element the
 *                 address of its header, of its data and a reserved value
 *                 (3 × u32 / 3 × u64); a header address of "none" is an
 *                 unused slot, a data address of "none" an element without data
 *   element head  created u64, modified u64 (units of 100 µs from 0001-01-01),
 *                 reserved u32, the name in UTF-16LE up to NUL
 * A .cf saved by 8.5 is a small 32-bit container (the "shell") followed, right
 * where its last page ends, by the 64-bit container with the configuration
 * (the "payload"). The two are never merged: `openCf` returns both apart.
 *
 * Reading checks the whole page structure first (bounds, hex fields, cycles,
 * overlapping pages, sizes) and copies data only for the elements asked for.
 * Compression is a separate step: `inflate`, with limits on the size and the
 * ratio. A nested container is opened explicitly by `openNested`, with a
 * depth limit. */
(function (root) {
'use strict';

var LIMITS = {
    maxDocument: 512 * 1024 * 1024,   // a document's declared size
    maxHeader: 64 * 1024,             // an element header
    maxEntries: 1000000,              // elements of one container (an ERP .cf has over 100 000)
    maxPages: 1 << 24,                // pages of one container
    maxNameLength: 1024,              // UTF-16 code units of a name
    maxDepth: 8,                      // nesting of openNested
    maxInflated: 512 * 1024 * 1024,   // one inflated element
    maxRatio: 250,                    // inflated / stored, above ratioFloor
    ratioFloor: 1024 * 1024,          // outputs this small are always allowed
    maxTotal: 2047 * 1024 * 1024      // all elements of one loadAll
};

function limitsOf(opts) {
    var l = {}, k, given = (opts && opts.limits) || {};
    for (k in LIMITS) l[k] = given[k] !== undefined ? given[k] : LIMITS[k];
    return l;
}

function fail(code, message) {
    var e = new Error(message);
    e.name = 'V8ContainerError';
    e.code = code;
    return e;
}

var FORMATS = {
    32: { bits: 32, digits: 8, page: 31, head: 16, step: 12, none: BigInt(0x7fffffff), noneNum: 0x7fffffff,
        /* the 32-bit fields after the free head: as the earlier writeCf wrote them (ibcmd loads it) */
        defaults: { pageSize: 0x200, version: 0, reserved: 0 } },
    64: { bits: 64, digits: 16, page: 55, head: 20, step: 24, none: BigInt('0xffffffffffffffff'), noneNum: null,
        /* as 8.5.1.1529 writes them; the meaning of `version` is not known */
        defaults: { pageSize: 0x200, version: 0x1e, reserved: 0 } }
};
function formatOf(bits) {
    var f = FORMATS[bits];
    if (!f) throw fail('E_ARGUMENT', 'Неизвестный формат контейнера: ' + bits);
    return f;
}

// ---------------------------------------------------------------- numbers

function u32(b, at) { return (b[at] | (b[at + 1] << 8) | (b[at + 2] << 16)) + b[at + 3] * 0x1000000; }
function u64(b, at) { return BigInt(u32(b, at)) + (BigInt(u32(b, at + 4)) << BigInt(32)); }
function setU32(b, at, v) { b[at] = v & 0xff; b[at + 1] = (v >>> 8) & 0xff; b[at + 2] = (v >>> 16) & 0xff; b[at + 3] = (v >>> 24) & 0xff; }
function setU64(b, at, v) {
    v = BigInt(v);
    setU32(b, at, Number(v & BigInt(0xffffffff)));
    setU32(b, at + 4, Number((v >> BigInt(32)) & BigInt(0xffffffff)));
}
/* `digits` hex characters as a BigInt; anything else is an error, not a NaN */
function hexAt(b, at, digits, what) {
    var v = BigInt(0), sixteen = BigInt(16);
    for (var k = 0; k < digits; k++) {
        var c = b[at + k], d;
        if (c >= 48 && c <= 57) d = c - 48;
        else if (c >= 65 && c <= 70) d = c - 55;
        else if (c >= 97 && c <= 102) d = c - 87;
        else throw fail('E_HEX', 'Неверное HEX-поле ' + what + ' по смещению ' + (at + k));
        v = v * sixteen + BigInt(d);
    }
    return v;
}
/* 32-bit fields are written in lower case, 64-bit in upper, as the platform does */
function hexText(v, digits) {
    var s = BigInt(v).toString(16);
    if (digits === 16) s = s.toUpperCase();
    if (s.length > digits) throw fail('E_OVERFLOW', 'Значение ' + s + ' не помещается в ' + digits + ' HEX-цифр');
    while (s.length < digits) s = '0' + s;
    return s;
}

function concat(parts) {
    var n = 0, k;
    for (k = 0; k < parts.length; k++) n += parts[k].length;
    var out = new Uint8Array(n), at = 0;
    for (k = 0; k < parts.length; k++) { out.set(parts[k], at); at += parts[k].length; }
    return out;
}

// ---------------------------------------------------------------- dates

/* 100 µs ticks from 0001-01-01 of the wall clock: the platform's stamps match
 * the local time of the save. */
var EPOCH_MS = 62135596800000; // 0001-01-01 to 1970-01-01
function dateToTicks(date) {
    var d = date instanceof Date ? date : new Date(date === undefined ? Date.now() : date);
    var wall = d.getTime() - d.getTimezoneOffset() * 60000;
    return BigInt(Math.round(wall + EPOCH_MS)) * BigInt(10);
}
function ticksToDate(ticks) {
    var wall = Number(BigInt(ticks) / BigInt(10)) - EPOCH_MS, d = new Date(wall);
    return new Date(wall + d.getTimezoneOffset() * 60000);
}

// ---------------------------------------------------------------- detection

function pageLooks(b, at, digits) {
    if (at < 0 || at + 3 * digits + 7 > b.length) return false;
    if (b[at] !== 13 || b[at + 1] !== 10) return false;
    var sp = [at + 2 + digits, at + 3 + 2 * digits, at + 4 + 3 * digits];
    for (var k = 0; k < 3; k++) if (b[sp[k]] !== 32) return false;
    return b[at + 5 + 3 * digits] === 13 && b[at + 6 + 3 * digits] === 10;
}
/* the format of a container starting at `at`: 32, 64 or 0 */
function formatAt(b, at) {
    at = at || 0;
    if (pageLooks(b, at + 16, 8)) return 32;
    if (pageLooks(b, at + 20, 16)) return 64;
    return 0;
}

// ---------------------------------------------------------------- reading

/* The container at `opts.base` (0) of `bytes`, of format `opts.format`
 * (detected when absent), checked whole. */
function open(bytes, opts) {
    if (!(bytes instanceof Uint8Array)) throw fail('E_ARGUMENT', 'Ожидается Uint8Array');
    return openCheckedReader({ size: bytes.length, read: function (at, size) { return bytes.subarray(at, at + size); } }, opts);
}

/* The fully checked layout over a seekable source. Oversized data can be streamed via parts(). */
function openCheckedReader(reader, opts) {
    opts = opts || {};
    var L = limitsOf(opts), base = opts.base || 0, depth = opts.depth || 0;
    if (depth > L.maxDepth) throw fail('E_DEPTH', 'Слишком глубокая вложенность контейнеров: ' + depth);
    var size = reader.size - base;
    var probe = size >= 0 ? reader.read(base, Math.min(128, size)) : new Uint8Array(0);
    var bits = opts.format || formatAt(probe, 0);
    if (!bits) throw fail('E_FORMAT', 'Не контейнер 1С: нет заголовка оглавления по смещению ' + base);
    var F = formatOf(bits), sizeBig = BigInt(size);
    if (size < F.head + F.page) throw fail('E_BOUNDS', 'Контейнер короче заголовка');

    var header = bits === 32
        ? { first: u32(probe, 0), pageSize: u32(probe, 4), version: u32(probe, 8), reserved: u32(probe, 12) }
        : { first: u64(probe, 0), pageSize: u32(probe, 8), version: u32(probe, 12), reserved: u32(probe, 16) };

    var ranges = [], owner = {}, pages = 0;
    function addr(v, what) {
        if (v >= sizeBig) throw fail('E_BOUNDS', what + ' за пределами контейнера: 0x' + v.toString(16));
        return Number(v); // < size, so exact
    }
    function page(at, what) {
        if (at < F.head) throw fail('E_PAGE', what + ': адрес страницы 0x' + at.toString(16) + ' внутри заголовка файла');
        var p = base + at;
        if (p + F.page > reader.size) throw fail('E_BOUNDS', what + ': заголовок страницы 0x' + at.toString(16) + ' за пределами файла');
        var h = reader.read(p, F.page);
        if (!pageLooks(h, 0, F.digits)) throw fail('E_PAGE', what + ': повреждён заголовок страницы 0x' + at.toString(16));
        var d = F.digits;
        var r = { size: hexAt(h, 2, d, 'size'), block: hexAt(h, 3 + d, d, 'block'), next: hexAt(h, 4 + 2 * d, d, 'next') };
        if (r.block === BigInt(0)) throw fail('E_PAGE', what + ': нулевой размер страницы 0x' + at.toString(16));
        if (BigInt(p + F.page) + r.block > BigInt(reader.size)) throw fail('E_BOUNDS', what + ': тело страницы 0x' + at.toString(16) + ' за пределами файла');
        r.blockNum = Number(r.block);
        if (++pages > L.maxPages) throw fail('E_LIMIT', 'Слишком много страниц в контейнере');
        return r;
    }
    function claim(at, len, id, what, used) {
        var o = owner[at];
        if (o !== undefined) throw fail(o === id ? 'E_CYCLE' : 'E_OVERLAP', what + ': страница 0x' + at.toString(16) + (o === id ? ' повторяется в цепочке' : ' принадлежит двум документам'));
        owner[at] = id;
        ranges.push(opts.includeByteLayout ? [at, at + F.page + len, what, id, used] : [at, at + F.page + len, what]);
    }
    /* a document: its pages without copying, checked */
    function doc(at, id, what, streamData) {
        var first = page(at, what), left = first.size, parts = [];
        if (!streamData && left > BigInt(L.maxDocument)) throw fail('E_LIMIT', what + ': размер документа 0x' + left.toString(16) + ' больше допустимого');
        if (streamData && left > sizeBig) throw fail('E_TRUNCATED', what + ': размер документа больше размера контейнера');
        var total = Number(left), pos = at, p = first;
        for (;;) {
            var take = left < p.block ? Number(left) : p.blockNum;
            claim(pos, p.blockNum, id, what, take);
            if (take) parts.push([base + pos + F.page, take]);
            left -= BigInt(take);
            if (left === BigInt(0)) break;
            if (p.next === F.none) throw fail('E_TRUNCATED', what + ': цепочка страниц кончилась раньше документа (не хватает ' + left + ' байт)');
            pos = addr(p.next, what + ': следующая страница');
            p = page(pos, what);
        }
        return { size: total, parts: parts };
    }
    function copy(d) {
        if (d.parts.length === 1) return reader.read(d.parts[0][0], d.parts[0][1]).slice();
        return concat(d.parts.map(function (x) { return reader.read(x[0], x[1]); }));
    }

    var tocDocument = doc(F.head, 'toc', 'Оглавление'), toc = copy(tocDocument), count = Math.floor(toc.length / F.step);
    if (count > L.maxEntries) throw fail('E_LIMIT', 'Слишком много элементов: ' + count);
    var entries = [], byName = Object.create(null);
    for (var i = 0; i < count; i++) {
        var o = i * F.step;
        var h = bits === 32 ? BigInt(u32(toc, o)) : u64(toc, o);
        var dAt = bits === 32 ? BigInt(u32(toc, o + 4)) : u64(toc, o + 8);
        var res = bits === 32 ? u32(toc, o + 8) : u64(toc, o + 16);
        if (h === F.none) continue;
        var what = 'Элемент ' + i;
        var hd = doc(addr(h, what + ': заголовок'), 'h' + entries.length, what + ': заголовок');
        if (hd.size > L.maxHeader) throw fail('E_LIMIT', what + ': заголовок слишком велик');
        if (hd.size < 22) throw fail('E_HEADER', what + ': заголовок короче 22 байт');
        var head = copy(hd), name = '';
        for (var k = 20; k + 1 < head.length; k += 2) {
            var c = head[k] | (head[k + 1] << 8);
            if (!c) break;
            if (name.length >= L.maxNameLength) throw fail('E_NAME', what + ': слишком длинное имя');
            name += String.fromCharCode(c);
        }
        if (!name) throw fail('E_NAME', what + ': пустое имя');
        if (byName[name]) throw fail('E_DUPLICATE', 'Имя «' + name + '» повторяется в оглавлении');
        var e = { index: entries.length, name: name, created: u64(head, 0), modified: u64(head, 8), reserved: u32(head, 16),
            tocReserved: res, headerAddress: Number(h), dataAddress: null, size: 0, hasData: false };
        Object.defineProperty(e, '_headerDoc', { value: hd });
        if (dAt !== F.none) {
            e.dataAddress = addr(dAt, what + ': данные');
            var dd = doc(e.dataAddress, 'd' + entries.length, 'Элемент «' + name + '»: данные', opts.streamData);
            e.size = dd.size;
            e.hasData = true;
            Object.defineProperty(e, '_doc', { value: dd });
        }
        entries.push(e);
        byName[name] = e;
    }
    /* the free pages: walked only to know where the container ends */
    var freePages = 0;
    if (header.first !== F.none && BigInt(header.first) !== F.none) {
        var pos = addr(BigInt(header.first), 'Свободные страницы');
        for (;;) {
            var fp = page(pos, 'Свободные страницы');
            claim(pos, fp.blockNum, 'free', 'Свободные страницы', 0);
            freePages++;
            if (fp.next === F.none) break;
            pos = addr(fp.next, 'Свободные страницы');
        }
    }
    ranges.sort(function (a, b) { return a[0] - b[0]; });
    var extent = F.head;
    for (var r = 0; r < ranges.length; r++) {
        if (ranges[r][0] < extent && r > 0) throw fail('E_OVERLAP', ranges[r][2] + ': страница 0x' + ranges[r][0].toString(16) + ' перекрывает предыдущую');
        if (ranges[r][1] > extent) extent = ranges[r][1];
    }

    var byteLayout;
    if (opts.includeByteLayout) {
        byteLayout = [{ kind: 'containerHeader', start: 0, end: F.head }];
        var cursor = F.head;
        ranges.forEach(function (range) {
            var start = range[0], end = range[1], id = range[3], used = range[4];
            var owner = id === 'toc' || id === 'free' ? id : id[0] === 'h' ? 'entryHeader' : 'entryData';
            var name = owner === 'entryHeader' || owner === 'entryData' ? entries[Number(id.slice(1))].name : undefined;
            var body = start + F.page, usedEnd = body + used;
            if (cursor < start) byteLayout.push({ kind: 'gap', start: cursor, end: start });
            function add(kind, from, to) {
                if (from === to) return;
                var item = { kind: kind, owner: owner, start: from, end: to };
                if (name !== undefined) item.name = name;
                byteLayout.push(item);
            }
            add('pageHeader', start, body);
            add('pageData', body, usedEnd);
            add(owner === 'free' ? 'freePageData' : 'pageReserve', usedEnd, end);
            cursor = end;
        });
        if (cursor < size) byteLayout.push({ kind: 'trailing', start: cursor, end: size });
    }

    function entryOf(x) {
        var e = typeof x === 'string' ? byName[x] : x;
        if (!e || byName[e.name] !== e) throw fail('E_NOT_FOUND', 'Нет элемента «' + (typeof x === 'string' ? x : x && x.name) + '»');
        return e;
    }
    var c = {
        format: bits, base: base, extent: extent, depth: depth, header: header, freePages: freePages, entries: entries, tocParts: tocDocument.parts,
        names: function () { return entries.map(function (x) { return x.name; }); },
        has: function (name) { return !!byName[name]; },
        get: function (name) { return byName[name] || null; },
        /* the stored bytes of one element; nothing else is copied */
        read: function (x) {
            var e = entryOf(x);
            if (e.size > L.maxDocument) throw fail('E_LIMIT', 'Элемент «' + e.name + '»: размер документа больше допустимого');
            return e.hasData ? copy(e._doc) : new Uint8Array(0);
        },
        parts: function (x) { var e = entryOf(x); return e.hasData ? e._doc.parts.map(function (p) { return p.slice(); }) : []; },
        // Rebuild the page directory while preserving the exact entry headers
        // and the stored bytes of all streams except the selected one.
        replaceStored: function (x, data) {
            var selected = entryOf(x);
            if (!(data instanceof Uint8Array)) throw fail('E_ARGUMENT', 'Поток должен быть массивом байтов');
            return write(bits, entries.map(function (e) {
                return { name: e.name, rawHeader: copy(e._headerDoc), tocReserved: e.tocReserved,
                    data: e === selected ? data : e.hasData ? c.read(e) : null };
            }), { header: header, limits: opts.limits });
        },
        /* the element's contents: { name, data, compressed }. compression:
         * 'deflate' (must inflate), 'none' (as stored), 'auto' (inflate when
         * it can, as stored otherwise; a limit is still an error) */
        load: function (x, o) { var e = entryOf(x); return decode(e.name, c.read(e), o, L); },
        loadAll: function (o) {
            var out = [], total = 0;
            return entries.reduce(function (p, e) {
                return p.then(function () { return c.load(e, o); }).then(function (r) {
                    total += r.data.length;
                    if (total > L.maxTotal) throw fail('E_LIMIT', 'Суммарный объём элементов больше допустимого');
                    out.push(r);
                });
            }, Promise.resolve()).then(function () { return out; });
        },
        /* a container inside element data, one level deeper */
        openNested: function (data, o) {
            var n = {}, k;
            for (k in (o || {})) n[k] = o[k];
            n.depth = depth + 1;
            n.limits = n.limits || opts.limits;
            return open(data, n);
        }
    };
    if (byteLayout) c.byteLayout = byteLayout;
    return c;
}

/* A file of containers: { layout: 'plain32' | 'plain64' | 'wrapped64',
 * shell (the 32-bit part before the payload, or null), payload (the main
 * container), prefix (the bytes before the payload, kept as they are) }.
 * Unrecognized bytes after the last container are an error. */
function openCf(bytes, opts) {
    var first = open(bytes, opts);
    if (first.extent === bytes.length || first.format === 32 && emptyWideTail(bytes, first.extent)) {
        return { layout: first.format === 32 ? 'plain32' : 'plain64', shell: null, payload: first, prefix: new Uint8Array(0) };
    }
    if (first.extent > bytes.length) throw fail('E_BOUNDS', 'Контейнер выходит за пределы файла');
    if (first.format === 32 && formatAt(bytes, first.extent) === 64) {
        var o = {}, k;
        for (k in (opts || {})) o[k] = opts[k];
        o.base = first.extent;
        o.format = 64;
        var payload = open(bytes, o);
        if (payload.base + payload.extent !== bytes.length) throw fail('E_TRAILER', 'После 64-битного контейнера лишние ' + (bytes.length - payload.base - payload.extent) + ' байт');
        return { layout: 'wrapped64', shell: first, payload: payload, prefix: bytes.subarray(0, first.extent) };
    }
    /* a free page after the last one used: an empty block header (data 0, no next) and zeros (Sbis1C_UF.epf: 543 bytes) */
    if (freeTail(bytes, first.extent)) return { layout: first.format === 32 ? 'plain32' : 'plain64', shell: null, payload: first, prefix: new Uint8Array(0) };
    throw fail('E_TRAILER', 'После контейнера (до 0x' + first.extent.toString(16) + ') нераспознанные ' + (bytes.length - first.extent) + ' байт');
}
// A 32-bit CF can end with an empty wide region. Its initialized header has
// no free-page pointer, a default page size, and zero directory metadata.
function emptyWideTail(bytes, at) {
    var wide = FORMATS[64];
    return bytes.length - at === wide.head && u64(bytes, at) === wide.none &&
        u32(bytes, at + 8) === wide.defaults.pageSize && u32(bytes, at + 12) === 0 && u32(bytes, at + 16) === 0;
}
function freeTail(bytes, at) {
    var head = '\r\n00000000 ', i;
    if (bytes.length - at < head.length + 22) return false;
    for (i = 0; i < head.length; i++) if (bytes[at + i] !== head.charCodeAt(i)) return false;
    var rest = String.fromCharCode.apply(null, bytes.subarray(at + head.length, at + head.length + 20));
    if (!/^[0-9a-f]{8} 7fffffff \r\n$/.test(rest)) return false;
    for (i = at + head.length + 20; i < bytes.length; i++) if (bytes[i] !== 0) return false;
    return true;
}

// ---------------------------------------------------------------- reading by offsets

/* The container at `base` of a file read piece by piece: `reader.read(offset,
 * length)` gives those bytes (a Uint8Array), `reader.size` the file's length.
 * For files too big to hold: the contents and the element headers are read at
 * once, an element's data only when asked for. The checks are those of `open`
 * on what is read; the pages of data not read are checked when read. */
function openReader(reader, opts) {
    opts = opts || {};
    var L = limitsOf(opts), base = opts.base || 0, fileSize = reader.size;
    var probe = reader.read(base, Math.min(128, fileSize - base));
    var bits = opts.format || formatAt(probe, 0);
    if (!bits) throw fail('E_FORMAT', 'Не контейнер 1С: нет заголовка оглавления по смещению ' + base);
    var F = formatOf(bits), size = fileSize - base, sizeBig = BigInt(size), pages = 0, extent = F.head;
    var header = bits === 32
        ? { first: u32(probe, 0), pageSize: u32(probe, 4), version: u32(probe, 8), reserved: u32(probe, 12) }
        : { first: u64(probe, 0), pageSize: u32(probe, 8), version: u32(probe, 12), reserved: u32(probe, 16) };
    function addr(v, what) {
        if (v >= sizeBig) throw fail('E_BOUNDS', what + ' за пределами контейнера: 0x' + v.toString(16));
        return Number(v);
    }
    function page(at, what) {
        if (at < F.head) throw fail('E_PAGE', what + ': адрес страницы 0x' + at.toString(16) + ' внутри заголовка файла');
        if (base + at + F.page > fileSize) throw fail('E_BOUNDS', what + ': заголовок страницы 0x' + at.toString(16) + ' за пределами файла');
        var h = reader.read(base + at, F.page);
        if (!pageLooks(h, 0, F.digits)) throw fail('E_PAGE', what + ': повреждён заголовок страницы 0x' + at.toString(16));
        var d = F.digits;
        var r = { size: hexAt(h, 2, d, 'size'), block: hexAt(h, 3 + d, d, 'block'), next: hexAt(h, 4 + 2 * d, d, 'next') };
        if (r.block === BigInt(0)) throw fail('E_PAGE', what + ': нулевой размер страницы 0x' + at.toString(16));
        if (BigInt(base + at + F.page) + r.block > BigInt(fileSize)) throw fail('E_BOUNDS', what + ': тело страницы 0x' + at.toString(16) + ' за пределами файла');
        r.blockNum = Number(r.block);
        if (++pages > L.maxPages) throw fail('E_LIMIT', 'Слишком много страниц в контейнере');
        if (at + F.page + r.blockNum > extent) extent = at + F.page + r.blockNum;
        return r;
    }
    /* a document's parts, its pages walked (and checked against cycles) */
    /* streamed: no limit, nothing of it is held */
    function doc(at, what, streamed) {
        var first = page(at, what), left = first.size, parts = [], seen = Object.create(null);
        if (!streamed && left > BigInt(L.maxDocument)) throw fail('E_LIMIT', what + ': размер документа 0x' + left.toString(16) + ' больше допустимого');
        var total = Number(left), pos = at, p = first;
        for (;;) {
            if (seen[pos]) throw fail('E_CYCLE', what + ': страница 0x' + pos.toString(16) + ' повторяется в цепочке');
            seen[pos] = true;
            var take = left < p.block ? Number(left) : p.blockNum;
            if (take) parts.push([base + pos + F.page, take]);
            left -= BigInt(take);
            if (left === BigInt(0)) break;
            if (p.next === F.none) throw fail('E_TRUNCATED', what + ': цепочка страниц кончилась раньше документа (не хватает ' + left + ' байт)');
            pos = addr(p.next, what + ': следующая страница');
            p = page(pos, what);
        }
        return { size: total, parts: parts };
    }
    function copy(d) {
        if (d.parts.length === 1) return reader.read(d.parts[0][0], d.parts[0][1]);
        return concat(d.parts.map(function (x) { return reader.read(x[0], x[1]); }));
    }
    var tocDocument = doc(F.head, 'Оглавление'), toc = copy(tocDocument), count = Math.floor(toc.length / F.step);
    if (count > L.maxEntries) throw fail('E_LIMIT', 'Слишком много элементов: ' + count);
    var entries = [], byName = Object.create(null);
    for (var i = 0; i < count; i++) {
        var o = i * F.step;
        var h = bits === 32 ? BigInt(u32(toc, o)) : u64(toc, o);
        var dAt = bits === 32 ? BigInt(u32(toc, o + 4)) : u64(toc, o + 8);
        if (h === F.none) continue;
        var what = 'Элемент ' + i;
        var hd = doc(addr(h, what + ': заголовок'), what + ': заголовок');
        if (hd.size > L.maxHeader) throw fail('E_LIMIT', what + ': заголовок слишком велик');
        if (hd.size < 22) throw fail('E_HEADER', what + ': заголовок короче 22 байт');
        var head = copy(hd), name = '';
        for (var k = 20; k + 1 < head.length; k += 2) {
            var c = head[k] | (head[k + 1] << 8);
            if (!c) break;
            if (name.length >= L.maxNameLength) throw fail('E_NAME', what + ': слишком длинное имя');
            name += String.fromCharCode(c);
        }
        if (!name) throw fail('E_NAME', what + ': пустое имя');
        if (byName[name]) throw fail('E_DUPLICATE', 'Имя «' + name + '» повторяется в оглавлении');
        var e = { index: entries.length, name: name, created: u64(head, 0), modified: u64(head, 8), reserved: u32(head, 16),
            headerAddress: Number(h), dataAddress: null, size: 0, hasData: false };
        if (dAt !== F.none) {
            e.dataAddress = addr(dAt, what + ': данные');
            /* only the first page now: the size; the chain when read */
            var fp = page(e.dataAddress, 'Элемент «' + name + '»: данные');
            /* a document over the limit is refused when read, not here */
            e.size = Number(fp.size);
            e.hasData = true;
        }
        entries.push(e);
        byName[name] = e;
    }
    function entryOf(x) {
        var e = typeof x === 'string' ? byName[x] : x;
        if (!e || byName[e.name] !== e) throw fail('E_NOT_FOUND', 'Нет элемента «' + (typeof x === 'string' ? x : x && x.name) + '»');
        return e;
    }
    /* where the container ends: the last page of its data (walked once, on demand) */
    function extentOf() {
        entries.forEach(function (e) { if (e.hasData) doc(e.dataAddress, 'Элемент «' + e.name + '»: данные', true); });
        if (header.first !== F.none && BigInt(header.first) !== F.none) {
            var pos = addr(BigInt(header.first), 'Свободные страницы'), seen = new Set();
            for (;;) {
                if (seen.has(pos)) throw fail('E_CYCLE', 'Свободные страницы: страница 0x' + pos.toString(16) + ' повторяется в цепочке');
                seen.add(pos);
                var fp = page(pos, 'Свободные страницы');
                if (fp.next === F.none) break;
                pos = addr(fp.next, 'Свободные страницы');
            }
        }
        return extent;
    }
    var c = {
        format: bits, base: base, depth: 0, header: header, entries: entries, tocParts: tocDocument.parts,
        names: function () { return entries.map(function (x) { return x.name; }); },
        has: function (name) { return !!byName[name]; },
        get: function (name) { return byName[name] || null; },
        read: function (x) { var e = entryOf(x); return e.hasData ? copy(doc(e.dataAddress, 'Элемент «' + e.name + '»: данные')) : new Uint8Array(0); },
        load: function (x, o) { var e = entryOf(x); return decode(e.name, c.read(e), o, L); },
        /* where the data of an element lies: [file offset, length]×n, for one too big to hold in memory */
        parts: function (x) { var e = entryOf(x); return e.hasData ? doc(e.dataAddress, 'Элемент «' + e.name + '»: данные', true).parts : []; },
        extentOf: extentOf
    };
    return c;
}
/* openCf over a reader: the payload of a wrapped64 file after its shell */
function openCfReader(reader, opts) {
    var checked = opts?.checkLayout;
    var readContainer = checked ? openCheckedReader : openReader;
    if (checked) opts = Object.assign({}, opts, { streamData: true });
    var first = readContainer(reader, opts), payload = first, shell = null;
    if (first.format === 32) {
        var end = checked ? first.extent : first.extentOf();
        if (end < reader.size) {
            var probe = reader.read(end, Math.min(128, reader.size - end));
            if (formatAt(probe, 0) === 64) {
                var o = {}, k;
                for (k in (opts || {})) o[k] = opts[k];
                o.base = end;
                o.format = 64;
                payload = readContainer(reader, o);
                shell = first;
            } else if (!emptyWideTail(probe, 0)) {
                throw fail('E_TRAILER', 'После контейнера (до 0x' + end.toString(16) + ') нераспознанные ' + (reader.size - end) + ' байт');
            }
        }
    }
    if (checked && payload.format === 64 && payload.base + payload.extent !== reader.size)
        throw fail('E_TRAILER', 'Лишние байты после контейнера');
    return { layout: shell ? 'wrapped64' : first.format === 32 ? 'plain32' : 'plain64', shell: shell, payload: payload };
}

/* Check a configuration kept inside another container without reading its payloads. */
function checkConfigurationContainer(reader) {
    var payload = openCfReader(reader, { checkLayout: true }).payload;
    if (!payload.get('root')?.size || !payload.get('version')?.size)
        throw fail('E_CONFIGURATION', 'Отсутствуют потоки конфигурации root или version');
}

// ---------------------------------------------------------------- compression

function noop() {}
function maxOutputOf(inputLength, L) {
    return Math.min(L.maxInflated, Math.max(L.ratioFloor, inputLength * L.maxRatio));
}
/* Raw inflate within the limits. `opts.inflateRaw(bytes, maxOutput)` replaces
 * the page's DecompressionStream (Node's zlib in tools and tests). */
function inflate(bytes, opts) {
    var L = limitsOf(opts), max = maxOutputOf(bytes.length, L);
    var tooBig = function () { return fail('E_LIMIT', 'Распакованные данные больше допустимого (' + max + ' байт, коэффициент ' + L.maxRatio + ')'); };
    return Promise.resolve().then(function () {
        if (opts && opts.inflateRaw) {
            return Promise.resolve().then(function () { return opts.inflateRaw(bytes, max); }).then(function (out) {
                if (out.length > max) throw tooBig();
                return out;
            }, function (e) {
                /* zlib's maxOutputLength */
                if (e && (e.code === 'ERR_BUFFER_TOO_LARGE' || e.name === 'RangeError')) throw tooBig();
                throw e;
            });
        }
        if (typeof DecompressionStream === 'undefined') throw fail('E_ARGUMENT', 'Нет DecompressionStream: передайте inflateRaw');
        var ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter();
        w.write(bytes).catch(noop);
        w.close().catch(noop);
        var reader = ds.readable.getReader(), chunks = [], total = 0;
        function pump() {
            return reader.read().then(function (r) {
                if (r.done) return concat(chunks);
                total += r.value.length;
                if (total > max) { reader.cancel().catch(noop); throw tooBig(); }
                chunks.push(r.value);
                return pump();
            });
        }
        return pump();
    });
}
function deflate(bytes, opts) {
    return Promise.resolve().then(function () {
        if (opts && opts.deflateRaw) return opts.deflateRaw(bytes);
        if (typeof CompressionStream === 'undefined') throw fail('E_ARGUMENT', 'Нет CompressionStream: передайте deflateRaw');
        var cs = new CompressionStream('deflate-raw'), w = cs.writable.getWriter();
        w.write(bytes).catch(noop);
        w.close().catch(noop);
        return new Response(cs.readable).arrayBuffer().then(function (b) { return new Uint8Array(b); });
    });
}
function decode(name, stored, o, L) {
    var mode = (o && o.compression) || 'deflate';
    var io = { inflateRaw: o && o.inflateRaw, limits: L }, k;
    if (o && o.limits) { io.limits = {}; for (k in L) io.limits[k] = o.limits[k] !== undefined ? o.limits[k] : L[k]; }
    if (mode === 'none') return Promise.resolve({ name: name, data: stored, compressed: false });
    /* nothing stored is nothing, whatever the compression */
    if (!stored.length) return Promise.resolve({ name: name, data: stored, compressed: false });
    return inflate(stored, io).then(function (d) { return { name: name, data: d, compressed: true }; }, function (e) {
        if (mode === 'auto' && e.code !== 'E_LIMIT') return { name: name, data: stored, compressed: false };
        if (e && e.name === 'V8ContainerError') throw e;
        throw fail('E_INFLATE', 'Элемент «' + name + '» не распаковывается: ' + (e && e.message));
    });
}

// ---------------------------------------------------------------- writing

function checkNames(entries, L) {
    if (!Array.isArray(entries)) throw fail('E_ARGUMENT', 'Ожидается массив элементов');
    if (entries.length > L.maxEntries) throw fail('E_LIMIT', 'Слишком много элементов: ' + entries.length);
    var seen = Object.create(null);
    entries.forEach(function (e, i) {
        var n = e && e.name;
        if (typeof n !== 'string' || !n) throw fail('E_NAME', 'Элемент ' + i + ': пустое имя');
        if (n.indexOf('\u0000') >= 0) throw fail('E_NAME', 'Элемент ' + i + ': NUL в имени');
        if (n.length > L.maxNameLength) throw fail('E_NAME', 'Элемент ' + i + ': слишком длинное имя');
        if (seen[n]) throw fail('E_DUPLICATE', 'Имя «' + n + '» повторяется');
        seen[n] = true;
        var size = e.data == null ? e.size : e.data.length;
        if (e.data != null && !(e.data instanceof Uint8Array)) throw fail('E_ARGUMENT', 'Элемент «' + n + '»: данные не Uint8Array');
        if (size != null && !(Number.isSafeInteger(size) && size >= 0)) throw fail('E_ARGUMENT', 'Элемент «' + n + '»: неверный размер');
    });
}

/* Where everything goes, without writing: { size, toc, items: [{ name,
 * header, data }] } — addresses of the documents. Entries may give `size`
 * instead of `data` (a dry run); `data: null` without `size` is an element
 * without data. Order: the contents, then per element in the array's order
 * its header and its data. Data blocks are at least `pageSize` and headers
 * have their exact size. The contents block also uses `pageSize` unless
 * `compactToc` is set. `reserveTocPage` keeps page-sized space for a compact
 * contents block while declaring its actual length. `chunk` splits long documents into chains of pages.
 * storageOrder changes the physical order without reordering directory entries.
 * interleavedToc places additional directory pages between entry headers and data.
 * tocPageSize sets the directory reserve independently of data pages. */
function layoutOf(bits, entries, opts) { return planOf(bits, entries, opts, true); }
function planOf(bits, entries, opts, dry) {
    opts = opts || {};
    var F = formatOf(bits), L = limitsOf(opts);
    checkNames(entries, L);
    var pageSize = (opts.header && opts.header.pageSize) || opts.pageSize || F.defaults.pageSize, chunk = opts.chunk || 0;
    if (!(pageSize > 0) || (chunk && !(chunk > 0))) throw fail('E_ARGUMENT', 'Неверный размер страницы');
    var limit = bits === 32 ? 0x7fffffff : Number.MAX_SAFE_INTEGER, at = F.head;
    function place(size, min, reserve) {
        var where = at, pages = [], left = size;
        do {
            var block = chunk && left > chunk ? chunk : Math.max(left, min);
            pages.push({ at: at, block: block, take: Math.min(left, block) });
            at += F.page + Math.max(block, reserve || 0);
            if (at >= limit) throw fail('E_OVERFLOW', 'Адрес 0x' + at.toString(16) + ' не помещается в ' + bits + '-битный контейнер');
            left -= Math.min(left, block);
        } while (left > 0);
        return { at: where, size: size, pages: pages };
    }
    var tocSize = entries.length * F.step, toc, tocPageSize = opts.tocPageSize ?? pageSize;
    if (!Number.isSafeInteger(tocPageSize) || tocPageSize <= 0) throw fail('E_ARGUMENT', 'Неверный размер страницы оглавления');
    function placeTocPage() {
        var remaining = tocSize - toc.pages.length * tocPageSize;
        toc.pages.push({ at: at, block: tocPageSize, take: Math.min(tocPageSize, remaining) });
        at += F.page + tocPageSize;
        if (at >= limit) throw fail('E_OVERFLOW', 'Оглавление выходит за пределы контейнера');
    }
    if (opts.interleavedToc) {
        if (tocPageSize < F.step || opts.compactToc || opts.reserveTocPage || chunk) {
            throw fail('E_ARGUMENT', 'Несовместимые параметры размещения оглавления');
        }
        toc = { at: at, size: tocSize, pages: [] };
        placeTocPage();
    } else toc = place(tocSize, opts.compactToc ? 0 : tocPageSize, opts.reserveTocPage ? tocPageSize : 0);
    function placeEntry(e, ordinal) {
        var size = e.data != null ? e.data.length : dry ? e.size : null;
        var header = place(e.rawHeader ? e.rawHeader.length : 20 + 2 * e.name.length + 4, 0);
        if (opts.interleavedToc && (ordinal + 1) * F.step > toc.pages.length * tocPageSize) placeTocPage();
        return { name: e.name, header: header, data: size == null ? null : place(size, pageSize) };
    }
    var items;
    if (opts.storageOrder === undefined) items = entries.map(placeEntry);
    else {
        // The directory can list the streams in a different order from their page addresses.
        var indexes = new Map(entries.map(function (entry, index) { return [entry.name, index]; }));
        if (!Array.isArray(opts.storageOrder) || opts.storageOrder.length !== entries.length ||
            new Set(opts.storageOrder).size !== entries.length || opts.storageOrder.some(function (name) { return !indexes.has(name); })) {
            throw fail('E_ARGUMENT', 'Неверный порядок размещения элементов контейнера');
        }
        items = new Array(entries.length);
        opts.storageOrder.forEach(function (name, ordinal) {
            var index = indexes.get(name);
            items[index] = placeEntry(entries[index], ordinal);
        });
    }
    return { format: bits, size: at, pageSize: pageSize, toc: toc, items: items };
}

function pageHeaderText(size, capacity, next, digits) {
    return '\r\n' + hexText(size, digits) + ' ' + hexText(capacity, digits) + ' ' + hexText(next, digits) + ' \r\n';
}
function entryHeaderBytes(name, created, modified, reserved) {
    var header = new Uint8Array(20 + 2 * name.length + 4);
    setU64(header, 0, created); setU64(header, 8, modified); setU32(header, 16, reserved || 0);
    for (var c = 0; c < name.length; c++) { var u = name.charCodeAt(c); header[20 + 2 * c] = u & 0xff; header[21 + 2 * c] = u >> 8; }
    return header;
}

/* A container of `entries` ({ name, data (stored bytes) or null, created,
 * modified (ticks), reserved }), synchronously. `opts.header` keeps the
 * fields of an existing container's file header (not the free head).
 * A sink with resize(size) and write(offset, bytes) also accepts entries
 * backed by size and read(offset, length) and returns the written length.
 * A sink may use deferData(offset, length, name, sourceOffset) to receive
 * the output ranges of entries backed by size for a later streaming pass. */
function write(bits, entries, opts, sink) {
    opts = opts || {};
    var F = formatOf(bits), plan = planOf(bits, entries, opts, !!sink);
    if (!sink && plan.size > 0x7fffffff * 2) throw fail('E_OVERFLOW', 'Контейнер слишком велик для памяти');
    var out = new Uint8Array(sink ? F.head : plan.size), now = dateToTicks(opts.now);
    var putBytes = sink ? sink.write : function (at, bytes) { out.set(bytes, at); };
    var h = opts.header || {};
    var head = { pageSize: plan.pageSize, version: h.version !== undefined ? h.version : F.defaults.version, reserved: h.reserved !== undefined ? h.reserved : F.defaults.reserved };
    if (bits === 32) {
        setU32(out, 0, F.noneNum); setU32(out, 4, head.pageSize); setU32(out, 8, head.version); setU32(out, 12, head.reserved);
    } else {
        setU64(out, 0, F.none); setU32(out, 8, head.pageSize); setU32(out, 12, head.version); setU32(out, 16, head.reserved);
    }
    if (sink) { sink.resize(plan.size); putBytes(0, out); }
    function ascii(at, s) {
        if (sink) putBytes(at, Uint8Array.from(s, function (c) { return c.charCodeAt(0); }));
        else for (var i = 0; i < s.length; i++) out[at + i] = s.charCodeAt(i);
    }
    function put(doc, body, read, name) {
        var from = 0;
        doc.pages.forEach(function (p, i) {
            var next = i + 1 < doc.pages.length ? doc.pages[i + 1].at : F.none;
            /* the first page carries the size; the next ones the "none" value */
            var size = i === 0 ? doc.size : opts.interleavedToc && doc === plan.toc ? 0 : F.none;
            ascii(p.at, pageHeaderText(size, p.block, next, F.digits));
            if (body) putBytes(p.at + F.page, body.subarray(from, from + p.take));
            else if (sink && sink.deferData) sink.deferData(p.at + F.page, p.take, name, from);
            else for (var offset = 0; offset < p.take;) {
                var count = Math.min(1 << 20, p.take - offset), bytes = read(from + offset, count);
                if (!(bytes instanceof Uint8Array) || bytes.length !== count) throw fail('E_IO', 'Неполное чтение элемента при сборке контейнера');
                putBytes(p.at + F.page + offset, bytes);
                offset += count;
            }
            from += p.take;
        });
    }
    var toc = new Uint8Array(plan.toc.size);
    plan.items.forEach(function (it, i) {
        var e = entries[i];
        var header = e.rawHeader || entryHeaderBytes(e.name, e.created != null ? e.created : now,
            e.modified != null ? e.modified : now, e.reserved);
        put(it.header, header);
        if (it.data) {
            if (e.data == null && typeof e.read !== 'function' && !(sink && sink.deferData)) throw fail('E_ARGUMENT', 'Элемент «' + e.name + '»: нет источника данных');
            put(it.data, e.data, e.read, e.name);
        }
        if (bits === 32) {
            setU32(toc, i * 12, it.header.at); setU32(toc, i * 12 + 4, it.data ? it.data.at : F.noneNum); setU32(toc, i * 12 + 8, e.tocReserved ?? F.noneNum);
        } else {
            setU64(toc, i * 24, it.header.at); setU64(toc, i * 24 + 8, it.data ? it.data.at : F.none); setU64(toc, i * 24 + 16, e.tocReserved ?? F.none);
        }
    });
    put(plan.toc, toc);
    return sink ? plan.size : out;
}
/* `entries` with `data` as it is (compress: false) or to raw-deflate
 * (the default), then `write`. `opts.concurrency` entries are deflated at
 * once (1 by default); the order of the entries stays as given. */
function pack(bits, entries, opts) {
    var list = new Array(entries.length), next = 0;
    var width = Math.max(1, Math.min(entries.length, (opts && opts.concurrency) || 1));
    function lane() {
        while (next < entries.length) {
            var i = next++, e = entries[i];
            if (e.data == null || e.compress === false) { list[i] = e; continue; }
            return deflate(e.data, opts).then(function (d) {
                var copy = {}, k;
                for (k in e) copy[k] = e[k];
                copy.data = d;
                list[i] = copy;
                return lane();
            });
        }
        return Promise.resolve();
    }
    var lanes = [];
    for (var n = 0; n < width; n++) lanes.push(lane());
    return Promise.all(lanes).then(function () { return write(bits, list, opts); });
}
/* An existing wrapped64 file's shell (`prefix`, checked to be exactly a
 * 32-bit container) followed by a new 64-bit payload. */
function writeWrapped(prefix, entries, opts, sink) {
    var shell = open(prefix, { format: 32, limits: opts && opts.limits });
    if (shell.extent !== prefix.length) throw fail('E_ARGUMENT', 'Оболочка не кончается там, где её последняя страница');
    if (!sink) return concat([prefix, write(64, entries, opts)]);
    return prefix.length + write(64, entries, opts, {
        resize: function (size) { sink.resize(prefix.length + size); sink.write(0, prefix); },
        write: function (at, bytes) { sink.write(prefix.length + at, bytes); },
        deferData: sink.deferData && function (at, length, name, from) { sink.deferData(prefix.length + at, length, name, from); }
    });
}

// ---------------------------------------------------------------- extraction

var DEVICE = /^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³]|conin\$|conout\$)$/i;
/* File names for extracting `names` into one directory: the names as they
 * are, or an error — never a rename. Rejects what is not a plain file name on
 * Windows and elsewhere (separators, drives, UNC and absolute paths, "." and
 * "..", reserved devices, trailing dots and spaces, control characters) and
 * names equal without regard to case. */
function extractionPlan(names) {
    var seen = Object.create(null);
    return names.map(function (n) {
        if (typeof n !== 'string' || !n) throw fail('E_PATH', 'Пустое имя элемента');
        if (n === '.' || n === '..') throw fail('E_PATH', 'Имя «' + n + '» — служебный путь');
        if (/[\u0000-\u001f<>:"\/\\|?*]/.test(n)) throw fail('E_PATH', 'Имя «' + n + '» содержит разделитель пути или недопустимый символ');
        if (/[. ]$/.test(n)) throw fail('E_PATH', 'Имя «' + n + '» кончается точкой или пробелом');
        if (DEVICE.test(n.split('.')[0].replace(/ +$/, ''))) throw fail('E_PATH', 'Имя «' + n + '» — зарезервированное имя устройства');
        if (n.length > 255) throw fail('E_PATH', 'Имя «' + n.slice(0, 40) + '…» длиннее 255 символов');
        var key = n.normalize ? n.normalize('NFC').toUpperCase() : n.toUpperCase();
        if (seen[key] !== undefined) throw fail('E_DUPLICATE', 'Имена «' + seen[key] + '» и «' + n + '» совпадают без учёта регистра');
        seen[key] = n;
        return { name: n, file: n };
    });
}

/* The vendors of Ext/ParentConfigurations.bin ({6, …} of 8.3 and 8.5, {4, …} of 8.2), in the file's order:
 * [{ id, version, vendor, name }]; [] — not on support; null — a head of another shape. id names the root's stream
 * that keeps the vendor's .cf. The file is a flat list:
 *   {6, capabilityOff, vendorCount, <vendor> × vendorCount, <the update defaults>}
 *   <vendor> = vendorUuid, capabilityOff, configUuid, "version", "vendor", "name", entryCount, <4 values> × entryCount, 0, 0
 * The last vendor is read from its head alone: its entries are not needed (an ERP has ~180 000 of them). */
var VENDOR_UUID = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
function parentVendors(bytes) {
    var decode = function (b) { return typeof b === 'string' ? b : new TextDecoder().decode(b); };
    /* one vendor: its head is in the first bytes, as the export read it before */
    var text = decode(typeof bytes === 'string' ? bytes : bytes.subarray(0, 4096));
    var head = /^\uFEFF?\{([46]),\d+,(\d+)(?=[,}])/.exec(text);
    if (!head) return null;
    var count = Number(head[2]), at = head[0].length, vendors = [];
    if (count > 1) text = decode(bytes);
    /* the next value: a quoted string unquoted, or the text up to the comma; undefined past the list or on a nested one */
    function next() {
        if (text[at] !== ',') return undefined;
        at++;
        if (text[at] === '"') {
            var end = at + 1;
            for (;;) {
                end = text.indexOf('"', end);
                if (end < 0) return undefined;
                if (text[end + 1] !== '"') break;
                end += 2;
            }
            var s = text.slice(at + 1, end).replace(/""/g, '"');
            at = end + 1;
            return s;
        }
        var stop = at;
        while (stop < text.length && text[stop] !== ',' && text[stop] !== '}') {
            if (text[stop] === '{' || text[stop] === '"') return undefined;
            stop++;
        }
        var v = text.slice(at, stop);
        at = stop;
        return v;
    }
    for (var k = 0; k < count; k++) {
        var id = next(); next();
        var configId = next(), version = next(), vendor = next(), name = next(), entries = next();
        if (!VENDOR_UUID.test(id || '') || !VENDOR_UUID.test(configId || '') || name === undefined || vendor === undefined || version === undefined) return null;
        vendors.push({ id: id, version: version, vendor: vendor, name: name });
        if (k === count - 1) break;
        if (!/^\d+$/.test(entries || '')) return null;
        for (var e = 4 * Number(entries); e > 0; e--) if (next() === undefined) return null;
        if (next() !== '0' || next() !== '0') return null;
    }
    return vendors;
}

var api = {
    LIMITS: LIMITS, parentVendors: parentVendors, formatAt: formatAt, open: open, openCf: openCf, openReader: openReader, openCheckedReader: openCheckedReader, openCfReader: openCfReader, inflate: inflate, deflate: deflate,
    checkConfigurationContainer: checkConfigurationContainer,
    layoutOf: layoutOf, write: write, pack: pack, writeWrapped: writeWrapped, extractionPlan: extractionPlan,
    dateToTicks: dateToTicks, ticksToDate: ticksToDate,
    _: { pageHeaderText: pageHeaderText, entryHeaderBytes: entryHeaderBytes }
};
root.V8Container = api;
if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
