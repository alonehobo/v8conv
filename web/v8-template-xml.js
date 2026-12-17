/* A spreadsheet template of a binary 1C file (the MOXCEL 8.1.x stream) ->
 * Ext/Template.xml as the platform exports it. The inverse of
 * template-export.js: same field order of the body, read in sequence.
 * Formats, fonts and lines are renumbered by their first use in the order the
 * XML is written; colours are written inline. */
(function (root) {
'use strict';
var ZERO = '00000000-0000-0000-0000-000000000000';
var STRUCTURE = '4238019d-7e49-4fc9-91db-b6b951d5cf8e';
var ARRAY = '51e7a0d2-530b-11d4-b98a-008048da3034';
var MAP = '3d48feae-a9c6-4c5a-a099-9eb6477630c6';
var VALUE_LIST = '4772b3b4-f4a3-49c0-a1a5-8cb5961511a3';
var VALUE_LIST_ITEM = '1e512aab-1b41-4ef6-9375-f0137be9dd91';
var DETAIL_ROW = '3031edd8-c3df-47b2-98ca-47f628d4ec18';
var MAP_DATE_EPOCH = Date.parse('0001-01-01T00:00:00Z');
var NS = 'xmlns="http://v8.1c.ru/8.2/data/spreadsheet"';
var NS_TAIL = ' xmlns:style="http://v8.1c.ru/8.1/data/ui/style" xmlns:v8="http://v8.1c.ru/8.1/data/core" xmlns:v8ui="http://v8.1c.ru/8.1/data/ui" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"';
var PAL = ' xmlns:pal="http://v8.1c.ru/8.1/data/ui/colors/palette"';

/* ---------------------------------------------------------------- brace text */
function parse(text, at) {
    var i = at || 0, n = text.length;
    function ws() { for (; i < n; i++) { var c = text.charCodeAt(i); if (c !== 32 && c !== 13 && c !== 10 && c !== 9) break; } }
    function value() {
        ws();
        var c = text.charCodeAt(i);
        if (c === 123) {
            if (text.charCodeAt(i + 1) === 35 && text.startsWith('#base64:', i + 1)) {
                var close = text.indexOf('}', i);
                var stored = text.slice(i + 9, close), raw = stored.replace(/\s+/g, '');
                i = close + 1;
                /* a full last line keeps the break the record stores before "}" (Designer writes it as stored: ТоварныйЧек has none) */
                return { b64: raw, tail: /[\r\n]\s*$/.test(stored) };
            }
            /* a file of 8.2: {#data:...} (V8Export.data82Base64) */
            if (text.charCodeAt(i + 1) === 35 && text.startsWith('#data:', i + 1)) {
                var shut = text.indexOf('}', i), VE = root.V8Export || (typeof require === 'function' ? require('./v8-export.js') : null);
                var data = text.slice(i + 7, shut);
                i = shut + 1;
                return { b64: VE.data82Base64(data), tail: false };
            }
            i++;
            var list = [];
            ws();
            if (text.charCodeAt(i) === 125) { i++; return list; }
            for (;;) {
                list.push(value());
                ws();
                c = text.charCodeAt(i++);
                if (c === 44) continue;
                if (c === 125) return list;
                throw new Error('MXL: ожидалась запятая или скобка в позиции ' + (i - 1));
            }
        }
        if (c === 34) {
            var s = '';
            i++;
            for (;;) {
                var j = text.indexOf('"', i);
                if (j < 0) throw new Error('MXL: незакрытая строка');
                s += text.slice(i, j);
                i = j + 1;
                if (text.charCodeAt(i) === 34) { s += '"'; i++; continue; }
                return { s: s };
            }
        }
        if (c === 44 || c === 125) return '';
        var k = i;
        while (i < n) { c = text.charCodeAt(i); if (c === 44 || c === 125 || c === 13 || c === 10) break; i++; }
        return text.slice(k, i).trim();
    }
    var v = value(), rest = [];
    ws();
    while (i < n && text.charCodeAt(i) === 44) { i++; rest.push(value()); ws(); }
    return { value: v, rest: rest };
}
function bodyText(body) {
    var s = typeof body === 'string' ? body : (typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8').decode(body) : Buffer.from(body).toString('utf8'));
    var at = s.indexOf('{');
    if (at < 0) throw new Error('MXL: нет тела табличного документа');
    return s.slice(at);
}

/* ---------------------------------------------------------------- xml text */
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r\n/g, '\n'); }
function escAttr(s) { return esc(s).replace(/"/g, '&quot;').replace(/\n/g, '&#xA;').replace(/\t/g, '&#x9;'); }
function W(prefix) { this.out = []; this.d = 0; this.prefix = prefix || ''; }
W.prototype.tag = function (name) { return name.indexOf(':') < 0 ? this.prefix + name : name; };
W.prototype.pad = function () { return '\t\t\t\t\t\t\t\t\t\t\t\t\t\t\t\t'.slice(0, this.d); };
W.prototype.open = function (tag, attrs) { this.out.push(this.pad() + '<' + this.tag(tag) + (attrs || '') + '>'); this.d++; this.opened = this.out.length; return this; };
/* an element without content closes itself */
W.prototype.close = function (tag) {
    this.d--;
    if (this.opened === this.out.length) { var l = this.out.length - 1; this.out[l] = this.out[l].slice(0, -1) + '/>'; }
    else this.out.push(this.pad() + '</' + this.tag(tag) + '>');
    this.opened = -1;
    return this;
};
W.prototype.leaf = function (tag, v, attrs) {
    tag = this.tag(tag);
    v = v == null ? '' : String(v);
    this.out.push(this.pad() + '<' + tag + (attrs || '') + (v === '' ? '/>' : '>' + esc(v) + '</' + tag + '>'));
    return this;
};
W.prototype.raw = function (line) { this.out.push(this.pad() + line); return this; };

/* base64 in the XML: lines of 64 characters */
function wrap64(b, tail) {
    var out = [];
    for (var k = 0; k < b.length; k += 64) out.push(b.slice(k, k + 64));
    /* a full last line also ends with a break */
    return out.join(String.fromCharCode(13, 10)) + (b.length && b.length % 64 === 0 && tail !== false ? String.fromCharCode(13, 10) : '');
}
function S(v) { return v && v.s !== undefined ? v.s : v == null ? '' : String(v); }
function N(v) { return Number(v); }

/* {mask, format, [1, control], [value], [details], [detail parameter],
 * [picture parameter], [text], [note text, 1, note], [text flag]} */
function cellParts(a) {
    var mask = N(a[0]), i = 2, o = {};
    if (mask & 1) { o.control = a[i + 1]; i += 2; }
    if (mask & 2) o.v = a[i++];
    if (mask & 4) o.d = a[i++];
    if (mask & 8) o.dp = a[i++];
    if (mask & 64) o.pp = a[i++];
    if (mask & 16) o.text = a[i++];
    if (mask & 32) { o.note = [a[i], a[i + 2]]; i += 3; }
    o.tfl = 0;
    if (mask & 16) o.tfl = N(a[i++]);
    if (o.tfl && Array.isArray(a[i])) o.tflText = a[i++][1];
    o.left = a.length - i;
    return o;
}

function spreadsheetCellDetail(cell) {
    var mask = N(cell[0]);
    if (!(mask & 12)) return undefined;
    var fields = cellParts(cell), value = fields.d;
    if (((mask & 4) && !Array.isArray(value)) || ((mask & 8) && fields.dp === undefined)) {
        throw new Error('MXL: неполная расшифровка ячейки');
    }
    var rowId = Array.isArray(value) && value.length === 3 && value[0]?.s === '#' &&
        typeof value[1] === 'string' && value[1].toLowerCase() === DETAIL_ROW && Array.isArray(value[2]) && value[2].length === 1 &&
        typeof value[2][0] === 'string' && /^\d+$/.test(value[2][0]) ? value[2][0] : undefined;
    return { value: value, rowId: rowId, parameter: mask & 8 ? S(fields.dp) : undefined };
}
/* a file of 8.2 may write the ids of column sets in capitals; the export writes them in lower case */
function lowId(v) { return typeof v === 'string' ? v.toLowerCase() : v; }
function bool(v) { return String(v) === '1' ? 'true' : 'false'; }

/* ---------------------------------------------------------------- tables */
var WEB = ('AliceBlue AntiqueWhite Aqua Aquamarine Azure Beige Bisque Black BlanchedAlmond Blue BlueViolet Brown BurlyWood CadetBlue '
    + 'Chartreuse Chocolate Coral CornFlowerBlue CornSilk Cream Crimson Cyan DarkBlue DarkCyan DarkGoldenRod DarkGray DarkGreen DarkKhaki DarkMagenta '
    + 'DarkOliveGreen DarkOrange DarkOrchid DarkRed DarkSalmon DarkSeaGreen DarkSlateBlue DarkSlateGray DarkTurquoise DarkViolet DeepPink DeepSkyBlue '
    + 'DimGray DodgerBlue FireBrick FloralWhite ForestGreen Fuchsia Gainsboro GhostWhite Gold Goldenrod Gray Green GreenYellow HoneyDew HotPink IndianRed '
    + 'Indigo Ivory Khaki Lavender LavenderBlush LawnGreen LemonChiffon LightBlue LightCoral LightCyan LightGoldenRod LightGoldenRodYellow LightGreen '
    + 'LightGray LightPink LightSalmon LightSeaGreen LightSkyBlue LightSlateBlue LightSlateGray LightSteelBlue LightYellow Lime LimeGreen Linen Magenta '
    + 'Maroon MediumAquaMarine MediumBlue MediumGray MediumGreen MediumOrchid MediumPurple MediumSeaGreen MediumSlateBlue MediumSpringGreen MediumTurquoise '
    + 'MediumVioletRed MidnightBlue MintCream MistyRose Moccasin NavajoWhite Navy OldLace Olive Olivedrab Orange OrangeRed Orchid PaleGoldenrod PaleGreen '
    + 'PaleTurquoise PaleVioletRed PapayaWhip PeachPuff Peru Pink Plum PowderBlue Purple Red RosyBrown RoyalBlue SaddleBrown Salmon SandyBrown Seagreen '
    + 'SeaShell Sienna Silver SkyBlue SlateBlue SlateGray Snow SpringGreen SteelBlue Tan Teal Thistle Tomato Turquoise Violet VioletRed Wheat White '
    + 'WhiteSmoke Yellow YellowGreen').split(' ');
var WIN = ('ScrollBar Desktop ActiveTitleBar InactiveTitleBar MenuBar WindowBackground WindowFrame MenuItemText WindowText ActiveTitleBarText '
    + 'ActiveBorder InactiveBorder ApplicationWorkspace Highlight HighlightText ButtonFace ButtonShadow DisabledText ButtonText InactiveTitleBarText '
    + 'ButtonHighlight ButtonDarkShadow ButtonLightShadow ToolTipText ToolTip').split(' ');
var STYLE_COLORS = { '-1': 'FormBackColor', '-3': 'FormTextColor', '-7': 'ButtonBackColor', '-21': 'ButtonTextColor', '-10': 'FieldBackColor', '-11': 'FieldTextColor',
    '-14': 'FieldSelectionBackColor', '-15': 'FieldSelectedTextColor', '-13': 'FieldAlternativeBackColor', '-23': 'ToolTipBackColor', '-24': 'ToolTipTextColor',
    '-16': 'SpecialTextColor', '-17': 'NegativeTextColor', '-22': 'BorderColor', '-25': 'ReportHeaderBackColor', '-26': 'ReportGroup1BackColor',
    '-27': 'ReportGroup2BackColor', '-28': 'ReportLineColor', '-34': 'ButtonBorderColor', '-35': 'TableHeaderBackColor', '-36': 'TableHeaderTextColor',
    '-37': 'TableFooterBackColor', '-38': 'TableFooterTextColor', '-44': 'ActivityColor', '-46': 'AccentColor', '-42': 'NavigationColor',
    '-43': 'AuxiliaryNavigationColor', '-47': 'ImportantColor', '-2001': 'LinkTextColor' };
var STYLE_FONTS = { '-20': 'TextFont', '-30': 'SmallTextFont', '-31': 'NormalTextFont', '-32': 'LargeTextFont', '-33': 'ExtraLargeTextFont',
    '-48': 'TitleLevel1', '-59': 'TitleLevel2', '-50': 'TitleLevel3', '-51': 'TitleLevel4', '-52': 'TitleLevel5', '-53': 'TextLevel1',
    '-54': 'TextLevel2', '-55': 'TextLevel3', '-56': 'SubtitleLevel1', '-57': 'SubtitleLevel2' };
var SYS_FONTS = ['DefaultGUIFont', 'OEMFixedFont', 'ANSIFixedFont', 'ANSIVariableFont', 'SystemFont'];
var LINE_STYLES = ['None', 'Solid', 'Dotted', 'Double', 'ThinDashed', 'ThickDashed', 'LargeDashed'];
/* of a drawing: only None, Solid and Dotted (3) are confirmed */
/* the names of the platform's schema (SpreadsheetDocumentDrawingLineType) */
var DRAWING_LINE_STYLES = ['None', 'Solid', 'Dashed', 'Dotted', 'DashDotted', 'DashDottedDotted', 'Double'];
var DRAWING_LINE = 'b7438842-27cc-42a3-846f-2250cd9c1bc3';
var DRAWING_TYPES = { 1: 'Line', 2: 'Rectangle', 3: 'Text', 4: 'Object', 5: 'Picture', 6: 'Comment', 7: 'Ellipse', 8: 'Group', 10: 'Chart' };
function nestedDrawings(record) { return record.slice(12, 12 + +record[11]); }
var EMBEDDED_OBJECT_CLASS = '621e95f1-064f-11d4-9400-008048da11f9';
var RECORD_UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function embeddedObjectRecord(body) {
    if (!Array.isArray(body) || body.length !== 1 || !Array.isArray(body[0]) ||
        body[0][0] !== '3' || !RECORD_UUID.test(body[0][1])) return null;
    function write(value, depth) {
        if (depth > 64) throw new Error('Excessive object nesting');
        if (Array.isArray(value)) return '{' + value.map(function (child) { return write(child, depth + 1); }).join(',') + '}';
        if (typeof value === 'string' && (RECORD_UUID.test(value) || /^[+-]?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(value))) return value;
        if (value && typeof value.s === 'string' && Object.keys(value).length === 1) return '"' + value.s.replace(/"/g, '""') + '"';
        if (value && typeof value.b64 === 'string' && /^[A-Za-z0-9+/]*={0,2}$/.test(value.b64)) {
            return '{#base64:' + value.b64 + (value.tail === true ? '\r\n' : '') + '}';
        }
        throw new Error('Unrecognized object cell');
    }
    try { return write(body, 0); } catch (error) { return null; }
}
var PICTURE_SIZE = ['RealSize', 'Stretch', 'Proportionally', 'Tile', 'AutoSize', 'RealSizeIgnoreScale', 'AutoSizeIgnoreScale', 'ByFontSize'];
var H_ALIGN = { 0: 'Left', 2: 'Right', 6: 'Center', 4: 'Justify', 5: 'Auto' };
var V_ALIGN = { 0: 'Top', 8: 'Bottom', 16: 'Bottom', 24: 'Center' };
var PLACEMENT = ['Auto', 'Cut', 'Block', 'Wrap'];
var FILL = ['Text', 'Parameter', 'Template'];
var AREA = ['Table', 'Rows', 'Columns', 'Rectangle'];
/* [XML name, key in the body, value map] in the XML order */
var PRINT_ORDER = [['pageOrientation', 1, { 1: 'Portrait', 2: 'Landscape' }], ['scale', 2], ['collate', 3, 'bool'], ['copies', 4], ['perPage', 5],
    ['topMargin', 6], ['leftMargin', 7], ['bottomMargin', 8], ['rightMargin', 9], ['headerSize', 10], ['footerSize', 11], ['fitToPage', 12, 'bool'],
    ['blackAndWhite', 13, 'bool'], ['printerName', 14], ['paper', 0, 'N'], ['paperSource', 15], ['pageSize', 0, 'S'], ['pageWidth', 16], ['pageHeight', 17],
    ['printAccuracy', 18, { 0: 'Auto', 1: 'Accurate' }], ['duplexType', 19, { 1: 'None', 2: 'FlipPagesLeft', 3: 'FlipPagesUp', 4: 'UsePrinterSettings' }],
    ['pagePlacementAlternation', 20, { 0: 'Auto', 1: 'DontUse', 2: 'MirrorOnLeft', 3: 'MirrorOnTop' }], ['firstPageNumber', 21]];

function spreadsheetPrintProperty(key, tag) {
    return PRINT_ORDER.find(function (property) {
        var format = property[2];
        return property[1] === key && ((format === 'N' || format === 'S') ? format === tag : true);
    });
}

/* the XML order of a format's properties; bit -> name */
var BITS = ['font', 'leftBorder', 'topBorder', 'rightBorder', 'bottomBorder', 'borderColor', 'height', 'width', 'horizontalAlignment', 'verticalAlignment',
    'textColor', 'backColor', 'pattern', 'patternColor', 'textPlacement', 'fillType', 'protection', 'hidden', 'textOrientation', 'detailsUse',
    'bySelectedColumns', 'markNegatives', 'containsValue', 'valueType', 'format', 'controlType', 'hyperLink', 'quickDrag', 'autoMarkIncomplete', 'markIncomplete',
    'indent', 'autoIndent', 'editFormat', 'columnSizeChange', 'mask', 'picIndex', 'picHorizontalAlignment', 'picVerticalAlignment', 'pictureSizeMode', 'textPosition',
    'autoWidthCalculation', 'widthWeightFactor', 'leftMargin', 'topMargin', 'rightMargin', 'bottomMargin', 'highlightMode', 'showEditMode'];
/* the properties of a format with a table of their own */
var CODED = new Set(['horizontalAlignment', 'verticalAlignment', 'picHorizontalAlignment', 'picVerticalAlignment', 'textPlacement', 'fillType', 'detailsUse',
    'columnSizeChange', 'pictureSizeMode', 'textPosition', 'showEditMode', 'highlightMode']);
var FORMAT_ORDER = ['print', 'drawingBorder', 'drawingHaveLeftBorder', 'drawingHaveTopBorder', 'drawingHaveRightBorder', 'drawingHaveBottomBorder',
    'font', 'leftBorder', 'topBorder', 'rightBorder', 'bottomBorder', 'border', 'height', 'borderColor', 'width', 'autoWidthCalculation', 'widthWeightFactor',
    'horizontalAlignment', 'verticalAlignment', 'textColor', 'backColor', 'patternColor', 'pattern', 'textPlacement', 'fillType', 'protection', 'hidden',
    'textOrientation', 'detailsUse', 'bySelectedColumns', 'markNegatives', 'containsValue', 'valueType', 'format', 'controlType', 'hyperLink', 'quickDrag',
    'autoMarkIncomplete', 'markIncomplete', 'indent', 'autoIndent', 'editFormat', 'columnSizeChange', 'mask', 'picIndex', 'pictureSizeMode',
    'picHorizontalAlignment', 'picVerticalAlignment', 'textPosition', 'leftMargin', 'topMargin', 'rightMargin', 'bottomMargin', 'highlightMode', 'showEditMode'];

function bitsOf(flags) {
    var out = [], f = Number(flags);
    for (var b = 0; f > 0 && b < 64; b++) { if (f % 2 === 1) out.push(b); f = Math.floor(f / 2); }
    return out;
}

/* ---------------------------------------------------------------- decoder */
function spreadsheetEmbeddedObjects(doc) {
    if (doc.base) return null;
    var objects = Object.create(null);
    (function collect(drawings) {
        drawings.forEach(function (drawing) {
            if (drawing[1] === '4' && drawing[11] === EMBEDDED_OBJECT_CLASS && /^\d+$/.test(drawing[10]) &&
                embeddedObjectRecord(drawing[12])) {
                objects[drawing[10]] = drawing[12];
            }
            if (drawing[1] === '8') collect(nestedDrawings(drawing));
        });
    })(doc.drawings);
    return Object.keys(objects).length ? objects : null;
}

function mapHash32(hash) {
    // Mix the signed hash before selecting a power-of-two bucket.
    var mix = BigInt(hash);
    mix = BigInt.asUintN(64, (mix << 21n) - mix - 1n);
    mix = BigInt.asUintN(64, (mix ^ (mix >> 24n)) * 265n);
    mix = BigInt.asUintN(64, (mix ^ (mix >> 14n)) * 21n);
    return Number(((mix ^ (mix >> 28n)) * 2147483649n) & 0xffffffffn);
}

function decimalMapKey(value) {
    var parts = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(value);
    if (!parts || !(parts[2] || parts[3])) return null;
    var exponent = Number(parts[4] || 0);
    if (!Number.isSafeInteger(exponent)) return null;
    var digits = (parts[2] + (parts[3] || '')).replace(/^0+/, '');
    if (!digits) return ['0', 0];
    var coefficient = digits.replace(/0+$/, '');
    var scale = exponent - (parts[3] || '').length + digits.length - coefficient.length;
    if (!Number.isSafeInteger(scale)) return null;
    var sign = parts[1] === '-' ? '-' : '';
    var end = Math.min(coefficient.length, coefficient.length + scale);
    var integer = end > 0 ? coefficient.slice(Math.max(0, end - 32), end) : '0';
    // The platform discards the fraction and uses the low 32 bits of the integer.
    var hash = BigInt(sign + integer + '0'.repeat(Math.min(32, Math.max(0, scale))));
    return [sign + coefficient + 'e' + scale, Number(BigInt.asIntN(32, hash))];
}

function spreadsheetMapHashes(keys) {
    var seen = new Set(), hashes = [];
    for (var key of keys) {
        if (!Array.isArray(key)) return null;
        var kind = S(key[0]), value = S(key[1]?.atom ?? key[1]), rawHash = 0;
        if (kind === 'S') {
            for (var i = 0; i < value.length; i++) rawHash = (Math.imul(rawHash, 37) + value.charCodeAt(i)) | 0;
        } else if (kind === 'B' && /^[01]$/.test(value)) rawHash = 0x7ffffffc + Number(value);
        else if (kind === 'L') rawHash = 0x7ffffffe;
        else if (kind === 'U') rawHash = 0x7fffffff;
        else if (kind === 'D' && /^\d{14}$/.test(value)) {
            var date = Date.parse(value.slice(0, 4) + '-' + value.slice(4, 6) + '-' + value.slice(6, 8) +
                'T' + value.slice(8, 10) + ':' + value.slice(10, 12) + ':' + value.slice(12) + 'Z');
            if (!Number.isFinite(date)) return null;
            rawHash = ((date - MAP_DATE_EPOCH) / 1000) | 0;
        } else if (kind === 'N') {
            var decimal = decimalMapKey(value);
            if (!decimal) return null;
            value = decimal[0];
            rawHash = decimal[1];
        } else return null;
        var identity = kind + ':' + value;
        if (seen.has(identity)) return null;
        seen.add(identity);
        hashes.push(mapHash32(rawHash));
    }
    return hashes;
}

function spreadsheetMapGroups(order, hashes, capacity) {
    var groups = new Map();
    for (var index of order) {
        var bucket = hashes[index] & (capacity - 1);
        if (!groups.has(bucket)) groups.set(bucket, []);
        groups.get(bucket).push(index);
    }
    return groups;
}

// The binary record supplies keys in insertion order. New buckets and new
// keys in an existing bucket enter at the head of their respective lists.
function spreadsheetMapXmlOrder(stack, hashes) {
    var capacity = 16, buckets = new Map();
    function ordered() {
        return Array.from(buckets.values()).reverse().flatMap(function (group) { return group.slice().reverse(); });
    }
    for (var i = 0; i < stack.length; i++) {
        if (i === capacity) {
            var previous = ordered();
            capacity *= 2;
            buckets = new Map(Array.from(spreadsheetMapGroups(previous, hashes, capacity)).reverse());
        }
        var index = stack[i], bucket = hashes[index] & (capacity - 1);
        if (!buckets.has(bucket)) buckets.set(bucket, []);
        buckets.get(bucket).push(index);
    }
    return ordered();
}

// Recover an insertion order that exports the given sequence. At each
// rehash, reverse the keys in the surviving suffix within their new buckets.
function spreadsheetMapStack(keys) {
    var order = keys.map(function (_, index) { return index; });
    var hashes = keys.length > 16 && spreadsheetMapHashes(keys);
    if (!hashes) return order.reverse();
    function oldOrder(sequence) {
        var capacity = 16;
        while (capacity < sequence.length) capacity *= 2;
        if (capacity === 16) return sequence;
        var split = sequence.length - capacity / 2;
        var suffix = spreadsheetMapGroups(sequence.slice(split), hashes, capacity);
        return sequence.slice(0, split).concat(oldOrder(Array.from(suffix.values()).flatMap(function (group) { return group.reverse(); })));
    }
    var stack = oldOrder(order).reverse();
    // XML may supply an arbitrary sequence outside the platform's XML order.
    // In that case insert in reverse XML order and let the map export its order.
    return spreadsheetMapXmlOrder(stack, hashes).every(function (index, i) { return index === i; }) ? stack : order.reverse();
}

function spreadsheetMapPairs(pairs, notes) {
    if (pairs.length < 2) return pairs;
    var hashes = spreadsheetMapHashes(pairs.map(function (pair) { return pair[0]; }));
    if (!hashes) {
        var message = 'порядок пар Map с повторяющимися или неподдерживаемыми ключами не воспроизводится';
        if (!notes.includes(message)) notes.push(message);
        return pairs.slice().reverse();
    }
    return spreadsheetMapXmlOrder(pairs.map(function (_, index) { return index; }), hashes).map(function (index) { return pairs[index]; });
}

function spreadsheetXml(body, opts) {
    opts = opts || {};
    var notes = [];
    var doc = opts.sheet || readDoc(Array.isArray(body) ? body : parse(bodyText(body)).value);
    if (opts.doc) return doc;
    if (opts.strict && !opts.sheet) {
        var CC = root.V8CellCoverage || (typeof require === 'function' ? require('./v8-cell-coverage.js') : null);
        if (CC.observer) CC.observer.sheet(doc, opts.where, function (copy) {
            var again = spreadsheetXml(null, Object.assign({}, opts, { sheet: copy }));
            return again.text + again.notes.join(CRLF);
        });
        else { var unusual = CC.sheetNote(doc); if (unusual) notes.push(unusual); }
    }
    var x = new W();
    x.raw('<document ' + NS + (opts.format === '85' ? PAL : '') + NS_TAIL + '>');
    x.d = 1;
    var chartIds = opts.onSpreadsheetChartIds && Object.create(null);
    function capture(prefix) {
        return chartIds && function (drawing, identity) {
            var key = prefix + drawing;
            if (!/^\d+$/.test(drawing) || Object.hasOwn(chartIds, key) || !validSpreadsheetChartIds(identity)) {
                notes.push('некорректные номера рядов или точек диаграммы ' + key);
            } else chartIds[key] = identity;
        };
    }
    var verticalGroups = emitSheet(x, doc, opts, notes, capture(''));
    if (doc.base) {
        x.open('baseSheet');
        emitSheet(x, doc.base, opts, notes, capture('base/'));
        x.close('baseSheet');
        var method = doc.tail[0];
        if (method === '0') x.leaf('extensionMethod', 'Replace');
        else if (method === '1' || method === undefined) x.leaf('extensionMethod', 'Merge');
        else notes.push('MXL: неизвестный способ расширения табличного документа ' + method);
    }
    x.d = 0;
    x.raw('</document>');
    if (opts.onSpreadsheetRows && !doc.base) {
        var stored = new Set(doc.rows.map(function (row) { return row.index; }));
        var assigned = Object.keys(doc.rowColumns).map(Number);
        if (opts.compatibility > 0 && opts.compatibility < 80314) {
            var assignments = assigned.filter(function (index) { return !stored.has(index); });
            if (assignments.length) opts.onSpreadsheetRows(assignments);
        } else {
            // Modern XML writes empty rows for every gap through the last stored row or column assignment.
            var last = assigned.reduce(function (max, index) { return Math.max(max, index); }, 0);
            var gaps = [], next = 0;
            Array.from(stored).sort(function (a, b) { return a - b; }).forEach(function (index) {
                if (index > next) gaps.push([next, index - 1]);
                next = index + 1;
            });
            if (next <= last) gaps.push([next, last]);
            if (gaps.length) opts.onSpreadsheetRows({ missingRanges: gaps });
        }
    }
    if (opts.onSpreadsheetGroupLevels && !doc.base && verticalGroups.length) {
        opts.onSpreadsheetGroupLevels(verticalGroups.map(function (group) { return N(group.rec[2]); }));
    }
    if (opts.onSpreadsheetObjects) {
        var objects = spreadsheetEmbeddedObjects(doc);
        if (objects) opts.onSpreadsheetObjects(objects);
    }
    if (chartIds && Object.keys(chartIds).length) opts.onSpreadsheetChartIds(chartIds);
    if (opts.onSpreadsheetViewFlags) {
        var viewFlags = {};
        var sheet = detachedViewFlags(doc.view), baseSheet = detachedViewFlags(doc.base?.view);
        if (sheet) viewFlags.sheet = sheet;
        if (baseSheet) viewFlags.base = baseSheet;
        if (sheet || baseSheet) opts.onSpreadsheetViewFlags(viewFlags);
    }
    return { text: String.fromCharCode(0xfeff) + '<?xml version="1.0" encoding="UTF-8"?>' + CRLF + x.out.join(CRLF), notes: notes };
}
var CRLF = String.fromCharCode(13, 10);

var PIVOT_TABLE = {
    id: 'becedbec-8c60-4ebe-a946-2773c7749c9c',
    appearanceId: 'cbaf4b14-094d-4ead-9527-3b6de93e98ea',
    fields: [
        ['showFields', 'boolean'], ['measuresAxis'], ['horizontalRows'], ['verticalRows'],
        ['horizontalColumns'], ['verticalColumns'], ['horizontalOveralls'], ['verticalOveralls'],
        ['horizontalFullSize'], ['verticalFullSize'], ['horizontalFieldsArea'], ['verticalFieldsArea'],
        ['horizontalEmptyArea'], ['verticalEmptyArea'], ['autoFixation', 'boolean'],
        ['rowsGroupping', 'flag'], ['columnsGroupping', 'flag'], ['totalRowsOnTop', 'boolean'], ['totalColumnsOnLeft', 'boolean'],
        ['dimensionAttributePlacementInRows', ['WithDimensions', 'Separately', 'Together']],
        ['dimensionAttributePlacementInColumns', ['WithDimensions', 'Separately', 'Together']],
        ['dimensionsPlacementOnRows', ['Together', 'Separately', 'SeparatelyAndInTotalsOnly']],
        ['dimensionsPlacementOnColumns', ['Together', 'Separately', 'SeparatelyAndInTotalsOnly']]
    ],
    appearances: ['None', 'Stone', 'Classic', 'Classic2', 'Classic3', 'Spring', 'Summer', 'Autumn', 'Winter',
        'Asphalt', 'Copper', 'Bronze', 'Platinum', 'Silver', 'Turquoise', 'Sand', 'Grass', 'Ice',
        'Orange', 'Textile', 'Wood', 'Interface'],
    showLines: ['Auto', 'Always']
};

function readDoc(r) {
    var p = 0;
    if (!Array.isArray(r) || r[0] !== '8' || r[1] !== '1') throw new Error('MXL: неизвестный заголовок');
    var ver = N(r[2]);
    function next() { if (p >= r.length) throw new Error('MXL: тело короче ожидаемого'); return r[p++]; }
    function num() { return N(next()); }
    p = 3;
    var doc = {}, k;
    doc.lang = next();
    doc.defaultFormat = next();
    var lineRec = next(), lines = [];
    for (k = 1; k < lineRec.length; k += 3) lines.push(lineRec[k + 1]);
    // {n, (count, line, 0) × n}: the last cell never said anything else
    doc.lineEnds = lineRec.every(function (x, at) { return at % 3 || !at || x === '0'; }) ? '0' : 'x';
    doc.lines = lines;
    if (num() === 1) doc.backPicture = next();
    doc.headers = {};
    ['leftHeader', 'leftFooter', 'centerHeader', 'centerFooter', 'rightHeader', 'rightFooter'].forEach(function (h) { doc.headers[h] = next(); });
    doc.templateMode = next();
    doc.stepDirection = next();
    var nrows = num(), rows = [];
    for (var ri = 0; ri < nrows; ri++) {
        var row = { index: num(), format: num(), cells: [] }, nc = num();
        for (var ci = 0; ci < nc; ci++) row.cells.push({ col: num(), cell: next() });
        rows.push(row);
    }
    doc.rows = rows;
    doc.columns = next();
    doc.height = num();
    var nextra = num();
    doc.extraColumns = [];
    for (k = 0; k < nextra; k++) doc.extraColumns.push(next());
    var nrg = num();
    doc.rowColumns = {};
    for (k = 0; k < nrg; k++) { var rr = num(); doc.rowColumns[rr] = num(); }
    doc.maxDrawingId = num();
    var nd = num();
    doc.drawings = [];
    for (k = 0; k < nd; k++) doc.drawings.push(next());
    function groups() {
        var n = num(), list = [];
        for (var g = 0; g < n; g++) list.push({ rec: next(), set: num() });
        return list;
    }
    doc.vg = groups();
    doc.hg = groups();
    /* page breaks: n, position×n for columns, then for rows */
    function positions() { var n = num(), list = []; for (var q = 0; q < n; q++) list.push(next()); return list; }
    doc.verticalBreaks = positions();
    doc.horizontalBreaks = positions();
    doc.merges = next(); doc.rowMerges = next(); doc.columnMerges = next();
    doc.names = next();
    doc.printSettingsName = next();
    doc.properties = next();
    doc.printArea = next();
    doc.repeat = [num(), num(), num(), num()];
    if (num() === 1) doc.repeatColumnsID = next();
    var ns = num();
    doc.sources = [];
    for (k = 0; k < ns; k++) doc.sources.push([next(), next()]);
    doc.groupColors = [next(), next(), next(), next()];
    function table() { var n = num(), list = []; for (var t = 0; t < n; t++) list.push(next()); return list; }
    doc.formats = table();
    doc.fonts = table();
    doc.numberFormats = table();
    doc.types = table();
    doc.controls = table();
    doc.colors = table();
    doc.pictures = table();
    doc.rest = r.slice(p);
    /* a sheet of versions 0 and 1 ends after its pictures with two cells: the view not saved, not read only (Бух3 8.3: РеестрДокументов,
     * СправкаРасчет and two cash orders — their exports have neither) */
    if (ver < 2) {
        doc.saveView = num() === 1; doc.readOnly = p < r.length ? next() : '0';
        doc.colorStyles = {}; doc.masks = []; doc.fixedBackground = '0'; doc.tail = r.slice(p); doc.ver = ver;
        return doc;
    }
    /* view settings, saved or not, then the style overlay of colours */
    doc.saveView = num() === 1;
    if (doc.saveView) { doc.readOnly = next(); doc.view = next(); }
    doc.embeddedTables = [];
    var embeddedCount = num();
    if (!Number.isSafeInteger(embeddedCount) || embeddedCount < 0 || embeddedCount > r.length - p) throw new Error('MXL: число встроенных таблиц');
    for (k = 0; k < embeddedCount; k++) {
        var hasTable = next();
        if (hasTable === '1') doc.embeddedTables.push({ id: k, value: next() });
        else if (hasTable !== '0') throw new Error('MXL: неизвестная запись встроенной таблицы');
    }
    doc.viewName = next();
    if (!doc.saveView) { doc.readOnly = next(); doc.view = next(); }
    var ov = next(), colorStyles = {};
    for (k = 1; k + 1 < ov.length; k += 2) colorStyles[ov[k]] = ov[k + 1];
    doc.colorStyles = colorStyles;
    /* older sheets (versions 5 and 6) end before the masks or the background */
    doc.masks = p < r.length ? table() : [];
    /* a sheet stored by an older platform (version 6) ends before it */
    doc.fixedBackground = p < r.length ? next() : '0';
    if (p < r.length && num() === 1) doc.base = readDoc(next());
    doc.tail = r.slice(p);
    doc.ver = ver;
    return doc;
}

function spreadsheetSettings(record, opts) {
    var doc = readDoc(record), x = new W('mxl:'), notes = [];
    x.d = opts.depth;
    emitSheet(x, doc, opts, notes);
    return { lines: x.out, notes: notes };
}

function validSpreadsheetChartIds(value) {
    function id(n) { return Number.isSafeInteger(n) && n >= 0; }
    return Array.isArray(value) && (value.length === 4 || value.length === 5) && id(value[0]) && id(value[1]) &&
        value.slice(2, 4).every(function (items, index) {
            return Array.isArray(items) && items.length <= 100000 && items.every(id) &&
                id(value[index] + items.length);
        }) && value[2].length + value[3].length > 0 && (value.length === 4 ||
            validMaterializedChartSource(value[4], value[2].length, value[3].length));
}

// Older XML omits the sheet link. The snapshot keeps its position and rectangle.
function validMaterializedChartSource(source, series, points) {
    if (!Array.isArray(source) || source.length !== 6 || !source.slice(0, 5).every(function (n) {
        return Number.isSafeInteger(n) && n >= 0 && n < Number.MAX_SAFE_INTEGER;
    })) return false;
    var firstColumn = source[1], firstRow = source[2], lastColumn = source[3], lastRow = source[4];
    return series > 0 && points > 0 && series * points <= 1000000 &&
        lastRow - firstRow === series && lastColumn - firstColumn === points &&
        typeof source[5] === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(source[5]);
}

var DEFAULT_SPREADSHEET_VIEW = ['3', '0', '0', '100', '1', '1', '0', '1', '1', '0', '0', '0', '0',
    '0', '0', '0', '0', '0', '0', '0', '0', '', '0', '0', '0', '0', '0', '0', '0'];

function detachedViewFlags(view) {
    if (view?.[0] !== '3') return;
    var drawingsAt = 24 + N(view[23]);
    var at = drawingsAt + 1 + N(view[drawingsAt]);
    var flags = view.slice(at, at + 3);
    if (flags.length !== 3 || flags.some(function (flag) { return flag !== '0' && flag !== '1'; })) return;
    // XML carries the coordinates, but does not distinguish a point set to (0, 0) from an unset point.
    var coordinates = [17, 13, 15];
    if (flags.some(function (flag, index) {
        var coordinate = coordinates[index];
        return N(flag) !== Number(N(view[coordinate]) > 0 || N(view[coordinate + 1]) > 0);
    })) return flags.map(N);
}

function emitSheet(x, doc, opts, notes, captureChartIds) {
    var names = opts.names || {};
    /* for the strict unpack: a code the tables here do not name is a note, not a guess */
    function unknown(what, code) { if (opts.strict) notes.push('MXL: неизвестное значение ' + what + ' ' + code); }
    var legacy = opts.compatibility > 0 && opts.compatibility < 80300;
    var legacyLayout = opts.compatibility > 0 && opts.compatibility <= 80310;
    var legacyRows = opts.compatibility > 0 && opts.compatibility < 80314;
    /* renumbering by first use */
    var fmtMap = Object.create(null), fmtList = [];
    function fmt(i, kind) {
        i = N(i);
        if (!i) return 0;
        /* a drawing without settings of its own shares the empty format of the cells */
        if (kind && doc.formats[i - 1] && doc.formats[i - 1][0] === '0') kind = '';
        var key = i + ':' + (kind || '');
        if (!(key in fmtMap)) { fmtMap[key] = fmtList.length + 1; fmtList.push({ rec: doc.formats[i - 1], kind: kind, bin: i }); }
        return fmtMap[key];
    }
    /* languages */
    var L = doc.lang;
    var k, defaultLanguage = S(L[0]) === '#' && !S(L[1]) && (N(L[3]) === 0 || N(L[3]) === 1 && S(L[4]) === '#');
    // A file read as a standalone document omits its single implicit language.
    var showDefaultLanguage = !x.prefix && !opts.pivotAppearance &&
        (opts.standaloneDocument ? N(L[3]) === 0 : L[2] !== '0');
    if (!defaultLanguage || showDefaultLanguage) {
        x.open('languageSettings');
        x.leaf('currentLanguage', S(L[0]));
        x.leaf('defaultLanguage', S(L[1]));
        for (k = 0; k < N(L[3]); k++) {
            x.open('languageInfo').leaf('id', S(L[4 + 3 * k])).leaf('code', S(L[5 + 3 * k])).leaf('description', S(L[6 + 3 * k])).close('languageInfo');
        }
        x.close('languageSettings');
    }
    /* column sets */
    function columns(c) {
        x.open('columns');
        if (c[2] !== ZERO) x.leaf('id', lowId(c[2]));
        if (N(c[1])) x.leaf('formatIndex', fmt(c[1]));
        x.leaf('size', c[0]);
        for (var j = 0; j < N(c[3]); j++) {
            x.open('columnsItem').leaf('index', c[4 + 2 * j]).open('column').leaf('formatIndex', fmt(c[5 + 2 * j])).close('column').close('columnsItem');
        }
        x.close('columns');
    }
    columns(doc.columns);
    doc.extraColumns.forEach(columns);
    /* rows */
    /* A run of equal rows without cells is one item index..indexTo.
     * Before compatibility mode 8.3.14, a gap without a column assignment
     * can only extend a run started by a stored row. */
    var byIndex = Object.create(null), lastRow = -1;
    doc.rows.forEach(function (row) { byIndex[row.index] = row; if (row.index > lastRow) lastRow = row.index; });
    function emptyKey(i) {
        var row = byIndex[i];
        if (row && row.cells.length) return null;
        return (row ? row.format : 0) + '|' + (doc.rowColumns[i] != null ? doc.rowColumns[i] : '');
    }
    Object.keys(doc.rowColumns).forEach(function (r2) { if (N(r2) > lastRow) lastRow = N(r2); });
    if (opts.maxRowIndex != null && lastRow > opts.maxRowIndex) throw new Error('MXL: превышен предел номера строки');
    if (lastRow < 0 && !legacyRows) lastRow = 0;
    var previousEmptyRowFormatted = false;
    for (var ri = 0; ri <= lastRow; ri++) {
        var row = byIndex[ri];
        if (legacyRows && !row && doc.rowColumns[ri] == null) continue;
        if (row && !row.cells.length) previousEmptyRowFormatted = !!row.format;
        var key = emptyKey(ri), to = ri;
        // In legacy XML a formatted empty row prevents subsequent column assignments
        // from starting a range until another stored empty row supplies its format.
        if (key !== null && (!legacyRows || row || !previousEmptyRowFormatted)) {
            while (to < lastRow && emptyKey(to + 1) === key) to++;
        }
        rowXml(row || { index: ri, format: 0, cells: [] }, to);
        ri = to;
    }
    function rowXml(row, to) {
        x.open('rowsItem').leaf('index', row.index);
        if (to !== row.index) x.leaf('indexTo', to);
        x.open('row');
        var set = doc.rowColumns[row.index];
        if (set != null) x.leaf('columnsID', lowId(doc.extraColumns[set][2]));
        if (row.format) x.leaf('formatIndex', fmt(row.format));
        // A cell before the first column is not in the platform's export, nor is its format (УК: ПФ_MXL_ПД4сбНалог, НДПИ).
        var cells = row.cells.filter(function (c) { return N(c.col) >= 0; });
        if (!cells.length) x.leaf('empty', 'true');
        var col = 0;
        cells.forEach(function (c) {
            x.open('c');
            if (N(c.col) !== col) x.leaf('i', c.col);
            col = N(c.col) + 1;
            x.open('c');
            cell(c.cell);
            x.close('c');
            x.close('c');
        });
        x.close('row').close('rowsItem');
    }
    function localized(tag, v) {
        /* a language with an empty text is left out of a cell's text: {1, {"ru", ""}} is <tl/> (ЗУП 8.5: ОбменСБанками) */
        var items = [];
        for (var j = 0; j < N(v[1]); j++) if (tag !== 'tl' || S(v[2 + j][1]) !== '') items.push(v[2 + j]);
        if (!items.length && N(v[1])) { x.leaf(tag, ''); return; }
        x.open(tag);
        items.forEach(function (it) { x.open('v8:item').leaf('v8:lang', S(it[0])).leaf('v8:content', S(it[1])).close('v8:item'); });
        x.close(tag);
    }
    function value(tag, v) {
        var t = S(v[0]);
        if (t === 'S') x.leaf(tag, S(v[1]), ' xsi:type="xs:string"');
        else if (t === 'N') x.leaf(tag, v[1], ' xsi:type="xs:decimal"');
        else if (t === 'B') x.leaf(tag, v[1] === '1' ? 'true' : 'false', ' xsi:type="xs:boolean"');
        else if (t === 'D') { var d = String(v[1]); x.leaf(tag, d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6, 8) + 'T' + d.slice(8, 10) + ':' + d.slice(10, 12) + ':' + d.slice(12, 14), ' xsi:type="xs:dateTime"'); }
        else if (t === 'U') x.leaf(tag, '', ' xsi:nil="true"');
        else if (t === 'L') x.leaf(tag, '', ' xsi:type="v8:Null"');
        else if (t === '#' && v[1] === MAP && Array.isArray(v[2])) {
            x.open(tag, ' xsi:type="v8:Map"');
            spreadsheetMapPairs(v[2].slice(1), notes).forEach(function (pair) {
                x.open('v8:pair');
                value('v8:Key', pair[0]);
                value('v8:Value', pair[1]);
                x.close('v8:pair');
            });
            x.close(tag);
        }
        else if (t === '#' && v[1] === VALUE_LIST && valueList(tag, v[2])) return;
        else if (t === '#' && (v[1] === STRUCTURE || v[1] === ARRAY) && Array.isArray(v[2])) {
            var structure = v[1] === STRUCTURE, entries = v[2];
            x.open(tag, ' xsi:type="v8:' + (structure ? 'Structure' : 'Array') + '"');
            entries.slice(1).forEach(function (entry) {
                if (structure) {
                    x.open('v8:Property', ' name="' + escAttr(S(entry[0][1])) + '"');
                    value('v8:Value', entry[1]);
                    x.close('v8:Property');
                } else value('v8:Value', entry);
            });
            x.close(tag);
        }
        else { notes.push('значение ' + t); x.leaf(tag, '', ' xsi:nil="true"'); }
    }
    function valueList(tag, list) {
        if (!Array.isArray(list) || list[0] !== '6' || list[1] !== VALUE_LIST_ITEM ||
            !Array.isArray(list[4]) || !Array.isArray(list[5])) return false;
        var entries = list[4].slice(1);
        if (entries.some(function (row) { return row[0] !== VALUE_LIST_ITEM || !Array.isArray(row[1]); })) return false;
        x.open(tag, ' xsi:type="v8:ValueListType"');
        typeXml('v8:valueType', list[5]);
        x.leaf('v8:lastId', list[7], ' xsi:type="xs:decimal"');
        entries.forEach(function (row) {
            var item = row[1];
            if (item[1] !== '0' || !Array.isArray(item[3]) || item[3][1] !== '0') notes.push('пометка или картинка элемента списка значений');
            x.open('v8:item');
            value('v8:value', item[2]);
            x.leaf('v8:presentation', S(item[0]));
            x.leaf('v8:id', item[4], ' xsi:type="xs:decimal"');
            x.close('v8:item');
        });
        x.close(tag);
        return true;
    }
    /* the fill type a binary format sets (0 text, 1 parameter, 2 template), undefined when it leaves it */
    function fillOf(i) {
        i = N(i);
        var a = i && doc.formats[i - 1];
        if (!a) return undefined;
        var at = bitsOf(a[0]).indexOf(BITS.indexOf('fillType'));
        return at < 0 ? undefined : N(a[1 + at]);
    }
    function cell(a) {
        x.leaf('f', fmt(a[1]));
        var o = cellParts(a), control = o.control, v = o.v, d = o.d, dp = o.dp, pp = o.pp, text = o.text, note = o.note, tfl = o.tfl;
        if (text) {
            /* The platform writes a parameter only when the cell's own format selects it. */
            /* up to the mode of 8.3.14 an infobase stores an empty formatted text as a plain one */
            if (tfl && !(opts.compatibility > 0 && opts.compatibility <= 80314 && !N((o.tflText || text)[1]))) localized('tfl', o.tflText || text);
            else if (fillOf(a[1]) === 1) {
                var parameter = text.slice(2, 2 + N(text[1])).find(function (item) { return S(item[0]) === ''; });
                x.leaf('parameter', parameter ? S(parameter[1]) : '');
            } else localized('tl', text);
        }
        if (v) value('v', v);
        if (S(dp)) x.leaf('detailParameter', S(dp));
        if (S(pp)) x.leaf('pictureParameter', S(pp));
        if (d && d[1] !== DETAIL_ROW) value('d', d);
        if (note && N(note[0][1])) drawing(note[1], 'note', note[0]);
        if (control) x.raw('<' + x.tag('control') + ' xsi:type="xs:base64Binary">' + wrap64(control.b64 || '') + '</' + x.tag('control') + '>');
        if (d && d[1] === DETAIL_ROW) x.leaf('r', d[2][0]);
    }
    function chartSourceRange(description, series, points) {
        var match = /^R(\d+)C(\d+):R(\d+)C(\d+)$/.exec(description);
        if (!match || series * points > 1000000) return null;
        var firstRow = +match[1], firstColumn = +match[2], lastRow = +match[3], lastColumn = +match[4];
        if (![firstRow, firstColumn, lastRow, lastColumn].every(Number.isSafeInteger) || firstRow < 1 || firstColumn < 1 ||
            lastRow - firstRow !== series || lastColumn - firstColumn !== points) return null;
        var data = [];
        /* The first column and row are the chart's series and point captions. */
        for (var r = firstRow; r < lastRow; r++) {
            var cells = Object.create(null);
            if (byIndex[r]) byIndex[r].cells.forEach(function (c) { cells[c.col] = c.cell; });
            for (var c = firstColumn; c < lastColumn; c++) {
                var fields = cells[c] ? cellParts(cells[c]) : {}, text = fields.text, value = '';
                // The range contributes cell text. Typed values stay in the source cells.
                if (fields.tfl || fields.control) return null;
                if (text && +text[1]) {
                    var entries = text.slice(2);
                    var entry = entries.find(function (it) { return S(it[0]) === S(L[0]); }) ||
                        entries.find(function (it) { return S(it[0]) === S(L[1]); });
                    if (!entry && entries.length === 1) entry = entries[0];
                    if (!entry) return null;
                    value = S(entry[1]);
                }
                data.push({ value: [{ s: 'S' }, { s: value }], info: [{ s: 'U' }] });
            }
        }
        return data;
    }
    var linkedDrawings = new Map(doc.sources);
    var sourcePositions = new Map(), materializedSources = new Set();
    if ((opts.materializeSpreadsheetCharts || captureChartIds) && !opts.nativeSpreadsheetCharts) doc.sources.forEach(function (source, index) {
        sourcePositions.set(source[0], sourcePositions.has(source[0]) ? -1 : index);
    });
    function drawing(a, tag, noteText, zOrder) {
        var isGantt = N(a[1]) === 10 && a[11] === 'e5fdc112-5c84-4a16-9728-72b85692b6e2';
        var isDendrogram = N(a[1]) === 10 && a[11] === '984981b1-622d-4ebc-94f7-885f0cdfb59a';
        var type = isGantt ? 'GanttChart' : isDendrogram ? 'Dendrogram' : DRAWING_TYPES[a[1]] || ('Unknown' + a[1]);
        if (/^Unknown/.test(type)) unknown('drawingType', a[1]);
        if (N(a[1]) === 5 && !PICTURE_SIZE[N(a[12])]) unknown('pictureSize', a[12]);
        var legacyNote = legacyLayout && tag === 'note';
        if (legacyNote && type === 'Comment') type = 'Text';
        x.open(tag || 'drawing');
        x.leaf('drawingType', type);
        x.leaf('id', a[10]);
        x.leaf('formatIndex', fmt(a[0][1], 'drawing'));
        var o = cellParts(a[0]);
        if (noteText) localized('text', noteText);
        else if (o.text) {
            if (N(a[1]) !== 10 && N(o.text[1]) === 1 && S(o.text[2][0]) === '' && !o.tfl) x.leaf('parameter', S(o.text[2][1]));
            else localized(o.tfl ? 'tfl' : 'text', o.text);
        }
        if (o.v) value('value', o.v);
        if (S(o.dp)) x.leaf('detailParameter', S(o.dp));
        if (o.d && o.d[1] !== DETAIL_ROW) value('detailValue', o.d);
        x.leaf('beginRow', a[3]).leaf('beginRowOffset', a[5]).leaf('endRow', a[7]).leaf('endRowOffset', a[9]);
        x.leaf('beginColumn', a[2]).leaf('beginColumnOffset', a[4]).leaf('endColumn', a[6]).leaf('endColumnOffset', a[8]);
        var last = a[a.length - 1];
        x.leaf('autoSize', bool(last));
        x.leaf('pictureSize', N(a[1]) === 5 ? PICTURE_SIZE[N(a[12])] : 'Stretch');
        if (legacyLayout || tag === 'drawing') x.leaf('zOrder', legacyRows ? 0 : zOrder);   // ibcmd 8.5.4, modes 8.3.8 to 8.3.15
        if (N(a[1]) === 5) x.leaf('pictureIndex', a[11]);
        if (type === 'Group') nestedDrawings(a).forEach(function (child) { drawing(child, 'nestedDrawing'); });
        /* A Gantt drawing wraps its chart and time scale in a separate record. */
        if (N(a[1]) === 10 && Array.isArray(a[12])) {
            var FX = root.V8FormExport || (typeof require === 'function' ? (function () { try { return require('./v8-form-export.js'); } catch (e) { return null; } })() : null);
            var cw = FX && FX._ && FX._.Writer ? new FX._.Writer() : null;
            var gantt = isGantt ? a[12][0] : null, dendrogram = isDendrogram ? a[12][0] : null;
            var wrapped = gantt || dendrogram;
            var chart = wrapped && Array.isArray(wrapped[1]) ? wrapped[1][2] : a[12][1];
            var area = linkedDrawings.get(a[10]);
            var rectangle = area && area[0] === '3' && area.slice(1, 5).every(function (coordinate) {
                return /^\d+$/.test(coordinate) && Number.isSafeInteger(+coordinate + 1);
            });
            var materializedSource = !wrapped && rectangle && area.length === 6 && sourcePositions.get(a[10]) >= 0 &&
                [sourcePositions.get(a[10])].concat(area.slice(1, 5).map(Number), area[5]);
            if (materializedSource && !validMaterializedChartSource(materializedSource, area[4] - area[2], area[3] - area[1])) {
                materializedSource = false;
            }
            if (cw) cw.d = x.d;
            if (cw && FX._.chartSettingsXml(chart, cw, gantt, {
                tag: x.tag('object'), prefix: 'd' + (x.d + 1) + 'p1', sourceRange: chartSourceRange, dendrogram: dendrogram,
                compatibility: opts.compatibility,
                format: opts.format,
                version: opts.version,
                spreadsheetCompatibility: opts.compatibility,
                linkedSpreadsheetSource: linkedDrawings.has(a[10]),
                nativeSpreadsheetChart: opts.nativeSpreadsheetCharts && !wrapped,
                platformLanguage: !wrapped && opts.platformLanguage,
                spreadsheetCurrentLanguage: S(doc.lang[0]),
                materializeLinkedSpreadsheetChart: !!materializedSource,
                nativeSpreadsheetRange: rectangle ?
                    'R' + (+area[2] + 1) + 'C' + (+area[1] + 1) + ':R' + (+area[4] + 1) + 'C' + (+area[3] + 1) : null,
                nativeSpreadsheetSeries: rectangle ? area[4] - area[2] : 0,
                nativeSpreadsheetPoints: rectangle ? area[3] - area[1] : 0,
                onUnsupportedChartSource: function () { notes.push('неподдерживаемая привязка диаграммы ' + a[10]); },
                onUnsupportedChartLabels: function () { notes.push('неподдерживаемый пересчёт подписей диаграммы ' + a[10]); },
                onUnsupportedChartDefaults: function () { notes.push('неподдерживаемый пересчёт настроек диаграммы ' + a[10]); },
                onChartIds: (captureChartIds || materializedSource) && function (identity, materialized) {
                    if (materialized) {
                        materializedSources.add(a[10]);
                        identity = identity.concat([materializedSource]);
                    }
                    if (captureChartIds) captureChartIds(a[10], identity);
                },
                defaultLanguage: S(doc.lang[1]),
                names: function (id) { return names[id]; }
            })) cw.lines.forEach(function (l) { x.out.push(l); });
            else notes.push('диаграмма в табличном документе не записана');
        }
        x.close(tag || 'drawing');
    }
    /* a repeated id is replaced by the next free one */
    var drawingIds = new Set(), nextDrawingId = doc.maxDrawingId;
    doc.drawings.forEach(function (a, index) {
        if (drawingIds.has(a[10])) { a = a.slice(); a[10] = String(nextDrawingId++); }
        drawingIds.add(a[10]);
        drawing(a, 'drawing', null, index + 1);
    });
    if (legacy) pictures();
    /* the default format: a new one goes before the formats of the headers and footers (8.2: УТ 10.3, 8 sheets) */
    var def = doc.defaultFormat, defFound = 0;
    if (def) {
        var dkey = JSON.stringify(def), bin;
        /* of equal formats Designer names the one stored last (ЗаявкаНаОтгрузку: 34, 83, 93 → 83, the sheet's format 380 of 386) */
        for (k = 0, bin = 0; k < fmtList.length; k++) if (!fmtList[k].kind && fmtList[k].bin > bin && JSON.stringify(fmtList[k].rec) === dkey) { defFound = k + 1; bin = fmtList[k].bin; }
        if (!defFound && N(def[0])) { fmtList.push({ rec: def }); defFound = fmtList.length; }
    }
    ['leftHeader', 'centerHeader', 'rightHeader', 'leftFooter', 'centerFooter', 'rightFooter'].forEach(function (h) {
        var c = doc.headers[h];
        if (!c || (c[0] === '0' && c[1] === '0')) return;
        x.open(h);
        cell(c);
        x.close(h);
    });
    if (doc.fixedBackground === '1') x.leaf('fixedBackground', 'true');
    if (N(doc.templateMode)) x.leaf('templateMode', 'true');
    if (doc.stepDirection !== '2' && doc.stepDirection !== '1' && doc.stepDirection !== '3') unknown('stepDirection', doc.stepDirection);
    if (doc.stepDirection !== '2') x.leaf('stepDirection', ({ 1: 'ByRows', 3: 'WithoutMove' })[doc.stepDirection] || doc.stepDirection);
    if (defFound) x.leaf('defaultFormatIndex', defFound);
    if (doc.height) x.leaf('height', doc.height);
    /* Consecutive groups with the same bounds, level and title keep the first record's expansion state. */
    var verticalGroups = doc.vg.filter(function (group, index) {
        if (!index) return true;
        var a = group.rec, b = doc.vg[index - 1].rec;
        return a[0] !== b[0] || a[1] !== b[1] || a[2] !== b[2] || a[5] !== b[5] || JSON.stringify(a[3]) !== JSON.stringify(b[3]);
    });
    if (verticalGroups.length) x.leaf('vgLevels', 1 + Math.max.apply(null, verticalGroups.map(function (g) { return N(g.rec[2]); })));
    x.leaf('vgRows', doc.height);
    doc.verticalBreaks.forEach(function (b) { x.open('verticalPageBreak').leaf('position', b).close('verticalPageBreak'); });
    doc.horizontalBreaks.forEach(function (b) { x.open('horizontalPageBreak').leaf('position', b).close('horizontalPageBreak'); });
    /* Group records store nesting levels, while the export lists groups in preorder. */
    function groupXml(tag, g) {
        var a = g.rec;
        x.open(tag);
        if (tag === 'hg' && doc.extraColumns[g.set]) x.leaf('columnsID', lowId(doc.extraColumns[g.set][2]));
        x.leaf('b', a[0]);
        if (a[1] !== a[0]) x.leaf('e', a[1]);
        if (N(a[3][1])) localized('t', a[3]);
        if (a[4] === '1') x.leaf('o', 'false');
        if (a[5] !== undefined && !['Auto', 'Begin', 'End'][N(a[5])]) unknown('g', a[5]);
        if (N(a[5])) x.leaf('g', ['Auto', 'Begin', 'End'][N(a[5])]);
        x.close(tag);
    }
    verticalGroups.forEach(function (g) { groupXml('vg', g); });
    doc.hg.forEach(function (g) { groupXml('hg', g); });
    /* merges */
    function mergeXml(tag, m) {
        x.open(tag).leaf('r', m[1]).leaf('c', m[0]);
        /* the span is the ends' difference even for a whole column or row: -1 to 0 is 1 (ЗУП 8.5: 10 templates of РСВ) */
        var h = N(m[3]) - N(m[1]), w = N(m[2]) - N(m[0]);
        if (h) x.leaf('h', h);
        if (w) x.leaf('w', w);
        if (m[5] && m[5] !== ZERO) x.leaf('columnsID', lowId(m[5]));
        x.close(tag);
    }
    function list(v) { return v.slice(1); }
    /* Merges sharing an origin contribute their farthest column and row independently. */
    var merged = new Map();
    list(doc.merges).forEach(function (m) {
        if (!/^[012]$/.test(m[4])) unknown('merge', m[4]);
        if (m[4] !== '0') return;
        var key = JSON.stringify([m[0], m[1], m[5] || ZERO]), bounds = merged.get(key);
        if (!bounds) merged.set(key, m.slice());
        else {
            if (N(m[2]) > N(bounds[2])) bounds[2] = m[2];
            if (N(m[3]) > N(bounds[3])) bounds[3] = m[3];
        }
    });
    Array.from(merged.values()).sort(function (a, b) {
        return N(a[1]) - N(b[1]) || N(a[0]) - N(b[0]);
    }).forEach(function (m) {
        mergeXml('merge', m);
    });
    list(doc.columnMerges).forEach(function (m) { mergeXml('merge', m); });
    list(doc.rowMerges).forEach(function (m) { mergeXml('merge', m); });
    /* unmerged cells the same way: by row, then column, each once (8.2: ТребованиеНакладная, РаспределениеНДСКосвенныхРасходов) */
    [['2', 'verticalUnmerge'], ['1', 'horizontalUnmerge']].forEach(function (u) {
        // one a cell: of two that start in a cell the platform keeps the last (Министерство: ПФ_MXL_Резолюция)
        var last = new Map();
        list(doc.merges).forEach(function (m) { if (m[4] === u[0]) last.set(m[0] + ',' + m[1], m); });
        Array.from(last.values()).map(function (m, i) { return [m, i]; }).sort(function (p, q) {
            return N(p[0][1]) - N(q[0][1]) || N(p[0][0]) - N(q[0][0]) || p[1] - q[1];
        }).forEach(function (p) { mergeXml(u[1], p[0]); });
    });
    /* names */
    var nm = doc.names;
    for (k = 0; k < N(nm[0]); k++) {
        var name = S(nm[1 + 2 * k]), rec = nm[2 + 2 * k];
        if (N(rec[0]) === 1) {
            var embedded = rec[2] === '1' && rec[3] !== undefined;
            x.open('namedItem', ' xsi:type="' + x.tag(embedded ? 'NamedItemEmbeddedTable' : 'NamedItemCells') + '"').leaf('name', name);
            area('area', rec[1]);
            if (embedded) x.leaf('embeddedTableID', rec[3]);
            x.close('namedItem');
        } else {
            x.open('namedItem', ' xsi:type="' + x.tag('NamedItemDrawing') + '"').leaf('name', name).leaf('drawingID', rec[1]).close('namedItem');
        }
    }
    /* print settings: written unless they are the six default margins */
    var props = doc.properties[0] || [0, 0], pmap = {}, pcount = N(props[1]);
    for (k = 0; k < pcount; k++) pmap[props[2 + 2 * k]] = props[3 + 2 * k];
    var isDefault = pcount === 6 && [6, 7, 8, 9, 10, 11].every(function (key) { return pmap[key] && S(pmap[key][1]) === '1000'; });
    if (pcount && !isDefault) {
        x.open('printSettings');
        Object.keys(pmap).forEach(function (key) { if (!PRINT_ORDER.some(function (pk) { return String(pk[1]) === key; })) unknown('printSettings', key); });
        PRINT_ORDER.forEach(function (pk) {
            var v = pmap[pk[1]];
            if (!v || (pk[2] === 'N' || pk[2] === 'S') && S(v[0]) !== pk[2]) return;
            /* a pair without a value says nothing (the platform refuses the word undefined there) */
            if (v[1] === undefined) return;
            /* the first page number 1 is the default the export does not write (БП2, Бух3: КнигаПокупок, 14 templates; none written in the exports) */
            if (pk[0] === 'firstPageNumber' && String(v[1]) === '1') return;
            var t = S(v[0]), val = t === 'S' ? S(v[1]) : String(v[1]);
            if (pk[2] === 'bool') val = val === '1' ? 'true' : 'false';
            else if (pk[2] && typeof pk[2] === 'object') { if (pk[2][val] == null) unknown(pk[0], val); val = pk[2][val] != null ? pk[2][val] : val; }
            x.leaf(pk[0], val);
        });
        x.close('printSettings');
    }
    var pa = doc.printArea;
    if (pa && (pa[0] !== '0' || [1, 2, 3, 4].some(function (j) { return pa[j] !== '-1'; }))) area('printArea', pa);
    /* the rows and columns repeated on each page: begin and end, 0 and 0 none (ДО 8.5: seven templates' rows); the columns as
     * template-export.js writes them back, with their columns' id */
    var rp = (doc.repeat || []).map(N);
    if (rp[0] || rp[1]) x.open('repeatRows').leaf('type', 'Rows').leaf('beginRow', rp[0]).leaf('endRow', rp[1]).leaf('beginColumn', 0).leaf('endColumn', 0).close('repeatRows');
    if (rp[2] || rp[3]) {
        x.open('repeatColumns').leaf('type', 'Columns').leaf('beginRow', 0).leaf('endRow', 0).leaf('beginColumn', rp[2]).leaf('endColumn', rp[3]);
        if (doc.repeatColumnsID && doc.repeatColumnsID !== ZERO) x.leaf('columnsID', lowId(doc.repeatColumnsID));
        x.close('repeatColumns');
    }
    doc.sources.forEach(function (source) {
        if (materializedSources.has(source[0])) return;
        x.open('drawingDataSource').leaf('drawingID', source[0]);
        area('area', source[1]);
        x.close('drawingDataSource');
    });
    /* the colours of the groups and headers: indexes into the colours; the form's background and text colours are not chosen ones
     * and go unwritten (ERP 8.5: explicit #FFFAD9 written, OFR: the style's own colours not) */
    ['groupsBackColor', 'groupsColor', 'headersBackColor', 'headersColor'].forEach(function (tag, j) {
        var gi = doc.groupColors && doc.groupColors[j];
        if (gi == null) return;
        var c = color(gi);
        if (!c || c === (j % 2 === 0 ? 'style:FormBackColor' : 'style:FormTextColor')) return;
        if (typeof c === 'object') x.leaf(tag, 'd2p1:' + c.name, ' xmlns:d2p1="' + c.ns + '"'); else if (c) x.leaf(tag, c);
    });
    /* saved view settings {3, column, row, scale, flags…, fixations…, language, comments, selections, drawings, …} */
    if (doc.saveView) x.leaf('saveViewSettings', 'true');
    var vw = doc.view;
    var hasView = vw?.[0] === '3' ? vw.some(function (value, index) {
        return S(value) !== DEFAULT_SPREADSHEET_VIEW[index];
    }) : doc.saveView;
    if (hasView && Array.isArray(vw)) {
        x.open('viewSettings').leaf('currentColumn', vw[1]).leaf('currentRow', vw[2]).leaf('scale', vw[3]);
        ['showGrid', 'showHeaders', 'showNames', 'showGroups', 'showGroupsText', 'showPageBreaks', 'blackAndWhite'].forEach(function (nm2, j) { x.leaf(nm2, bool(vw[4 + j])); });
        if (N(vw[11])) x.leaf('fixedColumn', vw[11]);
        if (N(vw[12])) x.leaf('fixedRow', vw[12]);
        ['fixationPointColumn', 'fixationPointRow', 'topFixationPointColumn', 'topFixationPointRow', 'screenBeginPointColumn', 'screenBeginPointRow'].forEach(function (nm2, j) { x.leaf(nm2, vw[13 + j]); });
        x.leaf('showNamedRowsAndColumns', bool(vw[19])).leaf('showNamedRowsAndColumnsText', bool(vw[20])).leaf('currentLanguage', S(vw[21])).leaf('showComments', bool(vw[22]));
        for (var si = 0; si < N(vw[23]); si++) area('selection', vw[24 + si]);
        x.close('viewSettings');
    }
    (doc.embeddedTables || []).forEach(function (entry) { emitPivotTable(x, entry, opts, notes); });
    function area(tag, a) {
        if (!AREA[N(a[0])]) unknown(tag, a[0]);
        x.open(tag).leaf('type', AREA[N(a[0])]).leaf('beginRow', a[2]).leaf('endRow', a[4]).leaf('beginColumn', a[1]).leaf('endColumn', a[3]);
        if (a[5] && a[5] !== ZERO) x.leaf('columnsID', lowId(a[5]));
        x.close(tag);
    }
    /* formats, then the lines and fonts they use */
    var lineMap = Object.create(null), lineList = [], fontMap = Object.create(null), fontList = [];
    function lineRef(i) { i = N(i); if (!(i in lineMap)) { lineMap[i] = lineList.length; lineList.push(doc.lines[i]); } return lineMap[i]; }
    function fontRef(i) { i = N(i); if (!(i in fontMap)) { fontMap[i] = fontList.length; fontList.push(doc.fonts[i]); } return fontMap[i]; }
    function color(i) {
        var c = doc.colorStyles[N(i)] || doc.colors[N(i)];
        if (!c) return '';
        var kind = N(c[1]), v = c[2];
        if (kind === 0) { var bgr = N(v[0]); return '#' + [bgr & 255, (bgr >> 8) & 255, (bgr >> 16) & 255].map(function (b) { return ('0' + b.toString(16).toUpperCase()).slice(-2); }).join(''); }
        if (kind === 1) {
            var systemColor = N(v[0]) === 27 ? 'GradientActiveCaption' : WIN[N(v[0])];
            if (!systemColor) throw new Error('MXL: неизвестный системный цвет ' + v[0]);
            return { ns: 'http://v8.1c.ru/8.1/data/ui/colors/windows', name: systemColor };
        }
        if (kind === 2) { if (!WEB[N(v[0]) - 1]) unknown('web', v[0]); return { ns: 'http://v8.1c.ru/8.1/data/ui/colors/web', name: WEB[N(v[0]) - 1] }; }
        if (kind === 3) {
            /* a style item the configuration does not name (removed): the platform writes "0:" and its id, XDTO takes no other */
            if (v.length === 1 && !STYLE_COLORS[v[0]]) unknown('style', v[0]);
            if (v.length > 1) return names[v[1]] ? 'style:' + String(names[v[1]]).replace(/^StyleItem./, '') : '0:' + v[1];
            return 'style:' + (STYLE_COLORS[v[0]] || v[0]);
        }
        if (kind === 4) {
            if (opts.format === '83') return 'auto';
            // 8.5 spreadsheets read the legacy palette number and the explicit automatic marker as Auto.
            if (opts.format === '85' && v.length === 1 && (c[0] === '3' || c[0] === '4' && c[3] === '4')) return 'auto';
            return colorText(c, function (id) { return names[id]; }) || 'auto';
        }
        unknown('color', c[1]);
        return '';
    }
    var fx = [];
    fmtList.forEach(function (f) {
        var a = f.rec || [], bits = bitsOf(a[0]), vals = {};
        bits.forEach(function (b, j) { vals[BITS[b] || ('bit' + b)] = a[1 + j]; });
        var props = [];
        if (opts.strict && (a.length !== bits.length + 1 && f.rec || bits.some(function (b) { return !BITS[b]; }))) unknown('format', a[0] + '/' + a.length);
        function put(name, v, attrs) { props.push([name, v, attrs]); }
        if (f.kind === 'drawing' && vals.leftBorder != null) { put('drawingBorder', lineRef(vals.leftBorder)); delete vals.leftBorder; }
        /* a drawing keeps its sides as a mask in the right border slot */
        if (f.kind === 'drawing' && vals.rightBorder != null) {
            ['Left', 'Top', 'Right', 'Bottom'].forEach(function (side, j) { put('drawingHave' + side + 'Border', Math.floor(N(vals.rightBorder) / Math.pow(2, j)) % 2 ? 'true' : 'false'); });
            delete vals.rightBorder;
        }
        /* and whether it is printed in the bottom one */
        if (f.kind === 'drawing' && vals.bottomBorder != null) { put('print', vals.bottomBorder === '0' ? 'true' : 'false'); delete vals.bottomBorder; }
        /* its top slot is not a border either: the export writes none (AT: 249 of 249 drawing formats; конфигурация Б: ПФ_MXL_ЗаказНаПроизводство) */
        if (f.kind === 'drawing') delete vals.topBorder;
        if (vals.font != null) put('font', fontRef(vals.font));
        var sides = ['leftBorder', 'topBorder', 'rightBorder', 'bottomBorder'];
        if (sides.every(function (s) { return vals[s] != null && vals[s] === vals.leftBorder; })) put('border', lineRef(vals.leftBorder));
        else sides.forEach(function (s) { if (vals[s] != null) put(s, lineRef(vals[s])); });
        Object.keys(vals).forEach(function (name) {
            if (name === 'font' || sides.indexOf(name) >= 0) return;
            var v = vals[name], code = v;
            if (/Color$/.test(name)) { var c = color(v); if (typeof c === 'object') put(name, 'd3p1:' + c.name, ' xmlns:d3p1="' + c.ns + '"'); else put(name, c); return; }
            if (name === 'horizontalAlignment' || name === 'picHorizontalAlignment') v = H_ALIGN[v] || v;
            else if (name === 'verticalAlignment' || name === 'picVerticalAlignment') v = V_ALIGN[v] || v;
            else if (name === 'textPlacement') v = PLACEMENT[v] || (N(v) === 255 ? 'Auto' : v); /* 255: not chosen, written as Auto (Бух3) */
            else if (name === 'fillType') v = FILL[v] || (N(v) === 4 || N(v) === 255 ? 'Text' : v);
            else if (name === 'protection') v = v === '0' ? 'true' : 'false';
            else if (['hidden', 'containsValue', 'hyperLink', 'bySelectedColumns', 'markNegatives', 'quickDrag', 'autoMarkIncomplete', 'markIncomplete', 'autoWidthCalculation'].indexOf(name) >= 0) v = bool(v);
            else if (name === 'detailsUse') v = ['Cell', 'Row', 'WithoutProcessing'][N(v)];
            else if (name === 'columnSizeChange') v = ['Normal', 'QuickChange'][N(v)] || v;
            else if (name === 'pictureSizeMode') v = PICTURE_SIZE[N(v)];
            else if (name === 'textPosition') v = ['Left', 'Right', 'Top', 'Bottom', 'OnTop', 'Auto'][N(v)] || v;
            /* 8.5.1: the names ibcmd 8.5.4 writes for each code */
            else if (name === 'showEditMode') v = ['Auto', 'AsInputField', 'Regular'][N(v)] || v;
            else if (name === 'highlightMode') v = ['Auto', 'Cell', 'Row', 'DontHighlight'][N(v)] || v;
            else if (name === 'pattern') v = N(v) === 0 ? 'Solid' : N(v) < 0 || N(v) === 255 ? 'WithoutPattern' : 'Pattern' + v;
            else if (name === 'format' || name === 'editFormat' || name === 'mask' || name === 'valueType' || name === 'controlType') { put(name, { table: name, index: N(v) }); return; }
            if (CODED.has(name) && (v === undefined || /^\d+$/.test(v))) unknown(name, code);
            put(name, v);
        });
        props.sort(function (p1, p2) { return FORMAT_ORDER.indexOf(p1[0]) - FORMAT_ORDER.indexOf(p2[0]); });
        fx.push(props);
    });
    lineList.forEach(function (l) {
        var drawingLine = l && l[6] === DRAWING_LINE;
        if (l && l[6] !== ZERO && !(drawingLine ? DRAWING_LINE_STYLES : LINE_STYLES)[N(l[3])]) unknown('line', l[3]);
        x.open('line', ' width="' + (l ? l[4] : 1) + '" gap="' + (l && l[7] === '1' ? 'true' : 'false') + '"');
        if (!l || l[6] !== ZERO) x.leaf('v8ui:style', (drawingLine ? DRAWING_LINE_STYLES : LINE_STYLES)[N(l && l[3])], ' xsi:type="v8ui:' + (drawingLine ? 'SpreadsheetDocumentDrawingLineType' : 'SpreadsheetDocumentCellLineType') + '"');
        x.close('line');
    });
    fontList.forEach(function (f) { x.raw('<' + x.tag('font') + fontAttrs(f, names, legacy, opts.compatibility) + '/>'); });
    fx.forEach(function (props) {
        x.open('format');
        props.forEach(function (pr) {
            var v = pr[1];
            if (v && v.table) {
                if (v.table === 'format' || v.table === 'editFormat' || v.table === 'mask') localized(pr[0], (v.table === 'mask' ? doc.masks : doc.numberFormats)[v.index] || [1, 0]);
                /* a control's type id in lower case (8.2 stores some in capitals: ИНВ18 of УТ 10.3) */
                else if (v.table === 'controlType') x.leaf(pr[0], String(doc.controls[v.index]).toLowerCase());
                else typeXml(pr[0], doc.types[v.index] || ['Pattern']);
                return;
            }
            x.leaf(pr[0], v, pr[2]);
        });
        x.close('format');
    });
    /* a type description {"Pattern", {"S",len,var}, {"N",d,f,sign}, {"D",fr}, {"B"}, {"#",id}} */
    function typeXml(tag, t) {
        x.open(tag);
        var q = {};
        for (var j = 1; j < t.length; j++) {
            var e = t[j], c = S(e[0]);
            if (c === 'S') { x.leaf('v8:Type', 'xs:string'); q.S = e; }
            else if (c === 'N') { x.leaf('v8:Type', 'xs:decimal'); q.N = e; }
            else if (c === 'D') { x.leaf('v8:Type', 'xs:dateTime'); q.D = e; }
            else if (c === 'B') x.leaf('v8:Type', 'xs:boolean');
            else if (c === 'L') x.leaf('v8:Type', 'v8:Null');
            else if (c === 'T') x.leaf('v8:Type', 'v8:Type');
            else if (c === '#') {
                /* a configuration type by its name when the unpacker knows it (opts.types: TypeId → 'CatalogRef.X') */
                var tn = (opts.types || {})[e[1]];
                /* a defined type has no name in a template: the platform writes its id and takes no other (УТ, Бух3) */
                if (tn && /^DefinedType\./.test(tn)) tn = null;
                /* a value list of the platform by its own name, as ibcmd writes it (Sbis: ПротоколПроверкиИниФайлов) */
                if (!tn && e[1] === VALUE_LIST) x.leaf('v8:Type', 'v8:ValueListType');
                /* any document's reference is a set of types (Альфа: ДинамикаОстатковАвтомобилей) */
                else if (tn || e[1] === '38bfd075-3e63-4aaa-a93e-94521380d579') { tn = tn || 'DocumentRef'; var px = 'd' + (x.d + 1) + 'p1'; x.leaf(/^Characteristic\.|^DocumentRef$/.test(tn) ? 'v8:TypeSet' : 'v8:Type', px + ':' + tn, ' xmlns:' + px + '="http://v8.1c.ru/8.1/data/enterprise/current-config"'); }
                else x.leaf('v8:TypeId', e[1]);
            }
            else notes.push('тип ' + c);
        }
        if (q.N) x.open('v8:NumberQualifiers').leaf('v8:Digits', q.N[1] || 0).leaf('v8:FractionDigits', q.N[2] || 0).leaf('v8:AllowedSign', q.N[3] === '1' ? 'Nonnegative' : 'Any').close('v8:NumberQualifiers');
        if (q.S) x.open('v8:StringQualifiers').leaf('v8:Length', q.S[1] || 0).leaf('v8:AllowedLength', q.S.length > 2 && q.S[2] === '0' ? 'Fixed' : 'Variable').close('v8:StringQualifiers');
        if (q.D) x.open('v8:DateQualifiers').leaf('v8:DateFractions', ({ D: 'Date', T: 'Time' })[S(q.D[1])] || 'DateTime').close('v8:DateQualifiers');
        x.close(tag);
    }
    if (!legacy) pictures();
    if (doc.readOnly === '1') x.leaf('readOnly', 'true');
    function pictures() {
        doc.pictures.forEach(function (pic, i) {
            if (!/^[0-3]$/.test(pic[1])) unknown('picture', pic[1]);
            x.open('picture').leaf('index', i);
            x.raw(pictureXml(x.tag('picture'), pic, names, opts.resolvePictureAttachment, opts.parentNames));
            x.close('picture');
        });
    }
    return verticalGroups;
}

function emitPivotTable(x, entry, opts, notes) {
    var value = entry.value, pivot = value && value[2] === PIVOT_TABLE.id && Array.isArray(value[3]) && value[3][0];
    var custom = pivot && pivot[24] === '0', end = custom ? 28 : 26;
    if (!Array.isArray(pivot) || pivot[0] !== '5' || pivot.length !== end + 3 ||
        !(custom ? pivot[25] === '1' && pivot[26] === PIVOT_TABLE.appearanceId && Array.isArray(pivot[27]) && Array.isArray(pivot[27][0])
            : pivot[24] === '1' && PIVOT_TABLE.appearances[pivot[25]]) ||
        !PIVOT_TABLE.showLines[pivot[end + 2]]) {
        notes.push('не поддерживается запись встроенной таблицы ' + entry.id);
        return;
    }
    var values = PIVOT_TABLE.fields.map(function (field, i) {
        var raw = pivot[i + 1], type = field[1];
        return type === 'boolean' ? bool(raw) : Array.isArray(type) ? type[raw] : raw;
    });
    if (values.some(function (value) { return value === undefined; })) {
        notes.push('не поддерживается свойство встроенной таблицы ' + entry.id);
        return;
    }
    x.open('embeddedTable').leaf('id', entry.id).open('table', ' xsi:type="' + x.tag('PivotTable') + '"');
    PIVOT_TABLE.fields.forEach(function (field, i) { x.leaf(field[0], values[i]); });
    x.leaf('standardAppearance', custom ? 'None' : PIVOT_TABLE.appearances[pivot[25]]);
    // The platform generates the appearance sheet for a standard style on export.
    if (custom) {
        x.open('notStandardAppearance', ' xsi:type="' + x.tag('SpreadsheetDocument') + '"');
        // A pivot appearance omits its implicit language, even if the nested sheet stores it explicitly.
        emitSheet(x, readDoc(pivot[27][0]), Object.assign({}, opts, { pivotAppearance: true }), notes);
        x.close('notStandardAppearance');
    }
    x.leaf('horizontalAdditionalSize', pivot[end]).leaf('verticalAdditionalSize', pivot[end + 1]);
    x.leaf('showLines', PIVOT_TABLE.showLines[pivot[end + 2]]);
    x.close('table').close('embeddedTable');
}

/* a picture {4, kind, ref, url, tx, ty, transparent, [data], 0, ""}: kind 1
 * a library picture by its id, 2 a url, 3 data */
/* platform pictures the form unpacker's table does not have */
var MORE_PICTURES = { 'f3c1376a-d2ee-46c4-9e44-aa2f7dae31c4': 'Chart' };
function pictureXml(tag, pic, names, resolvePictureAttachment, parentNames) {
    var kind = N(pic[1]), attrs = '';
    /* t goes first: <picture t="false" ref=…/> */
    if (N(pic[4]) === -1 && pic[6] === '0' && kind !== 0) attrs += ' t="false"';
    if (kind === 1) {
        /* a platform picture by the form unpacker's table, a common one by its name */
        var id = pic[2][pic[2].length - 1], FX = root.V8FormExport || (typeof require === 'function' ? require('./v8-form-export.js') : null);
        var pv = FX && FX.pictureValue ? FX.pictureValue(pic, 'Picture', FX.b64bytes) : null;
        var name = pv && pv.ref && /^StdPicture\./.test(pv.ref) ? pv.ref.slice(11) : MORE_PICTURES[id] ||
            // A name from the parent can bind to a different picture when the extension is imported.
            (!parentNames?.[id] && names[id] && String(names[id]).replace(/^CommonPicture\./, ''));
        var ref = name ? 'v8ui:' + name : pv && /^0:/.test(pv.ref) ? pv.ref : 'v8ui:' + id;
        attrs += ' ref="' + escAttr(ref) + '"';
    }
    if (kind === 2) attrs += ' url="' + escAttr(S(pic[3])) + '"';
    if (N(pic[4]) !== -1) attrs += ' tx="' + pic[4] + '"';
    if (N(pic[5]) !== -1) attrs += ' ty="' + pic[5] + '"';
    var b = null;
    var tail;
    (function find(v) { if (b !== null || !v) return; if (v.b64 !== undefined) { b = v.b64; tail = v.tail; return; } if (Array.isArray(v)) v.forEach(find); })(kind === 3 ? pic[7] : null);
    var reference = kind === 3 && Array.isArray(pic[7]) && pic[7].length === 1 && pic[7][0];
    if (b === null && resolvePictureAttachment && Array.isArray(reference) && reference.length === 1) {
        b = resolvePictureAttachment(reference[0]) ?? null;
    }
    if (b !== null) return '<' + tag + attrs + '>' + wrap64(b, tail) + '</' + tag + '>';
    return '<' + tag + attrs + '/>';
}

function fontAttrs(f, names, legacy, compatibility, rawStyleRef) {
    var kind = N(f[1]);
    if (kind === 0) {
        var face = '', at = 0;
        for (var k = 3; k < f.length; k++) if (f[k] && f[k].s !== undefined) { face = f[k].s; at = k; break; }
        var scale = f[at + 2] === undefined ? '100' : f[at + 2];
        return ' faceName="' + escAttr(face) + '" height="' + (N(f[3]) / 10) + '" bold="' + (N(f[7]) >= 600 ? 'true' : 'false') + '" italic="' + bool(f[8]) +
            '" underline="' + bool(f[9]) + '" strikeout="' + bool(f[10]) + '" kind="Absolute"' +
            (legacy && scale === '100' ? '' : ' scale="' + scale + '"');
    }
    /* {v, kind, flags, [ref], fields by flags…, ?, scale}: 1 face, 2 height,
     * 4 weight, 8 italic, 16 underline, 32 strikeout, 64 legacy charset, 512 scale */
    var flags = N(f[2]), at2 = 3, out = '', ns = '';
    if (kind === 1 || kind === 2) {
        var r = f[at2++], id = r[r.length - 1];
        if (kind === 1) { ns = ' xmlns:sys="http://v8.1c.ru/8.1/data/ui/fonts/system"'; out += ' ref="sys:' + (SYS_FONTS[N(id)] || id) + '"'; }
        /* a platform item without a name: the bare number, the prefix would make it a name */
        else if (r.length === 1 && !STYLE_FONTS[id]) out += ' ref="' + escAttr(id) + '"';
        else if (rawStyleRef && r.length === 2 && r[0] === '0' && !names[id]) out += ' ref="0:' + escAttr(id) + '"';
        else out += ' ref="style:' + escAttr(r.length > 1 ? (names[id] ? String(names[id]).replace(/^StyleItem\./, '') : id) : STYLE_FONTS[id]) + '"';
    }
    var fields = {};
    [['height', 2], ['bold', 4], ['italic', 8], ['underline', 16], ['strikeout', 32]].forEach(function (b) {
        if (flags & b[1]) fields[b[0]] = f[at2++];
    });
    if (/^[67]$/.test(f[0]) && (flags & 64)) at2++;
    if (flags & 1) fields.faceName = f[at2++];
    if (fields.faceName != null) out += ' faceName="' + escAttr(S(fields.faceName)) + '"';
    if (fields.height != null) out += ' height="' + (N(fields.height) / 10) + '"';
    if (fields.bold != null) out += ' bold="' + (N(fields.bold) >= 600 ? 'true' : 'false') + '"';
    ['italic', 'underline', 'strikeout'].forEach(function (k2) { if (fields[k2] != null) out += ' ' + k2 + '="' + bool(fields[k2]) + '"'; });
    out += ' kind="' + (['Absolute', 'WindowsFont', 'StyleItem', 'AutoFont'][kind] || kind) + '"';
    var scaleOverride = f[at2 + 1];
    var omitDefaultScale = scaleOverride === '100' && compatibility > 0 && compatibility < 80307;
    if ((flags & 512) && !omitDefaultScale) out += ' scale="' + scaleOverride + '"';
    return ns + out;
}

/* A colour cell {n, kind, {value…}} as a form writes it: #RRGGBB, web:Name, win:Name, style:Name; null for an automatic one.
 * names: id → full name of a configuration object (a style item), as in the spreadsheet decoder. */
/* the palette of 8.5, by the index the cell keeps */
var PALETTE_COLORS = { 0: 'FirstBrand', 1: 'SecondBrand', 2: 'Red', 3: 'Orange', 4: 'Yellow', 5: 'Green', 6: 'LightBlue', 7: 'Blue', 8: 'Violet', 9: 'Purple', 10: 'Pink', 15: 'Gray' };
function colorText(c, names) {
    if (!Array.isArray(c) || c.length < 3 || !Array.isArray(c[2])) return null;
    var kind = +c[1], v = c[2];
    if (kind === 0) {
        var bgr = +v[0];
        return '#' + [bgr & 255, (bgr >> 8) & 255, (bgr >> 16) & 255].map(function (b) { return ('0' + b.toString(16).toUpperCase()).slice(-2); }).join('');
    }
    if (kind === 1) return WIN[+v[0]] ? 'win:' + WIN[+v[0]] : null;
    if (kind === 2) return WEB[+v[0] - 1] ? 'web:' + WEB[+v[0] - 1] : null;
    if (kind === 3) {
        if (v.length > 1) {
            var n = names && names(String(v[1]));
            return n ? 'style:' + String(n).replace(/^StyleItem\./, '') : '0:' + v[1];
        }
        if (STYLE_COLORS[v[0]]) return 'style:' + STYLE_COLORS[v[0]];
        return /^-?\d+$/.test(v[0]) ? String(v[0]) : 'style:' + v[0];
    }
    if (kind === 4) {
        if (v.length > 1) {
            var paletteName = names && names(String(v[1]));
            /* a palette colour the file does not hold (an extension's form with a colour of its parent): the platform writes #@0:uuid */
            return paletteName && /^PaletteColor\./.test(paletteName) ? 'pal:' + paletteName.slice(13) : /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(String(v[1])) ? '#@0:' + v[1] : null;
        }
        if (+v[0] > 0 || c[3] === '5') return PALETTE_COLORS[+v[0]] ? 'pal:' + PALETTE_COLORS[+v[0]] : null;
    }
    return null;
}

/* The attributes of a form's <Font …/> from its cell {v, kind, flags, …}; null for the automatic font.
 * names: id → full name of a configuration object (a style item). */
function fontText(f, names, rawStyleRef, compatibility) {
    if (!Array.isArray(f) || f.length < 3 || (N(f[1]) === 3 && !N(f[2])) || N(f[1]) === 4) return null;
    var byId = typeof Proxy === 'function' ? new Proxy({}, { get: function (t, k) { return names ? names(String(k)) : undefined; } }) : {};
    /* an absolute font of version 6 ends before its scale, and the platform writes none; below the mode 8.3.7 it leaves out 100 of any version */
    var absolute = N(f[1]) === 0;
    var scaleless = absolute && (f[0] === '6' || compatibility > 0 && compatibility < 80307);
    return fontAttrs(f, byId, scaleless, compatibility, rawStyleRef).replace(/^ xmlns:sys="[^"]*"/, '');
}

var api = { spreadsheetXml: spreadsheetXml, spreadsheetSettings: spreadsheetSettings, colorText: colorText, fontText: fontText, PIVOT_TABLE: PIVOT_TABLE, STYLE_COLORS: STYLE_COLORS, STYLE_FONTS: STYLE_FONTS, WEB_COLORS: WEB, WIN_COLORS: WIN, SYS_FONTS: SYS_FONTS, PALETTE_COLORS: PALETTE_COLORS, embeddedObjectRecord: embeddedObjectRecord, EMBEDDED_OBJECT_CLASS: EMBEDDED_OBJECT_CLASS, _test: { parse: parse } };
api.spreadsheetCellDetail = spreadsheetCellDetail;
api.spreadsheetMapStack = spreadsheetMapStack;
api.spreadsheetEmbeddedObjects = spreadsheetEmbeddedObjects;
api.validSpreadsheetChartIds = validSpreadsheetChartIds;
api.spreadsheetPrintProperty = spreadsheetPrintProperty;
root.V8TemplateXml = api;
if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
