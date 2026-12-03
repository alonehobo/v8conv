/* A geographical schema template (the stream "1CInternalMapFormat",2,{…})
 * <-> Ext/Template.xml as ibcmd exports and imports it. The record was read
 * off ibcmd's own builds of synthetic XML (one property at a time); the XML
 * names are those of the XDTO package http://v8.1c.ru/8.2/data/geo.
 *
 * The stream is not a well-formed brace tree: the platform writes one closing
 * brace too many after each polyline and polygon. It is therefore read and
 * written as a token sequence, not through the brace parser. */
(function (root) {
'use strict';
var TX = root.V8TemplateXml || (typeof require === 'function' ? require('./v8-template-xml.js') : null);

var GEO = 'http://v8.1c.ru/8.2/data/geo', UI = 'http://v8.1c.ru/8.1/data/ui';
var NS = { web: 'http://v8.1c.ru/8.1/data/ui/colors/web', win: 'http://v8.1c.ru/8.1/data/ui/colors/windows', style: 'http://v8.1c.ru/8.1/data/ui/style', sys: 'http://v8.1c.ru/8.1/data/ui/fonts/system' };
var PREFIX = {}; Object.keys(NS).forEach(function (k) { PREFIX[NS[k]] = k; });
var CRLF = '\r\n';

// Projection IDs obtained by importing each XDTO name and reading the native CF.
var PROJ = Object.assign([], {
    0: 'CylindricalMillerProjection',
    1: 'CylindricalLambertEqualAreaProjection',
    2: 'CylindricalGallStereographicProjection',
    3: 'CylindricalEquidistantProjection',
    4: 'PseudoCylindricalSinusoidalProjection',
    5: 'PseudoCylindricalMollweideProjection',
    6: 'PseudoCylindricalRobinsonProjection',
    13: 'PseudoCylindricalHatanoAsymetricalEqualAreaProjection',
    14: 'PseudoCylindricalLoximutalProjection',
    15: 'PseudoCylindricalMcBrydeThomasFlatPolarParabolicProjection',
    16: 'PseudoCylindricalMcBrydeThomasFlatPolarQuarticProjection',
    17: 'PseudoCylindricalMcBrydeThomasFlatPolarSinusoidalProjection',
    21: 'PseudoCylindricalBoggsEumorphicProjection',
    22: 'AzimuthalHammerProjection',
    24: 'AzimuthalAitoffProjection',
    25: 'AzimuthalWinkelTripelProjection',
    26: 'AzimuthalEquidistantProjection',
    27: 'AzimuthalLambertEqualAreaProjection',
    28: 'MiscellaneousAugustEpicycloidalProjection',
    29: 'MiscellaneousBaconGlobularProjection',
    30: 'MiscellaneousNicolosiGlobularProjection',
    32: 'MiscellaneousOrteliusOvalProjection',
    36: 'ConicLambertEqualAreaProjection'
});
var SHOW_MODE = ['AllData', 'ScaleDefined', 'SpecifiedArea'];
var H_ALIGN = ['Left', 'Center', 'Right'];
var ORGANIZATION = ['AtRow', 'AtIntersection'];
var SERIES_SHOW = ['DontShow', 'Text', 'Column', 'ShapeSize', 'ShapeColor', 'ShapeColorHue', 'Picture', 'Pie', 'SizedPie'];
var VALUES_DRAWING = ['ShowAsValue', 'ShowAsPart'];
var LEGEND_SCALE = ['DontShow', 'ShowByValues'];
var MARKER = ['None', 'Pin', 'Darts', 'LittleCircle', 'BigCircle', 'LittleSquare', 'BigSquare', 'LittleTriangle', 'BigTriangle', 'QuestionMark', 'ExclamationPoint'];
var REF_POINT = ['LeftTop', 'LeftCenter', 'LeftBottom', 'CenterTop', 'Center', 'CenterBottom', 'RightTop', 'RightCenter', 'RightBottom'];
var POINT_DRAWING = ['Char', 'Marker', 'Picture'];
var LINE_STYLE = ['None', 'Solid', 'Dotted', 'Dashed', 'DashDotted', 'DashDottedDotted'];
var BORDER = { 0: 'WithoutBorder', 1: 'Single', 2: 'Embossed', 3: 'Indented', 4: 'Underline', 5: 'DoubleUnderline', 6: 'Rounded', 7: 'Overline', 200: 'Double' };
var BORDER_CODE = {}; Object.keys(BORDER).forEach(function (k) { BORDER_CODE[BORDER[k]] = k; });
/* the object kinds of a layer's list */
var KIND = { 1: 'pnt', 3: 'pln', 5: 'plgn', 8: 'mpnt' }, KIND_CODE = { pnt: '1', pln: '3', plgn: '5', mpnt: '8' };

var BORDER_ID = '48312c09-257f-4b29-b280-284dd89efc1e', LINE_ID = 'e5cabe59-d992-4d31-8086-3116931aff81';
/* the values a property has when the XML leaves it out (each as the stream writes it) */
var D = {
    styleFont: '{7,2,0,{-20},1,100}', guiFont: '{7,1,0,{0},1,100}',
    textColor: '{3,3,{-3}}', borderColor: '{3,3,{-22}}', backColor: '{3,3,{-10}}', black: '{3,0,{0}}',
    border: '{3,0,{0},0,1,0,' + BORDER_ID + '}', picture: '{4,0,{0},"",-1,-1,1,0,""}', none: '{"U"}', text: '{1,0}',
    pointColor: '{3,0,{255}}', lineColor: '{3,0,{16711680}}', line: '{4,0,{0},1,1,0,e7bbf659-5435-44b8-b759-461ee479e513,0}',
    polygonColor: '{3,0,{13434828}}', polygonBorder: '{3,0,{11842740}}', seriesBack: '{3,0,{6604800}}'
};

var DEFAULT_TEXT = {}; Object.keys(D).forEach(function (k) { DEFAULT_TEXT[D[k]] = 1; });
function fail(m) { throw new Error('Геосхема: ' + m); }
function pick(list, v, what) { var x = list[+v]; if (x === undefined) fail('неизвестный код ' + what + ' ' + v); return x; }
function code(list, v, what, dflt) {
    if (v === undefined) return dflt;
    var i = list.indexOf(v); if (i < 0) fail('неизвестное значение ' + what + ' ' + v); return String(i);
}

// ---------------------------------------------------------------- numbers

/* a double as the stream writes it: the shortest digits, in exponent form when
 * |x| < 1 or an integer ends in zeros (1e1, 1.25e3, 5e-1, 2.5e-1), else plain (123.25, 95) */
function toStream(s) {
    s = String(s).trim();
    var m = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(s);
    if (!m) fail('число ' + s);
    var sign = m[1] === '-' ? '-' : '', digits = (m[2] || '') + (m[3] || ''), exp = (m[4] ? +m[4] : 0) - (m[3] || '').length;
    digits = digits.replace(/^0+/, '');
    if (!digits) return '0';
    while (digits.length > 1 && digits[digits.length - 1] === '0') { digits = digits.slice(0, -1); exp++; }
    var point = digits.length + exp;               /* the decimal point after this many digits */
    var integer = exp >= 0;
    if (integer && exp === 0) return sign + digits;
    if (!integer && point >= 1) return sign + digits.slice(0, point) + '.' + digits.slice(point);
    /* the exponent form: d.ddd e (point - 1) */
    return sign + digits[0] + (digits.length > 1 ? '.' + digits.slice(1) : '') + 'e' + (point - 1);
}
/* Geographic coordinates are exported as plain decimals with 15 significant digits. */
function toXml(s) {
    s = String(s);
    var decimal = /^(-?)(\d+)(?:\.(\d+))?(?:e(-?\d+))?$/;
    var raw = decimal.exec(s), value = Number(s);
    if (!raw || !Number.isFinite(value)) fail('число ' + s);
    // The platform multiplies the mantissa by the power of ten before rounding.
    // Parsing the combined decimal directly breaks ties at the 15th digit.
    var fraction = raw[3] || '';
    var mantissa = Number(raw[2] + fraction);
    var scaled = mantissa * 10 ** (Number(raw[4] || 0) - fraction.length);
    if (scaled && Number.isFinite(scaled)) value = raw[1] ? -scaled : scaled;
    var m = decimal.exec(value.toPrecision(15).replace('e+', 'e'));
    var digits = m[2] + (m[3] || ''), exp = (m[4] ? +m[4] : 0) - (m[3] || '').length;
    if (exp >= 0) digits = digits + new Array(exp + 1).join('0');
    else {
        while (digits.length <= -exp) digits = '0' + digits;
        digits = digits.slice(0, digits.length + exp) + '.' + digits.slice(digits.length + exp);
        digits = digits.replace(/\.?0+$/, '');
    }
    digits = digits.replace(/^0+(?=\d)/, '');
    return (m[1] && digits !== '0' ? '-' : '') + digits;
}

// ---------------------------------------------------------------- tokens

function tokenize(src) {
    var t = [], i = 0, n = src.length;
    while (i < n) {
        var c = src[i];
        if (c === '\r' || c === '\n' || c === ' ' || c === '\t' || c === ',' || c === '﻿') { i++; continue; }
        if (c === '{') {
            if (src.startsWith('{#base64:', i)) { var e = src.indexOf('}', i); if (e < 0) fail('незакрытый блок base64'); t.push({ b: src.slice(i + 9, e).replace(/\s+/g, '') }); i = e + 1; continue; }
            t.push('{'); i++; continue;
        }
        if (c === '}') { t.push('}'); i++; continue; }
        if (c === '"') {
            var s = ''; i++;
            for (;;) { var q = src.indexOf('"', i); if (q < 0) fail('незакрытая строка'); s += src.slice(i, q); i = q + 1; if (src[i] === '"') { s += '"'; i++; } else break; }
            t.push({ s: s }); continue;
        }
        var j = i; while (j < n && ',{}\r\n'.indexOf(src[j]) < 0) j++;
        t.push({ v: src.slice(i, j).trim() }); i = j;
    }
    return t;
}
function Reader(tokens) { this.t = tokens; this.i = 0; }
Reader.prototype.peek = function () { return this.t[this.i]; };
Reader.prototype.open = function () { if (this.t[this.i++] !== '{') fail('ожидалась { в лексеме ' + (this.i - 1)); };
Reader.prototype.close = function () { if (this.t[this.i++] !== '}') fail('ожидалась } в лексеме ' + (this.i - 1)); };
Reader.prototype.v = function () { var x = this.t[this.i++]; if (!x || x.v === undefined) fail('ожидалось значение в лексеме ' + (this.i - 1)); return x.v; };
Reader.prototype.s = function () { var x = this.t[this.i++]; if (!x || x.s === undefined) fail('ожидалась строка в лексеме ' + (this.i - 1)); return x.s; };
/* a balanced cell as the brace parser gives it: arrays, { s }, { b64 }, raw strings */
Reader.prototype.cell = function () {
    var x = this.t[this.i++];
    if (x === '{') { var a = []; while (this.t[this.i] !== '}') { if (this.i >= this.t.length) fail('незакрытая ячейка'); a.push(this.cell()); } this.i++; return a; }
    if (x === '}' || x === undefined) fail('ожидалась ячейка в лексеме ' + (this.i - 1));
    if (x.b !== undefined) return { b64: x.b };
    if (x.s !== undefined) return { s: x.s };
    return x.v;
};
function cellText(c) {
    if (Array.isArray(c)) return '{' + c.map(cellText).join(',') + '}';
    if (c && c.s !== undefined) return '"' + c.s.replace(/"/g, '""') + '"';
    if (c && c.b64 !== undefined) return '{#base64:' + c.b64 + '}';
    return String(c);
}
function parseCell(text) { return new Reader(tokenize(text)).cell(); }

/* the writer: a line break before every opening brace but the first and before a
 * closing brace that follows another closing brace; a comma between neighbours */
function Writer() { this.o = []; this.last = null; }
Writer.prototype.sep = function () { if (this.last && this.last !== '{') this.o.push(','); };
Writer.prototype.open = function () { this.sep(); this.o.push(this.o.length ? CRLF + '{' : '{'); this.last = '{'; };
Writer.prototype.close = function () { this.o.push(this.last === '}' ? CRLF + '}' : '}'); this.last = '}'; };
Writer.prototype.v = function (x) { this.sep(); this.o.push(String(x)); this.last = 'v'; };
Writer.prototype.s = function (x) { this.sep(); this.o.push('"' + String(x).replace(/"/g, '""') + '"'); this.last = 'v'; };
Writer.prototype.cell = function (c) {
    if (typeof c === 'string' && /^\{/.test(c)) c = parseCell(c);
    if (Array.isArray(c)) { this.open(); for (var i = 0; i < c.length; i++) this.cell(c[i]); this.close(); return; }
    if (c && c.s !== undefined) return this.s(c.s);
    /* binary data is a brace of its own: a line break before it and before the brace closing after it */
    if (c && c.b64 !== undefined) { this.sep(); this.o.push(CRLF + '{#base64:' + c.b64 + '}'); this.last = '}'; return; }
    this.v(c);
};
Writer.prototype.text = function () { return this.o.join(''); };

// ---------------------------------------------------------------- 8.5 cells

/* 8.5 writes a colour {4, kind, {value}, kind} and a font {8, …} (an absolute one with a 0 more);
 * the model keeps the cells of 8.3 */
function cellFrom85(c) {
    if (!Array.isArray(c)) return c;
    if (c[0] === '4' && c.length === 4 && Array.isArray(c[2]) && c[3] === c[1]) return ['3', c[1], c[2]];
    if (c[0] === '8') { var f = ['7'].concat(c.slice(1)); if (f[1] === '0') f.pop(); return f; }
    return c;
}
function cellTo85(c) {
    if (!Array.isArray(c)) return c;
    if (c[0] === '3' && c.length === 3 && Array.isArray(c[2])) return ['4', c[1], c[2], c[1]];
    if (c[0] === '7') { var f = ['8'].concat(c.slice(1)); if (f[1] === '0') f.push('0'); return f; }
    return c;
}
/* every cell of the model (colours and fonts change, the rest stays) */
function mapCells(x, f) {
    Object.keys(x).forEach(function (k) {
        var v = x[k];
        /* a default the builder put as text (D) */
        if (typeof v === 'string' && DEFAULT_TEXT[v]) x[k] = f(parseCell(v));
        else if (Array.isArray(v) && v.length && (typeof v[0] === 'string' || (v[0] && v[0].s !== undefined))) x[k] = f(v);
        else if (Array.isArray(v)) v.forEach(function (e) { if (e && typeof e === 'object' && !Array.isArray(e) && e.s === undefined && e.b64 === undefined) mapCells(e, f); });
        else if (v && typeof v === 'object' && v.s === undefined && v.b64 === undefined) mapCells(v, f);
    });
    return x;
}

// ---------------------------------------------------------------- stream -> model

/* the model keeps cells (colours, fonts, borders, pictures, values) as parsed brace cells */
function readStream(src) {
    var r = new Reader(tokenize(String(src).replace(/^﻿/, '')));
    var head = r.s(); if (head !== '1CInternalMapFormat') fail('заголовок ' + head);
    var ver = r.v(); if (ver !== '2') fail('версия ' + ver);
    var m = {};
    r.open();
    r.open(); m.curId = r.v(); m.proj = r.v(); m.lat = r.v(); m.lon = r.v(); r.close();
    r.open(); m.xmn = r.v(); m.ymn = r.v(); m.xmx = r.v(); m.ymx = r.v();
    var nl = +r.v(); m.layers = [];
    r.open(); for (var i = 0; i < nl; i++) m.layers.push(readLayer(r)); r.close();
    r.close();
    var t = m.title = {};
    r.open(); t.show = r.v(); t.txt = r.cell(); t.fnt = r.cell(); t.txtClr = r.cell(); t.algn = r.v(); t.brdr = r.cell(); t.brdrClr = r.cell();
    t.trnsprnt = r.v(); t.bckClr = r.cell(); t.left = r.v(); t.right = r.v(); t.top = r.v(); t.bottom = r.v(); r.close();
    var l = m.legend = {};
    r.open(); l.show = r.v(); l.fnt = r.cell(); l.clr = r.cell(); l.brdr = r.cell(); l.brdrClr = r.cell(); l.trnsprnt = r.v(); l.bkClr = r.cell();
    var ni = +r.v(); l.items = [];
    r.open(); for (i = 0; i < ni; i++) {
        r.open();
        l.items.push({ oi: r.v(), loi: r.v(), soi: r.v(), st: r.s(), stf: r.cell(), stc: r.cell(), ct: r.s(), pic: r.cell(), sct: r.v() });
        r.close();
    } r.close();
    l.left = r.v(); l.right = r.v(); l.top = r.v(); l.bottom = r.v(); l.scale = r.v(); r.close();
    var d = m.drawing = {};
    r.open(); d.brdr = r.cell(); d.clr = r.cell(); d.trnsprnt = r.v(); d.bkClr = r.cell(); d.left = r.v(); d.right = r.v(); d.top = r.v(); d.bottom = r.v(); r.close();
    var np = +(r.open(), r.v()); m.po = [];
    r.open(); for (i = 0; i < np; i++) m.po.push({ key: r.v(), val: r.cell() }); r.close();
    r.close();
    m.showMode = r.v(); m.scale = r.v(); m.tail = [r.v(), r.v(), r.v(), r.v()];
    r.close();
    if (r.i !== r.t.length) fail('лишние данные после записи');
    return mapCells(m, cellFrom85);
}
function readLayer(r) {
    var y = { oi: r.v(), name: r.s(), text: r.s(), xmn: r.v(), ymn: r.v(), xmx: r.v(), ymx: r.v(), vis: r.v(), sel: r.v(), srb: r.v(), sre: r.v(), dsr: r.s(), ct: r.v(), et: r.v() };
    r.open(); y.gsc = { name: r.s(), dName: r.s(), sName: r.s(), smjAxs: r.v(), smnAxs: r.v(), aun: r.s(), rpu: r.v(), pmn: r.s(), pml: r.v() }; r.close();
    var n = +r.v(), i; y.series = [];
    r.open(); for (i = 0; i < n; i++) {
        r.open();
        y.series.push({ oi: r.v(), n: r.s(), t: r.s(), f: r.s(), dt: r.v(), bc: r.cell(), tc: r.cell(), to: r.v(), tf: r.cell(), v: r.cell(), vdt: r.v(), g: r.s() });
        r.close();
    } r.close();
    n = +r.v(); y.objects = [];
    r.open(); for (i = 0; i < n; i++) y.objects.push(readObject(r)); r.close();
    n = +r.v(); y.data = [];
    r.open(); for (i = 0; i < n; i++) {
        var item = { i: r.v(), d: [] }, nd = +r.v();
        var grouped = false;
        for (var k = 0; k < nd; k++) {
            if (!grouped) r.open();
            item.d.push({ i: r.v(), vi: r.v(), v: r.cell(), t: r.s(), d: r.cell() });
            // A layer may put all the values of an object in the same brace pair.
            if (k === 0) grouped = r.peek() !== '}';
            if (!grouped || k === nd - 1) r.close();
        }
        y.data.push(item);
    } r.close();
    return y;
}

// The stream and XML traverse each bucket in opposite directions.
// A layer's data and each object's values use the same power-of-two bucket count.
function layerValueOrder(rows) {
    if (rows.length < 2) return rows;
    var capacity = 2 ** Math.ceil(Math.log2(rows.length)), result = [];
    for (var first = 0, end; first < rows.length; first = end) {
        var bucket = Number(rows[first].i) % capacity;
        for (end = first + 1; end < rows.length && Number(rows[end].i) % capacity === bucket; end++) {}
        for (var i = end - 1; i >= first; i--) result.push(rows[i]);
    }
    return result;
}

function readPoints(r) {
    var n = +r.v(), p = [];
    r.open(); for (var i = 0; i < n; i++) p.push({ i: r.v(), x: r.v(), y: r.v() }); r.close();
    return p;
}
function readParts(r) {
    var n = +r.v(), parts = [];
    r.open(); for (var i = 0; i < n; i++) {
        var np = +r.v(), part = { i: r.v(), p: [] };
        r.open(); for (var k = 0; k < np; k++) part.p.push({ i: r.v(), x: r.v(), y: r.v() }); r.close();
        parts.push(part);
    } r.close();
    return parts;
}
function readObject(r) {
    var kind = KIND[r.v()]; if (!kind) fail('неизвестный вид объекта ' + r.t[r.i - 1].v);
    var o = { kind: kind };
    r.open(); o.oi = r.v(); o.det = r.cell(); o.tt = r.s(); o.sld = r.v(); o.vis = r.v(); o.val = r.cell(); o.xn = r.v(); o.yn = r.v(); o.xx = r.v(); o.yx = r.v(); r.close();
    if (kind === 'pnt') {
        r.open(); o.x = r.v(); o.y = r.v(); o.clr = r.cell(); o.smbl = r.s(); o.fnt = r.cell(); o.pn = r.v(); o.pic = r.cell(); o.pp = r.v(); o.dt = r.v(); r.close();
    } else if (kind === 'mpnt') {
        r.open(); o.pnt = readPoints(r); o.clr = r.cell(); o.smbl = r.s(); o.fnt = r.cell(); o.pn = r.v(); o.pic = r.cell(); o.pp = r.v(); o.dt = r.v(); r.close();
    } else if (kind === 'pln') {
        o.sg = readParts(r); o.clr = r.cell(); o.ln = r.cell(); r.close();
    } else {
        o.cnt = readParts(r); o.clr = r.cell(); o.bClr = r.cell(); r.close();
    }
    return o;
}

// ---------------------------------------------------------------- model -> stream

function writeStream(m) {
    var w = new Writer(), i;
    w.s('1CInternalMapFormat'); w.v('2');
    w.open();
    w.open(); w.v(m.curId); w.v(m.proj); w.v(m.lat); w.v(m.lon); w.close();
    w.open(); w.v(m.xmn); w.v(m.ymn); w.v(m.xmx); w.v(m.ymx); w.v(m.layers.length);
    w.open(); m.layers.forEach(function (y) { writeLayer(w, y); }); w.close();
    w.close();
    var t = m.title;
    w.open(); w.v(t.show); w.cell(t.txt); w.cell(t.fnt); w.cell(t.txtClr); w.v(t.algn); w.cell(t.brdr); w.cell(t.brdrClr); w.v(t.trnsprnt); w.cell(t.bckClr);
    w.v(t.left); w.v(t.right); w.v(t.top); w.v(t.bottom); w.close();
    var l = m.legend;
    w.open(); w.v(l.show); w.cell(l.fnt); w.cell(l.clr); w.cell(l.brdr); w.cell(l.brdrClr); w.v(l.trnsprnt); w.cell(l.bkClr); w.v(l.items.length);
    w.open(); l.items.forEach(function (it) {
        w.open(); w.v(it.oi); w.v(it.loi); w.v(it.soi); w.s(it.st); w.cell(it.stf); w.cell(it.stc); w.s(it.ct); w.cell(it.pic); w.v(it.sct); w.close();
    }); w.close();
    w.v(l.left); w.v(l.right); w.v(l.top); w.v(l.bottom); w.v(l.scale); w.close();
    var d = m.drawing;
    w.open(); w.cell(d.brdr); w.cell(d.clr); w.v(d.trnsprnt); w.cell(d.bkClr); w.v(d.left); w.v(d.right); w.v(d.top); w.v(d.bottom); w.close();
    w.open(); w.v(m.po.length); w.open(); m.po.forEach(function (p) { w.v(p.key); w.cell(p.val); }); w.close(); w.close();
    w.v(m.showMode); w.v(m.scale); for (i = 0; i < 4; i++) w.v(m.tail[i]);
    w.close();
    return w.text();
}
function writeLayer(w, y) {
    w.v(y.oi); w.s(y.name); w.s(y.text); w.v(y.xmn); w.v(y.ymn); w.v(y.xmx); w.v(y.ymx); w.v(y.vis); w.v(y.sel); w.v(y.srb); w.v(y.sre); w.s(y.dsr); w.v(y.ct); w.v(y.et);
    var g = y.gsc;
    w.open(); w.s(g.name); w.s(g.dName); w.s(g.sName); w.v(g.smjAxs); w.v(g.smnAxs); w.s(g.aun); w.v(g.rpu); w.s(g.pmn); w.v(g.pml); w.close();
    w.v(y.series.length); w.open(); y.series.forEach(function (s) {
        w.open(); w.v(s.oi); w.s(s.n); w.s(s.t); w.s(s.f); w.v(s.dt); w.cell(s.bc); w.cell(s.tc); w.v(s.to); w.cell(s.tf); w.cell(s.v); w.v(s.vdt); w.s(s.g); w.close();
    }); w.close();
    w.v(y.objects.length); w.open(); y.objects.forEach(function (o) { writeObject(w, o); }); w.close();
    w.v(y.data.length); w.open(); layerValueOrder(y.data).forEach(function (it) {
        w.v(it.i); w.v(it.d.length);
        if (it.d.length) {
            w.open();
            layerValueOrder(it.d).forEach(function (x) { w.v(x.i); w.v(x.vi); w.cell(x.v); w.s(x.t); w.cell(x.d); });
            w.close();
        }
    }); w.close();
}
function writePoints(w, p) {
    w.v(p.length); w.open(); p.forEach(function (q) { w.v(q.i); w.v(q.x); w.v(q.y); }); w.close();
}
function writeParts(w, parts) {
    w.v(parts.length); w.open(); parts.forEach(function (part) {
        w.v(part.p.length); w.v(part.i); w.open(); part.p.forEach(function (q) { w.v(q.i); w.v(q.x); w.v(q.y); }); w.close();
    }); w.close();
}
function writeObject(w, o) {
    w.v(KIND_CODE[o.kind]);
    w.open(); w.v(o.oi); w.cell(o.det); w.s(o.tt); w.v(o.sld); w.v(o.vis); w.cell(o.val); w.v(o.xn); w.v(o.yn); w.v(o.xx); w.v(o.yx); w.close();
    if (o.kind === 'pnt') {
        w.open(); w.v(o.x); w.v(o.y); w.cell(o.clr); w.s(o.smbl); w.cell(o.fnt); w.v(o.pn); w.cell(o.pic); w.v(o.pp); w.v(o.dt); w.close();
    } else if (o.kind === 'mpnt') {
        w.open(); writePoints(w, o.pnt); w.cell(o.clr); w.s(o.smbl); w.cell(o.fnt); w.v(o.pn); w.cell(o.pic); w.v(o.pp); w.v(o.dt); w.close();
    } else if (o.kind === 'pln') {
        /* the platform closes the record once more than it opens it */
        writeParts(w, o.sg); w.cell(o.clr); w.cell(o.ln); w.close();
    } else {
        writeParts(w, o.cnt); w.cell(o.clr); w.cell(o.bClr); w.close();
    }
}

// ---------------------------------------------------------------- model -> XML

function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function escA(s) { return esc(s).replace(/"/g, '&quot;'); }
function same(c, dflt) { return cellText(c) === dflt; }
function b(v) { return String(v) === '1' ? 'true' : 'false'; }
/* a flag of legend, title or drawing: written only when set */
function on(name, v) { return String(v) === '1' ? attr(name, 'true') : ''; }

function Out() { this.a = []; }
Out.prototype.el = function (depth, tag, attrs, body) {
    var pad = new Array(depth + 1).join('\t'), head = pad + '<' + tag + (attrs || '');
    if (body == null || body === '') this.a.push(head + '/>');
    else if (typeof body === 'string') this.a.push(head + '>' + body + '</' + tag + '>');
    else { this.a.push(head + '>'); body(); this.a.push(pad + '</' + tag + '>'); }
};
function attr(name, v) { return ' ' + name + '="' + escA(v) + '"'; }

/* a colour as the XDTO writer puts it: a name of a namespace declared on the element */
function colorEl(o, depth, tag, c, names) {
    var t = TX.colorText(c, names);
    if (t == null) fail('цвет ' + cellText(c));
    var m = /^(web|win|style):(.+)$/.exec(t);
    if (m) return o.el(depth, 'd1p1:' + tag, ' xmlns:d' + (depth + 1) + 'p1="' + NS[m[1]] + '"', 'd' + (depth + 1) + 'p1:' + esc(m[2]));
    if (!/^#[0-9A-F]{6}$/i.test(t)) fail('цвет ' + t);
    o.el(depth, 'd1p1:' + tag, '', t);
}
function fontEl(o, depth, tag, c, names) {
    var a = TX.fontText(c, names);
    if (a == null) fail('шрифт ' + cellText(c));
    var p = 'd' + (depth + 1) + 'p1', ns = '';
    a = a.replace(/ ref="(style|sys):([^"]*)"/, function (all, pre, name) { ns = ' xmlns:' + p + '="' + NS[pre] + '"'; return ' ref="' + p + ':' + name + '"'; });
    o.el(depth, 'd1p1:' + tag, ns + a);
}
function borderEl(o, depth, tag, c) {
    if (!Array.isArray(c) || c[0] !== '3' || c[6] !== BORDER_ID) fail('рамка ' + cellText(c));
    var style = BORDER[c[3]]; if (!style) fail('вид рамки ' + c[3]);
    o.el(depth, 'd1p1:' + tag, attr('width', c[4]), function () {
        o.el(depth + 1, 'style', ' xmlns="' + UI + '" xsi:type="ControlBorderType"', style);
    });
}
function lineEl(o, depth, c) {
    if (!Array.isArray(c) || c[0] !== '4' || c[6] !== LINE_ID) fail('линия ' + cellText(c));
    o.el(depth, 'd1p1:ln', attr('width', c[4]) + attr('gap', b(c[7])), function () {
        o.el(depth + 1, 'style', ' xmlns="' + UI + '" xsi:type="ChartLineType"', pick(LINE_STYLE, c[3], 'линии'));
    });
}
function pictureEl(o, depth, c) {
    /* {4, kind, {0}, url, -1, -1, transparent, 0, ""}: kind 2 a URL; kind 3 the picture itself, its {{#base64}} before the 0 */
    if (!Array.isArray(c) || c[0] !== '4' || c[4] !== '-1' || c[5] !== '-1' || c[c.length - 1].s !== '' || c.length !== (c[1] === '3' ? 10 : 9)) fail('картинка ' + cellText(c));
    var a = c[1] === '2' ? attr('url', c[3].s) : '';
    if (c[6] === '0') a += attr('t', 'false');
    if (c[1] === '3') return o.el(depth, 'd1p1:pic', a, c[7][0].b64);
    if (c[1] !== '2') fail('картинка ' + cellText(c));
    o.el(depth, 'd1p1:pic', a);
}
function date(v) { var s = String(v); return s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6, 8) + 'T' + s.slice(8, 10) + ':' + s.slice(10, 12) + ':' + s.slice(12, 14); }
/* a typed value {"S", text} / {"N", n} / {"B", 0|1} / {"D", yyyymmddhhmmss} */
function valueEl(o, depth, tag, c) {
    var k = c[0] && c[0].s;
    if (k === 'S') return o.el(depth, 'd1p1:' + tag, ' xsi:type="xs:string"', esc(c[1].s));
    if (k === 'N') return o.el(depth, 'd1p1:' + tag, ' xsi:type="xs:decimal"', String(c[1]));
    if (k === 'B') return o.el(depth, 'd1p1:' + tag, ' xsi:type="xs:boolean"', b(c[1]));
    if (k === 'D') return o.el(depth, 'd1p1:' + tag, ' xsi:type="xs:dateTime"', date(c[1]));
    fail('значение ' + cellText(c));
}
function simpleAttrs(c, prefix) {
    var k = c[0] && c[0].s;
    if (k === 'U') return '';
    if (k === 'S') return attr(prefix + 's', c[1].s);
    if (k === 'N') return attr(prefix + 'n', c[1]);
    if (k === 'B') return attr(prefix + 'b', b(c[1]));
    if (k === 'D') return attr(prefix + 'd', date(c[1]));
    fail('значение данных ' + cellText(c));
}
function localText(o, depth, tag, c) {
    /* {1, n, {lang, text}…}; ibcmd adds the text of ru under # when there is no # item */
    var items = [];
    for (var i = 0; i < +c[1]; i++) items.push([c[2 + i][0].s, c[2 + i][1].s]);
    if (!items.length) return;
    var ru = items.filter(function (x) { return x[0] === 'ru'; })[0];
    if (ru && !items.some(function (x) { return x[0] === '#'; })) items.push(['#', ru[1]]);
    o.el(depth, 'd1p1:' + tag, '', function () {
        items.forEach(function (x) {
            o.el(depth + 1, 'item', ' xmlns="http://v8.1c.ru/8.1/data/core"', function () {
                o.el(depth + 2, 'lang', '', esc(x[0]));
                o.el(depth + 2, 'content', '', esc(x[1]));
            });
        });
    });
}

function geoXml(src, opts) {
    var m = readStream(src), names = (opts && opts.names) || function () { return undefined; }, o = new Out();
    var legendItems = m.legend.items.length;
    var head = '<GeographicalScheme xmlns="http://v8.1c.ru/8.3/xcf/extrnprops" xmlns:d1p1="' + GEO + '" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:type="d1p1:GeographicalSchema"'
        /* the export counts each legend item into the counter once more (ibcmd; its import does so too) */
        + attr('curId', String(+m.curId + legendItems))
        + (m.lat !== '0' ? attr('latShift', toXml(m.lat)) : '') + (m.lon !== '0' ? attr('longShift', toXml(m.lon)) : '')
        /* the export writes the show mode and the scale as their defaults whatever the record holds (ibcmd) */
        + attr('proj', pick(PROJ, m.proj, 'проекции')) + attr('showMode', 'AllData') + attr('scale', '1')
        + attr('xmn', toXml(m.xmn)) + attr('xmx', toXml(m.xmx)) + attr('ymn', toXml(m.ymn)) + attr('ymx', toXml(m.ymx))
        /* the data and view extents the platform computes: 0 in a template */
        + ' dxn="0" dxx="0" dyn="0" dyx="0" vxn="0" vxx="0" vyn="0" vyx="0" useOutput="Auto">';
    o.a.push(head);
    m.layers.forEach(function (y) { layerXml(o, y, names); });
    m.po.forEach(function (p) { o.el(1, 'd1p1:po', attr('key', p.key), function () { valueEl(o, 2, 'val', p.val); }); });
    var l = m.legend, lc = [];
    var legendAttrs = on('show', l.show) + on('trnsprnt', l.trnsprnt) + on('scale', l.scale) + attr('left', l.left) + attr('right', l.right) + attr('top', l.top) + attr('bottom', l.bottom);
    if (!same(l.clr, D.textColor)) lc.push(function () { colorEl(o, 2, 'clr', l.clr, names); });
    if (!same(l.brdr, D.border)) lc.push(function () { borderEl(o, 2, 'brdr', l.brdr); });
    if (!same(l.brdrClr, D.borderColor)) lc.push(function () { colorEl(o, 2, 'brdrClr', l.brdrClr, names); });
    if (!same(l.fnt, D.styleFont)) lc.push(function () { fontEl(o, 2, 'fnt', l.fnt, names); });
    if (!same(l.bkClr, D.backColor)) lc.push(function () { colorEl(o, 2, 'bkClr', l.bkClr, names); });
    l.items.forEach(function (it) { lc.push(function () { legendItemXml(o, it, names); }); });
    o.el(1, 'd1p1:legend', legendAttrs, lc.length ? function () { lc.forEach(function (f) { f(); }); } : null);
    var t = m.title, tc = [];
    var titleAttrs = on('show', t.show) + (t.algn !== '1' ? attr('algn', pick(H_ALIGN, t.algn, 'выравнивания')) : '') + on('trnsprnt', t.trnsprnt)
        + attr('left', t.left) + attr('right', t.right) + attr('top', t.top) + attr('bottom', t.bottom);
    if (!same(t.brdr, D.border)) tc.push(function () { borderEl(o, 2, 'brdr', t.brdr); });
    if (!same(t.brdrClr, D.borderColor)) tc.push(function () { colorEl(o, 2, 'brdrClr', t.brdrClr, names); });
    if (!same(t.fnt, D.styleFont)) tc.push(function () { fontEl(o, 2, 'fnt', t.fnt, names); });
    if (!same(t.txt, D.text)) tc.push(function () { localText(o, 2, 'txt', t.txt); });
    if (!same(t.txtClr, D.textColor)) tc.push(function () { colorEl(o, 2, 'txtClr', t.txtClr, names); });
    if (!same(t.bckClr, D.backColor)) tc.push(function () { colorEl(o, 2, 'bckClr', t.bckClr, names); });
    o.el(1, 'd1p1:title', titleAttrs, tc.length ? function () { tc.forEach(function (f) { f(); }); } : null);
    var d = m.drawing, dc = [];
    if (!same(d.brdr, D.border)) dc.push(function () { borderEl(o, 2, 'brdr', d.brdr); });
    if (!same(d.bkClr, D.backColor)) dc.push(function () { colorEl(o, 2, 'bkClr', d.bkClr, names); });
    if (!same(d.clr, D.borderColor)) dc.push(function () { colorEl(o, 2, 'clr', d.clr, names); });
    o.el(1, 'd1p1:drawing', on('trnsprnt', d.trnsprnt) + attr('left', d.left) + attr('right', d.right) + attr('top', d.top) + attr('bottom', d.bottom),
        dc.length ? function () { dc.forEach(function (f) { f(); }); } : null);
    o.a.push('</GeographicalScheme>');
    return '﻿<?xml version="1.0" encoding="UTF-8"?>' + CRLF + o.a.join(CRLF);
}
function legendItemXml(o, it, names) {
    var a = attr('oi', it.oi) + attr('loi', it.loi) + attr('soi', it.soi)
        + (it.st !== '' ? attr('st', it.st) : '') + (it.ct !== '' ? attr('ct', it.ct) : '') + (it.sct !== '0' ? attr('sct', pick(LEGEND_SCALE, it.sct, 'шкалы')) : '');
    var c = [];
    if (!same(it.stc, D.black)) c.push(function () { colorEl(o, 3, 'stc', it.stc, names); });
    if (!same(it.stf, D.guiFont)) c.push(function () { fontEl(o, 3, 'stf', it.stf, names); });
    if (!same(it.pic, D.picture)) c.push(function () { pictureEl(o, 3, it.pic); });
    o.el(2, 'd1p1:item', a, c.length ? function () { c.forEach(function (f) { f(); }); } : null);
}
function layerXml(o, y, names) {
    var a = attr('oi', y.oi) + (y.name !== '' ? attr('name', y.name) : '') + (y.text !== '' ? attr('text', y.text) : '') + attr('xmn', toXml(y.xmn)) + attr('xmx', toXml(y.xmx)) + attr('ymn', toXml(y.ymn)) + attr('ymx', toXml(y.ymx))
        + (y.vis === '1' ? attr('vis', 'true') : '') + (y.sel === '1' ? attr('sel', 'true') : '') + (y.srb !== '0' ? attr('srb', y.srb) : '') + (y.sre !== '0' ? attr('sre', y.sre) : '')
        + (y.dsr !== '' ? attr('dsr', y.dsr) : '') + (y.ct !== '0' ? attr('ct', pick(ORGANIZATION, y.ct, 'источника')) : '') + attr('et', y.et);
    o.el(1, 'd1p1:layer', a, function () {
        var g = y.gsc;
        o.el(2, 'd1p1:gsc', '', function () {
            o.el(3, 'd1p1:name', '', esc(g.name)); o.el(3, 'd1p1:dName', '', esc(g.dName)); o.el(3, 'd1p1:sName', '', esc(g.sName));
            o.el(3, 'd1p1:smjAxs', '', toXml(g.smjAxs)); o.el(3, 'd1p1:smnAxs', '', toXml(g.smnAxs));
            /* the inverse flattening is not stored: the export writes 0 */
            o.el(3, 'd1p1:invfl', '', '0');
            o.el(3, 'd1p1:aun', '', esc(g.aun)); o.el(3, 'd1p1:rpu', '', toXml(g.rpu)); o.el(3, 'd1p1:pmn', '', esc(g.pmn)); o.el(3, 'd1p1:pml', '', toXml(g.pml));
        });
        y.series.forEach(function (s) {
            var sa = attr('oi', s.oi) + (s.n !== '' ? attr('n', s.n) : '') + (s.t !== '' ? attr('t', s.t) : '') + (s.f !== '' ? attr('f', s.f) : '')
                + (s.dt !== '0' ? attr('dt', pick(SERIES_SHOW, s.dt, 'вида серии')) : '') + (s.g !== '' ? attr('g', s.g) : '') + (s.to !== '0' ? attr('to', s.to) : '')
                + (s.vdt !== '0' ? attr('vdt', pick(VALUES_DRAWING, s.vdt, 'вывода значений')) : '');
            var c = [];
            if (!same(s.bc, D.seriesBack)) c.push(function () { colorEl(o, 3, 'bc', s.bc, names); });
            if (!same(s.tc, D.black)) c.push(function () { colorEl(o, 3, 'tc', s.tc, names); });
            if (!same(s.tf, D.guiFont)) c.push(function () { fontEl(o, 3, 'tf', s.tf, names); });
            if (!same(s.v, D.none)) c.push(function () { valueEl(o, 3, 'v', s.v); });
            o.el(2, 'd1p1:series', sa, c.length ? function () { c.forEach(function (f) { f(); }); } : null);
        });
        y.objects.forEach(function (ob) { objectXml(o, ob, names); });
        layerValueOrder(y.data).forEach(function (it) {
            o.el(2, 'd1p1:data', attr('i', it.i), function () {
                layerValueOrder(it.d).forEach(function (x) {
                    o.el(3, 'd1p1:d', attr('i', x.i), function () {
                        o.el(4, 'd1p1:v', attr('i', x.vi) + (x.t !== '' ? attr('t', x.t) : '') + simpleAttrs(x.v, 'v') + simpleAttrs(x.d, 'd'));
                    });
                });
            });
        });
    });
}
function objectXml(o, ob, names) {
    var a = attr('oi', ob.oi) + (ob.tt !== '' ? attr('tt', ob.tt) : '') + (ob.sld === '1' ? attr('sld', 'true') : '') + (ob.vis === '1' ? attr('vis', 'true') : '')
        + attr('xn', toXml(ob.xn)) + attr('xx', toXml(ob.xx)) + attr('yn', toXml(ob.yn)) + attr('yx', toXml(ob.yx)) + ' dxn="0" dxx="0" dyn="0" dyx="0"';
    var c = [];
    if (!same(ob.val, D.none)) c.push(function () { valueEl(o, 3, 'val', ob.val); });
    if (!same(ob.det, D.none)) c.push(function () { valueEl(o, 3, 'det', ob.det); });
    if (ob.kind === 'pnt' || ob.kind === 'mpnt') {
        if (ob.kind === 'pnt') a += attr('x', toXml(ob.x)) + attr('y', toXml(ob.y));
        a += (ob.smbl !== '' ? attr('smbl', ob.smbl) : '') + (ob.pn !== '0' ? attr('pn', pick(MARKER, ob.pn, 'маркера')) : '') + (ob.pp !== '4' ? attr('pp', pick(REF_POINT, ob.pp, 'точки привязки')) : '')
            + (ob.dt !== '1' ? attr('dt', pick(POINT_DRAWING, ob.dt, 'вида точки')) : '');
        if (ob.kind === 'mpnt') ob.pnt.forEach(function (q) { c.push(function () { o.el(3, 'd1p1:pnt', attr('i', q.i) + attr('x', toXml(q.x)) + attr('y', toXml(q.y))); }); });
        if (!same(ob.clr, D.pointColor)) c.push(function () { colorEl(o, 3, 'clr', ob.clr, names); });
        if (!same(ob.fnt, D.guiFont)) c.push(function () { fontEl(o, 3, 'fnt', ob.fnt, names); });
        if (!same(ob.pic, D.picture)) c.push(function () { pictureEl(o, 3, ob.pic); });
    } else if (ob.kind === 'pln') {
        if (!same(ob.clr, D.lineColor)) c.push(function () { colorEl(o, 3, 'clr', ob.clr, names); });
        if (!same(ob.ln, D.line)) c.push(function () { lineEl(o, 3, ob.ln); });
        ob.sg.forEach(function (part) { c.push(function () { partXml(o, 'sg', part); }); });
    } else {
        if (!same(ob.clr, D.polygonColor)) c.push(function () { colorEl(o, 3, 'clr', ob.clr, names); });
        if (!same(ob.bClr, D.polygonBorder)) c.push(function () { colorEl(o, 3, 'bClr', ob.bClr, names); });
        ob.cnt.forEach(function (part) { c.push(function () { partXml(o, 'cnt', part); }); });
    }
    o.el(2, 'd1p1:' + ob.kind, a, c.length ? function () { c.forEach(function (f) { f(); }); } : null);
}
function partXml(o, tag, part) {
    o.el(3, 'd1p1:' + tag, attr('i', part.i), part.p.length ? function () {
        part.p.forEach(function (q) { o.el(4, 'd1p1:p', attr('i', q.i) + attr('x', toXml(q.x)) + attr('y', toXml(q.y))); });
    } : null);
}

// ---------------------------------------------------------------- XML -> model -> stream

function decode(s) { return s.replace(/&(lt|gt|amp|quot|apos|#(\d+)|#x([0-9a-fA-F]+));/g, function (all, n, d, h) { return n === 'lt' ? '<' : n === 'gt' ? '>' : n === 'amp' ? '&' : n === 'quot' ? '"' : n === 'apos' ? "'" : String.fromCodePoint(d ? +d : parseInt(h, 16)); }); }
/* elements with their namespace map: { tag (local), attrs, kids, text, ns } */
function parseXml(src) {
    src = String(src).replace(/^﻿/, '');
    var pos = 0, top = { kids: [], text: '', ns: {} }, stack = [top];
    var tagRe = /<([^\s/>]+)((?:\s+[^\s=]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/y;
    while (pos < src.length) {
        var lt = src.indexOf('<', pos);
        if (lt < 0) break;
        if (lt > pos) stack[stack.length - 1].text += decode(src.slice(pos, lt));
        if (src.startsWith('<!--', lt)) { var ce = src.indexOf('-->', lt); if (ce < 0) throw new Error('XML: документ оборван'); pos = ce + 3; continue; }
        if (src[lt + 1] === '?' || src[lt + 1] === '!') { var pe = src.indexOf('>', lt); if (pe < 0) throw new Error('XML: документ оборван'); pos = pe + 1; continue; }
        if (src[lt + 1] === '/') { var te = src.indexOf('>', lt); if (te < 0) throw new Error('XML: документ оборван'); pos = te + 1; stack.pop(); continue; }
        tagRe.lastIndex = lt;
        var m = tagRe.exec(src);
        if (!m) fail('неверный тег XML в позиции ' + lt);
        var parent = stack[stack.length - 1], el = { tag: m[1].slice(m[1].indexOf(':') + 1), attrs: {}, kids: [], text: '', ns: Object.assign({}, parent.ns) };
        m[2].replace(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g, function (all, n, a, q) {
            var v = decode(a !== undefined ? a : q);
            if (/^xmlns:/.test(n)) el.ns[n.slice(6)] = v; else el.attrs[n] = v;
            return '';
        });
        parent.kids.push(el);
        pos = lt + m[0].length;
        if (!m[3]) stack.push(el);
    }
    return top.kids[0];
}
function kid(el, tag) { for (var i = 0; i < el.kids.length; i++) if (el.kids[i].tag === tag) return el.kids[i]; return null; }
function kidsOf(el, tag) { return el.kids.filter(function (k) { return k.tag === tag; }); }
function txt(el) { return el ? el.text.trim() : ''; }
function flag(v, dflt) { return v === undefined ? dflt : v === 'true' ? '1' : '0'; }
function num(v) { return v === undefined || v === '' ? '0' : toStream(v); }
// Only scalar fields such as IDs and coordinates use trimming. Keep whitespace in text attributes.
function plain(v, dflt) { return v === undefined ? dflt : String(v).trim(); }
/* a QName value or attribute -> the prefix of our tables (web:Red, style:TextFont) */
function qname(el, v) {
    var m = /^([^:]+):(.+)$/.exec(String(v).trim());
    if (!m) return String(v).trim();
    var uri = el.ns[m[1]], pre = uri && PREFIX[uri];
    return pre ? pre + ':' + m[2] : m[1] + ':' + m[2];
}

function geoRecord(xml, opts) {
    var ctx = Object.assign({ color: null, font: null }, opts || {});
    var r = parseXml(xml);
    if (!r || r.tag !== 'GeographicalScheme') fail('нет элемента GeographicalScheme');
    var A = r.attrs, m = {};
    var legend = kid(r, 'legend'), title = kid(r, 'title'), drawing = kid(r, 'drawing');
    if (!legend || !title || !drawing) fail('нет legend, title или drawing');
    var items = kidsOf(legend, 'item');
    /* the import counts each legend item into the counter (ibcmd) */
    m.curId = String((+plain(A.curId, '0')) + items.length);
    m.proj = code(PROJ, A.proj, 'проекции', '0'); m.lat = num(A.latShift); m.lon = num(A.longShift);
    m.xmn = num(A.xmn); m.ymn = num(A.ymn); m.xmx = num(A.xmx); m.ymx = num(A.ymx);
    m.layers = kidsOf(r, 'layer').map(function (y) { return layerOf(y, ctx); });
    var t = m.title = {}, ta = title.attrs;
    t.show = flag(ta.show, '0'); t.txt = textCell(kid(title, 'txt')); t.fnt = fontOf(kid(title, 'fnt'), D.styleFont, ctx); t.txtClr = colorOf(kid(title, 'txtClr'), D.textColor, ctx);
    t.algn = code(H_ALIGN, ta.algn, 'выравнивания', '1'); t.brdr = borderOf(kid(title, 'brdr')); t.brdrClr = colorOf(kid(title, 'brdrClr'), D.borderColor, ctx);
    t.trnsprnt = flag(ta.trnsprnt, '0'); t.bckClr = colorOf(kid(title, 'bckClr'), D.backColor, ctx);
    t.left = plain(ta.left, '0'); t.right = plain(ta.right, '0'); t.top = plain(ta.top, '0'); t.bottom = plain(ta.bottom, '0');
    var l = m.legend = {}, la = legend.attrs;
    l.show = flag(la.show, '0'); l.fnt = fontOf(kid(legend, 'fnt'), D.styleFont, ctx); l.clr = colorOf(kid(legend, 'clr'), D.textColor, ctx); l.brdr = borderOf(kid(legend, 'brdr'));
    l.brdrClr = colorOf(kid(legend, 'brdrClr'), D.borderColor, ctx); l.trnsprnt = flag(la.trnsprnt, '0'); l.bkClr = colorOf(kid(legend, 'bkClr'), D.backColor, ctx);
    l.items = items.map(function (it) {
        var a = it.attrs;
        return { oi: plain(a.oi, '0'), loi: plain(a.loi, '-1'), soi: plain(a.soi, '-1'), st: a.st ?? '', stf: fontOf(kid(it, 'stf'), D.guiFont, ctx), stc: colorOf(kid(it, 'stc'), D.black, ctx),
            ct: a.ct ?? '', pic: pictureOf(kid(it, 'pic')), sct: code(LEGEND_SCALE, a.sct, 'шкалы', '0') };
    });
    l.left = plain(la.left, '0'); l.right = plain(la.right, '0'); l.top = plain(la.top, '0'); l.bottom = plain(la.bottom, '0'); l.scale = flag(la.scale, '0');
    var d = m.drawing = {}, da = drawing.attrs;
    d.brdr = borderOf(kid(drawing, 'brdr')); d.clr = colorOf(kid(drawing, 'clr'), D.borderColor, ctx); d.trnsprnt = flag(da.trnsprnt, '0'); d.bkClr = colorOf(kid(drawing, 'bkClr'), D.backColor, ctx);
    d.left = plain(da.left, '0'); d.right = plain(da.right, '0'); d.top = plain(da.top, '0'); d.bottom = plain(da.bottom, '0');
    m.po = kidsOf(r, 'po').map(function (p) { return { key: plain(p.attrs.key, '0'), val: valueOf(kid(p, 'val')) }; });
    m.showMode = code(SHOW_MODE, A.showMode, 'режима', '0'); m.scale = plain(A.scale, '1');
    /* the import copies the vertical extent into the record's tail unless it is 0 or straddles 0 (ibcmd) */
    var yn = +A.ymn || 0, yx = +A.ymx || 0;
    m.tail = ['0', '0'].concat(yn !== 0 && !(yn < 0 && yx > 0) ? [m.ymn, m.ymx] : ['0', '0']);
    return writeStream(ctx.format === '85' ? mapCells(m, cellTo85) : m);
}
function layerOf(el, ctx) {
    var a = el.attrs, g = kid(el, 'gsc');
    if (!g) fail('слой без gsc');
    var y = { oi: plain(a.oi, '0'), name: a.name ?? '', text: a.text ?? '', xmn: num(a.xmn), ymn: num(a.ymn), xmx: num(a.xmx), ymx: num(a.ymx),
        vis: flag(a.vis, '0'), sel: flag(a.sel, '0'), srb: plain(a.srb, '0'), sre: plain(a.sre, '0'), dsr: a.dsr ?? '', ct: code(ORGANIZATION, a.ct, 'источника', '0'),
        et: plain(a.et, '00000000-0000-0000-0000-000000000000') };
    var gt = function (n) { return el && kid(g, n) ? kid(g, n).text : ''; };
    y.gsc = { name: gt('name'), dName: gt('dName'), sName: gt('sName'), smjAxs: num(gt('smjAxs')), smnAxs: num(gt('smnAxs')), aun: gt('aun'), rpu: num(gt('rpu')), pmn: gt('pmn'), pml: num(gt('pml')) };
    y.series = kidsOf(el, 'series').map(function (s) {
        var sa = s.attrs;
        return { oi: plain(sa.oi, '0'), n: sa.n ?? '', t: sa.t ?? '', f: sa.f ?? '', dt: code(SERIES_SHOW, sa.dt, 'вида серии', '0'),
            bc: colorOf(kid(s, 'bc'), D.seriesBack, ctx), tc: colorOf(kid(s, 'tc'), D.black, ctx), to: plain(sa.to, '0'), tf: fontOf(kid(s, 'tf'), D.guiFont, ctx),
            v: valueOf(kid(s, 'v')), vdt: code(VALUES_DRAWING, sa.vdt, 'вывода значений', '0'), g: sa.g ?? '' };
    });
    y.objects = el.kids.filter(function (k) { return KIND_CODE[k.tag]; }).map(function (k) { return objectOf(k, ctx); });
    /* a value of a series the layer does not have is dropped (ibcmd) */
    var seriesIds = {}; y.series.forEach(function (s) { seriesIds[s.oi] = 1; });
    y.data = kidsOf(el, 'data').map(function (it) {
        return { i: plain(it.attrs.i, '0'), d: kidsOf(it, 'd').filter(function (x) { return seriesIds[plain(x.attrs.i, '0')]; }).map(function (x) {
            var v = kid(x, 'v') || { attrs: {}, kids: [], ns: {} }, va = v.attrs;
            return { i: plain(x.attrs.i, '0'), vi: plain(va.i, '0'), v: simpleOf(va, 'v') || valueOf(kid(v, 'v')), t: va.t ?? '', d: simpleOf(va, 'd') || valueOf(kid(v, 'd')) };
        }) };
    });
    return y;
}
function objectOf(el, ctx) {
    var a = el.attrs, kind = el.tag;
    var o = { kind: kind, oi: plain(a.oi, '0'), det: valueOf(kid(el, 'det')), tt: a.tt ?? '', sld: flag(a.sld, '0'), vis: flag(a.vis, '0'), val: valueOf(kid(el, 'val')),
        xn: num(a.xn), yn: num(a.yn), xx: num(a.xx), yx: num(a.yx) };
    if (a.a !== undefined || a.b !== undefined) fail('атрибуты a, b объекта не поддерживаются платформой');
    if (kind === 'pnt' || kind === 'mpnt') {
        if (kind === 'pnt') { o.x = num(a.x); o.y = num(a.y); }
        else o.pnt = kidsOf(el, 'pnt').map(function (q) { return { i: plain(q.attrs.i, '0'), x: num(q.attrs.x), y: num(q.attrs.y) }; });
        o.clr = colorOf(kid(el, 'clr'), D.pointColor, ctx); o.smbl = a.smbl ?? ''; o.fnt = fontOf(kid(el, 'fnt'), D.guiFont, ctx);
        o.pn = code(MARKER, a.pn, 'маркера', ctx.implicitMarkerNone ? '0' : '1'); o.pic = pictureOf(kid(el, 'pic')); o.pp = code(REF_POINT, a.pp, 'точки привязки', '4'); o.dt = code(POINT_DRAWING, a.dt, 'вида точки', '1');
    } else {
        var parts = kidsOf(el, kind === 'pln' ? 'sg' : 'cnt').map(function (p) {
            return { i: plain(p.attrs.i, '0'), p: kidsOf(p, 'p').map(function (q) { return { i: plain(q.attrs.i, '0'), x: num(q.attrs.x), y: num(q.attrs.y) }; }) };
        });
        if (kind === 'pln') { o.sg = parts; o.clr = colorOf(kid(el, 'clr'), D.lineColor, ctx); o.ln = lineOf(kid(el, 'ln')); }
        else { o.cnt = parts; o.clr = colorOf(kid(el, 'clr'), D.polygonColor, ctx); o.bClr = colorOf(kid(el, 'bClr'), D.polygonBorder, ctx); }
    }
    return o;
}
function textCell(el) {
    if (!el) return D.text;
    var items = kidsOf(el, 'item'), out = ['1', String(items.length)];
    items.forEach(function (it) { out.push([{ s: txt(kid(it, 'lang')) }, { s: kid(it, 'content') ? kid(it, 'content').text : '' }]); });
    return out;
}
function colorOf(el, dflt, ctx) {
    if (!el) return dflt;
    var v = qname(el, el.text), cell = ctx.color ? ctx.color(v) : null;
    if (!cell) fail('цвет ' + v);
    return cell;
}
/* an absolute font keeps a flag for each attribute the XML gives (ibcmd), unlike a form's */
function fontOf(el, dflt, ctx) {
    if (!el) return dflt;
    var a = Object.assign({}, el.attrs);
    if (a.ref) a.ref = qname(el, a.ref);
    if (a.kind === 'Absolute' && !a.ref) return xdtoFont(a);
    var cell = ctx.font ? ctx.font(a) : null;
    if (!cell) fail('шрифт ' + JSON.stringify(a));
    return cell;
}
/* the absolute font an XDTO value keeps: a flag for each attribute given, the LOGFONT tail at 0 (8.3 cell) */
function xdtoFont(a) {
    {
        var flags = 0, w = function (x) { return x === 'true' ? '700' : '400'; }, bb = function (x) { return x === 'true' ? '1' : '0'; };
        [['faceName', 1], ['height', 2], ['bold', 4], ['italic', 8], ['underline', 16], ['strikeout', 32], ['scale', 512]].forEach(function (p) { if (a[p[0]] !== undefined) flags |= p[1]; });
        return ['7', '0', String(flags), String(Math.round(+(a.height || 0) * 10)), '0', '0', '0', w(a.bold), bb(a.italic), bb(a.underline), bb(a.strikeout),
            '0', '0', '0', '0', '0', { s: a.faceName || '' }, '1', a.scale || '100'];
    }
}
function borderOf(el) {
    if (!el) return D.border;
    var st = kid(el, 'style'), style = st ? txt(st) : 'WithoutBorder';
    if (BORDER_CODE[style] === undefined) fail('вид рамки ' + style);
    return ['3', '0', ['0'], BORDER_CODE[style], plain(el.attrs.width, '1'), '0', BORDER_ID];
}
function lineOf(el) {
    if (!el) return D.line;
    var st = kid(el, 'style');
    return ['4', '0', ['0'], code(LINE_STYLE, st ? txt(st) : 'Solid', 'линии'), plain(el.attrs.width, '1'), '0', LINE_ID, flag(el.attrs.gap, '0')];
}
function pictureOf(el) {
    if (!el) return D.picture;
    var a = el.attrs, data = txt(el).replace(/\s+/g, '');
    var t = flag(a.t, '1');
    if (data) return ['4', '3', ['0'], { s: '' }, '-1', '-1', t, [{ b64: data }], '0', { s: '' }];
    if (a.url !== undefined) return ['4', '2', ['0'], { s: a.url }, '-1', '-1', t, '0', { s: '' }];
    /* a picture by reference (StdPicture.X) is not kept by the platform's import */
    return D.picture;
}
function stamp(v) { var m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)/.exec(String(v).trim()); if (!m) fail('дата ' + v); return m.slice(1).join(''); }
function valueOf(el) {
    if (!el) return D.none;
    var t = (el.attrs['xsi:type'] || '').replace(/^.*:/, ''), v = el.text;
    if (el.attrs['xsi:nil'] === 'true') return D.none;
    if (t === 'string') return [{ s: 'S' }, { s: v }];
    if (t === 'decimal') return [{ s: 'N' }, String(v).trim()];
    if (t === 'boolean') return [{ s: 'B' }, String(v).trim() === 'true' ? '1' : '0'];
    if (t === 'dateTime') return [{ s: 'D' }, stamp(v)];
    fail('значение типа ' + t);
}
function simpleOf(a, p) {
    if (a[p + 's'] !== undefined) return [{ s: 'S' }, { s: a[p + 's'] }];
    if (a[p + 'n'] !== undefined) return [{ s: 'N' }, String(a[p + 'n']).trim()];
    if (a[p + 'b'] !== undefined) return [{ s: 'B' }, a[p + 'b'] === 'true' ? '1' : '0'];
    if (a[p + 'd'] !== undefined) return [{ s: 'D' }, stamp(a[p + 'd'])];
    return null;
}

var api = { geoXml: geoXml, geoRecord: geoRecord, xdtoFont: xdtoFont, cellFrom85: cellFrom85, cellTo85: cellTo85, _: { toStream: toStream, toXml: toXml, readStream: readStream, writeStream: writeStream, tokenize: tokenize } };
root.V8GeoXml = api;
if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
