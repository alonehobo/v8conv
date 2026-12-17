/* Managed form content (the `<form id>.0` stream of an EPF/ERF, parsed by
 * V8Export.parse) → Ext/Form.xml as ibcmd 8.3.27 writes it.
 *
 * The element tree is read by walking records, not by fixed positions: an
 * element record is `{version, {id, 02023637-…}, …}`; its children are
 * `count, (class uuid, record)×count` among its entries; its companions
 * (context menu, extended tooltip, command bar, table additions) are element
 * records inline. Simple properties come from V8FormRules (built by ibcmd
 * builds of forms that differ in one property), read in the canonical record:
 * the user-visibility block and the children region taken out.
 * What is not translated yet is listed in `notes`, never guessed. */
(function (root) {
'use strict';

var RULES = (root.V8FormRules || (typeof require === 'function' ? require('./v8-form-rules.js') : { rules: {} })).rules;
var NAMES = root.V8FormNames || (typeof require === 'function' ? require('./v8-form-names.js') : { commands: {}, events: {} });
var VERSIONS = root.V8FormVersions || (typeof require === 'function' ? require('./v8-form-versions.js') : {});
/* Corrections of the learned maps where the corpus could not tell cells apart (every value the default):
 * table 73 keeps the server-unavailable behaviour in its own cell 92, not in the trailing 116 (ibcmd 8.5.4 XDTO oracle:
 * MakeDisable 1, DontChangeBehavior 2); button 29 ends with its display importance and has no such behaviour (УИ, ibcmd 8.5.4).
 * The builder reads the same maps in reverse. */
(function () {
    var button = VERSIONS['a9f3b1ac 29'];
    if (button && button.map[50] === 47) { button.map = button.map.slice(); button.map[50] = -1; }
    var t = VERSIONS['143c00f7 73'];
    if (t && t.map[92] === 116) { t.map = t.map.slice(); t.map[92] = 92; }
})();
var QUERY_BUILDER = root.BslQueryBuilderCore || (typeof require === 'function' ? require('./query-builder-core.js') : null);
/* Input field blocks 32 and 36 use the same cells through the keyboard
 * return-key text (61). Version 36 adds four fields at the end. */
/* a usual group's block 28 → 29: the behaviour (cell 28 of 29) was the flag of a collapsible group in cell 10 (ЗУП 8.5 documents:
 * 9 collapsible groups with 1 there, 478 usual ones with 0); the map filled it 0 */
(function () {
    var v = VERSIONS['cd5394d0 22.20 28'];
    if (v && Array.isArray(v.map) && v.map.length === 29 && JSON.stringify(v.map[28]) === '{"fill":"0"}') v.map[28] = 10;
})();
(function () {
    var v = VERSIONS['77ffcc29 37.39 32'];
    if (!v || !Array.isArray(v.map) || JSON.stringify(v.map.slice(52, 56)) !== '[52,{"fill":"0"},{"fill":"0"},53]') return;
    var tail = v.map.slice(62);
    tail[1] = { fill: '0' };
    tail[3] = { fill: '0' };
    v.map = v.map.slice(0, 53).concat([53, 54, 55, 56, 57, 58, 59, 60, 61], tail);
})();
var PROPS = root.FormItemProperties || (typeof require === 'function' ? (require('../packages/1c-preview-core/browser/form-item-properties.js'), root.FormItemProperties) : null);

var ITEM = '02023637-7868-4a5f-8576-835a76e0c9ba';
var NIL = '00000000-0000-0000-0000-000000000000';
var CLASSES = {
    'cd5394d0-7dda-4b56-8927-93ccbe967a01': { 0: 'CommandBar', 1: 'Popup', 2: 'ColumnGroup', 3: 'Pages', 4: 'Page', 5: 'UsualGroup', 6: 'ButtonGroup', 8: 'ContextMenu', 9: 'AutoCommandBar' },
    '77ffcc29-7f2d-4223-b22f-19666e7250ba': { 1: 'LabelField', 2: 'InputField', 3: 'CheckBoxField', 4: 'PictureField', 5: 'RadioButtonField',
        6: 'SpreadSheetDocumentField', 7: 'TextDocumentField', 8: 'CalendarField', 9: 'ProgressBarField', 10: 'TrackBarField', 11: 'ChartField', 12: 'GanttChartField', 13: 'DendrogramField', 14: 'GraphicalSchemaField', 15: 'HTMLDocumentField', 16: 'GeographicalSchemaField', 17: 'FormattedDocumentField', 18: 'PeriodField', 19: 'PlannerField', 20: 'PDFDocumentField', 21: 'RepresentableDocumentField' },
    '3d3cb80c-508b-41fa-8a18-680cdf5f1712': { 0: 'LabelDecoration', 1: 'PictureDecoration' },
    'a9f3b1ac-f51b-431e-b102-55a69acdecad': 'Button',
    'c5259a1d-518a-4afd-b98d-0176027e4feb': { 0: 'SearchStringAddition', 1: 'ViewStatusAddition', 2: 'SearchControlAddition' },
    '143c00f7-a42d-4cd7-9189-88e4467dc768': 'Table'
};
/* classes by their first 8 hex digits */
var CLASS8 = {};
Object.keys(CLASSES).forEach(function (k) { CLASS8[k.slice(0, 8)] = CLASSES[k]; });
var COMMAND = '409b9a53-7f7e-4178-86c1-33176c7c7a7a';
/* the button type is cell 45 of the record in every version seen (v28, v31, v34: 2168 buttons) */
var BUTTON_TYPE = { 0: 'CommandBarButton', 1: 'UsualButton', 2: 'Hyperlink', 3: 'CommandBarHyperlink' };
var BUTTON_PARAMETER_TYPE = 'fc01b5df-97fe-449b-83d4-218a090e681e';
/* the kind whose rules a companion shares */
var SHARED_RULES = { AutoCommandBar: 'CommandBar', ContextMenu: 'CommandBar' };
var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
var ADDITIONS = { 0: 'SearchStringAddition', 1: 'ViewStatusAddition', 2: 'SearchControlAddition' };
var ADDITION_TYPE = { 0: 'SearchStringRepresentation', 1: 'ViewStatusRepresentation', 2: 'SearchControl' };

function isRec(x) { return Array.isArray(x) && Array.isArray(x[1]) && x[1][1] === ITEM; }
function isStr(x) { return x && typeof x === 'object' && !Array.isArray(x) && x.s !== undefined; }
function s(y) {
    if (Array.isArray(y)) return '{' + y.map(s).join(',') + '}';
    if (isStr(y)) return JSON.stringify(y.s);
    if (y && y.b64 !== undefined) return '#b64';
    return String(y);
}
function classOf(x) { return typeof x === 'string' && x.length === 36 ? CLASS8[x.slice(0, 8)] : undefined; }
/* the flag that announces the user-visibility block: [3] in a button, [4] elsewhere */
function flagAt(rec) { return rec[0] === '31' || rec[3] === '1' && Array.isArray(rec[4]) ? 3 : 4; }

/* The record with the user-visibility block and the children region taken
 * out: { c (canonical entries), map (raw index → canonical, -1 removed),
 * userVisible, children [{cls, rec}], companions [rec] }. */
/* one record is taken apart many times (its element, its parent's children, its companions): within one form's export
 * the records stay as they are and the result is shared, read only; outside it the records may change between calls */
var CANON = null;
function canon(rec) {
    if (!CANON || !Array.isArray(rec)) return canonOf(rec);
    var out = CANON.get(rec);
    if (!out) CANON.set(rec, out = canonOf(rec));
    return out;
}
function canonOf(rec) {
    var out = { c: [], map: [], userVisible: null, children: [], companions: [] };
    var fi = flagAt(rec), skip = new Array(rec.length);
    if (rec[fi] === '1' && Array.isArray(rec[fi + 1])) { out.userVisible = rec[fi + 1]; skip[fi + 1] = true; }
    /* children: the first class uuid followed by a record, its count just before */
    var first = -1;
    for (var i = 2; i + 1 < rec.length; i++) if (isRec(rec[i + 1]) && classOf(rec[i]) !== undefined) { first = i; break; }
    var from = -1, to = -1;
    if (first > 0) {
        from = first - 1;
        var n = +rec[from];
        to = from + 2 * n;
        for (var k = 0; k < n; k++) out.children.push({ cls: rec[first + 2 * k], rec: rec[first + 2 * k + 1] });
    }
    /* an inline record announced by a flag 1 (context menu, tooltip, the
     * form's navigator) is taken out too, the flag left 0: positions after it
     * do not depend on whether it is there */
    for (var m = 3; m < rec.length; m++) if (!skip[m] && !(from >= 0 && m > from && m <= to) && rec[m - 1] === '1' && inline(rec[m])) skip[m] = 'flag';
    /* a list of `n, (code, typed value)×n` (extra properties of the kind) is
     * taken out, its count left 0; the values are kept in `ext` by code */
    out.ext = {};
    for (var e = 5; e + 2 < rec.length; e++) {
        if (skip[e] || (from >= 0 && e >= from && e <= to)) continue;
        if (!typed(rec[e + 2])) continue;
        var value = rec[e];
        // A multi-cell block stringifies with commas and cannot be a count.
        if ((Array.isArray(value) && value.length !== 1) || !/^[1-9]\d*$/.test(value)) continue;
        var cnt = +value, okList = e + 2 * cnt < rec.length;
        if (okList) okList = /^\d+$/.test(rec[e + 1]);
        for (var q = 1; okList && q < cnt; q++) okList = /^\d+$/.test(rec[e + 1 + 2 * q]) && typed(rec[e + 2 + 2 * q]);
        if (!okList) continue;
        for (var q2 = 0; q2 < cnt; q2++) { out.ext[rec[e + 1 + 2 * q2]] = rec[e + 2 + 2 * q2]; skip[e + 1 + 2 * q2] = skip[e + 2 + 2 * q2] = 'ext'; }
        skip[e] = 'count';
        e += 2 * cnt;
    }
    for (var j = 0; j < rec.length; j++) {
        if (skip[j] === 'count') { out.map.push(out.c.length); out.c.push('0'); continue; }
        if (skip[j]) { out.map.push(-1); if (skip[j] === 'flag' && isRec(rec[j])) out.companions.push(rec[j]); continue; }
        if (from >= 0 && j > from && j <= to) { out.map.push(-1); continue; }
        out.map.push(out.c.length);
        if (j === fi && out.userVisible) out.c.push('0');
        else if (j === from) out.c.push('ITEMS');
        else if (skip[j + 1] === 'flag') out.c.push('0');
        else out.c.push(rec[j]);
        if (isRec(rec[j])) out.companions.push(rec[j]);
    }
    return out;
}
/* a typed value: {"U"}, {"S", …}, {"N", …}, {"B", …}, {"D", …}, {"#", type, …} */
function typed(x) {
    return Array.isArray(x) && isStr(x[0]) && /^(U|S|N|B|D|#)$/.test(x[0].s);
}
/* an element-like record: `{version, {id…}, 0, 0, …}` (the navigator has id {0}) */
function inline(x) {
    /* a short block is not one: a button group's command source {2, {k, source}, 2, 2} (БСП ПоискДублей: its Representation was lost) */
    return Array.isArray(x) && /^\d+$/.test(x[0]) && Array.isArray(x[1]) && (x[1][1] === ITEM && x.length > 5 || (x[1].length === 1 && x[1][0] === '0' && x.length > 6));
}
/* the form record: [21] says whether the form's command bar record follows */
/* [18] the number of properties of the form's kind (report form type,
 * posting mode…) as `code, {"#", uuid, value}` pairs; then [21] whether
 * the form's command bar record follows. Both are taken out; `map` is over
 * the raw record. */
function canonForm(rec) {
    var keep = [], r = [], ext = {}, extNum = {}, acb = null;
    var n = /^\d+$/.test(rec[18]) ? +rec[18] : 0;
    for (var i = 0; i < rec.length; i++) {
        if (i > 18 && i <= 18 + 2 * n) {
            /* code, {"#", value type, value} */
            if ((i - 18) % 2 === 0 && Array.isArray(rec[i])) ext[String(rec[i - 1])] = isStr(rec[i][0]) && rec[i][0].s === 'B' ? { bool: rec[i][1] } : rec[i][2];
            /* a number {"N", n} (the id of an item of the form) is kept apart */
            if ((i - 18) % 2 === 0 && Array.isArray(rec[i]) && isStr(rec[i][0]) && rec[i][0].s === 'N') extNum[String(rec[i - 1])] = String(rec[i][1]);
            continue;
        }
        keep.push(i);
        r.push(i === 18 ? '0' : rec[i]);
    }
    if (r[21] === '1' && isRec(r[22])) { acb = r[22]; r[21] = '0'; r.splice(22, 1); keep.splice(22, 1); }
    var out = canonOf(r);
    var map = rec.map(function () { return -1; });
    keep.forEach(function (raw, j) { map[raw] = out.map[j]; });
    out.map = map;
    out.ext = ext;
    out.extNum = extNum;
    out.autoCommandBar = acb;
    out.companions = out.companions.filter(function (x) { return x !== acb; });
    return out;
}
/* an old record version → the current one by the aligned positions
 * (V8FormVersions); a position the old version lacks stays undefined */
/* a field of version 33 is one of version 35 without its last two cells (every kind, records of the EPF pairs side by side); the generated
 * map for it was aligned wrongly. 35 → 37 adds two cells before those two. Each kind keeps its own block 39 (an input field's older block
 * is upgraded by its own map) */
var NESTED_KIND = {};
(function () {
    var m = [];
    for (var i = 0; i <= 52; i++) m.push(i);
    m.push({ fill: '0' }, { fill: '0' }, { fill: '0' }, { fill: '0' });
    VERSIONS['77ffcc29 33'] = { to: '37', map: m };
    /* Fields keep display importance and server behavior in cells 53 and 54 in both versions. */
    var field48 = VERSIONS['77ffcc29 48'];
    if (field48) {
        field48.map[53] = 53;
        field48.map[54] = 54;
    }
    /* a button of version 28 is one of version 31 without its last four cells (303 and 1461 buttons of the pairs, cell by cell);
     * the generated map was aligned wrongly */
    var b = [];
    for (var bi = 0; bi <= 46; bi++) b.push(bi);
    b.push({ fill: '0' }, { fill: '0' }, { fill: '1' }, { fill: '0' });
    VERSIONS['a9f3b1ac 28'] = { to: '31', map: b };
    /* a page's block 20 of version 16 has no cell 17, the grouping is in its cell 16 (a horizontal page of version 18 has 1 in both);
     * then as 17 → 18 */
    /* a form of version 46 keeps its grouping as the flag in cell 37 (1 = Horizontal), the cell 44 of the newer ones is not there yet */
    if (VERSIONS['Form 46'] && VERSIONS['Form 46'].map[44] && VERSIONS['Form 46'].map[44].fill === '0') VERSIONS['Form 46'].map[44] = 37;
    /* older forms are prefixes of the current record: 26 cells at v28, 30 at v36/37, 32 at v38, 39 at v42, 45 at v48. The scroll mode is in cell 28 until v42
     * added cell 38 (v28 has no cell and always uses scrolling if necessary); the grouping flag is in cell 11 until v42 moved it to cell 37 */
    var FORM_FILLS = { 26: '1', 28: '0', 29: '0', 30: '0', 31: '0', 32: '0', 33: '0', 34: '3', 35: '3', 36: '0', 37: '0', 38: '0', 39: '100', 40: '1', 41: '1', 42: '0', 43: '0', 44: '0', 45: ['50', '0'], 46: '1' };
    [[26, 25], [28, 26], [35, 29], [36, 30], [37, 30], [38, 32], [42, 39], [48, 45]].forEach(function (x) {
        var size = x[1], fm = [-1];
        for (var fi = 1; fi <= 46; fi++) fm.push(fi < size ? fi : { fill: FORM_FILLS[fi] });
        if (size <= 38) fm[38] = size > 28 ? 28 : { fill: '2' };
        if (size < 44) fm[44] = size > 37 ? 37 : 11;
        VERSIONS['Form ' + x[0]] = { to: '50', map: fm };
    });
    /* a field of v32 is one of v33 without the last two cells */
    VERSIONS['77ffcc29 32'] = VERSIONS['77ffcc29 33'];
    /* these older buttons are prefixes of v28; the missing tail cells take their usual values */
    var BUTTON_FILLS = { 30: '0', 31: '0', 33: '1', 34: '0', 35: '0', 36: '1', 37: '0', 38: '0', 39: '0', 40: '3', 41: '3', 42: '3', 43: '0', 44: '0', 45: '0', 46: '0' };
    var bm = b.map(function (x, bi) { return bi > 0 && bi <= 46 ? { at: bi, fill: BUTTON_FILLS[bi] } : x; });
    [19, 21, 22, 25].forEach(function (x) { VERSIONS['a9f3b1ac ' + x] = { to: '31', map: bm }; });
    /* a button of v34 keeps the server-unavailable behavior in its own cell 50, as v31 does (cell 55 is 0 in all 6744 buttons of the bench; БСП: ПодтвердитьИзменения) */
    if (VERSIONS['a9f3b1ac 34'] && VERSIONS['a9f3b1ac 34'].map[50] === 55) VERSIONS['a9f3b1ac 34'].map[50] = 50;
    /* Older tables keep the cells of v54 in order. Version 51 ends at
     * MaxRowsCount (87); FileDragMode (91) is absent in all versions below. */
    var TABLE_FILLS = { 71: '1', 72: '1', 73: '1', 74: '0', 75: '0', 76: '0', 77: '0', 78: '1', 79: '0', 80: '0', 81: '1', 82: '0', 83: '3', 84: '3', 85: '0', 86: '1', 87: '0', 88: '0', 89: '0', 90: '0', 92: '0' };
    [44, 47, 48, 49, 50, 51, 53].forEach(function (x) {
        var tm = [-1];
        for (var ti = 1; ti <= 92; ti++) tm.push(ti === 91 ? -1 : ti === 92 ? { fill: '0' } : { at: ti, fill: TABLE_FILLS[ti] });
        VERSIONS['143c00f7 ' + x] = { to: '55', map: tm };
    });
    if (!VERSIONS['cd5394d0 22.20 16']) {
        var p = [-1];
        for (var j = 1; j <= 16; j++) p.push(j);
        p.push(16, { fill: ['3', '4', ['0']] }, { fill: ['7', '3', '0', '1', '100'] });
        VERSIONS['cd5394d0 22.20 16'] = { to: '18', map: p };
    }
})();
function upgrade(key, c) {
    var v = VERSIONS[key + ' ' + c[0] + ' ' + c[5]] || VERSIONS[key + ' ' + c[0]];
    if (!v && key === 'Form' && c[0] === '27') v = VERSIONS['Form 28'];   /* a map of one kind of the class: key + version + kind cell */
    if (!v) return upgradeInner(key + ' ' + c[0], c);
    /* a block of the kind (cell 39 of a field) was aligned on one kind only: another kind keeps its own block as it is */
    var own = NESTED_KIND[key + ' ' + c[0]];
    function map(old, m, top) {
        return m.map(function (x) {
            if (x === -1) return undefined;
            if (x && typeof x === 'object' && !Array.isArray(x)) return x.at !== undefined && old[x.at] !== undefined ? old[x.at] : x.fill;
            if (Array.isArray(x)) {
                if (top && own && own[x[0]] !== undefined && own[x[0]] !== c[5]) return old[x[0]];
                return Array.isArray(old[x[0]]) ? map(old[x[0]], x[1]) : undefined;
            }
            return old[x];
        });
    }
    var out = map(c, v.map, true);
    out[0] = v.to;
    if (key === '3d3cb80c' && c[0] === '10' && c.length === 32 && v.to === '12') {
        // The old decoration keeps every cell at its current position and only lacks the last ones
        // (УК: the text of an unselected picture was lost with the cells the learned map left out).
        out = c.slice();
        out[0] = v.to;
    }
    /* a usual group's block 28: cell 24 is the behaviour itself where it is 1 or 2 (in 29 it equals cell 28 in 191 of 191 groups);
     * a pop-up group keeps the collapsible flag of cell 10 too (ОбменИМ: ГиперссылкаПерейтиДрагоценныеМатериалы, PopUp) */
    if (key === 'cd5394d0 22.20' && c[0] === '28' && (c[24] === '1' || c[24] === '2')) out[28] = c[24];
    if (key === '143c00f7' && c[0] === '54' && v.to === '55') {
        // Version 54 ends with FileDragMode. The server-unavailable behavior
        // is the next cell and first appears in version 55.
        out[91] = c[91];
        out[92] = '0';
    }
    return upgradeInner(key + ' ' + v.to, out);
}
/* inner blocks of an older version inside a record of the current one */
function upgradeInner(prefix, c) {
    var out = null;
    for (var i = 2; i < c.length; i++) {
        var x = c[i];
        if (!Array.isArray(x) || isRec(x) || !VERSIONS[prefix + '.' + i + ' ' + x[0]]) continue;
        /* a list `{n, uuid…}` is not a block of the version n */
        if (x.length > 1 && x.slice(1).every(function (u) { return typeof u === 'string' && UUID.test(u); })) continue;
        out = out || c.slice();
        out[i] = upgrade(prefix + '.' + i, x);
    }
    return out || c;
}
function at(c, path) {
    var v = c;
    for (var i = 0; i < path.length; i++) { if (!Array.isArray(v)) return undefined; v = v[path[i]]; }
    return v;
}

var TABLE_CLASS = '143c00f7-a42d-4cd7-9189-88e4467dc768';
function tagOf(cls, c) {
    var k = classOf(cls);
    if (typeof k === 'string') return k;
    return k ? k[c[5]] : undefined;
}
function companionTag(rec) {
    var v = rec[0], sub = canon(rec).c[5];
    /* 8: a tooltip the platform added to an older form, named …ExtendedTooltip (ЗУП 8.5: 12 forms) */
    if (v === '12' || v === '11' || v === '10' || v === '8') return 'ExtendedTooltip';
    if (v === '22' || v === '21' || v === '19' || v === '17') {
        if (sub === '8') return 'ContextMenu';
        if (sub === '9') return 'AutoCommandBar';
    }
    if (v === '3' || v === '4' || v === '5' || v === '6') return ADDITIONS[sub];
    return undefined;
}
function nameOf(c) { return isStr(c[5]) ? c[5].s : isStr(c[6]) ? c[6].s : ''; }

/* ---- XML ---- */
function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function escAttr(t) { return esc(t).replace(/"/g, '&quot;'); }
function W() { this.lines = []; this.d = 0; }
W.prototype.tabs = function () { return new Array(this.d + 1).join('\t'); };
W.prototype.open = function (tag, attrs) { this.lines.push(this.tabs() + '<' + tag + (attrs || '') + '>'); this.d++; };
W.prototype.close = function (tag) { this.d--; this.lines.push(this.tabs() + '</' + tag + '>'); };
W.prototype.empty = function (tag, attrs) { this.lines.push(this.tabs() + '<' + tag + (attrs || '') + '/>'); };
/* a line break of a stream string is CRLF: the export writes it as LF, and CR CRLF as CRLF (конфигурация В, Бух3) */
W.prototype.leaf = function (tag, text, attrs) {
    if (text === '' || text == null) return this.empty(tag, attrs);
    this.lines.push(this.tabs() + '<' + tag + (attrs || '') + '>' + esc(text).replace(/\r\n/g, '\n') + '</' + tag + '>');
};
/* {n, count, lang, text, …} → <tag><v8:item>… */
W.prototype.local = function (tag, v, attrs, empty) {
    var items = [];
    if (Array.isArray(v)) {
        var n = +v[1];
        for (var i = 0; i < n; i++) {
            var p = v[2 + i];
            if (Array.isArray(p)) items.push([p[0], p[1]]);
        }
        if (!items.length) for (var k = 1; k + 1 < v.length; k += 2) if (isStr(v[k]) && isStr(v[k + 1])) items.push([v[k], v[k + 1]]);
    }
    if (empty === 'omit-items') items = items.filter(function (item) { return item[1]?.s !== ''; });
    if (!items.length || empty === 'omit-property' && items.every(function (item) { return item[1]?.s === ''; })) return false;
    this.open(tag, attrs);
    for (var j = 0; j < items.length; j++) {
        this.open('v8:item');
        this.leaf('v8:lang', items[j][0].s);
        this.leaf('v8:content', items[j][1].s);
        this.close('v8:item');
    }
    this.close(tag);
    return true;
};

/* ---- the form ---- */
function Ctx(tree, opts) {
    this.tree = tree;
    this.opts = opts || {};
    this.notes = [];
    this.files = [];
    this.attrs = {};   // form attribute id → {name, columns: {id: name}}
    this.commands = {}; // form command id → name
    this.items = {};    // element id → name
    this.excluded = {};   // table id → the standard commands its CommandSet excludes
    this.fieldExcluded = {}; // field id → the command identifiers its CommandSet excludes
    this.itemData = {}; this.itemTags = {};   // item id → its DataPath cell
}
Ctx.prototype.note = function (t) { if (this.notes.indexOf(t) < 0) this.notes.push(t); };

/* a dynamic list keeps its field table in the property block (older forms spell it Fileds…): "FieldsMapItemId<i>",{"N",n},"FieldsMapItemName<i>",{"S",name} → {n: name} */
function listFields(rec) {
    var ids = {}, names = {}, second = {}, found = false;
    (function walk(a) {
        for (var i = 0; i < a.length; i++) {
            var x = a[i];
            if (Array.isArray(x)) { walk(x); continue; }
            if (!isStr(x) || !Array.isArray(a[i + 1])) continue;
            var m = /^Fi(?:el|le)dsMapItem(Id|Name|SecondaryName)(\d+)$/.exec(x.s);
            if (!m) continue;
            var val = a[i + 1][1];
            if (m[1] === 'Id') ids[m[2]] = String(val);
            else if (m[1] === 'Name') names[m[2]] = isStr(val) ? val.s : String(val);
            else if (isStr(val) && val.s) second[m[2]] = val.s;
            found = true;
        }
    })(rec);
    if (!found) return null;
    var out = {}, first = new Map();
    Object.keys(ids).forEach(function (k) {
        if (names[k] === undefined) return;
        out[ids[k]] = names[k];
        if (!first.has(names[k])) first.set(names[k], ids[k]);
    });
    Object.defineProperty(out, '$firstId', { value: first });
    /* the name of a standard field in the other language, by the field's id: an external object without its configuration writes both */
    Object.defineProperty(out, '$second', { value: {} });
    Object.keys(ids).forEach(function (k) { if (second[k] !== undefined) out.$second[ids[k]] = second[k]; });
    return out;
}

function readAttributes(ctx) {
    var a = ctx.tree[3];
    if (!Array.isArray(a)) return [];
    var n = +a[1], list = [];
    for (var i = 0; i < n; i++) {
        var r = a[2 + i];
        if (!Array.isArray(r)) continue;
        var item = { rec: r, id: String(r[1][0]), name: isStr(r[3]) ? r[3].s : '', columns: {}, cols: [] };
        /* [13] the number of columns, the column records after it: {5, id, 0, "Name", {Title}, {Pattern}, …} */
        var nc = /^\d+$/.test(r[13]) ? +r[13] : 0;
        for (var c = 0; c < nc; c++) {
            var col = r[14 + c];
            if (!Array.isArray(col) || !isStr(col[3])) continue;
            item.columns[String(col[1])] = col[3].s;
            item.cols.push(col);
        }
        item.fields = listFields(r);
        /* a dynamic list whose map is empty is a list all the same (БСП: АнализПравДоступа.ВыборСтрокиРегистра, its picture by name) */
        if (!item.fields && listProps(r).ManualQuery) { item.fields = {}; Object.defineProperty(item.fields, '$second', { value: {} }); }
        if (item.fields) { var lp = listProps(r); item.manual = !!lp.ManualQuery && lp.ManualQuery[1] === '1'; item.mainTable = listHasMainTable(lp);
            /* a list by its table keeps a field's name as it was when saved; the member renamed only in case is read by its present name (Бух3: ПринятиеКналоговомуУчету) */
            if (!item.manual && item.mainTable && ctx.opts.tableFieldCase && String((lp.MainTableCategory || [])[1]) === '1') {
                var caseTable = String(lp.MainTable[2]);
                Object.keys(item.fields).forEach(function (fid) {
                    var cur = item.fields[fid], fixed = ctx.opts.tableFieldCase(caseTable, cur);
                    if (fixed && fixed !== cur && !ctx.opts.listFieldMasked?.(caseTable, cur)) item.fields[fid] = fixed;
                });
            }
            item.calculated = serverStateCalculated(lp);
            var query = item.manual && lp.QueryText?.[1]?.s;
            item.queryText = query;
            item.brokenQuery = !!(query && (queryListUnavailable(ctx, lp, query) || (ctx.opts.ext ?
                ctx.opts.tableMembers && queryBroken(ctx, query) :
                ctx.opts.queryReferenceTargets && queryHasIncompatibleReference(ctx, query) ||
                ctx.opts.queryTableFields && queryHasUnavailableTableOrField(ctx, query) ||
                queryHasMissingDependency(ctx, query))));
            /* a column of a field the data set lacks is written with a tilde */
            var sfl = item.manual ? serverStateFields(lp) : null;
            if (sfl && sfl.length) {
                item.avail = {};
                item.availFields = true;
                sfl.forEach(function (block) {
                    var field = block.join(' ');
                    var path = /<dcssch:dataPath>([^<]+)</.exec(field)?.[1];
                    if (!path) return;
                    item.avail[path] = true;
                    var source = /<dcssch:field>([^<]+)</.exec(field)?.[1];
                    if (source && source !== path) {
                        (item.fieldAliases ||= new Set()).add(path);
                        (item.aliasedFields ||= new Set()).add(source);
                    }
                });
            }
            /* without the server state the data set is the query's own fields: the names after AS */
            else if (item.manual && lp.QueryText && isStr(lp.QueryText[1]) && lp.QueryText[1].s) item.avail = !ctx.opts.refName && CONFIG_TABLE.test(lp.QueryText[1].s) ? {} : queryFields(lp.QueryText[1].s);
        }
        ctx.attrs[item.id] = item;
        list.push(item);
    }
    /* after the attributes: n, then {0, path of a tabular section, count, column…}, the columns the form adds to it */
    var groups = /^[0-9]+$/.test(a[2 + n]) ? +a[2 + n] : 0;
    for (var g = 0; g < groups; g++) {
        var grp = a[3 + n + g], own = Array.isArray(grp) && Array.isArray(grp[1]) && Array.isArray(grp[1][1]) ? ctx.attrs[String(grp[1][1][0])] : null;
        if (!own) continue;
        var cols = [], last = grp[1][+grp[1][0]];
        for (var q = 0; q < +grp[2]; q++) {
            var ac = grp[3 + q];
            if (!Array.isArray(ac) || !isStr(ac[3])) continue;
            cols.push(ac);
            /* by the whole path: the id of a column may repeat the id of a form attribute */
            var key = JSON.stringify(grp[1].slice(1, +grp[1][0] + 1)) + '/' + ac[1];
            (own.addedNames ||= {})[key] = ac[3].s;
            (own.addedRecords ||= {})[key] = ac;
            if (isValueList({ rec: ac })) (own.addedValueLists ||= {})[key] = true;
            var types = patternTypeNames(ctx, ac[5]);
            if (types && types.length && types.every(function (type) { return /^xs:/.test(type || ''); })) (own.addedScalars ||= {})[key] = true;
        }
        (own.added ||= []).push({ path: grp[1], cols: cols, record: grp });
    }
    return list;
}

/* a table bound to a value table attribute or to a tabular section of the
 * object (Объект.Товары): the kinds of data that have a row filter */
function filterable(ctx, v) {
    var n = +v[0];
    if (n === 1) {
        var a = ctx.attrs[String(v[1][0])];
        return !!a && JSON.stringify(a.rec.slice(0, 13)).indexOf('acf6192e-81ca-46ef-93a6-5a6968b78663') >= 0;
    }
    return n === 2 && !!ctx.opts.tabular && ctx.opts.tabular(v[2]);
}

/* DataPath `{n, {id}, {0, member uuid}, {-2}…}` → "Список.Колонка" */
/* an extension's form that does not override the object attribute and excludes any of its commands (cell 20: Провести, Записать…) leaves the object's own properties to the base form */
var POST_COMMAND = '3b8cedbc-8e74-4017-b901-d14b09f32f7a';
/* the properties of the object's kind a form carries (a document's posting, a catalog's folders and items, a report's result) */
var KIND_FORM_DEFAULTS = { AutoTime: { DocumentObject: 'CurrentOrLast' }, UsePostingMode: { DocumentObject: 'Auto' }, RepostOnWrite: { DocumentObject: 'true' }, UseForFoldersAndItems: { CatalogObject: 'Items', ChartOfCharacteristicTypesObject: 'Items' } };
/* a catalog's UseForFoldersAndItems is not told by the record (пр ФормаНастроекФР writes Items, конфигурация В СкладскиеПомещения none: both base parts without the cell) */
var OBJECT_KIND_FORM_PROPS = { AutoTime: 1, UsePostingMode: 1, RepostOnWrite: 1, UseForFoldersAndItems: 1 };
var REPORT_FORM_PROPS = { ReportFormType: 1, AutoShowState: 1, ReportResultViewMode: 1, ViewModeApplicationOnSetReportResult: 1 };
function postingWithoutMain(ctx, c, anyCommand) { return !plainForm && !withParent && Array.isArray(c[20]) && (anyCommand ? +c[20][0] > 0 : c[20].indexOf(POST_COMMAND) > 0) && !Object.keys(ctx.attrs).some(function (k) { return ctx.attrs[k].rec[10] === '1'; }); }
/* the field table of a list names the standard fields in the configuration's language; the export writes them in English */
var STD_FIELD_NAMES = { 'Код': 'Code', 'Наименование': 'Description', 'Ссылка': 'Ref', 'ПометкаУдаления': 'DeletionMark', 'Предопределенный': 'Predefined', 'ИмяПредопределенныхДанных': 'PredefinedDataName', 'Родитель': 'Parent', 'Владелец': 'Owner', 'ЭтоГруппа': 'IsFolder', 'Дата': 'Date', 'Номер': 'Number', 'Проведен': 'Posted', 'Период': 'Period', 'Регистратор': 'Recorder', 'НомерСтроки': 'LineNumber', 'Активность': 'Active', 'ВидДвижения': 'RecordType', 'ТипЗначения': 'ValueType',
    /* a task's own (АРМ_Менеджер: a task list keeps ~Список.BusinessProcess~Список.БизнесПроцесс) */
    'БизнесПроцесс': 'BusinessProcess', 'ТочкаМаршрута': 'RoutePoint', 'Выполнена': 'Executed' };
var STD_FIELD_ENGLISH = {}, STD_FIELD_RUSSIAN = {}; Object.keys(STD_FIELD_NAMES).forEach(function (k) { STD_FIELD_ENGLISH[STD_FIELD_NAMES[k]] = true; STD_FIELD_RUSSIAN[STD_FIELD_NAMES[k]] = k; });
/* an attribute of the extension's own that is the main one (конфигурация Б: an adopted form adding six attributes, none of them main) */
function hasMainAttr(ctx) { return Object.keys(ctx.attrs).some(function (k) { return +k >= 1000000 && ctx.attrs[k].rec && ctx.attrs[k].rec[10] === '1'; }); }

var COMPOSER_FIELDS = {
    '0': 'DataParameters', '1': 'Filter', '2': 'Selection', '3': 'Order', '4': 'ConditionalAppearance',
    '5': 'OutputParameters', '6': 'UserFields',
    '10000': 'Use', '10001': 'ReportStructure', '10002': 'HasSelection', '10003': 'HasFilter',
    '10004': 'HasOrder', '10005': 'HasConditionalAppearance', '10006': 'HasOutputParameters',
    '10007': 'ItemDataParameters', '10008': 'ItemFilter', '10009': 'ItemGroupFields', '10010': 'ItemSelection',
    '10011': 'ItemOrder', '10012': 'ItemConditionalAppearance', '10013': 'ItemOutputParameters', '10014': 'ItemUserFields',
    '10015': 'ReportStructurePicture'
};
/* the settings composer of a report: a standard member with the same id in every report; {0} its settings, {1}, {2} the other two sets */
var REPORT_COMPOSER = 'b9754f01-29e9-11d6-a3c7-0050bae0a776';
var COMPOSER_SETS = { '0': 'Settings', '1': 'UserSettings', '2': 'FixedSettings' };
/* the columns of each part of the settings */
var COMPOSER_COLUMNS = {
    Filter: { '10000': 'Use', '10001': 'LeftValuePicture', '10002': 'LeftValue', '10003': 'ComparisonType', '10004': 'RightValuePicture', '10005': 'RightValue', '10006': 'Date', '10007': 'GroupType', '10008': 'Application', '10009': 'ViewMode', '10010': 'Presentation' },
    ItemGroupFields: { '10001': 'FieldPicture', '10002': 'Field', '10003': 'GroupType', '10004': 'AdditionType',
        '10005': 'BeginOfPeriodPicture', '10006': 'BeginOfPeriod', '10007': 'EndOfPeriodPicture', '10008': 'EndOfPeriod' },
    Selection: { '10000': 'Use', '10001': 'TitlePicture', '10002': 'Title', '10003': 'Placement', '10004': 'FieldPicture', '10005': 'Field' },
    Order: { '10000': 'Use', '10001': 'FieldPicture', '10002': 'Field', '10003': 'OrderType' },
    OutputParameters: { '10003': 'Value' },
    ConditionalAppearance: { '10000': 'Use', '10001': 'Appearance', '10002': 'Filter', '10003': 'Fields', '10004': 'Presentation', '10005': 'UseArea' }
};
/* one step below a settings composer at `at` of the path: the set, its part, the part's column */
/* below a row of the conditional appearance ({0, row} gives ConditionalAppearance[0]): the columns of its filter, its fields and its appearance */
var COMPOSER_ITEM_COLUMNS = {
    Filter: COMPOSER_COLUMNS.Filter,
    Fields: { '10000': 'Use', '10001': 'FieldPicture', '10002': 'Field' },
    Appearance: { '10000': 'Use', '10001': 'Parameter', '10002': 'ValuePicture', '10003': 'Value' }
};
/* {0} below the filter, the order or the selection: the fields one can choose; their columns */
var COMPOSER_AVAILABLE = { Filter: 'FilterAvailableFields', Order: 'OrderAvailableFields', Selection: 'SelectionAvailableFields', ItemGroupFields: 'GroupFieldsAvailableFields', ItemFilter: 'FilterAvailableFields', ItemSelection: 'SelectionAvailableFields', ItemOrder: 'OrderAvailableFields' };
var COMPOSER_AVAILABLE_COLUMNS = { '10000': 'FieldPicture', '10001': 'Title' };
/* the parts of a user setting, of a row ({0, row}) or of the current row of a table over them */
var USER_SETTINGS_ROW_PARTS = { '10007': 'Filter', '10008': 'Order', '10010': 'ConditionalAppearance', '10011': 'Structure' };
var USER_SETTINGS_COLUMNS = { '10000': 'Use', '10001': 'SettingPicture', '10002': 'Setting', '10003': 'ComparisonType', '10004': 'ValuePicture', '10005': 'Value', '10006': 'EditInReportForm' };
function composerStep(parts, at, id) {
    var depth = parts.length - at, bare = function (s) { return String(s).replace(/\[\d+\]$/, ''); };
    if (depth === 0) return COMPOSER_SETS[id] || null;
    /* the user settings: a collection with its own columns; a row of it ({0, row}: UserSettings[0]) holds a filter */
    if (bare(parts[at]) === 'UserSettings') {
        if (depth === 1) return USER_SETTINGS_COLUMNS[id] || USER_SETTINGS_ROW_PARTS[id] || null;
        if (depth === 2 && COMPOSER_AVAILABLE[parts[at + 1]]) return id === '0' ? COMPOSER_AVAILABLE[parts[at + 1]] : (COMPOSER_COLUMNS[parts[at + 1]] || {})[id] || null;
        if (depth === 3 && parts[at + 2] === COMPOSER_AVAILABLE[parts[at + 1]]) return COMPOSER_AVAILABLE_COLUMNS[id] || null;
        return null;
    }
    /* the fixed settings are settings of the same parts */
    if (parts[at] !== 'Settings' && parts[at] !== 'FixedSettings') return null;
    if (depth === 1) return COMPOSER_FIELDS[id] || null;
    var part = bare(parts[at + 1]);
    if (depth === 2) return id === '0' && COMPOSER_AVAILABLE[part] && parts[at + 1] === part ? COMPOSER_AVAILABLE[part] : (COMPOSER_COLUMNS[part] || {})[id] || null;
    if (depth === 3) {
        if (parts[at + 2] === COMPOSER_AVAILABLE[part]) return COMPOSER_AVAILABLE_COLUMNS[id] || null;
        if (part === 'ConditionalAppearance' && parts[at + 1] !== part) return (COMPOSER_ITEM_COLUMNS[parts[at + 2]] || {})[id] || null;
    }
    return null;
}
function isSettingsComposer(a) { return JSON.stringify(a.rec.slice(0, 13)).indexOf('cab0d12b-3c88-4993-8edc-8c3827cadc7d') >= 0; }
/* the members of a dynamic list itself by their negative codes (one form each in УТ11: Список.Order, СписокМаркетплейсOzon.Filter) */
var DYNAMIC_LIST_MEMBERS = { '-1': 'Order', '-2': 'Filter', '-3': 'Group', '-5': 'Parameters', '-6': 'SettingsComposer' };
var STANDARD_PERIOD_COLUMNS = { '0': 'Variant', '1': 'StartDate', '2': 'EndDate' };
var STANDARD_BEGINNING_DATE_TYPE = '0387f3a2-7df5-4804-948b-4580a51e4a15';
var STANDARD_BEGINNING_DATE_COLUMNS = { '0': 'Variant', '1': 'Date' };
function isStandardPeriod(a) { return Array.isArray(a.rec) && JSON.stringify(a.rec[5] || []).indexOf('2fdc88ec-7c9b-43cd-8ba5-873f043bdd88') >= 0; }
var VALUE_LIST_COLUMNS = { '0': 'Value', '1': 'Presentation', '2': 'Check', '3': 'Picture', '-1': 'ValueType' };
var METADATA_MEMBER_COLUMNS = {
    'v8:StandardBeginningDate': STANDARD_BEGINNING_DATE_COLUMNS,
    'v8:StandardPeriod': STANDARD_PERIOD_COLUMNS,
    'v8:ValueListType': VALUE_LIST_COLUMNS
};
var COLLECTION_ROW_SOURCE = 'e67e2953-cebe-4d97-bb93-12b17e6384f8';
/* the columns of the table of a Gantt chart */
var GANTT_COLUMNS = { '0': 'Point', '1': 'Text' };
function isGanttChart(a) { return JSON.stringify(a.rec.slice(0, 6)).indexOf('3a6e63bf-16aa-42eb-b48c-2fff9670ad2f') >= 0; }
function isDynamicList(a) { return Array.isArray(a.rec) && JSON.stringify(a.rec.slice(0, 13)).indexOf('65abad24-838b-4987-8b35-ed9e2bd4d9c8') >= 0; }
function isValueList(a) { return JSON.stringify(a.rec.slice(0, 13)).indexOf('4772b3b4-f4a3-49c0-a1a5-8cb5961511a3') >= 0; }
/* the names the query gives its fields (КАК/AS); a field of the list the query does not name is not in its data set */
/* a query naming an object of the configuration: an external object exported without the configuration has no data set for it, every field is unchecked */
var CONFIG_TABLE = /(?:^|[^A-Za-z0-9_Ѐ-ӿ.])(?:Справочник|Документ|Документы|ЖурналДокументов|Перечисление|ПланВидовХарактеристик|ПланСчетов|ПланВидовРасчета|РегистрСведений|РегистрНакопления|РегистрБухгалтерии|РегистрРасчета|БизнесПроцесс|Задача|ПланОбмена|Константа|Catalog|Document|DocumentJournal|Enum|ChartOfCharacteristicTypes|ChartOfAccounts|ChartOfCalculationTypes|InformationRegister|AccumulationRegister|AccountingRegister|CalculationRegister|BusinessProcess|Task|ExchangePlan|Constant)\./i;
/* the query of a batch whose result the list shows: the last one; the queries before it fill temporary tables */
function lastBatchQuery(q) {
    /* the queries after it only drop temporary tables (УНИЧТОЖИТЬ): the result is the last one that selects into no table */
    var W = '(?:^|[^A-Za-z0-9_Ѐ-ӿ])', E = '(?![A-Za-z0-9_Ѐ-ӿ])';
    var sel = new RegExp(W + '(?:ВЫБРАТЬ|SELECT)' + E, 'i'), into = new RegExp(W + '(?:ПОМЕСТИТЬ|INTO)' + E, 'i');
    var parts = String(q).replace(/"[^"\n]*"/g, '""').replace(/\/\/[^\n]*/g, '').split(';').filter(function (s) { return sel.test(s); });
    if (!parts.length) return String(q);
    var res = parts.filter(function (s) { return !into.test(s); });
    return res.length ? res[res.length - 1] : parts[parts.length - 1];
}
/* the first source of the list's query is an object the configuration does not have */
var QUERY_KINDS = { 'справочник': 'Catalog', 'catalog': 'Catalog', 'документ': 'Document', 'document': 'Document', 'регистрсведений': 'InformationRegister', 'informationregister': 'InformationRegister', 'регистрнакопления': 'AccumulationRegister', 'accumulationregister': 'AccumulationRegister', 'плансчетов': 'ChartOfAccounts', 'chartofaccounts': 'ChartOfAccounts', 'планвидовхарактеристик': 'ChartOfCharacteristicTypes', 'chartofcharacteristictypes': 'ChartOfCharacteristicTypes', 'перечисление': 'Enum', 'enum': 'Enum', 'бизнеспроцесс': 'BusinessProcess', 'businessprocess': 'BusinessProcess', 'задача': 'Task', 'task': 'Task' };
function listQueryMissingObject(ctx, owner) {
    var p = listProps(owner.rec), q = p.QueryText && isStr(p.QueryText[1]) ? p.QueryText[1].s : '';
    if (!q) return false;
    var m = /(?:^|[^A-Za-z0-9_Ѐ-ӿ])(?:ИЗ|FROM)\s+([A-Za-zЀ-ӿ]+)\.([A-Za-z0-9_Ѐ-ӿ]+)/i.exec(firstUnionPart(lastBatchQuery(q)));
    var kind = m && QUERY_KINDS[m[1].toLowerCase()];
    if (kind && !ctx.opts.objectExists(kind + '.' + m[2])) return true;
    /* So does an absent object named anywhere else in it: a joined table, ЗНАЧЕНИЕ(), ССЫЛКА, ТИП() (ТОИР: a configuration
     * without enumerations, ibcmd 8.5.4). By text: queryHasMissingDependency does not parse the braces of the data composition. */
    var re = /(?:^|[^A-Za-z0-9_Ѐ-ӿ])(?:СОЕДИНЕНИЕ\s|JOIN\s|ССЫЛКА\s|REFS\s|ЗНАЧЕНИЕ\s*\(|VALUE\s*\(|ТИП\s*\(|TYPE\s*\()\s*([A-Za-zЀ-ӿ]+)\.([A-Za-z0-9_Ѐ-ӿ]+)/gi;
    for (q = lastBatchQuery(q).replace(/"(?:""|[^"])*"|\/\/[^\r\n]*/g, ' '); (m = re.exec(q));) {
        kind = QUERY_KINDS[m[1].toLowerCase()];
        if (kind && !ctx.opts.objectExists(kind + '.' + m[2])) return true;
    }
    return false;
}
/* the fields of a union are named by its first part: the query up to the first ОБЪЕДИНИТЬ outside brackets */
function firstUnionPart(q) {
    var re = /(^|[^A-Za-z0-9_Ѐ-ӿ])(?:ОБЪЕДИНИТЬ|UNION)(?![A-Za-z0-9_Ѐ-ӿ])/gi, m;
    while ((m = re.exec(q))) {
        var at = m.index + m[1].length, depth = 0;
        for (var i = 0; i < at; i++) { var c = q.charAt(i); if (c === '(') depth++; else if (c === ')') depth--; }
        if (!depth) return q.slice(0, at);
    }
    return q;
}
var QUERY_VIRTUAL_NAMES = {
    SliceLast: /^(slicelast|срезпоследних)$/i,
    Balance: /^(balance|остатки)$/i,
    Turnovers: /^(turnovers|обороты)$/i
};
function queryHasOuterRowLimit(projection) {
    var clause = /(?:^\s*|[\s)](?:union|объединить)\s+(?:(?:all|все)\s+)?)(?:select|выбрать)\s+(?:(?:allowed|разрешенные|distinct|различные)\s+)*(?:top|первые)\s+(?:\d+|&)/gi;
    var scanned = 0, depth = 0;
    while (clause.exec(projection)) {
        for (; scanned < clause.lastIndex; scanned++) {
            var char = projection.charAt(scanned);
            if (char === '(') depth++;
            else if (char === ')') depth--;
        }
        if (!depth) return true;
    }
    return false;
}
function queryListUnavailable(ctx, props, query) {
    if (!ctx.opts.refName) return false;
    var projection = lastBatchQuery(query.replace(/"(?:""|[^"])*"|\/\/[^\r\n]*/g, ' '));
    // Since compatibility 8.3.19, an outer row limit makes list fields unavailable.
    if (!(ctx.opts.compat > 0 && ctx.opts.compat < 80319) && queryHasOuterRowLimit(projection)) return true;
    if (ctx.opts.ext || !listHasMainTable(props)) return false;
    var main = ctx.opts.refName(props.MainTable[2]), category = props.MainTableCategory?.[1];
    var mainKind = /^(Catalog|Document|DocumentJournal|InformationRegister|AccumulationRegister)\.[^.]+$/.exec(main || '')?.[1];
    if (!mainKind) return false;
    var virtual = QUERY_VIRTUAL_NAMES[VIRTUAL_TABLES[mainKind]?.[category]];
    if (category !== '1' && !virtual) return false;
    main = main.toLowerCase();
    var tokens = projection.match(/[\p{L}_][\p{L}\p{N}_]*|[^\s]/gu) || [];
    if (!/^(?:select|выбрать)$/i.test(tokens[0] || '')) return false;
    var depth = 0, from = false, source = false, found = false, union = false;
    for (var i = 0; i < tokens.length; i++) {
        var token = tokens[i].toLowerCase();
        if (source) {
            source = false;
            var kind = QUERY_TABLE_NAMES.get(token);
            if (kind && tokens[i + 1] === '.' && kind.toLowerCase() + '.' + tokens[i + 2]?.toLowerCase() === main) {
                if (!virtual && tokens[i + 3] !== '.') found = true;
                if (virtual && tokens[i + 3] === '.' && virtual.test(tokens[i + 4] || '') && tokens[i + 5] !== '.') found = true;
            }
        }
        // DCS can wrap a JOIN in braces without introducing a nested SELECT.
        if (token === '(') depth++;
        else if (token === ')') depth--;
        else if (!depth && tokens[i - 1] !== '.' && tokens[i - 1] !== '&' && tokens[i + 1] !== '.') {
            if (token === 'union' || token === 'объединить') {
                if (!found) return true;
                union = true;
                from = found = false;
            }
            if (union && /^(order|упорядочить)$/.test(token)) return true;
            if (token === 'from' || token === 'из') from = source = true;
            else if (from && /^(where|где|group|сгруппировать|having|имеющие|order|упорядочить|totals|итоги)$/.test(token)) from = false;
            else if (from && (token === 'join' || token === 'соединение' || token === ',')) source = true;
        }
    }
    return !found;
}
/* words that end an expression or join operands: never an alias, nor an operand an alias follows */
var IMPLICIT_NOT_ALIAS = /^(?:КОНЕЦ|END|NULL|ИСТИНА|ЛОЖЬ|TRUE|FALSE|НЕОПРЕДЕЛЕНО|UNDEFINED|ВОЗР|УБЫВ|ASC|DESC|ИЕРАРХИЯ|HIERARCHY)$/i;
var IMPLICIT_NOT_OPERAND = /^(?:НЕ|NOT|И|AND|ИЛИ|OR|В|IN|ЕСТЬ|IS|ССЫЛКА|REFS|ПОДОБНО|LIKE|МЕЖДУ|BETWEEN|ВЫБОР|CASE|КОГДА|WHEN|ТОГДА|THEN|ИНАЧЕ|ELSE|РАЗЛИЧНЫЕ|DISTINCT|РАЗРЕШЕННЫЕ|ALLOWED|ПЕРВЫЕ|TOP|ВЫБРАТЬ|SELECT|ESCAPE|СПЕЦСИМВОЛ)$/i;
function wildcardDerivedQuery(q) {
    var head = /^\s*(?:ВЫБРАТЬ|SELECT)\s+(?:(?:РАЗРЕШЕННЫЕ|ALLOWED|РАЗЛИЧНЫЕ|DISTINCT|ПЕРВЫЕ\s+\d+|TOP\s+\d+)\s+)*(?:([A-Za-z_Ѐ-ӿ][A-Za-z0-9_Ѐ-ӿ]*)\s*\.\s*)?\*\s*(?:ИЗ|FROM)\s*\(/i.exec(q);
    if (!head) return null;
    var start = head[0].length, depth = 1;
    for (var at = start; at < q.length; at++) {
        if (q[at] === '(') depth++;
        else if (q[at] === ')' && --depth === 0) {
            var tail = q.slice(at + 1);
            var source = /^\s*(?:(?:КАК|AS)\s+([A-Za-z_Ѐ-ӿ][A-Za-z0-9_Ѐ-ӿ]*)\s*)?(?=$|(?:ГДЕ|WHERE|УПОРЯДОЧИТЬ|ORDER)(?![A-Za-z0-9_Ѐ-ӿ]))/i.exec(tail);
            if (!source || head[1] && head[1].toLowerCase() !== source[1]?.toLowerCase()) return null;
            if (/\{\s*(?:ВЫБРАТЬ|SELECT)(?![A-Za-z0-9_Ѐ-ӿ])/i.test(tail)) return null;
            return q.slice(start, at);
        }
    }
    return null;
}
function queryFields(q, paths, aliases, literals) {
    q = firstUnionPart(lastBatchQuery(q));
    // For a wildcard over a single derived table, the inner query owns the projection.
    var derived;
    while ((derived = wildcardDerivedQuery(q)) !== null) q = firstUnionPart(derived);
    var out = {};
    /* the items of each select list, split at the commas outside brackets: an item is named by its alias (… КАК Имя at its end),
     * else by the last part of its path; a table's alias after ИЗ names no field, nor a type of ВЫРАЗИТЬ(… КАК СТРОКА(9)) */
    var CY = String.fromCharCode(0x400) + '-' + String.fromCharCode(0x4ff), NM = '[A-Za-z_' + CY + '][A-Za-z0-9_' + CY + ']*';
    var last = new RegExp('(?:^|\\.|&)\\s*(' + NM + ')\\s*$'), alias = new RegExp('(?:^|[\\s)])(?:КАК|AS)\\s+(' + NM + ')\\s*$', 'i');
    var nestedTable = new RegExp('^' + NM + '\\s*\\.\\s*(' + NM + ')\\s*\\.\\s*\\([\\s\\S]*\\)\\s*$');
    var list = function (s) {
        s = s.split(/(?:^|[^A-Za-z0-9_Ѐ-ӿ])(?:ПОМЕСТИТЬ|INTO)(?![A-Za-z0-9_Ѐ-ӿ])/i)[0];
        var depth = 0, item = '', items = [];
        for (var ci = 0; ci < s.length; ci++) { var ch = s[ci]; if (ch === '(') depth++; else if (ch === ')') depth--; if (ch === ',' && !depth) { items.push(item); item = ''; } else item += ch; }
        items.push(item);
        items.forEach(function (it) {
            var t = it.replace(/^\s*(?:РАЗРЕШЕННЫЕ|ALLOWED|РАЗЛИЧНЫЕ|DISTINCT|ПЕРВЫЕ\s+\d+|TOP\s+\d+|\s)+/i, ''), am = alias.exec(t);
            if (paths) {
                var source = new RegExp('^\\s*(' + NM + ')\\s*\\.\\s*(' + NM + ')\\s*$').exec(am ? t.slice(0, am.index) : t);
                if (source) paths[am ? am[1] : source[2]] = source.slice(1);
            }
            // An Undefined or NULL item has no members to follow.
            if (am && literals && /^\s*(?:НЕОПРЕДЕЛЕНО|UNDEFINED|NULL)\s*$/i.test(t.slice(0, am.index))) literals.add(am[1]);
            if (am) { out[am[1]] = true; if (aliases) aliases.add(am[1]); return; }
            // A projection of selected columns from a tabular section exposes the section by its name.
            var nested = nestedTable.exec(t);
            if (nested) { out[nested[1]] = true; return; }
            if (/(?:^|[\s)])(?:КАК|AS)\s/i.test(t)) return;
            /* an alias without КАК (БСП ШаблоныСообщений: `0 ЕстьФайлы`): a name after an operand, not an operator or a literal word */
            var im = new RegExp('([^\\s]+)\\s+(' + NM + ')\\s*$').exec(t);
            if (im && !IMPLICIT_NOT_ALIAS.test(im[2]) && !IMPLICIT_NOT_OPERAND.test(im[1]) && new RegExp('[)\\d"A-Za-z0-9_' + CY + ']$').test(im[1])) { out[im[2]] = true; if (aliases) aliases.add(im[2]); return; }
            var lm = last.exec(t); if (lm) out[lm[1]] = true;
            /* a path through a reference without an alias is named by its parts after the table's alias joined (Таблица.НоменклатураДел.Индекс
             * → НоменклатураДелИндекс, ДО 8.5) */
            var pm = new RegExp('^\\s*' + NM + '((?:\\.' + NM + '){2,})\\s*$').exec(t);
            if (pm) {
                var parts = pm[1].slice(1).split('.');
                out[parts.join('')] = true;
                /* The list field table can use the English name of a standard terminal member. */
                var lastPart = parts[parts.length - 1];
                if (Object.hasOwn(STD_FIELD_NAMES, lastPart)) out[parts.slice(0, -1).join('') + STD_FIELD_NAMES[lastPart]] = true;
            }
        });
    };
    /* a word inside a string is no keyword; the fields a data composition may add ({ВЫБРАТЬ …}) are a list of their own */
    q = q.replace(/"[^"]*"/g, '""').replace(/\{\s*(?:ВЫБРАТЬ|SELECT)([^{}]*)\}/gi, function (all, l) { list(l); return ' '; }).replace(/\{[^{}]*\}/g, ' ');
    var kw = new RegExp('(^|[^A-Za-z0-9_' + CY + '])(ВЫБРАТЬ|SELECT|ИЗ|FROM)(?![A-Za-z0-9_' + CY + '])', 'gi'), k, selects = [];
    while ((k = kw.exec(q))) {
        var word = k[2].toUpperCase(), at = k.index + k[1].length;
        if (word === 'ВЫБРАТЬ' || word === 'SELECT') { selects.push(at + k[2].length); continue; }
        if (!selects.length) continue;
        /* a query nested in the select list closes first; the outer list holds it in brackets */
        var from = selects.pop();
        if (selects.length) continue;
        list(q.slice(from, at));
    }
    /* a select without ИЗ: its list runs to the next clause */
    if (selects.length) list(q.slice(selects[0]).split(/(?:^|[^A-Za-z0-9_Ѐ-ӿ])(?:ПОМЕСТИТЬ|INTO|ГДЕ|WHERE|СГРУППИРОВАТЬ|GROUP|УПОРЯДОЧИТЬ|ORDER|ИТОГИ|TOTALS)(?![A-Za-z0-9_Ѐ-ӿ])/i)[0]);
    return out;
}
var QUERY_TABLE_KINDS = { 'Справочник': 'Catalog', 'Документ': 'Document', 'ЖурналДокументов': 'DocumentJournal', 'ПланВидовХарактеристик': 'ChartOfCharacteristicTypes', 'ПланСчетов': 'ChartOfAccounts', 'ПланВидовРасчета': 'ChartOfCalculationTypes', 'РегистрСведений': 'InformationRegister', 'РегистрНакопления': 'AccumulationRegister', 'РегистрБухгалтерии': 'AccountingRegister', 'РегистрРасчета': 'CalculationRegister', 'Перечисление': 'Enum', 'БизнесПроцесс': 'BusinessProcess', 'Задача': 'Task', 'ПланОбмена': 'ExchangePlan' };
var QUERY_TABLE_NAMES = new Map();
Object.entries(QUERY_TABLE_KINDS).forEach(function (entry) {
    QUERY_TABLE_NAMES.set(entry[0].toLowerCase(), entry[1]);
    QUERY_TABLE_NAMES.set(entry[1].toLowerCase(), entry[1]);
});
function queryHasMissingDependency(ctx, query) {
    var core = QUERY_BUILDER || root.BslQueryBuilderCore, batch;
    if (!core?.parseSdbl || (!ctx.opts.objectExists && !ctx.opts.enumValueExists)) return false;
    try { batch = core.parseSdbl(query); }
    catch (error) { return false; }
    function missingObject(parts) {
        var kind = parts?.length >= 2 && QUERY_TABLE_NAMES.get(parts[0].toLowerCase());
        return !!(kind && ctx.opts.objectExists && !ctx.opts.objectExists(kind + '.' + parts[1]));
    }
    function missing(node) {
        if (!node || typeof node !== 'object') return false;
        if (node.type === 'Table' && missingObject(node.name.split('.'))) return true;
        if (node.type === 'BinaryOp' && /^(?:ссылка|refs)$/i.test(node.operator) && missingObject(node.right?.parts)) return true;
        if (node.type === 'FunctionCall') {
            var operand = /^(?:выразить|cast)$/i.test(node.name) ? node.args?.[1] :
                /^(?:тип|type|значение|value)$/i.test(node.name) ? node.args?.[0] : null;
            if (operand?.type === 'CompoundIdentifier' && missingObject(operand.parts)) return true;
        }
        if (node.type === 'FunctionCall' && /^(?:значение|value)$/i.test(node.name)) {
            var value = node.args?.[0];
            if (value?.type === 'CompoundIdentifier' && value.parts.length === 3) {
                var [type, object, member] = value.parts, kind = QUERY_TABLE_NAMES.get(type.toLowerCase());
                if (kind && !/^(?:ПустаяСсылка|EmptyRef)$/i.test(member)) {
                    if (kind === 'Enum' && ctx.opts.enumValueExists && !ctx.opts.enumValueExists(object, member)) return true;
                    if (ctx.opts.predefinedValueExists?.(kind, object, member) === false) return true;
                }
            }
        }
        return Object.values(node).some(missing);
    }
    return missing(batch);
}
function directListQueryFields(query) {
    var core = QUERY_BUILDER || root.BslQueryBuilderCore, parsed;
    var fieldsByTable = new Map();
    if (!core?.parseSdbl) return fieldsByTable;
    try { parsed = core.parseSdbl(query); }
    catch (error) { return fieldsByTable; }
    if (parsed.queries?.length !== 1 || parsed.queries[0].type !== 'Select') return fieldsByTable;
    var select = parsed.queries[0];
    var sources = (select.from || []).flatMap(function (source) {
        return [source].concat(source.joins || []);
    });
    var aliases = new Map();
    sources.forEach(function (entry) {
        var source = entry.source, parts = source?.type === 'Table' && source.name.split('.');
        var alias = (entry.alias || (parts && parts.at(-1)) || '').toLowerCase();
        var kind = parts?.length >= 2 && QUERY_TABLE_NAMES.get(parts[0].toLowerCase());
        var slice = kind === 'InformationRegister' && parts.length === 3 && /^(?:SliceFirst|SliceLast|СрезПервых|СрезПоследних)$/i.test(parts[2]);
        var full = kind && (parts.length === 2 || slice) && (kind + '.' + parts.slice(1).join('.')).toLowerCase();
        aliases.set(alias, aliases.has(alias) ? null : full);
        if (slice && !fieldsByTable.has(full)) fieldsByTable.set(full, new Set());
    });
    function addField(expr) {
        var parts = expr?.type === 'CompoundIdentifier' && expr.parts;
        if (parts?.length !== 2 || parts[1] === '*') return;
        var table = aliases.get(parts[0].toLowerCase());
        if (!table) return;
        if (!fieldsByTable.has(table)) fieldsByTable.set(table, new Set());
        fieldsByTable.get(table).add(parts[1]);
    }
    function addExpressionFields(expr) {
        if (expr?.type === 'BinaryOp') {
            addExpressionFields(expr.left);
            if (!/^(?:ссылка|refs)$/i.test(expr.operator)) addExpressionFields(expr.right);
        } else if (expr?.type === 'UnaryOp') {
            addExpressionFields(expr.operand);
        } else if (expr?.type === 'Aggregate') {
            addExpressionFields(expr.expression);
        } else if (expr?.type === 'FunctionCall') {
            if (/^(?:значение|value|тип|type)$/i.test(expr.name)) return;
            var args = /^(?:выразить|cast)$/i.test(expr.name) ? expr.args.slice(0, 1) : expr.args;
            args.forEach(addExpressionFields);
        } else {
            // A subquery can have a different table behind the same alias.
            addField(expr);
        }
    }
    (select.fields || []).forEach(function (field) { addExpressionFields(field.expression); });
    sources.forEach(function (entry) { addExpressionFields(entry.on); });
    addExpressionFields(select.where);
    (select.groupBy || []).forEach(addExpressionFields);
    addExpressionFields(select.having);
    (select.orderBy || []).forEach(function (entry) { addExpressionFields(entry.expression); });
    return fieldsByTable;
}

function queryHasUnavailableTableOrField(ctx, query) {
    var core = QUERY_BUILDER || root.BslQueryBuilderCore;
    if (!core?.checkQuery) return false;
    var unavailableTable = false;
    var result = core.checkQuery(query, {
        resolveTable: function (table) {
            var dot = table.indexOf('.');
            var sourceClass = table.slice(0, dot);
            var kind = dot > 0 && QUERY_TABLE_NAMES.get(sourceClass.toLowerCase());
            var schema = kind ? ctx.opts.queryTableFields(kind + table.slice(dot), core.queryStandardFieldNames(kind), sourceClass) : null;
            if (schema?.unavailable) {
                unavailableTable = true;
                return null;
            }
            return schema;
        }
    }, { whole: true, fieldsOnly: true });
    return unavailableTable || result.problems.length > 0;
}
var QUERY_STANDARD_FIELD = /^(?:Ссылка|Ref|ПометкаУдаления|Проведен|Дата|Номер|Наименование(?:Язык\d)?|Код|Предопределенный|ИмяПредопределенныхДанных|Родитель|Владелец|ЭтоГруппа|Период|Регистратор|НомерСтроки|Активность|ВидДвижения|Представление|МоментВремени|ТипЗначения|Стартован|Завершен|ВедущаяЗадача|ТочкаМаршрута|БизнесПроцесс|Выполнена|Счет|Вид|Порядок|Тип|ВерсияДанных|Забалансовый)$/i;
var STANDARD_NESTED_TABLES = /^(?:ВидыСубконто|ExtDimensionTypes|БазовыеВидыРасчета|BaseCalculationTypes|ВедущиеВидыРасчета|LeadingCalculationTypes|ВытесняющиеВидыРасчета|DisplacingCalculationTypes)$/i;
var QUERY_STRINGS_AND_COMMENTS = /"(?:""|[^"])*"|\/\/[^\r\n]*/g;
function queryHasIncompatibleReference(ctx, query) {
    if (!/(?:ССЫЛКА|REFS)\s+[^\s.]+\./i.test(query)) return false;
    var q = query.replace(QUERY_STRINGS_AND_COMMENTS, ' ');
    var identifier = '[\\p{L}_][\\p{L}\\p{N}_]*';
    var boundary = '(?:^|[^\\p{L}\\p{N}_.&])';
    var aliases = new Map();
    var sources = new RegExp(boundary + '(?:ИЗ|FROM|СОЕДИНЕНИЕ|JOIN)\\s+(' + identifier +
        '(?:\\.' + identifier + ')*)\\s+(?:(?:КАК|AS)\\s+)?(' + identifier + ')', 'giu');
    for (var source of q.matchAll(sources)) {
        var parts = source[1].split('.'), kind = QUERY_TABLE_NAMES.get(parts[0].toLowerCase());
        var table = kind && parts.length === 2 ? kind + '.' + parts[1].toLowerCase() : null;
        var alias = source[2].toLowerCase();
        aliases.set(alias, aliases.has(alias) && aliases.get(alias) !== table ? null : table);
    }
    // A nested source can shadow an alias from another part of the query.
    var derived = new RegExp('\\)\\s+(?:(?:КАК|AS)\\s+)?(' + identifier + ')', 'giu');
    for (var source of q.matchAll(derived)) aliases.set(source[1].toLowerCase(), null);
    var predicate = new RegExp(boundary + '(' + identifier + ')\\.(' + identifier +
        ')\\s+(?:ССЫЛКА|REFS)\\s+(' + identifier + ')\\.(' + identifier + ')(?![\\p{L}\\p{N}_.])', 'giu');
    for (var match of q.matchAll(predicate)) {
        var table = aliases.get(match[1].toLowerCase()), kind = QUERY_TABLE_NAMES.get(match[3].toLowerCase());
        if (!table || !kind) continue;
        var targets = ctx.opts.queryReferenceTargets(table, match[2]);
        var wanted = kind.toLowerCase() + '.' + match[4].toLowerCase();
        if (targets?.length && !targets.includes(wanted)) return true;
    }
    return false;
}
function queryBroken(ctx, query) {
    var CY = 'Ѐ-ӿ', NAME = '[A-Za-z_' + CY + '][A-Za-z0-9_' + CY + ']*', aliases = {}, m;
    // A quoted table name is data, and a URL inside a string does not start a comment.
    var q = query.replace(QUERY_STRINGS_AND_COMMENTS, ' ');
    var kinds = Object.keys(QUERY_TABLE_KINDS), byName = {};
    kinds.forEach(function (k) { byName[k.toLowerCase()] = QUERY_TABLE_KINDS[k]; byName[QUERY_TABLE_KINDS[k].toLowerCase()] = QUERY_TABLE_KINDS[k]; });
    /* any table of the configuration the extension does not have, wherever the query names it */
    var table = new RegExp('(?:^|[^A-Za-z0-9_' + CY + '.])(' + Object.keys(byName).join('|') + ')\\.(' + NAME + ')((?:\\.' + NAME + ')*)(\\s+(?:КАК|AS)\\s+(' + NAME + '))?', 'gi');
    while ((m = table.exec(q))) {
        var full = byName[m[1].toLowerCase()] + '.' + m[2];
        if (!ctx.opts.tableMembers(full)) return true;
        /* a standard nested table of a borrowed chart (пр: ПланСчетов.Хозрасчетный.ВидыСубконто); a register's virtual table is no member */
        if (m[3] && STANDARD_NESTED_TABLES.test(m[3].slice(1).split('.')[0])) return true;
        if (!m[3] && m[5]) (aliases[m[5].toLowerCase()] ||= []).push(full);
    }
    /* a value of an enumeration the extension does not borrow (Клиента: ЗНАЧЕНИЕ(Перечисление.ФормыОплаты.БезНаличная)) */
    var ev = new RegExp('(?:ЗНАЧЕНИЕ|VALUE)\\s*\\(\\s*(?:Перечисление|Enum)\\.(' + NAME + ')\\.(' + NAME + ')\\s*\\)', 'gi');
    while (ctx.opts.enumValueExists && (m = ev.exec(q))) if (!/^(?:ПустаяСсылка|EmptyRef)$/i.test(m[2]) && !ctx.opts.enumValueExists(m[1], m[2])) return true;
    var use = new RegExp('(?:^|[^A-Za-z0-9_' + CY + '.&])(' + NAME + ')\\.(' + NAME + ')(\\.' + NAME + ')?', 'g');
    while ((m = use.exec(q))) {
        var tables = aliases[m[1].toLowerCase()], field = m[2];
        if (!tables || QUERY_STANDARD_FIELD.test(field)) continue;
        if (!tables.some(function (t) { return ctx.opts.tableMembers(t)[field.toLowerCase()]; })) return true;
        /* a step past a member without a type here: a journal's column whose documents the extension does not borrow
         * (РасширениеКонфигурации: КадровыеДокументы.Организация.ГоловнаяОрганизация) */
        if (m[3] && ctx.opts.memberUntyped && tables.every(function (t) { return ctx.opts.memberUntyped(t, field); })) return true;
    }
    return false;
}
/* a path to a member the object does not have (removed from it, or of a base object an extension does not borrow): the export writes the cells as they are,
 * the form attribute's id and each member as kind:uuid, joined by "/" ({3,{1},{0,a},{0,b}} → 1/0:a/0:b) */
function rawDataPath(ctx, v, numericSteps, preserveUnresolved) {
    /* a form attribute removed: its id alone */
    /* a form attribute removed, or one of the parent a borrowed form refers to (ПродажаКлючей without its configuration): its id alone */
    if ((ctx.opts.plain || (adoptedForm || inBaseForm) && !(ctx.baseAttrs || {})[String(v && v[1] && v[1][0])]) && Array.isArray(v) && v[0] === '1' && Array.isArray(v[1]) && v[1].length === 1 && /^\d+$/.test(String(v[1][0])) && !ctx.attrs[String(v[1][0])]) return String(v[1][0]);
    /* a borrowed form: a path whose first step is a pair (an item of the parent's form and its class) as its cells (конфигурация Б: 56:02023637…/0:5f3c…) */
    if ((adoptedForm || inBaseForm) && Array.isArray(v) && +v[0] > 1 && Array.isArray(v[1]) && v[1].length === 2 && /^\d+$/.test(String(v[1][0])) && UUID.test(String(v[1][1]))) {
        var cells = [v[1][0] + ':' + v[1][1]];
        for (var j = 2; j <= +v[0]; j++) {
            if (Array.isArray(v[j]) && v[j].length === 2 && UUID.test(String(v[j][1]))) cells.push(v[j][0] + ':' + v[j][1]);
            else if (Array.isArray(v[j]) && v[j].length === 1 && /^-?\d+$/.test(String(v[j][0]))) cells.push(String(v[j][0]));
            else return null;
        }
        return cells.join('/');
    }
    if (!Array.isArray(v) || !(+v[0] > 1) || !Array.isArray(v[1]) || v[1].length !== 1) return null;
    /* an external object in a base without its configuration: Designer drops a path through a type it cannot resolve
     * (Обработка_АвансовыеОтчеты_ДетализацияКомандировок: Объект.<ref attribute>.<its field>) */
    if (ctx.opts.unresolvedType != null) return null;
    /* ibcmd writes such a path as its cells, numbers included: a column of a list by a reference type (3/1/-4: its DeletionMark) */
    if (ctx.opts.plain) numericSteps = true;
    /* so does it in a borrowed form whose attribute belongs to the parent (ПродажаКлючей without its configuration: 1/-5, 1/-8) */
    if (adoptedForm || inBaseForm) numericSteps = true;
    /* an attribute of a borrowed form that the extension does not hold (the parent's object): all steps by ids (конфигурация Б) */
    var unknown = !(ctx.attrs[String(v[1][0])] || (ctx.baseAttrs || {})[String(v[1][0])]);
    if (unknown && !(adoptedForm || inBaseForm)) return null;
    /* the standard picture of a known attribute's rows is named (конфигурация В: НоменклатураЦеныТаблица.DefaultPicture) */
    var known = ctx.attrs[String(v[1][0])] || (ctx.baseAttrs || {})[String(v[1][0])];
    /* a list's picture keeps its tilde (РасширениеКонфигурации: ФормаВыбораТС, a manual query without a main table) */
    if (known && known.name && v[0] === '2' && Array.isArray(v[2]) && v[2].length === 1 && v[2][0] === '10000000') return (known.fields && listTilde(ctx, known, 'DefaultPicture') ? '~' : '') + known.name + '.DefaultPicture';
    var out = [String(v[1][0])];
    for (var i = 2; i <= +v[0]; i++) {
        /* a standard member by its code ({-2} the line number) */
        /* with its configuration a member's positive number is one the object no longer has: Designer drops the path (Бух3: a list's 1/19, 1/10) */
        if (!preserveUnresolved && ctx.opts.tableMembers && !(adoptedForm || inBaseForm) && Array.isArray(v[i]) && v[i].length === 1 && /^[1-9]\d*$/.test(String(v[i][0]))) return null;
        if (Array.isArray(v[i]) && v[i].length === 1 &&
            (numericSteps ? /^-?\d+$/.test(v[i][0]) : (i > 2 || unknown) && /^-\d+$/.test(v[i][0]))) {
            out.push(String(v[i][0]));
            continue;
        }
        if (!Array.isArray(v[i]) || v[i].length !== 2 || !/^[0-9a-f]{8}-/.test(String(v[i][1]))) return null;
        out.push(v[i][0] + ':' + v[i][1]);
    }
    return out.join('/');
}
/* a field of a dynamic list is written with a tilde where the list cannot check it: a manual query whose data set lacks the field, or any field of a list by a table without the configuration (an external object) */
/* a settings part of a list saved as a root without content */
function emptySettingsPart(v) {
    var x = v[2];
    if (!x || x.b64 === undefined) return false;
    try { var bytes = b64bytes(x.b64); return /^[^<]*<\?xml[^>]*\?>\s*<[A-Za-z]+\b[^<>]*\/>\s*$/.test(typeof TextDecoder === 'function' ? new TextDecoder('utf-8').decode(bytes) : Buffer.from(bytes).toString('utf8')); } catch (e) { return false; }
}
function listHasMainTable(p) {
    var mt = p.MainTable;
    return Array.isArray(mt) && mt.length >= 3 && String(mt[2]) !== '00000000-0000-0000-0000-000000000000';
}
var LIST_MEMBER_KINDS = /^(?:Catalog|Document|DocumentJournal|ExchangePlan|InformationRegister|AccumulationRegister|BusinessProcess|Task|ChartOfCharacteristicTypes)\./;
var LIST_STD_KINDS = /^(?:Catalog|Document|InformationRegister|AccumulationRegister|ChartOfCharacteristicTypes)\./;
/* the query selects <table>.<field> КАК <other> and nowhere under the field's own name */
function fieldAliasedAway(q, field) {
    var esc = field.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!new RegExp('\\.' + esc + '\\s+(?:КАК|AS)\\s+(?!' + esc + '(?![A-Za-z0-9_Ѐ-ӿ]))', 'i').test(q)) return false;
    return !queryFields(q)[field];
}
function listTableHasField(ctx, table, field) {
    var standard = STD_FIELD_NAMES[field];
    return ctx.opts.tableHasField(table, field) || !!standard && ctx.opts.tableHasField(table, standard);
}
/* The localized description and the reference must come from the same catalog. */
function querySelectsCatalogDescription(query) {
    var paths = {};
    query = firstUnionPart(lastBatchQuery(query.replace(/"(?:""|[^"])*"|\/\/[^\r\n]*/g, '')));
    queryFields(query, paths);
    var description = paths['Наименование'], reference = paths['Ссылка'];
    if (!description || !reference || description[0].toLowerCase() !== reference[0].toLowerCase() ||
        !/^(?:Наименование|Description)$/i.test(description[1]) || !/^(?:Ссылка|Ref)$/i.test(reference[1])) return false;
    var sources = query.matchAll(/(?:ИЗ|FROM|СОЕДИНЕНИЕ|JOIN)\s+(?:Справочник|Catalog)\.[\wЀ-ӿ]+\s+(?:(?:КАК|AS)\s+)?([\wЀ-ӿ]+)/gi);
    for (var source of sources) if (source[1].toLowerCase() === description[0].toLowerCase()) return true;
    return false;
}
/* A dynamically read list can take its line number from a joined tabular section. */
function querySelectsLineNumber(ctx, query) {
    query = firstUnionPart(lastBatchQuery(query));
    var paths = {};
    queryFields(query, paths);
    var path = paths.LineNumber || paths['НомерСтроки'];
    if (!path || !/^(?:LineNumber|НомерСтроки)$/i.test(path[1])) return false;
    var name = '[A-Za-z_Ѐ-ӿ][A-Za-z0-9_Ѐ-ӿ]*';
    var source = new RegExp('(?:ИЗ|FROM|СОЕДИНЕНИЕ|JOIN)\\s+(' + name + ')\\.(' + name + ')\\.(' + name + ')\\s+(?:(?:КАК|AS)\\s+)?(' + name + ')(?![A-Za-z0-9_Ѐ-ӿ])', 'gi'), match;
    while ((match = source.exec(query))) {
        var kind = QUERY_KINDS[match[1].toLowerCase()];
        if (kind && match[4].toLowerCase() === path[0].toLowerCase() &&
            ctx.opts.tableHasSection(kind + '.' + match[2], match[3])) return true;
    }
    return false;
}
function listFolderField(ctx, owner, field) {
    if (field !== 'IsFolder' && field !== 'ЭтоГруппа') return null;
    if (!owner?.manual || ctx.opts.ext || !ctx.opts.refName || !ctx.opts.tableHasField) return null;
    if (owner.implicitFolderField === undefined) {
        var props = listProps(owner.rec), query = props.QueryText?.[1]?.s || '';
        var table = listHasMainTable(props) && String(props.MainTable[2]);
        var projection = firstUnionPart(lastBatchQuery(query)), selected = queryFields(projection);
        owner.implicitFolderField = !!(table && /^Catalog\./.test(ctx.opts.refName(table) || '') &&
            ctx.opts.tableHasField(table, 'IsFolder') && query && !selected.IsFolder && !selected['ЭтоГруппа'] &&
            !(owner.availFields && owner.avail['ЭтоГруппа']) &&
            !fieldAliasedAway(projection, 'ЭтоГруппа') && !fieldAliasedAway(projection, 'IsFolder') &&
            !(ctx.opts.tableMembers && queryBroken(ctx, query)));
    }
    if (!owner.implicitFolderField) return null;
    // A separately stored English field owns the implicit catalog column.
    if (field === 'ЭтоГруппа' && owner.fields.$firstId?.has('IsFolder')) return '';
    return 'IsFolder';
}
function listImplicitCatalogField(ctx, owner, field) {
    var folder = listFolderField(ctx, owner, field);
    if (folder !== null) return folder;
    if (!owner?.manual || !owner.mainTable || owner.availFields || owner.brokenQuery || ctx.opts.ext ||
        !ctx.opts.refName || !ctx.opts.tableHasField || !/^(Ссылка|ПометкаУдаления)$/.test(field)) return null;
    var props = listProps(owner.rec), id = props.MainTable[2], query = props.QueryText?.[1]?.s;
    var table = ctx.opts.refName(id), standard = STD_FIELD_NAMES[field];
    if (!query || props.MainTableCategory?.[1] !== '1' || !/^Catalog\./.test(table || '') ||
        !ctx.opts.tableHasField(id, standard) || owner.avail?.[field] || owner.avail?.[standard]) return null;
    // An unprojected header field of a list over its own catalog uses the standard name.
    var clean = query.replace(/"(?:""|[^"])*"|\/\/[^\r\n]*/g, ' ');
    var source = /\s(?:ИЗ|FROM)\s+(?:Справочник|Catalog)\.([\p{L}\p{N}_]+)(?:\s+(?:КАК|AS)\s+[\p{L}\p{N}_]+)?\s*$/iu.exec(clean);
    if (!source || ('Catalog.' + source[1]).toLowerCase() !== table.toLowerCase() ||
        /(?:СОЕДИНЕНИЕ|JOIN|ОБЪЕДИНИТЬ|UNION)\s|\.\s*\*/i.test(clean) ||
        fieldAliasedAway(clean, field) || fieldAliasedAway(clean, standard)) return null;
    return standard;
}
function mainTableSelectAll(owner, query, table) {
    if (!table || !query.includes('*')) return false;
    if (owner.mainTableWildcard !== undefined) return owner.mainTableWildcard;
    // The wildcard may appear alongside expressions or belong to a joined table.
    var core = QUERY_BUILDER || root.BslQueryBuilderCore, select;
    try { select = core?.parseSdbl(query).queries.at(-1); }
    catch (error) { return owner.mainTableWildcard = null; }
    if (!select || select.type !== 'Select') return owner.mainTableWildcard = null;
    var all = false, qualified = new Set();
    select.fields?.forEach(function (field) {
        var expr = field.expression;
        if (expr.type === 'Identifier' && expr.name === '*') all = true;
        else if (expr.type === 'CompoundIdentifier' && expr.parts.length === 2 && expr.parts[1] === '*')
            qualified.add(expr.parts[0].toLowerCase());
    });
    var sources = (select.from || []).flatMap(function (entry) { return [entry].concat(entry.joins || []); });
    var uncertain = false;
    for (var entry of sources) {
        var name = entry.source?.name, parts = name?.split('.') || [];
        var alias = (entry.alias || parts.at(-1) || '').toLowerCase();
        if (!all && !qualified.has(alias)) continue;
        if (entry.source?.type !== 'Table') { uncertain = true; continue; }
        var kind = QUERY_TABLE_NAMES.get(parts[0]?.toLowerCase());
        if (kind && parts.length === 2 && (kind + '.' + parts[1]).toLowerCase() === table.toLowerCase())
            return owner.mainTableWildcard = true;
    }
    return owner.mainTableWildcard = uncertain ? null : false;
}
function listFilterSources(select, soleSource) {
    var filters = new Map();
    for (var extension of select.extensions || []) {
        var clause = /^\{\s*(?:ГДЕ|WHERE)\s+([^{}]*)\}$/iu.exec(extension.raw);
        if (!clause) continue;
        for (var item of clause[1].split(',')) {
            var path = /^\s*([\p{L}_][\p{L}\p{N}_]*)(?:\s*\.\s*([\p{L}_][\p{L}\p{N}_]*))?(?:\s*\.\s*\*)?\s*$/u.exec(item);
            if (!path) continue;
            var alias = path[2] ? path[1].toLowerCase() : soleSource;
            if (!alias) continue;
            var member = (path[2] || path[1]).toLowerCase();
            var sources = filters.get(member);
            if (!sources) filters.set(member, sources = new Set());
            sources.add(alias);
        }
    }
    return filters;
}
function renamedStandardListField(ctx, owner, field) {
    if (ctx.opts.ext || !ctx.opts.refName || !owner.manual || !owner.mainTable || owner.availFields ||
        !STD_FIELD_ENGLISH[field] || owner.avail?.[field]) return false;
    if (!owner.renamedStandardFields) {
        var props = listProps(owner.rec), table = ctx.opts.refName(props.MainTable?.[2]) || '';
        var projection = firstUnionPart(lastBatchQuery(props.QueryText?.[1]?.s || ''));
        var renamed = owner.renamedStandardFields = new Map();
        if (!/^(Catalog|Document)\./.test(table) || mainTableSelectAll(owner, projection, table) !== false) return false;
        var select = legacyListQuerySelect(owner, projection);
        if (!select) return false;
        var cache = { projection: projection }, selected = new Set();
        var source = select.from?.length === 1 && select.from[0];
        var soleAlias = source?.source?.type === 'Table' && !source.joins?.length &&
            (source.alias || source.source.name.split('.').at(-1)).toLowerCase();
        var soleTable = soleAlias && listProjectionTable(owner, cache, soleAlias)?.toLowerCase() === table.toLowerCase();
        var filterSources = listFilterSources(select, soleTable && soleAlias);
        select.fields.forEach(function (item) {
            var expression = item.expression, path = expression?.type === 'CompoundIdentifier' && expression.parts;
            if (item.alias) selected.add(item.alias);
            var member, sourceAlias;
            if (path?.length === 2 && listProjectionTable(owner, cache, path[0])?.toLowerCase() === table.toLowerCase()) {
                member = path[1];
                sourceAlias = path[0].toLowerCase();
            } else if (soleTable && expression?.type === 'Identifier') {
                // An unqualified projection can only name a member of this table.
                member = expression.name;
                sourceAlias = soleAlias;
            }
            var standard = STD_FIELD_NAMES[member] || member;
            if (!STD_FIELD_ENGLISH[standard]) return;
            var localized = STD_FIELD_RUSSIAN[standard];
            var filters = item.alias === localized &&
                (filterSources.get(member.toLowerCase()) || filterSources.get(localized.toLowerCase()));
            // A composition filter binds the standard name to its source, even
            // when the ordinary projection explicitly uses the localized alias.
            if (filters && filters.has(sourceAlias)) (owner.filteredStandardFields ||= new Set()).add(standard);
            if (!item.alias || filters && filters.has(sourceAlias)) selected.add(standard);
            else renamed.set(standard, filters ? 'foreignFilter' : 'alias');
        });
        selected.forEach(function (name) { renamed.delete(name); });
    }
    return owner.renamedStandardFields.get(field);
}
function standardFieldFiltered(ctx, owner, field) {
    renamedStandardListField(ctx, owner, field);
    return !!owner.filteredStandardFields?.has(field);
}
function listProjection(owner) {
    if (!owner.projectedFieldCases) {
        var query = lastBatchQuery(owner.queryText), projection = firstUnionPart(query);
        var paths = Object.create(null), aliases = new Set(), literals = new Set(), cases = new Map();
        Object.keys(queryFields(projection, paths, aliases, literals)).forEach(function (name) {
            var key = name.toLowerCase();
            cases.set(key, cases.has(key) ? null : { name: name, alias: aliases.has(name), source: paths[name], literal: literals.has(name) });
        });
        owner.projectedFieldCases = { projection: projection, union: projection !== query, cases: cases };
    }
    return owner.projectedFieldCases;
}
function listProjectionTable(owner, cache, alias) {
    if (!cache.tables) {
        var select = legacyListQuerySelect(owner, cache.projection);
        var sources = (select?.from || []).flatMap(function (source) { return [source].concat(source.joins || []); });
        cache.tables = new Map();
        sources.forEach(function (entry) {
            var parts = entry.source?.type === 'Table' && entry.source.name?.split('.');
            var kind = parts?.length === 2 && QUERY_TABLE_NAMES.get(parts[0].toLowerCase());
            if (kind) cache.tables.set((entry.alias || parts[1]).toLowerCase(), kind + '.' + parts[1]);
        });
    }
    return cache.tables.get(alias.toLowerCase());
}
function projectedListReferencePath(ctx, owner, field) {
    var dot = field.indexOf('.');
    var core = QUERY_BUILDER || root.BslQueryBuilderCore;
    var tableFields = ctx.opts.ext ? ctx.opts.listReferenceFields : ctx.opts.queryTableFields;
    if (dot < 0 || !tableFields || !core?.queryStandardFieldNames || owner.brokenQuery) return null;
    var parts = field.split('.');
    if (parts.some(function (part) { return !/^[\p{L}_][\p{L}\p{N}_]*$/u.test(part); })) return null;
    var head = parts[0], member = head, table, entry;
    if (owner.manual && owner.queryText) {
        var cache = listProjection(owner), key = head.toLowerCase();
        // All branches of a union can contribute a type to the reference.
        if (cache.union) return null;
        entry = cache.cases.get(key) || cache.cases.get(STD_FIELD_RUSSIAN[head]?.toLowerCase());
        // A path through an Undefined or NULL item names nothing (КонтурЛогистика: Неопределено КАК Водитель, then Водитель.ВУНомер).
        if (entry?.literal) return false;
        if (entry?.source) {
            table = listProjectionTable(owner, cache, entry.source[0]);
            member = entry.source[1];
        } else if (!cache.cases.has(key) && owner.mainTable) {
            var props = listProps(owner.rec);
            table = props.MainTableCategory?.[1] === '1' && ctx.opts.refName?.(props.MainTable[2]);
            if (!mainTableSelectAll(owner, cache.projection, table)) table = null;
        }
    } else if (!owner.manual && owner.mainTable) {
        var prop = listProps(owner.rec);
        table = prop.MainTableCategory?.[1] === '1' && ctx.opts.refName?.(prop.MainTable[2]);
    }
    if (!table) return null;
    var standardFields = core.queryStandardFieldNames(table.split('.')[0]);
    var schema = tableFields(table, standardFields);
    // An automatic list can expose the columns of a tabular section of its main table.
    if (!owner.manual && parts.length === 2) {
        var section = schema?.tabular?.get(member.toLowerCase())?.[0];
        var columns = section && tableFields(section, standardFields)?.listColumns;
        if (columns) return columns.has(parts[1].toLowerCase()) ? null : false;
    }
    var types = schema?.types?.get(member.toLowerCase());
    if (!types?.length) return null;
    for (var i = 1; i < parts.length; i++) {
        var next = new Set(), name = parts[i].toLowerCase();
        for (var type of types) {
            var ref = /^cfg:(\w+)Ref\.([^.]+)$/.exec(type);
            var target = ref && tableFields(ref[1] + '.' + ref[2], core.queryStandardFieldNames(ref[1]));
            if (!target?.fields) return null;
            if (!target.fields.has(name)) continue;
            if (i === parts.length - 1) {
                var implicitReference = entry ? !entry.alias && !owner.availFields : !owner.manual && table.startsWith('DocumentJournal.');
                return implicitReference && head === 'Ссылка' && /^(?:Ссылка|Ref)$/i.test(member) ?
                    'Ref' + field.slice(dot) : null;
            }
            var descendants = target.types?.get(name);
            if (!descendants?.length) return null;
            descendants.forEach(function (descendant) { next.add(descendant); });
        }
        if (!next.size) return false;
        types = next;
    }
    return null;
}
function listFieldMasked(ctx, owner, field) {
    if (!ctx.opts.listFieldMasked || ctx.opts.ext || !ctx.opts.refName || field.includes('.')) return false;
    // Dynamic lists started hiding password-mode fields in compatibility mode 8.3.12.
    if (ctx.opts.compat > 0 && ctx.opts.compat < 80312) return false;
    var props = listProps(owner.rec);
    var mainId = owner.mainTable && props.MainTableCategory?.[1] === '1' && props.MainTable[2];
    if (!owner.manual) return !!mainId && ctx.opts.listFieldMasked(mainId, field);
    if (!owner.queryText || owner.availFields) return false;
    var cache = listProjection(owner), key = field.toLowerCase();
    if (cache.cases.has(key)) {
        var source = cache.cases.get(key)?.source;
        var table = source && listProjectionTable(owner, cache, source[0]);
        return !!table && ctx.opts.listFieldMasked(table, source[1]);
    }
    return !!mainId && ctx.opts.listFieldMasked(mainId, field) &&
        mainTableSelectAll(owner, cache.projection, ctx.opts.refName(mainId)) === true;
}
function projectedListFieldCase(ctx, owner, field, secondary) {
    if (!ctx.opts.refName || !owner.manual || owner.availFields || owner.brokenQuery ||
        !owner.queryText || field.includes('.') || listFieldMasked(ctx, owner, field)) return null;
    if (ctx.opts.ext) {
        var standard = STD_FIELD_NAMES[field];
        if (adoptedForm || inBaseForm || (standard !== 'Ref' && standard !== 'Period')) return null;
        var projection = listProjection(owner), selected = projection.cases.get(field.toLowerCase());
        // An implicit standard field uses the invariant name. An explicit alias stays in the query's spelling.
        if (projection.union || !selected?.source || selected.alias || projection.cases.has(standard.toLowerCase())) return null;
        var sourceTable = listProjectionTable(owner, projection, selected.source[0]);
        return sourceTable && ctx.opts.tableHasField?.(sourceTable, standard) ? standard : null;
    }
    var cache = listProjection(owner), key = field.toLowerCase(), entry = cache.cases.get(key);
    if (entry) {
        var table = !entry.alias && entry.source && ctx.opts.tableFieldCase && listProjectionTable(owner, cache, entry.source[0]);
        var name = (table && ctx.opts.tableFieldCase(table, entry.name)) || entry.name;
        return name !== field || entry.name !== field ? name : null;
    }
    if (cache.cases.has(key) || !owner.mainTable) return null;
    var props = listProps(owner.rec), mainId = String(props.MainTable[2]), canonical = ctx.opts.tableFieldCase?.(mainId, field);
    if (secondary && /^(Code|Description|DeletionMark)$/.test(field) && STD_FIELD_RUSSIAN[field] === secondary) {
        var joined = cache.cases.get(secondary.toLowerCase());
        if (joined?.source?.length === 2 && joined.source[1].toLowerCase() === secondary.toLowerCase()) {
            var table = listProjectionTable(owner, cache, joined.source[0]);
            var main = ctx.opts.refName(mainId);
            if (main && /^Catalog\./.test(table || '') && table.toLowerCase() !== main.toLowerCase() &&
                ctx.opts.tableHasField?.(table, field)) {
                // Only an explicit alias exposes the localized spelling from compatibility mode 8.3.11.
                if (!joined.alias) return field;
                if (!(ctx.opts.compat > 0 && ctx.opts.compat <= 80310)) return joined.name;
            }
        }
    }
    return canonical && mainTableSelectAll(owner, cache.projection, ctx.opts.refName(mainId)) ? canonical : null;
}
var QUERY_PRESENTATION = /^(?:Presentation|Представление)$/i;
function queryPresentationProjection(select, temporary, tableMembers, mainTable) {
    var sources = new Map(), primary;
    function add(entry, main) {
        var source = entry.source, parts = source.name?.split('.') || [];
        var fields = source.type === 'Subquery' ? queryPresentationProjection(source.query, temporary, tableMembers) :
            temporary.get(source.name?.toLowerCase());
        var kind = parts.length === 2 && QUERY_TABLE_NAMES.get(parts[0].toLowerCase());
        var table = kind && kind + '.' + parts[1];
        var presentation = table && (mainTable ? table.toLowerCase() === mainTable : main);
        var binding = { fields: fields, presentation: presentation, table: table };
        if (main) primary = binding;
        if (entry.alias) sources.set(entry.alias.toLowerCase(), binding);
        else if (parts.length) {
            sources.set(parts.at(-1).toLowerCase(), binding);
            sources.set(source.name.toLowerCase(), binding);
        }
        for (var join of entry.joins || []) add(join, false);
    }
    (select.from || []).forEach(function (entry, index) { add(entry, index === 0); });
    function sourceOf(expression) {
        if (expression.type !== 'CompoundIdentifier') return primary;
        var parts = expression.parts;
        return sources.get(parts.slice(0, -1).join('.').toLowerCase()) || sources.get(parts[0].toLowerCase());
    }
    function unavailable(expression, aggregate) {
        if (!expression || typeof expression !== 'object') return false;
        if (expression.type === 'Identifier' || expression.type === 'CompoundIdentifier') {
            var name = (expression.parts?.at(-1) || expression.name).toLowerCase(), binding = sourceOf(expression);
            return binding?.fields?.get(name) === true ||
                binding?.presentation && QUERY_PRESENTATION.test(name) && !tableMembers?.(binding.table)?.[name];
        }
        if (expression.type === 'FunctionCall' && QUERY_PRESENTATION.test(expression.name)) {
            if (aggregate) return true;
            var argument = expression.args?.[0];
            if (argument?.type !== 'Identifier' && argument?.type !== 'CompoundIdentifier') return false;
            var parts = argument.parts, name = parts?.at(-1) || argument.name;
            return (!parts || parts.length <= 2) && /^(?:Ref|Ссылка)$/i.test(name || '') && sourceOf(argument)?.presentation;
        }
        if (expression.type === 'Select' || expression.type === 'CaseWhen' && !aggregate) return false;
        if (expression.type === 'Aggregate') return unavailable(expression.expression, true);
        return Object.values(expression).some(function (child) { return unavailable(child, aggregate); });
    }
    var projection = new Map();
    for (var column of select.fields) {
        var expression = column.expression, name = expression?.parts?.at(-1) || expression?.name;
        if (name === '*') {
            sourceOf(expression)?.fields?.forEach(function (missing, field) { projection.set(field, missing); });
        } else if (column.alias || name) {
            projection.set((column.alias || name).toLowerCase(), !!unavailable(expression));
        }
    }
    return projection;
}
function listPresentationUnavailable(ctx, owner, field) {
    var query = owner.queryText;
    if (!query || !QUERY_PRESENTATION.test(field) && !/(?:Presentation|Представление)/i.test(query)) return false;
    if (owner.presentationProjection === undefined) {
        owner.presentationProjection = null;
        var main = ctx.opts.refName(listProps(owner.rec).MainTable?.[2]);
        if (!main) return false;
        var core = QUERY_BUILDER || root.BslQueryBuilderCore, statements;
        try { statements = core?.parseSdbl(query).queries; }
        catch (error) { return false; }
        var select = statements?.at(-1);
        if (select?.type !== 'Select') return false;
        var temporary = new Map();
        for (var statement of statements.slice(0, -1)) {
            if (statement.type === 'Select' && statement.into) {
                temporary.set(statement.into.toLowerCase(), queryPresentationProjection(statement, temporary, ctx.opts.tableMembers));
            }
        }
        owner.presentationProjection = queryPresentationProjection(select, temporary, ctx.opts.tableMembers, main.toLowerCase());
    }
    var available = owner.presentationProjection;
    if (!available) return false;
    var key = field.toLowerCase();
    return available.has(key) ? available.get(key) : QUERY_PRESENTATION.test(field);
}
function listQueryNumberAvailable(ctx, query) {
    var aliases = new Set();
    var names = Object.keys(queryFields(query, null, aliases));
    var localized = STD_FIELD_RUSSIAN.Number.toLowerCase();
    // A direct selection of the standard field supplies Number. A Russian alias is a separate column.
    if (names.some(function (name) { return name.toLowerCase() === 'number' ||
        name.toLowerCase() === localized && !aliases.has(name); })) return true;
    if (!query.includes('*')) return false;
    var core = QUERY_BUILDER || root.BslQueryBuilderCore, select;
    try { select = core?.parseSdbl(firstUnionPart(lastBatchQuery(query))).queries.at(-1); }
    catch (error) { return null; }
    if (select?.type !== 'Select') return null;
    var all = false, qualified = new Set();
    for (var column of select.fields) {
        var expression = column.expression;
        if (expression?.type === 'Identifier' && expression.name === '*') all = true;
        if (expression?.type === 'CompoundIdentifier' && expression.parts.at(-1) === '*')
            qualified.add(expression.parts.slice(0, -1).join('.').toLowerCase());
    }
    if (!all && !qualified.size) return false;
    var sources = (select.from || []).flatMap(function (entry) { return [entry].concat(entry.joins || []); });
    var unresolved = false;
    for (var entry of sources) {
        var parts = entry.source?.name?.split('.') || [];
        var alias = (entry.alias || parts.at(-1) || '').toLowerCase();
        var fullName = (entry.source?.name || '').toLowerCase();
        if (!all && !qualified.has(alias) && !qualified.has(fullName)) continue;
        var kind = QUERY_TABLE_NAMES.get(parts[0]?.toLowerCase());
        if (entry.source?.type !== 'Table' || !kind || parts.length !== 2) { unresolved = true; continue; }
        if (ctx.opts.tableHasField(kind + '.' + parts[1], 'Number')) return true;
    }
    return unresolved ? null : false;
}

function legacyListQuerySelect(owner, query) {
    if (owner.querySelect !== undefined) return owner.querySelect;
    var core = QUERY_BUILDER || root.BslQueryBuilderCore;
    try {
        var select = core?.parseSdbl(query).queries.at(-1);
        owner.querySelect = select?.type === 'Select' ? select : null;
    } catch (error) {
        owner.querySelect = null;
    }
    return owner.querySelect;
}


function borrowedListProjectionUnavailable(ctx, owner, field) {
    if (!ctx.opts.ext || !(adoptedForm || inBaseForm) || !owner.manual || !owner.mainTable || owner.availFields ||
        !owner.queryText || owner.brokenQuery) return null;
    var account = field === 'OffBalance', standard = account ? field : STD_FIELD_NAMES[field];
    if (!standard || !account && ctx.opts.compat !== 80310) return null;
    var props = listProps(owner.rec), tableId = props.MainTable?.[2], table = ctx.opts.refName?.(tableId);
    if (props.MainTableCategory?.[1] !== '1' || !table?.startsWith(account ? 'ChartOfAccounts.' : 'Catalog.') ||
        !ctx.opts.tableHasField?.(tableId, standard)) return null;
    var name = account ? 'Забалансовый' : field;
    var cache = listProjection(owner), entry = cache.cases.get(name.toLowerCase());
    if (entry?.source?.length !== 2 || entry.source[1].toLowerCase() !== name.toLowerCase() ||
        listProjectionTable(owner, cache, entry.source[0])?.toLowerCase() !== table.toLowerCase()) return null;
    // An unaliased main-table field satisfies the standard binding. An explicit alias supplies a separate field.
    return account ? entry.alias : !entry.alias;
}

/* an extension up to 8.3.18 names the row picture of a manual list without a main table as available */
function legacyExtensionPicture(ctx, owner) {
    return !!(ctx.opts.ext && ctx.opts.compat > 0 && ctx.opts.compat <= 80318 && owner.manual && !owner.mainTable);
}

function projectedUnderBothNames(owner, localized) {
    if (!owner.queryText || !localized) return false;
    var cache = listProjection(owner), column = cache.cases.get(localized.toLowerCase());
    if (!column || column.alias) return false;
    if (column.source) return column.source[1].toLowerCase() === localized.toLowerCase();
    // A column of the only source can stand without the name of its table.
    return new RegExp('(?:^|,|[^\\p{L}\\p{N}_.])' + localized + '\\s*(?:,|$|\\s(?:ИЗ|FROM)\\s)', 'iu').test(cache.projection);
}
/* The mode of 8.2: a list names the standard fields of its main table in English only and the columns of a query by the name they have there
 * (ibcmd 8.3.27: 26 lists under the Russian name, every one unavailable; 250 under the English one). null: the rule says nothing */
function oldModeListFieldUnavailable(ctx, owner, field) {
    if (ctx.opts.ext || !ctx.opts.refName || !ctx.opts.tableHasField || !(ctx.opts.compat > 0 && ctx.opts.compat < 80300)) return null;
    var props = listProps(owner.rec);
    if (!listHasMainTable(props) || props.MainTableCategory?.[1] !== '1') return null;
    var tableId = String(props.MainTable[2]), table = ctx.opts.refName(tableId) || '';
    // An enumeration's list has the row picture too.
    if (field === 'DefaultPicture') return /^Enum\./.test(table) && !owner.manual ? false : null;
    var english = STD_FIELD_NAMES[field], russian = STD_FIELD_ENGLISH[field] && STD_FIELD_RUSSIAN[field];
    if (!english && !russian) return null;
    if (!owner.manual) return english && ctx.opts.tableHasField(tableId, english) && !ownMember(field) ? true : null;
    if (!owner.queryText || owner.availFields || owner.brokenQuery) return null;
    var cache = listProjection(owner), column = cache.cases.get((english ? field : russian).toLowerCase());
    if (english) {
        return column?.source && !column.alias && ctx.opts.tableHasField(tableId, english) &&
            listProjectionTable(owner, cache, column.source[0])?.toLowerCase() === table.toLowerCase() ? true : null;
    }
    if (cache.cases.has(field.toLowerCase())) return null;
    // The register's own member of that name, or a value under that alias, has no English name.
    if (column && !column.alias && column.source && /^InformationRegister\./.test(table) && !ctx.opts.tableHasField(tableId, field)) return true;
    if (column && column.alias && !column.source && /^Catalog\./.test(table)) return true;
    return field === 'Posted' && !column && /^DocumentJournal\./.test(table) && mainTableSelectAll(owner, cache.projection, table) === false ? true : null;
    function ownMember(name) { return !!ctx.opts.memberKind?.(tableId, name); }
}
function listTilde(ctx, owner, field) {
    if (!owner || !owner.fields) return false;
    var oldMode = oldModeListFieldUnavailable(ctx, owner, field);
    if (oldMode !== null) return oldMode;
    /* Up to the mode of 8.3.18 the row picture of a list without its main table stays plain, since 8.3.19 it is unavailable too
     * (forms of 14 configurations in the modes 8.2.13 to 8.5.1). */
    var plainPicture = field === 'DefaultPicture' && ctx.opts.ext === false && ctx.opts.compat > 0 && ctx.opts.compat < 80319;
    if (!plainPicture && !owner.manual && owner.mainTable && ctx.opts.ext === false && ctx.opts.refName &&
        !ctx.opts.refName(String(listProps(owner.rec).MainTable[2]))) return true;
    if (listFieldMasked(ctx, owner, field)) return true;
    var projectedField = borrowedListProjectionUnavailable(ctx, owner, field);
    if (projectedField !== null) return projectedField;
    var implicitField = listImplicitCatalogField(ctx, owner, field);
    if (implicitField !== null) return !implicitField;
    /* an extension holds only what it borrows: a query over a member it lacks gives no data set, a list by a table has only that table's fields */
    if (owner.calculated && owner.calculated[field]) return false;
    /* automatic filling off, no saved data set, no server state and no {SELECT} projection: the list has no available fields at all
     * (КонтурЛогистика_Задачи: three lists, every field under "~" in ibcmd whatever the query; a list with ServerState keeps its
     * fields: БСП ФормаВыбораОснованияУвольнения in конфигурация Б and конфигурация Г) */
    if (owner.manual && !owner.availFields && owner.queryText && listProps(owner.rec).AutoFillAvailableFields?.[1] === '0' &&
        !(field === 'DefaultPicture' && owner.mainTable) &&
        !/\{\s*(?:ВЫБРАТЬ|SELECT)(?![\p{L}\p{N}_])/iu.test(owner.queryText) && !listProps(owner.rec).ServerState) return true;
    /* The row picture belongs to the main table, independently of whether the
     * manual query can produce a data set. Enumerations and filter criteria
     * have no such picture; neither does a query without a main table. */
    if (plainPicture && owner.manual && !owner.mainTable) return false;
    if (ctx.opts.refName && field === 'DefaultPicture') {
        var picProps = listProps(owner.rec);
        if (listHasMainTable(picProps) && /^(?:Enum|FilterCriterion)\./.test(String(ctx.opts.refName(String(picProps.MainTable[2])) || ''))) return !(plainPicture && /^Enum\./.test(String(ctx.opts.refName(String(picProps.MainTable[2])))));
        /* an extension up to 8.3.18 keeps the row picture of a manual list without a main table whatever its query,
         * in the row picture path and the always-used fields alike (КонтурЛогистика_Задачи, 8.3.14: plain even for "ВЫБРАТЬ 1 КАК Х") */
        if (owner.manual) return !listHasMainTable(picProps) && !legacyExtensionPicture(ctx, owner);
    }
    if (owner.brokenQuery) return field !== 'DefaultPicture' || !owner.mainTable;
    // A list with a main table treats some presentation expressions as unavailable.
    if (owner.manual && owner.mainTable && ctx.opts.refName && !ctx.opts.ext && listPresentationUnavailable(ctx, owner, field)) return true;
    /* a manual query without a main table has no standard field of its own: its Ref is unknown when the alias Ссылка is a field of its own (Клиента: ДокументыВалютногоКонтроля; ESD keeps Ref~Ссылка as one).
     * Beside the parent a main table does not change that (КонтурЛогистика: ОрганизацииДиадок, ФормаСписка); without the alias Ref stays known (ФормаВыбора). */
    if (owner.manual && (!owner.mainTable || ctx.opts.withParent) && STD_FIELD_ENGLISH[field] && ctx.opts.ext && Object.keys(owner.fields).some(function (id) { return owner.fields[id] === STD_FIELD_RUSSIAN[field]; })) return true;
    /* a manual query over an absent object gives no data set: its ordinary fields are unknown */
    if (owner.manual && ctx.opts.objectExists && !ctx.opts.ext && listQueryMissingObject(ctx, owner)) return true;
    // A table of changes gives its standard columns under both names.
    var changesField = { MessageNo: 'НомерСообщения', Node: 'Узел' }[field];
    if (changesField && owner.manual && !owner.mainTable && !ctx.opts.ext && (!owner.availFields || owner.avail?.[changesField] &&
        Object.keys(owner.fields).some(id => owner.fields[id] === field && owner.fields.$second?.[id] === changesField))) {
        var changesSelect = legacyListQuerySelect(owner, owner.queryText);
        var changesAliases = new Set();
        for (var entry of (changesSelect?.from || []).flatMap(source => [source, ...(source.joins || [])])) {
            var sourceParts = entry.source?.type === 'Table' && entry.source.name?.split('.');
            if (sourceParts?.length === 3 && QUERY_TABLE_NAMES.has(sourceParts[0].toLowerCase()) && /^(?:Changes|Изменения)$/i.test(sourceParts[2]))
                changesAliases.add((entry.alias || sourceParts[2]).toLowerCase());
        }
        if (changesSelect?.fields.some(column => {
            var parts = column.expression?.type === 'CompoundIdentifier' && column.expression.parts;
            return !column.alias && parts?.length === 2 && parts[1].toLowerCase() === changesField.toLowerCase() && changesAliases.has(parts[0].toLowerCase());
        })) return false;
    }
    // A saved data-set field is bound by its public path when it differs from the source field.
    if (owner.fieldAliases && ctx.opts.refName && !ctx.opts.ext) {
        if (owner.fieldAliases.has(field)) return false;
        if (!owner.avail[field] && owner.aliasedFields.has(field)) return true;
    }
    if (field === 'Ref' && owner.manual && !owner.availFields && ctx.opts.ownerKind === 'Document' && ctx.tree?.[1]?.[0] === '28' &&
        ctx.opts.compat > 0 && ctx.opts.compat < 80300 && !ctx.opts.ext) {
        var legacyList = listProps(owner.rec), legacyQuery = legacyList.QueryText;
        var legacyProjection = isStr(legacyQuery?.[1]) ? firstUnionPart(lastBatchQuery(legacyQuery[1].s)) : '';
        var selected = queryFields(legacyProjection);
        // Legacy document lists can retain an unresolved English path beside the query's Russian field.
        if (ctx.opts.refName && listHasMainTable(legacyList) && /^Document\./.test(ctx.opts.refName(legacyList.MainTable[2]) || '') &&
            !/\.\s*\*/.test(legacyProjection) && selected['Ссылка'] && !selected.Ref) {
            // Only a nested query gives the reference here: a list that selects it itself keeps the path (УТ 11: document lists).
            var ownProjection = legacyListQuerySelect(owner, owner.queryText || legacyQuery[1].s);
            return !ownProjection?.fields.some(function (column) {
                return (column.alias || column.expression?.parts?.at(-1) || '').toLowerCase() === 'ссылка';
            });
        }
    }
    /* An explicitly selected English name belongs to the query's result,
     * even when the main table has no such standard field (or is absent). */
    if (owner.manual && ctx.opts.refName && !ctx.opts.ext && !owner.availFields && STD_FIELD_ENGLISH[field] &&
        Object.hasOwn(owner.avail || {}, field)) return false;
    if (ctx.opts.ext && !owner.manual && owner.mainTable && ctx.opts.tableHasField && field !== 'DefaultPicture' && String((listProps(owner.rec).MainTableCategory || [])[1]) === '1') {
        var head = field.split('.')[0], extMain = String(listProps(owner.rec).MainTable[2]);
        /* a tabular section is a field of a list by its table (РасширениеКонфигурации: ПлановаяКалькуляция2_2.ОбъектыКалькуляции);
         * of a manual query's data set it is not (ESD: ТранспортнаяНакладная.ТранспортныеСредства keeps "~") */
        if (ctx.opts.tableHasSection && field.indexOf('.') < 0 && ctx.opts.tableHasSection(extMain, head)) return false;
        return !listTableHasField(ctx, extMain, head);
    }
    /* a standard field the object does not have (a catalog without hierarchy, a code of zero length) */
    if (ctx.opts.refName && !owner.manual && owner.mainTable && ctx.opts.tableHasField && String((listProps(owner.rec).MainTableCategory || [])[1]) === '1') {
        var autoMain = String(listProps(owner.rec).MainTable[2]);
        if (!ctx.opts.ext && /^Document\.[^.]+$/.test(ctx.opts.refName(autoMain) || '') &&
            (field === 'PointInTime' || field === 'Posted' && ctx.opts.compat > 0 && ctx.opts.compat <= 80308)) return false;
        /* a filter criterion's list reads its value as Ref (ДО 8.5: Ref.Description, Ref.ИндексКартинки of two criteria) */
        if (STD_FIELD_ENGLISH[field] && !ctx.opts.tableHasField(autoMain, field) && !(field === 'Ref' && /^FilterCriterion\./.test(String(ctx.opts.refName(autoMain) || '')))) return true;
        /* the same under its Russian name, unless the object has a member of that name */
        if (STD_FIELD_NAMES[field] && !ctx.opts.tableHasField(autoMain, STD_FIELD_NAMES[field]) && !ctx.opts.tableHasField(autoMain, field)) return true;
        /* a member the object no longer has, too; a tabular section is a field of the list (Бух3: СтатьиЗатрат) */
        if (field.indexOf('.') < 0 && field !== 'DefaultPicture' && !STD_FIELD_NAMES[field] && !STD_FIELD_ENGLISH[field] && LIST_MEMBER_KINDS.test(String(ctx.opts.refName(autoMain) || '')) && !ctx.opts.tableHasField(autoMain, field) &&
            !(ctx.opts.tableHasSection && ctx.opts.tableHasSection(autoMain, field))) return true;
    }
    /* A manual journal list can use Type only if the query selects it under its standard name. */
    if (owner.manual && owner.queryText && ctx.opts.refName && ctx.opts.tableHasField &&
        (field === 'Type' || owner.avail && !owner.availFields) &&
        !ctx.opts.ext && field.indexOf('.') < 0) {
        var journalProps = listProps(owner.rec);
        var journalId = listHasMainTable(journalProps) && String(journalProps.MainTable[2]);
        var journal = journalId && ctx.opts.refName(journalId) || '';
        if (/^DocumentJournal\./.test(journal)) {
            var journalProjection = listProjection(owner);
            if (field === 'Type') {
                var localizedType = journalProjection.cases.get('тип');
                if (journalProjection.cases.has('type') ||
                    (!localizedType?.alias && localizedType?.source?.[1]?.toLowerCase() === 'тип' &&
                        listProjectionTable(owner, journalProjection, localizedType.source[0])?.toLowerCase() === journal.toLowerCase())) return false;
                var allJournalFields = mainTableSelectAll(owner, journalProjection.projection, journal);
                if (allJournalFields !== null) return !allJournalFields;
            } else if (!/\.\s*\*/.test(journalProjection.projection) &&
                !STD_FIELD_ENGLISH[field] && !listTableHasField(ctx, journalId, field)) {
                return !Object.hasOwn(owner.avail, field);
            }
        }
    }
    /* a manual query: a standard field under its English name is read from the main table, so one the table lacks cannot be read */
    if (owner.manual && ctx.opts.refName && !owner.availFields && ctx.opts.tableHasField && STD_FIELD_ENGLISH[field]) {
        var engProps = listProps(owner.rec);
        if (listHasMainTable(engProps)) {
            var tableId = String(engProps.MainTable[2]), tableName = String(ctx.opts.refName(tableId) || '');
            if (LIST_STD_KINDS.test(tableName) && !ctx.opts.tableHasField(tableId, field)) {
                if (field === 'Description' && !ctx.opts.ext && /^InformationRegister\./.test(tableName) &&
                    engProps.DynamicalDataSelection?.[1] === '1' && owner.avail?.['Наименование'] &&
                    !Object.values(owner.fields).includes('Наименование') &&
                    Object.keys(owner.fields).some(function (id) { return owner.fields[id] === field && owner.fields.$second?.[id] === 'Наименование'; }) &&
                    querySelectsCatalogDescription(engProps.QueryText?.[1]?.s || '')) return false;
                if (field === 'LineNumber' && !ctx.opts.ext && engProps.DynamicalDataSelection?.[1] === '0' &&
                    Object.keys(owner.fields).some(function (id) { return owner.fields[id] === field && owner.fields.$second?.[id] === 'НомерСтроки'; }) &&
                    ctx.opts.tableHasSection && querySelectsLineNumber(ctx, engProps.QueryText?.[1]?.s || '')) return false;
                // The column of a joined table answers to its English name too (UNF85: a catalog's Наименование over a register slice).
                if (!ctx.opts.ext && projectedUnderBothNames(owner, STD_FIELD_RUSSIAN[field])) return false;
                return true;
            }
            if (field === 'PredefinedDataName' && !ctx.opts.ext && engProps.DynamicalDataSelection?.[1] === '0' &&
                /^Catalog\./.test(tableName) && isStr(engProps.QueryText?.[1])) {
                var projection = firstUnionPart(lastBatchQuery(engProps.QueryText[1].s));
                var projectedFields = queryFields(projection);
                if (!/\.\s*\*/.test(projection) && !projectedFields[field] && !projectedFields[STD_FIELD_RUSSIAN[field]]) return true;
            }
            if (field === 'Recorder' && !ctx.opts.ext && /^AccumulationRegister\./.test(tableName) && isStr(engProps.QueryText?.[1])) {
                // An explicit alias replaces the register's implicit Recorder name.
                var query = firstUnionPart(lastBatchQuery(engProps.QueryText[1].s));
                if (/\.(?:Регистратор|Recorder)\s+(?:КАК|AS)\s+/i.test(query) &&
                    !Object.keys(owner.avail || queryFields(query)).some(function (name) { return /^Recorder$/i.test(name); })) return true;
            }
        }
    }
    /* a manual query that selects a field under another name: the field's own name is not in the data set */
    if (owner.manual && ctx.opts.refName && !owner.availFields && !STD_FIELD_ENGLISH[field] && field.indexOf('.') < 0) {
        var alProps = listProps(owner.rec), alQuery = alProps.QueryText && isStr(alProps.QueryText[1]) ? alProps.QueryText[1].s : '';
        if (alQuery && fieldAliasedAway(alQuery, field)) return true;
    }
    /* The stored field table can still contain the main table's reference under its old name. */
    if (owner.manual && owner.mainTable && owner.availFields && ctx.opts.refName && !ctx.opts.ext && field === 'Ссылка') {
        var refQuery = listProps(owner.rec).QueryText;
        var projection = isStr(refQuery?.[1]) ? firstUnionPart(lastBatchQuery(refQuery[1].s)) : '';
        if (!/\.\s*\*/.test(projection) && fieldAliasedAway(projection, field)) return true;
    }
    /* Separate English and Russian entries are separate result fields. An
     * unselected English entry does not inherit the selected Russian entry. */
    if (owner.manual && ctx.opts.refName && !ctx.opts.ext && !owner.availFields && STD_FIELD_ENGLISH[field] && STD_FIELD_RUSSIAN[field]) {
        var ru = STD_FIELD_RUSSIAN[field];
        // Without an alias the projected column answers to both names; `КАК Ссылка` leaves the Russian one.
        if (!projectedUnderBothNames(owner, ru) && Object.keys(owner.fields).some(function (id) { return owner.fields[id] === ru; })) {
            // A legacy standalone list also accepts the standard description path for a projected description.
            return !(field === 'Description' && !owner.mainTable && owner.avail?.[ru] &&
                ctx.opts.ext === false && ctx.opts.compat > 0 && ctx.opts.compat <= 80308);
        }
    }
    /* without a main table nothing supplies a standard field but the query itself: it must select the field under its Russian name */
    if (owner.manual && ctx.opts.refName && !ctx.opts.ext && !owner.availFields && STD_FIELD_ENGLISH[field] && !listHasMainTable(listProps(owner.rec))) {
        var nmProps = listProps(owner.rec), nmQuery = nmProps.QueryText && isStr(nmProps.QueryText[1]) ? nmProps.QueryText[1].s : '';
        /* the names of a union are those of its first part (20 of 23 such fields in three configurations) */
        /* the Russian name selected as an untyped constant (`НЕОПРЕДЕЛЕНО КАК Ссылка`) gives no reference to read the field from (Бух3 and ERP, 2 of 2) */
        if (nmQuery && new RegExp('(?:НЕОПРЕДЕЛЕНО|UNDEFINED)\\s+(?:КАК|AS)\\s+' + STD_FIELD_RUSSIAN[field] + '(?![А-Яа-яЁё_0-9A-Za-z])', 'i').test(firstUnionPart(lastBatchQuery(nmQuery)))) return true;
        if (nmQuery) return !queryFields(nmQuery)[STD_FIELD_RUSSIAN[field]];
    }
    /* a catalog or a document read by its reference gives no code the query selects under neither name (`Code` beside `Ссылка` only, ERP;
     * IsFolder is read so, Бух3, УТ11, ДО) */
    if (owner.manual && ctx.opts.refName && !ctx.opts.ext && !owner.availFields && field === 'Code') {
        var cdProps = listProps(owner.rec), cdQuery = cdProps.QueryText && isStr(cdProps.QueryText[1]) ? cdProps.QueryText[1].s : '';
        if (cdQuery && listHasMainTable(cdProps) && /^(?:Catalog|Document)\./.test(String(ctx.opts.refName(String(cdProps.MainTable[2])) || ''))) {
            var cdSel = queryFields(cdQuery);
            if (cdSel['Ссылка'] && !cdSel[STD_FIELD_RUSSIAN[field]] && !cdSel[field] && !/\.\s*\*/.test(cdQuery)) return true;
        }
    }
    if (owner.manual && owner.mainTable && owner.queryText && !ctx.opts.ext && !field.includes('.') &&
        ctx.opts.refName && ctx.opts.memberKind) {
        var registerProps = listProps(owner.rec), registerId = registerProps.MainTable[2], registerName = ctx.opts.refName(registerId);
        if (registerProps.MainTableCategory?.[1] === '1' && /^AccumulationRegister\./.test(registerName || '') &&
            /^(Dimension|Resource)$/.test(ctx.opts.memberKind(registerId, field))) {
            var projection = listProjection(owner);
            if (!projection.cases.has(field.toLowerCase()) &&
                mainTableSelectAll(owner, projection.projection, registerName) === false) return true;
        }
    }
    // Resolve unprojected fields from metadata when no saved field list is available.
    if (owner.manual && !owner.availFields && ctx.opts.refName && !ctx.opts.ext && !owner.avail?.[field] && field.indexOf('.') < 0) {
        var metaProps = listProps(owner.rec);
        var queryText = metaProps.QueryText?.[1]?.s;
        if (queryText && listHasMainTable(metaProps) && metaProps.MainTableCategory?.[1] === '1' && metaProps.AutoFillAvailableFields?.[1] !== '0') {
            var metaId = metaProps.MainTable[2], metaName = ctx.opts.refName(metaId) || '';
            var metaQuery = firstUnionPart(lastBatchQuery(queryText));
            var member = ctx.opts.memberKind?.(metaId, field);
            if (field === 'Posted' && /^Document\.[^.]+$/.test(metaName) &&
                (fieldAliasedAway(metaQuery, field) || fieldAliasedAway(metaQuery, STD_FIELD_RUSSIAN[field]))) return true;
            if (/^(?:Catalog|Document|InformationRegister)\.[^.]+$/.test(metaName) &&
                (member === 'Attribute' || member === 'Resource' && /^InformationRegister\./.test(metaName)) &&
                mainTableSelectAll(owner, metaQuery, metaName) === false) return true;
        }
    }
    if (ctx.opts.ext && ctx.opts.tableHasField && owner.manual && !owner.availFields && field === 'Number' && owner.queryText) {
        if (owner.queryNumberAvailable === undefined) owner.queryNumberAvailable = listQueryNumberAvailable(ctx, owner.queryText);
        if (owner.queryNumberAvailable !== null) return !owner.queryNumberAvailable;
    }
    /* a standard field under its English name: the query's text does not tell (302 of 317), only the fields of the data set do */
    if (owner.manual && ctx.opts.refName && !owner.availFields && Object.hasOwn(STD_FIELD_ENGLISH, field)) return false;
    /* a virtual table of a register gives the query only what it selects: a member of the register it does not select cannot be read (2 of 2 in three configurations) */
    if (owner.manual && ctx.opts.refName && !ctx.opts.ext && ctx.opts.memberKind && field.indexOf('.') < 0) {
        var vtProps = listProps(owner.rec);
        if (listHasMainTable(vtProps) && String((vtProps.MainTableCategory || [])[1]) !== '1' && ctx.opts.memberKind(String(vtProps.MainTable[2]), field)) {
            if (!owner.selected) owner.selected = vtProps.QueryText && isStr(vtProps.QueryText[1]) ? queryFields(vtProps.QueryText[1].s) : {};
            if (!owner.selected[field]) return true;
        }
    }
    /* a field the query does not select, but its main table has; in an extension only the base form, kept as the configuration wrote it */
    if (owner.manual && !owner.availFields && ctx.opts.tableHasField && (!ctx.opts.ext || inBaseForm)) {
        var ownerMain = listProps(owner.rec);
        /* in a configuration a catalog or a document gives the query only what it selects (20 of 25 fields in three configurations); a register gives the rest too (919 of 940) */
        var refMain = listHasMainTable(ownerMain) && !ctx.opts.ext && ctx.opts.refName && /^(?:Catalog|Document)\./.test(String(ctx.opts.refName(String(ownerMain.MainTable[2])) || ''));
        if (listHasMainTable(ownerMain) && !refMain && ctx.opts.tableHasField(String(ownerMain.MainTable[2]), field.split('.')[0])) return false;
    }
    /* the data set lists the tabular sections of the main table too; one the query does not select cannot be read (in a configuration too: УТ11) */
    if (owner.manual && owner.availFields && (ctx.opts.ext || ctx.opts.refName) && ctx.opts.tableHasField && owner.avail[field]) {
        var dsProps = listProps(owner.rec);
        if (!owner.selected) owner.selected = dsProps.QueryText && isStr(dsProps.QueryText[1]) ? queryFields(dsProps.QueryText[1].s) : {};
        if (listHasMainTable(dsProps) && !owner.selected[field]) {
            var dsTable = String(dsProps.MainTable[2]);
            /* a standard field by its Russian name too (БСП ЗаменаЭлементов: Ссылка of Пользователи) */
            var hasField = listTableHasField(ctx, dsTable, field);
            if (!hasField) return true;
        }
        /* A selected reference supplies its header fields even if the cached
         * data set lists more columns than the query selects. Ordinary data
         * fields (number, code, description, predefined data) still require selection. */
        if (listHasMainTable(dsProps) && ctx.opts.refName && !ctx.opts.ext && !owner.selected[field] && owner.selected['Ссылка'] && field.indexOf('.') < 0 && !/^[A-Za-z]+$/.test(field)) {
            var referenceTable = String(ctx.opts.refName(String(dsProps.MainTable[2])) || '');
            if (/^(?:Catalog|Document)\./.test(referenceTable)) {
                var standardField = STD_FIELD_NAMES[field];
                var dateHeader = standardField === 'Date' && !fieldAliasedAway(dsProps.QueryText?.[1]?.s || '', field);
                var headerField = standardField === 'DeletionMark' ||
                    /^Catalog\./.test(referenceTable) && standardField === 'IsFolder' ||
                    /^Document\./.test(referenceTable) && (dateHeader || standardField === 'Posted');
                if (!headerField) return true;
            }
        }
        /* an information register gives the query only its dimensions (the key of a record): an attribute or a resource it does not select cannot be read
         * (5 of 5 in Бух3, УТ11, ЗУП, ДО, ERP; 0 of 52 dimensions; a query of `Таблица.*` selects them all) */
        if (listHasMainTable(dsProps) && ctx.opts.refName && ctx.opts.memberKind && !ctx.opts.ext && !owner.selected[field] && field.indexOf('.') < 0
            && /^InformationRegister\./.test(String(ctx.opts.refName(String(dsProps.MainTable[2])) || ''))
            && /^(?:Attribute|Resource)$/.test(String(ctx.opts.memberKind(String(dsProps.MainTable[2]), field)))
            && !(dsProps.QueryText && isStr(dsProps.QueryText[1]) && /\.\s*\*/.test(dsProps.QueryText[1].s))) return true;
        /* without a main table nothing else supplies a field the query no longer selects (a data set saved before the query changed) */
        if (!listHasMainTable(dsProps) && ctx.opts.refName && !ctx.opts.ext && !owner.selected[field] && field.indexOf('.') < 0 && !STD_FIELD_ENGLISH[field]) return true;
    }
    // A dynamic list of an own information register fills its available fields from the explicit query projection.
    if (owner.manual && owner.availFields && !owner.avail[field] && ctx.opts.ext && plainForm &&
        ctx.opts.ownerKind === 'InformationRegister' && ctx.opts.ownerId) {
        var extensionList = listProps(owner.rec);
        if (extensionList.MainTable?.[2] === ctx.opts.ownerId && extensionList.MainTableCategory?.[1] === '1' &&
            extensionList.AutoFillAvailableFields?.[1] === '1') {
            if (!owner.selected) owner.selected = queryFields(owner.queryText || '');
            if (Object.hasOwn(owner.selected, field)) return false;
        }
    }
    /* in a configuration a field the query selects is read even when the saved data set is older and lacks it */
    if (owner.manual && owner.availFields && ctx.opts.refName && !ctx.opts.ext && !owner.avail[field]) {
        var selProps = listProps(owner.rec);
        if (!owner.selected) owner.selected = selProps.QueryText && isStr(selProps.QueryText[1]) ? queryFields(selProps.QueryText[1].s) : {};
        if (owner.selected[field]) return false;
        if (selProps.MainTableCategory?.[1] === '1' && field.indexOf('.') < 0 && selProps.AutoFillAvailableFields?.[1] !== '0') {
            var mainId = selProps.MainTable?.[2], mainName = ctx.opts.refName(mainId) || '';
            var projection = firstUnionPart(lastBatchQuery(selProps.QueryText?.[1]?.s || ''));
            if (ctx.opts.tableHasField?.(mainId, field) && mainTableSelectAll(owner, projection, mainName)) return false;
            if (field === 'Posted' && /^Document\.[^.]+$/.test(mainName) && ctx.opts.tableHasField?.(mainId, field) &&
                !fieldAliasedAway(projection, field) && !fieldAliasedAway(projection, STD_FIELD_RUSSIAN[field])) return false;
            if (/^InformationRegister\.[^.]+$/.test(mainName) && ctx.opts.memberKind?.(mainId, field) === 'Dimension') return false;
        }
        /* A hierarchical catalog supplies its folder flag through the selected reference.
         * An explicit Russian field in the query has its own name instead. */
        if (field === 'IsFolder' && owner.selected['Ссылка'] && !owner.selected['ЭтоГруппа'] &&
            listHasMainTable(selProps) && ctx.opts.tableHasField &&
            /^Catalog\./.test(String(ctx.opts.refName(String(selProps.MainTable[2])) || '')) &&
            ctx.opts.tableHasField(String(selProps.MainTable[2]), field)) return false;
    }
    /* a part of a field of the data set is read through that field (33 of 33 in three configurations) */
    /* the head under its Russian name too: Ref.Description through Ссылка (ДО 8.5: filter criteria's lists) */
    if (owner.manual) {
        if (ctx.opts.ext === false && field.endsWith('Balance') && !owner.avail?.[field]) {
            var localizedBalance = field.slice(0, -'Balance'.length) + 'Остаток';
            if (owner.avail?.[localizedBalance]) {
                var select = legacyListQuerySelect(owner, listProps(owner.rec).QueryText?.[1]?.s);
                var sources = (select?.from || []).flatMap(entry => [entry, ...(entry.joins || [])]);
                var virtual = new Set(sources.filter(function (entry) {
                    var parts = entry.source?.name?.split('.');
                    return parts?.length === 3 && QUERY_TABLE_NAMES.get(parts[0].toLowerCase()) === 'AccumulationRegister' &&
                        QUERY_VIRTUAL_NAMES.Balance.test(parts[2]);
                }).map(entry => entry.alias?.toLowerCase()));
                // An unaliased resource of a balance table supplies its saved English suffix.
                if (select?.fields.some(function (f) {
                    var source = f.expression?.type === 'CompoundIdentifier' && f.expression.parts;
                    return source && source.length === 2 && source[1] === localizedBalance &&
                        !f.alias && virtual.has(source[0].toLowerCase());
                })) return false;
            }
        }
        var head0 = field.split('.')[0];
        /* without a saved data set the query's own list names the fields; `Таблица.*` selects every member of the main table (Бух3: ПодключаемоеОборудование.ТипОборудования) */
        if (!owner.availFields && !ctx.opts.ext && ctx.opts.tableHasField && owner.avail && !owner.avail[field]) {
            var stProps = listProps(owner.rec), stQuery = stProps.QueryText && isStr(stProps.QueryText[1]) ? firstUnionPart(lastBatchQuery(stProps.QueryText[1].s)) : '';
            if (listHasMainTable(stProps)) {
                var wildcardId = String(stProps.MainTable[2]);
                var wildcardTable = ctx.opts.refName?.(wildcardId);
                var selectsMain = wildcardTable ? mainTableSelectAll(owner, stQuery, wildcardTable) : null;
                if ((selectsMain ?? /\.\s*\*/.test(stQuery)) && listTableHasField(ctx, wildcardId, head0)) return false;
            }
        }
        /* an accounting register's resource of a side is selected under its Russian suffix (Бух3: Хозрасчетный КоличествоДт is the list's КоличествоDr) */
        /* so are its account and extra dimensions (ExtDimensionDr1 is СубконтоДт1, AccountDr is СчетДт) */
        var side = /^(.+?)(Dr|Cr)(\d*)$/.exec(field.indexOf('.') < 0 ? field : ''), sideRu = side && ({ ExtDimension: 'Субконто', ExtDimensionType: 'ВидСубконто', Account: 'Счет' }[side[1]] || side[1]) + (side[2] === 'Dr' ? 'Дт' : 'Кт') + side[3];
        if (owner.avail && !owner.availFields && side && owner.avail[sideRu]) {
            var arProps = listProps(owner.rec);
            if (ctx.opts.refName && listHasMainTable(arProps) && /^AccountingRegister\./.test(String(ctx.opts.refName(String(arProps.MainTable[2])) || ''))) return false;
        }
        if (!ctx.opts.ext && !owner.mainTable && !owner.availFields && owner.avail && !owner.avail[field] &&
            chartDimensionProjected(ctx, owner, field)) return false;
        return !!owner.avail && !owner.avail[field] && !(ctx.opts.refName && field.indexOf('.') > 0 && (owner.avail[head0] || STD_FIELD_RUSSIAN[head0] && owner.avail[STD_FIELD_RUSSIAN[head0]]));
    }
    return !ctx.opts.refName;
}
/* the key of a column the form adds: the path before it without the row indexes {n, e67e2953…} of the tables on the way */
function addedKey(v, i) {
    return JSON.stringify(v.slice(1, i).filter(function (s) { return !(Array.isArray(s) && s.length === 2 && s[1] === 'e67e2953-cebe-4d97-bb93-12b17e6384f8'); }));
}
/* the standard tabular sections of an object by their codes in a data path, with the codes of their columns */
var STD_TABULAR_SECTIONS = {
    ChartOfAccounts: { '-12': 'ExtDimensionTypes', columns: { '-12': 'LineNumber', '-13': 'ExtDimensionType', '-14': 'Predefined', '-15': 'TurnoversOnly' } },
    ChartOfCalculationTypes: { '-10': 'BaseCalculationTypes', '-20': 'DisplacingCalculationTypes', '-30': 'LeadingCalculationTypes', columns: { '-100': 'LineNumber', '-101': 'CalculationType', '-102': 'Predefined' } }
};
function chartDimensionProjected(ctx, owner, field) {
    var localized = { ExtDimensionType: 'ВидСубконто', TurnoversOnly: 'ТолькоОбороты' }[field];
    if (!localized || !owner.avail[localized] || !ctx.opts.objectExists || !owner.queryText) return false;
    var select = legacyListQuerySelect(owner, owner.queryText);
    var sources = (select?.from || []).flatMap(function (source) { return [source].concat(source.joins || []); });
    return sources.some(function (entry) {
        var name = entry.source?.type === 'Table' && entry.source.name?.split('.');
        if (name?.length !== 3 || QUERY_TABLE_NAMES.get(name[0].toLowerCase()) !== 'ChartOfAccounts' ||
            !/^(?:ВидыСубконто|ExtDimensionTypes)$/i.test(name[2]) || !ctx.opts.objectExists('ChartOfAccounts.' + name[1])) return false;
        var alias = (entry.alias || name[2]).toLowerCase();
        return select.fields.some(function (column) {
            var member = column.expression?.type === 'CompoundIdentifier' && column.expression.parts;
            return member?.length === 2 && member[0].toLowerCase() === alias && member[1] === localized &&
                (!column.alias || column.alias === localized);
        });
    });
}
function standardTabular(ctx, owner, code) {
    if (!/^-\d+$/.test(code) || !ctx.opts.typeName || !Array.isArray(owner.rec) || !Array.isArray(owner.rec[5])) return null;
    var ids = JSON.stringify(owner.rec[5]).match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g) || [];
    if (ids.length !== 1) return null;
    var m = /^cfg:(\w+?)Object\./.exec(ctx.opts.typeName(ids[0]) || ''), k = m && STD_TABULAR_SECTIONS[m[1]];
    return k && k[code] ? { name: k[code], columns: k.columns } : null;
}
var CORRESPONDENCE_CODES = { '-6': 'AccountDr', '-7': 'AccountCr' };
var EXT_DIMENSION_SIDES ={ '1ab44b24-3315-40a9-b495-f1f1227ac205': 'ExtDimensionDr', 'f77758c9-9fcd-490f-9bbd-1e446541f536': 'ExtDimensionCr' };
var ACCOUNTING_DIMENSION_FAMILIES = {
    ExtDimension: '91162600-3161-4326-89a0-4a7cecd5092a',
    ExtDimensionType: 'b3b48b29-d652-47ab-9d21-7e06768c31b5'
};
function accountingDimensionSlot(name) {
    var match = /^(ExtDimension(?:Type)?)([1-9][0-9]*)$/.exec(name);
    if (!match || !Number.isSafeInteger(+match[2])) return null;
    return [String(+match[2] - 1), ACCOUNTING_DIMENSION_FAMILIES[match[1]]];
}
function accountingDimensionName(slot) {
    if (!Array.isArray(slot) || slot.length !== 2 || !/^(?:0|[1-9][0-9]*)$/.test(slot[0])) return null;
    var number = +slot[0] + 1;
    if (!Number.isSafeInteger(number)) return null;
    var family = Object.keys(ACCOUNTING_DIMENSION_FAMILIES).find(function (name) { return ACCOUNTING_DIMENSION_FAMILIES[name] === slot[1]; });
    return family ? family + number : null;
}
function attrTypeName(ctx, owner) {
    if (!ctx.opts.typeName || !Array.isArray(owner.rec) || !Array.isArray(owner.rec[5])) return '';
    var ids = JSON.stringify(owner.rec[5]).match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g) || [];
    return ids.length === 1 ? ctx.opts.typeName(ids[0]) || '' : '';
}
function correspondenceField(ctx, type, p) {
    if (p.length === 1 && p[0] === '-60001' && /^(?:cfg:)?(?:Information|Accounting)RegisterRecordSet\./.test(type || '')) return 'Filter';
    var t = /^cfg:AccountingRegisterRecordSet\.(.+)$/.exec(type || '');
    if (!t) return null;
    if (p.length === 1) return CORRESPONDENCE_CODES[String(p[0])] || null;
    if (!/^\d+$/.test(String(p[0]))) return null;
    var dimension = accountingDimensionName(p);
    if (dimension) return dimension;
    var side = EXT_DIMENSION_SIDES[String(p[1])];
    if (side) return side + (+p[0] + 1);
    if (p[0] !== '2' && p[0] !== '3' || !ctx.opts.refName) return null;
    var m = /^AccountingRegister\.([^.]+)\.(?:Dimension|Resource)\.([^.]+)$/.exec(ctx.opts.refName(String(p[1])) || '');
    return m && m[1] === t[1] ? m[2] + (p[0] === '2' ? 'Dr' : 'Cr') : null;
}
var FOREIGN_KINDS = /^(Catalog|Document|DataProcessor|ChartOfCharacteristicTypes|ChartOfAccounts|ChartOfCalculationTypes|ExchangePlan|BusinessProcess|Task)$/;
function foreignMember(ctx, owner, id) {
    var pattern = owner && Array.isArray(owner.rec) && owner.rec[5];
    if (!Array.isArray(pattern)) return false;
    if (isStr(pattern[0]) && pattern[0].s === 'Pattern' && pattern.length > 1 &&
        pattern.slice(1).every(function (type) {
            return Array.isArray(type) && isStr(type[0]) && /^(B|D|N|S)$/.test(type[0].s);
        })) return true;
    if (!ctx.opts.refName || !ctx.opts.typeName) return false;
    var ids = JSON.stringify(pattern).match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g) || [];
    if (ids.length !== 1) return false;
    var t = /^cfg:(\w+?)(?:Ref|Object)\.([^.]+)$/.exec(ctx.opts.typeName(ids[0]) || ''), m = /^(\w+)\.([^.]+)\.(?:Attribute|TabularSection)\.[^.]+$/.exec(ctx.opts.refName(id) || '');
    if (!t || !m || !FOREIGN_KINDS.test(t[1]) || !FOREIGN_KINDS.test(m[1])) return false;
    return t[1] !== m[1] || t[2] !== m[2];
}
/* The platform adds fields missing from the saved map after the largest ID,
 * in name order. An explicitly assigned alias is a field in its own right. */
function unmappedCurrentRowField(ctx, td, v) {
    if (ctx.opts.ext !== false || !ctx.opts.refName || !ctx.opts.tableHasField ||
        td[0] !== '1' || v[0] !== '2' || v[2]?.length !== 1) return null;
    var owner = ctx.attrs[String(td[1]?.[0])], id = Number(v[2][0]);
    if (!owner?.fields || !owner.manual || !owner.mainTable || !Number.isSafeInteger(id) || id <= 0 || owner.fields[id]) return null;
    if (!owner.reconstructedFields) {
        var props = listProps(owner.rec), tableId = String(props.MainTable[2]);
        var kind = String(ctx.opts.refName(tableId) || '').split('.')[0], query = props.QueryText?.[1]?.s;
        // 8.5 reconstructs the same fields when the form still uses the 8.3 record.
        if ((kind !== 'DocumentJournal' && (kind !== 'Document' || ctx.opts.v85 && !ctx.form83)) || props.MainTableCategory?.[1] !== '1' ||
            props.DynamicalDataSelection?.[1] !== '0' || !query || /\.\s*\*/.test(query)) return null;
        var aliases = new Set(), projected = Object.keys(queryFields(query, null, aliases));
        if (!projected.length) return null;
        var standard = function (name) {
            if (kind === 'DocumentJournal' && name === 'Тип') return 'Type';
            return Object.hasOwn(STD_FIELD_NAMES, name) ? STD_FIELD_NAMES[name] : name;
        };
        var normalized = new Set(projected.map(standard)), candidates = new Map();
        projected.forEach(function (name) { candidates.set(aliases.has(name) ? name : standard(name), aliases.has(name)); });
        ['Date', 'DeletionMark', 'Posted', 'Ref'].forEach(function (name) {
            if (!normalized.has(name) && ctx.opts.tableHasField(tableId, name)) candidates.set(name, false);
        });
        var stored = Object.values(owner.fields), exact = new Set(stored.map(function (name) { return name.toLowerCase(); }));
        var storedStandard = new Set(stored.map(function (name) { return standard(name).toLowerCase(); }));
        var available = Array.from(candidates).filter(function (entry) {
            var name = entry[0].toLowerCase();
            return !exact.has(name) && (entry[1] || !storedStandard.has(name));
        }).map(function (entry) { return entry[0]; }).sort();
        var largest = Object.keys(owner.fields).reduce(function (max, key) { return Math.max(max, Number(key) || 0); }, 0);
        owner.reconstructedFields = new Map(available.map(function (name, index) { return [largest + index + 1, name]; }));
    }
    return owner.reconstructedFields.get(id) || null;
}
function unmappedRegisterField(ctx, owner, id) {
    if (ctx.opts.ext !== false || !owner.fields || owner.manual || !owner.mainTable ||
        !ctx.opts.refName || !ctx.opts.tableMembers || !ctx.opts.tableFieldCase || !/^\d+$/.test(id)) return null;
    if (!owner.reconstructedRegisterFields) {
        var props = listProps(owner.rec), table = ctx.opts.refName(String(props.MainTable[2]));
        if (!/^InformationRegister\./.test(table || '') || props.MainTableCategory?.[1] !== '1') return null;
        var fields = ctx.opts.tableMembers(table);
        if (!fields) return null;
        var known = new Set(Object.values(owner.fields).map(function (name) { return name.toLowerCase(); }));
        var missing = Object.keys(fields).filter(function (name) { return !known.has(name); })
            .map(function (name) { return ctx.opts.tableFieldCase(table, name) || name; }).sort();
        var largest = Object.keys(owner.fields).reduce(function (max, key) { return Math.max(max, Number(key) || 0); }, 0);
        owner.reconstructedRegisterFields = new Map(missing.map(function (name, index) { return [largest + index + 1, name]; }));
    }
    return owner.reconstructedRegisterFields.get(Number(id)) || null;
}
function standardMemberOfTypes(resolve, ids, code) {
    var disabled = false;
    for (var i = 0; i < ids.length; i++) {
        var member = resolve(ids[i], code);
        if (member) return member;
        if (member === false) disabled = true;
    }
    return disabled ? false : null;
}
function inheritedAttributePath(ctx, path) {
    if (ctx.opts.version !== '2.22' || !Array.isArray(path) || (path[0] !== '1' && path[0] !== '2') ||
        !Array.isArray(path[1]) || path[1].length !== 1) return null;
    var id = String(path[1][0]), inherited = ctx.opts.parentAttributeNames?.[id];
    if (!inherited || ctx.attrs[id] || Object.values(ctx.attrs).some(function (attr) { return attr.name === inherited; })) return null;
    if (path[0] === '1') return inherited;
    var type = ctx.opts.parentAttributeTypes?.[id], step = path[2];
    if (!type || !Array.isArray(step)) return null;
    var member = ctx.opts.parentAttributeMembers?.[type]?.byCell[step.join(':')];
    return member ? inherited + '.' + member : null;
}
function dataPath(ctx, v, choiceLinkPath) {
    if (!Array.isArray(v) || !Array.isArray(v[1])) return null;
    /* the current row of a table: {n, {item id, form item source}, {column}…} → Items.<table>.CurrentData.<column> */
    if (v[1].length === 2 && v[1][1] === '02023637-7868-4a5f-8576-835a76e0c9ba' && +v[0] > 1) {
        var tn = ctx.items[String(v[1][0])], td = ctx.itemData[String(v[1][0])];
        if (!tn || !Array.isArray(td) || !(+td[0] > 0) || td === v) return null;
        var base = dataPath(ctx, td), full = base && dataPath(ctx, [String(+td[0] + +v[0] - 1)].concat(td.slice(1, +td[0] + 1), v.slice(2, +v[0] + 1)), choiceLinkPath);
        /* a dynamic list's field keeps its "~" and its second name after "~" (~Items.T.CurrentData.A~Items.T.CurrentData.Б: УправлениеДополнительнымиРеквизитами) */
        if (!base) return null;
        if (!full) {
            var restored = unmappedCurrentRowField(ctx, td, v);
            return restored ? 'Items.' + tn + '.CurrentData.' + restored : null;
        }
        var b = base.replace(/^~/, ''), tilde = full.charAt(0) === '~', halves = tilde ? full.slice(1).split('~') : [full];
        if (!tilde && ctx.opts.ext === false &&
            td[0] === '1' && v[0] === '2' && v[2]?.length === 1 && full === b + '.' + STD_FIELD_RUSSIAN.Ref) {
            var rowList = ctx.attrs[td[1][0]], rowProps = rowList?.mainTable && !rowList.manual && listProps(rowList.rec);
            var rowTable = rowProps && rowProps.MainTableCategory?.[1] === '1' && rowProps.MainTable[2];
            // The localized spelling is a separate saved field on a document list.
            if (rowTable && /^Document\./.test(ctx.opts.refName?.(rowTable) || '') &&
                ctx.opts.tableHasField && !ctx.opts.tableHasField(rowTable, STD_FIELD_RUSSIAN.Ref)) tilde = true;
        }
        if (!halves.every(function (h) { return h.indexOf(b + '.') === 0; })) return null;
        return halves.map(function (h) { return (tilde ? '~' : '') + 'Items.' + tn + '.CurrentData.' + h.slice(b.length + 1); }).join('');
    }
    var n = +v[0], parts = [], owner = null, ownerId = null, second = '', secondAt = -1, composerAt = -1, stdTab = null;
    for (var i = 1; i <= n; i++) {
        var p = v[i];
        if (!Array.isArray(p)) return null;
        // A type cache can know a member that the extension did not borrow.
        // Form paths still use the extension's active metadata namespace.
        if (ctx.opts.ext && p.length === 2 && ctx.opts.parentOnlyReference && ctx.opts.parentOnlyReference(String(p[1]))) return null;
        /* a column of a standard tabular section (a chart of accounts' ExtDimensionTypes): its own codes */
        if (stdTab && i === 3 && p.length === 1 && stdTab.columns[String(p[0])]) { parts.push(stdTab.columns[String(p[0])]); continue; }
        /* a field of a record set of an accounting register with correspondence: {2|3, member} its debit or credit side, {k, side} the k-th extra dimension */
        if (owner && (p.length === 2 || p.length === 1 && (p[0] === '-60001' || CORRESPONDENCE_CODES[String(p[0])]))) {
            var previousStep = v[i - 1];
            var registerObject = v[i - 2]?.length === 1 && v[i - 2][0] === '-8' && parts[parts.length - 2] === 'RegisterRecords';
            var setType = i === 2 ? attrTypeName(ctx, owner) : previousStep?.[0] === '0' && ctx.opts.recordSetType?.(previousStep[1], registerObject);
            var corr = correspondenceField(ctx, setType, p);
            if (corr) { parts.push(corr); continue; }
        }
        /* a standard tabular section of the attribute's own type, right after the attribute */
        if (i === 2 && p.length === 1 && owner && (stdTab = standardTabular(ctx, owner, String(p[0])))) { parts.push(stdTab.name); continue; }
        if (p.length === 1) {
            var id = String(p[0]);
            if (!owner) { owner = ctx.attrs[id]; if (!owner) return null; ownerId = id; parts.push(owner.name); continue; }
            var addedName = owner.addedNames && owner.addedNames[addedKey(v, i) + '/' + id];
            // A column of the attribute goes before one added to the same table under its number (УК: КлассыУсловийТрудаПоДолжностям).
            if (addedName && !(i === 2 && owner.columns[id])) { parts.push(addedName); continue; }
            /* a settings composer that is a member of the object: {0} the settings, then its part */
            var composerPart = composerAt > 0 ? composerStep(parts, composerAt, id) : null;
            if (composerPart) { parts.push(composerPart); continue; }
            if (i === 3 && VALUE_LIST_COLUMNS[id] && v[i - 1]?.length === 1 && owner.columns[v[i - 1][0]]) {
                // The final numeric slot belongs to the value list, even if the outer table reuses it.
                var column = owner.cols.find(function (item) { return String(item[1]) === String(v[i - 1][0]); });
                var types = column && patternTypeNames(ctx, column[5]);
                if (types?.length === 1 && types[0] === 'v8:ValueListType') {
                    parts.push(VALUE_LIST_COLUMNS[id]);
                    continue;
                }
            }
            if (owner.columns[id]) { parts.push(owner.columns[id]); continue; }
            /* a settings composer as the attribute itself */
            if (isSettingsComposer(owner)) {
                composerPart = composerStep(parts, 1, id);
                if (composerPart) { parts.push(composerPart); continue; }
            }
            /* the fixed columns of a value list */
            if (VALUE_LIST_COLUMNS[id] && isValueList(owner)) { parts.push(VALUE_LIST_COLUMNS[id]); continue; }
            if (i === 2 && STANDARD_BEGINNING_DATE_COLUMNS[id] && Array.isArray(owner.rec[5]) && owner.rec[5].some(function (v) {
                return Array.isArray(v) && v[1] === STANDARD_BEGINNING_DATE_TYPE;
            })) { parts.push(STANDARD_BEGINNING_DATE_COLUMNS[id]); continue; }
            if (i === 2 && STANDARD_PERIOD_COLUMNS[id] && isStandardPeriod(owner)) { parts.push(STANDARD_PERIOD_COLUMNS[id]); continue; }
            var throughRow = v[i - 1]?.[1] === COLLECTION_ROW_SOURCE;
            var memberStep = v[i - (throughRow ? 2 : 1)];
            var memberType = i > 2 && memberStep?.[0] === '0' && ctx.opts.metadataMemberType?.(memberStep[1]);
            var memberColumn = (!throughRow || memberType === 'v8:ValueListType') && METADATA_MEMBER_COLUMNS[memberType]?.[id];
            if (memberColumn) { parts.push(memberColumn); continue; }
            /* a value list as an attribute of a data processor (БСП: Объект.ОбъектыМетаданных.Presentation): its column, the last step */
            if (VALUE_LIST_COLUMNS[id] && i === n && i > 2 && Array.isArray(v[i - 1]) && v[i - 1].length === 2 && v[i - 1][0] === '0' && ctx.opts.refName &&
                /^DataProcessor\.[^.]+\.Attribute\.[^.]+$/.test(ctx.opts.refName(String(v[i - 1][1])) || '')) { parts.push(VALUE_LIST_COLUMNS[id]); continue; }
            /* the same of a value list the form adds as a column */
            if (VALUE_LIST_COLUMNS[id] && owner.addedValueLists && i > 2 && owner.addedValueLists[addedKey(v, i - 1) + '/' + v[i - 1][0]]) { parts.push(VALUE_LIST_COLUMNS[id]); continue; }
            if (GANTT_COLUMNS[id] && parts.length === 1 && isGanttChart(owner)) { parts.push(GANTT_COLUMNS[id]); continue; }
            /* the row count of a tabular section */
            if (id === '100000000') { parts.push('RowsCount'); continue; }
            /* a negative code: a standard attribute or a line number, named by the configuration */
            /* after a column of the form of a reference type: the standard attribute of that type */
            if (/^-\d+$/.test(id) && ctx.opts.memberOfType && i > 2 && Array.isArray(v[i - 1])) {
                var previous = v[i - 1], refCol;
                if (previous.length === 1) refCol = owner.cols.find(function (x) { return String(x[1]) === String(previous[0]); });
                if (previous[1] === '5bdad865-f2c5-434b-8041-ba4aad3b6687' && owner.addedRecords) {
                    refCol = owner.addedRecords[addedKey(v, i - 1) + '/' + previous[0]];
                }
                var refIds = refCol && refCol[5] ? JSON.stringify(refCol[5]).match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g) || [] : [];
                var refName = standardMemberOfTypes(ctx.opts.memberOfType, refIds, id);
                if (refName === false) return null;
                if (refName) { parts.push(refName); continue; }
            }
            /* The same metadata type owns standard attributes after the form attribute and its Ref. */
            if (/^-\d+$/.test(id) && ctx.opts.memberOfType && (i === 2 || parts.slice(1).every(function (part) { return part === 'Ref'; })) &&
                Array.isArray(owner.rec) && Array.isArray(owner.rec[5])) {
                var ownIds = JSON.stringify(owner.rec[5]).match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g) || [];
                var ownName = standardMemberOfTypes(ctx.opts.memberOfType, ownIds, id);
                if (ownName === false) return null;
                if (ownName) { parts.push(ownName); continue; }
            }
            /* right after a dynamic list: its own order and filter, not a standard attribute of a table */
            if (i === 2 && DYNAMIC_LIST_MEMBERS[id] && (owner.fields || isDynamicList(owner))) { parts.push(DYNAMIC_LIST_MEMBERS[id]); if (id === '-6') composerAt = parts.length; continue; }
            var listColumns = (i === 3 || i === 4 && v[3][1] === COLLECTION_ROW_SOURCE) && v[2].length === 1 &&
                (owner.fields || isDynamicList(owner)) && COMPOSER_COLUMNS[DYNAMIC_LIST_MEMBERS[v[2][0]]];
            if (listColumns && listColumns[id]) {
                parts.push(listColumns[id]);
                continue;
            }
            var standardMember = /^-\d+$/.test(id);
            if (standardMember && i === 2 && ctx.opts.externalObject) {
                var types = patternTypeNames(ctx, owner.rec?.[5]);
                if (types?.length === 1 && !types[0]) return null;
            }
            var sm = standardMember && ctx.opts.member ? ctx.opts.member(p, v[i - 1]) : null;
            /* a dynamic list over a register without a recorder: its -3 is the list's own grouping (ТоварныеОграничения in ERP) */
            if (sm === 'Recorder' && i === 2 && owner.fields && ctx.opts.tableHasField) {
                var grpProps = listProps(owner.rec);
                if (listHasMainTable(grpProps) && !ctx.opts.tableHasField(String(grpProps.MainTable[2]), 'Recorder')) sm = 'Group';
            }
            if (sm) { parts.push(sm); continue; }
            /* a document has no standard attribute of this code */
            if (id === '-8') { parts.push('RegisterRecords'); continue; }
            /* a column of a dynamic list kept by its main table: named by the field table of the list */
            /* without the configuration (an external object) every field of the list is written with a tilde, a standard one with its name in the other language too */
            if (owner.fields && owner.fields[id]) {
                var fieldName = owner.fields[id], fieldTilde = listTilde(ctx, owner, fieldName);
                var secondaryName = owner.fields.$second[id];
                var projectedCase = i === 2 && projectedListFieldCase(ctx, owner, fieldName, secondaryName);
                var renamed = i === 2 && !projectedCase && renamedStandardListField(ctx, owner, fieldName);
                if (projectedCase) {
                    fieldName = projectedCase;
                    fieldTilde = false;
                } else if (renamed) {
                    // A saved alternative name can resolve the field when the query omits its primary name.
                    if (renamed === 'alias' && secondaryName && Object.hasOwn(owner.avail || {}, secondaryName)) {
                        fieldName = secondaryName;
                        fieldTilde = false;
                    } else {
                        fieldTilde = true;
                    }
                }
                var referencePath = projectedListReferencePath(ctx, owner, fieldName);
                if (referencePath === false) fieldTilde = true;
                // The second entry of the same name in the field table is not the query's field.
                var firstField = owner.fields.$firstId?.get(owner.fields[id]);
                if (i === 2 && owner.manual && ctx.opts.ext === false && ctx.opts.refName && firstField && firstField !== id) fieldTilde = true;
                if (!fieldTilde) fieldName = referencePath || listImplicitCatalogField(ctx, owner, fieldName) || fieldName;
                if (fieldTilde) parts[0] = '~' + owner.name;
                /* a nested field is named in the table by its whole path from the list (its second name then belongs to the folded path) */
                if (parts.length > 1 && owner.fields[id].indexOf(parts.slice(1).join('.') + '.') === 0) {
                    /* the folded step's second name goes on with the rest of the path (~Список.Ref.БР_Статус~Список.Ссылка.БР_Статус) */
                    if (second && secondAt === parts.length) { second += owner.fields[id].slice(parts.slice(1).join('.').length); secondAt = 2; }
                    parts.length = 1;
                }
                if ((!ctx.opts.refName || fieldTilde) && (!owner.manual || (ctx.opts.refName || owner.mainTable) && STD_FIELD_ENGLISH[owner.fields[id]]) && secondaryName) { second = '~' + owner.name + '.' + secondaryName; secondAt = parts.length + 1; }
                parts.push(fieldName); continue;
            }
            var recovered = i === 2 && unmappedRegisterField(ctx, owner, id);
            if (recovered) { parts.push(recovered); continue; }
            return null;
        }
        /* the totals of a column {101000000, column}: written as Total + the column */
        /* a row of a collection by its index: {n, e67e2953…} → [n] */
        if (p.length === 2 && p[1] === COLLECTION_ROW_SOURCE && /^\d+$/.test(String(p[0])) && parts.length) { parts[parts.length - 1] += '[' + p[0] + ']'; continue; }
        /* a column the form adds to a tabular section of the object: {n, 5bdad865…} */
        if (p.length === 2 && p[1] === '5bdad865-f2c5-434b-8041-ba4aad3b6687' && owner && owner.addedNames) {
            var addedColumn = owner.addedNames[addedKey(v, i) + '/' + p[0]];
            if (addedColumn) { parts.push(addedColumn); continue; }
        }
        if (p.length === 2 && p[0] === '0' && p[1] === REPORT_COMPOSER) { parts.push('SettingsComposer'); composerAt = parts.length; continue; }
        var tot = p[0] === '101000000' && p.length === 2;
        var member =ctx.opts.member ? ctx.opts.member(tot ? ['0', p[1]] : p, v[i - 1]) : null;
        if (!member) return null;
        /* right after an attribute of one reference or object type: a member of another object is not its member (the export writes the path raw) */
        if (i === 2 && !tot && p[0] === '0' && foreignMember(ctx, owner, String(p[1]))) return null;
        if (choiceLinkPath && i > 2 && !tot && p[0] === '0' && ctx.opts.refName && ctx.opts.tabular?.(v[i - 1])) {
            var section = ctx.opts.refName(String(v[i - 1][1])), column = ctx.opts.refName(String(p[1]));
            var sectionMarker = '.TabularSection.';
            var sectionOwner = section && section.slice(0, section.lastIndexOf(sectionMarker) + sectionMarker.length);
            // A matching column name in a different metadata object does not resolve this UUID.
            if (sectionOwner && column && column.indexOf(sectionOwner) !== 0) return null;
        }
        parts.push(tot ? 'Total' + member : member);
        /* an attribute of the object whose only type is a settings composer: the composer's steps follow */
        if (!tot && (ctx.opts.composer && ctx.opts.composer(p) || ctx.opts.isComposer && p.length === 2 && ctx.opts.isComposer(String(p[1])))) composerAt = parts.length;
    }
    return parts.join('.') + (second && secondAt === parts.length ? second : '');
}

/* Properties 8.5 writes at their default value (8.3 leaves them out). */
/* Values the generated rules lack (seen in exports). */
/* Rules the generated table lacks (found by comparing records with exports). */
/* 8.5 fields: cell 59 holds the state, 3 = written as true (1, 2 and 0 are not written; 637 fields of the four kinds agree) */
var AUTO_EDIT_85 = { v85: true, raw: true, multi: [[59]], base: '1', skip: ['0', '2'], values: { '3': 'true', 'undefined': 'true' }, unsetWhen: { at: [26], eq: '2' } };
var WIDTH_IN_CARD_85 = { v85: true, raw: true, rawVersion: '48', at: [64], base: '0',
    values: { '0': 'Auto', '1': 'Full', '2': 'Half' } };
var AUTO_WIDTH_IN_TABLE_85 = { v85: true, raw: true, rawVersion: '48', at: [68], base: '0',
    values: { '0': 'Auto', '1': 'ByData', '2': 'None', '3': 'ByDataAndTitle' } };
var BACK_PICTURE_EFFECT_85 = { '0': 'Auto', '1': 'None', '2': 'Semitransparency', '3': 'SemitransparencyAndBlur' };
/* 8.5 fields in a table: cells 69 and 70 hold how a cell hyperlink shows (0 not written) */
var CELL_HYPERLINK_85 = {
    CellHyperlinkRepresentation: { v85: true, raw: true, multi: [[69]], base: '0', skip: ['undefined'], values: { '0': 'Auto', '1': 'Show', '2': 'DontShow' }, unrecorded: { line: '<CellHyperlink>true</CellHyperlink>', value: 'Show' } },
    CellHyperlinkDisplayVariant: { v85: true, raw: true, multi: [[70]], base: '0', skip: ['undefined'], values: { '0': 'Auto', '1': 'Always', '2': 'OnRowHover' }, unrecorded: { line: '<CellHyperlink>true</CellHyperlink>', value: 'Always' } }
};
var GROUP_CURRENT_ROW_USE = { base: '2', values: { '0': 'Use', '1': 'DontUse', '2': 'Auto' } };
var MARK_REQUIRED_COMPLETE_85 = { v85: true, raw: true, multi: [[57]], base: '2', skip: ['undefined'],
    values: { '0': 'false', '1': 'true' } };
function fieldSizeLimits(first) {
    return {
        AutoMaxWidth: { at: [39, first], base: '1', values: { '0': 'false' } },
        MaxWidth: { at: [39, first + 1], base: '0', numeric: true },
        MinWidth: { at: [39, first + 2], base: '0', numeric: true },
        AutoMaxHeight: { at: [39, first + 3], base: '1', values: { '0': 'false' } },
        MaxHeight: { at: [39, first + 4], base: '0', numeric: true }
    };
}
var EXTRA_RULES = {
    Form: {
        Customizable: { at: [14], base: '1', values: { '0': 'false' } },
        WindowViewMode: { v85: true, raw: true, rawVersion: '59', at: [52], base: '0',
            xsiType: 'lf:FormWindowViewMode', values: { '1': 'InMainWindow', '2': 'InDialogWindow' } },
        ShowCommandBar: { v85: true, at: [17], base: '1', values: { '0': 'false', '2': 'true', '3': 'true' } },
        ChildItemsTitleLocation: { v85: true, raw: true, rawVersion: '59', at: [55], base: '0', values: { '1': 'Left', '2': 'LeftIfPossible', '3': 'Top' } },
        /* the last cell of a form of version 59 (UNF85: 12 Compact 2, 1 NormalIfPossible 3, 103 without it 0) */
        /* the title of a form of version 59 shown on purpose: cell 57 (UNF85: 2430 true 1, 118 false 0, 3977 not set 2); the build's
         * name for ShowTitle of 8.5 (the rule of 8.3 keeps cell 40), the export reads the cell itself */
        ShowTitle85: { v85: true, raw: true, rawVersion: '59', at: [57], base: '2', values: { '0': 'false', '1': 'true' } },
        ScaleVariant: { v85: true, raw: true, rawVersion: '59', at: [58], base: '0', values: { '2': 'Compact', '3': 'NormalIfPossible' } }
    },
    /* the background of a picture decoration (UNF85: 83 ShowAndIncreaseSize 2, 6 ShowAndDontIncreaseSize 3, 1 DontShow 1, 5646 without it 0) */
    PictureDecoration: { BackgroundShowMode: { v85: true, raw: true, at: [18, 13], base: '0',
        values: { '1': 'DontShow', '2': 'ShowAndIncreaseSize', '3': 'ShowAndDontIncreaseSize' } } },
    InputField: { TextSize: { v85: true, raw: true, multi: [[39, 69]], base: '1', skip: ['undefined'], values: { '0': 'Enlarged', '1': 'Normal', '2': 'Reduced' } },
        AppearanceInCard: { v85: true, raw: true, rawVersion: '48', at: [62], base: '0', values: { '0': 'Auto', '1': 'Extended' } },
        Mask: { at: [39, 18], base: '""' }, ExtendedEditMultipleValues: { at: [39, 65], base: '0', values: { '1': 'true' } }, MarkRequiredComplete: Object.assign({}, MARK_REQUIRED_COMPLETE_85, { older: { below: 48, at: [39, 31], values: MARK_REQUIRED_COMPLETE_85.values } }), CellHyperlinkRepresentation: CELL_HYPERLINK_85.CellHyperlinkRepresentation, CellHyperlinkDisplayVariant: CELL_HYPERLINK_85.CellHyperlinkDisplayVariant },
    CheckBoxField: {
        MarkRequiredComplete: MARK_REQUIRED_COMPLETE_85,
        HorizontalStretch: { v85: true, raw: true, rawVersion: '48', at: [39, 14], base: '2', values: { '0': 'false', '1': 'true' } },
        CellHyperlinkRepresentation: CELL_HYPERLINK_85.CellHyperlinkRepresentation, CellHyperlinkDisplayVariant: CELL_HYPERLINK_85.CellHyperlinkDisplayVariant,
        TumblerRepresentation: { v85: true, raw: true, rawVersion: '48', at: [39, 13], base: '0',
            values: { '0': 'Auto', '1': 'Text', '2': 'Picture' } }
    },
    RadioButtonField: {
        MarkRequiredComplete: MARK_REQUIRED_COMPLETE_85,
        HorizontalStretch: { v85: true, raw: true, at: [39, 14], base: '2', values: { '0': 'false', '1': 'true' } },
        TumblerRepresentation: { v85: true, raw: true, at: [39, 12], base: '0',
            values: { '0': 'Auto', '1': 'Text', '2': 'Picture' } },
        Orientation: { v85: true, raw: true, at: [39, 13], base: '1',
            values: { '0': 'Horizontal', '1': 'Vertical', '2': 'HorizontalIfPossible' } }
    },
    UsualGroup: {
        CurrentRowUse: Object.assign({ raw: true, at: [20, 25] }, GROUP_CURRENT_ROW_USE),
        CardRepresentationType: { v85: true, raw: true, rawVersion: '22', at: [20, 34], base: '0', values: { '0': 'Usual', '1': 'Group' } },
        BackPictureEffect: { v85: true, raw: true, rawVersion: '22', at: [20, 30], base: '0', values: BACK_PICTURE_EFFECT_85 },
        ChildItemsTitleLocation: { v85: true, raw: true, rawVersion: '22', at: [20, 39], base: '0',
            values: { '0': 'Auto', '1': 'Left', '2': 'LeftIfPossible', '3': 'Top' } },
        ScrollOnCompress: { v85: true, raw: true, multi: [[20, 38]], base: '2',
            skip: ['undefined'], values: { '0': 'false', '1': 'true' } },
        Hyperlink: { v85: true, raw: true, at: [20, 31], base: '0', values: { '0': 'false', '1': 'true' } }
    },
    Popup: { Importance: { v85: true, raw: true, at: [20, 9], base: '1',
        values: { '0': 'Main', '1': 'Normal', '2': 'Supplementary' } } },
    ColumnGroup: { FixInCard: { v85: true, raw: true, at: [20, 13], base: '2', values: { '0': 'false', '1': 'true' } }, ShowInCard: { v85: true, raw: true, at: [20, 12], base: '1', values: { '0': 'false' } }, ShowTitleInCard: { v85: true, raw: true, at: [20, 14], base: '2',
        values: { '0': 'false', '1': 'true' } } },
    CommandBar: { AppearanceMode: { v85: true, raw: true, at: [20, 3], base: '0',
        values: { '1': 'CommandBar', '2': 'UsualGroup' } } },
    FormattedDocumentField: Object.assign(fieldSizeLimits(11), { Title: RULES.InputField.Title, ToolTip: RULES.InputField.ToolTip, TitleLocation: RULES.InputField.TitleLocation, ReadOnly: RULES.InputField.ReadOnly,
        Width: { at: [39, 1], base: '50', numeric: true }, Height: { at: [39, 2], base: '10', numeric: true },
        HorizontalStretch: { at: [39, 3], base: '1', values: { '0': 'false' } }, VerticalStretch: { at: [39, 4], base: '1', values: { '0': 'false' } } }),
    /* a planner field: its block 39 starts 1, width, height, stretches, then its events (ЗУП 8.5: 50 × 15 written as Height 15
     * alone; the default height taken as the chart's 10) */
    PlannerField: { SkipOnInput: { at: [15], base: '2', values: { '0': 'false', '1': 'true' } }, Title: RULES.InputField.Title, TitleLocation: RULES.InputField.TitleLocation,
        Width: { at: [39, 1], base: '50', numeric: true }, Height: { at: [39, 2], base: '10', numeric: true },
        Visible: { at: [42], base: '1', values: { '0': 'false', '1': 'true' } },
        EnableStartDrag: { at: [39, 5], base: '0', values: { '0': 'false', '1': 'true' } },
        EnableDrag: { at: [39, 6], base: '0', values: { '0': 'false', '1': 'true' } },
        TimeScaleItemHyperlink: { at: [39, 8], base: '0', values: { '0': 'false', '1': 'true' } },
        DimensionItemHyperlink: { at: [39, 9], base: '0', values: { '0': 'false', '1': 'true' } },
        HorizontalStretch: { at: [39, 3], base: '1', values: { '0': 'false' } }, VerticalStretch: { at: [39, 4], base: '1', values: { '0': 'false' } } },
    /* a period field keeps its stretches after its font, colour and border (ВитринаЭлементов: 30 × 16) */
    PeriodField: { Title: RULES.InputField.Title, TitleLocation: RULES.InputField.TitleLocation, Width: { at: [39, 1], base: '0', numeric: true }, Height: { at: [39, 2], base: '0', numeric: true },
        HorizontalStretch: { at: [39, 6], base: '1', values: { '0': 'false' } }, VerticalStretch: { at: [39, 7], base: '1', values: { '0': 'false' } } },
    CalendarField: Object.assign(fieldSizeLimits(19), { Title: RULES.InputField.Title, TitleLocation: RULES.InputField.TitleLocation,
        Width: { at: [39, 1], base: '16', numeric: true }, Height: { at: [39, 2], base: '9', numeric: true },
        HorizontalStretch: { at: [39, 3], base: '1', values: { '0': 'false' } }, VerticalStretch: { at: [39, 4], base: '1', values: { '0': 'false' } },
        SelectionMode: { at: [39, 5], base: '0', values: { '0': 'Single', '1': 'Multiple', '2': 'Interval' } },
        ShowCurrentDate: { at: [39, 6], base: '1', values: { '0': 'false' } },
        CalendarNavigation: { at: [39, 7], base: '1', values: { '0': 'false', '1': 'true' } },
        /* the shown period: a date as yyyymmddhhmmss, midnight of year 1 when unset */
        BeginOfRepresentationPeriod: { at: [39, 8], base: '00010101000000', date: true },
        EndOfRepresentationPeriod: { at: [39, 9], base: '00010101000000', date: true },
        EnableStartDrag: { at: [39, 12], base: '0', values: { '1': 'true' } },
        EnableDrag: { at: [39, 13], base: '0', values: { '1': 'true' } },
        ShowMonthsPanel: { at: [39, 15], base: '0', values: { '1': 'true' } },
        WidthInMonths: { at: [39, 16], base: '1', numeric: true }, HeightInMonths: { at: [39, 17], base: '1', numeric: true } }),
    TrackBarField: Object.assign(fieldSizeLimits(13), { HorizontalAlign: RULES.InputField.HorizontalAlign, Title: RULES.InputField.Title, TitleLocation: RULES.InputField.TitleLocation, ToolTip: RULES.InputField.ToolTip,
        Width: { at: [39, 1], base: '32', numeric: true }, Height: { at: [39, 2], base: '2', numeric: true },
        HorizontalStretch: { at: [39, 3], base: '1', values: { '0': 'false' } }, VerticalStretch: { at: [39, 4], base: '0', values: { '1': 'true' } },
        /* the bounds in cells 5 and 6 of the block (0 and 100 by default), the warning as an input field's (Битрикс24: 1 and 72, 7) */
        MinValue: { at: [39, 5], base: '0', numeric: true }, MaxValue: { at: [39, 6], base: '100', numeric: true },
        /* the steps and the marking: cells 7, 9, 10, 11 (1, 10, 5, 2 by default: ВитринаЭлементов Реквизит1 and Переключатель3; all 0 in Ползунок) */
        Step: { at: [39, 7], base: '1', numeric: true }, LargeStep: { at: [39, 9], base: '10', numeric: true }, MarkingStep: { at: [39, 10], base: '5', numeric: true },
        MarkingAppearance: { at: [39, 11], base: '2', values: { '0': 'DontShow', '1': 'TopLeft', '3': 'BothSides' } },
        ToolTipRepresentation: RULES.InputField.ToolTipRepresentation,
        WarningOnEditRepresentation: RULES.InputField.WarningOnEditRepresentation }),
    LabelField: { UseCopy: { v85: true, raw: true, multi: [[39, 20]], base: '2', skip: ['undefined'], values: { '0': 'false', '1': 'true' } }, CellHyperlinkRepresentation: CELL_HYPERLINK_85.CellHyperlinkRepresentation, CellHyperlinkDisplayVariant: CELL_HYPERLINK_85.CellHyperlinkDisplayVariant },
    PictureField: { BackgroundShowMode: { v85: true, raw: true, at: [39, 24], base: '0',
        values: { '1': 'DontShow', '2': 'ShowAndIncreaseSize', '3': 'ShowAndDontIncreaseSize' } },
        CellHyperlinkRepresentation: CELL_HYPERLINK_85.CellHyperlinkRepresentation, CellHyperlinkDisplayVariant: CELL_HYPERLINK_85.CellHyperlinkDisplayVariant },
    /* the scroll bars of a spreadsheet field: cells 28 and 29 of the block 39 (0 off, 1 on, 2 the default); learned from 103 fields of the pairs */
    SpreadSheetDocumentField: { Protection: { at: [39, 10], base: '0', values: { '1': 'true' } },
        CellActionsButtonViewMode: { v85: true, raw: true, rawVersion: '48', at: [39, 32], base: '0',
            values: { '0': 'Auto', '1': 'DontShow', '2': 'ShowOnHover' } },
        /* the multiple selection panel: the last cell 33 of the block 39 (ibcmd 8.5.4 oracle: DontShow 1, ShowOnMultipleSelection 2, ShowAlways 3) */
        SpreadsheetDocumentMultipleSelectionPanelViewMode: { v85: true, raw: true, rawVersion: '48', at: [39, 33], base: '0',
            values: { '0': 'Auto', '1': 'DontShow', '2': 'ShowOnMultipleSelection', '3': 'ShowAlways' } },
        AutoMaxWidth: { at: [39, 20], base: '1', values: { '0': 'false', '1': 'true' } }, MaxWidth: { at: [39, 21], base: '0' },
        AutoMaxHeight: { at: [39, 23], base: '1', values: { '0': 'false', '1': 'true' } }, MaxHeight: { at: [39, 24], base: '0' },
        EnableStartDrag: { at: [39, 16], base: '1', values: { '0': 'false' } }, EnableDrag: { at: [39, 17], base: '1', values: { '0': 'false' } }, Width: { at: [39, 1], base: '50' }, Height: { at: [39, 2], base: '10' }, HorizontalStretch: { at: [39, 3], base: '1', values: { '0': 'false' } }, VerticalStretch: { at: [39, 4], base: '1', values: { '0': 'false' } },
        VerticalScrollBar: { at: [39, 28], base: '2', values: { '0': 'false', '1': 'true' } }, HorizontalScrollBar: { at: [39, 29], base: '2', values: { '0': 'false', '1': 'true' } },
        Output: { at: [39, 12], base: '0', values: { '1': 'Enable', '2': 'Disable' } }, ViewScalingMode: { at: [39, 19], base: '0', values: { '0': 'Auto', '1': 'Normal', '2': 'Large' } },
        ShowGrid: { at: [39, 5], base: '0', values: { '1': 'true' } }, ShowHeaders: { at: [39, 6], base: '0', values: { '1': 'true' } }, Edit: { at: [39, 13], base: '0', values: { '0': 'false', '1': 'true' } },
        /* names of cells and of rows and columns: cells 25 and 26 (УТ11 1 and 1, ЗУП 2 and 3 of 635 fields, as in the exports) */
        ShowCellNames: { at: [39, 25], base: '0', values: { '1': 'true' } }, ShowRowAndColumnNames: { at: [39, 26], base: '0', values: { '1': 'true' } } },
    /* a chart: block 39 starts its version, width, height and stretches (ВитринаЭлементов: 30 × 8 not stretched; the defaults 50 × 10) */
    ChartField: { Title: RULES.InputField.Title, TitleLocation: RULES.InputField.TitleLocation, Width: { at: [39, 1], base: '50', numeric: true }, Height: { at: [39, 2], base: '10' },
        HorizontalStretch: { at: [39, 3], base: '1', values: { '0': 'false' } }, VerticalStretch: { at: [39, 4], base: '1', values: { '0': 'false' } },
        AutoMaxWidth: { at: [39, 6], base: '1', values: { '0': 'false' } }, MaxWidth: { at: [39, 7], base: '0', numeric: true },
        AutoMaxHeight: { at: [39, 9], base: '1', values: { '0': 'false' } } },
    /* a graphical schema field: width and height in cells 1 and 2 of the block 39 (the platform defaults 50 × 10; БСП: КартаМаршрута 80 × 15) */
    /* its stretches are the last cells, 12 and 13 (1 in every learned record, 0 in ВитринаЭлементов) */
    GraphicalSchemaField: { Width: { at: [39, 1], base: '50' }, Height: { at: [39, 2], base: '10' },
        Output: { at: [39, 3], base: '0', values: { '0': 'Auto', '1': 'Enable', '2': 'Disable' } },
        AutoMaxWidth: { at: [39, 7], base: '1', values: { '0': 'false' } }, MaxWidth: { at: [39, 8], base: '0', numeric: true },
        AutoMaxHeight: { at: [39, 10], base: '1', values: { '0': 'false' } }, MaxHeight: { at: [39, 11], base: '0', numeric: true },
        HorizontalStretch: { at: [39, 12], base: '1', values: { '0': 'false' } }, VerticalStretch: { at: [39, 13], base: '1', values: { '0': 'false' } }, Edit: { at: [39, 4], base: '1', values: { '0': 'false' } } },
    /* an HTML field: width and height in cells 1 and 2 of the block 39 (50 × 10 by default; 16 fields of the EPF pairs) */
    HTMLDocumentField: { Width: { at: [39, 1], base: '50' }, Height: { at: [39, 2], base: '10' },
        Output: { at: [39, 4], base: '0', values: { '1': 'Enable', '2': 'Disable' } },
        AutoMaxWidth: { at: [39, 6], base: '1', values: { '0': 'false' } }, MaxWidth: { at: [39, 7], base: '0' },
        AutoMaxHeight: { at: [39, 9], base: '1', values: { '0': 'false' } }, MaxHeight: { at: [39, 10], base: '0' },
        HorizontalStretch: { at: [39, 11], base: '1', values: { '0': 'false' } }, VerticalStretch: { at: [39, 12], base: '1', values: { '0': 'false' } } },
    /* the PDF document field (8.5) keeps its size and stretch in the same cells as the HTML one */
    PDFDocumentField: { Width: { at: [39, 1], base: '50' }, Height: { at: [39, 2], base: '10' }, HorizontalStretch: { at: [39, 11], base: '1', values: { '0': 'false' } },
        VerticalStretch: { at: [39, 12], base: '1', values: { '0': 'false' } }, ViewStatusLocation: { at: [39, 13], base: '0', values: { '1': 'None' } } },
    RepresentableDocumentField: { Width: { at: [39, 1], base: '50', numeric: true }, Height: { at: [39, 2], base: '10', numeric: true },
        Output: { at: [39, 4], base: '0', values: { '1': 'Enable', '2': 'Disable' } },
        AutoMaxWidth: { at: [39, 6], base: '1', values: { '0': 'false' } }, MaxWidth: { at: [39, 7], base: '0', numeric: true },
        MinWidth: { at: [39, 8], base: '0', numeric: true },
        AutoMaxHeight: { at: [39, 9], base: '1', values: { '0': 'false' } }, MaxHeight: { at: [39, 10], base: '0', numeric: true },
        HorizontalStretch: { at: [39, 11], base: '1', values: { '0': 'false' } }, VerticalStretch: { at: [39, 12], base: '1', values: { '0': 'false' } } },
    /* a text document field: the same cells, 50 × 10 */
    TextDocumentField: { Output: { at: [39, 5], base: '0', values: { '1': 'Enable', '2': 'Disable' } }, Width: { at: [39, 1], base: '50' }, Height: { at: [39, 2], base: '10' }, HorizontalStretch: { at: [39, 3], base: '1', values: { '0': 'false' } }, VerticalStretch: { at: [39, 4], base: '1', values: { '0': 'false' } },
        /* cells 10, 11, 13 (УТ11 and ЗУП: 7 false, 3 widths, 6 false of 118 fields, as in the exports) */
        AutoMaxWidth: { at: [39, 10], base: '1', values: { '0': 'false' } }, MaxWidth: { at: [39, 11], base: '0' }, AutoMaxHeight: { at: [39, 13], base: '1', values: { '0': 'false' } }, MaxHeight: { at: [39, 14], base: '0', numeric: true } },
    /* a progress bar: width and height in cells 1 and 2 of the block 39 (32 × 1 by default), the percent shown in cell 9 */
    /* VerticalStretch in cell 4 and MaxWidth in cell 12 of the block (ОтправкаУведомлений…, ФормированиеДокументовБанковскойКомиссии: Designer's dumps) */
    ProgressBarField: { Width: { at: [39, 1], base: '32' }, Height: { at: [39, 2], base: '1' }, ShowPercent: { at: [39, 9], base: '0', values: { '1': 'true' } },
        Representation: { at: [39, 8], base: '1', values: { '0': 'Broken', '1': 'Smooth', '2': 'BrokenTilt' } },
        VerticalStretch: { at: [39, 4], base: '0', values: { '1': 'true' } }, MaxWidth: { at: [39, 12], base: '0' }, AutoMaxWidth: { at: [39, 11], base: '1', values: { '0': 'false' } },
        /* the height's limits after the width's: cells 14 and 15 (ВитринаЭлементов Индикатор: 0, as AutoMaxWidth in 11) */
        AutoMaxHeight: { at: [39, 14], base: '1', values: { '0': 'false' } }, MaxHeight: { at: [39, 15], base: '0' },
        /* stretched across by default (cell 3), the bounds in cells 5 and 6 as a track bar's (Битрикс24: three bars of 0 to 500000) */
        HorizontalStretch: { at: [39, 3], base: '1', values: { '0': 'false' } },
        MinValue: { at: [39, 5], base: '0', numeric: true }, MaxValue: { at: [39, 6], base: '100', numeric: true } },
    Table: {
        MarkRequiredComplete: { v85: true, raw: true, rawVersion: '73', at: [106], base: '2', values: { '0': 'false', '1': 'true' } },
        MobileDeviceTableType: { v85: true, raw: true, rawVersion: '73', at: [107], base: '0', values: { '1': 'List', '2': 'Cards' } },
        HierarchyPanelLocation: { v85: true, raw: true, rawVersion: '73', at: [95], base: '0', values: { '1': 'None' } },
        /* saving the colours set by the user: cell 96 (ibcmd 8.5.4 oracle: ForUser 1, ByKeyForUser 2, DontUse 3) */
        SaveColors: { v85: true, raw: true, rawVersion: '73', at: [96], base: '0', values: { '0': 'Auto', '1': 'ForUser', '2': 'ByKeyForUser', '3': 'DontUse' } },
        /* the keys the colours of icons and shapes are saved by: cells 97 and 98 (ibcmd 8.5.4 oracle --complex) */
        IconSaveColorsKey: { v85: true, raw: true, rawVersion: '73', at: [97], base: '""' },
        ShapeSaveColorsKey: { v85: true, raw: true, rawVersion: '73', at: [98], base: '""' },
        CurrentRowUse: { raw: true, at: [88], base: '0', values: { '1': 'Choice', '2': 'SelectionPresentation', '3': 'SelectionPresentationAndChoice' } },
        AutoMaxCardHeight: { v85: true, raw: true, rawVersion: '73', at: [109], base: '1', values: { '0': 'false', '1': 'true' } },
        MaxCardHeight: { v85: true, raw: true, rawVersion: '73', at: [110], base: '0', numeric: true },
        /* the cards squeezed vertically: cell 111 (ibcmd 8.5.4 XDTO oracle: MoveItemsToSwipeablePages 1, HideItems 2) */
        CardBehaviorOnVerticalCompression: { v85: true, raw: true, rawVersion: '73', at: [111], base: '0',
            values: { '1': 'MoveItemsToSwipeablePages', '2': 'HideItems' } },
        CellHyperlinksRepresentation: { v85: true, raw: true, rawVersion: '73', at: [114], base: '0',
            values: { '0': 'Auto', '1': 'AutoForSingle', '2': 'ForAll', '3': 'DontShow' } },
        InitialRowActivation: { v85: true, raw: true, multi: [[99]], base: '0', skip: ['undefined'], values: { '0': 'Auto', '1': 'Activate', '2': 'NoActivate' } },
        RowActionsShowType: { v85: true, raw: true, rawVersion: '73', at: [101], base: '0', values: { '0': 'Auto', '1': 'DontShow', '2': 'ShowOnHover' } },
        AutoMaxRowsCount: { at: [86], base: '1', values: { '0': 'false' } }
    },
    /* VerticalStretch of a button: cell 39 of its record without the tooltip (raw 40; UNF85: 159 true 1, 2263 without it 0) */
    Button: { HorizontalStretch: { at: [38], base: '0', values: { '1': 'true' } },
        VerticalStretch: { v85: true, raw: true, rawVersion: '34', at: [39], base: '0', values: { '1': 'true' } },
        PictureHeight: { v85: true, raw: true, rawVersion: '34', at: [55], base: '0', numeric: true },
        BackPictureEffect: { v85: true, raw: true, rawVersion: '34', at: [53], base: '0', values: BACK_PICTURE_EFFECT_85 },
        CardPictureAndTitleAlign: { v85: true, raw: true, rawVersion: '34', at: [54], base: '0',
            values: { '0': 'Auto', '1': 'LeftHorizontallySidesVertically', '2': 'CenterHorizontallySidesVertically', '3': 'CenterHorizontallyCenterVertically' } },
        ButtonImportance: { v85: true, multi: [[11], [44]], base: '0|0', skip: ['0|1', '0|2'], values: { '1|0': 'Main', '1|1': 'Main', '1|2': 'Main', '1|3': 'Main', '0|3': 'Supplementary' } } },
    /* the representation keeps {4, value, …, value written}: 6 = not written */
    /* cell 5 of the list holds the value or 6 (not written) when the list has it; a shorter list keeps the value in cell 1 */
    Pages: {
        PagesRepresentation: pagesRepresentationRule(),
        CurrentRowUse: Object.assign({ at: [20, 3] }, GROUP_CURRENT_ROW_USE)
    }
};
function pagesRepresentationRule() {
    var names = ['None', 'TabsOnTop', 'TabsOnBottom', 'TabsOnLeftHorizontal', 'TabsOnRightHorizontal', 'Swipe'], values = {};
    names.forEach(function (n, i) { values[i + '|' + i] = n; values['undefined|' + i] = n; });
    var skip = names.map(function (_, i) { return '6|' + i; });
    return { multi: [[20, 5], [20, 1]], base: 'none', skip: skip, values: values };
}
/* simple properties of the older record versions (cell positions read in the record as stored), learned from exports: every element of the version agrees, ''= not written */
var VERSION_RULES = {"RadioButtonField 35":{"TitleLocation":{"at":[7],"base":"1","values":{"0":"None","2":"Left","3":"Top","4":"Right"}},"RadioButtonType":{"at":[39,7],"base":"0000never","values":{"0":"Auto","1":"RadioButtons","2":"Tumbler"}},"EqualColumnsWidth":{"at":[39,11],"base":"2","values":{"1":"true"}}},"AutoCommandBar 21":{"HorizontalAlign":{"at":[20,1],"base":"0","values":{"2":"Right"}},"Autofill":{"at":[20,2],"base":"1","values":{"0":"false"}}},"Pages 21":{"EnableContentChange":{"at":[9],"base":"0","values":{"1":"true"}},"Width":{"at":[12],"base":"0","numeric":true},"Height":{"at":[13],"base":"0","numeric":true},"HorizontalStretch":{"at":[14],"base":"2","values":{"0":"false","1":"true"}},"VerticalStretch":{"at":[15],"base":"2","values":{"1":"true"}},"PagesRepresentation":{"at":[20,1],"base":"0000never","values":{"0":"None","1":"TabsOnTop","2":"TabsOnBottom","3":"TabsOnLeftHorizontal"}}},"Page 21":{"Visible":{"at":[22],"base":"1","values":{"0":"false"}},"Width":{"at":[12],"base":"0","numeric":true},"Height":{"at":[13],"base":"0","numeric":true},"HorizontalStretch":{"at":[14],"base":"2","values":{"0":"false","1":"true"}},"VerticalStretch":{"at":[15],"base":"2","values":{"0":"false","1":"true"}},"ChildItemsWidth":{"at":[20,3],"base":"0","values":{"1":"Equal","4":"LeftNarrow"}},"ShowTitle":{"at":[20,6],"base":"1","values":{"0":"false"}}},"UsualGroup 21":{"Visible":{"at":[22],"base":"1","values":{"0":"false"}},"Enabled":{"at":[10],"base":"1","values":{"0":"false"}},"ReadOnly":{"at":[11],"base":"0","values":{"1":"true"}},"Width":{"at":[12],"base":"0","numeric":true},"Height":{"at":[13],"base":"0","numeric":true},"HorizontalStretch":{"at":[14],"base":"2","values":{"0":"false","1":"true"}},"VerticalStretch":{"at":[15],"base":"2","values":{"0":"false","1":"true"}},"Group":{"at":[20,22],"base":"2","values":{"0":"Vertical","1":"Horizontal"}},"Behavior":{"always":"Usual"},"Representation":{"at":[20,3],"base":"2","values":{"0":"None","1":"StrongSeparation"}},"ChildItemsWidth":{"at":[20,2],"base":"0","values":{"1":"Equal","4":"LeftNarrow"}},"ShowTitle":{"at":[20,4],"base":"1","values":{"0":"false"}}},"Table 51":{"Representation":{"at":[3],"base":"1","values":{"0":"List","2":"Tree"}},"TitleHeight":{"at":[7],"base":"0","numeric":true},"CommandBarLocation":{"at":[8],"base":"1","values":{"0":"None"}},"Autofill":{"at":[12],"base":"0","values":{"1":"true"}},"Enabled":{"at":[13],"base":"1","values":{"0":"false"}},"ReadOnly":{"at":[14],"base":"0","values":{"1":"true"}},"ChangeRowSet":{"at":[17],"base":"1","values":{"0":"false"}},"ChangeRowOrder":{"at":[18],"base":"1","values":{"0":"false"}},"Width":{"at":[19],"base":"0","numeric":true},"Height":{"at":[20],"base":"0","numeric":true},"MultipleChoice":{"at":[63],"base":"0","values":{"1":"true"}},"SelectionMode":{"at":[24],"base":"1","values":{"0":"SingleRow"}},"RowSelectionMode":{"at":[25],"base":"0","values":{"1":"Row"}},"Header":{"at":[26],"base":"1","values":{"0":"false"}},"HorizontalLines":{"at":[32],"base":"1","values":{"0":"false"}},"VerticalLines":{"at":[33],"base":"1","values":{"0":"false"}},"UseAlternationRowColor":{"at":[36],"base":"0","values":{"1":"true"}},"AutoInsertNewRow":{"at":[37],"base":"0","values":{"1":"true"}},"InitialTreeView":{"at":[39],"base":"0","values":{"1":"ExpandTopLevel","2":"ExpandAllLevels"}},"VerticalStretch":{"at":[42],"base":"1","values":{"0":"false"}},"EnableStartDrag":{"at":[52],"base":"0","values":{"1":"true"}},"EnableDrag":{"at":[53],"base":"0","values":{"1":"true"}},"FileDragMode":{"always":"AsFile"},"SearchStringLocation":{"at":[71],"base":"0","values":{"1":"None"}},"ViewStatusLocation":{"at":[72],"base":"0","values":{"1":"None"}},"SearchControlLocation":{"at":[73],"base":"0","values":{"1":"None"}}},"CheckBoxField 33":{"Visible":{"at":[42],"base":"1","values":{"0":"false"}},"ReadOnly":{"at":[14],"base":"0","values":{"1":"true"}},"TitleLocation":{"at":[7],"base":"1","values":{"0":"None","4":"Right"}},"TitleHeight":{"at":[8],"base":"0","numeric":true},"VerticalAlign":{"at":[27],"base":"3","values":{"1":"Center"}},"EditMode":{"at":[26],"base":"1","values":{"0":"Directly","2":"EnterOnInput"}},"ShowInHeader":{"at":[20],"base":"1","values":{"0":"false"}},"CheckBoxType":{"always":"Auto"}},"InputField 33":{"Visible":{"at":[42],"base":"1","values":{"0":"false"}},"Enabled":{"at":[13],"base":"1","values":{"0":"false"}},"ReadOnly":{"at":[14],"base":"0","values":{"1":"true"}},"TitleLocation":{"at":[7],"base":"1","values":{"0":"None","2":"Left","3":"Top","4":"Right"}},"TitleHeight":{"at":[8],"base":"0","numeric":true},"HorizontalAlign":{"at":[23],"base":"3","values":{"0":"Left","1":"Center","2":"Right"}},"EditMode":{"at":[26],"base":"1","values":{"0":"Directly","2":"EnterOnInput"}},"ShowInHeader":{"at":[20],"base":"1","values":{"0":"false"}},"Width":{"at":[39,2],"base":"0","numeric":true},"AutoMaxWidth":{"at":[39,49],"base":"1","values":{"0":"false"}},"Height":{"at":[39,3],"base":"0","numeric":true},"AutoMaxHeight":{"at":[39,52],"base":"1","values":{"0":"false"}},"HorizontalStretch":{"at":[39,4],"base":"2","values":{"0":"false","1":"true"}},"VerticalStretch":{"at":[39,5],"base":"2","values":{"0":"false","1":"true"}},"PasswordMode":{"at":[39,7],"base":"2","values":{"1":"true"}},"MultiLine":{"at":[39,8],"base":"2","values":{"1":"true"}},"ChoiceButton":{"at":[39,12],"base":"2","values":{"0":"false","1":"true"}},"ClearButton":{"at":[39,13],"base":"2","values":{"0":"false","1":"true"}},"SpinButton":{"at":[39,14],"base":"2","values":{"0":"false","1":"true"}},"OpenButton":{"at":[39,15],"base":"2","values":{"0":"false","1":"true"}},"ListChoiceMode":{"at":[39,19],"base":"0","values":{"1":"true"}},"ChoiceFoldersAndItems":{"at":[39,24],"base":"3","values":{"1":"Folders"}},"AutoMarkIncomplete":{"at":[39,31],"base":"2","values":{"1":"true"}},"ChooseType":{"at":[39,32],"base":"1","values":{"0":"false"}},"TextEdit":{"at":[39,41],"base":"1","values":{"0":"false"}},"ChoiceListButton":{"at":[39,11],"base":"2","values":{"0":"false","1":"true"}}},"LabelDecoration 10":{"Visible":{"at":[20],"base":"1","values":{"0":"false"}},"Width":{"at":[10],"base":"0","numeric":true},"AutoMaxWidth":{"at":[25],"base":"1","values":{"0":"false"}},"Height":{"at":[11],"base":"0","numeric":true},"AutoMaxHeight":{"at":[28],"base":"1","values":{"0":"false"}},"HorizontalStretch":{"at":[12],"base":"2","values":{"0":"false","1":"true"}},"VerticalStretch":{"at":[13],"base":"2","values":{"0":"false","1":"true"}},"SkipOnInput":{"at":[21],"base":"2","values":{"0":"false"}},"Hyperlink":{"at":[18,1],"base":"0","values":{"1":"true"}},"TitleHeight":{"at":[18,4],"base":"0","numeric":true}},"PictureDecoration 10":{"Visible":{"at":[20],"base":"1","values":{"0":"false"}},"Width":{"at":[10],"base":"0","numeric":true},"AutoMaxWidth":{"at":[25],"base":"1","values":{"0":"false"}},"Height":{"at":[11],"base":"0","numeric":true},"AutoMaxHeight":{"at":[28],"base":"1","values":{"0":"false"}},"HorizontalStretch":{"at":[12],"base":"2","values":{"0":"false","1":"true"}},"VerticalStretch":{"at":[13],"base":"2","values":{"0":"false","1":"true"}},"GroupVerticalAlign":{"at":[31],"base":"3","values":{"0":"Top","1":"Center"}},"Hyperlink":{"at":[18,2],"base":"0","values":{"1":"true"}},"PictureSize":{"at":[18,3],"base":"0","values":{"1":"Stretch","2":"Proportionally","4":"AutoSize"}},"FileDragMode":{"always":"AsFile"}},"Button 28":{"Type":{"at":[45],"base":"0000never","values":{"0":"CommandBarButton","1":"UsualButton","2":"Hyperlink"}},"Visible":{"at":[26],"base":"1","values":{"0":"false"}},"Representation":{"at":[10],"base":"3","values":{"0":"Text","1":"Picture","2":"PictureAndText"}},"DefaultButton":{"at":[11],"base":"0","values":{"1":"true"}},"Enabled":{"at":[7],"base":"1","values":{"0":"false"}},"Width":{"at":[16],"base":"0","numeric":true},"AutoMaxWidth":{"at":[33],"base":"1","values":{"0":"false"}},"Height":{"at":[17],"base":"0","numeric":true},"AutoMaxHeight":{"at":[36],"base":"1","values":{"0":"false"}},"Check":{"at":[24],"base":"0","values":{"1":"true"}}},"LabelField 33":{"Visible":{"at":[42],"base":"1","values":{"0":"false"}},"TitleLocation":{"at":[7],"base":"1","values":{"0":"None","3":"Top"}},"HorizontalAlign":{"at":[23],"base":"3","values":{"0":"Left","2":"Right"}},"VerticalAlign":{"at":[27],"base":"3","values":{"1":"Center"}},"EditMode":{"at":[26],"base":"1","values":{"0":"Directly","2":"EnterOnInput"}},"Width":{"at":[39,1],"base":"0","numeric":true},"AutoMaxWidth":{"at":[39,15],"base":"1","values":{"0":"false"}},"Height":{"at":[39,2],"base":"0","numeric":true},"AutoMaxHeight":{"at":[39,18],"base":"1","values":{"0":"false"}},"HorizontalStretch":{"at":[39,3],"base":"2","values":{"0":"false","1":"true"}},"VerticalStretch":{"at":[39,4],"base":"2","values":{"0":"false","1":"true"}}},"PictureField 33":{"Visible":{"at":[42],"base":"1","values":{"0":"false"}},"ReadOnly":{"at":[14],"base":"0","values":{"1":"true"}},"TitleLocation":{"at":[7],"base":"1","values":{"0":"None"}},"TitleHeight":{"at":[8],"base":"0","numeric":true},"ShowInHeader":{"at":[20],"base":"1","values":{"0":"false"}},"Width":{"at":[39,1],"base":"0","numeric":true},"Height":{"at":[39,2],"base":"0","numeric":true},"HorizontalStretch":{"at":[39,3],"base":"1","values":{"0":"false"}},"VerticalStretch":{"at":[39,4],"base":"1","values":{"0":"false"}},"PictureSize":{"at":[39,6],"base":"0","values":{"2":"Proportionally","4":"AutoSize"}},"Hyperlink":{"at":[39,8],"base":"0","values":{"1":"true"}},"FileDragMode":{"always":"AsFile"}},"SpreadSheetDocumentField 37":{"DefaultItem":{"at":[16],"base":"0","values":{"1":"true"}},"TitleLocation":{"at":[7],"base":"1","values":{"0":"None"}},"GroupHorizontalAlign":{"at":[51],"base":"3","values":{"1":"Center"}},"GroupVerticalAlign":{"at":[52],"base":"3","values":{"0":"Top","1":"Center","2":"Bottom"}},"Width":{"at":[39,1],"base":"50","numeric":true},"MaxHeight":{"at":[39,24],"base":"0","numeric":true}},"ChartField 37":{"Width":{"at":[39,1],"base":"50","numeric":true},"MaxHeight":{"at":[39,10],"base":"0","numeric":true},"HorizontalStretch":{"at":[39,3],"base":"1","values":{"0":"false"}},"VerticalStretch":{"at":[39,4],"base":"1","values":{"0":"false"}}}};
/* properties a record version predates: absent in every element of the version in the exports, while the version map fills their cells with placeholders */
/* a spreadsheet field of version 37 above its title, with its scroll bars on (the forms of СТК_УТ: АктСверки, Спецификация) */
Object.assign(VERSION_RULES['SpreadSheetDocumentField 37'].TitleLocation.values, { '2': 'Left', '3': 'Top', '4': 'Right', '5': 'Bottom' });
VERSION_RULES['ButtonGroup 19'] = { Title: RULES.ButtonGroup.Title, ToolTip: RULES.ButtonGroup.ToolTip };
VERSION_RULES['RadioButtonField 30'] = {
    Title: RULES.RadioButtonField.Title, TitleLocation: RULES.RadioButtonField.TitleLocation,
    VerticalAlign: RULES.RadioButtonField.VerticalAlign, RadioButtonType: { always: 'Auto' },
    ColumnsCount: { at: [39, 2], base: '0', numeric: true }
};
VERSION_RULES['Table 44'] = {
    RowSelectionMode: Object.assign({ v85: true }, RULES.Table.RowSelectionMode),
    UseAlternationRowColor: RULES.Table.UseAlternationRowColor,
    InitialListView: RULES.Table.InitialListView, EnableStartDrag: RULES.Table.EnableStartDrag
};
VERSION_RULES['Table 51'].DefaultItem = RULES.Table.DefaultItem;
VERSION_RULES['Table 51'].ChoiceMode = RULES.Table.ChoiceMode;
VERSION_RULES['Table 51'].SearchOnInput = RULES.Table.SearchOnInput;
VERSION_RULES['Table 51'].SkipOnInput = RULES.Table.SkipOnInput;
VERSION_RULES['Table 51'].Footer = RULES.Table.Footer;
VERSION_RULES['LabelDecoration 10'].ToolTipRepresentation = RULES.LabelDecoration.ToolTipRepresentation;
VERSION_RULES['CheckBoxField 33'].CheckBoxType = Object.assign({}, RULES.CheckBoxField.CheckBoxType, { at: [39, 4] });
VERSION_RULES['SpreadSheetDocumentField 37'].VerticalScrollBar ={ at: [39, 28], base: '2', values: { '0': 'false', '1': 'true' } };
VERSION_RULES['SpreadSheetDocumentField 37'].GroupHorizontalAlign = EXTRA_RULES.SpreadSheetDocumentField.GroupHorizontalAlign;
VERSION_RULES['SpreadSheetDocumentField 37'].HorizontalScrollBar = { at: [39, 29], base: '2', values: { '0': 'false', '1': 'true' } };
['Popup', 'ButtonGroup', 'Pages', 'Page', 'UsualGroup', 'ColumnGroup'].forEach(function (tag) {
    var current = RULES[tag], props = {};
    ['Title', 'ToolTip', 'Width', 'Height', 'HorizontalStretch', 'VerticalStretch', 'EnableContentChange'].forEach(function (name) {
        if (current[name]) props[name] = current[name];
    });
    if (tag === 'Pages') props.PagesRepresentation = pagesRepresentationRule();
    if (tag === 'Page') {
        props.Group = Object.assign({}, current.Group, { at: [20, 2] });
        props.Enabled = current.Enabled;
        props.ShowTitle = current.ShowTitle;
    }
    if (tag === 'UsualGroup') {
        props.Group = Object.assign({}, current.Group, { at: [20, 1] });
        props.Representation = current.Representation;
        props.Visible = current.Visible;
        props.ShowTitle = current.ShowTitle;
        props.ChildItemsWidth = current.ChildItemsWidth;
    }
    if (tag === 'ColumnGroup') {
        props.Group = current.Group;
        props.ReadOnly = current.ReadOnly;
        props.ShowInHeader = current.ShowInHeader;
        props.HeaderHorizontalAlign = current.HeaderHorizontalAlign;
    }
    VERSION_RULES[tag + ' 17'] = props;
    VERSION_RULES[tag + ' 19'] = props;
});
VERSION_RULES['CommandBar 17'] = Object.fromEntries(
    ['Title', 'ToolTip', 'Width', 'HorizontalStretch', 'VerticalStretch', 'EnableContentChange', 'HorizontalLocation'].map(function (name) {
        return [name, RULES.CommandBar[name]];
    })
);
VERSION_RULES['Popup 19'] = Object.assign({}, VERSION_RULES['Popup 19'], {
    Representation: RULES.Popup.Representation
});
VERSION_RULES['CheckBoxField 30'] = { AutoEditMode: AUTO_EDIT_85 };
['Title', 'ToolTip', 'TitleLocation', 'TitleHeight', 'Visible', 'Enabled', 'ReadOnly', 'VerticalAlign', 'EditMode', 'FooterHorizontalAlign'].forEach(function (name) {
    VERSION_RULES['CheckBoxField 30'][name] = RULES.CheckBoxField[name];
});
/* a check box and radio buttons of version 30 keep the properties of every field in the current cells */
['CheckBoxField', 'RadioButtonField'].forEach(function (tag) {
    ['DefaultItem', 'SkipOnInput', 'Visible', 'Enabled', 'ReadOnly', 'HorizontalAlign', 'EditMode', 'ShowInHeader', 'HeaderHorizontalAlign', 'ShowInFooter', 'CellHyperlink', 'AutoCellHeight'].forEach(function (name) {
        VERSION_RULES[tag + ' 30'][name] = name === 'EditMode' ? { at: [26], base: '1', values: { '0': 'Directly', '2': 'EnterOnInput' } } : RULES[tag][name];
    });
});
VERSION_RULES['RadioButtonField 30'].AutoEditMode = AUTO_EDIT_85;
VERSION_RULES['CheckBoxField 30'].ThreeState = RULES.CheckBoxField.ThreeState;
VERSION_RULES['RadioButtonField 30'].ItemHeight = RULES.RadioButtonField.ItemHeight;
VERSION_RULES['Popup 17'] = Object.assign({}, VERSION_RULES['Popup 17'], { Visible: RULES.Popup.Visible });
VERSION_RULES['UsualGroup 17'].Enabled = RULES.UsualGroup.Enabled;
VERSION_RULES['UsualGroup 17'].ReadOnly = RULES.UsualGroup.ReadOnly;
VERSION_RULES['PictureDecoration 8'] = { FileDragMode: { always: 'AsFile' } };
/* a version keeps a property in the cell the current one does: the codes its exports never showed mean what they mean now (Бух3: groups of version 21 with NormalSeparation, 3) */
Object.keys(VERSION_RULES).forEach(function (key) {
    var cur = RULES[key.split(' ')[0]];
    if (!cur) return;
    Object.keys(VERSION_RULES[key]).forEach(function (name) {
        var old = VERSION_RULES[key][name], now = cur[name];
        if (!old.values || !now || !now.values || !now.at || !old.at || now.at.join() !== old.at.join() || now.base !== old.base) return;
        Object.keys(now.values).forEach(function (code) { if (!(code in old.values)) old.values[code] = now.values[code]; });
    });
});
var VERSION_NEVER = {
    'InputField 33': ['MinWidth', 'AutofillHint', 'OnScreenKeyboardReturnKeyText', 'SpecialTextInputMode', 'ExtendedEditMultipleValues', 'EditTextUpdate', 'HeightControlVariant', 'AutoShowClearButtonMode', 'AutoShowOpenButtonMode', 'AutoCorrectionOnTextInput', 'SpellCheckingOnTextInput', 'AutoCapitalizationOnTextInput'],
    'LabelField 33': ['MinWidth']
};
var V85_BWA ={ HorizontalLines: 'zero', VerticalLines: 'zero', UseAlternationRowColor: 'base' };
var EXTRA_VALUES = { Table: { RowSelectionMode: { '2': 'Cell' } }, ViewStatusAddition: { HorizontalLocation: { '0': 'Left' } },
    Button: { PictureLocation: { '3': 'Top' } }, Page: { ShowTitle: { '1': 'true' } },
    /* a group's default arrangement written out (8.3 does not write it: an export made by hand or by a newer platform) */
    UsualGroup: { ShowTitle: { '1': 'true' }, Group: { '2': 'HorizontalIfPossible' } } };
/* 8.5 keeps a property never set apart from its default: this value of the cell, and no tag is written (a file 8.5 made itself has them, one it converted has the defaults) */
var V85_UNSET = { 'Form.WindowOpeningMode': { end: 8, value: '3' }, 'Form.Group': { end: 5, value: '4' }, 'Page.ScrollOnCompress': { path: [20, 21], value: '2' }, 'Table.RowSelectionMode': { path: [108], value: '2' }, 'UsualGroup.Representation': { path: [20, 35], value: '4' }, 'UsualGroup.Group': { path: [20, 36], value: '4' }, 'Page.Group': { path: [20, 20], value: '4' } };
/* 8.5.4 keeps these properties twice and reads the later copy, the earlier one is for the older releases (cell oracle): the
 * version of the record, the cell, what its values write ('' nothing; a value that is not here is left to the rule) */
var ROWS_85 = { '0': 'Vertical', '1': 'Horizontal', '2': 'HorizontalIfPossible', '3': 'AlwaysHorizontal' };
var LATER_COPIES = {
    'Form.WindowOpeningMode': ['59', [51], { '0': 'DontBlock', '1': 'LockOwner', '2': 'LockWholeInterface' }], 'Form.Group': ['59', [54], ROWS_85],
    'Page.Group': ['22', [20, 20], ROWS_85], 'Page.ScrollOnCompress': ['22', [20, 21], { '0': 'false', '1': 'true' }],
    'Table.RowSelectionMode': ['73', [108], { '0': 'Cell', '1': 'Row' }],
    EditMode: ['48', [59], { '0': 'Directly', '1': '', '2': 'EnterOnInput', '3': 'EnterOnInput' }], CellHyperlink: ['48', [69], { '0': '', '1': 'true' }]
};
function laterCopy(ctx, tag, name, raw) {
    var copy = LATER_COPIES[tag + '.' + name] || /Field$/.test(tag) && LATER_COPIES[name];
    if (!copy || !raw || raw[0] !== copy[0] || ctx.opts.ext !== false || !ctx.opts.v85 || tag === 'Form' && ctx.form83) return undefined;
    var v = at(raw, copy[1]);
    return typeof v === 'string' ? copy[2][v] : undefined;
}
var V85_DEFAULTS ={ Form: { WindowOpeningMode: 'DontBlock', Group: 'Vertical' }, UsualGroup: { Group: 'HorizontalIfPossible', Representation: 'WeakSeparation' }, Page: { Group: 'Vertical', ScrollOnCompress: 'false' }, Table: { RowSelectionMode: 'Cell' } };
/* rules that replace the generated ones (the generated position fits only some records) */
var OVERRIDE_RULES = {
    Form: { RepostOnWrite: { ext: '4', bool: true } },
    InputField: {
        MultipleValuesHyperlink: { at: [39, 62, 1], base: '2', values: { '0': 'false', '1': 'true' } },
        AllowInputEmptyMultipleValues: { at: [39, 62, 2], base: '0', values: { '0': 'false', '1': 'true' } },
        AllowMultipleValuesDuplicates: { at: [39, 62, 3], base: '0', values: { '0': 'false', '1': 'true' } },
        ShowCheckBoxesInDropList: { at: [39, 62, 4], base: '2', values: { '0': 'false', '1': 'true' } },
        MultipleValuePictureSize: { at: [39, 62, 18], base: '0', values: { '1': 'Small', '2': 'Medium', '3': 'Large' } },
        MultipleValuePictureShape: { at: [39, 62, 19], base: '0', values: { '1': 'Rect', '2': 'Circle' } }
    },
    Table: { SelectionMode: { at: [24], base: '1', values: { '0': 'SingleRow' } },
        HeightInTableRows: { at: [21], base: '0', numeric: true } },
    RadioButtonField: { EditMode: { at: [26], base: '1', values: { '0': 'Directly', '2': 'EnterOnInput' } } }
};
VERSION_RULES['Table 51'].HeightInTableRows = OVERRIDE_RULES.Table.HeightInTableRows;
var MULTIPLE_VALUE_PATHS = { MultipleValueDataPath: 9, MultipleValuePictureDataPath: 12, MultipleValuePresentDataPath: 15 };
var MULTIPLE_VALUES_DEFAULT = '{1,2,0,0,2,{7,3,0,1,100},{3,4,{0}},{3,4,{0}},{4,0,{0},"",-1,-1,1,0,""},{0},"",{"Pattern"},{0},"",{"Pattern"},{0},"",{"Pattern"},0,0}';
var INPUT_FIELD_PICTURES = { HeaderPicture: [29], FooterPicture: [30], ChoiceButtonPicture: [39, 20], MultipleValuesPicture: [39, 62, 8], Picture: [39, 67] };
Object.values(OVERRIDE_RULES.InputField).forEach(function (rule) { rule.parentDefault = MULTIPLE_VALUES_DEFAULT; });

/* values 8.5 spells differently */
var V85_VALUES = { WindowOpeningMode: { LockOwnerWindow: 'LockOwner' }, ControlRepresentation: { Picture: 'Button' } };
/* 8.5: a collapsible group's button in its parent element is 2 in the cell of ControlRepresentation (UNF85: 5 groups, the button 1 in 1082) */
if (RULES.UsualGroup && RULES.UsualGroup.ControlRepresentation && RULES.UsualGroup.ControlRepresentation.values)
    RULES.UsualGroup.ControlRepresentation.values['2'] = 'ButtonInParentElement';
function v85Value(ctx, name, val) { return ctx.opts.v85 && V85_VALUES[name] && V85_VALUES[name][val] ? V85_VALUES[name][val] : val; }

/* the pairs LevelDown/LevelUp, LoadDynamicListSettings/SaveDynamicListSettings and AddAutoOrderItem/Expand always come together (the order of the two ids within a pair is not told apart by the data; the written set is the same) */
/* standard commands a table excludes: its list {n, ids}, ids learned from exports (TABLE_COMMANDS), silent ids name nothing */
var TABLE_COMMANDS = {"27bd521a-51c6-4fe7-846d-a98f988774b5":"MoveItem","daf40cdf-c477-48c5-9627-57d5450e1f3d":"ClearTableMarksAppearance","0ae4bea5-23be-42a7-b69e-97b11b29c453":"Copy","0f8d6d98-2f8b-405a-b8b3-0538e9d95da5":"Create","11761e12-cf32-4826-a175-b23213e3b229":"ChangeHistory","7b683784-b474-441a-ba63-3d757bd0ffd4":"SearchEverywhere","b41f5bbc-ba5d-4888-8cd1-db246a371418":"Change","9ef79140-3de6-436a-8dda-610bb963f5db":"EndEdit","b0016a68-ec64-4e6d-b905-c71fd62efc4c":"Add","d82ca05c-2966-4d77-9a39-a1eea087bfa7":"CreateFolder","ec576e13-1e76-4c33-98aa-a33204514227":"Delete","59b4387d-f5be-4658-901f-bd3068217469":"Pickup","714d44cc-63da-4431-b33a-428e398d2a08":"FindByCurrentValue","88078230-1f6b-415f-99e4-ad2ff73810cf":"CopyToClipboard","e7216412-03ac-4a81-99c2-1d7c28e88e31":"ShowMultipleSelection","14559f7c-853c-42a4-9ea1-01546107747b":"ListSettings","8969c93a-23e5-4bef-941d-aaef315858d2":"Choose","403bc6e6-b98e-4181-9f43-9c75cbbf82cf":"Refresh","825c1c15-ef8f-47ab-b002-e6b84b3e5b10":"OutputList","06ee6a21-061e-47f8-81c5-92ae8b8f3b5d":"Copy","239f0103-8de9-4fdf-b485-eb5531da7e51":"Copy","3f01ed62-97f8-465b-b4f7-6517ac2bc994":"Copy","5174ad3f-0569-42fd-8adf-011d8206db6c":"Copy","5d41082e-9619-42ec-b96f-98b082b3a2f0":"Copy","679b62d9-ff72-4329-bf3a-c0c32b311dd2":"Copy","71e0226e-ebb2-4e33-8745-0a94a01bbf15":"Copy","d7e9e72c-8fa7-430c-a3e9-aeadfd57dfc7":"Copy","f3613d5c-20c6-46e5-b4d5-7d712ece1296":"Copy","0e36114c-5b59-4005-9426-374a6c067e4a":"GetURL","8d772f97-c0ef-47c0-9cb0-efea28c61341":"Delete","8af6ebff-cd02-4bfe-a984-44a292623708":"ShowRowRearrangement","a2f737a8-0114-4e86-a214-45e5c213fa65":"SetDeletionMark","51c99108-107c-43e1-8918-e48835bf2495":"SelectAll","d96b0c03-b209-4d01-a3fc-17a14f873b64":"SearchHistory","49602716-fea6-497f-8047-726404038857":"OutputList","b59f3c87-e213-4947-abae-9dbaffaef147":"CreateByParameter","1f1e900a-8488-4159-81be-9704eb96906d":"UserSettingItemProperties","2bbe4e12-06d2-409b-a972-eea585125d83":"SortListAsc","44ad3ec9-f3c2-4913-9224-5f9fb6418743":"CancelSearch","c0519548-2a9a-44de-a25e-faf01e089d4d":"Find","fa51b106-eae6-44c7-8054-76cbb3100603":"MoveDown","18248aa8-e621-4e19-a611-54fb8923644c":"CheckAll","01833a5a-6553-4c49-b445-095018107bb5":"HierarchicalList","0d0249a4-2b2f-4fc0-a66f-b36f9494b3cc":"List","33b7b9cd-6979-4435-8c58-d9bc8250edec":"DynamicListStandardSettings","daa306cd-a78a-4e74-a14c-739daba624cb":"SetDateInterval","d7e55d2e-bfea-4d80-b4ad-a1bb31ec2147":"UseFieldAsValue","4a817da0-5797-4e16-906f-02fb869e1873":"GroupFilterItems","a5fdef31-bbf0-4a9d-98aa-fd5fd8f1344a":"AddFilterItemGroup","04ac7211-e74f-4776-9749-35a9282b1d52":"UndoPosting","e3dd8850-fc3c-41b1-bbb3-7c66af082608":"Post","7d4db5ed-0981-4020-b3b8-886b7165ba05":"SetPresentation","37740564-9e86-44a0-bea9-3f485a5a3f91":"MoveUp","58b2a785-23f6-4b0e-a324-9a1323285595":"SortListDesc","5048cc44-702b-44e3-8445-9af75c02724d":"UncheckAll","05468165-f954-45a5-84f2-6641c51f9f23":"Tree","82b88a24-2856-484a-afd9-55a15bdf9785":"Ungroup","15664824-eedc-4a92-9f6b-c89a2dead157":"ChooseAll","e6900951-1a42-4397-bf00-cabb2cd7ad6d":"Detailed","fca750bc-4fb6-40e2-ae0f-e818939a32e7":"AddFilterItem","0e9b637d-cf6e-4330-8a8f-cd44842e34bb":"LevelUp","dc118d99-b351-4e30-9310-e864f2e53ec0":"LevelDown","182a793b-22a5-4625-b316-6a5be7f88078":"LoadDynamicListSettings","95b4bc12-2ece-4d7a-b3e2-6f9293620a06":"SaveDynamicListSettings","48e12019-0fd6-46eb-aab6-2acba716a623":"AddAutoOrderItem","fc120c02-7f39-469b-b357-b2dd8d4b0765":"Expand","d77e5787-b130-4355-8f8f-01ecec82f843":"Choose"}, TABLE_SILENT = ["27bd521a-51c6-4fe7-846d-a98f988774b5","2e86453d-8958-4c9a-a1b4-b15215eedc2e","342c531d-dc73-458a-8ac4-6a746916a33b","3dd3bd8a-ac1e-44d6-ac83-e7802642a5e2","4f834c38-add1-45e4-a9f3-cefe3efac5c9","6886601d-276c-4d3f-af0a-05c586025608","96e0bc70-f8ff-4732-8119-060923203629","bdefa701-6685-453e-a02a-3683d0cc16d3","1c00edb8-a826-4855-9bde-94dbc5f620e5","9758d344-4b1d-4dc9-80bd-81060bc18b2a","fd8f031f-c168-4e1b-8b0c-15eb3057e688","07c3d8a2-e24d-4d52-b430-f5f7a131429c"];
var ADD_MULTIPLE_COMMAND = '6db04d66-8367-4b9d-a368-16742c09f654';
TABLE_COMMANDS[ADD_MULTIPLE_COMMAND] = 'AddMultiple';
TABLE_COMMANDS['03022d03-1986-4dc4-93c2-03d995332357'] = 'DeselectAll';
var COMPOSER_UNGROUP_COMMAND = '23802256-7145-47c7-b379-8d60ca1b1262';
Object.assign(TABLE_COMMANDS, {
    '7b70c79a-199e-4e87-a7eb-29dea9a5ad69': 'AddGroup',
    'a10f1c0b-73ec-448f-b6d2-be0c86e95712': 'AddChart',
    'ef1f648a-27f6-46f1-bd7b-9f8c00775ba7': 'EditList',
    'e809ae75-11b6-480d-bc87-caf93b28236d': 'AddNestedSchema',
    '329bb47c-392f-4779-a1af-347d06bb624b': 'UserSettings',
    [COMPOSER_UNGROUP_COMMAND]: 'Ungroup',
    '33ff70c9-5df3-4907-9611-7649411f9180': 'Group',
    '358196aa-1061-458a-8fba-e9cd11081205': 'LoadSettings',
    '46647493-f1bf-4cd6-9110-6bfab80b62de': 'AddTable',
    '49a25ff2-06bc-4547-a119-a428f60bdfbf': 'SaveSettings',
    'eaab4e19-897e-464c-9674-262fddb1dce9': 'AddAutoSelectedField',
    '481fc962-f834-43a5-92c0-c937fb2d33e7': 'AddSelectedField',
    '29258972-8ac5-4a5a-8586-742fcf406695': 'AddSelectedFieldGroup',
    '385b7651-6417-4e04-b035-37815425224b': 'GroupSelectedFields',
    'c71001c4-02f6-4036-89a3-8f54f9435176': 'SetTitle',
    'b659b014-d383-4dc0-87fa-312d1e4c4697': 'UngroupSelectedFields'
});
/* ids of the commands of a dynamic list: a table over other data does not have them (the export drops them) */
var LIST_ONLY_IDS = { '825c1c15-ef8f-47ab-b002-e6b84b3e5b10': 1, '11761e12-cf32-4826-a175-b23213e3b229': 1, '0f8d6d98-2f8b-405a-b8b3-0538e9d95da5': 1, '0e36114c-5b59-4005-9426-374a6c067e4a': 1 };
var FORMATTED_COMMANDS = {
    'ab0ebc39-68ee-4034-b2f4-43eee55bd651': 'AlignCenter',
    '56ae90b6-588f-406e-919c-cc5cc7f86297': 'AlignJustify',
    '87ecfbdd-8e2b-4ba2-a315-0897020f382f': 'AlignLeft',
    'e428af27-c4f7-4577-b80e-95a79f94322d': 'AlignRight',
    '17724105-6e59-4d52-8a42-cf0fb4838037': 'BackColor',
    'a0033f06-56f7-4855-b901-7ac66fe1bb99': 'BulletedList',
    '871100d5-049d-4b22-a46a-fabf54bd64c3': 'Char',
    '7a294bdc-b86b-4b73-abc4-df9c811f61ef': 'CopyToClipboard',
    'b67f202a-dcf8-41f3-bda8-1ff9bed5f2ef': 'SelectAll',
    '83670388-2e45-439e-9968-587eca6c7f8d': 'CutToClipboard',
    '6e2f7ea0-a346-4c78-96d9-a0f512000910': 'SearchEverywhere',
    '5a331cec-bf93-4af5-8f51-80fd7118db47': 'SaveAs',
    '4ca32834-6f9f-4dfb-89ce-6db36931c89b': 'Preview',
    'a8483976-8b13-416a-9680-133b306dc6b0': 'Print',
    'a8f6b59e-b712-4d3e-a974-55a3be4eb295': 'Font',
    '39f6b9f1-7aa1-4a03-a01b-e127d51bc228': 'DecreaseIndent',
    'ec647dcc-2be7-486c-9046-d8b371f9909e': 'DecreaseFontSize',
    '6d83186a-5838-40a5-95e7-8990193adf0a': 'Hyperlink',
    '0bdc43a3-79f0-48d6-bce4-1142542e1a59': 'IncreaseFontSize',
    'd0a4d953-115b-4059-a6cb-6e67f903a4f3': 'IncreaseIndent',
    '408f351e-0536-46be-8916-a891db9bfbe6': 'LineSpacing',
    '2b5d0007-b74c-4786-a904-37e64bda8414': 'NumberedList',
    '9d8a3915-de52-4227-91cd-2fce22e09972': 'Picture',
    'db1cd9b3-bdf4-43f5-abd6-c2e4bd85d709': 'Strikeout',
    /* Бух3: ДоговорыКонтрагентов.ФормаРедактированияТекстаДоговора */
    '905692d2-c3e7-4433-8f10-8d2ce35f652b': 'PasteFromClipboard'
};
var GRAPHICAL_SCHEMA_COMMANDS = {
    '7b53bef7-3811-4375-810a-672bf817ace4': 'PrintImmediately',
    'abaddb09-44e1-4d85-b473-cd3db79f5fa3': 'InsertItemStart',
    'c54de1e2-eadf-4ad7-ba5e-f165ed302c29': 'InsertItemCompletion',
    'c58155b0-29dc-4905-a0c0-1ed2d6f88c4c': 'InsertItemProcessing',
    'd80a7ec0-3dc2-4777-9752-8fec196eb655': 'InsertItemCondition',
    'e915596d-e318-452b-9ba9-95cf99432b2c': 'InsertItemSplit',
    'd80be1de-253f-4a06-8c1a-b3920137e0ac': 'InsertItemJoin',
    '494c5e0a-f4f0-4184-9d10-2b57e780e428': 'InsertItemDecoration',
    '5eee88e8-c2c7-45b1-8303-049edb58170d': 'InsertItemDecorativeLine',
    /* the field's own Preview and PageSetup (БСП: КартаМаршрута); the generic ids are a spreadsheet's */
    '1d13f9a3-402a-46cb-9c68-1709356840f2': 'Preview',
    '01db2225-b62d-4112-a4b6-d39d627bf79f': 'PageSetup',
    'df450081-a8c6-46bb-9370-0ee8e4687e2d': 'InsertItemActivity',
    '8b35d4bf-46b1-4a46-9e89-e69ccd6cacdc': 'InsertItemSwitch',
    'fdc8da8c-430b-4ea3-b0a3-f8a5d91a0a59': 'InsertItemSubBusinessProcess',
    'c4ac110c-99d4-4c75-882e-f2a5b9c199ad': 'AlignLeft',
    '1c7ec5be-53a6-43cc-8bc8-9a73ca72a44e': 'AlignCenter',
    '767690d6-cf3b-4f04-a28c-f91fb83a6a0a': 'AlignRight',
    '23176829-e3f7-46dc-af32-6af1f6d67643': 'DistributeHorizontally',
    '56f9684a-d741-44c0-bf84-652b987507dd': 'DistributeVertically',
    '3ddfe26e-81bc-453f-bd88-5185aca5b2f0': 'AlignTop',
    'e22c2307-5585-4491-a106-3fca57a987ac': 'AlignMiddle',
    'ea0bafc6-647c-46eb-bb8b-6417593546cc': 'AlignBottom',
    '3667f2a8-3912-4b56-a3b5-d69a1b7eec5d': 'EqualWidth',
    '356928f8-1b7d-4579-9813-d19699de6b76': 'EqualHeight',
    '89a42f51-7f8b-4efe-a257-94a623242a0a': 'EqualSize',
    'bfd14d15-932b-4f08-8090-395e4816e174': 'BringToFront',
    '5f8efacc-cd77-4bc9-8ae8-74af39dc5535': 'SendForward',
    'a5a41937-c459-438d-b2f5-81b561dc67c5': 'BringToBack',
    'b4a65823-eb91-4b2c-9be6-a349566d9a63': 'SendBackward',
    '87ddfbaa-b8e9-4f2b-884a-88c203115854': 'Group',
    'f27f75fc-027d-4c8e-9f7d-337f985f0ee9': 'Ungroup',
};
/* a spreadsheet field's search everywhere: its own id, not the table's 7b683784 (БСП НачальноеЗаполнениеДанных) */
var SHEET_FIELD_COMMANDS = {
    'ff533ae0-46a9-4e1d-aa3a-6dffa27e076b': 'SearchEverywhere',
    'e406e2a0-f06b-4402-b8c3-9017c95df44c': 'Group',
    '88a56d46-abff-4925-91a2-6592a4664912': 'Ungroup',
    '9f71febd-8c22-4471-8410-31f455bb3c57': 'AlignDrawingBottom',
    'f2b6b156-d929-4be2-af5b-9c9b792524bb': 'AlignDrawingCenter',
    'ee0aab77-fd5f-4594-9c5e-e989a953642f': 'AlignDrawingLeft',
    '719daaab-c2d0-473d-b373-faf18ebe7d9d': 'AlignDrawingMiddle',
    '80a0b41c-24df-40e4-8269-683fb557214d': 'AlignDrawingRight',
    'f9395bfa-9301-4cec-8c1e-e2b62fb3abd6': 'AlignDrawingTop',
    '9e525e9b-99ed-4d89-9f02-2bf449ba65e6': 'BlackAndWhiteView',
    '49a22a23-d2cf-4f84-97ae-66f94f863145': 'BringDrawingForward',
    'b383fa5a-2324-4e7e-a166-aabb5d64aea3': 'BringDrawingToFront',
    '4402cb7a-f68e-44cd-9478-52a695b18a25': 'CombineToGroup',
    '60abcc40-dc62-4d03-833b-7b8ab8232d2c': 'DistributeDrawingsHorizontally',
    '7f3f496d-506c-4239-98fb-58e1ea6ba54a': 'DistributeDrawingsVertically',
    'f5773ab5-4036-49ca-8286-7a4ea2c354d7': 'EqualDrawingHeight',
    'fd523437-4160-4a52-a70b-9166c7eebcf0': 'EqualDrawingSize',
    '5ccf1fce-3fab-4fb6-ac04-a9b2cf689cee': 'EqualDrawingWidth',
    '2da58c85-ae4d-403f-b0e2-c50027a5467f': 'HeaderFooter',
    '952af05e-0771-4c26-adb6-a3418a262e4a': 'InsertPageBreak',
    '7101b64b-3ee6-4bb8-a6b4-f80ffc54122e': 'FormattedString',
    '96a49a89-ccb4-4b16-8e6e-1b0e678f67a1': 'FormattedString',
    'feb51db7-bc1f-4b9f-a6e6-db24d5f812ab': 'Names',
    '3e15759b-551a-46c4-8d24-8d6df22a1a64': 'NextComment',
    'e1ae173a-22c3-4909-a72c-5454b64c6446': 'PreviousComment',
    '69333d9f-28d1-446b-bd9a-cf8f85cf1704': 'RemoveFromGroup',
    '3a7ef674-f589-4734-9b22-954ea64dc79f': 'RemovePageBreak',
    '41f3fbde-476a-4984-bd12-b32e990af811': 'RemovePrintArea',
    '0e8c7cb4-f146-4208-af36-b3f8c7d71b66': 'RemoveRepeatOnEachPage',
    'c50fd6b2-51a1-47e0-8cd3-84b16823287c': 'RepeatOnEachPage',
    '7e79f8d3-6cab-49d5-aac0-43f5056ed958': 'SendDrawingBackward',
    '14bd1c58-da9d-41db-a515-75f8b39fdc52': 'SendDrawingToBack',
    '0c66c888-7512-402c-941d-96bec0e5749a': 'ShowCellNames',
    '95dbc17e-d11e-4008-b9a9-24d5f5b1d061': 'ShowComments',
    '08fdfb5b-192a-41a9-b57a-9781cd3ef7b6': 'ShowRowAndColumnNames',
};
var FIELD_COMMANDS = {
    FormattedDocumentField: FORMATTED_COMMANDS,
    GraphicalSchemaField: GRAPHICAL_SCHEMA_COMMANDS,
    SpreadSheetDocumentField: SHEET_FIELD_COMMANDS,
    PlannerField: {
        '52712954-ebf3-4b33-bdec-905ec26c72db': 'Print',
        '2c75e90f-36f0-48c8-913d-0d92afdb4b93': 'Preview',
        '8e2632b7-adee-4525-9254-7c4d971944de': 'Back',
        '8480b02c-2c1d-4f46-9b35-0d9144c066b6': 'Today',
        '1a2d66b8-f9e7-4aa8-bb03-dd83d3259299': 'Forward',
        '4bc313f4-a302-4147-b095-a590f2049253': 'Begin',
        '6d89d147-5c33-41c1-b23e-282f3f6d7545': 'End'
    },
    PDFDocumentField: {
        'f42d80c5-9a19-4be3-9f32-91fa5100caeb': 'ConvertToGrayScale',
        // one by one through ibcmd 8.5.1
        '4d567f43-e428-4aea-9b3f-a228567bba4d': 'GoToPage',
        '67916de8-b666-4d6e-b899-29433f416ac8': 'Print',
        'b070babd-edd9-4915-9538-3c2d25607304': 'Scale',
        '30f0b852-3284-4ae4-838b-f89b78388bdc': 'RotateClockwise',
        'e28575de-9fe8-4a8e-a285-13250de33d49': 'RotateCounterclockwise',
        'f04aeb5d-87f9-42c2-836c-1cce8a6c4bf3': 'SignatureProperties',
        '73a51a95-670d-4aad-94d1-6da2f5df8222': 'VerifySignatures'
    }
};
var FIELD_COMMAND_SET_TAGS = new Set(['FormattedDocumentField', 'SpreadSheetDocumentField', 'PDFDocumentField', 'PlannerField', 'GraphicalSchemaField']);
function fieldCommandSet(c, tag) {
    if (!FIELD_COMMAND_SET_TAGS.has(tag)) return null;
    var isList = function (value) { return Array.isArray(value) && value.length >= 2 && String(value.length - 1) === value[0] && UUID.test(value[1]); };
    var list = isList(c[47]) ? c[47] : tag === 'SpreadSheetDocumentField' && c[0] === '37' && isList(c[48]) ? c[48] : null;
    return list ? list.slice(1) : null;
}
TABLE_COMMANDS['3bd8cc97-31ca-4fad-acf4-cc8f4d648a95'] = 'StandardSettings';
function isComposerStructureTable(path, type) {
    if (type === 'dcsset:SettingsComposer') return /^[^.]+\.Settings$/.test(path);
    return /^cfg:ReportObject\./.test(type || '') && /\.SettingsComposer\.Settings$/.test(path);
}
function composerStructureTable(ctx, path) {
    var attr = ctx.attrs[path?.[1]?.[0]];
    var types = attr && patternTypeNames(ctx, attr.rec[5]);
    return isComposerStructureTable(dataPath(ctx, path), types?.length === 1 ? types[0] : undefined);
}
function tableCommandSet(c, ctx) {
    for (var i = 2; i < c.length; i++) {
        var l = c[i];
        if (!Array.isArray(l) || l.length < 2 || !/^\d+$/.test(l[0]) || +l[0] !== l.length - 1) continue;
        if (!l.slice(1).every(function (u) { return typeof u === 'string' && UUID.test(u); })) continue;
        var names = [], ok = true, listOnly = [], deleteIds = [], outputIds = [];
        l.slice(1).forEach(function (u) {
            var name = TABLE_COMMANDS[u];
            if (name) {
                if (name === 'Ungroup' && u !== COMPOSER_UNGROUP_COMMAND && composerStructureTable(ctx, c[11])) return;
                names.push(name);
                if (LIST_ONLY_IDS[u]) listOnly.push(name);
                if (name === 'Delete') deleteIds.push(u);
                if (name === 'OutputList') outputIds.push(u);
            } else if (TABLE_SILENT.indexOf(u) < 0) ok = false;
        });
        if (!ok) return null;
        names.sort();
        /* the names only a dynamic list's ids give (another id of the same name keeps it) */
        names.listOnly = listOnly.filter(function (n) { return names.filter(function (x) { return x === n; }).length === 1; });
        names.deleteIds = deleteIds;
        names.outputIds = outputIds;
        return names;
    }
    return null;
}
/* the commands the platform leaves out of the excluded ones: a single-row table has no selection of all rows;
   a dynamic list of an external object exported without its configuration has no commands of its main table */
var REPORT_FORM_COMMANDS = ['CancelEdit', 'ChangeVariant', 'EndEdit', 'Generate', 'LoadReportSettings', 'LoadVariant', 'NewWindow', 'Print', 'ReportSettings', 'Save', 'SaveReportSettings', 'SaveVariant', 'StandardSettings'];
var SELECTION_COMMANDS = ['SelectAll', 'DeselectAll', 'ShowMultipleSelection'];
var COMPOSER_SELECTION_COMMANDS = ['AddAutoSelectedField', 'AddSelectedField', 'AddSelectedFieldGroup',
    'GroupSelectedFields', 'SetTitle', 'UngroupSelectedFields'];
var MAIN_TABLE_COMMANDS = ['Change', 'ChangeHistory', 'Choose', 'Copy', 'Create', 'CreateFolder', 'Delete', 'HierarchicalList', 'LevelDown', 'LevelUp', 'List', 'MoveItem', 'SetDeletionMark', 'Tree'];
var ROW_SET_COMMANDS = ['Copy', 'Create', 'CreateFolder', 'Delete', 'MoveItem', 'SetDeletionMark'];
var VALUE_ROW_COMMANDS = ['Add', 'EndEdit', 'MoveDown', 'MoveUp', 'ShowRowRearrangement', 'SortListAsc', 'SortListDesc'];
var VIEW_COMMANDS = ['HierarchicalList', 'List', 'Tree'];
var OBJECT_FORM_COMMANDS = ['Copy', 'Delete', 'SetDeletionMark', 'Write', 'WriteAndClose'];
/* the marks and the pickup of a value list: a value table has none (Sbis: ОшибкиВложения; Diadoc: a value list keeps them) */
var VALUE_LIST_COMMANDS = ['CheckAll', 'Pickup', 'UncheckAll'];
var DYNAMIC_LIST_COMMANDS = ['DynamicListStandardSettings', 'EditList', 'ListSettings', 'LoadDynamicListSettings', 'Refresh', 'SaveDynamicListSettings'];
var DYNAMIC_LIST_SETTINGS = ['DynamicListStandardSettings', 'LoadDynamicListSettings', 'SaveDynamicListSettings'];
function listHasMain(own, ctx) {
    var mt = listProps(own.rec).MainTable;
    if (!Array.isArray(mt) || mt.length < 3 || String(mt[2]) === '00000000-0000-0000-0000-000000000000') return false;
    // A configuration without the object the list names gives the list no main table (ТОИР: the cut-down configurations of its exchange).
    return !(ctx.opts.ext === false && ctx.opts.refName && !ctx.opts.refName(String(mt[2])));
}
/* The attribute behind a table of a configuration's form holds plain values: its type is gone from the configuration, and the table
 * is over no data the platform knows: command and event ids, no command set, no columns of its own (ТОИР, ibcmd 8.3.27–8.5.4). */
function attributeHoldsScalar(ctx, attr) {
    if (ctx.opts.ext !== false || !ctx.opts.refName || !attr || !attr.rec) return false;
    var types = patternTypeNames(ctx, attr.rec[5]);
    return !!types && types.length > 0 && types.every(function (type) { return /^xs:/.test(type || ''); });
}
function tableOverScalar(ctx, dp) {
    return Array.isArray(dp) && dp[0] === '1' && Array.isArray(dp[1]) && dp[1].length === 1 && attributeHoldsScalar(ctx, ctx.attrs[String(dp[1][0])]);
}
function listAllowsCreateFolder(ctx, list) {
    if (!ctx.opts.refName || !ctx.opts.tableHasField || !listHasMain(list, ctx)) return true;
    var mainId = String(listProps(list.rec).MainTable[2]);
    return !ctx.opts.refName(mainId) || ctx.opts.tableHasField(mainId, 'IsFolder') !== false;
}
/* A journal can post as soon as one of its registered documents can post. */
function listCannotPost(ctx, own) {
    if (!ctx.opts.refName || !listHasMain(own, ctx)) return false;
    var id = String(listProps(own.rec).MainTable[2]);
    var kind = String(ctx.opts.refName(id) || '').split('.')[0];
    if (kind === 'DocumentJournal') return ctx.opts.journalCannotPost?.(id) === true;
    return kind === 'Document' && !!ctx.opts.tableHasField && !ctx.opts.tableHasField(id, 'Posted');
}
/* the attribute of a list behind a table's path; undefined where the form does not say (an adopted form's data) */
function tableListAttr(ctx, dp) {
    if (!(ctx.opts.plain || ctx.opts.refName) || !Array.isArray(dp) || !Array.isArray(dp[1]) || dp[0] === '0') return undefined;
    if (dp[0] !== '1') return null;
    var own = ctx.attrs[String(dp[1][0])];
    if (!own || !own.rec) return undefined;
    return JSON.stringify(own.rec.slice(0, 8)).indexOf('65abad24-838b-4987-8b35-ed9e2bd4d9c8') >= 0 ? own : null;
}
/* a command the table does not have, so it can be neither excluded nor named: choosing without the choice mode,
   changing the rows of a list with a closed row set, a list's own commands over other data */
function listSelectsParent(list) {
    var q = listProps(list.rec).QueryText;
    return !!(q && isStr(q[1]) && /\.(?:Родитель|Parent)\s*(?:,|$)/m.test(q[1].s.split(/\s(?:ИЗ|FROM)\s/)[0]));
}
/* without the configuration a list's main table is its id only: the table has none of the commands of the table's kind
 * (АРМ_Менеджер: Change of a task list, SetDateInterval and posting of document lists; the list's own commands keep their names) */
function listKindUnknown(ctx, cc, name) {
    if (!(MAIN_TABLE_COMMANDS.indexOf(name) >= 0 || name === 'SetDateInterval' || name === 'Post' || name === 'UndoPosting')) return false;
    var list = tableListAttr(ctx, cc[11]);
    return !!list && (listHasMain(list, ctx) || ctx.opts.externalObject && list.manual);
}
/* The interval command belongs to the main table, even for a manual query. */
function listAllowsDateInterval(ctx, list) {
    if (!listHasMain(list, ctx)) return false;
    var props = listProps(list.rec);
    var id = String(props.MainTable[2]);
    var kind = String(ctx.opts.refName(id) || '').split('.')[0];
    if (/^(Catalog|ChartOf|ExchangePlan)/.test(kind)) return false;
    if (kind === 'AccumulationRegister' && VIRTUAL_TABLES[kind][props.MainTableCategory?.[1]] === 'Balance') {
        return ctx.opts.compat > 0 && ctx.opts.compat <= 80310;
    }
    if (kind !== 'InformationRegister') return true;
    // A nonperiodic register can still list Period among its standard fields.
    return (!ctx.opts.tableHasField || ctx.opts.tableHasField(id, 'Period')) && ctx.opts.periodic?.(id) !== false;
}
function listViewsUnknown(ctx, list) {
    return !!(list && list.manual && list.fields && !Object.keys(list.fields).some(function (id) { return id !== '$second' && /^(?:Родитель|Parent)$/.test(String(list.fields[id])); }) && !listSelectsParent(list));
}
function tableUsesRegisterRecordSet(ctx, path) {
    var attr = ctx.attrs[path[1][0]];
    var recordSet = /^cfg:(?:Information|Accumulation|Accounting|Calculation)RegisterRecordSet\./;
    if (path[0] === '1') return !!attr && recordSet.test(attrTypeName(ctx, attr));
    var member = path[+path[0]];
    if (member?.[0] !== '0') return false;
    if (path[0] === '3' && path[2]?.[0] === '-8' && attr && /^cfg:DocumentObject\./.test(attrTypeName(ctx, attr))) {
        return /^(?:Information|Accumulation|Accounting|Calculation)Register\./.test(ctx.opts.refName(member[1]) || '');
    }
    return recordSet.test(ctx.opts.recordSetType?.(member[1]) || '');
}
function tableHasCommand(ctx, cc, name) {
    // Older form modes retain the saved exclusion even when choosing or changing rows is disabled.
    var keepDisabledCommands = ctx.opts.compat > 0 && ctx.opts.compat <= 80308;
    if (name === 'Choose') {
        if (cc[22] === '1' || keepDisabledCommands) return true;
        // A data composition settings table can pick a field even outside choice mode.
        var path = (dataPath(ctx, cc[11]) || '').split('.');
        return path.length >= 3 && COMPOSER_AVAILABLE[path[path.length - 2]] === path[path.length - 1];
    }
    var list = tableListAttr(ctx, cc[11]);
    if (name === 'SetDeletionMark' && list && ctx.opts.refName && listHasMain(list, ctx) &&
        /^(?:InformationRegister|AccumulationRegister)\./.test(ctx.opts.refName(String(listProps(list.rec).MainTable[2])) || '')) return false;
    if (list && ctx.opts.ext === false && ctx.opts.refName && !keepDisabledCommands && listHasMain(list, ctx) &&
        (VIEW_COMMANDS.includes(name) || name === 'LevelDown' || name === 'LevelUp') &&
        /^InformationRegister\./.test(ctx.opts.refName(String(listProps(list.rec).MainTable[2])) || '')) return false;
    if (list && ctx.opts.ext === false && ctx.opts.refName && ctx.opts.tableHasField &&
        listHasMain(list, ctx) && (VIEW_COMMANDS.includes(name) || ['LevelDown', 'LevelUp', 'MoveItem'].includes(name))) {
        var mainId = listProps(list.rec).MainTable[2];
        if (/^Catalog\.[^.]+$/.test(ctx.opts.refName(mainId) || '') && ctx.opts.tableHasField(mainId, 'Parent') === false) return false;
    }
    if (list && name === 'CreateFolder' && !listAllowsCreateFolder(ctx, list)) return false;
    // A register record set supports Find and CancelSearch without this command.
    if (name === 'FindByCurrentValue' && list === null && tableUsesRegisterRecordSet(ctx, cc[11])) return false;
    /* the mode of 8.2 keeps them excluded whatever the row set (БП 2.0, 8.2.16: 25 lists), and has no settings commands of a dynamic list */
    var mode82 = ctx.opts.compat > 0 && ctx.opts.compat < 80300;
    if (ctx.opts.ext === false && list === null && name === 'SearchHistory' && cc[11][0] === '1' &&
        (mode82 || ctx.opts.v85 && cc[0] === '55' && cc[73] === '1')) {
        // A value table needs the search control for history, and 8.2 compatibility disables it.
        var types = patternTypeNames(ctx, ctx.attrs[cc[11][1][0]].rec[5]);
        if (types?.length === 1 && types[0] === 'v8:ValueTable') return false;
    }
    if (list && mode82 && DYNAMIC_LIST_SETTINGS.indexOf(name) >= 0) return false;
    if (list && cc[17] === '0' && !keepDisabledCommands && ROW_SET_COMMANDS.indexOf(name) >= 0) return false;
    if (list && ctx.opts.refName && !listHasMain(list, ctx) && (MAIN_TABLE_COMMANDS.indexOf(name) >= 0 || VALUE_ROW_COMMANDS.indexOf(name) >= 0)) return false;
    if (list && !keepDisabledCommands && (name === 'Post' || name === 'UndoPosting') && listCannotPost(ctx, list)) return false;
    /* an extension does not know the hierarchy of a borrowed table: an item moves within a manual query's list only with its parent
     * selected (АТ ПрисоединенныеФайлы without it drops MoveItem; four lists of конфигурация В and конфигурация Б with Родитель keep it);
     * the extension's own hierarchical table keeps it (КонтурЛогистика_НастройкиКонвертацииДокументов, Родитель only in ГДЕ) */
    if (list && ctx.opts.ext && name === 'MoveItem' && list.manual && list.fields
        && !(ctx.opts.ownHierarchical && listHasMain(list, ctx) && ctx.opts.ownHierarchical(String(listProps(list.rec).MainTable[2])))
        && !Object.keys(list.fields).some(function (id) { return id !== '$second' && /^(?:Родитель|Parent)$/.test(String(list.fields[id])); })
        /* or the query selects it without a column (пр: Хозрасчетный.Родитель) */
        && !listSelectsParent(list)) return false;
    /* posting is a command of a list of documents or of a journal only (none other in four configurations) */
    if (list && ctx.opts.refName && (name === 'Post' || name === 'UndoPosting')
        && !(listHasMain(list, ctx) && /^(?:Document|DocumentJournal)\./.test(String(ctx.opts.refName(String(listProps(list.rec).MainTable[2])) || '')))) return false;
    if (list && ctx.opts.refName && name === 'SetDateInterval' && !listAllowsDateInterval(ctx, list)) return false;
    if (list === null && DYNAMIC_LIST_COMMANDS.indexOf(name) >= 0) return false;
    // A value table has neither tree views nor value-list commands. Selecting all rows requires multiple selection.
    var selectsAllInSingleRow = name === 'SelectAll' && cc[24] === '0' && cc[11]?.[0] === '1';
    if (list === null && (ctx.opts.refName || ctx.opts.plain) &&
        (selectsAllInSingleRow || VIEW_COMMANDS.indexOf(name) >= 0 || VALUE_LIST_COMMANDS.indexOf(name) >= 0)) {
        var vt = ctx.attrs[String(cc[11][1][0])], vtn = vt && patternTypeNames(ctx, vt.rec[5]);
        if (vtn && vtn.length === 1 && vtn[0] === 'v8:ValueTable') return false;
    }
    if (list && ctx.opts.refName && name === 'ClearTableMarksAppearance') {
        // a list without a main table has no such command (PayDesk: both lists of ФормаВыбораЧека)
        return ctx.opts.v85 && (!ctx.opts.compat || ctx.opts.compat >= 80501) && listHasMain(list, ctx);
    }
    return true;
}
/* `cc`: the record in the current version (the data path of an older one is elsewhere) */
/* `ofForm`: the names are the form's own (a form over its main list), not its table's */
function oldMode82(ctx) {
    return ctx.opts.ext === false && !!ctx.opts.refName && ctx.opts.compat > 0 && ctx.opts.compat < 80300;
}
/* the commands of a dynamic list's saved settings came with the mode of 8.3 */
var LIST_SETTINGS_COMMANDS = ['LoadDynamicListSettings', 'SaveDynamicListSettings', 'DynamicListStandardSettings'];
function tableCommandsShown(ctx, c, names, cc, ofForm) {
    var deleteIds = names.deleteIds, outputIds = names.outputIds;
    var clearMarksAvailable = !ctx.opts.newerFile && (ctx.opts.ext !== false || ctx.opts.v85);
    if (!clearMarksAvailable || !ctx.opts.v85 && names.includes('DeselectAll')) {
        var lo = names.listOnly, hadListOnly = Object.hasOwn(names, 'listOnly');
        names = names.filter(function (n) {
            return (clearMarksAvailable || n !== 'ClearTableMarksAppearance') && (ctx.opts.v85 || n !== 'DeselectAll');
        });
        if (hadListOnly || !clearMarksAvailable) names.listOnly = lo;
    }
    var path = (cc || c)[11];
    var own = tableListAttr(ctx, path);
    if (!ofForm && cc && own === null && names.some(function (name) {
        return COMPOSER_SELECTION_COMMANDS.includes(name) || VIEW_COMMANDS.includes(name) || name === 'Expand';
    })) {
        var section = /^(.*)\.(Order|Filter)$/.exec(dataPath(ctx, path) || '');
        var attribute = section && ctx.attrs[path?.[1]?.[0]];
        var types = attribute && patternTypeNames(ctx, attribute.rec[5]);
        if (types?.length === 1 && isComposerStructureTable(section[1], types[0])) {
            var listOnly = names.listOnly;
            names = names.filter(function (name) {
                return !COMPOSER_SELECTION_COMMANDS.includes(name) &&
                    (section[2] === 'Order' ? !VIEW_COMMANDS.includes(name) : name !== 'Expand');
            });
            names.listOnly = listOnly;
        }
    }
    // The form's command set cannot exclude row operations on its non-editable main table in these modes.
    if (ofForm && ctx.opts.ext === false && cc[17] === '0' && ctx.opts.compat > 0 && ctx.opts.compat <= 80308) {
        names = names.filter(function (name) { return ROW_SET_COMMANDS.indexOf(name) < 0 || name === 'MoveItem' && oldMode82(ctx); });
    }
    // The mode of 8.2 has neither the history of changes nor the link of a list's row.
    if (ofForm && oldMode82(ctx)) names = names.filter(function (name) { return name !== 'ChangeHistory' && name !== 'GetURL'; });
    // 8.5 omits this exclusion when a button outside the tables refers to a command of the list's table.
    if (!ofForm && own && names.indexOf('ClearTableMarksAppearance') >= 0 && ctx.tableCommandsUsedOutside?.has(String(c[1]?.[0]))) {
        names = names.filter(function (n) { return n !== 'ClearTableMarksAppearance'; });
    }
    if (names.listOnly && names.listOnly.length && (ctx.opts.refName || ctx.opts.externalObject) && own === null) {
        var drop = names.listOnly;
        names = names.filter(function (n) { return drop.indexOf(n) < 0; });
    }
    if (ctx.opts.externalObject && own === null) names = names.filter(function (n) { return !DYNAMIC_LIST_COMMANDS.includes(n); });
    var cf83 = ctx.opts.ext === false && !ctx.opts.v85;
    if (!ofForm && (ctx.opts.v85 || cf83) && own && outputIds && outputIds.length &&
        outputIds.indexOf('825c1c15-ef8f-47ab-b002-e6b84b3e5b10') < 0) {
        names = names.filter(function (n) { return n !== 'OutputList'; });
    }
    if (c[24] === '0') {
        // In 8.5 the dynamic list exposes both selection commands in single-row mode.
        var keepListSelection = ctx.opts.v85 && !ofForm && (own || c[0] === '73' && own === undefined);
        names = names.filter(function (n) {
            return !SELECTION_COMMANDS.includes(n) || keepListSelection && (n === 'SelectAll' || n === 'DeselectAll');
        });
    }
    var legacyCf85 = ctx.opts.ext === false && ctx.opts.v85 && c[0] === '55';
    var main = ctx.opts.refName && own && listHasMain(own, ctx) && ctx.opts.refName(String(listProps(own.rec).MainTable[2]));
    if (!ofForm && ctx.opts.refName && deleteIds && deleteIds.length) {
        var mode82 = ctx.opts.compat > 0 && ctx.opts.compat < 80300;
        // The 8.3 register list uses the table-row command, even if an older exclusion lists a different Delete.
        var registerList = (cf83 || legacyCf85) && /^InformationRegister\./.test(main || '');
        // A value table or tree uses the row Delete command in 8.5.
        var attr = own === null && ctx.opts.ext === false && ctx.opts.v85 && path?.[0] === '1' && ctx.attrs[path[1][0]];
        var types = attr && patternTypeNames(ctx, attr.rec[5]);
        var valueRows85 = types && types.length === 1 && /^v8:Value(?:Table|Tree)$/.test(types[0]);
        var expected = registerList || (mode82 || cf83 || valueRows85) && own === null ? '8d772f97-c0ef-47c0-9cb0-efea28c61341' :
            (mode82 || cf83 || legacyCf85) && /^(Catalog|Document)\./.test(main || '') ? 'ec576e13-1e76-4c33-98aa-a33204514227' : null;
        if (cf83 && own && !listHasMain(own, ctx) || expected && deleteIds.indexOf(expected) < 0) names = names.filter(function (name) { return name !== 'Delete'; });
    }
    if (!ofForm && (legacyCf85 || cf83 && c[0] === '55') && /^InformationRegister\./.test(main || '')) {
        names = names.filter(function (name) {
            return VIEW_COMMANDS.indexOf(name) < 0 && !/^(CreateFolder|LevelDown|LevelUp|MoveItem)$/.test(name);
        });
    }
    if (cc && ctx.opts.refName) names = names.filter(function (n) { return tableHasCommand(ctx, cc, n); });
    /* an external file: a value table has no views of a list either (Sbis: 4 tables) */
    else if (cc && ctx.opts.plain) { var lo2 = names.listOnly; names = names.filter(function (n) { return VIEW_COMMANDS.indexOf(n) < 0 && VALUE_LIST_COMMANDS.indexOf(n) < 0 || tableHasCommand(ctx, cc, n); }); names.listOnly = lo2; }
    /* an external file names no command of the kind of a list's main table (АРМ_Менеджер: Post and UndoPosting of document lists) */
    if (cc && ctx.opts.plain && !ctx.opts.refName) { var lo3 = names.listOnly; names = names.filter(function (n) { return !listKindUnknown(ctx, cc, n); }); names.listOnly = lo3; }
    if (own) {
        // A configuration's dynamic list uses Create. Add belongs to editable value rows.
        if (ctx.opts.ext === false && ctx.opts.refName) names = names.filter(function (n) { return n !== 'Add'; });
        /* a list without a main table read at once selects all rows: SelectAll cannot be excluded (Бух3 refused it; 1 of 147 such
         * tables of ДО and ЗУП keep it, 26 of 1260 other list tables do) */
        var ddr = listProps(own.rec).DynamicalDataSelection;
        /* the 8.5 export keeps it (Бух3 8.5: ВыборПрисоединенногоФайла, which 8.3 drops) */
        if (ctx.opts.refName && !ofForm && !ctx.opts.v85 && !listHasMain(own, ctx) && Array.isArray(ddr) && ddr[1] === '1') names = names.filter(function (n) { return n !== 'SelectAll'; });
        var hasMain = listHasMain(own, ctx);
        // This older dynamic-list table does not export a clipboard exclusion for a standalone manual query.
        if (!ofForm && ctx.opts.ext === false && c[0] === '49' && own.manual && !hasMain) {
            names = names.filter(function (name) { return name !== 'CopyToClipboard'; });
        }
        /* the object commands are not the list's: an external object's list by a table, a configuration's list without a main table (choosing stays with the choice mode) */
        if (ctx.opts.refName ? !hasMain : hasMain) names = names.filter(function (n) { return MAIN_TABLE_COMMANDS.indexOf(n) < 0 || ctx.opts.refName && n === 'Choose'; });
    }
    /* no search string: nothing to keep a history of; a dynamic list keeps the command */
    /* SearchHistory excluded stays whatever the search string's location (platform probe search-history-85: value table and list, None,
     * Auto and CommandBar keep it) */
    /* but a table that is not a dynamic list without both the search string and the search control (cells 71 and 73: 1 = None) has no
     * history (Sbis: 2 such tables keep it in the record; in the exports of 35 files only dynamic lists keep it so, 4 of 4) */
    if (c[71] === '1' && c[73] === '1' && !tableListAttr(ctx, (cc || c)[11]) && names.indexOf('SearchHistory') >= 0) {
        var lo3 = names.listOnly; names = names.filter(function (n) { return n !== 'SearchHistory'; }); names.listOnly = lo3;
    }
    return names;
}
EXTRA_RULES.InputField.TimeChoiceMode = { v85: true, raw: true, rawVersion: '48', at: [39, 70], base: '0',
    values: { '1': 'DontChoose', '2': 'CustomTime', '3': 'Interval1Minute', '4': 'Interval5Minutes',
        '5': 'Interval10Minutes', '6': 'Interval15Minutes', '7': 'Interval15And20Minutes',
        '8': 'Interval20Minutes', '9': 'Interval30Minutes', '10': 'Interval60Minutes' } };
/* the choice button's own title: a local string in cell 68 of the block 39 (БСП: _ДемоСписаниеБезналичныхДенежныхСредств «Заполнить») */
/* the drop list's hint: cell 66 (БСП: _ДемоЗаданиеСРолевойАдресацией.ТипПроверяющего) */
EXTRA_RULES.InputField.DropListHint = { v85: true, raw: true, rawVersion: '48', at: [39, 66], base: '{1,0}', values: { '{1,1,{"ru","абв"}}': null } };
EXTRA_RULES.InputField.ChoiceButtonTitle = { v85: true, raw: true, rawVersion: '48', at: [39, 68], base: '{1,0}', values: { '{1,1,{"ru","абв"}}': null } };
/* a picture field keeps its own properties in the block 39 (learned from exports) */
var PICTURE_FIELD_RULES = {
    Width: { at: [39, 1], base: '0' }, Height: { at: [39, 2], base: '0' },
    HorizontalStretch: { at: [39, 3], base: '1', values: { '0': 'false' } }, VerticalStretch: { at: [39, 4], base: '1', values: { '0': 'false' } },
    PictureSize: { at: [39, 6], base: '0', values: { '1': 'Stretch', '2': 'Proportionally', '3': 'Tile', '4': 'AutoSize', '5': 'RealSizeIgnoreScale', '6': 'AutoSizeIgnoreScale', '7': 'ByFontSize' } }, Hyperlink: { at: [39, 8], base: '0', values: { '1': 'true' } },
    Zoomable: { at: [39, 7], base: '0', values: { '1': 'true' } },
    /* the text shown without a picture: a local string {1, n, {lang, text}×n} */
    NonselectedPictureText: { at: [39, 9], base: '{1,0}', values: { text: null } },
    EnableStartDrag: { at: [39, 14], base: '0', values: { '0': 'false', '1': 'true' } },
    EnableDrag: { at: [39, 15], base: '0', values: { '0': 'false', '1': 'true' } },
    AutoMaxWidth: { at: [39, 17], base: '1', values: { '0': 'false' } }, MaxWidth: { at: [39, 18], base: '0' },
    AutoMaxHeight: { at: [39, 20], base: '1', values: { '0': 'false' } }, MaxHeight: { at: [39, 21], base: '0' },
    FileDragMode: { at: [39, 22], base: '1', values: { '0': 'AsFile' } }
};
/* a Gantt chart, a dendrogram and the schemas keep their size as a chart does (ВитринаЭлементов) */
['GanttChartField', 'DendrogramField', 'GeographicalSchemaField'].forEach(function (t) { EXTRA_RULES[t] = Object.assign({}, EXTRA_RULES.ChartField, EXTRA_RULES[t] || {}); });
var ganttSelectionModes = { '0': 'Auto', '1': 'Multiple', '2': 'Single', '3': 'None' };
EXTRA_RULES.GanttChartField.ValuesSelectionMode = { at: [39, 12], base: '0', values: ganttSelectionModes };
EXTRA_RULES.GanttChartField.IntervalsSelectionMode = { at: [39, 13], base: '0', values: ganttSelectionModes };
// These fields store their group alignment in the common field header.
['TrackBarField', 'PlannerField', 'DendrogramField', 'PeriodField'].forEach(function (tag) {
    var rules = EXTRA_RULES[tag] ||= {};
    rules.GroupHorizontalAlign = RULES.InputField.GroupHorizontalAlign;
    rules.GroupVerticalAlign = RULES.InputField.GroupVerticalAlign;
});
/* A geographical schema holds its colour before the size limits. */
Object.assign(EXTRA_RULES.GeographicalSchemaField, {
    AutoMaxWidth: { at: [39, 8], base: '1', values: { '0': 'false' } },
    MaxWidth: { at: [39, 9], base: '0', numeric: true },
    AutoMaxHeight: { at: [39, 11], base: '1', values: { '0': 'false' } },
    MaxHeight: { at: [39, 12], base: '0', numeric: true }
});
EXTRA_RULES.ChartField.MaxHeight = { at: [39, 10], base: '0', numeric: true };
/* the title location of fields the rules lack it for: record cell 7, as in the other fields */
['PictureField', 'TextDocumentField', 'HTMLDocumentField', 'PDFDocumentField', 'RepresentableDocumentField', 'ProgressBarField', 'SpreadSheetDocumentField', 'ChartField', 'GraphicalSchemaField', 'GeographicalSchemaField', 'GanttChartField', 'FormattedDocumentField', 'CalendarField',
    /* the rare fields the corpus has no rules for: the same head (ibcmd 8.5.4 XDTO oracle) */
    'PeriodField', 'DendrogramField', 'PlannerField', 'TrackBarField'].forEach(function (t) {
    /* the properties every field keeps in the same cells (the head of the record), taken from the input field's rules */
    var generic = {};
    var ir = RULES.InputField || {};
    Object.keys(ir).forEach(function (n) { var r = ir[n]; if (n[0] !== '_' && r && r.at && r.at.length === 1 && r.at[0] <= 54 && !r.ext && !r.multi) generic[n] = r; });
    EXTRA_RULES[t] = Object.assign(generic, t === 'PictureField' ? PICTURE_FIELD_RULES : {}, { TitleLocation: { at: [7], base: '1', values: { '0': 'None', '2': 'Left', '3': 'Top', '4': 'Right', '5': 'Bottom' } } }, EXTRA_RULES[t] || {});
});
EXTRA_RULES.GeographicalSchemaField.ReadOnly = { at: [14], base: '0', values: { '0': 'false', '1': 'true' } };
/* properties no form of the corpus sets, their cells from the ibcmd 8.5.4 XDTO oracle (tools/v8-form-xdto-oracle.mjs):
 * a field's minimal width follows its maximal one in the block 39, the output switch is 1 Enable, 2 Disable */
(function () {
    var num = function (i) { return { at: [39, i], base: '0', numeric: true }; };
    var output = function (i) { return { at: [39, i], base: '0', values: { '1': 'Enable', '2': 'Disable' } }; };
    /* inBlock: the builder fills the default only where the block holds the cell (older blocks are shorter) */
    var add = function (tag, rules) {
        Object.keys(rules).forEach(function (n) { if (rules[n].at.length > 1) rules[n].inBlock = true; });
        EXTRA_RULES[tag] = Object.assign(EXTRA_RULES[tag] || {}, rules);
    };
    add('PictureField', { MinWidth: num(19), ImageScale: { at: [39, 23], base: '100', numeric: true } });
    add('TextDocumentField', { MinWidth: num(12) });
    add('SpreadSheetDocumentField', { MinWidth: num(22), BlackAndWhiteView: { at: [39, 9], base: '0', values: { '1': 'true' } } });
    add('ChartField', { MinWidth: num(8) });
    add('HTMLDocumentField', { MinWidth: num(8) });
    add('GraphicalSchemaField', { MinWidth: num(9) });
    add('GeographicalSchemaField', { MinWidth: num(10), Output: output(5) });
    add('FormattedDocumentField', { Output: output(5) });
    add('ProgressBarField', { MinWidth: num(13), Orientation: { at: [39, 7], base: '0', values: { '1': 'Vertical', '2': 'HorizontalIfPossible' } } });
    add('GanttChartField', { MinWidth: num(8), MaxHeight: num(10),
        TableLocation: { at: [39, 11], base: '0', values: { '1': 'Left', '2': 'Right', '3': 'None' } },
        ShowHorizontalLinesFlag: { at: [39, 14], base: '2', values: { '0': 'false', '1': 'true' } },
        ShowVerticalLinesFlag: { at: [39, 15], base: '2', values: { '0': 'false', '1': 'true' } } });
    add('PDFDocumentField', { Output: output(4), AutoMaxWidth: { at: [39, 6], base: '1', values: { '0': 'false' } }, MaxWidth: num(7), MinWidth: num(8),
        AutoMaxHeight: { at: [39, 9], base: '1', values: { '0': 'false' } }, MaxHeight: num(10) });
    add('Page', { ChildItemsTitleLocation: { at: [20, 22], base: '0', values: { '1': 'Left', '2': 'LeftIfPossible', '3': 'Top' } } });
    add('TrackBarField', { Orientation: { at: [39, 8], base: '0', values: { '1': 'Vertical', '2': 'HorizontalIfPossible' } } });
    add('PlannerField', { WrappedTimeScaleHeaderHyperlink: { at: [39, 10], base: '0', values: { '1': 'true' } } });
    add('PeriodField', { AutoMaxWidth: { at: [39, 9], base: '1', values: { '0': 'false' } }, MaxWidth: num(10), MinWidth: num(11),
        AutoMaxHeight: { at: [39, 12], base: '1', values: { '0': 'false' } }, MaxHeight: num(13) });
    add('DendrogramField', { MinWidth: num(8), MaxHeight: num(10) });
    EXTRA_VALUES.Button.PictureLocation['4'] = 'Bottom';
})();
EXTRA_RULES.AutoCommandBar = { AppearanceMode: { v85: true, at: [20, 3], base: '0', values: { '1': 'CommandBar', '2': 'UsualGroup' } } };
Object.values(CLASS8['77ffcc29']).forEach(function (tag) {
    EXTRA_RULES[tag] = Object.assign({
        EditMode: RULES.InputField.EditMode,
        OnMainServerUnavalableBehavior: RULES.InputField.OnMainServerUnavalableBehavior,
        AutoEditMode: AUTO_EDIT_85
    }, EXTRA_RULES[tag]);
    /* every 8.5 field keeps these in the same record cells: 57, 69 and 70 (ibcmd 8.5.4 XDTO oracle, 17 kinds of fields) */
    var fieldProps = PROPS && PROPS.kinds[tag] ? PROPS.kinds[tag].props : {};
    if (fieldProps.MarkRequiredComplete && !EXTRA_RULES[tag].MarkRequiredComplete) EXTRA_RULES[tag].MarkRequiredComplete = MARK_REQUIRED_COMPLETE_85;
    ['CellHyperlinkRepresentation', 'CellHyperlinkDisplayVariant'].forEach(function (n) {
        if (fieldProps[n] && !EXTRA_RULES[tag][n]) EXTRA_RULES[tag][n] = CELL_HYPERLINK_85[n];
    });
    if (PROPS && PROPS.kinds[tag] && PROPS.kinds[tag].props.ShowInCard) EXTRA_RULES[tag].ShowInCard = { v85: true, raw: true, rawVersion: '48', at: [66], base: '1',
        values: { '0': 'false' } };
    if (PROPS && PROPS.kinds[tag] && PROPS.kinds[tag].props.FixInCard) EXTRA_RULES[tag].FixInCard = { v85: true, raw: true, rawVersion: '48', at: [67], base: '2',
        values: { '0': 'false', '1': 'true' } };
    if (PROPS && PROPS.kinds[tag] && PROPS.kinds[tag].props.WidthInCard) EXTRA_RULES[tag].WidthInCard = WIDTH_IN_CARD_85;
    if (PROPS && PROPS.kinds[tag] && PROPS.kinds[tag].props.AutoWidthInTable) EXTRA_RULES[tag].AutoWidthInTable = AUTO_WIDTH_IN_TABLE_85;
    if (PROPS && PROPS.kinds[tag] && PROPS.kinds[tag].props.AppearanceInCard) EXTRA_RULES[tag].AppearanceInCard = EXTRA_RULES.InputField.AppearanceInCard;
    if (PROPS && PROPS.kinds[tag] && PROPS.kinds[tag].props.ShowTitleInCard) {
        EXTRA_RULES[tag].ShowTitleInCard = { v85: true, raw: true, rawVersion: '48', at: [63], base: '2',
            values: { '0': 'false', '1': 'true' } };
    }
    /* the mark of a column's cells: 0 none, 1 an oval under the text, 2 a circle icon (platform probe cell-mark-85, input and label fields) */
    if (PROPS && PROPS.kinds[tag] && PROPS.kinds[tag].props.CellMark) {
        EXTRA_RULES[tag].CellMark = { v85: true, raw: true, rawVersion: '48', at: [58], base: '0', values: { '1': 'ShapeUnderTextOval', '2': 'IconCircle' } };
    }
});
// The canonical record length, followed by the kind block's position, version and length.
var LEGACY_FORM_LAYOUTS = {
    'CommandBar 17': [23, 20, '1', 3],
    'ButtonGroup 17': [23, 20, '1', 3],
    'Pages 17': [23, 20, '1', 3],
    'Page 17': [23, 20, '10', 9],
    'UsualGroup 17': [23, 20, '12', 9],
    'ColumnGroup 17': [23, 20, '2', 12],
    'Popup 17': [23, 20, '6', 5],
    'Popup 19': [25, 20, '6', 5],
    'InputField 28': [47, 39, '25', 43],
    'CheckBoxField 30': [49, 39, '7', 4],
    'RadioButtonField 30': [49, 39, '5', 7]
};
/* older records whose properties sit in the cells of the version the rules were built on (every varying property of БП 2.0 and
 * Бух3 records found there: command bars 17 and 19 — 69 records, tables 42, fields 30, decorations 8) */
var SAME_CELLS = { 'AutoCommandBar 17': 1, 'AutoCommandBar 19': 1, 'ContextMenu 17': 1, 'ContextMenu 19': 1, 'CommandBar 19': 1, 'Table 42': 1,
    'Pages 19': 1, 'Page 19': 1, 'UsualGroup 19': 1, 'ButtonGroup 19': 1, 'ColumnGroup 19': 1,
    'SearchStringAddition 3': 1, 'ViewStatusAddition 3': 1, 'SearchControlAddition 3': 1,
    'LabelField 30': 1, 'InputField 30': 1, 'LabelDecoration 5': 1, 'PictureDecoration 5': 1, 'LabelDecoration 8': 1, 'PictureDecoration 8': 1, 'ExtendedTooltip 8': 1 };
function associatedTableAt(tag, block) {
    if (!Array.isArray(block)) return undefined;
    if (tag === 'UsualGroup' && /^(28|29|38)$/.test(block[0])) return 26;
    if (tag === 'Pages' && block[0] === '4') return 4;
}
var MERGED_RULES = new Map();
function mergedRules(tag, rules) {
    if (!EXTRA_RULES[tag] && !OVERRIDE_RULES[tag]) return rules;
    if (!MERGED_RULES.has(tag)) {
        var merged = EXTRA_RULES[tag] ? Object.assign({}, EXTRA_RULES[tag], rules) : rules;
        if (OVERRIDE_RULES[tag] && merged._version) merged = Object.assign({}, merged, OVERRIDE_RULES[tag]);
        MERGED_RULES.set(tag, merged);
    }
    return MERGED_RULES.get(tag);
}
function emitProps(ctx, w, tag, c, done, ext) {
    var rules = RULES[tag] || RULES[SHARED_RULES[tag]] || {};
    var rawCells = done.__rawc || done.__raw;
    /* positions hold for the record version the rules were built on */
    /* the additions of a table of the newer version (6) keep the cells of version 5 */
    if (rules._version === '5' && String(c[0]) === '6' && c[5] !== undefined && ADDITIONS[c[5]] === tag) { c = c.slice(); c[0] = '5'; }

    if (rules._version && rules._version !== String(c[0]) && !SAME_CELLS[tag + ' ' + c[0]]) {
        var layout = rawCells && LEGACY_FORM_LAYOUTS[tag + ' ' + rawCells[0]];
        var legacyBlock = layout && rawCells[layout[1]];
        if (!layout || rawCells.length !== layout[0] || !Array.isArray(legacyBlock) ||
            !(legacyBlock[0] === layout[2] && legacyBlock.length === layout[3] ||
                // a check box before the three states (Examinator 3.0: the block 6 of three cells)
                tag === 'CheckBoxField' && legacyBlock[0] === '6' && legacyBlock.length === 3 ||
                // the groups and pop-ups of a converted 8.2.13 form: the same block without its last cells (УПП: 27 forms)
                tag === 'UsualGroup' && legacyBlock[0] === '11' && legacyBlock.length === 7 ||
                tag === 'Popup' && rawCells[0] === '17' && legacyBlock[0] === '5' && legacyBlock.length === 4)) {
            ctx.note(tag + ': запись версии ' + c[0] + ', правила для ' + rules._version);
        }
        // the groups of version 17 hold the cells of the later ones and end earlier (БЛМ, УТ 11: hidden pages, the pictures of the submenus)
        rules = layout && rawCells[0] === '17' ? mergedRules(tag, rules) : {};
    }
    else rules = mergedRules(tag, rules);
    var kind = PROPS && PROPS.kinds[tag];
    var order = kind ? kind.order : Object.keys(rules);
    /* a button writes them before its command, the property table lists them last (ibcmd 8.3.27 and 8.5.1) */
    if (tag === 'Button' && order.indexOf('MinWidth') > order.indexOf('CommandName')) {
        order = order.filter(function (name) { return name !== 'MinWidth' && name !== 'PlacementArea'; });
        order.splice(order.indexOf('MaxWidth') + 1, 0, 'MinWidth');
        order.splice(order.indexOf('GroupVerticalAlign') + 1, 0, 'PlacementArea');
    }
    // ibcmd 8.5.4 writes it before the edit mode (PayDesk: input, label and check box fields).
    if (order.indexOf('ShowInCard') > order.indexOf('AutoEditMode') && order.indexOf('AutoEditMode') >= 0) {
        order = order.filter(function (name) { return name !== 'ShowInCard' && name !== 'FixInCard'; });
        order.splice(order.indexOf('AutoEditMode'), 0, 'ShowInCard', 'FixInCard');
    }
    if (tag === 'SpreadSheetDocumentField' && order.indexOf('ShowRowAndColumnNames') > order.indexOf('ViewScalingMode')) {
        order = order.filter(function (name) { return name !== 'ViewScalingMode'; });
        order.splice(order.indexOf('ShowRowAndColumnNames') + 1, 0, 'ViewScalingMode');
    }
    if (tag === 'InputField' && at(c, [39, 62, 0]) === '1') {
        order = order.filter(function (name) {
            return name !== 'MultipleValuesHyperlink' && name !== 'MultipleValuesPicture' &&
                name !== 'AllowMultipleValuesDuplicates' && !Object.hasOwn(MULTIPLE_VALUE_PATHS, name);
        });
        order.splice(order.indexOf('ExtendedEditMultipleValues'), 0, 'AllowMultipleValuesDuplicates');
        order.splice(order.indexOf('ShowCheckBoxesInDropList') + 1, 0,
            'MultipleValuesHyperlink', 'MultipleValuesPicture', ...Object.keys(MULTIPLE_VALUE_PATHS));
    }
    // A multiple-value input writes incomplete auto choice after its drop-list check boxes.
    if (tag === 'InputField' && at(c, [39, 62, 0]) === '1' && order.indexOf('AutoChoiceIncomplete') >= 0 && order.indexOf('ShowCheckBoxesInDropList') > order.indexOf('AutoChoiceIncomplete')) {
        order = order.filter(function (name) { return name !== 'AutoChoiceIncomplete'; });
        order.splice(order.indexOf('ShowCheckBoxesInDropList') + 1, 0, 'AutoChoiceIncomplete');
    }
    /* table additions write Visible before Enabled in both formats (YAxUnit 8.3: 15 of 15, БСП 8.5) */
    if ((tag === 'ViewStatusAddition' || tag === 'SearchControlAddition' || tag === 'SearchStringAddition') &&
        order.indexOf('Enabled') < order.indexOf('Visible')) {
        order = order.map(function (name) { return name === 'Enabled' ? 'Visible' : name === 'Visible' ? 'Enabled' : name; });
    }
    // 8.5.4 writes their visibility by roles first (Examinator: 3 of 3)
    if (ctx.opts.platformExport && ctx.opts.v85 && /Addition$/.test(tag) && order.indexOf('UserVisible') > order.indexOf('AdditionSource') && order.indexOf('AdditionSource') >= 0) {
        order = order.filter(function (name) { return name !== 'UserVisible'; });
        order.splice(order.indexOf('AdditionSource'), 0, 'UserVisible');
    }
    if (tag === 'ViewStatusAddition' && (ctx.opts.ext === false || ctx.opts.version === '2.22') && order.indexOf('Title') >= 0 &&
        order.indexOf('AdditionSource') > order.indexOf('Title')) {
        order = order.filter(function (name) { return name !== 'AdditionSource' && name !== 'ToolTipRepresentation'; });
        order.splice(order.indexOf('Title'), 0, 'ToolTipRepresentation', 'AdditionSource');
    }
    // Before the mode of 8.3.20 a group's default behavior is Usual: the dump omits it and writes Auto, since then the other way round.
    // An extension is written by the mode of its parent configuration (ibcmd 8.3.27); without a known parent as under a modern one.
    var parentGroups = ctx.opts.ext && ctx.opts.withParent ? ctx.opts.parentUsesModernGroupBehavior : undefined;
    var omitUsualBehavior = tag === 'UsualGroup' && (typeof parentGroups === 'boolean' ? !parentGroups
        : ctx.opts.compat > 0 && ctx.opts.compat < (ctx.opts.ext ? 80309 : 80320));
    // The parent configuration's compatibility mode controls this default in legacy borrowed groups.
    var omitAdoptedGroupDefault = tag === 'UsualGroup' && ctx.opts.ext && ctx.opts.withParent && !ctx.opts.parentUsesModernGroupBehavior &&
        (adoptedForm || inBaseForm) && +ctx.tree[1][0] < 50 && rawCells?.[0] === '22' && at(rawCells, [20, 0]) === '29';
    var olderRules = done.__rawc && VERSION_RULES[tag + ' ' + done.__rawc[0]];
    // Early records retain these properties in the same cells on both platforms.
    var sharedLegacy85 = !rules._version && (
        /^(UsualGroup|Page|Pages|ColumnGroup|ButtonGroup|CommandBar|Popup|CheckBoxField|RadioButtonField)$/.test(tag) ||
        tag === 'Table' && rawCells?.[0] === '44'
    );
    var ov = (!ctx.opts.v85 || sharedLegacy85) && olderRules;
    var nv = !ctx.opts.v85 && done.__rawc && VERSION_NEVER[tag + ' ' + done.__rawc[0]];
    order.forEach(function (name) {
        if (ctx.opts.v85 && name === 'CellHyperlinkRepresentation' && rules.AutoEditMode === AUTO_EDIT_85) {
            /* The 2.21 format repeats the field's server behavior before the cell hyperlink properties. */
            var behavior = rules.OnMainServerUnavalableBehavior.values[c[54]];
            if (behavior) {
                w.leaf('OnMainServerUnavalableBehavior', behavior);
                w.leaf('OnMainServerUnavalableBehavior', behavior);
            }
        }
        if (done[name]) { done[name](); return; }
        var later = laterCopy(ctx, tag, name, rawCells);
        if (later !== undefined) { if (later) w.leaf(name, later); return; }
        if (tag === 'InputField' && name === 'EditTextUpdate' && rawCells?.[0] === '33' && at(rawCells, [39, 0]) === '31') {
            var update = RULES.InputField.EditTextUpdate.values[at(rawCells, [39, 43])];
            if (update) w.leaf(name, update);
            return;
        }
        if (nv && nv.indexOf(name) >= 0) return;
        // The legacy page block predates ScrollOnCompress. Native exports omit it.
        if (tag === 'Page' && name === 'ScrollOnCompress' && (rawCells?.[0] === '19' && at(rawCells, [20, 0]) === '11' || rawCells?.[0] === '17')) return;
        /* These legacy table records predate search string, view status and search control locations. */
        if (tag === 'Table' && rawCells && (rawCells[0] === '42' || rawCells[0] === '44') &&
            (name === 'SearchStringLocation' || name === 'ViewStatusLocation' || name === 'SearchControlLocation')) { w.leaf(name, 'None'); return; }
        /* the newer table record keeps the selection mode in its own cell: 0 = a single row */
        if (ctx.opts.v85 && tag === 'Table' && name === 'SelectionMode' && done.__raw) { if (done.__raw[24] === '0') w.leaf(name, 'SingleRow'); return; }
        if (!omitUsualBehavior && tag === 'UsualGroup' && name === 'Behavior' && rawCells &&
            rawCells[0] === '19' && at(rawCells, [20, 0]) === '17') { w.leaf(name, 'Usual'); return; }
        if (omitUsualBehavior && name === 'Behavior' && rawCells && /^(29|38)$/.test(at(rawCells, [20, 0])) && at(rawCells, [20, 28]) === '3') { w.leaf(name, 'Auto'); return; }
        /* the earliest group record has no behavior cell: before the mode of 8.3.20 it is written as Auto (266 of 266 groups, ibcmd 8.3.27) */
        if (omitUsualBehavior && name === 'Behavior' && rawCells && rawCells[0] === '17' && /^1[12]$/.test(at(rawCells, [20, 0]))) { w.leaf(name, 'Auto'); return; }
        if (ctx.opts.v85 && tag === 'UsualGroup' && name === 'Behavior' && rawCells) {
            var behaviorBlock = at(rawCells, [20, 0]);
            // Since 8.3.20 the implicit Auto behavior of a legacy group is omitted.
            if (rawCells[0] === '17' && behaviorBlock === '12') {
                if (!(ctx.opts.compat >= 80320)) w.leaf(name, 'Auto');
                return;
            }
            if (rawCells[0] === '21' && behaviorBlock === '23' && at(rawCells, [20, 10]) === '1') {
                w.leaf(name, 'Collapsible'); return;
            }
        }
        /* 8.5 group: cell 41 of the block 20 is 1 where the title is shown on purpose (2 = not set, 0 = hidden) */
        if (ctx.opts.v85 && tag === 'UsualGroup' && name === 'ShowTitle' && done.__rawc && at(done.__rawc, [20, 41]) === '1') { w.leaf(name, 'true'); return; }
        /* the table a group or pages are bound to: its id in the block 20 (group block 28 and 29: cell 26; pages block 4: cell 4), 0 = none;
         * an element the form no longer has: the id and the form's uuid */
        if (name === 'AssociatedTableElementId' && done.__rawc && Array.isArray(done.__rawc[20])) {
            var ab = done.__rawc[20], aid = ab[associatedTableAt(tag, ab)];
            if (/^[1-9]\d*$/.test(String(aid))) w.leaf(name, ctx.items[aid] || aid + ':' + ITEM, ' xsi:type="xs:string"');
            return;
        }
        /* 8.5 collapsible group: the item shown when it is collapsed, its id in cell 40 of the block 38 (UNF85: 4 groups), 0 = none */
        if (ctx.opts.v85 && tag === 'UsualGroup' && name === 'CollapsedRepresentationItem' && done.__rawc && Array.isArray(done.__rawc[20])) {
            var cb = done.__rawc[20], cid = cb[0] === '38' ? cb[40] : undefined;
            if (/^[1-9]\d*$/.test(String(cid))) w.leaf(name, ctx.items[cid] || cid + ':' + ITEM, ' xsi:type="xs:string"');
            return;
        }
        var r = rules[name], cells = c;
        /* a spreadsheet field's block of version 9 has no scroll bar cells: Designer writes both on (ДинамикаЧисленности, ЗагрузкаПредварительныхКонтрагентов) */
        if (tag === 'SpreadSheetDocumentField' && (name === 'VerticalScrollBar' || name === 'HorizontalScrollBar') && Array.isArray(c[39]) && c[39].length <= 28) {
            w.leaf(name, c[39][name === 'VerticalScrollBar' ? 7 : 8] === '0' ? 'false' : 'true');
            return;
        }
        /* a check box whose block ends before its type cell (version 34: ОтчетАнализВводимыхДокументов, КорректировкаАктовУчетаТары): Designer writes Auto */
        if (tag === 'CheckBoxField' && name === 'CheckBoxType' && !(ov && ov[name]) &&
            Array.isArray(c[39]) && c[39].length <= 12 && c[39][1] !== '1') {
            var legacyType = RULES.CheckBoxField.CheckBoxType.values[c[39][4]];
            if (legacyType !== undefined || !ctx.opts.v85) { w.leaf(name, legacyType || 'Auto'); return; }
        }
        var omitCheckboxAuto = !ctx.opts.v85 && name === 'CheckBoxType' && at(c, [39, 1]) === '1';
        /* a record older than the drag mode's cell drags as a file in 8.5 too (Бух3 8.5: a picture decoration of version 10, 14 forms) */
        var old85 = ctx.opts.v85 && name === 'FileDragMode' && olderRules;
        if (old85 && old85.FileDragMode && old85.FileDragMode.always !== undefined) { w.leaf(name, old85.FileDragMode.always); return; }
        if (ov && ov[name]) {
            r = ov[name]; cells = done.__rawc;
            if (tag === 'UsualGroup' && name === 'Behavior' && at(cells, [20, 0]) === '23') {
                r = { at: [20, 10], values: { '0': 'Usual', '1': 'Collapsible' } };
            }
            if (r.always !== undefined) {
                /* The early compatibility modes omit the implicit behavior. */
                if (omitUsualBehavior && name === 'Behavior' && r.always === 'Usual') return;
                // The legacy three-state checkbox has no CheckBoxType in its dump.
                if (!omitCheckboxAuto || r.always !== 'Auto') w.leaf(name, r.always);
                return;
            }
        }
        if (!r) return;
        /* an extension's document form that does not override the object attribute leaves the document's own properties to the base form */
        if (tag === 'Form') {
            if (ctx.opts.externalObject && ctx.mainType?.length === 1 && !ctx.mainType[0] && OBJECT_KIND_FORM_PROPS[name]) return;
            if (REPORT_FORM_PROPS[name] && ctx.opts.ext === false && ctx.opts.refName) {
                var mainTypes = mainAttributeTypes(ctx.tree, ctx.opts);
                if (!mainTypes.length || mainTypes.every(function (type) {
                    return type && !/^cfg:ReportObject(?:\.|$)/.test(type);
                })) return;
            }
            if (!plainForm && (OBJECT_KIND_FORM_PROPS[name] || REPORT_FORM_PROPS[name]) && postingWithoutMain(ctx, c, true)) return;
        }
        /* Both versions store the flag after the same canonical fields. */
        if (tag === 'Button' && name === 'VerticalStretch' && rawCells && /^(30|31)$/.test(rawCells[0])) {
            if (rawCells[39] === '1') w.leaf(name, 'true');
            return;
        }
        if (r.v85 && !ctx.opts.v85) return;
        if (r.rawVersion && (!rawCells || rawCells[0] !== r.rawVersion)) return;
        /* 8.5 writes a table's lines and row colouring switched off under their own names */
        if (ctx.opts.v85 && tag === 'Table' && V85_BWA[name] && done.__raw) {
            /* the newer table record keeps the three switches in its own cells: 0 = off, 1 = on, 2 = not set */
            var rc = done.__raw[{ HorizontalLines: 93, VerticalLines: 94, UseAlternationRowColor: 102 }[name]];
            if (rc === '1') w.leaf(name + 'BWA', 'true'); else if (rc === '0') w.leaf(name + 'BWA', 'false');
            return;
        }
        if (ctx.opts.v85 && tag === 'Table' && V85_BWA[name]) {
            var bv = at(c, r.at);
            if (bv !== undefined) {
                var bs = String(bv);
                if (V85_BWA[name] === 'zero' && bs === '0') { w.leaf(name + 'BWA', 'false'); return; }
                if (V85_BWA[name] === 'base' && bs === r.base) { w.leaf(name + 'BWA', 'false'); return; }
                /* the row colouring is on by default in 8.5 */
                if (name === 'UseAlternationRowColor' && bs === '1') return;
            }
        }
        var v, sv;
        if (r.ext) {
            /* a property of the form's kind: present only when set */
            /* Older report forms inherit these defaults when the cells are absent. */
            if (tag === 'Form' && ext && ext['7'] !== undefined && ext[r.ext] === undefined &&
                (name === 'AutoShowState' || name === 'ReportResultViewMode' || name === 'ViewModeApplicationOnSetReportResult')) { w.leaf(name, name === 'AutoShowState' && +ctx.tree[1][0] <= 26 ? 'ShowOnComposition' : 'Auto'); return; }
            if (!ext || ext[r.ext] === undefined) {
                /* a borrowed form with its own main object attribute and no cell: the kind's default (пр: ПланЗакупок, the attribute 1000002; one adopted from the base writes none: Клиента БР_АктыИнвентаризаций, 1) */
                if (tag === 'Form' && ctx.opts.ext && (adoptedForm || inBaseForm) && KIND_FORM_DEFAULTS[name] && Array.isArray(ctx.formExcluded) && +ctx.formExcluded[0] > 0) {
                    var mk = Object.keys(ctx.attrs).filter(function (q) { return ctx.attrs[q].rec[10] === '1'; })[0];
                    var mt = mk !== undefined && +mk >= 1000000 && patternTypeNames(ctx, ctx.attrs[mk].rec[5]);
                    // XML 2.22 needs a main attribute in this layer to supply document defaults.
                    var inherited = mk === undefined && withParent && ctx.opts.parentMainTypes;
                    if (inherited && (ctx.opts.version !== '2.22' || name === 'UseForFoldersAndItems')) mt = inherited;
                    var kd = mt && mt.length === 1 && /^cfg:(\w+)\./.exec(mt[0]);
                    var defaultValue = kd && KIND_FORM_DEFAULTS[name] && KIND_FORM_DEFAULTS[name][kd[1]];
                    if (defaultValue) w.leaf(name, defaultValue);
                }
                return;
            }
            if (isStr(ext[r.ext])) { w.leaf(name, ext[r.ext].s); return; }
            if (ext[r.ext].bool !== undefined) {
                var flag = ext[r.ext].bool;
                if (r.bool && (flag === '0' || flag === '1')) w.leaf(name, flag === '1' ? 'true' : 'false');
                return;
            }
            sv = s(ext[r.ext]);
            if (r.values && Object.prototype.hasOwnProperty.call(r.values, sv)) w.leaf(name, r.values[sv]); else ctx.note(tag + '.' + name + ' = ' + sv);
            return;
        }
        if (r.multi) {
            /* a record older than the property's own cell: the export takes it from another property (8.5: MarkRequiredComplete of a field
             * recorded before version 48 is its AutoMarkIncomplete, 2394 fields of the 8.5 pairs) */
            if (r.older && done.__rawc && +done.__rawc[0] < r.older.below) {
                sv = s(at(c, r.older.at));
                if (Object.prototype.hasOwnProperty.call(r.older.values, sv)) w.leaf(name, r.older.values[sv]);
                return;
            }
            sv = r.multi.map(function (p) { return s(at(r.raw && done.__rawc ? done.__rawc : c, p)); }).join('|');
            /* a record without the cell (an older one): 8.5 writes the value another property of the element implies
             * (CellHyperlink true: Show and Always, 884 fields of the 8.5 pairs) */
            if (sv === 'undefined' && r.unrecorded && done.__from !== undefined) {
                if (w.lines.slice(done.__from).some(function (l) { return l.trim() === r.unrecorded.line; })) w.leaf(name, r.unrecorded.value);
                return;
            }
            if (sv === r.base || (r.skip && r.skip.indexOf(sv) >= 0)) return;
            /* a record without the cell: the default is written only where the edit mode is on input */
            if (r.unsetWhen && sv === 'undefined' && s(at(done.__rawc || c, r.unsetWhen.at)) !== r.unsetWhen.eq) return;
            if (Object.prototype.hasOwnProperty.call(r.values, sv)) w.leaf(name, r.values[sv]); else ctx.note(tag + '.' + name + ' = ' + sv);
            return;
        }
        v = at(r.raw && rawCells ? rawCells : cells, r.at); sv = s(v);
        /* 8.5: a record of an older version holds a placeholder where the current one keeps the value; the version's own cell has it
         * (Бух3 8.5: tables of version 51, RowSelectionMode Cell; groups of version 21, Group HorizontalIfPossible) */
        var old = ctx.opts.v85 && olderRules;
        if (old && old[name] && old[name].at && old[name].base === r.base) { v = at(done.__rawc, old[name].at); sv = s(v); }
        if (ov && ov[name] && r.values && r.values[sv] === '') return;
        /* the unset mark is a cell of a record saved by 8.5; a form record saved by 8.3 (below v59) has no such cell and 8.5 writes the default */
        /* the group that follows the screen type is a value of the unset mark's cell */
        var unset = ctx.opts.v85 && !(tag === 'Form' && ctx.form83) && V85_UNSET[tag + '.' + name];
        var explicit = unset && done.__raw && s(unset.end ? done.__raw[done.__raw.length - unset.end] : at(done.__raw, unset.path));
        if (name === 'Group' && explicit === '5') { w.leaf(name, 'AutoScreenTypeSensitive'); return; }
        if (unset && (unset.value === undefined ? unset === sv : explicit === unset.value)) return;
        // Block 38 retains the legacy group and representation cells for older platforms.
        if (unset && tag === 'UsualGroup' && at(rawCells, [20, 0]) === '38') {
            var modernValue = at(rawCells, unset.path);
            if (modernValue !== undefined) { v = modernValue; sv = s(v); }
        }
        /* a record older than the drag mode's cell drags as a file (АРМ_Менеджер: a picture field of version 34, a picture decoration of 11), as the version rules of 33 and 10 do */
        if (v === undefined && name === 'FileDragMode') { w.leaf(name, 'AsFile'); return; }
        if (v === undefined) { if (ctx.opts.v85 && (ctx.opts.ext !== false || ctx.form83) && V85_DEFAULTS[tag] && V85_DEFAULTS[tag][name]) w.leaf(name, V85_DEFAULTS[tag][name]); return; }
        if (sv === r.base) {
            if (r.baseXml && !(ctx.opts.v85 && name === 'CheckBoxType') && !(omitCheckboxAuto && r.baseXml === 'Auto')) w.leaf(name, r.baseXml);
            else if (ctx.opts.v85 && V85_DEFAULTS[tag] && V85_DEFAULTS[tag][name]) w.leaf(name, V85_DEFAULTS[tag][name]);   /* 8.5 writes these defaults */
            return;
        }
        var p = kind && kind.props[name];
        var pk = p ? p.kind : '';
        if (pk === 'localString' || (r.values && Object.keys(r.values).some(function (k) { return r.values[k] === null; }))) {
            if (!w.local(name, v)) ctx.note(tag + '.' + name + ': ' + sv);
            return;
        }
        if (r.date && /^\d{14}$/.test(sv)) { w.leaf(name, sv.replace(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)$/, '$1-$2-$3T$4:$5:$6')); return; }
        if (pk === 'number' && /^-?\d+(\.\d+)?$/.test(sv)) { w.leaf(name, sv); return; }
        if (pk === 'string' && isStr(v)) { w.leaf(name, v.s); return; }
        if (r.values && Object.prototype.hasOwnProperty.call(r.values, sv)) {
            if ((omitUsualBehavior || omitAdoptedGroupDefault) && name === 'Behavior' && r.values[sv] === 'Usual') return;
            w.leaf(name, v85Value(ctx, name, r.values[sv]), r.xsiType ? ' xsi:type="' + r.xsiType + '"' : '');
            return;
        }
        if (EXTRA_VALUES[tag] && EXTRA_VALUES[tag][name] && EXTRA_VALUES[tag][name][sv]) { w.leaf(name, EXTRA_VALUES[tag][name][sv]); return; }
        if (tag === 'PictureField' && name === 'PictureSize' && PICTURE_FIELD_RULES.PictureSize.values[sv]) { w.leaf(name, PICTURE_FIELD_RULES.PictureSize.values[sv]); return; }
        ctx.note(tag + '.' + name + ' = ' + sv);
    });
}

/* the source of the commands of a button group: an element of the form, the form or a standard source. The record keeps it in a short
 * list after a flag: {2,{k,uuid},2,0}, {2,0,{k,uuid},0} or {1,0,{k,uuid}}; k is the element id, 0 for the form itself. */
var FORM_SOURCE_UUID = '02023637-7868-4a5f-8576-835a76e0c9ba';
var COMMAND_SOURCES = { '2ef6d6fa-847a-485e-8684-d37a3ab5efb8': 'FormCommandPanelGlobalCommands' };
function commandSource(ctx, rec) {
    var keepRaw = ctx.opts.ext === false || ctx.opts.v85 || adoptedForm || inBaseForm;
    for (var i = 2; i < rec.length; i++) {
        var e = rec[i];
        /* a newer popup: {7 or 8, {picture}, {k, uuid}, …} */
        if (rec[i - 1] === '1' && Array.isArray(e) && (e[0] === '7' || e[0] === '8') && e.length > 4 && Array.isArray(e[2]) && e[2].length === 2) {
            var u7 = String(e[2][1]), k7 = String(e[2][0]);
            if (u7 === FORM_SOURCE_UUID) return k7 === '0' ? 'Form' :
                ctx.items[k7] ? 'Item.' + ctx.items[k7] : keepRaw ? k7 + ':' + u7 : null;
            if (COMMAND_SOURCES[u7]) return COMMAND_SOURCES[u7];
        }
        if (rec[i - 1] !== '1' || !Array.isArray(e) || e.length > 4 || (e[0] !== '1' && e[0] !== '2')) continue;
        var pr = null;
        for (var j = 1; j < e.length; j++) if (Array.isArray(e[j]) && e[j].length === 2 && /^[0-9a-f-]{36}$/.test(String(e[j][1]))) pr = e[j];
        if (!pr) continue;
        var u = String(pr[1]), k = String(pr[0]);
        if (u === FORM_SOURCE_UUID) {
            if (k === '0') return 'Form';
            var nm = ctx.items[k];
            /* a companion of an item (its extended tooltip) has no commands: the export writes the source by its id */
            if (nm && ctx.itemTags[k] === undefined && ctx.tooltips && ctx.tooltips[k]) return k + ':' + u;
            // A configuration can retain the ID of a deleted source item.
            return nm ? 'Item.' + nm : keepRaw ? k + ':' + u : null;
        }
        return COMMAND_SOURCES[u] || null;
    }
    return null;
}

/* ChoiceList: {3, n, ("", {"#", 0e704aa2…, {flag, literal, value, type uuid, value uuid, presentation}})×n} */
var CHOICE_ITEM_UUID = '0e704aa2-07bd-48b9-8223-a0212c4d5fc2';
var VALUE_LIST_TYPE = '4772b3b4-f4a3-49c0-a1a5-8cb5961511a3';
var VALUE_LIST_ITEM = '1e512aab-1b41-4ef6-9375-f0137be9dd91';
var STANDARD_PERIOD_VARIANTS = [
    'Custom', 'Today', 'ThisWeek', 'ThisTenDays', 'ThisMonth', 'ThisQuarter', 'ThisHalfYear', 'ThisYear',
    'FromBeginningOfThisWeek', 'FromBeginningOfThisTenDays', 'FromBeginningOfThisMonth',
    'FromBeginningOfThisQuarter', 'FromBeginningOfThisHalfYear', 'FromBeginningOfThisYear',
    'Yesterday', 'LastWeek', 'LastTenDays', 'LastMonth', 'LastQuarter', 'LastHalfYear', 'LastYear',
    'LastWeekTillSameWeekDay', 'LastTenDaysTillSameDayNumber', 'LastMonthTillSameDate',
    'LastQuarterTillSameDate', 'LastHalfYearTillSameDate', 'LastYearTillSameDate', 'Tomorrow',
    'NextWeek', 'NextTenDays', 'NextMonth', 'NextQuarter', 'NextHalfYear', 'NextYear',
    'NextWeekTillSameWeekDay', 'NextTenDaysTillSameDayNumber', 'NextMonthTillSameDate',
    'NextQuarterTillSameDate', 'NextHalfYearTillSameDate', 'NextYearTillSameDate',
    'TillEndOfThisWeek', 'TillEndOfThisTenDays', 'TillEndOfThisMonth', 'TillEndOfThisQuarter',
    'TillEndOfThisHalfYear', 'TillEndOfThisYear', 'Last7Days', 'Next7Days', 'Month'
];
function choiceDate(value) {
    return typeof value === 'string' && /^\d{14}$/.test(value)
        ? value.replace(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)$/, '$1-$2-$3T$4:$5:$6') : null;
}
function choiceListCell(c, tag) {
    var radio = tag === 'RadioButtonField';
    // Early field blocks store choice entries under a version 1 list header.
    var flatList = radio && at(c, [39, 0]) === '8' && at(c, [39, 1, 0]) === '3' ? at(c, [39, 1]) : null;
    if ((radio && (c[0] === '30' || c[0] === '32')) ||
        (tag === 'InputField' && c[0] === '30' && /^2[56]$/.test(at(c, [39, 0])))) {
        var list = at(c, [39, 1]);
        if (Array.isArray(list) && list[0] === '1' && /^\d+$/.test(list[1]) && list.length === 2 + 2 * Number(list[1]) &&
            isStr(list[2]) && list[2].s === '' && at(list, [3, 1]) === CHOICE_ITEM_UUID) return list;
    }
    for (var i = 0; i < c.length; i++) {
        var a = c[i];
        if (Array.isArray(a) && /^\d+$/.test(a[0]) && Array.isArray(a[1]) && a[1][0] === '3' && a[0] !== '3') a = a[1];
        if (flatList && a === flatList && Array.isArray(a[2])) a = [a[0], a[1], ...a[2]];
        if (Array.isArray(a) && a[0] === '3' && /^\d+$/.test(a[1]) && isStr(a[2]) && Array.isArray(a[3]) && isStr(a[3][0]) && a[3][1] === CHOICE_ITEM_UUID) return a;
    }
    return null;
}
function choiceLiteral(val) {
    if (!Array.isArray(val) || !isStr(val[0])) return null;
    var k = val[0].s;
    if (k === 'S' && isStr(val[1])) return ['xs:string', val[1].s];
    if (k === 'N') return ['xs:decimal', String(val[1])];
    if (k === 'B') return ['xs:boolean', val[1] === '1' ? 'true' : 'false'];
    if (k === 'D') {
        var date = choiceDate(val[1]);
        return date ? ['xs:dateTime', date] : null;
    }
    if (k === 'U') return ['nil'];
    if (k !== '#') return null;
    if (val[1] === VALUE_LIST_TYPE) {
        var list = val[2];
        if (!Array.isArray(list) || list[0] !== '6' || list[1] !== VALUE_LIST_ITEM) return null;
        var rows = list[4], items = [];
        if (!Array.isArray(rows) || rows[0] !== String(rows.length - 1)) return null;
        for (var i = 1; i < rows.length; i++) {
            var row = rows[i];
            if (!Array.isArray(row) || row[0] !== VALUE_LIST_ITEM) return null;
            var entry = row[1];
            if (!Array.isArray(entry) || !isStr(entry[0]) || !/^\d+$/.test(entry[1])) return null;
            var item = choiceLiteral(entry[2]);
            if (!item) return null;
            items.push([entry[0].s, entry[1], item]);
        }
        return ['xr:ValueList', items];
    }
    if (val[1] === '2fdc88ec-7c9b-43cd-8ba5-873f043bdd88') {
        var period = val[2];
        if (!Array.isArray(period) || period.length !== 3) return null;
        var variant = STANDARD_PERIOD_VARIANTS[period[0]];
        var start = choiceDate(period[1]), end = choiceDate(period[2]);
        if (!variant || !start || !end) return null;
        // Standard periods export whole days, with midnight of year 1 reserved for an unset date.
        if (period[2] !== '00010101000000') end = end.slice(0, 11) + '23:59:59';
        return ['v8:StandardPeriod', [variant, start.slice(0, 11) + '00:00:00', end]];
    }
    var enumeration = SYSTEM_ENUM_VALUES[val[1]];
    return enumeration && enumeration.values[val[2]] ? [enumeration.type, enumeration.values[val[2]]] : null;
}
function choiceValue(ctx, v) {
    /* {literal, value, type uuid, value uuid}: a literal, a value of an enumeration or an empty value */
    var lit = v[1], val = v[2], t = v[3], u = v[4], ZERO = '00000000-0000-0000-0000-000000000000';
    if (!Array.isArray(val)) return null;
    /* a fixed array: {"#", 4500381b…, {n, {"#", 0e704aa2…, a value}×n}} */
    if (isStr(val[0]) && val[0].s === '#' && val[1] === '4500381b-db30-4a10-9db4-990038032acf' && Array.isArray(val[2])) {
        var arr = [], an = +val[2][0];
        for (var ai = 0; ai < an; ai++) {
            var ae = val[2][1 + ai], acv = Array.isArray(ae) && Array.isArray(ae[2]) ? choiceValue(ctx, ae[2]) : null;
            if (!acv) return null;
            arr.push([ae[2][5], acv]);
        }
        return ['array', arr];
    }
    if (lit === '1' || (val.length === 2 && isStr(val[0]) && val[0].s !== 'U' && String(t) === ZERO)) {
        return choiceLiteral(val);
    }
    // Older choices retain a text or numeric value alongside the design-time reference IDs.
    var reference = isStr(val[0]) && val[0].s === 'U' ||
        lit === '0' && isStr(val[0]) && (val[0].s === 'S' || val[0].s === 'N') &&
        t !== ZERO && u !== ZERO && UUID.test(String(t)) && UUID.test(String(u));
    /* not a literal: an empty reference, as ibcmd writes it */
    if (isStr(val[0]) && val[0].s === 'U' && String(t) === ZERO && String(u) === ZERO) return ['xr:DesignTimeRef', ''];
    if (reference && ctx.opts.refName) {
        var rn = ctx.opts.refName(String(u), String(t));
        if (rn) return ['xr:DesignTimeRef', rn];
    }
    /* an empty reference of an enumeration */
    if (reference && String(u) === ZERO && ctx.opts.member) {
        var een = ctx.opts.member(['0', String(t)], null), etn = ctx.opts.typeName && ctx.opts.typeName(String(t));
        if (!een && etn && /^cfg:EnumRef\./.test(etn)) een = etn.slice(12);
        if (een) return ['xr:DesignTimeRef', 'Enum.' + een + '.EmptyRef'];
        /* the empty reference of another kind (АТ НастройкаНовогоГрафикаРаботы: Catalog.РежимыРаботыСотрудников.EmptyRef) */
        var rtn = etn && /^cfg:([A-Za-z]+)Ref\.(.+)$/.exec(etn);
        if (rtn) return ['xr:DesignTimeRef', rtn[1] + '.' + rtn[2] + '.EmptyRef'];
    }
    if (reference && ctx.opts.member) {
        var en = ctx.opts.member(['0', String(t)], null), ev = ctx.opts.member(['0', String(u)], null);
        if (en && ev) return ['xr:DesignTimeRef', 'Enum.' + en + '.EnumValue.' + ev];
    }
    /* a value of an object the unpacked file does not hold (a borrowing's base): the type and value ids */
    if (reference && String(t) !== ZERO && UUID.test(String(t)) && UUID.test(String(u))) return ['xr:DesignTimeRef', t + '.' + u];
    return null;
}
var SYSTEM_ENUM_VALUES = {
    'b1b064f3-ae38-49bf-8c6d-390c65fd94af': { type: 'ent:ComparisonType', values: {
        0: 'Equal', 1: 'NotEqual', 11: 'InList', 12: 'InListByHierarchy', 13: 'NotInList',
        14: 'NotInListByHierarchy', 15: 'InHierarchy', 16: 'NotInHierarchy'
    } },
    '872f7198-7083-4e3e-b57e-a2a9802c769e': { type: 'ent:AccountType', values: ['Active', 'Passive', 'ActivePassive'] },
    'dcbf2698-3c1f-4a22-997f-48070ae9bd64': { type: 'dcsset:DataCompositionComparisonType', values: [
        'Equal', 'NotEqual', 'Less', 'LessOrEqual', 'Greater', 'GreaterOrEqual', 'Contains', 'InList',
        'InListByHierarchy', 'InHierarchy', 'NotContains', 'NotInList', 'NotInListByHierarchy', 'NotInHierarchy',
        'Filled', 'NotFilled', 'BeginsWith', 'NotBeginsWith', 'Like', 'NotLike'
    ] }
};
function choiceListXml(ctx, w, cell, itemName) {
    var n = +cell[1], items = [];
    for (var i = 0; i < n; i++) {
        var it = cell[3 + 2 * i];
        if (!Array.isArray(it) || !Array.isArray(it[2])) return false;
        var cv = choiceValue(ctx, it[2]);
        if (!cv) return false;
        items.push([it[2][5], cv, pictureValue(it[2][6], 'Picture', b64bytes, ctx.opts.unresolvedType != null), isStr(cell[2 + 2 * i]) ? cell[2 + 2 * i].s : '']);
    }
    w.open('ChoiceList');
    items.forEach(function (x) {
        w.open('xr:Item');
        w.leaf('xr:Presentation', x[3]);
        w.leaf('xr:CheckState', '0');
        w.open('xr:Value', ' xsi:type="FormChoiceListDesTimeValue"');
        choiceValueXml(w, x[0], x[1]);
        if (x[2]) {
            pictureXml(w, x[2], 'Picture');
            if (x[2].file) ctx.files.push({ path: 'Items/' + itemName + '/' + x[2].file.name, data: x[2].file.data });
        }
        w.close('xr:Value');
        w.close('xr:Item');
    });
    w.close('ChoiceList');
    return true;
}

/* the properties of a table of a dynamic list; the group of the user settings is taken by its name */
/* the numbered property block of a list table: 5 AutoRefresh, 8 ChoiceFoldersAndItems, 9 RestoreCurrentRow, 11 ShowRoot (learned from exports) */
function tableListProps(ext) {
    return ext && ext['5'] && ext['6'] && ext['11'] && isStr(ext['5'][0]) && ext['5'][0].s === 'B' && isStr(ext['6'][0]) && ext['6'][0].s === 'N' ? ext : null;
}
function listBlock(ctx, w, la, tp) {
    w.leaf('AutoRefresh', tp && tp[5] && tp[5][1] === '1' ? 'true' : 'false');
    w.leaf('AutoRefreshPeriod', tp && tp[6] && /^\d+$/.test(String(tp[6][1])) ? String(tp[6][1]) : '60');
    w.open('Period');
    w.leaf('v8:variant', 'Custom', ' xsi:type="v8:StandardPeriodVariant"');
    w.leaf('v8:startDate', '0001-01-01T00:00:00');
    w.leaf('v8:endDate', '0001-01-01T00:00:00');
    w.close('Period');
    var cf = tp && tp[8] && tp[8][2], bv = function (n) { return tp && tp[n] && tp[n][1] === '1' ? 'true' : 'false'; };
    w.leaf('ChoiceFoldersAndItems', cf === '2' ? 'FoldersAndItems' : cf === '1' ? 'Folders' : 'Items');
    w.leaf('RestoreCurrentRow', bv(9));
    w.empty('TopLevelParent', ' xsi:nil="true"');
    w.leaf('ShowRoot', tp && tp[11] ? bv(11) : 'true');
    w.leaf('AllowRootChoice', tp && tp[12] ? bv(12) : 'false');
    w.leaf('UpdateOnDataChange', tp && tp[14] && tp[14][2] === '1' ? 'DontUpdate' : 'Auto');
    var groupId = tp?.[16]?.[1], g = null;
    // CF and CFE use the stored item ID. Retain the inference for external objects.
    if (groupId !== '0' && ctx.opts.ext == null) {
        var auto = la.name + 'КомпоновщикНастроекПользовательскиеНастройки';
        if (Object.values(ctx.items).includes(auto)) g = auto;
    }
    // A borrowed table resolves the stored ID against the form being exported.
    if (groupId && groupId !== '0') g = ctx.items[groupId] || g;
    /* the id of an item the form no longer has: written as a reference to an item, id:<the form's item source> */
    if (!g && /^[1-9]\d*$/.test(String(groupId))) {
        groupId = String(groupId);
        g = groupId + ':' + FORM_SOURCE_UUID;
        if (ctx.rowActionPanels) (ctx.unresolvedListGroups ||= []).push({ id: groupId, line: w.lines.length });
    }
    if (g) w.leaf('UserSettingsGroup', g);
    // Without an explicit value, only a list the form holds gets the platform default.
    if (tp && tp[20]) w.leaf('AllowGettingCurrentRowURL', bv(20));
    else if (la.rec && la.rec.length) w.leaf('AllowGettingCurrentRowURL', 'true');
}

/* where an element keeps its colours: tag → property → the cell (learned from exports) */
var COLOR_PATHS = {"UsualGroup":{"TitleTextColor":[16],"TitleFont":[17],"BackColor":[20,9],"HiddenStateTitleBackColor":[20,23]},"InputField":{"TitleTextColor":[31],"TitleBackColor":[33],"TitleFont":[32],"FooterTextColor":[34],"FooterBackColor":[35],"FooterFont":[36],"TextColor":[39,37],"BackColor":[39,38],"BorderColor":[39,39],"Font":[39,40]},"Button":{"TextColor":[20],"BackColor":[19],"BorderColor":[21],"Font":[22]},"Page":{"TitleTextColor":[16],"TitleFont":[17],"BackColor":[20,9]},"CheckBoxField":{"TitleTextColor":[31],"TitleFont":[32]},"Table":{"BackColor":[45],"Font":[48],"BorderColor":[47],"TitleTextColor":[49],"TitleFont":[50]},"LabelDecoration":{"TextColor":[14],"Font":[15],"BackColor":[18,6],"BorderColor":[18,7]},"ColumnGroup":{"TitleTextColor":[16],"TitleFont":[17]},"LabelField":{"TitleTextColor":[31],"TitleBackColor":[33],"TitleFont":[32],"FooterTextColor":[34],"FooterBackColor":[35],"FooterFont":[36],"BorderColor":[39,13],"BackColor":[39,9],"Font":[39,10],"TextColor":[39,8]},"TextDocumentField":{"BorderColor":[39,8]},"PictureField":{"TitleTextColor":[31],"TextColor":[39,10],"BorderColor":[39,11],"Font":[39,12]},"RadioButtonField":{"TitleTextColor":[31],"TitleFont":[32],"TextColor":[39,3],"Font":[39,4],"BackColor":[39,8]},"PictureDecoration":{"TextColor":[14],"Font":[15]},"HTMLDocumentField":{"BorderColor":[39,3]},"ChartField":{"TitleFont":[32]},"Popup":{"BackColor":[20,7],"BorderColor":[20,8]},"SpreadSheetDocumentField":{"BorderColor":[39,15]}};
/* a progress bar keeps its border colour in cell 10 of the block 39 */
COLOR_PATHS.ProgressBarField = { BorderColor: [39, 10] };
COLOR_PATHS.ExtendedTooltip = COLOR_PATHS.LabelDecoration;
COLOR_PATHS.TextDocumentField.BackColor = [39, 7];
COLOR_PATHS.RadioButtonField.BorderColor = [39, 5];
COLOR_PATHS.CalendarField = { Font: [39, 10], BorderColor: [39, 11] };
Object.assign(COLOR_PATHS.CheckBoxField, { BorderColor: [39, 2], BackColor: [39, 3], TextColor: [39, 6], Font: [39, 7] });
COLOR_PATHS.ColumnGroup.TitleBackColor = [20, 6];
/* the search string: {width, …, back colour?, text colour, border colour, font} (КонтурЛогистика_Задачи: TextColor style:SpecialTextColor) */
COLOR_PATHS.SearchStringAddition = { BackColor: [13, 3], TextColor: [13, 4], BorderColor: [13, 5], Font: [13, 6] };
Object.assign(COLOR_PATHS.InputField, {
    MultipleValuesFont: [39, 62, 5], MultipleValuesTextColor: [39, 62, 6], MultipleValuesBackColor: [39, 62, 7]
});
COLOR_PATHS.PictureDecoration.BorderColor = [18, 6];
COLOR_PATHS.FormattedDocumentField = { BackColor: [39, 7], BorderColor: [39, 8], Font: [39, 9] };
COLOR_PATHS.RepresentableDocumentField = { BorderColor: [39, 3] };
/* the rarer fields: border colour, text colour and font in the block 39 (the form property oracle --complex, 8.3.27 and 8.5.4) */
COLOR_PATHS.FormattedDocumentField.TextColor = [39, 6];
COLOR_PATHS.GraphicalSchemaField = Object.assign(COLOR_PATHS.GraphicalSchemaField || {}, { BorderColor: [39, 5] });
COLOR_PATHS.GeographicalSchemaField = Object.assign(COLOR_PATHS.GeographicalSchemaField || {}, { BorderColor: [39, 7] });
COLOR_PATHS.PDFDocumentField = Object.assign(COLOR_PATHS.PDFDocumentField || {}, { BorderColor: [39, 3] });
COLOR_PATHS.PeriodField = Object.assign(COLOR_PATHS.PeriodField || {}, { Font: [39, 3], BorderColor: [39, 4] });
COLOR_PATHS.TrackBarField = Object.assign(COLOR_PATHS.TrackBarField || {}, { BorderColor: [39, 12] });
/* the title's and the footer's colours and fonts are cells of the record's head, the same in every field (БСП: a picture field's TitleBackColor, a formatted document's TitleTextColor) */
['PictureField', 'FormattedDocumentField', 'TextDocumentField', 'SpreadSheetDocumentField', 'HTMLDocumentField', 'CalendarField', 'ProgressBarField', 'TrackBarField', 'ChartField', 'GraphicalSchemaField', 'PDFDocumentField', 'RepresentableDocumentField', 'PlannerField', 'PeriodField', 'GanttChartField', 'DendrogramField', 'GeographicalSchemaField', 'CheckBoxField', 'RadioButtonField'].forEach(function (t) {
    var own = COLOR_PATHS[t] = COLOR_PATHS[t] || {};
    ['TitleTextColor', 'TitleBackColor', 'TitleFont', 'FooterTextColor', 'FooterBackColor', 'FooterFont'].forEach(function (n) { if (!own[n]) own[n] = COLOR_PATHS.InputField[n]; });
});
/* a text document field: the text colour in cell 6 of the block 39 */
COLOR_PATHS.TextDocumentField.TextColor = [39, 6];
COLOR_PATHS.Table.TextColor = [46];
COLOR_PATHS.TextDocumentField.Font = [39, 9];
COLOR_PATHS.SpreadSheetDocumentField.TitleFont = [32];
COLOR_PATHS.HTMLDocumentField.TitleFont = [32];
/* the groups of buttons keep the title colour and font where a usual group does (cells 16 and 17) */
['Popup', 'CommandBar', 'ButtonGroup', 'Pages'].forEach(function (t) { COLOR_PATHS[t] = Object.assign({ TitleTextColor: [16], TitleFont: [17] }, COLOR_PATHS[t] || {}); });
var TX = root.V8TemplateXml || (typeof require === 'function' ? (function () { try { return require('./v8-template-xml.js'); } catch (e) { return null; } })() : null);
/* a border {3, kind, {colour}, style, width, 0, line}: the cell of an element, the style it has unset, the styles exports show */
var BORDER_PATHS = { LabelDecoration: [18, 8, '0'], ExtendedTooltip: [18, 8, '0'], PictureDecoration: [18, 7, '0'], LabelField: [39, 14, '0'], PictureField: [39, 13, '1'], HTMLDocumentField: [39, 13, '0'], CalendarField: [39, 18, '1'], PeriodField: [39, 8, '1'] };
/* 200: a double border (Клиента: БР_ЗаявкаНаОтгрузку, Декорация2) */
var BORDER_STYLES = { 0: 'WithoutBorder', 1: 'Single', 2: 'Embossed', 3: 'Indented', 4: 'Underline', 7: 'Overline', 200: 'Double' };
var BORDER_REFS = { '-18': 'ControlBorder' };
var PICTURE_COLOR_MIRROR = { PictureDecoration: [18, 14], PictureField: [39, 25] };
function borderProp(ctx, tag, c, done) {
    // HTML document fields gained Border in XML 2.21.
    if (tag === 'HTMLDocumentField' && !ctx.opts.v85) return;
    var bp = BORDER_PATHS[tag], b = bp && Array.isArray(c[bp[0]]) ? c[bp[0]][bp[1]] : null;
    if (!Array.isArray(b)) return;
    // Older label decorations store the line fields beside the border header.
    var block = c[bp[0]];
    if (tag === 'LabelDecoration' && b.length === 3 && b[1] === '0' && UUID.test(block[bp[1] + 4])) {
        b = b.concat(block.slice(bp[1] + 1, bp[1] + 5));
    }
    if (b[1] === '1' && Array.isArray(b[2])) {
        var ref = b[2];
        if (ref.length === 1 && ref[0] === '0') {
            done.Border = function () { done.__w.empty('Border', ' ref="0"'); };
            return;
        }
        var name = ref.length === 1 ? BORDER_REFS[ref[0]] : ctx.opts.refName && ctx.opts.refName(ref[1]);
        if (ref.length > 1) name = name && /^StyleItem\./.test(name) ? name.slice('StyleItem.'.length) : null;
        done.Border = name ? function () { done.__w.empty('Border', ' ref="style:' + escAttr(name) + '"'); }
            : function () { ctx.note(tag + '.Border ' + s(b)); };
        return;
    }
    if (b.length < 7) return;
    if (b[3] === bp[2] && b[4] === '1' && b[1] === '0') { done.Border = function () {}; return; }
    var style = BORDER_STYLES[b[3]];
    if (b[1] !== '0' || !style) { done.Border = function () { ctx.note(tag + '.Border ' + s(b)); }; return; }
    done.Border = function () {
        var w = done.__w;
        w.open('Border', ' width="' + b[4] + '"');
        w.leaf('v8ui:style', style, ' xsi:type="v8ui:ControlBorderType"');
        w.close('Border');
    };
}
/* the colour and font cells hold at the same positions in every record version (checked against exports), so they are read before the upgrade */
function colorProps(ctx, tag, c, done, rawC) {
    // The decoration's own record keeps its border even if an upgrade drops that cell.
    borderProp(ctx, tag, (tag === 'LabelDecoration' || tag === 'PictureDecoration') && rawC || c, done);
    c = rawC || c;
    var cp = COLOR_PATHS[tag];
    if (!cp || !TX || !TX.colorText) return;
    var legacyCompatibility = ctx.opts.compat > 0 && ctx.opts.compat < 80300;
    var legacyAppearance = /^(49|50)$/.test(ctx.tree[1][0]) && legacyCompatibility;
    Object.keys(cp).forEach(function (prop) {
        var cell = at(c, cp[prop]);
        if (/Font$/.test(prop)) {
            var fontCompatibility = ctx.opts.ext === false ? ctx.opts.compat : undefined;
            var fa = TX.fontText ? TX.fontText(cell, ctx.opts.refName || null, true, fontCompatibility) : null;
            if (fa && !ctx.opts.v85 && cell[1] === '2' && cell[3]?.length === 1 && cell[3][0] === '-48') {
                fa = fa.replace(' ref="style:TitleLevel1"', ' ref="-48"');
            }
            if (!fa && Array.isArray(cell)) {
                var font = cell.join(',');
                if ((legacyAppearance || ctx.opts.v85 && legacyCompatibility) && font === '7,3,0,0,100' ||
                    tag === 'RadioButtonField' && prop === 'TitleFont' && /^[78],3,0,0,100$/.test(font) ||
                    tag === 'UsualGroup' && prop === 'TitleFont' && ctx.opts.v85 && ctx.opts.ext === false && /^[78],3,0,/.test(font) && !/,1,100$/.test(font) ||
                    tag === 'UsualGroup' && prop === 'TitleFont' && font === '6,3,0,0' &&
                    (c[0] === '17' || c[0] === '22' && ctx.opts.v85 && ctx.opts.compat > 0 && ctx.opts.compat < 80300)) fa = ' kind="AutoFont"';
            }
            done[prop] = fa ? function () { done.__w.empty(prop, fa); } : function () {};
            return;
        }
        // The 2.22 extension form keeps an undeclared parent style by its ID.
        var colorName = ctx.opts.ext && ctx.opts.version === '2.22' ? ctx.opts.localRefName : null;
        var txt = TX.colorText(cell, colorName || ctx.opts.refName || null);
        // An older decoration's palette index is not an explicit colour in 8.5.
        if (ctx.opts.v85 && ctx.opts.ext === false && tag === 'LabelDecoration' && prop === 'TextColor' &&
            cell?.[0] === '3' && /^pal:/.test(txt || '')) txt = null;
        // XML 2.21 omits a picture decoration's form text colour together with its own picture colour; 2.22 and labels keep it.
        // An older decoration block without a picture colour cell keeps it and mirrors it to PictureColor (ВН-0003 до установки, TradeKz: ФормаПросмотра ЭДО).
        if (ctx.opts.v85 && ctx.opts.version !== '2.22' && tag === 'PictureDecoration' && prop === 'TextColor' &&
            Array.isArray(cell) && cell.join(',') === '3,3,-3' && at(c, PICTURE_COLOR_MIRROR[tag]) !== undefined) txt = null;
        if (!txt && !ctx.opts.v85 && legacyAppearance && /^(Title)?TextColor$/.test(prop) && Array.isArray(cell) &&
            /^3,4,-(?:1|21|22)$/.test(cell.join(','))) txt = 'auto';
        if (!txt && tag === 'Button' && prop === 'BackColor' && Array.isArray(cell) && /^[34],4,-1(?:,4)?$/.test(cell.join(','))) {
            // In 8.5 the automatic background of a button on an owned form is implicit.
            var implicitBackground = ctx.opts.v85 && !adoptedForm && !inBaseForm;
            if (!implicitBackground) txt = 'auto';
        }
        /* a style colour of a configuration the external object is not in: Designer drops it (АнализНачисленнойЗППлановыйДинГруппировки) */
        if (txt && ctx.opts.unresolvedType != null && /^0:[0-9a-f-]{36}$/.test(txt)) txt = null;
        if (tag === 'Popup' && prop === 'BackColor' && ctx.opts.ext === false && /^#@0:/.test(txt)) {
            if (ctx.opts.v85) txt = null;
            // An older popup falls back to the automatic background when it cannot resolve the palette.
            else if (c[0] === '21' && ctx.opts.compat > 0 && ctx.opts.compat <= 80308) txt = 'auto';
        }
        /* 8.3 has no palette: its first colour is the default, the others automatic (ВитринаЭлементов, ФормаПалитра: 42 colours) */
        if (txt && !ctx.opts.v85 && /^pal:/.test(txt)) txt = txt === 'pal:FirstBrand' ? null : 'auto';
        /* by its index too, the names 8.5 has not yet shown (Purple) */
        if (!txt && !ctx.opts.v85 && Array.isArray(cell) && cell[1] === '4' && Array.isArray(cell[2]) && cell[2].length === 1 && +cell[2][0] > 0) txt = 'auto';
        done[prop] = txt ? function (ctx2) { done.__w.leaf(prop, txt); } : function () {};
        if (prop === 'TextColor' && ctx.opts.v85 && ctx.opts.version !== '2.22' && PICTURE_COLOR_MIRROR[tag] && txt) {
            done.PictureColor = function () { done.__w.leaf('PictureColor', txt); };
        }
    });
}

/* ChoiceParameterLinks {5006, n, (name, 1, {path}, change)×n} followed by ChoiceParameters {0, n, (name, {"#", 0e704aa2…, value})×n} */
/* one link at p: name, the number of the path's cells, the cells ({id}, {id, table}, {0, member}, {-code}), the change.
 * The attribute it follows by name; of a borrowed form, unknown here, by the cells themselves */
/* 8.5.4 keeps the links twice: {5006, …} for the older releases and {5007, …} with two more strings in a link, which it reads */
function choiceLink(ctx, links, p) {
    var m = +links[p + 1], cells = links.slice(p + 2, p + 2 + m), change = links[p + 2 + m];
    if (!(isStr(links[p]) && m > 0 && cells.length === m && cells.every(Array.isArray) && /^[01]$/.test(String(change)))) return null;
    var steps = [String(m)].concat(cells);
    var path = dataPath(ctx, steps, true) || inheritedAttributePath(ctx, steps);
    if (!path && ctx.opts.onProjectedFormValue && ctx.opts.version === '2.22' && m <= 2 && cells[0].length === 1) {
        path = shadowedChoicePath(ctx, cells);
        if (path) ctx.opts.onProjectedFormValue();
    }
    if (!path) path = cells.map(function (x) { return x.map(String).join(':'); }).join('/');
    return { item: [links[p].s, path, change === '1' ? 'DontChange' : 'Clear'], next: p + 3 + m + (links[0] === '5007' ? 2 : 0) };
}
function shadowedChoicePath(ctx, cells) {
    var id = String(cells[0][0]);
    var name = ctx.opts.parentAttributeNames?.[id], type = ctx.opts.parentAttributeTypes?.[id];
    if (!name || !type || ctx.attrs[id]) return null;
    var shadow = Object.values(ctx.attrs).find(function (attr) {
        return +attr.id >= 1000000 && attr.name === name;
    });
    var types = shadow && patternTypeNames(ctx, shadow.rec[5]);
    if (types?.length !== 1 || types[0] !== type) return null;
    if (cells.length === 1) return name;
    var step = cells[1];
    if (step.length !== 2 || step[0] !== '0' || !UUID.test(String(step[1]))) {
        var member = ctx.opts.parentAttributeMembers?.[type]?.byCell[step.join(':')];
        /* a borrowed catalog declares no owners in the extension: its Owner stays as cells (ЦА_Взаимодействие: ПодразделенияОрганизаций, 1/-5) */
        var table = /^cfg:(\w+?)(?:Ref|Object)\.([^.]+)$/.exec(type);
        if (member === 'Owner' && !(table && ctx.opts.extensionDeclaresOwners?.(table[1] + '.' + table[2]))) return null;
        return member ? name + '.' + member : null;
    }
    // In a shadowed path the platform names custom members by their extension UUID.
    var owner = /^cfg:(\w+?)(?:Ref|Object|RecordSet|RecordManager)\.([^.]+)$/.exec(type);
    var qualified = ctx.opts.localRefName?.(step[1]);
    var attribute = /^([^.]+\.[^.]+)\.Attribute\.([^.]+)$/.exec(qualified || '');
    return owner && attribute && attribute[1] === owner[1] + '.' + owner[2] ? name + '.' + attribute[2] : null;
}
function choiceValueXml(w, presentation, cv) {
    if (!w.local('Presentation', presentation, undefined, 'omit-property')) w.empty('Presentation');
    choiceInnerValueXml(w, 'Value', cv);
}
function choiceInnerValueXml(w, tag, cv) {
    if (cv[0] === 'nil') w.empty(tag, ' xsi:nil="true"');
    else if (cv[0] === 'array') {
        w.open(tag, ' xsi:type="v8:FixedArray"');
        cv[1].forEach(function (e) { w.open('v8:Value', ' xsi:type="FormChoiceListDesTimeValue"'); choiceValueXml(w, e[0], e[1]); w.close('v8:Value'); });
        w.close(tag);
    } else if (cv[0] === 'xr:ValueList') {
        if (!cv[1].length) { w.empty(tag, ' xsi:type="xr:ValueList"'); return; }
        w.open(tag, ' xsi:type="xr:ValueList"');
        cv[1].forEach(function (item) {
            w.open('xr:Item');
            if (item[0]) w.leaf('xr:Presentation', item[0]); else w.empty('xr:Presentation');
            w.leaf('xr:CheckState', item[1]);
            choiceInnerValueXml(w, 'xr:Value', item[2]);
            w.close('xr:Item');
        });
        w.close(tag);
    } else if (cv[0] === 'v8:StandardPeriod') {
        w.open(tag, ' xsi:type="v8:StandardPeriod"');
        w.leaf('v8:variant', cv[1][0], ' xsi:type="v8:StandardPeriodVariant"');
        if (cv[1][0] === 'Custom') {
            w.leaf('v8:startDate', cv[1][1]);
            w.leaf('v8:endDate', cv[1][2]);
        }
        w.close(tag);
    } else if (cv[1] === '') w.empty(tag, ' xsi:type="' + cv[0] + '"');
    else w.leaf(tag, cv[1], ' xsi:type="' + cv[0] + '"');
}
function choiceParams(ctx, tag, c0, done) {
    var c = null, k = -1;
    /* the cells sit in the field's own sub-record (a list of cells); the links marked 5006, of older records 5004 (конфигурация Б) */
    for (var h = 0; h < c0.length && k < 0; h++) {
        var sub = c0[h];
        if (!Array.isArray(sub) || isRec(sub)) continue;
        for (var i = 0; i < sub.length; i++) if (Array.isArray(sub[i]) && (sub[i][0] === '5006' || sub[i][0] === '5004') && /^\d+$/.test(sub[i][1])) { c = sub; k = i; break; }
    }
    if (k < 0) return;
    // an older record raised to the newest one has an empty {5007, 0} beside its links
    var links = c.find(function (x) { return Array.isArray(x) && x[0] === '5007' && +x[1] > 0; }) || c[k], n = +links[1];
    if (n) {
        var items = [], p = 2;
        for (var j = 0; j < n; j++) {
            var link = choiceLink(ctx, links, p);
            if (!link) { items = null; break; }
            items.push(link.item);
            p = link.next;
        }
        if (!items && ctx.opts.platformExport) ctx.note(tag + '.ChoiceParameterLinks');
        if (items) done.ChoiceParameterLinks = function () {
            var w = done.__w;
            w.open('ChoiceParameterLinks');
            items.forEach(function (x) { w.open('xr:Link'); w.leaf('xr:Name', x[0]); w.leaf('xr:DataPath', x[1], ' xsi:type="xs:string"'); w.leaf('xr:ValueChange', x[2]); w.close('xr:Link'); });
            w.close('ChoiceParameterLinks');
        };
    }
    var pr = c[k + 1];
    if (Array.isArray(pr) && pr[0] === '0' && /^\d+$/.test(pr[1]) && +pr[1] > 0) {
        var np = +pr[1], list = [];
        for (var q = 0; q < np; q++) {
            var nm = pr[2 + 2 * q], it = pr[3 + 2 * q];
            if (!isStr(nm) || !Array.isArray(it)) { list = null; break; }
            if (it.length === 1 && isStr(it[0]) && it[0].s === 'U') { list.push([nm.s]); continue; }
            if (!Array.isArray(it[2])) { list = null; break; }
            var cv = choiceValue(ctx, it[2]);
            if (!cv) { list = null; break; }
            list.push([nm.s, it[2][5], cv]);
        }
        if (list) done.ChoiceParameters = function () {
            var w = done.__w;
            w.open('ChoiceParameters');
            list.forEach(function (x) {
                w.open('app:item', ' name="' + escAttr(x[0]) + '"');
                if (!x[2]) w.empty('app:value', ' xsi:nil="true"');
                else {
                    w.open('app:value', ' xsi:type="FormChoiceListDesTimeValue"');
                    choiceValueXml(w, x[1], x[2]);
                    w.close('app:value');
                }
                w.close('app:item');
            });
            w.close('ChoiceParameters');
        };
    }
    /* the link by type: {3, n, path cells×n, linked item} 16 cells after the choice links ({3, 0, 0} without one; конфигурация В, Бух3) */
    var tl = c[k + 16];
    if (Array.isArray(tl) && tl[0] === '3' && +tl[1] > 0) {
        var tm = +tl[1], tcells = tl.slice(2, 2 + tm), titem = tl[2 + tm];
        if (tcells.length === tm && tcells.every(Array.isArray) && /^\d+$/.test(String(titem))) {
            var steps = [String(tm)].concat(tcells);
            var tpath = dataPath(ctx, steps) || inheritedAttributePath(ctx, steps) ||
                tcells.map(function (x) { return x.map(String).join(':'); }).join('/');
            done.TypeLink = function () {
                var w = done.__w;
                w.open('TypeLink'); w.leaf('xr:DataPath', tpath); w.leaf('xr:LinkItem', String(titem)); w.close('TypeLink');
            };
        }
    }
}

var TITLE_PATH_AT = { Page: 4, UsualGroup: 5 };
/* A title can refer to an attribute, a table's current row or a section's row count. */
function titleDataPath(ctx, tag, c, done) {
    var sub = c[20];
    if (!Array.isArray(sub) || isRec(sub)) return;
    var path = sub[TITLE_PATH_AT[tag]];
    if (Array.isArray(path) && /^[1-9]\d*$/.test(path[0]) && path.length === +path[0] + 1 && Array.isArray(path[1])) {
        var title = dataPath(ctx, path);
        // A removed section still has a stored title path ending in the title member code.
        if (!title && ctx.opts.ext === false && path.at(-1)?.length === 1 && path.at(-1)[0] === '100000000') {
            // An unresolved section count has no representation on a dynamic list.
            if (path[1].length === 1 && tableListAttr(ctx, ['1', path[1]])) return;
            title = rawDataPath(ctx, path, true, true);
        }
        /* an attribute no longer in the form: its id (an extension's forms; ЗУП 8.5: six document forms) */
        if (!title && path[0] === '1' && path[1].length === 1 && /^\d+$/.test(path[1][0])) title = String(path[1][0]);
        if (title) { done.TitleDataPath = function () { done.__w.leaf('TitleDataPath', title); }; return; }
    }
    for (var i = 0; i < sub.length; i++) {
        var x = sub[i];
        if (!Array.isArray(x) || x.length < 3 || !/^\d+$/.test(x[0]) || !Array.isArray(x[1]) || x[1].length !== 1) continue;
        var last = x[x.length - 1];
        if (!Array.isArray(last) || last[0] !== '100000000') continue;
        var p = dataPath(ctx, x) || (adoptedForm || inBaseForm ? rawDataPath(ctx, x) : null);
        if (p) done.TitleDataPath = function () { done.__w.leaf('TitleDataPath', p); };
        return;
    }
}

/* Additional column groups are emitted in the order of their member paths. */
function compareAddedPaths(left, right) {
    var a = left.path, b = right.path;
    for (var i = 1; i < Math.min(a.length, b.length); i++) {
        var x = a[i], y = b[i], code = +x[0] - +y[0];
        if (code) return code;
        if (x[1] !== y[1]) return String(x[1] || '') < String(y[1] || '') ? -1 : 1;
    }
    return a.length - b.length;
}

function nearestTable(ctx, id) {
    var order = [];
    (function walk(rec) {
        canon(rec).children.forEach(function (ch) {
            if (!Array.isArray(ch.rec)) return;
            order.push({ id: String(ch.rec[1][0]), table: String(ch.cls).slice(0, 8) === '143c00f7' });
            walk(ch.rec);
        });
    })(ctx.tree[1]);
    var at = order.findIndex(function (e) { return e.id === id; });
    var next = order.slice(at + 1).concat(order.slice(0, at).reverse()).filter(function (e) { return e.table; })[0];
    return next ? ctx.items[next.id] || '' : '';
}
var COMPANION_SUFFIX = {
    ContextMenu: 'КонтекстноеМеню', AutoCommandBar: 'КоманднаяПанель',
    ExtendedTooltip: 'РасширеннаяПодсказка', SearchStringAddition: 'СтрокаПоиска',
    ViewStatusAddition: 'СостояниеПросмотра', SearchControlAddition: 'УправлениеПоиском'
};
var CONTAINER_TOOLTIPS = new Set(['Button', 'ButtonGroup', 'CommandBar', 'Popup', 'UsualGroup', 'Pages', 'Page', 'ColumnGroup']);

function defaultCompanion(ctx, w, tag, owner, generatedChild, legacyOwner) {
    var expectedName = owner ? owner + COMPANION_SUFFIX[tag] : '';
    /* the form keeps an item of that name not attached to its owner: its id (Бух3: a table's additions 5…13 after its tooltip 4) */
    if (!ctx.__itemByName) { ctx.__itemByName = {}; Object.keys(ctx.items).forEach(function (k) { var v = ctx.items[k]; if (typeof v === 'string' && /^\d+$/.test(k) && !(v in ctx.__itemByName)) ctx.__itemByName[v] = k; }); }
    var kept = expectedName ? ctx.__itemByName[expectedName] : undefined;
    if (kept !== undefined) delete ctx.__itemByName[expectedName];
    var legacyNames = legacyOwner || +ctx.tree[1][0] <= 28;   // in every mode: БЛМ, 8.3.25
    var name = kept !== undefined || legacyNames ? expectedName : '';
    /* The runtime gives children of a newly created addition unused numeric names. */
    if (!name && kept === undefined && generatedChild) {
        if (!ctx.__companionNames) ctx.__companionNames = new Set(Object.values(ctx.items));
        var next = ctx.__nextCompanionName || 1;
        while (ctx.__companionNames.has(String(next))) next++;
        name = String(next);
        ctx.__companionNames.add(name);
        ctx.__nextCompanionName = next + 1;
    }
    var attrs = ' name="' + escAttr(name) + '" id="' + (kept !== undefined ? kept : ++ctx.nextCompanionId) + '"';
    var addition = Object.keys(ADDITIONS).find(function (key) { return ADDITIONS[key] === tag; });
    if (addition === undefined) { w.empty(tag, attrs); return; }
    w.open(tag, attrs);
    w.open('AdditionSource');
    w.leaf('Item', owner);
    w.leaf('Type', ADDITION_TYPE[addition]);
    w.close('AdditionSource');
    defaultCompanion(ctx, w, 'ContextMenu', name, kept === undefined, legacyOwner);
    defaultCompanion(ctx, w, 'ExtendedTooltip', name, kept === undefined, legacyOwner);
    w.close(tag);
}

/* The platform allocates the row-actions controls after the table's columns.
 * Those controls have ids but are absent from the XML of the table itself. */
function rowActionsStart(rec) {
    return rec.findIndex(function (r) { return Array.isArray(r) && r[0] === '22' && (r[5] === '10' || r[5] === '11'); });
}
function storedRowActions(rec, from, table) {
    if (from < 0) return 0;
    var existing = 0;
    for (var i = from; i < rec.length; i++) {
        var r = rec[i];
        if (!isRec(r)) continue;
        if (r[0] === '22' && (r[5] === '10' || table && r[5] === '11')) existing++;
        else if (table && r[0] === '6' && (r[5] === '0' || r[5] === '2')) {
            existing++;
            canon(r).companions.forEach(function (child) {
                var tag = companionTag(child);
                if (tag === 'ContextMenu' || tag === 'ExtendedTooltip') existing++;
            });
        }
    }
    return existing;
}

/* A stored companion can have only {0} instead of a persistent item id. Its
 * name and properties still belong to the record; only its id is allocated
 * during export. Row-action controls are outside the main companion region. */
function addVirtualCompanions(rec, comp, before, field) {
    rec.forEach(function (r, i) {
        if (before >= 0 && i >= before) return;
        if (!Array.isArray(r) || !Array.isArray(r[1]) || r[1].length !== 1 || r[1][0] !== '0' || !isStr(r[6])) return;
        var tag = companionTag(r);
        if (tag && !comp[tag] && (rec[i - 1] === '1' || field && ADDITIONS[r[5]] === tag)) comp[tag] = r;
    });
}

var TABLE_VIEW_MODE_TYPE = 'c04ead79-749a-4981-915e-6fcb144f44e4';
var TABLE_VIEW_MODES = { '0': 'All', '1': 'QuickAccess' };

function detachedFormId(value) {
    return typeof value === 'string' && /^[1-9]\d{0,9}$/.test(value) && +value <= 2147483647;
}
function detachedListField(value) {
    return detachedFormId(value) && value !== '10000000';
}
var DETACHED_FORM_FIELD_TAGS = { label: 'LabelField', checkbox: 'CheckBoxField', input: 'InputField', picture: 'PictureField' };
function validListMapName(value) {
    return typeof value === 'string' && value.length > 0 && value.length <= 4096 && !/[\u0000-\u001f]/.test(value);
}
function validDetachedFormFields(rows) {
    if (!Array.isArray(rows) || !rows.length) return false;
    var seen = new Set(), requirements = new Set(), maps = new Map(), detached = new Map();
    var valid = rows.every(function (row) {
        if (!Array.isArray(row)) return false;
        var kind = row[0], key, attribute, field;
        if (row.length === 4 && Object.hasOwn(DETACHED_FORM_FIELD_TAGS, kind) && detachedFormId(row[1]) &&
            detachedFormId(row[2]) && detachedListField(row[3])) {
            key = 'binding:' + row[1];
            attribute = row[2]; field = row[3];
        } else if (row.length === 4 && kind === 'require' && detachedFormId(row[1]) && Number.isSafeInteger(row[2]) &&
            row[2] >= 0 && detachedListField(row[3])) {
            key = 'require:' + row[1] + ':' + row[2];
            attribute = row[1]; field = row[3];
            var requirement = attribute + ':' + field;
            if (requirements.has(requirement)) return false;
            requirements.add(requirement);
        } else if (row.length === 2 && kind === 'list-auto-save-absent' && detachedFormId(row[1])) {
            key = kind + ':' + row[1];
        } else if (row.length === 5 && kind === 'map' && detachedFormId(row[1]) && detachedListField(row[2]) &&
            validListMapName(row[3]) && (row[4] === null || validListMapName(row[4]))) {
            key = 'map:' + row[1];
            maps.set(row[1], row[2]);
        } else return false;
        if (attribute !== undefined) {
            if (!detached.has(attribute)) detached.set(attribute, new Set());
            detached.get(attribute).add(field);
        }
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
    return valid && Array.from(maps).every(function ([attribute, field]) {
        return detached.has(attribute) && !detached.get(attribute).has(field);
    });
}
function detachedListFieldMap(list) {
    var id = Object.keys(list.fields).reduce(function (max, id) {
        return detachedListField(id) && +id > +max ? id : max;
    }, '0');
    return id !== '0' ? ['map', list.id, id, list.fields[id], list.fields.$second?.[id] || null] : null;
}
function recordDetachedFormField(ctx, list, row) {
    ctx.opts.onDetachedFormField(row);
    var seen = ctx.detachedFieldMaps ||= new Set();
    if (seen.has(list.id)) return;
    seen.add(list.id);
    // The platform assigns IDs above the saved map when it adds available fields.
    var map = detachedListFieldMap(list);
    if (map) ctx.opts.onDetachedFormField(map);
}
function element(ctx, w, cls, rec) {
    var k = canon(rec), c = upgrade(String(cls).slice(0, 8), k.c);
    var tag = tagOf(cls, c);
    /* a command source kept as a short list is taken for a child record and cut out: the cells after it are one place closer */
    var csrc = (tag === 'ButtonGroup' || tag === 'CommandBar' || tag === 'Popup') ? commandSource(ctx, rec) : null;
    if (csrc && !Array.isArray(c[20])) c = c.slice(0, 20).concat(['0'], c.slice(20));
    var name = nameOf(c), id = String(rec[1][0]);
    if (!tag) { ctx.note('элемент «' + name + '» неизвестного вида (' + cls + ' ' + c[5] + ') пропущен'); return; }
    if (tag === 'ContextMenu' || tag === 'AutoCommandBar') { companion(ctx, w, tag, rec); return; }
    if (tag === 'RepresentableDocumentField') {
        if (ctx.opts.version && ctx.opts.version !== '2.22') { ctx.note(tag + ' требует формат 2.22'); return; }
        if (k.c[0] !== '48' || k.c[39]?.[0] !== '0' || k.c[39].length !== 13) { ctx.note(tag + ': неподдерживаемая запись'); return; }
    }
    /* The nearest table is a fallback when the addition has no resolvable source. */
    if (ADDITIONS[c[5]] === tag && String(cls).slice(0, 8) === 'c5259a1d') { companion(ctx, w, tag, rec, nearestTable(ctx, id)); return; }
    w.open(tag, ' name="' + escAttr(name) + '" id="' + id + '"' + displayImportance(tag, k.c));
    var comp = {};
    var field = /Field$/.test(tag), decoration = /Decoration$/.test(tag), table = tag === 'Table';
    var actionStart = ctx.opts.v85 && (field || table) ? rowActionsStart(rec) : -1;
    k.companions.forEach(function (r) {
        var t = companionTag(r);
        if (t && !comp[t] && (actionStart < 0 || rec.indexOf(r) < actionStart)) comp[t] = r;
    });
    if (ctx.nextCompanionId !== undefined) addVirtualCompanions(rec, comp, actionStart, field);
    var done = {};
    var picProps = pictureProps(tag);
    if (picProps.length) {
        var found = [];
        if (tag !== 'InputField') {
            (function scan(a) { a.forEach(function (v) { if (isPicture(v)) found.push(v); else if (Array.isArray(v) && !isRec(v)) scan(v); }); })(rec);
        }
        /* cells of the field kinds with several picture properties (learned from exports) */
        var pm = pictureCells(tag, found.length);
        picProps.forEach(function (pn, j) {
            var path = INPUT_FIELD_PICTURES[pn];
            var cell = tag === 'InputField' ? path && at(k.c, path) : found[pm ? pm[pn] : j];
            var pv = pictureValue(cell, pn, b64bytes, ctx.opts.unresolvedType != null && tag !== 'PictureDecoration');  // a decoration keeps it (KonturExtern)
            done[pn] = function () {
                if (!pv) return;
                pictureXml(w, pv, pn);
                if (pv.file) ctx.files.push({ path: 'Items/' + name + '/' + pv.file.name, data: pv.file.data });
            };
        });
    }
    if (tag !== 'Button' && tag !== 'Table' && !/Decoration$/.test(tag) && CLASS8[cls.slice(0, 8)] === CLASSES['77ffcc29-7f2d-4223-b22f-19666e7250ba']) {
        done.DataPath = function () {
            var path = c[11], p = dataPath(ctx, path);
            // An unmapped zero field in a configuration's dynamic list is an empty binding.
            if (!p && ctx.opts.ext === false && path?.[0] === '2' && path[1]?.length === 1 &&
                path[2]?.length === 1 && path[2][0] === '0' && ctx.attrs[path[1][0]]?.fields) return;
            p = p || inheritedAttributePath(ctx, path) || rawDataPath(ctx, path);
            if (p) w.leaf('DataPath', p);
            else if (Array.isArray(path) && path[0] !== '0') {
                var attribute = path[1]?.[0], fieldId = path[2]?.[0], list = ctx.attrs[attribute];
                var bindingKind = Object.keys(DETACHED_FORM_FIELD_TAGS).find(kind => DETACHED_FORM_FIELD_TAGS[kind] === tag);
                if (bindingKind && ctx.opts.ext === false && plainForm && ctx.opts.onDetachedFormField &&
                    path[0] === '2' && path.length === 3 && Array.isArray(path[1]) && path[1].length === 1 &&
                    Array.isArray(path[2]) && path[2].length === 1 && list?.fields && !Object.hasOwn(list.fields, fieldId) &&
                    detachedFormId(id) && detachedFormId(attribute) && detachedListField(fieldId)) {
                    var savedMap = detachedListFieldMap(list);
                    var listOpts = listProps(list.rec);
                    var document = /^Document\./.test(ctx.opts.refName?.(listOpts.MainTable?.[2]) || '');
                    if (!list.manual && document && (!savedMap || +savedMap[2] <= +fieldId)) {
                        ctx.note(tag + '.DataPath ' + s(path));
                    } else recordDetachedFormField(ctx, list, [bindingKind, id, attribute, fieldId]);
                } else if (!(ctx.opts.platformExport && path[0] === '2' && path[1]?.length === 1 && path[2]?.length === 1 &&
                    list?.fields && /^\d+$/.test(fieldId))) ctx.note(tag + '.DataPath ' + s(path));   // a field the list lost: the platform writes no path
            }
        };
        done.FooterDataPath = function () {
            /* a borrowed form's footer, like its data path, keeps an unresolved path as its cells (Ремонты, СпецификацияНоменклатуры) */
            var fp = dataPath(ctx, c[12]) || rawDataPath(ctx, c[12]);
            if (fp) w.leaf('FooterDataPath', fp); else if (Array.isArray(c[12]) && c[12][0] !== '0') ctx.note(tag + '.FooterDataPath ' + s(c[12]));
        };
    }
    if (tag === 'InputField' && at(c, [39, 62, 0]) === '1') {
        /* These paths start at the field's DataPath. */
        Object.keys(MULTIPLE_VALUE_PATHS).forEach(function (prop) {
            var relative = at(c, [39, 62, MULTIPLE_VALUE_PATHS[prop]]), base = c[11];
            if (!Array.isArray(relative) || relative[0] === '0') return;
            done[prop] = function () {
                if (Array.isArray(base) && +base[0] > 0 && +relative[0] > 0) {
                    var full = [String(+base[0] + +relative[0])].concat(base.slice(1, +base[0] + 1), relative.slice(1, +relative[0] + 1));
                    var path = dataPath(ctx, full) || rawDataPath(ctx, full, true);
                    if (path) { w.leaf(prop, path); return; }
                }
                ctx.note(tag + '.' + prop + ' ' + s(relative));
            };
        });
    }
    var clc = choiceListCell(c, tag) || choiceListCell(k.c, tag);   /* an older block 39 loses it in the upgrade */
    if (clc && PROPS && PROPS.kinds[tag] && PROPS.kinds[tag].order.indexOf('ChoiceList') >= 0) done.ChoiceList = function () { if (!choiceListXml(ctx, w, clc, name)) ctx.note(tag + '.ChoiceList не разобран'); };
    if (tag === 'InputField' && ctx.opts.refName) {
        var choiceForm = at(k.c, [39, 25]);
        if (UUID.test(choiceForm) && choiceForm !== '00000000-0000-0000-0000-000000000000') {
            done.ChoiceForm = function () { w.leaf('ChoiceForm', (ctx.opts.choiceFormName || ctx.opts.refName)(choiceForm) || choiceForm); };
        }
    }
    done.__w = w;
    done.__from = w.lines.length;
    colorProps(ctx, tag, c, done, k.c);
    var groupBlock = k.c[20];
    var titleAt = Array.isArray(groupBlock) ? GROUP_TITLE_85[tag + ' ' + groupBlock[0]] : undefined;
    if (ctx.opts.v85 && titleAt !== undefined) done.ShowTitle = function () {
        var state = groupBlock[titleAt];
        if (state === '0' || state === '1') w.leaf('ShowTitle', state === '1' ? 'true' : 'false');
    };
    if (ctx.opts.v85 && tag === 'UsualGroup' && /^3[5-8]$/.test(at(k.c, [20, 0]))) done.ShowAsCard = function () {
        if (k.c[20][29] === '1') w.leaf('ShowAsCard', 'true');
    };
    if (tag === 'Page' || tag === 'UsualGroup') titleDataPath(ctx, tag, c, done);
    if (PROPS && PROPS.kinds[tag] && PROPS.kinds[tag].order.indexOf('ChoiceParameterLinks') >= 0) choiceParams(ctx, tag, c, done);
    if (csrc) done.CommandSource = function () { w.leaf('CommandSource', csrc); };
    if (tag === 'Table' && Array.isArray(c[11]) && c[11][0] === '1' && Array.isArray(c[11][1])) {
        var la = ctx.attrs[String(c[11][1][0])] || (ctx.baseAttrs || {})[String(c[11][1][0])];
        /* a table of a dynamic list: the list's properties, mostly at their defaults */
        if (la && JSON.stringify(la.rec.slice(0, 8)).indexOf('65abad24-838b-4987-8b35-ed9e2bd4d9c8') >= 0) {
            done.AutoRefresh = function () { listBlock(ctx, w, la, k.ext); };
            done.__list = true;
            ['AutoRefreshPeriod', 'Period', 'ChoiceFoldersAndItems', 'RestoreCurrentRow', 'TopLevelParent', 'ShowRoot', 'AllowRootChoice', 'UpdateOnDataChange', 'UserSettingsGroup', 'AllowGettingCurrentRowURL'].forEach(function (n) { done[n] = function () {}; });
        }
    }
    /* a borrowed table keeps no data path of its own: the property block still marks a list */
    if (tag === 'Table' && !done.__list && (adoptedForm || inBaseForm)) {
        var tpb = tableListProps(k.ext);
        /* a path to an attribute the form does not hold (the base form's own list) marks no list either */
        var known = Array.isArray(c[11]) && c[11][0] === '1' && Array.isArray(c[11][1]) && (ctx.attrs[String(c[11][1][0])] || (ctx.baseAttrs || {})[String(c[11][1][0])]);
        if (tpb && !(Array.isArray(c[11]) && c[11][0] !== '0' && known !== undefined && known !== false)) {
            var pseudo = { name: nameOf(c), rec: [] };
            done.AutoRefresh = function () { listBlock(ctx, w, pseudo, tpb); };
            /* a list the form does not hold writes no command set (the commands are the list's) */
            done.__pseudoList = true;
            ['AutoRefreshPeriod', 'Period', 'ChoiceFoldersAndItems', 'RestoreCurrentRow', 'TopLevelParent', 'ShowRoot', 'AllowRootChoice', 'UpdateOnDataChange', 'UserSettingsGroup', 'AllowGettingCurrentRowURL'].forEach(function (n) { done[n] = function () {}; });
            done.__list = true;
        }
    }
    /* a table that is no list writes each list property its block holds, a default too (ibcmd 8.5.4 XDTO oracle) */
    /* ... but not those left from a list the table once showed: that block holds the list's own parts as well (a borrowed table rebound to a value table) */
    if (tag === 'Table' && !done.__list && k.ext && !(k.ext['15'] && k.ext['19'])) {
        var le = k.ext, lb = function (n) { return le[n][1] === '1' ? 'true' : 'false'; };
        var ownList = {
            AutoRefresh: [5, function () { return lb(5); }],
            AutoRefreshPeriod: [6, function () { return /^\d+$/.test(String(le[6][1])) ? String(le[6][1]) : null; }],
            ChoiceFoldersAndItems: [8, function () { return { '0': 'Items', '1': 'Folders', '2': 'FoldersAndItems' }[le[8][2]] || null; }],
            RestoreCurrentRow: [9, function () { return lb(9); }],
            ShowRoot: [11, function () { return lb(11); }],
            AllowRootChoice: [12, function () { return lb(12); }],
            UpdateOnDataChange: [14, function () { return { '0': 'Auto', '1': 'DontUpdate' }[le[14][2]] || null; }],
            /* beside a list's row picture it is left from that list as well (ЗУП: value trees, the block {19, 20}; ibcmd 8.5.1 and 8.5.4 write nothing) */
            /* the mode of 8.2 has no such property outside a list */
            AllowGettingCurrentRowURL: [20, function () { return le['19'] || !ctx.opts.ext && ctx.opts.compat > 0 && ctx.opts.compat < 80300 ? null : lb(20); }]
        };
        Object.keys(ownList).forEach(function (n) {
            var code = ownList[n][0], value = ownList[n][1];
            if (Array.isArray(le[code])) done[n] = function () { var v = value(); if (v !== null) w.leaf(n, v); };
        });
    }
    /* the limits of an input field: typed values in cells 16 and 17 of the block 39 ({"U"} = not set) */
    if (tag === 'InputField' && Array.isArray(k.c[39])) ['MinValue', 'MaxValue'].forEach(function (pn, pi) {
        var tv = k.c[39][16 + pi];
        done[pn] = function () {
            if (Array.isArray(tv) && isStr(tv[0]) && tv[0].s === 'N' && tv.length === 2) w.leaf(pn, String(tv[1]), ' xsi:type="xs:decimal"');
            else if (Array.isArray(tv) && isStr(tv[0]) && tv[0].s === 'S' && isStr(tv[1]) && tv.length === 2) {
                if (tv[1].s) w.leaf(pn, tv[1].s, ' xsi:type="xs:string"');
                else w.empty(pn, ' xsi:type="xs:string"');
            }
            else if (!(Array.isArray(tv) && isStr(tv[0]) && tv[0].s === 'U')) ctx.note('InputField.' + pn + ' ' + s(tv));
        };
    });
    /* a spreadsheet field writes the pointer right after the selection (the property list lacks it) */
    if (tag === 'SpreadSheetDocumentField' && Array.isArray(c[39])) done.SelectionShowMode = function () {
        /* the selection is cell 30: 1 by default, 0 when active, 2 never, 3 with several cells (ЗУП 8.5: 4 of 4, 1 of 1, 82 defaults;
         * АТ КоммерческоеПредложениеКлиенту: 2 alone gives DontShow without a pointer); the pointer is cell 27, 1 = Regular
         * (РабочееМестоРуководителя4 of Designer: both) */
        var legacySheet = (k.c[0] === '30' || k.c[0] === '32') && at(k.c, [39, 0]) === '7' ||
            k.c[0] === '33' && at(k.c, [39, 0]) === '9';
        if (legacySheet && at(k.c, [39, 11]) === '0') w.leaf('SelectionShowMode', 'WhenActive');
        else if (c[39][30] === '2') w.leaf('SelectionShowMode', 'DontShow');
        else if ((c[39][0] === '15' || (c[39][0] === '13' && c[39].length > 31) || (c[39][0] === '12' && c[39][11] === '0')) && (c[39][30] === '0' || c[39][30] === '3' || c[39][30] === '4')) w.leaf('SelectionShowMode', { 0: 'WhenActive', 3: 'WhenMultipleCellsSelected', 4: 'WhenMultipleCellsSelectedWhenActive' }[c[39][30]]);
        /* the selection of drawings is cell 31 of a block of version 13 or 15: 2 = Auto by default, 0 Show, 1 DontShow
         * (ibcmd 8.3.27 of ВитринаЭлементов's field with each value; its export writes it after SelectionShowMode) */
        if ((c[39][0] === '13' || c[39][0] === '15') && c[39].length > 31 && (c[39][31] === '0' || c[39][31] === '1')) w.leaf('DrawingSelectionShowMode', c[39][31] === '0' ? 'Show' : 'DontShow');
        if (c[39][27] === '1') w.leaf('PointerType', 'Regular');
    };
    if (tag === 'SpreadSheetDocumentField' && Array.isArray(c[39])) done.ShowGroups = function () {
        /* a block of version 13 keeps the groups shown in cell 14, 0 = hidden (АТ: the same field, ShowGroups false) */
        /* so does one of version 15 (ВитринаЭлементов; the pairs keep the cell set) */
        if (/^(?:9|12|13|15)$/.test(c[39][0]) && c[39][14] === '0') w.leaf('ShowGroups', 'false');
    };
    if (tag === 'CheckBoxField' && k.c[0] === '30' && k.c[16] === '1') done.DefaultItem = function () { w.leaf('DefaultItem', 'true'); };
    /* the shortcut of an element: {0, key, modifiers} in its own cell of the record */
    if (SHORTCUT_AT[tag] !== undefined) done.Shortcut = function () { var sc = shortcutText(ctx, k.c[SHORTCUT_AT[tag]], k.c[0] === '12'); if (sc !== null) w.leaf('Shortcut', sc); };
    // Versions 28, 29 and 34 store VerticalStretch in cell 39.
    if (tag === 'Button' && (k.c[0] === '28' || k.c[0] === '29' || !ctx.opts.v85 && k.c[0] === '34')) done.VerticalStretch = function () { if (k.c[39] === '1') w.leaf('VerticalStretch', 'true'); };
    /* the types an input field takes: the pattern in cell 34 of its block (конфигурация Б: БанковскийСчетКонтрагента) */
    if (tag === 'InputField' && Array.isArray(c[39]) && Array.isArray(c[39][34]) && c[39][34].length > 1) done.AvailableTypes = function () { typeXml(ctx, w, c[39][34], 'AvailableTypes'); };
    /* a table of version 73 keeps it in cell 51 (Sbis: Ctrl+S); versions 53 and 55 the same */
    if (tag === 'Table' && (k.c[0] === '73' || k.c[0] === '55' || k.c[0] === '53') && Array.isArray(k.c[51])) done.Shortcut = function () { var sc = shortcutText(ctx, k.c[51]); if (sc !== null) w.leaf('Shortcut', sc); };
    /* The presence flag and the visibility override are independent of the bar's location and row colouring. */
    /* 8.3 does not expose the separate visibility override. In 8.5 the
     * effective location follows that override; an explicit None stays hidden. */
    if (tag === 'Table' && k.c[0] === '73' && k.c[103] === '1' && ctx.opts.v85) {
        var tableBarVisibility = k.c[8] === '0' ? 'false' : { 0: 'false', 1: 'true', 2: 'auto' }[k.c[104]];
        if (tableBarVisibility !== undefined) {
            done.ShowCommandBar = function () { w.leaf('ShowCommandBar', tableBarVisibility); };
            done.CommandBarLocation = function () {
                if (tableBarVisibility === 'false') w.leaf('CommandBarLocation', 'None');
                else if (tableBarVisibility === 'true') w.leaf('CommandBarLocation', k.c[8] === '3' ? 'Bottom' : 'Top');
            };
        }
    }
    if (tag === 'Table') done.CommandSet = function () { var ns = done.__pseudoList || (adoptedForm || inBaseForm) && Array.isArray(c[11]) && c[11][0] === '0' || tableUnresolved(ctx, k.c[11], true) ? null : tableCommandSet(k.c, ctx); if (ns) ns = tableCommandsShown(ctx, k.c, ns, c); if (ns && ns.length) { w.open('CommandSet'); ns.forEach(function (n) { w.leaf('ExcludedCommand', n); }); w.close('CommandSet'); } };
    if (FIELD_COMMAND_SET_TAGS.has(tag)) done.CommandSet = function () {
        /* cell 47; a spreadsheet field of version 37 keeps it one cell further (ЗУП 8.5: УправлениеКадровымРезервом) */
        var ids = fieldCommandSet(k.c, tag);
        if (!ids) return;
        // The spreadsheet field can retain an obsolete exclusion for a formatted-document command.
        if (tag === 'SpreadSheetDocumentField') {
            ids = ids.filter(function (id) { return FORMATTED_COMMANDS[id] !== 'PasteFromClipboard'; });
        }
        if (!ids.length) return;
        var names = ids.map(function (id) {
            return FIELD_COMMANDS[tag]?.[id] || NAMES.commands[id] || EXTRA_COMMANDS[id] || LEARNED_COMMANDS[id];
        });
        if (names.some(function (name) { return !name; })) { ctx.note(tag + '.CommandSet: неизвестная команда'); return; }
        w.open('CommandSet');
        Array.from(new Set(names)).sort().forEach(function (name) { w.leaf('ExcludedCommand', name); });
        w.close('CommandSet');
    };
    if (tag === 'Table') done.DataPath = function () {
        var path = k.c[11], p = dataPath(ctx, path) || inheritedAttributePath(ctx, path) || rawDataPath(ctx, path);
        if (p) w.leaf('DataPath', p); else done.__noData = true;
    };
    /* 788 tables of a configuration: cell 91 is 1 only where the mode is the default one */
    if (tag === 'Table') done.FileDragMode = function () { if (c[91] !== '1') w.leaf('FileDragMode', 'AsFile'); };
    var unresolvedExternalTableSource = false;
    if (tag === 'Table') {
        var path = k.c[11], tdp = dataPath(ctx, path);
        unresolvedExternalTableSource = ctx.opts.externalObject && +path?.[0] > 0 && !tdp;
        var filter = /\.Settings\.Filter$/.test(tdp);
        var composer = /\.UserSettings$/.test(tdp) && path[+path[0] - 1];
        var userSettings = composer && (/\.SettingsComposer\.UserSettings$/.test(tdp) ||
            composer[0] === '0' && ctx.opts.isComposer?.(composer[1]) ||
            path[0] === '2' && ctx.attrs[path[1][0]] && isSettingsComposer(ctx.attrs[path[1][0]]));
        var mode = k.ext[3], detail = k.ext[4];
        var viewMode = Array.isArray(mode) && isStr(mode[0]) && mode[0].s === '#' && mode[1] === TABLE_VIEW_MODE_TYPE && TABLE_VIEW_MODES[mode[2]];
        var detailMode = Array.isArray(detail) && isStr(detail[0]) && detail[0].s === 'B' && (detail[1] === '0' || detail[1] === '1');
        if (viewMode || filter || userSettings) done.ViewMode = function () { w.leaf('ViewMode', viewMode || 'All'); };
        if (detailMode || filter) done.SettingsNamedItemDetailedRepresentation = function () {
            w.leaf('SettingsNamedItemDetailedRepresentation', detailMode && detail[1] === '1' ? 'true' : 'false');
        };
        /* The user-settings collection of a composer has a platform default. */
        if (userSettings && ctx.opts.v85) {
            done.ComplexSettingsViewMode = function () { w.leaf('ComplexSettingsViewMode', 'Show'); };
        }
    }
    /* the row picture: a column of the table's attribute, {1, {column}}; 10000000 is the list's own picture column */
    if (tag === 'Table') done.RowPictureDataPath = function () {
        var v = k.c[43], dp = k.c[11];
        if (Array.isArray(v) && +v[0] > 1 && v.length === +v[0] + 1 && Array.isArray(dp) && +dp[0] > 0) {
            var path = dataPath(ctx, [String(+dp[0] + +v[0])].concat(dp.slice(1, +dp[0] + 1), v.slice(1)));
            if (path) w.leaf('RowPictureDataPath', path);
            return;
        }
        /* a member of the data behind the table, {1, {kind, uuid}}: one more step of the table's path (`Объект.Товары.РасхождениеЗаказ`) */
        if (Array.isArray(v) && v[0] === '1' && Array.isArray(v[1]) && v[1].length === 2 && Array.isArray(dp) && +dp[0] > 0) {
            var tablePath = dataPath(ctx, dp), member = dataPath(ctx, [String(+dp[0] + 1)].concat(dp.slice(1, +dp[0] + 1), [v[1]]));
            if (tablePath && member && member.indexOf(tablePath + '.') === 0) w.leaf('RowPictureDataPath', member);
            return;
        }
        /* A table without a data path can bind its row picture directly to an inherited form attribute. */
        if (Array.isArray(v) && v[0] === '1' && Array.isArray(v[1]) && v[1].length === 1 && v[1][0] !== '0' && Array.isArray(dp) && dp[0] === '0' && dp.length === 1) {
            w.leaf('RowPictureDataPath', inheritedAttributePath(ctx, v) || String(v[1][0]));
            return;
        }
        if (!Array.isArray(v) || v[0] !== '1' || !Array.isArray(v[1]) || v[1].length !== 1 || !Array.isArray(dp) || !Array.isArray(dp[1])) return;
        if (+dp[0] > 1 && dp[1].length === 1) {
            var nested = dataPath(ctx, [String(+dp[0] + 1)].concat(dp.slice(1, +dp[0] + 1), [v[1]]));
            if (nested) { w.leaf('RowPictureDataPath', nested); return; }
            /* a value list in an attribute of the object (БСП: Объект.ОбъектыМетаданных.Picture): its column by the list's code */
            var listOwnerPath = dataPath(ctx, dp), vlColumn = VALUE_LIST_COLUMNS[String(v[1][0])];
            if (listOwnerPath && vlColumn && Array.isArray(dp[+dp[0]]) && dp[+dp[0]][0] === '0') { w.leaf('RowPictureDataPath', listOwnerPath + '.' + vlColumn); return; }
        }
        /* a value list kept in a column of the current row of another table */
        if (dp[1].length === 2) {
            var listPath = dataPath(ctx, dp), listColumn = VALUE_LIST_COLUMNS[String(v[1][0])];
            if (listPath && listColumn && dataPath(ctx, [String(+dp[0] + 1)].concat(dp.slice(1, +dp[0] + 1), [[String(v[1][0])]])) === listPath + '.' + listColumn) w.leaf('RowPictureDataPath', listPath + '.' + listColumn);
            return;
        }
        if (dp[1].length !== 1) return;
        var owner = ctx.attrs[String(dp[1][0])], col = String(v[1][0]);
        if (!owner || col === '0') return;
        /* a standard column of a record set by its negative code (Клиента: НаборЗаписей.Active of an accounting register, -5) */
        if (/^-\d+$/.test(col)) { var stdCol = dataPath(ctx, ['2', dp[1], [col]]); if (stdCol) w.leaf('RowPictureDataPath', stdCol); return; }
        /* the picture of a table that is not a dynamic list has no name: the cells as they are */
        if (col === '10000000' && !owner.fields) { w.leaf('RowPictureDataPath', owner.id + '/' + col); return; }
        var cn = col === '10000000' ? 'DefaultPicture' : owner.columns[col] || (owner.fields && owner.fields[col]) || (isValueList(owner) && VALUE_LIST_COLUMNS[col]);
        // Legacy extensions keep the picture's name in the row picture property.
        var legacyPicture = col === '10000000' && legacyExtensionPicture(ctx, owner);
        if (cn) w.leaf('RowPictureDataPath', (!legacyPicture && listTilde(ctx, owner, cn) ? '~' : '') + owner.name + '.' + cn);
        // A legacy dynamic list can carry an unbound picture slot even when it has no such field.
        else if (col === '1000000000' && ctx.opts.ext === false && tableListAttr(ctx, dp)) return;
        else if (dp[0] === '1' && /^\d+$/.test(col)) w.leaf('RowPictureDataPath', dp[1][0] + '/' + col);
    };
    /* the row filter, nil as the table's last property: older records keep it
     * as the extra property 13 = {U}; fresh builds keep nothing and the export
     * writes it for a value table attribute or a tabular section */
    if (tag === 'Table') done.RowFilter = function () {
        var f = k.ext && k.ext['13'];
        /* Value trees and value lists have no row filter, even when an older
         * record explicitly stores an empty filter. */
        var rfOwner = Array.isArray(c[11]) && c[11][0] === '1' && Array.isArray(c[11][1]) && ctx.attrs[String(c[11][1][0])];
        var rfTypes = rfOwner && patternTypeNames(ctx, rfOwner.rec[5]);
        if (rfOwner && (isValueList(rfOwner) || rfTypes && rfTypes.length === 1 && rfTypes[0] === 'v8:ValueTree')) return;
        if (Array.isArray(f) && f.length === 1 && isStr(f[0]) && f[0].s === 'U') w.empty('RowFilter', ' xsi:nil="true"');
        else if (f) ctx.note('Table.RowFilter ' + s(f));
        else if (dataPath(ctx, c[11]) && filterable(ctx, c[11])) w.empty('RowFilter', ' xsi:nil="true"');
        /* A borrowed table still needs a path resolved in the extension;
         * a parent-only tabular section does not expose a row filter. */
        else if (withParent && (adoptedForm || inBaseForm) && !done.__list && dataPath(ctx, c[11])) w.empty('RowFilter', ' xsi:nil="true"');
    };
    if (k.userVisible) done.UserVisible = function () { userVisible(ctx, w, k.userVisible); };
    /* A table without a data path keeps its event IDs except the common OnChange event. */
    done.Events = function () {
        var parentSource = ctx.opts.withParent && ctx.opts.parentTableSources && ctx.opts.parentTableSources[id];
        var inheritedData = done.__noData && (adoptedForm || inBaseForm) && parentSource && parentSource.hasData;
        var unbound = unresolvedExternalTableSource ||
            done.__noData && (adoptedForm || inBaseForm || (ctx.opts.ext === false || ctx.opts.ext === true) && ctx.opts.refName);
        eventsXml(ctx, w, tag, k.c, inheritedData ? false : done.__pseudoList || (unbound ? 'data' : tag === 'Table' && tableOverScalar(ctx, k.c[11])));
    };
    if (tag === 'Button') {
        if (ctx.opts.v85 && k.c[0] === '34') done.ShowAsCard = function () {
            if (k.c[51] === '1') w.leaf('ShowAsCard', 'true');
        };
        done.Type = function () {
            var bt = k.c[45] !== undefined ? k.c[45] : c[4];
            if (BUTTON_TYPE[bt]) w.leaf('Type', BUTTON_TYPE[bt]); else ctx.note('Button.Type ' + bt);
        };
        done.CommandName = function () { var n = commandName(ctx, c[8]); if (n) w.leaf('CommandName', n); };
        done.Parameter = function () {
            var value = c[32];
            if (!typed(value) || value[0].s !== '#') return;
            if (value[1] === TYPE_DESCRIPTION) {
                typeXml(ctx, w, value[2], 'Parameter', ' xsi:type="v8:TypeDescription"');
                return;
            }
            if (value[1] !== BUTTON_PARAMETER_TYPE) return;
            // A borrowed form writes a parameter from outside the extension by UUID, even when the parent is available.
            var adopted = adoptedForm || inBaseForm;
            var refName = adopted && ctx.opts.localRefName || ctx.opts.refName;
            var name = refName && refName(value[2]) || (UUID.test(String(value[2])) ? String(value[2]) : null);
            if (name) w.leaf('Parameter', name, ' xsi:type="xr:MDObjectRef"');
        };
        // The main button is the default one, whatever its own flag says.
        if (ctx.opts.v85 && k.c[0] === '34' && k.c[56] === '0') done.DefaultButton = function () { w.leaf('DefaultButton', 'true'); };
        if (ctx.opts.v85 && k.c[0] === '34') done.ButtonImportance = function () {
            /* 1 automatic: as an older record says it by the default flag and cell 44 (Diadoc_4_27_0: 99 of 99 default buttons Main in Designer 8.5) */
            /* a hyperlink's automatic importance is not written (БСП: ПодключитьОтключитьОбсуждения, shape None) */
            var importance = { '0': 'Main', '2': 'Supplementary' }[k.c[56]];
            // The legacy supplementary flag can coexist with automatic importance.
            if (k.c[56] === '1' && k.c[45] !== '2' && k.c[11] === '1' && /^[0-3]$/.test(k.c[44])) importance = 'Main';
            if (importance) w.leaf('ButtonImportance', importance);
        };
        done.LocationInCommandBar = function () {
            var code = k.c[48];
            // Older button records have only the three-state placement flag.
            if (+k.c[0] < 30) code = { 0: '1', 1: '3' }[k.c[15]];
            var location = RULES.Button.LocationInCommandBar.values[code];
            if (location) w.leaf('LocationInCommandBar', location);
        };
        /* the data a button works on (a command of the object form with the attribute) */
        done.DataPath = function () {
            var p = dataPath(ctx, c[9]) || inheritedAttributePath(ctx, c[9]) ||
                (ctx.opts.externalObject || adoptedForm || inBaseForm ? rawDataPath(ctx, c[9]) : null);
            if (p) w.leaf('DataPath', p);
        };
    }
    ['ContextMenu', 'ExtendedTooltip', 'AutoCommandBar', 'SearchStringAddition', 'ViewStatusAddition', 'SearchControlAddition'].forEach(function (t) {
        done[t] = function () {
            // A spreadsheet field's virtual view status is internal to the platform.
            if (tag === 'SpreadSheetDocumentField' && t === 'ViewStatusAddition' && comp[t] && !isRec(comp[t])) return;
            if (comp[t]) { companion(ctx, w, t, comp[t], name); return; }
            if (ctx.nextCompanionId === undefined) return;
            if (table || t === 'ContextMenu' && (field || decoration) ||
                t === 'ExtendedTooltip' && (field || decoration || CONTAINER_TOOLTIPS.has(tag))) {
                var legacyTooltip = t === 'ExtendedTooltip' &&
                    (tag === 'Button' && k.c[0] === '19' || tag === 'HTMLDocumentField' && k.c[0] === '30' ||
                        tag === 'LabelDecoration' && k.c[0] === '5' || /^(26|27)$/.test(ctx.tree[1][0]));
                var legacyNames = table && k.c[0] === '44' || legacyTooltip;
                defaultCompanion(ctx, w, t, name, false, legacyNames);
            }
        };
    });
    done.ChildItems = function () { children(ctx, w, k.children); };
    if (tag === 'ColumnGroup') done.HeaderDataPath = function () {
        var path = at(c, [20, 7]), name = dataPath(ctx, path) || ((adoptedForm || inBaseForm) && rawDataPath(ctx, path));
        if (name) w.leaf('HeaderDataPath', name);
    };
    /* a Gantt chart field keeps its table as a companion: a table record among the others */
    if (tag === 'GanttChartField') {
        var gt = k.companions.filter(function (r) { return !companionTag(r) && tagOf(TABLE_CLASS, canon(r).c) === 'Table' && r.length > 60; })[0];
        if (gt) done.Table = function () { element(ctx, w, TABLE_CLASS, gt); };
    }
    var legacyDecoration = decoration && (k.c[0] === '8' || k.c[0] === '10');
    if (decoration && k.c[0] === '5') done.Title = function () { w.local('Title', k.c[7], ' formatted="false"'); };
    else if (c[0] === '12' || legacyDecoration) done.Title = function () { decorationTitle(w, legacyDecoration ? k.c : c); };
    if (tag === 'Table' && String(k.c[0]) === '73' || tag === 'Page' || tag === 'UsualGroup') done.__raw = k.c;
    done.__rawc = k.c;
    emitProps(ctx, w, tag, c, done);
    if (ctx.nextCompanionId !== undefined && ctx.opts.v85 && (field || table)) {
        var missingRowActions = Math.max(0, (table ? 8 : 1) - storedRowActions(rec, actionStart, table));
        if (field && missingRowActions && ctx.rowActionPanels) {
            var panelName = rec[actionStart]?.[6]?.s || name + 'ПанельДействийВыделенныхСтрок';
            ctx.rowActionPanels.set(String(ctx.nextCompanionId + 1), panelName);
        }
        ctx.nextCompanionId += missingRowActions;
    }
    w.close(tag);
}
/* a decoration's (and an extended tooltip's) title: [22] = {1, {text}, formatted} */
function decorationTitle(w, c) {
    var v = c[22];
    if (!Array.isArray(v)) return;
    /* an empty formatted title is written empty */
    if (!w.local('Title', v[1], ' formatted="' + (v[2] === '1' ? 'true' : 'false') + '"', 'omit-items') && v[2] === '1')
        w.empty('Title', ' formatted="true"');
}
/* {N, 409b9a53…} a form command by id; {0|item id, uuid} a standard command */
/* Standard commands the names table lacks (learned from exports). */
/* 441362c1: seen alone with Post (Post, UndoPosting). The other three always come together; their order within the trio is not told apart, the written names are the same */
var EXTRA_COMMANDS = {"441362c1-0c86-4f73-bf50-6e1048a2db73":"UndoPosting","952c2984-9955-415a-8235-5c710aabe732":"LoadDynamicListSettings","d5c3842d-7252-4370-9174-756a6cc553e5":"SaveDynamicListSettings","d603a249-6eb3-4e38-bb2d-a8a86a8ab156":"DynamicListStandardSettings","f5814962-2bef-43dd-b633-a193d4b0970e":"Undo","6f1ea963-0807-4de8-b544-b5666f500b05":"Redo","1ba33890-92e9-42a3-95bd-a5c783f46d55":"CopyToClipboard","edf14e37-e755-4d1c-970c-48ed776e3a0e":"PasteFromClipboard","a97ea34e-7af2-412c-aa9d-b3393b1914ac":"Picture","f4df676f-eefb-48bd-9117-83ee6c207cb5":"Merge","87ecfbdd-8e2b-4ba2-a315-0897020f382f":"AlignLeft","ab0ebc39-68ee-4034-b2f4-43eee55bd651":"AlignCenter","e428af27-c4f7-4577-b80e-95a79f94322d":"AlignRight","56ae90b6-588f-406e-919c-cc5cc7f86297":"AlignJustify","05e95a55-947e-4dde-a657-16ec11750a2f":"Font","f20eefc2-f819-4ab1-be67-87b3ca2e26e6":"Bold","a8631f01-318a-4da2-80a9-9075c7524463":"Italic","85bd789b-0047-46f9-9b2e-845907fc1b1d":"Underline","71007f7d-1995-44aa-9125-9926e70a35b5":"TextColor","17724105-6e59-4d52-8a42-cf0fb4838037":"BackColor","4efdcc95-9f24-4652-a5ed-febfaa51f135":"BorderAll","05183b65-aa1f-401c-ac34-d99a6ff4ff60":"BorderOutline","08872d94-c57a-470f-a050-0d4d81765df2":"ThickBorderOutline","a01654df-d7f1-4ec5-8b03-258d953de2e7":"ThickBorderTop","65ee8b9b-8a0a-4de8-9a71-3a7a8c43c4ba":"ThickBorderBottom","1177792e-7da2-4755-81a9-997f2d0e3dce":"BorderNone","4ecc8cf1-2a26-446f-9fb6-93db4ffee068":"InsertRowsTop","1d6dbce7-a813-437b-89b8-450319ed13bd":"InsertRowsBottom","7b63d2c2-5b6b-472e-8f6c-7438d952be73":"DeleteRows","468dca2b-17be-4657-bae8-64b94fcf6187":"InsertColumnsLeft","0a2d962b-5178-4fce-983b-19068b919f41":"InsertColumnsRight","202efa3a-32e6-482c-8bc9-1a596bdd57f4":"DeleteColumns","6728e5c7-8f67-4b0d-bd6f-90b728218fe3":"SetPrintArea","5ce7de77-4796-41a0-beb3-7dc420053639":"SetName","adc3d2d0-4d84-4038-a453-ab5d693a60bd":"RemoveName","1c7e6bb5-54ac-4ebf-8823-e92b3cf629da":"PageViewMode","be8800c3-8ccf-444a-bbf0-8f3078ff0ded":"Properties","d8e20c4d-3519-49aa-80e5-d6d66fee741a":"Save","d673d512-f71a-48a6-ae5d-527a64ffd813":"Print","fe558fde-99b3-45d0-a060-9fc2905309f6":"Write","9d8a3915-de52-4227-91cd-2fce22e09972":"Picture","d0a4d953-115b-4059-a6cb-6e67f903a4f3":"IncreaseIndent","39f6b9f1-7aa1-4a03-a01b-e127d51bc228":"DecreaseIndent","07273733-3906-4e44-a74c-e02fc24ba3d4":"OpenByValue","0f8d6d98-2f8b-405a-b8b3-0538e9d95da5":"Create","5aa38159-2001-42ae-8451-f8cabe0762c3":"Preview","41c1bb40-1027-4fd1-a19e-17976100e64b":"PageSetup","c1c95e8a-37b4-477c-9df1-7bc0fdbc1bd3":"BorderColor","635136cc-3a47-43d1-8893-d7d536bf37c4":"BorderLeft","81be7ad1-a93f-4936-92d0-d59c10213f28":"BorderTop","e05dddd1-40ad-44a2-8ae7-0a551f0b1809":"BorderRight","5ff37d88-ba18-428c-bf49-9ccde4c46268":"BorderBottom","c4713141-07d1-411f-8804-172d4b8c4f01":"BorderInside","b55ad06a-ee91-4435-a747-6f51884772d9":"ShowGroups","ff5c34f8-b172-4ef2-91d3-48283a66a725":"CollapseAllGroups","12acffde-8389-4e5e-bd86-ff248262d84a":"ExpandAllGroups","342c531d-dc73-458a-8ac4-6a746916a33b":"Copy","88078230-1f6b-415f-99e4-ad2ff73810cf":"CopyToClipboard","51c99108-107c-43e1-8918-e48835bf2495":"SelectAll","1f317795-c420-4a30-b594-c492abc55f7a":"Reread","827b541d-30c1-4f06-aecf-92aa496a0835":"SetDeletionMark","3a17e914-ec6a-4280-b4df-78914f40522b":"ShowInList","0e355e57-d603-4ac6-998b-c522c43d3668":"PrintImmediately","b0c9afb6-320c-4e36-be21-8f6d48116415":"LoadReportSettings","7910bb04-ddcc-4e5d-89f0-104c6ad0f187":"SaveReportSettings","14559f7c-853c-42a4-9ea1-01546107747b":"ListSettings","d82ca05c-2966-4d77-9a39-a1eea087bfa7":"CreateFolder"};
/* the standard commands of the fields, the forms and of objects, by what the exports show; {n, object}: the code of a command of that kind of object */
var LEARNED_COMMANDS = {"71e0226e-ebb2-4e33-8745-0a94a01bbf15":"RestoreValues","0cf34151-92d3-42fd-954f-5938433908a4":"Find","0ea1a92b-3477-44dd-b152-ea7d411f1c5d":"OpenFromStandaloneServer","29fc1bfc-7bf8-4849-9b4b-3e42d12ebcbb":"FindNext","b34f83ab-1cd7-41b1-89bd-dd0804a47b26":"FixTable","5c52ec51-6000-4190-b8c8-bd6201a271f5":"Edit","cca9b248-5f35-477f-a49d-95da3b7becad":"SelectAll","e5c3a5a6-695d-41bf-9c88-4367fd2a2a6e":"InsertRows","02bdf755-7bc7-4e41-a199-f65cef10e6bc":"SplitCell","7eae9c22-db31-4f27-a56a-b4dd62d21a2c":"ClearContent","59e67a77-8141-42cf-b062-7cb92e210b6d":"ClearAll","ed6630f2-c296-43dd-b408-d370513fcebc":"InsertComment","531b9a9b-e4b3-4fe2-9562-1ff678c6d73d":"DeleteComment","4a9ec98e-c814-47b6-911f-694effc10fc5":"ShowHeaders","83c3121e-60cc-4b47-a296-0c1976f0d766":"ShowGrid","5174ad3f-0569-42fd-8adf-011d8206db6c":"Retry","999b786e-0534-4fca-8b62-f706d5336798":"SaveAs","25d773e7-9961-49fc-a9c8-527079090143":"GoToCell","b573b54a-ce87-4078-bd21-4f06709157c6":"Hide","1b680da5-a5ca-4ea7-8db9-df079de39b61":"Show","17b9f6bb-74b3-439d-b719-eb236b2fe001":"RowHeight","97407339-2c9f-400b-bd5b-3d97b6d00c21":"ColumnWidth","80455469-5f1c-4817-a992-756dfee9138f":"Text","852f0fba-4338-4c43-a2da-851fcffd07bb":"Rectangle","c9b9e671-7c9b-44b5-97e9-dd1ee51a1bfd":"Line","93d90e38-02a4-42f8-828a-2798f51c4500":"Ellipse","e406e2a0-f06b-4402-b8c3-9017c95df44c":"Group","88a56d46-abff-4925-91a2-6592a4664912":"Ungroup","f3613d5c-20c6-46e5-b4d5-7d712ece1296":"OK","ffc5e8d5-40a7-4893-a590-49bd588f9466":"HierarchicalList","0b83270d-7f95-4cdd-93c3-342d7991fed5":"Tree","aa042316-63ba-4f10-8d39-3935474562d0":"LevelDown","e44f9b41-bf53-4837-b4d4-f0ff9cdf0feb":"LevelUp","a8483976-8b13-416a-9680-133b306dc6b0":"Print","4ca32834-6f9f-4dfb-89ce-6db36931c89b":"Preview","a8f6b59e-b712-4d3e-a974-55a3be4eb295":"Font","62ff963c-9426-43af-bb23-1d2ef3a9a0c1":"AddOrderItem","474180f3-c5bd-49bf-bfd4-fddb03918295":"FindPrevious","e2d6f793-b786-4640-a91b-8d77f73860f1":"Print","1d13f9a3-402a-46cb-9c68-1709356840f2":"Preview","01db2225-b62d-4112-a4b6-d39d627bf79f":"PageSetup","d9117be6-f436-40fd-9670-8d71b99b2477":"ScaleUp","1e5ebd8b-32ee-4af9-b85c-3a0417000660":"ScaleDown","e28575de-9fe8-4a8e-a285-13250de33d49":"RotateCounterclockwise","30f0b852-3284-4ae4-838b-f89b78388bdc":"RotateClockwise","a4e92b1d-5e86-4a86-b276-00e71ecf3fd4":"GoToBegin","32a87619-85ce-495a-a195-2719f5e9c71e":"GoBack","85a1b7ee-e94d-4783-b519-4af123f58596":"GoForward","3e80231d-e169-456e-8373-0b9d4c15c8ab":"GoToEnd","e6a9041f-4d43-4f06-8e17-e95753531565":"StartAndClose","8d7bcd38-1bbb-4dc1-a9ad-cc9d5966ca8e":"Start","27bd521a-51c6-4fe7-846d-a98f988774b5":"MoveItem","45bea91e-d9e5-4756-b5e6-375ab84b6903":"CompactViewMode"};
var OBJECT_COMMANDS = {
    Catalog: { 1: 'Create', 3: 'CreateBasedOn', 4: 'OpenByValue' },
    ChartOfCharacteristicTypes: { 2: 'Create' },
    Document: { 1: 'Create', 2: 'CreateBasedOn' },
    ExchangePlan: { 2: 'CreateBasedOn' },
    BusinessProcess: { 2: 'CreateBasedOn' },
    Task: { 2: 'CreateBasedOn' },
    InformationRegister: { 2: 'OpenByRecorder' },
    AccumulationRegister: { 1: 'OpenByRecorder' },
    AccountingRegister: { 1: 'OpenByRecorder' },
    CalculationRegister: { 1: 'OpenByRecorder' },
    CommonForm: { 100: 'Open' }
};
var OPEN_COMMANDS = {
    Catalog: 'OpenList', Document: 'OpenList', DocumentJournal: 'OpenList',
    InformationRegister: 'OpenList', AccumulationRegister: 'OpenList', AccountingRegister: 'OpenList', CalculationRegister: 'OpenList',
    ChartOfAccounts: 'OpenList', ChartOfCharacteristicTypes: 'OpenList', ChartOfCalculationTypes: 'OpenList',
    ExchangePlan: 'OpenList', BusinessProcess: 'OpenList', Task: 'OpenList',
    DataProcessor: 'Open', Report: 'Open', FilterCriterion: 'OpenByValue'
};
/* the object has the command: one to create on a basis needs something in its basis list (ЗУП: 14 business processes, 3 documents),
 * a catalog's list by the value needs owners (ЗУП: a catalog without owners) */
function objectGivesCommand(ctx, u, rn, n) {
    var c = objectCommand(rn, n);
    if (/\.CreateBasedOn$/.test(c || '') && ctx.opts.hasBasedOn && ctx.opts.hasBasedOn(u) === false) return false;
    if (rn.startsWith('InformationRegister.') && c?.endsWith('.OpenByRecorder') &&
        ctx.opts.tableHasField?.(u, 'Recorder') === false) return false;
    if (/^Catalog\..*\.OpenByValue$/.test(c || '') && ctx.opts.ownersOf) {
        /* any owners: the form's object need not be one of them (ЗУП: Сотрудники → РодственникиФизическихЛиц, owned by ФизическиеЛица) */
        var ow = ctx.opts.ownersOf(u);
        if (ow && !ow.length) return false;
    }
    return true;
}
function objectCommand(name, n) { var k = OBJECT_COMMANDS[name.split('.')[0]], c = k && k[n]; return c ? name + '.StandardCommand.' + c : null; }
function documentCommandAvailable(ctx, types, id, name, inherited) {
    if (!types || types.length !== 1 || !/^cfg:DocumentObject\./.test(types[0] || '')) return true;
    var posting = ctx.opts.documentCanPost && ctx.opts.documentCanPost(types[0], inherited ? 'parent' : 'self');
    // A borrowed document with unknown posting retains the previous unresolved close command.
    if (id === '32df4349-2607-4c2b-a4b9-bca4a1a28bd7') return ctx.opts.ext ? posting === false : posting !== true;
    return !ctx.opts.ext || posting !== false || ['Post', 'PostAndClose', 'UndoPosting'].indexOf(name) < 0;
}
function listFormCommandAvailable(ctx, name) {
    var list = ctx.mainAttr;
    if (!ctx.opts.refName || !list || ctx.mainType?.[0] !== 'cfg:DynamicList') return true;
    if (name === 'SetDateInterval') return listAllowsDateInterval(ctx, list);
    if (ctx.opts.ext === false && name === 'SelectAll') return false;
    if (ctx.opts.ext === false && name === 'ShowMultipleSelection') return !!ctx.mainListTable && ctx.mainListTable[24] !== '0';
    if (!MAIN_TABLE_COMMANDS.includes(name)) return true;
    if (name === 'Choose') {
        var tables = Object.values(ctx.itemCells || {}).filter(function (table) {
            return tableListAttr(ctx, table[11]) === list;
        });
        if (tables.length) return tables.some(function (table) { return tableHasCommand(ctx, table, name); });
    }
    if (!listHasMain(list, ctx)) return false;
    if (name === 'CreateFolder') return listAllowsCreateFolder(ctx, list);
    var mainId = String(listProps(list.rec).MainTable[2]);
    if (!/^Catalog\./.test(ctx.opts.refName(mainId) || '') || !ctx.opts.tableHasField) return true;
    if (VIEW_COMMANDS.includes(name) || ['LevelDown', 'LevelUp', 'MoveItem'].includes(name)) {
        return ctx.opts.tableHasField(mainId, 'Parent') !== false;
    }
    return true;
}
function commandName(ctx, v) {
    /* a button of an adopted form without a command: the export writes 0 */
    if (Array.isArray(v) && v.length === 1 && v[0] === '0') return '0';
    if (!Array.isArray(v) || v.length !== 2) return null;
    var n = String(v[0]), u = String(v[1]);
    if (u === ADD_MULTIPLE_COMMAND && !ctx.opts.v85) return n + ':' + u;
    if (u === COMMAND) {
        var cmd = ctx.commands[n] || ctx.opts.parentCommands?.[n];
        return cmd ? 'Form.Command.' + cmd : n + ':' + u;
    }
    // An object command's ordinal can coincide with a context menu's element ID.
    var inContextMenu = n !== '0' && ctx.contextMenus?.has(n);
    var objName = n !== '0' && (inContextMenu || !ctx.itemTags?.[n]) && ctx.opts.refName?.(u) || '';
    var objRef = objName.split('.').length === 2 && !!OBJECT_COMMANDS[objName.split('.')[0]];
    // A context menu does not own the table's standard commands.
    if (inContextMenu && !objRef) return n + ':' + u;
    // The form of a task names two of its commands in its own way (Альфа: ЗадачаИМ).
    var taskForm = n === '0' && ctx.mainType?.length === 1 && /^cfg:TaskObject\./.test(ctx.mainType[0] || '');
    var std = !objRef && (taskForm && TASK_FORM_COMMANDS[u] || FIELD_COMMANDS[ctx.itemTags?.[n]]?.[u] ||
        NAMES.commands[u] || EXTRA_COMMANDS[u] || TABLE_COMMANDS[u] || LEARNED_COMMANDS[u]);
    if (!std && ctx.opts.refName) {
        /* a command of the configuration (or an unresolved reference, written as it is) */
        var rn = ctx.opts.refName(u);
        /* an object without standard commands: the cells as they are */
        if (rn && rn.split('.').length === 2 && ctx.opts.hasStdCommands && !ctx.opts.hasStdCommands(u)) return n + ':' + u;
        /* an object by its own name: the command that opens it */
        if (rn && n === '0' && OPEN_COMMANDS[rn.split('.')[0]] && rn.split('.').length === 2) return rn + '.StandardCommand.' + OPEN_COMMANDS[rn.split('.')[0]];
        if (rn && /^InformationRegister\./.test(rn) && +n >= 3 && ctx.opts.masterDimension) {
            var dimension = ctx.opts.masterDimension(u, +n - 3);
            if (dimension) return rn + '.StandardCommand.OpenByValue.' + dimension;
        }
        return rn && n === '0' ? rn : rn && objectGivesCommand(ctx, u, rn, n) && objectCommand(rn, n) || n + ':' + u;
    }
    /* a command not known by the id, of an element: the cells as they are */
    if (!std) { ctx.note('стандартная команда ' + u); return n === '0' && !ctx.opts.externalObject ? 'Form.StandardCommand.' + u : n + ':' + u; }
    if (std === 'Delete' && ctx.opts.ext === false && ctx.opts.refName) {
        var list = n === '0' ? Object.values(ctx.attrs).find(function (attr) { return attr.rec?.[10] === '1' && isDynamicList(attr); }) :
            tableListAttr(ctx, ctx.itemData?.[n]);
        var mainTable = list && listHasMain(list, ctx) && ctx.opts.refName(String(listProps(list.rec).MainTable[2]));
        var rowDelete = n === '0' ? '1cc781aa-f32b-4dc7-996a-6c38c3deda5c' : '8d772f97-c0ef-47c0-9cb0-efea28c61341';
        if (u === rowDelete && /^(Catalog|Document)\./.test(mainTable || '')) return n + ':' + u;
        if (n !== '0' && u === 'ec576e13-1e76-4c33-98aa-a33204514227' &&
            /^InformationRegister\./.test(mainTable || '')) return n + ':' + u;
    }
    /* a command of a table the button is not bound to: the export writes 0 */
    if (n === '0') {
        if (ctx.opts.externalObject && ctx.mainType?.length === 1 && !ctx.mainType[0] &&
            (std === 'Reread' || OBJECT_FORM_COMMANDS.indexOf(std) >= 0)) return n + ':' + u;
        /* a form that cannot be customized has no such command */
        if (std === 'CustomizeForm' && ctx.notCustomizable) return n + ':' + u;
        if (std === 'Reread' && ctx.opts.ext === false && ctx.opts.refName && !ctx.mainAttr) return n + ':' + u;
        if (std === 'Generate' && ctx.opts.ext === false && ctx.opts.refName &&
            (ctx.mainType?.length !== 1 || !/^cfg:ReportObject(?:\.|$)/.test(ctx.mainType[0]))) return n + ':' + u;
        if (!listFormCommandAvailable(ctx, std)) return n + ':' + u;
        if (oldMode82(ctx) && LIST_SETTINGS_COMMANDS.includes(std)) return n + ':' + u;
        // The list's Find identifier is available as a form command only with a main dynamic list.
        if (u === 'bdefa701-6685-453e-a02a-3683d0cc16d3' && ctx.mainType?.[0] !== 'cfg:DynamicList' &&
            ctx.opts.refName && !adoptedForm && !inBaseForm) return n + ':' + u;
        if (ctx.opts.ext && !documentCommandAvailable(ctx, ctx.mainType, u, std)) return n + ':' + u;
        if (ctx.objectCommandTarget === false && std === 'Reread') return n + ':' + u;
        if (OBJECT_FORM_COMMANDS.includes(std) && !(ctx.objectCommandTarget ?? ctx.mainAttr)) return n + ':' + u;
        /* a command the form excludes has no name to refer by */
        if (ctx.opts.refName && Array.isArray(ctx.formExcluded) && ctx.formExcluded.indexOf(u) > 0) return n + ':' + u;
        return (!NAMES.commands[u] && !EXTRA_COMMANDS[u] && !LEARNED_COMMANDS[u] && TABLE_COMMANDS[u]) ? '0' : 'Form.StandardCommand.' + std;
    }
    var owner = ctx.items[n];
    if (owner && u === '88078230-1f6b-415f-99e4-ad2ff73810cf' && ctx.opts.ext === false &&
        ctx.opts.compat > 0 && ctx.opts.compat <= 80308 && ctx.opts.refName) {
        var copyList = tableListAttr(ctx, ctx.itemData?.[n]);
        var copyTable = copyList?.manual && listProps(copyList.rec).MainTable;
        if (copyList?.manual && (!copyList.mainTable || ctx.opts.compat < 80300 && !ctx.opts.refName(String(copyTable?.[2])))) return n + ':' + u;
    }
    if (owner && std === 'Ungroup' && u !== COMPOSER_UNGROUP_COMMAND && composerStructureTable(ctx, ctx.itemData[n])) return n + ':' + u;
    var excluded = ctx.fieldExcluded && ctx.fieldExcluded[n];
    if (excluded && excluded.indexOf(u) >= 0) return n + ':' + u;
    /* a standard command of an element that has none (a button): the export writes the cells as they are */
    if (owner && ctx.itemTags && ctx.itemTags[n] && ctx.itemTags[n] !== 'Table' && !/Field$/.test(ctx.itemTags[n])) return n + ':' + u;
    /* neither has a picture field the commands of a list (ТОИР: a field that took the place of a table, ibcmd 8.5.4) */
    if (owner && ctx.opts.ext === false && ctx.itemTags?.[n] === 'PictureField' && /^(?:Create|CreateFolder|Change|Copy|SetDeletionMark)$/.test(std)) return n + ':' + u;
    /* an extended tooltip has no standard commands (АРМ_Менеджер: the sort and output buttons of a table bound to a page's tooltip) */
    if (owner && ctx.tooltips && ctx.tooltips[n]) return n + ':' + u;
    /* an element the form no longer has: the cells as they are */
    if (owner && tableUnresolved(ctx, ctx.itemData[n])) return n + ':' + u;
    /* a table over no data has no standard commands of its own (4 of 4 in four configurations, none by name) */
    if (owner && ctx.itemTags && ctx.itemTags[n] === 'Table' && Array.isArray(ctx.itemData[n]) && !(+ctx.itemData[n][0] > 0)) return n + ':' + u;
    /* a command the table does not have: the cells as they are */
    if (owner && ctx.opts.refName && ctx.itemCells && ctx.itemCells[n] && !tableHasCommand(ctx, ctx.itemCells[n], std)) return n + ':' + u;
    if (owner && ctx.opts.plain && !ctx.opts.refName && ctx.itemCells && ctx.itemCells[n] && listKindUnknown(ctx, ctx.itemCells[n], std)) return n + ':' + u;
    /* an extension does not know the hierarchy of a borrowed table: a button names no view of a manual query's list without its parent,
     * though the table still excludes them by name (Клиента: РаботаСФайлами.ПрисоединенныеФайлы; конфигурация Б excludes List) */
    if (owner && ctx.opts.ext && VIEW_COMMANDS.indexOf(std) >= 0 && ctx.itemCells && ctx.itemCells[n] && listViewsUnknown(ctx, tableListAttr(ctx, ctx.itemCells[n][11]))) return n + ':' + u;
    /* a command the table excludes has no name to refer by */
    var tableExcluded = ctx.excluded[n];
    if (owner && ctx.opts.refName && tableExcluded &&
        (std === 'Delete' ? tableExcluded.deleteIds.indexOf(u) >= 0 : tableExcluded.indexOf(std) >= 0)) return n + ':' + u;
    return owner ? 'Form.Item.' + owner + '.StandardCommand.' + std : n + ':' + u;
}
/* a table of an extension over data the extension does not hold: it has no standard commands to name or exclude */
/* `pathOnly`: only a path the extension cannot name; a list whose query reads what the extension lacks keeps its table's commands
 * (Битрикс24: ФормаВыбораСотрудников keeps Choose) */
function tableUnresolved(ctx, dp, pathOnly) {
    if (tableOverScalar(ctx, dp)) return true;
    if (!ctx.opts.ext || !Array.isArray(dp) || !(+dp[0] > 0)) return false;
    if (!dataPath(ctx, dp) && !(pathOnly && inheritedAttributePath(ctx, dp))) return true;
    if (pathOnly) return false;
    var own = Array.isArray(dp[1]) && dp[1].length === 1 ? ctx.attrs[String(dp[1][0])] : null;
    return !!(own && own.brokenQuery);
}
/* `uuid, "handler"` pairs in an entry of the record, in their order */
EXTRA_COMMANDS['68baa1bc-edd1-4d9b-ad80-1d53fb8a7988'] = 'Copy';
/* ids solved from the excluded-command sets of the exports */
var SOLVED_COMMANDS = {"4f834c38-add1-45e4-a9f3-cefe3efac5c9":"Create","342c531d-dc73-458a-8ac4-6a746916a33b":"Copy","6886601d-276c-4d3f-af0a-05c586025608":"Change","198ea630-fda2-4cda-8a23-f999f4c67ee6":"CustomizeForm","3772996b-41f4-4c47-a5a8-ea397db424ae":"Close","39bb0fe9-771d-4dd5-8a6e-2d16984523af":"Help","39c6a2fb-45cc-41b1-853f-967fb68aa1df":"MoveItem","fd8f031f-c168-4e1b-8b0c-15eb3057e688":"Refresh","827b541d-30c1-4f06-aecf-92aa496a0835":"SetDeletionMark","87317f86-057f-477e-9045-2da4e4980199":"PostAndClose","fe558fde-99b3-45d0-a060-9fc2905309f6":"Write","68baa1bc-edd1-4d9b-ad80-1d53fb8a7988":"Copy","c32d43de-b820-49d0-bf7a-d70829f48f40":"Delete","0ea1a92b-3477-44dd-b152-ea7d411f1c5d":"OpenFromStandaloneServer","d8772fd1-a3bf-417d-8334-c49968dbb45e":"CreateFolder","3b8cedbc-8e74-4017-b901-d14b09f32f7a":"Post","1f317795-c420-4a30-b594-c492abc55f7a":"Reread","0ce53bd5-a3c5-43e0-b051-54c835a87be5":"CreateByParameter","96e0bc70-f8ff-4732-8119-060923203629":"CancelSearch","6f959e83-23ec-4991-901d-575d7ea98868":"Activate","06ee6a21-061e-47f8-81c5-92ae8b8f3b5d":"No","5174ad3f-0569-42fd-8adf-011d8206db6c":"Retry","5d41082e-9619-42ec-b96f-98b082b3a2f0":"Yes","679b62d9-ff72-4329-bf3a-c0c32b311dd2":"Cancel","71e0226e-ebb2-4e33-8745-0a94a01bbf15":"RestoreValues","f3613d5c-20c6-46e5-b4d5-7d712ece1296":"OK","3dd3bd8a-ac1e-44d6-ac83-e7802642a5e2":"Delete","2e86453d-8958-4c9a-a1b4-b15215eedc2e":"SetDeletionMark","1c00edb8-a826-4855-9bde-94dbc5f620e5":"ListSettings","9758d344-4b1d-4dc9-80bd-81060bc18b2a":"OutputList","a2b927a1-35af-43e3-af73-4af22ac2c0fa":"List","b520ca45-d8db-4982-b128-bb42a6afd911":"FindByCurrentValue","bdefa701-6685-453e-a02a-3683d0cc16d3":"Find","c9abb6b0-eafd-4505-8312-9a7b6888cbf3":"ChangeHistory","9fea4ba9-7d33-47d4-a271-cb54df4a9b74":"ShowMultipleSelection","174e58ce-82ad-4787-b956-9367937f7971":"ChangeHistory","3a17e914-ec6a-4280-b4df-78914f40522b":"ShowInList","0fb774df-ec1c-4e23-9ed1-e089974f74bf":"ReportSettings","3ea8bf45-5f33-4545-a3bb-29f80666b627":"ChangeSettingsStructure","74c1abd6-b274-4654-baf0-7b8418b792ea":"EndEdit","b08b7a35-583a-4756-b814-0436ff9139c0":"LoadVariant","b5e6da6b-cec4-450c-876a-6a5f0837f6cc":"Generate","c8f1bd8c-b4d1-46d5-97b3-929b5606b6c3":"StandardSettings","8e2b82cf-d1ea-46b2-afdf-a8d64e66ea2b":"Choose","eb880cb2-a91f-4ad6-afb7-f0e6d7a1b111":"SetDateInterval","1cc781aa-f32b-4dc7-996a-6c38c3deda5c":"Delete","4c569466-1af5-4fc1-9b63-7bf6493097bf":"Post","389ef1f1-97ce-4326-adf5-886b2dead75c":"UndoPosting","f4613f71-5449-48ed-aea5-de005b272a1d":"SwitchActivity","239f0103-8de9-4fdf-b485-eb5531da7e51":"SaveValues","3f01ed62-97f8-465b-b4f7-6517ac2bc994":"Abort","d7e9e72c-8fa7-430c-a3e9-aeadfd57dfc7":"Ignore","03df6ee5-883c-4cc6-b319-d886d1a9b2c8":"NewWindow","8149a06a-dbf3-4d4d-a275-5385a4196fc7":"CancelEdit","9bffcf73-7b1d-4a8d-bf23-5e051af3ee29":"SaveVariant","9885f4b6-d830-435f-a0e3-6b70ffe0f85c":"GetURL","573e81b7-57eb-45f0-ba4d-ada7c2537a2d":"OpenFromMainServer","fb9d7977-258a-440a-9b59-0a650c86f6a2":"ChangeVariant","a6d73055-3730-42e7-8934-3145ee987141":"Save","a11fe36e-0b45-4c07-80b3-2346b660a51e":"Print"};
Object.assign(SOLVED_COMMANDS, {
    'a781782f-46c4-49e7-8ad0-16a17e179c58': 'EditList',
    '1ba5803f-cfd6-4fd4-b31f-8f98015de04d': 'Preview',
    '77fe7401-0b78-44e2-be82-9a5b2b760070': 'ClearChartAppearance',
    'd82e191e-f052-40ee-8691-00cac5b34629': 'CreateInitialImage',
    '3328a951-c3c8-4f22-b99e-814f7cea6b82': 'ReadChanges',
    '8b81add7-25af-4df7-a69c-144e3e3e4c8e': 'WriteChanges',
    '62778a6d-6114-471c-93f7-e1ccd54bd266': 'CreateInitialImage',
    'e7ae2a27-60a2-44ae-ab1d-f307d11c85bf': 'ReadChanges',
    'a29c4f3a-3b41-480a-a31e-5f9f73aa3216': 'WriteChanges'
});
Object.keys(SOLVED_COMMANDS).forEach(function (k) { if (!EXTRA_COMMANDS[k] && !(NAMES.commands && NAMES.commands[k])) EXTRA_COMMANDS[k] = SOLVED_COMMANDS[k]; });
/* a set of one command names that command */
EXTRA_COMMANDS['32df4349-2607-4c2b-a4b9-bca4a1a28bd7'] = 'WriteAndClose';
LEARNED_COMMANDS['198ea630-fda2-4cda-8a23-f999f4c67ee6'] = 'CustomizeForm';
EXTRA_COMMANDS['3772996b-41f4-4c47-a5a8-ea397db424ae'] = 'Close';
/* Events of object forms the names table lacks (learned from exports by the handler text). */
/* a planner field's events (ЗУП 8.5: ЗаписиРабочегоКалендаря.ВыборВремени) */
var EXTRA_EVENTS = {"ea0a9886-1607-44fe-a446-2cc57548f57d":"BeforeExecute","2c8ad9e0-53f0-406d-9c8b-460f6cb6fd74":"BeforeCreate","5e6c8466-44d0-4fd0-8d87-ac749c16ff60":"OnCurrentRepresentationPeriodChange","68fc3ed6-a517-4843-a7a4-473cf4e27209":"OnEditEnd","6f758c30-b414-4949-a236-584bccb0102a":"BeforeDelete","82f5f464-5aa5-4efc-9813-51432c74ff8e":"BeforeStartEdit","b56fa930-855b-4e67-a87c-8ea917d1dfab":"BeforeStartQuickEdit","b6aaed5c-8a5a-4a03-bd5b-1f14d0f099ec":"Selection","be7d3bef-f900-44da-a5e9-88da3c0a9a8a":"OnActivate","c676f87f-6c33-4dba-aad8-0526726d1bcf":"OnHover","674956b3-e469-4fdc-acf5-24ebf88cf7ab":"URLGetProcessing","147fd867-8f22-4463-939d-4b48c5860c89":"OnSelectedRowsSetChange","b98da5a8-349c-4159-a6a8-17a34ceb10ec":"OnChangeDisplaySettings","93dfba16-26db-46f8-acb5-4f92f50c855f":"NavigationProcessing","53325f0c-b112-4c44-ab12-5d1ee0b1f07b":"DocumentComplete","047d4d09-961c-4bdc-8519-eef10674c35b":"AfterWrite","213d1900-dcad-4616-9f20-3f077156a40f":"AfterWriteAtServer","390d5e4b-e732-4c88-8748-9e211a416984":"OnReadAtServer","bf0ac0e1-bcbb-4dfe-8fc4-0b1923b461a6":"BeforeWriteAtServer","8f42e083-be92-4102-b1f0-fa58452c1a63":"BeforeWriteAtServer","c1bc0d3e-d35e-4207-a06b-ece68ed25314":"OnWriteAtServer","e73d6384-49d2-4885-a752-a674d6ff7742":"FillCheckProcessingAtServer","9cc34712-da5f-4faa-a653-343d2085fbe8":"BeforeWrite","8a5894c9-d2ff-4c1d-b433-89cc352bbfbc":"BeforeWrite","0bf5cb1e-85d7-4344-8e8e-e8e131006339":"ValueChoice","e773807c-0c0c-4689-a093-231ddcd6409f":"BeforeLoadDataFromSettingsAtServer","5426e344-5740-4f23-99c1-99179a200dc5":"ExternalEvent","1952a54f-35ad-4928-902f-df212ab38ca3":"OnSaveDataInSettingsAtServer","52dbb775-1631-4fd5-8c55-1615b5881dac":"BeforeClose","9f2e5ddb-3492-4f5d-8f0d-416b8d1d5c5b":"OnCreateAtServer","fe115cc8-9e33-4684-a166-bd5136fe7a9f":"OnChange","7c39b7bc-db0f-4410-9d98-8e5b7896995e":"BeforeExpand","3ccc650e-f631-4cae-8e33-3eaac610b5f9":"OnOpen","1282f000-23b6-4887-87f4-9e8e79db3d32":"Selection","3699f6a3-9a2a-4c82-a775-6ff4824a08ca":"NotificationProcessing","60edb81d-887b-478e-94ee-7fef2b13393d":"OnActivateRow","178a97c4-0ffe-4fcc-93e6-505369939da5":"AutoComplete","1960479b-4d89-4eba-8b39-0aa802020558":"StartChoice","b50dc41b-c15a-4ebe-a17f-d01e51c47de6":"Clearing","11707a99-4eb9-4373-bc8c-84891483a034":"Click","2391e7b8-7235-45d7-ab7e-6ff3dc086396":"BeforeAddRow","0d8cf5b0-55eb-4d1e-960a-22c160210945":"ValueChoice","0d644ff6-443b-4390-86fa-7f9105e42711":"DragCheck","2ccfdec5-583d-4eca-8319-e55de492665a":"BeforeDeleteRow","8ad48496-8d0b-4f6c-ae48-99d95227884b":"Drag","526c501f-ed3f-4db4-8731-fd0324707501":"OnCurrentPageChange","6d4d6747-a823-4f61-ab31-a426572f2c6c":"DragStart","b3c10170-c5ff-4cba-b537-679e1c872b45":"OnStartEdit","eba5f295-c611-4dd9-84b5-22911ad60c53":"Click","de65638d-a806-4a76-bc10-f62bbc86e0e7":"AfterDeleteRow","ab930362-ff94-4dcb-ad16-188805d23e3c":"BeforeRowChange","97365900-eadf-4dfd-a9aa-fbb9ecabd079":"OnGetDataAtServer","f72043b8-2d79-414e-bc4e-3972fe9dbca1":"ChoiceProcessing","ca21cd18-35b2-4281-b5c8-016ecc8da8ac":"OnClose","da8dfb86-c5d1-4e35-a8a4-01b167a60ad3":"OnClick","9874537f-454c-40ae-83e9-3b9cefbc6d08":"Click","ac5a9c5a-5f1d-4fc5-b88c-a187038c16d1":"Opening","1d632984-de3c-4b4b-ad9f-d69682a10182":"ChoiceProcessing","996b8c30-7a89-4973-8d56-2c9ce2976695":"Click","01d80ddd-dce5-4db3-beb5-f63c97cb05b9":"OnEditEnd","8bfdb5eb-62dc-4851-8a2c-e983526356bf":"ChoiceProcessing","aeba313d-c467-44b3-b4a2-956340932c8f":"Creating","b3b65989-73ac-4db3-b6cb-398cb41a062f":"StartListChoice","d710ea07-5c96-4c43-ab6e-e138d3653780":"URLProcessing","509eca20-d6e4-4fef-a0f8-3a6b44c64178":"URLProcessing","79cea13e-f6fb-4483-905d-713326405771":"OnLoadDataFromSettingsAtServer","14256303-d2b7-4a58-bfab-e77493d10a59":"EditTextChange","70636369-514c-4662-977e-1c3976c9756c":"Tuning","c331eb1b-d32b-4533-844c-1276600b64e3":"TextEditEnd","f228b12f-d892-4925-b338-695617357b32":"OnActivateCell","2988b2a5-c887-4928-94ae-5d0c9c31e999":"DetailProcessing","2042ec93-3108-4190-b767-ec6c10dd9ff4":"OnActivate","c41e7b98-098c-433e-8ac3-56ec2a2c49e2":"BeforeLoadUserSettingsAtServer","e91128e6-621d-4dc8-b12e-bd65aeb37e2d":"OnUpdateUserSettingSetAtServer","e0cd9bdf-88fa-428c-9f1f-86f7f73b11e2":"URLProcessing","4d88756d-bad4-4fde-92e1-c1f1402ac6b2":"BeforeEditEnd","22287505-97d8-4258-a318-209e2493f7eb":"Selection","ce67decf-16b8-4d61-b347-4e6a063580dc":"NewWriteProcessing","d817bccf-504e-4133-a79a-dd16e3a4df73":"OnUpdateUserSettingSetAtServer","a7a9dc42-29b6-4c5b-8980-6d0b87149bdd":"BeforeCollapse","6e973761-8683-47fa-a609-4e230950294d":"OnActivateField","6b3175a5-c143-4179-a670-ef231dc0a688":"OnReopen","7b15b3db-1cd0-4e1d-a74b-2c972c9e2226":"OnLoadUserSettingsAtServer","961ee7c6-0327-422b-adcb-97a90c46753d":"OnSaveUserSettingsAtServer","0b8dc702-d001-4637-a215-9f35613e096c":"AdditionalDetailProcessing","8724b8d4-140d-4357-8ac9-46e29ba7b168":"DetailProcessing","1dd89674-8b50-4240-9899-e3426b79cb02":"BeforeLoadVariantAtServer","40925042-2517-455b-a600-d68282829334":"BeforeLoadUserSettingsAtServer","499bb7af-6262-4de4-819f-ef264d1a20ec":"OnSaveVariantAtServer","87ce636e-9de6-4e42-9395-f0f189d08397":"OnLoadVariantAtServer","d6b86f20-722b-4fe6-83fa-85c6aa4c1fe5":"OnMainServerAvailabilityChange","b7646583-04d3-4905-8f04-8985914bd1b7":"BeforeWrite","cb286ab3-3a1c-40d2-a232-6e64f624ccec":"DragEnd","336b3ee5-d67f-4651-b098-e2c53f8317e2":"OnLoadUserSettingsAtServer","a73dae96-734d-42e4-8ae7-b70249ecd233":"OnSaveUserSettingsAtServer","44498116-1641-4bfa-ae33-86e53c205797":"URLListGetProcessing","3b644f4f-055f-4808-bdc6-a50ce895e4d9":"NewWriteProcessing","3c3da18f-fc18-4f77-8c2d-96c25bec40a5":"Selection","411a4578-276c-4f4a-b56a-b3b01181c997":"OnChangeAreaContent"};
EXTRA_EVENTS['49ede602-af78-4a50-b821-ec81f6778f2d'] = 'MultipleValuesDelete';
EXTRA_EVENTS['9d59f117-9183-4044-be98-829c9cd48754'] = 'MultipleValuesAdd';
EXTRA_EVENTS['e6e68c5f-dc83-43c1-b6ca-438be00b77c1'] = 'MultipleValueOpening';
EXTRA_EVENTS['f75a0501-1b1e-4107-b3c8-d42cf3c76f78'] = 'CommandGenerateProcessing';
/* a planner field's own (Бух3: КонтактныеЛица.ФормаЛиды, Канбан) */
EXTRA_EVENTS['b34abb58-ee89-4119-945c-6432e9ef04a9'] = 'CommandGenerateProcessing';
EXTRA_EVENTS['2c5f182c-1a2b-4fe1-a340-71979d5c39a8'] = 'OnPasteFromClipboard';
EXTRA_EVENTS['3aab5acd-9e00-4d33-8242-3cdb677bb0f3'] = 'Selection';
EXTRA_EVENTS['fe4544e7-5b1a-441c-8ab9-198137e6d3c7'] = 'OnIntervalEditEnd';
EXTRA_EVENTS['cb9edbbe-3f19-4173-b664-e2cfe2c4b7e7'] = 'OnActivateValue';
EXTRA_EVENTS['ebd6ed3f-b3f2-4918-aad3-56bddfc7aa40'] = 'BeforeExpand';
EXTRA_EVENTS['26b8cded-3de1-4118-90ea-08e3cde193ec'] = 'MultipleValueURLProcessing';
EXTRA_EVENTS['61455593-0982-4415-bc2e-2e8722a7abd0'] = 'BeforePrint';
EXTRA_EVENTS['7de586c4-b5b7-40f7-917f-8049b127e015'] = 'BeforePrint';
EXTRA_EVENTS['515cd17b-dd4c-4181-bbbf-8676467acf49'] = 'Selection';
EXTRA_EVENTS['a3da1388-983a-4d28-87f2-5096d7e3a4ef'] = 'Click';
EXTRA_EVENTS['1490ede6-6f33-4c6d-b971-53b2541331ea'] = 'OnPeriodOutput';
EXTRA_EVENTS['3793cac5-9f9a-4b7c-adda-386e5cccf794'] = 'OnActivateDate';
EXTRA_EVENTS['650da4af-3233-4ce0-a1ae-23f87a226eee'] = 'DetailProcessing';
EXTRA_EVENTS['06d41ccc-4e8a-46f8-aeff-b3303cf753d2'] = 'URLProcessing';
EXTRA_EVENTS['b62a217b-7727-40c9-9651-3773fdcd8360'] = 'OnValueEdit';
EXTRA_EVENTS['2971b9a9-1724-4f34-aaa4-f3db584c3ca0'] = 'OnCurrentParentChange';
EXTRA_EVENTS['07884f97-281c-45ed-bb58-b1df2529c968'] = 'BeforeReopenFromOtherServer';
EXTRA_EVENTS['14e2ecfe-38f1-402c-8107-44c13851e739'] = 'OnReopenFromOtherServer';
EXTRA_EVENTS['b47699e1-b5d8-4c8a-91e9-183dec5820f5'] = 'ActivationProcessing';
var BUSINESS_PROCESS_BEFORE_START = '36205ca4-af87-4708-b594-00ffb647b887';
EXTRA_EVENTS[BUSINESS_PROCESS_BEFORE_START] = 'BeforeStart';
/* the events only a form with an object has; the others are named in any form */
var OBJECT_WRITE_EVENTS = { AfterWrite: 1, AfterWriteAtServer: 1, OnReadAtServer: 1, BeforeWriteAtServer: 1, OnWriteAtServer: 1, BeforeWrite: 1, NewWriteProcessing: 1 };
var FORM_SETTINGS_EVENTS = { '7b15b3db-1cd0-4e1d-a74b-2c972c9e2226': 1, '961ee7c6-0327-422b-adcb-97a90c46753d': 1, '87ce636e-9de6-4e42-9395-f0f189d08397': 1,
    '1dd89674-8b50-4240-9899-e3426b79cb02': 1, '499bb7af-6262-4de4-819f-ef264d1a20ec': 1, 'c41e7b98-098c-433e-8ac3-56ec2a2c49e2': 1 };
function formHoldsSettings(ctx) {
    if (ctx.__holdsSettings !== undefined) return ctx.__holdsSettings;
    return (ctx.__holdsSettings = Object.keys(ctx.attrs).some(function (k) {
        var a = ctx.attrs[k];
        if (!a || !a.rec) return false;
        if (a.fields) return true;
        return (patternTypeNames(ctx, a.rec[5]) || []).some(function (t) { return /DynamicList|ReportObject/.test(t); });
    }));
}
var PLANNER_EVENTS = {
    '0d644ff6-443b-4390-86fa-7f9105e42711': 'DragCheck',
    '182ec253-1e88-4cf8-a120-a036f526aa47': 'TimeScaleItemClick',
    '2c8ad9e0-53f0-406d-9c8b-460f6cb6fd74': 'BeforeCreate',
    '42e99a57-7fb6-4457-a5c9-7087fb362737': 'InsideDragCheck',
    '53d8653f-e73c-44f4-957c-0ecc97f3ed89': 'DimensionItemClick',
    '5e6c8466-44d0-4fd0-8d87-ac749c16ff60': 'OnCurrentRepresentationPeriodChange',
    '68fc3ed6-a517-4843-a7a4-473cf4e27209': 'OnEditEnd',
    '6c3798f2-424e-47d8-bd3a-41c7864ac414': 'WrappedTimeScaleHeaderClick',
    '6f758c30-b414-4949-a236-584bccb0102a': 'BeforeDelete',
    '82f5f464-5aa5-4efc-9813-51432c74ff8e': 'BeforeStartEdit',
    '8ad48496-8d0b-4f6c-ae48-99d95227884b': 'Drag',
    'b34abb58-ee89-4119-945c-6432e9ef04a9': 'CommandGenerateProcessing',
    'b56fa930-855b-4e67-a87c-8ea917d1dfab': 'BeforeStartQuickEdit',
    'b6aaed5c-8a5a-4a03-bd5b-1f14d0f099ec': 'Selection',
    'be7d3bef-f900-44da-a5e9-88da3c0a9a8a': 'OnActivate',
    'fd4c4b83-6102-4e5e-a62d-0c75b5479991': 'PlannerActionClick'
};

/* `unknownList`: a table of a list the form does not hold, whose list events the export does not know (it keeps their ids) */
function eventsXml(ctx, w, tag, c, unknownList) {
    var list = eventPairs(c, inBaseForm && tag === 'ExtendedTooltip');
    if (!list.length) return;
    // Borrowed table interceptors are exported by event UUID, keeping each call's order.
    if (tag === 'Table' && list.some(function (e) { return e[2]; })) list.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
    w.open('Events');
    var used = {};
    /* both writes of an object: a catalog's form names the second one, a document's the first (БП 2.0: 3 catalog forms, Бух3: 2 document forms) */
    var BW_DOC = '8a5894c9-d2ff-4c1d-b433-89cc352bbfbc', BW_CAT = '9cc34712-da5f-4faa-a653-343d2085fbe8';
    var mainObject = tag === 'Form' &&
        Object.values(ctx.attrs).find(function (attr) { return attr.rec[10] === '1'; });
    var mainTypes = mainObject && patternTypeNames(ctx, mainObject.rec[5]);
    var processTypes = mainTypes || (withParent && ctx.opts.parentMainTypes);
    var processForm = processTypes?.length === 1 && /^cfg:BusinessProcessObject\./.test(processTypes[0]);
    var tableSource = tag === 'Table' && c[11]?.[0] === '1' && ctx.attrs[String(c[11][1]?.[0])];
    var tableTypes = tableSource && patternTypeNames(ctx, tableSource.rec[5]);
    var valueCollection = tableTypes?.length === 1 && /^v8:Value(?:Table|Tree)$/.test(tableTypes[0]);
    var documentForm = mainTypes && mainTypes.length === 1 && /^cfg:DocumentObject\./.test(mainTypes[0]);
    var processorForm = mainTypes && mainTypes.length === 1 && /^cfg:DataProcessorObject\./.test(mainTypes[0]);
    var unresolvedExternalType = ctx.opts.externalObject && mainTypes?.length === 1 && !mainTypes[0];
    var writeAtServer = 'bf0ac0e1-bcbb-4dfe-8fc4-0b1923b461a6';
    var otherWriteAtServer = '8f42e083-be92-4102-b1f0-fa58452c1a63';
    if (tag === 'Form' && list.some(function (e) { return e[0] === writeAtServer; }) &&
        list.some(function (e) { return e[0] === otherWriteAtServer; })) used.BeforeWriteAtServer = documentForm ? otherWriteAtServer : writeAtServer;
    if (mainTypes && mainTypes.length === 1 && /^cfg:CatalogObject\./.test(mainTypes[0]) &&
        list.some(function (e) { return e[0] === BW_DOC; }) && list.some(function (e) { return e[0] === BW_CAT; })) {
        used.BeforeWrite = BW_CAT;
    }
    var spreadsheetWrite = 'b7646583-04d3-4905-8f04-8985914bd1b7';
    var topSpreadsheetWrite = tag === 'SpreadSheetDocumentField' && Array.isArray(c[40]) && c[40].includes(spreadsheetWrite);
    var insideDragCheck = '42e99a57-7fb6-4457-a5c9-7087fb362737';
    var plannerOuterEvent = tag === 'PlannerField' && Array.isArray(c[40]) && c[40].includes(insideDragCheck);
    list.forEach(function (e) {
        var name = tag === 'PlannerField' && PLANNER_EVENTS[e[0]] || NAMES.events[e[0]] || EXTRA_EVENTS[e[0]];
        if (topSpreadsheetWrite && e[0] === spreadsheetWrite) {
            name = e[0];
            topSpreadsheetWrite = false;
        }
        /* another event of the same name keeps its id (прСпецификации: the object's BeforeWrite, then 9cc34712); the same one
         * called before and after is named twice (конфигурация Б) */
        if (plannerOuterEvent && e[0] === insideDragCheck) {
            name = e[0];
            plannerOuterEvent = false;
        }
        if ((ctx.opts.v85 || ctx.opts.ext === false) && documentForm && e[0] === BW_CAT) name = e[0];
        if (tag === 'Form' && e[0] === otherWriteAtServer && mainTypes?.length === 1 && /^cfg:CatalogObject\./.test(mainTypes[0])) name = e[0];
        if (!NAMES.events[e[0]] && name && used[name] && used[name] !== e[0]) name = e[0];
        if (name && !used[name]) used[name] = e[0];
        if (tag === 'CalendarField' && e[0] === '2feb1ee9-b750-4352-bb4c-67ba1c608dc6') name = 'Selection';
        if (tag === 'PeriodField' && e[0] === '7bba3e4c-1246-4200-81e4-9721946b5c13') name = 'Selection';
        /* a chart field's activation (Бух3: КлассификацияВыручкиПоОКВЭД; no reference keeps the id) */
        if (tag === 'ChartField' && e[0] === '97b47b15-7987-4fb4-915f-3ed53d69adfa') name = 'OnActivate';
        if (tag === 'GraphicalSchemaField' && e[0] === '83c14f85-ab1f-4c77-bd3b-81970b72543b') name = 'OnActivate';
        /* a form without a main attribute does not know the object's events: the export keeps their ids (an own form too: a common
         * form with AfterWrite); an adopted form exported with its parent knows them from the base */
        if (tag === 'Form' && !NAMES.events[e[0]] && OBJECT_WRITE_EVENTS[EXTRA_EVENTS[e[0]]] &&
            (processorForm || unresolvedExternalType || (adoptedForm ? !withParent && !hasMainAttr(ctx) : !mainObject))) name = e[0];
        // A dynamic list is not the editable object that supplies the AfterWrite event.
        if (tag === 'Form' && ctx.opts.ext === false && mainTypes?.[0] === 'cfg:DynamicList' &&
            mainTypes.length === 1 && name === 'AfterWrite') name = e[0];
        /* the settings events of a form name themselves only where the form holds settings: a dynamic list or a report
         * (Бух3: 750 of 750 named forms hold one, the 2 with ids none; a settings composer alone does not count: ВыгрузкаНоменклатурыИЦенВФайл) */
        if (tag === 'Form' && FORM_SETTINGS_EVENTS[e[0]] && !NAMES.events[e[0]] && !formHoldsSettings(ctx)) name = e[0];
        // This settings event belongs to the main report or settings composer.
        if (tag === 'Form' && e[0] === 'd817bccf-504e-4133-a79a-dd16e3a4df73' &&
            ctx.opts.ext === false && ctx.opts.refName && (ctx.mainType?.length !== 1 ||
                !/^(?:cfg:ReportObject(?:\.|$)|dcsset:SettingsComposer$)/.test(ctx.mainType[0]))) name = e[0];
        if (e[0] === BUSINESS_PROCESS_BEFORE_START && (tag !== 'Form' || !processForm)) name = e[0];
        if (valueCollection && name === 'OnGetDataAtServer') name = e[0];
        if (tag === 'Table' && name === 'OnHover' && !ctx.opts.v85) name = e[0];
        /* every event of such a table (36 of 36 in the pairs) */
        if (unknownList === true || unknownList === 'data' && name !== 'OnChange') name = e[0];
        if (!name) ctx.note(tag + ': событие ' + e[0]);
        w.leaf('Event', e[1], ' name="' + escAttr(name || e[0]) + '"' + (e[2] ? ' callType="' + e[2] + '"' : ''));
    });
    w.close('Events');
}
/* A borrowed form (extension) keeps `{n, (event, "before handler")×n, 1, 0,
 * (event, 0, code[, "after handler", 1])×n}`: a handler in the pair is the
 * call before, code 2 is a call after. Entries: [event, handler, callType]. */
function borrowedEvents(x) {
    var n = /^\d+$/.test(x[0]) ? +x[0] : 0;
    if (x.length < 3 + 2 * n || x[1 + 2 * n] !== '1' || x[2 + 2 * n] !== '0') return null;
    if (!n) return x.length === 3 ? [] : null;
    if (x.length < 3 + 5 * n || x[3 + 2 * n] !== x[1]) return null;
    var out = [], after = {}, mode = {}, i = 3 + 2 * n, k;
    for (k = 0; k < n; k++) if (!(typeof x[1 + 2 * k] === 'string' && UUID.test(x[1 + 2 * k]) && isStr(x[2 + 2 * k]))) return null;
    while (i < x.length) {
        if (typeof x[i] !== 'string' || !UUID.test(x[i]) || (x[i + 1] !== '0' && x[i + 1] !== '2')) return null;
        mode[x[i]] = x[i + 1];
        if (x[i + 2] === '2' && isStr(x[i + 3])) { after[x[i]] = x[i + 3].s; i += 5; } else { i += 3; }
    }
    for (k = 0; k < n; k++) {
        var u = x[1 + 2 * k], h = x[2 + 2 * k].s;
        if (h) out.push([u, h, mode[u] === '2' ? 'Override' : 'Before']);
        if (after[u]) out.push([u, after[u], 'After']);
    }
    return out;
}
/* a form adopted by an extension ends with the record of its base form: {version, 0} */
/* withParent: the export of an extension from a base that holds its parent. The same record, but the adopted form
 * then knows the object: it keeps its command set, posting properties and event names, which an export without the parent drops */
var plainForm = false, adoptedForm = false, inBaseForm = false, withParent = false;
/* Tracks whether the adopted part emitted a command set for a detached base form with a main attribute. */
var ownFormCommandSet = false;
function adoptionMark(x) {
    if (!Array.isArray(x) || !/^\d+$/.test(x[0]) || +x[0] < 40 || !/^\d+$/.test(x[1]) || x.length !== 2 + 2 * +x[1]) return false;
    for (var i = 2; i < x.length; i += 2) if (!isStr(x[i]) || !Array.isArray(x[i + 1])) return false;
    return true;
}
function isAdopted(c) {
    if (plainForm) return false;
    for (var i = c.length - 1; i >= c.length - 2 && i >= 0; i--) {
        var x = c[i];
        if (Array.isArray(x) && x.length === 2 && /^\d+$/.test(x[0]) && x[1] === '0' && +x[0] >= 40) return true;
        /* with values of its own: {version, k, ("", {"N", n})×k} (РасширениеКонфигурации: ПанельОтчетов, ПечатьДокументов) */
        if (adoptionMark(x)) return true;
    }
    return false;
}
function eventPairs(c, borrowedTooltip) {
    var list = [];
    var allBorrowed = null;
    /* level by level: the record's own events before those of its type block (ПересчетТоваров: OnChange, then ChoiceProcessing in the field's block) */
    var scanBorrowed = function (arr) {
        var level = [arr];
        for (var depth = 0; depth < 3 && level.length; depth++) {
            var next = [];
            level.forEach(function (list) {
                for (var b = 0; b < list.length; b++) if (Array.isArray(list[b]) && !isRec(list[b])) {
                    var be = borrowedEvents(list[b]);
                    if (be) allBorrowed = (allBorrowed || []).concat(be);
                    else next.push(list[b]);
                }
            });
            level = next;
        }
    };
    if (adoptedForm || borrowedTooltip || isAdopted(c)) scanBorrowed(c);
    if (allBorrowed) return allBorrowed;
    /* the first list of `uuid, "handler"` pairs, breadth first, outside element records */
    var queue = c.filter(function (x) { return Array.isArray(x) && !isRec(x); });
    for (var depth = 0; depth < 3; depth++) {
        var next = [];
        for (var i = 0; i < queue.length; i++) {
            var x = queue[i], got = false;
            var composed = plainForm && borrowedEvents(x);
            if (composed && composed.some(function (event) { return event[2] === 'After'; })) {
                composed.forEach(function (event) { list.push(event.slice(0, 2)); });
                continue;
            }
            for (var j = 0; j + 1 < x.length; j++) if (typeof x[j] === 'string' && UUID.test(x[j]) && isStr(x[j + 1]) && x[j + 1].s) { list.push([x[j], x[j + 1].s]); got = true; }
            if (!got) x.forEach(function (y) { if (Array.isArray(y) && !isRec(y)) next.push(y); });
        }
        queue = next;
    }
    return list;
}
function userVisible(ctx, w, v) {
    function bool(cell) {
        return Array.isArray(cell) && cell.length === 2 && isStr(cell[0]) && cell[0].s === 'B' &&
            (cell[1] === '0' || cell[1] === '1') ? cell[1] === '1' ? 'true' : 'false' : null;
    }
    var block = v[1], common = Array.isArray(block) && bool(block[1]);
    if (v[0] !== '0' || v.length !== 2 || !common || block[0] !== '0' || !/^\d+$/.test(block[2]) || block.length !== 3 + 2 * +block[2]) {
        ctx.note('UserVisible ' + s(v));
        return;
    }
    var roles = [];
    for (var i = 3; i < block.length; i += 2) {
        var emptyRole = block[i] === '00000000-0000-0000-0000-000000000000';
        var name = ctx.opts.refName && ctx.opts.refName(block[i]), value = bool(block[i + 1]);
        if (!name && UUID.test(block[i])) name = block[i];
        if (!value || !emptyRole && !/^Role\./.test(name || '') && !UUID.test(name || '')) { ctx.note('UserVisible ' + s(v)); return; }
        roles.push([emptyRole ? '' : name, value]);
    }
    if (common === 'true' && !roles.length) return;
    w.open('UserVisible');
    w.leaf('xr:Common', common);
    roles.forEach(function (role) { w.leaf('xr:Value', role[1], ' name="' + escAttr(role[0]) + '"'); });
    w.close('UserVisible');
}
/* the importance of an item for the adaptive layout, an attribute of its opening tag: a cell of the newer records by kind and version
 * (0 = Auto, not written). */
var DISPLAY_IMPORTANCE = { 1: 'VeryHigh', 2: 'High', 3: 'Usual', 4: 'Low', 5: 'VeryLow' };
var GROUP_TITLE_85 = { 'Page 22': 23, 'UsualGroup 38': 41, 'ColumnGroup 5': 15 };
var DISPLAY_IMPORTANCE_AT = { 'UsualGroup 22': 28, 'ColumnGroup 22': 28, 'Popup 22': 28, 'CommandBar 22': 28,
    'AutoCommandBar 22': 28, 'Pages 22': 28, 'ContextMenu 22': 28, 'LabelDecoration 12': 32, 'PictureDecoration 12': 32, 'ExtendedTooltip 12': 32, 'Table 73': 90, 'Table 55': 90,
    'Button 29': 47, 'Button 30': 47, 'Button 31': 47, 'Button 34': 47 };
function displayImportanceIndex(tag, raw) {
    if (/Field$/.test(tag) && (raw[0] === '34' || raw[0] === '35' || raw[0] === '37' || raw[0] === '48') && raw.length > 53) return 53;
    if (tag === 'SearchControlAddition' || tag === 'SearchStringAddition' || tag === 'ViewStatusAddition') {
        var importanceAt = raw[0] === '5' ? raw.length - 1 : raw[0] === '6' ? raw.length - 2 : -1;
        if (importanceAt >= 21 && /^[0-5]$/.test(raw[importanceAt])) return importanceAt;
    }
    /* a page of version 22 keeps it in its last cell too (БСП: СтраницаНастройкаПечати) */
    if (tag === 'Page' && raw[0] === '22') return raw.length - 1;
    if (tag === 'ButtonGroup' && raw[0] === '22' && (raw.length === 28 || raw.length === 29)) {
        return raw.length - 1;
    }
    return DISPLAY_IMPORTANCE_AT[tag + ' ' + raw[0]];
}
function displayImportance(tag, raw) {
    var at = displayImportanceIndex(tag, raw), v = at !== undefined ? DISPLAY_IMPORTANCE[raw[at]] : null;
    return v ? ' DisplayImportance="' + v + '"' : '';
}
function additionSourceSlot(c) {
    for (var i = c.length - 1; i > 6; i--) {
        var slot = c[i];
        /* {-1, -1}: the source cell of an addition without a source (Бух3: ОсновныеСредства.ФормаСписка) */
        if (Array.isArray(slot) && slot.length === 2 && (/^\d+$/.test(slot[0]) && slot[1] === c[5] || slot[0] === '-1' && slot[1] === '-1')) return i;
    }
    return -1;
}
function companion(ctx, w, tag, rec, owner) {
    var stored = isRec(rec);
    if (!stored && ctx.nextCompanionId !== undefined) {
        rec = rec.slice();
        rec[1] = [String(++ctx.nextCompanionId), ITEM];
    }
    var k = canon(rec), c = k.c;
    if (c[0] === '21') c = upgrade('cd5394d0', c);   /* an older record: the cell after the last one is new */
    if (c[0] === '10' || c[0] === '11') c = upgrade('3d3cb80c', c);   /* an older tooltip record */
    if (c[0] === '4' && ADDITIONS[c[5]]) { c = c.slice(); c[0] = '5'; c.push('0'); }   /* an older addition: one more cell at the end */
    var name = nameOf(c), id = String(rec[1][0]);
    var variant = ctx.opts.scriptVariant;
    // An attached menu or tooltip with its own id gets an automatic name when 1C exports it.
    if (!name && stored && +id > 0 && owner && ctx.nextCompanionId !== undefined &&
        (tag === 'ContextMenu' || tag === 'ExtendedTooltip') && (variant === 'Russian' || variant === 'English')) {
        name = owner + (variant === 'Russian' ? COMPANION_SUFFIX[tag] : tag);
    }
    var attrs = ' name="' + escAttr(name) + '" id="' + id + '"' + displayImportance(tag, k.c);
    var before = w.lines.length;
    w.open(tag, attrs);
    var mark = w.lines.length;
    var done = { ChildItems: function () { children(ctx, w, k.children); } };
    done.__w = w;
    colorProps(ctx, tag, c, done, k.c);
    var comp = {};
    k.companions.forEach(function (r) { var t = companionTag(r); if (t && !comp[t]) comp[t] = r; });
    if (ctx.nextCompanionId !== undefined) addVirtualCompanions(rec, comp);
    ['ContextMenu', 'ExtendedTooltip'].forEach(function (t) {
        done[t] = function () {
            if (comp[t]) companion(ctx, w, t, comp[t], name);
            else if (ctx.nextCompanionId !== undefined && ADDITIONS[c[5]] === tag) defaultCompanion(ctx, w, t, name);
        };
    });
    if (ADDITIONS[c[5]] === tag) done.AdditionSource = function () {
        var slot = additionSourceSlot(c), sourceId = slot < 0 ? null : c[slot][0];
        /* a source cell {-1, -1}: no source, none is written (Бух3: ОсновныеСредства.ФормаСписка, 22 additions) */
        if (sourceId === '-1') return;
        var source = sourceId === null ? owner : ctx.items[sourceId] || sourceId + ':' + ITEM;
        w.open('AdditionSource'); w.leaf('Item', source); w.leaf('Type', ADDITION_TYPE[c[5]]); w.close('AdditionSource');
    };
    if (SHORTCUT_AT[tag] !== undefined) done.Shortcut = function () { var sc = shortcutText(ctx, c[SHORTCUT_AT[tag]], c[0] === '12'); if (sc !== null) w.leaf('Shortcut', sc); };
    if (k.userVisible) done.UserVisible = function () { userVisible(ctx, w, k.userVisible); };
    if (c[0] === '12' || /^(?:8|10)$/.test(k.c[0])) done.Title = function () { decorationTitle(w, /^(?:8|10)$/.test(k.c[0]) ? k.c : c); };
    done.Events = function () { eventsXml(ctx, w, tag, tag === 'ExtendedTooltip' && k.c[0] === '10' ? k.c : c); };
    emitProps(ctx, w, tag, c, done);
    if (w.lines.length === mark) { w.lines.length = before; w.d--; w.empty(tag, attrs); return; }
    w.close(tag);
}
function children(ctx, w, list) {
    if (!list.length) return;
    w.open('ChildItems');
    list.forEach(function (ch) { element(ctx, w, ch.cls, ch.rec); });
    w.close('ChildItems');
}

var FORM_NS = 'xmlns="http://v8.1c.ru/8.3/xcf/logform" xmlns:app="http://v8.1c.ru/8.2/managed-application/core" xmlns:cfg="http://v8.1c.ru/8.1/data/enterprise/current-config" xmlns:dcscor="http://v8.1c.ru/8.1/data-composition-system/core" xmlns:dcssch="http://v8.1c.ru/8.1/data-composition-system/schema" xmlns:dcsset="http://v8.1c.ru/8.1/data-composition-system/settings" xmlns:ent="http://v8.1c.ru/8.1/data/enterprise" xmlns:lf="http://v8.1c.ru/8.2/managed-application/logform" xmlns:style="http://v8.1c.ru/8.1/data/ui/style" xmlns:sys="http://v8.1c.ru/8.1/data/ui/fonts/system" xmlns:v8="http://v8.1c.ru/8.1/data/core" xmlns:v8ui="http://v8.1c.ru/8.1/data/ui" xmlns:web="http://v8.1c.ru/8.1/data/ui/colors/web" xmlns:win="http://v8.1c.ru/8.1/data/ui/colors/windows" xmlns:xr="http://v8.1c.ru/8.3/xcf/readable" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" version="2.20"';

/* tree: the parsed form content; opts: { member(ref) → name, typeName(uuid) → 'cfg:…' } */
/* the content of a form: its properties, the bar, the items, the attributes and the commands (also of the base form of an adopted one) */
/* the commands of a form without a main attribute of an object, a list or a report */
var PLAIN_FORM_COMMANDS = ['RestoreValues', 'SaveValues', 'Abort', 'Ignore', 'Retry', 'No', 'Yes', 'OK', 'Cancel', 'Close', 'CustomizeForm', 'Help', 'OpenFromStandaloneServer', 'OpenFromMainServer'];
var TASK_FORM_COMMANDS = {
    '2cacadf7-8fb3-4ec6-ae2b-0ca3fd311c9e': 'Execute',
    '32df4349-2607-4c2b-a4b9-bca4a1a28bd7': 'ExecuteAndClose'
};
/* the names of the types of a pattern as the export writes them (null for one it cannot name) */
function patternTypeNames(ctx, pattern) {
    if (!Array.isArray(pattern) || !isStr(pattern[0]) || pattern[0].s !== 'Pattern') return null;
    return pattern.slice(1).map(function (p) {
        var t = isStr(p[0]) ? p[0].s : '';
        if (t === 'S') return 'xs:string';
        if (t === 'N') return 'xs:decimal';
        if (t === 'B') return 'xs:boolean';
        if (t === 'R') return 'xs:base64Binary';
        if (t === 'D') return 'xs:dateTime';
        if (t === 'L') return 'v8:Null';
        if (t === 'T') return 'v8:Type';
        if (t !== '#') return null;
        var id = String(p[1]), own = ctx.opts.typeEntry && ctx.opts.typeEntry(id);
        return own && own[0] !== 'v8:TypeId' ? own[1] : (ctx.opts.typeName && ctx.opts.typeName(id)) || byTypeId(PLATFORM_TYPES, id);
    });
}
function formCommandIds(type, named) {
    if (type === 'cfg:DynamicList') return {
        Copy: ['342c531d-dc73-458a-8ac4-6a746916a33b'],
        Delete: named ? ['1cc781aa-f32b-4dc7-996a-6c38c3deda5c'] :
            ['3dd3bd8a-ac1e-44d6-ac83-e7802642a5e2', '1cc781aa-f32b-4dc7-996a-6c38c3deda5c'],
        OutputList: ['9758d344-4b1d-4dc9-80bd-81060bc18b2a'],
        Create: ['4f834c38-add1-45e4-a9f3-cefe3efac5c9'],
        Choose: ['8e2b82cf-d1ea-46b2-afdf-a8d64e66ea2b']
    };
    if (/^cfg:\w+(?:Object|RecordManager)\./.test(type || '')) return {
        Copy: ['68baa1bc-edd1-4d9b-ad80-1d53fb8a7988'],
        Delete: ['c32d43de-b820-49d0-bf7a-d70829f48f40']
    };
    return {};
}
/* Exclusions on the form use the commands of its main attribute. A table on
 * that same attribute has its own identifiers for the same command names. */
function formCommandAliases(ctx, named) {
    var type = ctx.mainType, preferred = formCommandIds(type, named);
    if (type === 'cfg:DynamicList') {
        Object.assign(preferred, {
            CancelSearch: ['96e0bc70-f8ff-4732-8119-060923203629'],
            Change: ['6886601d-276c-4d3f-af0a-05c586025608'],
            CreateFolder: ['d8772fd1-a3bf-417d-8334-c49968dbb45e'],
            EditList: ['a781782f-46c4-49e7-8ad0-16a17e179c58'],
            Find: ['bdefa701-6685-453e-a02a-3683d0cc16d3'],
            FindByCurrentValue: ['b520ca45-d8db-4982-b128-bb42a6afd911'],
            Tree: ['0b83270d-7f95-4cdd-93c3-342d7991fed5'],
            HierarchicalList: ['ffc5e8d5-40a7-4893-a590-49bd588f9466'],
            LevelDown: ['aa042316-63ba-4f10-8d39-3935474562d0'],
            LevelUp: ['e44f9b41-bf53-4837-b4d4-f0ff9cdf0feb'],
            List: ['a2b927a1-35af-43e3-af73-4af22ac2c0fa'],
            ListSettings: ['1c00edb8-a826-4855-9bde-94dbc5f620e5'],
            SetDeletionMark: ['2e86453d-8958-4c9a-a1b4-b15215eedc2e']
        });
        var kind = ctx.listMainKinds.get(ctx.mainAttr);
        if (named) preferred.ChangeHistory = ['c9abb6b0-eafd-4505-8312-9a7b6888cbf3'];
        if (!named && kind === 'InformationRegister') preferred.Delete = ['1cc781aa-f32b-4dc7-996a-6c38c3deda5c'];
        if (kind === 'Catalog' || kind === 'Document' || !named && /^(?:ChartOfCharacteristicTypes|DocumentJournal|ExchangePlan|Task)$/.test(kind || '')) {
            preferred.Delete = ['3dd3bd8a-ac1e-44d6-ac83-e7802642a5e2'];
        }
        if (kind === 'ExchangePlan' && !named) Object.assign(preferred, {
            CreateInitialImage: ['62778a6d-6114-471c-93f7-e1ccd54bd266'],
            ReadChanges: ['e7ae2a27-60a2-44ae-ab1d-f307d11c85bf'],
            WriteChanges: ['a29c4f3a-3b41-480a-a31e-5f9f73aa3216']
        });
        if (kind === 'Document' || kind === 'DocumentJournal') preferred.Post = ['4c569466-1af5-4fc1-9b63-7bf6493097bf'];
        if (named) preferred.UndoPosting = ['441362c1-0c86-4f73-bf50-6e1048a2db73'];
    }
    if (type === 'cfg:ConstantsSet' || /^cfg:(?:BusinessProcessObject|CatalogObject|ChartOfCharacteristicTypesObject|DocumentObject|ExchangePlanObject|InformationRegisterRecordManager|TaskObject)\./.test(type || '')) {
        preferred.ChangeHistory = ['174e58ce-82ad-4787-b956-9367937f7971'];
    }
    if (/^cfg:(?:Catalog|Document)Object\./.test(type || '')) {
        preferred.SetDeletionMark = ['827b541d-30c1-4f06-aecf-92aa496a0835'];
    }
    if (/^cfg:DocumentObject\./.test(type || '')) {
        preferred.Post = ['3b8cedbc-8e74-4017-b901-d14b09f32f7a'];
        preferred.UndoPosting = ['389ef1f1-97ce-4326-adf5-886b2dead75c'];
    }
    if (/^cfg:ExchangePlanObject\./.test(type || '')) {
        preferred.SetDeletionMark = ['827b541d-30c1-4f06-aecf-92aa496a0835'];
        preferred.ShowInList = ['3a17e914-ec6a-4280-b4df-78914f40522b'];
        preferred.CreateInitialImage = ['d82e191e-f052-40ee-8691-00cac5b34629'];
        if (!named) Object.assign(preferred, {
            ReadChanges: ['3328a951-c3c8-4f22-b99e-814f7cea6b82'],
            WriteChanges: ['8b81add7-25af-4df7-a69c-144e3e3e4c8e']
        });
    }
    if (/^cfg:TaskObject\./.test(type || '')) {
        if (named) preferred.SetDeletionMark = ['827b541d-30c1-4f06-aecf-92aa496a0835'];
        else Object.keys(TASK_FORM_COMMANDS).forEach(function (id) { preferred[TASK_FORM_COMMANDS[id]] = [id]; });
    }
    var report = /^cfg:ReportObject(?:\.|$)/.test(type || '');
    if (report || type === 'dcsset:SettingsComposer') preferred.EndEdit = ['74c1abd6-b274-4654-baf0-7b8418b792ea'];
    if (report) Object.assign(preferred, {
        Print: ['a11fe36e-0b45-4c07-80b3-2346b660a51e'],
        Save: ['a6d73055-3730-42e7-8934-3145ee987141']
    });
    if (report && !named) preferred.Preview = ['1ba5803f-cfd6-4fd4-b31f-8f98015de04d'];
    return preferred;
}
var FORM_OBJECT_COMMANDS = ['Write', 'WriteAndClose', 'Post', 'PostAndClose', 'UndoPosting', 'SetDeletionMark', 'Copy', 'Create', 'CreateByParameter', 'Change', 'Reread', 'Choose'];
function mobileCommandBarXml(ctx, w, c) {
    var cell = c[45];
    if (!Array.isArray(cell) || cell[0] !== c[0] || cell[1] === '0') return;
    var count = +cell[1], items = [];
    if (!Number.isInteger(count) || count < 1 || cell.length !== 2 + 2 * count) {
        ctx.note('Form.MobileDeviceCommandBarContent: неверная длина списка');
        return;
    }
    for (var i = 0; i < count; i++) {
        var presentation = cell[2 + 2 * i], value = cell[3 + 2 * i];
        if (!isStr(presentation) || presentation.s || !Array.isArray(value) || !isStr(value[0]) ||
                value[0].s !== 'N' || !/^\d+$/.test(value[1])) {
            ctx.note('Form.MobileDeviceCommandBarContent: неизвестный вид элемента');
            return;
        }
        var id = value[1];
        items.push(id === '0' ? '' : ctx.items[id] || id + ':' + ITEM);
    }
    w.open('MobileDeviceCommandBarContent');
    items.forEach(function (name) {
        w.open('xr:Item');
        w.empty('xr:Presentation');
        w.leaf('xr:CheckState', '0');
        w.leaf('xr:Value', name, ' xsi:type="xs:string"');
        w.close('xr:Item');
    });
    w.close('MobileDeviceCommandBarContent');
}
function indexFormCommands(tree, records) {
    var commands = {}, list = tree[5];
    if (Array.isArray(list)) for (var i = 0; i < +list[1]; i++) {
        var command = list[2 + i];
        if (Array.isArray(command?.[1]) && command[1][0] !== undefined && isStr(command[2])) {
            commands[String(command[1][0])] = command[2].s;
            if (records) records.push(command);
        }
    }
    return commands;
}
function indexFormAttributeNames(tree, typeName, types) {
    var names = {}, list = tree[3];
    if (Array.isArray(list)) for (var i = 0; i < +list[1]; i++) {
        var attr = list[2 + i];
        if (Array.isArray(attr?.[1]) && /^\d+$/.test(String(attr[1][0])) && isStr(attr[3]) && attr[3].s) {
            var id = String(attr[1][0]);
            names[id] = attr[3].s;
            if (types) {
                var pattern = patternTypeNames({ opts: { typeName: typeName } }, attr[5]);
                if (pattern?.length === 1 && (pattern[0] === 'v8:ValueListType' || pattern[0] === 'xs:boolean' ||
                    /^cfg:\w+?(?:Ref|Object|RecordSet|RecordManager)\.[^.]+$/.test(pattern[0] || ''))) types[id] = pattern[0];
            }
        }
    }
    return names;
}
function formBody(tree, opts, w, inBase) {
    var ctx = new Ctx(tree, opts);
    readAttributes(ctx);
    /* the attributes of the base form of an adopted form: the lists it declares */
    ctx.baseAttrs = {};
    if (!inBase && Array.isArray(tree[9]) && Array.isArray(tree[9][3])) { var bc = new Ctx(tree[9], opts); readAttributes(bc); ctx.baseAttrs = bc.attrs; }
    ctx.commands = indexFormCommands(tree);
    var inspectTableCommands = ctx.opts.v85 && ctx.opts.ext === false && !ctx.opts.newerFile;
    var orderedTables = [];
    (function walk(a, inTable) {
        if (!Array.isArray(a)) return;
        if (isRec(a) && a.length > 6) {
            var cc = canon(a).c, id = String(a[1][0]), companion = companionTag(a);
            ctx.items[id] = nameOf(cc);
            if (companion === 'ContextMenu') (ctx.contextMenus ||= new Set()).add(id);
            if (companion === 'ExtendedTooltip') (ctx.tooltips ||= {})[id] = true;
            ctx.itemData[id] = cc[11];
            var ex = tableCommandSet(cc, ctx);
            if (ex && ex.length) ctx.excluded[id] = ex;
        }
        for (var j = 0; j < a.length; j++) {
            var childInTable = inTable;
            if (j > 0 && isRec(a[j]) && a[j].length > 6 && typeof a[j - 1] === 'string' && UUID.test(a[j - 1])) {
                var itemId = String(a[j][1][0]), itemRec = canon(a[j]).c;
                var itemTag = ctx.itemTags[itemId] = tagOf(a[j - 1], itemRec), itemClass = a[j - 1].slice(0, 8);
                if (itemTag === 'Table') {
                    var table = upgrade(itemClass, itemRec);
                    (ctx.itemCells ||= {})[itemId] = table;
                    orderedTables.push(table);
                    childInTable = true;
                }
                if (inspectTableCommands && !inTable && itemTag === 'Button') {
                    var command = upgrade(itemClass, itemRec)[8];
                    if (Array.isArray(command) && command.length === 2 && command[0] !== '0' && UUID.test(command[1]) && command[1] !== COMMAND) {
                        (ctx.tableCommandsUsedOutside ||= new Set()).add(String(command[0]));
                    }
                }
                var fieldExcluded = fieldCommandSet(itemRec, itemTag);
                if (fieldExcluded) ctx.fieldExcluded[itemId] = fieldExcluded;
            }
            walk(a[j], childInTable);
        }
    })(tree[1]);
    var form = tree[1];
    var k = canonForm(form), c = upgrade('Form', k.c);
    ctx.form83 = +k.c[0] < 59;
    ctx.notCustomizable = c[14] === '0';
    ctx.formExcluded = c[20];
    if (!inBase) adoptedForm = isAdopted(c);
    var mainAttr = Object.values(ctx.attrs).find(function (attr) { return attr.rec[10] === '1'; });
    var mainType = mainAttr && patternTypeNames(ctx, mainAttr.rec[5]);
    ctx.mainAttr = mainAttr;
    ctx.mainType = mainType;
    if (ctx.opts.ext && withParent && (adoptedForm || inBaseForm) &&
        (ctx.opts.ownerKind === 'Catalog' || ctx.opts.ownerKind === 'Document')) {
        var parentMain = ctx.opts.parentMainName;
        if (mainAttr && +mainAttr.id < 1000000) {
            // The platform keeps object command UUIDs when this layer's main attribute has a parent ID.
            ctx.objectCommandTarget = false;
        } else if (parentMain !== undefined) {
            // A local attribute with the same name can hide the parent's main attribute in this layer.
            var inheritedName = parentMain?.toLowerCase();
            ctx.objectCommandTarget = !!mainAttr || !!inheritedName && !Object.values(ctx.attrs).some(function (attr) {
                return attr.name.toLowerCase() === inheritedName;
            });
        } else if (ctx.opts.ownerKind === 'Catalog') {
            // Parent indexes from older callers can omit the name.
            ctx.objectCommandTarget = true;
        }
    }
    if (mainType?.[0] === 'cfg:DynamicList') ctx.mainListTable = orderedTables.find(function (table) {
        return tableListAttr(ctx, table[11]) === mainAttr;
    });
    var formProps = k.ext;
    if (plainForm && !inBase && !adoptedForm && mainType && mainType.length === 1 && /^cfg:DocumentObject\./.test(mainType[0])) {
        // The platform supplies these properties for a form whose main attribute holds a document.
        formProps = Object.assign({ '2': '3', '3': '3', '4': { bool: '1' } }, formProps);
    }
    if (plainForm && !inBase && !adoptedForm && mainType && mainType.length === 1 && /^cfg:ReportObject\./.test(mainType[0])) {
        formProps = Object.assign({ '7': '0' }, formProps);
    }
    /* Object forms of catalogs and characteristic type plans default to items
     * when their kind-specific property block does not store the scope. */
    if (!inBase && !adoptedForm && mainType && mainType.length === 1 && /^cfg:(?:CatalogObject|ChartOfCharacteristicTypesObject)\./.test(mainType[0]) && (!formProps || formProps['0'] === undefined)) {
        formProps = Object.assign({ '0': '0' }, formProps);
    }
    // Each layer of a borrowed form allocates its own virtual companions.
    if ((ctx.opts.plain && !inBase && !adoptedForm) ||
        (ctx.opts.ext && (adoptedForm || inBase))) {
        ctx.nextCompanionId = Object.keys(ctx.items).reduce(function (max, id) { return Number.isSafeInteger(+id) ? Math.max(max, +id) : max; }, 0);
        if (ctx.opts.v85) ctx.rowActionPanels = new Map();
    }
    var done = {
        /* the record as stored: the newer cells past the ones the rules know */
        __raw: k.c,
        MobileDeviceCommandBarContent: function () { mobileCommandBarXml(ctx, w, k.c); },
        /* the settings storage of the form: cell 8 (zero: the configuration's), by name, or its id when the file does not hold it (Битрикс24: Б24_К_Логирование) */
        SettingsStorage: function () {
            var sid = String(k.c[8] || '');
            if (!UUID.test(sid) || sid === '00000000-0000-0000-0000-000000000000') return;
            var sn = ctx.opts.refName ? ctx.opts.refName(sid) : null;
            w.leaf('SettingsStorage', sn || sid);
        },
        CreateButtonsGroupTitle: function () {
            if (ctx.opts.v85 && k.c[0] === '59') w.local('CreateButtonsGroupTitle', k.c[47]);
        },
        CreateButtonsGroupPicture: function () {
            if (!ctx.opts.v85 || k.c[0] !== '59') return;
            var pic = pictureValue(k.c[48], 'CreateButtonsGroupPicture', b64bytes, ctx.opts.unresolvedType != null);
            if (!pic) return;
            pictureXml(w, pic, 'CreateButtonsGroupPicture');
            if (pic.file) ctx.files.push({ path: pic.file.name, data: pic.file.data });
        },
        AutoCommandBar: function () {
            if (k.autoCommandBar) companion(ctx, w, 'AutoCommandBar', k.autoCommandBar, '');
            else if (ctx.nextCompanionId !== undefined) w.empty('AutoCommandBar', ' name="" id="-1"');
        },
        ChildItems: function () { children(ctx, w, k.children); },
        Attributes: function () { attributesXml(ctx, w); },
        /* the report result and the details data: an attribute of the form, {1, {id}, ""} in the extra cells 5 and 6 ({0, ""} = none) */
        ReportResult: function () { formAttrRef(ctx, w, 'ReportResult', k.ext && k.ext['5'], k.extNum && k.extNum['5']); },
        DetailsData: function () { formAttrRef(ctx, w, 'DetailsData', k.ext && k.ext['6'], k.extNum && k.extNum['6']); },
        /* the attribute showing the report variant's name, in the extra cell 20 (ОтчетПоЗаказамКлиентаИЗаказамПоставщикам) */
        VariantAppearance: function () { formAttrRef(ctx, w, 'VariantAppearance', k.ext && k.ext['20'], k.extNum && k.extNum['20']); },
        GroupList: function () {
            var id = k.extNum && k.extNum['1'];
            if (id && id !== '0') w.leaf('GroupList', ctx.items[id] || id + ':' + ITEM);
        },
        /* the group of the user settings: an item of the form by its id {"N", id} in the extra cell 23 (0 = none) */
        CustomSettingsFolder: function () {
            var v = k.ext && k.ext['23'], n = k.extNum && k.extNum['23'];
            if (isStr(v)) w.leaf('CustomSettingsFolder', v.s);
            /* an item the form does not have (one of the borrowed form in an extension): its id and class, as ibcmd writes it */
            else if (n && n !== '0') w.leaf('CustomSettingsFolder', ctx.items[n] || n + ':' + ITEM);
        },
        Commands: function () { commandsXml(ctx, w); },
        Parameters: function () { parametersXml(ctx, w); },
        CommandInterface: function () { commandInterfaceXml(ctx, w); },
        Events: function () { eventsXml(ctx, w, 'Form', c); },
        CommandSet: function () {
            var l = c[20];
            /* the posting commands of a document form without its own main attribute are not written (nothing to post) */
            if (postingWithoutMain(ctx, c)) return;
            if (!Array.isArray(l) || !/^\d+$/.test(l[0]) || +l[0] !== l.length - 1 || !l.length || l.length === 1) return;
            var parentTypes = !mainAttr && withParent && (adoptedForm || inBaseForm) && ctx.opts.parentMainTypes;
            var parentObject = parentTypes && parentTypes.length === 1 && /^cfg:\w+(?:Object|RecordManager)\./.test(parentTypes[0] || '');
            var commandType = mainType || parentTypes;
            var documentContext = commandType?.length === 1 && /^cfg:DocumentObject\./.test(commandType[0] || '') &&
                typeof ctx.opts.documentCanPost?.(commandType[0], parentObject ? 'parent' : 'self') === 'boolean';
            var aliases = parentObject && formCommandAliases({ mainType: parentTypes[0] }, false);
            var taskCommands = commandType && commandType.length === 1 && /^cfg:TaskObject\./.test(commandType[0]) &&
                l.some(function (id) { return Object.hasOwn(TASK_FORM_COMMANDS, id); });
            var objectMain = commandType?.length === 1 && /^cfg:(?:Catalog|Document)Object\./.test(commandType[0] || '');
            var catalogObject = objectMain && /^cfg:CatalogObject\./.test(commandType[0]);
            var processorObject = mainType && mainType.length === 1 && /^cfg:DataProcessorObject\./.test(mainType[0]);
            var mainList = mainAttr && ctx.opts.refName && tableListAttr(ctx, ['1', [mainAttr.id]]);
            var listKind = mainList && (ctx.opts.refName(listProps(mainList.rec).MainTable?.[2]) || '').split('.')[0];
            var scopedAliases = objectMain ? formCommandAliases({ mainType: commandType[0] }, false) :
                listKind && formCommandAliases({ mainType: 'cfg:DynamicList', mainAttr: mainAttr.id, listMainKinds: new Map([[mainAttr.id, listKind]]) }, false);
            var names = l.slice(1).map(function (u) {
                if ((processorObject || listKind === 'InformationRegister' || ctx.opts.platformExport && !objectMain && !listKind) && u === '6c7f55f6-9e97-48f6-8a72-002fa0f64dce' ||
                    processorObject && u === '5b7d1639-fd3d-4279-a1ff-78c4a10bca57') return null;
                var name = (taskCommands && TASK_FORM_COMMANDS[u]) || NAMES.commands[u] || EXTRA_COMMANDS[u] || LEARNED_COMMANDS[u] || TABLE_COMMANDS[u];
                // A data processor's main object has no persistent record commands.
                if (processorObject && ctx.opts.ext === false &&
                    ['Copy', 'Delete', 'SetDeletionMark', 'Write', 'WriteAndClose'].includes(name)) return null;
                if (mainList && name === 'CreateFolder' && !listAllowsCreateFolder(ctx, mainList)) return null;
                if (aliases && aliases[name] && aliases[name].indexOf(u) < 0) return null;
                if (scopedAliases && ['Copy', 'Delete', 'SetDeletionMark'].includes(name) && !scopedAliases[name]?.includes(u)) return null;
                if (objectMain && (u === 'bdefa701-6685-453e-a02a-3683d0cc16d3' || name === 'LoadDynamicListSettings')) return null;
                if (catalogObject && ['Post', 'PostAndClose', 'UndoPosting'].includes(name)) return null;
                if ((parentObject || documentContext) && !documentCommandAvailable(ctx, commandType, u, name, parentObject)) return null;
                return name;
            }).filter(function (name) { return name !== null; });
            if (!names.every(Boolean)) { ctx.note('Form: набор команд ' + l.slice(1).join(',')); return; }
            names.sort();
            if (!names.length) return;
            /* the posting commands of a form whose main list cannot post */
            var mainListId = Object.keys(ctx.attrs).filter(function (id) { return ctx.attrs[id].rec[10] === '1'; })[0];
            if (mainListId !== undefined && tableListAttr(ctx, ['1', [mainListId]]) && listCannotPost(ctx, ctx.attrs[mainListId])) { names = names.filter(function (n) { return n !== 'Post' && n !== 'UndoPosting'; }); if (!names.length) return; }
            if (ctx.notCustomizable) { names = names.filter(function (n) { return n !== 'CustomizeForm'; }); if (!names.length) return; }
            /* in a configuration the export keeps only the commands the form has: without a main attribute of an object, a list or a report
             * only the form's own ones (the only ones in over 2500 such forms of four configurations) */
            /* a borrowed form without the parent has no main attribute to give commands: only the form's own (конфигурация Б: the base of ФормаСпискаДокументов) */
            if ((inBase || adoptedForm) && !withParent && !mainAttr) {
                names = names.filter(function (n) { return PLAIN_FORM_COMMANDS.indexOf(n) >= 0; });
                if (!names.length) return;
            }
            if (ctx.opts.refName && !ctx.opts.ext && !inBase) {
                if (!mainAttr || (mainType && mainType.length && mainType.every(function (t) { return /^(?:xs|v8):/.test(t); }))) names = names.filter(function (n) { return PLAIN_FORM_COMMANDS.indexOf(n) >= 0; });
                /* a main list: the form has the commands of the table that shows it, no more (a closed row set, no multiple choice, no main table) */
                else if (mainType?.[0] === 'cfg:DynamicList') {
                    var mcc = ctx.mainListTable;
                    if (mcc) {
                        var hadHistory = names.indexOf('SearchHistory') >= 0;
                        names = tableCommandsShown(ctx, mcc, names, mcc, true);
                        if (hadHistory && names.indexOf('SearchHistory') < 0) { names.push('SearchHistory'); names.sort(); }
                    } else names = names.filter(function (n) { return PLAIN_FORM_COMMANDS.indexOf(n) >= 0; });
                }
                /* the object of a document that is not posted has no posting commands */
                else if (mainType && mainType.length === 1 && /^cfg:DocumentObject\./.test(mainType[0]) && ctx.opts.tableHasField && !ctx.opts.tableHasField(mainType[0].replace(/^cfg:DocumentObject\./, 'Document.'), 'Posted')) names = names.filter(function (n) { return n !== 'Post' && n !== 'UndoPosting' && n !== 'PostAndClose'; });
                if (!names.length) return;
            }
            /* the commands of a report act on its main attribute: a form of a configuration without one has none of them (1739 and 2048 report forms of two configurations), an external file's form keeps them */
            if (names.indexOf('Generate') >= 0 && !parentObject && !Object.keys(ctx.attrs).some(function (id) { return ctx.attrs[id].rec[10] === '1'; }) && (!ctx.opts.plain || ctx.opts.refName)) {
                names = names.filter(function (n) { return REPORT_FORM_COMMANDS.indexOf(n) < 0; });
                if (!names.length) return;
            }
            /* an adopted form without attributes of its own has no data the object commands could act on: the export leaves them out.
             * With the parent a document form's posting commands stay */
            var inheritedList = adoptedForm && !inBase && parentTypes && parentTypes.length === 1 && parentTypes[0] === 'cfg:DynamicList';
            /* the parent's constants set writes too (ЦА_Взаимодействие: ПанельАдминистрированияБСП.СинхронизацияДанных keeps Write, WriteAndClose) */
            var parentConstants = parentTypes && parentTypes.length === 1 && parentTypes[0] === 'cfg:ConstantsSet';
            var withoutAttributes = (adoptedForm && !inBase || inBase && withParent) && !parentObject && !parentConstants &&
                !(Array.isArray(ctx.tree[3]) && +ctx.tree[3][1] > 0) && !(withParent && l.indexOf(POST_COMMAND) > 0);
            if (inheritedList || withoutAttributes) {
                var tableOnes = Object.keys(TABLE_COMMANDS).map(function (u) { return TABLE_COMMANDS[u]; });
                names = names.filter(function (n) { return FORM_OBJECT_COMMANDS.indexOf(n) < 0 && tableOnes.indexOf(n) < 0; });
                if (!names.length) return;
            }
            if (inBase && !withParent && !ownFormCommandSet && mainAttr) return;
            if (!inBase) ownFormCommandSet = true;
            w.open('CommandSet');
            names.forEach(function (n) { w.leaf('ExcludedCommand', n); });
            w.close('CommandSet');
        }
    };
    if (ctx.opts.v85 && k.c[0] === '59') done.ShowTitle = function () {
        if (k.c[57] === '0' || k.c[57] === '1') w.leaf('ShowTitle', k.c[57] === '1' ? 'true' : 'false');
    };
    // Cell 53 is the shown bar of 8.5 (0 no, 1 yes, 2 not set), the platform takes the place of the bar from cell 17 only with 1.
    if (ctx.opts.v85 && k.c[0] === '59' && /^[012]$/.test(k.c[53])) {
        done.ShowCommandBar = function () { if (k.c[53] !== '2') w.leaf('ShowCommandBar', k.c[53] === '1' ? 'true' : 'false'); };
        done.CommandBarLocation = function () { if (k.c[53] !== '2') w.leaf('CommandBarLocation', k.c[53] === '0' ? 'None' : k.c[17] === '3' ? 'Bottom' : 'Top'); };
    }
    emitProps(ctx, w, 'Form', c, done, formProps);
    if (ctx.rowActionPanels) {
        (ctx.unresolvedListGroups || []).forEach(function (ref) {
            var name = ctx.rowActionPanels.get(ref.id);
            if (name) w.lines[ref.line] = w.lines[ref.line].replace(ref.id + ':' + FORM_SOURCE_UUID, function () { return esc(name); });
        });
        if (ctx.opts.onRowActionPanels) ctx.opts.onRowActionPanels(ctx.rowActionPanels);
    }
    return ctx;
}

/* an element a stored blob declares in the core's namespace by default (<Type xmlns="…/data/core"> of a field of a list's query) is
 * written under the form's v8: prefix, with what is inside it (Бух3: 23 forms, UNF85: 13; no form of the exports keeps the declaration) */
var CORE_NS = ' xmlns="http://v8.1c.ru/8.1/data/core"';
function corePrefixed(lines) {
    var close = null;
    return lines.map(function (l) {
        var opened = !close && l.indexOf(CORE_NS) >= 0 && /^(\t*)<([A-Za-z][A-Za-z0-9]*)[ >\/]/.exec(l);
        if (!opened && !close) return l;
        if (opened) {
            l = l.replace(CORE_NS, '');
            /* the element ends on its line: alone, or with its text */
            if (!/\/>\s*$/.test(l) && l.indexOf('</' + opened[2] + '>') < 0) close = opened[1] + '</' + opened[2] + '>';
        }
        var x = l.replace(/<(\/?)([A-Za-z][A-Za-z0-9]*)(?=[ >\/])/g, '<$1v8:$2');
        if (!opened && l === close) close = null;
        return x;
    });
}
function mainAttributeRecord(tree) {
    var attributes = tree[3];
    return Array.isArray(attributes) && attributes.slice(2, 2 + +attributes[1]).find(function (r) {
        return Array.isArray(r) && r[10] === '1';
    });
}
// Compact parent context: the main attribute and the table bindings.
function mainAttributeTypes(tree, opts) {
    var main = mainAttributeRecord(tree);
    return main && patternTypeNames({ opts: opts || {} }, main[5]) || [];
}
function mainAttributeName(tree) {
    var main = mainAttributeRecord(tree);
    return main && isStr(main[3]) ? main[3].s : null;
}
function tableDataSources(tree) {
    var sources = {};
    (function walk(a) {
        if (!Array.isArray(a)) return;
        for (var i = 0; i < a.length; i++) {
            var rec = a[i];
            if (i > 0 && typeof a[i - 1] === 'string' && UUID.test(a[i - 1]) && isRec(rec) && rec.length > 6) {
                var c = canon(rec).c;
                if (tagOf(a[i - 1], c) === 'Table') {
                    var data = c[11];
                    sources[String(rec[1][0])] = { name: nameOf(c), hasData: Array.isArray(data) && /^\d+$/.test(data[0]) && +data[0] > 0 };
                }
            }
            walk(rec);
        }
    })(tree[1]);
    return sources;
}
/* The records of 8.2.13 and earlier are beginnings of the next versions' records: the same cells in the same places without the last ones
 * (ibcmd 8.3.27, 1500 records). They are completed with the cells' usual values (an early button or decoration is not skipped on input: 286 of 286) and go on as the first version the rules know:
 * class → version → [version of the result, cells of the old record, the missing cells]. */
var EMPTY_PATTERN = [{ s: 'Pattern' }];
var SHORT_RECORDS = {
    '77ffcc29': {
        27: ['30', 43, [EMPTY_PATTERN, EMPTY_PATTERN, { s: '' }, { s: '' }, ['0'], '0']],
        /* the block of an input field in it has 43 cells */
        28: ['30', 47, [['0'], '0'], { at: 39, version: '25', length: 43 }],
        /* the first builds of 8.5 (PayDesk 1.1.4: 1200 fields, 109 tables and 251 forms beside the current ones of the same file) */
        /* the appended cells say how a cell's hyperlink shows: one set in such a form is always shown */
        47: ['48', 69, function (cells) { return cells[22] === '1' ? ['1', '1'] : ['0', '0']; }]
    },
    '143c00f7': {
        37: ['42', 64, [EMPTY_PATTERN, { s: '' }, { s: '' }, '0', '2']],
        38: ['42', 67, ['0', '2']],
        40: ['42', 68, ['2']],
        70: ['73', 112, ['0', '0', '0', '0', '0']]
    },
    'a9f3b1ac': {
        17: ['19', 27, [EMPTY_PATTERN, { s: '' }, '0']],
        18: ['19', 29, ['0']]
    },
    '3d3cb80c': { 4: ['5', 21, ['0']] }
};
/* a form of the first builds of 8.5 is the current one without its last cells */
function completeForm(tree) {
    var form = Array.isArray(tree) && tree[1], out = tree;
    if (Array.isArray(form) && form[0] === '55' && canonForm(form).c.length === 55) {
        out = tree.slice();
        // The title of such a form is hidden by cell 40 alone, the commands of the mobile bar are in a list of the form's version.
        out[1] = form.map(function (cell) { return Array.isArray(cell) && cell[0] === '55' && /^\d+$/.test(cell[1]) && cell.length === 2 + 2 * cell[1] ? ['59'].concat(cell.slice(1)) : cell; })
            .concat(['0', '0', canonForm(form).c[40] === '0' ? '0' : '2', '0']);
        out[1][0] = '59';
    }
    if (Array.isArray(tree) && Array.isArray(tree[9])) {
        var base = completeForm(tree[9]);
        if (base !== tree[9]) { if (out === tree) out = tree.slice(); out[9] = base; }
    }
    return out;
}
/* a copy of the tree with the short records completed; the tree itself when it has none */
function completeRecords(node) {
    if (!Array.isArray(node)) return node;
    var out = null;
    for (var i = 0; i < node.length; i++) {
        var old = node[i], now = completeRecords(old);
        if (i > 0 && isRec(now) && classOf(node[i - 1]) !== undefined) {
            var short = SHORT_RECORDS[node[i - 1].slice(0, 8)]?.[now[0]];
            var cells = short && canonOf(now).c, inner = short && short[3], block = inner && cells[inner.at];
            var known = !inner || !Array.isArray(block) || block[0] !== inner.version || block.length === inner.length;
            if (short && known && cells.length === short[1]) {
                now = now.concat(typeof short[2] === 'function' ? short[2](cells) : short[2]);
                now[0] = short[0];
            }
        }
        if (now !== old) (out = out || node.slice())[i] = now;
    }
    return out || node;
}
function formXml(tree, opts) {
    var outer = CANON;
    CANON = new WeakMap();
    try { return formXmlOf(completeForm(completeRecords(tree)), opts); } finally { CANON = outer; }
}
function formXmlOf(tree, opts) {
    plainForm = !!(opts && opts.plain);
    withParent = !!(opts && opts.withParent);
    ownFormCommandSet = false;
    var w = new W();
    /* The 8.5 XML formats share the palette namespace. */
    var version = opts && opts.version || (opts && opts.v85 ? '2.21' : '2.20');
    w.lines.push('<Form ' + (opts && opts.v85 ? FORM_NS.replace(' xmlns:style=', ' xmlns:pal="http://v8.1c.ru/8.1/data/ui/colors/palette" xmlns:style=').replace('version="2.20"', 'version="' + version + '"') : FORM_NS).split(opts && opts.noDcssch ? ' xmlns:dcssch="http://v8.1c.ru/8.1/data-composition-system/schema"' : '#none#\u0000').join('') + '>');
    w.d = 1;
    var ctx = formBody(tree, opts, w, false);
    /* an adopted form ends with its base form: the same content as it was before the adoption */
    if (adoptedForm && Array.isArray(tree[9]) && Array.isArray(tree[9][1])) {
        w.open('BaseForm', ' version="' + version + '"');
        var was = adoptedForm;
        adoptedForm = false;
        inBaseForm = true;
        var bctx = formBody(tree[9], opts, w, true);
        adoptedForm = was;
        inBaseForm = false;
        bctx.notes.forEach(function (n) { ctx.note('BaseForm: ' + n); });
        w.close('BaseForm');
    }
    w.d = 0;
    w.lines.push('</Form>');
    return { text: '﻿<?xml version="1.0" encoding="UTF-8"?>\r\n' + corePrefixed(w.lines).join('\r\n'), notes: ctx.notes, files: ctx.files };
}

/* Standard pictures: the id the record keeps → the name the export writes (as met in exports). */
var LEARNED_PICTURES;
var STD_PICTURE_UUID = {
    '6cbf8f9a-3d2f-427b-bfce-5e2bc7a8589d': 'DeleteListItemDirectly',
    'da0c4924-973c-4ef0-9dcf-f1fc3307e5e2': 'ChangeListItem',
    'a064544f-6037-48ca-b19f-8ad63e43af23': 'ShowData',
    '3d4ad3b1-17de-4cf1-a2e4-0c2c83a5b5c2': 'ListViewModeHierarchicalList',
    '91022b99-b610-48ad-954e-a297848081ce': 'SortListAsc',
    '1fa32fdb-a180-418f-a6eb-db7516b7a30b': 'SortListDesc',
    'e6fc55a0-3d58-4b15-bdd3-717453929598': 'WriteAndClose',
    '977e831a-0e73-4d60-af51-091a6fa8612e': 'CreateListItem',
    'f6532868-30b9-44ab-803c-78f0f0b06b02': 'CloneObject',
    'a7707ed1-39b0-418f-974d-4d500d27a9c6': 'RestoreValues',
    '9e808d29-787b-4825-863a-13c6844ce91d': 'CancelSearch',
    '08a45a70-c221-4339-b3b1-9f11cb22147d': 'Delete',
    '97b2cc97-d5c6-45fb-9824-9d6d73db21fe': 'Change',
    'fc4f29e0-d168-4fe0-8e64-e982fabf2595': 'Refresh',
    '0ce78048-0196-4f80-a781-9829cdb7f43e': 'GenerateReport',
    '27ee3053-952c-49e5-8261-9215098e0e9c': 'CollapseAll',
    'fb7e9fb5-110b-41cb-adc6-753969ae1c81': 'ExpandAll',
    '2ef82795-06fe-4365-bd0c-44b486264620': 'FilterCriterion',
    'b5a0aaba-3a83-4a71-b6f9-24aae1574681': 'SaveReportSettings',
    '283ecabd-aaed-41d1-ad46-6cca91c29120': 'LoadReportSettings',
    'f62488ee-f90c-47f7-929d-f42ec11a1e63': 'WriteChanges',
    '894cf65b-4109-4533-a1d7-c87b1fcc80a3': 'Write',
    '8ca4ea33-603d-4992-8a41-c7924b5bd40b': 'UndoPosting',
    'be23a908-fe1b-44df-be94-d0f6e8353abe': 'SendMessage',
    '4d2570b5-205f-413c-b4cc-b2097f61684f': 'CreateInitialImage',
    '60643198-e4b2-4c39-9de1-53cca3fff382': 'DeleteDirectly',
    '9c96aa25-d656-4b3d-ab3e-81d9718da238': 'ShowInList',
    '818ab7d0-4654-4542-bd5e-fd9d1352b5a1': 'SaveFile',
    'aa96f4bb-cf28-4dad-bc42-5ed53de95c0c': 'SpreadsheetDeletePageBreak',
    '1f046bc2-d6c5-46a3-a459-b2c0508f86fb': 'QueryWizard',
    '7a9cd2fd-6372-4342-9a9e-3ebbd754fd83': 'AppearanceCheckBox',
    'b2202798-23e0-4165-9982-24878f432488': 'AppearanceCross',
    '8f29e0e2-d5e6-41e8-a34d-9a0288156322': 'Reread',
    '1377931c-5744-4948-bade-cb35117b5f63': 'Close',
    '835db646-1531-494b-b7c1-3239b0080bcb': 'Parameters',
    '6b909f65-95a4-4697-8ca0-c8f331227b9a': 'SettingsStorage',
    '6ecee038-9722-4d80-bb91-7ee7046ec4c7': 'Help',
    '1cd7b762-ec6a-4e92-ac9a-1832be228ec3': 'Stop',
    '448d6f55-d885-496c-870d-d1bd78374745': 'CloneListItem',
'021c20a0-071b-4a60-8e44-12487adde0c8': 'EditInDialog',
    '23f940bf-7381-4c2b-85a1-e541ed428042': 'SaveValues',
    '2846af8d-af84-47e3-82b9-01b01f960426': 'SpreadsheetReadOnly',
    '31b93f03-0ba2-4631-a171-0d3a3d2ecc48': 'ListSettings',
    '46598f81-5f95-4485-9b33-bfe4fd1276d0': 'SpreadsheetShowHeaders',
    '5ff5bf50-1f3c-46b6-b4ef-a4973dd610aa': 'DataCompositionConditionalAppearanceDisabled',
    '77180b5e-8faa-4712-a788-e9f8903e3419': 'DataCompositionNewGroup',
    '785362cb-3756-48ed-87d2-292ded17054a': 'OpenFile',
    '7c75b1df-1fdc-471f-aae6-6b7870318cd4': 'SpreadsheetDeleteComment',
    '8ac19694-383a-457a-b050-0a3ee937f5f3': 'DataCompositionNewNestedScheme',
    '942e0303-a3ec-4fe8-887c-5aea8516d424': 'ReportSettings',
    'a594c8a1-7218-420a-860f-7b493c5e65c4': 'Sort',
    'c2e2d966-5b7f-4699-903b-28a6f50d5471': 'OutputList',
    'caf2e58b-ca3d-4b63-82c9-f21f1c9bc9eb': 'Setting',
    'd90a7482-9a1d-4d3d-ae96-6db440214d96': 'DataCompositionFilter',
    'ed0bec43-4633-416c-8c08-0384ca444e32': 'EndEdit',
    'efda7350-6cd7-4416-b188-f5ca9baf66c2': 'DataCompositionOrder',
    'f695666a-bad9-49f6-ab7c-5198d7ea4739': 'CustomExpression',
    'f874b0cc-db1d-4577-8c77-d4ba206eb05d': 'Forward',
    'fc34a694-e99b-4d1c-a526-63f5571bdb09': 'Form',
    'fe740df0-d828-4241-a12f-7414e12302e8': 'QueryWizardTableParameters'
};
var STD_PICTURE_NUM = { '-1': 'InputFieldSelect', '-2': 'InputFieldClear', '-3': 'MoveUp', '-4': 'MoveDown', '-5': 'InputFieldCalendar', '-6': 'InputFieldCalculator', '-7': 'InputFieldOpen', '-8': 'MoveLeft', '-9': 'MoveRight', '-10': 'CheckAll', '-11': 'UncheckAll', '-13': 'Print', '-14': 'InputFieldChooseType', '-100': 'Select', '-200': 'Clear', '-700': 'Magnifier' };

/* ---- pictures ----
 * A picture value is {4, kind, ref, "", -1, -1, loadTransparent, data, ""}:
 * kind 0 none; 1 a standard (or common) picture, ref {-n} or {0, uuid};
 * 3 embedded, data {{#base64}}. The export names the first as <xr:Ref>, writes
 * the second to a file next to the form and names it as <xr:Abs>. */
Object.keys(LEARNED_PICTURES = {"85998f14-805b-4e2b-ba19-9d79b0464042":"AppearanceCheckIcon","73af51dd-6cda-48be-a093-5a7161c60c77":"FilterAndSort","984b0a3e-daa2-4a9e-b75c-1f230a6e592a":"DataCompositionConditionalAppearance","6cb69e7f-fe19-4f64-bfb5-1a4fad6c2ef9":"Replace","003024ed-fa25-42ac-9f53-f5014e383801":"ExecuteTask","9ef73565-2250-4a35-9fb3-470bd19ca9ca":"AppearanceCrossIcon","723765ab-0b92-4745-a621-1ba0f77c92c9":"EventLog","8bdf1079-8fad-4d21-ad7f-4b2e4ecdce3d":"DialogInformation","c1a61df2-f280-49d0-a8b3-7e5fc6f56ff7":"AppearanceCircleRed","affb1617-24bc-4170-9c84-0902cc3ef206":"DataCompositionSettingsWizard","a6cbfd77-fcf0-40f4-a8de-ee0d3e580fe6":"DataProcessor","71cbcb5c-f3f0-4ffd-a4d0-19b802b5ed6b":"AppearanceCircleGreen","2a0c2238-cb59-4473-ada6-352b60f3c0a9":"AddListItem","5289d9a4-b012-4d54-9bce-50473fe29b57":"DialogExclamation","c7cdd3c0-3879-436a-b145-5e2615e9b3e1":"FindInList","c283cd1c-3187-451d-8ef2-7df55daeef06":"History","549a2c45-4fce-493f-94ee-9a3a4f426551":"ListViewMode","e51185a4-d915-45b8-b201-1c46cc2d8104":"DocumentJournal","0abdab67-5c90-4296-8168-239d22024d11":"PrintImmediately","37cf7cc0-abad-4385-b597-6fd2d8dc085a":"Task","ef27ae9e-7040-4374-b93c-0d276de2ea23":"DialogQuestion","8d7e5026-9c1c-4542-bec0-2b729c84e139":"AppearanceCircleYellow","f6e88116-03d8-4400-9d88-791895d7031a":"Attach","069b8324-7c51-4c73-a6a8-c06d4fc383b5":"Catalog","479470e0-ea0f-4266-8549-e2b1e8c06534":"ClearFilter","b4c7ab2c-bcda-4468-a28f-5fee93838c4e":"Properties","6e3687cf-a8d1-446a-833a-bfaf38516353":"SwitchActivity","c757209d-a87f-4410-b1a3-76000178f1f0":"ListViewModeList","a075c3ef-bc4e-4c96-bdad-2245ec09c28e":"DataCompositionDataParameters","2c732bfa-f734-48bc-a18b-7554db8a3888":"DataCompositionSelection","b68eb29c-2372-46e1-b84e-13843899ccf6":"DataCompositionUserFields","584b470d-ba34-4b25-9620-8de4066ffeaa":"Previous","9fecbaff-2a05-4da6-9ef1-807e754b928d":"BusinessProcessStart","6c2759b1-2b63-4fa5-8d13-75786c7e1e89":"DataCompositionNewTable","6ff3ddbd-56e3-4ddf-a5bf-048c1e2dfb2f":"User","fa67cb81-8d56-4534-90bd-b62fb0dbf5f0":"GanttChart","f3b8f300-5a54-4eea-8136-5798413a479c":"CalculationRegister","3c904ff7-1195-4a7c-9a38-7b1f6ca49cce":"Back","9cf611dc-2370-4357-910d-a2b49c7a1ec6":"Next","167a160b-fa48-4337-87ab-7e0fe95c4b5a":"DeleteListItem","196622f7-0941-435b-992b-722f3082adf4":"Debit","55bc1099-a7df-4d0a-b332-a45f0473b368":"Credit","03665ff1-3a05-41d1-96d3-04bda2d8ede3":"SpreadsheetInsertComment","2a7e58e2-a6c5-4387-a459-5249c441947a":"GroupConversation","509c4a7f-6406-4388-bb8c-bc81fb5131aa":"BusinessProcess","83db1f8a-41bd-4016-bdb2-a28e3a8d6dcc":"DialogStop","0c1f7756-6143-4903-a94c-8f22c85e44de":"Attribute","544fdbe8-5956-4512-bc62-93b4c022d291":"ExchangePlan","ee7c4a5b-2d9b-4087-ae3e-947792085f09":"DataCompositionOutputParameters","c78c9f3d-e92c-4f38-bb72-d8bd7fa5dbe3":"Dimension","a43fcd1b-ad8d-4318-9d55-fd1ba086e65b":"RotateCounterclockwise","c7f70aa3-b944-4efe-97e3-0fa3bda3cd88":"RotateClockwise","b1406535-6cc2-4410-95ea-753556e8460f":"FilterByCurrentValue","892196a9-c94f-4e50-8224-3c0cea4ea6b8":"GoBack","0bac63da-5b4e-48af-b593-7c5d29663e83":"FilterByType","4fddea39-5129-4b4c-83fe-4e443cd61940":"EventLogByUser","7168f070-087c-448e-ae3a-6740f424076a":"ChooseFromList","38bbcebe-e456-461b-8457-07c9a72344a3":"FindInTree","6511326b-20c3-4bf8-8503-c2c2c9072c6c":"CustomizeForm","4bf588d5-b8d8-47fd-8f41-eb9b668981ce":"SetListItemDeletionMark","732f9dd3-5baf-47ff-af7b-edfe16dac2a1":"DataCompositionNewChart","2954e819-f3fc-40de-9769-292efce9a355":"ExternalDataSourceFunction","31bf709f-3b50-4137-9b51-ebc7fb802a7c":"GotoExternalURL","3bdc16c8-6a96-4467-9442-a8e4804b3fa2":"SyncContents","83c8f18d-8701-41f3-bef4-53f88adbb868":"ReadChanges","ccb3d8f7-6da2-4c65-aba6-17b2ffbba78c":"ChartOfAccounts","7562cef7-0e57-4f63-a754-b61128a4f3ae":"GoForward","d6eefec0-792a-4720-8933-e2a57f9e312c":"Resource","05612131-3e11-49c0-9592-07e6d9318ef7":"FindNext","e3b38083-0191-4a10-8f5b-51571f2419b4":"FindPrevious","92e24ce1-3917-4ee4-bbde-adce48b6c96b":"AppearanceUpInclineArrowGray","20b82e97-5fcc-4c68-8e0d-d01060847520":"AppearanceRightArrowGray","a30ab2ef-6076-457d-9293-44edc7c6767e":"AppearanceDownInclineArrowGray","ba592483-bc90-4e26-ba4d-2126359c6529":"AppearanceBoxesFilled","3689585c-a3e2-45d0-a302-caeb31b78835":"AppearanceStarFilled","251aaa98-0127-44c3-a163-6f5ab4367ee2":"DataCompositionStandardSettings","879ca050-8650-4135-b799-f3ef9e00a65a":"AppearanceBoxesEmpty","f164fa2a-0a20-48df-9816-e2d6cbe0aee9":"AppearanceBoxesTwoFilled","97f87955-b88a-4225-a0d8-03af981ecd86":"ShowPassword","1a4342a5-fa06-4556-8a85-e8738fc25821":"GetURL","fc6a06a8-1308-4385-b1b2-9d302d2054ed":"SearchControl","fada8a16-8b14-4151-87a9-775099f37832":"Calculator","da9ac044-0ff7-4bcf-a441-3187bd1d951f":"ListViewModeTree","501b8c1d-8062-408e-bde8-b6549324713e":"AppearanceExclamationMark","1001ae3e-9289-4303-9699-3c0c17e20e61":"AddToFavorites","35bc8caa-f7ce-4158-87da-d9bf785afa39":"DataSearch","85cc7dd0-44fc-41aa-967f-f52f202ee2e6":"GoToBegin","87d032df-0956-47e9-bead-4e15330f1983":"AppearanceUpArrowGreen","2721abfb-fbff-4a3a-98ac-b7c9eb29cd85":"AppearanceCircleEmpty","47f01799-7968-4f44-9acc-fe1bdde8beb2":"ActiveUsers","928075d1-b90b-416c-b0b2-c3104cf084aa":"Notifications","702a9e16-0bb6-4efb-af11-10faf1e6ee87":"SpreadsheetShowGroups","14b24498-e49c-4713-be64-75101d0abfb9":"GoToEnd","eb47324b-85f9-4172-9315-bba8015d9970":"NewWindow","e93f538e-dfaf-4a91-a9b6-c053555bcf60":"Constant","75a40cc4-c719-4c3f-91ea-fc5787bc34ca":"UserWithAuthentication","d66b6f73-53b8-49b9-8efc-33c54aa06e3f":"Notify","cb34c423-3d6a-4202-a809-3b3f45fb14ab":"LevelUp","b0dd988f-2d9f-4364-b1f4-a4d5f45ffb78":"AppearanceFlagRed","c38cc4cf-111d-4bc8-8dcb-4464e2ddfb25":"Favorites","6206a729-16e5-4e32-b53c-122de4e30c8d":"ScheduledJobs","4bf9fbb5-53c5-4b09-bab2-d69bbfab945b":"Dendrogram","e96de06b-fa83-48cf-b033-190a249855c9":"GraphicalSchema","4781692b-60eb-47e4-acfb-2caf0f49e977":"Char","a9152be7-62cf-4523-be34-a23f018f497e":"GeographicalSchema","d35bd799-1cc3-44d1-8ae3-09755a09d44b":"DataCompositionFilterDisabled","78da2c47-172f-4d57-ab52-a06e40548136":"Message","093dd4ed-e03c-4fc6-a95a-01f51379cccf":"ActivateTask","788667db-61c9-45f3-9c4f-5f660ecdf3e1":"AppearanceCircleFilled","f3c1376a-d2ee-46c4-9e44-aa2f7dae31c4":"Chart","26518e18-e364-475a-8026-e41134658b2a":"SpreadsheetInsertPageBreak"}).forEach(function (k) { if (!STD_PICTURE_UUID[k]) STD_PICTURE_UUID[k] = LEARNED_PICTURES[k]; });
function isPicture(a) {
    return Array.isArray(a) && (a[0] === '4' && a.length >= 9 ||
        a[0] === '3' && (a.length === 8 || a.length === 9 && a[1] === '3' && a[8] === '0')) &&
        /^-?[0-9]+$/.test(a[4]) && /^-?[0-9]+$/.test(a[5]) && typeof a[1] === 'string' && Array.isArray(a[2]);
}
function pictureExt(bytes) {
    var b = bytes, h = function (i) { return b[i]; };
    if (h(0) === 0x89 && h(1) === 0x50 && h(2) === 0x4e && h(3) === 0x47) return 'png';
    if (h(0) === 0x47 && h(1) === 0x49 && h(2) === 0x46) return 'gif';
    if (h(0) === 0xff && h(1) === 0xd8) return 'jpg';
    if (h(0) === 0x42 && h(1) === 0x4d) return 'bmp';
    if (h(0) === 0 && h(1) === 0 && h(2) === 1 && h(3) === 0) return 'ico';
    if (h(0) === 0x50 && h(1) === 0x4b) return 'zip';
    if (h(0) === 0x49 && h(1) === 0x49 && h(2) === 0x2a && h(3) === 0 || h(0) === 0x4d && h(1) === 0x4d && h(2) === 0 && h(3) === 0x2a) return 'tif';
    var head = '';
    for (var i = 0; i < Math.min(b.length, 200); i++) head += String.fromCharCode(b[i]);
    if (/<svg/.test(head) || (/<\?xml/.test(head) && /svg/.test(head))) return 'svg';
    return 'png';
}
/* → null (nothing to write) or { ref } or { file: {name, data}, abs } and `transparent` */
/* standard pictures by their ids in 8.5 (learned from exports) */
var STD_PICTURE_UUID_85 = {"18bca3d7-a7a5-41df-a180-4dff9c217f43":"QueryWizardCreateNestedQuery","fad46a2b-2e56-47cc-b90c-3c2d4b061937":"ExternalDataSourceCube","97c5a6d5-47ed-43f9-8c8c-10e9903c23d2":"Calendar","1970a480-9b38-405e-9d9e-8209f3fad5f1":"ScheduledJob","a722bc14-4edb-4eed-84b9-5d9b2b443e04":"CollaborationSystemUser","18492a87-2fe4-44af-b218-304897fed020":"MarkToDelete","5182f57f-e834-4d11-9c9f-4aedc002b6e9":"FixTable","4b54770b-d069-4c0e-9b17-5cc2a01134d9":"Information","db817ee1-fd28-4e7f-bb4a-53686b2b153c":"Report","b39aa431-a32f-4447-984a-45606474c82d":"AppearanceExclamationMarkIcon","8729a534-9f88-47b0-8d6b-ec213689580d":"FilterHistory","58174855-39be-462e-8723-cb2d95182146":"SetDateInterval","70f51581-87b6-41cb-a21b-c9dcdcc7fa93":"AccumulationRegister","5b87ad1b-d8cc-43c1-b5c4-dc43613c518c":"InformationRegister","ed067d76-b144-4d00-bb36-d1833dd1350c":"DebitCredit","ffab30f1-da11-44b5-b34c-24da22badcf4":"Find","894afc03-9904-465d-b671-f555ffb9b21c":"Document","7df3febb-2640-41b7-ad8b-7a23b7ad4aec":"QueryWizardCreateTempTableDropQuery","64837726-d2a2-4682-a788-737423e80013":"Picture","ad8cb448-a6bb-43b4-886a-7d6a8367eef2":"DataCompositionGroupFields","4ab0e87f-7d9b-4aa8-ac4b-680a78522da8":"CreateFolder","dcd23a32-5c7c-43f2-9021-80d98128556f":"CheckSyntax","01ec9d9a-7497-4d88-b93f-066c633a4866":"InputOnBasis","b7c81c62-d6ad-4eae-9cea-0e203182db67":"FormHelp","52b637e5-f95f-4c70-9a72-2a4b5a9df449":"NestedTable","2f130057-bb2a-4e22-bba5-e108fac26940":"ChooseValue","55ef0776-5ee4-4daf-9a9b-70d63643ab8d":"SetTime","20ebc47b-f4d9-439c-acd3-fdc624fbac2a":"Post","37e91e77-93ce-4c3b-8d30-a9d8cfd3d3b0":"MoveItem","f04794cb-c198-4172-86c3-649386013c85":"CustomizeList"};
Object.keys(STD_PICTURE_UUID_85).forEach(function (k) { if (!STD_PICTURE_UUID[k]) STD_PICTURE_UUID[k] = STD_PICTURE_UUID_85[k]; });
/* the rest of the platform picture library (БиблиотекаКартинок of 8.3.27; ids from scratch command pictures imported and saved by ibcmd, artifacts/own-cf/stdpic.mjs; 8.5 the same) */
var STD_PICTURE_UUID_PLATFORM = {"a24cff7f-a1a5-4403-af82-a7b31852cde9":"BusinessProcessObject","80837aab-ad67-4811-9d83-88344439c721":"CalculationType","3a32aa35-c679-4c5b-91bd-72ae038e5bb4":"ExternalDataSource","32b63e58-c1fa-4f59-b874-bf4a077f816e":"ExternalDataSourceCubeDimensionTable","5b612c21-e223-4997-9e61-86f7a67ec945":"ExternalDataSourceTable","66c18df5-d7a6-465e-92b5-bcc6c1032504":"CollaborationSystemExternalUser","a0b879df-db58-4cba-b76e-9bbc4391f3d9":"DataCompositionSelectionDisabled","-100":"Select","38a5a658-ec2b-4ddf-8088-c6d2169d3181":"ChooseTopLevel","-1400":"ChooseType","2209b937-6f41-4153-b1ac-ef7e170ad3a7":"DocumentObject","b9e2dae2-b205-4442-aee5-802cd82f5199":"TaskObject","-12":"GrayedAll","a119150f-6c0c-4a94-97b0-5f08d7ebd6f5":"HierarchicalView","b9cb1339-815d-4e11-84d3-aebfa5a58459":"Zoom","e8a49985-fef7-45a9-b6bb-ddd2b9028172":"DataHistory","d08abfb8-44b6-4b0f-bad2-e235c6a718c3":"MessageHistory","dfcd2d21-24ea-4b27-ab9a-6bf754577536":"FunctionMenuCommand","c5501b77-0070-46e3-8ebd-f04a61eb9a73":"QueryWizardNestedQuery","64ca52ee-f1a3-468f-8055-311935077515":"QueryWizardTempTable","49369551-39dc-4adb-8795-5ab619c6c2bd":"QueryWizardTempTablesGroup","a9481ba4-dc85-4112-9c50-f9f340a61298":"QueryWizardReplaceTable","6b322d7c-3fa2-437d-b311-fd70c4c7ed46":"QueryWizardTempTableDescription","270de5f0-f2df-4845-9fde-30b1ec486217":"QueryWizardShowChangesTables","7604cff7-5cc6-4f88-8d16-504f01b92a3c":"QueryWizardCreateTempTableDescription","-700":"Magnifier","4eb938cb-7d69-4f3d-ac17-1f20f1212d49":"FindByNumber","e7f605f9-53d4-4e07-b56a-4715dc3a3e50":"StartVideoconference","a55455d6-be06-4da3-9a4f-62fbefd1aded":"DontDisturb","517ed1af-55eb-42da-a1d4-a9960ef7c1f3":"DontNotify","9c7f3c8c-a4b4-4a0a-84c8-d60d9feeca16":"NewConversation","6a248caf-0a7b-46ad-a595-74890ea202f7":"Conversations","3bf7bd14-2232-4f53-b3b3-59a8c683f9b0":"OpenFromStandaloneServer","b4ea245b-70ce-4777-a321-c7eb09839643":"OpenFromMainServer","e0ad5543-df7f-423c-8f59-8caf200cca0a":"AppearanceDashYellow","26abd244-8dd5-417e-aed0-247a573394ca":"AppearanceStarHalfFilled","f8d11b3a-a72b-4ee3-ad44-d401472e4b7c":"AppearanceStarEmpty","7026a8e6-f973-4fab-88f3-1047734d787f":"AppearanceBoxesOneFilled","8c18ce73-0840-4f64-b76c-89d2356b1a41":"AppearanceBoxesThreeFilled","dc9b46a9-905b-4baa-9e53-4d824e291a5b":"AppearanceCircleTwoFourthFilled","fc058833-e57f-4f93-ba7a-803992a65c3e":"AppearanceCircleOneFourthFilled","08a03482-420e-4faa-af9d-e0138c53bfff":"AppearanceCircleThreeFourthFilled","cf10e497-9779-44a7-82d8-811b88193215":"AppearanceCircleBlack","a5d108f7-17d6-42dc-a789-45d71fb50ecd":"AppearanceUpArrowGray","0880808c-5146-42b2-87a3-e5a9693ad256":"AppearanceDownArrowRed","e3b29b1d-4694-4f56-8d55-922f83afed7a":"AppearanceDownArrowGray","697e00c5-4a1d-4367-90e8-ddb734069ad5":"AppearanceRightArrowYellow","09547c21-3f15-4a6d-ba87-e5f289dc1a6d":"AppearanceUpInclineArrowYellow","0a688f53-2f13-4833-b340-c604cb1d3eb1":"AppearanceUpInclineArrowGreen","ce1c3d6b-7825-4cac-a58c-58bac18cefc9":"AppearanceDownInclineArrowYellow","80a31eac-8df6-49c0-ba84-b53c4631d09f":"AppearanceDownInclineArrowRed","8da615a0-65a5-4511-a8d4-00dc156478fb":"AppearanceUpTriangleGreen","7a2a6f5c-7677-45e1-a2d3-ce2444d99a63":"AppearanceDownTriangleRed","16e4a14a-f38b-453d-908a-41fb9479c3f6":"AppearanceFlagYellow","bbd37b6b-2742-48f3-9efa-d7c245f125b0":"AppearanceFlagGreen","-200":"Clear","1522a72e-11d1-41e3-ba0e-e0780c4ba543":"DataCompositionOutputParametersDisabled","c8a269ff-5b6d-4f42-9fa6-369d7b492aa7":"Rename","3b2a508b-f36e-4e0b-9dc0-70b2b56276a9":"GotoURL","-3":"MoveUp","-8":"MoveLeft","-4":"MoveDown","-9":"MoveRight","80d1a756-13a8-4281-86cc-eaaf84da4cf9":"Enum","-13":"Print","b58ea40e-819b-4d07-bd9f-5fbf42e01f55":"ChartOfCalculationTypes","64400154-ca4c-4a05-8028-83434fda5bef":"ChartOfCalculationTypesObject","2bfafd1e-6d07-4609-8010-6c1c605cefd2":"ChartOfCharacteristicTypes","45921467-71f2-4176-97e8-7df1d31d9e87":"ChartOfCharacteristicTypesObject","743cc773-12e6-4ee6-9c57-5f5800bac427":"ExchangePlanObject","6d4277ee-b29b-4790-8c3c-c4f868311c96":"ChartOfAccountsObject","-1":"InputFieldSelect","-14":"InputFieldChooseType","-5":"InputFieldCalendar","-6":"InputFieldCalculator","-7":"InputFieldOpen","-2":"InputFieldClear","f16ab927-3ac6-4cdd-bcf1-d8acf005a255":"UserWithoutNecessaryProperties","05b8ccd1-f644-4e2e-87de-9683410c7038":"CollaborationSystemIntegrationUser","afbaed82-4b8e-4970-8ac6-97a3bff796d3":"DataCompositionGroupFieldsDisabled","c8923bc1-6ea9-456b-829f-3f979dc98420":"DataCompositionOrderDisabled","683fc04f-e189-49b7-92a9-f835c36f5fb2":"ViewByOwner","20175a6d-7510-46a8-9077-75a5d0d97802":"AccountingRegister","4128e6b6-e4ef-48d4-a523-99dc6b613054":"InformationRegisterRecord","79bf535f-2256-4ebb-bb8d-c26f3dd1a3de":"PivotChart","6ca1af75-2aa5-48a6-820d-efa0ccb8f4f1":"Today","0e2da390-5c04-46a2-a74b-1b7e13a40f2b":"HidePassword","-11":"UncheckAll","fafe4c1f-c265-4220-a0e1-8f82af26b72e":"SortList","d971ec77-85e4-4e8d-a20a-8b130eedeb29":"CatalogObject","bc61d1e7-2d40-4e93-8630-cce840bdcf99":"SpreadsheetShowComments","3646acb9-a91e-4163-bbe1-2006041cd65d":"SpreadsheetShowGrid","-16":"ZoomIn","-15":"ZoomOut","01743054-d102-4e7c-bf15-5ed7fd84441b":"LevelDown","-10":"CheckAll","a636287d-8d6f-4ef3-94bb-a8f986ab52bb":"FormattedString"};
Object.keys(STD_PICTURE_UUID_PLATFORM).forEach(function (k) { if (!STD_PICTURE_UUID[k]) STD_PICTURE_UUID[k] = STD_PICTURE_UUID_PLATFORM[k]; });
function zipEntry(picture, params) { if (params) picture.params = params; return picture; }
/* noConfig: an external object in a base without its configuration; Designer drops a common picture there (Diadoc1C_UF_5_53_04) */
function pictureValue(p, prop, b64bytes, noConfig) {
    if (!isPicture(p) || p[1] === '0') return null;
    var lt = p[6] === '1', params = p[0] === '4' && isStr(p[9]) && p[9].s;
    /* cells 4 and 5: the transparent pixel (-1 none) */
    var px = /^-?\d+$/.test(String(p[4])) && /^-?\d+$/.test(String(p[5])) && (+p[4] >= 0 || +p[5] >= 0) ? { x: String(p[4]), y: String(p[5]) } : null;
    if (p[1] === '1') {
        var r = p[2];
        if (r.length === 1 && r[0] === '0') return zipEntry({ ref: '0', transparent: lt, pixel: px }, params);
        var ref = r.length === 1 ? (STD_PICTURE_NUM[r[0]] || STD_PICTURE_UUID[r[0]] ? 'StdPicture.' + (STD_PICTURE_NUM[r[0]] || STD_PICTURE_UUID[r[0]]) : null) : (STD_PICTURE_UUID[r[1]] ? 'StdPicture.' + STD_PICTURE_UUID[r[1]] : '0:' + r[1]);
        if (noConfig && ref && ref.slice(0, 2) === '0:') return null;
        return ref ? zipEntry({ ref: ref, transparent: lt, pixel: px }, params) : null;
    }
    if (p[1] === '3') {
        var blob = null;
        (function find(x) { if (blob || !Array.isArray(x)) return; x.forEach(function (y) { if (y && y.b64 !== undefined) blob = y.b64; else find(y); }); })(p[7]);
        if (blob == null) return null;
        var data = b64bytes(blob), name = prop + '.' + pictureExt(data);
        return zipEntry({ abs: name, file: { name: name, data: data }, transparent: lt, pixel: px }, params);
    }
    return null;
}
function pictureXml(w, v, tag) {
    w.open(tag || 'Picture');
    if (v.ref) w.leaf('xr:Ref', v.ref); else w.leaf('xr:Abs', v.abs);
    w.leaf('xr:LoadTransparent', v.transparent ? 'true' : 'false');
    if (v.pixel) w.lines.push(w.tabs() + '<xr:TransparentPixel x="' + v.pixel.x + '" y="' + v.pixel.y + '"/>');
    if (v.params) w.leaf('xr:ZipEntryParams', v.params);
    w.close(tag || 'Picture');
}

function b64bytes(x) {
    if (typeof atob === 'function') { var bin = atob(x), out = new Uint8Array(bin.length); for (var k = 0; k < bin.length; k++) out[k] = bin.charCodeAt(k); return out; }
    var b = Buffer.from(x, 'base64');
    return new Uint8Array(b.buffer, b.byteOffset, b.length);
}
/* the head keeps the title's picture and the footer's in its cells 29 and 30 */
var PICTURE_CELLS = { PictureField: { 3: { HeaderPicture: 0, FooterPicture: 1, ValuesPicture: 2 } }, CheckBoxField: { 2: { HeaderPicture: 0, FooterPicture: 1 } } };
function pictureCells(tag, count) {
    return PICTURE_CELLS[tag] && PICTURE_CELLS[tag][count];
}
function pictureProps(tag) {
    var kind = PROPS && PROPS.kinds[tag];
    if (!kind) return [];
    return kind.order.filter(function (n) { return /Picture$/.test(n) && n !== 'PictureColor' && kind.props[n] && kind.props[n].kind === 'complex'; });
}

/* ---- types ---- */
var PLATFORM_TYPES = {
    '7a0135c7-5b77-4de2-839e-25c5e63a2142': 'v8ui:SizeChangeMode',
    'acf6192e-81ca-46ef-93a6-5a6968b78663': 'v8:ValueTable', '4772b3b4-f4a3-49c0-a1a5-8cb5961511a3': 'v8:ValueListType',
    'e603c0f2-92fb-4d47-8f38-a44a381cf235': 'v8:ValueTree', '65abad24-838b-4987-8b35-ed9e2bd4d9c8': 'cfg:DynamicList',
    'cab0d12b-3c88-4993-8edc-8c3827cadc7d': 'dcsset:SettingsComposer', '2fdc88ec-7c9b-43cd-8ba5-873f043bdd88': 'v8:StandardPeriod',
    '140b5ff4-37b1-4df5-b5ec-a0bfd2b94f8f': 'v8ui:FormattedString', 'fc01b5df-97fe-449b-83d4-218a090e681e': 'v8:UUID',
    'e199ca70-93cf-46ce-a54b-6edc88c3a296': 'v8:ValueStorage',
    'e603103e-a318-4edc-a014-b1c6cf94d49f': 'mxl:SpreadsheetDocument',
    /* a planner (ЗУП 8.5: ЗаписиРабочегоКалендаря) */
    '43dc7f37-5b1d-42a7-8f28-f545080d0255': 'pl:Planner',
    'f5c65050-3bbb-11d5-b988-0050bae0a95d': 'v8:TypeDescription', 'e6f51714-91cb-4dce-94fe-90ae3e3e1ad1': 'v8ui:Picture', '3543ef08-3316-4f7e-9447-0cd0a1cbf1d5': 'd5p1:Chart', '3a6e63bf-16aa-42eb-b48c-2fff9670ad2f': 'd5p1:GanttChart', '2957f638-fc52-4bbb-9bd5-614550730ca6': 'd5p1:Dendrogram', 'ebf766b1-f32c-11d3-9851-008048da1252': 'd5p1:TextDocument'
};
/* the namespace a prefixed platform type declares on its own element */
var TYPE_NS = { 'mxl:SpreadsheetDocument': ' xmlns:mxl="http://v8.1c.ru/8.2/data/spreadsheet"', 'pl:Planner': ' xmlns:pl="http://v8.1c.ru/8.3/data/planner"', 'd5p1:Chart': ' xmlns:d5p1="http://v8.1c.ru/8.2/data/chart"', 'd5p1:GanttChart': ' xmlns:d5p1="http://v8.1c.ru/8.2/data/chart"', 'd5p1:Dendrogram': ' xmlns:d5p1="http://v8.1c.ru/8.2/data/chart"', 'd5p1:TextDocument': ' xmlns:d5p1="http://v8.1c.ru/8.1/data/txtedt"' };
var TYPE_SETS = {
    '280f5f0e-9c8a-49cc-bf6d-4d296cc17a63': 'cfg:AnyIBRef',
    '11e5f865-1501-40c6-b4d4-022095a296a5': 'cfg:BusinessProcessRoutePointRef',
    '38bfd075-3e63-4aaa-a93e-94521380d579': 'cfg:DocumentRef', '474c3bf6-08b5-4ddc-a2ad-989cedf11583': 'cfg:EnumRef',
    '6291e9b3-8df5-44e1-b6b2-d9fe008016c0': 'cfg:TaskRef',
    '99892482-ed55-4fb5-a7f7-20888820a758': 'cfg:ChartOfCharacteristicTypesRef', 'e61ef7b8-f3e1-4f4b-8ac7-676e90524997': 'cfg:CatalogRef'
};
/* what the exports of a configuration named (artifacts/own-cf/cf-form-subst.mjs) */
Object.assign(TYPE_SETS, {"0a52f9de-73ea-4507-81e8-66217bead73a":"cfg:ExchangePlanRef","ac606d60-0209-4159-8e4c-794bc091ce38":"cfg:ChartOfAccountsRef","214fa4d8-6ba4-4748-a5e1-6332b5887780":"cfg:BusinessProcessRef","593cd424-0877-470d-91f9-b90a982059b4":"cfg:ChartOfCalculationTypesRef"});
Object.assign(PLATFORM_TYPES, {"9cd510c7-abfc-11d4-9434-004095e12fc7":"v8ui:Color","151f8778-e2d0-496a-9f02-d9ffd93b57ec":"fd:FormattedDocument","dcfc3784-a14f-4786-ac7b-c82db5ba275f":"cfg:ConstantsSet","9cd510c8-abfc-11d4-9434-004095e12fc7":"v8ui:Font","1dd6fdb9-553d-40d4-b2d1-c7fc31f497bb":"cfg:ReportObject","f6841c6b-6c71-4c82-ae9e-d08b49db326c":"dcsset:Filter","741ae838-6e42-4ac0-b6a4-17e5604b0669":"ent:AccountingRecordType","0387f3a2-7df5-4804-948b-4580a51e4a15":"v8:StandardBeginningDate","52616226-8ccf-4d1d-a3da-827eeb4f9cf9":"v8ui:VerticalAlign","b1b064f3-ae38-49bf-8c6d-390c65fd94af":"ent:ComparisonType","913e8016-6e90-47a0-b2a0-4513f4edad61":"dcscor:Field","dcbf2698-3c1f-4a22-997f-48070ae9bd64":"dcsset:DataCompositionComparisonType","95de81b0-81c3-4936-9dbb-6400e5c90378":"d5p1:GeographicalSchema","4af83795-fc2a-48cd-9bea-ce665789a62c":"d5p1:FlowchartContextType","48510817-200c-48c2-9973-06cf90840514":"pdfdoc:PDFDocument","43f9c095-40e8-441a-8fad-20a45798c71b":"v8ui:HorizontalAlign","0e0850cf-0634-414e-85ba-9a88a8bd44c4":"dcscor:DataCompositionGroupType","77a01c71-e9b2-4617-af07-c95a4b74548a":"d5p1:DataAnalysisTimeIntervalUnitType","7dd764b6-b22f-4712-8edc-c0d634340e60":"d7p1:ConditionalAppearance","98ea8e5a-b586-442b-b944-6e3447734aa7":"v8:FillChecking"});
Object.assign(TYPE_NS, {"fd:FormattedDocument":" xmlns:fd=\"http://v8.1c.ru/8.2/data/formatted-document\"","d5p1:GeographicalSchema":" xmlns:d5p1=\"http://v8.1c.ru/8.2/data/geo\"","d5p1:FlowchartContextType":" xmlns:d5p1=\"http://v8.1c.ru/8.2/data/graphscheme\"","pdfdoc:PDFDocument":" xmlns:pdfdoc=\"http://v8.1c.ru/8.3/data/pdf\"","d5p1:DataAnalysisTimeIntervalUnitType":" xmlns:d5p1=\"http://v8.1c.ru/8.2/data/data-analysis\"","d7p1:ConditionalAppearance":" xmlns:d7p1=\"http://v8.1c.ru/8.3/data/entext\""});
PLATFORM_TYPES['4652c4ec-1d1d-4af4-b835-e33fcb43af8c'] = 'd5p1:Filter';
Object.assign(PLATFORM_TYPES, {
    'af4a19b5-da3d-406f-be0c-81143e400452': 'dcscor:DataCompositionSortDirection',
    'a090004e-b706-453f-aa10-090a77b53757': 'dcsset:DataCompositionFieldPlacement',
    'c6a52555-d20f-452c-bfc2-1b53e9a56063': 'dcscor:DataCompositionPeriodAdditionType',
    /* the system enumeration of SYSTEM_ENUM_VALUES as a column's type (Бух3: ВводНачальныхОстатков) */
    '872f7198-7083-4e3e-b57e-a2a9802c769e': 'ent:AccountType',
    '5a49abd5-936d-4f46-8499-9cb204efe378': 'ent:AccumulationRecordType'
});
TYPE_NS['d5p1:Filter'] = ' xmlns:d5p1="http://v8.1c.ru/8.2/misc"';
/* every other type the platform takes for a form attribute (all names of its XDTO packages imported by ibcmd 8.5.4), by the prefix and the
 * namespace the element declares itself; * marks a type set */
var MORE_TYPES = {
    'd5p1 http://v8.1c.ru/8.2/misc': 'Order 0bbd3a56-3629-40a6-bf30-f3ea76d721a5',
    'd5p1 http://v8.1c.ru/8.2/data/chart': 'BarChartPointsOrder f1dfe102-0e70-4561-820a-a636f886bab6 BubbleChartNegativeValuesShowMode b3d3536f-0d89-486f-bd69-aaa490a8127d ChartAnimation 5bc100f4-4329-4bd5-b3e1-098cc9bef1a3 ChartBoundaryDetectionMethod 6a1cd0e4-971e-43a8-8add-f67140c19c12 ChartBubbleSizeValueSource b07f88e3-3539-42bc-b75e-1f2c811d6124 ChartBubbleSizing 2ee66dd8-1316-4900-b974-541d7ae73a11 ChartGridLinesShowMode 0059eb1e-518e-4453-986c-fad9968fffe4 ChartLabelLocation 7eef3d46-550e-49f7-9ffe-d7f9362fa8c6 ChartLegendPlacement c54dd1ed-3d28-4319-a555-92b1ab50200a ChartMarkerType d5819a92-a9cd-4075-90bc-6179cbb1caa6 ChartOrientation 1f4e5511-15d8-46c8-babb-644a2a684a3a ChartPlotAreaPlacement 70b5d308-4f70-42a1-b415-9dee1f12b2e8 ChartPointsAxisValuesSource ecc604ae-741d-445e-b75f-a731eb9c6d97 ChartPointsConnectionType 90bfa76d-9150-4ef3-8361-98032c5945dc ChartReferenceBandBorderPosition 85f5c967-be48-4aea-9a7f-8f278167488d ChartReferenceLinePosition 537c2576-aeec-4751-a501-f78a0159b62f ChartScaleLabelLocation 287a930d-a39b-4f73-8591-6f930d0d1dce ChartScaleLocation 43a12f3f-40df-4263-b849-f1c62864de93 ChartScaleMarkLocation fbf5ab82-cfbd-48c5-82cb-3e6f4b1e0392 ChartScaleTitlePlacement c3196ea7-f91d-445f-a4f7-a5a4be610f16 ChartScaleTitleTextSource c20f9690-e05c-431b-82b5-2472074cb487 ChartSelectionMode ba54f0ee-c4bb-4e1b-815f-0458a4511379 ChartSemitransparencyMode 14cd88ce-225a-4cf3-979f-48e598e39004 ChartSeriesGraphicalRepresentationType 8bdcfc5d-0116-45af-bf72-24afe3896f26 ChartSeriesOrderInLegend 9f6c059d-504e-4c5f-877c-5c8b768e6c54 ChartSeriesStackType 5ce26f86-9a7b-4e7f-9ee3-211eff586240 ChartSpaceMode fc55290c-df20-4c88-be54-7212a5c8f685 ChartSplineMode 0be8a6ea-8d17-4923-8834-d801d6865613 ChartTitleAreaPlacement 0de8be55-46f9-4b1b-ba4a-fa473256d6d0 ChartTrendlineApproximationType 5f5e7cd7-4328-4a0d-b9db-fb8de3570dfd ChartTrendlineFactor f916cb28-bd38-48e2-96a3-5cee7d21ac0a ChartValueEditState f46d3ebb-e41d-49d5-a9ff-07878bf18f3a ChartValuesBySeriesConnectionType a417c3e8-de1a-4892-893b-3f825296bcb0 ChartValuesEditMode 825c1353-8e2d-4b05-bc2c-35aacc6de15e ChartValuesToolTipFillType 0bdcdd78-4a80-498c-bb1c-680a2da4dda3 ChartValuesToolTipShowMode e7075f49-a5b0-4012-8ed0-541cf779be3c DendrogramOrientation b0b4f3a1-27f3-474f-bf59-ada9fcdc787e DendrogramScaleKeeping 1fea578c-2897-4a9a-9155-b9b01b608715 GanttChartIntervalEditStep f29e5035-a62a-400a-bd2e-7c54e6dbd6e7 GanttChartIntervalRepresentation 44ce89aa-91cf-4fd9-9639-c599e3ddd130 GanttChartIntervalTextRepresentation c98b2bdc-e5fc-4336-8eb3-06aa062f606b GanttChartLinkType 8a8342d7-8fea-4ab8-8ca6-e02e857a6dfd GanttChartScaleKeeping f8ba7bcd-9b0d-42cf-a129-7586ee2c9a1f GanttChartTextPlacementType 1ea9f706-74cc-4224-84d5-26778645ae87 GanttChartValueTextRepresentation eceac06c-2427-4c48-905c-0ed63efb6c98 GanttChartVerticalStretch 0f75cfc3-a764-4fe5-8217-ccb8a8843396 GaugeChartValueRepresentation 00fd5a7e-6a3b-410f-be93-7244b54d64af GaugeChartValuesScaleLabelsLocation dc5600f5-cf7e-4ff7-a274-508250c61af0 MaxSeries 8bf2e9c3-9450-4a62-94ee-cf46834cc4f6 NonnumericChartValueUse 0b4eb299-3699-4225-96e3-108699098e2c PivotChartLabelsOrientation 2718a8b3-4893-428b-a21a-60135961f7ae PivotChartScaleKeeping a7e33104-ad1c-4648-b142-56107d8d2f38 PivotChartValuesShowMode e1eb7024-e782-4212-a176-1cb415727a2a PointsConnectionAcrossSkippedChartValuesType aa30de05-0b58-4798-8cb0-7a0c663366c6 RadarChartScaleType 5cdaa773-d36b-4d8b-82f1-7022c509a6e0 ShowChartPopupReferenceLine baef728a-2ae2-47e0-bd00-abe055d5d98b ShowChartScaleTitle f611202a-72d3-401b-a980-146d03ea7074 ShowInChart b8a28de2-5717-47f3-bf0f-3a38a7400468 ShowInChartLegend e87e647b-0fc3-4d3d-853f-e5806504adc2 ShowInGanttChart fc359cca-2ce8-4787-b525-e854f9b23e48 StockChartUsedPointValue bf49eceb-9a3d-45d2-99d9-a7eb05f9ca9e TimeScaleDayFormat 230ea4bd-c4f5-46fb-a665-7abbab9c9d3f TimeScalePosition 19a130b5-fb3b-440b-9af7-619b76a674b3 TimeScaleUnitType f603a8fd-eb29-4b3a-8926-00dba3a72baa UsedChartValuesAxis 83ee9294-cebd-4cf1-a469-dfb0f1e36729 ChartAxis 6ec53ec0-dbe5-4d44-82ec-77c4d6e932dd ChartColorPaletteDescription 95f1efe7-448a-4e6b-a118-a425d7883088 ChartLabelArea 70e70274-73ec-4a0b-9390-d088be8ab033 ChartReferenceBand b54199d9-dea5-43a4-a93a-92875bc3e758 ChartReferenceBands 1d9571d3-45a4-4999-9e61-73f5210cc5b9 ChartReferenceLine fba7056d-fcd6-47aa-802f-166af881ffd8 ChartReferenceLines c017f4dd-92db-4f54-bbd4-46218a9bfd40 ChartScale 6f5439f8-4dcf-44de-beec-0f57aa4230f3 ChartTrendline ca7ffe18-87c2-4a0a-95e8-f20bb7729255 ChartTrendlines b86d19b0-7487-4c72-a1b1-201a754bdfc8 ChartsViewSettings 7a7ee506-4a20-48b2-8010-c0b84f5b0b04 GanttChartIntervalID 8cba2a4c-d436-4890-85d7-6bf073fc75ba GanttChartValueID 933dea95-d6e9-4110-a14d-78ef7907949d PivotChart 504207fe-40b8-4a86-ba58-776ed3f372ac ValueAppearance c602b26f-cd9b-47ba-a01b-340827a21240',
    'dcscom http://v8.1c.ru/8.1/data-composition-system/common': 'DataCompositionAccountingBalanceType 53b5cdb2-f4e9-44ae-a7ae-dcb6700e6d0a DataCompositionAreaTemplateType 3d68054a-c67b-49e9-9a6e-4b7fb117430a DataCompositionBalanceType 312b7d24-354b-4b13-93aa-d2e995c03c41 DataCompositionPeriodType ba51e852-a409-46ac-aadf-609bbb6e2058 Expression 003bab5b-ddbe-458e-b149-1e753bef7c85 DataSetFieldRole 2623cb24-984d-4ad4-a76a-a36463315e64 OrderExpression 4810b03e-5987-4960-96ec-be5df06a9b7e',
    'dcsat http://v8.1c.ru/8.1/data-composition-system/area-template': 'AreaTemplate 406f1b78-cc58-4ffa-8226-9d443fb28bf5 ChartAppearance cbbe2630-d40f-4eff-954d-81804eaaf302 ChartGroupAppearance 87824786-f040-4d35-ae9f-581437aa80c4 ChartGroupTemplate 0af2168b-0919-4f46-90db-9fe7454856dc ChartResourceAppearance a9120dbe-71cf-4f29-9262-cfec53ba7311 ChartResourceTemplate e3c4a911-993b-4ce4-b370-1f8c57cdda92 ChartTemplate 49a445be-ca76-4de0-9858-2bd0cdb816d0 DetailsAreaTemplateParameter cede2cfe-af5b-4dd4-99a5-46991c9a0459 DetailsAreaTemplateParameterFieldExpression 85f5a78f-f87e-4cd4-b30d-c80667a02f20 DocumentAreaTemplate 846006cc-2859-4b84-a221-9e2d9e689c5c ExpressionAreaTemplateParameter bf2a3e2e-5c7e-40ad-82f7-7b4282f990c3 Field 291053b7-0b71-4f25-ac04-066f04738d66 FieldAppearance 277def41-af90-4a7a-8228-d03a9bcb8628 TableCell 500e497b-201c-4dc2-899f-628b6b9c9f16 TableCellAppearance 9a55a66e-9da5-4b88-8f34-155a3f983f5e TableRow 1ac47e29-e978-40e7-9af8-b718b3537c18 ValueCollectionCell 4dff685c-a222-487c-89cb-3a14c9c005ef ValueCollectionHeaderCell 93f6c49c-ec9b-42ac-9a26-4983fe23e8af ValueCollectionHeaderTemplate f1f0be7f-7172-488c-8e5b-a9b7441db267 ValueCollectionTemplate 22a38d27-d8f4-44b2-b1c8-26f49c801230',
    'dcsct http://v8.1c.ru/8.1/data-composition-system/composition-template': 'DataCompositionDataSetsLinkType b26f564f-5f1c-425f-b129-ef20cbb9e1eb ChartBodyTemplate 3f316dfe-a0b4-4e28-86d7-becd5c637379 ChartGroup 92051b77-e9da-4c04-a15b-ae687965e211 ChartGroupTemplate 16bd2d67-c5ad-4fa0-b5df-d9810d1f1e2d ChartHierarchicalGroup 923d1dfe-0fde-408d-9234-1f2c4d287ae5 DataCompositionPartChart ef0aa926-13c5-44de-bfce-108a7ff85e9a DataCompositionPartGroup d4afc85f-4858-4ee4-bcb2-487dea2417a1 DataCompositionPartHierarchicalGroup 7c54a644-32c0-42d5-b039-f38d3003e0bc DataCompositionPartHierarchicalRecords ea5a8f71-aa4c-4412-81fd-aa9859b717c2 DataCompositionPartNestedObject a4769021-d0f6-436c-8dc4-e50df43d04ec DataCompositionPartRecords 8e54946f-9139-4179-999e-3ee854b7194e DataCompositionPartTable 6f9cb7d8-7907-45fc-a24c-5db2eeec66a8 DataCompositionPartTemplate 23e38661-84cd-499a-b85a-171f8887a484 DataCompositionTemplate 3cff7608-2159-4095-b12e-04d48bbe53a3 DataSetField 9b462719-e895-43b7-9ece-e8656011c980 DataSetLink b654ac1e-25a5-4002-9ed3-f7dee8bb39d7 DataSetNested 80765b51-c4d1-4535-b0c6-b306b2a450be DataSetObject a1b32870-df0f-4bf5-96ea-93bbed7be145 DataSetQuery 5f7cdd8e-aa42-4fb4-8788-e183e51a7e7f DataSetUnion 4ce07835-8699-46f4-a35a-08283a1b34e7 DataSource 8ce2ea30-9a92-41ac-831a-c4c857fa9da8 Group 7b893d95-67bf-439b-aca7-479a0441fc91 ParameterValue d31cf6da-b85d-41d7-99c0-fadccd30e963 PeriodAddition 4c4918fb-48a8-41e8-896d-1c51a9da4e30 TableBodyTemplate 8afd5f91-10ba-4ce9-9cdb-008d79f9ba07 TableGroup fd7d74da-9cd1-4a67-bd1e-b1aa95e7ea59 TableGroupTemplate a5c0fb1e-200d-4439-bd45-f7d8e62c2a3e TableHierarchicalGroup 24c8b216-a3af-44f7-a04e-b9f4daedd625 TableHierarchicalRecords e24efd40-9b65-4eb9-9f34-dbce61c1c388 TableRecords 2c429dcd-9c3d-43c0-bcb3-7c29a1f6c049 TemplateDefinition 7ed84402-4d1f-4332-961f-c82c6d29d0de',
    'dcsapt http://v8.1c.ru/8.1/data-composition-system/appearance-template': 'AppearanceTemplate ac07acb4-cf99-4ca4-95be-4500352e059b AppearanceTemplateAppearance ef79cec8-7708-4386-9554-8852ebd9eaed AppearanceTemplateArea a862465a-5e00-4432-b3e8-ce66a1c42232 AppearanceTemplateAreaItem 6ece2d0a-bb07-46ee-83f2-ae4b0943dfac',
    'dcsres http://v8.1c.ru/8.1/data-composition-system/result': 'DataCompositionResultItemType e607cd19-a3b8-46d1-8a63-db67184712d7 DataCompositionResultNestedItemsLayout 987a9fb1-1eea-4610-a135-a996ed8f14f3 DataCompositionResultItem 303e87f5-4543-482e-b922-edc4a9907ad0',
    'dcssch': 'AvailableValue 7d1ff625-b0e2-4636-b42c-c931770115b2 CalculatedField bf09e5de-88d8-48a4-8bcc-553d2b870868 DataCompositionSchema dc29f857-fc4f-4cd1-a7ca-e8e71f3955b3 DataSetFieldField 4760bb3c-3ef5-457f-a3a0-d0841b0caa0e DataSetFieldFolder 1cfe6f7d-5a15-4924-94b0-523cda8d91de DataSetFieldNestedDataSet c3685d5e-e8c5-45f4-8131-7124e468e1b2 DataSetLink 16cd8047-383b-4593-86bd-b93e62219d79 DataSetObject 947c2026-2d58-4a0f-bd90-a3e4ece00358 DataSetQuery 73f4bb62-72cf-4a32-a515-3f4eb8a544ba DataSetUnion 214a9824-0065-4ca7-bed8-5bfa806218d9 DataSource 920867d5-88ef-4c9f-ba3e-d4ebf0746a8d FieldTemplate 2f49c37e-abe1-4b8b-9dc5-cea60b7ef9d5 FieldUseRestriction 3f6ced48-231a-4935-98e9-d78752fc0dea GroupTemplate 32dcf250-dbd1-44bc-952a-e39bd2fc51dc NestedDataCompositionSchema f048b2de-9847-4914-896c-33081ac2fe2d Parameter 0fe5e8b8-c003-4a38-bcaf-727915228219 TemplateDefinition 87c2bdb8-d50c-4fd5-b601-7de9e1e53ee6 TotalField f9a05347-8200-40e2-b640-ec738d2c53ca TotalFieldsTemplate cb9e1c75-fcff-49e8-b64b-d99935600a1a',
    'dcscor': 'DataCompositionFieldsTitleType 03fa8c34-dda4-461d-8fe6-6c0a3166c8e2 DataCompositionParameterUse 2e15c236-5484-4373-abf1-86eeff6e5ab5 DataCompositionTextPlacementType 43499e55-7d53-4e3a-8f81-f46a9f882448 DataCompositionTotalPlacement 49a51e98-1835-46da-9cb0-382d9387fa79 DesignTimeValue 635632b1-322a-43dc-b400-697bab274114 ID 15790823-6167-470a-a503-4c65458a673e Parameter f2a66d01-96cb-4c2b-8cf2-f78f28dd285c Appearance cace6510-b459-41cb-bdfd-b7c729442a9a ChoiceParameter b43e21cf-e40a-47cd-a36f-5729c85d2482 ChoiceParameterLink 7e7dee94-c18c-44d6-bd86-fef081d2f834 ChoiceParameterLinks fe368b30-a819-45c2-886d-759dc2d83a58 ChoiceParameters 09779c71-df3c-4a49-8d5f-26279177a12a InputParameters 4298cbf9-6c11-41f3-8166-aa28e96e1093 ParameterValue 710a7ca0-76de-4ad0-a0cc-dc8953bf4257 TypeLink 87781975-bd10-4f9d-9949-696b7dc4976d',
    'dcsset': 'DataCompositionSettingsViewMode c04ead79-749a-4981-915e-6fcb144f44e4 DataCompositionAttributesPlacement 53303ce0-bebb-4b8f-8545-50afcdc60306 DataCompositionChartLegendPlacement 89fbee88-57ba-4ea2-97b2-57f0fc2df426 DataCompositionComplexSettingsViewMode 2eb62aaa-e6c1-48b6-a047-435354d5ae82 DataCompositionConditionalAppearanceUse e525fdd3-e6a8-46b0-b33b-2c5affd29897 DataCompositionDataRelevanceOutputType a3983f60-e6a5-466c-a4a2-dc23f48d7685 DataCompositionDatabaseCopyOutputType 952471bb-0651-4f3d-8e26-15297567ec31 DataCompositionFilterApplicationType 27d7d459-265e-4fac-9685-d86b957f211f DataCompositionFilterItemsGroupType b1668747-cd01-442e-84b7-15a47d05c599 DataCompositionFixation 7edb0538-da8f-445e-b764-978eb7e120a1 DataCompositionGroupFieldsPlacement 71c8fe69-6d13-497c-8751-6bd45ea4ea69 DataCompositionGroupPlacement a5ab50bf-eecb-436d-9d38-11842fc9367c DataCompositionGroupTemplateType da4b7af4-a00e-465b-92b7-ae727eb137b6 DataCompositionGroupUseVariant 1b2c290e-9c28-40a6-a865-675e693fdef3 DataCompositionPictureOutputType 96a7c7d1-187a-4038-a035-e43df9d7ee46 DataCompositionResourcesAutoPosition 4bb1e1c6-4587-479c-a522-0b80bbd50b50 DataCompositionResourcesPlacement e194765a-3b47-4ff2-9b39-49b90e6eab79 DataCompositionResourcesPlacementInChart 2dad125c-1d07-4d45-8d69-4f1a9fccfd4d DataCompositionSettingsItemState 46ca9583-5457-4f3b-943b-79852f1e5cad DataCompositionSettingsItemViewMode 9d0d2436-bf2a-4dab-8b8c-30a3c52c569e DataCompositionSortOutputType b24c0dff-07bc-4fed-9569-d42b287e3b64 DataCompositionTextOutputType 29498591-852c-4109-9b6a-b9b83b34bdb3 ResultAutoCompositionOnOpenMode 637a115e-f1d7-477e-8461-3ccb0ce03527 ResultAutoCompositionOnSettingsChangeMode 0e255c41-798a-4317-8e53-abe406257d35 SaveDataCompositionAppearance d962c907-0b8f-4b20-985a-1455295b7775 AppearanceField ffd50ba1-926f-4b71-97bd-e244fa401709 AppearanceFields 95a67d64-f655-4481-be98-d71154609507 AvailableFieldUseRestriction 0b8877bf-b632-4c2e-8a61-451d061b8570 AvailableFieldUseRestrictions 54ea12c9-d306-418f-93c0-586cb80d41a5 AvailableFields 9d9f5b23-a154-4b09-8a43-d8f7cbcff42e AvailableParameterUseRestriction 4262737d-f881-44dd-a052-d5b3b33680ea AvailableParameterUseRestrictions f33178f9-6060-48d3-bcd4-3f8682618c3f AvailableSettingsSource 45c59573-b8ba-40c8-86e9-48f0e255f80b Case a510731f-67a9-496e-aa24-c2b21a2dfd19 CaseItem 3e9bb9bc-3f17-40bd-ac8b-779879c440b6 ChartGroup b19f1f63-0819-4593-895c-db11393e1442 ChartGroupOutputParameterValues a7951210-9783-4101-9d37-30a2248fac7f ChartOutputParameterValues fccf7441-bb25-4fd1-93d6-88bee680ee36 CompositionOutputParameterValues 3300f132-2b00-4f2d-a0bc-a1495d02d706 ConditionalAppearance 93de27ad-a2d8-4b10-a82b-483c9b0648fe ConditionalAppearanceItem 27abef2f-b82f-4076-8402-0f977fffd0ab DataParameterValues 6217eee1-6289-49d2-9315-d87888cd2d62 FilterItemComparison e980362a-8a78-4dd1-ab4b-a7ce32b26f13 FilterItemGroup 386d2646-4b6a-4b53-84bd-29167fada106 GroupItemAuto 62f33dd6-96a6-4a8d-9fff-47256f60b67b GroupItemField 6bdb31c2-941c-447a-aafc-24048fc0660e GroupItems e2e2f2e9-e309-4212-9c70-3ab32dd93b4d GroupOutputParameterValues cf5b2a88-6d0a-4fc1-94b7-0f493f634515 Order 11743ff3-2db3-4cfc-9404-90ed8209437f OrderItemAuto 6bafeba8-ef8b-43fd-8041-1570846ae2f9 OrderItemField df2fa84a-c2fd-488d-ba62-6425d5273530 SelectedItemAuto 9a1450ab-90d4-4f46-843a-bf3af6aaf8b2 SelectedItemField 1f6b2215-7ae1-45b4-96fc-8ede64c64320 SelectedItemFolder b822289e-f217-46d9-8923-50fab1d9cb5f Selection a549d202-3b0a-420b-ab2b-6b396fd38da2 SettingStructure 6d344cda-6c0a-4119-8e19-815dc897e2cc Settings 3c72ff56-7e04-4385-bc03-92d4bd6c351c SettingsParameterValue fb40c857-a4a7-43a1-bda6-dbe22883bd7a SettingsVariant c68c7688-d978-4718-8c1b-a72cbb2dab48 StructureItemChart 7fc616cd-8769-477f-8f95-483defcfe792 StructureItemGroup 9ec3ac7c-ba9a-48cb-9e84-ba468bf83921 StructureItemNestedObject 9b49c053-aaf3-4745-8170-67fb77635b72 StructureItemTable 4ae1d392-477c-4d50-a0f9-3425176dd3bf TableGroup cf21ffa3-bba8-4e75-93c9-93c842fcea86 TableGroupOutputParameterValues d5f47dde-c65d-47c0-89f8-15f430d42fad TableOutputParameterValues defbac7f-a5d7-457d-8439-2a1375ea079a UserFieldCase 3ff6f37e-df4e-4eee-b43f-e977ba5ad983 UserFieldExpression 12fe8841-74b1-4a82-9202-4e7f451e839f UserFields 58f85874-8948-4976-b0a6-b1b5fee095ba UserSettings f099bb57-e8a1-4f0e-928a-13f46a57e9b0',
    'dcsdet http://v8.1c.ru/8.1/data-composition-system/details': 'DataCompositionDetailsProcessingAction 513a3e19-bc0e-47f6-a012-c30e75856526 DetailsID 3031edd8-c3df-47b2-98ca-47f628d4ec18 DetailsInformation ab65b970-c690-4365-ab98-441c5ca59a03 DetailsItemFields 1f20f3be-5538-4e47-8342-06d2d1e58802 DetailsItemGroup 16d7833e-ae75-4987-97c0-8077da08e220 DetailsProcessDescription 3af62768-b3eb-49bd-9d67-1126fd9aa04a FieldValue e72ccf3d-fe08-46a0-a4d6-7a9b2f2364a9',
    'd5p1 http://v8.1c.ru/8.3/data/entext': 'AppearanceAreaType 35182393-6af8-4d47-9cec-dff64fa99522 ReportBuilderDimensionType 90d4887a-f541-490b-b51b-c8a00bb332de AppearanceArea 287c6d39-f32c-4cc3-b973-8a57caadc645 AppearanceSetting 2f82c87b-0ca7-456d-b853-51bed6f08f90',
    'ent': 'AccumulationRegisterAggregatePeriodicity 13a986e3-728b-4072-98fe-ab4ce1c7d645 AccumulationRegisterAggregateUse a4bbeb9d-a236-42be-a749-7d10197aea68 AutoShowStateMode f26c3706-a6ca-45cb-869a-e6ad38cd5f78 AutoTimeMode adeb08a0-415c-11d6-b9d1-0050bae0a95d CalculationRegisterPeriodType eb43f417-48a7-4d0f-8d23-4335291aae47 ClientApplicationBaseFontVariant 22986e13-9e60-47ea-a559-12c0c7067bc1 ClientApplicationFormScaleVariant 047d041d-dfb5-49c1-af5c-5f8e216a9add ClientApplicationInterfaceVariant 58bd3abf-9b85-444e-8721-60d1f0fedd41 ClientApplicationScaleVariant ee157017-ca45-4ae7-bd7f-a263155e0779 ClientApplicationTheme 0c75a94b-9362-444e-99df-27422e74f3f8 ClientApplicationType e3d2b3e3-08d2-4a41-a944-42c0ebe62481 ClientApplicationWindowsOpenVariant 14df6ecc-c3d3-4610-821d-7839e514acc1 ClientConnectionSpeed 8b81ecfa-4c89-4368-9c91-039d2ff16bd3 DataChangeType d90cbebb-a9e3-4b07-9403-a225bed60211 DataLineChangeType e2548dc2-6a9c-480c-bc47-d2c984b282c8 DatabaseCopiesUse b680faa0-c37c-4788-8ff0-f42e00c49b05 DocumentPostingMode 76665f04-21b6-4b9c-abce-ed319bde7c6e DocumentWriteMode 27c7756c-e1cc-435e-962f-22df9eeee925 FoldersAndItemsUse 59ef2b80-c86b-11d5-a3c1-0050bae0a776 LinkedValueChangeMode d4b66d1b-902c-4b95-94dd-9283e531ccbb MainClientApplicationWindowInterfaceVariant a8482a4d-4fa9-444c-b985-79f49c807bc2 MessageStatus 66c64a63-c5f8-477f-beba-0a061835d517 PostingModeUse 20d89b09-bd04-4304-a8c7-4d07fac6338a PredefinedDataUpdate f40ed21b-2627-486c-a2ff-0119159e291d QuerySourceType ad7d4168-7503-4b41-a1aa-f9530fbc6e10 ReplacementMode 88de5adc-a1a3-4e50-8814-04031192f3ab ReportResultViewMode b9311bea-b26b-4ae0-8b5d-7b64048fd2df RequiredDataRelevance 21323585-5087-400f-89f2-1d75759e2ff1 ResultCompositionMode 315547a6-b932-4471-9e81-6c44f74f45e0 SliceUse cd0e3ba7-11df-4af8-a93d-debb031d2192 SortDirection 8acd280e-c29c-4543-8be7-7f78cad52c06 TransactionsIsolationLevel 47f32827-b506-4c87-92a6-09e48211187e UpdateOnDataChange eac7bfa0-10b4-4369-996c-d258871ad519 ViewModeApplicationOnSetReportResult 874260df-7e23-4f02-9e10-5794914b5adf Aggregate 1ad6fdba-c018-439a-a22d-546f8d954618 AggregateList 7339e00b-4fe6-4b8d-92d6-949384df76ac Bound 6733e851-ebd2-484a-acfc-6009b6d1ec2d JobSchedule 28193e3e-c6a3-4d30-b4e7-9f8ff23b3931 ObjectDeletion 6150bc2f-9f66-44ec-945e-d815a6378b26 PointOfTime 5b2b819e-ebc7-4d0b-9af6-1d5e2c8cdb0c PointOfTimeWithPeriodAdjustment aa6f5c9e-2949-463e-a685-84f3e32b31a4 UserMessage 9b2c47b2-0f1b-4a63-aca8-1122c62e3ad9',
    'd5p1 http://v8.1c.ru/8.2/data/data-analysis': 'AnalysisDataType 0bc96bbe-a6e8-4fdc-aecd-57f493904535 AssociationRulesDataSourceType 050f918e-cda3-4d92-997a-df4a76f00cd1 AssociationRulesPruneType f8cdf4bc-4411-4b98-b8a3-d6f8e3ddb1c7 ClusterizationMethod df706cce-3392-469c-af4c-cd4a13bf13bb DataAnalysisAssociationRulesOrderType e838bbb4-8cdd-4b96-8259-66a1c44ca631 DataAnalysisColumnType 7fd2ad30-5df4-4f01-891d-3bb5820b0f90 DataAnalysisColumnTypeAssociationRules 148a98e5-0ad6-42c9-8133-e5ebbff69734 DataAnalysisColumnTypeClusterization ffdb46a2-3f23-4712-bad7-ad26997fb2d4 DataAnalysisColumnTypeDecisionTree 5f290fad-aa2a-4245-b200-cd035ab19571 DataAnalysisColumnTypeSequentialPatterns 7d8b2989-2a0a-4334-afe1-82ceb63cf38a DataAnalysisColumnTypeSummaryStatistics efb63b25-8150-4c82-9687-970924f5f1f8 DataAnalysisDistanceMetricType 0d3438ab-6412-4d39-91a9-a7d4e8418d27 DataAnalysisNumericValueUseType 2ee0f1c6-3781-421d-b7de-c4c359cb159c DataAnalysisResultTableFillType 18ae9d87-950e-44a6-883a-1cd1f63040fb DataAnalysisSequentialPatternsOrderType 6359f32c-4192-46cf-86c0-2f897b70a339 DataAnalysisStandardizationType afaa3f6e-29a1-4064-a825-73699c7db53b DecisionTreeSimplificationType 4622a61b-5817-4bf3-bf46-08bed102c02a PredictionModelColumnType d015cb03-c768-4078-bb5d-b9404d99bc4c',
    'dls http://v8.1c.ru/8.2/managed-application/dynamic-list-server': 'FieldAppearance 51d9033b-1e2d-4c31-b3a3-8209d5856d4e ULLegacyDCSCATFieldWithName 7901c97d-774d-48d5-a0d3-1f5c55df686a ULSortTuple 133bb6c8-1c3a-4bce-9f23-fdddf42debe8',
    'dlct http://v8.1c.ru/8.2/managed-application/dynamic-list-composition-template': 'DataPartCell 5165db4b-3c1e-48b3-939a-996c5871c32a DataPartHeader 03aa3de9-8368-42b1-856f-e873de948b28 DataPartHeaderColumn 83f55cf4-7cee-4bbe-9d53-a556b9da6cfb DataPartHeaderOrderColumn 87e3997e-1439-4b39-8008-3c904d2d5216 DataPartRow 5d060fc0-a82c-4248-a776-e73a3b1eb77a',
    'd5p1 http://v8.1c.ru/8.2/uobjects': 'FormDataCollection eaef10f9-93e3-4895-9ecd-2e30957617ac FormDataStructure afe4a3fc-31ab-435f-b2ab-eba881452f56 FormDataStructureAndCollection 61dbf598-9a21-4019-9d0c-e3e995e41ebf FormDataTree e7a3bdad-0017-46e7-9514-be8b947f40a3',
    'v8': 'FixedArray 4500381b-db30-4a10-9db4-990038032acf Structure 4238019d-7e49-4fc9-91db-b6b951d5cf8e AllowedLength 3e4a7ff2-82a0-40ee-9000-3e83a3191b71 AllowedSign 9c4a8801-ff83-40d7-96d7-cc2b85430fbe CompositeID 60ea359f-3a6e-48bb-8e71-d2a457572918 DateFractions 8089abb5-ff39-4414-8252-c0dcef1c3d6b ErrorCategory 71ac7ce4-8c0b-4c9c-9742-64812be77016 MainClientApplicationWindowMode 0d5cac5e-9b0b-4930-81c9-c161327f52be ObjectVersion ea844702-78c4-45ba-a888-8e495f31300e StandardBeginningDateVariant e0e10ff9-5035-407d-b34b-17da2c2c2c11 StandardPeriodVariant 64918fa8-6f26-4dc3-90e6-b6d3f5b0087f Array 51e7a0d2-530b-11d4-b98a-008048da3034 BinaryDataQualifiers 73315712-166d-400d-adaf-287bd8f41b8d DateQualifiers e73e1337-53df-4b30-a78c-ee1e8cf30fc0 FixedMap 220455ea-6c85-4513-996f-bbe79ed07774 FixedStructure 3ee983d7-ace7-40f9-bb7e-2e916fcddd56 KeyAndValue 850afa6f-5244-482f-9729-d78ec65ff607 LocalStringType 87024738-fc2a-4436-ada1-df79d395c424 Map 3d48feae-a9c6-4c5a-a099-9eb6477630c6 NumberQualifiers f6f6ce00-392c-49ed-8c6e-4e0295fd4051 StringQualifiers a5e1773c-a947-455a-a2f7-c51736d3f2de Structure 4238019d-7e49-4fc9-91db-b6b951d5cf8e LocalFormattedStringType 608155a8-8202-46f8-970d-0e60b0a8f937',
    'app': 'ApplicationUsePurpose 1708fdaa-cbce-4289-b373-07a5a74bee91 ClientRunMode fbfe02dd-9471-44bb-bb4d-14899bdec0e5 CommandGroupCategory 6ab339d8-57d3-444c-ae7d-db59a10edd25 ErrorMessageDisplayVariant 8213cd66-18e3-499b-a14a-892a3551016c ErrorReportingMode a864ee9d-54f8-442a-aa3c-1a318b364ca3 MobileApplicationFunctionalities 25e2ebec-dd16-41d7-9b0e-84070e358933 RequiredMobileApplicationPermissions e4c53f94-e5f7-4a34-8c10-218bd811cae1 StandardGlobalSearchType 4efa673f-ce9a-4830-9e57-b1e0b77e21c9 AllowedIncomingShareRequestType f251d17e-94e0-4f9b-974e-d642cf9cb6e4 ChoiceParameterItem 1a6a9f56-37a8-4f00-bb61-7b013e77e2bf ChoiceParameterLink e03f978d-f84c-4a0a-a155-b01cfbc2eaed ChoiceParameterLinks b76a58b9-2a56-4e46-bb31-8e04ad9f31ae ChoiceParameters f2eaae14-91a7-47b9-9d69-097877f41580 ClientDisplayInformation 686a0e1d-8946-4583-b31c-0b39aa16a6ac ColorConvertationHelper b4374442-9641-4461-b08c-aea597ec6b79 ErrorMessageTexts 1e96cbf6-3c7f-4911-b6cf-3d5f9d230409 ErrorMessagesTexts 19dcfc7b-b881-4c51-9534-310d9f6144ba ErrorOnStartupProcessingSettings bf26757f-0c46-405d-b159-5be66262dae2 ErrorProcessingSettings 713f95f7-f3e1-416d-b629-4ef4647e08e7 GlobalSearchHistory 31b7d045-28e3-45ed-b21d-b1a6355a52f1 MobileApplicationURL 75978d46-0060-4051-9c7e-ee13dd829d2b RequiredPermissions 2846ea01-37b6-42f6-8792-0308ccfe69d9 SearchBlock 48ee1557-efb0-4efe-96ea-c6f756ae26d4 SettingsChoice 82df39cd-389f-4861-ac04-dc26aa790071 TypeLink 9ad557b1-249e-48dc-824b-3e149ecf10a6 UsedFunctionality aa9d335d-f181-4392-9f1b-e50d7a0a6731',
    'cmi http://v8.1c.ru/8.2/managed-application/cmi': 'CommandParameterUseMode f3b0df4a-c1d2-4958-9051-eafc327f2de1',
    '*dl http://v8.1c.ru/8.2/managed-application/dynamic-list': 'DynamicalListGroupRow 7c2a069c-8bdf-4e87-8ec0-1747f7f100f8 SearchHistory a92a9892-86ab-48d1-91c6-754a3c40bfa5 TableExtensionSettings ee14dadc-2501-4357-abbb-2d1da562fa38 ULSettingsSourceFormCreationParam 7f5e1e60-2bf0-4850-8bec-2726d5902341',
    'dld http://v8.1c.ru/8.2/managed-application/dynamic-list-data': 'DynamicListKeyType 7c0e8fa7-4c11-43f0-b1da-328362d39507 CellAppearance cc281d4f-f769-4739-b467-a88c24a21d91 RowKey 4cd6d657-e62c-48ea-b49b-b0732e7994ac',
    'mng http://v8.1c.ru/8.2/mngsrv/ws': 'AdditionalShowMode fa9249cf-8ee9-4edf-a929-80894d86a70c RepresentableDocumentBatchFileType cb662655-d7c2-4f89-977b-73a7fb4aed78 StateDisplayVariant 546b6dd7-b2df-4105-9210-b746b73ac99c',
    '*mng http://v8.1c.ru/8.2/mngsrv/ws': 'DCSAvailableSettingsInfoCache 055ccd1e-a7ea-48c5-a671-25658e83c5b7 RepresentableDocumentBatch 250fd411-810b-432b-8b81-65560d2e166e ShowState b5b4707e-5114-4686-baa2-cbae36bc93b3 TFInDescription 47460902-dced-4feb-aa4d-b0ed3ff50e3a TFOutDescription f1f41133-f6b0-4bf6-9732-8eecb5f3c148 ULTableSettings e31a3e09-ef9e-4306-b871-ec38f47504ce',
    'd5p1 http://v8.1c.ru/8.3/dbcopies': 'UsedDatabaseCopies 3bf0d9bc-bbb9-45f3-a7ec-81bcc2df8384 UsedDatabaseCopy fd7bf020-7528-468f-938b-fcb11c6d1112',
    'us http://v8.1c.ru/8.2/managed-application/user-settings': 'AddInSettings ff52b391-8ffd-4a3f-9351-e62f71a3b78f ClientSettings c2884475-436b-4b59-9fc6-98d34c0cf3d5 ComparisonSettings ceb3a618-3321-4d78-8354-60f4018740f8 HelpSettings f3cae74e-d0e4-4d3f-a607-f9a49ffe1cc3 PrintSettings 168edd95-ceca-4b47-99a2-86b6299ce195 WindowSettings 63a2bd5a-67e3-40d1-86dd-c52a31209da2',
    'mxl http://v8.1c.ru/8.2/data/spreadsheet': 'DimensionAttributePlacementType aa4fe927-51c0-420e-8104-3ad37e1a2006 DimensionPlacementType 44109548-bda9-4408-81ca-79a610a009a0 DuplexPrintingType 515ce19b-9026-4456-bead-f4357ff819ab PageOrientation 718a30b3-7279-4740-a75c-bb951a087880 PagePlacementAlternation 299b9960-7d0d-4745-a0df-26c78b107093 PictureSize 11e6aa40-663f-11d5-a3be-0050bae0a776 PivotTableLinesShowType 11eeaf93-3c32-41c8-a63b-5c03077b2dc7 PrintAccuracy 77197b6b-ceb5-400d-a6f3-597694ef98ad SpreadsheetDocumentAreaFillType 6d777cfc-25a4-4791-a35f-da85036a2377 SpreadsheetDocumentCellAreaType 4ad301a4-77df-4721-b7ec-12a1d96b2963 SpreadsheetDocumentCellHighlightMode e8ca4bef-e496-42ed-b7ea-435b8076d492 SpreadsheetDocumentDetailUse 5bbc5ff8-8a7e-4451-92db-eef34389c3a2 SpreadsheetDocumentDrawingType 1f0ff470-15b7-47b4-b112-bf948e2e0151 SpreadsheetDocumentEditableCellShowType 5cd96ed6-fc87-47ce-aea2-45a302c6dc81 SpreadsheetDocumentFileType 0c3ff22d-327e-4a42-957a-5d4843e622e8 SpreadsheetDocumentGroupHeaderPlacement 137b3efa-85d2-46b5-accd-167151436c12 SpreadsheetDocumentPatternType 2f866e03-7374-4cc6-bc99-bc295d4d1711 SpreadsheetDocumentPointerType 1af5cce3-b487-4049-b0a3-96a5e0a6613c SpreadsheetDocumentSavedPicturesDensity ca6137ba-3109-4da9-a2c2-14f35a40bf10 SpreadsheetDocumentStepDirectionType 08d0b862-1233-4bf2-aae0-ce3988ed4284 SpreadsheetDocumentTextPlacementType b268057c-d7a7-4b99-8191-3f8538adb4bb StandardAppearance 81b8d0f5-6e5d-4985-95d9-edcd3570bffe TextPositionRelativeToPicture 03d986be-8b13-49cc-8b13-41b5c110fb94 PivotTable 6c8a5575-619d-4e50-abff-a217c17c283a PrintSettings 3646265f-919a-4293-9fbd-c64c4a00095c',
    'pdfdoc http://v8.1c.ru/8.3/data/pdf': 'PDFAttachmentRelationshipType 18c4aaf0-5a87-4f1c-8ead-da61c3fa1217 PDFDocumentFileType 7bde6fd7-2b26-4785-8c97-26147b22c16f PDFModificationAccessPermissions db3291a0-bc8d-467d-8793-0b34ca4a1cd4 PDFSignatureType d344d3d7-69f6-41f3-820f-9d9fd3035296 PDFAttachment 8e143726-d7a9-43cf-987b-b6143c258fc1 PDFAttachmentCollection 5077f1ae-d01c-43ab-8318-94b04227c72b',
    'd5p1 http://v8.1c.ru/8.2/data/graphscheme': 'ArrowStyle ca6ed495-58e2-4c34-880b-68e15c49b14d ConnectorLineType ff088700-fcac-4a72-ad28-aada8e61ed52 ConnectorTextLocation 1ba2aadf-bb02-440e-a7de-def03a041022 FitPageMode 87ed61fe-9809-4888-9630-e098411a2c48 GraphicalSchemaGridDrawMode 05a674a6-f59f-4701-9d60-bf2fc0933819 GraphicalSchemaItemPictureLocation dcdfce56-e1b1-4a4e-bb83-1c4b3b62d76c GraphicalSchemaShapes bdb9489b-4245-44fb-810d-3d8094d8e62e',
    'v8ui': 'AutoSeriesSeparation def9480a-6191-4d87-87db-05525158c3ad ChartColorPalette a0897a7a-5261-45b3-b5ec-96ac21a7592e ChartLabelType 214b651c-315e-4f32-a567-d40e0ac7e85b ChartLabelsOrientation 20d29ee0-00a7-48da-b4ac-2708d4c05dfd ChartLineType fc86d767-22c2-4fa4-ad7d-7317295383f8 ChartType 5878e725-50de-4998-b589-3c56ea63e735 ControlBorderType 9b9170c8-87a0-4ab9-b17a-2359432d3873 FontType 71be5c1b-80a3-4af8-a513-bcb1809976ac Key 69cf4252-8759-11d5-bf7e-0050bae2bc79 PictureFormat 98d29f48-b189-4aa2-b5fd-ecbdb1effc7f PivotChartType 4d5a8344-6831-466c-9b90-0982241b03e1 SpreadsheetDocumentCellLineType f995d69c-6b41-4f29-aace-0411364efad9 SpreadsheetDocumentDrawingLineType c3481c23-8545-4dae-91bb-2aaa019fc463 TextDirection edfba7a4-8deb-4abf-827a-4089b749c07a TextEncoding 7f714470-06af-4a4a-9c95-462f8ba5e2ed UseOutput 16ea9312-efce-4546-9ed1-ecddc88ef3bb Border 4d10ca00-111a-4d43-9c96-92cd773716de GaugeChartQualityBand f22a1ea4-6bdf-4ef2-a532-f19825c99315 GaugeChartQualityBands 13c2d22c-8fbe-40a2-88b1-94e32ba39d2d Line 20da8ba7-aab3-445e-ae6b-6b206014abc9 ShortCutType 69cf4251-8759-11d5-bf7e-0050bae2bc79'
};
Object.keys(MORE_TYPES).forEach(function (key) {
    var set = key.charAt(0) === '*', head = key.replace('*', '').split(' '), list = MORE_TYPES[key].split(' ');
    for (var i = 0; i < list.length; i += 2) {
        var name = head[0] + ':' + list[i];
        (set ? TYPE_SETS : PLATFORM_TYPES)[list[i + 1]] = name;
        if (head[1]) TYPE_NS[name] = ' xmlns:' + head[0] + '="' + head[1] + '"';
    }
});
function byTypeId(map, id) {
    var key = String(id).toLowerCase();
    return Object.hasOwn(map, key) ? map[key] : null;
}
function namedTypeEntry(opts, id) {
    var own = opts.typeEntry && opts.typeEntry(id);
    if (own) return own;
    var name = (opts.typeName && opts.typeName(id)) || byTypeId(PLATFORM_TYPES, id);
    var set = byTypeId(TYPE_SETS, id);
    if (set) return ['v8:TypeSet', set];
    if (name && /^cfg:(DefinedType|Characteristic)\./.test(name)) return ['v8:TypeSet', name];
    return name ? ['v8:Type', name] : null;
}
function typeXml(ctx, w, pattern, wrap, wrapAttrs) {
    wrap = wrap || 'Type'; wrapAttrs = wrapAttrs || '';
    if (!Array.isArray(pattern) || !isStr(pattern[0]) || pattern[0].s !== 'Pattern') { ctx.note('тип ' + s(pattern)); return; }
    var lines = [], num = null, str = null, date = null, binary = null;
    if (pattern.length === 1) { w.empty(wrap, wrapAttrs); return lines; }
    /* the types in the pattern's order, the sets of types after them */
    var types = [], sets = [];
    pattern.slice(1).forEach(function (p) {
        var t = isStr(p[0]) ? p[0].s : '';
        if (t === 'S') {
            types.push(['v8:Type', 'xs:string']);
            str = [p.length > 1 ? String(p[1]) : '0', p.length > 2 && p[2] === '0' ? 'Fixed' : 'Variable'];
        } else if (t === 'N') {
            types.push(['v8:Type', 'xs:decimal']);
            num = [String(p[1] === undefined ? 0 : p[1]), String(p[2] === undefined ? 0 : p[2]), p[3] === '1' ? 'Nonnegative' : 'Any'];
        } else if (t === 'B') types.push(['v8:Type', 'xs:boolean']);
        else if (t === 'R' && (p.length === 1 || p.length === 3 && /^\d+$/.test(p[1]) && /^[01]$/.test(p[2]))) {
            types.push(['v8:Type', 'xs:base64Binary']);
            binary = [p[1] || '0', p[2] === '0' ? 'Fixed' : 'Variable'];
        }
        else if (t === 'L') types.push(['v8:Type', 'v8:Null']);
        else if (t === 'T') types.push(['v8:Type', 'v8:Type']);
        else if (t === 'D') {
            types.push(['v8:Type', 'xs:dateTime']);
            var f = isStr(p[1]) ? p[1].s : '';
            date = f === 'D' ? 'Date' : f === 'T' ? 'Time' : 'DateTime';
        } else if (t === '#') {
            var id = String(p[1]).toLowerCase();
            if (!UUID.test(id)) { ctx.note('TypeId: неверный идентификатор ' + id); return; }
            var entry = namedTypeEntry(ctx.opts, id) || ['v8:TypeId', id];
            (entry[0] === 'v8:TypeSet' ? sets : types).push(entry);
        } else ctx.note('тип ' + s(p));
    });
    /* an external file dumped out of its configuration (Designer in an empty base): a type it cannot resolve is dropped, and an
     * empty description becomes the default type of a new attribute (opts.unresolvedType: the string's length; an object's attribute 10,
     * a form's unlimited — ExchangeModule_ERP24, Diadoc, АктБракаССЗ) */
    if (ctx.opts.unresolvedType != null && types.some(function (e) { return e[0] === 'v8:TypeId'; })) {
        types = types.filter(function (e) { return e[0] !== 'v8:TypeId'; });
        /* 'none': a description that is no attribute's type (a value list's item type) stays empty (ОтчетПоСпецификациям) */
        if (!types.length && !sets.length && ctx.opts.unresolvedType !== 'none') { types.push(['v8:Type', 'xs:string']); str = [String(ctx.opts.unresolvedType), 'Variable']; }
    }
    if (!types.length && !sets.length) { w.empty(wrap, wrapAttrs); return lines; }
    w.open(wrap, wrapAttrs);
    /* named types before the ones the platform can only give by id */
    types = types.filter(function (e) { return e[0] !== 'v8:TypeId'; }).concat(types.filter(function (e) { return e[0] === 'v8:TypeId'; }));
    types.concat(sets).forEach(function (e) {
        // A namespace without a prefix of its own is named by the depth of the element: d5p1 at an attribute, d7p1 at its column.
        var depth = 'd' + (w.d + 1) + 'p1';
        w.leaf(e[0], e[1].replace(/^d\dp1(?=:)/, depth), TYPE_NS[e[1]] && TYPE_NS[e[1]].replace(/^ xmlns:d\dp1(?==)/, ' xmlns:' + depth));
    });
    if (num) { w.open('v8:NumberQualifiers'); w.leaf('v8:Digits', num[0]); w.leaf('v8:FractionDigits', num[1]); w.leaf('v8:AllowedSign', num[2]); w.close('v8:NumberQualifiers'); }
    if (str) { w.open('v8:StringQualifiers'); w.leaf('v8:Length', str[0]); w.leaf('v8:AllowedLength', str[1]); w.close('v8:StringQualifiers'); }
    if (date) { w.open('v8:DateQualifiers'); w.leaf('v8:DateFractions', date); w.close('v8:DateQualifiers'); }
    if (binary) { w.open('v8:BinaryDataQualifiers'); w.leaf('v8:Length', binary[0]); w.leaf('v8:AllowedLength', binary[1]); w.close('v8:BinaryDataQualifiers'); }
    w.close(wrap);
    return lines;
}

/* [9] the fields saved with the form: {0, n, path…}; {0} the attribute
 * itself, {1, {0, member}} a member of it; sorted by name as ibcmd writes */
function saveXml(ctx, w, r) {
    var v = r[9];
    if (!Array.isArray(v) || !(+v[1] > 0)) return;
    var name = isStr(r[3]) ? r[3].s : '', fields = [];
    // The object of any report (a common form's) has no name of its own in the configuration.
    var anyReport = Array.isArray(r[5]) && JSON.stringify(r[5]).indexOf('"1dd6fdb9-553d-40d4-b2d1-c7fc31f497bb"') > 0 && r[5].length === 2;
    var report = anyReport ? ['cfg:ReportObject'] : /^cfg:ReportObject(?:\.([^.]+))?$/.exec(attrTypeName(ctx, { rec: r }));
    for (var i = 0; i < +v[1]; i++) {
        var p = v[2 + i];
        if (!Array.isArray(p)) continue;
        if (p.length === 1 && p[0] === '0') { fields.push(name); continue; }
        if (constantMember(ctx, p)) continue;
        if (p.length === 2 && Array.isArray(p[1]) && p[1].length === 2 && p[1][0] === '0' && UUID.test(p[1][1])) {
            var memberName = report && report[1] && ctx.opts.refName && ctx.opts.refName(p[1][1]);
            // Keep the UUID of a saved member the attribute's own type cannot name.
            if (foreignMember(ctx, { rec: r }, p[1][1]) || report && (!memberName || !memberName.startsWith('Report.' + report[1] + '.Attribute.'))) {
                fields.push(String(r[1][0]) + '/' + p[1].join(':'));
                continue;
            }
        }
        /* a path from the attribute, as a data path: a standard field of the attribute's own type (a record manager's Period) */
        var full = ctx.attrs[String(r[1][0])] !== undefined && /^\d+$/.test(String(p[0])) ? dataPath(ctx, [String(+p[0] + 1), [String(r[1][0])]].concat(p.slice(1))) : null;
        if (full) { fields.push(full); continue; }
        var parts = [name], raw = [];
        for (var k = 1; k < p.length; k++) {
            var m = ctx.opts.member ? ctx.opts.member(p[k], p[k - 1]) : null;
            raw.push(Array.isArray(p[k]) ? p[k].join(':') : String(p[k]));
            parts.push(m);
        }
        /* unnamed: the cells after the attribute's id (`1000001/0:uuid`; not the length of the path) */
        fields.push(parts.indexOf(null) < 0 ? parts.join('.') : String(r[1][0]) + '/' + raw.join('/'));
    }
    fields.sort();
    w.open('Save');
    fields.forEach(function (f) { w.leaf('Field', f); });
    w.close('Save');
}
/* {9,{id},0,"Name",{Title},{"Pattern",…},View,Edit,…,{Save}[9],Main[10],SavedData[11],FillCheck[12],columns[13]…} */
/* the properties of a dynamic list, "Key",{kind, value}… in its record */
function listProps(rec) {
    var out = {};
    (function walk(a) {
        for (var i = 0; i < a.length; i++) {
            if (Array.isArray(a[i])) { walk(a[i]); continue; }
            if (isStr(a[i]) && Array.isArray(a[i + 1]) && /^[A-Z][A-Za-z0-9]+$/.test(a[i].s) && !(a[i].s in out)) out[a[i].s] = a[i + 1];
        }
    })(rec);
    return out;
}
/* the list's ServerState: 10 bytes of header and the XML of <UniversalListServerOnlyState>; its fields of the data set (as lines) */
/* ctx given: the query's parameters too */
/* the state's stream comes in blocks of up to 32 KB, from offset 6: a mark and the length before each, inside the text: 0x9a a length of one byte, else of two; the bytes as they are where the walk does not reach the end */
function serverStateBlocks(b) {
    var i = 6, parts = [], total = 0;
    while (i + 2 <= b.length) {
        var head = b[i] === 0x9a ? 2 : 3, n = head === 2 ? b[i + 1] : b[i + 1] | (b[i + 2] << 8);
        if (!n || i + head + n > b.length) break;
        parts.push(b.subarray(i + head, i + head + n));
        total += n;
        i += head + n;
    }
    if (parts.length < 2 || b.length - i > 4) return b;
    var out = new Uint8Array(total), at = 0;
    parts.forEach(function (x) { out.set(x, at); at += x.length; });
    return out;
}
function serverStateText(p) {
    var st = p.ServerState;
    if (!st || !isStr(st[1])) return null;
    var bytes;
    try { bytes = b64bytes(st[1].s); } catch (e) { return null; }
    bytes = serverStateBlocks(bytes);
    var text = '';
    try { text = typeof TextDecoder === 'function' ? new TextDecoder('utf-8').decode(bytes) : Buffer.from(bytes).toString('utf8'); } catch (e) { return null; }
    var at = text.indexOf('<UniversalListServerOnlyState');
    return at < 0 ? null : text.slice(at);
}
/* the calculated fields of a list: fields of its data set whatever the query or the table has */
function serverStateCalculated(p) {
    var text = serverStateText(p), out = null, re = /<ExpressionField[^>]*>\s*<dcssch:dataPath>([^<]*)</g, m;
    while (text && (m = re.exec(text))) (out ||= {})[m[1]] = true;
    return out;
}
/* Appearance and input parameters use the core namespace declared on the form. */
function serverStateFieldSettings(ctx, lines) {
    var out = [], body = null, end, appearance;
    lines.forEach(function (line) {
        if (body && line === end) {
            var foreignDefault = !appearance && body.some(function (item) {
                return / xmlns="(?!http:\/\/v8\.1c\.ru\/8\.1\/data-composition-system\/core")/.test(item);
            });
            var settings = foreignDefault ? body : settingsTags(appearance ? ctx : null, body, appearance ? 'dcsset' : '');
            if (!appearance && !foreignDefault) {
                var scriptVariant = ctx?.opts.scriptVariant;
                if (scriptVariant === 'Russian' || scriptVariant === 'English') {
                    var typeLink = scriptVariant === 'Russian' ? 'СвязьПоТипу' : 'TypeLink';
                    settings = settings.map(function (item) {
                        return item.replace(/(<dcscor:parameter>)(?:TypeLink|СвязьПоТипу)(<\/dcscor:parameter>)/g, '$1' + typeLink + '$2');
                    });
                }
            }
            out.push.apply(out, settings);
            body = null;
        }
        if (body) { body.push(line); return; }
        out.push(line);
        var open = /^(\t*)<dcssch:(appearance|inputParameters)>$/.exec(line);
        if (open) { body = []; end = open[1] + '</dcssch:' + open[2] + '>'; appearance = open[2] === 'appearance'; }
    });
    return body ? lines : out;
}
function serverStateField(ctx, lines) {
    var inType = false;
    var ordered = ctx ? orderServerStateTypes(lines) : lines;
    return serverStateFieldSettings(ctx, ordered).map(function (line) {
        if (/^\t*<dcssch:valueType>$/.test(line)) inType = true;
        if (/^\t*<\/dcssch:valueType>$/.test(line)) inType = false;
        if (!inType || !ctx) return line;
        var id = /^(\t*)<TypeId xmlns="http:\/\/v8\.1c\.ru\/8\.1\/data\/core">([^<]*)<\/TypeId>$/.exec(line);
        return id && serverStateNamedType(ctx, id[1], id[2]) || line;
    });
}
/* <ExpressionField xsi:type="dcssch:CalculatedField"> is written as <CalculatedField>: its direct children in the schema namespace, what they hold without a prefix */
function serverStateCalculatedField(ctx, body) {
    var out = ['\t<CalculatedField>'];
    serverStateField(ctx, body).forEach(function (l) {
        var m = /^\t\t<(\/?)dcssch:(\w+)([\s\S]*)$/.exec(l);
        if (m) {
            if (!ctx.opts.noDcssch) out.push(l);
            else out.push('\t\t<' + m[1] + m[2] + (m[1] ? '' : ' xmlns="' + DCS_SCHEMA + '"') + m[3].split('</dcssch:').join('</'));
            return;
        }
        out.push(ctx.opts.noDcssch ? l.replace(/<(\/?)dcssch:/g, '<$1') : l);
    });
    out.push('\t</CalculatedField>');
    return out;
}
function serverStateFields(p, ctx) {
    var text = serverStateText(p);
    if (text === null) return null;
    /* Designer writes a quotation mark of a value as it is, however the saved state holds it */
    text = text.replace(/<[^<>]*>|&quot;/g, function (part) { return part === '&quot;' ? '"' : part; });
    var parts = text.split(/(\r?\n)/), lines = [], out = [], cur = null, par = null, calc = null;
    for (var i = 0; i < parts.length; i += 2) {
        var line = parts[i];
        var expression = /^\t\t<dcssch:(expression|presentationExpression)(?=[ >])/.exec(line);
        if (expression) {
            // Preserve indentation and line endings inside the expression value.
            var close = '</dcssch:' + expression[1] + '>';
            while (i + 2 < parts.length && line.indexOf(close) < 0) {
                line += parts[i + 1] + parts[i + 2];
                i += 2;
            }
        }
        lines.push(line);
    }
    lines.forEach(function (l) {
        if (/^\t<Field[ >]/.test(l)) cur = [];
        if (cur) cur.push(l);
        if (cur && l === '\t</Field>') { out.push(serverStateField(ctx, cur)); cur = null; }
        if (ctx && !cur && !calc && /^\t<ExpressionField[ >]/.test(l)) { calc = []; return; }
        if (calc && l === '\t</ExpressionField>') { out.push(serverStateCalculatedField(ctx, calc)); calc = null; return; }
        if (calc) { calc.push(l); return; }
        if (ctx && !cur && !par && /^\t*<Parameter[ >]/.test(l)) { par = []; return; }
        if (par && l === '\t</Parameter>') { var pb = serverStateParameter(ctx, par); if (pb) out.push(pb); par = null; return; }
        if (par) par.push(l);
    });
    return out;
}
/* a parameter of the list's query: <Parameter xsi:type="dcssch:Parameter"> with dcssch: children is
 * written as <Parameter> with children in the schema namespace, its value types under v8: (a TypeId by its name) */
var DCS_SCHEMA = 'http://v8.1c.ru/8.1/data-composition-system/schema', V8_CORE = 'http://v8.1c.ru/8.1/data/core';
function serverStateNamedType(ctx, indent, id) {
    var type = namedTypeEntry(ctx.opts, id);
    if (!type) return null;
    /* A defined type is written by ID in the server state and in the form. */
    if (/^cfg:DefinedType\./.test(type[1])) return indent + '<v8:TypeId>' + id + '</v8:TypeId>';
    return indent + '<' + type[0] + (TYPE_NS[type[1]] || '') + '>' + type[1] + '</' + type[0] + '>';
}
/* The server cache groups primitive types first. The form XML interleaves
 * them with TypeIds. These prefixes bound the native positions of string and
 * decimal, as for composite ordinary-form columns. Keep the stored sequence
 * when a reference falls inside an unverified prefix or a type is unknown. */
var SERVER_STATE_TYPE_SLOTS = { 'xs:string': '9b', 'xs:decimal': 'b0' };
function orderServerStateTypes(body) {
    var start = body.indexOf('\t\t<dcssch:valueType>');
    if (start < 0) return body;
    var members = [], primitives = new Set(), refs = [];
    var member = /^\t{3}<(Type|TypeId) xmlns="http:\/\/v8\.1c\.ru\/8\.1\/data\/core">([^<]+)<\/\1>$/;
    var end = start + 1;
    for (; end < body.length; end++) {
        var line = body[end], match = member.exec(line);
        if (!match) break;
        var value = match[2], key = match[1] === 'TypeId' ? (UUID.test(value) ? value.toLowerCase() : null) :
            (Object.hasOwn(SERVER_STATE_TYPE_SLOTS, value) ? SERVER_STATE_TYPE_SLOTS[value] : null);
        if (!key) return body;
        if (match[1] === 'TypeId') refs.push(key);
        else primitives.add(key);
        members.push([key, line]);
    }
    if (!primitives.size || !refs.length || refs.some(function (id) { return primitives.has(id.slice(0, 2)); }) ||
        !/^\s*<(?:\/dcssch:valueType>|(?:String|Number)Qualifiers[ >])/.test(body[end] || '')) return body;
    members.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
    return body.slice(0, start + 1).concat(members.map(function (entry) { return entry[1]; }), body.slice(end));
}
function serverStateParameter(ctx, body) {
    var out = ['\t<Parameter>'], inType = false, ok = true;
    orderServerStateTypes(body).forEach(function (l) {
        var empty = /^(\t\t<dcssch:value)(?: xmlns:([\w.-]+)="http:\/\/v8\.1c\.ru\/8\.1\/data-composition-system\/core")? xsi:type="([\w.-]+):DesignTimeValue"\/>$/.exec(l);
        if (empty && (empty[2] || 'dcscor') === empty[3]) l = empty[1] + ' xsi:nil="true"/>';
        var m = /^\t\t<(\/?)dcssch:(\w+)(.*)$/.exec(l);
        if (m) {
            inType = !m[1] && m[2] === 'valueType' && !/\/>$/.test(m[3]);
            if (m[1] && m[2] === 'valueType') inType = false;
            /* a root that declares the schema namespace keeps its prefix */
            if (!ctx.opts.noDcssch) out.push(l);
            else out.push('\t\t<' + m[1] + m[2] + (m[1] ? '' : ' xmlns="' + DCS_SCHEMA + '"') + m[3].split('</dcssch:').join('</'));
            return;
        }
        if (inType) {
            var t = /^(\t+)<TypeId xmlns="([^"]*)">([^<]*)<\/TypeId>$/.exec(l);
            if (t) {
                var named = t[2] === V8_CORE && (serverStateNamedType(ctx, t[1], t[3]) ||
                    UUID.test(t[3]) && t[1] + '<v8:TypeId>' + t[3] + '</v8:TypeId>');
                if (named) out.push(named); else ok = false;
                return;
            }
            /* a type name without a prefix is in that default namespace too: <Type xmlns="…core">UUID</Type> is v8:UUID (ЗУП 8.5) */
            var bare = /^(\t+<Type xmlns=")([^"]*)(">)(\w+)(<\/Type>)$/.exec(l);
            if (bare && bare[2] === V8_CORE) l = bare[1] + bare[2] + bare[3] + 'v8:' + bare[4] + bare[5];
            l = l.split(' xmlns="' + V8_CORE + '"').join('').replace(/<(\/?)(\w+)([ >\/])/g, '<$1v8:$2$3');
        }
        out.push(l);
    });
    out.push('\t</Parameter>');
    if (!ok) { ctx.note('параметр динамического списка: тип'); return null; }
    return out;
}
/* a block of lines from a settings XML: the namespaces the form root declares are used under the root's prefixes (xmlns:d3p1="…/core" → v8:) */
var ROOT_PREFIX = { 'http://v8.1c.ru/8.1/data/core': 'v8', 'http://v8.1c.ru/8.1/data-composition-system/core': 'dcscor', 'http://v8.1c.ru/8.1/data-composition-system/settings': 'dcsset', 'http://www.w3.org/2001/XMLSchema': 'xs', 'http://v8.1c.ru/8.1/data/enterprise/current-config': 'cfg', 'http://v8.1c.ru/8.1/data/enterprise': 'ent', 'http://v8.1c.ru/8.1/data/ui': 'v8ui', 'http://v8.1c.ru/8.3/xcf/readable': 'xr', 'http://v8.1c.ru/8.1/data/ui/fonts/system': 'sys', 'http://v8.1c.ru/8.1/data/ui/colors/web': 'web', 'http://v8.1c.ru/8.1/data/ui/colors/windows': 'win', 'http://v8.1c.ru/8.1/data/ui/style': 'style' };
ROOT_PREFIX['http://v8.1c.ru/8.2/managed-application/logform'] = 'lf';
/* the prefix declarations of a root line, as a line of their own for rootPrefixes */
function rootDecls(line) { return '<_' + ((line || '').match(/ xmlns:[A-Za-z][A-Za-z0-9]*="[^"]*"/g) || []).join('') + '>'; }
function rootPrefixes(lines, v85) {
    var re = / xmlns:([A-Za-z][A-Za-z0-9]*)="([^"]*)"/g, map = {};
    function known(uri) {
        return v85 && uri === 'http://v8.1c.ru/8.1/data/ui/colors/palette' ? 'pal' : ROOT_PREFIX[uri];
    }
    return lines.map(function (l) {
        /* a prefix means what its latest declaration says: siblings declare one name for different namespaces.
           Under the root's own prefix too: the declaration goes, the root has it */
        var m;
        while ((m = re.exec(l))) { var prefix = known(m[2]); if (prefix) map[m[1]] = prefix; else delete map[m[1]]; }
        var keys = Object.keys(map);
        if (!keys.length) return l;
        l = l.replace(re, function (all, p, uri) { return known(uri) ? '' : all; });
        /* a value of a qualified name too (>web:Gainsboro<) */
        return l.replace(new RegExp('(^|[<\\s"/>])(' + keys.join('|') + '):', 'g'), function (all, before, p) { return before + map[p] + ':'; });
    });
}
function localTypesPrefix(line, depth) {
    var types = / xmlns:(d\d+p\d+)="http:\/\/v8\.1c\.ru\/8\.2\/data\/types"/.exec(line);
    if (!types) return line;
    var prefix = 'd' + (depth + /^\t*/.exec(line)[0].length + 1) + 'p1';
    return line.replace('xmlns:' + types[1] + '=', 'xmlns:' + prefix + '=')
        .replace(new RegExp('(^|[<\\s"\/>])' + types[1] + ':', 'g'), '$1' + prefix + ':');
}
/* the parts of the list's settings kept as XML blobs ({"#", uuid, #b64}): root name → lines of the part as the form writes it (dcsset: prefixes);
 * only parts with items are taken, the empty ones are the defaults */
/* settings XML under the form's prefixes: its own tags are dcsset:, an element in the default namespace of the core with what is inside it dcscor:; a colour of the configuration is kept by its id */
function settingsTags(ctx, lines, defaultPrefix) {
    var core = null;
    /* a 2.22 extension form keeps a style the extension does not declare by its id (конфигурация Б: РесурсныеСпецификации, a parent style) */
    var refName = ctx && (ctx.opts.ext && ctx.opts.version === '2.22' && ctx.opts.localRefName || ctx.opts.refName);
    function styleName(id) {
        var n = refName && refName(id);
        return n ? 'style:' + n.split('.').pop() : null;
    }
    return lines.map(function (l) {
        var open = core ? null : /^(\t*)<([A-Za-z][A-Za-z0-9]*) xmlns="http:\/\/v8\.1c\.ru\/8\.1\/data-composition-system\/core"/.exec(l), closing = false;
        if (open) { l = l.replace(' xmlns="http://v8.1c.ru/8.1/data-composition-system/core"', ''); core = /\/>\s*$/.test(l) ? null : open[1] + '</' + open[2] + '>'; if (!core) closing = 'one'; }
        else if (core && l === core) { closing = true; }
        var prefix = core || closing === 'one' ? 'dcscor' : (defaultPrefix ?? 'dcsset');
        if (!prefix) return l;
        var x = l.replace(/<(\/?)([A-Za-z][A-Za-z0-9]*)(?=[ >\/])/g, '<$1' + prefix + ':$2').replace(/xsi:type="([A-Za-z][A-Za-z0-9]*)"/g, 'xsi:type="' + prefix + ':$1"')
            .replace(/>0:([0-9a-f-]{36})</, function (m, id) { var name = styleName(id); return name ? '>' + name + '<' : m; })
            .replace(/(xsi:type="v8ui:Color">)style:([^<]+)</, function (m, head, name) {
                var exists = ctx && ctx.opts.styleItemExists;
                return exists && !exists(name) ? head + 'auto<' : m;
            })
            .replace(/ref="0:([0-9a-f-]{36})"/, function (m, id) { var name = styleName(id); return name ? 'ref="' + escAttr(name) + '"' : m; });
        if (closing === true) core = null;
        return x;
    });
}
var SETTINGS_ROOTS = { Filter: 'dcsset:filter', DataParameterValues: 'dcsset:dataParameters', Order: 'dcsset:order',
    ConditionalAppearance: 'dcsset:conditionalAppearance', GroupItems: 'dcsset:groupItems' };
/* the XML text of a settings part kept as a value {#, type, base64}; null when there is none */
function settingsPartXml(v) {
    if (!Array.isArray(v) || !v[2] || v[2].b64 === undefined) return null;
    try { var bytes = b64bytes(v[2].b64); return (typeof TextDecoder === 'function' ? new TextDecoder('utf-8').decode(bytes) : Buffer.from(bytes).toString('utf8')).replace(/^﻿/, ''); } catch (e) { return null; }
}
/* The right-hand side IN (&Parameter) is a collection. An unused
 * collection parameter has no value in the readable settings. */
function listCollectionParameters(query) {
    var names = new Set();
    query = query.replace(/"(?:""|[^"])*"|\/\/[^\r\n]*/g, '');
    for (var match of query.matchAll(/(?:^|[^\p{L}\p{N}_.])(?:В|IN)\s*\(\s*&([\p{L}_][\p{L}\p{N}_]*)\s*\)/giu)) {
        names.add(match[1].toLowerCase());
    }
    return names;
}
function unusedCollectionValue(line, index, lines, names) {
    var value = /^(\t+)<dcscor:value xsi:nil="true"\/>$/.exec(line);
    if (!value) return false;
    var indent = value[1], parent = indent.slice(1);
    var name = /^\t+<dcscor:parameter>([\p{L}_][\p{L}\p{N}_]*)<\/dcscor:parameter>$/u.exec(lines[index - 1] || '');
    return name && names.has(name[1].toLowerCase()) &&
        lines[index - 3] === parent + '<dcscor:item xsi:type="dcsset:SettingsParameterValue">' &&
        lines[index - 2] === indent + '<dcscor:use>false</dcscor:use>' &&
        lines[index + 1] === parent + '</dcscor:item>';
}
function listDataParameterSettings(lines, fields, noDcssch) {
    if (!lines?.length || !fields) return lines;
    var prefix = noDcssch ? '' : 'dcssch:';
    var ns = noDcssch ? ' xmlns="' + DCS_SCHEMA + '"' : '';
    var scalarRefs = new Set();
    fields.forEach(function (block) {
        if (block[0] !== '\t<Parameter>') return;
        var start = block.indexOf('\t\t<' + prefix + 'valueType' + ns + '>');
        // A hidden parameter of any type without a value is left out as well (УХ: ФормаПодбораЗаявок).
        var untyped = start < 0 && block.includes('\t\t<' + prefix + 'value' + ns + ' xsi:nil="true"/>') &&
            block.includes('\t\t<' + prefix + 'useRestriction' + ns + '>true</' + prefix + 'useRestriction>');
        if (!untyped && (start < 0 || !/^\t{3}<v8:Type>cfg:\w+Ref\.[^<]+<\/v8:Type>$/.test(block[start + 1]) ||
            block[start + 2] !== '\t\t</' + prefix + 'valueType>') ||
            block.includes('\t\t<' + prefix + 'valueListAllowed' + ns + '>true</' + prefix + 'valueListAllowed>')) return;
        var nameTag = '\t\t<' + prefix + 'name' + ns + '>';
        var name = block.find(function (line) { return line.startsWith(nameTag); });
        if (name) scalarRefs.add(name.slice(nameTag.length, name.indexOf('<', nameTag.length)).toLowerCase());
    });
    if (!scalarRefs.size) return lines;
    // The export omits a disabled scalar reference with no value. Collection settings keep their item.
    var xml = lines.join('\n').replace(/^(\t+)<dcscor:item xsi:type="dcsset:SettingsParameterValue">\n\1\t<dcscor:use>false<\/dcscor:use>\n\1\t<dcscor:parameter>([^<]+)<\/dcscor:parameter>\n(?:\1\t<dcscor:value xsi:nil="true"\/>\n)?\1<\/dcscor:item>\n/gm,
        function (item, indent, name) { return scalarRefs.has(name.toLowerCase()) ? '' : item; });
    return xml === '<dcsset:dataParameters>\n</dcsset:dataParameters>' ? ['<dcsset:dataParameters/>'] : xml.split('\n');
}
function settingsParts(ctx, rec, depth, query) {
    var out = {};
    (function walk(a) {
        for (var i = 0; i < a.length; i++) {
            var x = a[i];
            if (Array.isArray(x)) { walk(x); continue; }
            if (!x || typeof x !== 'object' || x.b64 === undefined) continue;
            var text;
            try { var bytes = b64bytes(x.b64); text = typeof TextDecoder === 'function' ? new TextDecoder('utf-8').decode(bytes) : Buffer.from(bytes).toString('utf8'); } catch (e) { continue; }
            text = text.replace(/^﻿/, '');
            var m = /^<\?xml[^>]*\?>\s*<([A-Za-z]+)\b/.exec(text);
            if (!m || !SETTINGS_ROOTS[m[1]] || out[m[1]]) continue;
            var lines = text.split(/\r?\n/).slice(1), body = [];
            if (/\/>$/.test(lines[0])) {
                out[m[1]] = [];
                continue;
            }
            for (var j = 1; j < lines.length && !/^<\/[A-Za-z]+>$/.test(lines[j]); j++) body.push(lines[j]);
            /* the prefixes the part's root declares are renamed too */
            var partDepth = depth + (m[1] === 'GroupItems' ? 1 : 0);
            out[m[1]] = rootPrefixes([rootDecls(lines[0])].concat('<' + SETTINGS_ROOTS[m[1]] + '>', settingsTags(ctx, body), '</' + SETTINGS_ROOTS[m[1]] + '>'), ctx && ctx.opts.v85).slice(1).map(function (line) {
                /* The namespace of primitive type names has a local prefix in Form.xml. */
                return localTypesPrefix(line, partDepth);
            }).map(function (line) {
                /* an empty picture is written in the readable namespace (ДО: v8ui:Picture stored, xr:Picture exported) */
                return line.replace(/^(\t*<dcscor:value) xsi:type="v8ui:Picture"\/>$/, '$1 xsi:type="xr:Picture"/>');
            });
            if (m[1] === 'DataParameterValues' && query) {
                var collections = listCollectionParameters(query);
                if (collections.size) out[m[1]] = out[m[1]].filter(function (line, index, lines) {
                    return !unusedCollectionValue(line, index, lines, collections);
                });
            }
        }
    })(rec);
    return out;
}
/* The settings of a chart attribute or drawing: read native cells in stream order
 * and write the elements in export order. */
var CHART_SCHEMA = {"types":{"seriesCurId":"ELong","pointsCurId":"ELong","isSeriesDesign":"EBoolean","realSeriesCount":"EInt","realExSeriesData":"ChartSeriesItem","isPointsDesign":"EBoolean","realPointCount":"EInt","curSeries":"EInt","curPoint":"EInt","chartType":"ChartType","circleLabelType":"ChartLabelType","labelsDelimiter":"EString","labelsLocation":"ChartLabelLocation","lbFormat":"LocalStringMapEntry","lbpFormat":"LocalStringMapEntry","labelsColor":"Color","labelsFont":"Font","transparentLabelsBkg":"EBoolean","labelsBkgColor":"Color","labelsBorder":"Border","labelsBorderColor":"Color","circleExpandMode":"CircleExpandMode","chart3Dcrd":"Chart3Dcrd","title":"LocalStringMapEntry","isShowTitle":"EBoolean","isShowLegend":"EBoolean","ttlBorder":"Border","ttlBorderColor":"Color","lgBorder":"Border","lgBorderColor":"Color","chBorder":"Border","chBorderColor":"Color","transparent":"EBoolean","bkgColor":"Color","isTrnspTtl":"EBoolean","ttlColor":"Color","isTrnspLeg":"EBoolean","legColor":"Color","isTrnspCh":"EBoolean","chColor":"Color","ttlTxtColor":"Color","legTxtColor":"Color","chTxtColor":"Color","ttlFont":"Font","legFont":"Font","chFont":"Font","isShowScale":"EBoolean","isShowScaleVL":"EBoolean","isShowSeriesScale":"EBoolean","isShowPointsScale":"EBoolean","isShowValuesScale":"EBoolean","vsFormat":"LocalStringMapEntry","xLabelsOrientation":"LabelsOrientation","scaleLine":"ChartLine","scaleColor":"Color","isAutoSeriesName":"EBoolean","isAutoPointName":"EBoolean","maxMode":"MaxSeriesMode","maxSeries":"EInt","maxSeriesPrc":"EInt","spaceMode":"SpaceMode","baseVal":"EBigDecimal","isOutline":"EBoolean","realPiePoint":"EInt","realStockSeries":"EInt","isLight":"EBoolean","isGradient":"EBoolean","isTransposition":"EBoolean","hideBaseVal":"EBoolean","dataTable":"EBoolean","dtVerLines":"EBoolean","dtHorLines":"EBoolean","dtHAlign":"HorizontalAlign","dtFormat":"LocalStringMapEntry","dtKeys":"EBoolean","paletteKind":"PaletteKind","animation":"ChartAnimation","rebuildTime":"ELong","isTransposed":"EBoolean","autoTransposition":"EBoolean","legendScrollEnable":"EBoolean","surfaceColor":"Color","radarScaleType":"RadarChartScaleType","gaugeValuesPresentation":"GaugeChartValuesPresentation","gaugeQualityBands":"GaugeChartQualityBands","beginGaugeAngle":"EInt","endGaugeAngle":"EInt","gaugeThickness":"EInt","gaugeLabelsLocation":"GaugeChartLabelsLocation","gaugeLabelsArcDirection":"EBoolean","gaugeBushThickness":"EInt","gaugeBushColor":"Color","autoMaxValue":"EBoolean","userMaxValue":"EDouble","autoMinValue":"EBoolean","userMinValue":"EDouble","elementsIsInit":"EBoolean","titleIsInit":"EBoolean","legendIsInit":"EBoolean","chartIsInit":"EBoolean","elementsChart":"DoubleRect","elementsLegend":"DoubleRect","elementsTitle":"DoubleRect","borderColor":"Color","border":"Border","dataSourceDescription":"EString","isDataSourceMode":"EBoolean","isRandomizedNewValues":"EBoolean","splineStrain":"EInt","translucencePercent":"EInt","funnelNeckHeightPercent":"EFloat","funnelNeckWidthPercent":"EFloat","funnelGapSumPercent":"EFloat","multiStageLinkLine":"ChartLine","multiStageLinkColor":"Color","valuesAxis":"ChartAxis","pointsAxis":"ChartAxis","titleAreaPlacement":"TitleAreaPlacement","id":"Uuid","color":"Color","line":"ChartLine","marker":"MarkerType","text":"LocalStringMapEntry","strIsChanged":"EBoolean","expand":"EBoolean","indicator":"EBoolean","colorPriority":"EBoolean","legendPlacement":"LegendPlacement","plotAreaPlacement":"PlotAreaPlacement"},"enums":{"ChartType":{"0":"Line","1":"Step","2":"Area","3":"StackedArea","4":"Column","5":"StackedColumn","6":"Column3D","7":"StackedColumn3D","8":"Bar","9":"StackedBar","10":"Bar3D","11":"StackedBar3D","12":"Pie","13":"Pie3D","14":"Stock","15":"OpenHighLowClose","16":"BarGraph","17":"CeilGraph","18":"TapeGraph","19":"PyramidGraph","20":"Waterfall","21":"WireframeSurface","22":"Surface","23":"ConvexSurface","24":"ConcaveSurface","25":"ShadedSurface","26":"StackedLine","27":"NormalizedArea","28":"NormalizedColumn","29":"NormalizedColumn3D","30":"NormalizedBar","31":"NormalizedBar3D","32":"Honeycomb","33":"RadarLine","34":"RadarArea","35":"RadarStackedLine","36":"RadarStackedArea","37":"RadarNormalizedArea","38":"Gauge","39":"Funnel","40":"Funnel3D","41":"NormalizedFunnel","42":"NormalizedFunnel3D","43":"Scatter","44":"Bubble","45":"Donut","46":"Donut3D"},"ChartLabelType":{"0":"None","1":"Series","2":"Value","3":"Percent","4":"SeriesPercent","5":"SeriesValue","6":"SeriesValuePercent","7":"ValuePercent","8":"Point","9":"PointPercent","10":"PointValue","11":"PointValuePercent","12":"SeriesPoint","13":"SeriesPointPercent","14":"SeriesPointValue","15":"SeriesPointValuePercent","16":"ValueSize","17":"SeriesSize","18":"SeriesValueSize","19":"SeriesPointSize","20":"SeriesPointValueSize","21":"PointSize","22":"PointValueSize"},"ChartLabelLocation":{"0":"Edge","1":"Center","2":"EdgeInside","3":"EdgeAuto","4":"Auto","5":"TopLeft","6":"BottomRight","7":"TopRight","9":"TopAndLeftSpecified","10":"EmptySpace"},"CircleExpandMode":{"0":"None","1":"All","2":"Maximum","3":"Minimum"},"Chart3Dcrd":{"0":"SouthWest","1":"SouthEast"},"LabelsOrientation":{"0":"Horizontal","1":"Vertical","2":"Auto","3":"CustomAngle"},"MaxSeriesMode":{"0":"NotDefined","1":"Limited","2":"Percent"},"SpaceMode":{"0":"None","1":"Half","2":"Full"},"HorizontalAlign":{"0":"Left","1":"Center","2":"Right","3":"Justify","4":"Auto"},"PaletteKind":{"0":"Palette8","1":"Palette32","2":"Pastel","3":"Bright","4":"Soft","5":"Warm","6":"Cold","7":"Blue","8":"Orange","9":"Green","10":"Yellow","11":"Gray","12":"Custom","13":"Gradient","14":"Auto","15":"SoftAdaptive","16":"Rich"},"ChartAnimation":{"0":"Auto","1":"Use","2":"DontUse"},"RadarChartScaleType":{"0":"Circle","1":"Polygon"},"GaugeChartValuesPresentation":{"0":"Needle","1":"Sector"},"GaugeChartLabelsLocation":{"0":"AtScale","1":"InsideScale"},"TitleAreaPlacement":{"0":"Auto","1":"UseCoordinates","2":"LeftTop","3":"Top","4":"RightTop","5":"LeftBottom","6":"Bottom","7":"RightBottom","8":"None"},"MarkerType":{"0":"None","1":"Rect","2":"Circle","3":"Rhomb","4":"Auto","5":"Alternation","6":"GradientCircle","7":"AlphaGradientCircle"},"ChartLineType":{"0":"None","1":"Solid","2":"Dotted","3":"Dashed","4":"DashDotted","5":"DashDottedDotted"},"LegendPlacement":{"0":"Auto","1":"Left","2":"Right","3":"Top","4":"Bottom","5":"UseCoordinates","6":"None"},"PlotAreaPlacement":{"0":"Auto","1":"UseCoordinates","2":"EmptySpace"}}};
var CHART_ORDER = ('seriesCurId pointsCurId isSeriesDesign realSeriesCount realExSeriesData isPointsDesign realPointCount curSeries curPoint chartType circleLabelType labelsDelimiter labelsLocation lbFormat lbpFormat labelsColor labelsFont transparentLabelsBkg labelsBkgColor labelsBorder labelsBorderColor circleExpandMode chart3Dcrd title isShowTitle isShowLegend ttlBorder ttlBorderColor lgBorder lgBorderColor chBorder chBorderColor transparent bkgColor isTrnspTtl ttlColor isTrnspLeg legColor isTrnspCh chColor ttlTxtColor legTxtColor chTxtColor ttlFont legFont chFont isShowScale isShowScaleVL isShowSeriesScale isShowPointsScale isShowValuesScale vsFormat xLabelsOrientation scaleLine scaleColor isAutoSeriesName isAutoPointName maxMode maxSeries maxSeriesPrc spaceMode baseVal isOutline realPiePoint realStockSeries isLight isGradient isTransposition hideBaseVal dataTable dtVerLines dtHorLines dtHAlign dtFormat dtKeys paletteKind animation rebuildTime isTransposed autoTransposition legendScrollEnable surfaceColor radarScaleType gaugeValuesPresentation gaugeQualityBands beginGaugeAngle endGaugeAngle gaugeThickness gaugeLabelsLocation gaugeLabelsArcDirection gaugeBushThickness gaugeBushColor autoMaxValue userMaxValue autoMinValue userMinValue elementsIsInit titleIsInit legendIsInit chartIsInit elementsChart elementsLegend elementsTitle borderColor border dataSourceDescription isDataSourceMode isRandomizedNewValues splineMode splineStrain translucencePercent funnelNeckHeightPercent funnelNeckWidthPercent funnelGapSumPercent multiStageLinkLine multiStageLinkColor valuesAxis pointsAxis pointsConnection pointsScale valuesScale seriesScale legendPlacement plotAreaPlacement titleAreaPlacement colorPaletteDescription valuesToolTipShowMode pointsDropLinesShowMode valuesDropLinesShowMode').split(' ');
var CHART_REFERENCE_PARTS = ['valuesReferenceLines', 'valuesReferenceBands', 'pointsReferenceLines', 'pointsReferenceBands'];
function readChartStream(a, compatibility, preserveSpreadsheetDefaults) {
    var i = 1, v = {};
    function take() { return a[i++]; }
    function fields(o, list) { list.split(' ').forEach(function (k) { o[k] = take(); }); return o; }
    var SERIES = 'color line marker text strIsChanged expand indicator id valInfo key colorPriority';
    var POINT = 'text strIsChanged id color line marker expand indicator valInfo key colorPriority';
    var version = +a[0], early = version === 22 || version === 24;
    function count(n) { return Number.isSafeInteger(n) && n >= 0 && n <= a.length; }
    v.seriesCurId = take(); v.pointsCurId = take(); v.isSeriesDesign = take(); v.realSeriesCount = take();
    var sD = v.isSeriesDesign === '1', ns = +v.realSeriesCount;
    // A count can be stored even when the corresponding design data is absent.
    if (!count(ns)) return null;
    v.series = [];
    if (sD) {
        for (var si = 0; si < ns; si++) v.series.push(fields({}, SERIES));
        v.realExSeriesData = fields({}, SERIES);
    }
    v.isPointsDesign = take(); v.realPointCount = take();
    var pD = v.isPointsDesign === '1', np = +v.realPointCount;
    if (!count(np)) return null;
    v.points = [];
    for (var pi = 0; pD && pi < np; pi++) v.points.push(fields({}, POINT));
    v.curSeries = take(); v.curPoint = take();
    fields(v, 'chartType circleLabelType');
    if (early) {
        // The first chart records predate label formats, label location, and gauges.
        Object.assign(v, { labelsDelimiter: { s: ', ' }, labelsLocation: '0', lbFormat: ['1', '0'],
            lbpFormat: ['1', '0'], labelsColor: ['3', '3', ['-3']] });
        fields(v, 'circleExpandMode chart3Dcrd');
    } else fields(v, 'labelsDelimiter labelsLocation lbFormat lbpFormat labelsColor circleExpandMode chart3Dcrd');
    fields(v, 'title isShowTitle isShowLegend ttlBorder ttlBorderColor lgBorder lgBorderColor chBorder chBorderColor transparent bkgColor isTrnspTtl ttlColor isTrnspLeg legColor isTrnspCh chColor ttlTxtColor legTxtColor chTxtColor ttlFont legFont chFont isShowScale');
    if (early) {
        Object.assign(v, { isShowScaleVL: '1', isShowSeriesScale: '1', isShowPointsScale: '1',
            isShowValuesScale: '1', vsFormat: ['1', '0'] });
        v.xLabelsSwitch = take();
    } else fields(v, 'isShowScaleVL isShowSeriesScale isShowPointsScale isShowValuesScale vsFormat xLabelsSwitch');
    fields(v, 'scaleLine scaleColor isAutoSeriesName isAutoPointName maxMode maxSeries maxSeriesPrc spaceMode baseVal isOutline realPiePoint realStockSeries isLight isGradient isTransposition hideBaseVal dataTable dtVerLines dtHorLines dtHAlign dtFormat dtKeys isTransposed autoTransposition legendScrollEnable');
    if (early) {
        Object.assign(v, { surfaceColor: ['3', '0', ['169']], radarScaleType: '0', gaugeValuesPresentation: '0',
            gaugeQualityBands: ['0', '0', '0', '0'], beginGaugeAngle: '0', endGaugeAngle: '180',
            gaugeThickness: '5', gaugeLabelsLocation: '1', gaugeLabelsArcDirection: '0', gaugeBushThickness: '4',
            gaugeBushColor: ['3', '0', ['11119017']], autoMaxValue: '1', userMaxValue: '0', autoMinValue: '1', userMinValue: '0' });
    } else {
        fields(v, 'surfaceColor radarScaleType gaugeValuesPresentation gaugeQualityBands');
        fields(v, 'beginGaugeAngle endGaugeAngle gaugeThickness gaugeLabelsLocation gaugeLabelsArcDirection gaugeBushThickness gaugeBushColor autoMaxValue userMaxValue autoMinValue userMinValue');
    }
    v.elementsIsInit = version <= 38 ? '1' : take();
    /* the rectangles of the areas; version 64 has them only here */
    var oldRects = a.slice(i, i + 12);
    i += version <= 38 ? 12 : 13;
    if ((version === 47 || version === 54 || version <= 40) && JSON.stringify(take()) !== '["0"]') return null;
    if (version <= 38) {
        v.borderColor = ['3', '3', ['-22']];
        v.border = ['3', '0', ['0'], '0', '0', '0', '00000000-0000-0000-0000-000000000000'];
    } else fields(v, 'borderColor border');
    fields(v, 'dataSourceDescription isDataSourceMode');
    v.data = [];
    if (v.isDataSourceMode !== '1') {
        v.isRandomizedNewValues = take();
        if (ns * np * 3 > a.length - i) return null;
        for (var di = 0; di < ns * np; di++) v.data.push(fields({}, 'value info tooltip'));
    }
    /* Chart records of versions 38 and 40 end with the data.
     * The areas are placed by coordinates as in version 64. */
    if (version <= 40) {
        if (i !== a.length) return null;
        var AUTO40 = ['3', '4', ['0']];
        v.rects = oldRects;
        /* the quality bands have no text and tooltip flags (false); a point's marker is not set (the export: Rect) */
        if (Array.isArray(v.gaugeQualityBands) && v.gaugeQualityBands.length === +v.gaugeQualityBands[1] + 2) v.gaugeQualityBands = v.gaugeQualityBands.concat(['0', '0']);
        v.points.forEach(function (p) { if (CHART_SCHEMA.enums.MarkerType[String(p.marker)] === undefined) p.marker = '1'; });
        // Version 40 keeps this RGB and leaves the area flags unset in 8.2 compatibility.
        var legacy = compatibility > 0 && compatibility < 80300;
        if (version === 40 && !legacy && JSON.stringify(v.scaleColor) === '["3","0",["11119017"]]') v.scaleColor = ['3', '4', ['0']];
        /* the labels switch of the points: 0 - horizontal (the other values are not known) */
        if (v.xLabelsSwitch !== '0') return null;
        v.paletteKind = '0'; v.xLabelsOrientation = '0';
        v.labelsFont = null; v.transparentLabelsBkg = '1'; v.labelsBkgColor = AUTO40; v.labelsBorder = ['0', '0', '0', '1', '1']; v.labelsBorderColor = AUTO40;
        v.titleIsInit = v.legendIsInit = !legacy ? '1' : '0';   // 22, 24 and 40 (РИТ, БЛМ)
        v.chartIsInit = v.titleIsInit;
        v.splineStrain = '95'; v.funnelNeckHeightPercent = '1e-1'; v.funnelNeckWidthPercent = '1e-1'; v.funnelGapSumPercent = '3e-2';
        v.multiStageLinkLine = ['4', '0', ['0'], '1', '1', '0', '', '0']; v.multiStageLinkColor = ['3', '0', ['0']];
        v.opacity = '0'; v.animation = '0'; v.rebuildTime = '0';
        v.legendPlacement = v.isShowLegend === '1' ? '5' : '6'; v.plotAreaPlacement = '1'; v.titleAreaPlacement = v.isShowTitle === '1' ? '1' : '8';
        v.palette = ['0', v.paletteKind, AUTO40, AUTO40, '0', '0'];
        return v;
    }
    v.paletteKind = take(); v.xLabelsOrientation = take();
    fields(v, 'labelsFont transparentLabelsBkg labelsBkgColor labelsBorder labelsBorderColor');
    v.titleIsInit = take(); v.legendIsInit = take(); v.chartIsInit = take();
    if (version === 47) {
        if (i !== a.length) return null;
        v.rects = oldRects;
        var auto = ['3', '4', ['0']];
        if (JSON.stringify(v.scaleColor) === '["3","0",["11119017"]]') v.scaleColor = auto;
        v.palette = ['0', v.paletteKind, auto, auto, '0', '0'];
        v.legendPlacement = v.isShowLegend === '1' ? '5' : '6';
        v.plotAreaPlacement = '1';
        v.titleAreaPlacement = v.isShowTitle === '1' ? '1' : '8';
        v.splineStrain = '95'; v.funnelNeckHeightPercent = '1e-1'; v.funnelNeckWidthPercent = '1e-1'; v.funnelGapSumPercent = '3e-2';
        v.multiStageLinkLine = ['4', '0', ['0'], '1', '1', '0', '', '0']; v.multiStageLinkColor = ['3', '0', ['0']];
        v.opacity = '0'; v.animation = '0'; v.rebuildTime = '0';
        return v;
    }
    fields(v, 'splineMode multiStageLinkMode splineStrain funnelNeckHeightPercent funnelNeckWidthPercent funnelGapSumPercent multiStageLinkLine multiStageLinkColor translucenceMode');
    v.opacity = take(); v.animation = take(); v.rebuildTime = take(); take();
    if (version === 54) {
        if (i !== a.length) return null;
        v.rects = oldRects;
        v.legendPlacement = v.isShowLegend === '1' ? '5' : '6'; v.plotAreaPlacement = '1'; v.titleAreaPlacement = v.isShowTitle === '1' ? '1' : '8';
        if (!preserveSpreadsheetDefaults) {
            // The first palette is a choice of its own and is written in full (РИТ, БЛМ: АктСверки).
            if (v.paletteKind === '0') v.palette = ['0', '0', ['3', '4', ['0']], ['3', '4', ['0']], '0', '0'];
            else v.paletteKind = '14';
            if (JSON.stringify(v.scaleColor) === '["3","0",["11119017"]]') v.scaleColor = ['3', '4', ['0']];
        }
        v.rebuildTime = String(+v.rebuildTime % 10000000);
        v.valuesAxis = ['0', v.baseVal, ['0', '1', v.userMinValue, '1', v.userMaxValue], v.autoMaxValue === '1' ? '0' : '2', v.autoMinValue === '1' ? '0' : '2'];
        return v;
    }
    var allSeries = sD ? v.series.concat(v.realExSeriesData) : [];
    /* Trend lines are grouped by the ID of their series, including the extra series. */
    var seriesById = new Map(allSeries.map(function (series) { return [series.id, series]; }));
    var nt = +take();
    if (!count(nt)) return null;
    for (var ti = 0; ti < nt; ti++) {
        var group = take();
        if (!Array.isArray(group) || group[0] !== '0' || !count(+group[2]) || +group[2] !== group.length - 3) return null;
        if (group.length === 3) continue;
        var series = seriesById.get(group[1]);
        if (!series || series.trendlines) return null;
        series.trendlines = group.slice(3);
    }
    for (si = 0; si < allSeries.length; si++) {
        var visibility = take();
        if (!Array.isArray(visibility) || visibility[0] !== '0' || visibility[1] !== '0') return null;
    }
    fields(v, 'seriesOrderInLegend valuesAxis pointsAxis pointsAxisValuesSource pointsAxisSeries bubbleSizeValueSource bubbleSizeCommonSeries bubbleSizing defaultBubbleSize minBubbleSize maxBubbleSize bubbleChartNegativeValuesShowMode pointsConnection pointsScale valuesScale seriesScale barChartPointsOrder gradientPaletteMaxColors gradientPaletteStartColor gradientPaletteEndColor');
    var nc = +take(); i += nc;
    if (!count(nc)) return null;
    /* the series written again (the colour and the marker the export takes) */
    var pointColors = version > 64 || version === 64 && v.points.length > 0 &&
        a.length - i === v.points.length + allSeries.length;
    if (pointColors) {
        for (pi = 0; pi < v.points.length; pi++) {
            var pointColor = take();
            if (!Array.isArray(pointColor) || pointColor.length !== 1) return null;
            v.points[pi].color = pointColor[0];
        }
    }
    for (si = 0; si < allSeries.length; si++) {
        var more = take();
        if (!Array.isArray(more)) return null;
        allSeries[si].color = more[0]; allSeries[si].marker = more[1];
    }
    /* Version 65 appends twelve area coordinates. The placement and palette
     * still use the version-64 defaults. */
    if (version === 64 || version === 65) {
        v.rects = version === 65 ? a.slice(i, i + 12) : oldRects;
        if (version === 65) i += 12;
        if (i !== a.length) return null;
        var AUTO = ['3', '4', ['0']];
        v.legendPlacement = v.isShowLegend === '1' ? '5' : '6'; v.plotAreaPlacement = '1'; v.titleAreaPlacement = v.isShowTitle === '1' ? '1' : '8';
        v.palette = ['0', v.paletteKind, AUTO, AUTO, '0', '0'];
        return v;
    }
    i += 12;
    fields(v, 'plotAreaPlacement legendPlacement titleAreaPlacement');
    v.rects = a.slice(i, i + 12); i += 12;
    if (i > a.length) return null;
    /* four references, then the palette and the reference bands' palette: {0, kind, start colour, end colour, max colours, n, colours…} */
    CHART_REFERENCE_PARTS.forEach(function (name) { v[name] = take(); });
    v.palette = take(); v.bandsPalette = take();
    i += 2;
    var displayModes = take();
    if (!Array.isArray(displayModes) || displayModes[0] !== '0' || displayModes.length !== 5) return null;
    v.valuesToolTipShowMode = displayModes[1];
    v.pointsDropLinesShowMode = displayModes[3];
    v.valuesDropLinesShowMode = displayModes[4];
    i++;
    v.selectionMode = take();
    for (di = 0; di < v.data.length; di++) {
        var edit = take();
        if (!Array.isArray(edit) || edit[1] !== '0' || !Array.isArray(edit[0]) || edit[0][2] !== '0') return null;
    }
    /* After the distributed key, the newer chart stores its donut radius. */
    if (/^\d+$/.test(a[i + 1])) v.innerRadiusDonutChart = a[i + 1];
    return v;
}
function advanceChartIds(chart, capture) {
    var series = +chart.seriesCurId, points = +chart.pointsCurId;
    if (![series, points, series + chart.series.length, points + chart.points.length].every(Number.isSafeInteger)) return false;
    if (capture) capture([
        series, points,
        chart.series.map(function (item) { return +item.id; }),
        chart.points.map(function (item) { return +item.id; })
    ]);
    chart.series.forEach(function (item, i) { item.id = String(series + i + 1); });
    chart.points.forEach(function (item, i) { item.id = String(points + i + 1); });
    chart.seriesCurId = String(series + chart.series.length);
    chart.pointsCurId = String(points + chart.points.length);
    return true;
}
/* `as`: the element and the prefix of the chart's namespace; by default a form attribute's <Settings> (d4p1), a spreadsheet's drawing writes <object> (d3p1) */
function chartSettingsXml(stream, w, gantt, as) {
    if (!Array.isArray(stream) || !['75', '74', '73', '71', '70', '65', '64', '54', '47', '40', '38', '24', '22'].includes(stream[0]) || !TX || !TX.colorText) return false;
    // These spreadsheet charts keep their source range and style defaults in the older compatibility modes.
    var sheetCompatibility = as && as.spreadsheetCompatibility;
    var legacySpreadsheet = sheetCompatibility > 0 && sheetCompatibility <= 80308;
    var v = readChartStream(stream, as && as.compatibility, legacySpreadsheet);
    if (!v) return false;
    var summarySeries = v.realExSeriesData;
    if (stream[0] === '74' && summarySeries?.strIsChanged === '0') {
        // IDS_CHARTSERIESEX in the platform chart resources uses the interface language.
        var language = as && as.platformLanguage;
        var summary = language === 'ru' ? 'Сводная' : language === 'en' ? 'Pivot' : '';
        if (summary) summarySeries.text = ['0', '1', [{ s: as.spreadsheetCurrentLanguage || '#' }, { s: summary }]];
    }
    var keepSourceRange = v.isDataSourceMode === '1' &&
        (legacySpreadsheet || as && (as.linkedSpreadsheetSource || as.nativeSpreadsheetChart));
    // Older Designer versions export the values of an explicitly linked range.
    var materializedData = as && as.materializeLinkedSpreadsheetChart && v.isDataSourceMode === '1' &&
        isStr(v.dataSourceDescription) && v.dataSourceDescription.s === as.nativeSpreadsheetRange &&
        v.series.length === as.nativeSpreadsheetSeries && v.points.length === as.nativeSpreadsheetPoints &&
        as.sourceRange(v.dataSourceDescription.s, v.series.length, v.points.length);
    if (materializedData || !keepSourceRange && v.isDataSourceMode === '1' && v.series.length && v.points.length) {
        if (!as || !as.sourceRange || !isStr(v.dataSourceDescription)) return false;
        v.data = materializedData || as.sourceRange(v.dataSourceDescription.s, v.series.length, v.points.length);
        if (!v.data) return false;
        v.dataSourceDescription = { s: '' };
        v.isDataSourceMode = '0';
        v.isRandomizedNewValues = '0';
        if (!advanceChartIds(v, materializedData && function (identity) {
            as.onChartIds(identity, true);
        })) return false;
    } else if (as && as.nativeSpreadsheetChart && as.linkedSpreadsheetSource) {
        if (v.isDataSourceMode !== '1' || !isStr(v.dataSourceDescription) ||
            v.dataSourceDescription.s !== as.nativeSpreadsheetRange ||
            +v.realSeriesCount !== as.nativeSpreadsheetSeries || +v.realPointCount !== as.nativeSpreadsheetPoints ||
            v.series.length !== +v.realSeriesCount || v.points.length !== +v.realPointCount) {
            as.onUnsupportedChartSource();
        } else {
            if (!v.realExSeriesData || !+v.realExSeriesData.text?.[1] ||
                v.series.concat(v.points).some(function (item) { return item.strIsChanged !== '1'; })) {
                as.onUnsupportedChartLabels();
            }
            if (v.isShowTitle !== '1' || v.isShowLegend !== '1' || v.paletteKind !== '14' ||
                v.autoMaxValue !== '1' || v.autoMinValue !== '1') as.onUnsupportedChartDefaults();
            if ((v.series.length || v.points.length) && !advanceChartIds(v, as.onChartIds)) return false;
        }
    }
    var T = CHART_SCHEMA.types, E = CHART_SCHEMA.enums, ok = true, p = as && as.prefix || 'd4p1', root = as && as.tag || 'Settings';
    var earlyDrawing = p === 'd3p1' && (stream[0] === '22' || stream[0] === '24');
    var localWindowsColors = earlyDrawing || (as && /^(83|85)$/.test(as.format) && (stream[0] === '40' || stream[0] === '64') &&
        as.compatibility > 0 && as.compatibility < 80300);
    function num(x) { var n = Number(x); return isFinite(n) ? String(n) : String(x); }
    function tag(k) { return k.indexOf(':') < 0 ? p + ':' + k : k; }
    function leaf(k, t) { if (t === '') w.empty(tag(k)); else w.lines.push(w.tabs() + '<' + tag(k) + '>' + t + '</' + tag(k) + '>'); }
    function chartColorText(x) {
        var color = TX.colorText(x, as && as.names);
        if (!color && Array.isArray(x) && x[1] === '4' && x[3] !== '5' && at(x, [2, 0]) === '0') return 'auto';
        return color;
    }
    function typed(k, type, x, language, keepNoneLine) {
        if (E[type]) { var n = E[type][String(x)]; if (n === undefined) ok = false; leaf(k, n || ''); return; }
        if (type === 'EBoolean') { leaf(k, x === '1' ? 'true' : 'false'); return; }
        if (type === 'EString') { leaf(k, isStr(x) ? esc(x.s) : ''); return; }
        if (/^E(Int|Long|Float|Double|BigDecimal)$/.test(type)) { leaf(k, num(x)); return; }
        if (type === 'Color') {
            var ct = chartColorText(x);
            if (!ct) ok = false;
            if (localWindowsColors && ct && ct.indexOf('win:') === 0) {
                w.leaf(tag(k), 'd4p1:' + ct.slice(4), ' xmlns:d4p1="http://v8.1c.ru/8.1/data/ui/colors/windows"');
            } else leaf(k, ct || '');
            return;
        }
        if (type === 'Font') { w.empty(tag(k), TX.fontText(x, as && as.names, undefined, as && as.spreadsheetCompatibility) || ' kind="AutoFont"'); return; }
        if (type === 'LocalStringMapEntry') {
            if (!Array.isArray(x) || x[1] === '0') { w.empty(tag(k)); return; }
            w.open(tag(k));
            for (var j = 0; j < +x[1]; j++) {
                var it = x[2 + j], lang = it[0].s;
                if (lang === '#' && language) lang = language;
                w.open('v8:item'); w.leaf('v8:lang', lang); w.leaf('v8:content', it[1].s); w.close('v8:item');
            }
            w.close(tag(k));
            return;
        }
        /* The scale line writes an explicit None style. An unstyled data line is empty. */
        if (type === 'ChartLine' && String(x[3]) === '0' && k !== 'scaleLine' && !keepNoneLine) { w.empty(tag(k), ' width="' + x[4] + '" gap="' + (x[7] === '1') + '"'); return; }
        if (type === 'ChartLine') { w.open(tag(k), ' width="' + x[4] + '" gap="' + (x[7] === '1') + '"'); w.leaf('v8ui:style', E.ChartLineType[String(x[3])], ' xsi:type="v8ui:ChartLineType"'); w.close(tag(k)); return; }
        if (type === 'Border') {
            var border = BORDER_STYLES[x[3]];
            if (!border) { ok = false; return; }
            w.open(tag(k), ' width="' + x[4] + '"');
            w.leaf('v8ui:style', border, ' xsi:type="v8ui:ControlBorderType"');
            w.close(tag(k));
            return;
        }
        ok = false;
    }
    /* Old records store the rectangle as doubles. The later rectangle stores decimal coordinates. */
    function frac(x) {
        var number = Number(x);
        if (+stream[0] <= 40 && Number.isFinite(number) && number !== 0) {
            var magnitude = Math.abs(number), value = magnitude;
            var decimal = /^[+-]?(\d+)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(x);
            if (decimal) {
                // Multiplying the decimal mantissa by its power of ten also reproduces the legacy binary ties.
                var fraction = decimal[2] || '';
                var parsed = Number(decimal[1] + fraction) * Math.pow(10, Number(decimal[3] || 0) - fraction.length);
                if (Number.isFinite(parsed) && parsed > 0) value = parsed;
            }
            var exponent = +magnitude.toExponential().split('e')[1], scale = Math.pow(10, 14 - exponent);
            // At the 52-bit boundary the legacy formatter drops the guard digit instead of rounding it.
            var rounded = magnitude * (scale * 10) >= Math.pow(2, 52) && Number.isFinite(scale)
                ? Math.floor(magnitude * scale) / scale : Number(value.toPrecision(15));
            return String(number < 0 ? -rounded : rounded);
        }
        if (stream[0] === '65' && /^-?\d+(?:\.\d+)?$/.test(x)) return x;
        return +stream[0] < 73 ? String(Number(number.toPrecision(15))) : x;
    }
    function rect(k, r) { w.open(tag(k)); leaf('left', frac(r[0])); leaf('right', frac(r[2])); leaf('top', frac(r[1])); leaf('bottom', frac(r[3])); w.close(tag(k)); }
    /* Scale version 2 appends two optional line records. Their flags shift the
     * following cells when a grid line or scale line has been set. */
    var AUTO_FONT = stream[0] === '75' ? '["8","3","0","1","100"]' : '["7","3","0","1","100"]';
    var AUTO_COLOR = stream[0] === '75' ? '["4","4",["0"],"4"]' : '["3","4",["0"]]';
    var scaleEnums = {
        showTitle: ['Auto', 'DontShow', 'Show'],
        titleTextSource: ['Auto', 'UseText', 'AutoText'],
        titlePlacement: ['WithAxis', 'PlotArea', 'SpecialArea'],
        gridLinesShowMode: ['Show', 'DontShow', 'Auto'],
        scaleLabelLocation: ['Auto', 'None', 'Inside', 'Outside'],
        scaleLocation: ['Auto', 'BaseValue', 'Edge'],
        scaleMarkLocation: ['Auto', 'Outside', 'Inside', 'Center', 'None'],
        showInChart: ['Auto', 'Show', 'DontShow']
    };
    function labelArea(a, name) {
        w.open(tag(name));
        if (a[1] !== '4') typed('location', 'ChartLabelLocation', a[1]);
        if (name === 'labelArea') {
            if (Number(a[2]) !== 0.5) typed('left', 'EDouble', a[2]);
            if (Number(a[3]) !== 0.5) typed('top', 'EDouble', a[3]);
        }
        typed('font', 'Font', a[4]);
        typed('textColor', 'Color', a[5]);
        typed('backColor', 'Color', a[6]);
        if (name === 'labelArea' && a[7] !== '1') typed('transparent', 'EBoolean', a[7]);
        typed('border', 'Border', a[8]);
        typed('borderColor', 'Color', a[9]);
        if (name === 'labelArea') {
            if (a[10] !== '4') typed('marker', 'MarkerType', a[10]);
            if (a[11] !== undefined && a[11] !== '2') typed('orientation', 'LabelsOrientation', a[11]);
            if (a[12] !== undefined && a[12] !== '0') typed('angle', 'EDouble', a[12]);
        }
        w.close(tag(name));
    }
    function scaleTitle(a) { labelArea(a, 'titleArea'); }
    function scale(k) {
        var s = v[k];
        if (s === undefined) {
            /* version 40: the points' labels orientation is the only scale cell; its title area is the default one */
            if ((+stream[0] <= 47 || stream[0] === '54' && (legacySpreadsheet || v.paletteKind === '0')) && k === 'pointsScale' && v.xLabelsOrientation !== '2') {
                var autoColor = JSON.parse(AUTO_COLOR);
                w.open(tag(k));
                scaleTitle([null, '4', null, null, JSON.parse(AUTO_FONT), autoColor, autoColor, null, ['3', '0', ['0'], '0', '1'], autoColor]);
                typed('labelOrientation', 'LabelsOrientation', v.xLabelsOrientation);
                w.close(tag(k));
                return;
            }
            if (stream[0] === '54' && k === 'valuesScale' && v.vsFormat[1] !== '0') {
                var color = JSON.parse(AUTO_COLOR);
                w.open(tag(k));
                scaleTitle([null, '4', null, null, JSON.parse(AUTO_FONT), color, color, null, ['3','0',['0'],'0','1'], color]);
                typed('labelFormat', 'LocalStringMapEntry', v.vsFormat);
                w.close(tag(k));
            }
            return;
        }
        var a = Array.isArray(s) ? s[5] : null;
        var hasScaleOptions = Array.isArray(s) && (s[0] === '1' || s[0] === '2');
        var legacyScaleTitle = stream[0] === '65' && Array.isArray(a) && a[0] === '0' && a.length === 11 && a[10] === '4';
        if (!Array.isArray(a) || (s[0] !== '0' && !hasScaleOptions) || !Array.isArray(s[4]) || a[2] !== '0.5' || a[3] !== '0.5' || a[7] !== '1'
            || (hasScaleOptions && !legacyScaleTitle ? JSON.stringify(a.slice(10)) !== '["4","2","0"]' : a.length !== 11 || a[10] !== '4')) { ok = false; return; }
        var props = [], cursor = 6;
        function put(name, type, value, defaultJson) {
            if (JSON.stringify(value) !== defaultJson) props.push([name, type, value]);
        }
        function option(name, value, def) { put(name, '', value, JSON.stringify(def)); }
        function takeProp(name, type, def) { put(name, type, s[cursor++], def); }
        function takeLine(name) {
            var flag = s[cursor++];
            if (flag === '0') return;
            var line = s[cursor++];
            if (flag !== '1' || !Array.isArray(line) || line.length < 8) { ok = false; return; }
            props.push([name, 'ChartLine', line]);
        }
        option('showTitle', s[1], '0');
        option('titleTextSource', s[2], '0');
        put('titleText', 'LocalStringMapEntry', s[4], '["1","0"]');
        var titleProps = props.length;
        option('titlePlacement', s[3], '2');
        if (hasScaleOptions) {
            option('gridLinesShowMode', s[cursor++], '2');
            option('scaleLabelLocation', s[cursor++], '0');
            takeLine('gridLine');
            takeProp('gridLineColor', 'Color', AUTO_COLOR);
            takeProp('labelFont', 'Font', AUTO_FONT);
            takeProp('labelColor', 'Color', AUTO_COLOR);
            takeProp('labelOrientation', 'LabelsOrientation', '"2"');
            if (!Array.isArray(s[cursor])) { ok = false; return; }
            takeProp('labelFormat', 'LocalStringMapEntry', '["1","0"]');
            takeLine('scaleLine');
            takeProp('scaleLineColor', 'Color', AUTO_COLOR);
            var step = s[cursor++], angle = s[cursor++], location = s[cursor++];
            takeProp('maxLabelRows', 'EInt', '"0"');
            put('labelAngle', 'EInt', angle, '"0"');
            option('scaleLocation', location, '0');
            put('scaleStep', 'EInt', step, '"0"');
            option('scaleMarkLocation', s[cursor++], '0');
            if (s[0] === '2') option('showInChart', s[cursor++], '0');
        }
        if (s.length !== cursor) { ok = false; return; }
        var auto = function (c) { return JSON.stringify(c) === AUTO_COLOR; };
        var border = Array.isArray(a[8]) && a[8][3] === '0' && a[8][4] === '1';
        if (!props.length && a[1] === '4' && JSON.stringify(a[4]) === AUTO_FONT && auto(a[5]) && auto(a[6]) && auto(a[9]) && border) return;
        function emit(property) {
            var name = property[0], options = scaleEnums[name], value = property[2];
            if (!options) typed(name, property[1], value);
            else if (Object.hasOwn(options, value)) leaf(name, options[value]);
            else ok = false;
        }
        w.open(tag(k));
        props.slice(0, titleProps).forEach(emit);
        scaleTitle(a);
        props.slice(titleProps).forEach(emit);
        w.close(tag(k));
    }
    function optionalMode(name, modes) {
        var value = v[name];
        if (value === undefined || value === '0') return;
        if (Object.hasOwn(modes, value)) leaf(name, modes[value]);
        else ok = false;
    }
    function chartItem(k, item) {
        function undefinedValue(value) { return Array.isArray(value) && value.length === 1 && isStr(value[0]) && value[0].s === 'U'; }
        if (!undefinedValue(item.valInfo) || !undefinedValue(item.key)) { ok = false; return; }
        var language = earlyDrawing && k === 'realExSeriesData' ? as.defaultLanguage : '';
        w.open(tag(k));
        [['id', 'id', 'ELong'], ['color', 'color', 'Color'], ['line', 'line', 'ChartLine'], ['marker', 'marker', 'MarkerType'], ['text', 'text', 'LocalStringMapEntry'], ['strIsChanged', 'strIsChanged', 'EBoolean'], ['isExpand', 'expand', 'EBoolean'], ['isIndicator', 'indicator', 'EBoolean'], ['colorPriority', 'colorPriority', 'EBoolean']].forEach(function (e) {
            var value = item[e[1]];
            // Auto, Alternation and gradient markers are series markers. A point exports them as Rect.
            if (k === 'realPointData' && e[0] === 'marker' && /^[4-7]$/.test(value)) value = '1';
            typed(e[0], e[2], value, language, keepSourceRange && k === 'realSeriesData');
        });
        (item.trendlines || []).forEach(trendline);
        w.close(tag(k));
    }
    function trendline(record) {
        if (!Array.isArray(record) || record.length !== 14 || record[0] !== '0') { ok = false; return; }
        var line = record[3], area = record[13];
        if (!Array.isArray(line) || line.length !== 8 || !Array.isArray(area) || area.length !== 13 || area[0] !== '1') { ok = false; return; }
        function option(name, value, names, defaultCode) {
            if (!Object.hasOwn(names, value)) ok = false;
            else if (value !== defaultCode) leaf(name, names[value]);
        }
        w.open(tag('trendline'));
        option('approximationType', record[1], ['Linear', 'Exponential', 'Logarithmic', 'Power', 'Polynomial'], '0');
        if (record[2] !== '3') typed('approximationDegree', 'EInt', record[2]);
        if (line[3] !== '1' || line[4] !== '1' || line[7] !== '0') typed('line', 'ChartLine', line);
        option('factor', record[4], ['PointNumber', 'PointValue', 'Auto'], '2');
        if (chartColorText(record[5]) !== 'auto') typed('color', 'Color', record[5]);
        if (record[6]?.[1] !== '0') typed('text', 'LocalStringMapEntry', record[6]);
        ['showInLegend', 'showEquation', 'showDeterminationFactor'].forEach(function (name, i) {
            if (record[7 + i] !== '0') typed(name, 'EBoolean', record[7 + i]);
        });
        option('marker', record[10], E.MarkerType, '4');
        option('stockChartUsedPointValue', record[12], ['Open', 'High', 'Low', 'Close', 'OpenCloseAverage'], '4');
        w.open(tag('equationArea'));
        if (area[1] !== '4') typed('location', 'ChartLabelLocation', area[1]);
        if (Number(area[2]) !== 0.5) typed('left', 'EBigDecimal', area[2]);
        if (Number(area[3]) !== 0.5) typed('top', 'EBigDecimal', area[3]);
        typed('font', 'Font', area[4]);
        typed('textColor', 'Color', area[5]);
        typed('backColor', 'Color', area[6]);
        if (area[7] !== '1') typed('transparent', 'EBoolean', area[7]);
        typed('border', 'Border', area[8]);
        typed('borderColor', 'Color', area[9]);
        option('marker', area[10], E.MarkerType, '4');
        option('orientation', area[11], E.LabelsOrientation, '2');
        if (Number(area[12]) !== 0) typed('angle', 'EBigDecimal', area[12]);
        w.close(tag('equationArea'));
        chartValue('details', record[11]);
        w.close(tag('trendline'));
    }
    function chartValue(k, value) {
        var kind = Array.isArray(value) && isStr(value[0]) ? value[0].s : '';
        if (kind === 'U') w.empty(tag(k), ' xsi:nil="true"');
        else if (kind === 'N') {
            var decimal = /^(-?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(value[1]);
            if (!decimal || Math.abs(Number(decimal[4] || 0)) > 1000) { ok = false; return; }
            var integer = decimal[2], fraction = decimal[3] || '', shift = +(decimal[4] || 0);
            var digits = integer + fraction, point = integer.length + shift, text;
            if (point <= 0) text = '0.' + '0'.repeat(-point) + digits;
            else if (point >= digits.length) text = digits + '0'.repeat(point - digits.length);
            else text = digits.slice(0, point) + '.' + digits.slice(point);
            w.leaf(tag(k), decimal[1] + text, ' xsi:type="xs:decimal"');
        }
        else if (kind === 'S' && isStr(value[1])) w.leaf(tag(k), value[1].s, ' xsi:type="xs:string"');
        else if (kind === 'B' && (value[1] === '0' || value[1] === '1')) w.leaf(tag(k), value[1] === '1' ? 'true' : 'false', ' xsi:type="xs:boolean"');
        else if (kind === 'D' && /^\d{14}$/.test(value[1])) {
            var date = value[1].replace(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)$/, '$1-$2-$3T$4:$5:$6');
            w.leaf(tag(k), date, ' xsi:type="xs:dateTime"');
        }
        else ok = false;
    }
    function axis(k, a) {
        if (!a) { w.empty(tag(k)); return; }
        var range = a[2], methods = ['AutoDetect', 'UseValue', 'UseValueWithLimitations'];
        if (a[0] !== '0' || !Array.isArray(range) || range[0] !== '0' || !/^[01]$/.test(range[1]) || !/^[01]$/.test(range[3]) || !methods[a[3]] || !methods[a[4]]) { ok = false; return; }
        var min = range[1] === '0' || Number(range[2]) !== 0, max = range[3] === '0' || Number(range[4]) !== 0;
        if (!min && !max && [a[1], a[3], a[4]].every(function (n) { return Number(n) === 0; })) { w.empty(tag(k)); return; }
        w.open(tag(k));
        if (+a[1]) leaf('baseValue', num(a[1]));
        if (min) chartValue('minValue', [{ s: range[1] === '1' ? 'N' : 'D' }, range[2]]);
        if (max) chartValue('maxValue', [{ s: range[3] === '1' ? 'N' : 'D' }, range[4]]);
        if (a[4] !== '0') leaf('minValueDetectionMethod', methods[a[4]]);
        if (a[3] !== '0') leaf('maxValueDetectionMethod', methods[a[3]]);
        w.close(tag(k));
    }
    var special = {
        realExSeriesData: function () {
            v.series.forEach(function (s) { chartItem('realSeriesData', s); });
            if (v.realExSeriesData) chartItem('realExSeriesData', v.realExSeriesData);
        },
        realPointCount: function () {
            typed('realPointCount', 'EInt', v.realPointCount);
            v.points.forEach(function (s) { chartItem('realPointData', s); });
        },
        gaugeQualityBands: function () {
            var b = v.gaugeQualityBands, n = Array.isArray(b) ? +b[1] : -1;
            if (!Number.isSafeInteger(n) || n < 0 || b.length !== n + 4) { ok = false; return; }
            var attr = ' useTextStr="' + (b[n + 2] === '1') + '" useTooltipStr="' + (b[n + 3] === '1') + '"';
            if (!n) { w.empty(tag('gaugeQualityBands'), attr); return; }
            w.open(tag('gaugeQualityBands'), attr);
            for (var j = 0; j < n; j++) {
                var item = b[j + 2], modern = Array.isArray(item) && item[0] === '3';
                if (!Array.isArray(item) || !(item[0] === '2' && item.length === 10 || modern && item.length === 12) || item[7] !== '0' || item[9] !== '0') { ok = false; break; }
                w.open('v8ui:item');
                leaf('v8ui:begin', num(item[modern ? 10 : 1]));
                leaf('v8ui:end', num(item[modern ? 11 : 2]));
                typed('v8ui:backColor', 'Color', item[3]);
                typed('v8ui:text', 'LocalStringMapEntry', item[4]);
                typed('v8ui:tooltip', 'LocalStringMapEntry', item[5]);
                w.close('v8ui:item');
            }
            w.close(tag('gaugeQualityBands'));
        },
        elementsChart: function () { rect('elementsChart', v.rects.slice(0, 4)); },
        elementsLegend: function () { rect('elementsLegend', v.rects.slice(4, 8)); },
        elementsTitle: function () { rect('elementsTitle', v.rects.slice(8, 12)); },
        titleIsInit: function () { typed('titleIsInit', 'EBoolean', v.titleIsInit); },
        legendIsInit: function () { typed('legendIsInit', 'EBoolean', v.legendIsInit); },
        chartIsInit: function () { typed('chartIsInit', 'EBoolean', v.chartIsInit); },
        translucencePercent: function () { var o = +v.opacity; leaf('translucencePercent', String(o > 100 ? Math.round((255 - o) * 100 / 255) : o)); },
        funnelNeckHeightPercent: function () { leaf('funnelNeckHeightPercent', num(+v.funnelNeckHeightPercent * 100)); },
        funnelNeckWidthPercent: function () { leaf('funnelNeckWidthPercent', num(+v.funnelNeckWidthPercent * 100)); },
        funnelGapSumPercent: function () { leaf('funnelGapSumPercent', num(+v.funnelGapSumPercent * 100)); },
        valuesAxis: function () { axis('valuesAxis', v.valuesAxis); },
        pointsAxis: function () {
            axis('pointsAxis', v.pointsAxis);
            if (v.minBubbleSize !== undefined && v.minBubbleSize !== '1') typed('minBubbleSize', 'EInt', v.minBubbleSize);
            if (v.maxBubbleSize !== undefined && v.maxBubbleSize !== '20') typed('maxBubbleSize', 'EInt', v.maxBubbleSize);
        },
        pointsConnection: function () {
            var connection = { '1': 'Connect', '2': 'DontConnect' }[v.pointsConnection];
            if (connection) leaf('pointsConnection', connection);
        },
        pointsScale: function () { scale('pointsScale'); },
        valuesScale: function () { scale('valuesScale'); },
        seriesScale: function () { scale('seriesScale'); },
        isRandomizedNewValues: function () {
            if (v.isRandomizedNewValues !== undefined) typed('isRandomizedNewValues', 'EBoolean', v.isRandomizedNewValues);
            if (!v.data.length) return;
            w.open(tag('realDataItems'));
            v.data.forEach(function (d) {
                w.open(tag('item'));
                chartValue('valData', d.value);
                chartValue('valInfo', d.info);
                typed('toolTip', 'EString', d.tooltip);
                w.close(tag('item'));
            });
            w.close(tag('realDataItems'));
        },
        /* the three placements are written where they are not Auto */
        legendPlacement: function () { if (v.legendPlacement !== '0') typed('legendPlacement', T.legendPlacement, v.legendPlacement); },
        plotAreaPlacement: function () { if (v.plotAreaPlacement !== '0') typed('plotAreaPlacement', T.plotAreaPlacement, v.plotAreaPlacement); },
        titleAreaPlacement: function () { if (v.titleAreaPlacement !== '0') typed('titleAreaPlacement', T.titleAreaPlacement, v.titleAreaPlacement); },
        splineMode: function () { optionalMode('splineMode', ['None', 'SmoothCurve']); },
        valuesToolTipShowMode: function () { optionalMode('valuesToolTipShowMode', ['Auto', 'ShowForNearestValue', 'ShowOnHover', 'DontShow']); },
        pointsDropLinesShowMode: function () { optionalMode('pointsDropLinesShowMode', ['Auto', 'Show', 'DontShow']); },
        valuesDropLinesShowMode: function () { optionalMode('valuesDropLinesShowMode', ['Auto', 'Show', 'DontShow']); },
        colorPaletteDescription: function () {
            function plainPalette(b) {
                return Array.isArray(b) && chartColorText(b[2]) === 'auto' && chartColorText(b[3]) === 'auto' && b[4] === '0' && b[5] === '0';
            }
            var compatibility = as && (as.spreadsheetCompatibility || as.compatibility);
            var legacy = compatibility > 0 && compatibility < 80300;
            if (compatibility > 0 && compatibility <= 80308 && v.paletteKind === '1' && plainPalette(v.palette) && plainPalette(v.bandsPalette)
                && v.palette[1] === '1' && v.bandsPalette[1] === '1') return;
            var mainWritten = false;
            [['colorPaletteDescription', v.palette], ['referenceBandsColorPaletteDescription', v.bandsPalette]].forEach(function (e) {
                var b = e[1], bands = e[0] === 'referenceBandsColorPaletteDescription';
                if (!Array.isArray(b)) return;
                var plain = plainPalette(b);
                if (b[1] === '14' && plain) {
                    if (legacy && (bands && mainWritten || stream[0] === '73' || stream[0] === '64')) w.empty(tag(e[0]));   // 73: ИР, 64: УТ 11, ibcmd 8.5.4
                    return;
                }
                // 64: only the usual palette of the mode 8.2 is known to be left out (УТ 11); another one is a choice of its own
                if (plain && ((legacy && b[1] === '1' && (bands || stream[0] === '64' && v.paletteKind === '1')) || (stream[0] === '71' && b[1] === v.paletteKind))) return;
                if (!/^\d+$/.test(b[5]) || b.length !== 6 + Number(b[5])) { ok = false; return; }
                w.open(tag(e[0]));
                if (b[1] !== '14') typed('colorPalette', 'PaletteKind', b[1]);
                if (chartColorText(b[2]) !== 'auto') typed('gradientPaletteStartColor', 'Color', b[2]);
                if (chartColorText(b[3]) !== 'auto') typed('gradientPaletteEndColor', 'Color', b[3]);
                /* The palette is one core:Array: its colors are v8:Value items of type v8ui:Color. */
                if (b.length > 6) {
                    w.open(tag('customPalette'));
                    b.slice(6).forEach(function (color) {
                        var ct = chartColorText(color);
                        if (!ct) ok = false;
                        if (localWindowsColors && ct && ct.indexOf('win:') === 0)
                            w.leaf('v8:Value', 'd5p1:' + ct.slice(4), ' xsi:type="v8ui:Color" xmlns:d5p1="http://v8.1c.ru/8.1/data/ui/colors/windows"');
                        else w.leaf('v8:Value', ct || '', ' xsi:type="v8ui:Color"');
                    });
                    w.close(tag('customPalette'));
                }
                if (b[4] !== '0') typed('gradientPaletteMaxColors', 'EInt', b[4]);
                w.close(tag(e[0]));
                if (!bands) mainWritten = true;
            });
        }
    };
    function references(name) {
        var list = v[name], band = name.endsWith('Bands');
        if (list === undefined) return;
        if (!Array.isArray(list) || list[0] !== '0' || list[1] !== String(list.length - 2)) { ok = false; return; }
        if (list.length === 2) return;
        var rowTag = band ? 'referenceBand' : 'referenceLine';
        w.open(tag(name));
        list.slice(2).forEach(function (r) {
            if (!Array.isArray(r) || r[0] !== '0') { ok = false; return; }
            var at = band ? 5 : 3;
            var label = r[at++], tooltip = r[at++], area = r[at++], color = r[at++];
            var alpha = r[at++] === '1' ? r[at++] : undefined;
            var line = r[at++], borderColor = band ? r[at++] : undefined;
            var borderAlpha = band && r[at++] === '1' ? r[at++] : undefined;
            var details = r[at++], position = r[at++];
            var begin = band ? r[at++] : undefined, end = band ? r[at++] : undefined;
            if (!Array.isArray(label) || !Array.isArray(tooltip) || !Array.isArray(area) ||
                !Array.isArray(line) || !Array.isArray(details) || at !== r.length) { ok = false; return; }
            w.open(tag(rowTag));
            chartValue(band ? 'begin' : 'value', r[1]);
            if (r[2] === '1') typed(band ? 'beginIsPointNumber' : 'valueIsPointNumber', 'EBoolean', r[2]);
            if (band) {
                chartValue('end', r[3]);
                if (r[4] === '1') typed('endIsPointNumber', 'EBoolean', r[4]);
            }
            if (+label[1]) typed('labelText', 'LocalStringMapEntry', label);
            if (+tooltip[1]) typed('toolTip', 'LocalStringMapEntry', tooltip);
            labelArea(area, 'labelArea');
            if (!band && (line[3] !== '1' || line[4] !== '2' || line[7] !== '0')) {
                typed('line', 'ChartLine', line, null, true);
            }
            if (chartColorText(color) !== 'auto') typed('color', 'Color', color);
            if (alpha !== undefined) typed('semitransparencyPercent', 'EDouble', alpha);
            if (band) {
                if (line[3] !== '0' || line[4] !== '1' || line[7] !== '0') {
                    typed('border', 'ChartLine', line, null, true);
                }
                if (chartColorText(borderColor) !== 'auto') typed('borderColor', 'Color', borderColor);
                if (borderAlpha !== undefined) typed('borderSemitransparencyPercent', 'EDouble', borderAlpha);
            }
            if (details[0]?.s !== 'U') chartValue('details', details);
            if (position === '1' || position === '2') {
                w.leaf(tag('position'), position === '1' ? 'OnValue' : 'BetweenValues',
                    band ? '' : ' xsi:type="' + tag('ChartReferenceBandBorderPosition') + '"');
            }
            else if (position !== '0') ok = false;
            if (band) {
                if (begin !== '0') typed('displayAreaBegin', 'EDouble', begin);
                if (end !== '1') typed('displayAreaEnd', 'EDouble', end);
            }
            w.close(tag(rowTag));
        });
        w.close(tag(name));
    }
    var mark = w.lines.length, depth = w.d, dendrogram = as && as.dendrogram;
    var type = gantt ? 'GanttChart' : dendrogram ? 'Dendrogram' : 'Chart';
    w.open(root, ' xmlns:' + p + '="http://v8.1c.ru/8.2/data/chart" xsi:type="' + p + ':' + type + '"');
    if (gantt || dendrogram) w.open(tag('chart'));
    CHART_ORDER.forEach(function (k) {
        if (k === 'colorPaletteDescription') {
            ['valuesReferenceLines', 'pointsReferenceLines', 'valuesReferenceBands', 'pointsReferenceBands'].forEach(references);
        }
        if (special[k]) special[k](); else if (T[k]) typed(k, T[k], v[k]); else ok = false;
    });
    optionalMode('selectionMode', ['Auto', 'ValuesSelection', 'PointsSelection', 'None']);
    if (v.innerRadiusDonutChart !== undefined && v.innerRadiusDonutChart !== '60') {
        typed('innerRadiusDonutChart', 'EInt', v.innerRadiusDonutChart);
    }
    if (gantt || dendrogram) {
        w.close(tag('chart'));
        if (ok) {
            var helpers = { tag: tag, leaf: leaf, typed: typed, num: num };
            var wrote = gantt ? ganttXml(gantt, w, helpers, as?.version === '2.22') : dendrogramXml(dendrogram, w, helpers);
            ok = wrote && ok;
        }
    }
    w.close(root);
    if (!ok) { w.lines.length = mark; w.d = depth; return false; }
    return true;
}
/* The dendrogram wraps the chart, element and link collections, and drawing settings. */
function dendrogramXml(d, w, h) {
    var orientation = ['Top', 'Bottom', 'Right', 'Left'][d[4]];
    var scale = ['AllItems', 'ItemCount', 'MinimumWidth'][d[5]];
    if (d.length !== 11 || d[0] !== '0' || !orientation || !scale ||
        !Array.isArray(d[8]) || !Array.isArray(d[9]) || !['0', '1'].includes(d[10])) return false;
    function undef(x) { return Array.isArray(x) && x.length === 1 && isStr(x[0]) && x[0].s === 'U'; }
    function items(name, block, links) {
        var b = Array.isArray(block) && block[0] === '0' && block[1];
        if (!Array.isArray(b) || b.length !== 8 || b[0] !== '3' || b[1] !== '0' || b[2] !== '1' || b[3] !== '0') return false;
        var value = b[4], rec = Array.isArray(value) && value[0] === '0' && value[1];
        if (!Array.isArray(rec) || rec.length !== 11 || rec[0] !== '8' || !undef(rec[6]) || !undef(rec[8]) ||
            value.length !== (links ? 5 : 2) || !['0', '1'].includes(b[6]) || !['0', '1'].includes(b[7])) return false;
        var cache = b[5], colors = Array.isArray(cache) && cache[0] === '0' && cache[1] === '1' && cache[2];
        if (!Array.isArray(colors) || colors[0] !== '0' || colors.length !== 3) return false;
        w.open(h.tag(name));
        h.typed('testMode', 'EBoolean', '0');
        w.open(h.tag('value'));
        ['itemKey', 'key', 'parentKey', 'leftKey', 'rightKey'].forEach(function (k, i) { h.leaf(k, h.num(rec[i + 1])); });
        h.leaf('extKey', '0');
        h.typed('title', 'LocalStringMapEntry', rec[7]);
        h.leaf('cacheKey', h.num(rec[9]));
        h.leaf('baseData', h.num(rec[10]));
        if (links) ['firstElementKey', 'secondElementKey', 'distance'].forEach(function (k, i) { h.leaf(k, h.num(value[i + 2])); });
        w.close(h.tag('value'));
        w.open(h.tag('contentCacheItem'));
        h.typed('mainColor', 'Color', colors[1]);
        h.typed('secondColor', 'Color', colors[2]);
        w.close(h.tag('contentCacheItem'));
        h.typed('autoText', 'EBoolean', b[6]);
        h.typed('useValuesReverseBehavior', 'EBoolean', b[7]);
        w.close(h.tag(name));
        return true;
    }
    if (!items('elements', d[2], false) || !items('links', d[3], true)) return false;
    h.leaf('orientation', orientation);
    h.leaf('scaleType', scale);
    h.typed('countElements', 'EInt', d[6]);
    h.typed('fixedMinWidthElement', 'EInt', d[7]);
    h.typed('lineColor', 'Color', d[8]);
    h.typed('line', 'ChartLine', d[9]);
    h.typed('verticalLabels', 'EBoolean', d[10]);
    return true;
}
/* The Gantt chart past its chart ({19 or 18, {0, {11}, chart}, points, series, …}): the cells as 19 forms of two configurations
 * have them; a code or a block not seen there refuses the whole (false). */
var GANTT_UNIT = { '10': 'Minute', '20': 'Hour', '30': 'Day', '40': 'Week', '50': 'Month', '70': 'Year' };
var GANTT_ENUMS = {
    placement: { '0': 'Top' }, dayFormatRule: { '1': 'MonthDay', '2': 'WeekDay', '3': 'MonthDayWeekDay' }, keepScaleVariant: { '1': 'Period', '2': 'AllData', '3': 'Auto' },
    intervalDrawType: { '0': 'Flat', '3': 'Gradient' }, verticalStretch: { '0': 'None', '2': 'StretchRowsAndData' }, showValueText: { '0': 'None', '1': 'Right' },
    showPointsText: { '0': 'Auto', '1': 'Show' }, showData: { '0': 'Auto' }, textPlacement: { '0': 'Auto', '1': 'Cut' }, intervalTextRepresentation: { '0': 'Auto' }
};
function ganttAttributeSettings(ctx, w, attribute, settings) {
    if (!Array.isArray(settings) || !isStr(settings[2]) || settings[2].s !== 'GanttChart') return false;
    var gantt = settings[3] && settings[3][2], chart = gantt && gantt[1];
    if (Array.isArray(chart) && chart[0] === '0' && chartSettingsXml(chart[2], w, gantt, {
        names: ctx.opts.refName, version: ctx.opts.version
    })) return true;
    if (ctx.opts.version === '2.22') ctx.note(attribute[3].s + '.Settings: неподдерживаемая запись диаграммы Ганта');
    return false;
}
/* a chart of the 8.1 sheets, version 14: no background intervals and links; an item keeps its two colours in its own record */
function ganttOfVersion14(g) {
    if (g.length !== 23 || !Array.isArray(g[7]) || g[7][0] !== '3') return null;
    var auto = ['3', '4', ['0']], undef = [{ s: 'U' }];
    function item(block, points) {
        var b = Array.isArray(block) && block[1], rec = Array.isArray(b) && b[0] === '2' && b.length === 7 && Array.isArray(b[4]) ? b[4][1] : null;
        if (!Array.isArray(rec) || rec[0] !== '3' || rec.length !== 16 || b[4].length !== (points ? 2 : 5)) return null;
        var value = ['8'].concat(rec.slice(1, 6), [undef, rec[9], undef, '0', '4294901761']);
        var colours = ['0', rec[12], rec[13]];
        return [points ? '1' : '0', ['3', b[1], b[2], b[3],
            points ? ['2', value, ['3', '0', ['0'], { s: '' }, '-1', '-1', '1', '0'], ['6', '3', '0', '1']] : ['3', value],
            ['0', '1', points ? ['0', colours, auto, auto] : ['0', colours, b[4][4]]], b[5], b[6]]];
    }
    var points = item(g[2], true), series = item(g[3], false);
    if (!points || !series) return null;
    var scale = g[7].map(function (level) {
        return Array.isArray(level) && level[0] === '5' && level.length === 8 ? ['8'].concat(level.slice(1), [['0', ['1', '0', '0']], auto, auto, '1']) : level;
    });
    return ['17', g[1], points, series].concat(g.slice(4, 7), [scale], g.slice(8), [['3', ['0', ['1', '0', '0'], '0'], ['0', '0']], '0',
        ['3', '0', ['5592405']], ['4', '0', ['0'], '1', '1', '0', '', '0']]);
}
function ganttXml(g, w, h, showDefaultEditStep) {
    if (g[0] === '14') g = ganttOfVersion14(g);
    if (!g) return false;
    var ok = true, same = function (x, s) { return JSON.stringify(x) === s; };
    function en(k, map, x) { var n = map[String(x)]; if (n === undefined) ok = false; h.leaf(k, n || ''); }
    function bool(k, x) { if (x !== '0' && x !== '1') ok = false; h.typed(k, 'EBoolean', x); }
    function date(k, x) { var m = /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)$/.exec(String(x)); if (!m) { ok = false; return; } h.leaf(k, m[1] + '-' + m[2] + '-' + m[3] + 'T' + m[4] + ':' + m[5] + ':' + m[6]); }
    function undef(x) { return Array.isArray(x) && x.length === 1 && isStr(x[0]) && x[0].s === 'U'; }
    /* points ({1, item}) and series ({0, item}): {3, 0, 1, 0, value, colours, autoText, reverse} */
    function item(name, b, points) {
        var X = Array.isArray(b) && b[0] === (points ? '1' : '0') ? b[1] : null;
        if (!Array.isArray(X) || X[0] !== '3' || X[1] !== '0' || X[2] !== '1' || X[3] !== '0') { ok = false; return; }
        var val = X[4], rec = Array.isArray(val) && val[0] === (points ? '2' : '3') ? val[1] : null;
        if (!Array.isArray(rec) || rec[0] !== '8' && !(rec[0] === '5' && rec.length === 11) || !undef(rec[6]) || !undef(rec[8])) { ok = false; return; }
        w.open(h.tag(name));
        h.typed('testMode', 'EBoolean', '0');
        w.open(h.tag('value'));
        ['itemKey', 'key', 'parentKey', 'leftKey', 'rightKey'].forEach(function (k, j) { h.leaf(k, h.num(rec[1 + j])); });
        h.leaf('extKey', '0');
        h.typed('title', 'LocalStringMapEntry', rec[7]);
        h.leaf('cacheKey', h.num(rec[9]));
        h.leaf('baseData', h.num(rec[10]));
        if (points) {
            h.typed('font', 'Font', val[3]);
            var picture = val[2];
            var oldEmptyPicture = g[0] === '17' && same(picture, '["3","0",["0"],{"s":""},"-1","-1","1","0"]');
            if (!oldEmptyPicture && (!Array.isArray(picture) || picture[0] !== '4' || picture[1] !== '0')) ok = false;
            w.empty(h.tag('picture'));
        }
        w.close(h.tag('value'));
        var cc = X[5], c = Array.isArray(cc) && cc[0] === '0' && cc[1] === '1' ? cc[2] : null, mc = Array.isArray(c) && c[0] === '0' ? c[1] : null;
        if (!Array.isArray(mc) || mc[0] !== '0') { ok = false; w.close(h.tag(name)); return; }
        w.open(h.tag('contentCacheItem'));
        h.typed('mainColor', 'Color', mc[1]); h.typed('secondColor', 'Color', mc[2]);
        if (points) { h.typed('backColor', 'Color', c[2]); h.typed('textColor', 'Color', c[3]); } else h.typed('hatchBetweenIntervalsColor', 'Color', c[2]);
        w.close(h.tag('contentCacheItem'));
        bool('autoText', X[6]); bool('useValuesReverseBehavior', X[7]);
        w.close(h.tag(name));
    }
    function ticks(name) { w.open(h.tag(name)); h.leaf('ticks', '0'); w.close(h.tag(name)); }
    var editBegin, editEnd, editStep;
    if (g[0] === '17' && g.length === 27) g = g.concat([['0','0','0'], '0', '0', '1']);
    else if (g[0] === '20') {
        // Each optional edit border has a presence flag and, when present, a date.
        var i = 33, hasBegin = g[i++];
        if (hasBegin === '1') editBegin = g[i++];
        else if (hasBegin !== '0') return false;
        var hasEnd = g[i++];
        if (hasEnd === '1') editEnd = g[i++];
        else if (hasEnd !== '0') return false;
        editStep = g[i++];
        if (i !== g.length || (hasBegin === '1' && !/^\d{14}$/.test(editBegin)) ||
            (hasEnd === '1' && !/^\d{14}$/.test(editEnd)) || !/^[0-8]$/.test(editStep)) return false;
    } else if ((g[0] !== '19' || g.length !== 33) && (g[0] !== '18' || g.length !== 31)) return false;
    item('points', g[2], true);
    item('series', g[3], false);
    if (g[4] !== '0' || g[5] !== '0') ok = false;
    bool('drawEmpty', g[6]);
    /* the time scale: {3, placement, n, levels…, transparent, back, text, current level}; a level: {8, unit, interval, show, line, colour, day format, format, labels, back, text, periodic labels} */
    var ts = g[7], n = Array.isArray(ts) && ts[0] === '3' ? +ts[2] : NaN;
    if (!(n >= 0) || ts.length !== 7 + n) return false;
    w.open(h.tag('timeScale'));
    en('placement', GANTT_ENUMS.placement, ts[1]);
    for (var j = 0; j < n; j++) {
        var L = ts[3 + j];
        if (!Array.isArray(L) || L[0] !== '8' || L.length !== 12 || !same(L[8], '["0",["1","0","0"]]')) { ok = false; continue; }
        w.open(h.tag('level'));
        en('measure', GANTT_UNIT, L[1]); h.leaf('interval', h.num(L[2])); bool('show', L[3]);
        h.typed('line', 'ChartLine', L[4]); h.typed('scaleColor', 'Color', L[5]);
        en('dayFormatRule', GANTT_ENUMS.dayFormatRule, L[6]); h.typed('format', 'LocalStringMapEntry', L[7]);
        ticks('labels');
        h.typed('backColor', 'Color', L[9]); h.typed('textColor', 'Color', L[10]); bool('showPereodicalLabels', L[11]);
        w.close(h.tag('level'));
    }
    bool('transparent', ts[3 + n]); h.typed('backColor', 'Color', ts[4 + n]); h.typed('textColor', 'Color', ts[5 + n]); h.leaf('currentLevel', h.num(ts[6 + n]));
    w.close(h.tag('timeScale'));
    en('keepScaleVariant', GANTT_ENUMS.keepScaleVariant, g[8]);
    en('fixedVariantMeasure', GANTT_UNIT, g[9]); h.leaf('fixedVariantInterval', h.num(g[10])); bool('autoFullInterval', g[11]);
    date('fullIntervalBegin', g[12]); date('fullIntervalEnd', g[13]); date('visualBegin', g[14]);
    en('intervalDrawType', GANTT_ENUMS.intervalDrawType, g[15]); h.leaf('noneVariantChars', h.num(g[16])); en('noneVariantMeasure', GANTT_UNIT, g[17]);
    en('verticalStretch', GANTT_ENUMS.verticalStretch, g[18]); bool('verticalScrollEnable', g[19]); en('showValueText', GANTT_ENUMS.showValueText, g[20]);
    h.typed('extTitle', 'LocalStringMapEntry', g[21]); h.typed('outboundColor', 'Color', g[22]);
    var background = g[23], backgroundTicks = at(background, [1, 2]);
    if (!Array.isArray(background) || background.length !== 3 || background[0] !== '3' ||
        !Array.isArray(background[1]) || background[1].length !== 3 || background[1][0] !== '0' ||
        !same(background[1][1], '["1","0","0"]') || !/^\d+$/.test(backgroundTicks) ||
        !same(background[2], '["0","0"]') || g[24] !== '0' || !same(g[27], '["0","0","0"]') ||
        (g[30] !== '1' && !(g[0] === '18' && g[30] === '0'))) ok = false;
    w.open(h.tag('backIntervals')); ticks('collection'); h.leaf('ticks', backgroundTicks || '0'); w.close(h.tag('backIntervals'));
    h.typed('linksColor', 'Color', g[25]); h.typed('linksLine', 'ChartLine', g[26]);
    en('showPointsText', GANTT_ENUMS.showPointsText, g[28]); en('showData', GANTT_ENUMS.showData, g[29]);
    en('textPlacement', GANTT_ENUMS.textPlacement, g[31] === undefined ? '0' : g[31]);
    en('intervalTextRepresentation', GANTT_ENUMS.intervalTextRepresentation, g[32] === undefined ? '0' : g[32]);
    if (g[0] === '20') {
        if (editBegin) date('intervalEditBeginBorder', editBegin);
        if (editEnd) date('intervalEditEndBorder', editEnd);
        en('intervalEditStep', ['Auto', 'Second', 'Minute', 'Hour', 'Day', 'Week', 'Month', 'Quarter', 'Year'], editStep);
    } else if (showDefaultEditStep) h.leaf('intervalEditStep', 'Auto');
    return ok;
}
/* the virtual tables seen as the main table of a list; another category is not known yet and keeps its list without settings */
var VIRTUAL_TABLES = {
    AccumulationRegister: { '3': 'Balance', '4': 'Turnovers' },
    InformationRegister: { '3': 'SliceLast' },
    AccountingRegister: { '3': 'RecordsWithExtDimensions', '4': 'Balance' },
    Task: { '2': 'TasksByExecutive' }
};
function requiredListFieldUnavailable(ctx, owner, props, field, secondary) {
    var unavailable = listTilde(ctx, owner, field);
    // The row picture is supplied by the list, outside the query projection.
    if (field === 'DefaultPicture' || !owner || ctx.opts.ext || !ctx.opts.refName) return unavailable;
    var tableId = props.MainTableCategory?.[1] === '1' && props.MainTable?.[2];
    var table = tableId && ctx.opts.refName(tableId) || '';
    // A list directly over a document retains Posted in UseAlways even when posting is disabled.
    if (!owner.manual) return field === 'Posted' && /^Document\.[^.]+$/.test(table) ? false : unavailable;
    if (!isStr(props.QueryText?.[1])) return unavailable;
    var legacyProjection = ctx.opts.ext === false && ctx.opts.compat > 0 && ctx.opts.compat <= 80308;
    if (unavailable) {
        if (!owner.brokenQuery && table && !secondary && owner.availFields && owner.avail?.[field] && ctx.opts.tableHasSection?.(tableId, field)) {
            // A projected tabular section supplies a nested data set to UseAlways.
            var projection = listProjection(owner);
            var select = legacyListQuerySelect(owner, projection.projection);
            if (select?.fields.some(column => {
                var parts = column.expression?.type === 'CompoundIdentifier' && column.expression.parts;
                return !column.alias && parts?.length === 3 && parts[2] === '*' && parts[1].toLowerCase() === field.toLowerCase() &&
                    listProjectionTable(owner, projection, parts[0])?.toLowerCase() === table.toLowerCase();
            })) return false;
        }
        // A projected localized data version supplies its saved standard name in UseAlways.
        if (!owner.brokenQuery && table && field === 'DataVersion') {
            var versionProjection = firstUnionPart(lastBatchQuery(props.QueryText[1].s));
            var versionPaths = Object.create(null);
            var versionFields = queryFields(versionProjection, versionPaths);
            if (secondary === 'ВерсияДанных' && Object.hasOwn(versionFields, secondary)) return false;
            // Old catalog lists can omit the second name from the field map.
            var sourceVersion = versionPaths['ВерсияДанных'];
            if (!secondary && (legacyProjection || !owner.availFields) && table.startsWith('Catalog.') && sourceVersion?.[1] === 'ВерсияДанных' &&
                listProjectionTable(owner, { projection: versionProjection }, sourceVersion[0])?.toLowerCase() === table.toLowerCase()) return false;
        }
        // A register's slice can use a bilingual catalog header from the query result.
        if (!owner.brokenQuery && owner.mainTable && props.MainTableCategory?.[1] === '3' &&
            (field === 'Ref' || field === 'IsFolder') && secondary === STD_FIELD_RUSSIAN[field] &&
            /^InformationRegister\.[^.]+$/.test(ctx.opts.refName(props.MainTable[2]) || '')) {
            var sliceFields = owner.selected || (owner.selected = queryFields(props.QueryText[1].s));
            if (Object.hasOwn(sliceFields, field) || Object.hasOwn(sliceFields, secondary)) return false;
        }
        return true;
    }
    if (field !== 'Type' && field.indexOf('.') < 0 && /^DocumentJournal\.[^.]+$/.test(table) &&
        !STD_FIELD_ENGLISH[field] && !STD_FIELD_NAMES[field] && ctx.opts.tableHasField?.(tableId, field)) {
        // A journal's column used inside an expression is not part of the list's projection.
        var journalQuery = firstUnionPart(lastBatchQuery(props.QueryText[1].s));
        var journalFields = owner.selected || (owner.selected = queryFields(journalQuery));
        if (!Object.hasOwn(journalFields, field) && mainTableSelectAll(owner, journalQuery, table) === false) return true;
    }
    // A composition filter over the column ({ГДЕ Т.Ссылка.*}) keeps its standard name whatever the alias.
    if (!secondary && (field === 'Code' || field === 'Ref') && /^Catalog\.[^.]+$/.test(table) &&
        !standardFieldFiltered(ctx, owner, field)) {
        var codeQuery = firstUnionPart(lastBatchQuery(props.QueryText[1].s));
        var codePaths = {}, codeAliases = new Set();
        var codeFields = queryFields(codeQuery, codePaths, codeAliases);
        var translated = STD_FIELD_RUSSIAN[field], source = codePaths[translated]?.[1];
        if (!Object.hasOwn(codeFields, field) && codeAliases.has(translated) &&
            (source === field || source === translated) && mainTableSelectAll(owner, codeQuery, table) === false) {
            var outerSelect = legacyListQuerySelect(owner, codeQuery);
            // A name declared in a joined subquery does not rename the catalog's required field.
            if (!outerSelect || outerSelect.fields.some(function (column) {
                var member = column.expression?.type === 'CompoundIdentifier' && column.expression.parts.at(-1);
                return column.alias === translated && (member === field || member === translated);
            })) return true;
        }
    }
    if (legacyProjection && field === 'Ref' && /^Catalog\.[^.]+$/.test(table)) {
        // A nested query can contain a reference even when the outer projection has renamed it.
        var outer = legacyListQuerySelect(owner, props.QueryText[1].s);
        if (outer) {
            var reference = /^(?:Ref|Ссылка)$/i;
            var renamed = outer.fields.some(f => f.alias && !reference.test(f.alias) &&
                f.expression?.type === 'CompoundIdentifier' && reference.test(f.expression.parts.at(-1)));
            var projectedReference = outer.fields.some(f => /^(?:Ref|Ссылка|\*)$/i.test(
                f.alias || f.expression?.name || f.expression?.parts?.at(-1) || ''));
            if (renamed && !projectedReference) return true;
        }
    }
    var registerDimension = ctx.opts.ext === false && ctx.opts.compat > 0 && ctx.opts.compat < 80300 &&
        /^InformationRegister\.[^.]+$/.test(table) && ctx.opts.memberKind?.(tableId, field) === 'Dimension';
    var taskTable = /^Task\.[^.]+$/.test(table);
    if ((registerDimension || taskTable) && !owner.calculated?.[field]) {
        // The query can project the alternate name saved for a standard task field.
        var selectionQuery = firstUnionPart(lastBatchQuery(props.QueryText[1].s));
        var projection = owner.selected || (owner.selected = queryFields(selectionQuery));
        var primaryName = field.toLowerCase();
        var localized = legacyProjection || projectedUnderBothNames(owner, STD_FIELD_RUSSIAN[field]) ? STD_FIELD_RUSSIAN[field] : null;
        var alternateName = taskTable && (secondary || localized)?.toLowerCase();
        var projected = Object.keys(projection).some(function (name) {
            var lower = name.toLowerCase();
            return lower === primaryName || lower === alternateName;
        });
        if (!projected && mainTableSelectAll(owner, selectionQuery, table) === false) return true;
    }
    var folder = field === 'IsFolder' && !secondary && /^Catalog\./.test(table);
    if (!folder && (!owner.availFields || !Object.hasOwn(STD_FIELD_NAMES, field))) return false;
    var query = firstUnionPart(lastBatchQuery(props.QueryText[1].s.replace(/"(?:""|[^"])*"|\/\/[^\r\n]*/g, ' ')));
    if (folder) {
        // A separately projected folder flag under the localized name does not supply the English required field.
        var paths = {}, aliases = new Set(), selectedFolder = queryFields(query, paths, aliases);
        return !selectedFolder.IsFolder && aliases.has('ЭтоГруппа') &&
            /^(?:ЭтоГруппа|IsFolder)$/i.test(paths['ЭтоГруппа']?.[1] || '');
    }
    // The explicit data-composition projection controls the required fields when automatic filling is disabled.
    var selection = /\{\s*(?:ВЫБРАТЬ|SELECT)\s+([^{}]*)\}/iu.exec(query);
    if (props.AutoFillAvailableFields?.[1] === '0' && selection && !/^\s*\*\s*(?:,|$)/.test(selection[1])) {
        var fields = queryFields('SELECT ' + selection[1].replace(/\.\s*\*(?=\s*(?:,|$))/g, ''));
        return !Object.hasOwn(fields, field) && !Object.hasOwn(fields, STD_FIELD_NAMES[field]);
    }
    // An aliased standard column can remain in the saved data set after the public name changes.
    if (/\.\s*\*/.test(query)) return false;
    var paths = {}, selected = queryFields(query, paths);
    return !Object.hasOwn(selected, field) && Object.values(paths).some(function (path) { return path[1] === field; });
}
/* <Settings xsi:type="DynamicList">: the same filter, order and appearance cells in every list */
/* the mode of 8.2 keeps a setting's presentation as a string: the one of the saved text in languages */
function plainPresentations(lines) {
    var out = [];
    for (var i = 0; i < lines.length; i++) {
        var open = /^(\t*)<(dcsset:(?:userSettingPresentation|presentation)) xsi:type="v8:LocalStringType">$/.exec(lines[i]);
        var text = open && /^\t*<v8:content>([^]*)<\/v8:content>$/.exec(lines[i + 3] || '');
        if (text && /^\t*<v8:item>$/.test(lines[i + 1]) && lines[i + 5] === open[1] + '</' + open[2] + '>') {
            out.push(open[1] + '<' + open[2] + ' xsi:type="xs:string">' + text[1] + '</' + open[2] + '>');
            i += 5;
        } else out.push(lines[i]);
    }
    return out;
}
function listSettingsXml(ctx, w, rec, afterAlways) {
    var p = listProps(rec), conf = !!ctx.opts.refName;
    var mt = p.MainTable, cat = p.MainTableCategory, manual = p.ManualQuery, dyn = p.DynamicalDataSelection;
    if (!manual || !dyn) return false;
    var hasTable = !!mt && !!cat && Array.isArray(mt) && mt.length >= 3 && String(mt[2]) !== '00000000-0000-0000-0000-000000000000';
    /* in a configuration a list without a main table (a manual query) writes its settings without one */
    var name = hasTable && conf ? ctx.opts.refName(String(mt[2])) : null;
    if (name && String(cat[1]) !== '1') {
        var virtual = (VIRTUAL_TABLES[name.split('.')[0]] || {})[String(cat[1])];
        if (!virtual) return false;
        name += '.' + virtual;
    }
    // An external object or a reference to an unavailable table keeps the category and UUID.
    if (hasTable && !name) {
        if (conf && (!UUID.test(String(mt[2])) || !/^\d+$/.test(String(cat[1])))) return false;
        name = String(cat[1]) + ':' + String(mt[2]);
    }
    var q = p.QueryText;
    /* the fields the list always reads: ReqMapFieldId<n> = the id of a field of the field table */
    var always = [], seen = new Set(), detached = ctx.opts.onDetachedFormField && new Set();
    var attribute = String(rec[1][0]), ln = isStr(rec[3]) ? rec[3].s : '', own = ctx.attrs[attribute];
    if (ctx.opts.ext === false && !p.AutoSaveUserSettings && detachedFormId(attribute)) {
        ctx.opts.onDetachedFormField?.(['list-auto-save-absent', attribute]);
    }
    var fields = listFields(rec);
    for (var ri = 0; p['ReqMapFieldId' + ri]; ri++) {
        /* a negative code is a member of the list itself (Бух3: ReqMapFieldId = -1 → Список.Order, 33 forms) */
        var rid = String(p['ReqMapFieldId' + ri][1]);
        if (seen.has(rid)) {
            if (detached?.has(rid)) ctx.note('UseAlways: повтор неразрешённого поля ' + rid);
            continue;
        }
        seen.add(rid);
        var fname = fields?.[rid] || (rid === '10000000' ? 'DefaultPicture' : DYNAMIC_LIST_MEMBERS[rid]);
        if (!fname && rid === '1000000001' && p.MainTableCategory?.[1] === '1' &&
            /^Catalog\./.test(ctx.opts.refName?.(p.MainTable?.[2]) || '') &&
            ctx.opts.tableHasField?.(p.MainTable[2], 'DeletionMark')) {
            // An older list can require the main catalog's deletion mark without a field-map entry.
            always.push(ln + '.DeletionMark');
            continue;
        }
        // A displaced entry keeps its ID even when the query supplies the current field with the same name.
        var firstId = fields?.$firstId?.get(fname), displaced = firstId && firstId !== rid;
        var projectedCase = !displaced && fields?.[rid] && own && projectedListFieldCase(ctx, own, fname, fields.$second?.[rid]);
        if (!displaced && fields?.[rid]) fname = projectedCase || own?.fields?.[rid] || fname;
        var unavailable = fname && fname !== DYNAMIC_LIST_MEMBERS[rid] &&
            (displaced || !projectedCase && requiredListFieldUnavailable(ctx, own, p, fname, fields?.$second?.[rid]));
        if (!unavailable) fname = listImplicitCatalogField(ctx, own, fname) || fname;
        /* a manual query keeps the second name of a standard field only, as its paths do (~Список.Ref~Список.Ссылка);
         * without the configuration only a query with a main table (АРМ_Менеджер: a task list) */
        var sec = fname && (!conf || unavailable) && (!(own && own.manual) || (ctx.opts.refName || own.mainTable) && STD_FIELD_ENGLISH[fname]) ? fields?.$second?.[rid] : null;
        /* a field kept under a mark of its absence ([Ref~Список].Ссылка) reads by the name after it */
        if (fname) always.push((unavailable ? '~' : '') + ln + '.' + fname.replace(/^\[[^\]]*\]\./, '') + (sec ? '~' + ln + '.' + sec : ''));
        // An unnamed zero entry is an empty slot and has no XML field.
        else if (rid !== '0') {
            if (ctx.opts.ext === false && plainForm && ctx.opts.onDetachedFormField && own?.fields &&
                detachedListField(rid) && detachedFormId(attribute)) {
                recordDetachedFormField(ctx, own, ['require', attribute, always.length + detached.size, rid]);
                detached.add(rid);
            }
            // The platform leaves such a field out, but a query of a mode before 8.3 can still name it (УТ 11: one list).
            else if (!ctx.opts.platformExport || own?.manual && own.mainTable && ctx.opts.compat > 0 && ctx.opts.compat < 80300) ctx.note('UseAlways: поле ' + rid);
        }
    }
    if (always.length) { always.sort(); w.open('UseAlways'); always.forEach(function (f) { w.leaf('Field', f); }); w.close('UseAlways'); }
    if (afterAlways) afterAlways();
    w.open('Settings', ' xsi:type="DynamicList"');
    if (p.AutoFillAvailableFields && p.AutoFillAvailableFields[1] === '0') w.leaf('AutoFillAvailableFields', 'false');
    w.leaf('ManualQuery', manual[1] === '1' ? 'true' : 'false');
    w.leaf('DynamicDataRead', dyn[1] === '1' ? 'false' : 'true');
    if (q && isStr(q[1]) && q[1].s) w.leaf('QueryText', q[1].s);
    var sf = serverStateFields(p, ctx), pad = new Array(w.d).join('\t');
    if (sf) sf.forEach(function (blk) {
        rootPrefixes(blk, ctx.opts.v85).forEach(function (line) {
            if (!ctx.opts.noDcssch) line = line.replace(' xmlns:dcssch="http://v8.1c.ru/8.1/data-composition-system/schema"', '');
            w.lines.push(pad + localTypesPrefix(line, pad.length));
        });
    });
    if (name) w.leaf('MainTable', name);
    /* A query list can use field values, a row key or a row number. */
    var keyType = p.KeyType && { 1: 'FieldValue', 2: 'RowKey', 3: 'RowNumber' }[String(p.KeyType[1])];
    if (keyType) w.leaf('KeyType', keyType);
    /* the fields go without the type too (РасширениеКонфигурации: ФормаВыбораТС, KeyField Ссылка alone) */
    var keyList = p.KeyFields && Array.isArray(p.KeyFields[2]) ? p.KeyFields[2] : [];
    for (var ki = 1; ki < keyList.length; ki++) if (Array.isArray(keyList[ki]) && isStr(keyList[ki][1])) w.leaf('KeyField', keyList[ki][1].s);
    /* after the fields and the main table (ЗУП 8.5 and the pairs: 60 lists, no exception) */
    /* in the order the record keeps them (Бух3: AutoSaveUserSettings first in 8 lists) */
    Object.keys(p).filter(function (k) { return k === 'GetInvisibleFieldPresentations' || k === 'AutoSaveUserSettings'; }).forEach(function (k) {
        if (p[k][1] === '0') w.leaf(k, 'false');
    });
    /* a list saved with its group settings and nothing in any part: an empty tag */
    var presentation = p.GroupSelectedSettingPresentation && p.GroupSelectedSettingPresentation[2];
    var hasPresentation = Array.isArray(presentation) && +presentation[0] > 0;
    if (p.GroupSelectedSettingViewMode && !hasPresentation && (!p.Group || emptySettingsPart(p.Group)) &&
        (!p.DataParameters || emptySettingsPart(p.DataParameters)) &&
        ['Filter', 'Order', 'Appearance'].every(function (n) { return p[n] && emptySettingsPart(p[n]); })) {
        w.empty('ListSettings'); w.close('Settings'); return true;
    }
    w.open('ListSettings');
    /* the parts the list keeps as settings XML (a part with items is written from it) */
    var parts = settingsParts(ctx, rec, w.d, manual[1] === '1' && p.QueryText?.[1]?.s);
    parts.DataParameterValues = listDataParameterSettings(parts.DataParameterValues, sf, ctx.opts.noDcssch);
    var legacySettings = ctx.opts.compat > 0 && ctx.opts.compat < 80300;
    var legacyListDefaults = ctx.tree?.[1]?.[0] === '28' && ctx.opts.compat >= 80300 && ctx.opts.compat <= 80308;
    var legacyImplicitSettings = !p.AutoSaveUserSettings;
    function part(root, tag, id) {
        var lines = parts[root];
        if (lines) {
            if (root === 'Filter') {
                var normalizeFilter = ctx.opts.ext === false && (ctx.opts.v85 || legacySettings);
                var explicitId = lines.some(function (line) { return /^\t<dcsset:userSettingID>[^<]+/.test(line); });
                lines = lines.filter(function (line) {
                    if (/^\s*<dcsset:right xsi:type="dcscor:DesignTimeValue"\/>$/.test(line)) return false;
                    if (!normalizeFilter || !/^\t<dcsset:viewMode>/.test(line)) return true;
                    // Quick access has no explicit root mode. Older lists need a user setting ID for a custom mode.
                    return !(legacySettings && !explicitId) && line !== '\t<dcsset:viewMode>QuickAccess</dcsset:viewMode>';
                });
            }
            var pd = new Array(w.d + 1).join('\t');
            // A list without the saved-settings flag keeps the filter's defaults in every mode, as its order does (ibcmd 8.5.4, 26 configurations).
            var writePartDefaults = root === 'Filter' ? legacyListDefaults || ctx.opts.ext === false && (legacySettings || legacyImplicitSettings) :
                root === 'Order' ? legacySettings || legacyListDefaults || legacyImplicitSettings :
                    root === 'ConditionalAppearance' && (legacySettings || legacyListDefaults || legacyImplicitSettings);
            if (writePartDefaults &&
                lines.some(function (l) { return l.indexOf('<dcsset:item') >= 0; }) &&
                !lines.some(function (l) { return /^\t<dcsset:(viewMode|userSettingID)>/.test(l); })) {
                var end = lines.length - 1;
                lines = lines.slice(0, end).concat('\t<dcsset:viewMode>Normal</dcsset:viewMode>',
                    '\t<dcsset:userSettingID>' + id + '</dcsset:userSettingID>', lines[end]);
            }
            if (oldMode82(ctx)) lines = plainPresentations(lines);
            lines.forEach(function (l) { w.lines.push(pd + l); });
            return;
        }
        /* a part without items saved as XML (8.5): its own view mode and id, each only when it has one; nothing when neither (ERP, 98 lists) */
        var own = settingsPartXml(p[root === 'ConditionalAppearance' ? 'Appearance' : root]);
        if (own !== null) {
            var vm = /<viewMode>([^<]+)</.exec(own), uid = /<userSettingID>([^<]+)</.exec(own);
            if (!vm && !uid) return;
            w.open(tag); if (vm) w.leaf('dcsset:viewMode', vm[1]); if (uid) w.leaf('dcsset:userSettingID', uid[1]); w.close(tag);
            return;
        }
        w.open(tag); w.leaf('dcsset:viewMode', 'Normal'); w.leaf('dcsset:userSettingID', id); w.close(tag);
    }
    part('Filter', 'dcsset:filter', 'dfcece9d-5077-440b-b6b3-45a5cb4538eb');
    if (parts.DataParameterValues) part('DataParameterValues', 'dcsset:dataParameters');
    part('Order', 'dcsset:order', '88619765-ccb3-46c6-ac52-38e9c992ebd4');
    part('ConditionalAppearance', 'dcsset:conditionalAppearance', 'b75fecce-942b-4aed-abc9-e6a02e460fb3');
    var hasGroupItems = parts.GroupItems && parts.GroupItems.length > 1;
    if (hasGroupItems) {
        w.open('dcsset:item', ' xsi:type="dcsset:StructureItemGroup"');
        var groupPad = w.tabs();
        nestedGroupItems(parts.GroupItems).forEach(function (line) { w.lines.push(groupPad + line); });
        w.close('dcsset:item');
    }
    /* the grouping items: view mode 0 is Normal, 1 is not written; an empty id is not written (ДО: 818 Normal, 22 and 18 lists of the two) */
    var gvm = p.GroupSelectedSettingViewMode, gid = p.GroupSelectedSettingId;
    var writeGroupDefaults = !legacySettings;
    if (Array.isArray(gvm) ? gvm[1] === '0' : writeGroupDefaults) w.leaf('dcsset:itemsViewMode', 'Normal');
    if (Array.isArray(gid)) {
        if (isStr(gid[1]) && gid[1].s) w.leaf('dcsset:itemsUserSettingID', gid[1].s);
    } else if (writeGroupDefaults && (!hasGroupItems || legacyImplicitSettings)) {
        w.leaf('dcsset:itemsUserSettingID', '911b6018-f537-43e8-a417-da56b22f9aec');
    }
    if (hasPresentation) {
        w.open('dcsset:itemsUserSettingPresentation', ' xsi:type="v8:LocalStringType"');
        for (var li = 0; li < +presentation[0]; li++) {
            var lang = presentation[1 + li * 2], content = presentation[2 + li * 2];
            if (!isStr(lang) || !isStr(content)) continue;
            w.open('v8:item'); w.leaf('v8:lang', lang.s); w.leaf('v8:content', content.s); w.close('v8:item');
        }
        w.close('dcsset:itemsUserSettingPresentation');
    }
    w.close('ListSettings');
    w.close('Settings');
    return true;
}

/* a list keeps its grouping fields in one list; the export writes each next field as a grouping nested in the one before
 * (Битрикс24: 18 lists of 2 to 8 fields, one field per grouping in every one) */
function nestedGroupItems(lines) {
    var head = lines[0], tail = lines[lines.length - 1], items = [], cur = null;
    for (var i = 1; i < lines.length - 1; i++) {
        if (/^\t<dcsset:item[ >]/.test(lines[i])) { cur = [lines[i]]; items.push(cur); if (/\/>$/.test(lines[i])) cur = null; continue; }
        if (!cur) return lines;
        cur.push(lines[i]);
        if (lines[i] === '\t</dcsset:item>') cur = null;
    }
    if (items.length < 2 || !items.every(function (x) { return /xsi:type="dcsset:GroupItemField"/.test(x[0]); })) return lines;
    return (function chain(k) {
        var out = [head].concat(items[k], [tail]);
        if (k + 1 < items.length) out = out.concat(['<dcsset:item xsi:type="dcsset:StructureItemGroup">'], chain(k + 1).map(function (l) { return '\t' + l; }), ['</dcsset:item>']);
        return out;
    })(0);
}
/* {2, {0, constant}, {-n}}: a member of a constant's value in a constants set */
function constantMember(ctx, it) {
    return +it[0] > 1 && Array.isArray(it[1]) && it[1][0] === '0' && !!ctx.opts.refName && /^Constant\./.test(ctx.opts.refName(String(it[1][1])) || '');
}
/* the fields of an object attribute the form always reads: cell 8 = {0, n, {k, path…}…}; the path {-8} is the register records, {0, id} a member of the object */
function useAlwaysXml(ctx, w, r) {
    var l = r[8];
    if (ctx.attrs[String(r[1][0])] === undefined) return;
    /* a set of constants keeps what differs from the default: the constants read always by default, each one the form names turned over
     * (Бух3: 25 of 25 forms; the default is a flag of the constant itself) */
    var set = ctx.opts.constantsUseAlways && JSON.stringify(r[5] || '').indexOf('dcfc3784-a14f-4786-ac7b-c82db5ba275f') >= 0 ? ctx.opts.constantsUseAlways(!!ctx.opts.v85) : null;
    if (set && Array.isArray(l)) {
        var own = ctx.attrs[String(r[1][0])], flip = {};
        set.forEach(function (n) { flip[n] = !flip[n]; });
        for (var si = 0; si < +l[1]; si++) {
            var sit = l[2 + si];
            if (!Array.isArray(sit) || sit[0] !== '1' || !Array.isArray(sit[1]) || sit[1][0] !== '0') continue;
            var id = String(sit[1][1]);
            if (!ctx.opts.v85 && ctx.opts.constantValueIsStorage?.(id)) continue;
            var cn = String(ctx.opts.refName(id) || '');
            if (/^Constant\.[^.]+$/.test(cn)) { cn = cn.slice(9); flip[cn] = !flip[cn]; }
        }
        var setOut = Object.keys(flip).filter(function (n) { return flip[n]; }).map(function (n) { return own.name + '.' + n; }).sort();
        if (!setOut.length) return;
        w.open('UseAlways');
        setOut.forEach(function (f) { w.leaf('Field', f); });
        w.close('UseAlways');
        return;
    }
    if (!Array.isArray(l) || !(+l[1] > 0)) return;
    var out = [];
    var types = ctx.opts.externalObject && patternTypeNames(ctx, r[5]);
    var unresolved = types?.length === 1 && !types[0];
    for (var i = 0; i < +l[1]; i++) {
        var it = l[2 + i];
        if (!Array.isArray(it)) return;
        /* a member of a constant's value ({2, {0, constant}, {-2}}): the export writes none such (0 in four configurations), the platform rejects it */
        if (constantMember(ctx, it)) continue;
        /* a borrowed form keeps a path it cannot resolve as its cells (Ремонты: ПриемкаТоваровНаХранение) */
        var upath = [String(+it[0] + 1), [String(r[1][0])]].concat(it.slice(1));
        var path = unresolved ? rawDataPath(ctx, upath) || dataPath(ctx, upath)
            : dataPath(ctx, upath) || rawDataPath(ctx, upath);
        if (!path) { ctx.note('UseAlways: поле ' + JSON.stringify(it)); return; }
        out.push(path);
    }
    if (!out.length) return;
    out.sort();
    w.open('UseAlways');
    out.forEach(function (f) { w.leaf('Field', f); });
    w.close('UseAlways');
}
/* a value list keeps the type of its items in the property bag {0, 1, "ElementType", {"#", type-description class, pattern}} */
var TYPE_DESCRIPTION = 'f5c65050-3bbb-11d5-b988-0050bae0a95d';
function valueListSettingsXml(ctx, w, r, bag) {
    if (!isValueList({ rec: r }) || !Array.isArray(bag) || bag[0] !== '0' || bag[1] !== '1' || !isStr(bag[2]) || bag[2].s !== 'ElementType') return;
    var d = bag[3];
    if (!Array.isArray(d) || d[1] !== TYPE_DESCRIPTION) { ctx.note('ElementType ' + s(bag[3])); return; }
    var was = ctx.opts.unresolvedType;
    if (was != null) ctx.opts.unresolvedType = 'none';
    try { typeXml(ctx, w, d[2], 'Settings', ' xsi:type="v8:TypeDescription"'); } finally { ctx.opts.unresolvedType = was; }
}
function formAttrRef(ctx, w, tag, v, number) {
    if (typeof number === 'string' && /^\d+$/.test(number)) { w.leaf(tag, number, ' xsi:type="xs:decimal"'); return; }
    if (!Array.isArray(v) || v[0] === '0') return;
    var a = v[0] === '1' && Array.isArray(v[1]) ? ctx.attrs[String(v[1][0])] : null;
    // Reports and borrowed forms can refer to attributes absent from their own attribute list.
    var id = v[0] === '1' && Array.isArray(v[1]) ? String(v[1][0]) : '';
    var keepZero = adoptedForm || inBaseForm || tag === 'ReportResult' || tag === 'DetailsData';
    if (!a && (/^[1-9]\d*$/.test(id) || id === '0' && keepZero)) { w.leaf(tag, id); return; }
    if (a) w.leaf(tag, a.name); else ctx.note('Form.' + tag + ' ' + s(v));
}
/* the conditional appearance of the form: settings XML in the last cell of the attribute list; a colour of the configuration is kept by its id */
var FORM_APPEARANCE_RU = { TextColor: 'ЦветТекста', BackColor: 'ЦветФона', Font: 'Шрифт', Format: 'Формат', Text: 'Текст', MarkIncomplete: 'ОтметкаНезаполненного' };
function formAppearanceLines(ctx) {
    var a = ctx.tree[3], x = Array.isArray(a) ? a[a.length - 1] : null;
    if (!x || typeof x !== 'object' || x.b64 === undefined) return null;
    var bytes = b64bytes(x.b64), text = (typeof TextDecoder === 'function' ? new TextDecoder('utf-8').decode(bytes) : Buffer.from(bytes).toString('utf8')).replace(/^﻿/, '');
    var lines = text.split(/\r?\n/), from = lines.indexOf('\t<conditionalAppearance>'), to = lines.indexOf('\t</conditionalAppearance>');
    if (from < 0 || to <= from + 1) return null;
    /* the items go one level below the form's <ConditionalAppearance>: the tabs of the root and of the part come off */
    var appearance = rootPrefixes([rootDecls(lines.slice(0, from + 1).join(' '))].concat(settingsTags(ctx, lines.slice(from + 1, to).map(function (l) { return l.replace(/^\t{1,2}/, ''); }))), ctx.opts.v85).slice(1)
        /* an empty picture is written in the readable namespace (ДО: v8ui:Picture stored, xr:Picture exported) */
        .map(function (l) { return l.replace(/^(\t*<dcscor:value) xsi:type="v8ui:Picture"\/>$/, '$1 xsi:type="xr:Picture"/>'); });
    if (ctx.opts.scriptVariant !== 'Russian') return appearance;
    var inside = false;
    return appearance.map(function (line) {
        if (/<dcsset:appearance>/.test(line)) inside = true;
        if (/<\/dcsset:appearance>/.test(line)) inside = false;
        return inside ? line.replace(/<dcscor:parameter>(\w+)<\/dcscor:parameter>/, function (all, name) {
            return Object.hasOwn(FORM_APPEARANCE_RU, name) ? '<dcscor:parameter>' + FORM_APPEARANCE_RU[name] + '</dcscor:parameter>' : all;
        }) : line;
    });
}
function spreadsheetAttributeSettings(ctx, w, attribute, bag) {
    if (!Array.isArray(bag) || !isStr(bag[2]) || bag[2].s !== 'Moxel') return false;
    var value = bag[3];
    try {
        if (!TX || !TX.spreadsheetSettings || !Array.isArray(value) ||
            !isStr(value[0]) || value[0].s !== '#' || value[1] !== 'e603103e-a318-4edc-a014-b1c6cf94d49f') {
            throw new Error('неизвестная запись табличного документа');
        }
        var names = ctx.opts.refName, types = ctx.opts.typeName;
        var result = TX.spreadsheetSettings(value[2], {
            depth: w.d + 1, format: ctx.opts.v85 ? '85' : '83',
            names: names && new Proxy({}, { get: function (_, id) { return names(id); } }),
            types: types && new Proxy({}, { get: function (_, id) { var t = types(id); return t && t.replace(/^cfg:/, ''); } })
        });
        w.open('Settings', ' xmlns:mxl="http://v8.1c.ru/8.2/data/spreadsheet" xsi:type="mxl:SpreadsheetDocument"');
        result.lines.forEach(function (line) { w.lines.push(line); });
        w.close('Settings');
        result.notes.forEach(function (note) { ctx.note(attribute[3].s + '.Settings: ' + note); });
    } catch (err) {
        ctx.note(attribute[3].s + '.Settings: ' + err.message);
    }
    return true;
}

/* a planner attribute: {0, 1, "Planner", {"#", 43dc7f37…, {8, …}}} (web/v8-planner-xml.js) */
function plannerAttributeSettings(ctx, w, attribute, bag) {
    if (!Array.isArray(bag) || !isStr(bag[2]) || bag[2].s !== 'Planner') return false;
    var PX = root.V8PlannerXml || (typeof require === 'function' ? require('./v8-planner-xml.js') : null);
    try {
        if (!PX) throw new Error('не загружен web/v8-planner-xml.js');
        var names = ctx.opts.refName;
        var now = new Date();
        var today = ctx.opts.platformExport && String(now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate());
        PX.plannerXml(bag[3], { depth: w.d, names: names, today: today }).forEach(function (line) { w.lines.push(line); });
    } catch (err) { ctx.note(attribute[3].s + '.Settings: ' + err.message); }
    return true;
}

var FLOWCHART_CONTEXT = {
    id: '4af83795-fc2a-48cd-9bea-ce665789a62c',
    ns: 'http://v8.1c.ru/8.2/data/graphscheme',
    grid: { '0': 'None', '3': 'Lines' }
};
function flowchartAttributeSettings(ctx, w, attribute, bag) {
    if (!Array.isArray(bag) || !isStr(bag[2]) || bag[2].s !== 'Flowchart') return false;
    var value = bag[3], container = value && value[2], block = at(container, [1, 0]);
    var color = Array.isArray(block) && TX?.colorText(block[1], ctx.opts.refName);
    if (!color && Array.isArray(block?.[1]) && block[1][1] === '4' && block[1][3] !== '5' && at(block[1], [2, 0]) === '0') color = 'auto';
    var grid = block && FLOWCHART_CONTEXT.grid[block[5]];
    var print = Array.isArray(block) && block.slice(7);
    var itemCount = container?.[2];
    if (!Array.isArray(value) || !isStr(value[0]) || value[0].s !== '#' || value[1] !== FLOWCHART_CONTEXT.id ||
        !Array.isArray(container) || container[0] !== '5' || !/^[0-9]+$/.test(itemCount) ||
        container.length !== 4 + 2 * Number(itemCount) || container[1]?.length !== 1 ||
        !/^\d+$/.test(container[container.length - 1]) || block?.[0] !== '1' || !color || !grid ||
        !/^[01]$/.test(block[2]) || !/^\d+$/.test(block[6]) || print.length !== 2 * +block[6] ||
        print.some(function (cell, i) {
            return i % 2 ? !Array.isArray(cell) || cell.length !== 2 || cell[0]?.s !== 'N' || !/^-?\d+(?:\.\d+)?$/.test(cell[1]) : !/^\d+$/.test(cell);
        })) {
        ctx.note(attribute[3].s + '.Settings: неизвестная запись графической схемы');
        return true;
    }
    var settingsAt = w.lines.length, settingsDepth = w.d;
    w.open('Settings', ' xmlns:d4p1="' + FLOWCHART_CONTEXT.ns + '" xsi:type="d4p1:FlowchartContextType"');
    w.leaf('d4p1:backColor', color);
    w.leaf('d4p1:enableGrid', block[2] === '1' ? 'true' : 'false');
    w.leaf('d4p1:drawGridMode', grid);
    w.leaf('d4p1:gridHorizontalStep', block[3]);
    w.leaf('d4p1:gridVerticalStep', block[4]);
    w.leaf('d4p1:bpUUID', '00000000-0000-0000-0000-000000000000');
    w.leaf('d4p1:useOutput', 'Auto');
    for (var i = 0; i < print.length; i += 2) {
        w.open('d4p1:printPropItem');
        w.leaf('d4p1:key', print[i]);
        w.leaf('d4p1:val', print[i + 1][1]);
        w.close('d4p1:printPropItem');
    }
    if (itemCount !== '0') {
        var FC = root.V8FlowchartXml || (typeof require === 'function' ? require('./v8-flowchart-xml.js') : null);
        try {
            if (!FC) throw new Error('не загружен web/v8-flowchart-xml.js');
            FC.contextItemsXml(container, w, { names: ctx.opts.refName });
        } catch (error) {
            w.lines.length = settingsAt;
            w.d = settingsDepth;
            ctx.note(attribute[3].s + '.Settings: ' + error.message);
            return true;
        }
    }
    w.close('Settings');
    return true;
}

function attributeColumnsXml(ctx, w, item, isList) {
    if (!item || !item.cols.length && !item.added) return;
    var columnXml = function (col) {
        w.open('Column', ' name="' + escAttr(col[3].s) + '" id="' + String(col[1]) + '"');
        w.local('Title', col[4]);
        typeXml(ctx, w, col[5]);
        /* viewing and editing by roles in cells 6 and 7, as an attribute's (ЗУП 8.5: ИзменениеГрафикаРаботыСписком) */
        rolesXml(ctx, w, 'View', col[6]);
        rolesXml(ctx, w, 'Edit', col[7]);
        if (col[9] === '1') w.leaf('FillCheck', 'ShowError');
        functionalOptionsXml(ctx, w, col[8]);
        w.close('Column');
    };
    /* a borrowed form leaves out a group of a table it cannot resolve, its columns too (Ремонты: ПриемкаТоваровНаХранение; пр: ИнвентаризацияНМА) */
    var groups = (item.added || []).slice().sort(compareAddedPaths).filter(function (g) {
        if (!ctx.opts.preserveFormColumnGroups && g.path[0] === '1' && attributeHoldsScalar(ctx, item)) return false;
        var last = g.path[+g.path[0]];
        var table = dataPath(ctx, g.path);
        // A dynamic list can retain columns for a field removed from its saved field map.
        if (!table && !ctx.opts.preserveFormColumnGroups && isList && item.fields && g.path[0] === '2' &&
            last?.length === 1 && /^[1-9]\d*$/.test(last[0]) && !Object.hasOwn(item.fields, last[0])) return false;
        // An object attribute can retain a group for a section that no longer belongs to its type.
        if (!table && !ctx.opts.preserveFormColumnGroups && +g.path[0] === 2 && last?.[0] === '0' &&
            last.length === 2 && ctx.opts.tabular && ctx.opts.refName &&
            /^cfg:\w+Object\./.test(attrTypeName(ctx, item)) &&
            (!ctx.opts.refName(last[1]) || foreignMember(ctx, item, last[1]))) return false;
        if (!ctx.opts.preserveFormColumnGroups && last?.length === 1 && +g.path[0] === 2) {
            var directColumn = item.cols.find(function (col) { return String(col[1]) === String(last[0]); });
            if (directColumn) {
                // The fixed columns of a value list nested in a value tree cannot be extended.
                if (isValueList({ rec: directColumn }) &&
                    (!g.cols.length || ctx.opts.ext === false && patternTypeNames(ctx, item.rec[5])?.[0] === 'v8:ValueTree')) return false;
                if (!g.cols.length || ctx.opts.platformExport) {
                    var types = patternTypeNames(ctx, directColumn[5]);
                    if (types && types.every(function (type) { return /^xs:/.test(type || '') || ctx.opts.platformExport && /^(?:cfg:\w+Ref\.|v8:ValueListType$)/.test(type || ''); })) return false;
                }
            }
        }
        if (item.addedScalars &&
            last && last[1] === '5bdad865-f2c5-434b-8041-ba4aad3b6687' &&
            item.addedScalars[JSON.stringify(g.path.slice(1, +g.path[0])) + '/' + last[0]] &&
            !(ctx.opts.preserveFormColumnGroups && table && !ctx.opts.detachShadowedColumns?.(g.record))) return false;
        // Nothing is kept for a section reached through the reference of the object (УК: Объект.Ref.ВыданныеАвансы).
        if (ctx.opts.platformExport && !g.cols.length && /\.Ref\.[^.]+$/.test(table || '')) return false;
        return !!table || !(adoptedForm || inBaseForm);
    });
    if (!item.cols.length && !groups.length) return;
    w.open('Columns');
    item.cols.forEach(columnXml);
    // Two groups of one table are one: the first column of a number holds (УК: ХранилищеП0007000001.Таблица of a VAT report).
    if (ctx.opts.platformExport) groups = groups.reduce(function (kept, g) {
        var same = kept.findIndex(function (other) { return JSON.stringify(other.path) === JSON.stringify(g.path); });
        if (same < 0) return kept.concat(g);
        var own = kept[same].cols, ids = own.map(function (col) { return String(col[1]); });
        kept[same] = Object.assign({}, kept[same], { cols: own.concat(g.cols.filter(function (col) { return ids.indexOf(String(col[1])) < 0; })) });
        return kept;
    }, []);
    groups.forEach(function (g) {
        // A group may still store columns for a table the form cannot name.
        var table = dataPath(ctx, g.path) || rawDataPath(ctx, g.path, true, true), at = ' table="' + escAttr(table || '') + '"';
        if (!table) ctx.note('AdditionalColumns: таблица');
        if (!g.cols.length) { w.empty('AdditionalColumns', at); return; }
        w.open('AdditionalColumns', at);
        g.cols.forEach(columnXml);
        w.close('AdditionalColumns');
    });
    w.close('Columns');
}

function attributesXml(ctx, w) {
    var a = ctx.tree[3], appearance = formAppearanceLines(ctx);
    function appearanceXml() {
        if (!appearance) return;
        w.open('ConditionalAppearance');
        var pd = w.tabs();
        appearance.forEach(function (l) { w.lines.push(pd + l); });
        w.close('ConditionalAppearance');
    }
    /* an adopted form and the form of an external object write the empty list */
    if (Array.isArray(a) && a[1] === '0' && !appearance && (adoptedForm || inBaseForm || ctx.opts.plain)) { w.empty('Attributes'); return; }
    if (!Array.isArray(a) || a[1] === '0' && !appearance) return;
    w.open('Attributes');
    for (var i = 0; i < +a[1]; i++) {
        var r = a[2 + i];
        if (!Array.isArray(r)) continue;
        w.open('Attribute', ' name="' + escAttr(isStr(r[3]) ? r[3].s : '') + '" id="' + String(r[1][0]) + '"');
        w.local('Title', r[4]);
        typeXml(ctx, w, r[5]);
        /* the cells 6 and 7: viewing and editing by roles */
        rolesXml(ctx, w, 'View', r[6]);
        rolesXml(ctx, w, 'Edit', r[7]);
        if (r[10] === '1') w.leaf('MainAttribute', 'true');
        if (r[11] === '1') w.leaf('SavedData', 'true');
        if (r[12] === '1') w.leaf('FillCheck', 'ShowError');
        var isList = JSON.stringify(r.slice(0, 8)).indexOf('65abad24-838b-4987-8b35-ed9e2bd4d9c8') >= 0;
        /* the fields always read come before the saved ones outside a list (AT: 23 of 23; Наборы: Объект.RegisterRecords) */
        if (!isList) useAlwaysXml(ctx, w, r);
        saveXml(ctx, w, r);
        /* the functional options: after the fields a list always reads (60 lists of the pairs), else here */
        var optionAt = 15 + (/^\d+$/.test(r[13]) ? +r[13] : 0);
        var foDone = false, fo = function () { if (!foDone) { foDone = true; functionalOptionsXml(ctx, w, r[optionAt]); } };
        var item = ctx.attrs[String(r[1][0])];
        if (isList) {
            var beforeSettings = function () { fo(); attributeColumnsXml(ctx, w, item, true); };
            if (!listSettingsXml(ctx, w, r, beforeSettings)) beforeSettings();
            useAlwaysXml(ctx, w, r);
        } else {
            fo();
            attributeColumnsXml(ctx, w, item, false);
            // The serialized columns are followed by settings, then functional options.
            var settings = r[optionAt - 1];
            if (!spreadsheetAttributeSettings(ctx, w, r, settings) && !plannerAttributeSettings(ctx, w, r, settings) &&
                !flowchartAttributeSettings(ctx, w, r, settings) &&
                !(Array.isArray(settings) && isStr(settings[2]) && settings[2].s === 'Chart' && Array.isArray(settings[3]) &&
                    chartSettingsXml(settings[3][3], w, null, oldMode82(ctx) ?
                        { names: ctx.opts.refName, compatibility: ctx.opts.compat, spreadsheetCompatibility: ctx.opts.compat } : { names: ctx.opts.refName })) &&
                !ganttAttributeSettings(ctx, w, r, settings)) valueListSettingsXml(ctx, w, r, settings);
        }
        w.close('Attribute');
    }
    appearanceXml();
    w.close('Attributes');
}
/* the groups of the command interface (learned from the pairs: the uuid of the group → its name) */
var CI_GROUPS = {
    'cb50f5c0-8013-4262-93a2-f0db379d6b6b': 'FormCommandBarImportant', 'eacad741-96b9-4b3a-bf79-dde9ecead1a1': 'FormNavigationPanelGoTo',
    'dc2ade0f-383e-4c78-85f2-c0dabc0e2dc0': 'FormCommandBarCreateBasedOn', '8ab1540c-0bfa-4fa6-a1e1-5d5069efc7d8': 'FormNavigationPanelSeeAlso',
    'dc11a6be-de1f-4b64-a7a5-9b17bf4ec9f2': 'FormNavigationPanelImportant'
};
var CI_TYPES = { 0: 'Auto', 1: 'Added' };
/* The navigation panel and the command bar store {0, n, item…}.
 * An item is {3, number, command, attribute path, type, group, index, default visibility, visibility by role}. */
function commandInterfaceXml(ctx, w) {
    var out = [];
    [[6, 'NavigationPanel'], [7, 'CommandBar']].forEach(function (sec) {
        var L = ctx.tree[sec[0]];
        if (!Array.isArray(L) || !(+L[1] > 0)) return;
        var items = [];
        for (var i = 0; i < +L[1]; i++) {
            var r = L[2 + i], cmd = null;
            if (!Array.isArray(r) || r[0] !== '3') { ctx.note('CommandInterface: элемент'); return; }
            var cell = r[2];
            if (Array.isArray(cell) && cell.length === 1 && /^\d+$/.test(cell[0])) cmd = String(cell[0]);
            else if (Array.isArray(cell) && cell.length === 2) {
                var n = String(cell[0]), u = String(cell[1]), rn = ctx.opts.refName ? ctx.opts.refName(u) : null;
                /* a command of the form itself by its number */
                if (u === COMMAND && ctx.commands[n]) cmd = 'Form.Command.' + ctx.commands[n];
                else if (n === '0' && rn && rn.split('.').length === 2 && OPEN_COMMANDS[rn.split('.')[0]]) {
                    cmd = ctx.opts.hasStdCommands && !ctx.opts.hasStdCommands(u) ? n + ':' + u :
                        rn + '.StandardCommand.' + OPEN_COMMANDS[rn.split('.')[0]];
                }
                else if (n === '0' && (rn || !LEARNED_COMMANDS[u])) cmd = rn || n + ':' + u;
                /* an object without standard commands, or one whose command the object does not give (no basis to create on, no owners): the cells as they are */
                else if (rn && n !== '0' && rn.split('.').length === 2 && ((ctx.opts.hasStdCommands && !ctx.opts.hasStdCommands(u)) || !objectGivesCommand(ctx, u, rn, n))) cmd = n + ':' + u;
                else if (rn && objectCommand(rn, n)) cmd = objectCommand(rn, n);
                else if ((n === '1' || n === '2') && rn && !/^Catalog\./.test(rn)) cmd = rn + '.StandardCommand.' + (n === '1' ? 'OpenByRecorder' : 'CreateBasedOn');
                /* {3 + k, register}: the register's records by the value of its k-th master dimension (3, 4, 5 → first, second, third in ЗУП) */
                else if (+n >= 3 && rn && /^InformationRegister\./.test(rn) && ctx.opts.masterDimension) { var md = ctx.opts.masterDimension(u, +n - 3); cmd = md ? rn + '.StandardCommand.OpenByValue.' + md : n + ':' + u; }
                else if (n === '3' && rn && /^InformationRegister\./.test(rn) && ctx.opts.dimensionOf && ctx.opts.ownerId && ctx.opts.dimensionOf(u, ctx.opts.ownerId)) cmd = rn + '.StandardCommand.OpenByValue.' + ctx.opts.dimensionOf(u, ctx.opts.ownerId);
                else if (LEARNED_COMMANDS[u] && n === '0') cmd = 'Form.StandardCommand.' + LEARNED_COMMANDS[u];
                else cmd = n + ':' + u;
            }
            var g = r[5], grp = Array.isArray(g) && g[1] ?
                (CI_GROUPS[g[1]] || (ctx.opts.refName && ctx.opts.refName(String(g[1]))) || (UUID.test(g[1]) ? g[1] : null)) : null;
            if (Array.isArray(g) && g[1] && !grp) { ctx.note('CommandInterface: группа ' + g[1]); return; }
            var type = CI_TYPES[r[4]], path = r[3], attr = null;
            if (typeof type !== 'string' || !Array.isArray(path)) { ctx.note('CommandInterface: тип или реквизит'); return; }
            if (path[0] !== '0') {
                attr = dataPath(ctx, path) || rawDataPath(ctx, path);
                if (!attr) ctx.note('CommandInterface.Attribute: ' + s(path));
            }
            var vis = r[8];
            if (!cmd || !Array.isArray(vis) || !Array.isArray(vis[1]) || vis[1].length < 3 || !(r[7] === '0' || r[7] === '1')) { ctx.note('CommandInterface: видимость'); return; }
            items.push({ cmd: cmd, type: type, attr: attr, grp: grp, index: String(r[6]), hidden: r[7] === '0', visible: vis });
        }
        out.push([sec[1], items]);
    });
    if (!out.length) return;
    w.open('CommandInterface');
    out.forEach(function (sec) {
        w.open(sec[0]);
        sec[1].forEach(function (it) {
            w.open('Item');
            w.leaf('Command', it.cmd);
            w.leaf('Type', it.type);
            if (it.attr) w.leaf('Attribute', it.attr);
            if (it.grp) w.leaf('CommandGroup', it.grp);
            if (it.index !== '0') w.leaf('Index', it.index);
            if (it.hidden) w.leaf('DefaultVisible', 'false');
            if (it.hidden || +it.visible[1][2] > 0) rolesXml(ctx, w, 'Visible', it.visible);
            w.close('Item');
        });
        w.close(sec[0]);
    });
    w.close('CommandInterface');
}
/* {0, {0, {"B", common}, n, role, {"B", value}…}}: a switch by roles (the common value, then each role's own); all on and none set is the default, not written */
function rolesXml(ctx, w, tag, cell) {
    var b = Array.isArray(cell) && cell[0] === '0' ? cell[1] : null;
    if (!Array.isArray(b) || b[0] !== '0' || !Array.isArray(b[1]) || !/^\d+$/.test(String(b[2]))) return;
    var common = b[1][1] === '1', n = +b[2];
    if (common && !n) return;
    var roles = [];
    /* a 2.22 extension form names only the roles the extension declares, the parent's by their ids (конфигурация Б: Отпуск, РесурсныеСпецификации) */
    var refName = ctx.opts.ext && ctx.opts.version === '2.22' && ctx.opts.localRefName || ctx.opts.refName;
    for (var i = 0; i < n; i++) {
        var role = String(b[3 + 2 * i]), rv = b[4 + 2 * i];
        var rn = role === NIL ? '' : refName ? refName(role) || (UUID.test(role) ? role : null) : null;
        if (rn === null || !Array.isArray(rv)) { ctx.note(tag + ': роль ' + b[3 + 2 * i]); return; }
        roles.push([rn, rv[1] === '1']);
    }
    w.open(tag);
    w.leaf('xr:Common', common ? 'true' : 'false');
    roles.forEach(function (x) { w.leaf('xr:Value', x[1] ? 'true' : 'false', ' name="' + escAttr(x[0]) + '"'); });
    w.close(tag);
}
/* {0, n, uuid…} the functional options a command or an attribute depends on */
function functionalOptionsXml(ctx, w, cell) {
    if (!Array.isArray(cell) || cell[0] !== '0' || !(+cell[1] > 0)) return;
    // The platform resolves options in the extension's metadata namespace.
    var refName = ctx.opts.ext && ctx.opts.localRefName || ctx.opts.refName;
    var items = [];
    for (var i = 0; i < +cell[1]; i++) {
        var id = cell[2 + i];
        if (id === NIL) { items.push(''); continue; }
        /* without the configuration: by the id (АРМ_Менеджер: two commands) */
        if (!refName && ctx.opts.optionIds && UUID.test(String(id))) { items.push(String(id)); continue; }
        if (!refName) return;
        var name = refName(String(id));
        /* an extension's form names an option the extension does not have by its id (Ремонты: ОтгрузкаТоваровСХранения) */
        /* a configuration's form too: an option removed from the configuration keeps its id (Бух3: НачалоРаботы, 4ef57f12) */
        if (!name && UUID.test(String(id))) name = String(id);
        if (!name) { ctx.note('FunctionalOptions ' + id); return; }
        items.push(name);
    }
    w.open('FunctionalOptions');
    items.forEach(function (name) { if (name) w.leaf('Item', name); else w.empty('Item'); });
    w.close('FunctionalOptions');
}
/* the cell of the shortcut in the records of elements (found by the key in the pairs) */
/* a field keeps it in the cell 37 of the header all fields share */
var SHORTCUT_AT = { CheckBoxField: 37, InputField: 37, RadioButtonField: 37, LabelField: 37, TextDocumentField: 37, SpreadSheetDocumentField: 37, HTMLDocumentField: 37, PictureField: 37, CalendarField: 37, TrackBarField: 37, ProgressBarField: 37, ChartField: 37, UsualGroup: 18, Pages: 18, Page: 18, PictureDecoration: 16, LabelDecoration: 16,
    /* the form property oracle --complex, 8.3.27 and 8.5.4 */
    DendrogramField: 37, FormattedDocumentField: 37, GanttChartField: 37, GeographicalSchemaField: 37, GraphicalSchemaField: 37, PDFDocumentField: 37,
    PeriodField: 37, PlannerField: 37, RepresentableDocumentField: 37, ExtendedTooltip: 16, ContextMenu: 18, AutoCommandBar: 18, ButtonGroup: 18, CommandBar: 18, Popup: 18, ColumnGroup: 18, Button: 23 };
var SHORTCUT_KEYS = { Break: 3, BackSpace: 8, Tab: 9, Enter: 13, Pause: 19, Esc: 27, Space: 32, End: 35, Home: 36, Left: 37, Up: 38, Right: 39, Down: 40, Ins: 45, Del: 46, ',': 188, '-': 189, '.': 190, '`': 192 };
var SHORTCUT_NAMES = {};
Object.keys(SHORTCUT_KEYS).forEach(function (name) { SHORTCUT_NAMES[SHORTCUT_KEYS[name]] = name; });
/* {0, key, modifiers}: a Windows key code; 4 Shift, 8 Ctrl, 16 Alt */
function shortcutText(ctx, cell, decoration) {
    if (!Array.isArray(cell)) return null;
    // a modifier alone is written without a key (a decoration with another bit writes an empty shortcut)
    if (!(+cell[1] > 0)) return (+cell[2] & 8 ? 'Ctrl+' : '') + (+cell[2] & 16 ? 'Alt+' : '') + (+cell[2] & 4 ? 'Shift+' : '') || (decoration && +cell[2] > 0 ? '' : null);
    // the codes 1 and 2 are written as Break too (ibcmd 8.5.4, cell oracle)
    var k = +cell[1], m = +cell[2], name = SHORTCUT_NAMES[k < 3 ? 3 : k] || (k >= 48 && k <= 57 || k >= 65 && k <= 90 ? String.fromCharCode(k)
        : k >= 96 && k <= 105 ? 'Num ' + (k - 96) : k >= 106 && k <= 111 && k !== 108 ? 'Num ' + '*+ -./'[k - 106] : k >= 112 && k <= 123 ? 'F' + (k - 111) : null);
    if (!name) { ctx.note('Shortcut: клавиша ' + k); return null; }
    return (m & 8 ? 'Ctrl+' : '') + (m & 16 ? 'Alt+' : '') + (m & 4 ? 'Shift+' : '') + name;
}
/* {9,{id,409b9a53…},"Name",{Title},{ToolTip},{use},…,"Action",…} */
function commandsXml(ctx, w) {
    var a = ctx.tree[5];
    if (!Array.isArray(a) || a[1] === '0') return;
    var parent = ctx.opts.onProjectedFormValue && ctx.opts.version === '2.22' &&
        (adoptedForm || inBaseForm) && ctx.opts.parentCommandRecords;
    var inherited = [];
    if (parent) {
        // The adopted form and its parent can allocate the same numeric ID to different commands.
        var names = new Set(a.slice(2, 2 + +a[1]).map(function (command) { return command?.[2]?.s; }));
        inherited = parent.filter(function (command) {
            return !names.has(command[2].s);
        });
        if (inherited.length) ctx.opts.onProjectedFormValue();
    }
    w.open('Commands');
    for (var i = 0, count = +a[1]; i < count + inherited.length; i++) {
        var fromParent = i >= count;
        var r = fromParent ? inherited[i - count] : a[2 + i];
        if (!Array.isArray(r)) continue;
        var attrs = ' name="' + escAttr(isStr(r[2]) ? r[2].s : '') + '" id="' + String(r[1][0]) + '"', before = w.lines.length;
        w.open('Command', attrs);
        w.local('Title', r[3]);
        w.local('ToolTip', r[4]);
        rolesXml(ctx, w, 'Use', r[5]);
        var shortcut = shortcutText(ctx, r[6]);
        if (shortcut) w.leaf('Shortcut', shortcut);
        /* the picture is cell 7: {4, kind, ref…}; 8 the action; 9 how it is shown (3 = Auto); 10 modifies the saved data */
        var cpv = isPicture(r[7]) ? pictureValue(r[7], 'Picture', b64bytes, ctx.opts.unresolvedType != null) : null;
        if (cpv) { pictureXml(w, cpv, 'Picture'); if (cpv.file) ctx.files.push({ path: 'Commands/' + (isStr(r[2]) ? r[2].s : '') + '/' + cpv.file.name, data: cpv.file.data }); }
        /* a borrowed command: 15 and 16 say how its handler joins the base's: {1, 2} instead of it, {1, 0} before it; {2, …, handler in 17 or 18} after it */
        /* the base form keeps the join of a command the extension handles too (ЗавершитьНастройку: Before in the BaseForm) */
        var borrowedCmd = (adoptedForm || inBaseForm) && r[15] !== undefined;
        var afterCmd = !fromParent && (borrowedCmd || plainForm) && r[15] === '2' ? [r[17], r[18]].filter(function (x) { return isStr(x) && x.s; })[0] : null;
        if (isStr(r[8]) && r[8].s) {
            var joins = fromParent ? 'Before' : borrowedCmd && (r[15] === '1' || r[15] === '2') ? (r[16] === '2' ? 'Override' : 'Before') : '';
            w.leaf('Action', r[8].s, joins ? ' callType="' + joins + '"' : '');
        }
        if (afterCmd) w.leaf('Action', afterCmd.s, borrowedCmd ? ' callType="After"' : '');
        functionalOptionsXml(ctx, w, r[12]);
        var crep = { '0': 'Text', '1': 'Picture', '2': 'TextPicture' }[r[9]];
        if (crep) w.leaf('Representation', crep);
        if (r[10] === '1') w.leaf('ModifiesSavedData', 'true');
        /* the cell 18 (20 in the records with the extra pair of cells): 1 = DontUse, 0 = Use, 2 = the default */
        var crc = typeof r[17] === 'object' && !Array.isArray(r[17]) ? r[20] : r[18];
        /* Version 6 omits this property. The longer legacy records export the implicit DontUse. */
        if (crc === '1' || r[0] === '7' || r[0] === '8') w.leaf('CurrentRowUse', 'DontUse'); else if (crc === '0' && (r[0] === '11' || r[0] === '9')) w.leaf('CurrentRowUse', 'Use');
        /* the cell 14: the id of the table the command is bound to (0 = none); 22 thousand commands of a configuration */
        if (r[0] !== '8' && /^[1-9]\d*$/.test(String(r[14]))) {
            w.leaf('AssociatedTableElementId', ctx.items[String(r[14])] || r[14] + ':' + ITEM, ' xsi:type="xs:string"');
        }
        // Both properties are declared by the 8.5 form command schema.
        if (ctx.opts.v85) {
            var purpose = { '1': 'Create', '2': 'Finish' }[r[19]];
            if (purpose) w.leaf('ActionPurpose', purpose);
            if (r[0] === '11' && r.length === 21) {
                var selected = { '1': 'Use', '2': 'DontUse' }[r[20]];
                if (selected) w.leaf('SelectedRowsUse', selected);
            }
        }
        if (w.lines.length === before + 1) {
            w.lines.pop();
            w.d--;
            w.empty('Command', attrs);
        } else w.close('Command');
    }
    w.close('Commands');
}
/* {0,"Name",{"Pattern",…},key} */
function parametersXml(ctx, w) {
    var a = ctx.tree[4];
    if (!Array.isArray(a) || a[1] === '0' || a[1] === undefined) return;
    var count = +a[1];
    var parent = ctx.opts.onProjectedFormValue && ctx.opts.version === '2.22' &&
        (adoptedForm || inBaseForm) && ctx.opts.parentParameterRecords;
    var inherited = [];
    if (parent?.length && count > 0) {
        var names = new Set(a.slice(2, count + 2).filter(function (r) { return isStr(r?.[1]); })
            .map(function (r) { return r[1].s.toLowerCase(); }));
        inherited = parent.filter(function (r) { return isStr(r?.[1]) && !names.has(r[1].s.toLowerCase()); });
        if (inherited.length) ctx.opts.onProjectedFormValue();
    }
    w.open('Parameters');
    for (var i = 0; i < count + inherited.length; i++) {
        var r = i < count ? a[2 + i] : inherited[i - count];
        if (!Array.isArray(r)) continue;
        w.open('Parameter', ' name="' + escAttr(isStr(r[1]) ? r[1].s : '') + '"');
        typeXml(ctx, w, r[2]);
        if (r[3] === '1') w.leaf('KeyParameter', 'true');
        w.close('Parameter');
    }
    w.close('Parameters');
}

/* A type description {"Pattern", …} as the lines of <Type>…</Type> at
 * `depth` tabs, or null when a part of it is not known; `typeName(id)` names
 * the configuration's types. */
function typeLines(pattern, typeName, depth, tag, typeEntry, unresolvedType) {
    var w = new W(), bad = false;
    w.d = depth || 0;
    var ctx = { opts: { typeName: typeName, typeEntry: typeEntry, unresolvedType: unresolvedType }, note: function () { bad = true; } };
    typeXml(ctx, w, pattern);
    if (bad) return null;
    if (tag && tag !== 'Type') w.lines = w.lines.map(function (l) { return l.replace(/^(\t*<\/?)Type(\/?>)$/, '$1' + tag + '$2'); });
    return w.lines;
}

var api = { formXml: formXml, choiceLink: choiceLink, eventPairs: eventPairs, isRecord: isRec, canon: canon, canonForm: canonForm, CLASSES: CLASSES, ITEM: ITEM, typeLines: typeLines,
    pictureExt: pictureExt, pictureValue: pictureValue, pictureXml: pictureXml, isPicture: isPicture, b64bytes: b64bytes,
    typeTables: { platform: PLATFORM_TYPES, sets: TYPE_SETS, namespaces: TYPE_NS, byTypeId: byTypeId },
    /* for tests */
    _: { shortcutText: shortcutText,
        /* the property tables themselves (not copies), for the reverse translation in v8-form-build.js */
        tables: { EXTRA_RULES: EXTRA_RULES, OVERRIDE_RULES: OVERRIDE_RULES, VERSION_RULES: VERSION_RULES, EXTRA_VALUES: EXTRA_VALUES, EXTRA_EVENTS: EXTRA_EVENTS, EXTRA_COMMANDS: EXTRA_COMMANDS,
            MULTIPLE_VALUE_PATHS: MULTIPLE_VALUE_PATHS, MULTIPLE_VALUES_DEFAULT: MULTIPLE_VALUES_DEFAULT, INPUT_FIELD_PICTURES: INPUT_FIELD_PICTURES,
            TASK_FORM_COMMANDS: TASK_FORM_COMMANDS,
            LEARNED_COMMANDS: LEARNED_COMMANDS, COMMAND_SOURCES: COMMAND_SOURCES, STD_PICTURE_UUID: STD_PICTURE_UUID, pictureCells: pictureCells, BUTTON_TYPE: BUTTON_TYPE, CI_GROUPS: CI_GROUPS, CI_TYPES: CI_TYPES,
            OBJECT_COMMANDS: OBJECT_COMMANDS, OPEN_COMMANDS: OPEN_COMMANDS, KIND_FORM_DEFAULTS: KIND_FORM_DEFAULTS,
            V85_DEFAULTS: V85_DEFAULTS, V85_UNSET: V85_UNSET, SHARED_RULES: SHARED_RULES, TITLE_PATH_AT: TITLE_PATH_AT, SHORTCUT_AT: SHORTCUT_AT, SHORTCUT_KEYS: SHORTCUT_KEYS,
            VERSION_NEVER: VERSION_NEVER, COLOR_PATHS: COLOR_PATHS, PICTURE_COLOR_MIRROR: PICTURE_COLOR_MIRROR,
            STANDARD_PERIOD_COLUMNS: STANDARD_PERIOD_COLUMNS,
            BORDER_PATHS: BORDER_PATHS, BORDER_STYLES: BORDER_STYLES, BORDER_REFS: BORDER_REFS, PICTURE_FIELD_RULES: PICTURE_FIELD_RULES,
            DISPLAY_IMPORTANCE_AT: DISPLAY_IMPORTANCE_AT, DISPLAY_IMPORTANCE: DISPLAY_IMPORTANCE, GROUP_TITLE_85: GROUP_TITLE_85, TABLE_COMMANDS: TABLE_COMMANDS,
            FIELD_COMMANDS: FIELD_COMMANDS, FIELD_COMMAND_SET_TAGS: FIELD_COMMAND_SET_TAGS, PLANNER_EVENTS: PLANNER_EVENTS, SOLVED_COMMANDS: SOLVED_COMMANDS, SYSTEM_ENUM_VALUES: SYSTEM_ENUM_VALUES,
            STANDARD_PERIOD_VARIANTS: STANDARD_PERIOD_VARIANTS,
            VALUE_LIST_TYPE: VALUE_LIST_TYPE, VALUE_LIST_ITEM: VALUE_LIST_ITEM,
            TABLE_VIEW_MODE_TYPE: TABLE_VIEW_MODE_TYPE, TABLE_VIEW_MODES: TABLE_VIEW_MODES, BUTTON_PARAMETER_TYPE: BUTTON_PARAMETER_TYPE,
            PROPS: PROPS, FORM_SOURCE_UUID: FORM_SOURCE_UUID, ADDITION_TYPE: ADDITION_TYPE, NAMES: NAMES, VERSIONS: VERSIONS, NESTED_KIND: NESTED_KIND, V85_BWA: V85_BWA,
            V85_VALUES: V85_VALUES, STD_PICTURE_NUM: STD_PICTURE_NUM,
            /* the steps of data paths */
            COMPOSER_FIELDS: COMPOSER_FIELDS, COMPOSER_SETS: COMPOSER_SETS, REPORT_COMPOSER: REPORT_COMPOSER, COMPOSER_COLUMNS: COMPOSER_COLUMNS,
            COMPOSER_ITEM_COLUMNS: COMPOSER_ITEM_COLUMNS, COMPOSER_AVAILABLE: COMPOSER_AVAILABLE, COMPOSER_AVAILABLE_COLUMNS: COMPOSER_AVAILABLE_COLUMNS, USER_SETTINGS_ROW_PARTS: USER_SETTINGS_ROW_PARTS,
            USER_SETTINGS_COLUMNS: USER_SETTINGS_COLUMNS, DYNAMIC_LIST_MEMBERS: DYNAMIC_LIST_MEMBERS, STANDARD_PERIOD_COLUMNS: STANDARD_PERIOD_COLUMNS, GANTT_COLUMNS: GANTT_COLUMNS,
            VALUE_LIST_COLUMNS: VALUE_LIST_COLUMNS, METADATA_MEMBER_COLUMNS: METADATA_MEMBER_COLUMNS, STD_FIELD_NAMES: STD_FIELD_NAMES },
        accountingDimensionSlot: accountingDimensionSlot, accountingDimensionName: accountingDimensionName,
        canonForm: canonForm, upgrade: upgrade, serverStateBlocks: serverStateBlocks, serverStateFields: serverStateFields, choiceValue: choiceValue, choiceValueXml: choiceValueXml, emptySettingsPart: emptySettingsPart, Writer: W, chartSettingsXml: chartSettingsXml, readChartStream: readChartStream, dataPath: dataPath, rawDataPath: rawDataPath, queryFields: queryFields, queryBroken: queryBroken, composerStep: composerStep, tableUnresolved: tableUnresolved, listTilde: listTilde, listFields: listFields, rootPrefixes: rootPrefixes, rootDecls: rootDecls,
        displayImportance: displayImportance, displayImportanceIndex: displayImportanceIndex, formAppearanceLines: formAppearanceLines, listSettingsXml: listSettingsXml, CI_GROUPS: CI_GROUPS, W: W, CONFIG_TABLE: CONFIG_TABLE, tableCommandsShown: tableCommandsShown, rolesXml: rolesXml, settingsTags: settingsTags, shadowedChoicePath: shadowedChoicePath, colorProps: colorProps, rootPrefixes: rootPrefixes,
        commandName: commandName, additionSourceSlot: additionSourceSlot, associatedTableAt: associatedTableAt, patternTypeNames: patternTypeNames, PLAIN_FORM_COMMANDS: PLAIN_FORM_COMMANDS } };
api._.tableDataSources = tableDataSources;
api._.plainPresentations = plainPresentations;
api._.formCommandAliases = formCommandAliases;
api._.directListQueryFields = directListQueryFields;
api._.isComposerStructureTable = isComposerStructureTable;
api._.tables.COMPOSER_UNGROUP_COMMAND = COMPOSER_UNGROUP_COMMAND;
api._.indexFormCommands = indexFormCommands;
api._.indexFormAttributeNames = indexFormAttributeNames;
api._.flowchartContext = FLOWCHART_CONTEXT;
api._.mainAttributeTypes = mainAttributeTypes;
api._.mainAttributeName = mainAttributeName;
api._.validDetachedFormFields = validDetachedFormFields;
api._.DETACHED_FORM_FIELD_TAGS = DETACHED_FORM_FIELD_TAGS;
root.V8FormExport = api;
if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
