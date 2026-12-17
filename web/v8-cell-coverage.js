/* The cells of the records of a .cf that no rule reads. A rule that meets a value it does not know leaves a note, a cell nobody
 * reads leaves none: the property is lost without a word. For the strict unpack behind the load of a .cf every such cell has the
 * values seen where our export equals the platform's (v8-cell-coverage-data.js, made by tools/cell-coverage.mjs); another value
 * refuses the file and the platform exports it. So does a record or a block of a version the table does not have. */
(function (root) {
'use strict';
var ITEM = '02023637-7868-4a5f-8576-835a76e0c9ba', NIL = '00000000-0000-0000-0000-000000000000';
var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
var DEPTH = 4, LONG = 130;
function isStr(x) { return !!x && typeof x === 'object' && !Array.isArray(x) && x.s !== undefined; }
function isItem(x) { return Array.isArray(x) && Array.isArray(x[1]) && x[1][1] === ITEM; }
/* {class, n, member…}: the members are records of their own */
function isGroup(v) { return typeof v[0] === 'string' && UUID.test(v[0]) && /^\d+$/.test(v[1]) && +v[1] === v.length - 2; }
function kindOfValue(x) {
    if (isStr(x)) return x.s === '' ? '""' : '"s"';
    if (x && typeof x === 'object') return 'b';
    if (UUID.test(x)) return x === NIL ? '0-' : 'u';
    return String(x);
}
function sort(x) { return Array.isArray(x) ? 'a' : typeof x !== 'string' ? 's' : UUID.test(x) ? 'u' : 'n'; }
/* {20, …20 cells} of a version is no list: the items of a list are of one sort */
function alike(a, step) {
    for (var i = 1 + step; i < a.length; i++) if (sort(a[i]) !== sort(a[i - step])) return false;
    return true;
}
/* what an array is: a block of a version {12, …} by the version and the length, a list {n, item × n} without them */
function shape(a) {
    // {id, value} and {n, value}: the first is not a version, the place of the block tells what it is
    if (a.length === 2 && /^\d+$/.test(a[0])) return 'pair';
    if (/^\d+$/.test(a[0])) {
        var n = +a[0];
        if (n && (a.length === n + 1 && alike(a, 1) || n > 1 && a.length === 2 * n + 1 && alike(a, 2))) return 'list';
        return a[0] + '/' + a.length;
    }
    return isStr(a[0]) ? a[0].s + '/' + a.length : 'x/' + a.length;
}
/* values with a reader of their own: {"S", …}, {"#", type, …}, {"Pattern", …}, {events and their handlers} */
function opaque(a) { return isStr(a[0]) || typeof a[1] === 'string' && UUID.test(a[1]) && isStr(a[2]); }
/* {version, n, ("name", …) × n} and {version, n, ("name", item) × n, flag × n}: choice lists, links and parameters.
 * The name of the block and the place of a cell in its item, null for another block */
function items(a) {
    var n = +a[1], s = (a.length - 2) / n;
    if (!isStr(a[2]) || !(n > 0) || s < 2 || s % 1) return null;
    function repeats(from, to, step) {
        for (var i = from + step; i < to; i++) if (sort(a[i]) !== sort(a[i - step])) return false;
        return true;
    }
    if (a[0] === '3' && s === 3 && Array.isArray(a[3]) && !Array.isArray(a[4]) && repeats(2 + 2 * n, a.length, 1) && (n === 1 || isStr(a[4])) && repeats(2, 2 + 2 * n, 2))
        return { name: a[0] + '×2+1', place: function (i) { return i < 2 + 2 * n ? 2 + i % 2 : 4; } };
    return repeats(2, a.length, s) ? { name: a[0] + '×' + s, place: function (i) { return 2 + (i - 2) % s; } } : null;
}
/* a font, a colour and a picture mean the same in every record */
var COMMON = /^(?:[78]\/(?:[5-9]|1[0-3])|[34]\/[34]|[345]\/(?:[789]|1[01]))$/;
/* a whole font of its own: the XML has all it can say about it, the rest (charset, quality, pitch, flags) is for the older releases */
function wholeFont(x) { return /^[678]$/.test(x[0]) && x[1] === '0' && x.length >= 15 && x.length <= 22 && x.some(isStr) && !x.some(Array.isArray); }
/* {version, n, item × n}: its name in the paths has the number of the items, so a new length is no new version */
function counted(a) {
    var n = +a[1], step = (a.length - 2) / n;
    if (!/^\d+$/.test(a[1]) || !(n > 0) || step < 1 || step % 1) return false;
    if (n === 1) return step === 1;
    for (var i = 2 + step; i < a.length; i++) if (sort(a[i]) !== sort(a[i - step])) return false;
    return true;
}
/* visit(path, value, holder, index, many) for every cell of one record; the records inside it are left out. many: the cell lies in
 * a list, its block has no version of its own */
function walk(a, visit, limit, own) {
    (function go(v, path, depth, many) {
        var s = shape(v), list = s === 'list' || v.length > LONG, step = depth && !list ? items(v) : null;
        many = many || !!depth && !step && (s === 'list' || counted(v));
        if (step) s = step.name;
        if (depth && !own && COMMON.test(s) && !Array.isArray(v[1])) path = '';   // {8, {27, …}, …} is an attribute
        // the links of a choice: the copy for the older releases when {5007, …} is there too, read whole or with a note (choiceParams) when not
        for (var i = step ? 2 : depth ? 1 : 0; i < v.length; i++) {
            if (Array.isArray(v[i]) && (v[i][0] === '5006' || v[i][0] === '5004')) continue;
            var x = v[i], p = path + (depth ? '<' + s + '>' : '') + '.' + (list ? '*' : step ? step.place(i) : i);
            if (Array.isArray(x)) { if (x.length && !isItem(x) && !isGroup(x) && !opaque(x) && !wholeFont(x) && depth < (limit || DEPTH)) go(x, p, depth + 1, many); }
            else visit(p, kindOfValue(x), v, i, many);
        }
    })(a, '', 0);
}
/* visit(key, cells, map) for every item of a form: `cells` without its children and companions (canon), as the rules count them */
function formRecords(tree, forms, visit) {
    var form = tree[1];
    if (!Array.isArray(form)) return;
    var k = forms.canonForm(form);
    visit('Form ' + form[0] + '/' + k.c.length, form, k.map);
    (function items(a) {
        for (var i = 1; i < a.length; i++) {
            var x = a[i];
            if (!Array.isArray(x)) continue;
            if (isItem(x)) {
                var c = forms.canon(x), cls = typeof a[i - 1] === 'string' && UUID.test(a[i - 1]) ? a[i - 1].slice(0, 8) : '-';
                var sub = /^\d+$/.test(c.c[5]) ? c.c[5] : '';
                visit(cls + ' ' + x[0] + ' ' + sub + '/' + c.c.length, x, c.map);
            }
            items(x);
        }
    })(form);
    [[3, 'Attribute'], [4, 'Parameter'], [5, 'Command']].forEach(function (part) {
        var list = tree[part[0]];
        if (!Array.isArray(list)) return;
        for (var i = 0; i < +list[1]; i++) {
            var r = list[2 + i];
            if (!Array.isArray(r)) continue;
            visit(part[1] + ' ' + r[0] + (part[0] === 3 ? '' : '/' + r.length), r, null, part[0] === 3);
        }
    });
}
/* the cells of a form's record by their canonical place; the columns of an attribute go as records of their own */
function formCells(record, map, attribute, visit) {
    var columns = attribute && /^\d+$/.test(record[13]) ? +record[13] : 0;
    for (var i = 0; i < record.length; i++) {
        var at = map ? map[i] : attribute && i > 13 ? (i <= 13 + columns ? 'column' : i - columns) : i;
        if (at === undefined || at < 0 || (map || attribute) && i === 1 || attribute && i === 13) continue;
        var x = record[i];
        if (!Array.isArray(x)) { visit('.' + at, kindOfValue(x), record, i); continue; }
        if (isItem(x) || isGroup(x) || opaque(x) || attribute && i > 13) continue;
        (function (at) { walk([x], function (p, value, holder, index, many) { visit(p[0] === '<' ? p : '.' + at + p.slice(2), value, holder, index, many); }, attribute ? 1 : DEPTH); })(at);
    }
}
var tables = null;
function table() { return tables || (tables = root.V8CellCoverageData || (typeof require === 'function' ? require('./v8-cell-coverage-data.js') : {})); }
/* A cell of a block by the version of the block: the header of an object, a text or a type is the same in every kind of records. */
function tail(p) { return /<[^<>]*>[^<>]*$/.exec(p)?.[0] || ''; }
var tails = null;
function knownBlock(p) {
    if (!tails) {
        tails = new Set();
        Object.values(table()).forEach(function (cells) { Object.keys(cells).forEach(function (path) { tails.add(tail(path)); }); });
    }
    return tail(p) !== '' && tails.has(tail(p));
}
/* the first cell of the record that no rule reads and whose value was never seen, or that is of a version of a block never seen
 * (no value), null when there is none; `known`: the record's cells in the table. */
function unseen(known, each) {
    var found = null, common = table()['*'] || {};
    each(function (path, value, holder, index, many) {
        if (found) return;
        var values = (path[0] === '<' ? common : known)[path];
        if (!values && !many && !knownBlock(path)) found = { path: path };
        if (!values || values === 1 || values.indexOf(value) >= 0) return;
        found = { path: path, value: value };
    });
    return found;
}
/* the note about a record with an unusual cell, '' when every cell is usual */
function describe(key, found) {
    if (!found) return 'запись ' + key + ' незнакомой версии';
    return 'ячейка ' + found.path + ' записи ' + key + (found.value === undefined ? ' незнакомой версии' : ' с незнакомым значением ' + found.value);
}
function recordNote(kind, rec) {
    var key = kind + ' ' + rec.sig, known = table()[key], found = known && unseen(known, function (visit) { walk(rec.root, visit); });
    return found || !known ? describe(key, found) : '';
}
function formNote(tree, forms) {
    var note = '';
    formRecords(tree, forms, function (key, record, map, attribute) {
        if (note) return;
        var known = table()[key], found = known && unseen(known, function (visit) { formCells(record, map, attribute, visit); });
        if (found || !known) note = describe(key, found);
    });
    return note;
}
/* the cells of a record inside another stream, under the name of its place there */
function within(x, name, visit) {
    if (Array.isArray(x)) { if (!opaque(x) && !wholeFont(x)) walk([x], function (p, value, holder, index, many) { visit(name + p.slice(2), value, holder, index, many); }, 5, true); }
}
/* visit(path, value, holder, index, many) for the cells of a spreadsheet as readDoc gives it. The places of a cell's values depend on
 * its mask: they go by their meaning. */
var SHEET_LISTS = ['lines', 'drawings', 'formats', 'fonts', 'colors', 'pictures', 'types', 'controls', 'numberFormats', 'masks', 'verticalBreaks', 'horizontalBreaks', 'groupColors'];
var SHEET_RECORDS = ['lang', 'backPicture', 'properties', 'view'];
var SHEET_CELLS = ['ver', 'lineEnds', 'templateMode', 'stepDirection', 'height', 'maxDrawingId', 'printSettingsName', 'viewName', 'readOnly', 'fixedBackground', 'repeatColumnsID'];
function sheetCells(doc, visit) {
    function cell(holder, key, name) {
        var x = holder[key];
        if (Array.isArray(x)) within(x, name, visit);
        else if (x !== undefined) visit(name, kindOfValue(typeof x === 'number' ? String(x) : x), holder, key);
    }
    SHEET_CELLS.forEach(function (name) { cell(doc, name, '.' + name); });
    SHEET_RECORDS.forEach(function (name) { if (name !== 'view' || doc.view) cell(doc, name, '.' + name); });
    // a format {bits, value × n} is read by its bits, a name by its pair; the rest of the file is taken by length
    SHEET_LISTS.forEach(function (name) { if (name !== 'formats') for (var i = 0; i < (doc[name] || []).length; i++) cell(doc[name], i, '.' + name + '.*'); });
    (doc.tail || []).forEach(function (x, i) { cell(doc.tail, i, '.tail.' + i); });
    // records that begin with a coordinate: by their names here, not by a version
    function row(a, name) { if (!Array.isArray(a)) return; visit(name + '.length', String(a.length), [String(a.length)], 0); for (var i = 0; i < a.length; i++) cell(a, i, name + '.' + i); }
    // {size, format, id, n, (column, format) × n}
    [doc.columns].concat(doc.extraColumns).forEach(function (c) { if (c.length !== 4 + 2 * +c[3]) visit('.columns.length', 'x', c, 3); });
    doc.vg.concat(doc.hg).forEach(function (g) { row(g.rec, '.group'); });
    ['merges', 'rowMerges', 'columnMerges'].forEach(function (name) { (Array.isArray(doc[name]) ? doc[name] : []).slice(1).forEach(function (m) { row(m, '.' + name); }); });
    for (var n = 2; n < doc.names.length; n += 2) { row(doc.names[n], '.name'); if (Array.isArray(doc.names[n])) row(doc.names[n][1], '.area'); }
    row(doc.printArea, '.area');
    (doc.sources || []).forEach(function (x) { row(x[1], '.area'); });
    Object.keys(doc.headers).forEach(function (h) { if (Array.isArray(doc.headers[h])) content(doc.headers[h]); });
    doc.rows.forEach(function (row) { row.cells.forEach(function (c) { content(c.cell); }); });
    function content(a) {
        var i = 2, mask = +a[0];
        if (mask > 127) visit('.cell.mask', String(mask >> 7), a, 0);
        if (mask & 1) { visit('.cell.control', kindOfValue(a[i]), a, i); i += 2; }
        [2, 4, 8, 64].forEach(function (bit) { if (mask & bit) i++; });
        if (mask & 16) { if (Array.isArray(a[i]) && a[i][0] !== '1') visit('.cell.text', kindOfValue(a[i][0]), a[i], 0); i++; }
        if (mask & 32) { if (a[i + 1] !== '1') visit('.cell.note', kindOfValue(a[i + 1]), a, i + 1); i += 3; }
        if (mask & 16) { var flag = a[i++]; if (flag !== '0' && Array.isArray(a[i])) { if (a[i][0] !== '0') visit('.cell.formatted', kindOfValue(a[i][0]), a[i], 0); i++; } }
        for (; i < a.length; i++) visit('.cell.rest', kindOfValue(a[i]), a, i);
    }
    if (doc.base) sheetCells(doc.base, visit);
}
/* the cells of a role's stream {version, {n, {object, rights} × n}, templates, …} */
function roleCells(t, visit) {
    for (var i = 0; i < t.length; i++) if (!Array.isArray(t[i])) visit('.' + i, kindOfValue(t[i]), t, i);
        else if (i > 2) within(t[i], '.' + i, visit);
    (Array.isArray(t[2]) ? t[2] : []).forEach(function (x) { if (Array.isArray(x)) for (var i = 2; i < x.length; i++) visit('.template.' + i, kindOfValue(x[i]), x, i); });
    (Array.isArray(t[1]) ? t[1] : []).forEach(function (entry, n, all) {
        if (!Array.isArray(entry)) return;
        for (var i = 2; i < entry.length; i++) visit('.entry.' + i, kindOfValue(entry[i]), entry, i);
        var h = entry[0], b = entry[1];
        if (!Array.isArray(h) || !Array.isArray(b)) { visit('.entry', 'x', all, n); return; }
        h.forEach(function (x, i) {
            var name = '.object<' + h[0] + '/' + h.length + '>.' + i;
            if (Array.isArray(x)) visit(name + '<' + x.length + '>', x.length > 1 ? kindOfValue(x[1]) : 'b', x, 1); else visit(name, kindOfValue(x), h, i);
        });
        var k = b[0] === '1' && /^\d+$/.test(b[1]) ? 2 : 1;
        visit('.rights.0', kindOfValue(b[0]), b, 0);
        for (; k + 1 < b.length && typeof b[k] === 'string' && UUID.test(b[k]); k += 2) if (b[k + 1] !== '1' && b[k + 1] !== '-1') visit('.right', kindOfValue(b[k + 1]), b, k + 1);
        if (k >= b.length) return;
        var count = +b[k];
        for (i = 1; i <= count; i++) {
            var r = b[k + i];
            if (!Array.isArray(r) || !Array.isArray(r[1])) { visit('.restriction', 'x', b, k + i); continue; }
            for (var j = 2; j < r.length; j++) visit('.restriction.' + j, kindOfValue(r[j]), r, j);
            for (j = 1; j < r[1].length; j++) if (Array.isArray(r[1][j])) { visit('.condition.0', kindOfValue(r[1][j][0]), r[1][j], 0); if (+r[1][j][2] !== r[1][j].length - 3) visit('.condition.fields', 'x', r[1][j], 2); }
        }
        for (i = k + count + 1; i < b.length; i++) visit('.rights.rest', kindOfValue(b[i]), b, i);
    });
}
/* What an XML document says: its elements by name, each empty, with a text or with elements, and the types of its values. The same
 * element in the stored schema more often than in the exported one is a loss: usual ones are in the table. */
function census(xml) {
    var counts = new Map(), tag = /<!--[^]*?-->|<!\[CDATA\[[^]*?\]\]>|<\?[^]*?\?>|<(\/?)(?:[\w.-]+:)?([\w.-]+)([^<>]*?)(\/?)>/g, m, open = null, end = 0;
    function add(name, how) { name += ' ' + how; counts.set(name, (counts.get(name) || 0) + 1); }
    while ((m = tag.exec(xml))) {
        if (!m[2]) continue;
        if (open && !m[1]) add(open, 'block');
        else if (open) add(open, xml.slice(end, m.index).trim() ? 'text' : 'empty');
        open = m[1] || m[4] ? null : m[2]; end = tag.lastIndex;
        if (m[1]) continue;
        if (m[4]) add(m[2], 'empty');
        var type = / xsi:type="(?:[\w.-]+:)?([\w.-]+)"/.exec(m[3]);
        if (type) add('type:' + type[1], 'text');
    }
    return counts;
}
function schemaCells(stored, written, visit) {
    var after = census(written);
    census(stored).forEach(function (n, name) { if (n > (after.get(name) || 0)) visit(name.slice(0, name.indexOf(' ')), name.slice(name.indexOf(' ') + 1), null, 0); });
}
function noteOf(key, each) {
    var known = table()[key], found = known && unseen(known, each);
    return found || !known ? describe(key, found) : '';
}
function sheetNote(doc) { return noteOf('SpreadsheetDocument', function (visit) { sheetCells(doc, visit); }); }
function roleNote(t) { return noteOf('Rights', function (visit) { roleCells(t, visit); }); }
/* a map {5, {…}, n, (kind, item) × n, …} */
function mapCells(t, visit) {
    for (var i = 0, end = 3 + 2 * +t[2]; i < t.length; i++) {
        if (i === 2 || i >= 3 && i < end && i % 2) continue;
        var name = i < 3 ? '.' + i : i < end ? '.item ' + t[i - 1] : '.end ' + (i - end);
        if (Array.isArray(t[i])) within(t[i], name, visit); else visit(name, kindOfValue(t[i]), t, i);
    }
}
function mapNote(t) { return noteOf('GraphicalSchema', function (visit) { mapCells(t, visit); }); }
function schemaNote(type, stored, written) {
    var known = table()[type] || {}, lost = '';
    schemaCells(stored, written, function (name, how) { if (!lost && known[name] !== 1 && !(known[name] || []).includes(how)) lost = name + ' (' + how + ')'; });
    return lost && 'схема потеряла ' + lost;
}
var api = { sheetCells: sheetCells, mapCells: mapCells, roleCells: roleCells, schemaCells: schemaCells, sheetNote: sheetNote, roleNote: roleNote, mapNote: mapNote, schemaNote: schemaNote, recordNote: recordNote, formNote: formNote, walk: walk, formRecords: formRecords, formCells: formCells, unseen: unseen, table: table, observer: null };
root.V8CellCoverage = api;
if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
