/* An external data processor or report (.epf/.erf) as the Designer's XML
 * export, read from the file itself: no platform, no Configurator. The
 * container is web/v8-container.js; this module translates the platform's
 * internal streams (the brace format) into the files ibcmd 8.3.27 exports
 * (version 2.20, UTF-8 with BOM, CRLF, tabs). The layout of the streams is
 * decoded from pairs of files and their exports; what is not decoded yet is
 * reported in `notes`, never guessed.
 *
 * unpackExternal(bytes, { inflateRaw, onSpreadsheetChartIds }) → Promise of { name, kind, files:
 * { relative path: string | Uint8Array }, notes: [string] }, the paths as in
 * an export: <Name>.xml, <Name>/Ext/ObjectModule.bsl, <Name>/Forms/...
 * With onSpreadsheetChartIds(path, ids), linked charts export their values
 * and the callback receives the original chart identities and source ranges. */
(function (root) {
'use strict';

var C = root.V8Container || (typeof require === 'function' ? require('./v8-container.js') : null);
var NIL = '00000000-0000-0000-0000-000000000000';

// ---------------------------------------------------------------- the brace format

/* {a,b,{c}} → arrays; "text" → { s }; {#base64:...} → { b64 }; anything
 * else (numbers, ids) stays the raw token string. */
/* {#data:...} of a file of 8.2: base64 whose three bytes are a little-endian number read from its low six bits
 * (the common pictures of УТ 10.3 byte for byte) → the usual base64 */
var B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function data82Base64(text) {
    var s = text.replace(/[^A-Za-z0-9+\/]/g, ''), bytes = [];
    for (var g = 0; g < s.length; g += 4) {
        var v = 0, q = s.slice(g, g + 4);
        for (var k = 0; k < q.length; k++) v += B64_ALPHABET.indexOf(q.charAt(k)) * Math.pow(64, k);
        for (var m = 0, n = Math.floor(q.length * 6 / 8); m < n; m++) bytes.push(Math.floor(v / Math.pow(256, m)) % 256);
    }
    var out = '';
    for (var j = 0; j < bytes.length; j += 3) {
        var a = bytes[j], b = bytes[j + 1], c = bytes[j + 2], w = (a << 16) | ((b || 0) << 8) | (c || 0);
        out += B64_ALPHABET.charAt(w >> 18 & 63) + B64_ALPHABET.charAt(w >> 12 & 63) +
            (b === undefined ? '=' : B64_ALPHABET.charAt(w >> 6 & 63)) + (c === undefined ? '=' : B64_ALPHABET.charAt(w & 63));
    }
    return out;
}
var RAW_TOKEN = /[^,{} \r\n\t]+/y;
// Optional WeakMap: source spans of the immediate values in each parsed list.
function parse(text, spans) {
    var i = text.charCodeAt(0) === 0xfeff ? 1 : 0, n = text.length;
    function ws() { for (; i < n; i++) { var c = text.charCodeAt(i); if (c !== 32 && c !== 13 && c !== 10 && c !== 9) break; } }
    function value() {
        ws();
        var c = text.charCodeAt(i);
        if (c === 123) { // {
            var binary = text.charCodeAt(i + 1) === 35;
            if (binary && text.startsWith('#base64:', i + 1)) {
                var close = text.indexOf('}', i);
                if (close < 0) throw new Error('Незакрытые двоичные данные в позиции ' + i);
                var raw = text.slice(i + 9, close).replace(/\s+/g, '');
                i = close + 1;
                return { b64: raw };
            }
            if (binary && text.startsWith('#data:', i + 1)) {
                var end = text.indexOf('}', i);
                if (end < 0) throw new Error('Незакрытые двоичные данные в позиции ' + i);
                var data = text.slice(i + 7, end);
                i = end + 1;
                return { b64: data82Base64(data) };
            }
            i++;
            var list = [];
            var ranges = spans && [];
            if (spans) spans.set(list, ranges);
            ws();
            if (text.charCodeAt(i) === 125) { i++; return list; }
            for (;;) {
                if (ranges) ws();
                var start = i;
                list.push(value());
                if (ranges) ranges.push([start, i]);
                ws();
                c = text.charCodeAt(i++);
                if (c === 44) continue;
                if (c === 125) return list;
                throw new Error('Ожидалась запятая или скобка в позиции ' + (i - 1));
            }
        }
        if (c === 34) { // "
            var s = '';
            i++;
            for (;;) {
                var j = text.indexOf('"', i);
                if (j < 0) throw new Error('Незакрытая строка');
                s += text.slice(i, j);
                i = j + 1;
                if (text.charCodeAt(i) === 34) { s += '"'; i++; continue; }
                /* Escaped UTF-16 units can be followed immediately by the remaining text. */
                var esc = false, escapeQuote = false;
                while (text.charCodeAt(i) === 92 && /^[0-9a-f]{4}$/i.test(text.slice(i + 1, i + 5))) {
                    s += String.fromCharCode(parseInt(text.slice(i + 1, i + 5), 16));
                    i += 5;
                    esc = true;
                    escapeQuote = text.charCodeAt(i) === 34;
                    if (!escapeQuote) break;
                    i++;
                }
                /* Delimiters belong to the value after an unquoted escape suffix. */
                if (esc) {
                    if (!escapeQuote) continue;
                    if (text.charCodeAt(i) === 34) { s += '"'; i++; continue; }
                    var e = i;
                    while (text.charCodeAt(e) === 13 || text.charCodeAt(e) === 10) e++;
                    if (text.charCodeAt(e) !== 44 && text.charCodeAt(e) !== 125) continue;
                }
                return { s: s };
            }
        }
        /* an empty value: "{2,id,}" */
        if (c === 44 || c === 125) return '';
        var k = i;
        RAW_TOKEN.lastIndex = k;
        if (!RAW_TOKEN.test(text)) throw new Error('Неожиданный символ в позиции ' + k);
        i = RAW_TOKEN.lastIndex;
        return text.slice(k, i);
    }
    var v = value();
    ws();
    if (i !== n) throw new Error('Лишний текст в позиции ' + i);
    return v;
}
function str(v) { return v && typeof v === 'object' && !Array.isArray(v) && v.s !== undefined ? v.s : ''; }
function num(v) { return Number(v); }
/* {N,"lang","text",...} → [[lang, text]] */
function localString(v) {
    var out = [];
    if (!Array.isArray(v)) return out;
    for (var k = 1; k + 1 < v.length; k += 2) out.push([str(v[k]), str(v[k + 1])]);
    return out;
}

var UTF8 = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8') : null;
function utf8(bytes) {
    var s = UTF8 ? UTF8.decode(bytes) : Buffer.from(bytes).toString('utf8');
    return s.charCodeAt(0) === 0xfeff ? s.slice(1) : s;
}
function b64bytes(s) {
    if (typeof atob === 'function') { var bin = atob(s), out = new Uint8Array(bin.length); for (var k = 0; k < bin.length; k++) out[k] = bin.charCodeAt(k); return out; }
    var b = Buffer.from(s, 'base64');
    return new Uint8Array(b.buffer, b.byteOffset, b.length);
}

// ---------------------------------------------------------------- XML as ibcmd writes it

var BOM = '﻿';
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function escAttr(s) { return esc(s).replace(/"/g, '&quot;'); }
var MD_NS = 'xmlns="http://v8.1c.ru/8.3/MDClasses" xmlns:app="http://v8.1c.ru/8.2/managed-application/core" xmlns:cfg="http://v8.1c.ru/8.1/data/enterprise/current-config" xmlns:cmi="http://v8.1c.ru/8.2/managed-application/cmi" xmlns:ent="http://v8.1c.ru/8.1/data/enterprise" xmlns:lf="http://v8.1c.ru/8.2/managed-application/logform" xmlns:style="http://v8.1c.ru/8.1/data/ui/style" xmlns:sys="http://v8.1c.ru/8.1/data/ui/fonts/system" xmlns:v8="http://v8.1c.ru/8.1/data/core" xmlns:v8ui="http://v8.1c.ru/8.1/data/ui" xmlns:web="http://v8.1c.ru/8.1/data/ui/colors/web" xmlns:win="http://v8.1c.ru/8.1/data/ui/colors/windows" xmlns:xen="http://v8.1c.ru/8.3/xcf/enums" xmlns:xpr="http://v8.1c.ru/8.3/xcf/predef" xmlns:xr="http://v8.1c.ru/8.3/xcf/readable" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" version="2.20"';

/* Lines with tab indents; `open`/`close` pair up, `leaf` is one line. */
function Xml(depth) { this.lines = []; this.depth = depth || 0; }
Xml.prototype.pad = function () { var s = ''; for (var k = 0; k < this.depth; k++) s += '\t'; return s; };
Xml.prototype.attrs = function (a) {
    var s = '';
    if (a) for (var k = 0; k < a.length; k += 2) s += ' ' + a[k] + '="' + escAttr(a[k + 1]) + '"';
    return s;
};
Xml.prototype.open = function (tag, a) { this.lines.push(this.pad() + '<' + tag + this.attrs(a) + '>'); this.depth++; return this; };
Xml.prototype.close = function (tag) { this.depth--; this.lines.push(this.pad() + '</' + tag + '>'); return this; };
Xml.prototype.leaf = function (tag, text, a) {
    this.lines.push(this.pad() + '<' + tag + this.attrs(a) + (text === '' || text == null ? '/>' : '>' + esc(text) + '</' + tag + '>'));
    return this;
};
Xml.prototype.raw = function (line) { this.lines.push(this.pad() + line); return this; };
/* a multilingual string: <Tag/> when empty */
Xml.prototype.local = function (tag, items) {
    if (!items.length) return this.leaf(tag, '');
    this.open(tag);
    for (var k = 0; k < items.length; k++) this.open('v8:item').leaf('v8:lang', items[k][0]).leaf('v8:content', items[k][1]).close('v8:item');
    return this.close(tag);
};
Xml.prototype.text = function () { return this.lines.join('\r\n'); };
function document(body) { return BOM + '<?xml version="1.0" encoding="UTF-8"?>\r\n' + body; }

// ---------------------------------------------------------------- streams

/* the name block {3,{1,0,id},"Name",{synonym},"comment",...} */
function nameBlock(v) {
    return { id: v[1][2], name: str(v[2]), synonym: localString(v[3]), comment: str(v[4]) };
}

/* A module: a container of "text" (and "info"), or the text itself. */
/* An ordinary form (Form.bin): ibcmd gives the form's own container back as it is in the file. Designer (`designer`)
 * writes it anew with its module in CRLF line ends (Diadoc 8.3/8.5: the file keeps LF, the dump CRLF) and stamps of the
 * dump's time; the pages of its writer (a long stream split mid-token) are not reproduced: two dumps differ by their
 * stamps anyway. */
function ordinaryFormFile(content, designer) {
    if (!designer) return content;
    try {
        var box = C.openCf(content).payload;
        var entries = box.entries.map(function (e) {
            var d = box.read(e);
            return { name: e.name, data: e.name === 'module' && d ? crlfBytes(d) : d };
        });
        return C.write(box.format === 64 ? 64 : 32, entries, { header: box.header });
    } catch (err) { return content; }
}
/* lone LF → CRLF, bytes otherwise kept */
function crlfBytes(d) {
    var n = 0, i;
    for (i = 0; i < d.length; i++) if (d[i] === 10 && (i === 0 || d[i - 1] !== 13)) n++;
    if (!n) return d;
    var out = new Uint8Array(d.length + n), k = 0;
    for (i = 0; i < d.length; i++) { if (d[i] === 10 && (i === 0 || d[i - 1] !== 13)) out[k++] = 13; out[k++] = d[i]; }
    return out;
}
/* Normalize an exported BSL text and optionally record the positions of its original lone LF breaks. */
function platformModuleText(name, data, onModuleLineEndings) {
    if (!/\.bsl$/i.test(name) || typeof data !== 'string' || !/(?<!\r)\n/.test(data)) return data;
    var endings = onModuleLineEndings && [], line = 0;
    var result = data.replace(/\r?\n/g, function (ending) {
        if (endings && ending === '\n') endings.push(line);
        line++;
        return '\r\n';
    });
    if (endings) onModuleLineEndings(name, endings);
    return result;
}
function moduleText(bytes) {
    if (C.formatAt(bytes, 0) === 32 || C.formatAt(bytes, 0) === 64) {
        var c = C.open(bytes);
        /* a text kept encrypted: its info {3, n, 1, "key", …}; the export writes the container as it is (Битрикс24: Б24_К_СлужебныйВызовСервера) */
        if (c.has('info') && /^\{\d+,\d+,1,"[^"]+"/.test(utf8(c.read('info')).replace(/^﻿/, ''))) return null;
        if (c.has('text')) return BOM + utf8(c.read('text'));
        return null;
    }
    return BOM + utf8(bytes);
}

var CLASS = { 'c3831ec8-d8d5-4f93-8a22-f9bfae07327f': 'ExternalDataProcessor', 'e41aff26-25cf-4bb6-b6c1-3f478a75f374': 'ExternalReport' };
/* the groups of the object's members, by kind */
var GROUPS = {
    ExternalDataProcessor: { ATTRIBUTES: 'ec6bb5e5-b7a8-4d75-bec9-658107a699cf', TABULAR: '2bcef0d1-0981-11d6-b9b8-0050bae0a95d',
        FORMS: 'd5b0e5ed-256d-401c-9c36-f630cafd8a62', TEMPLATES: '3daea016-69b7-4ed4-9453-127911372fe6' },
    ExternalReport: { ATTRIBUTES: '7e7123e0-29e2-11d6-a3c7-0050bae0a776', TABULAR: 'b077d780-29e2-11d6-a3c7-0050bae0a776',
        FORMS: 'a3b368c0-29e2-11d6-a3c7-0050bae0a776', TEMPLATES: '3daea016-69b7-4ed4-9453-127911372fe6' }
};
/* the object's properties after its name block (checked by builds of each one set) */
var PROPS = {
    ExternalDataProcessor: [['DefaultForm', 4, 'form'], ['AuxiliaryForm', 6, 'form']],
    ExternalReport: [['DefaultForm', 4, 'form'], ['AuxiliaryForm', 11, 'form'], ['MainDataCompositionSchema', 5, 'template'],
        ['DefaultSettingsForm', 6, 'form'], ['AuxiliarySettingsForm', 12, 'form'], ['DefaultVariantForm', 9, 'form'],
        ['VariantsStorage', 7, 'id'], ['SettingsStorage', 8, 'id']]
};
var TEMPLATE_TYPE = { 0: 'SpreadsheetDocument', 1: 'BinaryData', 2: 'ActiveDocument', 3: 'HTMLDocument', 4: 'TextDocument', 5: 'GeographicalSchema', 6: 'DataCompositionSchema', 7: 'DataCompositionAppearanceTemplate', 8: 'GraphicalSchema', 9: 'AddIn', 10: 'AnalyticsSystemSchema' };

/* What a form needs to know of its object: member names by uuid (attributes,
 * tabular sections and their attributes: every name block in the member
 * groups) and the XML names of the object's generated types. */
var TS_PREFIX = { ExternalDataProcessor: 'DataProcessor', ExternalReport: 'Report' };
function objectInfo(main) {
    var kind = CLASS[main[3][0]];
    var body = main[3][1][1];
    var name = nameBlock(body[3][1]).name;
    var members = {}, types = {}, tabular = {}, composers = {};
    if (!kind) return { kind: kind, name: name, members: members, types: types, tabular: tabular, composers: composers };
    types[body[1]] = 'cfg:' + kind + 'Object.' + name;
    var GROUP = GROUPS[kind];
    function walk(x, up) {
        if (!Array.isArray(x)) return;
        /* Versions 2–4 keep {1,0,uuid}; the oldest block keeps {0,0,uuid}. */
        var ref = x[1];
        if (Array.isArray(ref) && ref[1] === '0' && typeof x[2]?.s === 'string' &&
            ((['2', '3', '4'].includes(x[0]) && ref[0] === '1') || (x[0] === '1' && ref[0] === '0' && ref.length === 3))) {
            members[ref[2]] = x[2].s;
            /* an attribute of the settings composer type (its record holds the type's id) */
            if (up && JSON.stringify(up).indexOf('cab0d12b-3c88-4993-8edc-8c3827cadc7d') >= 0) composers[ref[2]] = true;
            return;
        }
        /* a tabular section: {11, TypeId, ValueId, RowTypeId, RowValueId, {0, {name block}}…} */
        if (x[0] === '11' && Array.isArray(x[5]) && Array.isArray(x[5][1])) {
            var tsName = str(x[5][1][2]);
            if (Array.isArray(x[5][1][1])) tabular[x[5][1][1][2]] = true;
            types[x[1]] = 'cfg:' + TS_PREFIX[kind] + 'TabularSection.' + name + '.' + tsName;
            types[x[3]] = 'cfg:' + TS_PREFIX[kind] + 'TabularSectionRow.' + name + '.' + tsName;
        }
        for (var i = 0; i < x.length; i++) walk(x[i], x);
    }
    for (var g = 3; g < main[3][1].length; g++) {
        var gr = main[3][1][g];
        if (Array.isArray(gr) && (gr[0] === GROUP.ATTRIBUTES || gr[0] === GROUP.TABULAR)) walk(gr);
    }
    return { kind: kind, className: kind, name: name, members: members, types: types, tabular: tabular, composers: composers };
}
/* standard members in a data path: {-2} the row number */
var STANDARD_MEMBER = { '-2': 'LineNumber' };
function formOptions(info) {
    return {
        v85: curV85,
        version: curXmlVersion,
        newerFile: curNewerFile,
        plain: true,   /* an external file's form is its own, never adopted from a base */
        externalObject: true,
        /* a type of the configuration it is not in: Designer drops it for its default of a new form attribute, ibcmd keeps its id */
        unresolvedType: curDesigner ? '0' : null,
        /* a functional option of the configuration: ibcmd writes its id, Designer drops what it does not know */
        optionIds: !curDesigner,
        member: function (p) {
            if (p.length === 1) return STANDARD_MEMBER[String(p[0])] || null;
            return p[0] === '0' ? info.members[p[1]] || null : null;
        },
        typeName: function (id) { return info.types[id] || null; },
        /* a data path member that is a tabular section of the object */
        tabular: function (p) { return p.length === 2 && p[0] === '0' && !!(info.tabular && info.tabular[p[1]]); },
        /* a data path member that is a settings composer of the object */
        composer: function (p) { return p.length === 2 && p[0] === '0' && !!(info.composers && info.composers[p[1]]); }
    };
}

// ---------------------------------------------------------------- members: attributes and tabular sections

function ser(y) {
    if (Array.isArray(y)) return '{' + y.map(ser).join(',') + '}';
    if (y && y.s !== undefined) return JSON.stringify(y.s);
    if (y && y.b64 !== undefined) return '#b64';
    return String(y);
}
var CHECKING = { 0: 'DontCheck', 1: 'ShowError' };
var CHOICE_FOLDERS = { 0: 'Items', 1: 'Folders', 2: 'FoldersAndItems' };
var QUICK_CHOICE = { 0: 'DontUse', 1: 'Use', 2: 'Auto' };
var CREATE_ON_INPUT = { 0: 'Auto', 1: 'DontUse', 2: 'Use' };
var CHOICE_HISTORY = { 0: 'Auto', 1: 'DontUse' };
var TYPE_DESIGN_REF = '5c14e26f-099b-4d37-84a6-b433d87400da';
var TABULAR_VALUE = {
    map: '3d48feae-a9c6-4c5a-a099-9eb6477630c6',
    account: '872f7198-7083-4e3e-b57e-a2a9802c769e',
    description: 'f5c65050-3bbb-11d5-b988-0050bae0a95d'
};
var ACCOUNT_TYPES = { 0: 'Active', 1: 'Passive', 2: 'ActivePassive' };
var TYPE_FIXED_ARRAY = '4500381b-db30-4a10-9db4-990038032acf';

/* a typed value {"N",5} {"S","x"} {"B",1} {"U"} {"D",…} {"#",type,…} → the element */
function typedValue(x, tag, v, info, note) {
    var t = Array.isArray(v) && v[0] && v[0].s !== undefined ? v[0].s : null;
    if (t === 'U') return x.raw('<' + tag + ' xsi:nil="true"/>');
    if (t === 'N') return x.leaf(tag, String(v[1]), ['xsi:type', 'xs:decimal']);
    if (t === 'S') return x.leaf(tag, str(v[1]), ['xsi:type', 'xs:string']);
    if (t === 'B') return x.leaf(tag, v[1] === '1' ? 'true' : 'false', ['xsi:type', 'xs:boolean']);
    if (t === 'D') return x.leaf(tag, dateValue(v), ['xsi:type', 'xs:dateTime']);
    if (t === '#' && v[1] === TYPE_DESIGN_REF && Array.isArray(v[2])) {
        return x.leaf(tag, v[2].length === 3 ? v[2][1] + '.' + v[2][2] : v[2].slice(1).join('.'), ['xsi:type', 'xr:DesignTimeRef']);
    }
    if (t === '#' && v[1] === TABULAR_VALUE.account && Object.hasOwn(ACCOUNT_TYPES, v[2])) {
        return x.leaf(tag, ACCOUNT_TYPES[v[2]], ['xsi:type', 'ent:AccountType']);
    }
    if (t === '#' && v[1] === TABULAR_VALUE.description && Array.isArray(v[2])) {
        var FX = root.V8FormExport || (typeof require === 'function' ? require('./v8-form-export.js') : null);
        var lines = FX?.typeLines(v[2], function (id) { return info.types[id] || null; }, x.depth, tag, null, curDesigner ? '10' : null);
        if (lines?.length) {
            lines[0] = lines[0].replace('<' + tag, '<' + tag + ' xsi:type="v8:TypeDescription"');
            lines.forEach(function (line) { x.lines.push(localNamespaces(line)); });
            return x;
        }
    }
    if (t === '#' && v[1] === TABULAR_VALUE.map && isTabularValue(v)) {
        if (v[2].length === 1) return x.leaf(tag, '', ['xsi:type', 'v8:Map']);
        x.open(tag, ['xsi:type', 'v8:Map']);
        for (var p = 1; p < v[2].length; p++) {
            x.open('v8:pair');
            typedValue(x, 'v8:Key', v[2][p][0], info, note);
            typedValue(x, 'v8:Value', v[2][p][1], info, note);
            x.close('v8:pair');
        }
        return x.close(tag);
    }
    if (t === '#' && v[1] === TYPE_FIXED_ARRAY && Array.isArray(v[2])) {
        x.open(tag, ['xsi:type', 'v8:FixedArray']);
        for (var k = 1; k < v[2].length; k++) typedValue(x, 'v8:Value', v[2][k], info, note);
        return x.close(tag);
    }
    note('значение ' + ser(v));
    return x.raw('<' + tag + ' xsi:nil="true"/>');
}
function dateValue(v) { return String(v[1]).replace(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)$/, '$1-$2-$3T$4:$5:$6'); }

/* the path of a member in a data path: ids {0,id} → Attribute.X or TabularSection.T.Attribute.X */
function memberPath(info, refs, objectPath) {
    var names = [];
    for (var k = 0; k < refs.length; k++) {
        var ref = refs[k], id = Array.isArray(ref) ? ref[1] : ref, nm = info.members[id];
        if (Array.isArray(ref) && ref.length === 1) {
            if (!isRowNumberReference(ref) || k !== 1 || refs.length !== 2 || !info.tabular[refs[0][1]]) return null;
            names.push('StandardAttribute.LineNumber');
            continue;
        }
        if (!nm) return refs.length === 1 && id ? '0:' + id : null;
        names.push(info.tabular[id] ? 'TabularSection.' + nm : 'Attribute.' + nm);
    }
    return objectPath + '.' + names.join('.');
}

/* a type line of a form names the platform's namespaces by the root's prefixes; an object's XML declares them where used */
function localNamespaces(line) {
    return line.replace(/^(\t*)<v8:(Type|TypeSet)>(cfg|dcsset):([^<]*)<\/v8:\2>$/, function (all, tabs, tag, pre, rest) {
        if (pre === 'dcsset') return tabs + '<v8:' + tag + ' xmlns:dcsset="http://v8.1c.ru/8.1/data-composition-system/settings">dcsset:' + rest + '</v8:' + tag + '>';
        return all;
    });
}

/* one <Attribute> of the object or of a tabular section */
function attributeXml(x, rec, info, FX, column, notes) {
    var head = nameBlock(rec[1][1]);
    function note(m) { notes.push('Реквизит ' + head.name + ': ' + m); }
    x.open('Attribute', ['uuid', head.id]).open('Properties');
    x.leaf('Name', head.name).local('Synonym', head.synonym).leaf('Comment', head.comment);
    var tl = FX.typeLines(rec[1][2], function (id) { return info.types[id] || null; }, x.depth, 'Type', null, curDesigner ? '10' : null);
    if (tl) tl.forEach(function (l) { x.lines.push(localNamespaces(l)); }); else { note('тип не переведён'); x.leaf('Type', ''); }
    x.leaf('PasswordMode', rec[2] === '1' ? 'true' : 'false');
    x.local('Format', localString(rec[3])).local('EditFormat', localString(rec[18])).local('ToolTip', localString(rec[4]));
    x.leaf('MarkNegatives', rec[5] === '1' ? 'true' : 'false');
    x.leaf('Mask', str(rec[6]));
    x.leaf('MultiLine', rec[7] === '1' ? 'true' : 'false');
    x.leaf('ExtendedEdit', rec[17] === '1' ? 'true' : 'false');
    typedValue(x, 'MinValue', rec[8], info, note);
    typedValue(x, 'MaxValue', rec[9], info, note);
    if (column) {
        x.leaf('FillFromFillingValue', rec[20] === '1' ? 'true' : 'false');
        var fv = rec[19];
        /* a type the file cannot resolve becomes the string (ExchangeModule_ERP24): its empty value is then the string's */
        var isString = ser(rec[1][2]).indexOf('{"S"') >= 0 || !!(tl && tl.some(function (l) { return /<v8:Type>xs:string<\/v8:Type>/.test(l); }));
        if (Array.isArray(fv) && fv[0] && fv[0].s === 'S' && str(fv[1]) === '') { if (isString) x.raw('<FillValue xsi:type="xs:string"/>'); else x.raw('<FillValue xsi:nil="true"/>'); }
        else typedValue(x, 'FillValue', fv, info, note);
    }
    x.leaf('FillChecking', CHECKING[rec[13]] || (note('FillChecking ' + rec[13]), 'DontCheck'));
    x.leaf('ChoiceFoldersAndItems', CHOICE_FOLDERS[rec[10]] || (note('ChoiceFoldersAndItems ' + rec[10]), 'Items'));
    var choiceLinks = choiceLinkLines(new Xml(x.depth), 'ChoiceParameterLinks', rec[14], info);
    if (choiceLinks) choiceLinks.forEach(function (line) { x.lines.push(line); });
    else {
        note('ChoiceParameterLinks не переведено');
        x.leaf('ChoiceParameterLinks', '');
    }
    var choiceParameters = choiceParameterLines(new Xml(x.depth), 'ChoiceParameters', rec[16], info);
    if (choiceParameters) choiceParameters.forEach(function (line) { x.lines.push(line); });
    else {
        note('ChoiceParameters не переведено');
        x.leaf('ChoiceParameters', '');
    }
    x.leaf('QuickChoice', QUICK_CHOICE[rec[12]] || (note('QuickChoice ' + rec[12]), 'Auto'));
    x.leaf('CreateOnInput', CREATE_ON_INPUT[rec[21]] || (note('CreateOnInput ' + rec[21]), 'Auto'));
    var choiceForm = formReference(rec[11], info);
    if (choiceForm === undefined) note('форма выбора ' + rec[11]);
    x.leaf('ChoiceForm', choiceForm || '');
    if (!writeLinkByType(x, 'LinkByType', rec[15], info)) {
        note('связь по типу ' + ser(rec[15]));
        x.leaf('LinkByType', '');
    }
    x.leaf('ChoiceHistoryOnInput', CHOICE_HISTORY[rec[22]] || (note('ChoiceHistoryOnInput ' + rec[22]), 'Auto'));
    x.close('Properties').close('Attribute');
}

/* the attributes of a group {uuid, n, {{0, record}, 0}…} */
function groupRecords(gr) {
    var out = [];
    if (!Array.isArray(gr)) return out;
    for (var k = 2; k < gr.length; k++) if (Array.isArray(gr[k]) && Array.isArray(gr[k][0])) out.push(gr[k]);
    return out;
}
function tabularSectionXml(x, entry, info, FX, notes) {
    var rec = entry[0][1], head = nameBlock(rec[5][1]);
    var prefix = TS_PREFIX[info.kind];
    function note(m) { notes.push('Табличная часть ' + head.name + ': ' + m); }
    x.open('TabularSection', ['uuid', head.id]);
    x.open('InternalInfo');
    x.open('xr:GeneratedType', ['name', prefix + 'TabularSection.' + info.name + '.' + head.name, 'category', 'TabularSection']).leaf('xr:TypeId', rec[1]).leaf('xr:ValueId', rec[2]).close('xr:GeneratedType');
    x.open('xr:GeneratedType', ['name', prefix + 'TabularSectionRow.' + info.name + '.' + head.name, 'category', 'TabularSectionRow']).leaf('xr:TypeId', rec[3]).leaf('xr:ValueId', rec[4]).close('xr:GeneratedType');
    x.close('InternalInfo');
    x.open('Properties').leaf('Name', head.name).local('Synonym', head.synonym).leaf('Comment', head.comment);
    x.local('ToolTip', localString(rec[8]));
    x.leaf('FillChecking', CHECKING[rec[6]] || (note('FillChecking ' + rec[6]), 'DontCheck'));
    var standard = rec[7], bag = Array.isArray(standard) && Array.isArray(standard[1]) && standard[1][4];
    var lines = TS_STANDARD_XML;
    if (Array.isArray(bag)) {
        // Check the unconverted cells against a known default bag before emitting XML.
        var defaults = bag.slice(), changed = new Map();
        for (var i = 2; i + 1 < bag.length; i += 2) {
            var prop = LINE_PROPERTY_BY_ID.get(bag[i]);
            if (!prop) continue;
            var baseline = linePropertyDefault(bag[i]);
            var value = bag[i + 1];
            if (ser(value) === ser(baseline)) continue;
            var rendered = tabularLineProperty(prop, value, baseline, info);
            if (!rendered) continue;
            defaults[i + 1] = prop.kind === 'links' ? [baseline[0], baseline[1], [value[2][0], '0']] : baseline;
            changed.set(prop.name, rendered);
        }
        if (changed.size) {
            standard = standard.slice();
            standard[1] = standard[1].slice();
            standard[1][4] = defaults;
            lines = lines.flatMap(function (line) {
                var tag = /^\t\t<xr:(\w+)/.exec(line);
                return tag && changed.has(tag[1]) ? changed.get(tag[1]) : [line];
            });
        }
    }
    var std = ser(standard);
    /* {13,25}: {13,24} with one more property never set (Отправить через sbis: LongOperations) */
    if (std.indexOf('{13,25,') >= 0 && std.indexOf(',3b10624f-1e3d-495d-8093-25225efc5313,{"U"}') > 0) std = std.replace('{13,25,', '{13,24,').replace(',3b10624f-1e3d-495d-8093-25225efc5313,{"U"}', '');
    /* {0}: a file of an older platform without the bag; Designer writes the defaults (ВыгрузкаФайловПоПроекту0909) */
    /* ibcmd writes none for it (Обработка_РаспределениеТрудозатратПоКарьерам_ПоРегистрацииРабот: 2 of 2) */
    if (std === '{0}' && !curDesigner) { }
    else if (std === '{0}' || TS_STANDARD_SHAPES[std]) lines.forEach(function (l) { x.lines.push(x.pad() + l); });
    else note('стандартные реквизиты не переведены');
    x.close('Properties');
    var cols = groupRecords(entry[2]);
    if (cols.length) {
        x.open('ChildObjects');
        cols.forEach(function (c) { attributeXml(x, c[0][1], info, FX, true, notes); });
        x.close('ChildObjects');
    } else x.leaf('ChildObjects', '');
    x.close('TabularSection');
}

/* Standard attributes of a tabular section as the platform keeps them (property bags, three record versions)
 * → the XML block; learned from exports, in EXCLUDE with the other tables. */
var TS_LINE_PROPERTIES = {
    Comment: ['cf4abea4-37b2-11d4-940f-008048da11f9', 'text'],
    Mask: ['f49e4ced-4033-4e6c-8755-9fbaaccd6078', 'text'],
    MarkNegatives: ['b02800e9-a8d1-42ab-9a12-f673e92be968', 'boolean'],
    MultiLine: ['2bbba66b-fabf-4863-8ba3-54b3c64c896e', 'boolean'],
    ExtendedEdit: ['4de03908-56f4-4396-a61e-17253afca9ac', 'boolean'],
    PasswordMode: ['90ae4b5d-e0fd-49ef-a008-d67c1e75038c', 'boolean'],
    FillFromFillingValue: ['2c8143d5-4248-4c43-8bfb-307c0be2e415', 'boolean'],
    MinValue: ['c65a541f-0b91-4f33-bc88-fbaaa57f9992', 'value'],
    MaxValue: ['3eaf5a8b-06d6-47b0-ac7d-a9698247f499', 'value'],
    FillValue: ['e6b3f5f3-bdf3-4ad0-bc60-7323b3feb208', 'value'],
    ChoiceParameterLinks: ['e3da683b-c54a-457a-a243-b9b4f9bf76dd', 'links'],
    ChoiceParameters: ['fcf503b8-1c06-454a-970c-06413e64aee5', 'parameters'],
    LinkByType: ['1183c14f-f814-49c6-9233-a3c26b3f64cf', 'link-by-type'],
    ChoiceForm: ['6c4f7074-e7d4-48eb-b31b-132873666262', 'form-reference'],
    ToolTip: ['4690ff70-e3fa-4914-9127-6a9acc5fc949', 'localized'],
    Format: ['580c29e2-8af4-4258-882a-7cf8073e61c8', 'localized'],
    EditFormat: ['88149a78-9448-4767-867b-0e650d165d2e', 'localized'],
    Synonym: ['cf4abea3-37b2-11d4-940f-008048da11f9', 'localized'],
    FillChecking: ['2723eb98-b4c1-498a-a6f3-70444757902f', 'enum', CHECKING],
    ChoiceHistoryOnInput: ['7ba608f2-e654-42a3-8885-334fe88ca910', 'enum', CHOICE_HISTORY],
    CreateOnInput: ['33c74a4d-561f-4bc0-9eaa-8d21c893c0a9', 'typed-enum', CREATE_ON_INPUT],
    QuickChoice: ['6e3a1131-37a3-4da5-8895-572d9d0c9db6', 'typed-enum', QUICK_CHOICE],
    TypeReductionMode: ['3b10624f-1e3d-495d-8093-25225efc5313', 'typed-enum', { 0: 'TransformValues', 2: 'Deny' }],
    DataHistory: ['9288a8ed-b259-46d0-a8e3-70d87956ff2d', 'typed-enum', { 0: 'DontUse', 1: 'Use' }],
    FullTextSearch: ['d4232326-022b-421e-b6d3-88e418f74327', 'typed-enum', { 0: 'DontUse', 1: 'Use' }]
};
var LINE_PROPERTY_BY_ID = new Map(Object.entries(TS_LINE_PROPERTIES).map(function ([name, [id, kind, values]]) {
    return [id, { name: name, kind: kind, values: values }];
}));
var lineDefaults;
var LINE_DECIMAL = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;
function linePropertyDefault(id) {
    if (!lineDefaults) {
        lineDefaults = new Map();
        var bag = modernLineAttributeRecord()[1][4];
        for (var i = 2; i < bag.length; i += 2) lineDefaults.set(bag[i], bag[i + 1]);
    }
    return lineDefaults.get(id);
}
function modernLineAttributeRecord() {
    return parse(Object.keys(TS_STANDARD_SHAPES).find(function (shape) { return shape.includes(',{14,25,'); }));
}
function tabularLineProperty(prop, value, baseline, info) {
    var xml = new Xml(2), tag = 'xr:' + prop.name;
    if (prop.kind === 'value') {
        if (!isTabularValue(value)) return;
        var invalid = false;
        typedValue(xml, tag, value, info, function () { invalid = true; });
        return invalid ? undefined : xml.lines;
    }
    if (!Array.isArray(value) || value.length !== baseline.length || str(value[0]) !== str(baseline[0])) return;
    var cell = value[1];
    if (prop.kind === 'text' && typeof cell?.s === 'string') return xml.leaf(tag, cell.s).lines;
    if (prop.kind === 'boolean' && (cell === '0' || cell === '1')) return xml.leaf(tag, cell === '1' ? 'true' : 'false').lines;
    if (str(value[0]) !== '#' || cell !== baseline[1]) return;
    var content = value[2];
    if (prop.kind === 'links') return choiceLinkLines(xml, tag, content, info);
    if (prop.kind === 'parameters') return choiceParameterLines(xml, tag, content, info);
    if (prop.kind === 'link-by-type') return writeLinkByType(xml, tag, content, info) ? xml.lines : undefined;
    if (prop.kind === 'form-reference') {
        if (!Array.isArray(content) || content.length !== 2 || content[0] !== '1') return;
        var reference = formReference(content[1], info);
        if (reference !== undefined) return xml.leaf(tag, reference).lines;
        return;
    }
    if (prop.kind === 'localized') {
        if (Array.isArray(content) && typeof content[0] === 'string' && /^(0|[1-9]\d*)$/.test(content[0]) && content.length === 1 + 2 * +content[0] &&
            content.slice(1).every(function (item) { return typeof item?.s === 'string'; })) return xml.local(tag, localString(content)).lines;
        return;
    }
    if (prop.kind === 'typed-enum') {
        if (!Array.isArray(content) || content.length !== 2 || content[0] !== cell) return;
        content = content[1];
    }
    if (prop.values && typeof content === 'string' && Object.hasOwn(prop.values, content)) return xml.leaf(tag, prop.values[content]).lines;
}
function formReference(id, info) {
    if (id === NIL) return '';
    if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/.test(id)) return;
    var form = info.formNames?.[id];
    return form ? info.kind + '.' + info.name + '.Form.' + form : curDesigner ? '' : id;
}
function isTabularValue(value) {
    if (!Array.isArray(value)) return false;
    var cell = value[1], type = str(value[0]);
    if (type === 'U') return value.length === 1;
    if (type === '#' && value.length === 3) {
        var content = value[2];
        if (cell === TABULAR_VALUE.account) return typeof content === 'string' && Object.hasOwn(ACCOUNT_TYPES, content);
        if (cell === TABULAR_VALUE.description) return Array.isArray(content) && str(content[0]) === 'Pattern';
        if (cell === TABULAR_VALUE.map) {
            return Array.isArray(content) && typeof content[0] === 'string' && /^(0|[1-9]\d*)$/.test(content[0]) &&
                content.length === 1 + Number(content[0]) &&
                content.slice(1).every(function (pair) { return Array.isArray(pair) && pair.length === 2 && pair.every(isTabularValue); });
        }
    }
    if (type === '#' && cell === TYPE_DESIGN_REF && value.length === 3) {
        var reference = value[2];
        return Array.isArray(reference) && reference.length === 3 && reference[0] === '0' &&
            reference.slice(1).every(function (id) {
                return typeof id === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
            });
    }
    if (type === '#' && cell === TYPE_FIXED_ARRAY && value.length === 3) {
        var entries = value[2];
        return Array.isArray(entries) && typeof entries[0] === 'string' && /^(0|[1-9]\d*)$/.test(entries[0]) &&
            entries.length === 1 + Number(entries[0]) && entries.slice(1).every(isTabularValue);
    }
    if (value.length !== 2) return false;
    if (type === 'S') return typeof cell?.s === 'string';
    if (type === 'N') return typeof cell === 'string' && LINE_DECIMAL.test(cell);
    if (type === 'B') return cell === '0' || cell === '1';
    return type === 'D' && typeof cell === 'string' && /^\d{14}$/.test(cell);
}
function isRowNumberReference(ref) {
    return Array.isArray(ref) && ref.length === 1 && ref[0] === '-3';
}
function isMemberReference(ref) {
    return isRowNumberReference(ref) || (Array.isArray(ref) && ref.length === 2 && ref[0] === '0' &&
        typeof ref[1] === 'string' && /^[0-9a-f-]{36}$/.test(ref[1]));
}
function writeLinkByType(xml, tag, data, info) {
    if (!Array.isArray(data) || data[0] !== '3' || typeof data[1] !== 'string' || !/^(0|[1-9]\d*)$/.test(data[1])) return false;
    var count = Number(data[1]), item = data[count + 2];
    if (data.length !== count + 3 || typeof item !== 'string' || !/^\d+$/.test(item)) return false;
    if (!count) {
        if (item !== '0') return false;
        xml.leaf(tag, '');
        return true;
    }
    var refs = data.slice(2, 2 + count), head = refs[0], path;
    if (count === 1 && Array.isArray(head) && head.length === 1 && head[0] === '0') path = '0';
    else if (refs.every(isMemberReference)) path = memberPath(info, refs, info.className + '.' + info.name);
    if (!path) return false;
    xml.open(tag).leaf('xr:DataPath', path).leaf('xr:LinkItem', item).close(tag);
    return true;
}
function choiceLinkLines(xml, tag, data, info) {
    if (!Array.isArray(data) || (data[0] !== '5004' && data[0] !== '5006') ||
        typeof data[1] !== 'string' || !/^(0|[1-9]\d*)$/.test(data[1])) return;
    var count = Number(data[1]), offset = 2, links = [];
    for (var i = 0; i < count; i++) {
        var name = data[offset], length = data[offset + 1];
        if (typeof name?.s !== 'string' || typeof length !== 'string' || !/^[1-9]\d*$/.test(length)) return;
        var end = offset + 2 + Number(length), refs = data.slice(offset + 2, end), flag = data[end];
        if (!refs.every(isMemberReference) || (flag !== '0' && flag !== '1')) return;
        var path = memberPath(info, refs, info.className + '.' + info.name);
        if (!path && refs.every(function (ref) { return ref[0] === '0'; })) {
            path = refs.map(function (ref) { return '0:' + ref[1]; }).join('/');
        }
        if (!path) return;
        if (!curDesigner || !/^0:/.test(path)) links.push([name.s, path, flag]);
        offset = end + 1;
    }
    if (offset !== data.length) return;
    if (!links.length) return xml.leaf(tag, '').lines;
    xml.open(tag);
    links.forEach(function ([name, path, flag]) {
        xml.open('xr:Link').leaf('xr:Name', name).leaf('xr:DataPath', path, ['xsi:type', 'xs:string'])
            .leaf('xr:ValueChange', flag === '1' ? 'DontChange' : 'Clear').close('xr:Link');
    });
    return xml.close(tag).lines;
}
function choiceParameterLines(xml, tag, data, info) {
    if (!Array.isArray(data) || data[0] !== '0' || typeof data[1] !== 'string' ||
        !/^(0|[1-9]\d*)$/.test(data[1]) || data.length !== 2 + 2 * Number(data[1])) return;
    if (data.length === 2) return xml.leaf(tag, '').lines;
    var invalid = false;
    xml.open(tag);
    for (var i = 2; i < data.length; i += 2) {
        if (typeof data[i]?.s !== 'string') return;
        xml.open('app:item', ['name', data[i].s]);
        typedValue(xml, 'app:value', data[i + 1], info, function () { invalid = true; });
        xml.close('app:item');
    }
    if (!invalid) return xml.close(tag).lines;
}
var TS_STANDARD_SHAPES = {
    /* {12,23} without one property; {13,24} with {5004,0}: the same defaults (ЗагрузкаПредварительныхКонтрагентов, СозданиеАрхиваПечатныхФормПродажи) */
    "{1,{1,1,{-3},510405d3-2a0c-4fea-960a-7fee59b32f9b,{12,23,1183c14f-f814-49c6-9233-a3c26b3f64cf,{\"#\",9ad557b1-249e-48dc-824b-3e149ecf10a6,{3,0,0}},2723eb98-b4c1-498a-a6f3-70444757902f,{\"#\",98ea8e5a-b586-442b-b944-6e3447734aa7,0},2bbba66b-fabf-4863-8ba3-54b3c64c896e,{\"B\",0},2c8143d5-4248-4c43-8bfb-307c0be2e415,{\"B\",0},33c74a4d-561f-4bc0-9eaa-8d21c893c0a9,{\"#\",ad3615c5-aae6-4725-89be-91827523abd9,{ad3615c5-aae6-4725-89be-91827523abd9,0}},3eaf5a8b-06d6-47b0-ac7d-a9698247f499,{\"U\"},4690ff70-e3fa-4914-9127-6a9acc5fc949,{\"#\",87024738-fc2a-4436-ada1-df79d395c424,{0}},4de03908-56f4-4396-a61e-17253afca9ac,{\"B\",0},580c29e2-8af4-4258-882a-7cf8073e61c8,{\"#\",87024738-fc2a-4436-ada1-df79d395c424,{0}},6c4f7074-e7d4-48eb-b31b-132873666262,{\"#\",157fa490-4ce9-11d4-9415-008048da11f9,{1,00000000-0000-0000-0000-000000000000}},6e3a1131-37a3-4da5-8895-572d9d0c9db6,{\"#\",ace3fd07-11b2-477e-ab7f-36f0ea37c8dd,{ace3fd07-11b2-477e-ab7f-36f0ea37c8dd,2}},7ba608f2-e654-42a3-8885-334fe88ca910,{\"#\",12ca4003-ac70-450e-b897-37faf86bd313,0},88149a78-9448-4767-867b-0e650d165d2e,{\"#\",87024738-fc2a-4436-ada1-df79d395c424,{0}},90ae4b5d-e0fd-49ef-a008-d67c1e75038c,{\"B\",0},b02800e9-a8d1-42ab-9a12-f673e92be968,{\"B\",0},c65a541f-0b91-4f33-bc88-fbaaa57f9992,{\"U\"},cf4abea3-37b2-11d4-940f-008048da11f9,{\"#\",87024738-fc2a-4436-ada1-df79d395c424,{0}},cf4abea4-37b2-11d4-940f-008048da11f9,{\"S\",\"\"},d4232326-022b-421e-b6d3-88e418f74327,{\"#\",3b8e6bdd-d648-49d5-af2f-d46d84f87dd5,{3b8e6bdd-d648-49d5-af2f-d46d84f87dd5,1}},e3da683b-c54a-457a-a243-b9b4f9bf76dd,{\"#\",b76a58b9-2a56-4e46-bb31-8e04ad9f31ae,{5004,0}},e6b3f5f3-bdf3-4ad0-bc60-7323b3feb208,{\"U\"},f49e4ced-4033-4e6c-8755-9fbaaccd6078,{\"S\",\"\"},fcf503b8-1c06-454a-970c-06413e64aee5,{\"#\",f2eaae14-91a7-47b9-9d69-097877f41580,{0,0}}}}}": 1,
    "{1,{1,1,{-3},510405d3-2a0c-4fea-960a-7fee59b32f9b,{13,24,1183c14f-f814-49c6-9233-a3c26b3f64cf,{\"#\",9ad557b1-249e-48dc-824b-3e149ecf10a6,{3,0,0}},2723eb98-b4c1-498a-a6f3-70444757902f,{\"#\",98ea8e5a-b586-442b-b944-6e3447734aa7,0},2bbba66b-fabf-4863-8ba3-54b3c64c896e,{\"B\",0},2c8143d5-4248-4c43-8bfb-307c0be2e415,{\"B\",0},33c74a4d-561f-4bc0-9eaa-8d21c893c0a9,{\"#\",ad3615c5-aae6-4725-89be-91827523abd9,{ad3615c5-aae6-4725-89be-91827523abd9,0}},3eaf5a8b-06d6-47b0-ac7d-a9698247f499,{\"U\"},4690ff70-e3fa-4914-9127-6a9acc5fc949,{\"#\",87024738-fc2a-4436-ada1-df79d395c424,{0}},4de03908-56f4-4396-a61e-17253afca9ac,{\"B\",0},580c29e2-8af4-4258-882a-7cf8073e61c8,{\"#\",87024738-fc2a-4436-ada1-df79d395c424,{0}},6c4f7074-e7d4-48eb-b31b-132873666262,{\"#\",157fa490-4ce9-11d4-9415-008048da11f9,{1,00000000-0000-0000-0000-000000000000}},6e3a1131-37a3-4da5-8895-572d9d0c9db6,{\"#\",ace3fd07-11b2-477e-ab7f-36f0ea37c8dd,{ace3fd07-11b2-477e-ab7f-36f0ea37c8dd,2}},7ba608f2-e654-42a3-8885-334fe88ca910,{\"#\",12ca4003-ac70-450e-b897-37faf86bd313,0},88149a78-9448-4767-867b-0e650d165d2e,{\"#\",87024738-fc2a-4436-ada1-df79d395c424,{0}},90ae4b5d-e0fd-49ef-a008-d67c1e75038c,{\"B\",0},9288a8ed-b259-46d0-a8e3-70d87956ff2d,{\"#\",d46ea122-3201-4e5e-bed4-e669c6e463c8,{d46ea122-3201-4e5e-bed4-e669c6e463c8,1}},b02800e9-a8d1-42ab-9a12-f673e92be968,{\"B\",0},c65a541f-0b91-4f33-bc88-fbaaa57f9992,{\"U\"},cf4abea3-37b2-11d4-940f-008048da11f9,{\"#\",87024738-fc2a-4436-ada1-df79d395c424,{0}},cf4abea4-37b2-11d4-940f-008048da11f9,{\"S\",\"\"},d4232326-022b-421e-b6d3-88e418f74327,{\"#\",3b8e6bdd-d648-49d5-af2f-d46d84f87dd5,{3b8e6bdd-d648-49d5-af2f-d46d84f87dd5,1}},e3da683b-c54a-457a-a243-b9b4f9bf76dd,{\"#\",b76a58b9-2a56-4e46-bb31-8e04ad9f31ae,{5004,0}},e6b3f5f3-bdf3-4ad0-bc60-7323b3feb208,{\"U\"},f49e4ced-4033-4e6c-8755-9fbaaccd6078,{\"S\",\"\"},fcf503b8-1c06-454a-970c-06413e64aee5,{\"#\",f2eaae14-91a7-47b9-9d69-097877f41580,{0,0}}}}}": 1,
    "{1,{1,1,{-3},510405d3-2a0c-4fea-960a-7fee59b32f9b,{14,25,1183c14f-f814-49c6-9233-a3c26b3f64cf,{\"#\",9ad557b1-249e-48dc-824b-3e149ecf10a6,{3,0,0}},2723eb98-b4c1-498a-a6f3-70444757902f,{\"#\",98ea8e5a-b586-442b-b944-6e3447734aa7,0},2bbba66b-fabf-4863-8ba3-54b3c64c896e,{\"B\",0},2c8143d5-4248-4c43-8bfb-307c0be2e415,{\"B\",0},33c74a4d-561f-4bc0-9eaa-8d21c893c0a9,{\"#\",ad3615c5-aae6-4725-89be-91827523abd9,{ad3615c5-aae6-4725-89be-91827523abd9,0}},3b10624f-1e3d-495d-8093-25225efc5313,{\"#\",502b7765-f89c-4fd0-924f-0a28d3dc09b7,{502b7765-f89c-4fd0-924f-0a28d3dc09b7,0}},3eaf5a8b-06d6-47b0-ac7d-a9698247f499,{\"U\"},4690ff70-e3fa-4914-9127-6a9acc5fc949,{\"#\",87024738-fc2a-4436-ada1-df79d395c424,{0}},4de03908-56f4-4396-a61e-17253afca9ac,{\"B\",0},580c29e2-8af4-4258-882a-7cf8073e61c8,{\"#\",87024738-fc2a-4436-ada1-df79d395c424,{0}},6c4f7074-e7d4-48eb-b31b-132873666262,{\"#\",157fa490-4ce9-11d4-9415-008048da11f9,{1,00000000-0000-0000-0000-000000000000}},6e3a1131-37a3-4da5-8895-572d9d0c9db6,{\"#\",ace3fd07-11b2-477e-ab7f-36f0ea37c8dd,{ace3fd07-11b2-477e-ab7f-36f0ea37c8dd,2}},7ba608f2-e654-42a3-8885-334fe88ca910,{\"#\",12ca4003-ac70-450e-b897-37faf86bd313,0},88149a78-9448-4767-867b-0e650d165d2e,{\"#\",87024738-fc2a-4436-ada1-df79d395c424,{0}},90ae4b5d-e0fd-49ef-a008-d67c1e75038c,{\"B\",0},9288a8ed-b259-46d0-a8e3-70d87956ff2d,{\"#\",d46ea122-3201-4e5e-bed4-e669c6e463c8,{d46ea122-3201-4e5e-bed4-e669c6e463c8,1}},b02800e9-a8d1-42ab-9a12-f673e92be968,{\"B\",0},c65a541f-0b91-4f33-bc88-fbaaa57f9992,{\"U\"},cf4abea3-37b2-11d4-940f-008048da11f9,{\"#\",87024738-fc2a-4436-ada1-df79d395c424,{0}},cf4abea4-37b2-11d4-940f-008048da11f9,{\"S\",\"\"},d4232326-022b-421e-b6d3-88e418f74327,{\"#\",3b8e6bdd-d648-49d5-af2f-d46d84f87dd5,{3b8e6bdd-d648-49d5-af2f-d46d84f87dd5,1}},e3da683b-c54a-457a-a243-b9b4f9bf76dd,{\"#\",b76a58b9-2a56-4e46-bb31-8e04ad9f31ae,{5006,0}},e6b3f5f3-bdf3-4ad0-bc60-7323b3feb208,{\"U\"},f49e4ced-4033-4e6c-8755-9fbaaccd6078,{\"S\",\"\"},fcf503b8-1c06-454a-970c-06413e64aee5,{\"#\",f2eaae14-91a7-47b9-9d69-097877f41580,{0,0}}}}}": 1,
    "{1,{1,1,{-3},510405d3-2a0c-4fea-960a-7fee59b32f9b,{13,24,1183c14f-f814-49c6-9233-a3c26b3f64cf,{\"#\",9ad557b1-249e-48dc-824b-3e149ecf10a6,{3,0,0}},2723eb98-b4c1-498a-a6f3-70444757902f,{\"#\",98ea8e5a-b586-442b-b944-6e3447734aa7,0},2bbba66b-fabf-4863-8ba3-54b3c64c896e,{\"B\",0},2c8143d5-4248-4c43-8bfb-307c0be2e415,{\"B\",0},33c74a4d-561f-4bc0-9eaa-8d21c893c0a9,{\"#\",ad3615c5-aae6-4725-89be-91827523abd9,{ad3615c5-aae6-4725-89be-91827523abd9,0}},3eaf5a8b-06d6-47b0-ac7d-a9698247f499,{\"U\"},4690ff70-e3fa-4914-9127-6a9acc5fc949,{\"#\",87024738-fc2a-4436-ada1-df79d395c424,{0}},4de03908-56f4-4396-a61e-17253afca9ac,{\"B\",0},580c29e2-8af4-4258-882a-7cf8073e61c8,{\"#\",87024738-fc2a-4436-ada1-df79d395c424,{0}},6c4f7074-e7d4-48eb-b31b-132873666262,{\"#\",157fa490-4ce9-11d4-9415-008048da11f9,{1,00000000-0000-0000-0000-000000000000}},6e3a1131-37a3-4da5-8895-572d9d0c9db6,{\"#\",ace3fd07-11b2-477e-ab7f-36f0ea37c8dd,{ace3fd07-11b2-477e-ab7f-36f0ea37c8dd,2}},7ba608f2-e654-42a3-8885-334fe88ca910,{\"#\",12ca4003-ac70-450e-b897-37faf86bd313,0},88149a78-9448-4767-867b-0e650d165d2e,{\"#\",87024738-fc2a-4436-ada1-df79d395c424,{0}},90ae4b5d-e0fd-49ef-a008-d67c1e75038c,{\"B\",0},9288a8ed-b259-46d0-a8e3-70d87956ff2d,{\"#\",d46ea122-3201-4e5e-bed4-e669c6e463c8,{d46ea122-3201-4e5e-bed4-e669c6e463c8,1}},b02800e9-a8d1-42ab-9a12-f673e92be968,{\"B\",0},c65a541f-0b91-4f33-bc88-fbaaa57f9992,{\"U\"},cf4abea3-37b2-11d4-940f-008048da11f9,{\"#\",87024738-fc2a-4436-ada1-df79d395c424,{0}},cf4abea4-37b2-11d4-940f-008048da11f9,{\"S\",\"\"},d4232326-022b-421e-b6d3-88e418f74327,{\"#\",3b8e6bdd-d648-49d5-af2f-d46d84f87dd5,{3b8e6bdd-d648-49d5-af2f-d46d84f87dd5,1}},e3da683b-c54a-457a-a243-b9b4f9bf76dd,{\"#\",b76a58b9-2a56-4e46-bb31-8e04ad9f31ae,{5006,0}},e6b3f5f3-bdf3-4ad0-bc60-7323b3feb208,{\"U\"},f49e4ced-4033-4e6c-8755-9fbaaccd6078,{\"S\",\"\"},fcf503b8-1c06-454a-970c-06413e64aee5,{\"#\",f2eaae14-91a7-47b9-9d69-097877f41580,{0,0}}}}}": 1,
    "{1,{1,1,{-3},510405d3-2a0c-4fea-960a-7fee59b32f9b,{12,24,1183c14f-f814-49c6-9233-a3c26b3f64cf,{\"#\",9ad557b1-249e-48dc-824b-3e149ecf10a6,{3,0,0}},2723eb98-b4c1-498a-a6f3-70444757902f,{\"#\",98ea8e5a-b586-442b-b944-6e3447734aa7,0},2bbba66b-fabf-4863-8ba3-54b3c64c896e,{\"B\",0},2c8143d5-4248-4c43-8bfb-307c0be2e415,{\"B\",0},33c74a4d-561f-4bc0-9eaa-8d21c893c0a9,{\"#\",ad3615c5-aae6-4725-89be-91827523abd9,{ad3615c5-aae6-4725-89be-91827523abd9,0}},3eaf5a8b-06d6-47b0-ac7d-a9698247f499,{\"U\"},4690ff70-e3fa-4914-9127-6a9acc5fc949,{\"#\",87024738-fc2a-4436-ada1-df79d395c424,{0}},4de03908-56f4-4396-a61e-17253afca9ac,{\"B\",0},580c29e2-8af4-4258-882a-7cf8073e61c8,{\"#\",87024738-fc2a-4436-ada1-df79d395c424,{0}},6c4f7074-e7d4-48eb-b31b-132873666262,{\"#\",157fa490-4ce9-11d4-9415-008048da11f9,{1,00000000-0000-0000-0000-000000000000}},6e3a1131-37a3-4da5-8895-572d9d0c9db6,{\"#\",ace3fd07-11b2-477e-ab7f-36f0ea37c8dd,{ace3fd07-11b2-477e-ab7f-36f0ea37c8dd,2}},7ba608f2-e654-42a3-8885-334fe88ca910,{\"#\",12ca4003-ac70-450e-b897-37faf86bd313,0},88149a78-9448-4767-867b-0e650d165d2e,{\"#\",87024738-fc2a-4436-ada1-df79d395c424,{0}},90ae4b5d-e0fd-49ef-a008-d67c1e75038c,{\"B\",0},9288a8ed-b259-46d0-a8e3-70d87956ff2d,{\"U\"},b02800e9-a8d1-42ab-9a12-f673e92be968,{\"B\",0},c65a541f-0b91-4f33-bc88-fbaaa57f9992,{\"U\"},cf4abea3-37b2-11d4-940f-008048da11f9,{\"#\",87024738-fc2a-4436-ada1-df79d395c424,{0}},cf4abea4-37b2-11d4-940f-008048da11f9,{\"S\",\"\"},d4232326-022b-421e-b6d3-88e418f74327,{\"#\",3b8e6bdd-d648-49d5-af2f-d46d84f87dd5,{3b8e6bdd-d648-49d5-af2f-d46d84f87dd5,1}},e3da683b-c54a-457a-a243-b9b4f9bf76dd,{\"#\",b76a58b9-2a56-4e46-bb31-8e04ad9f31ae,{5004,0}},e6b3f5f3-bdf3-4ad0-bc60-7323b3feb208,{\"U\"},f49e4ced-4033-4e6c-8755-9fbaaccd6078,{\"S\",\"\"},fcf503b8-1c06-454a-970c-06413e64aee5,{\"#\",f2eaae14-91a7-47b9-9d69-097877f41580,{0,0}}}}}": 1
};
var TS_STANDARD_XML = ["<StandardAttributes>","\t<xr:StandardAttribute name=\"LineNumber\">","\t\t<xr:LinkByType/>","\t\t<xr:FillChecking>DontCheck</xr:FillChecking>","\t\t<xr:MultiLine>false</xr:MultiLine>","\t\t<xr:FillFromFillingValue>false</xr:FillFromFillingValue>","\t\t<xr:CreateOnInput>Auto</xr:CreateOnInput>","\t\t<xr:TypeReductionMode>TransformValues</xr:TypeReductionMode>","\t\t<xr:MaxValue xsi:nil=\"true\"/>","\t\t<xr:ToolTip/>","\t\t<xr:ExtendedEdit>false</xr:ExtendedEdit>","\t\t<xr:Format/>","\t\t<xr:ChoiceForm/>","\t\t<xr:QuickChoice>Auto</xr:QuickChoice>","\t\t<xr:ChoiceHistoryOnInput>Auto</xr:ChoiceHistoryOnInput>","\t\t<xr:EditFormat/>","\t\t<xr:PasswordMode>false</xr:PasswordMode>","\t\t<xr:DataHistory>Use</xr:DataHistory>","\t\t<xr:MarkNegatives>false</xr:MarkNegatives>","\t\t<xr:MinValue xsi:nil=\"true\"/>","\t\t<xr:Synonym/>","\t\t<xr:Comment/>","\t\t<xr:FullTextSearch>Use</xr:FullTextSearch>","\t\t<xr:ChoiceParameterLinks/>","\t\t<xr:FillValue xsi:nil=\"true\"/>","\t\t<xr:Mask/>","\t\t<xr:ChoiceParameters/>","\t</xr:StandardAttribute>","</StandardAttributes>"];

function unpackExternal(bytes, opts) {
    opts = opts || {};
    var cf = C.openCf(bytes), box = cf.payload, notes = [], files = {};
    var raw = {};
    return box.loadAll({ compression: 'auto', inflateRaw: opts.inflateRaw }).then(function (list) {
        list.forEach(function (r) { raw[r.name] = r.data; });
        /* the export of the platform asked for; by default the one that saved the file */
        var storedVersion = raw.version ? fileVersion(raw.version) : 0;
        var format = String(opts.format || (storedVersion >= 80504 ? '854' : storedVersion >= 80500 ? '85' : '83'));
        if (!['83', '85', '854'].includes(format)) throw new Error('Неизвестный формат внешнего объекта: ' + format);
        if (storedVersion >= 80504 && format !== '854') throw new Error('Внешний объект 8.5.4 требует формат выгрузки 854.');
        curV85 = format !== '83';
        curXmlVersion = format === '854' ? '2.22' : curV85 ? '2.21' : '2.20';
        /* the export of whom: ibcmd (by default) keeps what refers to a configuration the file is not in, Designer drops it */
        curDesigner = opts.like === 'designer';
        /* a file saved by 8.5 read by 8.3.27: what 8.3.27 has no name for in such a file is left out (Diadoc 4.27, 80501) */
        curNewerFile = !curV85 && storedVersion >= 80500;
        var tplOpts = { format: format, v85: curV85, version: curXmlVersion };
        function text(name) { if (!raw[name]) throw new Error('Нет потока ' + name); return utf8(raw[name]); }
        var mainId = parse(text('root'))[1];
        var main = parse(text(mainId));
        var classId = main[3][0], kind = CLASS[classId];
        if (!kind) throw new Error('Неизвестный вид объекта ' + classId);
        var body = main[3][1][1];
        var head = nameBlock(body[3][1]);
        var GROUP = GROUPS[kind], knownGroups = opts.requireComplete ? new Set(Object.values(GROUP)) : null;
        var groups = {};
        for (var g = 3; g < main[3][1].length; g++) {
            var gr = main[3][1][g];
            if (knownGroups && (!Array.isArray(gr) || !knownGroups.has(gr[0]) || Object.hasOwn(groups, gr[0]))) {
                notes.push(kind + ': неизвестная или повторная группа метаданных ' + (Array.isArray(gr) ? gr[0] : g));
                return { name: head.name, kind: kind, format: format, files: files, notes: notes };
            }
            if (Array.isArray(gr)) groups[gr[0]] = gr;
        }
        function ids(gid) { var gr = groups[gid]; return gr ? gr.slice(2) : []; }
        var name = head.name, out = opts.name || name, base = out + '/';
        var info = objectInfo(main);
        /* the configuration the file refers to (web/v8-metadata-context.js): its types get their names, as Designer
         * writes them from a base that has the configuration; without it a type stays by its id */
        if (opts.context && opts.context.types) {
            var contextTypes = opts.context.types, ownBare = {};
            Object.keys(info.types).forEach(function (id) { ownBare[id] = info.types[id].replace(/^cfg:/, ''); });
            Object.keys(contextTypes).forEach(function (id) { if (!info.types[id]) info.types[id] = 'cfg:' + contextTypes[id]; });
            tplOpts.types = Object.assign({}, contextTypes, ownBare);
        }

        /* forms and templates: their descriptors */
        var forms = ids(GROUP.FORMS).map(function (id) { return formDescriptor(id, parse(text(id)), notes); });
        var formName = {};
        forms.forEach(function (f) { formName[f.id] = f.name; });
        info.formNames = formName;
        var templates = ids(GROUP.TEMPLATES).map(function (id) { return templateDescriptor(id, parse(text(id))); });

        /* the object */
        var x = new Xml(0);
        x.raw('<MetaDataObject ' + mdNs() + '>');
        x.depth = 1;
        x.open(kind, ['uuid', mainId]).open('InternalInfo').open('xr:ContainedObject')
            .leaf('xr:ClassId', classId).leaf('xr:ObjectId', head.id).close('xr:ContainedObject');
        x.open('xr:GeneratedType', ['name', kind + 'Object.' + name, 'category', 'Object'])
            .leaf('xr:TypeId', body[1]).leaf('xr:ValueId', body[2]).close('xr:GeneratedType');
        x.close('InternalInfo');
        x.open('Properties').leaf('Name', name).local('Synonym', head.synonym).leaf('Comment', head.comment);
        var templateName = {};
        templates.forEach(function (t) { templateName[t.id] = t.name; });
        var props = PROPS[kind].slice();
        /* 8.5 keeps one more form of a report in the object's record, as its last element */
        if (curV85 && kind === 'ExternalReport') props.splice(6, 0, ['AuxiliaryVariantForm', 13, 'form']);
        props.forEach(function (p) {
            var id = body[p[1]], v = '';
            if (id && id !== NIL) {
                /* a common form of the configuration the file is not in: as a storage, Designer empty (Отчет_ВедомостьПоРезервуНаОтпуск),
                 * ibcmd its id (Отчет_ИнвентаризацияРезерваНаОтпуск, НовыйОтчетПоПрекурсорамПоДатеОтгрузки) */
                if (p[2] === 'form') v = formName[id] ? kind + '.' + name + '.Form.' + formName[id] : curDesigner ? '' : id;
                else if (p[2] === 'template') v = templateName[id] ? kind + '.' + name + '.Template.' + templateName[id] : id;
                /* a storage of a configuration the file is not in: Designer 8.3.27 and 8.5 dumping it in another base leave it empty
                 * (16 of 16 reports of AT, АнализЗаказовПоставщику on both platforms), ibcmd gives its id (Отчет_ПоЗатратамПоСчетам) */
                // Old reports may have a quoted value in this slot instead of a storage reference.
                else if (typeof id === 'string') v = curDesigner ? '' : id;
            }
            x.leaf(p[0], v);
        });
        x.close('Properties');
        var children = [];
        var FXm = root.V8FormExport || (typeof require === 'function' ? require('./v8-form-export.js') : null);
        var attrs = groupRecords(groups[GROUP.ATTRIBUTES]), sections = groupRecords(groups[GROUP.TABULAR]);
        forms.forEach(function (f) { children.push(['Form', f.name]); });
        templates.forEach(function (t) { children.push(['Template', t.name]); });
        if (children.length || attrs.length || sections.length) {
            x.open('ChildObjects');
            attrs.forEach(function (a) { attributeXml(x, a[0][1], info, FXm, false, notes); });
            sections.forEach(function (s) { tabularSectionXml(x, s, info, FXm, notes); });
            children.forEach(function (c) { x.leaf(c[0], c[1]); });
            x.close('ChildObjects');
        } else x.leaf('ChildObjects', '');
        x.close(kind);
        x.depth = 0;
        x.raw('</MetaDataObject>');
        files[out + '.xml'] = document(x.text());

        /* the object module */
        if (raw[head.id + '.0']) {
            var m = moduleText(raw[head.id + '.0']);
            if (m != null) files[base + 'Ext/ObjectModule.bsl'] = m;
            else files[base + 'Ext/ObjectModule.bin'] = raw[head.id + '.0'];
        }
        if (raw[head.id + '.1']) { addHelp(files, base + 'Ext/', raw[head.id + '.1'], notes, curXmlVersion); stdHelpPictures(files, base + 'Ext/'); }

        forms.forEach(function (f) {
            var content = raw[f.id + '.0'];
            if (content) f.managed = managedContent(content);
            files[base + 'Forms/' + f.name + '.xml'] = content ? withFormType(f.xml, f.managed) : f.xml;
            if (!content) return;
            if (raw[f.id + '.1']) { addHelp(files, base + 'Forms/' + f.name + '/Ext/', raw[f.id + '.1'], notes, curXmlVersion); stdHelpPictures(files, base + 'Forms/' + f.name + '/Ext/'); }
            /* an ordinary form is kept as the platform's own stream */
            if (!f.managed) { files[base + 'Forms/' + f.name + '/Ext/Form.bin'] = ordinaryFormFile(content, curDesigner); return; }
            try {
                var form = formContent(utf8(content));
                if (form.module) files[base + 'Forms/' + f.name + '/Ext/Form/Module.bsl'] = BOM + form.module;
                var FX = root.V8FormExport || (typeof require === 'function' ? require('./v8-form-export.js') : null);
                if (FX) {
                    var fx = FX.formXml(form.tree, formOptions(info));
                    files[base + 'Forms/' + f.name + '/Ext/Form.xml'] = fx.text;
                    (fx.files || []).forEach(function (pf) { files[base + 'Forms/' + f.name + '/Ext/Form/' + pf.path] = pf.data; });
                    fx.notes.forEach(function (n) { notes.push('Форма ' + f.name + ': ' + n); });
                }
            } catch (e) { notes.push('Форма ' + f.name + ': ' + e.message); }
        });
        templates.forEach(function (t) {
            var templatePath = base + 'Templates/' + t.name;
            files[templatePath + '.xml'] = t.xml;
            var content = raw[t.id + '.0'];
            if (!content) return;
            var captureChartIds = opts.onSpreadsheetChartIds && function (ids) {
                opts.onSpreadsheetChartIds(templatePath + '/Ext/Template.xml', ids);
            };
            var captureObjects = opts.onSpreadsheetObjects && function (objects) {
                opts.onSpreadsheetObjects(templatePath + '/Ext/Template.xml', objects);
            };
            var out = templateContent(t, content, notes, { ...tplOpts, onSpreadsheetChartIds: captureChartIds, onSpreadsheetObjects: captureObjects });
            [].concat(out || []).forEach(function (o) { files[templatePath + '/Ext/' + o.file] = o.data; });
        });
        var objectPath = kind + '.' + name, helpNames = Object.create(null);
        helpNames[mainId] = helpNames[head.id] = objectPath;
        forms.forEach(function (f) { helpNames[f.id] = objectPath + '.Form.' + f.name; });
        templates.forEach(function (t) { helpNames[t.id] = objectPath + '.Template.' + t.name; });
        Object.keys(files).forEach(function (file) {
            if (opts.platformModuleLineEndings) files[file] = platformModuleText(file, files[file]);
            if (!/\/Ext\/Help\/[^/]+\.html$/.test(file) || typeof files[file] !== 'string') return;
            files[file] = rewriteHtmlReferences(files[file], function (value) { return metadataHelpReference(value, helpNames); });
        });
        return { name: name, kind: kind, format: format, files: files, notes: notes };
    });
}

/* The format of the export follows the file's compatibility mode (the stream
 * `version`: {216,0,{80327,0}} is 8.3.27, {80501,0} 8.5.1): 8.5 writes version
 * 2.21 or 2.22 and the palette namespace on every root. Set per unpacking. */
var curV85 = false;
var curXmlVersion = '2.20';
var curNewerFile = false;
var curDesigner = false;   // unpackExternal: opts.like === "designer"
function mdNs() {
    if (!curV85) return MD_NS;
    return MD_NS.replace(' xmlns:style=', ' xmlns:pal="http://v8.1c.ru/8.1/data/ui/colors/palette" xmlns:style=').replace('version="2.20"', 'version="' + curXmlVersion + '"');
}
function fileVersion(bytes) {
    try {
        var v = parse(utf8(bytes));
        return Number(v[0][2][0]) || 0;
    } catch (e) { return 0; }
}

var UI_MODE = { 0: 'Any', 1: 'Taxi', 2: 'Version85' };
var USE_PURPOSE_TYPE = '1708fdaa-cbce-4289-b373-07a5a74bee91';

/* Forms/<Name>.xml */
function formDescriptor(id, v, notes) {
    var descriptor = v[1][1], inner = descriptor[1];
    /* The 7/3 ordinary form stores the name block itself at index 1. */
    var ordinary = descriptor[0] === '7' && descriptor.length === 3 && inner[0] === '0' && inner.length === 5;
    var head = nameBlock(ordinary ? inner : inner[1]);
    var managed = !ordinary && inner[3] === '1';
    var x = new Xml(0);
    x.raw('<MetaDataObject ' + mdNs() + '>');
    x.depth = 1;
    x.open('Form', ['uuid', id]).open('Properties').leaf('Name', head.name).local('Synonym', head.synonym).leaf('Comment', head.comment);
    x.leaf('FormType', managed ? 'Managed' : 'Ordinary');
    x.leaf('IncludeHelpInContents', (ordinary ? descriptor[2] : inner[2]) === '1' ? 'true' : 'false');
    // The older records have no purpose list and implicitly allow both application types.
    var defaultPurposes = ordinary || inner[0] === '9' && inner.length === 4;
    var purposes = defaultPurposes ? ['1', '2'] : Array.isArray(inner[4])
        ? inner[4].slice(1).map(function (p) { return p[1] === USE_PURPOSE_TYPE ? p[2] : null; }) : [];
    if (purposes.length) {
        x.open('UsePurposes');
        purposes.forEach(function (code) {
            /* a value of another type than the purpose's (Sbis: Transport, …be92): ibcmd writes it as nil */
            if (code === null) { x.leaf('v8:Value', null, ['xsi:nil', 'true']); return; }
            x.leaf('v8:Value', code === '1' ? 'PlatformApplication' : code === '2' ? 'MobilePlatformApplication' : 'Unknown' + code, ['xsi:type', 'app:ApplicationUsePurpose']);
        });
        x.close('UsePurposes');
    } else x.leaf('UsePurposes', '');
    /* 8.5: the record has one more element, the interface compatibility mode */
    /* a record from before 8.5 does not hold it: the 8.5 export says Any */
    if (curV85) {
        var mode = ordinary ? undefined : inner[5];
        if (mode !== undefined && !Object.hasOwn(UI_MODE, mode)) notes?.push('Форма ' + head.name + ': UseInInterfaceCompatibilityMode ' + mode);
        x.leaf('UseInInterfaceCompatibilityMode', UI_MODE[mode] || 'Any');
    }
    x.local('ExtendedPresentation', localString(descriptor[2]));
    x.close('Properties').close('Form');
    x.depth = 0;
    x.raw('</MetaDataObject>');
    return { id: id, name: head.name, managed: managed, xml: document(x.text()) };
}

/* The kind of a form is its content: a managed form is the text of a list,
 * an ordinary one the platform's own container. The descriptor's flag does not
 * say it in the old records (8.2 and earlier: {9,...} and {7,...}). */
function managedContent(bytes) {
    var k = bytes && bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf ? 3 : 0;
    return !!bytes && bytes[k] === 0x7b;
}
/* The descriptor's FormType set to the kind of its content (put after Comment when absent). */
function withFormType(xml, managed) {
    var tag = '<FormType>' + (managed ? 'Managed' : 'Ordinary') + '</FormType>';
    if (/<FormType>[^<]*<\/FormType>/.test(xml)) return xml.replace(/<FormType>[^<]*<\/FormType>/, tag);
    var nl = xml.indexOf('\r\n') >= 0 ? '\r\n' : '\n';
    return xml.replace(/(\n([ \t]*)<Comment(?:\/>|>[^<]*<\/Comment>))/, function (all, line, pad) { return line + nl + pad + tag; });
}

/* Templates/<Name>.xml */
function templateDescriptor(id, v) {
    var inner = v[1];                // The name block follows the type in both descriptor versions.
    var head = nameBlock(inner[2]);
    var type = TEMPLATE_TYPE[inner[1]] || ('Unknown' + inner[1]);
    var x = new Xml(0);
    x.raw('<MetaDataObject ' + mdNs() + '>');
    x.depth = 1;
    x.open('Template', ['uuid', id]).open('Properties').leaf('Name', head.name).local('Synonym', head.synonym).leaf('Comment', head.comment)
        .leaf('TemplateType', type).close('Properties').close('Template');
    x.depth = 0;
    x.raw('</MetaDataObject>');
    return { id: id, name: head.name, type: type, xml: document(x.text()) };
}

/* ---- DCS: the stored schema is XDTO-serialized (a wrapper, a namespace
 * declared on each node, each settings variant a separate document after the
 * schema); the export has one root with the usual prefixes. */
var DCS_NS = [['', 'http://v8.1c.ru/8.1/data-composition-system/schema'], ['dcscom', 'http://v8.1c.ru/8.1/data-composition-system/common'],
    ['dcscor', 'http://v8.1c.ru/8.1/data-composition-system/core'], ['dcsset', 'http://v8.1c.ru/8.1/data-composition-system/settings'],
    ['v8', 'http://v8.1c.ru/8.1/data/core'], ['v8ui', 'http://v8.1c.ru/8.1/data/ui'], ['xs', 'http://www.w3.org/2001/XMLSchema'],
    ['xsi', 'http://www.w3.org/2001/XMLSchema-instance']];
/* Rewrites one stored document with the canonical prefixes. `root` is the
 * element that becomes the export's: for the schema its first child's
 * content, for settings the document element renamed `dcsset:settings`. */
var DCS_AREA_NAMESPACE = 'http://v8.1c.ru/8.1/data-composition-system/area-template';
function dcsRewrite(s, settings, v85, legacy) {
    var canon = {};
    DCS_NS.forEach(function (p) { canon[p[1]] = p[0]; });
    if (legacy) canon[DCS_AREA_NAMESPACE] = 'dcsat';
    var NL = String.fromCharCode(13, 10), TAB = String.fromCharCode(9);
    var rootTag = '<DataCompositionSchema' + DCS_NS.map(function (p) { return ' xmlns' + (p[0] ? ':' + p[0] : '') + '="' + p[1] + '"'; }).join('') + '>';
    var scopes = [{ '': '', xml: 'http://www.w3.org/XML/1998/namespace' }], out = [], skipClose = [], rootDone = false, plainSchema = false;
    var re = /<(\/?)([^\s>\/!?]+)((?:\s+[^\s=>\/]+\s*=\s*"[^"]*")*)\s*(\/?)>|<[?!][^>]*>|([^<]+)/g, m;
    function resolve(prefix) { for (var k = scopes.length - 1; k >= 0; k--) if (prefix in scopes[k]) return scopes[k][prefix]; return null; }
    function canonName(name, isAttr) {
        var c = name.indexOf(':'), pre = c < 0 ? '' : name.slice(0, c), local = c < 0 ? name : name.slice(c + 1);
        if (isAttr && c < 0) return name;
        var uri = resolve(pre);
        if (uri != null && uri in canon) return canon[uri] ? canon[uri] + ':' + local : local;
        return name;
    }
    function canonQName(val) {
        var cc = val.indexOf(':');
        if (cc < 0) { var du = resolve(''); return du != null && du in canon && canon[du] ? canon[du] + ':' + val : val; }
        if (cc === 0) return val;
        var uri = resolve(val.slice(0, cc));
        return uri != null && uri in canon && canon[uri] ? canon[uri] + ':' + val.slice(cc + 1) : val;
    }
    while ((m = re.exec(s))) {
        if (m[5] !== undefined) {
            var tx = m[5];
            /* only the layout whitespace is re-indented, never the text */
            if (!/\S/.test(tx)) {
                tx = settings ? tx.split(NL).join(NL + TAB + TAB) : plainSchema ? tx : tx.split(NL + TAB).join(NL);
            } else if (/^v8:Type(?:Set)?$/.test(skipClose[skipClose.length - 1])) {
                tx = tx.replace(/^(\s*)([\w.-]+:[^\s]+)(\s*)$/, function (_, start, value, end) {
                    return start + canonQName(value) + end;
                });
            }
            out.push(tx); continue;
        }
        if (m[2] === undefined) continue;
        if (m[1]) {
            var top = skipClose.pop();
            scopes.pop();
            if (top !== 'skip') out.push('</' + top + '>');
            continue;
        }
        var scope = {}, attrs = [], ar = /\s+([^\s=>\/]+)\s*=\s*"([^"]*)"/g, a;
        while ((a = ar.exec(m[3]))) {
            if (a[1] === 'xmlns') scope[''] = a[2];
            else if (a[1].slice(0, 6) === 'xmlns:') scope[a[1].slice(6)] = a[2];
            else attrs.push([a[1], a[2]]);
        }
        scopes.push(scope);
        if (!settings && m[2] === 'SchemaFile') { skipClose.push('skip'); continue; }
        if (!settings && /^(?:dataCompositionSchema|DataCompositionSchema)$/.test(m[2]) && !rootDone) {
            rootDone = true;
            plainSchema = m[2] === 'DataCompositionSchema';
            if (m[4]) { out.push(rootTag.slice(0, -1) + '/>'); scopes.pop(); }
            else { out.push(rootTag); skipClose.push('DataCompositionSchema'); }
            continue;
        }
        var name = canonName(m[2], false);
        var text = '<' + (settings && !rootDone ? 'dcsset:settings' : name);
        /* 8.5 adds the palette to settings that carry their own display namespaces. */
        var declaresDisplay = (name === 'settings' || name === 'dcsset:settings') &&
            ['style', 'sys', 'web', 'win'].every(function (p) { return Object.hasOwn(scope, p); });
        if (v85 && (declaresDisplay || settings && !rootDone && Object.keys(scope).some(function (p) { return !(scope[p] in canon); })) &&
            !Object.keys(scope).some(function (p) { return scope[p] === 'http://v8.1c.ru/8.1/data/ui/colors/palette'; }))
            text += ' xmlns:pal="http://v8.1c.ru/8.1/data/ui/colors/palette"';
        if (settings && !rootDone) { rootDone = true; name = 'dcsset:settings'; }
        Object.keys(scope).forEach(function (p) {
            if (legacy && scope[p] === DCS_AREA_NAMESPACE) text += ' xmlns:dcsat="' + DCS_AREA_NAMESPACE + '"';
            else if (!(scope[p] in canon) && (p !== '' || scope[p] !== '')) {
                text += ' xmlns' + (p ? ':' + p : '') + '="' + scope[p] + '"';
            }
        });
        var parent = skipClose[skipClose.length - 1];
        if (legacy && name === 'dcscor:item' &&
            (/^(dcsset:outputParameters|dcsset:appearance)$/.test(parent) ||
                parent === 'dcscor:item' && skipClose.indexOf('dcsset:outputParameters') >= 0) &&
            !attrs.some(function (at) { return at[0] === 'xsi:type'; })) {
            attrs.push(['xsi:type', 'dcsset:SettingsParameterValue']);
        }
        attrs.forEach(function (at) {
            text += ' ' + canonName(at[0], true) + '="' + (at[0] === 'xsi:type' || at[0] === 'ref' && /^d\d+p\d+:/.test(at[1]) ? canonQName(at[1]) : at[1]) + '"';
        });
        if (m[4]) { text += '/>'; scopes.pop(); } else skipClose.push(name);
        out.push(text + (m[4] ? '' : '>'));
    }
    var body = out.join('').replace(/^\s+|\s+$/g, '');
    return settings ? TAB + TAB + body : body;
}
/* Stored type descriptions list primitive names separately from UUIDs. The
 * readable schema merges named types by UUID and then writes type sets. */
var DCS_PRIMITIVE_TYPE_IDS = {
    'xs:boolean': '5d4125ad-f6e7-4313-be32-f71d0ab60915',
    'xs:string': '9b6abf8b-0173-48e5-b0a0-83b21fcf63c5',
    'xs:dateTime': 'aae38c48-a877-411c-a6d3-fbaa1f83c4bd',
    'xs:decimal': 'b0be78f2-0ee6-4d31-a3bb-77dd32ba5bec',
    'v8:Null': 'af40a278-63bc-478e-91a8-19e0d16b10b5'
};
function dcsTypeLines(lines, tables, ownTypes) {
    var typeLine = /^(\t*)<v8:(Type|TypeId|TypeSet)(?: [^>]*)?>([^<]+)<\/v8:\2>$/;
    var platformIds = Object.create(null);
    Object.keys(tables.platform).forEach(function (id) { platformIds[tables.platform[id]] = id; });
    function entry(line, match) {
        var tabs = match[1], tag = match[2], value = match[3];
        if (tag === 'TypeSet') return { line: line, set: true };
        if (tag === 'Type') return { line: line, id: DCS_PRIMITIVE_TYPE_IDS[value] || platformIds[value] };
        var own = ownTypes && ownTypes[value], set = tables.byTypeId(tables.sets, value);
        if (own && /^DefinedType\./.test(own)) own = null; // Defined types keep their UUID in schemas.
        if (own || set) {
            var isSet = !own || /^Characteristic\./.test(own);
            var prefix = 'd' + (tabs.length + 1) + 'p1';
            var element = 'v8:' + (isSet ? 'TypeSet' : 'Type');
            return { line: tabs + '<' + element + ' xmlns:' + prefix + '="http://v8.1c.ru/8.1/data/enterprise/current-config">' +
                prefix + ':' + (own || set.slice(4)) + '</' + element + '>', id: value, set: isSet };
        }
        var platform = tables.byTypeId(tables.platform, value);
        return platform ? { line: tabs + '<v8:Type>' + platform + '</v8:Type>', id: value } : { line: line };
    }
    for (var i = 0; i < lines.length; i++) {
        var match = typeLine.exec(lines[i]);
        if (!match) continue;
        var j = i, entries = [], hasId = false, tabs = match[1];
        do {
            hasId = hasId || match[2] === 'TypeId';
            entries.push(entry(lines[j++], match));
            match = typeLine.exec(lines[j]);
        } while (match && match[1] === tabs);
        if (ownTypes && hasId && entries.every(function (e) { return e.id || e.set; })) {
            entries.sort(function (a, b) {
                if (a.set || b.set) return Number(!!a.set) - Number(!!b.set);
                return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
            });
        }
        entries.forEach(function (e, k) { lines[i + k] = e.line; });
        i = j - 1;
    }
    return lines;
}

/* The stream begins with a header, then the schema and its settings documents. */
/* an absolute font the schema stores without its scale: the export writes scale="100" (Бух3: 109 schemas carry it, none lacks it) */
function fontScale(s, compatibility) {
    var omitDefault = compatibility > 0 && compatibility < 80307;
    return s.replace(/<!--[^]*?-->|<!\[CDATA\[[^]*?\]\]>|<[\w:]+ xsi:type="v8ui:Font"[^<>]* kind="Absolute"[^<>]*>/g, function (font) {
        if (font[1] === '!') return font;
        // Old schema compatibility omits the default scale, even if it was stored explicitly.
        if (omitDefault) return font.replace(/ scale="100"(?=\s|\/?>)/, '');
        return / scale="/.test(font) ? font : font.replace(/\/?>$/, ' scale="100"$&');
    });
}
function legacySettingsVariant(body, v85, scriptVariant, nl) {
    return body.replace(/^\t<defaultSettings((?: [\w:]+="[^"]*")*)(?:\/>|>([^]*?)^\t<\/defaultSettings>)/m,
        function (all, declarations, contents) {
            var name = scriptVariant === 'English' ? 'Default' : 'Основной';
            if (v85 && declarations.indexOf(' xmlns:pal=') < 0) {
                declarations = ' xmlns:pal="http://v8.1c.ru/8.1/data/ui/colors/palette"' + declarations;
            }
            var namespaces = declarations.match(/ [\w:]+="[^"]*"/g) || [];
            var settings = '\t\t<dcsset:settings' + namespaces.sort().join('');
            settings += contents?.trim() ? '>' + contents.replace(/<!--[^]*?-->|<!\[CDATA\[[^]*?\]\]>|(^|>)([\t\r\n ]+)(?=<)/g,
                function (all, start, whitespace) {
                    if (whitespace === undefined) return all;
                    return start + whitespace.replace(/\r?\n(?=\t)/g, function (line) { return line + '\t'; });
                }) + '\t\t</dcsset:settings>' : '/>';
            return ['\t<settingsVariant>', '\t\t<dcsset:name>' + name + '</dcsset:name>',
                '\t\t<dcsset:presentation xsi:type="xs:string">Основной</dcsset:presentation>',
                settings, '\t</settingsVariant>'].join(nl);
        });
}
/* A schema stored without settings: the export always writes its default variant (4483 of 4483 schemas of six configurations have one). */
function defaultSettingsVariant(body, v85, scriptVariant, nl) {
    if (/^\t<settingsVariant[\s\/>]/m.test(body)) return body;
    body = body.replace(/(<DataCompositionSchema(?:\s[^<>]*?)?)\s*\/>\s*$/, '$1>' + nl + '</DataCompositionSchema>');
    var at = body.lastIndexOf('</DataCompositionSchema>');
    if (at < 0) return body;
    var namespaces = ['style="http://v8.1c.ru/8.1/data/ui/style"', 'sys="http://v8.1c.ru/8.1/data/ui/fonts/system"',
        'web="http://v8.1c.ru/8.1/data/ui/colors/web"', 'win="http://v8.1c.ru/8.1/data/ui/colors/windows"'];
    if (v85) namespaces.unshift('pal="http://v8.1c.ru/8.1/data/ui/colors/palette"');
    var variant = legacySettingsVariant('\t<defaultSettings' + namespaces.map(function (n) { return ' xmlns:' + n; }).join('') + '/>', v85, scriptVariant, nl);
    return body.slice(0, at).replace(/\s+$/, '') + nl + variant + nl + body.slice(at);
}
function dcsNormalize(s, opts) {
    var v85 = !!(opts && opts.v85);
    var NL = String.fromCharCode(13, 10), TAB = String.fromCharCode(9);
    var parts = s.split('<?xml').filter(function (p) { return p.indexOf('>') >= 0; }).map(function (p) { return '<?xml' + p; });
    var head = '<?xml version="1.0" encoding="UTF-8"?>' + NL;
    var legacy = parts.length === 1 && /<DataCompositionSchema[\s>]/.test(parts[0]) &&
        /^\t<defaultSettings[\s/>]/m.test(parts[0]) && !/^\t<settingsVariant[\s>]/m.test(parts[0]);
    var body = dcsRewrite(parts[0], false, v85, legacy);
    if (legacy) body = normalizeSystemFontKind(legacySettingsVariant(body, v85, opts?.scriptVariant, NL));
    var variants = parts.slice(1).filter(function (p) { return p.indexOf('<Settings') >= 0 && p.indexOf('<SchemaFile') < 0; }).map(function (p) {
        return dcsRewrite(p, true, v85);
    });
    /* the schema's templates are a document of their own after the settings: they go before the first variant */
    parts.slice(1).forEach(function (p) {
        if (p.indexOf('<SchemaFile') < 0 || !/<(template|groupTemplate|groupHeaderTemplate|fieldTemplate|totalFieldsTemplate)[ >]/.test(p)) return;
        /* a cell names its appearance by index in the list after the schema */
        var looks = [];
        p = p.replace(/\s*<appearance xmlns="http:\/\/v8\.1c\.ru\/8\.1\/data-composition-system\/area-template"[^>]*?(?:\/>|>([\s\S]*?)<\/appearance>)/g, function (m, look) { looks.push(look || ''); return ''; });
        p = p.replace(/(\t*)<dcsat:appIndex>(\d+)<\/dcsat:appIndex>/g, function (m, tabs, n) {
            var look = looks[+n];
            if (look === undefined) return m;
            var lines = look.replace(/\s+$/, '').split(/\r?\n/).filter(function (l) { return l.trim(); }).map(function (l) { return tabs + l.replace(/^\t/, ''); });
            return lines.length ? tabs + '<dcsat:appearance>' + NL + lines.join(NL) + NL + tabs + '</dcsat:appearance>' : '';
        });
        // Keep the contents between the schema wrapper tags, including a
        // value whose closing tag starts at column zero after a line break.
        var rewritten = dcsRewrite(p, false);
        var opening = rewritten.indexOf('<DataCompositionSchema');
        var start = opening < 0 ? -1 : rewritten.indexOf('>', opening) + 1;
        var end = rewritten.lastIndexOf('</DataCompositionSchema>');
        var inner = start > 0 && end > start ? rewritten.slice(start, end).replace(/^\r?\n|\s+$/g, '') : '';
        var at = body.indexOf(NL + TAB + '<settingsVariant>');
        if (at < 0) at = body.lastIndexOf(NL + '</DataCompositionSchema>');
        if (inner && at >= 0) body = body.slice(0, at) + NL + inner + body.slice(at);
    });
    /* every settingsVariant gets its settings after the presentation */
    var vi = 0;
    var closeVariant = NL + TAB + '</settingsVariant>';
    body = body.split(closeVariant).map(function (chunk, k, all) {
        return k < all.length - 1 ? chunk + (variants[vi] ? NL + variants[vi++] : '') + closeVariant : chunk;
    }).join('');
    /* empty collections the export does not write */
    body = body.split(NL).filter(function (line) {
        return !/^\t*<(appearance|inputParameters|dcsset:outputParameters|dcsat:appearance|dcsset:dataParameters|dcsset:order)\/>$/.test(line);
    }).join(NL);
    /* a table's own selection and appearance left empty after its rows */
    body = body.replace(/^((\t*)<\/dcsset:(?:row|column)>\r?\n)((?:\2<dcsset:(?:selection|conditionalAppearance)\/>\r?\n)+)/gm, '$1');
    if (/&(?:quot|apos);/.test(body) || /^[^<]*[^<>/"?\]-]>/m.test(body)) body = plainText(body);
    body = body.replace(/<calculatedField>[\s\S]*?<\/calculatedField>/g, function (field) {
        return field.replace(/<appearance>([\s\S]*?)<\/appearance>/g, function (all, items) {
            var format = /^([ \t]*<dcscor:item xsi:type="dcsset:SettingsParameterValue">\r?\n)[ \t]*<dcscor:use>(true|false)<\/dcscor:use>\r?\n([ \t]*<dcscor:parameter>(?:Format|Формат)<\/dcscor:parameter>\r?\n[ \t]*<dcscor:value xsi:type="xs:string")(\/>|>[^<]*<\/dcscor:value>)(\r?\n[ \t]*<\/dcscor:item>\r?\n)/gm;
            // The default format of a calculated field leaves an empty appearance.
            var kept = items.replace(format, function (item, head, use, parameter, value, end) {
                if (use === 'true') return head + parameter + value + end;
                return value === '/>' ? '' : item;
            });
            return kept === items ? all : kept.trim() ? '<appearance>' + kept + '</appearance>' : '<appearance/>';
        });
    });
    /* settings and a table cell left with nothing close themselves (конфигурация А's report templates) */
    body = body.replace(/<(dcsset:settings|settings|dcsat:tableCell)((?: [^>]*[^\/>])?)>(?:[ \t]*\r?\n)+[ \t]*<\/\1>/g, '<$1$2/>');
    body = body.replace(/(<\/dcsat:item>\r?\n)(?:[ \t]*\r?\n)+(?=[ \t]*<\/dcsat:tableCell>)/g, '$1');
    body = body.replace(/<(dcsset:item xsi:type="dcsset:StructureItemTable")>[\t\r\n ]*<\/dcsset:item>/g, '<$1/>');
    body = body.replace(/<(dcscor:value xsi:type="v8:LocalStringType")>\s*<v8:item>\s*<v8:lang>[^<]+<\/v8:lang>\s*<v8:content\/>\s*<\/v8:item>\s*<\/dcscor:value>/g, '<$1/>');
    /* a colour of the style by its name */
    var gn = (opts && opts.names) || {};
    var FX = root.V8FormExport || (typeof require === 'function' ? require('./v8-form-export.js') : null);
    var standardPictures = FX?._?.tables?.STD_PICTURE_UUID;
    body = body.replace(/(xsi:type="v8ui:Color">)0:([0-9a-f-]{36})</g, function (all, a, id) { var n = gn[id]; return n && /^StyleItem\./.test(n) ? a + 'style:' + n.slice(10) + '<' : all; });
    /* a font of the style by its name */
    body = body.replace(/<[^<>]*\s+kind="StyleItem"[^<>]*>/g, function (tag) {
        return tag.replace(/\s+ref="0:([0-9a-f-]{36})"/g, function (attr, id) {
            var name = gn[id];
            return name && name.startsWith('StyleItem.') ? attr.replace('0:' + id, 'style:' + name.slice(10)) : attr;
        });
    });
    /* Compact references in the 8.3 export name known common and standard pictures in the UI namespace. */
    body = body.replace(/(xsi:type="v8ui:Picture"(?: t="(?:true|false)")? ref=")0:([0-9a-f-]{36})"/g, function (all, head, id) {
        var common = gn[id], name = /^CommonPicture\.[^.]+$/.test(common || '') ? common.slice(14) : null;
        if (!name && !v85 && opts?.names && standardPictures && Object.hasOwn(standardPictures, id)) name = standardPictures[id];
        return name ? head + 'v8ui:' + name + '"' : all;
    });
    /* a reference value the configuration would name is empty without it */
    /* older records keep the standard beginning date in the ui namespace; it is read from the core one only (the platform rewrites it on export) */
    body = body.replace(/\bv8ui:(StandardBeginningDate(?:Variant)?|variant|date)\b/g, 'v8:$1');
    var lines3 = [], emptyRef = /^(\t*)<(value|dcsset:right|dcscor:value) xsi:type="dcscor:DesignTimeValue"\/>$/, rx;
    body.split(NL).forEach(function (line, k, all) {
        if ((rx = emptyRef.exec(line))) {
            line = rx[1] + '<' + rx[2] + ' xsi:nil="true"/>';
        }
        lines3.push(line);
        /* a parameter value without a value is an empty one */
        var pm = /^(\t*)<dcscor:parameter>[^<]*<\/dcscor:parameter>$/.exec(line);
        if (pm && (/<dcscor:item xsi:type="dcsset:SettingsParameterValue">$/.test(all[k - 1] || '') || (/<dcscor:use>/.test(all[k - 1] || '') && /<dcscor:item xsi:type="dcsset:SettingsParameterValue">$/.test(all[k - 2] || ''))) &&!/^\t*<dcscor:value/.test(all[k + 1] || '')) lines3.push(pm[1] + '<dcscor:value xsi:nil="true"/>');
    });
    body = lines3.join(NL);
    // An empty scalar operand is omitted. In a list it is a member and stays.
    body = body.replace(/<!--[^]*?-->|<!\[CDATA\[[^]*?\]\]>|<dcsset:item xsi:type="dcsset:FilterItemComparison">[^]*?<\/dcsset:item>/g, function (item) {
        if (item[1] === '!' || !/<dcsset:comparisonType>(?:Equal|NotEqual)<\/dcsset:comparisonType>/.test(item)) return item;
        return item.replace(/^[\t ]*<dcsset:right xsi:nil="true"\/>\r?\n/gm, '');
    });
    /* the palette namespace is of 8.5 */
    if (!v85) body = body.split(' xmlns:pal="http://v8.1c.ru/8.1/data/ui/colors/palette"').join('');
    // Legacy schemas can contain selection classes in a type set. The platform omits these runtime types.
    if (legacy) body = body.split(NL).filter(function (line) {
        return !/^\t*<v8:TypeSet xmlns:(\w+)="http:\/\/v8\.1c\.ru\/8\.1\/data\/enterprise\/current-config">\1:(?:ChartOfCharacteristicTypes|Catalog)Selection[^<]*<\/v8:TypeSet>$/.test(line);
    }).join(NL);
    /* a configuration's own type has no name without the configuration: the type is dropped, an empty list too */
    var FXT = root.V8FormExport || (typeof require === 'function' ? require('./v8-form-export.js') : null), TT = FXT && FXT.typeTables;
    var lines2 = body.split(NL).filter(function (l) {
        /* with the configuration it has, unless it is a reference to an object the configuration no longer has */
        if (opts && opts.types) {
            var ref = opts.refExists && /^\t*<v8:Type xmlns:(d\dp1)="http:\/\/v8\.1c\.ru\/8\.1\/data\/enterprise\/current-config">\1:(Catalog|Document|Enum|ChartOfCharacteristicTypes|ChartOfAccounts|ChartOfCalculationTypes|ExchangePlan|BusinessProcess|Task)Ref\.([^<.]+)<\/v8:Type>$/.exec(l);
            return !ref || opts.refExists(ref[2], ref[3]);
        }
        /* so is a type the stream keeps by its id, unless it is the platform's or a set (БР_ПланФактСырья: Designer drops it) */
        var idm = /^\t*<v8:TypeId>([0-9a-f-]{36})<\/v8:TypeId>$/.exec(l);
        /* ibcmd keeps it (ОтчетПоБанку, АнализБВРВнешний: 4 of 4) */
        if (idm && TT) return !curDesigner || !!(TT.byTypeId(TT.platform, idm[1]) || TT.byTypeId(TT.sets, idm[1]));
        /* a set of one object's types too (ВедомостьПоДенежнымСредствам_НастройкаДДС: Characteristic.СтатьиАктивовПассивов); a whole kind (CatalogRef) stays */
        return !/^\t*<v8:Type(Set)? xmlns:d\dp1="http:\/\/v8\.1c\.ru\/8\.1\/data\/enterprise\/current-config">d\dp1:[A-Za-z]+\.[^<]+<\/v8:Type\1>$/.test(l);
    });
    body = lines2.filter(function (l, k) { return !(/^\t*<valueType>$/.test(l) && /^\t*<\/valueType>$/.test(lines2[k + 1] || '')) && !(/^\t*<\/valueType>$/.test(l) && /^\t*<valueType>$/.test(lines2[k - 1] || '')); }).join(NL);
    /* a style item of the configuration: Designer without it writes the automatic colour and font (КонтрольСуммыДоговоров, МашиностроениеСтатус) */
    /* Designer writes the colour as automatic; ibcmd keeps the reference of a colour (ОстаткиМатериаловЗабалансВЗакупочныхЦенах) and of a font (МашиностроениеСтатус) */
    if (!(opts && opts.types) && curDesigner) body = body.replace(/(xsi:type="[A-Za-z0-9]*:?Color">)0:[0-9a-f-]{36}</g, '$1auto<');
    /* so is a style item named by the configuration (ПоясняющийОшибкуТекст); the platform's own (NegativeTextColor) stays */
    if (!(opts && opts.types) && !curDesigner) body = body.replace(/(xsi:type="[A-Za-z0-9]*:?Color">)style:[^<]*[А-Яа-яЁё][^<]*</g, '$1auto<');
    if (!(opts && opts.types) && curDesigner) body = body.replace(/(xsi:type="[A-Za-z0-9]*:?Font") ref="0:[0-9a-f-]{36}"[^>]*? kind="StyleItem"\/>/g, '$1 kind="AutoFont"/>');
    /* a name of a platform type in <v8:Type> carries the v8 prefix */
    body = body.replace(/<v8:Type>([^<:]+)<\/v8:Type>/g, '<v8:Type>v8:$1</v8:Type>');
    /* a configuration type set the platform names without a configuration: by its uuid */
    if (FX && FX.typeTables) body = dcsTypeLines(body.split(NL), FX.typeTables, opts && opts.types).join(NL);
    if (opts && opts.anyIB !== undefined) body = body.replace(
        /(<v8:TypeSet xmlns:([\w]+)="http:\/\/v8\.1c\.ru\/8\.1\/data\/enterprise\/current-config">\2:)Any(?:IB)?Ref(?=<\/v8:TypeSet>)/g,
        '$1' + (opts.anyIB ? 'AnyIBRef' : 'AnyRef'));
    /* an area template declares no style namespace of its own: a colour in its appearance brings it along */
    var inArea = false;
    body = body.split(NL).map(function (line) {
        /* also a field's own appearance (<appearance> of a calculated field, ERP) */
        if (line.indexOf('<dcsat:appearance>') >= 0 || /^\t*<appearance>$/.test(line)) inArea = true;
        else if (line.indexOf('</dcsat:appearance>') >= 0 || /^\t*<\/appearance>$/.test(line)) inArea = false;
        var color = legacy && inArea ? line.replace(' xmlns:style="http://v8.1c.ru/8.1/data/ui/style"', '') : line;
        var cm = inArea && /^(\t*)<dcscor:value xsi:type="v8ui:Color">style:([^<]+)<\/dcscor:value>$/.exec(color);
        if (!cm) return line;
        var dp = 'd' + (cm[1].length + 1) + 'p1';
        return cm[1] + '<dcscor:value xmlns:' + dp + '="http://v8.1c.ru/8.1/data/ui/style" xsi:type="v8ui:Color">' + dp + ':' + cm[2] + '</dcscor:value>';
    }).join(NL);
    /* the same with the namespace declared on the value */
    if (!(opts && opts.types) && !curDesigner) body = body.replace(/<dcscor:value xmlns:(d\dp\d)="http:\/\/v8\.1c\.ru\/8\.1\/data\/ui\/style" xsi:type="v8ui:Color">\1:[^<]*[А-Яа-яЁё][^<]*</g, '<dcscor:value xsi:type="v8ui:Color">auto<');
    if (body.includes('xsi:type="v8ui:Picture"')) {
        var convertReferences = v85 && opts?.names && standardPictures;
        var commonNames = convertReferences && new Set(Object.values(gn));
        var standardNames = convertReferences && new Set(Object.values(standardPictures));
        body = body.split(NL).map(function (line) {
            var m = /^(\t*)<(dcscor:value|dcsset:right|value|v8:Value) xsi:type="v8ui:Picture"(?: t="(true|false)")?(?: ref="(0|v8ui):([^"]+)")?\/>$/.exec(line);
            if (!m) return line;
            var tabs = m[1], tag = m[2], dp = 'd' + (tabs.length + 1) + 'p1';
            var readable = tabs + '<' + tag + ' xmlns:' + dp + '="http://v8.1c.ru/8.3/xcf/readable" xsi:type="' + dp + ':Picture"';
            if (!m[4]) return v85 ? readable + '/>' : line.replace(' t="true"', '');
            if (!convertReferences) return line;
            var key = m[5], ref = null;
            if (m[4] === '0') {
                if (/^CommonPicture\./.test(gn[key] || '')) ref = gn[key];
                else if (Object.hasOwn(standardPictures, key)) ref = 'StdPicture.' + standardPictures[key];
            } else if (commonNames.has('CommonPicture.' + key)) ref = 'CommonPicture.' + key;
            else if (standardNames.has(key)) ref = 'StdPicture.' + key;
            if (!ref) return line;
            return [readable + '>',
                tabs + TAB + '<' + dp + ':Ref>' + esc(ref) + '</' + dp + ':Ref>',
                tabs + TAB + '<' + dp + ':LoadTransparent>' + (m[3] || 'true') + '</' + dp + ':LoadTransparent>',
                tabs + '</' + tag + '>'].join(NL);
        }).join(NL);
    }
    /* the pairs of a stored Map: Designer keeps their stored order (6 maps of 4 schemas), ibcmd 8.3.27 writes them reversed (the same 4 schemas) */
    if (!curDesigner) body = reverseMapPairs(body.split(NL)).join(NL);
    body = renumberPrefixes(body, NL);
    /* a schema of 8.2, or of a configuration in Russian: Designer names its parameters of settings and appearance in Russian (3 schemas of
     * УТ 10.3, 4 000 names; ЗУП 8.5: 13 schemas stored with English names, none of 226 written so; ДО, УТ 11, Бух 3: none either) */
    if (opts && (opts.html82 || opts.scriptVariant === 'Russian')) body = body.replace(/(<dcscor:parameter>)([A-Za-z]+)(?:\.([A-Za-z]+))?(<\/dcscor:parameter>)/g, function (all, a, n, sub, z) {
        var ru = DCS_PARAMETERS_RU[n], rs = sub ? DCS_PARAMETERS_RU[n + '.' + sub] : '';
        return ru && rs !== undefined ? a + ru + (sub ? '.' + rs : '') + z : all;
    });
    return head + defaultSettingsVariant(body, v85, opts?.scriptVariant, NL);
}
/* the text of elements: quotes as they are, a greater sign always escaped, whatever way the schema was stored */
function plainText(xml) {
    return xml.replace(/<!--[^]*?-->|<!\[CDATA\[[^]*?\]\]>|<(?:"[^"]*"|'[^']*'|[^<>"'])*>|[^<]+/g, function (part) {
        return part.charAt(0) === '<' ? part : part.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/>/g, '&gt;');
    });
}
var DCS_PARAMETERS_RU = {
    /* БП 2.0: details of a cell, the chart of a schema and the totals' placement (58 names of 12 schemas) */
    Details: 'Расшифровка', ColorInChart: 'ЦветВДиаграмме', ChartType: 'ТипДиаграммы', 'ChartType.ShowDataTable': 'ОтображатьТаблицуДанных',
    'ChartType.AutoSeriesSeparation': 'АвтоРаздвижениеСерий', 'ChartType.LabelType': 'ВидПодписей', TotalsPlacement: 'РасположениеИтогов',
    BackColor: 'ЦветФона', TextColor: 'ЦветТекста', BorderColor: 'ЦветГраницы', Font: 'Шрифт', Indent: 'Отступ', AutoIndent: 'АвтоОтступ',
    BorderStyle: 'СтильГраницы', 'BorderStyle.Top': 'Сверху', 'BorderStyle.Bottom': 'Снизу', 'BorderStyle.Left': 'Слева', 'BorderStyle.Right': 'Справа',
    HorizontalAlign: 'ГоризонтальноеПоложение', VerticalAlign: 'ВертикальноеПоложение', Placement: 'Размещение', TextOrientation: 'ОриентацияТекста',
    Format: 'Формат', MarkNegatives: 'ВыделятьОтрицательные', MarkIncomplete: 'ОтметкаНезаполненного',
    MinimumWidth: 'МинимальнаяШирина', MaximumWidth: 'МаксимальнаяШирина', MinimumHeight: 'МинимальнаяВысота', MaximumHeight: 'МаксимальнаяВысота',
    HorizontalStretch: 'РастягиватьПоГоризонтали', HorizontalMerge: 'ОбъединятьПоГоризонтали', VerticalMerge: 'ОбъединятьПоВертикали', Text: 'Текст',
    Title: 'Заголовок', TitleOutput: 'ВыводитьЗаголовок', DataParametersOutput: 'ВыводитьПараметрыДанных', FilterOutput: 'ВыводитьОтбор',
    ChoiceParameterLinks: 'СвязиПараметровВыбора', QuickChoice: 'БыстрыйВыбор', ChoiceFoldersAndItems: 'ВыборГруппИЭлементов',
    AppearanceTemplate: 'МакетОформления', GroupFieldsPlacement: 'РасположениеПолейГруппировки', AttributePlacement: 'РасположениеРеквизитов',
    ResourcePlacement: 'РасположениеРесурсов', HorizontalOverallPlacement: 'ГоризонтальноеРасположениеОбщихИтогов',
    VerticalOverallPlacement: 'ВертикальноеРасположениеОбщихИтогов', GroupPlacement: 'РасположениеГруппировки', FieldsTitleType: 'ТипЗаголовкаПолей'
};
var DCS_APPEARANCE_TEMPLATE_RU = new Map(Object.entries({
    GroupHeader: 'ЗаголовокГруппировки',
    GroupFooter: 'ПодвалГруппировки',
    HierarchicalGroupHeader: 'ЗаголовокИерархическойГруппировки',
    HierarchicalGroupFooter: 'ПодвалИерархическойГруппировки',
    ListGroupHeader: 'ЗаголовокГруппировкиСписка',
    ListGroupFooter: 'ПодвалГруппировкиСписка',
    ListHierarchicalGroupHeader: 'ЗаголовокИерархическойГруппировкиСписка',
    ListHierarchicalGroupFooter: 'ПодвалИерархическойГруппировкиСписка',
    ColumnGroupHeader: 'ЗаголовокГруппировкиКолонки',
    ColumnGroupFooter: 'ПодвалГруппировкиКолонки',
    ColumnHierarchicalGroupHeader: 'ЗаголовокИерархическойГруппировкиКолонки',
    ColumnHierarchicalGroupFooter: 'ПодвалИерархическойГруппировкиКолонки',
    Detail: 'ДетальныеЗаписи',
    ResourcesGroupHeader: 'РесурсыЗаголовкаГруппировки',
    ResourcesGroupFooter: 'РесурсыПодвалаГруппировки',
    ResourcesHierarchicalGroupHeader: 'РесурсыЗаголовкаИерархическойГруппировки',
    ResourcesHierarchicalGroupFooter: 'РесурсыПодвалаИерархическойГруппировки',
    ResourcesDetail: 'РесурсыДетальныхЗаписей',
    ResourcesTotalGroupHeader: 'ИтогПоРесурсамЗаголовкаГруппировки',
    ResourcesTotalGroupFooter: 'ИтогПоРесурсамПодвалаГруппировки',
    ResourcesTotalHierarchicalGroupHeader: 'ИтогПоРесурсамЗаголовкаИерархическойГруппировки',
    ResourcesTotalHierarchicalGroupFooter: 'ИтогПоРесурсамПодвалаИерархическойГруппировки',
    ResourcesTotalDetail: 'ИтогПоРесурсамДетальныхЗаписей',
    VerticalOverall: 'ОбщиеИтогиПоВертикали',
    ListVerticalOverall: 'ОбщиеИтогиПоВертикалиСписка',
    TableHeader: 'ЗаголовокТаблицы',
    Default: 'ПоУмолчанию',
    Information: 'Информация',
    BackColor: DCS_PARAMETERS_RU.BackColor,
    TextColor: DCS_PARAMETERS_RU.TextColor,
    BorderColor: DCS_PARAMETERS_RU.BorderColor,
    BorderStyle: DCS_PARAMETERS_RU.BorderStyle,
    Font: DCS_PARAMETERS_RU.Font,
    Title: DCS_PARAMETERS_RU.Title,
    MaxHeight: DCS_PARAMETERS_RU.MaximumHeight
}));
var DCS_APPEARANCE_TEMPLATE_EN = new Map(Array.from(DCS_APPEARANCE_TEMPLATE_RU, function (entry) { return [entry[1], entry[0]]; }));
function localizeAppearanceTemplate(xml, variant) {
    if (variant !== 'Russian' && variant !== 'English') return xml;
    var names = variant === 'Russian' ? DCS_APPEARANCE_TEMPLATE_RU : DCS_APPEARANCE_TEMPLATE_EN;
    return xml.replace(/<!--[^]*?-->|<!\[CDATA\[[^]*?\]\]>|(<dcscor:parameter>)([^<]+)(<\/dcscor:parameter>)/g, function (all, open, value, close) {
        if (!open) return all;
        var name = value === 'MaximumHeight' ? 'MaxHeight' : value;
        return open + (names.get(name) || name) + close;
    });
}
/* The export writes the pairs of a stored Map in the reverse of their stored
 * order (pairs with equal values too: it is not a sort). */
function reverseMapPairs(lines) {
    var out = [];
    for (var i = 0; i < lines.length; i++) {
        var mo = /^(\t*)<v8:Value xsi:type="v8:Map">$/.exec(lines[i]);
        if (!mo) { out.push(lines[i]); continue; }
        /* its children are indented deeper: the first close at its own indent is its own */
        var ind = mo[1], close = ind + '</v8:Value>', end = i + 1;
        while (end < lines.length && lines[end] !== close) end++;
        if (end >= lines.length) { out.push(lines[i]); continue; }
        var inner = reverseMapPairs(lines.slice(i + 1, end)), pairs = [], cur = null, open = ind + TAB_CHAR + '<v8:pair>', shut = ind + TAB_CHAR + '</v8:pair>', ok = true;
        inner.forEach(function (l) {
            if (l === open) { cur = [l]; return; }
            if (!cur) { ok = false; return; }
            cur.push(l);
            if (l === shut) { pairs.push(cur); cur = null; }
        });
        out.push(lines[i]);
        if (ok && !cur) pairs.reverse().forEach(function (p) { out.push.apply(out, p); });
        else out.push.apply(out, inner);
        out.push(lines[end]);
        i = end;
    }
    return out;
}
var TAB_CHAR = String.fromCharCode(9);
/* The prefix of a namespace declared on a node is d<level>p<number>, the level
 * the node's depth; descendants that use it are renamed with it. */
function renumberPrefixes(body, NL) {
    var active = [];
    return body.split(NL).map(function (line) {
        var depth = line.length - line.replace(/^\t+/, '').length, closing = line.charAt(depth) === '<' && line.charAt(depth + 1) === '/';
        active = active.filter(function (a) { return closing ? a.depth < depth : a.depth < depth; });
        var lvl = depth + 1, n = 0, fresh = [];
        line = line.replace(/ xmlns:d\d+p\d+="/g, function (all) { var np = 'd' + lvl + 'p' + (++n); fresh.push({ depth: depth, old: all.slice(7, all.length - 2), nw: np }); return ' xmlns:' + np + '="'; });
        var use = active.concat(fresh);
        use.forEach(function (a) {
            line = line.split('"' + a.old + ':').join('"' + a.nw + ':').split('>' + a.old + ':').join('>' + a.nw + ':').split('<' + a.old + ':').join('<' + a.nw + ':').split('</' + a.old + ':').join('</' + a.nw + ':');
        });
        if (!closing) active = active.concat(fresh);
        return line;
    }).join(NL);
}

function normalizeAppearanceTemplate(xml, opts) {
    var palette = opts && (opts.v85 || /^(85|854)$/.test(String(opts.format)));
    var usesOldSchemaPrefix = /\bxsd:/.test(xml);
    var omitUnusedPalette = String(opts?.format) === '83' && !/\bpal:/.test(xml);
    xml = xml.replace(/<AppearanceTemplate((?: xmlns(?::\w+)?="[^"]*")*)(\/?)>/, function (all, declarations, closing) {
        var parts = declarations.match(/ xmlns(?::\w+)?="[^"]*"/g) || [];
        var defaultNamespace = parts.filter(function (declaration) { return declaration.startsWith(' xmlns='); });
        var named = parts.filter(function (declaration) { return !declaration.startsWith(' xmlns='); });
        if (!usesOldSchemaPrefix && !named.some(function (declaration) { return declaration.startsWith(' xmlns:xs='); })) {
            named = named.map(function (declaration) {
                return declaration === ' xmlns:xsd="http://www.w3.org/2001/XMLSchema"' ?
                    ' xmlns:xs="http://www.w3.org/2001/XMLSchema"' : declaration;
            });
        }
        var paletteDeclaration = ' xmlns:pal="http://v8.1c.ru/8.1/data/ui/colors/palette"';
        if (omitUnusedPalette) named = named.filter(function (declaration) { return declaration !== paletteDeclaration; });
        else if (palette && !named.some(function (declaration) { return declaration.startsWith(' xmlns:pal='); })) {
            named.push(paletteDeclaration);
        }
        return '<AppearanceTemplate' + defaultNamespace.concat(named.sort()).join('') + closing + '>';
    });
    // Appearance templates serialize the default scale in all compatibility modes.
    return fontScale(normalizeSystemFontKind(xml));
}

function normalizeSystemFontKind(xml) {
    return xml.replace(/<!--[^]*?-->|<!\[CDATA\[[^]*?\]\]>|<[\w:]+(?:\s[^<>]*)?\/>/g, function (tag) {
        if (!/^<[\w:]/.test(tag) || !/ xsi:type="v8ui:Font"/.test(tag) ||
            !/ ref="sys:[^"]+"/.test(tag) || / kind="/.test(tag)) return tag;
        return tag.slice(0, -2) + ' kind="WindowsFont"/>';
    });
}

function templateContent(t, bytes, notes, opts) {
    if (t.type === 'TextDocument') return { file: 'Template.txt', data: bytes };
    /* an active document (an OLE object): the export writes the stored record {0,clsid,{#base64}} as it is */
    if (t.type === 'ActiveDocument') return { file: 'Template.bin', data: bytes };
    if (t.type === 'DataCompositionSchema' || t.type === 'DataCompositionAppearanceTemplate') {
        var s = utf8(bytes), at = s.indexOf('<?xml');
        if (at < 0) { notes.push('Макет ' + t.name + ': нет XML'); return null; }
        /* an appearance template is stored as it is exported */
        if (t.type !== 'DataCompositionSchema') {
            var xml = normalizeAppearanceTemplate(s.slice(at), opts);
            return { file: 'Template.xml', data: BOM + localizeAppearanceTemplate(xml, opts?.scriptVariant) };
        }
        var dcs = fontScale(dcsNormalize(s.slice(at), opts), opts?.compatibility);
        var inline = /^(\t*)<([\w:]+) xsi:type="v8ui:Picture">([A-Za-z0-9+\/=\s]+)<\/\2>/gm;
        // 8.3 keeps embedded pictures in the schema, including the wrapped base64.
        if (opts?.format === '83') {
            dcs = dcs.replace(inline, function (all, tabs, tag, data) {
                return all.replace(data, data.replace(/\s+/g, '').replace(/.{64}(?=.)/g, '$&\r\n'));
            });
            return { file: 'Template.xml', data: BOM + dcs };
        }
        var FXP = root.V8FormExport || (typeof require === 'function' ? require('./v8-form-export.js') : null);
        var pictures = [], filesByName = new Map(), collisions = new Map();
        // 8.5 names repeated attachments alike and retains only the last file on disk; every value refers to it,
        // as ibcmd writes it. A version proof captures the displaced images; keepDisplacedPictures keeps them inline.
        for (var match of dcs.matchAll(inline)) {
            var base64 = match[3].replace(/\s+/g, '');
            var bytesOf64 = b64bytes(base64), name = 'value.' + FXP.pictureExt(bytesOf64);
            pictures.push({ name: name, base64: base64 });
            filesByName.set(name, { base64: base64, file: 'Template/' + name, data: bytesOf64 });
        }
        var index = 0;
        dcs = dcs.replace(inline, function (all, tabs, tag) {
            var picture = pictures[index++], name = picture.name;
            var overwritten = picture.base64 !== filesByName.get(name).base64;
            if (!opts?.onDcsPictureCollisions && overwritten && opts?.keepDisplacedPictures) return all;
            if (opts?.onDcsPictureCollisions) {
                if (!collisions.has(name)) collisions.set(name, []);
                collisions.get(name).push(overwritten ? picture.base64 : null);
            }
            var dp = 'd' + (tabs.length + 1) + 'p1';
            return [tabs + '<' + tag + ' xmlns:' + dp + '="http://v8.1c.ru/8.3/xcf/readable" xsi:type="' + dp + ':Picture">',
                tabs + '\t<' + dp + ':Abs>' + name + '</' + dp + ':Abs>',
                tabs + '\t<' + dp + ':LoadTransparent>true</' + dp + ':LoadTransparent>',
                tabs + '</' + tag + '>'].join('\r\n');
        });
        var overwrittenPictures = Array.from(collisions).filter(function (entry) { return entry[1].some(Boolean); });
        if (overwrittenPictures.length) opts.onDcsPictureCollisions(Object.fromEntries(overwrittenPictures));
        var schema = { file: 'Template.xml', data: BOM + dcs };
        return filesByName.size ? [schema].concat(Array.from(filesByName.values(), function (picture) {
            return { file: picture.file, data: picture.data };
        })) : schema;
    }
    if (t.type === 'HTMLDocument') {
        /* {5, n, ("lang", {#base64})×n, m, ("file", 1, {#base64})×m}: one Template/<lang>.html per language, the pictures in _files */
        var h = parse(utf8(bytes)), list = [], pagesEnd = 2 + 2 * (+h[1] || 0);
        for (var k = 2; k + 1 < h.length && k < pagesEnd; k += 2) {
            if (!(h[k] && h[k].s !== undefined) || !(h[k + 1] && h[k + 1].b64 !== undefined)) { notes.push('Макет ' + t.name + ': непонятная раскладка HTML'); return null; }
            /* the export writes the page with LF line ends */
            var page = b64bytes(h[k + 1].b64), bom = page[0] === 0xef && page[1] === 0xbb && page[2] === 0xbf;
            /* a page as the parser of 8.3 reads it (v8-html-normalize.js): a page kept so already is returned as is */
            var HN = root.V8HtmlNormalize || (typeof require === 'function' ? require('./v8-html-normalize.js') : null);
            /* without the last line end (Sbis: Демо; ibcmd's pages never end with one) */
            var raw = utf8(page), legacyCRLF = opts && opts.legacyHelpLineBreaks && /\r\r\n/.test(raw) && !/(?<!\r)\r?\n/.test(raw);
            var text = raw.replace(legacyCRLF ? /\r\r\n/g : /\r\n/g, '\n').replace(/\n$/, '');
            var norm = HN ? HN.normalize(text) : null, body = norm != null ? norm.replace(/^﻿/, '') : text;
            if (legacyCRLF) body = body.replace(/\r?\n/g, '\r\n');
            list.push({ file: 'Template/' + h[k].s + '.html', data: (bom ? BOM : '') + body });
        }
        var pics = [];
        for (var q = pagesEnd + 1; q + 2 < h.length; q += 3) {
            if (!(h[q] && h[q].s !== undefined) || !(h[q + 2] && h[q + 2].b64 !== undefined)) { notes.push('Макет ' + t.name + ': непонятная раскладка файлов HTML'); break; }
            pics.push({ file: 'Template/_files/' + String(h[q].s).replace(/\.+$/, ''), data: b64bytes(h[q + 2].b64) });
        }
        // Some HTML pages store the name of the original resource directory.
        // The dump writes those resources under _files beside the page.
        var resources = new Set(pics.map(function (p) { return p.file.slice('Template/_files/'.length); }));
        list.forEach(function (p) {
            p.data = htmlResourcePaths(p.data, function (folder, file) {
                var name = file;
                try { name = decodeURIComponent(file); } catch (e) { /* keep the literal resource name */ }
                return resources.has(name.replace(/\.+$/, '')) ? '_files' : folder;
            });
        });
        if (list.length) list.push({ file: 'Template.xml', data: pagesXml(list, opts && opts.version) });
        list = list.concat(pics);
        return list;
    }
    if (t.type === 'BinaryData' || t.type === 'AddIn' || t.type === 'AnalyticsSystemSchema') {
        var v = parse(utf8(bytes)), blob = null;
        (function find(x) { if (blob) return; if (Array.isArray(x)) x.forEach(find); else if (x && x.b64 !== undefined) blob = x.b64; })(v);
        if (blob == null) { notes.push('Макет ' + t.name + ': нет данных'); return null; }
        return { file: 'Template.bin', data: b64bytes(blob) };
    }
    /* a geographical schema: web/v8-geo-xml.js (the record read off ibcmd's builds) */
    if (t.type === 'GeographicalSchema') {
        var GX = root.V8GeoXml || (typeof require === 'function' ? require('./v8-geo-xml.js') : null), geoNames = (opts && opts.names) || {};
        try { return { file: 'Template.xml', data: GX.geoXml(utf8(bytes), { names: function (id) { return geoNames[id]; } }) }; }
        catch (e) { notes.push('Макет ' + t.name + ': ' + e.message); return null; }
    }
    /* a graphical schema: the record of a business process's map */
    if (t.type === 'GraphicalSchema') {
        var FC = root.V8FlowchartXml || (typeof require === 'function' ? require('./v8-flowchart-xml.js') : null), gn = (opts && opts.names) || {};
        try {
            /* the version of the platform asked for, as every other file of the export (8.5 refuses a 2.20 schema beside 2.21) */
            var gf = opts && (opts.format || (opts.version === '2.22' ? '854' :
                opts.v85 || opts.version === '2.21' ? '85' : opts.version ? '83' : undefined));
            var map = parse(utf8(bytes)), pics = [];
            var xml = FC.flowchartXml(map, { format: gf, version: opts && opts.version, names: function (id) { return gn[id]; }, pictures: pics });
            if (opts && opts.strict) {
                var CC = root.V8CellCoverage || (typeof require === 'function' ? require('./v8-cell-coverage.js') : null);
                if (CC.observer) CC.observer.map(map, opts.where, function (copy) { return FC.flowchartXml(copy, { format: gf, version: opts.version, names: function (id) { return gn[id]; }, pictures: [] }); });
                else { var unusual = CC.mapNote(map); if (unusual) notes.push('Макет ' + t.name + ': ' + unusual); }
            }
            return [{ file: 'Template.xml', data: xml }].concat(pics.map(function (p) { return { file: 'Template/' + p.file, data: p.data }; }));
        }
        catch (e) { notes.push('Макет ' + t.name + ': ' + e.message); return null; }
    }
    /* A spreadsheet uses the palette namespace in the 8.5 profiles.
     * opts.names resolves configuration style items and pictures. */
    if (t.type === 'SpreadsheetDocument') {
        var TX = root.V8TemplateXml || (typeof require === 'function' ? require('./v8-template-xml.js') : null);
        if (TX) {
            try {
                var fmt = opts && opts.format;
                var v85 = fmt ? fmt === '85' || fmt === '854'
                    : opts && (opts.v85 || opts.version === '2.21' || opts.version === '2.22');
                var sx = TX.spreadsheetXml(bytes, { format: v85 ? '85' : '83', names: (opts && opts.names) || {}, parentNames: opts && opts.parentNames,
                    version: opts && opts.version, types: (opts && opts.types) || {}, compatibility: opts && opts.compatibility,
                    strict: opts && opts.strict, where: opts && opts.where,
                    onSpreadsheetRows: opts && opts.onSpreadsheetRows, onSpreadsheetObjects: opts && opts.onSpreadsheetObjects,
                    onSpreadsheetGroupLevels: opts && opts.onSpreadsheetGroupLevels,
                    onSpreadsheetViewFlags: opts && opts.onSpreadsheetViewFlags,
                    nativeSpreadsheetCharts: opts && opts.nativeSpreadsheetCharts,
                    materializeSpreadsheetCharts: opts && opts.materializeSpreadsheetCharts,
                    platformLanguage: opts && opts.platformLanguage,
                    onSpreadsheetChartIds: opts && opts.onSpreadsheetChartIds });
                sx.notes.forEach(function (n) { notes.push('Макет ' + t.name + ': ' + n); });
                return { file: 'Template.xml', data: sx.text };
            } catch (e) { notes.push('Макет ' + t.name + ': ' + e.message); return null; }
        }
    }
    notes.push('Макет ' + t.name + ' (' + t.type + ') не переводится');
    return null;
}

/* Template pages may keep the editor's UUID or qualified template name as the resource directory. */
function htmlResourcePaths(page, visit) {
    var pattern = /(\s(?:src|href)\s*=\s*)(["'])((?:[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}|[\p{L}\p{N}_]+\.[\p{L}\p{N}_]+\.(?:Template|Макет)\.[\p{L}\p{N}_]+\.(?:Template|Макет)\.[\p{L}\p{N}_]+)?_files)\/([^"'<>]+)\2/giu;
    return page.replace(pattern, function (all, attr, quote, folder, file) {
        var replacement = visit(folder, file);
        return replacement && replacement !== folder ? attr + quote + replacement + '/' + file + quote : all;
    });
}

/* A picture value as the export writes it. `v` is the parsed brace value (a
 * form picture {4,kind,ref,"",w,h,loadTransparent,{{#base64}},0,""} or any
 * array holding one blob, as a common picture's stream does), a string of
 * that stream or its bytes. opts: name (the file's base name, default
 * 'Picture'), loadTransparent (overrides the record's flag), transparentPixel
 * { x, y } (written as <xr:TransparentPixel x= y=/> after LoadTransparent).
 * → { xml: [lines of the <Picture> content, no indent], file: { name, data } |
 * null } or null when there is nothing (kind 0). A standard picture gives a
 * <xr:Ref> line and no file; a blob gives <xr:Abs>name.ext</xr:Abs> and the
 * file, the extension by the data's signature (png, gif, jpg, bmp, ico, zip,
 * svg). */
function pictureContent(v, opts) {
    opts = opts || {};
    var FX = root.V8FormExport || (typeof require === 'function' ? require('./v8-form-export.js') : null);
    if (v && v.byteLength !== undefined && !Array.isArray(v)) v = utf8(v);
    if (typeof v === 'string') v = parse(v);
    var base = opts.name || 'Picture', rec = null, blob = null;
    (function find(x) {
        if (rec || blob != null || !Array.isArray(x)) return;
        if (FX.isPicture(x)) { rec = x; return; }
        x.forEach(function (y) { if (blob == null && y && y.b64 !== undefined) blob = y.b64; else find(y); });
    })(v);
    var pv = null;
    if (rec) pv = FX.pictureValue(rec, base, FX.b64bytes);
    else if (blob != null) { var data = FX.b64bytes(blob), nm = base + '.' + FX.pictureExt(data); pv = { abs: nm, file: { name: nm, data: data }, transparent: false }; }
    if (!pv) return null;
    var lt = opts.loadTransparent !== undefined ? !!opts.loadTransparent : pv.transparent;
    var xml = [pv.ref ? '<xr:Ref>' + esc(pv.ref) + '</xr:Ref>' : '<xr:Abs>' + esc(pv.abs) + '</xr:Abs>', '<xr:LoadTransparent>' + (lt ? 'true' : 'false') + '</xr:LoadTransparent>'];
    if (opts.transparentPixel) xml.push('<xr:TransparentPixel x="' + opts.transparentPixel.x + '" y="' + opts.transparentPixel.y + '"/>');
    return { xml: xml, file: pv.file || null };
}

function rewriteHtmlReferences(page, link, picture) {
    var rawTag = '';
    return page.replace(/<!--[\s\S]*?(?:-->|$)|<(\/?)([a-z][\w:-]*)(?=\s|\/?>)(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi, function (tag, end, name) {
        if (!name) return tag;
        name = name.toLowerCase();
        if (rawTag) {
            if (end && name === rawTag) rawTag = '';
            return tag;
        }
        if (end) return tag;
        if (/^(?:script|style|textarea|title)$/.test(name)) rawTag = name;
        var attribute = name === 'a' ? 'href' : name === 'img' ? 'src' : '';
        if (!attribute) return tag;
        var rewrite = attribute === 'href' ? link : picture;
        if (!rewrite) return tag;
        return tag.replace(/(\s+)([^\s=/>]+)(\s*=\s*)(["'])([\s\S]*?)\4/g, function (match, pad, key, eq, quote, value) {
            return key.toLowerCase() === attribute ? pad + key + eq + quote + rewrite(value) + quote : match;
        });
    });
}

function metadataHelpReference(value, names, parentNames) {
    /* old pages keep the ids in capitals */
    var match = /^\.\.\/id([0-9a-f-]{36})\/([0-9a-f-]{36})(#.*)?(?:&quot;)?$/i.exec(value);
    if (!match) return value;
    match[1] = match[1].toLowerCase();
    match[2] = match[2].toLowerCase();
    var owner = !parentNames?.[match[1]] && names[match[1]];
    var member = !parentNames?.[match[2]] && names[match[2]];
    if (!owner) return value;
    var target = member && member.indexOf(owner + '.') === 0 ? member : owner;
    var suffix = /\.Template\.[^.]+$/.test(target) ? '/Template' : '/Help';
    return target + suffix + (match[3] || '');
}

/* Help: {5,n,"lang",{#base64 page},…} → Help.xml and Help/<lang>.html (the pages as in a template) */
function pagesXml(pages, version) {
    var x = new Xml(0);
    x.raw('<Help xmlns="http://v8.1c.ru/8.3/xcf/extrnprops" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" version="' + (version || '2.20') + '">');
    x.depth = 1;
    pages.forEach(function (p) {
        if (p.file.indexOf('Template/') !== 0 || p.file.indexOf('Template/_files/') === 0) return;
        var page = p.file.slice('Template/'.length);
        x.leaf('Page', page.slice(0, page.length - '.html'.length));
    });
    x.depth = 0;
    x.raw('</Help>');
    return document(x.text());
}
/* the platform's pictures of help pages: "../../mdpicture/idn-13" → StdPicture.Print, "../../mdpicture/id<uuid>/<nil>" → by the picture's id
 * (ОтчетПоЗаказамКлиентаИЗаказамПоставщикам: Designer's dump) */
var HELP_STD_PICTURES = { '-1': 'InputFieldSelect', '-2': 'InputFieldClear', '-3': 'MoveUp', '-4': 'MoveDown', '-5': 'InputFieldCalendar', '-6': 'InputFieldCalculator', '-7': 'InputFieldOpen', '-8': 'MoveLeft', '-9': 'MoveRight', '-10': 'CheckAll', '-11': 'UncheckAll', '-13': 'Print' };
function stdHelpPictures(files, dir) {
    var FX = root.V8FormExport || (typeof require === 'function' ? require('./v8-form-export.js') : null), byId = FX && FX._ && FX._.tables.STD_PICTURE_UUID || {};
    var pre = dir + 'Help/';
    Object.keys(files).forEach(function (f) {
        if (f.slice(0, pre.length) !== pre || !/\.html$/.test(f) || typeof files[f] !== 'string') return;
        files[f] = files[f].replace(/src="\.\.\/\.\.\/mdpicture\/id(?:n(-\d+)|([0-9a-f-]{36})\/0{8}-0{4}-0{4}-0{4}-0{12})"/g, function (all, code, id) {
            var std = code ? HELP_STD_PICTURES[code] : byId[id];
            return std ? 'src="StdPicture.' + std + '"' : all;
        });
    });
}
function addHelp(files, dir, bytes, notes, version, opts) {
    var pages = templateContent({ type: 'HTMLDocument', name: 'Справка' }, bytes, notes, opts);
    if (!pages || !pages.length) return;
    pages.forEach(function (p) {
        if (p.file.indexOf('Template/') === 0) files[dir + 'Help/' + p.file.slice('Template/'.length)] = p.data;
    });
    files[dir + 'Help.xml'] = pagesXml(pages, version);
}

/* The form's content stream: {4, {form}, "module", ...} */
function formContent(text) {
    var v = parse(text);
    var module = null;
    for (var k = 1; k < v.length; k++) if (v[k] && v[k].s !== undefined) { module = v[k].s; break; }
    return { tree: v, module: module };
}

var api = { parse: parse, data82Base64: data82Base64, unpackExternal: unpackExternal, objectInfo: objectInfo, formOptions: formOptions,
    _: { HELP_STD_PICTURES: HELP_STD_PICTURES, ordinaryFormFile: ordinaryFormFile, formContent: formContent, localString: localString, Xml: Xml, moduleText: moduleText, platformModuleText: platformModuleText, templateContent: templateContent,
        utf8: utf8, b64bytes: b64bytes, esc: esc, escAttr: escAttr, BOM: BOM, TEMPLATE_TYPE: TEMPLATE_TYPE, nameBlock: nameBlock, addHelp: addHelp, pagesXml: pagesXml, pictureContent: pictureContent, htmlResourcePaths: htmlResourcePaths,
        parse: parse, formDescriptor: formDescriptor, managedContent: managedContent, withFormType: withFormType, templateDescriptor: templateDescriptor, CLASS: CLASS, GROUPS: GROUPS,
        rewriteHtmlReferences: rewriteHtmlReferences, metadataHelpReference: metadataHelpReference,
        TS_STANDARD_SHAPES: TS_STANDARD_SHAPES, TS_STANDARD_XML: TS_STANDARD_XML, TS_LINE_PROPERTIES: TS_LINE_PROPERTIES, modernLineAttributeRecord: modernLineAttributeRecord, LINE_DECIMAL: LINE_DECIMAL,
        TABULAR_VALUE: TABULAR_VALUE, ACCOUNT_TYPES: ACCOUNT_TYPES, FORM_INTERFACE_MODES: UI_MODE } };
root.V8Export = api;
if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
