/* An external data processor or report (.epf/.erf) built from the Designer's
 * XML export, without the platform: the reverse of web/v8-export.js. The
 * export's files are translated into the platform's internal streams (the
 * brace format) and packed by web/v8-container.js.
 *
 * buildExternal(files, { format: '83'|'85'|'854' }) → Promise of { bytes, notes }
 *   files: { relative path: string | Uint8Array } as unpackExternal returns
 *   them (<Name>.xml, <Name>/Ext/ObjectModule.bsl, <Name>/Forms/…).
 * What a stream needs and the XML does not hold is reported in `notes`,
 * never guessed. Built so far: the object with its attributes and tabular
 * sections, modules, help, the descriptors of forms and templates, text,
 * binary and HTML templates, ordinary forms kept as Form.bin. */
(function (root) {
'use strict';

var C = root.V8Container || (typeof require === 'function' ? require('./v8-container.js') : null);
var NIL = '00000000-0000-0000-0000-000000000000';
var TYPE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ---------------------------------------------------------------- XML

var ENT = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
var TYPE_NAMESPACES = {
    __proto__: null,
    'http://www.w3.org/2001/XMLSchema': 'xs',
    'http://v8.1c.ru/8.1/data/core': 'v8',
    'http://v8.1c.ru/8.1/data/enterprise/current-config': 'cfg',
    'http://v8.1c.ru/8.1/data/enterprise': 'ent',
    'http://v8.1c.ru/8.1/data/ui': 'v8ui',
    'http://v8.1c.ru/8.1/data-composition-system/core': 'dcscor',
    'http://v8.1c.ru/8.1/data-composition-system/settings': 'dcsset'
};
var TYPE_ELEMENTS = /^(Type|TypeSet|TypeId|StringQualifiers|NumberQualifiers|DateQualifiers|BinaryDataQualifiers|Length|AllowedLength|Digits|FractionDigits|AllowedSign|DateFractions)$/;
var TYPE_NAMESPACE_INFO = new WeakMap();
function prefixBinding(prefix, el, ancestors) {
    var attr = prefix ? 'xmlns:' + prefix : 'xmlns';
    if (Object.hasOwn(el.attrs, attr)) return el.attrs[attr];
    for (var i = ancestors.length - 1; i > 0; i--) {
        if (Object.hasOwn(ancestors[i].attrs, attr)) return ancestors[i].attrs[attr];
    }
}
function captureTypeNamespaces(el, ancestors) {
    if (!TYPE_ELEMENTS.test(el.tag)) return;
    var namePrefix = el.name.slice(0, el.name.indexOf(':') + 1);
    var name = namePrefix !== 'v8:' &&
        TYPE_NAMESPACES[prefixBinding(namePrefix.slice(0, -1), el, ancestors)] === 'v8' ? 'v8:' + el.tag : undefined;
    var value = el.text.trim(), valuePrefix, namespace;
    if (!el.kids.length && (el.tag === 'Type' || el.tag === 'TypeSet')) {
        var colon = value.indexOf(':');
        if (colon > 0 || colon === -1 && value) {
            valuePrefix = colon > 0 ? value.slice(0, colon) : '';
            namespace = prefixBinding(valuePrefix, el, ancestors);
            var canonical = TYPE_NAMESPACES[namespace];
            if (canonical && canonical !== valuePrefix) value = canonical + ':' + value.slice(colon + 1);
        }
    }
    if (name || namespace !== undefined && TYPE_NAMESPACES[namespace] !== valuePrefix) {
        TYPE_NAMESPACE_INFO.set(el, { name: name, value: value, namespace: namespace, prefix: valuePrefix });
    }
}
function decode(s) {
    return s.replace(/&(#x[0-9a-fA-F]+|#\d+|\w+);/g, function (m, e) {
        return e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e] !== undefined ? ENT[e] : m;
    });
}
/* { tag (local name), name (as written), attrs: {name: value}, kids, text } */
function parseXml(src, spans) {
    src = String(src).replace(/^﻿/, '');
    var pos = 0, top = { kids: [], text: '' }, stack = [top];
    var tagRe = /<([^\s/>]+)((?:\s+[^\s=]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/y;
    while (pos < src.length) {
        var lt = src.indexOf('<', pos);
        if (lt < 0) break;
        if (lt > pos) stack[stack.length - 1].text += decode(src.slice(pos, lt));
        if (src.startsWith('<!--', lt)) { var ce = src.indexOf('-->', lt); if (ce < 0) throw new Error('XML: документ оборван'); pos = ce + 3; continue; }
        if (src.startsWith('<![CDATA[', lt)) { var e = src.indexOf(']]>', lt); if (e < 0) throw new Error('XML: документ оборван'); stack[stack.length - 1].text += src.slice(lt + 9, e); pos = e + 3; continue; }
        if (src[lt + 1] === '?' || src[lt + 1] === '!') { var pe = src.indexOf('>', lt); if (pe < 0) throw new Error('XML: документ оборван'); pos = pe + 1; continue; }
        if (src[lt + 1] === '/') {
            var te = src.indexOf('>', lt), element = stack.pop();
            if (te < 0) throw new Error('XML: документ оборван');
            var closed = src.slice(lt + 2, te).trimEnd();
            if (element.name !== closed) throw new Error('XML: закрыт <' + closed + '>, а открыт ' + (element === top ? 'корень документа' : '<' + element.name + '>') + ' в позиции ' + lt);
            captureTypeNamespaces(element, stack);
            pos = te + 1;
            var span = spans && spans.get(element);
            if (span) { span.closeStart = lt; span.end = pos; }
            continue;
        }
        tagRe.lastIndex = lt;
        var m = tagRe.exec(src);
        if (!m) throw new Error('XML: неверный тег в позиции ' + lt);
        var el = { name: m[1], tag: m[1].slice(m[1].indexOf(':') + 1), attrs: {}, kids: [], text: '' };
        m[2].replace(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g, function (all, n, a, b) { el.attrs[n] = decode(a !== undefined ? a : b); return ''; });
        stack[stack.length - 1].kids.push(el);
        pos = lt + m[0].length;
        if (spans) spans.set(el, { start: lt, openEnd: pos, closeStart: pos, end: pos });
        if (!m[3]) stack.push(el);
        else captureTypeNamespaces(el, stack);
    }
    if (stack.length > 1) throw new Error('XML: документ оборван, не закрыт <' + stack[stack.length - 1].name + '>');
    if (!top.kids.length) throw new Error('XML: нет корневого элемента');
    return top.kids[0];
}
function kid(el, tag) { if (!el) return null; for (var i = 0; i < el.kids.length; i++) if (el.kids[i].tag === tag) return el.kids[i]; return null; }
function kids(el, tag) { return el ? el.kids.filter(function (k) { return k.tag === tag; }) : []; }
function text(el, tag) { var k = tag ? kid(el, tag) : el; return k ? k.text.trim() : ''; }
function bool(el, tag, note) {
    var value = kid(el, tag);
    if (!value) return '0';
    var scalar = text(value);
    if (note && (value.kids.length || !/^(?:true|false|1|0)$/.test(scalar))) note(tag + ' ' + scalar + ' не переводится');
    return scalar === 'true' || scalar === '1' ? '1' : '0';
}

// ---------------------------------------------------------------- the brace format

/* A value: an array is {…}; { s } a string; { b64 } binary; anything else a raw token. */
function S(s) { return { s: String(s) }; }
/* As the platform writes it: a line break before every nested brace and
 * before a closing brace that follows another closing brace. */
function brace(v, compact) {
    var out = [];
    (function w(x, first) {
        if (Array.isArray(x)) {
            out.push(first || compact === true ? '{' : '\r\n{');
            for (var i = 0; i < x.length; i++) {
                if (i) out.push(',');
                w(x[i], false);
            }
            out.push(compact !== true && x.length && Array.isArray(x[x.length - 1]) ? '\r\n}' : '}');
        } else if (x && x.s !== undefined) out.push('"' + x.s.replace(/"/g, '""') + '"');
        else if (x && x.b64 !== undefined) out.push('{#base64:' + x.b64 + '}');
        else out.push(String(x));
    })(v, true);
    return out.join('');
}

var ENC = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
function bytesOf(s) { return ENC ? ENC.encode(s) : new Uint8Array(Buffer.from(s, 'utf8')); }
var BOM_BYTES = [0xef, 0xbb, 0xbf];
function withBom(s) { var b = bytesOf(s), out = new Uint8Array(b.length + 3); out.set(BOM_BYTES); out.set(b, 3); return out; }
function stripBom(s) { return typeof s === 'string' ? s.replace(/^﻿/, '') : s; }
function asText(d) {
    if (typeof d === 'string') return stripBom(d);
    var s = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8').decode(d) : Buffer.from(d).toString('utf8');
    return stripBom(s);
}
function asBytes(d) { return typeof d === 'string' ? bytesOf(d) : d; }
function b64(bytes) {
    if (typeof btoa === 'function') { var s = ''; for (var i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); }
    return Buffer.from(bytes).toString('base64');
}
function newId() {
    if (root.crypto && root.crypto.randomUUID) return root.crypto.randomUUID();
    var h = '';
    for (var i = 0; i < 32; i++) h += Math.floor(Math.random() * 16).toString(16);
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-4' + h.slice(13, 16) + '-a' + h.slice(17, 20) + '-' + h.slice(20);
}

// ---------------------------------------------------------------- the object's parts

var CLASS = { ExternalDataProcessor: 'c3831ec8-d8d5-4f93-8a22-f9bfae07327f', ExternalReport: 'e41aff26-25cf-4bb6-b6c1-3f478a75f374' };
var GROUPS = {
    ExternalDataProcessor: { ATTRIBUTES: 'ec6bb5e5-b7a8-4d75-bec9-658107a699cf', TABULAR: '2bcef0d1-0981-11d6-b9b8-0050bae0a95d',
        FORMS: 'd5b0e5ed-256d-401c-9c36-f630cafd8a62', TEMPLATES: '3daea016-69b7-4ed4-9453-127911372fe6', TS_ATTRIBUTES: '5d24a9d1-098e-11d6-b9b8-0050bae0a95d' },
    ExternalReport: { ATTRIBUTES: '7e7123e0-29e2-11d6-a3c7-0050bae0a776', TABULAR: 'b077d780-29e2-11d6-a3c7-0050bae0a776',
        FORMS: 'a3b368c0-29e2-11d6-a3c7-0050bae0a776', TEMPLATES: '3daea016-69b7-4ed4-9453-127911372fe6', TS_ATTRIBUTES: 'c339c860-29e2-11d6-a3c7-0050bae0a776' }
};
/* a member of a configuration object the file references (copyinfo) */
var CATALOG_CLASS = 'cf4abea6-37b2-11d4-940f-008048da11f9';
var STORAGE_CLASS = '46b4cd97-fd13-4eaa-aba2-3bddd7699218', STYLE_CLASS = '58848766-36ea-4076-8800-e91eb49590d7',
    COMMON_FORM_CLASS = '07ee8426-87f1-11d5-b99c-0050bae0a95d';
var TEMPLATE_TYPE = { SpreadsheetDocument: 0, BinaryData: 1, ActiveDocument: 2, HTMLDocument: 3, TextDocument: 4, GeographicalSchema: 5, DataCompositionSchema: 6, DataCompositionAppearanceTemplate: 7, GraphicalSchema: 8, AddIn: 9, AnalyticsSystemSchema: 10 };

/* <Synonym> → {n,"lang","text",…} */
function localString(el) {
    var items = kids(el, 'item');
    if (!items.length) return ['0'];
    var out = [String(items.length)];
    items.forEach(function (i) { var c = kid(i, 'content'); out.push(S(text(i, 'lang')), S(c ? c.text : '')); });
    return out;
}
/* {3,{1,0,id},"Name",{synonym},"comment",0,0,NIL,0} */
function nameBlock(id, props) {
    return ['3', ['1', '0', id], S(text(props, 'Name')), localString(kid(props, 'Synonym')), S(kid(props, 'Comment')?.text ?? ''), '0', '0', NIL, '0'];
}

/* the platform's types by their XML names (the reverse of the form export's tables) */
var PLATFORM_TYPES = null;
var PLATFORM_TYPE_NAMESPACES = new Set();
var PLATFORM_SCOPED_TYPES = new Set();
function platformTypes() {
    if (PLATFORM_TYPES) return PLATFORM_TYPES;
    PLATFORM_TYPES = Object.create(null);
    var FX = root.V8FormExport || (typeof require === 'function' ? require('./v8-form-export.js') : null);
    var tt = FX && FX.typeTables;
    /* the platform's types and the configuration's type sets (cfg:CatalogRef …) by the names the export writes */
    if (tt) [tt.platform, tt.sets].forEach(function (types) {
        Object.keys(types).forEach(function (id) {
            var name = types[id];
            if (!PLATFORM_TYPES[name]) PLATFORM_TYPES[name] = id;
            var namespace = /^ xmlns:[^=]+="([^"]+)"$/.exec(tt.namespaces && tt.namespaces[name] || '');
            if (namespace) {
                PLATFORM_TYPES[namespace[1] + ' ' + name.slice(name.indexOf(':') + 1)] = id;
                PLATFORM_TYPE_NAMESPACES.add(namespace[1]);
                PLATFORM_SCOPED_TYPES.add(name);
            }
        });
    });
    if (PLATFORM_TYPES['cfg:AnyIBRef']) PLATFORM_TYPES['cfg:AnyRef'] = PLATFORM_TYPES['cfg:AnyIBRef'];
    return PLATFORM_TYPES;
}

function qualifierValue(qualifier, property, allowed, note) {
    var value = kid(qualifier, property);
    if (!value) return '';
    var result = text(value);
    if (!allowed.test(result)) note(qualifier.tag + '.' + property + ': значение ' + result + ' не переводится');
    return result;
}

function canonicalQualifierInteger(value) {
    var parts = /^([+-]?)(?:(\d+)(?:\.0*)?|\.0+)$/.exec(value);
    if (!parts) return value;
    var digits = parts[2] ? parts[2].replace(/^0+(?=\d)/, '') : '0';
    return parts[1] === '-' && digits !== '0' ? '-' + digits : digits;
}

/* The qualifiers of a type as the platform completes them on import: no length is an unlimited one whatever is said of it, a length
 * without its kind is fixed, a number without digits has no fraction. */
var QUALIFIER_FIELDS = { StringQualifiers: ['Length', 'AllowedLength'], BinaryDataQualifiers: ['Length', 'AllowedLength'],
    NumberQualifiers: ['Digits', 'FractionDigits', 'AllowedSign'], DateQualifiers: ['DateFractions'] };
function completedQualifiers(el) {
    if (!el || !Object.hasOwn(QUALIFIER_FIELDS, el.tag)) return el;
    var said = function (tag) { return text(kid(el, tag)); };
    if (QUALIFIER_FIELDS[el.tag].every(said)) return el;
    var values = /^(String|BinaryData)/.test(el.tag)
        ? said('Length') ? { AllowedLength: canonicalQualifierInteger(said('Length')) === '0' ? 'Variable' : 'Fixed' } : { Length: '0', AllowedLength: 'Variable' }
        : el.tag === 'DateQualifiers' ? { DateFractions: 'DateTime' }
        : said('Digits') ? { FractionDigits: said('FractionDigits') || '0', AllowedSign: said('AllowedSign') || 'Any' }
        : { Digits: '0', FractionDigits: '0', AllowedSign: said('AllowedSign') || 'Any' };
    var prefix = /^.*:/.exec(el.name) || '';
    return Object.assign({}, el, { kids: QUALIFIER_FIELDS[el.tag].map(function (tag) {
        var own = kid(el, tag);
        return own && values[tag] === undefined ? own : { tag: tag, name: prefix + tag, attrs: {}, kids: [], text: values[tag] };
    }) });
}

/* <Type> → {"Pattern", …}; ownTypes: XML name → TypeId of the object's own generated types */
function pattern(el, ownTypes, note) {
    var out = [S('Pattern')];
    if (!el) return out;
    var sq = completedQualifiers(kid(el, 'StringQualifiers')), nq = completedQualifiers(kid(el, 'NumberQualifiers'));
    var dq = completedQualifiers(kid(el, 'DateQualifiers')), bq = completedQualifiers(kid(el, 'BinaryDataQualifiers'));
    el.kids.forEach(function (t) {
        var info = TYPE_NAMESPACE_INFO.get(t), v = info ? info.value : t.text.trim();
        if (t.tag === 'TypeId') {
            if (TYPE_ID.test(v)) out.push([S('#'), v.toLowerCase()]);
            else note('TypeId: идентификатор ' + v + ' не переводится');
            return;
        }
        if (t.tag !== 'Type' && t.tag !== 'TypeSet') return;
        if (info && info.namespace !== undefined && !TYPE_NAMESPACES[info.namespace] &&
            /^(xs|v8|cfg)$/.test(info.prefix)) {
            var qualifiedId = platformTypes()[info.namespace + ' ' + v.slice(v.indexOf(':') + 1)];
            if (qualifiedId) out.push([S('#'), qualifiedId]);
            else note('тип ' + v + ' не переводится');
            return;
        }
        if (v === 'xs:string') {
            var len = sq ? canonicalQualifierInteger(text(sq, 'Length')) : '0';
            var fixed = qualifierValue(sq, 'AllowedLength', /^(Fixed|Variable)$/, note) === 'Fixed';
            out.push(len === '0' && !fixed ? [S('S')] : [S('S'), len, fixed ? '0' : '1']);
        } else if (v === 'xs:decimal') {
            var nd = nq ? canonicalQualifierInteger(text(nq, 'Digits')) : '0';
            var nf = nq ? canonicalQualifierInteger(text(nq, 'FractionDigits')) : '0';
            var ns = qualifierValue(nq, 'AllowedSign', /^(Any|Nonnegative)$/, note) === 'Nonnegative' ? '1' : '0';
            /* a number without limits is {"N"} alone (БСП, ДО: never {"N",0,0,0}) */
            out.push(nd === '0' && nf === '0' && ns === '0' ? [S('N')] : [S('N'), nd, nf, ns]);
        } else if (v === 'xs:boolean') out.push([S('B')]);
        else if (v === 'xs:base64Binary') {
            var length = canonicalQualifierInteger(text(bq, 'Length')) || '0';
            var fixedBinary = qualifierValue(bq, 'AllowedLength', /^(Fixed|Variable)$/, note) === 'Fixed';
            out.push(length === '0' && !fixedBinary ? [S('R')] : [S('R'), length, fixedBinary ? '0' : '1']);
        }
        else if (v === 'v8:Null') out.push([S('L')]);
        else if (v === 'v8:Type') out.push([S('T')]);
        else if (v === 'xs:dateTime') {
            var f = qualifierValue(dq, 'DateFractions', /^(Date|Time|DateTime)$/, note);
            out.push(f === 'Date' ? [S('D'), S('D')] : f === 'Time' ? [S('D'), S('T')] : [S('D')]);
        } else if (ownTypes[v]) out.push([S('#'), ownTypes[v]]);
        else {
            var separator = v.indexOf(':'), namespace = info && info.namespace;
            var platform = platformTypes();
            var id = namespace === undefined || !PLATFORM_SCOPED_TYPES.has(v) ? platform[v] : undefined;
            if (namespace) id = platform[namespace + ' ' + v.slice(separator + 1)] || id;
            if (id) out.push([S('#'), id]);
            else note('тип ' + v + ' не переводится');
        }
    });
    return out;
}

// Compare type descriptions by namespace without rewriting the input document.
function normalizedTypeDescription(el) {
    var platform = platformTypes();
    function normalize(node, wrapper) {
        if (!wrapper && !TYPE_ELEMENTS.test(node.tag)) return node;
        if (!wrapper) node = completedQualifiers(node);
        var scope = TYPE_NAMESPACE_INFO.get(node);
        var tag = node.tag, name = !wrapper && scope && scope.name || node.name, value = scope ? scope.value : node.text.trim();
        if (!wrapper && (tag === 'Type' || tag === 'TypeSet')) {
            var namespace = scope && scope.namespace;
            var id = namespace && !TYPE_NAMESPACES[namespace]
                ? platform[namespace + ' ' + value.slice(value.indexOf(':') + 1)] : platform[value];
            if (id) {
                tag = 'TypeId';
                name = 'v8:TypeId';
                value = id;
            }
        }
        if (tag === 'TypeId' && TYPE_ID.test(value)) value = value.toLowerCase();
        if (!wrapper && /^(Length|Digits|FractionDigits)$/.test(node.tag)) value = canonicalQualifierInteger(value);
        var rewrittenValue = node.text !== value;
        var children = node.kids.map(function (child) { return normalize(child, false); });
        var attrs = node.attrs;
        var declarations = Object.keys(attrs).filter(function (key) {
            return (key === 'xmlns' || key.startsWith('xmlns:')) &&
                (Object.hasOwn(TYPE_NAMESPACES, attrs[key]) || PLATFORM_TYPE_NAMESPACES.has(attrs[key]));
        });
        if (name === node.name && !rewrittenValue && !declarations.length &&
            children.every(function (child, i) { return child === node.kids[i]; })) return node;
        if (declarations.length) {
            attrs = Object.assign({}, attrs);
            declarations.forEach(function (key) { delete attrs[key]; });
        }
        return Object.assign({}, node, { tag: tag, name: name, attrs: attrs, text: rewrittenValue ? value : node.text, kids: children });
    }
    return normalize(el, true);
}

/* a typed value element (MinValue, FillValue…) → {"U"} {"N",5} {"S","x"} {"B",1} {"D",…} */
function typedValue(el, note, ownTypes) {
    if (!el) return [S('U')];
    var X = root.V8Export || (typeof require === 'function' ? require('./v8-export.js') : null);
    var encoded = X && encodeExternalValue(el, X._, ownTypes);
    if (encoded) return encoded;
    note('значение ' + el.attrs['xsi:type']);
    return [S('U')];
}

var TYPE_DESIGN_REF = '5c14e26f-099b-4d37-84a6-b433d87400da', TYPE_FIXED_ARRAY = '4500381b-db30-4a10-9db4-990038032acf';
var CHECKING = { DontCheck: '0', ShowError: '1' };
var CHOICE_FOLDERS = { Items: '0', Folders: '1', FoldersAndItems: '2' };
var QUICK_CHOICE = { DontUse: '0', Use: '1', Auto: '2' };
var CREATE_ON_INPUT = { Auto: '0', DontUse: '1', Use: '2' };
var CHOICE_HISTORY = { Auto: '0', DontUse: '1' };
function pick(map, v, what, note) { if (Object.hasOwn(map, v)) return map[v]; note(what + ' ' + v); return map[Object.keys(map)[0]]; }

var ATTRIBUTE_DESCRIPTOR_PROPERTIES = new Set(['Name', 'Synonym', 'Comment', 'Type', 'PasswordMode',
    'Format', 'EditFormat', 'ToolTip', 'MarkNegatives', 'Mask', 'MultiLine', 'ExtendedEdit', 'MinValue', 'MaxValue',
    'FillChecking', 'ChoiceFoldersAndItems', 'ChoiceParameterLinks', 'ChoiceParameters', 'QuickChoice', 'CreateOnInput',
    'ChoiceForm', 'LinkByType', 'ChoiceHistoryOnInput']);
var COLUMN_DESCRIPTOR_PROPERTIES = new Set([...ATTRIBUTE_DESCRIPTOR_PROPERTIES, 'FillFromFillingValue', 'FillValue']);
var TABLE_DESCRIPTOR_PROPERTIES = new Set(['Name', 'Synonym', 'Comment', 'ToolTip', 'FillChecking', 'StandardAttributes']);
var TEMPLATE_DESCRIPTOR_PROPERTIES = new Set(['Name', 'Synonym', 'Comment', 'TemplateType']);

function checkDescriptorProperties(properties, supported, note) {
    var seen = new Set();
    for (var property of properties ? properties.kids : []) {
        if (!supported.has(property.tag) || seen.has(property.tag)) note('свойство ' + property.tag + ' не собрано однозначно');
        seen.add(property.tag);
    }
}

/* one attribute record {27, {2, nameBlock, pattern}, …} */
function attributeRecord(a, ownTypes, column, notes, references, strict) {
    var members = references?.members;
    var p = kid(a, 'Properties'), name = text(p, 'Name');
    function note(m) { notes.push('Реквизит ' + name + ': ' + m); }
    if (strict) checkDescriptorProperties(p, column ? COLUMN_DESCRIPTOR_PROPERTIES : ATTRIBUTE_DESCRIPTOR_PROPERTIES, note);
    /* {5006, n, (name, k, k × {0, id}, change)×n}: the path by the ids of the object's members */
    var linkProperty = kid(p, 'ChoiceParameterLinks'), parameterProperty = kid(p, 'ChoiceParameters');
    var links = ['5006', '0'], params = ['0', '0'];
    if (strict) {
        var X = root.V8Export || (typeof require === 'function' ? require('./v8-export.js') : null);
        if (linkProperty) {
            var encodedLinks = encodeChoiceLinks(linkProperty, '5006', members);
            if (encodedLinks) links = encodedLinks;
            else note('ChoiceParameterLinks не переводится');
        }
        if (parameterProperty) {
            var encodedParams = X && encodeChoiceParameters(parameterProperty, X._, ownTypes);
            if (encodedParams) params = encodedParams;
            else note('ChoiceParameters не переводится');
        }
    } else {
        var lk = kids(linkProperty, 'Link'), cp = kids(parameterProperty, 'item');
        links[1] = String(lk.length);
        params[1] = String(cp.length);
        lk.forEach(function (l) {
            var refs = choiceMemberRefs(text(l, 'DataPath'), members);
            if (!refs) { note('связь параметров выбора ' + text(l, 'DataPath')); refs = []; }
            links.push(S(text(l, 'Name')), String(refs.length), ...refs);
            links.push(text(l, 'ValueChange') === 'DontChange' ? '1' : '0');
        });
        cp.forEach(function (i) { params.push(S(i.attrs.name), typedValue(kid(i, 'value'), note, ownTypes)); });
    }
    var choiceForm = text(p, 'ChoiceForm');
    var choiceFormId = choiceForm ? references?.form(choiceForm) : NIL;
    if (!choiceFormId) note('форма выбора ' + choiceForm + ' не переводится');
    var typeLink = encodeLinkByType(kid(p, 'LinkByType'), members);
    if (!typeLink) note('связь по типу не переводится');
    var fill = kid(p, 'FillValue');
    var fillValue = column ? typedValue(fill, note, ownTypes) : [S('S'), S('')];
    var flagNote = strict ? note : undefined;
    return ['27', ['2', nameBlock(a.attrs.uuid, p), pattern(kid(p, 'Type'), ownTypes, note)],
        bool(p, 'PasswordMode', flagNote), localString(kid(p, 'Format')), localString(kid(p, 'ToolTip')), bool(p, 'MarkNegatives', flagNote), S(text(p, 'Mask')),
        bool(p, 'MultiLine', flagNote), typedValue(kid(p, 'MinValue'), note, ownTypes), typedValue(kid(p, 'MaxValue'), note, ownTypes),
        pick(CHOICE_FOLDERS, text(p, 'ChoiceFoldersAndItems'), 'ChoiceFoldersAndItems', note), choiceFormId || NIL,
        pick(QUICK_CHOICE, text(p, 'QuickChoice'), 'QuickChoice', note), pick(CHECKING, text(p, 'FillChecking'), 'FillChecking', note),
        links, typeLink || ['3', '0', '0'], params, bool(p, 'ExtendedEdit', flagNote), localString(kid(p, 'EditFormat')), fillValue,
        column ? bool(p, 'FillFromFillingValue', flagNote) : '0', pick(CREATE_ON_INPUT, text(p, 'CreateOnInput'), 'CreateOnInput', note),
        pick(CHOICE_HISTORY, text(p, 'ChoiceHistoryOnInput'), 'ChoiceHistoryOnInput', note)];
}
function group(id, entries) { return [id, String(entries.length)].concat(entries); }

/* The object's generated types: XML name → TypeId (and the ids of each). */
function generatedTypes(el) {
    var out = {};
    kids(kid(el, 'InternalInfo'), 'GeneratedType').forEach(function (g) { out['cfg:' + g.attrs.name] = { type: text(g, 'TypeId'), value: text(g, 'ValueId'), category: g.attrs.category }; });
    return out;
}

// ---------------------------------------------------------------- streams

function moduleStream(textValue) {
    var t = asText(textValue);
    var entries = [{ name: 'info', data: bytesOf('{3,1,0,"",0}') }, { name: 'text', data: withBom(t) }];
    return C.write(32, entries, {});
}

function appendHtmlResources(fields, files, prefix, filesWithPrefix) {
    var resources = filesWithPrefix ? filesWithPrefix(prefix) : Object.keys(files).filter(function (file) { return file.indexOf(prefix) === 0; }).sort();
    fields.push(String(resources.length));
    resources.forEach(function (file) {
        fields.push(S(file.slice(prefix.length)), '1', { b64: b64(asBytes(files[file])) });
    });
}

/* Help.xml and the adjacent HTML pages and resources. */
/* the platform's pictures of an external file's help back to their links (the reverse of the export's stdHelpPictures) */
function stdHelpPicturePage(page) {
    var P = root.V8Export || (typeof require === 'function' ? require('./v8-export.js') : null), FX = root.V8FormExport || (typeof require === 'function' ? require('./v8-form-export.js') : null);
    var codes = P && P._ && P._.HELP_STD_PICTURES || {}, ids = FX && FX._ && FX._.tables.STD_PICTURE_UUID || {};
    return page.replace(/src="StdPicture\.([^"/#]+)"/g, function (all, name) {
        var code = Object.keys(codes).filter(function (k) { return codes[k] === name; })[0];
        if (code) return 'src="../../mdpicture/idn' + code + '"';
        var id = Object.keys(ids).filter(function (k) { return ids[k] === name; })[0];
        return id ? 'src="../../mdpicture/id' + id + '/00000000-0000-0000-0000-000000000000"' : all;
    });
}
function helpStream(files, dir, notes, rewritePage, filesWithPrefix, legacyLineBreaks) {
    var pages = kids(parseXml(asText(files[dir + 'Help.xml'])), 'Page');
    var out = ['5', String(pages.length)];
    pages.forEach(function (p) {
        var lang = p.text.trim(), page = files[dir + 'Help/' + lang + '.html'];
        if (page == null) { notes.push('Справка: нет страницы ' + lang); page = ''; }
        if (rewritePage && typeof page === 'string') page = rewritePage(page);
        // A legacy help export keeps CRLF where the stored HTML has an extra CR.
        if (typeof page === 'string') page = page.replace(/\r?\n/g, function (ending) { return legacyLineBreaks ? '\r' + ending : '\r\n'; });
        out.push(S(lang), { b64: b64(asBytes(page)) });
    });
    appendHtmlResources(out, files, dir + 'Help/_files/', filesWithPrefix);
    return binaryTemplateRecord(out);
}

// ---------------------------------------------------------------- DCS

function escText(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function escAttrValue(s) { return escText(s).replace(/"/g, '&quot;'); }
/* an element back to XML: a leaf keeps its text, an element with children only its children */
function xmlOf(el, depth, rename, extraAttrs) {
    var pad = new Array(depth + 1).join('\t'), name = rename || el.name;
    var a = (extraAttrs || '') + Object.keys(el.attrs).map(function (k) { return ' ' + k + '="' + escAttrValue(el.attrs[k]) + '"'; }).join('');
    if (!el.kids.length) return pad + '<' + name + a + (el.text ? '>' + escText(el.text) + '</' + name + '>' : '/>');
    return pad + '<' + name + a + '>\r\n' + el.kids.map(function (k) { return xmlOf(k, depth + 1); }).join('\r\n') + '\r\n' + pad + '</' + name + '>';
}
var DCS_NS = ' xmlns:dcscom="http://v8.1c.ru/8.1/data-composition-system/common" xmlns:dcscor="http://v8.1c.ru/8.1/data-composition-system/core" xmlns:dcsset="http://v8.1c.ru/8.1/data-composition-system/settings" xmlns:v8="http://v8.1c.ru/8.1/data/core" xmlns:v8ui="http://v8.1c.ru/8.1/data/ui"';
var XS_NS = ' xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"';
var DCS_TEMPLATES = { template: 1, groupTemplate: 1, groupHeaderTemplate: 1, fieldTemplate: 1, totalFieldsTemplate: 1 };
/* ibcmd reverses the pairs of a stored Map both ways (its export and its import): an export of its own goes back reversed;
 * an export of Designer (opts.like = "designer") keeps the stored order */
var likeDesigner = false;
function reverseMaps(el) {
    if (el.tag === 'Value' && el.attrs['xsi:type'] === 'v8:Map') el.kids.reverse();
    el.kids.forEach(reverseMaps);
}
function encodeDcsReferences(el, references, namespaces) {
    if (references.types) {
        var inherited = namespaces;
        Object.keys(el.attrs).forEach(function (attr) {
            if (attr.indexOf('xmlns:') !== 0) return;
            if (namespaces === inherited) namespaces = Object.create(inherited || null);
            namespaces[attr.slice(6)] = el.attrs[attr];
        });
        // The readable schema names configuration types. The stored
        // TypeDescription refers to those same types by UUID.
        var typeElement = /^([^:]+):(Type|TypeSet)$/.exec(el.name);
        if (namespaces && typeElement && namespaces[typeElement[1]] === 'http://v8.1c.ru/8.1/data/core') {
            var qname = /^([^:]+):([^:]+)$/.exec(el.text.trim());
            var typeId = qname && namespaces[qname[1]] === 'http://v8.1c.ru/8.1/data/enterprise/current-config' &&
                (typeElement[2] === 'Type' || /^Any(?:IB)?Ref$/.test(qname[2])) &&
                references.types[qname[2]];
            if (typeof typeId === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(typeId)) {
                el.name = 'v8:TypeId';
                el.tag = 'TypeId';
                el.text = typeId;
                if (Object.keys(el.attrs).length === 1) delete el.attrs['xmlns:' + qname[1]];
            }
        }
    }
    var type = el.attrs['xsi:type'];
    var isColor = type === 'v8ui:Color';
    var isStyleFont = type === 'v8ui:Font' && el.attrs.kind === 'StyleItem';
    if (references.styleId && (isColor || isStyleFont)) {
        var reference = isColor ? el.text.trim() : el.attrs.ref;
        var name = /^style:(.+)$/.exec(reference || '');
        var id = name && references.styleId(name[1]);
        if (id) {
            if (isColor) el.text = '0:' + id;
            else el.attrs.ref = '0:' + id;
        }
    }
    /* a common picture the export names in the ui namespace is stored by its id: ibcmd drops every picture
     * of a schema that keeps the name (its own export writes the name back) */
    var named = type === 'v8ui:Picture' && /^v8ui:(.+)$/.exec(el.attrs.ref || '');
    var namedId = named && references.commonPictureId && references.commonPictureId(named[1]);
    if (namedId) el.attrs.ref = '0:' + namedId;
    var picture = /^([^:]+):Picture$/.exec(type || '');
    if (picture && el.attrs['xmlns:' + picture[1]] === 'http://v8.1c.ru/8.3/xcf/readable' &&
        !el.kids.length && !el.text.trim() && Object.keys(el.attrs).length === 2) {
        delete el.attrs['xmlns:' + picture[1]];
        el.attrs['xsi:type'] = 'v8ui:Picture';
    }
    var transparent = picture && text(kid(el, 'LoadTransparent'));
    if (picture && el.attrs['xmlns:' + picture[1]] === 'http://v8.1c.ru/8.3/xcf/readable' &&
        el.kids.length === 2 && (transparent === 'true' || transparent === 'false')) {
        var ref = /^(StdPicture|CommonPicture)\.(.+)$/.exec(text(kid(el, 'Ref')));
        var compact = ref && ref[1] === 'StdPicture' ? 'v8ui:' + ref[2] : null;
        if (ref && ref[1] === 'CommonPicture' && references.commonPictureId) {
            var pictureId = references.commonPictureId(ref[2]);
            if (pictureId) compact = '0:' + pictureId;
        }
        if (compact) {
            delete el.attrs['xmlns:' + picture[1]];
            el.attrs['xsi:type'] = 'v8ui:Picture';
            if (transparent === 'false') el.attrs.t = 'false';
            el.attrs.ref = compact;
            el.kids = [];
            el.text = '';
        }
    }
    /* a picture of its own is stored inline: its base64 in lines of 64 (УТ 11, ibcmd import) */
    var abs = picture && el.attrs['xmlns:' + picture[1]] === 'http://v8.1c.ru/8.3/xcf/readable' && el.kids.length === 2 &&
        text(kid(el, 'LoadTransparent')) === 'true' && text(kid(el, 'Abs'));
    var encoded = abs && references.pictureBase64 && references.pictureBase64(abs);
    var data = !encoded && abs && references.pictureFile && references.pictureFile(abs);
    if (encoded || data) {
        delete el.attrs['xmlns:' + picture[1]];
        el.attrs['xsi:type'] = 'v8ui:Picture';
        el.kids = [];
        el.text = (encoded || b64(data)).replace(/.{64}(?=.)/g, '$&\r\n');
    }
    el.kids.forEach(function (child) { encodeDcsReferences(child, references, namespaces); });
    /* conditional appearance with a named (standard) picture loses every such picture on the platform's export
     * when any of its items keeps an empty selection or filter (ibcmd 8.3.27, its own import alike); the export
     * writes them back, so they are not stored there */
    if (/(^|:)conditionalAppearance$/.test(el.tag) && namesPicture(el)) {
        el.kids.forEach(function (item) {
            item.kids = item.kids.filter(function (k) {
                return !(/(^|:)(selection|filter)$/.test(k.tag) && !k.kids.length && !k.text.trim() && !Object.keys(k.attrs).length);
            });
        });
    }
}
function namesPicture(el) {
    if (!el) return false;
    if (el.attrs['xsi:type'] === 'v8ui:Picture' && /^v8ui:/.test(el.attrs.ref || '')) return true;
    return el.kids.some(namesPicture);
}
/* Template.xml of a schema → the stored stream: a header (0, the number of
 * variants, the length of the schema's document and of each variant's), the
 * schema, each variant's settings, the schema's templates. */
function dcsStream(xml, name, notes, references) {
    var schema = parseXml(asText(xml));
    if (!schema || schema.tag !== 'DataCompositionSchema') { notes.push('Макет ' + name + ': не схема компоновки'); return null; }
    if (references) encodeDcsReferences(schema, references);
    if (!likeDesigner) reverseMaps(schema);
    var variants = [], templates = [], rest = [];
    schema.kids.forEach(function (k) {
        if (DCS_TEMPLATES[k.tag]) { templates.push(k); return; }
        if (k.tag === 'calculatedField') {
            var appearance = kid(k, 'appearance');
            if (appearance && !appearance.kids.length && !appearance.text.trim() && !Object.keys(appearance.attrs).length) {
                // The platform projects this stored default format as an explicit empty appearance.
                appearance.kids.push(parseXml('<dcscor:item xsi:type="dcsset:SettingsParameterValue">' +
                    '<dcscor:use>false</dcscor:use><dcscor:parameter>Формат</dcscor:parameter>' +
                    '<dcscor:value xsi:type="xs:string"/></dcscor:item>'));
            }
        }
        if (k.tag === 'settingsVariant') {
            var s = kid(k, 'settings');
            k.kids = k.kids.filter(function (x) { return x !== s; });
            variants.push(s);
        }
        rest.push(k);
    });
    /* a table cell of an area template keeps its appearance by index into a list after the schema; the same
     * appearance is listed once, in the order the cells first use it, and a cell without one uses an empty one */
    var looks = [], lookIndex = {};
    (function cells(el) {
        el.kids.forEach(function (k) {
            if (k.tag === 'tableCell') {
                var look = kid(k, 'appearance'), key = look ? look.kids.map(function (x) { return xmlOf(x, 2); }).join('\r\n') : '';
                if (!(key in lookIndex)) { lookIndex[key] = looks.length; looks.push(key); }
                var ref = { tag: 'appIndex', name: 'dcsat:appIndex', attrs: {}, kids: [], text: String(lookIndex[key]) };
                k.kids = look ? k.kids.map(function (x) { return x === look ? ref : x; }) : k.kids.concat([ref]);
            }
            cells(k);
        });
    })({ kids: templates });
    var lookList = looks.map(function (key) {
        var open = '\t<appearance xmlns="http://v8.1c.ru/8.1/data-composition-system/area-template"' + DCS_NS + ' xsi:type="TableCellAppearance"';
        return key ? open + '>\r\n' + key + '\r\n\t</appearance>' : open + '/>';
    });
    var head = '﻿<?xml version="1.0" encoding="UTF-8"?>\r\n';
    function schemaFile(kidsList, after) {
        var open = '<SchemaFile xmlns=""' + XS_NS + '>\r\n';
        var areaNamespace = after && after.length ? ' xmlns:dcsat="http://v8.1c.ru/8.1/data-composition-system/area-template"' : '';
        var body = kidsList.length
            ? '\t<dataCompositionSchema xmlns="http://v8.1c.ru/8.1/data-composition-system/schema"' + DCS_NS + areaNamespace + '>\r\n' + kidsList.map(function (k) { return xmlOf(k, 2); }).join('\r\n') + '\r\n\t</dataCompositionSchema>'
            : '\t<dataCompositionSchema xmlns="http://v8.1c.ru/8.1/data-composition-system/schema"/>';
        return head + open + body + (after && after.length ? '\r\n' + after.join('\r\n') : '') + '\r\n</SchemaFile>';
    }
    var docs = [schemaFile(rest)];
    variants.forEach(function (s) {
        var own = {};
        Object.keys(s.attrs).forEach(function (k) { if (k.indexOf('xmlns') === 0) own[k] = s.attrs[k]; });
        /* 8.5 reads a standard picture of the settings only under the palette namespace (an 8.3 export has none;
         * without it ibcmd 8.5 exports the picture empty) */
        if (references && references.v85 && !own['xmlns:pal']) {
            var withPal = {}, put = function () { withPal['xmlns:pal'] = 'http://v8.1c.ru/8.1/data/ui/colors/palette'; };
            Object.keys(own).forEach(function (k) { if (!('xmlns:pal' in withPal) && k > 'xmlns:pal' && /^xmlns:/.test(k)) put(); withPal[k] = own[k]; });
            if (!('xmlns:pal' in withPal)) put();
            own = withPal;
        }
        var el = { name: 'Settings', tag: 'Settings', attrs: own, kids: s.kids, text: s.text };
        docs.push(head + xmlOf(el, 0, 'Settings', ' xmlns="http://v8.1c.ru/8.1/data-composition-system/settings"' + XS_NS + DCS_NS).replace(/<(\/?)dcsset:/g, '<$1'));
    });
    docs.push(schemaFile(templates, lookList));
    var parts = docs.map(bytesOf), headLen = 8 + 8 * (1 + variants.length), size = headLen;
    parts.forEach(function (p) { size += p.length; });
    var out = new Uint8Array(size), dv = new DataView(out.buffer);
    dv.setUint32(0, 0, true); dv.setUint32(4, variants.length, true);
    for (var i = 0; i <= variants.length; i++) { dv.setUint32(8 + 8 * i, parts[i].length, true); dv.setUint32(12 + 8 * i, 0, true); }
    var at = headLen;
    parts.forEach(function (p) { out.set(p, at); at += p.length; });
    return out;
}

/* The native HTML and binary template records wrap their base64 at 64 columns.
 * A completed base64 line has a CR of its own before the record's CRLF. Some stored records omit
 * that break after a final complete line: endFullLine (called per base64 value, in order) says so. */
function binaryTemplateRecord(fields, endFullLine) {
    var body = fields.map(function (value) {
        if (value && value.b64 !== undefined) {
            var data = value.b64.replace(/.{64}(?=.)/g, '$&\r\r\n');
            var endLine = typeof endFullLine === 'function' ? endFullLine(value) : endFullLine !== false;
            if (endLine && value.b64.length && value.b64.length % 64 === 0) data += '\r\r\n';
            return '\r\n{#base64:' + data + '}';
        }
        return brace(value);
    }).join(',');
    var last = fields[fields.length - 1];
    return '{' + body + (last && last.b64 !== undefined ? '\r\n' : '') + '}';
}

/* a template's content by its type, or null when it is not built yet */
/* A template whose source is there but whose stream was not built: the file would go out without it. The note has one
 * wording, «Макет X не собран», by which the assembly of BSLEdit (epfunpack.cpp, AssembleOwn) falls back to the platform. */
function templateStream(type, files, dir, name, notes, references) {
    var out = templateStreamOf(type, files, dir, name, notes, references), ext = dir + 'Ext/';
    if (out == null && ['Template.xml', 'Template.txt', 'Template.bin'].some(function (f) { return (ext + f) in files; })) notes.push('Макет ' + name + ' не собран');
    return out;
}
function templateStreamOf(type, files, dir, name, notes, references) {
    var ext = dir + 'Ext/';
    if (type === 'DataCompositionSchema') {
        var d = files[ext + 'Template.xml'];
        if (d == null) return null;
        /* a picture of the schema's appearance kept as a file beside it (<xr:Abs>value.png</xr:Abs>) */
        var collisions = references?.dcsPictureCollisions, occurrences = new Map();
        var dcsRefs = Object.assign({}, references, {
            pictureFile: function (abs) { var f = files[ext + 'Template/' + abs]; return f == null ? null : asBytes(f); },
            pictureBase64: collisions && function (abs) {
                if (!Object.hasOwn(collisions, abs)) return null;
                var index = occurrences.get(abs) || 0;
                occurrences.set(abs, index + 1);
                return collisions[abs][index];
            }
        });
        var content = dcsStream(d, name, notes, dcsRefs);
        if (collisions && Object.entries(collisions).some(function ([abs, values]) { return occurrences.get(abs) !== values.length; })) {
            throw new Error('Снимок картинок СКД не соответствует макету ' + name);
        }
        return content;
    }
    /* an appearance template is stored as it is exported */
    if (type === 'DataCompositionAppearanceTemplate') { var ap = files[ext + 'Template.xml']; return ap == null ? null : withBom(asText(ap)); }
    /* a spreadsheet: web/template-export.js (with template-markup.js) writes the MOXCEL stream */
    if (type === 'SpreadsheetDocument') {
        var sx = files[ext + 'Template.xml'], TE = root.TemplateExport;
        if (sx == null) return null;
        if (!TE) { notes.push('Макет ' + name + ': не загружен web/template-export.js'); return null; }
        try {
            var pics = {}, prefix = ext + 'Template/';
            var paths = references && references.filesWithPrefix ? references.filesWithPrefix(prefix)
                : Object.keys(files).filter(function (file) { return file.indexOf(prefix) === 0; });
            paths.forEach(function (file) { pics[file.slice(prefix.length)] = b64(asBytes(files[file])); });
            return bytesOf(TE.file(TE.create(asText(sx), Object.assign({ pictures: pics, dumpDefaultFormat: true, note: function (m) { notes.push('Макет ' + name + ': ' + m); } }, references))));
        } catch (e) { notes.push('Макет ' + name + ': ' + e.message); return null; }
    }
    if (type === 'TextDocument') { var t = files[ext + 'Template.txt']; return t == null ? null : asBytes(t); }
    /* an active document: Template.bin is the stored record itself */
    if (type === 'ActiveDocument') { var ad = files[ext + 'Template.bin']; return ad == null ? null : asBytes(ad); }
    if (type === 'BinaryData' || type === 'AddIn' || type === 'AnalyticsSystemSchema') {
        var bin = files[ext + 'Template.bin'];
        return bin == null ? null : withBom(binaryTemplateRecord(['1', { b64: b64(asBytes(bin)) }]));
    }
    if (type === 'HTMLDocument') {
        var x = files[ext + 'Template.xml'];
        if (x == null) return null;
        var pages = kids(parseXml(asText(x)), 'Page'), out = ['5', String(pages.length)];
        pages.forEach(function (p) {
            var lang = p.text.trim(), page = files[ext + 'Template/' + lang + '.html'];
            if (references && references.htmlPage && typeof page === 'string') page = references.htmlPage(lang, page);
            out.push(S(lang), { b64: b64(asBytes(typeof page === 'string' ? page.replace(/\r?\n/g, '\r\n') : page || '')) });
        });
        appendHtmlResources(out, files, ext + 'Template/_files/', references && references.filesWithPrefix);
        return withBom(binaryTemplateRecord(out));
    }
    /* a geographical schema: web/v8-geo-xml.js; colours and style fonts as a form's (web/v8-form-build.js) */
    if (type === 'GeographicalSchema') {
        var geo = files[ext + 'Template.xml'];
        if (geo == null) return null;
        var GX = root.V8GeoXml || (typeof require === 'function' ? require('./v8-geo-xml.js') : null);
        var GFB = root.V8FormBuild || (typeof require === 'function' ? require('./v8-form-build.js') : null);
        if (!GX || !GFB) { notes.push('Макет ' + name + ': не загружен web/v8-geo-xml.js'); return null; }
        /* the cells of 8.3: the module writes them as 8.5 does for format 85 */
        var gctx = { opts: Object.assign({}, references && references.styleOptions, { format: '83' }) };
        try {
            return withBom(GX.geoRecord(asText(geo), {
                format: (references && references.format) || '83', implicitMarkerNone: references && references.implicitMarkerNone,
                color: function (v) { return GFB._.colorCell(v, gctx); }, font: function (a) { return GFB._.fontCell(a, gctx); }
            }));
        } catch (e) { notes.push('Макет ' + name + ': ' + e.message); return null; }
    }
    /* a graphical schema: the builder of a configuration's schemas (web/v8-cf-build.js) */
    if (type === 'GraphicalSchema') {
        var CB = root.V8CfBuild || (typeof require === 'function' ? require('./v8-cf-build.js') : null);
        if (!CB || !CB.flowchartRecord) { notes.push('Макет ' + name + ': не загружен web/v8-cf-build.js'); return null; }
        if (files[ext + 'Template.xml'] == null) return null;
        var fc = CB.flowchartRecord(files, ext + 'Template', (references && references.format) || '83', notes);
        return fc == null ? null : withBom(fc);
    }
    notes.push('Макет ' + name + ' (' + type + ') пока не собирается');
    return null;
}

var VERSION = { '83': '80327', '85': '80501', '854': '80504' };

/* the references an external object's template is built with: a standard picture of a spreadsheet (v8ui:Print:
 * diadoc_4_49_5) goes by its platform reference */
function externalTemplateRefs(format, v854) {
    var TFB = root.V8FormBuild || (typeof require === 'function' ? (function () { try { return require('./v8-form-build.js'); } catch (e) { return null; } })() : null);
    return Object.assign({ format: format, v854: v854, importSpreadsheetXml: v854 }, TFB && { pictureReference: function (name) { return TFB._.standardPictureRef(name); } });
}
/* the spreadsheet templates of an external object as jobs for web/v8-template-pool.js, in the order of its descriptor */
function externalPoolSpec(files, base, child, format, v854) {
    var names = Object.keys(files), jobs = [];
    kids(child, 'Template').forEach(function (t) {
        var tname = t.text.trim(), tx = files[base + 'Templates/' + tname + '.xml'], dir = base + 'Templates/' + tname + '/';
        if (tx == null || !((dir + 'Ext/Template.xml') in files)) return;
        var te = parseXml(asText(tx)).kids[0];
        if (!te || text(kid(te, 'Properties'), 'TemplateType') !== 'SpreadsheetDocument') return;
        jobs.push({ dir: dir, name: tname, files: names.filter(function (f) { return f.indexOf(dir) === 0; }) });
    });
    return { mode: 'external', format: format, v854: v854, jobs: jobs };
}
/* a worker's side of externalPoolSpec: one template built as buildExternal builds it, the stream and its notes */
function externalPoolJob(spec, job, files) {
    var notes = [];
    var c = templateStream('SpreadsheetDocument', files, job.dir, job.name, notes, externalTemplateRefs(spec.format, spec.v854));
    return { stream: c, notes: notes };
}

/* the record of a tabular section's standard attributes the export writes as its <StandardAttributes> block */
var STANDARD = null, standardLine = null;
function standardAttributes(element, note, references) {
    var X = root.V8Export || (typeof require === 'function' ? require('./v8-export.js') : null);
    if (!STANDARD) {
        STANDARD = X.parse(Object.keys(X._.TS_STANDARD_SHAPES)[0]);
        standardLine = parseXml(X._.TS_STANDARD_XML.join('\n')).kids[0];
    }
    var out = JSON.parse(JSON.stringify(STANDARD)), bag = out[1][4];
    if (!element.kids.length) return out;
    var row = element.kids[0];
    if (element.kids.length !== 1 || row.tag !== 'StandardAttribute' || row.attrs.name !== 'LineNumber') {
        note('неизвестный набор стандартных реквизитов');
        return out;
    }
    if (row.kids.some(function (property) {
        var rule = X._.TS_LINE_PROPERTIES[property.tag];
        return rule && ((!bag.includes(rule[0]) && text(property) !== text(standardLine, property.tag)) ||
            (rule[1] === 'links' && property.kids.length));
    })) {
        out = X._.modernLineAttributeRecord();
        bag = out[1][4];
    }
    var seen = new Set();
    for (var property of row.kids) {
        var tag = property.tag, rule = X._.TS_LINE_PROPERTIES[tag];
        var slot = rule ? bag.indexOf(rule[0]) : -1;
        if (!seen.has(tag) && slot >= 0) {
            var value = encodeLineProperty(property, rule, bag[slot + 1], X._, references);
            if (value) {
                bag[slot + 1] = value;
                seen.add(tag);
                continue;
            }
        }
        var defaultProperty = kid(standardLine, tag);
        if (seen.has(tag) || !defaultProperty || xmlOf(property, 0) !== xmlOf(defaultProperty, 0, property.name)) {
            note('LineNumber: свойство ' + tag + ' не переведено');
        }
        seen.add(tag);
    }
    return out;
}

function encodeLineProperty(property, rule, baseline, codec, references) {
    var kind = rule[1], value = text(property), attributes = Object.keys(property.attrs);
    if (kind === 'value') return encodeExternalValue(property, codec, references.types);
    if (attributes.length) return;
    if (kind === 'link-by-type') {
        var typeLink = encodeLinkByType(property, references.members);
        if (typeLink) return [baseline[0], baseline[1], typeLink];
        return;
    }
    if (kind === 'links' || kind === 'parameters') {
        if (value) return;
        var data = kind === 'links' ? encodeChoiceLinks(property, baseline[2][0], references.members) : encodeChoiceParameters(property, codec, references.types);
        if (data) return [baseline[0], baseline[1], data];
        return;
    }
    if (kind === 'localized') {
        if (!value && property.kids.every(function (item) {
            return item.tag === 'item' && !text(item) && !Object.keys(item.attrs).length && item.kids.length === 2 &&
                ['lang', 'content'].every(function (tag) {
                    var field = kid(item, tag);
                    return field && !field.kids.length && !Object.keys(field.attrs).length;
                });
        })) return [baseline[0], baseline[1], localString(property)];
        return;
    }
    if (property.kids.length) return;
    if (kind === 'form-reference') {
        var id = references.form(value);
        if (id) return [baseline[0], baseline[1], [baseline[2][0], id]];
        return;
    }
    if (kind === 'text') return [baseline[0], S(property.text)];
    if (kind === 'boolean' && /^(true|false)$/.test(value)) return [baseline[0], value === 'true' ? '1' : '0'];
    if (!rule[2]) return;
    var token = Object.keys(rule[2]).find(function (key) { return rule[2][key] === value; });
    if (token !== undefined) return [baseline[0], baseline[1], kind === 'typed-enum' ? [baseline[1], token] : token];
}

function encodeExternalValue(element, codec, ownTypes) {
    if (Object.keys(element.attrs).filter(function (name) { return !name.startsWith('xmlns:'); }).length !== 1) return;
    var type = element.attrs['xsi:type'], value = text(element);
    if (type === 'v8:TypeDescription') {
        if (value || !validLineTypeDescription(element)) return;
        var unknown = false, description = pattern(element, ownTypes, function () { unknown = true; });
        if (!unknown) return [S('#'), codec.TABULAR_VALUE.description, description];
        return;
    }
    if (type === 'v8:Map') {
        if (value) return;
        var pairs = [String(element.kids.length)];
        for (var pair of element.kids) {
            if (pair.tag !== 'pair' || text(pair) || Object.keys(pair.attrs).length || pair.kids.length !== 2) return;
            var key = kid(pair, 'Key'), item = kid(pair, 'Value');
            if (!key || !item) return;
            var encodedKey = encodeExternalValue(key, codec, ownTypes), encodedItem = encodeExternalValue(item, codec, ownTypes);
            if (!encodedKey || !encodedItem) return;
            pairs.push([encodedKey, encodedItem]);
        }
        return [S('#'), codec.TABULAR_VALUE.map, pairs];
    }
    if (type === 'v8:FixedArray') {
        if (value) return;
        var entries = [String(element.kids.length)];
        for (var child of element.kids) {
            if (child.tag !== 'Value') return;
            var entry = encodeExternalValue(child, codec, ownTypes);
            if (!entry) return;
            entries.push(entry);
        }
        return [S('#'), TYPE_FIXED_ARRAY, entries];
    }
    if (element.kids.length) return;
    if (type === 'xr:DesignTimeRef') {
        var ids = value.split('.');
        if (ids.length === 2 && ids.every(function (id) { return /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id); })) {
            return [S('#'), TYPE_DESIGN_REF, ['0', ...ids]];
        }
        return;
    }
    if (element.attrs['xsi:nil'] === 'true' && !value) return [S('U')];
    if (type === 'ent:AccountType') {
        var account = Object.keys(codec.ACCOUNT_TYPES).find(function (code) { return codec.ACCOUNT_TYPES[code] === value; });
        if (account !== undefined) return [S('#'), codec.TABULAR_VALUE.account, account];
        return;
    }
    if (type === 'xs:string') return [S('S'), S(element.text)];
    if (type === 'xs:decimal' && codec.LINE_DECIMAL.test(value)) return [S('N'), value];
    if (type === 'xs:boolean' && /^(true|false)$/.test(value)) return [S('B'), value === 'true' ? '1' : '0'];
    if (type === 'xs:dateTime' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/.test(value)) return [S('D'), value.replace(/[-T:]/g, '')];
}
var LINE_QUALIFIERS = {
    StringQualifiers: { Length: /^\d+$/, AllowedLength: /^(Fixed|Variable)$/ },
    NumberQualifiers: { Digits: /^\d+$/, FractionDigits: /^\d+$/, AllowedSign: /^(Any|Nonnegative)$/ },
    DateQualifiers: { DateFractions: /^(Date|Time|DateTime)$/ }
};
function validLineTypeDescription(element) {
    var seen = new Set();
    for (var part of element.kids) {
        if (['Type', 'TypeSet', 'TypeId'].includes(part.tag)) {
            if (part.kids.length || !text(part) || !Object.keys(part.attrs).every(function (attr) { return attr.startsWith('xmlns:'); })) return false;
            continue;
        }
        if (!Object.hasOwn(LINE_QUALIFIERS, part.tag) || seen.has(part.tag) || text(part) || Object.keys(part.attrs).length) return false;
        seen.add(part.tag);
        var accepted = LINE_QUALIFIERS[part.tag], fields = new Set();
        for (var field of part.kids) {
            if (!Object.hasOwn(accepted, field.tag) || fields.has(field.tag) || field.kids.length || Object.keys(field.attrs).length ||
                !accepted[field.tag].test(text(field))) return false;
            fields.add(field.tag);
        }
        if (fields.size !== Object.keys(accepted).length) return false;
    }
    return true;
}
function encodeLinkByType(element, members) {
    if (!element) return ['3', '0', '0'];
    if (text(element) || Object.keys(element.attrs).length) return;
    if (!element.kids.length) return ['3', '0', '0'];
    var path = kid(element, 'DataPath'), item = kid(element, 'LinkItem');
    if (element.kids.length !== (path ? 1 : 0) + (item ? 1 : 0)) return;
    /* a link without a path is none, one without an item has the first */
    if (!path) return ['3', '0', '0'];
    if (!item) item = { text: '0', kids: [], attrs: {} };
    if (path.kids.length || Object.keys(path.attrs).length ||
        item.kids.length || Object.keys(item.attrs).length || !/^\d+$/.test(text(item))) return;
    var value = text(path);
    if (value === '0') return ['3', '1', ['0'], text(item)];
    var refs = members?.(value);
    if (!refs?.length) return;
    return ['3', String(refs.length)].concat(refs, text(item));
}
function choiceMemberRefs(value, members) {
    var refs = members?.(value);
    if (refs) return refs;
    var steps = value.split('/');
    if (steps.length > 1 && steps.every(function (step) { return step.startsWith('0:') && TYPE_ID.test(step.slice(2)); })) {
        return steps.map(function (step) { return ['0', step.slice(2).toLowerCase()]; });
    }
}
function encodeChoiceLinks(property, version, members) {
    if (text(property) || Object.keys(property.attrs).length) return;
    var out = [version, String(property.kids.length)];
    for (var link of property.kids) {
        if (link.tag !== 'Link' || text(link) || Object.keys(link.attrs).length || link.kids.length !== 3) return;
        var name = kid(link, 'Name'), path = kid(link, 'DataPath'), flag = kid(link, 'ValueChange');
        if (!name || name.kids.length || Object.keys(name.attrs).length || !path || path.kids.length ||
            Object.keys(path.attrs).length !== 1 || path.attrs['xsi:type'] !== 'xs:string' ||
            !flag || flag.kids.length || Object.keys(flag.attrs).length || !/^(Clear|DontChange)$/.test(text(flag))) return;
        var refs = choiceMemberRefs(text(path), members);
        if (!refs) return;
        out.push(S(name.text), String(refs.length), ...refs);
        out.push(text(flag) === 'DontChange' ? '1' : '0');
    }
    return out;
}
function encodeChoiceParameters(property, codec, ownTypes) {
    if (text(property) || Object.keys(property.attrs).length) return;
    var out = ['0', String(property.kids.length)];
    for (var item of property.kids) {
        var value = kid(item, 'value');
        if (item.tag !== 'item' || text(item) || typeof item.attrs.name !== 'string' || !value ||
            Object.keys(item.attrs).length !== 1 || item.kids.length !== 1) return;
        var entry = encodeExternalValue(value, codec, ownTypes);
        if (!entry) return;
        out.push(S(item.attrs.name), entry);
    }
    return out;
}

/* copyinfo: the objects of the file, the types it names and the data paths of its members */
function copyInfo(objects, types, paths) {
    objects.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
    types.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
    /* the paths in Designer's order: by the step (number, then id; the shorter first), then by the type */
    var cell = function (x, y) { var nx = /^-?\d+$/.test(x), ny = /^-?\d+$/.test(y); if (nx && ny) return +x - +y; if (nx !== ny) return nx ? -1 : 1; return x < y ? -1 : x > y ? 1 : 0; };
    paths.sort(function (p, q) {
        for (var k = 0; k < Math.min(p[0].length, q[0].length); k++) { var c = cell(p[0][k], q[0][k]); if (c) return c; }
        return p[0].length - q[0].length || (p[1] < q[1] ? -1 : p[1] > q[1] ? 1 : 0);
    });
    if (!objects.length) return ['4', ['0'], ['0'], ['0'], ['0', '0'], ['0']];
    return ['4', [String(objects.length)].concat(objects.map(function (o) { return [o[0], o[0], String(o.length - 1)].concat(o.slice(1)); })),
        [String(types.length)].concat(types), [String(paths.length)].concat(paths), ['0', '0'], ['0']];
}

var FORM_DESCRIPTOR_PROPERTIES = new Set(['Name', 'Synonym', 'Comment', 'FormType', 'IncludeHelpInContents',
    'UsePurposes', 'UseInInterfaceCompatibilityMode', 'ExtendedPresentation']);

function registerExternalIdentity(descriptor, label, ids) {
    var id = descriptor.attrs.uuid;
    if (!id) return;
    var key = id.toLowerCase(), previous = ids.get(key);
    if (previous) throw Object.assign(new Error(label + ': UUID ' + id + ' уже используется объектом ' + previous),
        { code: 'OWN_PACK_INCOMPLETE' });
    ids.set(key, label);
}

function checkExternalDeclarations(children, owner, ids) {
    var names = new Set();
    for (var member of children ? children.kids : []) {
        var inline = member.tag === 'Attribute' || member.tag === 'TabularSection';
        if (!inline && member.tag !== 'Form' && member.tag !== 'Template') continue;
        var name = member.tag + '.' + (inline ? text(kid(member, 'Properties'), 'Name') : text(member));
        if (names.has(name)) throw Object.assign(new Error(owner + '.' + name + ': повторное объявление в ChildObjects'),
            { code: 'OWN_PACK_INCOMPLETE' });
        names.add(name);
        if (inline) registerExternalIdentity(member, owner + '.' + name, ids);
        if (member.tag === 'TabularSection') checkExternalDeclarations(kid(member, 'ChildObjects'), owner + '.' + name, ids);
    }
}

function metadataContext() {
    var M = root.V8MetadataContext || (typeof require === 'function' ? require('./v8-metadata-context.js') : null);
    if (!M) throw new Error('Нет модуля контекста метаданных (web/v8-metadata-context.js)');
    return M;
}
/* the context's TypeIds the built streams name, in the order of their first use */
function contextTypesUsed(streams, context) {
    var found = [], seen = Object.create(null), re = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;
    Object.keys(streams).forEach(function (n) {
        if (n === 'copyinfo' || n === 'versions') return;
        var d = streams[n], t = typeof d === 'string' ? d : d && d.length ? asciiOf(d) : '';
        var m;
        re.lastIndex = 0;
        while ((m = re.exec(t))) if (!seen[m[0]] && Object.hasOwn(context.typeOf, m[0])) { seen[m[0]] = true; found.push(m[0]); }
    });
    return found;
}
function asciiOf(bytes) { var s = ''; for (var i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return s; }

function buildExternal(files, opts) {
    likeDesigner = !!(opts && opts.like === 'designer');
    opts = opts || {};
    var notes = [], queryWarnings = [];
    var rootFile = Object.keys(files).filter(function (k) { return /^[^/]+\.xml$/.test(k); })[0];
    if (!rootFile) return Promise.reject(new Error('Нет корневого файла выгрузки'));
    var md = parseXml(asText(files[rootFile]));
    var platformFormat = String(opts.format || (md.attrs.version === '2.22' ? '854' : md.attrs.version === '2.21' ? '85' : '83'));
    if (!Object.hasOwn(VERSION, platformFormat)) return Promise.reject(new Error('Неизвестный формат внешнего объекта: ' + platformFormat));
    if (md.attrs.version === '2.22' && platformFormat !== '854')
        return Promise.reject(new Error('Выгрузка EPF/ERF 2.22 требует формат 854.'));
    var v854 = platformFormat === '854', format = v854 ? '85' : platformFormat;
    var obj = md.kids[0], kind = obj.tag;
    if (!CLASS[kind]) return Promise.reject(new Error('Не внешняя обработка и не отчёт: ' + kind));
    var props = kid(obj, 'Properties'), name = text(props, 'Name'), base = rootFile.replace(/\.xml$/, '') + '/';
    var cont = kid(kid(obj, 'InternalInfo'), 'ContainedObject'), mainId = obj.attrs.uuid, objId = text(cont, 'ObjectId') || newId();
    if (opts.requireComplete && !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(objId)) {
        throw Object.assign(new Error(kind + '.' + name + ': некорректный ObjectId'), { code: 'OWN_PACK_INCOMPLETE' });
    }
    /* the configuration's types by the context (web/v8-metadata-context.js); the object's own generated types win a name they share */
    var MC = opts.context ? metadataContext() : null;
    var gen = generatedTypes(obj), own = MC ? MC.typeMap(opts.context) : {};
    Object.keys(gen).forEach(function (k) { own[k] = gen[k].type; });
    var objType = gen['cfg:' + kind + 'Object.' + name] || { type: newId(), value: newId() };
    var G = GROUPS[kind], streams = {}, child = kid(obj, 'ChildObjects');
    var descriptorIds = opts.requireComplete ? new Map() : null;
    if (descriptorIds) {
        var owner = kind + '.' + name;
        registerExternalIdentity(obj, owner, descriptorIds);
        if (objId) descriptorIds.set(objId.toLowerCase(), owner);
        checkExternalDeclarations(child, owner, descriptorIds);
    }
    function checkSidecar(descriptor, tag, declared) {
        if (!descriptorIds) return;
        var label = owner + '.' + tag + '.' + declared;
        if (!descriptor || descriptor.tag !== tag || text(kid(descriptor, 'Properties'), 'Name') !== declared) {
            throw Object.assign(new Error(label + ': вид или имя не совпадает с объявлением в ChildObjects'),
                { code: 'OWN_PACK_INCOMPLETE' });
        }
        registerExternalIdentity(descriptor, label, descriptorIds);
    }
    /* the spreadsheets are built ahead in workers while the forms are written here (opts.templatePool: web/v8-template-pool.js) */
    var pool = opts.templatePool ? opts.templatePool(externalPoolSpec(files, base, child, format, v854)) : null;
    var copyObjects = [[objId, [CLASS[kind], S(name)]]], copyTypes = [[objType.type, objId, '0']], copyPaths = [];
    var rowNumberOf = {}, tableTypes = {}, formUses = [];

    /* attributes and tabular sections */
    /* Qualified metadata paths resolve to member ids and the row-number code. */
    var byName = {};
    kids(child, 'Attribute').forEach(function (a) { byName['Attribute.' + text(kid(a, 'Properties'), 'Name')] = a.attrs.uuid; });
    kids(child, 'TabularSection').forEach(function (t) {
        var tn = 'TabularSection.' + text(kid(t, 'Properties'), 'Name');
        byName[tn] = t.attrs.uuid;
        kids(kid(t, 'ChildObjects'), 'Attribute').forEach(function (a) { byName[tn + '.Attribute.' + text(kid(a, 'Properties'), 'Name')] = a.attrs.uuid; });
    });
    /* the members by their names alone, as a form's data path names them (the first of a name wins) */
    var memberIds = {};
    Object.keys(byName).forEach(function (k) { var n = k.split('.').pop(); if (memberIds[n] === undefined) memberIds[n] = byName[k]; });
    function members(p) {
        /* a member the file no longer has keeps its id */
        if (/^0:[0-9a-f-]{36}$/.test(p)) return [['0', p.slice(2)]];
        var head = kind + '.' + name + '.';
        if (p.indexOf(head) !== 0) return null;
        var parts = p.slice(head.length).split('.'), refs = [], key = '';
        if (parts.length % 2) return null;
        for (var i = 0; i < parts.length; i += 2) {
            if (i === 2 && parts.length === 4 && parts[0] === 'TabularSection' &&
                parts[i] === 'StandardAttribute' && parts[i + 1] === 'LineNumber') {
                refs.push(['-3']);
                break;
            }
            key += (key ? '.' : '') + parts[i] + '.' + parts[i + 1];
            if (!byName[key]) return null;
            refs.push(['0', byName[key]]);
        }
        return refs.length ? refs : null;
    }
    function formDefinition(formName) {
        var source = files[base + 'Forms/' + formName + '.xml'];
        return source == null ? null : parseXml(asText(source))?.kids[0];
    }
    /* a common picture, a style item and a palette colour of the configuration by name, as the context knows them */
    function contextId(kindName) { return MC ? MC.idOfName(opts.context, kindName) || undefined : undefined; }
    var namedIds = MC ? {
        pictureId: function (n) { return contextId('CommonPicture.' + n); },
        styleId: function (n) { return contextId('StyleItem.' + n); },
        paletteId: function (n) { return contextId('PaletteColor.' + n); },
        refId: function (n) { return contextId(n); },
        designRef: function (n) {
            /* Enum.X.EnumValue.Y, Catalog.X.Y (a predefined item), Catalog.X.EmptyRef: the type of the reference and the value */
            var parts = String(n).trim().split('.'), typeId = parts.length > 2 && own['cfg:' + parts[0] + 'Ref.' + parts[1]];
            var valueId = parts[parts.length - 1] === 'EmptyRef' ? NIL : contextId(parts.join('.'));
            return typeId && valueId ? [typeId, valueId] : null;
        }
    } : {};
    /* the configuration's object a type of the form names: 'cfg:DocumentObject.X' → 'Document.X' */
    function contextOwner(type) {
        var owner = MC && type && MC.ownerOfType(String(type).replace(/^cfg:/, ''));
        return owner && owner.kind !== 'ExternalDataProcessor' && owner.kind !== 'ExternalReport' ? owner.kind + '.' + owner.name : null;
    }
    /* a member of the configuration's object through its tabular sections (Объект.Товары.Номенклатура); a standard attribute by its code */
    var MEMBER_KINDS = ['Attribute', 'Dimension', 'Resource', 'AddressingAttribute', 'AccountingFlag'];
    function memberAt(cur, n) { var key; MEMBER_KINDS.some(function (k) { return contextId(cur + '.' + k + '.' + n) && (key = cur + '.' + k + '.' + n); }); return key; }
    function standardOf(cur, n) {
        var R = root.V8CfRules || (typeof require === 'function' ? (function () { try { return require('./v8-cf-rules.js'); } catch (e) { return null; } })() : null);
        var codes = R && ((R.bag || {}).codes || {})[cur.split('.')[0]] || {};
        var code = Object.keys(codes).find(function (k) { return /^\{-\d+\}$/.test(k) && codes[k] === n; });
        return code ? [code.slice(1, -1)] : undefined;
    }
    /* a member of the configuration's object through its tabular sections and its reference attributes
     * (Объект.Товары.Номенклатура.Артикул: the section, the catalog the attribute refers to, its attribute); a standard attribute by its code */
    function contextMember(type, chain, n) {
        var cur = contextOwner(type);
        if (!cur) return undefined;
        for (var i = 0; i < chain.length; i++) {
            if (contextId(cur + '.TabularSection.' + chain[i])) { cur = cur + '.TabularSection.' + chain[i]; continue; }
            var member = memberAt(cur, chain[i]) || (cur.split('.').length === 2 && contextId('CommonAttribute.' + chain[i]) && 'CommonAttribute.' + chain[i]);
            var target = member && MC.refOf(opts.context, member);
            if (!target) return undefined;
            cur = target;
        }
        var key = memberAt(cur, n), found = key && contextId(key);
        if (!found && cur.split('.').length === 2) found = contextId(cur + '.TabularSection.' + n);
        /* a common attribute of the object (Объект.Комментарий) */
        if (!found && cur.split('.').length === 2) found = contextId('CommonAttribute.' + n);
        if (found) return found;
        /* a standard attribute of an object reached through a reference (Номенклатура.Code) */
        return chain.length && cur.split('.').length === 2 ? standardOf(cur, n) : undefined;
    }
    /* the object's own attributes of one reference type of the configuration: 'Attribute.A' / 'TabularSection.T.Attribute.A' → 'cfg:DocumentRef.X' */
    var ownRefTypes = {};
    function refTypeOf(a) {
        var types = kids(kid(kid(a, 'Properties'), 'Type'), 'Type').map(function (e) { return e.text.trim(); });
        return types.length === 1 && /^cfg:[A-Za-z]+Ref\./.test(types[0]) ? types[0] : null;
    }
    kids(child, 'Attribute').forEach(function (a) { var rt = refTypeOf(a); if (rt) ownRefTypes['Attribute.' + text(kid(a, 'Properties'), 'Name')] = rt; });
    kids(child, 'TabularSection').forEach(function (ts) {
        var tn = text(kid(ts, 'Properties'), 'Name');
        kids(kid(ts, 'ChildObjects'), 'Attribute').forEach(function (a) { var rt = refTypeOf(a); if (rt) ownRefTypes['TabularSection.' + tn + '.Attribute.' + text(kid(a, 'Properties'), 'Name')] = rt; });
    });
    /* a path from the object's own attribute into the configuration's object it refers to (Объект.ПривязкаВозвратов.Возврат.ЧекПродажи) */
    function ownThroughContext(chain, n) {
        var key = '', i = 0;
        if (byName['TabularSection.' + chain[0]] && chain.length > 1) { key = 'TabularSection.' + chain[0] + '.'; i = 1; }
        var refType = ownRefTypes[key + 'Attribute.' + chain[i]];
        return refType ? contextMember(refType, chain.slice(i + 1), n) : undefined;
    }
    function contextStandardCode(n, type) {
        var owner = contextOwner(type), R = owner && (root.V8CfRules || (typeof require === 'function' ? (function () { try { return require('./v8-cf-rules.js'); } catch (e) { return null; } })() : null));
        var codes = R && ((R.bag || {}).codes || {})[owner.split('.')[0]] || {};
        var code = Object.keys(codes).find(function (k) { return /^\{-\d+\}$/.test(k) && codes[k] === n; });
        return code ? code.slice(1, -1) : null;
    }
    var lineReferences = {
        members: members,
        types: own,
        commonPictureId: namedIds.pictureId,
        styleId: namedIds.styleId,
        form: function (reference) {
            if (!reference) return NIL;
            if (/^[0-9a-f-]{36}$/.test(reference)) return reference;
            var prefix = kind + '.' + name + '.Form.';
            if (!reference.startsWith(prefix)) return;
            var formName = reference.slice(prefix.length);
            if (!kids(child, 'Form').some(function (form) { return text(form) === formName; })) return;
            var definition = formDefinition(formName), id = definition?.attrs.uuid;
            if (definition?.tag === 'Form' && text(kid(definition, 'Properties'), 'Name') === formName &&
                typeof id === 'string' && /^[0-9a-f-]{36}$/.test(id)) return id;
        }
    };
    var attrs = kids(child, 'Attribute').map(function (a) {
        copyObjects.push([a.attrs.uuid, [G.ATTRIBUTES, S(text(kid(a, 'Properties'), 'Name'))]]);
        copyPaths.push([['0', a.attrs.uuid], objType.type, ['-1']]);
        return [['0', attributeRecord(a, own, false, notes, lineReferences, opts.requireComplete)], '0'];
    });
    var sections = kids(child, 'TabularSection').map(function (t) {
        var tg = generatedTypes(t), tp = kid(t, 'Properties'), tn = text(tp, 'Name');
        var children = kid(t, 'ChildObjects');
        if (opts.requireComplete) {
            checkDescriptorProperties(tp, TABLE_DESCRIPTOR_PROPERTIES, tsNote);
            for (var member of children ? children.kids : []) {
                if (member.tag !== 'Attribute') tsNote('дочерний объект ' + member.tag + ' не собирается');
            }
        }
        var tsType = null, rowType = null;
        Object.keys(tg).forEach(function (k) { if (tg[k].category === 'TabularSection') tsType = tg[k]; else if (tg[k].category === 'TabularSectionRow') rowType = tg[k]; });
        if (!tsType || !rowType) { notes.push('Табличная часть ' + tn + ': нет сгенерированных типов'); tsType = tsType || { type: newId(), value: newId() }; rowType = rowType || { type: newId(), value: newId() }; }
        /* the standard attributes as the platform keeps them (the export writes one block for the known record) */
        var standard = kid(tp, 'StandardAttributes');
        var std = standard ? standardAttributes(standard, tsNote, lineReferences) : ['0'];
        copyObjects.push([t.attrs.uuid, [G.TABULAR, S(tn)]]);
        copyTypes.push([tsType.type, t.attrs.uuid, '0']);
        copyPaths.push([['-2'], tsType.type, ['-2']], [['0', t.attrs.uuid], objType.type, ['-1']]);
        rowNumberOf[tsType.type] = t.attrs.uuid;
        tableTypes[tn] = tsType.type;
        var cols = kids(children, 'Attribute').map(function (a) {
            var an = text(kid(a, 'Properties'), 'Name');
            copyObjects.push([a.attrs.uuid, [G.TABULAR, S(tn)], [G.TS_ATTRIBUTES, S(an)]]);
            copyPaths.push([['0', a.attrs.uuid], tsType.type, ['-1']]);
            return [['0', attributeRecord(a, own, true, notes, lineReferences, opts.requireComplete)], '0'];
        });
        function tsNote(m) { notes.push('Табличная часть ' + tn + ': ' + m); }
        var rec = ['11', tsType.type, tsType.value, rowType.type, rowType.value, ['0', nameBlock(t.attrs.uuid, tp)],
            pick(CHECKING, text(tp, 'FillChecking'), 'FillChecking', tsNote), std, localString(kid(tp, 'ToolTip'))];
        return [['0', rec], '1', group(G.TS_ATTRIBUTES, cols)];
    });
    /* a type of the configuration the file keeps by id is written by that id: the platform finds it where the type
     * exists (checked against a base holding the objects) */

    /* forms and templates */
    var formIds = {}, templateIds = {}, unsupportedAnalytics;
    var X = root.V8Export || (typeof require === 'function' ? require('./v8-export.js') : null);
    var modes = X?._.FORM_INTERFACE_MODES || { 0: 'Any' };
    kids(child, 'Form').forEach(function (f) {
        var fname = f.text.trim(), fe = formDefinition(fname);
        if (!fe) { notes.push('Форма ' + fname + ': нет описания'); return; }
        checkSidecar(fe, 'Form', fname);
        var fp = kid(fe, 'Properties'), id = fe.attrs.uuid;
        function formNote(message) { notes.push('Форма ' + fname + ': ' + message); }
        if (opts.requireComplete) checkDescriptorProperties(fp, FORM_DESCRIPTOR_PROPERTIES, formNote);
        var mode = text(fp, 'UseInInterfaceCompatibilityMode') || 'Any';
        var modeCode = Object.keys(modes).find(function (code) { return modes[code] === mode; });
        if (modeCode === undefined || (format !== '85' && mode !== 'Any')) formNote('UseInInterfaceCompatibilityMode ' + mode + ' не переводится');
        formIds[fname] = id;
        copyObjects.push([id, [G.FORMS, S(fname)]]);
        /* a nil purpose is a value of the neighbouring type …be92 (Sbis: Transport holds 1 and 2 there), what the export writes as nil */
        var purposes = kids(kid(fp, 'UsePurposes'), 'Value').map(function (v, i) {
            if (v.attrs && v.attrs['xsi:nil'] === 'true') return [S('#'), '1708fdaa-cbce-4289-b373-07a5a74bee92', String(i + 1)];
            var purpose = text(v);
            if (purpose !== 'PlatformApplication' && purpose !== 'MobilePlatformApplication') formNote('UsePurposes ' + purpose + ' не переводится');
            return [S('#'), '1708fdaa-cbce-4289-b373-07a5a74bee91', purpose === 'MobilePlatformApplication' ? '2' : '1'];
        });
        var formType = kid(fp, 'FormType'), type = text(formType);
        if (opts.requireComplete && formType && (formType.kids.length || !/^(?:Managed|Ordinary)$/.test(type))) {
            formNote('FormType ' + type + ' не переводится');
        }
        var inner = [format === '85' ? '14' : '13', nameBlock(id, fp), bool(fp, 'IncludeHelpInContents', opts.requireComplete ? formNote : undefined),
            type === 'Managed' ? '1' : '0', [String(purposes.length)].concat(purposes)];
        if (format === '85') inner.push(modeCode || '0');
        streams[id] = brace(['1', ['1', ['0', inner, localString(kid(fp, 'ExtendedPresentation'))]], '0']);
        var fdir = base + 'Forms/' + fname + '/Ext/';
        if (files[fdir + 'Form.bin'] != null) {
            streams[id + '.0'] = asBytes(files[fdir + 'Form.bin']);
            /* an ordinary form names the members it shows by their ids, in its text streams (uncompressed in the export) */
            formUses.push({ id: id, bin: asText(asBytes(files[fdir + 'Form.bin'])), paths: [] });
        }
        else if (files[fdir + 'Form.xml'] != null) {
            /* a managed form: its content by the form builder (private), checked back by the form export there */
            var FB = root.V8FormBuild || (typeof require === 'function' ? (function () { try { return require('./v8-form-build.js'); } catch (e) { return null; } })() : null);
            if (!FB) { notes.push('Форма ' + fname + ': содержимое управляемой формы не собирается (нет сборщика форм)'); return; }
            var mod = files[fdir + 'Form/Module.bsl'];
            var built = FB.buildForm(asText(files[fdir + 'Form.xml']), {
                onQueryWarning: function (message) { queryWarnings.push(name + '.Form.' + fname + ': ' + message); },
                format: format, v854: v854, parseXml: parseXml, objectName: name, objectId: obj.attrs.uuid, module: mod != null ? asText(mod).replace(/^﻿/, '') : '',
                pattern: function (el, note) { return pattern(el, own, note); },
                tableType: function (n) { return tableTypes[n] || null; },
                memberId: function (n, parent, chain, type) {
                    /* a member of a configuration's object (an attribute of the type cfg:DocumentObject.X) by the context */
                    if (MC && contextOwner(type)) return contextMember(type, chain || [], n);
                    if (MC && chain && chain.length && ownThroughContext(chain, n)) return ownThroughContext(chain, n);
                    var q = parent && byName['TabularSection.' + parent + '.Attribute.' + n]; return q || memberIds[n];
                },
                standardCode: MC ? contextStandardCode : undefined,
                pictureId: namedIds.pictureId, styleId: namedIds.styleId, paletteId: namedIds.paletteId, refId: namedIds.refId, designRef: namedIds.designRef,
                file: function (rel) { var b = files[fdir + 'Form/' + rel]; return b != null ? asBytes(b) : null; }
            });
            built.notes.forEach(function (m) { notes.push('Форма ' + fname + ': ' + m); });
            /* the stream gets its BOM when written: the builder's own one comes off */
            if (built.text) { streams[id + '.0'] = stripBom(built.text); formUses.push({ id: id, text: built.text.replace(/\r?\n/g, ''), paths: built.copyPaths || [] }); }
            (built.copyPaths || []).forEach(function (p) { if (!copyPaths.some(function (q) { return brace(q) === brace(p); })) copyPaths.push(p); });
        }
        if (files[fdir + 'Help.xml'] != null) streams[id + '.1'] = helpStream(files, fdir, notes, stdHelpPicturePage);
    });
    /* objects of the configuration the file refers to (a settings storage, a style item, a common form): the platform looks each up by
     * its id, then by the name copyinfo gives, and clears the reference where neither is found. The export keeps only
     * the id of such a reference, so the name is empty here (8.3: checked against a base holding these objects and an empty one). */
    var foreignObjects = [];
    function foreign(id, nm, cls) {
        /* 8.5 keeps an id it finds neither way, as the source does without a name: no entry there */
        if (!nm && format !== '83') return id;
        if (!foreignObjects.some(function (o) { return o[0] === id; })) foreignObjects.push([id, [cls || STORAGE_CLASS, S(nm)]]);
        return id;
    }
    var embeddedTemplates = opts.spreadsheetObjects && new Set(Object.keys(opts.spreadsheetObjects));
    kids(child, 'Template').forEach(function (t) {
        var tname = t.text.trim(), tx = files[base + 'Templates/' + tname + '.xml'];
        if (tx == null) { notes.push('Макет ' + tname + ': нет описания'); return; }
        var te = parseXml(asText(tx)).kids[0];
        checkSidecar(te, 'Template', tname);
        var tp = kid(te, 'Properties'), id = te.attrs.uuid, type = text(tp, 'TemplateType');
        if (opts.requireComplete) checkDescriptorProperties(tp, TEMPLATE_DESCRIPTOR_PROPERTIES, function (message) {
            notes.push('Макет ' + tname + ': ' + message);
        });
        var analytics = type === 'AnalyticsSystemSchema';
        if (analytics && !v854) { unsupportedAnalytics = tname; return; }
        templateIds[tname] = id;
        copyObjects.push([id, [G.TEMPLATES, S(tname)]]);
        if (TEMPLATE_TYPE[type] === undefined) notes.push('Макет ' + tname + ': вид ' + type);
        var templateHead = nameBlock(id, tp);
        if (v854) {
            // The 2.22 importer uses the extended name block for external templates.
            templateHead[0] = '4';
            templateHead.push('0', '3');
        }
        var templateRecord = [v854 ? '3' : '2', String(TEMPLATE_TYPE[type] || 0), templateHead];
        if (v854) templateRecord.push('1');
        streams[id] = brace(['1', templateRecord, '0']);
        /* a spreadsheet built ahead in a worker (web/v8-template-pool.js) with these very references; undefined builds it here */
        var tdir = base + 'Templates/' + tname + '/';
        var file = tdir + 'Ext/Template.xml', references = externalTemplateRefs(format, v854);
        var embedded = embeddedTemplates && type === 'SpreadsheetDocument' && embeddedTemplates.has(file) && opts.spreadsheetObjects[file];
        var pending = embedded && new Set(Object.keys(embedded));
        if (pending) {
            embeddedTemplates.delete(file);
            references.readEmbeddedObject = function (id) {
                return pending.delete(String(id)) ? embedded[id] : null;
            };
        }
        var content = type === 'SpreadsheetDocument' && pool && !pending ? pool.take(tdir, tname, notes) : undefined;
        if (content === undefined) content = templateStream(type, files, tdir, tname, notes, references);
        if (pending && pending.size) notes.push('Макет ' + tname + ': снимок содержит отсутствующий встроенный объект');
        if (content) streams[id + '.0'] = content;
        /* a style item the configuration does not name is written "0:" and its id */
        var tf = files[base + 'Templates/' + tname + '/Ext/Template.xml'];
        if (tf != null) asText(tf).replace(/\b0:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\b/g, function (m, sid) { foreign(sid, '', STYLE_CLASS); return m; });
    });
    if (pool) pool.close();

    /* the object */
    var handledProps = new Set(['Name', 'Synonym', 'Comment']);
    function ref(prop, ids, what) {
        handledProps.add(prop);
        var v = text(props, prop);
        if (!v) return NIL;
        var m = /\.(Form|Template)\.([^.]+)$/.exec(v);
        if (m && ids[m[2]]) return ids[m[2]];
        if (/^[0-9a-f-]{36}$/.test(v)) return what === 'хранилище' ? foreign(v, '') : what === 'форма' ? foreign(v, '', COMMON_FORM_CLASS) : v;
        var st = /^SettingsStorage\.([^.]+)$/.exec(v);
        if (st && what === 'хранилище') return foreign(newId(), st[1]);
        notes.push(prop + ': ' + what + ' ' + v + ' не найден');
        return NIL;
    }
    if (embeddedTemplates && embeddedTemplates.size) notes.push('Снимок содержит встроенные объекты отсутствующего табличного макета: ' + embeddedTemplates.values().next().value);
    if (unsupportedAnalytics !== undefined) return Promise.reject(new Error('Макет ' + unsupportedAnalytics + ': AnalyticsSystemSchema требует формат 854.'));
    var head = ['0', nameBlock(objId, props)];
    var body;
    if (kind === 'ExternalDataProcessor') body = ['4', objType.type, objType.value, head, ref('DefaultForm', formIds, 'форма'), S(''), ref('AuxiliaryForm', formIds, 'форма')];
    else {
        body = ['4', objType.type, objType.value, head, ref('DefaultForm', formIds, 'форма'), ref('MainDataCompositionSchema', templateIds, 'макет'),
            ref('DefaultSettingsForm', formIds, 'форма'), ref('VariantsStorage', {}, 'хранилище'), ref('SettingsStorage', {}, 'хранилище'), ref('DefaultVariantForm', formIds, 'форма'), S(''),
            ref('AuxiliaryForm', formIds, 'форма'), ref('AuxiliarySettingsForm', formIds, 'форма')];
        if (format === '85') body.push(ref('AuxiliaryVariantForm', formIds, 'форма'));
    }
    if (opts.requireComplete) {
        var seenProps = new Set();
        for (var property of props ? props.kids : []) {
            if (!handledProps.has(property.tag) || seenProps.has(property.tag)) {
                throw Object.assign(new Error(kind + ': свойство ' + property.tag + ' не собрано однозначно'),
                    { code: 'OWN_PACK_UNSUPPORTED_PROPERTY', property: property.tag });
            }
            seenProps.add(property.tag);
        }
        for (var member of child ? child.kids : []) {
            if (!['Attribute', 'TabularSection', 'Form', 'Template'].includes(member.tag)) {
                throw Object.assign(new Error(kind + ': дочерний объект ' + member.tag + ' не собирается'),
                    { code: 'OWN_PACK_INCOMPLETE' });
            }
        }
    }
    var groups = [group(G.ATTRIBUTES, attrs), group(G.TABULAR, sections),
        group(G.FORMS, Object.keys(formIds).map(function (k) { return formIds[k]; })),
        group(G.TEMPLATES, Object.keys(templateIds).map(function (k) { return templateIds[k]; }))];
    groups.sort(function (a, b) { return a[0] < b[0] ? -1 : 1; });
    streams[mainId] = brace(['1', [mainId], '1', [CLASS[kind], ['1', body, String(groups.length)].concat(groups)]]);

    if (opts.checkNotes) opts.checkNotes(notes);
    /* modules and help */
    if (files[base + 'Ext/ObjectModule.bsl'] != null) streams[objId + '.0'] = moduleStream(files[base + 'Ext/ObjectModule.bsl']);
    else if (files[base + 'Ext/ObjectModule.bin'] != null) streams[objId + '.0'] = asBytes(files[base + 'Ext/ObjectModule.bin']);
    if (files[base + 'Ext/Help.xml'] != null) streams[objId + '.1'] = helpStream(files, base + 'Ext/', notes, stdHelpPicturePage);
    if (opts.checkNotes) opts.checkNotes(notes);

    streams.root = brace(['2', mainId, '']);
    streams.version = brace([['216', '0', [VERSION[platformFormat], '0']]]);
    /* copyinfo keeps what the objects were copied from: not in the export. 8.3 takes it empty, as a new file has it; 8.5 resolves a
     * form's paths to the object's members through it (Объект.X lost without it), so there the objects, types and paths are written */
    /* a type the export names only by its id stays without copyinfo: the platform finds it by that id where it exists
     * (an entry would tie it to an object without a name, and the platform drops the type even there) */
    /* Designer writes only what the forms use (its own builds of АРМ_Менеджер, UploadToLD, ЗагрузкаПредварительныхКонтрагентов,
     * СравнениеПЗКиЗК, ОтчетПоЗаказамКлиентаИЗаказамПоставщикам): a member a managed form's path or an ordinary form names and its path, a tabular
     * section's row number ({-2}) where a path reaches it, a form that gives copyinfo a member or a path of its own, the templates the object's
     * properties name, the object and its type where a form names that type or a member; a member listed beyond that cost a path through an
     * added column (Объект.<ТЧ>.<колонка формы>) */
    var bodyText = JSON.stringify(body);
    /* a managed form's text is scanned once for its {0,<uuid>} references; an id of another shape is looked up as before */
    var UUID_REF = /\{0,([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\}/g, UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
    var refsOf = function (f) {
        if (!f.refs) { f.refs = new Set(); for (var m of f.text.matchAll(UUID_REF)) f.refs.add(m[1]); }
        return f.refs;
    };
    var usedBy = function (f, id) {
        if (f.text == null) return f.bin.indexOf(id) >= 0;
        return UUID.test(id) ? refsOf(f).has(id) : f.text.indexOf('{0,' + id + '}') >= 0;
    };
    var used = function (id) { return formUses.some(function (f) { return usedBy(f, id); }); };
    var memberSet = {};
    Object.keys(byName).forEach(function (k) { memberSet[byName[k]] = 1; });
    var memberList = Object.keys(memberSet);
    var formKept = {};
    /* a form that names a type of the context gives copyinfo that type: Designer keeps the form there too */
    var usedContext = MC ? contextTypesUsed(streams, opts.context) : [];
    formUses.forEach(function (f) {
        if (f.paths.length || memberList.some(function (m) { return usedBy(f, m); }) ||
            usedContext.some(function (t) { return (f.text != null ? f.text : f.bin).indexOf(t) >= 0; })) formKept[f.id] = 1;
    });
    var templateSet = {};
    Object.keys(templateIds).forEach(function (k) { templateSet[templateIds[k]] = 1; });
    var formSet = {};
    Object.keys(formIds).forEach(function (k) { formSet[formIds[k]] = 1; });
    var keptObjects = copyObjects.filter(function (o) {
        if (memberSet[o[0]]) return used(o[0]);
        if (formSet[o[0]]) return !!formKept[o[0]];
        if (templateSet[o[0]]) return bodyText.indexOf(o[0]) >= 0;
        return true;
    });
    var anyMember = keptObjects.some(function (o) { return memberSet[o[0]]; });
    var typeUsed = formUses.some(function (f) { return (f.text != null ? f.text : f.bin).indexOf(objType.type) >= 0; });
    if (!anyMember && !typeUsed) keptObjects = keptObjects.filter(function (o) { return o[0] !== objId; });
    var keptIds = {};
    keptObjects.forEach(function (o) { keptIds[o[0]] = 1; });
    var keptTypes = copyTypes.filter(function (t) { return keptIds[t[1]]; });
    var allText = formUses.map(function (f) { return f.text || ''; }).join('');
    var keptPaths = copyPaths.filter(function (p) {
        if (p[0][0] === '0' && memberSet[p[0][1]]) return used(p[0][1]);
        if (p[0][0] === '-2' && rowNumberOf[p[1]]) return allText.indexOf('{0,' + rowNumberOf[p[1]] + '},{-2}}') >= 0;
        return true;
    });
    /* a type of the context the file uses: Designer names its object in copyinfo ({id, {class, "Name"}}, {TypeId, id, 1}),
     * so a base with the same object under another id still finds it by the name */
    if (MC) {
        var entries0 = MC.copyEntries(opts.context, usedContext);
        entries0.objects.forEach(function (o) { if (!keptIds[o[0]]) { keptIds[o[0]] = 1; keptObjects.push([o[0], [o[1][0], S(o[1][1].s)]]); } });
        keptTypes = keptTypes.concat(entries0.types.filter(function (t) { return !keptTypes.some(function (k) { return k[0] === t[0]; }); }));
    }
    streams.copyinfo = brace(copyInfo(keptObjects.concat(foreignObjects), keptTypes, keptPaths));
    var names = Object.keys(streams).concat(['versions']).sort();
    var list = ['1', String(names.length + 1), S(''), newId()];
    names.forEach(function (n) { list.push(S(n), newId()); });
    streams.versions = brace(list);

    var entries = Object.keys(streams).sort().map(function (n) {
        var d = streams[n];
        return { name: n, data: typeof d === 'string' ? withBom(d) : d };
    });
    return C.pack(32, entries, { header: { version: v854 ? 36 : format === '85' ? 424 : 8 }, deflateRaw: opts.deflateRaw, concurrency: opts.deflateConcurrency })
        .then(function (bytes) { return { bytes: bytes, notes: notes, queryWarnings: queryWarnings, streams: streams }; });
}

var api = { buildExternal: buildExternal, brace: brace, parseXml: parseXml, _: { binaryTemplateRecord: binaryTemplateRecord, xmlOf: xmlOf, templateStream: templateStream, externalPoolJob: externalPoolJob, helpStream: helpStream, stdHelpPicturePage: stdHelpPicturePage, pattern: pattern, normalizedTypeDescription: normalizedTypeDescription, attributeRecord: attributeRecord, copyInfo: copyInfo } };
root.V8Build = api;
if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : typeof globalThis !== 'undefined' ? globalThis : this);
