/* A configuration (.cf) or extension (.cfe), built from
 * the Designer's XML export without the platform: the reverse of
 * web/v8-cf-export.js. A record starts from a learned skeleton of its kind,
 * belonging and shape (web/v8-cf-skeletons.js), every property the XML holds
 * is written at its cell by the export's own rule (web/v8-cf-rules.js) and read
 * back by the export's converter: a property that does not come back the same
 * is reported in `notes`, never guessed.
 *
 * buildConfiguration(files, opts) → Promise of { bytes, notes }
 *   files: { relative path: string | Uint8Array } as unpackConfiguration gives them;
 *   opts: { format: '83' | '85', holdout: a source file whose skeletons are not used,
 *           versionSource: an optional original CF payload for record versions and unchanged stream stamps,
 *           parentPrepared: the parent index for resolving extension references and checking its XML } */
(function (root) {
'use strict';

var req = typeof require === 'function' ? require : null;
var C = root.V8Container || req('./v8-container.js');
var X = root.V8Export || req('./v8-export.js');
var B = root.V8Build || req('./v8-build.js');
var FB = root.V8FormBuild || req('./v8-form-build.js');
var FX = root.V8FormExport || req('./v8-form-export.js');
var E = root.V8CfExport || req('./v8-cf-export.js');
var TX = root.V8TemplateXml || (req && req('./v8-template-xml.js'));
function R() { return E._.fixFormatRules(root.V8CfRules || req('./v8-cf-rules.js')); }
function SK() { return root.V8CfSkeletons || req('./v8-cf-skeletons.js'); }
var NIL = '00000000-0000-0000-0000-000000000000', CONFIG_PROPS = '9cd510cd-abfc-11d4-9434-004095e12fc7';
var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
var EXTENDED = '9595ddd6-e72c-47ad-a156-672db811628c';
/* the property states an adopted object of the kind always has and its export never names (the platform's VKDoc.cfe of AT) */
var CONFIGURATION_ROOT_STATES = { DefaultLanguage: '2', InterfaceCompatibilityMode: '2', DefaultRoles: '3' };
var CONFIGURATION_PROPERTY_ALIASES = {
    SynchronousExtensionAndAddInCallUseMode: 'SynchronousPlatformExtensionAndAddInCallUseMode',
    DefaultConstantForm: 'DefaultConstantsForm'
};
/* the second names of the root's files, accepted in the states of an extension */
var CONFIGURATION_STATE_ALIASES = Object.assign({
    ApplicationModule: 'OrdinaryApplicationModule', MobileClientSign: 'MobileClientSignature', StartPageWorkingArea: 'HomePageWorkArea'
}, CONFIGURATION_PROPERTY_ALIASES);
var TYPE_DESCRIPTION = E._.TYPE_DESCRIPTION;
var SHORTCUT_CODES = { Break: 3, BackSpace: 8, Tab: 9, Enter: 13, Pause: 19, Esc: 27, Space: 32, End: 35, Home: 36, Left: 37, Up: 38, Right: 39, Down: 40, Ins: 45, Del: 46, ',': 188, '-': 189, '.': 190, '`': 192 };
/* any reference: a type set, AnyIBRef from compatibility 8.3.24 */
var ANY_REF = '280f5f0e-9c8a-49cc-bf6d-4d296cc17a63';
var PURPOSE = '1708fdaa-cbce-4289-b373-07a5a74bee91', MD_REF = '157fa490-4ce9-11d4-9415-008048da11f9';
var HELP_SUFFIX = {
    AccountingRegister: '.5', AccumulationRegister: '.0', BusinessProcess: '.5',
    CalculationRegister: '.0', ChartOfAccounts: '.5', ChartOfCharacteristicTypes: '.5',
    DocumentJournal: '.0', ExchangePlan: '.0', InformationRegister: '.0',
    Subsystem: '.0', Task: '.5'
};
var MEMBER_COMMAND_CLASS = '078a6af8-d22c-4248-9c33-7e90075a3d2c';
var DIRECT_MEMBER_COMMAND = /^(Report|DocumentJournal|AccumulationRegister|AccountingRegister)\/Command$/;
var EXTERNAL_DATA_FORM_OWNERS = { Table: true, Cube: true, DimensionTable: true };
var DIRECT_FORM_OWNERS = Object.assign({
    AccountingRegister: true, BusinessProcess: true, ChartOfAccounts: true,
    ChartOfCharacteristicTypes: true, Task: true
}, EXTERNAL_DATA_FORM_OWNERS);

function isStr(v) { return v && typeof v === 'object' && !Array.isArray(v) && v.s !== undefined; }
function isGroup(v) { return Array.isArray(v) && typeof v[0] === 'string' && UUID.test(v[0]) && /^\d+$/.test(v[1]) && +v[1] === v.length - 2; }
function S(s) { return { s: String(s) }; }
function SV(y) { return Array.isArray(y) ? '{' + y.map(SV).join(',') + '}' : isStr(y) ? JSON.stringify(y.s) : String(y); }
var kid, kids, text;

// ---------------------------------------------------------------- the XML as the export wrote it

function canonicalMetadataXml(src, rootTag) {
    var doc = B.parseXml(src);
    function elementOnly(node) {
        return !node.kids.length || node.attrs['xml:space'] !== 'preserve' &&
            !/\S/.test(node.text) && node.kids.every(elementOnly);
    }
    if (!doc || doc.tag !== rootTag || !elementOnly(doc)) return null;
    if (rootTag === 'ActionOnExtendedConfigurationObjectsMissing') {
        // This property is a map keyed by object state. Its XML entry order can vary.
        doc.kids.sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; });
    }
    return B._.xmlOf(doc, 0);
}

function descriptorSource(data) {
    var src = asString(data);
    if (!/>[ \t]*<(?!\/)|(?:<\/[^<>]+>|\/>)[ \t]*<\//.test(src)) return src;
    // The record rules read structural lines. Format compact descriptors without changing leaf text.
    return canonicalMetadataXml(src, 'MetaDataObject') || src;
}

/* a descriptor's element: its parsed node and the lines of each property as the export writes them
 * Indentation is dropped, but line endings inside property text are kept. */
function propLines(src) {
    var lines = String(src).replace(/^﻿/, '').split(/(\r\n|\n|\r(?=[ \t]*<))/), out = {}, propsIndent = null, depth = -1, cur = null;
    var indentPattern = /^[ \t]*/, tabIndented = false;
    for (var i = 0; i < lines.length; i += 2) {
        var l = lines[i], indent = indentPattern.exec(l)[0], body = l.slice(indent.length);
        if (propsIndent === null) {
            if (/^<Properties(?:\s.*)?>$/.test(body)) {
                propsIndent = indent;
                tabIndented = /^\t+$/.test(indent);
                if (tabIndented) indentPattern = /^\t*/;
            }
            continue;
        }
        if (indent === propsIndent && body === '</Properties>') break;
        var m = /^<([^\s/!?<>]+)/.exec(body);
        if (depth < 0 && m && indent.length > propsIndent.length) depth = indent.length;
        if (indent.length === depth && m) {
            cur = m[1];
            out[cur] = [body];
            continue;
        }
        if (!cur) continue;
        /* Spaces at the start of a text continuation belong to the value. */
        if (indent.length >= depth && (tabIndented || body.charAt(0) === '<')) out[cur].push(body);
        else out[cur][out[cur].length - 1] += lines[i - 1] + l;
    }
    // Whitespace after the closing tag separates properties. Whitespace
    // inside the tag, including empty lines in scalar values, stays intact.
    Object.keys(out).forEach(function (k) { out[k] = out[k].join('\n').replace(/[ \t\r\n]+$/, ''); });
    return out;
}
/* the export's text breaks back in a record: LF of the file is CRLF there, CRLF is CR CRLF */
function recText(s) { return String(s).replace(/\r\n|\n/g, function (m) { return m === '\r\n' ? '\r\r\n' : '\r\n'; }); }
function same(got, want, tag, property) {
    if (got === null || got === undefined) return false;
    var actual = String(got).replace(/\u0002/g, '\r\n').replace(/\u0001/g, '\n');
    if (actual === want) return true;
    /* a style item's empty value without a type: ibcmd stores the empty string and exports it typed */
    if (tag === 'Value' && typeof want === 'string' && /^<Value\s*\/>$/.test(want) && actual === '<Value xsi:type="xs:string"/>') return true;
    if ((tag === 'FillValue' || tag === 'ActionOnExtendedConfigurationObjectsMissing' || tag === 'StandardTabularSections') &&
        typeof want === 'string') {
        var actualValue = canonicalMetadataXml(actual, tag), wantedValue = canonicalMetadataXml(want, tag);
        if (actualValue !== null && actualValue === wantedValue) return true;
    }
    /* blank lines between elements, and a list written open with nothing inside, are the same property; spaces are a
     * value where the element holds a string: a comment or a title of one space */
    if (typeof want === 'string' && tag !== 'Comment' && /^<[^>]*[^/]>(?:\s*\n\s*)?<|>\s*\n\s*\n\s*</.test(want)) {
        var hollow = function (xml) { return xml && xml.replace(/<(?!v8:content\b)([\w:]+)((?:\s[^<>]*)?)>(?:\s*\n\s*)?<\/\1>/g, '<$1$2/>'); };
        var actualTree = hollow(canonicalMetadataXml(actual, tag)), wantedTree = hollow(canonicalMetadataXml(want, tag));
        if (actualTree !== null && actualTree === wantedTree) return true;
    }
    if (!['Type', 'Source', 'CommandParameterType'].includes(tag) || typeof want !== 'string') return false;
    function typeNamespace(xml, source) {
        var parsed = source || B.parseXml(xml);
        var node = parsed && B._.normalizedTypeDescription(parsed);
        var qualifiers = ['NumberQualifiers', 'StringQualifiers', 'DateQualifiers', 'BinaryDataQualifiers'];
        if (!node || node.tag !== tag || node.text.trim() || node.kids.some(function (child) {
            return !/^(Type|TypeSet|TypeId)$/.test(child.tag) && qualifiers.indexOf(child.tag) < 0;
        })) return xml;
        var entries = node.kids.filter(function (child) { return qualifiers.indexOf(child.tag) < 0; });
        // The types of a description form a set: the platform writes them in an order of its own.
        entries.sort(function (a, b) {
            var left = B._.xmlOf(a, 0), right = B._.xmlOf(b, 0);
            return left < right ? -1 : left > right ? 1 : 0;
        });
        var defaults = [];
        // A type with omitted qualifiers receives the same default block as a native XML import.
        if (tag !== 'Source') {
            var unlimited = '<v8:Length>0</v8:Length><v8:AllowedLength>Variable</v8:AllowedLength>';
            var defaultValues = [
                ['xs:decimal', 'NumberQualifiers', '<v8:Digits>0</v8:Digits><v8:FractionDigits>0</v8:FractionDigits><v8:AllowedSign>Any</v8:AllowedSign>'],
                ['xs:string', 'StringQualifiers', unlimited],
                ['xs:dateTime', 'DateQualifiers', '<v8:DateFractions>DateTime</v8:DateFractions>'],
                ['xs:base64Binary', 'BinaryDataQualifiers', unlimited]
            ];
            for (var [type, qualifier, value] of defaultValues) {
                if (!kid(node, qualifier) && entries.some(function (entry) { return entry.tag === 'Type' && entry.text.trim() === type; })) {
                    defaults.push(B.parseXml('<v8:' + qualifier + '>' + value + '</v8:' + qualifier + '>'));
                }
            }
        }
        /* the qualifiers of a type that is not there are dropped on import */
        var all = node.kids.filter(function (child) {
            var type = { NumberQualifiers: 'xs:decimal', StringQualifiers: 'xs:string', DateQualifiers: 'xs:dateTime', BinaryDataQualifiers: 'xs:base64Binary' }[child.tag];
            return !type || entries.some(function (entry) { return entry.tag === 'Type' && entry.text.trim() === type; });
        }).concat(defaults);
        var children = entries.concat(qualifiers.flatMap(function (qualifier) {
            return all.filter(function (child) { return child.tag === qualifier; });
        }));
        return B._.xmlOf(Object.assign({}, node, { kids: children }), 0);
    }
    return typeNamespace(actual) === typeNamespace(want, property);
}

// ---------------------------------------------------------------- cells

function cellPath(p) { return p.split('.').slice(1).map(Number); }
function setAt(rootv, path, value) {
    var parts = cellPath(path), v = rootv;
    for (var i = 0; i < parts.length - 1; i++) { if (!Array.isArray(v) || !Array.isArray(v[parts[i]])) return false; v = v[parts[i]]; }
    if (!Array.isArray(v) || parts[parts.length - 1] >= v.length) return false;
    v[parts[parts.length - 1]] = value;
    return true;
}
function getAt(rootv, path) { var v = rootv; cellPath(path).forEach(function (k) { v = Array.isArray(v) ? v[k] : undefined; }); return v; }

/* the name block {n, {1,0,id}, "Name", synonym, "comment", belong, k, (property, state)×k, extended object, …} */
/* what tells an adopted object's property is there */
function statePresence(rule) { return rule && rule.presence && (rule.presence.adopted || rule.presence); }
function nbPairs(nb) {
    var k = /^\d+$/.test(nb[6]) ? +nb[6] : 0, out = [];
    for (var i = 0; i < k; i++) out.push([nb[7 + 2 * i], nb[8 + 2 * i]]);
    return out;
}
function setPairs(nb, pairs, eco) {
    var k = /^\d+$/.test(nb[6]) ? +nb[6] : 0, tail = nb.slice(7 + 2 * k), head = nb.slice(0, 6);
    /* a name block of an own object may end at its states: an adopted one goes on with the extended object and its values */
    if (eco !== undefined && tail.length) tail[0] = eco;
    else if (eco !== undefined && eco !== NIL) {
        /* version 1 {1, {0,0,id}, …} has no extended object: version 2 ends with it, version 3 goes on with its values */
        if (head[0] === '1') { head[0] = '2'; head[1] = ['1'].concat(head[1].slice(1)); }
        tail = head[0] === '2' ? [eco] : [eco, '0'];
    }
    var mid = [String(pairs.length)];
    pairs.forEach(function (p) { mid.push(p[0], p[1]); });
    nb.length = 0;
    head.concat(mid, tail).forEach(function (x) { nb.push(x); });
}

// ---------------------------------------------------------------- skeletons

function externalDataAttribute(name, type) {
    return ['27', ['2', name, type ? [S('Pattern'), type] : [S('Pattern')]], '0', ['0'], ['0'], '0', S(''), '0',
        [S('U')], [S('U')], '0', NIL, '2', '0', ['5006', '0'], ['3', '0', '0'], ['0', '0'], '0', ['0'],
        [S('S'), S('')], '0', '0', '0'];
}

function dimensionTableStandardField(name, type) {
    var head = ['3', ['1', '0', NIL], S(name), ['0'], S(''), '0', '0', NIL, '0'];
    return [['1', externalDataAttribute(head, type), S('[' + name + ']'), '0', '1'], '0'];
}

function ownRecordSeed(kind, fmt, belong) {
    var name = ['3', ['1', '0', NIL], S(''), ['0'], S(''), '0', '0', NIL, '0'];
    if (kind === 'WebSocketClient') return ['1', ['0', name, '0', S(''), S(''), S(''), ['0'], '0', '0', '30', '0'], '0'];
    if (kind === 'Queue' || kind === 'Queue/Dimension' || kind === 'Queue/Attribute') {
        var queueName = ['4'].concat(name.slice(1), '0', '3');
        if (kind !== 'Queue') return [['0', ['2', queueName, [S('Pattern')]]], '0'];
        var groups = Object.keys(R().memberTags.Queue);
        return ['1', ['0', NIL, NIL, NIL, NIL, queueName, '1', '1000', '1'], String(groups.length)]
            .concat(groups.map(function (id) { return [id, '0']; }));
    }
    if (kind === 'ExternalDataSource') return ['1', ['2', ['0', name], NIL, NIL, NIL, NIL, NIL, NIL, '0', '0'], '3',
        ['2bb208ca-e441-4023-9ab9-32a7807a85d0', '0'], ['a98a108a-49a0-4dcf-bfd0-aa4b89eeb3f5', '0'],
        ['e3403acd-1c95-421b-87e4-4dfa29d38b52', '0']];
    if (kind === 'Table') return ['1', ['11', ['0', name]].concat(Array(14).fill(NIL), [
        '1', S(''), ['0', '0'], NIL, '0', '1', '0', NIL, NIL, NIL, NIL, ['0'], ['0'], ['0'], ['0'], ['0'],
        ['0', ['0']], ['1', ['0', '0']], ['0'], ['0'], NIL, NIL, NIL, [S('U')], '0', ['1', '2', '0'], '0', '0',
        ['0', S(''), S(''), ['0', '0', '0']], belong === '1' ? '0' : '1', '0', NIL, '1', ['0', '0'], ['1', ['0', '0']], '0'
    ]), '4', ['17816ebc-4068-496e-adc4-8879945a832f', '0'], ['3daea016-69b7-4ed4-9453-127911372fe6', '0'],
        ['5bb6f09e-5d80-41f6-8070-9faa4d15b69b', '0'], ['c7075688-01c1-41ba-bd1c-1023c8189079', '0']];
    if (kind === 'Cube') return ['1', ['0', ['0', name]].concat(Array(12).fill(NIL),
        [S(''), '0', '0', NIL, NIL, ['0'], ['0'], ['0'], ['0'], ['0'], ['0', ['0']], NIL, NIL]), '6',
        ['3448e506-5add-4fce-a604-7305466b2d8e', '0'], ['3daea016-69b7-4ed4-9453-127911372fe6', '0'],
        ['4ee40ec7-3469-439f-adb4-aa26ce2d3ec3', '0'], ['631411f3-8c65-4066-a78f-57a72e015c1c', '0'],
        ['7374aaf6-fe8c-4bba-8574-2075a293f0b6', '0'], ['cead2290-2080-4077-a57b-73051d618683', '0']];
    if (kind === 'DimensionTable') return ['1', ['0', ['0', name]].concat(Array(11).fill(NIL), [
        S(''), ['0', '1', [S('#'), MD_REF, ['1', NIL]]], NIL, '0', '0', ['0'], ['0'], ['0'], ['0'],
        ['0', ['0']], ['0'], '0', ['0', ['0']], S(''), '0', NIL, [S('U')], '0',
        dimensionTableStandardField('MEMBER_UNIQUE_NAME', [S('S'), '1000', '1']),
        dimensionTableStandardField('PARENT_UNIQUE_NAME', [S('#'), NIL])
    ]), '4', ['2367cec0-5648-49d7-95f0-76d387653517', '0'], ['3daea016-69b7-4ed4-9453-127911372fe6', '0'],
        ['8352a2a3-943d-43a2-95d9-1c592b1d337d', '0'], ['c7075688-01c1-41ba-bd1c-1023c8189079', '0']];
    if (kind === 'Table/Field' || kind === 'DimensionTable/Field') {
        return [['1', externalDataAttribute(name), S(''), '0', belong === '1' ? '1' : '0'], '0'];
    }
    if (kind === 'Cube/Dimension') return [['27', externalDataAttribute(name)], '0'];
    if (kind === 'Cube/Resource') return [['0', externalDataAttribute(name), S('')], '0'];
    if (kind === 'ExternalDataSource/Function') {
        return [['0', externalDataAttribute(name), '0', ['0', S(''), S(''), ['0', '0', '0']]], '0'];
    }
    if (kind === 'Enum/EnumValue' && fmt === '83') return [['0', name], '0'];
    /* an interface of the ordinary application (8.2): {1, {7, switchable 0 | 1, {0, {0, 0, id}, name, synonym, comment}, 1}, 0} */
    if (kind === 'Interface') return ['1', ['7', '1', ['0', ['0', '0', NIL], S(''), ['0'], S('')], '1'], '0'];
    if (kind === 'PaletteColor') return ['1', ['0', name, ['4', '0', ['0'], '0']], '0'];
    if (kind === 'FunctionalOptionsParameter') return ['1', ['0', name, ['0', '0']], '0'];
    if (kind === 'IntegrationService') {
        return ['1', ['0', name, NIL, NIL, S('')], '1', ['acb7e81f-0637-4ebd-88ff-954ba075ae51', '0']];
    }
    if (kind === 'IntegrationService/IntegrationServiceChannel') return [['1', name, NIL, NIL, S(''), S(''), '0', '0'], '0'];
    if (kind === 'Recalculation') {
        return ['1', ['4', NIL, NIL, NIL, NIL, NIL, NIL, ['0', name], '1'],
            '1', ['3c456b74-4ea5-4b22-a957-e9fad9133b54', '0']];
    }
    if (kind === 'Recalculation/Dimension') return [['1', name, NIL, ['0', '0']], '0'];
    if (kind === 'Sequence') {
        return ['1', ['6', NIL, NIL, NIL, NIL, NIL, NIL, ['0', name], ['0', '0'], ['0', '0'], '0', '1'],
            '1', ['437488c0-35e2-11d6-a3c7-0050bae0a776', '0']];
    }
    if (kind === 'Sequence/Dimension') return [['0', ['2', name, [S('Pattern')]], ['0', '0'], ['0', '0']], '0'];
    if (kind === 'XDTOPackage') return ['1', ['1', name, S('')], '0'];
    if (kind === 'WSReference') return ['1', ['2', [S(''), '0'], ['1', ['0', '0', NIL], S(''), ['0'], S(''), '0', '0'], NIL, NIL], '0'];
    if (kind === 'DocumentNumerator') return ['1', ['3', ['0', ['0', '0', NIL], S(''), ['0'], S('')], '1', '9', '0', '1', '1'], '0'];
    if (kind === 'Style') return ['1', ['3', name], '0'];
    /* the same record in 8.3.27 and 8.5 (конфигурация Б's platform build) */
    if (kind === 'Bot') return ['1', ['1', name, '0', ['4', '0', ['0'], S(''), '-1', '-1', '1', '0', S('')]], '0'];
    if (kind === 'WebService/Operation') return [['1', name, ['0', S(''), S('')], '0', '0', S(''), '1'],
        '1', ['b78a00b2-2260-4ef5-a70c-17889cfee695', '0']];
    if (kind === 'WebService/Parameter') return [['0', name, ['0', S(''), S('')], '0', '0'], '0'];
    if (kind === 'ExchangePlan/TabularSection' || /^(BusinessProcess|Task|ChartOfAccounts|ChartOfCalculationTypes|ChartOfCharacteristicTypes)\/TabularSection$/.test(kind)) {
        var section = ['1', ['11', NIL, NIL, NIL, NIL, ['0', name], '0', ['0'], ['0']]];
        if (kind === 'ChartOfCharacteristicTypes/TabularSection') section.push('0');
        section.push('5');
        return [section, '1', ['888744e1-b616-11d4-9436-004095e12fc7', '0']];
    }
    if (kind === 'DocumentJournal') {
        return ['1', ['26', NIL, NIL, ['0', name], NIL, '1', ['0', '0'], '0', NIL, NIL, NIL, NIL,
            ['0'], NIL, ['0'], ['0'], ['0']], '4',
            ['3daea016-69b7-4ed4-9453-127911372fe6', '0'],
            ['5aee69df-0513-4c6c-9815-103102471712', '0'],
            ['a49a35ce-120a-4c80-8eea-b0618479cd70', '0'],
            ['ec81ad10-ca07-11d5-b9a5-0050bae0a95d', '0']];
    }
    if (kind === 'DocumentJournal/Column') return [['4', name, ['0', '0'], '0'], '0'];
    if (/^(Report|DocumentJournal|Task|FilterCriterion|BusinessProcess|AccumulationRegister|AccountingRegister|ChartOfAccounts|Table|Cube|DimensionTable)\/Command$/.test(kind)) {
        var command = ['1', ['2', NIL, MEMBER_COMMAND_CLASS], [
            '9', ['4', '0', ['0'], S(''), '-1', '-1', '1', '0', S('')], '3', ['0'], '1',
            ['0', '0', '0'], '0', ['1', NIL], [S('Pattern')], name, '0', '0', '0'
        ]];
        return [['0', DIRECT_MEMBER_COMMAND.test(kind) ? command : ['0', '0', '0', command]], '0'];
    }
    return null;
}

function configurationShapePriority(fmt, signature) {
    var match = />(\d+)\/(\d+)>/.exec(signature.slice(signature.indexOf('>') + 1));
    if (!match) return 0;
    // Fresh native CF and CFE exports use these bodies on each platform.
    if (match[0] === (fmt === '85' ? '>76/77>' : '>68/61>')) return Number.MAX_SAFE_INTEGER;
    return Number(match[1]) * 1000 + Number(match[2]);
}

/* The key a skeleton keeps of its source file (tools/v8-learned-clean.mjs: not the file's name): FNV-1a of the
 * name without its folder. A holdout names the file; its skeletons are found by either. */
function srcKey(name) {
    var base = String(name).replace(/^.*[\/]/, ''), h = 0x811c9dc5;
    for (var i = 0; i < base.length; i++) { h ^= base.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return 'f' + ('0000000' + h.toString(16)).slice(-8);
}
function fromHoldout(src, holdout) { return holdout && (src === holdout || src === srcKey(holdout)); }
var compareRecordShapes = new Intl.Collator('en', { numeric: true }).compare;
function skeleton(fmt, kind, belong, holdout, notes, where, tags, signature) {
    var all = (SK()[fmt] || {})[kind];
    var configuration = kind === 'Configuration:cf' || kind === 'Configuration:cfe';
    var cands = [];
    Object.keys(all || {}).forEach(function (key) {
        if (belong !== null && key.split('|')[0] !== belong) return;
        if (signature && key.slice(key.indexOf('|') + 1) !== signature) return;
        var list = all[key].filter(function (x) { return !fromHoldout(x.src, holdout); });
        if (!list.length) return;
        /* a shape whose rules know every property the XML holds goes first */
        var shape = key.slice(key.indexOf('|') + 1);
        var Rk = ((R().kinds[fmt] || {})[configuration ? 'Configuration' : kind] || {})[shape];
        if (configuration && Rk) Rk = E._.configurationRules(Rk, shape, kind === 'Configuration:cf');
        else if (belong === '1') Rk = E._.adoptedRules(kind, Rk);
        var knows = !tags || !!Rk && tags.every(function (g) {
            if (g === 'ObjectBelonging' || g === 'ExtendedConfigurationObject') return true;
            var rule = Rk.props[g];
            if (!rule) return false;
            return !configuration || rule.conv !== 'const' || same(rule.value, tags.values[g], g);
        });
        /* an adopted object's empty property the shape tells present by a value of its own cannot be written (<Synonym/> of a 57 catalog record) */
        if (knows && tags && tags.empty && Rk && belong === '1') knows = !tags.empty.some(function (g) {
            var r = Rk.props[g], pr = r && r.presence;
            return !!(pr && pr.path && !pr.adopted && (r.path && pr.path.indexOf(r.path + '.') === 0 || pr.path === '@belong' && pr.present.indexOf('1') < 0 && !pr.adopted));
        });
        /* nor a property the shape shows only for an own object (an adopted enum value's Synonym: конфигурация А ВариантыОтсчетаДатыПлатежа) */
        if (knows && tags && Rk && belong === '1') knows = !tags.some(function (g) {
            var pr = Rk.props[g] && Rk.props[g].presence;
            return !!(pr && pr.path === '@belong' && pr.present.indexOf('1') < 0 && !pr.adopted);
        });
        /* then the one that writes fewest properties the XML has not (a tabular section's attribute is not a catalog's) */
        var extra = 0;
        if (tags && Rk && !configuration) Object.keys(Rk.props).forEach(function (g) {
            var pr = Rk.props[g].presence;
            if (tags.indexOf(g) >= 0 || pr && !(pr.path === '@belong' && pr.present.indexOf(belong) >= 0)) return;
            extra++;
        });
        var preference = configuration ? configurationShapePriority(fmt, shape) : 0;
        // Adopted forms start with the regular version-13 wrapper. recordFor applies owner and interface rules.
        if (kind === 'Form' && belong === '1' && shape === '0/2>13/5') preference = 1;
        // The 8.3 common form does not use the 8.5 interface settings tail.
        if (fmt === '83' && kind === 'CommonForm' && shape === '4/5>13/5') preference = 1;
        cands.push({ preference: preference, shape: shape, t: list[0].t, knows: knows, extra: extra });
    });
    cands.sort(function (a, b) {
        return (b.knows - a.knows) || a.extra - b.extra || b.preference - a.preference || compareRecordShapes(b.shape, a.shape);
    });
    if (cands.length) return X.parse(cands[0].t);
    var adoptedExternalData = belong === '1' && (kind === 'ExternalDataSource' || EXTERNAL_DATA_FORM_OWNERS[kind] ||
        ['Table/Field', 'DimensionTable/Field', 'Cube/Dimension', 'Cube/Resource', 'ExternalDataSource/Function',
            'Table/Command', 'Cube/Command', 'DimensionTable/Command'].indexOf(kind) >= 0);
    var seed = ownRecordSeed(kind, fmt, adoptedExternalData ? belong : '0');
    if (seed) return seed;
    /* an adopted object of a kind the corpus has only as its own (VKDoc of AT: an adopted event subscription): the platform's
     * record with the parent's values left empty — no synonym, event "_", no handler; writeHead fills the name block */
    if (belong === '1' && kind === 'EventSubscription') {
        return ['1', ['1', ['3', ['1', '0', NIL], S(''), ['0'], S(''), '0', '0', NIL, '0'], [S('Pattern')], S('_'), NIL, S('')], '0'];
    }
    /* not seen in the corpus: a tabular section of another owner (the record is the section's own)
     * (БСП 3.2: a business process's and a characteristic types chart's sections) */
    if (!signature && arguments[8] !== 'fallback') {
        /* a command of an owner the corpus of the format lacks takes a catalog's (the same record of 8.3 and 8.5, УТ 11: ExchangePlan commands) */
        // The flag of an extra dimension has the record of an account's flag.
        var quiet = [], alt = kind === 'ChartOfAccounts/ExtDimensionAccountingFlag' ? [[fmt, 'ChartOfAccounts/AccountingFlag']]
            : /\/TabularSection$/.test(kind) ? ['Catalog/TabularSection', 'Document/TabularSection'].filter(function (k) { return k !== kind; }).map(function (k) { return [fmt, k]; })
            : /\/Command$/.test(kind) ? [[fmt === '85' ? '83' : '85', kind]].concat((kind === 'CalculationRegister/Command' ? ['InformationRegister/Command'] : ['Catalog/Command', 'Document/Command']).filter(function (k) { return k !== kind; }).map(function (k) { return [fmt, k]; })) : [];
        for (var ai = 0; ai < alt.length; ai++) {
            var got = skeleton(alt[ai][0], alt[ai][1], belong, holdout, quiet, where, tags, null, 'fallback');
            if (got) return got;
        }
    }
    // The record of an own object serves an adopted one: writeHead marks the belonging, the states say what is exported.
    if (belong === '1' && !configuration) {
        var own = skeleton(fmt, kind, '0', holdout, [], where, tags, signature);
        if (own) return own;
    }
    notes.push(where + ': нет скелета вида ' + kind + (all ? ' с принадлежностью ' + belong : ''));
    return null;
}

// ---------------------------------------------------------------- properties back into cells

function fieldPath(path, ctx) {
    if (/^-\d+$/.test(path)) return [[path]];
    if (/^[0-9a-f:\/-]+$/.test(path) && path.indexOf(':') > 0) {
        return path.split('/').map(function (part) { return part.split(':'); });
    }
    if (/^Constant\.[^.]+$/.test(path) && ctx.ids[path]) return [['0', ctx.ids[path]]];
    var owner = ctx.exportCtx.cur;
    if (!owner || path.indexOf(owner.full + '.') !== 0) return;
    var parts = path.slice(owner.full.length + 1).split('.');
    if (parts.length % 2) return;
    if (parts.length === 2 && parts[0] === 'StandardAttribute') {
        var codes = R().bag.codes[owner.kind] || {};
        var code = Object.keys(codes).find(function (key) { return codes[key] === parts[1]; });
        return code ? [keyValue(code)] : undefined;
    }
    var ids = [];
    for (var j = 2; j <= parts.length; j += 2) {
        var id = ctx.ids[owner.full + '.' + parts.slice(0, j).join('.')];
        if (!id) return;
        ids.push(['0', id]);
    }
    return ids;
}

/* a value for a rule's cell from the property's element, or undefined */
var SUBSCRIPTION_EVENTS = {
    BeforeWrite: 'ПередЗаписью', BeforeDelete: 'ПередУдалением', Filling: 'ОбработкаЗаполнения',
    OnCopy: 'ПриКопировании', OnWrite: 'ПриЗаписи', OnExecute: 'ПриВыполнении', FormGetProcessing: 'ОбработкаПолученияФормы',
    OnSetNewNumber: 'ПриУстановкеНовогоНомера', OnSetNewCode: 'ПриУстановкеНовогоКода',
    FillCheckProcessing: 'ОбработкаПроверкиЗаполнения',
    OnSendNodeDataToSlave: 'ПриОтправкеДанныхУзлаПодчиненному',
    PresentationFieldsGetProcessing: 'ОбработкаПолученияПолейПредставления',
    PresentationGetProcessing: 'ОбработкаПолученияПредставления',
    OnSendDataToMaster: 'ПриОтправкеДанныхГлавному', OnSendDataToSlave: 'ПриОтправкеДанныхПодчиненному',
    OnReceiveDataFromMaster: 'ПриПолученииДанныхОтГлавного', OnReceiveDataFromSlave: 'ПриПолученииДанныхОтПодчиненного',
    Posting: 'ОбработкаПроведения', UndoPosting: 'ОбработкаУдаленияПроведения',
    ChoiceDataGetProcessing: 'ОбработкаПолученияДанныхВыбора'
};

function styleOptions(ctx) {
    return { opts: {
        format: ctx.fmt,
        styleId: function (name) { return ctx.ids['StyleItem.' + name]; },
        paletteId: function (name) { return ctx.ids['PaletteColor.' + name]; }
    } };
}

function handlerRecord(current, id, name) {
    if (!Array.isArray(current)) return;
    var offset = current[0] === '1' && current.length === 6 ? 4
        : current[0] === '2' && current.length === 10 ? 6 : -1;
    if (offset < 0) return;
    var result = current.slice();
    result[offset] = id;
    result[offset + 1] = S(name);
    return result;
}

var INV = {
    extensionMissingActions: function (prop) {
        return E._.extensionMissingActionsRecord(Object.fromEntries(prop.kids.map(function (entry) {
            return [entry.tag, text(entry)];
        })));
    },
    str: function (el) { return S(recText(el.text)); },
    lit: function (el) { return el.text.trim(); },
    loc: function (el) {
        var items = kids(el, 'item'), out = [String(items.length)];
        items.forEach(function (i) { var c = kid(i, 'content'); out.push(S(text(i, 'lang')), S(recText(c ? c.text : ''))); });
        return out;
    },
    ref: function (el, ctx) { var v = el.text.trim(); return !v ? NIL : UUID.test(v) ? v : ctx.ids[v]; },
    compat: function (el, ctx) {
        var mode = el.text.trim(), m = /^Version(\d+)_(\d+)_(\d+)$/.exec(mode);
        /* the modes of 8.2 keep their own codes; under 80213 ibcmd names the standard attributes of a role by the later mode */
        if (el.tag === 'CompatibilityMode' && ctx.fmt === '83' && !ctx.ext) {
            if (mode === 'Version8_2_13') return '2';
            if (mode === 'Version8_2_16') return '0';
        }
        return m ? String(+m[1] * 10000 + +m[2] * 100 + +m[3]) : undefined; },
    event: function (el) {
        var name = text(el);
        if (Object.hasOwn(SUBSCRIPTION_EVENTS, name)) return S(name + '_' + SUBSCRIPTION_EVENTS[name]);
    },
    handler: function (el, ctx, notes, where, current) {
        var match = /^(CommonModule\.[^.]+|[0-9a-f-]{36})\.([^.]+)$/.exec(text(el));
        if (!match) return;
        var id = ctx.ids[match[1]] || (UUID.test(match[1]) ? match[1] : null);
        if (id) return handlerRecord(current, id, match[2]);
    },
    color: function (el, ctx) {
        return FB._.colorCell(text(el).trim(), styleOptions(ctx)) || undefined;
    },
    purposes: function (el, ctx, notes, where, current, record) {
        var vs = kids(el, 'Value'), out = [String(vs.length)];
        for (var i = 0; i < vs.length; i++) {
            var t = vs[i].text.trim();
            if (vs[i].attrs['xsi:nil'] === 'true') {
                // The two form-purpose enumeration values are exported as nil.
                var formPurpose = record?.kind === 'Form' && i < 2;
                out.push(formPurpose ? [S('#'), '1708fdaa-cbce-4289-b373-07a5a74bee92', String(i + 1)] : [S('U')]);
                continue;
            }
            out.push([S('#'), PURPOSE, t === 'PlatformApplication' ? '1' : t === 'MobilePlatformApplication' ? '2' : '0']);
        }
        return out;
    },
    functionalities: function (el) {
        var codes = new Map(E._.mobileFunctions), items = kids(el, 'functionality'), rows = [], seen = new Set();
        for (var i = 0; i < items.length; i++) {
            var code = codes.get(text(items[i], 'functionality')), use = text(items[i], 'use');
            if (code === undefined || seen.has(code) || !/^(true|false)$/.test(use)) return undefined;
            seen.add(code);
            rows.push([code, use === 'true' ? '1' : '0']);
        }
        /* Permission messages follow the functionality list and use a separate set of codes. */
        var messages = kids(el, 'permissionMessage'), tail = [String(messages.length)];
        for (var j = 0; j < messages.length; j++) {
            var mcode = new Map(E._.messagePermissionCodes || []).get(text(messages[j], 'permission')), mitems = kids(kid(messages[j], 'description'), 'item');
            if (mcode === undefined || !mitems.length) return undefined;
            var mtext = [String(mitems.length)];
            mitems.forEach(function (it) { mtext.push(S(text(it, 'lang')), S(text(it, 'content'))); });
            tail.push([mcode, mtext]);
        }
        return ['2', String(rows.length)].concat(rows, tail);
    },
    shareTypes: function (el) {
        var values = kids(el, 'Value'), out = [String(values.length)];
        for (var i = 0; i < values.length; i++) {
            var item = values[i], variant = text(item, 'processingVariant'), custom = text(item, 'isCustom');
            if (item.attrs['xsi:type'] !== 'app:AllowedIncomingShareRequestType' ||
                !/^-?\d+$/.test(variant) || !/^(true|false)$/.test(custom)) return undefined;
            var fields = ['mime', 'uti', 'ext'].map(function (tag) {
                var field = kid(item, tag);
                return S(field ? field.text : '');
            });
            out.push([S('#'), 'f251d17e-94e0-4f9b-974e-d642cf9cb6e4', ['0'].concat(fields, variant, custom === 'true' ? '1' : '0')]);
        }
        return out;
    },
    webSocketHeaders: function (el) {
        if (el.attrs['xsi:type'] !== 'xr:ValueList') return undefined;
        var out = [String(el.kids.length)];
        for (var i = 0; i < el.kids.length; i++) {
            var item = el.kids[i], pair = kid(item, 'Value');
            var key = kid(pair, 'Key'), value = kid(pair, 'Value');
            if (item.tag !== 'Item' || text(item, 'Presentation') || text(item, 'CheckState') !== '0' ||
                pair?.attrs['xsi:type'] !== 'v8:KeyAndValue' || key?.attrs['xsi:type'] !== 'xs:string' ||
                value?.attrs['xsi:type'] !== 'xs:string' || key.kids.length || value.kids.length) return undefined;
            out.push(S(recText(key.text)), S(recText(value.text)));
        }
        return out;
    },
    type: function (el, ctx, notes, where) { return B._.pattern(el, ctx.ownTypes, function (m) { notes.push(where + ': ' + m); }); },
    /* a common picture by its id, else a picture record (web/v8-form-build.js) */
    picture: function (el, ctx, notes, where, cur) {
        var ref = text(el, 'Ref'), m = /^CommonPicture.(.+)$/.exec(ref);
        if (typeof cur === 'string' && UUID.test(cur)) return !ref ? NIL : m && ctx.ids[ref] ? ctx.ids[ref] : undefined;
        if (!ref && !text(el, 'Abs')) return undefined;
        return FB._.pictureCell(el, '', { opts: { pictureId: function (n) { return ctx.ids['CommonPicture.' + n]; } }, note: function (x) { notes.push(where + ': ' + x); } }, where) || undefined;
    },
    /* Ctrl+Alt+Shift+key → {0, key code, modifiers: Shift 4, Ctrl 8, Alt 16} */
    shortcut: function (el) {
        var v = el.text.trim();
        if (!v) return ['0', '0', '0'];
        var parts = v.split('+'), key = parts.pop(), mods = 0;
        if (key === '' && parts.length) { parts.pop(); key = '+'; }
        parts.forEach(function (p) { mods |= p === 'Shift' ? 4 : p === 'Ctrl' ? 8 : p === 'Alt' ? 16 : 0; });
        var code = /^[A-Z0-9]$/.test(key) ? key.charCodeAt(0) : /^F([1-9]|1[0-2])$/.test(key) ? 111 + +key.slice(1) : SHORTCUT_CODES[key];
        return code === undefined ? undefined : ['0', String(code), String(mods)];
    },
    /* a typed value: {"U"} {"S","x"} {"B",1} {"N",5} {"D",…} {"#", design ref, {0, object, value}} */
    fill: function (el, ctx) { return typedValue(el, ctx); },
    value: function (el, ctx) { return typedValue(el, ctx); },
    /* choice parameters: {0, n, ("name", value)×n} */
    params: function (el, ctx) {
        var items = kids(el, 'item'), out = ['0', String(items.length)];
        for (var i = 0; i < items.length; i++) { var v = typedValue(kid(items[i], 'value'), ctx); if (!v) return undefined; out.push(S(items[i].attrs.name), v); }
        return out;
    },
    /* choice parameter links: {50xx, n, ("name", k, {0, id}×k | {code}, change)×n}; a path is the object's member (a tabular section's
     * attribute: the section and the attribute), its standard attribute ({code}) or ids as the unpack writes them (id:id/…) */
    links: function (el, ctx, notes, where, cur) {
        var ls = kids(el, 'Link'), out = [Array.isArray(cur) && /^50\d\d$/.test(cur[0]) ? cur[0] : '5006', String(ls.length)];
        for (var i = 0; i < ls.length; i++) {
            var path = text(ls[i], 'DataPath');
            var ids = /^0(?:\/0)*$/.test(path) ? path.split('/').map(function (id) { return [id]; }) : fieldPath(path, ctx);
            var ch = { Clear: '0', DontChange: '1' }[text(ls[i], 'ValueChange')];
            if (!ids || !ids.length || ch === undefined) return undefined;
            out.push(S(text(ls[i], 'Name')), String(ids.length)); ids.forEach(function (x) { out.push(x); }); out.push(ch);
        }
        return out;
    },
    linkType: function (el, ctx) {
        if (!el.kids.length && !text(el)) return ['3', '0', '0'];
        var path = text(el, 'DataPath'), ids = path === '0' ? [['0']] : fieldPath(path, ctx), item = text(el, 'LinkItem');
        if (ids && ids.length && /^\d+$/.test(item)) return ['3', String(ids.length)].concat(ids, item);
    },
    mdrefs: function (el, ctx) {
        var items = kids(el, 'Item'), out = ['0', String(items.length)];
        for (var i = 0; i < items.length; i++) {
            var name = text(items[i]), id = ctx.ids[name] || (UUID.test(name) ? name : null);
            if (!id) return undefined;
            out.push([S('#'), MD_REF, ['1', id]]);
        }
        return out;
    },
    fields: function (el, ctx) {
        var fields = kids(el, 'Field'), out = ['0', String(fields.length)];
        var owner = ctx.exportCtx.cur, prefix = owner.full + '.StandardAttribute.';
        var codes = ((R().bag || {}).codes || {})[owner.kind] || {};
        for (var i = 0; i < fields.length; i++) {
            var name = text(fields[i]), target;
            if (name.indexOf(prefix) === 0) {
                var standard = name.slice(prefix.length);
                var code = Object.keys(codes).find(function (key) { return codes[key] === standard && /^\{-\d+\}$/.test(key); });
                if (code) target = [code.slice(1, -1)];
            } else if (ctx.ids[name]) target = [el.tag === 'KeyFields' ? '1' : '0', ctx.ids[name]];
            if (!target) return undefined;
            out.push([S('#'), el.tag === 'KeyFields' ? MD_REF : '60ea359f-3a6e-48bb-8e71-d2a457572918', target]);
        }
        return out;
    },
    attributeContent: function (el, ctx) {
        var items = kids(el, 'Item'), out = ['3', String(items.length)];
        var modes = { Auto: '0', Use: '1', DontUse: '2' };
        for (var i = 0; i < items.length; i++) {
            var item = items[i], id = ctx.ids[text(item, 'Metadata')];
            var use = modes[text(item, 'Use')], condition = text(item, 'ConditionalSeparation');
            var separation = condition ? ctx.ids[condition] : NIL;
            if (!id || use === undefined || !separation) return undefined;
            out.push(id, ['2', use, separation]);
        }
        return out;
    },
    optionContent: function (el, ctx) {
        var items = kids(el, 'Object'), out = ['0', String(items.length)];
        for (var i = 0; i < items.length; i++) {
            var id = ctx.ids[text(items[i])];
            if (!id) return undefined;
            out.push([S('#'), '3ea29ea5-66f6-4e3b-8595-d8940db766a2', ['0', [S('#'), MD_REF, ['1', id]]]]);
        }
        return out;
    },
    styleValue: function (el, ctx) {
        var options = styleOptions(ctx);
        var type = el.attrs['xsi:type'];
        if (type === 'xs:string') return [S('S'), S(el.text)];
        /* a value left empty without a type (a stub of the small CF): ibcmd stores the empty string */
        if (!type && !el.kids.length && !text(el)) return [S('S'), S('')];
        if (type === 'v8ui:Color') {
            var color = FB._.colorCell(text(el), options);
            if (color) return [S('#'), '9cd510c7-abfc-11d4-9434-004095e12fc7', '2', color];
        } else if (type === 'v8ui:Font') {
            var font = FB._.fontCell(el.attrs, options);
            if (font) return [S('#'), '9cd510c8-abfc-11d4-9434-004095e12fc7', '1', font, '0'];
        } else if (type === 'v8ui:Border') {
            var border = styleBorderCell(el);
            if (border) return [S('#'), '4d10ca00-111a-4d43-9c96-92cd773716de', '1', border, '0'];
        }
    }
};
INV.linksStd = INV.links;
INV.mdrefsSorted = INV.mdrefs;
var ACCOUNT_TYPE_CODES = Object.fromEntries(Object.entries(E._.ACCOUNT_TYPE).map(function (entry) { return [entry[1], entry[0]]; }));

function typedValue(el, ctx) {
    if (!el) return undefined;
    var t = el.attrs['xsi:type'], v = el.text;
    if (t === 'v8:TypeDescription') {
        var unknown = false, description = B._.pattern(el, ctx.ownTypes, function () { unknown = true; });
        return unknown ? undefined : [S('#'), TYPE_DESCRIPTION, description];
    }
    /* a fixed array: {"#", fixed array, {n, value×n}} */
    if (t === 'v8:FixedArray') {
        var vs = kids(el, 'Value'), arr = [String(vs.length)];
        for (var i = 0; i < vs.length; i++) { var x = typedValue(vs[i], ctx); if (!x) return undefined; arr.push(x); }
        return [S('#'), FIXED_ARRAY, arr];
    }
    if (el.attrs['xsi:nil'] === 'true') return [S('U')];
    if (t === 'xs:string') return [S('S'), S(recText(v))];
    if (t === 'xs:boolean') return [S('B'), v.trim() === 'true' ? '1' : '0'];
    if (t === 'xs:decimal') return [S('N'), v.trim()];
    if (t === 'xs:dateTime') return [S('D'), v.trim().replace(/[-T:]/g, '')];
    if (t === 'ent:AccountType' && Object.hasOwn(ACCOUNT_TYPE_CODES, v.trim())) return [S('#'), E._.ACCOUNT_TYPE_ID, ACCOUNT_TYPE_CODES[v.trim()]];
    if (t === 'xr:DesignTimeRef') {
        var ref = designReference(ctx, v.trim());
        if (ref) return [S('#'), DESIGN_REF, ['0', ref[0], ref[1]]];
    }
    return undefined;
}
function rawDesignReference(name) {
    var raw = /^([0-9a-f-]{36})\.([0-9a-f-]{36})$/.exec(name);
    return raw && UUID.test(raw[1]) && UUID.test(raw[2]) ? raw.slice(1) : null;
}
function designReference(ctx, name) {
    if (!name) return [NIL, NIL];
    var raw = rawDesignReference(name);
    if (raw) return raw;
    var empty = /\.EmptyRef$/.test(name), object = name.split('.').slice(0, 2).join('.');
    var typeId = ctx.ownTypes['cfg:' + object.replace(/^([^.]+)\./, '$1Ref.')];
    var valueId = empty ? NIL : ctx.ids[name] || ctx.predefinedIds.get(name);
    return typeId && valueId ? [typeId, valueId] : null;
}
function explicitDesignReferences(node, refs) {
    if (!node.kids.length && node.attrs['xsi:type'] === 'xr:DesignTimeRef') {
        var value = text(node);
        if (rawDesignReference(value)) refs.add(value);
    }
    node.kids.forEach(function (child) { explicitDesignReferences(child, refs); });
}
var DESIGN_REF = '5c14e26f-099b-4d37-84a6-b433d87400da', FIXED_ARRAY = '4500381b-db30-4a10-9db4-990038032acf';
function mapKey(rule, want) {
    var keys = Object.keys(rule.map || {});
    for (var i = 0; i < keys.length; i++) if (rule.map[keys[i]] !== undefined && same(rule.map[keys[i]], want)) return keys[i];
    return null;
}
function keyValue(k) { return /^\{/.test(k) ? X.parse(k) : k; }

var STD_ATTRIBUTE_TYPES = {
    'loc@2': '87024738-fc2a-4436-ada1-df79d395c424',
    'links@2': 'b76a58b9-2a56-4e46-bb31-8e04ad9f31ae',
    'params@2': 'f2eaae14-91a7-47b9-9d69-097877f41580',
    'linkType@2': '9ad557b1-249e-48dc-824b-3e149ecf10a6'
};

/* Standard attributes share the same class and property bag across metadata
 * kinds. Names map to owner-specific codes. The binary bag is ordered by id. */
function standardAttributes(el, want, ctx, rec, notes, where) {
    var bag = R().bag, codes = bag.codes[rec.kind] || {};
    var ids = Object.keys(bag.props).sort(), byTag = new Map(ids.map(function (id) { return [bag.props[id].tag, id]; }));
    var blocks = (want || '').split('</xr:StandardAttribute>'), out = ['1', String(el.kids.length)];
    for (var i = 0; i < el.kids.length; i++) {
        var item = el.kids[i], code = Object.keys(codes).find(function (key) { return codes[key] === item.attrs.name; });
        var slot = code ? keyValue(code) : rec.kind === 'AccountingRegister' && E._.accountingDimensionSlot(item.attrs.name);
        if (item.tag !== 'StandardAttribute' || !slot) return;
        var props = new Map();
        for (var j = 0; j < item.kids.length; j++) {
            var p = item.kids[j], id = byTag.get(p.name);
            if (!id || props.has(id)) return;
            var rule = bag.props[id], key = null;
            if (rule.map) {
                var xml = new RegExp('(?:^|\\n)(<' + p.name + '(?=[\\s/>])[^>]*?(?:\\/>|>[\\s\\S]*?<\\/' + p.name + '>))').exec(blocks[i] || '');
                if (xml) key = mapKey(rule, xml[1]);
            }
            var value = key !== null ? keyValue(key) : standardAttributeValue(p, rule.conv, ctx, notes, where);
            if (value === undefined) return;
            props.set(id, value);
        }
        var row = ['14', String(props.size)];
        ids.forEach(function (id) { if (props.has(id)) row.push(id, props.get(id)); });
        out.push(slot, '510405d3-2a0c-4fea-960a-7fee59b32f9b', row);
    }
    if (same(E._.CONV.stdattrs(el.name, out, ctx.exportCtx, rec), want)) return out;
}
/* The complete standard attribute list ibcmd 8.3.27 makes of an object's present one (empty, partial or with omitted
 * properties): the kind's attributes in this order, a given attribute keeps its properties, the rest take the
 * attribute's defaults (the shared default lines, overridden here). Learned from ibcmd's exports of AT objects of
 * every kind; the list does not depend on the object's properties except a balance register's RecordType. An
 * accounting register's list depends on its chart of accounts, and ibcmd refuses an empty list of both registers. */
var SHOW_ERROR = { 'xr:FillChecking': '<xr:FillChecking>ShowError</xr:FillChecking>' };
var FROM_FILLING = { 'xr:FillFromFillingValue': '<xr:FillFromFillingValue>true</xr:FillFromFillingValue>' };
var STANDARD_ATTRIBUTE_SETS = {
    Catalog: ['PredefinedDataName', 'Predefined', 'Ref', 'DeletionMark', 'IsFolder',
        ['Owner', Object.assign({ 'xr:TypeReductionMode': '<xr:TypeReductionMode>Deny</xr:TypeReductionMode>' }, SHOW_ERROR, FROM_FILLING)],
        ['Parent', FROM_FILLING], ['Description', SHOW_ERROR], 'Code'],
    Document: ['Posted', 'Ref', 'DeletionMark', ['Date', SHOW_ERROR], 'Number'],
    DocumentJournal: ['Type', 'Ref', 'Date', 'Posted', 'DeletionMark', 'Number'],
    Enum: ['Order', 'Ref'],
    ChartOfCharacteristicTypes: ['PredefinedDataName', 'ValueType', ['Description', SHOW_ERROR], 'Code', 'IsFolder', ['Parent', FROM_FILLING],
        'Predefined', 'DeletionMark', 'Ref'],
    ChartOfAccounts: ['PredefinedDataName', 'Order', 'OffBalance', 'Type', ['Description', SHOW_ERROR], ['Code', SHOW_ERROR], ['Parent', FROM_FILLING],
        'Predefined', 'DeletionMark', 'Ref'],
    ChartOfCalculationTypes: ['PredefinedDataName', 'Predefined', 'Ref', 'DeletionMark', 'ActionPeriodIsBasic', ['Description', SHOW_ERROR], 'Code'],
    ExchangePlan: ['ExchangeDate', 'ThisNode', 'ReceivedNo', 'SentNo', 'Ref', 'DeletionMark', ['Description', SHOW_ERROR], ['Code', SHOW_ERROR]],
    BusinessProcess: ['Started', 'HeadTask', 'Completed', 'Ref', 'DeletionMark', ['Date', SHOW_ERROR], 'Number'],
    Task: ['Executed', ['Description', SHOW_ERROR], 'RoutePoint', 'BusinessProcess', 'Ref', 'DeletionMark', 'Date', 'Number'],
    InformationRegister: ['Active', 'LineNumber', 'Recorder', ['Period', SHOW_ERROR]],
    AccumulationRegister: ['RecordType', 'Active', 'LineNumber', 'Recorder', ['Period', SHOW_ERROR]],
    CalculationRegister: [['RegistrationPeriod', SHOW_ERROR], 'ReversingEntry', 'Active', 'EndOfBasePeriod', 'BegOfBasePeriod',
        ['EndOfActionPeriod', SHOW_ERROR], ['BegOfActionPeriod', SHOW_ERROR], 'ActionPeriod', ['CalculationType', SHOW_ERROR], 'LineNumber', 'Recorder']
};
/* null: the list as written; false: a list this rule cannot complete (the platform builds it); else the complete list */
/* an accounting register's list: PeriodAdjustment with a period adjustment length, RecordType without correspondence,
 * a pair per extra dimension of its chart of accounts (AT: 4 registers of two charts, both correspondence modes) */
function accountingStandardAttributes(ctx, props) {
    var chart = /^ChartOfAccounts\.(.+)$/.exec(text(props, 'ChartOfAccounts'));
    var source = chart && ctx.files && ctx.files['ChartsOfAccounts/' + chart[1] + '.xml'];
    var count = source && /<MaxExtDimensionCount>(\d+)<\/MaxExtDimensionCount>/.exec(String(source));
    if (!count) return null;
    var set = [];
    if (+(text(props, 'PeriodAdjustmentLength') || 0) > 0) set.push('PeriodAdjustment');
    set.push('Account');
    if (text(props, 'Correspondence') !== 'true') set.push('RecordType');
    set.push('Active', 'LineNumber', 'Recorder', ['Period', SHOW_ERROR]);
    var account = 'AccountingRegister.' + X._.esc(text(props, 'Name')) + '.StandardAttribute.Account';
    for (var i = 1; i <= +count[1]; i++) {
        set.push(['ExtDimension' + i, { 'xr:LinkByType': '<xr:LinkByType><xr:DataPath>' + account + '</xr:DataPath><xr:LinkItem>' + i +
            '</xr:LinkItem></xr:LinkByType>' }], 'ExtDimensionType' + i);
    }
    return set;
}
/* a link by type without a path is none, one without an item has the first */
function completedLinkByType(el) {
    if (el.tag !== 'LinkByType' || !el.kids.length || kid(el, 'DataPath') && kid(el, 'LinkItem')) return el;
    return Object.assign({}, el, { text: '', kids: kid(el, 'DataPath') ? el.kids.concat(B.parseXml('<xr:LinkItem>0</xr:LinkItem>')) : [] });
}
/* the standard attributes of a standard tabular section, by the section's name */
var STANDARD_SECTION_SETS = {
    ExtDimensionTypes: ['TurnoversOnly', 'Predefined', ['ExtDimensionType', SHOW_ERROR], 'LineNumber'],
    LeadingCalculationTypes: ['Predefined', ['CalculationType', SHOW_ERROR], 'LineNumber'],
    DisplacingCalculationTypes: ['Predefined', ['CalculationType', SHOW_ERROR], 'LineNumber'],
    BaseCalculationTypes: ['Predefined', ['CalculationType', SHOW_ERROR], 'LineNumber']
};
function completeStandardAttributes(kind, el, props, ctx, sectionSet) {
    var set = sectionSet || STANDARD_ATTRIBUTE_SETS[kind];
    var given = el.kids.filter(function (item) { return item.tag === 'StandardAttribute'; });
    if (given.length !== el.kids.length) return false;
    if (kind === 'AccountingRegister') {
        if (!given.length) return false;
        set = accountingStandardAttributes(ctx, props);
        if (!set) return false;
    }
    if (!set) return null;
    if (kind === 'AccumulationRegister') {
        if (!given.length) return false;
        var registerType = text(props, 'RegisterType') || 'Balance';
        if (registerType === 'Turnovers') set = set.slice(1);
        else if (registerType !== 'Balance') return false;
    }
    /* the exchange date of a node came with the mode of 8.3.22 */
    if (kind === 'ExchangePlan' && ctx.configCompatibility > 0 && ctx.configCompatibility < 80322 &&
        !given.some(function (item) { return item.attrs.name === 'ExchangeDate'; })) set = set.slice(1);
    var rows = set.map(function (entry) { return typeof entry === 'string' ? [entry, null] : entry; });
    var names = rows.map(function (row) { return row[0]; });
    /* an additional dimension beyond the chart's count has no platform evidence: the list stays as written, as before */
    if (given.some(function (item) { return names.indexOf(item.attrs.name) < 0; })) return kind === 'AccountingRegister' ? null : false;
    var out = [];
    for (var i = 0; i < rows.length; i++) {
        var name = rows[i][0], overrides = rows[i][1] || {};
        var item = given.find(function (g) { return g.attrs.name === name; });
        var lines = E._.defaultStandardAttribute(name).split('\n').slice(1, -1).map(function (line) {
            var tag = /^<(xr:\w+)/.exec(line)[1];
            return overrides[tag] || line;
        });
        if (item) {
            var tags = lines.map(function (line) { return /^<(xr:\w+)/.exec(line)[1]; });
            if (item.kids.some(function (property) { return tags.indexOf(property.name) < 0; })) return false;
            lines = lines.map(function (line, j) {
                var property = item.kids.find(function (p) { return p.name === tags[j]; });
                return property ? B._.xmlOf(completedLinkByType(property), 0) : line;
            });
        }
        out.push('<xr:StandardAttribute name="' + X._.esc(name) + '">' + lines.join('') + '</xr:StandardAttribute>');
    }
    var completed = B.parseXml('<' + el.name + '>' + out.join('') + '</' + el.name + '>');
    return B._.xmlOf(completed, 0) === B._.xmlOf(el, 0) ? null : completed;
}
/* Apply native XML import defaults to authored table-row attribute blocks.
 * A verified binary export can carry the omission all the way through. */
function tabularStandardAttributes(el, ctx) {
    return completeStandardAttributes(null, el, null, ctx, ['LineNumber']) || el;
}
function standardAttributeReductionDefaults(el) {
    var needsDefault = function (item) { return item.tag === 'StandardAttribute' && !kid(item, 'TypeReductionMode'); };
    if (!el.kids.some(needsDefault)) return el;
    var out = B.parseXml(B._.xmlOf(el, 0)), order = R().bag.tagOrder, position = order.indexOf('xr:TypeReductionMode');
    out.kids.filter(needsDefault).forEach(function (item) {
        var index = item.kids.findIndex(function (property) { return order.indexOf(property.name) > position; });
        var value = item.attrs.name === 'Owner' ? 'Deny' : 'TransformValues';
        item.kids.splice(index < 0 ? item.kids.length : index, 0,
            B.parseXml('<xr:TypeReductionMode>' + value + '</xr:TypeReductionMode>'));
    });
    return out;
}
function standardAttributeValue(el, conv, ctx, notes, where) {
    if (el.tag === 'Comment' || el.tag === 'Mask') return [S('S'), S(recText(el.text))];
    if (/^(MultiLine|ExtendedEdit|PasswordMode|MarkNegatives)$/.test(el.tag) && /^(true|false)$/.test(text(el))) {
        return [S('B'), text(el) === 'true' ? '1' : '0'];
    }
    if (el.tag === 'ChoiceForm' && ctx.ids[text(el)]) return [S('#'), MD_REF, ['1', ctx.ids[text(el)]]];
    if (conv === 'value') return typedValue(el, ctx);
    var wrapper = STD_ATTRIBUTE_TYPES[conv];
    if (!wrapper) return;
    var inner = INV[conv.slice(0, -2)](el, ctx, notes, where);
    if (inner !== undefined) return [S('#'), wrapper, inner];
}

var CHARACTERISTIC_SLOTS = { 'ChartOfCharacteristicTypes 34/59>0/2': '.1.50.1', 'ChartOfCalculationTypes 35/63>0/2': '.1.54.1',
    'ChartOfAccounts 32/57>0/2': '.1.48.1',
    'Catalog 57/61>0/2': '.1.52.1', 'Document 40/53>0/2': '.1.45.1', 'BusinessProcess 30/49': '.1.41.1', 'Task 33/52': '.1.44.1',
    'Table 11/52>0/2': '.1.32.1', 'Cube 0/27>0/2': '.1.24.1' };
function writeCharacteristics(ctx, rec, el, notes, where) {
    var path = CHARACTERISTIC_SLOTS[rec.kind + ' ' + rec.sig], rows = kids(el, 'Characteristic');
    if (!path || !Array.isArray(getAt(rec.root, path))) {
        if (rows.length) notes.push(where + ': нет ячейки Characteristics для ' + rec.sig);
        return;
    }
    var codes = (R().bag || {}).codes || {};
    /* from="": no source object, the null id; its fields come as raw ids or codes (acs, ibcmd 8.5.4) */
    function source(name) { return name === '' ? NIL : ctx.ids[name] || (UUID.test(name) ? name : null); }
    function field(el, tag, owner) {
        var name = text(el, tag);
        if (/^(?:-\d+|0)$/.test(name)) return ['1', [name], '0'];
        var raw = /^0:([0-9a-f-]{36})$/.exec(name), id = source(name);
        if (raw && UUID.test(raw[1])) id = raw[1];
        if (id) return ['1', ['0', id], '0'];
        var prefix = owner + '.StandardAttribute.';
        if (!name.startsWith(prefix)) return null;
        var kind = owner.split('.').filter(function (_, i) { return i % 2 === 0; }).join('/');
        var property = name.slice(prefix.length), map = codes[kind] || {};
        if (property === 'Ref' && /^(Catalog|Document|BusinessProcess|Task|ChartOfCharacteristicTypes|ChartOfCalculationTypes)\/TabularSection$/.test(kind)) {
            map = codes[kind.split('/')[0]] || {};
        }
        var key = Object.keys(map).find(function (code) { return map[code] === property; });
        return key ? ['1', X.parse(key), '0'] : null;
    }
    var result = [String(rows.length)];
    for (var i = 0; i < rows.length; i++) {
        var types = kid(rows[i], 'CharacteristicTypes'), values = kid(rows[i], 'CharacteristicValues');
        var typesName = types && types.attrs.from, valuesName = values && values.attrs.from;
        var typesId = typesName != null && source(typesName), valuesId = valuesName != null && source(valuesName);
        if (!typesId || !valuesId) { notes.push(where + ': не распознан источник Characteristics'); return; }
        var record = ['4', ['1', typesId], ['1', valuesId],
            field(values, 'ObjectField', valuesName), field(values, 'TypeField', valuesName), field(values, 'ValueField', valuesName),
            field(types, 'TypesFilterField', typesName), typedValue(kid(types, 'TypesFilterValue'), ctx),
            field(types, 'KeyField', typesName), field(types, 'DataPathField', typesName), field(types, 'MultipleValuesUseField', typesName),
            field(values, 'MultipleValuesKeyField', valuesName), field(values, 'MultipleValuesOrderField', valuesName)];
        if (record.some(function (value) { return value == null; })) { notes.push(where + ': не распознано поле Characteristics'); return; }
        result.push([S('#'), 'fe839d42-d094-40ba-b903-75bccc21ba30', record]);
    }
    setAt(rec.root, path, result);
}

function indexServiceTypes(document, types) {
    var scopes = [];
    (function visit(node) {
        /* a service's operation or parameter without its type is a string */
        var untyped = { Operation: 'XDTOReturningValueType', Parameter: 'XDTOValueType' }[node.tag], said = untyped && kid(node, 'Properties');
        if (said && !kid(said, untyped)) {
            var type = B.parseXml('<' + untyped + '>xs:string</' + untyped + '>');
            types.set(type, ['0', S('http://www.w3.org/2001/XMLSchema'), S('string')]);
            said.kids.push(type);
        }
        scopes.push(node.attrs);
        if (node.tag === 'XDTOReturningValueType' || node.tag === 'XDTOValueType') {
            var value = text(node), name = /^(?:([^:\s]+):)?([^:\s]+)$/.exec(value);
            if (!value) types.set(node, ['0', S(''), S('')]);
            else if (name) {
                var declaration = name[1] ? 'xmlns:' + name[1] : 'xmlns';
                var scope = scopes.findLast(function (attrs) { return Object.hasOwn(attrs, declaration); });
                if (scope || !name[1]) types.set(node, ['0', S(scope ? scope[declaration] : ''), S(name[2])]);
            }
        }
        node.kids.forEach(visit);
        scopes.pop();
    })(document);
}

function writeServicePackages(ctx, rec, prop, notes, where) {
    var body = rec.root[1], packages = [], namespaces = [];
    if (!Array.isArray(body) || !Array.isArray(body[3]) || !Array.isArray(body[5])) {
        notes.push(where + ': нет ячеек XDTOPackages');
        return;
    }
    for (var item of kids(prop, 'Item')) {
        var value = kid(item, 'Value'), name = value && text(value);
        if (value && value.attrs['xsi:type'] === 'xs:string') namespaces.push(S(name));
        else if (value && value.attrs['xsi:type'] === 'xr:MDObjectRef' &&
            name.indexOf('XDTOPackage.') === 0 && ctx.ids[name]) {
            packages.push([S('#'), MD_REF, ['1', ctx.ids[name]]]);
        } else {
            notes.push(where + ': не разрешён элемент XDTOPackages ' + (name || ''));
        }
    }
    body[3] = ['0', String(packages.length)].concat(packages);
    body[5] = [String(namespaces.length)].concat(namespaces);
}

/* the properties of an element into its record; the record's cells are checked back by the export's converters */
function standardAttributeSlot(rec, rule) {
    if (!rule || rule.conv !== 'stdattrs' || !/\.1$/.test(rule.path)) return;
    var path = rule.path.slice(0, -2), current = getAt(rec.root, path);
    if (Array.isArray(current) && (current.length === 1 && current[0] === '0' || current.length === 2 && current[0] === '1')) return path;
}

var STANDARD_TABULAR_TITLES = { ExtDimensionTypes: 'Виды субконто', LeadingCalculationTypes: 'Ведущие виды расчета',
    DisplacingCalculationTypes: 'Вытесняющие виды расчета', BaseCalculationTypes: 'Базовые виды расчета' };
/* every part the source says of the standard sections is what the record says; the parts it leaves out are completed */
function saidTabularSections(said, back) {
    var doc = back && B.parseXml(back), whole = function (el) { return canonicalMetadataXml(B._.xmlOf(el, 0), el.tag); };
    return !!doc && kids(said, 'StandardTabularSection').length === said.kids.length && said.kids.every(function (section) {
        var own = doc.kids.find(function (k) { return k.attrs.name === section.attrs.name; });
        return own && section.kids.every(function (part) {
            var shown = kid(own, part.tag);
            if (!shown) return false;
            if (part.tag !== 'StandardAttributes') { var a = whole(part); return a !== null && a === whole(shown); }
            return part.kids.every(function (item) {
                var row = shown.kids.find(function (k) { return k.attrs.name === item.attrs.name; });
                return row && item.kids.every(function (p) { var q = kid(row, p.tag), a = whole(completedLinkByType(p)); return q && a !== null && a === whole(q); });
            });
        });
    });
}
function writeStandardTabularSections(ctx, rec, sections, notes, where) {
    var table = E._.standardTabularRows(rec);
    if (!table) return;
    var names = E._.STANDARD_TABULAR[rec.kind], attributes = { kind: E._.standardTabularAttributeKind(rec.kind) };
    var supplied = kids(sections, 'StandardTabularSection');
    for (var i = 2; i < table.length; i += 2) {
        var row = table[i + 1], section = supplied.find(function (item) { return item.attrs.name === names[table[i]]; });
        if (!Array.isArray(row) || row[0] !== '3' || row.length < 6 || row.length > 7) continue;
        /* what the source does not say is the platform's, not the template's */
        var title = STANDARD_TABULAR_TITLES[names[table[i]]];
        if (title && !(section && kid(section, 'Synonym'))) row[1] = ['1', S(''), S(title)];
        if (title && !(section && kid(section, 'Comment'))) row[2] = S('');
        if (title && !(section && kid(section, 'FillChecking'))) row[3] = '0';
        if (title && !(section && kid(section, 'ToolTip')) && row.length === 7) row[6] = ['0'];
        if (!section) section = { attrs: {}, kids: [] };
        var synonym = kid(section, 'Synonym'), comment = kid(section, 'Comment'), tooltip = kid(section, 'ToolTip');
        if (synonym) row[1] = INV.loc(synonym);
        if (comment) row[2] = S(recText(comment.text));
        var check = text(section, 'FillChecking');
        if (check === 'DontCheck' || check === 'ShowError') row[3] = check === 'ShowError' ? '1' : '0';
        if (tooltip && (row.length === 7 || kids(tooltip, 'item').length)) row[6] = INV.loc(tooltip);
        var attrs = kid(section, 'StandardAttributes') || !ctx.retainIndexedVersions && B.parseXml('<xr:StandardAttributes/>');
        if (!attrs) continue;
        if (!ctx.retainIndexedVersions) attrs = completeStandardAttributes(null, attrs, null, ctx, STANDARD_SECTION_SETS[names[table[i]]]) || attrs;
        var want = propLines('<Properties>\n' + B._.xmlOf(attrs, 1) + '\n</Properties>')[attrs.name];
        if (same(E._.CONV.stdattrs(attrs.name, row[5], ctx.exportCtx, attributes), want, attrs.name)) continue;
        var value = standardAttributes(attrs, want, ctx, attributes, notes, where);
        if (value) row[5] = value;
    }
}

/* A supplied main attribute uses the type cached in the extension. Posting
 * is absent from an adopted document's XML, but its form commands constrain
 * that cache. Keep these constraints separate from active metadata properties. */
function formDocumentPosting(ctx, notes) {
    var modes = Object.create(null);
    Object.keys(ctx.files).filter(function (file) { return /\/Ext\/Form\.xml$/.test(file); }).forEach(function (file) {
        var root = B.parseXml(asString(ctx.files[file]));
        [root].concat(kids(root, 'BaseForm')).forEach(function (part) {
            var main = kids(kid(part, 'Attributes'), 'Attribute').filter(function (a) { return text(a, 'MainAttribute') === 'true'; });
            if (main.length !== 1) return;
            var types = kids(kid(main[0], 'Type'), 'Type');
            var match = types.length === 1 && /^cfg:DocumentObject\.(.+)$/.exec(text(types[0]));
            if (!match) return;
            var name = match[1];
            function requireMode(command) {
                var mode = /^(Post|PostAndClose|UndoPosting)$/.test(command) ? 'Allow' : command === 'WriteAndClose' ? 'Deny' : null;
                if (!mode) return;
                if (modes[name] && modes[name] !== mode) {
                    if (modes[name] !== 'conflict') notes.push('Document.' + name + ': противоречивые требования команд форм к cached Posting');
                    modes[name] = 'conflict';
                } else modes[name] = mode;
            }
            kids(kid(part, 'CommandSet'), 'ExcludedCommand').forEach(function (c) { requireMode(text(c)); });
            function visit(node) {
                if (node.tag === 'BaseForm') return;
                if (node.tag === 'CommandName') {
                    var command = /^Form\.StandardCommand\.(.+)$/.exec(text(node));
                    if (command) requireMode(command[1]);
                }
                node.kids.forEach(visit);
            }
            part.kids.forEach(visit);
        });
    });
    return modes;
}

/* A supplied catalog object has a local type cache. A Parent or IsFolder
 * binding proves it is hierarchical even when Hierarchical is not checked
 * by the extension. This must not activate the metadata property. */
function formCatalogHierarchy(ctx) {
    var hierarchical = Object.create(null);
    Object.keys(ctx.files).filter(function (file) { return /\/Ext\/Form\.xml$/.test(file); }).forEach(function (file) {
        var root = B.parseXml(asString(ctx.files[file]));
        [root].concat(kids(root, 'BaseForm')).forEach(function (part) {
            var main = kids(kid(part, 'Attributes'), 'Attribute').filter(function (a) { return text(a, 'MainAttribute') === 'true'; });
            if (main.length !== 1) return;
            var types = kids(kid(main[0], 'Type'), 'Type');
            var match = types.length === 1 && /^cfg:CatalogObject\.(.+)$/.exec(text(types[0]));
            if (!match) return;
            var prefix = main[0].attrs.name + '.';
            function visit(node) {
                if (node.tag === 'BaseForm') return;
                if (node.tag === 'DataPath' && text(node).startsWith(prefix) && /^(Parent(?:\.|$)|IsFolder$)/.test(text(node).slice(prefix.length))) {
                    hierarchical[match[1]] = true;
                }
                node.kids.forEach(visit);
            }
            part.kids.forEach(visit);
        });
    });
    return hierarchical;
}

// Defaults confirmed by the platform with these properties omitted from XML.
var CF_DEFAULT_STRING_TYPE = '<v8:Type>xs:string</v8:Type><v8:StringQualifiers><v8:Length>10</v8:Length><v8:AllowedLength>Variable</v8:AllowedLength></v8:StringQualifiers>';
var CF_DEFAULT_NUMBER_TYPE = '<v8:Type>xs:decimal</v8:Type><v8:NumberQualifiers><v8:Digits>10</v8:Digits><v8:FractionDigits>0</v8:FractionDigits><v8:AllowedSign>Any</v8:AllowedSign></v8:NumberQualifiers>';
var CF_OBJECT_DEFAULTS = {
    Configuration: {
        UpdateCatalogAddress: '', UseManagedFormInOrdinaryApplication: 'false', UseOrdinaryFormInManagedApplication: 'false',
        AllowedIncomingShareRequestTypes: '', ModalityUseMode: 'DontUse', SynchronousPlatformExtensionAndAddInCallUseMode: 'DontUse',
        InterfaceCompatibilityMode: 'Taxi'
    },
    Language: { LanguageCode: 'ru1' },
    Catalog: { Hierarchical: 'false', CodeLength: '9', DescriptionLength: '25', DefaultPresentation: 'AsDescription' },
    Document: { UseStandardCommands: 'true', RegisterRecordsDeletion: 'AutoDeleteOnUnpost' },
    DataProcessor: { DefaultForm: '', AuxiliaryForm: '' },
    Report: { DefaultForm: '' },
    Subsystem: { IncludeHelpInContents: 'true', IncludeInCommandInterface: 'true' },
    CommonModule: { Global: 'false', Server: 'false', ClientManagedApplication: 'false', ClientOrdinaryApplication: 'true', ExternalConnection: 'false' },
    CommandGroup: { Representation: 'Auto', Category: 'NavigationPanel' },
    CommonTemplate: { TemplateType: 'SpreadsheetDocument' },
    CommonForm: {
        UsePurposes: ['PlatformApplication', 'MobilePlatformApplication'].map(function (purpose) {
            return '<v8:Value xsi:type="app:ApplicationUsePurpose">' + purpose + '</v8:Value>';
        }).join(''),
        UseStandardCommands: 'true'
    },
    ScheduledJob: {
        Description: '', Key: '', Use: 'true', Predefined: 'false',
        RestartCountOnFailure: '3', RestartIntervalOnFailure: '10'
    },
    DefinedType: { Type: CF_DEFAULT_STRING_TYPE },
    'Catalog/Attribute': { Type: CF_DEFAULT_STRING_TYPE, FillChecking: 'DontCheck' },
    'Catalog/Command': { CommandParameterType: '' },
    'Document/Attribute': { Type: CF_DEFAULT_STRING_TYPE },
    'DataProcessor/Attribute': { Type: CF_DEFAULT_STRING_TYPE },
    CommonAttribute: { PasswordMode: 'false' },
    Constant: { Type: CF_DEFAULT_STRING_TYPE },
    SessionParameter: { Type: CF_DEFAULT_STRING_TYPE },
    FilterCriterion: { Type: '', UseStandardCommands: 'true', Content: '' },
    ExchangePlan: { CodeLength: '9', CodeAllowedLength: 'Variable', DescriptionLength: '25', DataLockControlMode: 'Managed' },
    StyleItem: { Type: 'Color' },
    ChartOfCharacteristicTypes: {
        UseStandardCommands: 'true', Hierarchical: 'false', CodeLength: '9', DescriptionLength: '25',
        FullTextSearch: 'Use', Type: CF_DEFAULT_STRING_TYPE
    },
    ChartOfCalculationTypes: {
        CodeLength: '9', DescriptionLength: '40', CodeAllowedLength: 'Variable',
        DependenceOnCalculationTypes: 'DontUse', ActionPeriodUse: 'false',
        IncludeHelpInContents: 'false', DataLockControlMode: 'Managed'
    },
    AccountingRegister: { ListPresentation: '', ExtendedListPresentation: '' },
    AccumulationRegister: { EnableTotalsSplitting: 'false' },
    'AccumulationRegister/Dimension': {
        Type: CF_DEFAULT_STRING_TYPE, FillChecking: 'DontCheck', DenyIncompleteValues: 'false', UseInTotals: 'true'
    },
    InformationRegister: {
        DefaultRecordForm: '', DefaultListForm: '', InformationRegisterPeriodicity: 'Nonperiodical',
        WriteMode: 'Independent', MainFilterOnPeriod: 'true'
    },
    'InformationRegister/Attribute': { Type: CF_DEFAULT_STRING_TYPE },
    'InformationRegister/Dimension': { Type: CF_DEFAULT_STRING_TYPE },
    'InformationRegister/Resource': { Type: CF_DEFAULT_STRING_TYPE, MultiLine: 'false' },
    BusinessProcess: {
        UseStandardCommands: 'true', ChoiceHistoryOnInput: 'Auto', NumberLength: '9', NumberAllowedLength: 'Variable',
        DataLockControlMode: 'Managed', ListPresentation: ''
    },
    HTTPService: { ReuseSessions: 'AutoUse', SessionMaxAge: '20' },
    'HTTPService/URLTemplate': { Template: '/*' },
    'HTTPService/Method': { HTTPMethod: 'GET' },
    WebService: { DescriptorFileName: 'ws1.1cws', ReuseSessions: 'AutoUse', SessionMaxAge: '20', XDTOPackages: '' },
    XDTOPackage: { Namespace: 'http://www.sample-package.org' },
    Task: {
        UseStandardCommands: 'true', NumberLength: '9', NumberAllowedLength: 'Variable', DescriptionLength: '25',
        IncludeHelpInContents: 'false', ListPresentation: ''
    },
    ChartOfAccounts: {
        IncludeHelpInContents: 'false', ExtDimensionTypes: '', MaxExtDimensionCount: '0', CodeMask: '',
        CodeLength: '9', DescriptionLength: '25', CheckUnique: 'true', SearchStringModeOnInputByString: 'Begin',
        AutoOrderByCode: 'false', OrderLength: '0', DataLockControlMode: 'Managed', FullTextSearch: 'Use',
        ObjectPresentation: '', ListPresentation: '', ExtendedListPresentation: '',
        UseStandardCommands: 'true', ChoiceHistoryOnInput: 'Auto', Explanation: ''
    }
};
/* What the platform says of a property its source leaves out, every kind (tools/v8-omission-oracle.mjs --stage=minimal): the value of
 * most kinds, then the kinds that have another one. Without it the property keeps the value of the record the template was taken from. */
var CF_EMPTY_BY_DEFAULT = new Set(('AccountingFlag Addressing AddressingDimension AuxiliaryChoiceForm AuxiliaryFolderChoiceForm AuxiliaryFolderForm AuxiliaryForm ' +
    'AuxiliaryListForm AuxiliaryLoadForm AuxiliaryObjectForm AuxiliaryRecordForm AuxiliarySaveForm AuxiliarySettingsForm BaseCalculationTypes BasedOn ' +
    'CharacteristicExtValues ChartOfAccounts ChoiceForm ChoiceParameterLinks ChoiceParameters CodeMask CommandParameterType ConditionalSeparation Content CurrentPerformer ' +
    'DataLockFields DataSeparationUse DataSeparationValue DataVersionField DefaultChoiceForm DefaultFolderChoiceForm DefaultFolderForm DefaultForm DefaultListForm ' +
    'DefaultLoadForm DefaultObjectForm DefaultRecordForm DefaultSaveForm DefaultSettingsForm DefaultVariantForm Description DocumentMap EditFormat Explanation ' +
    'ExtDimensionAccountingFlag ExtDimensionTypes ExtendedListPresentation ExtendedObjectPresentation ExtendedPresentation ExtendedRecordPresentation ' +
    'ExternalIntegrationServiceAddress ExternalIntegrationServiceChannelName Format HierarchyNameInDataSource Key LinkByType ListPresentation LocationURL ' +
    'MainAddressingAttribute MainDataCompositionSchema Mask Numerator ObjectPresentation Owners ParentField Password Picture PresentationField ' +
    'ReceiveMessageProcessing RecordPresentation RegisterRecords RegisterRecordsMap Schedule ScheduleDate ScheduleLink ScheduleValue ServerURL SettingsStorage Shortcut ' +
    'ToolTip User VariantsStorage XDTOPackages').split(' '));
var CF_PROPERTY_DEFAULTS = {
    ActionPeriod: 'false', ActionPeriodUse: 'false', AllowNull: ['false', { true: 'DimensionTable/Field' }], AuthenticationSeparation: 'DontUse', AutoConnect: 'false',
    AutoOrderByCode: 'false', AutoUse: 'DontUse', Autonumbering: 'true', AvailabilityForAppearance: 'false', AvailabilityForChoice: 'false', Balance: 'true',
    BaseDimension: 'false', BasePeriod: 'false', Category: 'NavigationPanel', CheckUnique: 'true', ChoiceDataGetModeOnInputByString: 'Directly',
    ChoiceFoldersAndItems: 'Items', ChoiceHistoryOnInput: 'Auto', ChoiceMode: 'BothWays', ClientManagedApplication: 'false', ClientOrdinaryApplication: 'true',
    CodeAllowedLength: 'Variable', CodeLength: '9', CodeSeries: ['WholeCatalog', { WholeChartOfAccounts: 'ChartOfAccounts', WholeCharacteristicKind: 'ChartOfCharacteristicTypes' }],
    CodeType: 'String', ConfigurationExtensionsSeparation: 'DontUse', Correspondence: 'false',
    CreateOnInput: ['Auto', { DontUse: 'BusinessProcess ChartOfAccounts ChartOfCalculationTypes ChartOfCharacteristicTypes ExchangePlan Task', Use: 'Catalog Document' }],
    CreateTaskInPrivilegedMode: 'true',
    DataHistory: ['Use', { DontUse: 'BusinessProcess Catalog ChartOfAccounts ChartOfCalculationTypes ChartOfCharacteristicTypes Constant Document ExchangePlan InformationRegister Task' }],
    DataLockControlMode: ['Managed', { Automatic: 'Table ExternalDataSource ExternalDataSource/Table' }], DataSeparation: 'DontUse',
    DefaultPresentation: ['AsDescription', { AsCode: 'ChartOfAccounts' }], DenyIncompleteValues: 'false', DependenceOnCalculationTypes: 'DontUse',
    DescriptionLength: ['25', { 40: 'ChartOfCalculationTypes' }], DescriptorFileName: 'ws1.1cws', DistributedInfoBase: 'false', EditType: 'InDialog',
    EnableTotalsSliceFirst: 'false', EnableTotalsSliceLast: 'false', EnableTotalsSplitting: 'false', ExecuteAfterWriteDataHistoryVersionProcessing: 'false',
    ExtendedEdit: 'false', ExternalConnection: 'false', FillChecking: 'DontCheck', FillFromFillingValue: 'false', FoldersOnTop: 'true',
    FullTextSearch: ['Use', { DontUse: 'AccountingRegister AccumulationRegister CalculationRegister InformationRegister' }], FullTextSearchOnInputByString: 'DontUse',
    Global: 'false', HTTPMethod: 'GET', Hierarchical: 'false', HierarchyType: 'HierarchyFoldersAndItems', IncludeConfigurationExtensions: 'false',
    IncludeHelpInContents: ['false', { true: 'Subsystem' }], IncludeInCommandInterface: 'true', Indexing: 'DontIndex', LevelCount: '2', LevelNumber: '0',
    LimitLevelCount: 'false', MainFilter: 'true', MarkNegatives: 'false', Master: 'false', MaxExtDimensionCount: '0', MessageDirection: 'Send', ModifiesData: 'false',
    MoveBoundaryOnPosting: 'Move', MultiLine: 'false', Nillable: 'false', NumberAllowedLength: 'Variable', NumberLength: '9', NumberPeriodicity: 'Nonperiodical',
    NumberType: 'String', OnMainServerUnavalableBehavior: 'Auto', OrderLength: '0', ParameterUseMode: 'Single', PasswordMode: 'false', PeriodAdjustmentLength: '0',
    PostInPrivilegedMode: 'true', Posting: 'Allow', Predefined: ['false', { true: 'Bot' }], PredefinedDataUpdate: 'Auto', Privileged: 'false', PrivilegedGetMode: 'true',
    QuickChoice: ['Auto', { false: 'Catalog ChartOfAccounts ChartOfCalculationTypes ChartOfCharacteristicTypes ExchangePlan DimensionTable Table', true: 'Enum' }],
    ReadOnly: 'false', RealTimePosting: 'Allow', RegisterRecordsDeletion: 'AutoDeleteOnUnpost', RegisterRecordsWritingOnPost: 'WriteSelected', RegisterType: 'Balance',
    Representation: 'Auto', RestartCountOnFailure: '3', RestartIntervalOnFailure: '10', ReturnValue: 'true', ReturnValuesReuse: 'DontUse', ReuseSessions: 'AutoUse',
    SearchStringModeOnInputByString: 'Begin', SeparatedDataUse: 'Independently', SequenceFilling: 'AutoFill', Server: 'false', ServerCall: 'false', SessionMaxAge: '20',
    SubordinationUse: 'ToItems', TaskNumberAutoPrefix: 'DontUse', Template: '/*', Timeout: '30', Transactioned: ['true', { false: 'WebService/Operation' }],
    TransactionsIsolationLevel: 'Auto', TransferDirection: 'In', TypeReductionMode: 'TransformValues', UnpostInPrivilegedMode: 'true',
    UpdateDataHistoryImmediatelyAfterWrite: 'false', Use: ['ForItem', { true: 'ScheduledJob' }], UseInTotals: 'true', UseOSAuthentication: 'false', UseOSProxy: 'false',
    UseOneCommand: 'false', UseStandardCommands: ['true', { false: 'Enum DimensionTable Cube' }], UsersSeparation: 'DontUse',
    Type: [CF_DEFAULT_STRING_TYPE, { [CF_DEFAULT_NUMBER_TYPE]: 'AccountingRegister/Resource AccumulationRegister/Resource CalculationRegister/Resource',
        '<v8:Type>xs:boolean</v8:Type>': 'ChartOfAccounts/AccountingFlag ChartOfAccounts/ExtDimensionAccountingFlag', '': 'FilterCriterion' }]
};
/* XML of the default of a property, or undefined: a property without one is not completed */
function cfPropertyDefault(ctx, kind, tag, inSection) {
    if (/^(MinValue|MaxValue|UnfilledParentValue)$/.test(tag)) return '<' + tag + ' xsi:nil="true"/>';
    var value = (CF_OBJECT_DEFAULTS[kind] || {})[tag];
    /* an extension's own attribute keeps no history unless it is said to, but for these kinds */
    if (ctx.ext && tag === 'DataHistory' && (inSection || !/^(?:(?:BusinessProcess|ChartOfAccounts|ChartOfCharacteristicTypes|Task)\/|CommonAttribute$)/.test(kind))) value = 'DontUse';
    if (value === undefined && tag === 'UsePurposes' && /(^|\/)Form$/.test(kind)) value = CF_OBJECT_DEFAULTS.CommonForm.UsePurposes;
    if (value === undefined && CF_EMPTY_BY_DEFAULT.has(tag)) value = '';
    if (value === undefined && Object.hasOwn(CF_PROPERTY_DEFAULTS, tag)) {
        var rule = CF_PROPERTY_DEFAULTS[tag];
        value = typeof rule === 'string' ? rule
            : Object.keys(rule[1]).find(function (v) { return rule[1][v].split(' ').indexOf(kind) >= 0; }) ?? rule[0];
    }
    return value === undefined ? undefined : value === '' ? '<' + tag + '/>' : '<' + tag + '>' + value + '</' + tag + '>';
}
var CF_DEFAULT_INPUT_FIELDS = {
    Catalog: ['Description', 'Code'], Document: ['Number'], ExchangePlan: ['Description', 'Code'],
    ChartOfCharacteristicTypes: ['Description', 'Code'],
    ChartOfCalculationTypes: ['Description', 'Code'],
    BusinessProcess: ['Number'], Task: ['Description', 'Number'], ChartOfAccounts: ['Description', 'Code']
};
var CF_STYLE_VALUE_DEFAULTS = E._.styleValueDefaults;
var CF_REQUIRED_OBJECT_PROPERTIES = {
    CommonCommand: ['Group'],
    ScheduledJob: ['MethodName'],
    EventSubscription: ['Source', 'Event', 'Handler'],
    FunctionalOption: ['Location'],
    HTTPService: ['RootURL'],
    'HTTPService/Method': ['Handler'],
    WebService: ['Namespace']
};
var CF_COMPATIBILITY_DEFAULT = {
    '83': 'Version8_3_27', '85': 'Version8_5_1', '854': 'Version8_5_4'
};
function cfObjectDefaults(ctx, kind, props, rules, shown, inSection) {
    var values = kind === 'Configuration' && ctx.ext
        ? { ConfigurationExtensionCompatibilityMode: CF_COMPATIBILITY_DEFAULT[ctx.profile] }
        : Object.assign({}, CF_OBJECT_DEFAULTS[kind]);
    if (kind === 'Configuration' && !ctx.ext) values.CompatibilityMode = CF_COMPATIBILITY_DEFAULT[ctx.profile];
    if (kind === 'Configuration' && !ctx.ext && rules.UsedMobileApplicationFunctionalities &&
        !kid(props, 'UsedMobileApplicationFunctionalities')) {
        values.UsedMobileApplicationFunctionalities = E._.mobileFunctions.map(function (entry) {
            var name = entry[0], enabled = name === 'Biometrics' || name === 'OSBackup';
            return '<app:functionality><app:functionality>' + name + '</app:functionality><app:use>' +
                enabled + '</app:use></app:functionality>';
        }).join('');
    }
    var fields = CF_DEFAULT_INPUT_FIELDS[kind];
    if (fields && !kid(props, 'InputByString')) {
        var prefix = kind + '.' + X._.esc(text(props, 'Name')) + '.StandardAttribute.';
        values.InputByString = fields.map(function (name) { return '<xr:Field>' + prefix + name + '</xr:Field>'; }).join('');
    }
    var defaults = Object.keys(values).filter(function (tag) { return rules[tag] && !kid(props, tag); }).map(function (tag) {
        var value = values[tag];
        return B.parseXml(value === '' ? '<' + tag + '/>' : '<' + tag + '>' + value + '</' + tag + '>');
    });
    /* the rest: what the record shows now came with its template */
    if (kind !== 'Configuration') Object.keys(rules).forEach(function (tag) {
        if (kid(props, tag) || Object.hasOwn(values, tag) || !rules[tag].path || rules[tag].path.charAt(0) !== '.' || shown(tag) === null) return;
        var xml = cfPropertyDefault(ctx, kind, tag, inSection);
        if (xml !== undefined) defaults.push(B.parseXml(xml));
    });
    if (rules.FillValue && !kid(props, 'FillValue') && (/^(Catalog\/Attribute|InformationRegister\/(?:Attribute|Dimension|Resource))$/.test(kind) || shown('FillValue') !== null)) {
        var description = kid(props, 'Type');
        var allowsString = !description || kids(description, 'Type').some(function (type) { return text(type) === 'xs:string'; });
        defaults.push(B.parseXml(allowsString ? '<FillValue xsi:type="xs:string"/>' : '<FillValue xsi:nil="true"/>'));
    }
    if (kind === 'StyleItem' && rules.Value && !kid(props, 'Value')) {
        var type = kid(props, 'Type') ? text(props, 'Type') : values.Type;
        if (Object.hasOwn(CF_STYLE_VALUE_DEFAULTS, type)) defaults.push(B.parseXml(CF_STYLE_VALUE_DEFAULTS[type]));
    }
    return defaults;
}

/* the values an adopted object's property shows when the XML names its state and no value (checked against the platform, every kind) */
var ADOPTED_DEFAULTS = {
    AccountingRegister: { Correspondence: 'false', PeriodAdjustmentLength: '0' },
    'AccountingRegister/Dimension': { Balance: 'true' },
    'AccountingRegister/Resource': { Balance: 'true', Type: CF_DEFAULT_NUMBER_TYPE },
    'AccumulationRegister/Resource': { Type: CF_DEFAULT_NUMBER_TYPE },
    CalculationRegister: { BasePeriod: 'false' },
    'CalculationRegister/Resource': { Type: CF_DEFAULT_NUMBER_TYPE },
    'ChartOfAccounts/AccountingFlag': { Type: '<v8:Type>xs:boolean</v8:Type>' },
    'ChartOfAccounts/ExtDimensionAccountingFlag': { Type: '<v8:Type>xs:boolean</v8:Type>' },
    CommonCommand: { Group: '' },
    DocumentNumerator: { NumberLength: '9' },
    'ExternalDataSource/Function': { ReturnValue: 'true' }
};
function adoptedStateDefaults(ctx, kind, props, rec, rules) {
    var stored = nbPairs(rec.nb).map(function (pair) { return pair[0]; }), out = [];
    Object.keys(rules).forEach(function (tag) {
        var presence = rules[tag].presence && rules[tag].presence.adopted, path = rules[tag].path;
        // The root's language is the first declared one.
        if (kind === 'Configuration' && tag === 'DefaultLanguage') return;
        if (kid(props, tag) || !presence || presence.path.indexOf('@ps:') !== 0 || stored.indexOf(presence.path.slice(4)) < 0 || !path || path.charAt(0) !== '.') return;
        var value = (ADOPTED_DEFAULTS[kind] || {})[tag];
        if (value === undefined && kind === 'Configuration' && tag === 'CompatibilityMode') value = CF_COMPATIBILITY_DEFAULT[ctx.profile];
        if (value === undefined) value = (CF_OBJECT_DEFAULTS[kind] || {})[tag];
        if (value === undefined && rules[tag].conv === 'type' && tag === 'Type') value = CF_DEFAULT_STRING_TYPE;
        if (value === undefined && ['loc', 'str', 'ref', 'mdrefs', 'type'].indexOf(rules[tag].conv) < 0) return;
        out.push(B.parseXml(value ? '<' + tag + '>' + value + '</' + tag + '>' : '<' + tag + '/>'));
    });
    return out;
}

function propertyLoss(ctx, notes, where, property, code, description) {
    var message = where + ': ' + description;
    if (ctx.requirePropertyRoundtrip) {
        throw Object.assign(new Error(message), { code: code, object: where, property: property });
    }
    notes.push(message);
}
function resetMobilePermissions(legacy, permissions) {
    // Both legacy permission lists enable only platform codes 28 and 29 by default.
    var defaultFlag = function (code) { return code === '28' || code === '29' ? '1' : '0'; };
    if (Array.isArray(legacy) && +legacy[0] === legacy.length - 1) {
        legacy.slice(1).forEach(function (row) {
            if (Array.isArray(row) && Array.isArray(row[0]) && Array.isArray(row[1]) &&
                isStr(row[1][0]) && row[1][0].s === 'B') row[1][1] = defaultFlag(row[0][2]);
        });
    }
    if (Array.isArray(permissions) && permissions[0] === '2' && +permissions[1] === permissions.length - 2) {
        permissions.slice(2).forEach(function (row) {
            if (!Array.isArray(row) || row.length < 3) return;
            row[1] = defaultFlag(row[0]);
            row[2] = '0';
            row.length = 3;
        });
    }
}
/* the purposes by the names of older exports, which the platform still reads */
var OLDER_PURPOSES = { PersonalComputer: 'PlatformApplication', MobileDevice: 'MobilePlatformApplication' };
function writeProps(ctx, kind, rec, el, src, notes, where) {
    var Rk = kindRules(ctx.fmt, kind, rec.sig, ctx);
    if (!Rk) { notes.push(where + ': нет правил формы записи ' + rec.sig); return; }
    if (kind === 'Configuration') Rk = E._.configurationRules(Rk, rec.sig, !ctx.ext);
    if (kind === 'Language') Rk = E._.languageRules(Rk);
    if (kind === 'Constant') Rk = E._.constantRules(Rk, rec.sig);
    if (kind === 'Report') Rk = E._.reportRules(ctx.fmt, Rk, rec.sig, ctx.profile);
    if (kind === 'DocumentJournal') Rk = E._.documentJournalRules(Rk, rec.sig);
    if (ctx.ext && /^(Configuration|Constant|Report|DocumentJournal)$/.test(kind)) Rk = E._.adoptedRules(kind, Rk, ctx.profile);
    var explicitProps = kid(el, 'Properties'), lines = propLines(src);
    if (kind === 'Configuration') {
        // The platform accepts both names on input and writes the canonical name.
        for (var [alias, canonical] of Object.entries(CONFIGURATION_PROPERTY_ALIASES)) {
            var aliases = kids(explicitProps, alias);
            if (!aliases.length) continue;
            var duplicate = aliases.length > 1 || kid(explicitProps, canonical);
            if (duplicate) propertyLoss(ctx, notes, where, alias, 'OWN_PACK_UNSUPPORTED_PROPERTY', 'повторное свойство ' + canonical);
            var properties = explicitProps.kids.filter(function (p) { return p.name !== alias; });
            if (!duplicate) {
                properties.push(Object.assign({}, aliases[0], { tag: canonical, name: canonical }));
                lines[canonical] = lines[alias]?.replace('<' + alias, '<' + canonical).replace('</' + alias + '>', '</' + canonical + '>');
            }
            explicitProps = Object.assign({}, explicitProps, { kids: properties });
        }
    }
    var props = explicitProps, ctxE = ctx.exportCtx;
    rec.kind = kind;
    // Descriptive values belong to this object. An omitted optional text is empty.
    if (kind === 'Configuration' || belongOf(ctx, el) === '0') {
        var optionalText = ['Synonym', 'Comment'];
        if (kind === 'Configuration') optionalText.push('NamePrefix', 'Version', 'Vendor', 'Copyright',
            'BriefInformation', 'DetailedInformation', 'VendorInformationAddress', 'ConfigurationInformationAddress');
        optionalText.forEach(function (tag) {
            if (kid(props, tag)) return;
            var rule = Rk.props[tag], value = rule?.path && rule.path.charAt(0) === '.' && getAt(rec.root, rule.path);
            if (rule?.conv === 'str' && isStr(value)) setAt(rec.root, rule.path, S(''));
            if (rule?.conv === 'loc' && Array.isArray(value)) setAt(rec.root, rule.path, ['0']);
        });
    }
    if (kind === 'Configuration') {
        Object.entries(Rk.props).forEach(function ([tag, rule]) {
            if (rule.omitCell !== undefined && !kid(props, tag)) setAt(rec.root, rule.path, rule.omitCell);
        });
        var language = Rk.props.DefaultLanguage, roles = Rk.props.DefaultRoles;
        if (!kid(props, 'DefaultLanguage') && language?.conv === 'ref') {
            // XML import stores the first declared extension language without adding a property state.
            setAt(rec.root, language.path, ctx.defaultExtensionLanguage || NIL);
        }
        if (!kid(props, 'DefaultRoles') && roles?.conv === 'mdrefs') setAt(rec.root, roles.path, ['0', '0']);
        var mobile = Rk.props.UsedMobileApplicationFunctionalities;
        if (!ctx.ext && mobile?.path === '.3.1.1.53' && !kid(props, 'UsedMobileApplicationFunctionalities')) {
            resetMobilePermissions(getAt(rec.root, '.3.1.1.40'), getAt(rec.root, '.3.1.1.51'));
        }
    }
    var belong = belongOf(ctx, el);
    if (kind === 'XDTOPackage' && belong === '1' && !kid(props, 'Namespace') && Rk.props.Namespace?.conv === 'str') {
        // The platform stores the default namespace even when the adopted property's state is absent.
        setAt(rec.root, Rk.props.Namespace.path, S(CF_OBJECT_DEFAULTS.XDTOPackage.Namespace));
    }
    if (kind === 'FunctionalOption' && belong === '1' && !kid(props, 'Location') && Rk.props.Location?.conv === 'ref') {
        setAt(rec.root, Rk.props.Location.path, NIL);
    }
    if (ctx.freshExtensionImport && belong === '1' && kind.endsWith('/Command') &&
        rec.sig.endsWith('>9/13') && Rk.props.Group?.path && !kid(props, 'Group')) {
        setAt(rec.root, Rk.props.Group.path, NIL);
    }
    if (belong === '0') {
        (CF_REQUIRED_OBJECT_PROPERTIES[kind] || []).forEach(function (tag) {
            var prop = kid(props, tag), rule = Rk.props[tag];
            if (!rule || prop && (text(prop) || rule.conv === 'type' && prop.kids.length)) return;
            propertyLoss(ctx, notes, where, tag, 'OWN_PACK_UNSUPPORTED_PROPERTY', 'не задано обязательное свойство ' + tag);
            // A permissive build must still clear the value inherited from the record template.
            var value = rule.conv === 'handler' ? handlerRecord(getAt(rec.root, rule.path), NIL, '')
                : rule.conv === 'type' ? [S('Pattern')] : rule.conv === 'map' || rule.conv === 'ref' ? NIL : S('');
            if (value !== undefined) setAt(rec.root, rule.path, value);
        });
    }
    if ((belong === '0' || kind === 'Configuration') && props) {
        if (kind === 'Document' && Rk.props.InputByString &&
            text(props, 'NumberLength') === '0' && !kid(props, 'InputByString')) {
            propertyLoss(ctx, notes, where, 'InputByString', 'OWN_PACK_UNSUPPORTED_PROPERTY',
                'при NumberLength=0 не задано свойство InputByString');
        }
        var defaults = cfObjectDefaults(ctx, kind, props, Rk.props, function (tag) {
            try { return E._.property(tag, Rk.props[tag], rec, ctxE) ?? null; } catch (e) { return null; }
        }, where.indexOf('.TabularSection.') >= 0);
        if (defaults.length) {
            props = Object.assign({}, props, { kids: props.kids.concat(defaults) });
            Object.assign(lines, propLines('<Properties>\n' + defaults.map(function (p) { return B._.xmlOf(p, 1); }).join('\n') + '\n</Properties>'));
        }
    }
    if (ctx.ext && belong === '1' && props) {
        var unset = adoptedStateDefaults(ctx, kind, props, rec, Rk.props);
        if (unset.length) {
            props = Object.assign({}, props, { kids: props.kids.concat(unset) });
            lines = Object.assign(propLines('<Properties>\n' + unset.map(function (p) { return B._.xmlOf(p, 1); }).join('\n') + '\n</Properties>'), lines);
        }
    }
    // A template can carry a custom row-number length. An omitted XML
    // property uses the platform default, independently of that template.
    if (/\/TabularSection$/.test(kind) && !kid(props, 'LineNumberLength')) {
        var lineNumber = Rk.props.LineNumberLength, rowCompatibility = ctx.rowNumberCompatibility;
        var defaultLength = rowCompatibility && rowCompatibility < 80327 ? '5' : '9';
        var defaultLineNumber = '<LineNumberLength>' + defaultLength + '</LineNumberLength>';
        if (lineNumber && lineNumber.conv === 'lit' && lineNumber.path && lineNumber.path.charAt(0) === '.') {
            if (setAt(rec.root, lineNumber.path, defaultLength)) { if (belong === '0') lines.LineNumberLength = defaultLineNumber; }
            else notes.push(where + ': нет ячейки default LineNumberLength');
        } else if (belong === '0' && lineNumber && lineNumber.conv === 'const' && lineNumber.value === defaultLineNumber) {
            lines.LineNumberLength = defaultLineNumber;
        }
    }
    /* Omitted standard attributes disable the block, including when the
     * skeleton carried default attributes of another object. */
    var attrsRule = Rk.props.StandardAttributes;
    if ((!ctx.ext || belongOf(ctx, el) === '0') && !kid(props, 'StandardAttributes')) {
        var absentAttributes = standardAttributeSlot(rec, attrsRule);
        if (absentAttributes) setAt(rec.root, absentAttributes, ['0']);
    }
    if (!ctx.ext && /^(DataProcessor|Report)\/Attribute$/.test(kind) && where.indexOf('.TabularSection.') >= 0 && !kid(props, 'FillValue')) {
        var fillRule = Rk.props.FillValue, valueTypes = kids(kid(props, 'Type'), 'Type');
        if (fillRule && /^(value|fill)$/.test(fillRule.conv) && valueTypes.length === 1 && text(valueTypes[0]) === 'xs:string') {
            if (!setAt(rec.root, fillRule.path, [S('S'), S('')])) notes.push(where + ': нет ячейки default FillValue');
        }
    }
    var sectionsPath = (E._.STANDARD_TABULAR_SLOT[kind] || {})[rec.sig];
    if (belongOf(ctx, el) === '0' && sectionsPath && !kid(props, 'StandardTabularSections')) {
        var sectionsSlot = getAt(rec.root, sectionsPath);
        if (Array.isArray(sectionsSlot) && (sectionsSlot.length === 1 && sectionsSlot[0] === '0' || sectionsSlot.length === 2 && sectionsSlot[0] === '1')) {
            setAt(rec.root, sectionsPath, ['0']);
        }
    }
    (props ? props.kids : []).forEach(function (p) {
        var tag = p.name, rule = Rk.props[tag], want = lines[tag];
        if (tag === 'UsePurposes' && p.kids.some(function (k) { return Object.hasOwn(OLDER_PURPOSES, text(k)); })) {
            p = Object.assign({}, p, { kids: p.kids.map(function (k) { return Object.assign({}, k, { text: OLDER_PURPOSES[text(k)] || k.text }); }) });
            want = propLines('<Properties>\n' + B._.xmlOf(p, 1) + '\n</Properties>')[tag];
        }
        if (tag === 'ObjectBelonging' || tag === 'ExtendedConfigurationObject' ||
            ctx.ext && ctx.profile === '854' && tag === 'ActionOnConfigurationObjectMissing') return;
        if (tag === E._.EXTENSION_CHANGE_ACTION && ctx.profile === '854' && belongOf(ctx, el) === '1' &&
            Object.hasOwn(E._.EXTENSION_CHANGE_RECORDS, kind)) {
            writeExtensionChangeAction(kind, rec, text(p), notes, where);
            return;
        }
        if (p.attrs['xsi:type'] === 'xr:ExtendedProperty') {
            var typed = E._.extendedTypeProperty(kind, tag) && rule?.conv === 'type';
            var explicitChecks = p.kids.filter(function (value) {
                return value.tag === 'CheckValue' || value.tag === 'AutoCheckValue' || value.tag === 'ManualCheckValue';
            });
            var newCheck = explicitChecks.find(function (value) { return value.tag !== 'CheckValue'; });
            var notifications = kids(p, 'NotifyValue');
            var multiState = (newCheck || notifications.length) && ctx.ext && belongOf(ctx, el) === '1' && typed &&
                kids(kid(el, 'InternalInfo'), 'PropertyState').some(function (state) {
                    return text(state, 'Property') === tag && text(state, 'State') === 'MultiState';
                });
            if (newCheck && !(multiState && ctx.profile === '854' && explicitChecks.length === 1 &&
                newCheck.attrs['xsi:type'] === 'v8:TypeDescription')) {
                var checkPath = tag + '.' + newCheck.tag;
                propertyLoss(ctx, notes, where, checkPath, 'OWN_PACK_UNSUPPORTED_PROPERTY', 'не собирается ' + checkPath);
            }
            if (notifications.length && !(multiState && notifications.length === 1 &&
                notifications[0].attrs['xsi:type'] === 'v8:TypeDescription')) {
                propertyLoss(ctx, notes, where, tag + '.NotifyValue', 'OWN_PACK_UNSUPPORTED_PROPERTY', 'не собирается ' + tag + '.NotifyValue');
            }
            if (typed) {
                /* the value checked is the record's own type */
                var checkEl = kid(p, 'CheckValue') || newCheck || notifications[0];
                if (checkEl) { setAt(rec.root, rule.path, B._.pattern(checkEl, ctx.ownTypes, function (m) { notes.push(where + ': ' + m); })); return; }
                var previousTypeOwner = ctx.originalExtensionRecord && ctx.originalExtensionRecord(rec.id);
                var previousType = previousTypeOwner && getAt(previousTypeOwner, rule.path);
                setAt(rec.root, rule.path, Array.isArray(previousType) && isStr(previousType[0]) &&
                    previousType[0].s === 'Pattern' ? previousType : [S('Pattern')]);
            }
            return;
        }
        if (!ctx.ext && (tag === 'FormType' || tag === 'Comment' || tag === 'IncludeHelpInContents') &&
            (kind === 'Form' || kind === 'CommonForm')) {
            var body = E._.formDescriptorBody(rec);
            if (body) {
                if (tag === 'FormType' && /^(Ordinary|Managed)$/.test(text(p))) {
                    body[3] = text(p) === 'Ordinary' ? '0' : '1';
                    return;
                }
                if (tag === 'Comment' && rec.nb[4] && typeof rec.nb[4].s === 'string') {
                    rec.nb[4] = S(recText(p.text));
                    return;
                }
                if (tag === 'IncludeHelpInContents' && /^[01]$/.test(body[2]) && /^(true|false)$/.test(text(p))) {
                    body[2] = text(p) === 'true' ? '1' : '0';
                    return;
                }
            }
        }
        if (kind === 'DocumentNumerator' && rec.sig === '3/7' && writeNumeratorProperty(rec, p, notes, where)) return;
        if (p.tag === 'Characteristics') { writeCharacteristics(ctx, rec, p, notes, where); return; }
        if (kind === 'WebService' && tag === 'XDTOPackages') { writeServicePackages(ctx, rec, p, notes, where); return; }
        if (tag === 'StandardTabularSections' && (kind === 'ChartOfAccounts' || kind === 'ChartOfCalculationTypes')) {
            writeStandardTabularSections(ctx, rec, p, notes, where);
            // Check the written values instead of the default XML rule.
            var sections = rule && E._.property(tag, rule, rec, ctxE);
            if (sections && (same(sections, want, tag) || saidTabularSections(p, String(sections)))) return;
        }
        if (kind === 'ChartOfAccounts' && /^(BasedOn|DataLockFields)$/.test(tag) && rule && Rk.props.Comment && rule.path === Rk.props.Comment.path) {
            // The learned rule for an empty list cannot use the name block's comment cell.
            if (p.kids.length || p.text.trim()) notes.push(where + ': нет ячейки свойства ' + tag);
            return;
        }
        if (!rule || rule.extensionOnly && !ctx.ext) {
            propertyLoss(ctx, notes, where, tag, 'OWN_PACK_UNSUPPORTED_PROPERTY', 'нет правила свойства ' + tag);
            return;
        }
        if (rule.conv === 'const' || rule.conv === 'unknown') {
            var checkConstant = rule.conv === 'const' && kid(explicitProps, tag);
            var checkMapping = kind === 'Configuration' && tag === 'KeepMappingToExtendedConfigurationObjectsByIDs';
            var unresolvedRoles = rule.conv === 'unknown' && kind === 'Configuration' && tag === 'DefaultRoles' &&
                kid(explicitProps, tag);
            if (unresolvedRoles || (checkConstant || checkMapping) && !same(rule.value, want, tag)) {
                propertyLoss(ctx, notes, where, tag, 'OWN_PACK_UNSUPPORTED_PROPERTY',
                    'форма записи не сохраняет заданное значение ' + tag);
            }
            return;
        }
        var v, target = rule.path, ctxE0 = ctxE;
        if (rule.conv === 'type' && typeof want === 'string' && ctx.parentPrepared && ctx.parentPrepared.types) {
            var typeIds = p.kids.filter(function (node) { return node.tag === 'TypeId'; })
                .map(function (node) { return text(node).toLowerCase(); })
                .filter(function (id) { return Object.hasOwn(ctx.parentPrepared.types, id); });
            // Compare an explicitly supplied parent type by its ID.
            if (typeIds.length) ctxE0 = Object.assign(Object.create(ctxE), {
                parentTypes: Object.fromEntries(typeIds.map(function (id) { return [id, true]; }))
            });
        }
        if ((rule.conv === 'params' || rule.conv === 'fill' || rule.conv === 'value') &&
            typeof want === 'string' && want.includes('xr:DesignTimeRef')) {
            var rawRefs = new Set();
            explicitDesignReferences(p, rawRefs);
            // Read back explicit IDs without resolving a name that can shadow the parent reference.
            if (rawRefs.size) ctxE0 = Object.assign(Object.create(ctxE), { rawDesignReferences: rawRefs });
        }
        /* from the mode of 8.3.23 the platform imports the tablespaces as not used */
        if (kind === 'Configuration' && tag === 'DatabaseTablespacesUseMode' && !ctx.ext && !ctx.retainIndexedVersions && text(p) === 'Use' &&
            !(ctx.configCompatibility > 0 && ctx.configCompatibility < 80323)) {
            p = B.parseXml('<DatabaseTablespacesUseMode>DontUse</DatabaseTablespacesUseMode>');
            want = propLines('<Properties>\n' + B._.xmlOf(p, 1) + '\n</Properties>')[p.name];
        }
        /* a configuration object's list as ibcmd completes it (completeStandardAttributes) */
        if (!ctx.ext && !ctx.retainIndexedVersions && rule.conv === 'stdattrs' && kind.indexOf('/') < 0 && belongOf(ctx, el) === '0') {
            var completedAttributes = completeStandardAttributes(kind, p, props, ctx);
            if (completedAttributes === false) {
                propertyLoss(ctx, notes, where, tag, 'OWN_PACK_UNSUPPORTED_PROPERTY', 'список стандартных реквизитов не достраивается как в платформе');
                return;
            }
            if (completedAttributes) {
                p = completedAttributes;
                want = propLines('<Properties>\n' + B._.xmlOf(p, 1) + '\n</Properties>')[p.name];
            }
        }
        if (ctx.importExtensionXml && !ctx.retainIndexedVersions && rule.conv === 'stdattrs' && belongOf(ctx, el) === '0') {
            p = standardAttributeReductionDefaults(p);
            want = propLines('<Properties>\n' + B._.xmlOf(p, 1) + '\n</Properties>')[p.name];
        }
        if (kind === 'DocumentJournal' && rule.conv === 'stdattrs' && !ctx.ext) {
            var sorted = p.kids.slice().sort(function (a, b) {
                return E._.journalStandardAttributeRank(a.attrs.name) - E._.journalStandardAttributeRank(b.attrs.name);
            });
            if (sorted.some(function (item, i) { return item !== p.kids[i]; })) {
                p = Object.assign({}, p, { kids: sorted });
                want = propLines('<Properties>\n' + B._.xmlOf(p, 1) + '\n</Properties>')[p.name];
            }
        }
        // The newer document exporter sorts RegisterRecords. Validate the
        // order stored by the builder against the order supplied by the XML.
        var checkRule = tag === 'RegisterRecords' && rule.conv === 'mdrefsSorted'
            ? Object.assign({}, rule, { conv: 'mdrefs' }) : rule;
        if (rule.path.charAt(0) === '.') { var b0 = null; try { b0 = E._.property(tag, checkRule, rec, ctxE0); } catch (e) { b0 = null; } if (same(b0, want, tag, p)) return; }
        if (rule.conv === 'stdattrs') {
            if (!ctx.retainIndexedVersions && /\/TabularSection$/.test(kind) && belongOf(ctx, el) === '0') {
                p = tabularStandardAttributes(p, ctx);
                want = propLines('<Properties>\n' + B._.xmlOf(p, 1) + '\n</Properties>')[p.name];
            }
            var bagPath = standardAttributeSlot(rec, rule);
            if (bagPath) {
                var attrs = standardAttributes(p, want, ctx, rec, notes, where);
                if (attrs && setAt(rec.root, bagPath, ['1', attrs])) return;
            }
        }
        else if (tag === 'XDTOReturningValueType' || tag === 'XDTOValueType') {
            v = ctx.serviceTypes.get(p);
            /* the cell holds the namespace and the name: the prefix of the source is its own */
            if (v && setAt(rec.root, rule.path, v)) return;
        }
        else if (rule.conv === 'map') {
            var k = rule.over ? mapKey(rule.over, want) : null;
            if (k !== null) target = rule.over.path;
            else {
                k = mapKey(rule, want);
                // The newer cell mirrors a legacy value when both cells are present.
                if (k !== null && rule.over && getAt(rec.root, rule.over.path) !== undefined) {
                    setAt(rec.root, rule.over.path, keyValue(k));
                }
            }
            v = k === null ? (rule.map && rule.map['@ref'] ? text(p) || p.kids.length ? ctx.ids[text(p)] : NIL : undefined) : keyValue(k);
        }
        else if (INV[rule.conv]) v = INV[rule.conv](p, ctx, notes, where, rule.path.charAt(0) === '.' ? getAt(rec.root, rule.path) : undefined, rec);
        if (v === undefined) {
            propertyLoss(ctx, notes, where, tag, 'OWN_PACK_UNSUPPORTED_PROPERTY', 'свойство ' + tag + ' (' + rule.conv + ') не собирается');
            return;
        }
        if (rule.path.charAt(0) === '@') { notes.push(where + ': свойство ' + tag + ' в ' + rule.path); return; }
        var placed = setAt(rec.root, target, v), back = null;
        try { back = E._.property(tag, checkRule, rec, ctxE0); } catch (e) { back = null; }
        /* an object named by its id (<DefaultForm>uuid</DefaultForm>) is read back by its name */
        if (placed && !p.kids.length && UUID.test(text(p)) && typeof back === 'string') {
            var named = B.parseXml(back);
            if (named && ctx.ids[text(named)] === text(p).toLowerCase()) return;
        }
        /* a record too short for the cell: what the export says of such a record may be the same */
        if (!same(back, want, tag, p)) {
            var sensitive = kind === 'WebSocketClient' && /^(Password|Headers|ServerURL|User)$/.test(tag);
            propertyLoss(ctx, notes, where, tag, 'OWN_PACK_PROPERTY_MISMATCH',
                placed ? 'свойство ' + tag + ' читается иначе' + (sensitive ? '' : ': ' + String(back).slice(0, 80)) : 'нет ячейки ' + target + ' для ' + tag);
        }
    });
    writePresence(ctx, Rk, rec, lines, notes, where);
    if (ctx.freshExtensionImport && belong === '1' && kind.endsWith('/Command') && rec.sig.endsWith('>9/13')) {
        // The importer appends property states in XML order. 8.5.4 writes the parent binding first.
        var commandStates = props.kids.map(function (p) { return statePresence(Rk.props[p.name])?.path; })
            .filter(function (state) { return state?.startsWith('@ps:'); })
            .map(function (state) { return state.slice(4); });
        if (ctx.profile === '854') commandStates = [EXTENDED].concat(commandStates.filter(function (id) { return id !== EXTENDED; }));
        orderImportedStates(rec.nb, nbPairs(rec.nb), commandStates);
    }
    if (kind === 'Catalog' && ctx.freshExtensionImport && belong === '1') {
        orderImportedCatalogStates(ctx, rec, el, Rk);
    }
    if (kind === 'AccumulationRegister' && ctx.freshExtensionImport && belong === '1') {
        var registerType = statePresence(Rk.props.RegisterType)?.path;
        if (registerType?.startsWith('@ps:')) {
            var moduleNames = R().pstate.names.AccumulationRegister;
            var moduleIds = Object.keys(moduleNames);
            var manager = moduleIds.find(function (id) { return moduleNames[id] === 'ManagerModule'; });
            var recordSet = moduleIds.find(function (id) { return moduleNames[id] === 'RecordSetModule'; });
            var checkedType = registerType.slice(4);
            var registerStates = nbPairs(rec.nb);
            var bound = registerStates.some(function (pair) { return pair[0] === EXTENDED; });
            var declaredManager = kids(kid(el, 'InternalInfo'), 'PropertyState').some(function (state) {
                return text(state, 'Property') === 'ManagerModule';
            });
            // Older importers put the manager before an explicit parent binding.
            // Otherwise declared manager states precede the record set, while inferred modules follow file order.
            var order = bound && ctx.profile !== '854' ? [manager, EXTENDED, checkedType, recordSet]
                : [EXTENDED, checkedType].concat(declaredManager ? [manager, recordSet] : [recordSet, manager]);
            orderImportedStates(rec.nb, registerStates, order);
        }
    }
    if (kind === 'EventSubscription' && ctx.freshExtensionImport && Rk.props.Source?.path) {
        var source = getAt(rec.root, Rk.props.Source.path);
        if (Array.isArray(source) && source[0]?.s === 'Pattern') {
            // The native import writes reference sources in ascending type-ID order.
            var types = source.slice(1);
            if (types.every(function (entry) {
                return Array.isArray(entry) && entry.length === 2 && entry[0]?.s === '#' && UUID.test(entry[1]);
            })) {
                types.sort(function (a, b) { return a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0; });
                setAt(rec.root, Rk.props.Source.path, [source[0]].concat(types));
            }
        }
    }
    if (ctx.importExtensionXml && ctx.fmt === '85' && rec.nb[5] === '1' && (kind === 'Form' || kind === 'CommonForm')) {
        if (ctx.profile === '85') upgradeFormDescriptor(rec.root);
        else if (!kid(props, E._.EXTENSION_CHANGE_ACTION)) writeExtensionChangeAction(kind, rec, 'Warning', notes, where);
    }
    if (ctx.ext && kind === 'Catalog' && belongOf(ctx, el) === '1' && !kid(props, 'Hierarchical')) {
        if (!ctx.formCatalogHierarchy) ctx.formCatalogHierarchy = formCatalogHierarchy(ctx);
        var hierarchyRule = Rk.props.Hierarchical;
        if (hierarchyRule && ctx.formCatalogHierarchy[text(props, 'Name')]) {
            var hierarchyKey = mapKey(hierarchyRule, '<Hierarchical>true</Hierarchical>');
            if (hierarchyKey !== null && !setAt(rec.root, hierarchyRule.path, keyValue(hierarchyKey))) notes.push(where + ': нет ячейки cached Hierarchical');
        }
    }
    if (ctx.ext && kind === 'Document' && belongOf(ctx, el) === '1' && !kid(props, 'Posting')) {
        if (!ctx.formDocumentPosting) ctx.formDocumentPosting = formDocumentPosting(ctx, notes);
        var cachedPosting = ctx.formDocumentPosting[text(props, 'Name')], postingRule = Rk.props.Posting;
        if (postingRule && /^(Allow|Deny)$/.test(cachedPosting)) {
            var postingKey = mapKey(postingRule, '<Posting>' + cachedPosting + '</Posting>');
            if (postingKey !== null && !setAt(rec.root, postingRule.path, keyValue(postingKey))) notes.push(where + ': нет ячейки cached Posting');
        }
    }
    if (kind === 'Subsystem' && ctx.originalExtensionRecord && rec.sig === '22/9' &&
        rec.nb[5] === '0' && getAt(rec.root, '.1.8') === '0' && text(props, 'UseOneCommand') === 'false') {
        var original = ctx.originalExtensionRecord(rec.id);
        var previous = original && E._.recordOf(original, rec.id);
        if (previous && previous.sig === '21/8') {
            // Version 21 represents the same subsystem without the explicit false flag.
            rec.root[1][0] = '21';
            rec.root[1].pop();
        }
    }
}

function writeNumeratorProperty(rec, el, notes, where) {
    if (!Object.hasOwn(E._.NUMERATOR_FIELDS, el.tag)) return false;
    var field = E._.NUMERATOR_FIELDS[el.tag];
    var value = text(el), code = field[1] ? Object.keys(field[1]).find(function (key) { return field[1][key] === value; })
        : /^\d+$/.test(value) ? value : undefined;
    if (typeof code !== 'string' || !setAt(rec.root, field[0], code)) notes.push(where + ': не собирается ' + el.tag + ' = ' + value);
    return true;
}

/* the export's reading of a record's cell and of a rule's presence (web/v8-cf-export.js: at, present) */
function atRec(rec, path) {
    var nb = rec.nb;
    if (path.slice(0, 4) === '@ps:') {
        if (!nb || !/^\d+$/.test(nb[6])) return undefined;
        for (var q = 0; q < +nb[6]; q++) if (nb[7 + 2 * q] === path.slice(4)) return nb[8 + 2 * q];
        return undefined;
    }
    if (path === '@belong' || path === '@eco') {
        if (!nb || !/^\d+$/.test(nb[5]) || !/^\d+$/.test(nb[6])) return undefined;
        if (path === '@belong') return nb[5];
        var k = 7 + 2 * +nb[6];
        return nb.length > k ? nb[k] : undefined;
    }
    return getAt(rec.root, path);
}
function presentOf(rule, rec) {
    var pr = rule.presence;
    if (!pr || !pr.path) return true;
    if (pr.adopted) { var own = atRec(rec, '@belong'); if (own !== undefined && SV(own) !== '0') return presentOf({ presence: pr.adopted }, rec); }
    var b = pr.belong && pr.path !== '@belong' ? atRec(rec, '@belong') : undefined;
    if (b !== undefined && pr.belong.indexOf(SV(b)) >= 0) return true;
    if (pr.belong && b === undefined && rec.nb && rec.nb.length <= 5 && pr.belong.indexOf('0') >= 0) return true;
    var v = atRec(rec, pr.path);
    if (SV(v) === '4' && pr.path.indexOf('@ps:') === 0 && (pr.present.indexOf('2') >= 0 || pr.present.indexOf('3') >= 0)) return true;
    if (v === undefined && pr.path === '@belong' && pr.present.indexOf('0') >= 0) return true;
    if (pr.present.indexOf(v === undefined ? 'undef' : SV(v)) >= 0) return true;
    return !!pr.any && pr.any.some(function (x) { var w = atRec(rec, x[0]); return w !== undefined && SV(w) !== x[1]; });
}
/* the export writes a property its presence allows: a state of the name block, or a cell, made to say what the XML has */
var SYNONYM_STATE = 'cf4abea3-37b2-11d4-940f-008048da11f9';
function writePresence(ctx, Rk, rec, lines, notes, where) {
    if (!ctx.ext) return;
    var adoptedRec = SV(atRec(rec, '@belong')) !== '0', wantedStates = {};
    var presenceOf = function (pr) { return pr.adopted && adoptedRec ? pr.adopted : pr; };
    /* one state may show several properties (CodeLength, CodeType, CodeAllowedLength: РасширениеРемонты): one the XML has keeps it */
    Rk.order.forEach(function (tag) {
        var pr = Rk.props[tag] && Rk.props[tag].presence;
        if (pr && pr.path && lines[tag] !== undefined && presenceOf(pr).path.slice(0, 4) === '@ps:') wantedStates[presenceOf(pr).path] = 1;
    });
    Rk.order.forEach(function (tag) {
        var rule = Rk.props[tag], pr = rule && rule.presence;
        if (!pr || !pr.path || tag === 'ObjectBelonging' || tag === 'ExtendedConfigurationObject') return;
        /* a value of its own in the name block (MultiState) */
        if (lines[tag] !== undefined && lines[tag].indexOf('<' + tag + ' xsi:type="xr:ExtendedProperty"') === 0) return;
        var want = lines[tag] !== undefined, has = presentOf(rule, rec);
        if (ctx.freshExtensionImport && adoptedRec && rule.omittedOnAdoptedImport) return;
        if (tag === 'StandardAttributes' && !want) {
            var attributesSlot = standardAttributeSlot(rec, rule);
            if (attributesSlot && getAt(rec.root, attributesSlot)[0] === '0') return;
        }
        // A cached type pattern is not an exported type unless the adopted
        // member checks or extends Type. Use the exporter's visibility rule.
        if (tag === 'Type' && !want && !E._.memberTypeVisible(ctx.ext, rec.kind, rec)) return;
        /* an adopted member's own synonym is its state 3 whatever cell the rule reads (РасширениеКонфигурации: ЗаказПоставщику.БР_СтатусЗаказаПоставщику;
         * without it ibcmd leaves the synonym out) */
        if (tag === 'Synonym' && want && adoptedRec && rec.nb && !nbPairs(rec.nb).some(function (p) { return p[0] === SYNONYM_STATE; })) {
            setPairs(rec.nb, nbPairs(rec.nb).concat([[SYNONYM_STATE, '3']]));
            has = presentOf(rule, rec);
        }
        if (want === has) return;
        var pairs = nbPairs(rec.nb), ps = presenceOf(pr);
        // What the platform always or never shows for an adopted object does not follow the XML.
        if (ps === pr.adopted && ps.path === '@belong') return;
        // A state the XML names without a value stays, with the property's default.
        if (!want && ps === pr.adopted) return;
        // An owned object can export its default even when the input omits the property.
        if (!want && !adoptedRec && (ps.path === '@belong' || ps.belong?.indexOf('0') >= 0)) return;
        if (!want && wantedStates[ps.path]) return;
        /* a presence learned as the count of the name block's states stands for the property's own state: an adopted member's
         * Synonym is its state 3 (конфигурация А: прКорреспондирующаяСтатьяБаланса); the count itself is never written */
        if (ps.path.charAt(0) === '.' && /\.6$/.test(ps.path) && getAt(rec.root, ps.path.slice(0, -2)) === rec.nb) {
            if (tag !== 'Synonym') { notes.push(where + ': свойство ' + tag + (want ? ' не выводится' : ' выводится лишним') + ' (' + ps.path + ')'); return; }
            pairs = pairs.filter(function (p) { return p[0] !== SYNONYM_STATE; });
            if (want) pairs.push([SYNONYM_STATE, '3']);
            setPairs(rec.nb, pairs);
            return;
        }
        if (ps.path.slice(0, 4) === '@ps:') {
            var id = ps.path.slice(4);
            pairs = pairs.filter(function (p) { return p[0] !== id; });
            var rootState = rec.kind === 'Configuration' && CONFIGURATION_ROOT_STATES[tag];
            if (want) pairs.push([id, rootState && ps.present.includes(rootState) ? rootState : ps.present[0]]);
            setPairs(rec.nb, pairs);
        } else if (ps.path.charAt(0) === '.' && want && ps.present.length) setAt(rec.root, ps.path, keyValue(ps.present[0]));
        /* a list the XML leaves out: its count cell {1, …} becomes the empty {0} (an extension's own tabular section without StandardAttributes) */
        else if (ps.path.charAt(0) === '.' && !want && /\.0$/.test(ps.path) && ps.present.join() === '1') setAt(rec.root, ps.path.slice(0, -2), ['0']);
        if (presentOf(rule, rec) !== want) notes.push(where + ': свойство ' + tag + (want ? ' не выводится' : ' выводится лишним') + ' (' + ps.path + ')');
    });
}

/* InternalInfo: the ids its template takes from cells go back to them */
/* the rules of a record; a tabular section of an owner the corpus lacks takes a catalog's, its generated types renamed (БСП 3.2: a business process's) */
function kindRules(fmt, kind, sig, ctx) {
    var Rk = shapeRules(fmt, kind, sig);
    return ctx && ctx.ext ? E._.adoptedRules(kind, Rk, ctx.profile) : Rk;
}
function shapeRules(fmt, kind, sig) {
    var K = R().kinds[fmt] || {}, Rk = (K[kind] || {})[sig];
    if (Rk && (kind === 'Form' || kind === 'CommonForm')) return E._.formDescriptorRules(fmt, Rk, sig, kind);
    /* 8.3 exports a palette color by its name only; the record is 8.5's */
    if (!Rk && kind === 'PaletteColor' && fmt === '83') {
        var full = ((R().kinds['85'] || {}).PaletteColor || {})[sig];
        return full && Object.assign({}, full, { order: ['Name'], props: { Name: full.props.Name } });
    }
    if (Rk || !/\/TabularSection$/.test(kind)) return Rk;
    var base = (K['Catalog/TabularSection'] || {})[sig];
    if (!base) return base;
    var owner = kind.split('/')[0], ren = function (t) { return typeof t === 'string' ? t.replace(/\bCatalog(TabularSection(?:Row)?)\b/g, owner + '$1') : t; };
    return Object.assign({}, base, { internal: ren(base.internal), internalGen: ren(base.internalGen) });
}
function generatedTypeLayouts(ctx, kind) {
    var cache = (ctx.generatedTypeLayouts ||= new Map());
    if (cache.has(kind)) return cache.get(kind);
    var variants = Object.values(R().kinds[ctx.fmt]?.[kind] || {}), layouts = new Map(), names, commonSlots, uniform = true;
    var pattern = /<xr:GeneratedType name="([^"]+)" category="([^"]+)">\n<xr:TypeId>\{@([^}]+)\}<\/xr:TypeId>\n<xr:ValueId>\{@([^}]+)\}<\/xr:ValueId>\n<\/xr:GeneratedType>/g;
    for (var rule of variants) {
        var tpl = rule.internalGen || rule.internal || '';
        var slots = Array.from(tpl.matchAll(pattern));
        var signature = slots.map(function (slot) { return slot[1] + ':' + slot[2]; }).sort().join('|');
        var nonType = tpl.replace(pattern, '');
        if (kind === 'ExchangePlan') nonType = nonType.replace(/<xr:ThisNode>\{@\.1\.11\}<\/xr:ThisNode>/, '');
        if (!slots.length || !/^<InternalInfo>\s*<\/InternalInfo>$/.test(nonType)) {
            uniform = false;
            continue;
        }
        // Pre-indexing needs a uniform layout-independent set of type names.
        if (names === undefined) {
            names = signature;
            commonSlots = slots;
        } else if (names !== signature) uniform = false;
        layouts.set(tpl, slots);
    }
    var result = { byTemplate: layouts, commonSlots: uniform ? commonSlots : null };
    cache.set(kind, result);
    return result;
}

function generatedTypes(ctx, kind, el, owner, tpl) {
    var adopted = belongOf(ctx, el) === '1';
    var synthesizeAdopted = adopted && ctx.freshExtensionImport &&
        ['Catalog', 'ChartOfAccounts', 'DefinedType', 'Enum', 'SettingsStorage'].includes(kind);
    if (!UUID.test(el.attrs.uuid) || adopted && !synthesizeAdopted && (kind !== 'InformationRegister' || !tpl)) return null;
    var layouts = generatedTypeLayouts(ctx, kind);
    var slots = tpl ? layouts.byTemplate.get(tpl) : layouts.commonSlots;
    if (!slots) return null;
    var supplied = new Map(kids(kid(el, 'InternalInfo'), 'GeneratedType').map(function (item) { return [item.attrs.name, item]; }));
    if (adopted && (synthesizeAdopted ? supplied.size : !supplied.size)) return null;
    var objectName = text(kid(el, 'Properties'), 'Name');
    return slots.map(function (m) {
        var name = m[1].replace('{owner}', owner || '').replace('{name}', objectName);
        var explicit = supplied.get(name);
        // The UUID helper takes a suffix of at most 39 ASCII bytes.
        var suffix = (m[2].length > 23 ? 'gen:' : 'generated:') + m[2] + ':';
        var constantKey = kind === 'Constant' && m[2] === 'ValueKey';
        return {
            name: name, typePath: m[3], valuePath: m[4],
            // Borrowed registers use the identities supplied by the descriptor.
            // Missing generated types in fresh adopted objects get identities scoped to the extension object.
            type: text(explicit, 'TypeId') || (adopted && !synthesizeAdopted ? '' : E._.constantValueKeyId(el.attrs.uuid, constantKey ? 'typeId' : suffix + 'type')),
            value: text(explicit, 'ValueId') || (adopted && !synthesizeAdopted ? '' : E._.constantValueKeyId(el.attrs.uuid, constantKey ? 'valueId' : suffix + 'value')),
        };
    });
}

function writeInternal(ctx, kind, rec, el, src, owner, notes, where) {
    var Rk = kindRules(ctx.fmt, kind, rec.sig, ctx);
    var tpl = Rk && (Rk.internalGen || Rk.internal);
    var generated = tpl && generatedTypes(ctx, kind, el, owner, tpl);
    if (generated && generated.length) {
        if (kind === 'ExchangePlan') {
            var node = text(kid(kid(el, 'InternalInfo'), 'ThisNode')) || E._.constantValueKeyId(el.attrs.uuid, 'this-node');
            if (!UUID.test(node) || !setAt(rec.root, '.1.11', node)) {
                notes.push(where + ': неверный идентификатор ThisNode');
            }
        }
        generated.forEach(function (entry) {
            if (!UUID.test(entry.type) || !UUID.test(entry.value)) notes.push(where + ': неверный идентификатор порождённого типа ' + entry.name);
            else if (!setAt(rec.root, entry.typePath, entry.type) || !setAt(rec.root, entry.valuePath, entry.value)) {
                notes.push(where + ': нет ячейки для порождённого типа ' + entry.name);
            }
        });
        return;
    }
    var ii = kid(el, 'InternalInfo');
    if (kind === 'Configuration' && tpl && UUID.test(el.attrs.uuid) && !kids(ii, 'ContainedObject').length) {
        // New configuration sections get identities scoped to their own root and platform class.
        var contained = /<xr:ClassId>(?:\{@([^}]+)\}|([0-9a-f-]{36}))<\/xr:ClassId>\s*<xr:ObjectId>\{@([^}]+)\}<\/xr:ObjectId>/g;
        var generatedContained = false;
        for (var match of tpl.matchAll(contained)) {
            var classId = match[2] || getAt(rec.root, match[1]);
            if (!UUID.test(classId)) continue;
            if (!setAt(rec.root, match[3], E._.constantValueKeyId(el.attrs.uuid, 'c:' + classId))) {
                notes.push(where + ': нет ячейки идентификатора раздела ' + classId);
            }
            generatedContained = true;
        }
        if (generatedContained) return;
    }
    if (!ii || !ii.kids.length || !tpl || tpl === '-' || tpl === '<InternalInfo/>') return;
    var tl = tpl.replace(/\{name\}/g, rec.name).replace(/\{owner\}/g, owner || '').split('\n');
    var body = String(src).replace(/^﻿/, '').split(/\r?\n/).map(function (l) { return l.replace(/^[ \t]+/, ''); });
    var at = body.indexOf('<InternalInfo>');
    if (at < 0) return;
    /* the template's lines but its closing one: the property states follow in the file */
    for (var i = 0; i < tl.length - 1; i++) {
        var line = body[at + i];
        if (line === undefined) break;
        var paths = [];
        var pattern = tl[i].split(/(\{@[^}]*\}|\{id\}|\{\?[^}]*\})/g).map(function (part, j) {
            if (j % 2 === 0) return part.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
            if (part.slice(0, 2) !== '{@') return UUID.source.slice(1, -1);
            paths.push(part.slice(2, -1));
            return '(' + UUID.source.slice(1, -1) + ')';
        }).join('');
        var re = new RegExp('^' + pattern + '$');
        var mm = re.exec(line);
        if (!mm) { notes.push(where + ': InternalInfo не совпал со своим шаблоном в строке ' + (i + 1)); return; }
        paths.forEach(function (p, j) { if (!setAt(rec.root, p, mm[j + 1])) notes.push(where + ': нет ячейки ' + p + ' для InternalInfo'); });
    }
}

function inferExtendedFiles(ctx, kind, base, propertyIds, pairs) {
    if (!ctx.importExtensionXml || base === undefined) return;
    var ext = (base ? base + '/' : '') + 'Ext/';
    var hasFile = function (name) { return ctx.files[ext + name] != null; };
    function add(property) {
        var id = propertyIds[property];
        if (id && !pairs.some(function (pair) { return pair[0] === id; })) pairs.push([id, '3']);
    }
    (R().modules[kind] || []).forEach(function (module) {
        if (hasFile(module[1])) add(module[1].replace(/\.bsl$/, ''));
    });
    if (hasFile('Predefined.xml')) add('Predefined');
    if (hasFile('CommandInterface.xml')) add('CommandInterface');
    if (hasFile('MainSectionCommandInterface.xml')) add('MainSectionCommandInterface');
    var hasTemplate = ['Template.xml', 'Template.txt', 'Template.bin'].some(hasFile);
    if (ctx.profile === '854' && (kind === 'Template' || kind === 'CommonTemplate') && propertyIds.Template) {
        // The platform writes the template state before the parent binding, even when the value is inherited.
        var at = pairs.findIndex(function (pair) { return pair[0] === propertyIds.Template; });
        pairs.unshift(at < 0 ? [propertyIds.Template, hasTemplate ? '3' : '0'] : pairs.splice(at, 1)[0]);
    } else if (hasTemplate) add('Template');
}

// The value types of these objects keep the state the XML names.
var FREE_TYPE_STATE = { ChartOfCharacteristicTypes: 1, DefinedType: 1, StyleItem: 1, 'ExternalDataSource/Function': 1 };
/* the name block of a record: id, belonging, the property states the XML names, the extended object */
function writeHead(ctx, kind, rec, el, notes, where, contentBase) {
    var nb = rec.nb, props = kid(el, 'Properties');
    nb[1][2] = el.attrs.uuid;
    rec.id = el.attrs.uuid;
    rec.name = text(props, 'Name');
    if (kind === 'Enum' && ctx.freshMetadataImport && !ctx.retainIndexedVersions && belongOf(ctx, el) === '0') {
        // XML import uses the current name block even when the template has the compact version.
        nb[0] = '3';
        nb[1][0] = '1';
        nb.length = 9;
        nb[7] = NIL;
        nb[8] = '0';
    }
    if (!ctx.ext) {
        if (ctx.profile === '854' && ctx.freshMetadataImport && !ctx.retainIndexedVersions && kind !== 'Configuration') {
            upgradeOwnedNameBlock(nb);
        }
        return;
    }
    var adopted = text(props, 'ObjectBelonging') === 'Adopted';
    nb[5] = adopted ? '1' : '0';
    var byName = E._.adoptedPropertyIds(kind, kindRules(ctx.fmt, kind, rec.sig, ctx), ctx.profile), manualChecks = [];
    var byState = { Extended: '3', Notify: '4', Checked: ctx.profile === '854' ? '102' : '2' };
    if (ctx.profile === '854') byState.CheckedAuto = byState.CheckedManual = '2';
    var pairs = [], ii = kid(el, 'InternalInfo'), extValues = [], manualTypeState = false, multiStateType = false;
    kids(ii, 'PropertyState').forEach(function (s) {
        var pname = text(s, 'Property'), state = text(s, 'State');
        if (kind === 'Configuration' && Object.hasOwn(CONFIGURATION_STATE_ALIASES, pname)) pname = CONFIGURATION_STATE_ALIASES[pname];
        var st = byState[state], pid = byName[pname];
        /* MultiState is stored after the adopted object's id, outside the regular property states. */
        var typeProperty = kind !== 'StyleItem' && E._.extendedTypeProperty(kind, pname);
        if (state === 'MultiState' && typeProperty) {
            var extendedProperty = kid(props, pname);
            var pe = kid(extendedProperty, 'ExtendValue');
            var notify = kid(extendedProperty, 'NotifyValue');
            var checked = kid(extendedProperty, 'CheckValue') || kid(extendedProperty, 'AutoCheckValue') || kid(extendedProperty, 'ManualCheckValue');
            if (pe ? pe.attrs['xsi:type'] !== 'v8:TypeDescription' :
                notify?.attrs['xsi:type'] !== 'v8:TypeDescription' && checked?.attrs['xsi:type'] !== 'v8:TypeDescription') {
                notes.push(where + ': значение ' + pname + ' MultiState не переводится');
                return;
            }
            if (pe) extValues.push([typeProperty, '3', [S('#'), TYPE_DESCRIPTION,
                B._.pattern(pe, ctx.ownTypes, function (m) { notes.push(where + ': ' + m); })]]);
            if (checked && notify?.attrs['xsi:type'] === 'v8:TypeDescription') {
                extValues.push([typeProperty, '4', [S('#'), TYPE_DESCRIPTION,
                    B._.pattern(notify, ctx.ownTypes, function (m) { notes.push(where + ': ' + m); })]]);
            }
            multiStateType = true;
            return;
        }
        var value = kid(props, pname);
        if (ctx.profile === '854' && adopted && typeProperty && value && value.attrs['xsi:type'] !== 'xr:ExtendedProperty' &&
            (state === 'CheckedAuto' || state === 'CheckedManual')) {
            pid = typeProperty;
            st = '2';
            manualTypeState = state === 'CheckedManual';
        }
        if (pid && state === 'CheckedManual' && pid !== typeProperty) manualChecks.push(pid);
        if (!pid || !st) { notes.push(where + ': состояние свойства ' + text(s, 'Property') + ' не переводится'); return; }
        // The platform checks a given type or command group whatever state stands beside it.
        if (adopted && value && (pname === 'Type' && !FREE_TYPE_STATE[kind] || pname === 'Group') && value.attrs['xsi:type'] !== 'xr:ExtendedProperty') st = '2';
        pairs = pairs.filter(function (p) { return p[0] !== pid; });
        pairs.push([pid, st]);
    });
    var adoptedForm = adopted && (kind === 'Form' || kind === 'CommonForm') && byName.Form;
    if (ctx.importExtensionXml && adoptedForm && !pairs.some(function (p) { return p[0] === byName.Form; })) {
        pairs.push([byName.Form, '3']);
    }
    var eco = text(props, 'ExtendedConfigurationObject');
    if (eco && !pairs.some(function (p) { return p[0] === EXTENDED; })) pairs.unshift([EXTENDED, '2']);
    if (!eco) pairs = pairs.filter(function (p) { return p[0] !== EXTENDED; });
    /* a checked type keeps its state among the property states (пр: СтрокаПланаЗакупок.прВидЗатрат) */
    var typeTag = E._.typeTagOf(kind);
    var typeElement = kid(props, typeTag);
    var manualTypeCheck = kid(typeElement, 'ManualCheckValue');
    var checkedType = kid(typeElement, 'CheckValue') || kid(typeElement, 'AutoCheckValue') || manualTypeCheck;
    if (multiStateType) {
        var typeId = E._.extendedTypeProperty(kind, typeTag);
        pairs = pairs.filter(function (p) { return p[0] !== typeId; });
        var multiStateNotify = kid(typeElement, 'NotifyValue')?.attrs['xsi:type'] === 'v8:TypeDescription';
        // Types added without a check: the XML import also writes the state, the Designer only for a command.
        if (checkedType || multiStateNotify || typeTag === 'CommandParameterType' || ctx.freshExtensionImport) pairs.push([typeId, checkedType ? '2' : multiStateNotify ? '4' : '3']);
    }
    // The explicit XML type enables the type check on the adopted object.
    else if (adopted && E._.adoptedTypeNeedsState(kind)) {
        var typeEl = kid(props, 'Type'), hasType = pairs.some(function (p) { return p[0] === E._.EXTENDED_TYPE_PROPERTY; });
        if (typeEl && typeEl.attrs['xsi:type'] !== 'xr:ExtendedProperty' && !hasType) pairs.push([E._.EXTENDED_TYPE_PROPERTY, '2']);
    }
    // An explicit type on a borrowed style item creates a type check.
    if (adopted && kind === 'StyleItem' && kid(props, 'Type') && !pairs.some(function (p) { return p[0] === E._.STYLE_ITEM_TYPE_PROPERTY; })) pairs.push([E._.STYLE_ITEM_TYPE_PROPERTY, '2']);
    if (adopted && (ctx.importExtensionXml || ctx.profile === '854') && kind === 'CommonForm' && kid(props, 'FormType') &&
        !pairs.some(function (p) { return p[0] === E._.FORM_TYPE_PROPERTY; })) {
        pairs.push([E._.FORM_TYPE_PROPERTY, '2']);
    }
    if (adopted) inferExtendedFiles(ctx, kind, contentBase, byName, pairs);
    var importedRole = ctx.freshExtensionImport && adopted && kind === 'Role' && byName.Rights;
    // A borrowed role declares the rights state even when the XML omits it.
    if (importedRole && !pairs.some(function (pair) { return pair[0] === byName.Rights; })) {
        pairs.unshift([byName.Rights, '3']);
    }
    setPairs(nb, pairs, eco || NIL);
    var tail = 7 + 2 * +nb[6] + 1;
    if (importedRole && pairs.some(function (pair) { return pair[0] === byName.Rights && pair[1] === '3'; })) {
        orderImportedStates(nb, pairs, [byName.Rights, EXTENDED]);
        if (ctx.profile !== '854' && nb[0] === '1' && nb.length === tail - 1) {
            nb[0] = '3';
            nb[1][0] = '1';
            nb.push(NIL, '0');
        } else if (ctx.profile !== '854' && nb[0] === '2' && nb.length === tail) {
            nb[0] = '3';
            nb.push('0');
        }
    }
    if (ctx.freshExtensionImport && adoptedForm) {
        orderImportedStates(nb, pairs, [byName.Form, EXTENDED, E._.FORM_TYPE_PROPERTY]);
        if (ctx.profile !== '854' && eco && nb[0] === '2' && nb.length === tail) {
            // Native import includes the count of extended values after the parent binding.
            nb[0] = '3';
            nb.push('0');
        }
        if (!kid(props, 'FormType')) {
            var formBody = E._.formDescriptorBody(rec);
            if (formBody) formBody[3] = '0';
        }
    }
    if (extValues.length) {
        var old = /^\d+$/.test(nb[tail]) ? +nb[tail] : 0, rest = nb.slice(tail + 1 + 3 * old);
        if (nb[0] !== '4') nb[0] = '3';
        nb.length = tail;
        nb.push(String(extValues.length));
        extValues.forEach(function (e) { nb.push(e[0], e[1], e[2]); });
        rest.forEach(function (x) { nb.push(x); });
    }
    if (ctx.importExtensionXml && kind === 'CommonModule' && adopted) {
        if (ctx.profile !== '854' && nb[0] === '1' && nb.length === tail - 1) {
            nb[0] = '3';
            nb[1][0] = '1';
            nb.push(NIL, '0');
        } else if (nb[0] === '2' && nb.length === tail) {
            nb[0] = '3';
            nb.push('0');
        }
    }
    if (ctx.profile === '854' && (adopted || ctx.importExtensionXml && kind !== 'Configuration')) {
        var requestedAction = adopted ? text(props, 'ActionOnConfigurationObjectMissing') : '';
        var action = E._.EXTENSION_ACTIONS.indexOf(requestedAction || 'Auto');
        if (nb.length === tail - 1) nb.push(eco || NIL);
        if (nb.length === tail) nb.push('0');
        var checkCountIndex = E._.extensionCheckCountIndex(nb);
        var actionIndex = E._.extensionObjectActionIndex(nb);
        if (action < 0 || actionIndex < 0) {
            notes.push(where + ': не собирается ActionOnConfigurationObjectMissing');
        } else {
            nb[0] = '4';
            nb[1][0] = '1';
            var checkTypeId = E._.extendedTypeProperty(kind, typeTag);
            var manualProperties = nb.slice(checkCountIndex + 1, actionIndex).filter(function (id) { return id !== checkTypeId; });
            manualProperties = manualProperties.filter(function (id) { return !manualChecks.includes(id); }).concat(manualChecks);
            if (checkTypeId && (manualTypeState || manualTypeCheck && multiStateType)) manualProperties.push(checkTypeId);
            nb.splice(checkCountIndex, actionIndex - checkCountIndex + 1,
                String(manualProperties.length), ...manualProperties, String(action));
        }
    }
}

// ---------------------------------------------------------------- objects

function orderImportedStates(nb, pairs, stateIds) {
    var rank = new Map(stateIds.map(function (id, index) { return [id, index]; }));
    var ordered = pairs.filter(function (pair) { return rank.has(pair[0]); })
        .sort(function (a, b) { return rank.get(a[0]) - rank.get(b[0]); });
    var next = 0;
    setPairs(nb, pairs.map(function (pair) { return rank.has(pair[0]) ? ordered[next++] : pair; }));
}

function orderImportedCatalogStates(ctx, rec, el, rules) {
    var states = nbPairs(rec.nb);
    if (states.length < 2) return;
    var props = kid(el, 'Properties'), properties = props?.kids || [];
    var defaultFormTags = ['DefaultObjectForm', 'DefaultFolderForm', 'DefaultListForm', 'DefaultChoiceForm', 'DefaultFolderChoiceForm'];
    var defaultForms = properties.filter(function (property) { return defaultFormTags.includes(property.tag); });
    if (defaultForms.some(function (property) { return property.kids.length || text(property); })) return;
    var checked = new Set(defaultForms.length ? ['Hierarchical'].concat(defaultFormTags)
        : ['CodeLength', 'DescriptionLength', 'CodeType', 'CodeAllowedLength', 'Hierarchical', 'HierarchyType', 'Owners']);
    var propertyNames = R().pstate.names.Catalog;
    var nameToId = Object.fromEntries(Object.entries(propertyNames).map(function (entry) { return [entry[1], entry[0]]; }));
    var predefined = nameToId.Predefined, manager = nameToId.ManagerModule, object = nameToId.ObjectModule;
    var fileStates = [predefined, manager, object];
    var stateId = function (tag) { return statePresence(rules.props[tag])?.path?.slice(4); };
    var order = [EXTENDED].concat(properties.filter(function (property) {
        return checked.has(property.tag);
    }).map(function (property) { return stateId(property.tag); }));
    var extended = fileStates.concat(defaultForms.map(function (property) { return stateId(property.tag); }));
    // Explicitly extended checks and other catalog states use their own insertion rules.
    if (states.some(function (state) {
        return extended.includes(state[0]) ? state[1] !== '3' : !order.includes(state[0]) || state[1] !== '2';
    })) return;
    // For paired checks, native import inserts the later check just before the earlier one.
    [['Hierarchical', 'CodeAllowedLength'], ['HierarchyType', 'CodeType']].forEach(function (pair) {
        var left = order.indexOf(stateId(pair[0])), right = order.indexOf(stateId(pair[1]));
        if (left < 0 || right < 0) return;
        var later = Math.max(left, right);
        order.splice(Math.min(left, right), 0, order.splice(later, 1)[0]);
    });
    var present = new Set(states.map(function (state) { return state[0]; }));
    var bound = present.has(EXTENDED);
    if (ctx.profile === '854' && bound) {
        var description = stateId('DescriptionLength');
        var at = order.indexOf(description);
        if (at > 0) order.unshift(order.splice(at, 1)[0]);
    }
    // A populated owner list is imported after declared modules, while an
    // empty owner check stays at its position among the ordinary properties.
    var deferredOwners = kids(kid(props, 'Owners'), 'Item').length ? stateId('Owners') : null;
    if (deferredOwners) order = order.filter(function (id) { return id !== deferredOwners; });
    var declared = new Set(kids(kid(el, 'InternalInfo'), 'PropertyState').map(function (state) {
        return nameToId[text(state, 'Property')];
    }));
    var files = [manager, object].filter(function (id) { return declared.has(id); })
        .concat(deferredOwners ? [deferredOwners, predefined] : [predefined],
            [object, manager].filter(function (id) { return !declared.has(id); }));
    var anchors = {
        [manager]: ['CodeType', 'HierarchyType', 'DefaultFolderChoiceForm'],
        [object]: ['CodeLength', 'DefaultChoiceForm'],
        [predefined]: ['DefaultFolderForm'],
    };
    // With a binding, a hierarchy check and all five default forms cleared,
    // the import associates only the first two eligible file states.
    var fullDefaults = bound && present.has(stateId('Hierarchical')) && defaultFormTags.every(function (tag) {
        return present.has(stateId(tag));
    });
    var limit = fullDefaults ? 2 : Infinity;
    var remaining = files.filter(function (id) {
        if (!present.has(id)) return false;
        if (!limit || !anchors[id]) return true;
        var at = anchors[id].map(function (tag) { return order.indexOf(stateId(tag)); })
            .find(function (index) { return index >= 0; });
        if (at === undefined) return true;
        order.splice(at, 0, id);
        limit--;
        return false;
    });
    orderImportedStates(rec.nb, states, order.concat(remaining));
}

function orderImportedCommonModuleStates(ctx, rec) {
    var props = kindRules(ctx.fmt, 'CommonModule', rec.sig, ctx)?.props;
    if (!props) return;
    // The importer writes checked execution settings and the module in their binary order.
    var pairs = nbPairs(rec.nb), present = new Set(pairs.map(function (pair) { return pair[0]; }));
    var propertyIds = R().pstate.names.CommonModule;
    var moduleId = Object.keys(propertyIds).find(function (id) { return propertyIds[id] === 'Module'; });
    var stateId = function (name) { return name === 'Module' ? moduleId : statePresence(props[name])?.path?.slice(4); };
    var order = ['Synonym', 'ReturnValuesReuse', 'ExtendedConfigurationObject', 'Global', 'ClientManagedApplication',
        'Server', 'ExternalConnection', 'ClientOrdinaryApplication', 'ServerCall', 'Module'];
    if (ctx.profile === '854') {
        order = ['Synonym', 'Global', 'ExtendedConfigurationObject', 'ClientManagedApplication', 'Server',
            'ExternalConnection', 'ClientOrdinaryApplication', 'ServerCall', 'ReturnValuesReuse', 'Module'];
        if (present.has(stateId('Synonym'))) order.unshift(order.splice(order.indexOf('ExternalConnection'), 1)[0]);
    }
    // Only the full set of checked execution properties puts the module last.
    var completeChecks = order.slice(0, -1).every(function (name) { return present.has(stateId(name)); });
    if (!completeChecks && present.has(stateId('ServerCall'))) {
        if (ctx.profile !== '854' && !present.has(EXTENDED)) {
            order.splice(order.indexOf('ReturnValuesReuse'), 1);
            order.splice(order.indexOf('ServerCall') + 1, 0, 'ReturnValuesReuse');
        }
        order.splice(order.indexOf('ServerCall'), 0, order.pop());
    }
    orderImportedStates(rec.nb, pairs, order.map(stateId));
}

function normalizeImportedRegister(ctx, rec, props) {
    var rules = kindRules(ctx.fmt, 'InformationRegister', rec.sig, ctx)?.props;
    var period = rules?.InformationRegisterPeriodicity;
    if (period?.conv === 'map' && !kid(props, 'InformationRegisterPeriodicity')) {
        // The descriptor template can hold a cached periodicity even without a check.
        var nonperiodical = mapKey(period, '<InformationRegisterPeriodicity>Nonperiodical</InformationRegisterPeriodicity>');
        if (nonperiodical !== null) setAt(rec.root, period.path, keyValue(nonperiodical));
    }
    if (ctx.profile !== '854') return;
    var writeState = rules?.WriteMode?.presence?.adopted?.path;
    var periodState = statePresence(period)?.path;
    var pairs = nbPairs(rec.nb);
    if (writeState?.startsWith('@ps:') && periodState?.startsWith('@ps:') &&
        pairs.some(function (pair) { return pair[0] === EXTENDED; })) {
        orderImportedStates(rec.nb, pairs, [writeState.slice(4), EXTENDED, periodState.slice(4)]);
    }
}

function parseDoc(src) { return B.parseXml(typeof src === 'string' ? src : new TextDecoder('utf-8').decode(src)); }
function asString(d) { return typeof d === 'string' ? d : new TextDecoder('utf-8').decode(d); }

function modernFormDescriptor(ctx, el) {
    if (ctx.ext || ctx.fmt !== '85') return false;
    var mode = text(kid(el, 'Properties'), 'UseInInterfaceCompatibilityMode');
    if (ctx.configCompatibility >= 80500 || mode && mode !== 'Any') return true;
    var original = ctx.originalRecord && ctx.originalRecord(el.attrs.uuid);
    var body = original && E._.formDescriptorBody({ root: original, id: el.attrs.uuid });
    return !!(body && body[0] === '14' && body.length === 6);
}

function upgradeFormDescriptor(tree) {
    var chain = E._.headPath(tree, null);
    var body = chain && chain[chain.length - 2];
    if (body && body[0] === '13' && body.length === 5) {
        body[0] = '14';
        body.push('0');
    }
}

function upgradeOwnedNameBlock(name) {
    if (name?.[0] === '3' && name.length === 9) {
        name[0] = '4';
        name.push('0', '3');
    }
}

function upgradeImportedOwnedForm(ctx, kind, rec, notes, where) {
    if (!ctx.importExtensionXml || ctx.profile !== '854' || rec.nb[5] !== '0') return;
    var body = E._.formDescriptorBody(rec);
    if (body?.[3] !== '1') return;
    // The XML importer writes the current descriptor for an owned managed form.
    writeExtensionChangeAction(kind, rec, 'Warning', notes, where);
}

function upgradeTemplateDescriptor(tree, kind, owned) {
    var body = tree[1], layout = E._.EXTENSION_CHANGE_RECORDS[kind];
    if (body?.[0] === layout[0] && body.length === layout[2]) {
        body[0] = layout[1];
        body.push('1');
    }
    // Owned templates use the new name block even with an older compatibility mode.
    if (owned) upgradeOwnedNameBlock(body?.[kind === 'Template' ? 2 : 1]);
}

function writeExtensionChangeAction(kind, rec, value, notes, where) {
    var layout = E._.EXTENSION_CHANGE_RECORDS[kind];
    var body = E._.extensionChangeBody(kind, rec);
    var code = E._.EXTENSION_ACTIONS.indexOf(value);
    if (code >= 0 && body) {
        if (kind === 'Form' || kind === 'CommonForm') upgradeFormDescriptor(rec.root);
        if (body[0] === layout[0] && body.length === layout[2]) {
            body[0] = layout[1];
            body.push(String(code));
            return;
        }
        if (body[0] === layout[1] && body.length === layout[2] + 1) {
            body[layout[2]] = String(code);
            return;
        }
    }
    notes.push(where + ': не собирается ' + E._.EXTENSION_CHANGE_ACTION + ' = ' + value);
}

function originalRecordReader(payload) {
    if (!payload || !req) return null;
    var zlib = req('node:zlib'), entries = new Map(payload.entries.map(function (entry) { return [entry.name, entry]; }));
    return function (id) {
        var entry = entries.get(id);
        if (!entry) return null;
        try {
            return X.parse(zlib.inflateRawSync(payload.read(entry), { maxOutputLength: 16 * 1024 * 1024 }).toString('utf8'));
        } catch (err) { return null; }
    };
}

function legacyMembershipCells(ids) {
    return ['0', String(ids.length)].concat(ids.map(function (id) { return [S('#'), MD_REF, ['1', id]]; }));
}

function legacyNameCells(id, nameBlock) {
    return ['0', ['0', '0', id], nameBlock[2], nameBlock[3], nameBlock[4]];
}

function objectStream(ctx, o, notes) {
    /* the object the unpack reads its members' paths against */
    ctx.exportCtx.me = o.kind + '.' + o.name; ctx.exportCtx.cur = { kind: o.kind, full: o.kind + '.' + o.name };
    var where = o.kind + '.' + o.name, belong = belongOf(ctx, o.el);
    var originalTree = ctx.originalRecord && /^(Report|StyleItem|Enum|DataProcessor|Constant|CommonPicture)$/.test(o.kind) && ctx.originalRecord(o.id);
    var original = originalTree && E._.recordOf(originalTree, o.id);
    var tree = skeleton(ctx.fmt, o.kind, belong, ctx.holdout, notes, where, propTags(o.el, ctx, o.kind, belong));
    if (!tree) return null;
    if (!ctx.ext && o.kind === 'Sequence' && text(kid(o.el, 'Properties'), 'DataLockControlMode') === 'Automatic') {
        tree[1][0] = '5';
        tree[1][11] = '0';
    }
    var modernOwnedReport = ctx.profile === '854' && o.kind === 'Report' && belong === '0';
    if (ctx.fmt === '85' && o.kind === 'Report' && Array.isArray(tree[1])) {
        var reportProps = kid(o.el, 'Properties');
        var hasAnalyticsCell = modernOwnedReport || ctx.profile === '854' &&
            (ctx.freshExtensionImport || text(reportProps, 'MainAnalyticsSystemSchema'));
        var reportBody = tree[1];
        if (reportBody[0] === '19' && reportBody.length === 18 &&
            (hasAnalyticsCell || text(reportProps, 'AuxiliaryVariantForm'))) {
            reportBody[0] = '20';
            reportBody.push(NIL);
        }
        if (hasAnalyticsCell && reportBody[0] === '20' && reportBody.length === 19) {
            reportBody[0] = '21';
            reportBody.push(NIL);
        }
    }
    if (ctx.fmt === '83' && o.kind === 'Report' && original && original.sig === '19/18>0/2' &&
        Array.isArray(tree[1]) && tree[1][0] === '20' && tree[1].length === 19 && !text(kid(o.el, 'Properties'), 'AuxiliaryVariantForm')) {
        // The older descriptor has the same fields except for the auxiliary form.
        tree[1][0] = '19';
        tree[1].pop();
    }
    if (ctx.profile === '854' && o.kind === 'CommonTemplate' && (belong === '0' ||
        text(kid(o.el, 'Properties'), 'TemplateType') === 'AnalyticsSystemSchema')) {
        upgradeTemplateDescriptor(tree, o.kind, belong === '0');
    }
    if (o.kind === 'CommonForm' && modernFormDescriptor(ctx, o.el)) upgradeFormDescriptor(tree);
    var periodAdjustment = o.kind === 'AccountingRegister' && kid(kid(o.el, 'Properties'), 'PeriodAdjustmentLength');
    if (o.kind === 'AccountingRegister' && tree[1][0] === '22' &&
        (!periodAdjustment || text(periodAdjustment) === '0')) {
        // Without period adjustment the platform writes the shorter record
        // and omits the PeriodAdjustment standard attribute (code -30).
        tree[1][0] = '21';
        tree[1].splice(1, 1);
        // The legacy trailing cell does not enable period correction.
        tree[1][29] = '0';
        var attrs = tree[1][24][1];
        for (var i = 2; Array.isArray(attrs) && i + 2 < attrs.length; i += 3) {
            if (Array.isArray(attrs[i]) && attrs[i][0] === '-30') {
                attrs.splice(i, 3);
                attrs[1] = String(+attrs[1] - 1);
                break;
            }
        }
    }
    if (ctx.ext && o.kind === 'AccountingRegister' && belong === '1' && tree[1][0] === '21') {
        // An adopted register names neither its chart of accounts nor correspondence unless its XML does: with
        // the skeleton's chart left in, ibcmd 8.3.27 and 8.5.1 load the extension and crash on its export.
        tree[1][18] = NIL;
        tree[1][20] = '0';
    }
    var rec = E._.recordOf(tree, null, false);
    if (!rec) { notes.push(where + ': в скелете нет блока имени'); return null; }
    if (modernOwnedReport) upgradeOwnedNameBlock(rec.nb);
    writeHead(ctx, o.kind, rec, o.el, notes, where, o.descriptorFile.slice(0, -4));
    if (o.kind === 'CommonCommand') {
        var link = getAt(rec.root, '.1.1.1');
        if (Array.isArray(link) && link[0] === '2' && link[2] === MEMBER_COMMAND_CLASS) link[1] = o.id;
    }
    writeInternal(ctx, o.kind, rec, o.el, o.src, null, notes, where);
    writeProps(ctx, o.kind, rec, o.el, o.src, notes, where);
    if (o.kind === 'CommonForm') upgradeImportedOwnedForm(ctx, o.kind, rec, notes, where);
    if (o.kind === 'CommandGroup' && ctx.legacyCommandGroups.has(o.descriptorFile)) {
        if (rec.sig !== '3/7') throw new Error(where + ': запись группы команд не соответствует снимку.');
        tree = E._.legacyCommandGroupRecord(rec, o.id);
        var expectedGroupHash = ctx.zeroCommandGroupHashes?.[o.descriptorFile];
        if (expectedGroupHash && req('node:crypto').createHash('sha256').update(streamBytes(B.brace(tree))).digest('hex') !== expectedGroupHash) {
            throw new Error(where + ': двоичная запись группы команд с нулевой версией отличается от снимка.');
        }
    }
    var moduleSubsystems = o.kind === 'CommonModule' && ctx.legacyCommonModules && ctx.legacyCommonModules[o.descriptorFile];
    var pictureSubsystems = o.kind === 'CommonPicture' && ctx.legacyCommonPictures && ctx.legacyCommonPictures[o.descriptorFile];
    var legacySubsystems = moduleSubsystems || pictureSubsystems;
    var pictureProps = o.kind === 'CommonPicture' && kid(o.el, 'Properties');
    var supportsLegacyPicture = pictureProps && ['AvailabilityForChoice', 'AvailabilityForAppearance'].every(function (tag) {
        return !kid(pictureProps, tag) || text(pictureProps, tag) === 'false';
    });
    if (legacySubsystems) {
        var legacyProps = kid(o.el, 'Properties');
        var moduleBody = moduleSubsystems && tree[1];
        var oldModuleXml = moduleSubsystems && ['ClientOrdinaryApplication', 'ServerCall', 'ReturnValuesReuse'].every(function (tag) {
            return !kid(legacyProps, tag);
        });
        var supported = moduleSubsystems ? oldModuleXml ||
            moduleBody[7] === '0' && (!kid(legacyProps, 'ReturnValuesReuse') || text(legacyProps, 'ReturnValuesReuse') === 'DontUse') &&
            (!kid(legacyProps, 'ServerCall') || text(legacyProps, 'ServerCall') === (moduleBody[3] === '1' ? 'true' : 'false')) : supportsLegacyPicture;
        if (!supported || rec.sig !== (moduleSubsystems ? '12/10' : '4/4')) {
            throw new Error(where + ': свойства не соответствуют старой записи из снимка.');
        }
        var membership = legacyMembershipCells(legacySubsystems);
        var header = legacyNameCells(o.id, rec.nb);
        // Older exports of this snapshot used the modern order and omitted the old ordinary-client flag.
        var legacyFlags = oldModuleXml ? moduleBody.slice(3, 8) : moduleSubsystems && moduleBody.slice(2, 7);
        tree = ['1', moduleSubsystems ? ['6', header, membership].concat(legacyFlags) : ['2', membership, header], '0'];
    }
    if (supportsLegacyPicture && original?.sig === '2/3') {
        // Version 2 has no availability flags. Its defaults are false.
        original.nb.splice(2, 3, rec.nb[2], rec.nb[3], rec.nb[4]);
        tree = originalTree;
    }
    if (o.kind === 'CommonModule' && ctx.importExtensionXml && rec.nb[5] === '1') {
        var moduleProps = kid(o.el, 'Properties');
        var moduleRules = kindRules(ctx.fmt, 'CommonModule', rec.sig, ctx);
        var uncheckedFlags = ctx.freshExtensionImport
            ? ['ClientManagedApplication', 'Server', 'ExternalConnection'] : ['ClientManagedApplication'];
        for (var flag of uncheckedFlags) {
            var flagPath = moduleRules?.props[flag]?.path;
            if (flagPath && !kid(moduleProps, flag)) setAt(rec.root, flagPath, '0');
        }
        orderImportedCommonModuleStates(ctx, rec);
    }
    if (o.kind === 'Task' && ctx.freshExtensionImport && rec.nb[5] === '1' && rec.sig === '33/52') {
        // The same adopted XML can produce different UUIDs in these cells. Native import also writes both as nil.
        rec.root[1][13] = NIL;
        rec.root[1][14] = NIL;
    }
    if (o.kind === 'InformationRegister' && ctx.importExtensionXml && rec.nb[5] === '1') {
        normalizeImportedRegister(ctx, rec, kid(o.el, 'Properties'));
    }
    if (o.kind === 'CommonModule' && ctx.originalExtensionRecord && rec.nb[0] === '2' && rec.nb[5] === '1') {
        var previousModule = ctx.originalExtensionRecord(o.id);
        var moduleRecord = previousModule && E._.recordOf(previousModule, o.id);
        var oldModuleName = moduleRecord && moduleRecord.nb;
        if (oldModuleName && oldModuleName[0] === '3' && oldModuleName.length === rec.nb.length + 1 &&
            oldModuleName[oldModuleName.length - 1] === '0' &&
            SV(oldModuleName.slice(1, 7)) === SV(rec.nb.slice(1, 7)) &&
            oldModuleName[oldModuleName.length - 2] === rec.nb[rec.nb.length - 1] &&
            SV(nbPairs(oldModuleName).sort()) === SV(nbPairs(rec.nb).sort())) {
            // Version 3 keeps the same states in its original order, then a zero count of extended values.
            rec.nb.splice.apply(rec.nb, [0, rec.nb.length].concat(oldModuleName));
        }
    }
    // Fresh XML import marks owned roles like roles in the main configuration.
    if (o.kind === 'Role' && rec.sig === '6/5' && (!ctx.ext ||
        (ctx.freshExtensionImport && rec.nb[5] === '0'))) {
        setAt(rec.root, '.1.2', '1');
    }
    if (ctx.originalExtensionRecord && o.kind === 'Role' && rec.sig === '6/5') {
        var previousRole = ctx.originalExtensionRecord(o.id), previousDesc = previousRole && E._.recordOf(previousRole, o.id);
        var marker = previousDesc && previousDesc.sig === rec.sig && getAt(previousDesc.root, '.1.2');
        if (marker === '0' || marker === '1') setAt(rec.root, '.1.2', marker);
    }
    if (o.kind === 'Constant' && original && rec.sig.indexOf('16/17>') === 0 &&
        original.sig === rec.sig.replace('16/17>', '14/12>')) {
        var body = tree[1];
        if (body[12] === '0' && body[15] === '0' && body[16] === '0' &&
            body[13] === E._.constantValueKeyId(o.id, 'typeId') &&
            body[14] === E._.constantValueKeyId(o.id, 'valueId')) {
            // The legacy record regenerates these two ids when it is read.
            body[0] = '14';
            body.length = 12;
            var oldName = original.nb, name = rec.nb;
            if (name[0] === '3' && name.length === 9 && name[1][0] === '1' &&
                name[5] === '0' && name[6] === '0' && name[7] === NIL && name[8] === '0' &&
                oldName[1][0] === '0' && (oldName[0] === '0' && oldName.length === 5 ||
                    oldName[0] === '1' && oldName.length === 7 && oldName[5] === '0' && oldName[6] === '0')) {
                name[0] = oldName[0];
                name[1][0] = oldName[1][0];
                name.length = oldName.length;
            }
            // Empty choice links in the older record use a different marker.
            if (SV(body[1][14]) === '{5006,0}' && SV(original.root[1][1][14]) === '{5004,0}') {
                body[1][14] = ['5004', '0'];
            }
        }
    }
    if (o.kind === 'Enum' && original && rec.nb[0] === '1' && rec.nb.length === 7 &&
        original.nb[0] === '3' && original.nb.length === 9) {
        // The older name block exposes the same properties of the enumeration.
        rec.nb[0] = original.nb[0];
        rec.nb[1][0] = original.nb[1][0];
        rec.nb.push.apply(rec.nb, original.nb.slice(7));
    }
    if (o.kind === 'Report' && rec.sig === '19/18>0/2' && original && original.sig === '20/19>0/2') {
        // The version-20 report adds an auxiliary variant form at the end.
        // The earlier body has the same positions for the common properties.
        var variantForm = text(kid(o.el, 'Properties'), 'AuxiliaryVariantForm');
        var variantId = variantForm ? ctx.ids[variantForm] : NIL;
        if (variantId) {
            rec.root[1][0] = '20';
            rec.root[1].push(variantId);
        } else notes.push(where + ': не найдена вспомогательная форма варианта ' + variantForm);
    }
    if (o.kind === 'StyleItem' && !ctx.ext) {
        var snapshotRefs = ctx.legacyStyleItems && ctx.legacyStyleItems[o.descriptorFile];
        var styleProps = kid(o.el, 'Properties'), styleEl = kid(styleProps, 'Value');
        var styleRefs = snapshotRefs || (original && E._.legacyStyleMembership(original));
        var styleType = text(styleProps, 'Type'), defaultStyle = styleRefs && CF_STYLE_VALUE_DEFAULTS[styleType];
        var supportsLegacyStyle = defaultStyle && (!styleEl ||
            SV(INV.styleValue(styleEl, ctx)) === SV(INV.styleValue(B.parseXml(defaultStyle), ctx)));
        if (snapshotRefs && (!supportsLegacyStyle || rec.sig !== '3/4')) {
            throw new Error(where + ': свойства не соответствуют старой записи из снимка.');
        }
        if (styleRefs && supportsLegacyStyle && rec.sig === '3/4') {
            tree = ['1', ['1', tree[1][1], legacyMembershipCells(styleRefs), legacyNameCells(o.id, rec.nb)], '0'];
        }
    }
    if (o.kind === 'StyleItem' && original) {
        var previousColor = getAt(original.root, '.1.2.3'), color = getAt(rec.root, '.1.2.3');
        if (getAt(original.root, '.1.2.1') === '9cd510c7-abfc-11d4-9434-004095e12fc7' &&
            getAt(rec.root, '.1.2.1') === '9cd510c7-abfc-11d4-9434-004095e12fc7' &&
            Array.isArray(previousColor) && previousColor.length === 4 && previousColor[0] === '4' &&
            Array.isArray(color) && color.length === 3 && color[0] === '3') {
            setAt(rec.root, '.1.2.3', ['4', color[1], color[2], color[1]]);
        }
    }
    var base = R().dirs[o.kind] + '/' + o.name;
    writeMembers(ctx, o.kind, tree, o.el, o.src, o.name, o.kind + '.' + o.name, base, notes, where, original);
    if (ctx.onCfDescriptor) {
        if (o.kind === 'BusinessProcess') writeFlowchart(ctx, o.id + '.7', base + '/Ext/Flowchart', notes);
        return tree;
    }
    checkBuildNotes(ctx.checkNotes, notes);
    writeModules(ctx, o.kind, o.id, base, notes, where);
    /* what the kind keeps in <id>.0: a common form's content, a common template's, a common picture's */
    if (o.kind === 'CommonForm') formContent(ctx, o.id, base + '/Ext/', o.kind + '.' + o.name, notes, where, belong === '1');
    if (o.kind === 'CommonTemplate') {
        var templateType = kid(kid(o.el, 'Properties'), 'TemplateType');
        var effectiveType = templateType ? text(templateType) : belong === '0' ? CF_OBJECT_DEFAULTS.CommonTemplate.TemplateType : '';
        templateContent(ctx, o.id, effectiveType, base + '/', o.name, notes, where);
    }
    if (o.kind === 'CommonPicture') pictureStream(ctx, o.id, base + '/Ext/', notes, where);
    var languageStream = o.kind === 'Language' && o.id + '.0';
    if (languageStream && ctx.extensionStreamHashes?.[languageStream]) {
        // An empty language stream has no XML sidecar or version index entry.
        var emptyLanguage = new Uint8Array(0);
        var packedLanguage = (ctx.deflateExtension || configurationDeflater(true))(emptyLanguage);
        var languageHash = req('node:crypto').createHash('sha256').update(packedLanguage).digest('hex');
        if (languageHash === ctx.extensionStreamHashes[languageStream]) ctx.streams.push({ name: languageStream, bytes: emptyLanguage });
    }
    if (o.kind === 'Style') writeStyle(ctx, o.id, base + '/Ext/Style.xml', notes);
    if (o.kind === 'BusinessProcess') writeFlowchart(ctx, o.id + '.7', base + '/Ext/Flowchart', notes);
    if (o.kind === 'WSReference') writeWebServiceDefinition(ctx, o.id, base + '/Ext/');
    if (o.predefined) writePredefined(ctx, o, base, notes);
    else if (PREDEFINED_STREAM[o.kind]) {
        var predefinedName = o.id + PREDEFINED_STREAM[o.kind].suffix;
        var readPredefined = ctx.originalExtensionRecord || ctx.originalRecord;
        var previousPredefined = readPredefined && readPredefined(predefinedName);
        // A binary can store an empty stream without a Predefined.xml sidecar.
        if (E._.emptyPredefined(o.kind, previousPredefined)) ctx.streams.push({ name: predefinedName, text: B.brace(previousPredefined) });
        // Fresh catalog imports into an extension on 8.5.4 require the sidecar.
        else if (!(ctx.freshExtensionImport && ctx.profile === '854' && o.kind === 'Catalog') &&
            (!ctx.ext || o.kind !== 'ChartOfAccounts' && o.kind !== 'ChartOfCalculationTypes') &&
            ctx.indexedPropertyStreams.get(where + '.Predefined') === predefinedName) writePredefined(ctx, o, base, notes, true);
    }
    if (o.kind === 'ExchangePlan') exchangeContentStream(ctx, o.id, base, notes);
    if (o.kind === 'AccumulationRegister') aggregateStream(ctx, o, base, notes);
    additionalIndexStream(ctx, o, base, notes);
    if (o.kind === 'ScheduledJob') scheduleStream(ctx, o.id, base, notes);
    if (o.kind === 'Interface' && ctx.files[base + '/Ext/Interface.bin'] != null) {
        ctx.streams.push({ name: o.id + '.0', bytes: asBytes(ctx.files[base + '/Ext/Interface.bin']) });
    }
    if (o.kind === 'XDTOPackage' && ctx.files[base + '/Ext/Package.bin'] != null) {
        ctx.streams.push({ name: o.id + '.0', bytes: asBytes(ctx.files[base + '/Ext/Package.bin']) });
    }
    writeHelp(ctx, o.id + (HELP_SUFFIX[o.kind] || '.1'), base + '/Ext/', notes, o.kind + '.' + o.name);
    if (o.kind === 'Subsystem') writeCommandInterface(ctx, o.id + '.1', base + '/Ext/CommandInterface.xml', notes, where);
    if (o.kind === 'Role' && ctx.files[base + '/Ext/Rights.xml'] != null) {
        var rightsFile = base + '/Ext/Rights.xml', rightsName = o.id + '.0', rightsXml = asString(ctx.files[rightsFile]);
        var readOriginal = ctx.originalExtensionRecord || ctx.originalRecord;
        var originalRights = readOriginal && readOriginal(rightsName), rightsNotes = [];
        var unchanged = ctx.ext && originalRights && E._.rightsXml(ctx.exportCtx, originalRights, rightsNotes, where, belong === '0') === rightsXml && !rightsNotes.length;
        var rights = unchanged ? originalRights : rightsStream(ctx, rightsXml, notes, where, belong === '1');
        if (!unchanged && !ctx.ext && (ctx.lineNumberRights?.[rightsFile] || originalRights)) {
            var saved = ctx.lineNumberRights?.[rightsFile];
            var defaultAttributes = rights[4] === '0' || rights[4] === '1';
            var omitted = saved || (Array.isArray(originalRights?.[1]) ? originalRights[1].slice(1).filter(function (row) {
                return E._.hiddenRoleRight(row, ctx.exportCtx.names, defaultAttributes) ||
                    E._.staleConfigurationRoleRight(row, ctx.exportCtx.names);
            }) : []);
            var explicit = new Set(rights[1].slice(1).filter(function (entry) {
                return entry[0][3]?.[1] === '03f171e8-326f-41c6-9fa5-932a0b12cddf';
            }).map(function (entry) { return entry[0][1] + ':' + entry[0][3][0]; }));
            omitted.forEach(function (row) {
                if (E._.staleConfigurationRoleRight(row, ctx.exportCtx.names)) {
                    var previous = rights[1].slice(1), candidate = rights.slice(), diagnostics = [];
                    var replacement = previous.filter(function (old) {
                        return old[0][1] !== row[0][1] || old[0][2] !== '0';
                    }).concat([row]);
                    candidate[1] = [String(replacement.length)].concat(replacement);
                    var projected = E._.rightsXml(ctx.exportCtx, candidate, diagnostics, where, false);
                    var before = E._.rightsXml(ctx.exportCtx, rights, diagnostics, where, false);
                    if (!diagnostics.length && projected === before) rights[1] = candidate[1];
                    else if (saved) notes.push(where + ': скрытые права конфигурации меняют видимые права');
                    return;
                }
                if (!E._.hiddenRoleRight(row, ctx.exportCtx.names, defaultAttributes)) {
                    notes.push(where + ': некорректная запись скрытого права в снимке');
                    return;
                }
                var h = row[0];
                if (!explicit.has(h[1] + ':' + h[3][0])) rights[1].push(row);
            });
            rights[1][0] = String(rights[1].length - 1);
        }
        var unresolved = ctx.unresolvedRoleRights?.[rightsFile];
        if (unresolved) {
            unresolved.forEach(function ([index, row]) {
                if (!Number.isSafeInteger(index) || index < 0 || index >= rights[1].length ||
                    (ctx.ext && !ctx.parentPrepared) || !E._.unresolvedRoleRight(row, ctx.ext) ||
                    ctx.exportCtx.names[row[0][1]] || ctx.exportCtx.types[row[0][1]]) {
                    throw new Error(where + ': некорректная запись прав на отсутствующий объект в снимке');
                }
                rights[1].splice(index + 1, 0, row);
            });
            rights[1][0] = String(rights[1].length - 1);
        }
        var roleLayout = ctx.cfRoleLayouts?.[rightsName];
        if (roleLayout) {
            var candidate = req('./v8-record-layout.js').restoreCfRoleLayout(rights, roleLayout);
            if (candidate && matchesCfRecord(ctx, rightsName, candidate)) {
                var diagnostics = [], detached = unresolved && new Set(unresolved.map(function (entry) { return B.brace(entry[1]); }));
                var projection = { ...ctx.exportCtx, compat: ctx.configCompatibility };
                var verifyDetached = detached && function (entry) {
                    if (!detached.has(B.brace(entry[1]))) diagnostics.push(where + ': незаписанная строка прав в проекции');
                };
                if (!roleLayout.rights && !roleLayout.version && !roleLayout.restrictionOrder && !roleLayout.emptyRestrictions && !roleLayout.emptyGeneralConditions ||
                    E._.rightsXml(projection, candidate, diagnostics, where, false, null, verifyDetached) ===
                    E._.rightsXml(projection, rights, diagnostics, where, false, null, verifyDetached) && !diagnostics.length) rights = candidate;
            }
        }
        ctx.streams.push({ name: rightsName, text: B.brace(rights) });
    }
    return tree;
}

/* a member's element in its object's file: from the line of its uuid to its closing tag */
function elementSrc(src, uuid) {
    var lines = String(src).replace(/^﻿/, '').split(/(\r\n|\n)/), i = 0;
    while (i < lines.length && lines[i].indexOf('uuid="' + uuid + '"') < 0) i += 2;
    if (i >= lines.length) return '';
    var opening = /^([ \t]*)<([^\s>]+)/.exec(lines[i]);
    if (!opening) return '';
    var closing = opening[1] + '</' + opening[2] + '>';
    for (var j = i; j < lines.length; j += 2) if (lines[j] === closing) return lines.slice(i, j + 1).join('');
    return lines.slice(i).join('');
}
/* the groups of a record by the tags of their classes: the first of each tag */
function groupsOf(tree, tags) {
    var out = {};
    (function walk(v, d) {
        if (!Array.isArray(v) || d > 6) return;
        v.forEach(function (y) { if (isGroup(y)) { var t = tags[y[0]]; if (t && !out[t]) out[t] = y; } else walk(y, d + 1); });
    })(tree, 0);
    return out;
}
/* a property of the XML the shape's rules hold as a constant of another value: the shape cannot write it
 * (8.3's newer form descriptor knows no comment or form type, Tormozit) */
function constMismatch(ctx, kind, tree, el) {
    var rec = E._.recordOf(tree, null, false), Rk = rec && kindRules(ctx.fmt, kind, rec.sig, ctx), props = kid(el, 'Properties');
    if (!Rk || !props) return false;
    return props.kids.some(function (p) {
        var rule = Rk.props[p.name];
        if (!rule || rule.conv !== 'const' || typeof rule.value !== 'string') return false;
        if (p.kids.length) return rule.value === '<' + p.name + '/>';
        var xml = '<' + p.name + (p.text.trim() ? '>' + p.text.trim() + '</' + p.name + '>' : '/>');
        return xml !== rule.value;
    });
}
function propTags(el, ctx, kind, belong) {
    var p = kid(el, 'Properties'), properties = p ? p.kids : [];
    // Migration policies are written after the descriptor shape has been selected.
    if (ctx?.ext && ctx.profile === '854') properties = properties.filter(function (k) {
        return k.name !== 'ActionOnConfigurationObjectMissing' &&
            !(k.name === E._.EXTENSION_CHANGE_ACTION && belong === '1' && Object.hasOwn(E._.EXTENSION_CHANGE_RECORDS, kind));
    });
    var tags = properties.map(function (k) { return k.name; });
    tags.empty = properties.filter(function (k) { return !k.kids.length && !k.text.trim(); }).map(function (k) { return k.name; });
    return tags;
}
function belongOf(ctx, el) { return ctx.ext && text(kid(el, 'Properties'), 'ObjectBelonging') === 'Adopted' ? '1' : '0'; }
/* one record of a kind from its skeleton: name block, InternalInfo, properties */
function recordFor(ctx, kind, el, src, owner, notes, where, ownerKind, original, contentBase) {
    var tree, modern = false, adoptedPresentation = false;
    var props = kid(el, 'Properties');
    if (kind === 'Form') {
        var ordinary = text(props, 'FormType') === 'Ordinary';
        var ownExtensionForm = ctx.ext && belongOf(ctx, el) === '0';
        var mode = text(props, 'UseInInterfaceCompatibilityMode');
        adoptedPresentation = ctx.ext && ctx.fmt === '85' && !ownExtensionForm && !ordinary && !!kid(props, 'ExtendedPresentation');
        modern = EXTERNAL_DATA_FORM_OWNERS[ownerKind] && ctx.fmt === '85' && !ordinary || modernFormDescriptor(ctx, el) || ctx.ext && ctx.fmt === '85' && !ordinary &&
            (ownExtensionForm && DIRECT_FORM_OWNERS[ownerKind] || mode && (!ownExtensionForm || mode !== 'Any'));
    }
    if (kind === 'Form' && DIRECT_FORM_OWNERS[ownerKind] && (!ctx.ext || belongOf(ctx, el) === '0')) {
        // These metadata classes store the form descriptor directly.
        // Their own managed CFE forms use record 13 on 8.3 and record 14 on 8.5.
        // Ordinary forms retain the older descriptor.
        var name = ['3', ['1', '0', NIL], S(''), ['0'], S(''), '0', '0', NIL, '0'];
        var purposes = EXTERNAL_DATA_FORM_OWNERS[ownerKind] && !ordinary
            ? ['2', [S('#'), PURPOSE, '1'], [S('#'), PURPOSE, '2']] : ['0'];
        var body = [modern ? '14' : '13', name, '0', '1', purposes];
        if (modern) body.push('0');
        tree = ['1', body, '0'];
    } else if (ctx.freshExtensionImport && DIRECT_MEMBER_COMMAND.test(kind) && belongOf(ctx, el) === '1') {
        tree = ownRecordSeed(kind, ctx.fmt, '1');
    } else if ((!ctx.ext || belongOf(ctx, el) === '0') && (ownerKind === 'ExchangePlan/TabularSection' || /^(BusinessProcess|Task|ChartOfAccounts|ChartOfCalculationTypes|ChartOfCharacteristicTypes)\/TabularSection$/.test(ownerKind)) && /\/Attribute$/.test(kind)) {
        // These sections share the catalog's 8/5 tabular attribute record.
        tree = skeleton(ctx.fmt, 'Catalog/Attribute', '0', ctx.holdout, notes, where, propTags(el), '8/5>27/23>2/3');
    } else if (!ctx.ext && ctx.fmt === '83' && kind === 'Enum/EnumValue' && !kid(kid(el, 'Properties'), 'Color')) {
        tree = ownRecordSeed(kind, ctx.fmt);
        // A newer value record can store the default color without exporting it.
        var originalColor = original && getAt(original.root, '.0.2');
        if (original && original.sig === '1/3' && JSON.stringify(originalColor) === DEFAULT_ENUM_VALUE_COLOR) {
            tree[0][0] = '1';
            tree[0].push(JSON.parse(DEFAULT_ENUM_VALUE_COLOR));
        }
    } else {
        // The shorter register attribute cannot store a true MarkNegatives flag.
        var signature;
        if (kind === 'Catalog/Attribute' && ownerKind === 'Catalog') {
            // The catalog record carries fill settings, including for adopted attributes.
            signature = '6/8>27/23>2/3';
        }
        if (ctx.ext && kind === 'Document/Attribute' && ownerKind === 'Document') {
            signature = '6/7>27/23>2/3';
        }
        if (ctx.ext &&
            kind === 'ChartOfCalculationTypes/Attribute' && ownerKind === 'ChartOfCalculationTypes') {
            // The plan attribute has a settings tail that the tabular attribute omits.
            signature = '4/7>27/23>2/3';
        }
        if (kind === 'ChartOfCharacteristicTypes/Attribute' && ownerKind === 'ChartOfCharacteristicTypes' &&
            ctx.ext && belongOf(ctx, el) === '1') {
            signature = '3/8>27/23>2/3';
        }
        if (kind === 'InformationRegister/Resource' && ctx.importExtensionXml && ctx.profile === '854') {
            signature = '8/7>27/23>2/3';
        }
        if (kind === 'AccumulationRegister/Attribute' && text(kid(el, 'Properties'), 'MarkNegatives') === 'true') {
            signature = '4/6>27/23>2/3';
        }
        if (ctx.fmt === '85' && kind === 'Enum/EnumValue') {
            var color = text(kid(el, 'Properties'), 'Color');
            if (color && color !== 'auto') signature = '1/3';
        }
        var belong = belongOf(ctx, el);
        tree = skeleton(ctx.fmt, kind, belong, ctx.holdout, notes, where, propTags(el, ctx, kind, belong), signature);
        if (tree && adoptedPresentation && E._.recordOf(tree, null, false)?.sig === '1/2>0/3>13/5') modern = true;
        if (tree && modern) upgradeFormDescriptor(tree);
        /* an ordinary form keeps the older descriptor {13, name, 0, 0, …}: the newer one is a managed form's
         * (Tormozit: 221 ordinary forms of its processors) */
        if (tree && kind === 'Form' && !modern) {
            var oc = E._.headPath(tree, null), ob = oc && oc[oc.length - 2];
            if (ob && ob[0] === '14' && ob.length === 6) {
                var previous = ctx.fmt === '83' && ob[5] === '0' && ctx.originalRecord && ctx.originalRecord(el.attrs.uuid);
                var oldBody = previous && E._.formDescriptorBody({ root: previous, id: el.attrs.uuid });
                if (ordinary || constMismatch(ctx, kind, tree, el) || oldBody && oldBody[0] === '13' && oldBody.length === 5) {
                    ob[0] = '13';
                    ob.pop();
                }
            }
        }
        /* an extension's form of these classes is stored directly too, as in its configuration:
         * a wrapped descriptor makes the platform refuse the whole extension («Ошибка формата потока») */
        if (tree && kind === 'Form' && ctx.ext && DIRECT_FORM_OWNERS[ownerKind]) {
            var direct = E._.headPath(tree, null), inner = direct && direct[direct.length - 2];
            if (inner && /^1[34]$/.test(inner[0]) && tree[1] !== inner) tree = ['1', inner, '0'];
        }
    }
    if (!tree) return null;
    if (ctx.freshExtensionImport && ctx.profile === '854' && kind === 'Form' && ownerKind === 'DataProcessor' &&
        !ordinary && belongOf(ctx, el) === '1' && tree[1]?.[0] === '0' && tree[1].length === 2) {
        // The importer wraps the adopted managed form descriptor of a data processor.
        tree[1] = ['1', ['0', tree[1][1], ['0']]];
    }
    if (!ctx.ext && kind === 'Document/Attribute' && ownerKind === 'Document' &&
        tree[0]?.[0] === '8' && tree[0].length === 5) {
        // A document attribute has the fill settings tail; the tabular attribute omits it.
        tree[0][0] = '6';
        tree[0].push('0', ['1', NIL]);
    }
    var ownedTemplate = kind === 'Template' && belongOf(ctx, el) === '0';
    if (ctx.profile === '854' && kind === 'Template' && (ownedTemplate || ctx.freshExtensionImport ||
        text(kid(el, 'Properties'), 'TemplateType') === 'AnalyticsSystemSchema')) {
        upgradeTemplateDescriptor(tree, kind, ownedTemplate);
    }
    var rec = E._.recordOf(tree, null, false);
    if (!rec) { notes.push(where + ': в скелете нет блока имени'); return null; }
    rec.root = tree;
    writeHead(ctx, kind, rec, el, notes, where, contentBase);
    if (kind.endsWith('/Command') && (ctx.freshExtensionImport || belongOf(ctx, el) === '0' || EXTERNAL_DATA_FORM_OWNERS[ownerKind])) {
        var body = tree[0] && tree[0][1];
        if (Array.isArray(body) && body[0] === '0') body = body[3];
        var link = Array.isArray(body) && body[1];
        if (Array.isArray(link) && link[0] === '2' && link[2] === MEMBER_COMMAND_CLASS) link[1] = el.attrs.uuid;
    }
    writeInternal(ctx, kind, rec, el, src, owner, notes, where);
    if (kind === 'Form' && contentBase && ctx.files[contentBase + '/Ext/Form.bin'] != null) {
        // An adopted ordinary form can omit FormType in the native descriptor.
        var ordinaryBody = E._.formDescriptorBody(rec);
        if (ordinaryBody) ordinaryBody[3] = '0';
    }
    writeProps(ctx, kind, rec, el, src, notes, where);
    if (kind === 'Form') {
        upgradeImportedOwnedForm(ctx, kind, rec, notes, where);
        preserveCfLegacyForm(ctx, el.attrs.uuid, tree);
    }
    if (ctx.freshMetadataImport && !ctx.retainIndexedVersions && kind === 'Catalog/Attribute' &&
        ownerKind === 'Catalog' && belongOf(ctx, el) === '0' && !kid(props, 'FillValue')) {
        // The importer stores an empty string for an omitted fill value, even for a non-string type.
        var fillRule = kindRules(ctx.fmt, kind, rec.sig, ctx)?.props.FillValue;
        if (fillRule) setAt(rec.root, fillRule.path, [S('S'), S('')]);
    }
    if (kind === 'InformationRegister/Resource' && ctx.importExtensionXml && ctx.profile === '854' &&
        rec.nb[5] === '1' && !kid(kid(el, 'Properties'), 'DataHistory')) {
        // The importer leaves data history disabled in the absence of a check.
        setAt(rec.root, kindRules(ctx.fmt, kind, rec.sig, ctx).props.DataHistory.path, '0');
    }
    if (ctx.freshExtensionImport && kind === 'Catalog/Attribute' && ownerKind === 'Catalog/TabularSection' &&
        rec.nb[5] === '1' && rec.sig === '8/5>27/23>2/3') {
        // Fresh imports initialize unchecked properties of inherited table columns separately.
        var attributeRules = kindRules(ctx.fmt, kind, rec.sig, ctx).props;
        if (!kid(props, 'ChoiceParameterLinks')) setAt(rec.root, attributeRules.ChoiceParameterLinks.path, ['5006', '0']);
        if (!kid(props, 'DataHistory')) setAt(rec.root, attributeRules.DataHistory.path, '0');
        if (!kid(props, 'Type')) {
            var defaultType = B.parseXml('<Type>' + CF_DEFAULT_STRING_TYPE + '</Type>');
            setAt(rec.root, attributeRules.Type.path, INV.type(defaultType, ctx, notes, where));
        }
        if (ctx.profile !== '854') {
            var nb = rec.nb, stateEnd = 7 + 2 * +nb[6];
            if (nb[0] === '1' && nb.length === stateEnd) {
                nb[0] = '3';
                nb.push(NIL, '0');
            } else if (nb[0] === '2' && nb.length === stateEnd + 1) {
                nb[0] = '3';
                nb.push('0');
            }
        }
    }
    if (ctx.importExtensionXml && ctx.profile === '854' && kind === 'Enum/EnumValue' &&
        rec.nb[5] === '1' && rec.sig === '0/2') {
        // An inherited value still has the platform's automatic color in its binary record.
        tree[0][0] = '1';
        tree[0].push(JSON.parse(DEFAULT_ENUM_VALUE_COLOR));
    }
    if (!ctx.importExtensionXml && adoptedPresentation && ctx.profile === '854' && rec.sig === '1/2>0/3>14/6' &&
        !kid(props, E._.EXTENSION_CHANGE_ACTION)) writeExtensionChangeAction(kind, rec, 'Warning', notes, where);
    if (kind === 'Table') tree[1][44][2] = tree[1][44][1];
    if (kind === 'ExternalDataSource/Function') tree[0][3][2] = tree[0][3][1];
    if (kind === 'DimensionTable') {
        var body = tree[1];
        var memberId = E._.constantValueKeyId(el.attrs.uuid, 'member-unique-name');
        var parentId = E._.constantValueKeyId(el.attrs.uuid, 'parent-unique-name');
        body[14][2][2][1] = memberId;
        body[28] = parentId;
        body[31][0][1][1][1][1][2] = memberId;
        body[32][0][1][1][1][1][2] = parentId;
        body[32][0][1][1][2][1][1] = body[6];
    }
    if (kind === 'DataProcessor/Attribute' && original && original.sig === rec.sig &&
        !kid(kid(el, 'Properties'), 'FillValue')) {
        var rule = R().kinds[ctx.fmt]?.[kind]?.[rec.sig]?.props.FillValue;
        var previous = rule && getAt(original.root, rule.path);
        if (Array.isArray(previous) && previous.length === 2 && isStr(previous[0]) && previous[0].s === 'S' &&
            isStr(previous[1]) && previous[1].s === '') {
            // The dump can omit the native empty string in a data processor attribute.
            var current = getAt(tree, rule.path);
            setAt(tree, rule.path, previous);
            if (JSON.stringify(tree) !== JSON.stringify(original.root)) setAt(tree, rule.path, current);
        }
    }
    return tree;
}
/* the members of a record: inline ones into its groups, forms and templates as streams of their own */
function writeMembers(ctx, kind, tree, el, src, ownerName, full, base, notes, where, original) {
    var co = kid(el, 'ChildObjects');
    if (!co || !co.kids.length) return;
    var RR = R(), groups = groupsOf(tree, RR.memberTags[kind] || {});
    co.kids.forEach(function (c) {
        var tag = c.tag, g = groups[tag];
        if (!g) { notes.push(where + ': нет группы членов ' + tag); return; }
        var mwhere = where + '.' + tag + '.';
        if (c.attrs.uuid) {
            var mkind = kind.split('/')[0] + '/' + tag, msrc = elementSrc(src, c.attrs.uuid), mname = text(kid(c, 'Properties'), 'Name');
            var originalValue = original && (tag === 'EnumValue' || mkind === 'DataProcessor/Attribute') &&
                E._.recordOf(original.root, c.attrs.uuid, true);
            var item = recordFor(ctx, mkind, c, msrc, ownerName, notes, mwhere + mname, kind, originalValue);
            if (!item) return;
            writeMembers(ctx, kind + '/' + tag, item, c, msrc, mname, full + '.' + tag + '.' + mname, base, notes, mwhere + mname);
            g.push(item); g[1] = String(g.length - 2);
            if (tag === 'Command') writeModule(ctx, base + '/Commands/' + mname + '/Ext/CommandModule.bsl', c.attrs.uuid + '.2');
            return;
        }
        /* in a stream of its own */
        var name = c.text.trim(), dir = RR.memberDirs[tag], mbase = base + '/' + dir + '/' + name, fsrc = ctx.files[mbase + '.xml'];
        if (!dir || fsrc == null) { notes.push(mwhere + name + ': нет файла ' + mbase + '.xml'); return; }
        fsrc = descriptorSource(fsrc);
        var fel = kid(B.parseXml(fsrc), tag);
        if (!fel) { notes.push(mwhere + name + ': в файле нет ' + tag); return; }
        var nestedOwner = tag === 'DimensionTable' ? full.split('.')[1] + '.' + ownerName : ownerName;
        var mt = recordFor(ctx, tag, fel, fsrc, nestedOwner, notes, mwhere + name, kind, undefined, mbase);
        if (!mt) return;
        var hasMembers = RR.memberTags[tag] && tag !== 'Form' && tag !== 'Template';
        if (hasMembers) {
            writeMembers(ctx, tag, mt, fel, fsrc, name, full + '.' + tag + '.' + name, mbase, notes, mwhere + name);
        }
        if (tag === 'Recalculation') writeModules(ctx, tag, fel.attrs.uuid, mbase, notes, mwhere + name);
        if (!ctx.onCfDescriptor && EXTERNAL_DATA_FORM_OWNERS[tag]) {
            writeModules(ctx, tag, fel.attrs.uuid, mbase, notes, mwhere + name);
            writeHelp(ctx, fel.attrs.uuid + '.0', mbase + '/Ext/', notes, full + '.' + tag + '.' + name);
        }
        restoreIndexedObjectDescriptor(ctx, fel.attrs.uuid, tag, mt);
        mt = restoreCfLegacyDescriptor(ctx, fel.attrs.uuid, tag, mt);
        emitMetadataDescriptor(ctx, fel.attrs.uuid, mt);
        g.push(fel.attrs.uuid); g[1] = String(g.length - 2);
        if (ctx.onCfDescriptor) return;
        if (tag === 'Form') {
            formContent(ctx, fel.attrs.uuid, mbase + '/Ext/', full + '.Form.' + name, notes, mwhere + name, belongOf(ctx, fel) === '1');
            writeHelp(ctx, fel.attrs.uuid + '.1', mbase + '/Ext/', notes, full + '.Form.' + name);
        }
        else if (tag === 'Subsystem') {
            writeHelp(ctx, fel.attrs.uuid + HELP_SUFFIX.Subsystem, mbase + '/Ext/', notes, full + '.Subsystem.' + name);
            writeCommandInterface(ctx, fel.attrs.uuid + '.1', mbase + '/Ext/CommandInterface.xml', notes, full + '.' + tag + '.' + name);
        }
        else if (tag === 'Template') templateContent(ctx, fel.attrs.uuid, text(kid(fel, 'Properties'), 'TemplateType'), mbase + '/', name, notes,
            full.split('.').slice(0, 2).join('.'));
        else if (!hasMembers) notes.push(mwhere + name + ': член ' + tag + ' пока не собирается');
    });
}
/* Reuse the binary export's resolved metadata for compiling one exported form. */
function formCaptureContext(source, ids, types) {
    var ownTypes = Object.create(null), refOf = Object.create(null), masterDimensions = Object.create(null);
    Object.entries(types).forEach(function ([name, id]) { ownTypes['cfg:' + name] = id; });
    Object.entries(R().platformTypes || {}).forEach(function ([id, type]) { ownTypes[type[1]] ||= id; });
    Object.entries(source.refTypes || {}).forEach(function ([id, type]) {
        if (source.names[id]) refOf[source.names[id]] = type.replace(/^([^.]+)Ref\./, '$1.');
    });
    Object.entries(source.definedRefs || {}).forEach(function ([name, refs]) {
        if (refs.length === 1) refOf[name] = refs[0].replace(/^([^.]+)Ref\./, '$1.');
    });
    Object.entries(source.owners || {}).forEach(function ([id, owners]) {
        if (owners.length === 1 && source.names[id]) refOf[source.names[id] + '.Owner'] = owners[0];
    });
    Object.entries(ids).forEach(function ([name, id]) {
        if (!source.masters?.[id]) return;
        var position = name.indexOf('.Dimension.');
        if (position >= 0) (masterDimensions[name.slice(0, position)] ||= []).push(name.slice(position + '.Dimension.'.length));
    });
    var context = { fmt: source.fmt, profile: source.profile, declaredCompatibility: source.compat, ids: ids,
        exportCtx: source, ownTypes: ownTypes, refOf: refOf, masterDimensions: masterDimensions,
        predefinedIds: new Map(Object.entries(source.predefined || {}).map(function ([id, name]) { return [name, id]; })),
        metadataMemberTypes: source.metadataMemberTypes, recordSetTypes: source.recordSetTypes, retainIndexedVersions: true };
    context.templateReferences = templateReferencesOf(context, source.compat, types);
    return context;
}

/* a managed form's content (<id>.0) by the form builder, its help (<id>.1) */
function formContent(ctx, id, fdir, full, notes, where, adopted) {
    var binary = ctx.files[fdir + 'Form.bin'];
    if (binary != null) {
        ctx.streams.push({ name: id + '.0', bytes: asBytes(binary), raw: true });
        return;
    }
    var xml = ctx.files[fdir + 'Form.xml'];
    if (xml == null) return;
    var mod = ctx.files[fdir + 'Form/Module.bsl'];
    var owner = /^ExternalDataSource\./.test(full) ? full.slice(0, full.lastIndexOf('.Form.')) : full.split('.').slice(0, 2).join('.');
    function pathOwner(type) {
        if (UUID.test(type || '') && ctx.exportCtx.types[type]) type = 'cfg:' + ctx.exportCtx.types[type];
        if (/^cfg:DefinedType\./.test(type || '')) return referenceTarget(ctx, type.slice(4));
        var external = /^cfg:ExternalDataSource(Table|CubeDimensionTable|Cube)(?:Object|Ref|RecordSet|RecordManager)\.(.+)$/.exec(type || '');
        if (external) {
            var names = external[2].split('.');
            var source = 'ExternalDataSource.' + names[0];
            if (external[1] === 'Table') return source + '.Table.' + names[1];
            var cube = source + '.Cube.' + names[1];
            return external[1] === 'Cube' ? cube : cube + '.DimensionTable.' + names[2];
        }
        var m = /^cfg:(\w+?)(?:Object|Ref|RecordSet|RecordManager)\.(.+)$/.exec(type || '');
        return m && R().dirs[m[1]] ? m[1] + '.' + m[2] : owner;
    }
    var parentCommands = adopted && ctx.parentPrepared?.formCommands?.[full];
    var parentCommandIds = parentCommands && Object.fromEntries(Object.entries(parentCommands).map(function (entry) { return [entry[1], entry[0]]; }));
    var parentAttributeNames = adopted && ctx.parentPrepared?.formAttributeNames?.[full];
    var parentAttributeIds = parentAttributeNames && Object.fromEntries(Object.entries(parentAttributeNames).map(function (entry) { return [entry[1], entry[0]]; }));
    var built = FB.buildForm(asString(xml), {
        parentCommandIds: parentCommandIds,
        parentAttributeIds: parentAttributeIds,
        parentAttributeTypes: adopted && ctx.parentPrepared?.formAttributeTypes?.[full],
        parentAttributeMembers: ctx.parentPrepared?.formAttributeMembers,
        parentTableSources: adopted && ctx.parentPrepared?.formTableSources?.[full],
        importExtensionXml: ctx.importExtensionXml,
        checkListQuery: ctx.checkListQuery,
        onQueryWarning: function (message) { ctx.queryWarnings.push(where + ': ' + message); },
        freshExtensionImport: ctx.freshExtensionImport,
        keepLostSources: ctx.retainIndexedVersions,
        preserveOmittedGroupBehavior: ctx.freshExtensionImport && !adopted && ctx.indexedExtensionVersions?.has(id + '.0'),
        format: ctx.fmt, v854: ctx.profile === '854', compat: ctx.declaredCompatibility, configuration: true, configurationId: ctx.configurationId, parseXml: B.parseXml, objectName: owner,
        module: mod != null ? asString(mod).replace(/^﻿/, '') : '',
        parentMainType: ctx.ext && ctx.parentPrepared && ctx.parentPrepared.formMainTypes && (ctx.parentPrepared.formMainTypes[full] || []).length === 1 ? ctx.parentPrepared.formMainTypes[full][0] : undefined,
        templateReferences: ctx.templateReferences,
        detachedFormFields: ctx.detachedFormFields?.[fdir + 'Form.xml'],
        pattern: function (el, note) { return B._.pattern(el, ctx.ownTypes, note); },
        typeId: function (name) { return ctx.ownTypes[name]; },
        memberId: function (n, parent, chain, type) {
            var path = chain || (parent ? [parent] : []);
            if (type === 'cfg:ConstantsSet' && !path.length) return ctx.ids['Constant.' + n];
            var object = pathOwner(type);
            return object && memberOf(ctx, object, path, n);
        },
        pictureId: function (n) { return ctx.ids['CommonPicture.' + n]; },
        styleId: function (n) { return ctx.ids['StyleItem.' + n]; },
        paletteId: function (n) { return ctx.ids['PaletteColor.' + n]; },
        refId: function (n) { return ctx.ids[n]; },
        recordSetType: function (id, registerObject) { return E._.formRecordSetType(ctx.recordSetTypes, ctx.exportCtx.names, id, registerObject); },
        metadataMemberType: function (id) { return ctx.metadataMemberTypes?.[id]; },
        interfaceCommand: function (n) {
            var command = /^(InformationRegister\.[^.]+)\.StandardCommand\.OpenByValue\.([^.]+)$/.exec(n);
            if (!command) return null;
            var dimensions = ctx.masterDimensions[command[1]], index = dimensions ? dimensions.indexOf(command[2]) : -1;
            return index < 0 ? null : [String(3 + index), ctx.ids[command[1]]];
        },
        standardCode: function (n, type) {
            if (n === 'Filter' && /^cfg:(?:Information|Accounting)RegisterRecordSet\./.test(type || '')) return '-60001';
            var object = pathOwner(type);
            return object && standardAttributeCode(object.split('.')[0], n);
        },
        designRef: function (n) { return designReference(ctx, n); },
        file: function (rel) { var b = ctx.files[fdir + 'Form/' + rel]; return b != null ? asBytes(b) : null; }
    });
    built.notes.forEach(function (m) { notes.push(where + ': ' + m); });
    if (built.text) {
        if (built.hasDynamicListServerState) ctx.hasDynamicListServerState = true;
        var stream = id + '.0', text = String(built.text).replace(/^﻿/, '');
        var appearance = built.tree?.[3];
        if (ctx.fmt === '83' && ctx.cfEmptyFormSettingsStreams?.has(stream) &&
            Array.isArray(appearance) && appearance.at(-1)?.b64 === FB.emptyFormSettings('83', true).b64) {
            var originalSettings = appearance.at(-1);
            appearance[appearance.length - 1] = FB.emptyFormSettings('83', false);
            var candidate = FB.serializeForm(built.tree, true);
            if (matchesCfStreamText(ctx, stream, candidate)) text = candidate;
            else appearance[appearance.length - 1] = originalSettings;
        }
        var layout = ctx.cfFormLayouts?.[stream];
        if (layout) {
            var bytes = req('./v8-record-layout.js').restoreRecord(streamBytes(text), layout, null, ctx.exportCtx.types);
            var wanted = ctx.cfStreamDigests?.[stream]?.[0];
            if (bytes && wanted && req('node:crypto').createHash('sha256').update(bytes).digest('hex') === wanted) {
                ctx.streams.push({ name: stream, bytes: bytes, xmlPath: fdir + 'Form', xmlOwner: owner });
                return;
            }
        }
        ctx.streams.push({ name: stream, text: text, xmlPath: fdir + 'Form', xmlOwner: owner });
    }
}
/* The dump renames a native page's resource directory to _files. Preserve the
 * original alias only for a resource that the edited dump still references. */
function htmlPageAliases(ctx, id, dir) {
    var record = ctx.originalRecord && ctx.originalRecord(id + '.0');
    if (!record || record[0] !== '5') return null;
    var pages = new Map();
    for (var i = 0; i < +record[1]; i++) {
        var language = record[2 + 2 * i], content = record[3 + 2 * i];
        if (!isStr(language) || !content || typeof content.b64 !== 'string') continue;
        var aliases = new Map(), page = Buffer.from(content.b64, 'base64').toString('utf8');
        X._.htmlResourcePaths(page, function (folder, name) {
            if (!aliases.has(name)) aliases.set(name, folder);
            else if (aliases.get(name) !== folder) aliases.set(name, null);
        });
        if (aliases.size) pages.set(language.s, aliases);
    }
    if (!pages.size) return null;
    return function (language, page) {
        var aliases = pages.get(language);
        if (!aliases) return page;
        return X._.htmlResourcePaths(page, function (folder, file) {
            if (folder !== '_files') return folder;
            var alias = aliases.get(file), name = file;
            if (!alias || alias === folder) return folder;
            try { name = decodeURIComponent(file); } catch (err) { /* retain the literal name */ }
            return ctx.files[dir + 'Ext/Template/_files/' + name] == null ? folder : alias;
        });
    };
}

/* a template's content (<id>.0) by the external files' builder (web/v8-build.js) */
function originalSpreadsheetObjects(source, stream) {
    if (!source.has(stream)) return null;
    var bytes = Buffer.from(source.read(stream));
    try {
        if (bytes.toString('ascii', 0, 6) !== 'MOXCEL') {
            bytes = req('node:zlib').inflateRawSync(bytes, { maxOutputLength: 1 << 30 });
        }
        if (bytes.toString('ascii', 0, 6) !== 'MOXCEL') return null;
        return TX.spreadsheetEmbeddedObjects(TX.spreadsheetXml(bytes, { doc: true }));
    } catch (error) { return null; }
}
function templateContent(ctx, id, type, dir, name, notes, owner) {
    // An adopted template may name no type and hold no content of its own.
    if (!type && !['xml', 'txt', 'bin'].some(function (e) { return ctx.files[dir + 'Ext/Template.' + e] != null; })) return;
    if (type === 'GraphicalSchema') {
        writeFlowchart(ctx, id + '.0', dir + 'Ext/Template', notes);
        return;
    }
    /* a spreadsheet built ahead in a worker (web/v8-template-pool.js) with these very references; undefined builds it here */
    var c = type === 'SpreadsheetDocument' && ctx.templatePool ? ctx.templatePool.take(dir, name, notes) : undefined;
    var refs;
    if (c === undefined) {
        refs = templateRefs(ctx, id, type, dir);
        c = B._.templateStream(type, ctx.files, dir, name, notes, refs);
    }
    if (c == null) return;
    var streamName = id + '.0';
    var templateLayout = ctx.cfTemplateLayouts?.[streamName];
    if (templateLayout && c instanceof Uint8Array && (type === 'DataCompositionSchema' && ['dcs-xml', 'dcs-plain-xml'].includes(templateLayout.serializer) ||
        type === 'DataCompositionAppearanceTemplate' && templateLayout.serializer === 'appearance-template-xml' ||
        type === 'SpreadsheetDocument' && templateLayout.spreadsheet !== undefined ||
        (type === 'HTMLDocument' || type === 'BinaryData' || type === 'AddIn' || type === 'AnalyticsSystemSchema') && templateLayout.serializer === 'html-template')) {
        c = restoreCfRecordBytes(ctx, streamName, c, templateLayout) || c;
    }
    var spreadsheet = type === 'SpreadsheetDocument' && ctx.profile === '854';
    var geographical = type === 'GeographicalSchema';
    var expected = (spreadsheet || geographical) && ctx.extensionStreamHashes?.[streamName];
    var packed;
    if (expected) {
        var compress = ctx.deflateExtension || configurationDeflater(true);
        var compressMem8 = configurationDeflater(true, 8);
        var compressZlib = configurationDeflater(false);
        var matchingPacked = function (bytes) {
            for (var deflate of [compress, compressMem8, compressZlib]) {
                var candidate = deflate(bytes);
                if (req('node:crypto').createHash('sha256').update(candidate).digest('hex') === expected) return candidate;
            }
        };
        packed = matchingPacked(c);
        if (!packed) {
            // The same XML may come from different encodings. Use the alternate only if its stream matches the snapshot.
            refs ||= templateRefs(ctx, id, type, dir);
            var otherFormat = ctx.fmt === '83' ? '85' : '83', otherMarker = !refs.implicitMarkerNone;
            var alternatives = geographical ? [
                { implicitMarkerNone: otherMarker }, { format: otherFormat },
                { format: otherFormat, implicitMarkerNone: otherMarker }
            ] : [{ importSpreadsheetXml: true }];
            for (var alternate of alternatives) {
                var imported = B._.templateStream(type, ctx.files, dir, name, [], Object.assign({}, refs, alternate));
                if (imported && (packed = matchingPacked(imported))) { c = imported; break; }
            }
        }
    }
    var stream = typeof c === 'string' ? { name: streamName, text: c.replace(/^﻿/, '') } : { name: streamName, bytes: c };
    if (packed) stream.templatePacked = packed;
    if (!ctx.ext && (type === 'SpreadsheetDocument' || type === 'DataCompositionSchema')) {
        stream.xmlPath = dir + 'Ext/Template';
        stream.xmlOwner = owner;
    }
    ctx.streams.push(stream);
}
/* the references a template of `dir` is built with */
function templateRefs(ctx, id, type, dir) {
    var refs = type === 'HTMLDocument' ? Object.assign({}, ctx.templateReferences, { htmlPage: htmlPageAliases(ctx, id, dir) }) : ctx.templateReferences;
    if (type === 'GeographicalSchema') return Object.assign({}, refs, { format: ctx.fmt });
    var collisions = ctx.dcsPictureCollisions?.[dir + 'Ext/Template.xml'];
    if (type === 'DataCompositionSchema' && collisions) refs = Object.assign({}, refs, { dcsPictureCollisions: collisions });
    if (type === 'SpreadsheetDocument') {
        var file = dir + 'Ext/Template.xml';
        var rows = ctx.spreadsheetRows && ctx.spreadsheetRows[file];
        var objects = ctx.spreadsheetObjects && ctx.spreadsheetObjects[file];
        var groupLevels = ctx.spreadsheetGroupLevels && ctx.spreadsheetGroupLevels[file];
        var chartIds = ctx.spreadsheetChartIds && ctx.spreadsheetChartIds[file];
        var viewFlags = ctx.spreadsheetViewFlags?.[file];
        if (rows || objects || groupLevels || chartIds || viewFlags) refs = Object.assign({}, refs, {
            assignmentOnlyRows: Array.isArray(rows) ? rows : undefined, missingRowRanges: rows?.missingRanges,
            embeddedObjects: objects, verticalGroupLevels: groupLevels, spreadsheetChartIds: chartIds, spreadsheetViewFlags: viewFlags
        });
        if (ctx.spreadsheetSource && !objects) {
            var previousObjects;
            refs = Object.assign({}, refs, { readEmbeddedObject: function (drawingId) {
                if (previousObjects === undefined) previousObjects = originalSpreadsheetObjects(ctx.spreadsheetSource, id + '.0');
                return previousObjects && previousObjects[drawingId];
            } });
        }
    }
    return refs;
}
/* the references of every template of a configuration (ctx.templateReferences); a worker builds them anew from the same
 * parts: the ids of styles, palette colours and common pictures, the flags of the build, the generated types */
function templateReferencesOf(ctx, declaredCompatibility, templateTypes) {
    return {
        configuration: true,
        implicitMarkerNone: ctx.retainIndexedVersions,
        importSpreadsheetXml: ctx.importSpreadsheetXml,
        v85: ctx.fmt === '85',
        compatibility: ctx.fmt === '83' ? declaredCompatibility : 0,
        chartCompatibility: declaredCompatibility,
        filesWithPrefix: ctx.filesWithPrefix,
        types: templateTypes,
        styleId: function (name) { return ctx.ids['StyleItem.' + name]; },
        paletteId: function (name) { return ctx.ids['PaletteColor.' + name]; },
        commonPictureId: function (name) { return ctx.ids['CommonPicture.' + name]; },
        pictureReference: function (name) {
            var id = ctx.ids['CommonPicture.' + name];
            return id ? ['0', id] : FB._.standardPictureRef(name) || (UUID.test(name) ? ['0', name] : null);
        }
    };
}
/* The spreadsheet templates of a configuration as jobs for web/v8-template-pool.js, in the order the build reaches them:
 * the parts their references are made of, and per template its folder, name and files. A template whose embedded objects
 * come from the original binary (versionSource) is built in place. */
function templatePoolSpec(ctx, objects, declaredCompatibility, templateTypes) {
    var ids = {};
    Object.keys(ctx.ids).forEach(function (k) { if (/^(?:StyleItem|PaletteColor|CommonPicture)\./.test(k)) ids[k] = ctx.ids[k]; });
    var jobs = [];
    function add(dir, name) {
        var file = dir + 'Ext/Template.xml';
        if (!(file in ctx.files)) return;
        if (ctx.spreadsheetSource && !(ctx.spreadsheetObjects && ctx.spreadsheetObjects[file])) return;
        var job = { dir: dir, name: name, files: ctx.filesWithPrefix(dir) };
        if (ctx.spreadsheetRows && ctx.spreadsheetRows[file]) job.rows = ctx.spreadsheetRows[file];
        if (ctx.spreadsheetObjects && ctx.spreadsheetObjects[file]) job.objects = ctx.spreadsheetObjects[file];
        if (ctx.spreadsheetGroupLevels && ctx.spreadsheetGroupLevels[file]) job.groupLevels = ctx.spreadsheetGroupLevels[file];
        if (ctx.spreadsheetViewFlags && ctx.spreadsheetViewFlags[file]) job.viewFlags = ctx.spreadsheetViewFlags[file];
        jobs.push(job);
    }
    objects.forEach(function (o) {
        var base = R().dirs[o.kind] + '/' + o.name + '/';
        if (o.kind === 'CommonTemplate') { add(base, o.name); return; }
        var seen = {};
        ctx.filesWithPrefix(base + 'Templates/').forEach(function (f) {
            var m = /^[^/]+/.exec(f.slice(base.length + 'Templates/'.length));
            if (m && !seen[m[0]] && f === base + 'Templates/' + m[0] + '/Ext/Template.xml') { seen[m[0]] = 1; add(base + 'Templates/' + m[0] + '/', m[0]); }
        });
    });
    return { mode: 'configuration', fmt: ctx.fmt, retainIndexedVersions: ctx.retainIndexedVersions, declaredCompatibility: declaredCompatibility,
        importSpreadsheetXml: ctx.importSpreadsheetXml, templateTypes: templateTypes, ids: ids, jobs: jobs };
}
/* a worker's side of templatePoolSpec: one template built as templateContent builds it, the stream and its notes */
function templatePoolJob(spec, job, files) {
    var lookup = filePrefixLookup(Object.fromEntries(job.files.map(function (f) { return [f, 1]; })));
    var ctx = { fmt: spec.fmt, retainIndexedVersions: spec.retainIndexedVersions, ids: spec.ids, filesWithPrefix: lookup, files: files };
    ctx.importSpreadsheetXml = spec.importSpreadsheetXml;
    ctx.templateReferences = templateReferencesOf(ctx, spec.declaredCompatibility, spec.templateTypes);
    var file = job.dir + 'Ext/Template.xml';
    if (job.rows) (ctx.spreadsheetRows = {})[file] = job.rows;
    if (job.objects) (ctx.spreadsheetObjects = {})[file] = job.objects;
    if (job.groupLevels) (ctx.spreadsheetGroupLevels = {})[file] = job.groupLevels;
    if (job.viewFlags) (ctx.spreadsheetViewFlags = {})[file] = job.viewFlags;
    var notes = [];
    var c = B._.templateStream('SpreadsheetDocument', files, job.dir, job.name, notes, templateRefs(ctx, null, 'SpreadsheetDocument', job.dir));
    return { stream: c, notes: notes };
}
function writeWebServiceDefinition(ctx, id, ext) {
    var file = ext + 'WSDefinition.xml', wsdl = ctx.files[file];
    if (wsdl == null) return;
    var bytes = asBytes(wsdl);
    if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) bytes = bytes.subarray(3);
    var layout = ctx.wsdlNamespaceLayouts?.[file];
    if (layout) {
        var restored = E._.restoreWsdlNamespaces(new TextDecoder().decode(bytes), layout);
        if (restored === null) throw new Error(file + ': снимок пространств имён WSDL не соответствует выгрузке.');
        bytes = new TextEncoder().encode(restored);
    }
    var entries = [{ name: '0.wsdl', data: bytes }];
    ctx.filesWithPrefix(ext).filter(function (file) {
        var name = file.slice(ext.length);
        return name !== '0.wsdl' && /^[^/]+\.(?:xsd|wsdl)$/i.test(name);
    }).forEach(function (file) {
        entries.push({ name: file.slice(ext.length), data: asBytes(ctx.files[file]) });
    });
    ctx.streams.push({ name: id + '.0', bytes: C.write(32, entries, { pageSize: 512, header: { version: 15 } }) });
}

function writeFlowchart(ctx, stream, base, notes) {
    var file = base + '.xml', source = ctx.files[file];
    if (source == null) return;
    var FC = root.V8FlowchartXml || req('./v8-flowchart-xml.js'), options = styleOptions(ctx);
    options.opts.pictureId = function (name) { return ctx.ids['CommonPicture.' + name]; };
    options.opts.file = function (path) { return ctx.files[path]; };
    options.note = function (note) { notes.push(file + ': ' + note); };
    try {
        var tree = FC.flowchartTree(parseDoc(source), {
            id: function (name) { return ctx.ids[name]; },
            color: function (name) {
                var cell = name === 'auto' ? (ctx.fmt === '85' ? ['4', '4', ['0'], '4'] : ['3', '4', ['0']])
                    : FB._.colorCell(name, options);
                if (!cell) throw new Error('цвет ' + name);
                return cell;
            },
            font: function (attrs) { return FB._.fontCell(attrs, options); },
            picture: function (node, name) {
                return FB._.pictureCell(node, base + '/Items/' + name + '/', options, name);
            },
            address: function (value) {
                if (value && /(?:^|:)DesignTimeRef$/.test(value.attrs['xsi:type'] || '')) {
                    var ref = designReference(ctx, text(value));
                    return ref && [S('#'), DESIGN_REF, ['0', ref[0], ref[1]]];
                }
                return typedValue(value, ctx);
            }
        });
        var original = ctx.originalRecord && ctx.originalRecord(stream);
        // Keep the trailing counter for an unchanged scheme. It is absent from XML.
        if (Array.isArray(original) && /^\d+$/.test(original.at(-1)) &&
            JSON.stringify(original.slice(0, -1)) === JSON.stringify(tree.slice(0, -1))) {
            tree[tree.length - 1] = original.at(-1);
        }
        /* a business process scheme can keep an older record version (Pharm: font and color cells of version 3) */
        if (/\.7$/.test(stream)) emitMetadataDescriptor(ctx, stream, tree);
        else ctx.streams.push({ name: stream, text: B.brace(tree) });
    } catch (e) { notes.push(file + ': ' + e.message); }
}
/* A style stores each platform or configuration item with its own value kind. */
var STYLE_BORDER_CODES = Object.fromEntries(Object.entries(E._.BORDER_STYLES).map(function (entry) { return [entry[1], entry[0]]; }));
function styleBorderCell(el) {
    if (el.kids.length !== 1 || !/^\d+$/.test(el.attrs.width || '')) return;
    var style = kid(el, 'style');
    var code = style && style.attrs['xsi:type'] === 'v8ui:ControlBorderType' &&
        STYLE_BORDER_CODES[text(style)];
    if (typeof code === 'string') return ['3', '0', ['0'], code, el.attrs.width, '0', '48312c09-257f-4b29-b280-284dd89efc1e'];
}

function styleItems(ctx, doc, file, notes, format) {
    var options = styleOptions(ctx), refs = (R().styleItems || {}).refs;
    options.opts.format = format;
    var codes = new Map(Object.entries(Object.assign({}, TX && TX.STYLE_COLORS, TX && TX.STYLE_FONTS, refs))
        .map(function (entry) { return [entry[1], entry[0]]; }));
    var items = [];
    for (var i = 0; i < doc.kids.length; i++) {
        var item = doc.kids[i], name = item.attrs.name, code = codes.get(name), own = ctx.ids[name];
        var ref = code ? [code] : own && /^StyleItem\./.test(name) ? ['0', own] : null;
        var value = item.kids[0], kind, cell;
        if (value && value.tag === 'Color') { kind = '0'; cell = FB._.colorCell(text(value), options); }
        if (value && value.tag === 'Font') { kind = '1'; cell = FB._.fontCell(value.attrs, options); }
        if (value && value.tag === 'Border') {
            kind = '2';
            var borderCode = value.attrs.ref === 'style:ControlBorder' && codes.get('ControlBorder');
            cell = borderCode ? ['3', '1', [borderCode], '0', '0', '0'] : styleBorderCell(value);
        }
        if (item.tag !== 'Item' || item.kids.length !== 1 || !ref || !cell) {
            notes.push(file + ': не собирается элемент ' + (name || item.name)); return;
        }
        items.push([ref, kind, cell]);
    }
    return items;
}

function styleItemKey(row) {
    var ref = row?.[0];
    if (!Array.isArray(row) || row.length !== 3 || !Array.isArray(ref) ||
        !['0', '1', '2'].includes(row[1]) || !Array.isArray(row[2])) return;
    if (ref.length === 1 && typeof ref[0] === 'string' && /^-?\d+$/.test(ref[0])) return ref[0];
    if (ref.length === 2 && ref[0] === '0' && typeof ref[1] === 'string' && UUID.test(ref[1])) return ref[1];
}

function literalStyleBorder(row) {
    return row?.[1] === '2' && row[2]?.length === 7 && row[2][0] === '3' && row[2][1] === '0';
}

function validCfLegacyStyleLayout(layout) {
    var order = layout?.order, borders = layout?.untypedBorders;
    return Array.isArray(order) && new Set(order).size === order.length &&
        order.every(function (index) { return Number.isInteger(index) && index >= 0 && index < order.length; }) &&
        Array.isArray(borders) && borders.every(function (index, i) {
            return Number.isInteger(index) && index >= 0 && index < order.length && (!i || index > borders[i - 1]);
        });
}

function describeCfLegacyStyleLayout(tree) {
    if (!Array.isArray(tree) || tree[0] !== '1' || String(tree.length - 2) !== tree[1]) return;
    var items = tree.slice(2), keys = items.map(styleItemKey);
    if (keys.some(function (key) { return key === undefined; }) || new Set(keys).size !== keys.length) return;
    var positions = new Map(keys.slice().sort().map(function (key, index) { return [key, index]; }));
    return { order: keys.map(function (key) { return positions.get(key); }),
        untypedBorders: items.flatMap(function (row, index) { return literalStyleBorder(row) && row[2][6] === NIL ? [index] : []; }) };
}

function restoreCfLegacyStyle(items, layout) {
    if (!items || !validCfLegacyStyleLayout(layout) || items.length !== layout.order.length) return;
    var byKey = new Map(items.map(function (row) { return [styleItemKey(row), row]; }));
    if (byKey.has(undefined) || byKey.size !== items.length) return;
    var sorted = Array.from(byKey.keys()).sort();
    var ordered = layout.order.map(function (index) { return byKey.get(sorted[index]); });
    for (var index of layout.untypedBorders) {
        var row = ordered[index];
        if (!literalStyleBorder(row)) return;
        ordered[index] = [row[0], row[1], row[2].slice(0, -1).concat(NIL)];
    }
    return ['1', String(ordered.length)].concat(ordered);
}

function writeStyle(ctx, id, file, notes) {
    if (ctx.files[file] == null) return;
    var doc = parseDoc(ctx.files[file]);
    if (!doc || doc.tag !== 'Style') { notes.push(file + ': нет элемента Style'); return; }
    var items = styleItems(ctx, doc, file, notes, ctx.fmt);
    if (!items) return;
    var modern = ctx.fmt === '85', tree = [modern ? '2' : '1', String(items.length)].concat(items), stream = id + '.0';
    if (modern) tree.push(['0']);
    var layout = ctx.cfLegacyStyleLayouts?.[stream];
    if (layout) {
        var restored = restoreCfLegacyStyle(modern ? styleItems(ctx, doc, file, [], '83') : items, layout);
        if (restored && matchesCfRecord(ctx, stream, restored)) tree = restored;
    }
    ctx.streams.push({ name: stream, text: B.brace(tree) });
}

/* a common picture (<id>.0): {1, {load transparent, 0, x, y}, {#base64 file}} */
function pictureStream(ctx, id, ext, notes, where) {
    var x = ctx.files[ext + 'Picture.xml'];
    if (x == null) return;
    var p = kid(B.parseXml(asString(x)), 'Picture'), abs = text(p, 'Abs'), px = kid(p, 'TransparentPixel');
    var data = abs ? ctx.files[ext + 'Picture/' + abs] : null;
    if (data == null) { notes.push(where + ': картинка ' + (abs || text(p, 'Ref')) + ' не собирается'); return; }
    var stream = id + '.0';
    ctx.streams.push({ name: stream, picture: true, text: pictureRecord(ctx, stream, p, px, data) });
}
/* a module: a container of its info and its text */
var PLAIN_MODULE_INFO = '{3,1,0,"",0}';
function moduleBytes(t) {
    // XML contains no module timestamps. Fixed values make the stream hash stable.
    return C.write(32, [
        { name: 'info', data: streamBytes(PLAIN_MODULE_INFO), created: 0n, modified: 0n },
        { name: 'text', data: streamBytes(String(t).replace(/^﻿/, '')), created: 0n, modified: 0n }
    ], { header: { version: 1 }, compactToc: true });
}
function writeModule(ctx, path, stream, rootModule) {
    if (ctx.onCfDescriptor) return;
    var t = ctx.files[path];
    var expected = ctx.indexedExtensionVersions?.get(stream);
    if (t != null) {
        var source = asString(t);
        var bytes = moduleBytes(source);
        if (expected && source.replace(/^﻿/, '') === '') {
            var empty = new Uint8Array(0);
            if (expected === sha1b64(ctx.deflateExtension(empty))) bytes = empty;
        } else if (expected && ctx.freshExtensionImport) {
            // Some CFE streams store the BSL as UTF-8 without a module container or a BOM.
            var flat = new TextEncoder().encode(source.replace(/^﻿/, ''));
            if (matchesIndexedExtensionBytes(ctx, flat, expected, true)) bytes = flat;
        }
        var layout = expected && ctx.moduleLayouts?.[stream];
        if (layout && !layout.segments) {
            var parent = layout.parent && ctx.readParentRecord?.(layout.parent.stream);
            var restored = req('./v8-module-layout.js').restoreModule(bytes, layout, parent);
            if (restored && (sha1b64(ctx.deflateExtension(restored)) === expected ||
                sha1b64(configurationDeflater(true, 8)(restored)) === expected)) bytes = restored;
        }
        ctx.streams.push({ name: stream, bytes: bytes, module: true, modulePath: path });
    }
    else if (ctx.files[path.replace(/\.bsl$/, '.bin')] != null) ctx.streams.push({ name: stream, bytes: asBytes(ctx.files[path.replace(/\.bsl$/, '.bin')]) });
    else if (rootModule && expected) {
        // The platform records an empty root module in the index without a .bsl file.
        var emptyRoot = new Uint8Array(0);
        if (expected === sha1b64(ctx.deflateExtension(emptyRoot))) ctx.streams.push({ name: stream, bytes: emptyRoot });
    }
}

function restoreSegmentedModules(out, ctx, opts, zlib, deflate) {
    if (!ctx.indexedExtensionVersions || !opts.moduleLayouts) return;
    var targets = out.filter(function (entry) { return opts.moduleLayouts[entry.name]?.segments; });
    if (!targets.length) return;
    var { restoreModuleSegments, isSiblingPage } = req('./v8-module-source-layout.js');
    var compiled = new Map(out.map(function (entry) { return [entry.name, entry.data]; }));
    function unpack(data) {
        if (!data) return null;
        try { return zlib.inflateRawSync(data, { maxOutputLength: 1 << 30 }); } catch (error) { return data; }
    }
    function sourceBytes(source) {
        return source.scope === 'parent' ? opts.readParentRecord?.(source.stream) : unpack(compiled.get(source.stream));
    }
    function restoreEntry(entry, readSource) {
        var expected = ctx.indexedExtensionVersions.get(entry.name);
        if (!expected) return;
        var restored = restoreModuleSegments(unpack(entry.data), opts.moduleLayouts[entry.name], readSource);
        if (!restored) return;
        var packed = deflate(restored);
        if (sha1b64(packed) === expected) entry.data = packed;
    }
    var dependent = new Set(), neededDonors = new Set();
    for (var entry of targets) {
        var sources = opts.moduleLayouts[entry.name].sources.filter(isSiblingPage);
        if (sources.length) {
            dependent.add(entry.name);
            sources.forEach(function (source) { neededDonors.add(source.stream); });
        } else restoreEntry(entry, sourceBytes);
    }
    if (!dependent.size) return;
    var verified = new Map();
    for (var entry of out) {
        if (!neededDonors.has(entry.name) || dependent.has(entry.name)) continue;
        var expected = ctx.indexedExtensionVersions.get(entry.name);
        if (expected && sha1b64(entry.data) === expected) verified.set(entry.name, unpack(entry.data));
    }
    function dependentSource(source) {
        return isSiblingPage(source) ? verified.get(source.stream) : sourceBytes(source);
    }
    for (var entry of targets) if (dependent.has(entry.name)) restoreEntry(entry, dependentSource);
}
var OBJECT_HELP = '038b5c85-fb1c-4082-9c4c-e69f8928bf3a';
function helpLinks(page, ctx) {
    return E._.rewriteHtmlReferences(page, function (value) {
        var match = /^([\w]+\.[^/#]+)\/Help(#.*)?$/.exec(value);
        if (!match) return value;
        var name = match[1], anchor = match[2];
        var target = ctx.ids[name];
        return target ? '../id' + target + '/' + OBJECT_HELP + (anchor || '') : value;
    }, function (value) {
        var match = /^(StdPicture|CommonPicture)\.([^/#]+)$/.exec(value);
        if (!match) return value;
        var kind = match[1], name = match[2];
        if (kind === 'CommonPicture') {
            var id = ctx.ids['CommonPicture.' + name];
            return id ? '../../mdpicture/id' + id + '/' + NIL : value;
        }
        if (!ctx.helpPictureIds) {
            var pictures = Object.assign({}, E._.HELP_STD_PICTURES, R().helpPictures);
            ctx.helpPictureIds = new Map();
            Object.keys(pictures).forEach(function (key) {
                if (/^-\d+$/.test(key)) ctx.helpPictureIds.set(pictures[key], 'n' + key);
                else if (UUID.test(key) && !ctx.helpPictureIds.has(pictures[key])) ctx.helpPictureIds.set(pictures[key], key + '/' + NIL);
            });
            /* the export also names a platform picture by its id in the form tables (Pharm: 894cf65b… → Write) */
            var platform = FX && FX._.tables.STD_PICTURE_UUID || {};
            Object.keys(platform).forEach(function (id) {
                if (!ctx.helpPictureIds.has(platform[id])) ctx.helpPictureIds.set(platform[id], id + '/' + NIL);
            });
        }
        var key = ctx.helpPictureIds.get(name);
        return key ? '../../mdpicture/id' + key : value;
    });
}
function writeHelp(ctx, stream, ext, notes, owner) {
    if (ctx.files[ext + 'Help.xml'] != null) {
        var text = B._.helpStream(ctx.files, ext, notes, function (page) { return helpLinks(page, ctx); },
            ctx.filesWithPrefix, ctx.configCompatibility > 0 && ctx.configCompatibility < 80300);
        var layout = ctx.cfHelpLayouts?.[stream];
        var restored = layout && restoreCfRecordBytes(ctx, stream, streamBytes(text), layout);
        ctx.streams.push({ name: stream, text: restored ? restored.toString('utf8').slice(1) : text });
    } else if (owner && ctx.indexedPropertyStreams.get(owner + '.Help') === stream) {
        ctx.streams.push({ name: stream, text: '{5,0,0}' });
    }
}

var PREDEFINED_STREAM = {
    Catalog: { suffix: '.1c', version: '0', root: 'Элементы' },
    ChartOfCharacteristicTypes: { suffix: '.7', version: '1', root: 'Характеристики' },
    ChartOfAccounts: { suffix: '.9', version: '2', root: 'Счета' },
    ChartOfCalculationTypes: { suffix: '.2', version: '9' }
};
var PREDEFINED_REF = 'ae135932-4f94-44df-92c1-c91f15a92848', VALUE_TREE = 'acf6192e-81ca-46ef-93a6-5a6968b78663';

function predefinedRef(id) { return [S('#'), PREDEFINED_REF, ['1', id]]; }
function predefinedColumns(types, start, names) {
    var columns = [String(types.length)], data = ['2', String(types.length)];
    types.forEach(function (type, index) {
        var field = String(start + index);
        columns.push([field, S(names && names[index] || ''), type ? [S('Pattern'), type] : [S('Pattern')], S(''), '0']);
        data.push(String(index), field);
    });
    return { columns: columns, data: data };
}

function predefinedString(node, tag) {
    var field = kid(node, tag);
    return [S('S'), S(field ? recText(field.text) : '')];
}
function predefinedStringType(length, fixed) {
    return length === '0' ? [S('S')] : [S('S'), length, fixed ? '0' : '1'];
}

function predefinedLinkId(cell) {
    var id = cell?.[2]?.[1];
    return cell?.[0]?.s === '#' && cell[1] === PREDEFINED_REF && cell[2]?.[0] === '1' && UUID.test(id) ? id : null;
}

function validCfCatalogPredefinedLayout(layout) {
    if (!layout || typeof layout.fixedCode !== 'boolean' || !Array.isArray(layout.links) || !layout.links.length ||
        new Set(layout.links.map(function (link) { return link?.[0]; })).size !== layout.links.length ||
        !layout.links.every(function (link) {
            return Array.isArray(link) && link.length === 2 && link.every(function (id) { return typeof id === 'string' && UUID.test(id); });
        })) return false;
    var shape = layout.shape;
    if (shape === undefined) return true;
    return !!shape && typeof shape.numeric === 'boolean' && typeof shape.codeLength === 'string' &&
            /^(0|[1-9]\d{0,2})$/.test(shape.codeLength) &&
            (shape.descriptionLength === undefined || typeof shape.descriptionLength === 'string' && /^(0|[1-9]\d{0,2})$/.test(shape.descriptionLength)) &&
            (shape.rootCodeWidth === null || Number.isInteger(shape.rootCodeWidth) && shape.rootCodeWidth >= 0 && shape.rootCodeWidth <= 999) &&
            typeof shape.lastOrdinal === 'string' && /^(0|[1-9]\d{0,9})$/.test(shape.lastOrdinal) &&
            Array.isArray(shape.ordinals) && shape.ordinals.length === layout.links.length &&
            new Set(shape.ordinals).size === shape.ordinals.length && shape.ordinals.every(function (ordinal) {
                return typeof ordinal === 'string' && /^(0|[1-9]\d{0,9})$/.test(ordinal) && +ordinal <= +shape.lastOrdinal;
            }) && (shape.codeWidths === undefined || !shape.numeric && Array.isArray(shape.codeWidths) &&
                shape.codeWidths.length === layout.links.length && shape.codeWidths.every(function (width) {
                    return width === null || Number.isInteger(width) && width >= 0 && width <= 999;
                }));
}

function describeCfCatalogPredefinedLayout(tree) {
    var table = tree?.[1], columns = table?.[1], data = table?.[2], code = columns?.[5]?.[2]?.[1];
    if (tree?.[0] !== '0' || table?.[0] !== '1' || columns?.[0] !== '6' || columns.length !== 7 ||
        data?.[0] !== '2' || data[1] !== '6' || data.length !== 17 || data[15] !== '-1') return;
    var descriptionType = columns[6]?.[2]?.[1];
    var descriptionLength = descriptionType?.[0]?.s === 'S' && (descriptionType.length === 1 ||
        descriptionType.length === 3 && descriptionType[2] === '1') ? descriptionType[1] || '0' : undefined;
    var numeric = code?.[0]?.s === 'N' && code.length === 4 && code[2] === '0' && code[3] === '1';
    var string = code?.[0]?.s === 'S' && (code.length === 1 || code.length === 3 && ['0', '1'].includes(code[2]));
    if (!numeric && !string) return;
    var root = data[14]?.[2], rootCodeWidth = null;
    if (data[14]?.[1] !== '1' || predefinedLinkId(root?.[3]) !== NIL) return;
    if (root[2] === '6') {
        var cell = root[7], description = root[8];
        if (description?.[0]?.s !== 'S' || description[1]?.s !== '') return;
        if (numeric ? cell?.[0]?.s !== 'N' || cell[1] !== '0' : cell?.[0]?.s !== 'S' || !/^ {0,999}$/.test(cell[1]?.s)) return;
        rootCodeWidth = numeric ? 0 : cell[1].s.length;
    } else if (root[2] !== '4') return;
    var links = [], ordinals = [], codeWidths = [];
    function collect(rows) {
        return Array.isArray(rows) && rows[0] === '1' && rows.length === 2 + Number(rows[1]) && rows.slice(2).every(function (row) {
            var id = predefinedLinkId(row?.[3]), link = predefinedLinkId(row?.[5]);
            var count = +row?.[2];
            if (row?.[0] !== '2' || count !== 6 && (count !== 4 || id !== NIL) || !id || !link) return false;
            links.push([id, link]);
            ordinals.push(row[1]);
            var value = !numeric && id !== NIL && row[7]?.[0]?.s === 'S' ? row[7][1]?.s : undefined;
            var width = typeof value === 'string' ? Array.from(value).length : -1;
            codeWidths.push(width >= 0 && width <= 999 ? width : null);
            var tail = count + 3;
            return row[tail] === '0' && row.length === tail + 1 || row[tail] === '1' && row.length === tail + 2 && collect(row[tail + 1]);
        });
    }
    if (!collect(data[14])) return;
    var layout = { fixedCode: !numeric && code[2] === '0', links: links,
        shape: { numeric: numeric, codeLength: code[1] || '0', descriptionLength: descriptionLength,
            rootCodeWidth: rootCodeWidth, lastOrdinal: data[16], ordinals: ordinals } };
    if (codeWidths.some(function (width) { return width !== null; })) layout.shape.codeWidths = codeWidths;
    if (validCfCatalogPredefinedLayout(layout)) return layout;
}

function restoreCfCatalogPredefinedLayout(ctx, stream, tree, codeLength, layout) {
    if (!layout || !layout.shape && !/^[1-9]\d{0,2}$/.test(codeLength)) return tree;
    var legacy = JSON.parse(JSON.stringify(tree)), columns = legacy[1][1], data = legacy[1][2];
    var shape = layout.shape, modern = columns[0] === '7';
    var codeKind = shape?.numeric ? 'N' : 'S';
    if ((!modern && (!shape || columns[0] !== '6')) || data[1] !== columns[0] || columns[5]?.[2]?.[1]?.[0]?.s !== codeKind) return tree;
    var rowsByID = new Map(layout.links.map(function ([id, link], i) {
        return [id, { link: link, ordinal: shape?.ordinals[i], codeWidth: shape?.codeWidths?.[i] }];
    }));
    function apply(rows) {
        return rows.slice(2).every(function (row) {
            var id = predefinedLinkId(row[3]), valueCount = Number(row[2]), children = row[3 + valueCount] === '1' && row[4 + valueCount];
            var described = rowsByID.get(id);
            if (!described) return false;
            row[5] = predefinedRef(described.link);
            if (shape) row[1] = described.ordinal;
            rowsByID.delete(id);
            if (id === NIL) {
                var width = shape ? shape.rootCodeWidth : layout.fixedCode ? +codeLength : 0;
                var cells = width === null ? [] : [shape?.numeric ? [S('N'), '0'] : [S('S'), S(' '.repeat(width))], [S('S'), S('')]];
                row.splice(7, valueCount - 4, ...cells);
                row[2] = String(4 + cells.length);
            } else if (valueCount === 7 && row[9]?.[0]?.s === 'N' && row[9][1] === '0') row.splice(9, 1);
            else return false;
            if (id !== NIL) {
                row[2] = '6';
                if (described.codeWidth != null) {
                    var value = row[7]?.[0]?.s === 'S' ? row[7][1]?.s : undefined;
                    if (typeof value !== 'string') return false;
                    var unpadded = value.replace(/ +$/, ''), length = Array.from(unpadded).length;
                    if (length > described.codeWidth) return false;
                    row[7][1] = S(unpadded + ' '.repeat(described.codeWidth - length));
                }
            }
            return !children || apply(children);
        });
    }
    if (!apply(data[modern ? 16 : 14]) || rowsByID.size) return tree;
    columns[0] = data[1] = '6';
    if (modern) {
        columns.pop();
        data.splice(14, 2);
    }
    columns[5][2][1] = shape?.numeric ? [S('N'), shape.codeLength, '0', '1'] : predefinedStringType(shape?.codeLength ?? codeLength, layout.fixedCode);
    if (shape?.descriptionLength !== undefined) columns[6][2][1] = predefinedStringType(shape.descriptionLength, false);
    if (shape) data[16] = shape.lastOrdinal;
    return matchesCfRecord(ctx, stream, legacy) ? legacy : tree;
}

function visitCharacteristicPredefinedRows(rows, visit) {
    return Array.isArray(rows) && rows[0] === '1' && String(rows.length - 2) === rows[1] && rows.slice(2).every(function (row) {
        var count = Number(row?.[2]), tail = count + 3;
        if (row?.[0] !== '2' || (count !== 6 && count !== 7)) return false;
        var children = row[tail] === '1' && row.length === tail + 2 && row[tail + 1];
        if (!children && (row[tail] !== '0' || row.length !== tail + 1)) return false;
        return visit(row, count) && (!children || visitCharacteristicPredefinedRows(children, visit));
    });
}

function validCfCharacteristicPredefinedLayout(layout) {
    var rows = layout?.rows, width = function (value) { return Number.isInteger(value) && value >= 0 && value <= 999; };
    var integer = function (value) { return typeof value === 'string' && /^(0|[1-9]\d{0,9})$/.test(value); };
    return !!layout && integer(layout.codeLength) && +layout.codeLength <= 999 && typeof layout.fixedCode === 'boolean' &&
        integer(layout.descriptionLength) && +layout.descriptionLength <= 999 && integer(layout.lastOrdinal) &&
        Array.isArray(rows) && rows.length > 0 && rows.every(function (row) {
            return Array.isArray(row) && row.length === 3 && typeof row[0] === 'string' && UUID.test(row[0]) &&
                integer(row[1]) && +row[1] <= +layout.lastOrdinal && width(row[2]);
        }) && new Set(rows.map(function (row) { return row[0]; })).size === rows.length &&
        new Set(rows.map(function (row) { return row[1]; })).size === rows.length &&
        rows[0][0] === NIL && rows[0][1] === '0';
}

function describeCfCharacteristicPredefinedLayout(tree) {
    var table = tree?.[1], columns = table?.[1], data = table?.[2];
    if (tree?.[0] !== '1' || table?.[0] !== '1' || columns?.[0] !== '6' || columns.length !== 7 ||
        data?.[0] !== '2' || data[1] !== '6' || data.length !== 17 || data[15] !== '-1' || data[14]?.[1] !== '1') return;
    var code = columns[4]?.[2]?.[1], description = columns[5]?.[2]?.[1], type = columns[6]?.[2]?.[1];
    if (code?.[0]?.s !== 'S' || (code.length !== 1 && (code.length !== 3 || !['0', '1'].includes(code[2]))) ||
        description?.[0]?.s !== 'S' || (description.length !== 1 && (description.length !== 3 || description[2] !== '1')) ||
        type?.[0]?.s !== '#' || type[1] !== TYPE_DESCRIPTION) return;
    var rows = [];
    if (!visitCharacteristicPredefinedRows(data[14], function (row, count) {
        var id = predefinedLinkId(row[3]), value = row[6]?.[1]?.s;
        if (!id || count !== 6 || row[6]?.[0]?.s !== 'S' || typeof value !== 'string') return false;
        rows.push([id, row[1], Array.from(value).length]);
        return true;
    })) return;
    var layout = { codeLength: code[1] || '0', fixedCode: code[2] === '0',
        descriptionLength: description[1] || '0', lastOrdinal: data[16], rows: rows };
    if (validCfCharacteristicPredefinedLayout(layout)) return layout;
}

function restoreCfCharacteristicPredefinedLayout(ctx, stream, tree, layout) {
    if (!validCfCharacteristicPredefinedLayout(layout)) return tree;
    var legacy = JSON.parse(JSON.stringify(tree)), columns = legacy[1][1], data = legacy[1][2], modern = columns[0] === '7';
    if ((!modern && columns[0] !== '6') || data[1] !== columns[0]) return tree;
    var rowsByID = new Map(layout.rows.map(function (row) { return [row[0], row]; }));
    if (!visitCharacteristicPredefinedRows(data[modern ? 16 : 14], function (row, count) {
        var id = predefinedLinkId(row[3]), stored = rowsByID.get(id), value = row[6]?.[1]?.s;
        if (!stored || row[6]?.[0]?.s !== 'S' || typeof value !== 'string' ||
            (count === 7 && (row[9]?.[0]?.s !== 'N' || row[9][1] !== '0'))) return false;
        var code = value.replace(/ +$/, ''), length = Array.from(code).length;
        if (length > stored[2]) return false;
        row[1] = stored[1];
        row[6][1] = S(code + ' '.repeat(stored[2] - length));
        if (count === 7) { row.splice(9, 1); row[2] = '6'; }
        rowsByID.delete(id);
        return true;
    }) || rowsByID.size) return tree;
    columns[0] = data[1] = '6';
    if (modern) { columns.pop(); data.splice(14, 2); }
    columns[4][2][1] = predefinedStringType(layout.codeLength, layout.fixedCode);
    columns[5][2][1] = predefinedStringType(layout.descriptionLength, false);
    data[16] = layout.lastOrdinal;
    return matchesCfRecord(ctx, stream, legacy) ? legacy : tree;
}

/* the item's state in an extension as its code, 0 without one */
function extensionItemState(item) {
    var name = text(item, 'ExtensionState'), states = E._.PREDEFINED_STATES;
    return name ? Object.keys(states).find(function (code) { return states[code] === name; }) || null : '0';
}
function accountPredefined(ctx, object, codeLength, descriptionLength, fixedCode, indexedEmpty) {
    var props = kid(object.el, 'Properties'), children = kid(object.el, 'ChildObjects');
    var full = object.kind + '.' + object.name;
    function flagNames(tag) {
        return kids(children, tag).map(function (el) { return full + '.' + tag + '.' + text(kid(el, 'Properties'), 'Name'); });
    }
    function flags(el, names, defaultMissing) {
        var supplied = kids(kid(el, 'AccountingFlags'), 'Flag');
        var values = new Map(supplied.map(function (item) { return [item.attrs.ref, text(item)]; }));
        if (values.size !== supplied.length || (!defaultMissing && values.size !== names.length) ||
            Array.from(values).some(function ([name, value]) { return !names.includes(name) || !/^(true|false)$/.test(value); })) return null;
        return names.map(function (name) { return [S('B'), values.get(name) === 'true' ? '1' : '0']; });
    }
    var accountFlags = flagNames('AccountingFlag'), dimensionFlags = flagNames('ExtDimensionAccountingFlag');
    function dimensionTable(el) {
        var dimensions = kid(el, 'ExtDimensionTypes');
        if (el && !dimensions) return [S('U')];
        var dims = kids(dimensions, 'ExtDimensionType');
        var types = [[S('#'), PREDEFINED_REF], [S('B')]].concat(dimensionFlags.map(function () { return [S('B')]; }));
        var nested = predefinedColumns(types, 0, ['', ''].concat(dimensionFlags.map(function (name) { return ctx.ids[name]; })));
        var rows = ['1', String(dims.length)];
        for (var i = 0; i < dims.length; i++) {
            var dim = dims[i], name = dim.attrs.name, ref = ctx.predefinedIds.get(name) || (UUID.test(name) ? name : null);
            var turnover = text(dim, 'Turnover'), dimFlags = flags(dim, dimensionFlags);
            if (!ref || !dimFlags || !/^(true|false)$/.test(turnover)) return null;
            rows.push(['2', String(i), String(types.length), predefinedRef(ref), [S('B'), turnover === 'true' ? '1' : '0']].concat(dimFlags, ['0']));
        }
        if (indexedEmpty) {
            nested.data.push(rows, dimensionFlags.length ? String(types.length - 1) : '-1', '-1');
            return [S('#'), VALUE_TREE, ['8', nested.columns, nested.data]];
        }
        nested.data.push(rows, dims.length ? '-1' : String(types.length - 1), String(dims.length - 1));
        return [S('#'), VALUE_TREE, ['9', nested.columns, nested.data, ['0', '0']]];
    }
    var orderLength = text(props, 'OrderLength');
    if (!/^\d+$/.test(orderLength)) return null;
    var types = [[S('#'), PREDEFINED_REF], [S('S')], predefinedStringType(codeLength, fixedCode),
        predefinedStringType(descriptionLength), [S('N')], [S('B')], null];
    var table = predefinedColumns(types, 0);
    accountFlags.forEach(function (name, i) {
        var col = String(7 + i);
        table.columns.push([col, S(ctx.ids[name]), [S('Pattern'), [S('B')]], S(''), '0']);
        table.data.push(String((indexedEmpty ? 8 : 9) + i), col);
    });
    table.columns.push(['10000', S(''), [S('Pattern'), predefinedStringType(orderLength)], S(''), '0']);
    table.data.push('7', '10000');
    if (!indexedEmpty) {
        table.columns.push(['20000', S(''), [S('Pattern'), [S('N')]], S(''), '0']);
        table.data.push('8', '20000');
    }
    table.columns[0] = table.data[1] = String(table.columns.length - 1);
    var ordinal = 0;
    function rows(parent) {
        var items = kids(parent, 'Item'), result = ['1', String(items.length)];
        for (var i = 0; i < items.length; i++) {
            var item = items[i], id = item.attrs.id, accountType = ACCOUNT_TYPE_CODES[text(item, 'AccountType')];
            var offBalance = text(item, 'OffBalance'), account = flags(item, accountFlags, true), dims = dimensionTable(item);
            var state = extensionItemState(item);
            if (!UUID.test(id) || accountType === undefined || !/^(true|false)$/.test(offBalance) || !account || !dims || state === null) return null;
            var row = ['2', String(++ordinal), table.columns[0], predefinedRef(id), predefinedString(item, 'Name'),
                predefinedString(item, 'Code'), predefinedString(item, 'Description'), [S('N'), accountType],
                [S('B'), offBalance === 'true' ? '1' : '0'], dims, predefinedString(item, 'Order'), [S('N'), state]].concat(account);
            var nested = rows(kid(item, 'ChildItems'));
            if (!nested) return null;
            if (nested.length > 2) row.push('1', nested);
            else row.push('0');
            result.push(row);
        }
        return result;
    }
    var root = ['2', '0', '7', predefinedRef(NIL), [S('S'), S('Счета')], [S('S'), S('')], [S('S'), S('')],
        [S('N'), '0'], [S('B'), '0'], dimensionTable(null)];
    if (indexedEmpty) {
        root[2] = table.columns[0];
        root.push([S('S'), S('')]);
        accountFlags.forEach(function () { root.push([S('B'), '0']); });
        root.push('0');
    } else {
        var items = rows(object.predefined);
        if (!items || items.length === 2) return null;
        root.push('1', items);
    }
    table.data.push(['1', '1', root], '-1', indexedEmpty ? table.columns[0] : String(ordinal));
    return ['2', ['1', table.columns, table.data]];
}

function writePredefined(ctx, object, base, notes, indexedEmpty) {
    var path = base + '/Ext/Predefined.xml', doc = indexedEmpty ? { tag: 'PredefinedData', kids: [] } : object.predefined;
    var props = kid(object.el, 'Properties');
    var codeType = text(props, 'CodeType'), codeLength = text(props, 'CodeLength'), descriptionLength = text(props, 'DescriptionLength');
    var fixedCode = text(props, 'CodeAllowedLength') === 'Fixed';
    var catalog = object.kind === 'Catalog', characteristic = object.kind === 'ChartOfCharacteristicTypes', account = object.kind === 'ChartOfAccounts';
    if (ctx.ext && catalog && belongOf(ctx, object.el) === '1') {
        codeType = codeType || 'String';
        codeLength = codeLength || CF_OBJECT_DEFAULTS.Catalog.CodeLength;
        descriptionLength = descriptionLength || CF_OBJECT_DEFAULTS.Catalog.DescriptionLength;
    }
    var numericCode = catalog && codeType === 'Number';
    var spec = PREDEFINED_STREAM[object.kind], calculation = !spec.root;
    if (!doc || doc.tag !== 'PredefinedData' || (!numericCode && codeType !== 'String' && !((characteristic || account || calculation && ctx.ext) && !codeType)) ||
        !/^\d+$/.test(codeLength) || !/^\d+$/.test(descriptionLength)) {
        notes.push(path + ': не распознан формат предопределённых элементов');
        return;
    }
    if (account) {
        var record = accountPredefined(ctx, object, codeLength, descriptionLength, fixedCode, indexedEmpty);
        if (record) ctx.streams.push({ name: object.id + spec.suffix, text: B.brace(record) });
        else notes.push(path + ': не распознаны счета или виды субконто');
        return;
    }
    function typeValue(node) {
        // The predefined XML declares current-config type names at each type element.
        var el = node && Object.assign({}, node, { kids: node.kids.map(function (k) {
            var prefix = /^(\w+):/.exec(k.text.trim());
            if (!prefix || k.attrs['xmlns:' + prefix[1]] !== 'http://v8.1c.ru/8.1/data/enterprise/current-config') return k;
            return Object.assign({}, k, { text: k.text.trim().replace(/^\w+:/, 'cfg:') });
        }) });
        var failed = false, type = B._.pattern(el, ctx.ownTypes, function (m) { failed = true; notes.push(path + ': ' + m); });
        if (!failed) return [S('#'), TYPE_DESCRIPTION, type];
    }
    function calculationTypes(item, tag) {
        var refs = kids(kid(item, tag), 'CalculationType').map(function (el) {
            var name = text(el);
            return ctx.predefinedIds.get(name) || (UUID.test(name) ? name : null);
        });
        if (refs.some(function (ref) { return !ref; })) return null;
        var table = predefinedColumns(refs.length ? [[S('#'), PREDEFINED_REF]] : [], 1);
        var records = refs.map(function (id, i) { return ['2', String(i), '1', predefinedRef(id), '0']; });
        table.data.push(['1', String(records.length)].concat(records), '-1', String(records.length - 1));
        return [S('#'), VALUE_TREE, ['9', table.columns, table.data, ['0', '0']]];
    }
    var types = [[S('#'), PREDEFINED_REF]];
    if (!calculation) types.push([S('B')]);
    if (catalog) types.push([S('#'), PREDEFINED_REF]);
    var savedCodeLength = characteristic && fixedCode && ctx.predefinedCodeLengths && ctx.predefinedCodeLengths[path];
    var codePattern = numericCode ? [S('N'), codeLength, '0', '1'] : predefinedStringType(savedCodeLength || codeLength, fixedCode);
    types.push([S('S')], codePattern, predefinedStringType(descriptionLength));
    if (characteristic) types.push([S('#'), TYPE_DESCRIPTION]);
    if (calculation) types.push([S('B')], [S('#'), VALUE_TREE], [S('#'), VALUE_TREE], [S('#'), VALUE_TREE]);
    if (!indexedEmpty) types.push([S('N')]);
    var table = predefinedColumns(types, catalog ? 0 : 1);
    var ordinal = calculation ? -1 : 0;
    function rows(parent) {
        var items = kids(parent, 'Item'), list = ['1', String(items.length)];
        for (var i = 0; i < items.length; i++) {
            var item = items[i], id = item.attrs.id, flag = text(item, calculation ? 'ActionPeriodIsBase' : 'IsFolder');
            var code = kid(item, 'Code'), state = extensionItemState(item);
            var codeValue = numericCode ? (code ? text(code) : '0') : '';
            if (!UUID.test(id) || !/^(true|false)$/.test(flag) ||
                (code && code.attrs['xsi:type'] && code.attrs['xsi:type'] !== (numericCode ? 'xs:decimal' : 'xs:string')) ||
                (numericCode && !/^\d+$/.test(codeValue)) ||
                state === null) return null;
            var bit = [S('B'), flag === 'true' ? '1' : '0'];
            var row = ['2', String(++ordinal), String(types.length), predefinedRef(id)];
            if (!calculation) row.push(bit);
            if (catalog) row.push(predefinedRef(NIL));
            // A configuration's predefined item can retain its old code after its catalog's code length was set to zero.
            var stringCode = ctx.ext && catalog && codeLength === '0' ? [S('S'), S('')] : predefinedString(item, 'Code');
            row.push(predefinedString(item, 'Name'), numericCode ? [S('N'), codeValue] : stringCode, predefinedString(item, 'Description'));
            if (characteristic) {
                var type = typeValue(kid(item, 'Type'));
                if (!type) return null;
                row.push(type);
            }
            if (calculation) {
                var lists = ['Displaced', 'Base', 'Leading'].map(function (tag) { return calculationTypes(item, tag); });
                if (lists.some(function (list) { return !list; })) return null;
                row.push(bit, lists[0], lists[1], lists[2]);
            }
            row.push([S('N'), state]);
            var children = rows(kid(item, 'ChildItems'));
            if (!children) return null;
            if (children.length > 2) row.push('1', children);
            else row.push('0');
            list.push(row);
        }
        return list;
    }
    var items = rows(doc);
    if (!items || items.length === 2 && !indexedEmpty) { notes.push(path + ': не распознаны элементы'); return; }
    if (spec.root) {
        var rootValues = [predefinedRef(NIL), [S('B'), '1']];
        if (catalog) rootValues.push(predefinedRef(NIL));
        rootValues.push([S('S'), S(spec.root)]);
        /* an extension's root has no code (СтавкиНДС of конфигурация В, СтраныМира of конфигурация А) */
        if (ctx.ext && catalog && codeLength !== '0') { /* none */ }
        else if (numericCode && codeLength === '0') rootValues.push([S('N'), '0']);
        else if (characteristic || codeLength === '0') rootValues.push([S('S'), S(fixedCode ? ''.padEnd(Number(codeLength)) : '')]);
        if (characteristic) rootValues.push([S('S'), S('')], typeValue(null));
        var rootRow = ['2', '0', String(rootValues.length)].concat(rootValues, indexedEmpty ? ['0'] : ['1', items]);
        items = ['1', '1', rootRow];
    }
    table.data.push(items, '-1', String(ordinal));
    var record = calculation ? ['9', table.columns, table.data, ['0', '0']] : [spec.version, ['1', table.columns, table.data]];
    var stream = object.id + spec.suffix;
    if (catalog && (!numericCode && !indexedEmpty || ctx.cfCatalogPredefinedLayouts?.[stream]?.shape)) {
        record = restoreCfCatalogPredefinedLayout(ctx, stream, record, codeLength, ctx.cfCatalogPredefinedLayouts?.[stream]);
    }
    if (characteristic && ctx.cfCharacteristicPredefinedLayouts?.[stream]) {
        record = restoreCfCharacteristicPredefinedLayout(ctx, stream, record, ctx.cfCharacteristicPredefinedLayouts[stream]);
    }
    ctx.streams.push({ name: stream, text: B.brace(record) });
}

function writeRootPicture(ctx, stream, name, notes) {
    var path = 'Ext/' + name;
    var source = ctx.files[path + '.xml'];
    if (source == null) return;
    var doc = B.parseXml(asString(source)), picture = kid(doc, 'Picture');
    var file = text(picture, 'Abs'), pixel = kid(picture, 'TransparentPixel');
    var data = ctx.files[path + '/' + file];
    if (!file || data == null || (pixel && (!/^\d+$/.test(pixel.attrs.x) || !/^\d+$/.test(pixel.attrs.y)))) {
        notes.push(path + ': не распознана картинка ' + (file || text(picture, 'Ref')));
        return;
    }
    ctx.streams.push({ name: stream, text: pictureRecord(ctx, stream, picture, pixel, data) });
}

function pictureRecord(ctx, stream, picture, pixel, data) {
    var bytes = asBytes(data), binary = '';
    for (var i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    var flags = [text(picture, 'LoadTransparent') === 'false' ? '0' : '1', '0', pixel ? pixel.attrs.x : '-1', pixel ? pixel.attrs.y : '-1'];
    var base64 = btoa(binary), encoded = base64.replace(/.{64}(?=.)/g, '$&\r\r\n');
    var prefix = '{1,\r\n' + B.brace(flags) + ',\r\n{\r\n{#base64:' + encoded, suffix = '}\r\n}\r\n}';
    var savedTail = ctx.cfPictureBase64Tails?.has(stream);
    var expected = ctx.freshExtensionImport && base64.length > 0 && base64.length % 64 === 0 &&
        ctx.indexedExtensionVersions?.get(stream);
    if (savedTail || expected) {
        var candidate = prefix + '\r\r\n' + suffix;
        if (savedTail && matchesCfStreamText(ctx, stream, candidate) ||
            expected && matchesIndexedExtensionBytes(ctx, streamBytes(candidate), expected, true)) return candidate;
    }
    return prefix + suffix;
}

function visibilityRecord(ctx, visibility) {
    function boolean(value) { return /^(true|false)$/.test(value) ? [S('B'), value === 'true' ? '1' : '0'] : undefined; }
    var common = boolean(text(visibility, 'Common')), roles = kids(visibility, 'Value');
    if (!common) return;
    var values = ['0', common, String(roles.length)];
    for (var i = 0; i < roles.length; i++) {
        var name = roles[i].attrs.name || '', role = ctx.ids[name] || (UUID.test(name) ? name : undefined);
        var value = boolean(text(roles[i]));
        if (!role || !value) return;
        values.push(role, value);
    }
    return ['0', values];
}

function writeHomePage(ctx, stream, notes) {
    var path = 'Ext/HomePageWorkArea.xml', source = ctx.files[path];
    if (source == null) return;
    var doc = B.parseXml(asString(source)), template = text(doc, 'WorkingAreaTemplate');
    var code = template === 'OneColumn' ? '0' : template === 'TwoColumnsEqualWidth' ? '1' : template === 'TwoColumnsVariableWidth' ? '2' :
        /^\?\d+$/.test(template) ? template.slice(1) : null;
    if (!code) { notes.push(path + ': неизвестный шаблон ' + template); return; }
    var record = ['1', code], columns = code === '0' ? ['Column', null] : ['LeftColumn', 'RightColumn'];
    for (var i = 0; i < columns.length; i++) {
        var items = kids(kid(doc, columns[i]), 'Item');
        record.push(String(items.length));
        for (var j = 0; j < items.length; j++) {
            var item = items[j], form = text(item, 'Form'), height = text(item, 'Height');
            var ref = ctx.ids[form] || (UUID.test(form) ? form : undefined);
            var visibility = visibilityRecord(ctx, kid(item, 'Visibility'));
            if (!ref || !/^\d+$/.test(height) || !visibility) { notes.push(path + ': не распознана форма ' + form); return; }
            record.push(['0', ['0', ref], height, visibility]);
        }
    }
    record.push(code === '0' || code === '1' ? '2' : code);
    /* an older record (version 0) has no column width field, which XML does not show */
    emitMetadataDescriptor(ctx, stream, record);
}

function dumpIndexRows(source) {
    if (source == null) return [];
    var index = B.parseXml(asString(source));
    return index && index.tag === 'ConfigDumpInfo' ? kids(kid(index, 'ConfigVersions'), 'Metadata') : [];
}

/* The index lists some stored empty streams without the corresponding XML file. */
function indexedPropertyStreams(rows) {
    var streams = new Map();
    rows.forEach(function (row) {
        var name = row.attrs.name, id = row.attrs.id;
        if (name && /\.(?:Help|CommandInterface|Predefined|Aggregates)$/.test(name) && id && /\.[0-9a-f]+$/.test(id) &&
            UUID.test(id.slice(0, id.lastIndexOf('.')))) streams.set(name, id);
    });
    return streams;
}

/* Configuration and subsystem command interfaces use six ordered sections. */
function writeCommandInterface(ctx, stream, path, notes, subsystem) {
    var source = ctx.files[path];
    if (source == null) {
        if (subsystem && ctx.indexedPropertyStreams.get(subsystem + '.CommandInterface') === stream) {
            ctx.streams.push({ name: stream, text: '{7,0,0,0,0,0,0}' });
            return;
        }
        var readOriginal = ctx.originalExtensionRecord || (subsystem && ctx.originalRecord);
        var previous = readOriginal && readOriginal(stream);
        if (Array.isArray(previous) && previous.length === 7 && previous[0] === '7' &&
            previous.slice(1).every(function (value) { return value === '0'; })) {
            ctx.streams.push({ name: stream, text: B.brace(previous) });
        }
        return;
    }
    var doc = B.parseXml(asString(source)), ci = R().ci || {};
    if (!doc || doc.tag !== 'CommandInterface') {
        notes.push(path + ': неверный корень командного интерфейса');
        return;
    }
    function byValue(map, value) {
        return Object.keys(map || {}).find(function (key) { return map[key] === value; });
    }
    function id(name) { return ctx.ids[name] || (UUID.test(name) ? name : undefined); }
    function command(name) {
        if (/^-?\d+$/.test(name)) return [name];
        var raw = /^(-?\d+):([0-9a-f-]{36})$/.exec(name);
        if (raw && UUID.test(raw[2])) return raw.slice(1);
        var standard = /^(.*)\.StandardCommand\.([^.]+)$/.exec(name);
        if (!standard) return ctx.ids[name] ? ['0', ctx.ids[name]] : undefined;
        var kind = standard[1].split('.').filter(function (_, i) { return i % 2 === 0; }).join('.');
        var key = Object.keys(ci.std || {}).find(function (k) { return k.indexOf(kind + ' ') === 0 && ci.std[k] === standard[2]; });
        if (key && ctx.ids[standard[1]]) return [key.slice(kind.length + 1), ctx.ids[standard[1]]];
    }
    function group(name) { return id(name.replace(/^\?/, '')) || byValue(ci.groups, name); }
    var sections = [
        ['CommandsVisibility', 'Command', function (el) {
            var ref = command(el.attrs.name || ''), visibility = visibilityRecord(ctx, kid(el, 'Visibility'));
            if (ref && visibility) return [ref, visibility];
        }],
        ['CommandsPlacement', 'Command', function (el) {
            var ref = command(el.attrs.name || ''), g = group(text(el, 'CommandGroup')), name = text(el, 'Placement');
            var raw = /^\?(-?\d+)$/.exec(name), placement = raw ? raw[1] : byValue(ci.place, name);
            if (ref && g && placement !== undefined) return [ref, g, placement];
        }],
        ['CommandsOrder', 'Command', function (el) {
            var ref = command(el.attrs.name || ''), g = group(text(el, 'CommandGroup'));
            if (ref && g) return [g, ref];
        }],
        ['SubsystemsOrder', 'Subsystem', function (el) {
            var name = text(el), value = name ? id(name) : NIL;
            if (value) return [value];
        }],
        ['GroupsOrder', 'Group', function (el) {
            var value = group(text(el));
            if (value) return [value];
        }],
        ['SubsystemsVisibility', 'Subsystem', function (el) {
            var subsystemId = id(el.attrs.name || ''), visibility = visibilityRecord(ctx, kid(el, 'Visibility'));
            if (subsystemId && visibility) return [subsystemId, visibility];
        }],
    ];
    var record = ['7'];
    for (var i = 0; i < sections.length; i++) {
        var section = sections[i], elements = kids(kid(doc, section[0]), section[1]);
        if (!elements.length) { record.push('0'); continue; }
        record.push('1', String(elements.length));
        for (var j = 0; j < elements.length; j++) {
            var row = section[2](elements[j]);
            if (!row) {
                notes.push(path + ': не распознана запись ' + section[0] + ' ' + (elements[j].attrs.name || text(elements[j])));
                return;
            }
            Array.prototype.push.apply(record, row);
        }
    }
    ctx.streams.push({ name: stream, text: B.brace(record) });
}

function writeCfReferenceList(ctx, name, tree, exchange) {
    var order = ctx.cfReferenceOrders?.[name];
    var restored = order && req('./v8-record-layout.js').restoreCfReferenceOrder(tree, order, exchange);
    var record = restored && matchesCfRecord(ctx, name, restored) ? restored : tree;
    // Version 1 has no extension-change list. Its membership and flags come from the XML.
    if (exchange && ctx.cfStreamDigests?.[name] && tree.length === 3 + 2 * Number(tree[1]) && tree.at(-1) === '0') {
        var legacy = (restored || tree).slice(0, -1);
        legacy[0] = '1';
        if (matchesCfRecord(ctx, name, legacy)) record = legacy;
    }
    ctx.streams.push({ name: name, text: B.brace(record) });
}

/* An exchange plan's content (<id>.1): {2, n, (metadata id, auto record)×n, 0}. */
function exchangeContentStream(ctx, id, base, notes) {
    var file = base + '/Ext/Content.xml', source = ctx.files[file];
    if (source == null) return;
    var content = B.parseXml(asString(source));
    if (!content || content.tag !== 'ExchangePlanContent') {
        notes.push(base + ': неверный корень файла состава плана обмена');
        return;
    }
    var items = kids(content, 'Item'), pairs = [];
    for (var i = 0; i < items.length; i++) {
        var name = text(items[i], 'Metadata'), auto = text(items[i], 'AutoRecord');
        var target = ctx.ids[name] || (UUID.test(name) ? name : null);
        if (!target || auto !== 'Allow' && auto !== 'Deny') {
            notes.push(base + ': не записан состав плана обмена для ' + name + ' (' + auto + ')');
            return;
        }
        pairs.push([target, auto === 'Allow' ? '1' : '0']);
    }
    var saved = ctx.unresolvedExchangeContent?.[file];
    if (saved) {
        var visible = new Map(pairs), absent = false;
        var invalid = !E._.validExchangeContentOrder(saved) || visible.size !== pairs.length || !saved.every(function ([target, flag]) {
            if (visible.has(target)) {
                var current = visible.get(target);
                visible.delete(target);
                return current === flag;
            }
            if (ctx.exportCtx.names[target] || ctx.exportCtx.types[target]) return false;
            absent = true;
            return true;
        }) || !absent || visible.size;
        if (invalid) throw new Error(base + ': состав плана обмена не соответствует снимку версий');
        pairs = saved;
    }
    var out = ['2', String(pairs.length)];
    pairs.forEach(function (pair) { out.push(pair[0], pair[1]); });
    /* an extension's change of a borrowed plan's content: {m, (id, state)×m}, 2 = Modify */
    var changes = [], rows = [];
    kids(content, 'ExtensionProperty').forEach(function (x) { changes = changes.concat(kids(x, 'Item')); });
    for (var j = 0; j < changes.length; j++) {
        var cname = text(changes[j], 'Metadata'), state = text(changes[j], 'State'), cid = ctx.ids[cname] || (UUID.test(cname) ? cname : null);
        if (!cid || state !== 'Modify') { notes.push(base + ': не записано изменение состава плана обмена для ' + cname + ' (' + state + ')'); return; }
        rows.push([cid, '2']);
    }
    var extensionChanges = ctx.extensionExchangeChanges?.[file];
    if (extensionChanges) {
        var known = new Set(pairs.map(function (pair) { return pair[0]; })), visibleIndex = 0;
        if (!E._.validExchangeContentOrder(extensionChanges, ['1', '2']) ||
            !extensionChanges.some(function (pair) { return pair[1] === '1'; }) ||
            !extensionChanges.every(function ([target, state]) {
                return state === '1' ? known.has(target) && !!ctx.exportCtx.names[target] : rows[visibleIndex++]?.[0] === target;
            }) || visibleIndex !== rows.length) throw new Error(base + ': изменения состава плана обмена не соответствуют снимку версий');
        rows = extensionChanges;
    }
    out.push(String(rows.length));
    rows.forEach(function (pair) { out.push(pair[0], pair[1]); });
    writeCfReferenceList(ctx, id + '.1', out, true);
}

var AGGREGATE_REF = 'ae135932-4f94-44df-92c1-c91f15a92848';

/* additional indexes (Ext/AdditionalIndexes.xml): the object's stream {1, {n, ({"#", INDEX, {1, id, {k, field×k}, {m, field×m},
 * "name", {0, table}, 1, zero}})×n}}; a field {"#", FIELD, {1, {0, member id} | {code}}}, an empty list {0}. Streams and codes
 * of the standard fields as the platform saves them (a mini export with indexes on each kind, ibcmd 8.5.1 import + save). */
var INDEX_CLASS = '4b3b32e1-14f6-4ce8-b4c4-1bc85a74237e', INDEX_FIELD = '07c5e7a4-56de-47f1-9895-724a499e8a8c';
var INDEX_STREAMS = { Catalog: '.1d', Document: '.3', AccumulationRegister: '.4', InformationRegister: '.3', DocumentJournal: '.2' };
var INDEX_STANDARD = {
    Catalog: { Code: '-2', Description: '-3', Ref: '-5' },
    Document: { Number: '-2', Date: '-3', Ref: '-5' },
    DocumentJournal: { Number: '-2', Date: '-100', Ref: '-101' },
    AccumulationRegister: { Period: '-2', Recorder: '-3', LineNumber: '-4' },
    InformationRegister: { Period: '-2', Recorder: '-3', LineNumber: '-4' }
};
function additionalIndexStream(ctx, object, base, notes) {
    var source = ctx.files[base + '/Ext/AdditionalIndexes.xml'];
    if (source == null) return;
    var suffix = INDEX_STREAMS[object.kind];
    if (!suffix) { notes.push(base + ': дополнительные индексы вида ' + object.kind + ' не собираются'); return; }
    var xml = B.parseXml(asString(source));
    if (!xml || xml.tag !== 'AdditionalIndexes') { notes.push(base + ': неверный корень файла дополнительных индексов'); return; }
    /* the tables an index may name: the object with its attributes, dimensions, resources and columns, and each tabular section */
    var members = function (el, tags) {
        var m = new Map();
        tags.forEach(function (tag) {
            kids(kid(el, 'ChildObjects'), tag).forEach(function (a) { m.set(text(kid(a, 'Properties'), 'Name'), a.attrs.uuid); });
        });
        return m;
    };
    var own = object.kind + '.' + object.name, tables = new Map(), ownMembers = members(object.el, ['Attribute', 'Dimension', 'Resource', 'Column']);
    tables.set(own, { id: object.id, members: ownMembers, standard: INDEX_STANDARD[object.kind] || {} });
    /* a tabular section's index names its attributes, the owner's attributes and the owner's Ref (AT, ERP: ЗаявкаНаЗакупку.Товары) */
    kids(kid(object.el, 'ChildObjects'), 'TabularSection').forEach(function (t) {
        var m = members(t, ['Attribute']);
        ownMembers.forEach(function (id, name) { if (!m.has(name)) m.set(name, id); });
        tables.set(own + '.' + text(kid(t, 'Properties'), 'Name'), { id: t.attrs.uuid, members: m, standard: { Ref: '-5' } });
    });
    var items = kids(xml, 'AdditionalIndex'), records = [String(items.length)];
    for (var i = 0; i < items.length; i++) {
        var item = items[i], id = item.attrs.id, table = tables.get(text(item, 'Table'));
        if (!UUID.test(id || '') || !table) { notes.push(base + ': дополнительный индекс ' + (text(item, 'Name') || id) + ' не собран: таблица ' + text(item, 'Table')); return; }
        var list = function (tag) {
            var fields = kids(kid(item, tag), 'Field');
            if (!fields.length) return ['0'];
            var out = [String(fields.length)];
            for (var f = 0; f < fields.length; f++) {
                var name = text(fields[f]), member = table.members.get(name), code = table.standard[name];
                if (!member && !code) return null;
                out.push([S('#'), INDEX_FIELD, ['1', member ? ['0', member] : [code]]]);
            }
            return out;
        };
        var indexed = list('IndexedFields'), extra = list('AdditionalFields');
        if (!indexed || !extra) { notes.push(base + ': поле дополнительного индекса ' + text(item, 'Name') + ' не опознано'); return; }
        records.push([S('#'), INDEX_CLASS, ['1', id, indexed, extra, S(text(item, 'Name')), ['0', table.id], '1', NIL]]);
    }
    ctx.streams.push({ name: object.id + suffix, text: B.brace(['1', records]) });
}
var AGGREGATE_USE = ['Auto', 'Always'];
var AGGREGATE_PERIOD = ['Nonperiodical', 'Auto', 'Day', 'Month', 'Quarter', 'HalfYear', 'Year'];

function validCfAggregateLayout(layout) {
    function rowId(value) { return typeof value === 'string' && /^(?:0|[1-9]\d{0,9})$/.test(value) && Number(value) <= 0x7fffffff; }
    return layout && Array.isArray(layout.rowIds) && new Set(layout.rowIds).size === layout.rowIds.length &&
        (layout.lastRowId === '-1' && layout.rowIds.length === 0 || rowId(layout.lastRowId)) &&
        layout.rowIds.every(function (id) { return rowId(id) && Number(id) <= Number(layout.lastRowId); }) &&
        Array.isArray(layout.dimensionCaptions) && layout.dimensionCaptions.every(function (caption) { return typeof caption === 'boolean'; });
}

function describeCfAggregateLayout(tree) {
    var table = tree?.[1], columns = table?.[1], data = table?.[2];
    if (tree?.[0] !== '0' || table?.[0] !== '8' || table.length !== 3 || !Array.isArray(columns) || !Array.isArray(data)) return;
    var rows = data[2 + 2 * Number(data[1])];
    if (!Array.isArray(rows) || rows[0] !== '1' || rows.length !== 2 + Number(rows[1]) || data.at(-2) !== '-1') return;
    var layout = { rowIds: rows.slice(2).map(function (row) { return row?.[1]; }), lastRowId: data.at(-1),
        dimensionCaptions: columns.slice(4).map(function (column) { return !!column?.[3]?.s; }) };
    if (validCfAggregateLayout(layout)) return layout;
}

/* A register's aggregates (<id>.3), stored as a value table. */
function aggregateStream(ctx, object, base, notes) {
    var source = ctx.files[base + '/Ext/Aggregates.xml'];
    var stream = object.id + '.3', owner = 'AccumulationRegister.' + object.name;
    if (source == null && ctx.indexedPropertyStreams.get(owner + '.Aggregates') !== stream) return;
    var xml = source == null ? null : B.parseXml(asString(source));
    if (source != null && (!xml || xml.tag !== 'AccumulationRegisterAggregates')) {
        notes.push(base + ': неверный корень файла агрегатов');
        return;
    }
    function ref(id) { return [S('#'), AGGREGATE_REF, ['1', id]]; }
    function column(id, name, type) { return [String(id), S(name), [S('Pattern'), type], S(''), '0']; }
    var prefix = object.kind + '.' + object.name + '.Dimension.';
    var dimensions = new Map();
    kids(kid(object.el, 'ChildObjects'), 'Dimension').forEach(function (d) {
        dimensions.set(prefix + text(kid(d, 'Properties'), 'Name'), d.attrs.uuid);
    });
    var columns = [column(0, '', [S('#'), AGGREGATE_REF]), column(1, '', [S('N')]), column(2, '', [S('N')])];
    dimensions.forEach(function (id) { columns.push(column(columns.length, B.brace(ref(id)), [S('B')])); });
    var items = kids(xml, 'Aggregate'), seen = new Set(), rows = ['1', String(items.length)];
    for (var i = 0; i < items.length; i++) {
        var item = items[i], id = item.attrs.id, use = AGGREGATE_USE.indexOf(text(item, 'Use'));
        var period = AGGREGATE_PERIOD.indexOf(text(item, 'Periodicity'));
        if (!UUID.test(id) || seen.has(id) || use < 0 || period < 0) {
            notes.push(base + ': неверное описание агрегата ' + id);
            return;
        }
        seen.add(id);
        var states = new Map(), fields = kids(kid(item, 'Dimensions'), 'Dimension');
        for (var j = 0; j < fields.length; j++) {
            var name = fields[j].attrs.ref, state = text(fields[j]);
            if (!dimensions.has(name) || states.has(name) || state !== 'true' && state !== 'false') {
                notes.push(base + ': неверное измерение агрегата ' + name);
                return;
            }
            states.set(name, state === 'true');
        }
        var row = ['2', String(i), String(columns.length), ref(id), [S('N'), String(use)], [S('N'), String(period)]];
        dimensions.forEach(function (_, name) { row.push([S('B'), states.get(name) ? '1' : '0']); });
        rows.push(row.concat('0'));
    }
    var layout = ['2', String(columns.length)];
    for (var k = 0; k < columns.length; k++) layout.push(String(k), String(k));
    var stored = ctx.cfAggregateLayouts?.[stream];
    if (stored?.rowIds.length === items.length && stored.dimensionCaptions.length === dimensions.size) {
        var dimensionNames = Array.from(dimensions.keys(), function (name) { return name.slice(prefix.length); });
        var oldColumns = columns.map(function (col, index) {
            return stored.dimensionCaptions[index - 3] ? [col[0], col[1], col[2], S(dimensionNames[index - 3]), col[4]] : col;
        });
        var oldRows = rows.slice(0, 2).concat(rows.slice(2).map(function (row, index) {
            return [row[0], stored.rowIds[index]].concat(row.slice(2));
        }));
        var legacy = B.brace(['0', ['8', [String(columns.length)].concat(oldColumns), layout.concat([oldRows, '-1', stored.lastRowId])]]);
        if (matchesCfStreamText(ctx, stream, legacy)) {
            ctx.streams.push({ name: stream, text: legacy });
            return;
        }
    }
    layout.push(rows, '-1', String(items.length - 1));
    ctx.streams.push({ name: stream, text: B.brace(['0', ['9', [String(columns.length)].concat(columns), layout, ['0', '0']]]) });
}

function scheduleStream(ctx, id, base, notes) {
    var source = ctx.files[base + '/Ext/Schedule.xml'];
    if (source == null) return;
    var xml = B.parseXml(asString(source)), schedule = xml && xml.tag === 'JobSchedule' && kid(xml, 'Schedule');
    function record(el) {
        var a = el.attrs;
        var dates = [a.BeginDate, a.EndDate], times = [a.BeginTime, a.EndTime, a.CompletionTime];
        var counters = [a.CompletionInterval, a.RepeatPeriodInDay, a.RepeatPause, a.WeekDayInMonth, a.DayInMonth, a.WeeksPeriod, a.DaysRepeatPeriod];
        if (!dates.every(function (v) { return /^\d{4}-\d\d-\d\d$/.test(v); }) ||
            !times.every(function (v) { return /^\d\d:\d\d:\d\d$/.test(v); }) ||
            !counters.every(function (v) { return /^-?\d+$/.test(v); })) return null;
        var weekDays = text(el, 'WeekDays').split(/\s+/).filter(Boolean);
        var months = text(el, 'Months').split(/\s+/).filter(Boolean);
        if (!weekDays.concat(months).every(function (v) { return /^\d+$/.test(v); })) return null;
        var details = kids(el, 'DetailedDailySchedules').map(record);
        if (details.some(function (r) { return !r; })) return null;
        return dates.map(function (v) { return v.replace(/-/g, '') + '000000'; })
            .concat(times.map(function (v) { return '00010101' + v.replace(/:/g, ''); }),
                counters.slice(0, 3), String(weekDays.length), weekDays, counters.slice(3, 5),
                String(months.length), months, counters.slice(5), String(details.length), details);
    }
    var data = schedule && record(schedule);
    if (data) ctx.streams.push({ name: id + '.0', text: B.brace(data) });
    else notes.push(base + ': не распознано расписание');
}

function standaloneStream(ctx, id, notes) {
    var source = ctx.files['Ext/StandaloneConfigurationContent.bin'];
    if (source == null) return;
    var xml = B.parseXml(asString(source));
    if (!xml || xml.tag !== 'StandaloneContent') {
        notes.push('Configuration: неверный корень описания автономной работы');
        return;
    }
    var out = ['2'], kinds = ['UsedItem', 'UnusedItem', 'PriorityItem'];
    for (var i = 0; i < kinds.length; i++) {
        var items = kids(xml, kinds[i]), entries = [];
        for (var j = 0; j < items.length; j++) {
            var name = text(items[j], 'Metadata'), target = ctx.ids[name];
            if (!target) { notes.push('Configuration: неизвестный объект автономной работы ' + name); return; }
            var entry = [target];
            if (kinds[i] === 'PriorityItem') {
                var priority = text(items[j], 'Priority'), unknown = /^\?(-?\d+)$/.exec(priority);
                if (priority !== 'LocalServer' && !unknown) {
                    notes.push('Configuration: неизвестный приоритет автономной работы ' + priority);
                    return;
                }
                entry.push(priority === 'LocalServer' ? '2' : unknown[1]);
            }
            entries.push(entry);
        }
        // Match the UUID order of the Designer dump, including priority pairs.
        entries.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
        out.push(String(entries.length));
        entries.forEach(function (entry) { out.push.apply(out, entry); });
    }
    var settings = kid(xml, 'DataExchangeSettings'), exchange = text(settings, 'ExchangeOnChangeData');
    var plan = text(settings, 'ExchangePlanUUID');
    var planId = plan ? ctx.ids[plan] : NIL;
    if (!planId || plan && !/^ExchangePlan\.[^.]+$/.test(plan)) {
        notes.push('Configuration: неизвестный план автономного обмена ' + plan);
        return;
    }
    var limits = ['ExchangePeriod', 'TransactionCount', 'InactiveNodesCleanupTimeout'].map(function (tag) { return text(settings, tag); });
    if (!/^(true|false)$/.test(exchange) || !limits.every(function (v) { return /^\d+$/.test(v); })) {
        notes.push('Configuration: неверные настройки автономного обмена');
        return;
    }
    var [period, transactions, cleanupTimeout] = limits;
    writeCfReferenceList(ctx, id + '.f', out.concat(planId, exchange === 'true' ? '1' : '0', period, transactions, '0', cleanupTimeout), false);
}
function writeModules(ctx, kind, id, base, notes, where) {
    (R().modules[kind] || []).forEach(function (m) {
        writeModule(ctx, (base ? base + '/' : '') + 'Ext/' + m[1], id + m[0], kind === 'Configuration');
    });
}
/* a role's rights (<id>.0), the reverse of the export's rightsXml: {10, {n, ({1, ref, 0, 3}, {0, (right, 1 | -1)×k[, m, restrictions]})×n},
 * {n, {"name", "condition"}×n}, for new objects (1 | 4294967295), for attributes, independent rights of children, 4294967295} */
function standardAttributeRight(ctx, full, kindOf, mask) {
    var section = /^(.*)\.StandardTabularSection\.([^.]+)(?:\.StandardAttribute\.([^.]+))?$/.exec(full);
    var attributeTag = '03f171e8-326f-41c6-9fa5-932a0b12cddf';
    if (section) {
        var sections = E._.STANDARD_TABULAR[kindOf(section[1])], owner = ctx.ids[section[1]];
        if (!sections || !owner) return null;
        var sectionCode = Object.keys(sections).find(function (code) { return sections[code] === section[2]; });
        if (!sectionCode) return null;
        var path = [[sectionCode, E._.STD_TS]];
        if (section[3]) {
            var attributes = sections.attributes || {};
            var attributeCode = Object.keys(attributes).find(function (code) { return attributes[code] === section[3]; });
            if (!attributeCode) return null;
            path.push([attributeCode, attributeTag]);
        }
        return ['1', owner, String(path.length)].concat(path, mask);
    }
    var m = /^(.*)\.StandardAttribute\.([^.]+)$/.exec(full);
    if (!m || !ctx.ids[m[1]]) return null;
    var kind = kindOf(m[1]);
    /* the mode of 8.2.13 names the registration period as the period */
    var code = standardAttributeCode(kind, m[2]) || kind === 'CalculationRegister' && m[2] === 'Period' && standardAttributeCode(kind, 'RegistrationPeriod');
    if (code) return ['1', ctx.ids[m[1]], '1', [code, attributeTag], mask];
    if (kind !== 'AccountingRegister') return null;
    var slot = E._.accountingDimensionSlot(m[2]);
    if (!slot) return null;
    return ['1', ctx.ids[m[1]], '2', [slot[0], attributeTag], slot, mask];
}
function standardAttributeCode(kind, name) {
    var codes = ((R().bag || {}).codes || {})[kind.replace(/\./g, '/')] || {};
    var code = Object.keys(codes).find(function (k) { return /^\{-\d+\}$/.test(k) && codes[k] === name; });
    return code ? code.slice(1, -1) : null;
}
/* an interface of 8.2: one right, as the export names it */
var DERIVED_RIGHT_BASE = { InteractiveDeletePredefinedData: 'InteractiveDelete', InteractiveSetDeletionMarkPredefinedData: 'InteractiveSetDeletionMark', InteractiveClearDeletionMarkPredefinedData: 'InteractiveClearDeletionMark', InteractiveDeleteMarkedPredefinedData: 'InteractiveDeleteMarked', ViewDataHistory: 'View', EditDataHistoryVersionComment: 'View', SwitchToDataHistoryVersion: 'View' };
var INTERFACE_RIGHTS = { 'c6de80da-a4f7-4ce9-bbeb-0b00ea564ec1': 'Use' };
function rightCondition(ctx, node, full, kind, notes, where) {
    var fields = [];
    function sectionColumn(name) {
        var dot = name.indexOf('.'), section = dot > 0 && full + '.TabularSection.' + name.slice(0, dot), id = section && ctx.ids[section];
        if (!id) return null;
        var attribute = ctx.ids[section + '.Attribute.' + name.slice(dot + 1)];
        if (attribute) return [id, ['0', attribute]];
        var number = name.slice(dot + 1) === 'LineNumber' && (standardAttributeCode(kind + '.TabularSection', 'LineNumber') || E._.LINE_NUMBER_RIGHT_CODES[kind]);
        return number ? [id, [number]] : null;
    }
    kids(node, 'field').forEach(function (el) {
        var name = text(el), id = null;
        ['Attribute', 'Dimension', 'Resource', 'AddressingAttribute', 'AccountingFlag', 'ExtDimensionAccountingFlag', 'TabularSection'].some(function (part) {
            id = ctx.ids[full + '.' + part + '.' + name];
            return id;
        });
        var code = id ? null : standardAttributeCode(kind, name) || name === 'DataVersion' && E._.DATA_VERSION_CODE[kind] || null;
        /* Section.Attribute and Section.LineNumber: the section stands before its member */
        var column = !id && !code && sectionColumn(name);
        if (id || code) fields.push([['0'], id ? ['0', id] : [code]]);
        else if (column) fields.push([['0', column[0]], column[1]]);
        else notes.push(where + ': поле ограничения ' + full + '.' + name);
    });
    var condition = kid(node, 'condition');
    return ['1', S(recText(condition ? condition.text : '')), String(fields.length)].concat(fields);
}
function rightsStream(ctx, xml, notes, where, adoptedRole) {
    var doc = B.parseXml(xml), RR = R().rights || { names: {}, order: {} }, list = [];
    var legacy = ctx.configCompatibility > 0 && ctx.configCompatibility < 80300, legacyFieldsOnly = false;
    var kindOf = function (full) { return full.split('.').filter(function (x, i) { return i % 2 === 0; }).join('.'); };
    var attributesByDefault = text(doc, 'setForAttributesByDefault');
    var defaultAttributes = attributesByDefault === 'true';
    var defaultNew = text(doc, 'setForNewObjects') === 'true';
    kids(doc, 'object').forEach(function (o) {
        var full = text(o, 'name'), kind = kindOf(full), h;
        var rights = kids(o, 'right');
        var configuration854 = kind === 'Configuration' && ctx.profile === '854';
        var adoptedConfigurationRights = kind === 'Configuration' && adoptedRole && ctx.freshExtensionImport;
        var ownedConfigurationRights = kind === 'Configuration' && !adoptedRole && ctx.freshExtensionImport;
        if (ownedConfigurationRights && !rights.length) return;
        var part = /\.(Attribute|TabularSection|Dimension|Resource|StandardAttribute|StandardTabularSection|AccountingFlag|ExtDimensionAccountingFlag|AddressingAttribute)$/.test(kind);
        // The inherited subsystem rights use mask 0. Mask 1 preserves
        // explicit denials on parts when their rights default to granted.
        /* a denial on a subsystem is explicit, mask 3 (18 of 18 in nine extensions; mask 0 only with granted, 140 of 174) */
        /* granted by default: an object with denials goes under mask 0 (БСП 3.2 ПолныеПрава, 424 of 424); one of grants only keeps mask 3 (конфигурация В) */
        var mask = defaultNew && !part && rights.some(function (r) { return text(r, 'value') === 'false'; }) ? '0'
            : /^Subsystem(\.Subsystem)*$/.test(kind) ? (rights.some(function (r) { return text(r, 'value') === 'false'; }) ? '3' : '0')
            : part && defaultAttributes && rights.some(function (r) { return text(r, 'value') === 'false'; }) ? '1' : '3';
        /* the export reads an unset main window mode or analytics client of the configuration as true whatever the mask:
         * a restrictive role that leaves them out of its XML denies them (acs.cf, 8.5.4: ExternalConnection and the analytics only) */
        var explicitWindowModes = !adoptedConfigurationRights && !ownedConfigurationRights && kind === 'Configuration' && !defaultNew && rights.length > 0;
        if (explicitWindowModes) mask = '0';
        // Version 8 stores a restriction on fields without a condition.
        if (legacy && rights.some(function (right) {
            return kids(right, 'restrictionByCondition').some(function (restriction) {
                return kids(restriction, 'field').length && !text(restriction, 'condition').trim();
            });
        })) {
            legacyFieldsOnly = true;
            mask = '0';
        }
        /* Mask 0 retains denials with access conditions and leaves absent derived rights unset.
         * An unrestricted denial still requires mask 3 when new objects default to false. */
        if (mask === '3' && !part && !defaultNew && !rights.some(function (r) {
            return text(r, 'value') === 'false' && !kids(r, 'restrictionByCondition').some(function (c) {
                return text(c, 'condition').trim();
            });
        })) {
            var given = {}, kindNames = RR.names[kind] || {};
            rights.forEach(function (r) { given[text(r, 'name')] = 1; });
            if (Object.keys(kindNames).some(function (u) { var base = DERIVED_RIGHT_BASE[kindNames[u]]; return base && given[base] && !given[kindNames[u]]; })) mask = '0';
            /* up to 8.3.8 a record that denies reading and updating denies the history too: mask 3 would show those denials */
            if (!ctx.ext && ctx.configCompatibility > 0 && ctx.configCompatibility <= 80308 && ['Read', 'Update'].every(function (name) {
                return rights.some(function (r) { return text(r, 'name') === name && text(r, 'value') === 'false'; });
            }) && Object.keys(kindNames).some(function (u) { return /^(?:Read|Update)DataHistory/.test(kindNames[u]) && !given[kindNames[u]]; })) mask = '0';
        }
        if (adoptedConfigurationRights || ownedConfigurationRights) mask = '3';
        if (/\.Standard(Attribute|TabularSection)\./.test(full)) {
            h = standardAttributeRight(ctx, full, kindOf, mask);
            if (!h) { notes.push(where + ': права стандартного реквизита ' + full + ' не собираются'); return; }
        } else {
            if (!ctx.ids[full]) { notes.push(where + ': объект прав ' + full); return; }
            h = ['1', ctx.ids[full], '0', mask];
        }
        var lookup = /^Subsystem(\.Subsystem){2,}$/.test(kind) ? 'Subsystem.Subsystem'
            : /\.(?:TabularSection\.Attribute|StandardTabularSection\.StandardAttribute)$/.test(kind) ? 'Catalog.TabularSection.Attribute'
            : /\.(?:TabularSection|StandardTabularSection)$/.test(kind) ? 'Catalog.TabularSection'
            : kind.replace(/\.StandardAttribute$/, '.Attribute');
        var names = kind === 'Interface' && !RR.names[kind] ? INTERFACE_RIGHTS : RR.names[kind] || RR.names[lookup] || RR.names['Catalog.Attribute'] || {}, byName = {};
        if (configuration854) names = Object.assign({}, names, E._.CONFIGURATION_854_ADMIN_RIGHTS);
        Object.keys(names).forEach(function (u) { if (!byName[names[u]]) byName[names[u]] = u; });
        var b = ['0'], restr = [];
        rights.forEach(function (r) {
            var n = text(r, 'name'), u = byName[n];
            if (!u) { notes.push(where + ': право ' + n + ' у ' + kind); return; }
            b.push(u, text(r, 'value') === 'true' ? '1' : '-1');
            var cl = kids(r, 'restrictionByCondition');
            if (cl.length) {
                var conditions = cl.map(function (c) { return rightCondition(ctx, c, full, kind, notes, where); });
                // The legacy record also retains a general empty restriction beside an empty field-specific one.
                if (legacy && cl.every(function (c) {
                    return kids(c, 'field').length && !text(c, 'condition').trim();
                })) conditions.unshift(['1', S(''), '0']);
                restr.push([u, [String(conditions.length)].concat(conditions)]);
            }
        });
        if (adoptedConfigurationRights || ownedConfigurationRights) {
            var suppliedRights = new Map(), administration = byName.Administration, dataAdministration = byName.DataAdministration;
            for (var i = 1; i < b.length; i += 2) {
                var id = b[i], value = b[i + 1];
                suppliedRights.set(id, value);
                if (!ownedConfigurationRights) continue;
                // The platform propagates these two writes as it reads each XML right.
                if (id === administration && value === '1') suppliedRights.set(dataAdministration, '1');
                if (id === dataAdministration && value === '-1') suppliedRights.set(administration, '-1');
            }
            var configurationRightsOrder = configuration854 ? E._.configuration854RightsOrder(RR.order.Configuration) : RR.order.Configuration;
            b = ['0'].concat(configurationRightsOrder.flatMap(function (name) {
                var id = byName[name], value = suppliedRights.get(id);
                if (value !== undefined) return [id, value];
                // A borrowed row keeps each omitted right unset. An owned row stores defaults for client and administrative rights.
                if (adoptedConfigurationRights) return [id, '2'];
                if (E._.configurationRoleDefaultRight(name, id, ctx.profile)) {
                    return [id, defaultNew ? '1' : '-1'];
                }
                return [];
            }));
        }
        if (configuration854 && !ctx.ext && doc.attrs.version === '2.22' && rights.some(function (right) {
            return text(right, 'name') === 'Administration' && (text(right, 'value') === 'true') !== defaultNew;
        })) {
            // XML omits explicit rights equal to the role default. Write those cells
            // so the platform does not infer them from Administration as in a legacy record.
            var supplied = new Set(rights.map(function (right) { return text(right, 'name'); }));
            Object.entries(E._.CONFIGURATION_854_ADMIN_RIGHTS).forEach(function (entry) {
                if (!supplied.has(entry[1])) b.push(entry[0], defaultNew ? '1' : '-1');
            });
        }
        /* a right derived from another the XML leaves out beside its base: under mask 3 the record keeps it unset (2), else the
         * export would read it false (Расширение_ИсправлениеОшибок: ПодтверждениеЗачисленияЗарплаты, the history rights) */
        if (mask === '3' && !/^Subsystem/.test(kind)) {
            var listed = {};
            rights.forEach(function (r) { listed[text(r, 'name')] = 1; });
            Object.keys(names).forEach(function (u) {
                var base = DERIVED_RIGHT_BASE[names[u]];
                if (base && listed[base] && !listed[names[u]] && b.indexOf(u) < 0) b.push(u, '2');
            });
        }
        /* the configuration keeps the main window modes and the analytics client true even when its role
         * grants them by default and the export leaves them out (БСП 3.2 ПолныеПрава) */
        if (kind === 'Configuration' && mask === '0') Object.keys(names).forEach(function (u) {
            var name = names[u];
            if (b.indexOf(u) >= 0 || !/^(MainWindowMode\w+|AnalyticsSystemClient)$/.test(name)) return;
            // An omitted client right also needs an explicit denial in a restrictive role.
            if (explicitWindowModes) b.push(u, '-1');
            else if (defaultNew) b.push(u, '1');
        });
        if (restr.length) {
            // Conditions require the version that declares the right count.
            b[0] = '1';
            b.splice(1, 0, String((b.length - 1) / 2));
            b.push(String(restr.length));
            restr.forEach(function (x) { b.push(x); });
        }
        list.push([h, b]);
    });
    var tpl = kids(doc, 'restrictionTemplate').map(function (t) {
        var condition = kid(t, 'condition');
        return [S(text(t, 'name')), S(recText(condition ? condition.text : ''))];
    });
    var flag = function (tag, f) { return text(doc, tag) === 'true' ? '1' : f; };
    var attributeFlag = defaultAttributes ? '1' : attributesByDefault === 'false' ? '4294967295' : '0';
    return [legacyFieldsOnly ? '8' : '10', [String(list.length)].concat(list), [String(tpl.length)].concat(tpl), flag('setForNewObjects', '4294967295'),
        attributeFlag, flag('independentRightsOfChildObjects', '0'), '4294967295'];
}
function asBytes(d) { return typeof d === 'string' ? new TextEncoder().encode(d) : d; }

function writeClientInterface(ctx, stream, notes) {
    var file = 'Ext/ClientApplicationInterface.xml';
    if (ctx.files[file] == null) return;
    var doc = parseDoc(ctx.files[file]), shape = E._.CLIENT_INTERFACE, sides = new Map(), defs = [], seen = new Set();
    var sideCodes = new Map(shape.sides.map(function (side) { return [side[1], side[0]]; }));
    function panel(el) {
        var id = el && el.attrs.id, uuid = text(el, 'uuid'), height = text(el, 'height') || '0';
        if (!el || el.tag !== 'panel' || !UUID.test(id) || !UUID.test(uuid) || !/^\d+$/.test(height) ||
            el.kids.some(function (child) { return child.tag !== 'uuid' && child.tag !== 'height'; })) return null;
        return ['0', id, uuid, '2', height];
    }
    function group(el) {
        var items = ['0', String(el.kids.length)];
        for (var i = 0; i < el.kids.length; i++) {
            var child = el.kids[i], p = child.tag === 'group' && child.kids.length === 1 && panel(child.kids[0]);
            if (!p) return null;
            items.push(shape.panel, p);
        }
        return ['0', el.attrs.id, '0', items];
    }
    function unsupported() { notes.push(file + ': неизвестный формат панели'); }
    if (!doc || doc.tag !== 'ClientApplicationInterface' || doc.attrs['xsi:type'] !== 'InterfaceLayouter') { unsupported(); return; }
    for (var i = 0; i < doc.kids.length; i++) {
        var el = doc.kids[i], side = sideCodes.get(el.tag);
        if (side) {
            var list = sides.get(side) || ['0', '0'];
            for (var j = 0; j < el.kids.length; j++) {
                var item = el.kids[j], grouped = item.tag === 'group' && UUID.test(item.attrs.id);
                var value = grouped ? group(item) : panel(item);
                if (!value) { unsupported(); return; }
                list.push(grouped ? shape.group : shape.panel, value);
            }
            list[1] = String((list.length - 2) / 2);
            sides.set(side, list);
        } else {
            var id = el.attrs.id;
            if (el.tag !== 'panelDef' || !UUID.test(id) || seen.has(id)) { unsupported(); return; }
            seen.add(id);
            if (el.kids.length === 1 && /^(?:Text|PictureOnLeftAndText)$/.test(text(el, 'spr'))) defs.push('2', [id, '2', text(el, 'spr') === 'Text' ? '2' : '4']);
            else if (!el.kids.length && id === shape.specialPanel) defs.push('1', [id, '1', S('')]);
            else if (!el.kids.length) defs.push('2', [id, '0']);
            else { unsupported(); return; }
        }
    }
    var previous = ctx.originalRecord && ctx.originalRecord(stream);
    var legacy = previous && previous[0] === '0' && defs.length === 2 * shape.defaultPanels.length &&
        shape.defaultPanels.every(function (id, index) {
            var def = defs[2 * index + 1];
            return defs[2 * index] === '2' && def[0] === id && def.length === 2 && def[1] === '0';
        });
    var tree = [legacy ? '0' : '1'];
    ['1', '2', '3', '4'].forEach(function (code) { tree.push(['0', code, sides.get(code) || ['0', '0']]); });
    emitMetadataDescriptor(ctx, stream, legacy ? tree : tree.concat(defs, ['0']));
}

function configurationPropertiesSection(tree) {
    return Array.isArray(tree) && tree.find(function (value) { return Array.isArray(value) && value[0] === CONFIG_PROPS; });
}

function configurationRecord(tree) {
    var section = configurationPropertiesSection(tree);
    var head = section && E._.headPath(section, null);
    return head && E._.recordOf(tree, head[head.length - 1][1][2], false);
}

function matchesIndexedExtensionStream(ctx, tree, expected, tryMem8) {
    return matchesIndexedExtensionBytes(ctx, streamBytes(B.brace(tree)), expected, tryMem8);
}
function matchesIndexedExtensionBytes(ctx, bytes, expected, tryMem8) {
    return sha1b64(ctx.deflateExtension(bytes)) === expected ||
        !!tryMem8 && sha1b64((ctx.deflateExtensionMem8 ||= configurationDeflater(true, 8))(bytes)) === expected;
}

/* XML omits an empty extended-value list and the order of these states.
 * Try the native alternatives and retain only a byte-verified candidate. */
function restoreIndexedNameBlock(ctx, tree, expected, nb) {
    var extendedHead = nb[0] === '2' && /^\d+$/.test(nb[6]) &&
        nb.length === 8 + 2 * Number(nb[6]) && UUID.test(nb[nb.length - 1]);
    var pairs = nbPairs(nb), sorted = pairs.slice().sort();
    var byState = pairs.slice().sort(function (a, b) { return Number(a[1]) - Number(b[1]); });
    var orders = [pairs, sorted];
    if (byState.some(function (pair, i) { return pair !== sorted[i]; })) orders.push(byState);
    var changed = false;
    for (var order of orders) {
        var reordered = order.some(function (pair, i) { return pair !== pairs[i]; });
        if (!reordered && order !== pairs) continue;
        if (reordered) {
            setPairs(nb, order);
            changed = true;
            if (matchesIndexedExtensionStream(ctx, tree, expected)) return true;
        }
        if (extendedHead) {
            nb[0] = '3';
            nb.push('0');
            if (matchesIndexedExtensionStream(ctx, tree, expected)) return true;
            nb.pop();
            nb[0] = '2';
        }
    }
    if (changed) setPairs(nb, pairs);
    /* Types added without a check: the Designer keeps no state beside them, the XML import does. */
    var stated = pairs.filter(function (pair) { return pair[0] !== E._.EXTENDED_TYPE_PROPERTY || pair[1] !== '3'; });
    if (stated.length !== pairs.length) {
        setPairs(nb, stated);
        if (matchesIndexedExtensionStream(ctx, tree, expected) || restoreIndexedNameBlock(ctx, tree, expected, nb)) return true;
        setPairs(nb, pairs);
    }
    return false;
}
function restoreIndexedOwnedDescriptor(ctx, tree, kind, record, expected) {
    // A current XML import adds an empty manual-check list and Auto to owned names.
    var names = [];
    (function shortenNames(block) {
        if (!Array.isArray(block)) return;
        if (block[0] === '4' && block.length === 11 && block[1]?.[0] === '1' &&
            UUID.test(block[1]?.[2]) && isStr(block[2]) && block[5] === '0' &&
            block[6] === '0' && block[9] === '0' && block[10] === '3') {
            block[0] = '3';
            block.length = 9;
            names.push(block);
            return;
        }
        block.forEach(shortenNames);
    })(tree);
    if (!names.length) return false;
    if (matchesIndexedExtensionStream(ctx, tree, expected, true)) return true;
    var layout = E._.EXTENSION_CHANGE_RECORDS[kind], body = layout && E._.extensionChangeBody(kind, record);
    if (body && body[0] === layout[1] && body.length === layout[2] + 1 && body.at(-1) === '1') {
        body[0] = layout[0];
        body.pop();
        if (matchesIndexedExtensionStream(ctx, tree, expected, true)) return true;
        // Both lengths of the version-13 managed form occur in saved extensions.
        if (kind === 'Form' || kind === 'CommonForm') {
            body[0] = '13';
            if (matchesIndexedExtensionStream(ctx, tree, expected, true)) return true;
            if (body.at(-1) === '0') {
                body.pop();
                if (matchesIndexedExtensionStream(ctx, tree, expected, true)) return true;
                body.push('0');
            }
            body[0] = '14';
        }
        body[0] = layout[1];
        body.push('1');
    }
    if (kind === 'Enum' && restoreIndexedEnumColors(tree, function () {
        return matchesIndexedExtensionStream(ctx, tree, expected, true);
    })) return true;
    if (kind === 'Catalog' || kind === 'InformationRegister') {
        var matches = function () { return matchesIndexedExtensionStream(ctx, tree, expected, true); };
        if (restoreIndexedAttributeTails(tree, kind, matches)) return true;
        if (kind === 'Catalog' && restoreIndexedCatalogReferenceFill(ctx, tree, matches)) return true;
        var properties = tree[1];
        if (kind === 'InformationRegister' && record.sig === '33/39>0/2' &&
            properties[18] === '0' && properties[23] === '0') {
            // The export always reports a disabled period filter on a nonperiodical register.
            properties[23] = '1';
            if (matches() || restoreIndexedAttributeTails(tree, kind, matches)) return true;
            properties[23] = '0';
        }
    }
    names.forEach(upgradeOwnedNameBlock);
    return false;
}
function restoreIndexedAttributeTails(tree, kind, matches) {
    var group = groupsOf(tree, R().memberTags[kind] || {}).Attribute;
    var current = kind === 'Catalog' ? '6' : '5', previous = kind === 'Catalog' ? '5' : '4';
    var length = kind === 'Catalog' ? 8 : 7, changed = [];
    for (var item of (group || []).slice(2)) {
        var body = item[0];
        if (!Array.isArray(body) || body[0] !== current || body.length !== length ||
            body[1]?.[0] !== '27' || body[1].length !== 23 ||
            body[length - 2] !== '0' || SV(body[length - 1]) !== '{1,' + NIL + '}') continue;
        body[0] = previous;
        body.length -= 2;
        changed.push(body);
    }
    if (!changed.length) return false;
    if (matches()) return true;
    changed.forEach(function (body) { body[0] = current; body.push('0', ['1', NIL]); });
    return false;
}
function restoreIndexedCatalogReferenceFill(ctx, tree, matches) {
    var attributes = groupsOf(tree, R().memberTags.Catalog).Attribute;
    for (var item of (attributes || []).slice(2)) {
        var member = E._.recordOf(item, null, false);
        if (member?.sig !== '6/8>27/23>2/3' || member.nb[5] !== '0') continue;
        var cells = item[0][1], pattern = cells[1]?.[2], fill = cells[19];
        var type = pattern?.length === 2 && pattern[0]?.s === 'Pattern' && pattern[1]?.[0]?.s === '#' &&
            ctx.exportCtx.types[pattern[1][1]];
        if (!/^CatalogRef\./.test(type || '') || SV(fill) !== '{"U"}') continue;
        // A legacy empty string on a reference is exported as a nil fill value.
        cells[19] = [S('S'), S('')];
        if (matches()) return true;
        cells[19] = fill;
    }
    return false;
}
function restoreIndexedObjectDescriptor(ctx, id, kind, tree) {
    var expected = ctx.indexedExtensionVersions?.get(id);
    if (!expected) return;
    var record = E._.recordOf(tree, id, false), nb = record && record.nb;
    if (ctx.freshExtensionImport && ctx.profile === '854' && nb?.[5] === '0' &&
        restoreIndexedOwnedDescriptor(ctx, tree, kind, record, expected)) return;
    if (ctx.freshExtensionImport && ctx.profile === '854' && kind === 'Language' && nb?.[0] === '4' &&
        nb[5] === '1' && nb.at(-2) === '0' && nb.at(-1) === '3' && E._.extensionObjectActionIndex(nb) === nb.length - 1) {
        nb[0] = '3';
        nb.length -= 2;
        if (matchesIndexedExtensionStream(ctx, tree, expected, true)) return;
        nb[0] = '4';
        nb.push('0', '3');
    }
    if (kind === 'Role' && record?.sig === '6/5' && nb[5] === '0') {
        // The role's XML omits its binary marker. The index can distinguish the two values.
        var marker = tree[1][2];
        if (marker === '0' || marker === '1') {
            tree[1][2] = marker === '0' ? '1' : '0';
            if (!matchesIndexedExtensionStream(ctx, tree, expected)) tree[1][2] = marker;
        }
        return;
    }
    if (!nb || nb[5] !== '1' || restoreIndexedNameBlock(ctx, tree, expected, nb)) return;
    // The 8.3 value record can omit its default color entirely.
    if (kind === 'Enum' && ctx.fmt === '83') restoreIndexedEnumColors(tree, function () {
        return matchesIndexedExtensionStream(ctx, tree, expected) || restoreIndexedNameBlock(ctx, tree, expected, nb);
    });
}
var DEFAULT_ENUM_VALUE_COLOR = '["4","4",["0"],"4"]';
function restoreIndexedEnumColors(tree, matches) {
    var colors = legacyEnumValueBodies(tree);
    if (!colors.length) return false;
    var removed = colors.map(function (body) { body[0] = '0'; return body.pop(); });
    if (matches()) return true;
    colors.forEach(function (body, i) { body[0] = '1'; body.push(removed[i]); });
    return false;
}
function legacyEnumValueBodies(tree) {
    var group = tree.find(function (cell) { return isGroup(cell) && cell[0] === 'bee0a08c-07eb-40c0-8544-5c364c171465'; });
    return group ? group.slice(2).map(function (record) { return record[0]; }).filter(function (body) {
        return Array.isArray(body) && body[0] === '1' && body.length === 3 && JSON.stringify(body[2]) === DEFAULT_ENUM_VALUE_COLOR;
    }) : [];
}

/* The platform can export the same plain root properties from different
 * state lists. Restore an alternate only when its bytes match the index. */
function restoreIndexedExtensionRoot(ctx, cfgEl, tree) {
    var expected = ctx.indexedExtensionVersions?.get(cfgEl.attrs.uuid);
    if (!expected) return;
    var rec = configurationRecord(tree);
    var metadata = rec && R().kinds[ctx.fmt].Configuration[rec.sig];
    if (!metadata) return;
    var tags = ['DefaultLanguage', 'InterfaceCompatibilityMode', 'DefaultRoles'];
    var props = kid(cfgEl, 'Properties');
    if (!tags.every(function (tag) {
        var property = kid(props, tag);
        return property && Object.keys(property.attrs).length === 0;
    })) return;
    var rules = E._.configurationRules(metadata, rec.sig);
    var ids = tags.map(function (tag) { return rules.props[tag]?.presence?.path; });
    if (!ids.every(function (id) { return id && id.startsWith('@ps:'); })) return;
    ids = ids.map(function (id) { return id.slice(4); });
    var states = nbPairs(rec.nb);
    if (!ids.every(function (id) { return states.some(function (pair) { return pair[0] === id; }); })) return;
    var other = states.filter(function (pair) { return !ids.includes(pair[0]); });
    var checked = other.concat(ids.map(function (id, i) { return [id, CONFIGURATION_ROOT_STATES[tags[i]]]; }));
    setPairs(rec.nb, checked);
    if (matchesIndexedExtensionStream(ctx, tree, expected)) return;
    // XML import can place the two run-mode states between the root checks.
    var importOrder = ['DefaultRunMode', 'InterfaceCompatibilityMode', 'UsePurposes', 'DefaultRoles', 'DefaultLanguage'];
    var importIds = importOrder.map(function (tag) { return rules.props[tag]?.presence?.path?.slice(4); });
    var imported = checked.slice().sort(function (a, b) {
        var ai = importIds.indexOf(a[0]), bi = importIds.indexOf(b[0]);
        return (ai < 0 ? importIds.length : ai) - (bi < 0 ? importIds.length : bi);
    });
    setPairs(rec.nb, imported);
    if (matchesIndexedExtensionStream(ctx, tree, expected)) return;
    if (ctx.fmt === '85') {
        setPairs(rec.nb, other.concat([ids[2], ids[0], ids[1]].map(function (id) { return [id, '1']; })));
        if (matchesIndexedExtensionStream(ctx, tree, expected)) return;
    }
    setPairs(rec.nb, states);
}

var LEGACY_EXTENSION_ROOT_SIGNATURE = CONFIG_PROPS + '/2>1/28>68/61>0/2';

function legacy854RootElement(cfgEl) {
    var props = kid(cfgEl, 'Properties');
    var defaults = {
        DefaultExtensionPropertyCheckAction: 'Error',
        TypeReductionByConfigurationExtensionMode: 'TransformValues'
    };
    function isLeaf(node, value) {
        return !node.kids.length && !Object.keys(node.attrs).length && text(node) === value;
    }
    var names = ['ExtendedObject', 'CheckedObject', 'NotifiedObject', 'AdoptedObject'];
    var actionTag = 'ActionOnExtendedConfigurationObjectsMissing';
    var omitted = new Set();
    for (var tag of Object.keys(defaults).concat(actionTag)) {
        var nodes = kids(props, tag), node = nodes[0];
        if (nodes.length !== 1) return;
        if (tag === actionTag) {
            if (Object.keys(node.attrs).length || /\S/.test(node.text) || node.kids.length !== names.length ||
                !names.every(function (name) {
                    var entries = kids(node, name);
                    return entries.length === 1 && isLeaf(entries[0], 'Error');
                })) return;
        } else if (!isLeaf(node, defaults[tag])) return;
        omitted.add(node);
    }
    // These explicit XML defaults are supplied by 8.5.4 when exporting the old record.
    var legacyProps = { ...props, kids: props.kids.filter(function (node) { return !omitted.has(node); }) };
    return { ...cfgEl, kids: cfgEl.kids.map(function (node) { return node === props ? legacyProps : node; }) };
}

function matchesLegacy854Root(ctx, cfgEl, tree, expected) {
    var rec = configurationRecord(tree), nb = rec.nb, states = nbPairs(nb);
    var suffix = 7 + 2 * states.length;
    if (nb[0] !== '4' || nb.length !== suffix + 4 || nb.slice(suffix + 1).join(',') !== '0,0,3') return false;
    var rules = E._.configurationRules(kindRules(ctx.fmt, 'Configuration', rec.sig, ctx), rec.sig);
    var namesById = E._.statePropertyNames('Configuration', rules, '4');
    var order = ['CommandInterface', 'UsePurposes', 'DefaultLanguage', 'MainSectionCommandInterface',
        'DefaultRunMode', 'DefaultRoles', 'ManagedApplicationModule'];
    var ranks = new Map(order.map(function (name, index) {
        var path = rules.props[name]?.presence?.path;
        var id = path?.startsWith('@ps:') ? path.slice(4) : Object.keys(namesById).find(function (id) { return namesById[id] === name; });
        return [id, index];
    }));
    if (!states.every(function (pair) { return ranks.has(pair[0]); })) return false;
    nb[0] = '3';
    nb.length -= 2;
    setPairs(nb, states.sort(function (a, b) { return ranks.get(a[0]) - ranks.get(b[0]); }));

    var tail = tree[tree.length - 1];
    if (tail?.length !== 2 || tail[0]?.length !== 3 || tail[0][0] !== '1' ||
        tail[0][1]?.s !== '' || tail[0][2]?.s !== '' || tail[1]?.length !== 1) return false;
    tail[0][0] = '0';
    tail.pop();

    var props = kid(cfgEl, 'Properties'), body = configurationPropertiesSection(tree)[1][1];
    if (!kid(props, 'InterfaceCompatibilityMode') && body[38] === '3') body[38] = '2';
    var explicitMode = kid(props, 'CompatibilityMode');
    var keepsDynamicListState = explicitMode || !ctx.hasDynamicListServerState || +body[26] < 80300 || +body[26] >= 80319;
    if (keepsDynamicListState && matchesIndexedExtensionStream(ctx, tree, expected)) return true;
    if (explicitMode) return false;
    // The pre-8.5 configuration compatibility cell can be implicit in the extension XML.
    for (var mode = 80319; mode <= 80327; mode++) {
        body[26] = String(mode);
        if (matchesIndexedExtensionStream(ctx, tree, expected)) return true;
    }
    return false;
}

function rootStream(ctx, cfgEl, src, objects, notes, forcedSignature, legacy854) {
    var kind = ctx.ext ? 'Configuration:cfe' : 'Configuration:cf';
    var readOriginal = ctx.ext ? ctx.originalExtensionRecord : ctx.originalRecord;
    var original = readOriginal && readOriginal(cfgEl.attrs.uuid);
    var previousRecord = configurationRecord(original);
    var previous = configurationPropertiesSection(original);
    var shapeFormat = ctx.fmt, signature = forcedSignature;
    if (!signature && previousRecord && ((R().kinds[ctx.fmt] || {}).Configuration || {})[previousRecord.sig]) {
        var key = (ctx.ext ? '1|' : '0|') + previousRecord.sig;
        var sourceFormat = [ctx.fmt, ctx.fmt === '85' ? '83' : '85'].find(function (format) {
            var candidates = ((SK()[format] || {})[kind] || {})[key] || [];
            return candidates.some(function (candidate) { return !fromHoldout(candidate.src, ctx.holdout); });
        });
        if (sourceFormat) { shapeFormat = sourceFormat; signature = previousRecord.sig; }
    }
    var tags = propTags(cfgEl);
    tags.values = propLines(src);
    var props = kid(cfgEl, 'Properties');
    var current854 = ctx.profile === '854' && !legacy854;
    if (current854) signature = CONFIG_PROPS + '/2>1/29>76/77>0/2';
    var tree = skeleton(shapeFormat, kind, null, ctx.holdout, notes, 'Configuration', tags, signature);
    if (!tree) return null;
    tree[1] = [cfgEl.attrs.uuid];
    /* the configuration's own record: the section of its properties */
    var sec = configurationPropertiesSection(tree);
    if (current854) {
        var propertiesBody = sec[1][1];
        propertiesBody[0] = '79';
        if (!ctx.ext) {
            // XML import defaults both configuration modes to the current platform.
            propertiesBody[26] = '80504';
            propertiesBody[43] = '80504';
        }
        // 8.5.4 omits DontUse from the native XML.
        propertiesBody.push(ctx.ext && !ctx.legacyExtensionPolicy ? '1' : '0',
            ctx.ext ? E._.defaultExtensionMissingActionsRecord(ctx.legacyExtensionPolicy) : ['0'], '0', '1');
        sec[1].splice(27, 0, ['c2d63c52-1e2e-45af-bb2d-490d6cf869bf', '0']);
        sec[1][2] = String(Number(sec[1][2]) + 1);
    }
    var rec = configurationRecord(tree);
    if (!rec) { notes.push('Configuration: в скелете нет раздела свойств'); return null; }
    /* the record's own id is the configuration's ContainedObject of its class */
    var fake = { tag: cfgEl.tag, name: cfgEl.name, attrs: { uuid: rec.nb[1][2] }, kids: cfgEl.kids, text: '' };
    writeHead(ctx, 'Configuration', rec, fake, notes, 'Configuration', '');
    writeInternal(ctx, 'Configuration', rec, cfgEl, src, null, notes, 'Configuration');
    rec.root = tree;
    writeProps(ctx, 'Configuration', rec, cfgEl, src, notes, 'Configuration');
    var body = sec[1] && sec[1][1];
    if (ctx.ext && (body?.[0] === '76' && body.length === 77 || current854 && body?.[0] === '79' && body.length === 81 ||
        legacy854 && body?.[0] === '68' && body.length === 61)) {
        // This layout keeps the declared mode and the single default role in two cells each.
        if (/^8\d{4}$/.test(body[43])) body[26] = body[43];
        var defaultRoles = kids(kid(props, 'DefaultRoles'), 'Item');
        if (defaultRoles.length === 1) {
            var roleId = ctx.ids[text(defaultRoles[0])];
            if (objects.some(function (o) { return o.kind === 'Role' && o.id === roleId; })) body[12] = roleId;
        }
    }
    /* the objects by their classes' groups */
    var byKind = {};
    objects.forEach(function (o) { (byKind[o.kind] ||= []).push(o.id); });
    var CL = R().classes, placed = {};
    for (var s = 3; s < tree.length; s++) (function walk(v, d) {
        if (!Array.isArray(v) || d > 6) return;
        for (var i = 0; i < v.length; i++) {
            var g = v[i];
            if (isGroup(g) && CL[g[0]]) { var ids = byKind[CL[g[0]]] || []; v[i] = [g[0], String(ids.length)].concat(ids); placed[CL[g[0]]] = 1; }
            else walk(g, d + 1);
        }
    })(tree[s], 0);
    Object.keys(byKind).forEach(function (k) { if (!placed[k]) notes.push('Configuration: нет группы для вида ' + k); });
    /* the messages of permissions: {2, n, {code, used, said, {1, lang, text}}×n} in cell 51, the export reads them there
       (ДО: 7 messages); a permission without a message keeps the learned cell, its "used" flag the XML does not give */
    var permissionProps = sec[1] && sec[1][1], permissionCell = Array.isArray(permissionProps) && permissionProps[51], mobileEl = kid(props, 'UsedMobileApplicationFunctionalities');
    if (mobileEl && Array.isArray(permissionCell) && permissionCell[0] === '2') {
        var permissionCodes = new Map(E._.mobilePermissions || []);
        kids(mobileEl, 'permissionMessage').forEach(function (pmEl) {
            var code = permissionCodes.get(text(pmEl, 'permission')), items = kids(kid(pmEl, 'description'), 'item');
            var row = code && permissionCell.find(function (r, i) { return i > 1 && Array.isArray(r) && r[0] === code; });
            if (!row || !items.length) { notes.push('Configuration: сообщение разрешения ' + text(pmEl, 'permission')); return; }
            var textCell = [String(items.length)];
            items.forEach(function (it) { textCell.push(S(text(it, 'lang')), S(text(it, 'content'))); });
            row.length = 3; row[1] = '1'; row[2] = '1'; row.push(textCell);
        });
    }
    var tail = tree[tree.length - 1];
    if (Array.isArray(original)) {
        var currentProps = sec[1] && sec[1][1], oldProps = previous && previous[1] && previous[1][1];
        var platformMode = ctx.fmt === '85' ? '80501' : '80327';
        var mobileTag = 'UsedMobileApplicationFunctionalities';
        if (ctx.ext && previousRecord && rec.sig === previousRecord.sig &&
            Array.isArray(oldProps) && Array.isArray(currentProps) && oldProps.length === currentProps.length) {
            var oldRules = R().kinds[ctx.fmt].Configuration[previousRecord.sig].props;
            if (oldRules.DefaultLanguage && oldRules.DefaultLanguage.path === '.3.1.1.10' &&
                !kid(props, 'DefaultLanguage') && !presentOf(oldRules.DefaultLanguage, previousRecord) &&
                UUID.test(oldProps[10])) currentProps[10] = oldProps[10];
            if (oldProps[0] === '68' && UUID.test(oldProps[12])) currentProps[12] = oldProps[12];
            if (oldRules.DefaultRoles && oldRules.DefaultRoles.path === '.3.1.1.39' &&
                !kid(props, 'DefaultRoles') && !presentOf(oldRules.DefaultRoles, previousRecord) &&
                Array.isArray(oldProps[39])) currentProps[39] = oldProps[39];
            if (oldProps[0] === '63') {
                // This version omits the legacy mobile list and mirrors the compatibility mode.
                if (!kid(props, mobileTag) && Array.isArray(oldProps[40])) currentProps[40] = oldProps[40];
                if (oldProps[26] === oldProps[43] && /^8\d{4}$/.test(currentProps[26])) currentProps[43] = currentProps[26];
            }
            if (oldProps[0] === '68' && oldProps[26] === oldProps[43] && /^8\d{4}$/.test(currentProps[43])) {
                currentProps[26] = currentProps[43];
            }
            var oldStates = nbPairs(previousRecord.nb), states = nbPairs(rec.nb);
            if (oldRules.DefaultRoles && oldRules.DefaultRoles.path === '.3.1.1.39' &&
                JSON.stringify(oldProps[39]) === JSON.stringify(currentProps[39])) {
                var rolesState = oldRules.DefaultRoles.presence.path.slice(4);
                var oldRoles = oldStates.find(function (pair) { return pair[0] === rolesState; });
                var currentRoles = states.find(function (pair) { return pair[0] === rolesState; });
                if (oldRoles && currentRoles) currentRoles[1] = oldRoles[1];
            }
            var mode = oldRules.DefaultRunMode, purposes = oldRules.UsePurposes;
            if (mode && purposes && mode.presence && purposes.presence &&
                mode.presence.path.indexOf('@ps:') === 0 && purposes.presence.path.indexOf('@ps:') === 0 &&
                kid(props, 'DefaultRunMode') && kid(props, 'UsePurposes') &&
                presentOf(mode, previousRecord) && presentOf(purposes, previousRecord) &&
                getAt(original, mode.path) === getAt(tree, mode.path) &&
                SV(getAt(original, purposes.path)) === SV(getAt(tree, purposes.path))) {
                // Keep the original states for unchanged values.
                var modeIds = [mode.presence.path.slice(4), purposes.presence.path.slice(4)];
                states = states.filter(function (pair) { return modeIds.indexOf(pair[0]) < 0; })
                    .concat(oldStates.filter(function (pair) { return modeIds.indexOf(pair[0]) >= 0; }));
                setPairs(rec.nb, states);
            }
            if (JSON.stringify(oldStates.slice().sort()) === JSON.stringify(states.slice().sort())) setPairs(rec.nb, oldStates);
        }
        // A CF export raises an older stored extension compatibility to the platform version.
        if (Array.isArray(oldProps) && Array.isArray(currentProps) && oldProps[0] === currentProps[0] &&
            currentProps[43] === platformMode && /^8\d{4}$/.test(oldProps[43]) && +oldProps[43] < +platformMode) {
            currentProps[43] = oldProps[43];
        }
        var mobile = kid(props, mobileTag) && propLines(src)[mobileTag];
        if (mobile && Array.isArray(oldProps) && Array.isArray(currentProps) && oldProps[0] === currentProps[0] &&
            E._.CONV.functionalities(mobileTag, oldProps[53], ctx.exportCtx, { root: original }) === mobile) {
            // These related legacy blocks carry state that the XML property leaves implicit.
            [40, 51, 53].forEach(function (index) {
                if (Array.isArray(oldProps[index]) && Array.isArray(currentProps[index])) currentProps[index] = oldProps[index];
            });
        }
        var oldTail = original[original.length - 1];
        if (Array.isArray(tail) && Array.isArray(oldTail) && tail.length === 2 && oldTail.length === 2 &&
            Array.isArray(tail[1]) && tail[1].length === 1 && /^-?\d+$/.test(tail[1][0]) &&
            Array.isArray(oldTail[1]) && oldTail[1].length === 1 && /^-?\d+$/.test(oldTail[1][0])) {
            var value = tail[1][0];
            tail[1][0] = oldTail[1][0];
            if (JSON.stringify(tree) !== JSON.stringify(original)) tail[1][0] = value;
        }
    }
    return tree;
}

function registerDescriptor(ctx, full, el, path, notes, declaredName, ids = ctx.descriptorIds) {
    var id = el.attrs.uuid, key = id && id.toLowerCase();
    var descriptorName = declaredName !== undefined && text(kid(el, 'Properties'), 'Name');
    var knownId = key && ids.get(key);
    var invalid;
    if (declaredName !== undefined && descriptorName !== declaredName) {
        invalid = path + ': объявлено имя ' + declaredName + ', в дескрипторе указано ' + (descriptorName || '(пусто)');
    } else if (Object.hasOwn(ctx.ids, full)) {
        invalid = full + ': повторное объявление в ChildObjects';
    } else if (knownId) {
        invalid = path + ': UUID ' + id + ' уже используется объектом ' + knownId;
    }
    if (invalid) {
        notes.push(invalid);
        checkBuildNotes(ctx.checkNotes, notes);
        return false;
    }
    if (key) ids.set(key, full);
    return true;
}

/* the names of an object and its members (Kind.Name.Tag.Name…) and its generated types */
function named(ctx, full, el, base, notes) {
    var id = el.attrs.uuid;
    ctx.ids[full] = id; ctx.exportCtx.names[id] = full;
    /* an attribute of one reference type: the object it refers to */
    var type = kid(kid(el, 'Properties'), 'Type');
    var components = type ? type.kids.filter(function (item) { return /^(Type|TypeSet|TypeId)$/.test(item.tag); }) : [];
    var single = components.length === 1 && components[0], rm = single && single.tag === 'Type' && /^cfg:(\w+)Ref\.(.+)$/.exec(text(single));
    if (rm) ctx.refOf[full] = rm[1] + '.' + rm[2];
    var recordSet = single && single.tag === 'Type' && /^cfg:((?:Accounting|Accumulation|Calculation|Information)Register)RecordSet\.([^.]+)$/.exec(text(single));
    if (recordSet) (ctx.recordSetTypes ||= {})[id] = text(single);
    if (single && single.tag === 'Type' && Object.hasOwn(FX._.tables.METADATA_MEMBER_COLUMNS, text(single))) {
        (ctx.metadataMemberTypes ||= {})[id] = text(single);
    }
    /* A member or another defined type can refer through a single defined type. */
    var dm = single && single.tag === 'TypeSet' && /^cfg:(DefinedType\.[^.]+)$/.exec(text(single));
    if (dm) (ctx.refDefined ||= {})[full] = dm[1];
    var owners = kids(kid(kid(el, 'Properties'), 'Owners'), 'Item');
    if (owners.length === 1) ctx.refOf[full + '.Owner'] = text(owners[0]);
    kids(kid(el, 'InternalInfo'), 'GeneratedType').forEach(function (g) {
        var tid = text(g, 'TypeId');
        ctx.exportCtx.types[tid] = g.attrs.name; ctx.ownTypes['cfg:' + g.attrs.name] = tid;
    });
    var parts = full.split('.');
    var kind = parts.length === 2 ? parts[0] : parts.length === 4 ? parts[0] + '/' + parts[2] : '';
    if (parts[0] === 'ExternalDataSource' && ['Table', 'Cube', 'DimensionTable'].includes(el.tag)) kind = el.tag;
    var owner = kind === 'DimensionTable' ? parts[1] + '.' + parts[3] : parts[1];
    var generated = kind && generatedTypes(ctx, kind, el, owner);
    if (generated) generated.forEach(function (entry) {
        ctx.exportCtx.types[entry.type] = entry.name;
        ctx.ownTypes['cfg:' + entry.name] = entry.type;
    });
    var inlineIds;
    (kid(el, 'ChildObjects') || { kids: [] }).kids.forEach(function (c) {
        if (c.attrs.uuid) {
            var inlineName = full + '.' + c.tag + '.' + text(kid(c, 'Properties'), 'Name');
            // Inline members have no independent stream; their UUID is local to the owner.
            registerDescriptor(ctx, inlineName, c, base + '.xml', notes, undefined, inlineIds ||= new Map());
            named(ctx, inlineName, c, base, notes);
            return;
        }
        var dir = R().memberDirs[c.tag];
        if (!dir) return;
        var name = c.text.trim(), memberBase = base + '/' + dir + '/' + name;
        var file = memberBase + '.xml', source = ctx.files[file];
        var member = source != null && kid(B.parseXml(descriptorSource(source)), c.tag);
        if (!member) return;
        var memberName = full + '.' + c.tag + '.' + name;
        registerDescriptor(ctx, memberName, member, file, notes, name);
        named(ctx, memberName, member, memberBase, notes);
    });
}
/* a member of a form's path by the names before it: a tabular section, then its attribute; an attribute of one reference type,
 * then a member of the object it refers to ({-k} for its standard attribute, as the unpack names those) */
/* several objects with it: the one named as the attribute that leads there (Номенклатура.Артикул, not НоменклатураКонтрагентов) */
function uniqueMember(ctx, n, hint) {
    var re = /^(Catalog|Document|ChartOfCharacteristicTypes|ChartOfAccounts|ChartOfCalculationTypes|ExchangePlan|BusinessProcess|Task)\.[^.]+\.Attribute\./, found = [];
    Object.keys(ctx.ids).forEach(function (k) { if (re.test(k) && k.slice(k.lastIndexOf('.') + 1) === n) found.push(k); });
    if (found.length > 1 && hint) found = found.filter(function (k) { return k.split('.')[1] === hint; });
    return found.length === 1 ? ctx.ids[found[0]] : undefined;
}
function referenceTarget(ctx, full) {
    if (ctx.refOf[full] || !ctx.refDefined) return ctx.refOf[full];
    var visited = new Set();
    while (ctx.refDefined[full] && !visited.has(full)) {
        visited.add(full);
        full = ctx.refDefined[full];
        if (ctx.refOf[full]) return ctx.refOf[full];
    }
}

function memberOf(ctx, obj, chain, n) {
    var cur = obj, at = function (o, m) { return ['Attribute', 'Dimension', 'Resource', 'AddressingAttribute', 'AccountingFlag', 'Field'].map(function (k) { return o + '.' + k + '.' + m; }).filter(function (k) { return ctx.ids[k]; })[0]; };
    /* a document's register records {-8}, {0, register}, its member (БСП 3.2: Объект.RegisterRecords.<register>.<field>) */
    if (obj.split('.')[0] === 'Document' && (chain[0] || n) === 'RegisterRecords') {
        if (!chain.length) return ['-8'];
        var register = ['AccumulationRegister', 'InformationRegister', 'AccountingRegister', 'CalculationRegister']
            .map(function (k) { return k + '.' + (chain[1] || n); }).filter(function (k) { return ctx.ids[k]; })[0];
        if (!register) return undefined;
        if (chain.length === 1) return ctx.ids[register];
        var field = memberOf(ctx, register, chain.slice(2), n);
        if (field || chain.length > 2) return field;
        /* the export names {-2} of the records LineNumber, as a table's row (the register's own -4 it leaves out) */
        if (n === 'LineNumber') return ['-2'];
        var rc = ((R().bag || {}).codes || {})[register.split('.')[0]] || {}, rk = Object.keys(rc).filter(function (c) { return rc[c] === n; })[0];
        return rk ? [rk.slice(1, -1)] : undefined;
    }
    var tabular = E._.STANDARD_TABULAR[obj.split('.')[0]];
    if (tabular && chain.length <= 1) {
        var table = chain[0] || n, tableCode = Object.keys(tabular).find(function (code) { return tabular[code] === table; });
        if (tableCode) {
            if (!chain.length) return [tableCode];
            var attributeCode = Object.keys(tabular.attributes).find(function (code) { return tabular.attributes[code] === n; });
            if (attributeCode) return [attributeCode];
            /* a chart of accounts' extra dimension flag in its standard section (Объект.ExtDimensionTypes.Валютный) */
            var flag = ctx.ids[obj + '.ExtDimensionAccountingFlag.' + n];
            if (flag && chain.length === 1) return flag;
        }
    }
    for (var i = 0; i < chain.length; i++) {
        if (ctx.ids[cur + '.TabularSection.' + chain[i]]) { cur = cur + '.TabularSection.' + chain[i]; continue; }
        /* a subordinate catalog's owner, when it has one (Объект.Owner.ЕдиницаИзмерения) */
        if (chain[i] === 'Owner' && ctx.refOf[cur + '.Owner']) { cur = ctx.refOf[cur + '.Owner']; continue; }
        var a = at(cur, chain[i]);
        // Ref and a catalog's hierarchical Parent both keep the current metadata type.
        var kind = cur.split('.')[0], step = chain[i];
        if (!a && cur.split('.').length === 2 && (step === 'Ref' || kind === 'Catalog' && step === 'Parent') &&
            standardAttributeCode(kind, step)) continue;
        if (!a) return undefined;
        var setType = ctx.recordSetTypes?.[ctx.ids[a]];
        var reference = setType ? setType.slice(4).replace('RecordSet.', '.') : referenceTarget(ctx, a);
        /* a type the extension does not hold the object of (a defined type of the parent): the member by its name when one object alone has it
         * (РасширениеКонфигурации: Объект.Товары.Номенклатура.Артикул through DefinedType.НоменклатураБЭД) */
        if (!reference) return i === chain.length - 1 ? uniqueMember(ctx, n, chain[i]) : undefined;
        cur = reference;
    }
    var id = ctx.ids[at(cur, n)] || ctx.ids[cur + '.TabularSection.' + n];
    if (id) return id;
    /* a common attribute of the object (a separator: Запись.ОбластьДанныхВспомогательныеДанные) */
    if (!/\.TabularSection\./.test(cur) && ctx.ids['CommonAttribute.' + n]) return ctx.ids['CommonAttribute.' + n];
    if (!chain.length || /\.TabularSection\./.test(cur)) return undefined;
    var cs = ((R().bag || {}).codes || {})[cur.split('.')[0]] || {}, k = Object.keys(cs).filter(function (c) { return cs[c] === n; })[0];
    return k ? [k.slice(1, -1)] : undefined;
}
function sha1b64(bytes) {
    if (req) return req('node:crypto').createHash('sha1').update(bytes).digest('base64');
    throw new Error('SHA-1: нет crypto');
}

function cfStreamVersion(name, data, digest) {
    var bytes = digest || req('node:crypto').createHash('sha256').update(name).update('\0').update(data).digest();
    // A version-8 UUID carries a deterministic version for an independently built stream.
    bytes[6] = (bytes[6] & 0x0f) | 0x80;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    var hex = bytes.toString('hex', 0, 16);
    return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

function addParentReferences(ctx, parent) {
    var ids = Object.create(null);
    Object.entries(parent.names || {}).forEach(function (entry) {
        var id = entry[0], name = entry[1];
        if (!UUID.test(id)) return;
        ids[name] = id;
        if (!ctx.exportCtx.names[id]) {
            ctx.exportCtx.names[id] = name;
            (ctx.exportCtx.parentNames ||= {})[id] = true;
        }
        var type = parent.refTypes && parent.refTypes[id];
        var ref = type && /^(\w+)Ref\.(.+)$/.exec(type);
        if (!ctx.ids[name] && ref) ctx.refOf[name] = ref[1] + '.' + ref[2];
    });
    // A qualified name can refer to the parent. Unqualified guesses still use the extension's own members.
    ctx.ids = Object.assign(Object.create(ids), ctx.ids);
    ctx.recordSetTypes = Object.assign(Object.create(parent.recordSetTypes || null), ctx.recordSetTypes);
    ctx.metadataMemberTypes = Object.assign(Object.create(parent.metadataMemberTypes || null), ctx.metadataMemberTypes);
    Object.entries(parent.types || {}).forEach(function (entry) {
        var id = entry[0], name = entry[1];
        if (!UUID.test(id)) return;
        ctx.ownTypes['cfg:' + name] ||= id;
        ctx.exportCtx.types[id] ||= name;
    });
    Object.entries(parent.predefined || {}).forEach(function (entry) {
        var id = entry[0], name = entry[1];
        if (!UUID.test(id)) return;
        if (!ctx.predefinedIds.has(name)) ctx.predefinedIds.set(name, id);
        ctx.exportCtx.predefined[id] ||= name;
    });
    Object.entries(parent.predefinedBy || {}).forEach(function (entry) {
        var id = entry[0], owners = entry[1];
        if (!UUID.test(id)) return;
        ctx.exportCtx.predefinedBy[id] = Object.assign({}, owners, ctx.exportCtx.predefinedBy[id]);
        Object.values(owners).forEach(function (name) { if (!ctx.predefinedIds.has(name)) ctx.predefinedIds.set(name, id); });
    });
}

function filePrefixLookup(files) {
    var paths = Object.keys(files).sort();
    return function (prefix) {
        var low = 0, high = paths.length;
        while (low < high) {
            var mid = Math.floor((low + high) / 2);
            if (paths[mid] < prefix) low = mid + 1;
            else high = mid;
        }
        var end = low;
        while (end < paths.length && paths[end].startsWith(prefix)) end++;
        return paths.slice(low, end);
    };
}

function checkBuildNotes(check, notes) {
    if (check && notes.length) check(notes);
}

/* the root of an extension written by hand: what it leaves out is the platform's default */
function completedExtensionRoot(source) {
    if (!/<(?:ConfigurationExtensionPurpose|ObjectBelonging)>/.test(source)) return source;
    return [['ConfigurationExtensionPurpose', 'Customization'], ['KeepMappingToExtendedConfigurationObjectsByIDs', 'true']].reduce(function (xml, row) {
        return xml.indexOf('<' + row[0]) >= 0 ? xml : xml.replace(/<Properties>(\s*)(?=<)/, '$&<' + row[0] + '>' + row[1] + '</' + row[0] + '>$1');
    }, source);
}

function buildConfiguration(files, opts) {
    opts = opts || {};
    var P = B.parseXml, notes = [];
    kid = function (el, tag) { if (!el) return null; for (var i = 0; i < el.kids.length; i++) if (el.kids[i].tag === tag) return el.kids[i]; return null; };
    kids = function (el, tag) { return el ? el.kids.filter(function (k) { return k.tag === tag; }) : []; };
    text = function (el, tag) { var k = tag ? kid(el, tag) : el; return k ? k.text.trim() : ''; };
    var cfgSrc = descriptorSource(files['Configuration.xml']);
    if (cfgSrc && !opts.versionSource) cfgSrc = completedExtensionRoot(cfgSrc);
    var cfgDoc = P(cfgSrc), cfgEl = kid(cfgDoc, 'Configuration');
    if (!cfgEl) return Promise.reject(new Error('Нет Configuration.xml'));
    var cprops = kid(cfgEl, 'Properties');
    var ext = !!kid(cprops, 'ConfigurationExtensionPurpose') || !!kid(cprops, 'ObjectBelonging');

    var profile = opts.format || '83', fmt = profile === '854' ? '85' : profile, RR = R();
    var declarations = (kid(cfgEl, 'ChildObjects') || { kids: [] }).kids.filter(function (object) {
        var kind = object.tag, name = object.text.trim();
        if (!Object.hasOwn(RR.dirs, kind)) notes.push('Неизвестный вид объекта ' + kind + '.' + name);
        else if (kind === 'Queue' && profile !== '854') notes.push('Queue.' + name + ': требуется формат XML 2.22');
        else return true;
        checkBuildNotes(opts.checkNotes, notes);
        return false;
    });
    var streams = [];
    var deflateCfStream = !ext && opts.cfStreamDigests && cfStreamDeflater(opts.cfStreamDigests, opts.cfModuleLayouts);
    /* compactStreams (a big export, nothing to compare with): each stream is deflated when it is made, so the texts of a
     * whole configuration (136 thousand files of KA) are not held at once */
    if (opts.compactStreams && !opts.versionSource && req) {
        var deflate = configurationDeflater(ext);
        /* a CF's own streams go to the threads of opts.deflatePool (web/v8-deflate-pool.js), pack() takes them by ticket */
        var deflatePool = !ext && !deflateCfStream && opts.deflatePool ? opts.deflatePool() : null;
        streams.push = function (s) {
            if (s.packed || s.staged) return Array.prototype.push.call(this, s);
            var bytes = s.bytes || streamBytes(s.text);
            if (deflatePool && !s.templatePacked) {
                return Array.prototype.push.call(this, { name: s.name, deflating: deflatePool, ticket: deflatePool.submit(bytes) });
            }
            var packed = deflateCfStream ? deflateCfStream(s.name, bytes, s.templatePacked) : s.templatePacked || deflate(bytes);
            return Array.prototype.push.call(this, { name: s.name, packed: packed });
        };
    }
    var ctx = { fmt: fmt, profile: profile, ext: ext, holdout: opts.holdout, files: files, streams: streams, ids: {}, refOf: {}, masterDimensions: {}, predefinedIds: new Map(), ownTypes: { 'cfg:AnyRef': ANY_REF, 'cfg:AnyIBRef': ANY_REF }, exportCtx: { fmt: fmt, profile: profile, ext: ext, names: {}, types: {}, predefined: {}, predefinedBy: {}, has: function () { return false; } } };
    // Native XML import derives these states from the files; replaying an original binary keeps its states.
    ctx.importExtensionXml = ext && !opts.versionSource;
    ctx.freshMetadataImport = !opts.versionSource && !opts.detachedVersionProof && !opts.recordLayouts;
    ctx.freshExtensionImport = ext && ctx.freshMetadataImport;
    ctx.importSpreadsheetXml = ctx.freshExtensionImport && profile === '854';
    ctx.retainIndexedVersions = opts.retainIndexedVersions === true;
    ctx.requirePropertyRoundtrip = opts.requirePropertyRoundtrip === true;
    ctx.checkNotes = opts.checkNotes;
    ctx.queryWarnings = [];
    var sourceSchema = /^2\.(\d+)$/.exec(cfgDoc.attrs.version);
    ctx.legacyExtensionPolicy = ext && profile === '854' && !!sourceSchema && Number(sourceSchema[1]) < 21;
    ctx.filesWithPrefix = filePrefixLookup(files);
    var indexRows = dumpIndexRows(files['ConfigDumpInfo.xml']);
    ctx.indexedPropertyStreams = indexedPropertyStreams(indexRows);
    ctx.spreadsheetRows = opts.spreadsheetRows;
    ctx.spreadsheetObjects = opts.spreadsheetObjects;
    ctx.spreadsheetGroupLevels = opts.spreadsheetGroupLevels;
    ctx.spreadsheetChartIds = opts.spreadsheetChartIds;
    ctx.spreadsheetViewFlags = opts.spreadsheetViewFlags;
    ctx.detachedFormFields = opts.detachedFormFields;
    ctx.legacyCommonModules = !ext && opts.legacyCommonModules;
    ctx.legacyCommonPictures = !ext && opts.legacyCommonPictures;
    ctx.legacyCommandGroups = new Set(ext ? [] : opts.legacyCommandGroups);
    ctx.zeroCommandGroupHashes = !ext && opts.zeroCommandGroupHashes;
    ctx.legacyStyleItems = !ext && opts.legacyStyleItems;
    ctx.lineNumberRights = !ext && opts.lineNumberRights;
    ctx.unresolvedRoleRights = opts.unresolvedRoleRights;
    ctx.cfStreamDigests = opts.cfStreamDigests;
    ctx.cfReferenceOrders = !ext && opts.cfReferenceOrders;
    ctx.cfLegacyReportStreams = opts.cfLegacyReportStreams && new Set(opts.cfLegacyReportStreams);
    ctx.cfLegacyFormStreams = opts.cfLegacyFormStreams && new Set(opts.cfLegacyFormStreams);
    ctx.cfRegisterResources = opts.cfRegisterResources;
    ctx.cfTemplateLayouts = opts.cfTemplateLayouts;
    ctx.cfHelpLayouts = opts.cfHelpLayouts;
    ctx.cfPictureBase64Tails = opts.cfPictureBase64Tails && new Set(opts.cfPictureBase64Tails);
    ctx.cfAggregateLayouts = opts.cfAggregateLayouts;
    ctx.cfCatalogPredefinedLayouts = opts.cfCatalogPredefinedLayouts;
    ctx.cfCharacteristicPredefinedLayouts = opts.cfCharacteristicPredefinedLayouts;
    ctx.cfLegacyStyleLayouts = opts.cfLegacyStyleLayouts;
    ctx.cfFormLayouts = opts.cfFormLayouts;
    ctx.cfObjectLayouts = opts.cfObjectLayouts;
    ctx.cfLegacyDescriptors = opts.cfLegacyDescriptors;
    ctx.cfDescriptorLayouts = opts.cfDescriptorLayouts;
    ctx.onCfDescriptor = !ext && opts.onCfDescriptor;
    ctx.cfEmptyFormSettingsStreams = opts.cfEmptyFormSettingsStreams && new Set(opts.cfEmptyFormSettingsStreams);
    ctx.cfRoleLayouts = opts.cfRoleLayouts;
    ctx.unresolvedExchangeContent = !ext && opts.unresolvedExchangeContent;
    ctx.extensionExchangeChanges = ext && opts.extensionExchangeChanges;
    ctx.wsdlNamespaceLayouts = opts.wsdlNamespaceLayouts;
    ctx.dcsPictureCollisions = opts.dcsPictureCollisions;
    ctx.predefinedCodeLengths = !ext && opts.predefinedCodeLengths;
    ctx.spreadsheetSource = !ext && req && TX && opts.versionSource;
    ctx.moduleLayouts = ext && opts.moduleLayouts;
    ctx.extensionStreamHashes = ext && req && opts.extensionStreamHashes;
    ctx.readParentRecord = opts.readParentRecord;
    if (ext && !opts.versionSource && req && indexRows.length) {
        ctx.indexedExtensionVersions = new Map(indexRows.filter(function (row) { return /^[0-9a-f]{40}$/.test(row.attrs.configVersion); })
            .map(function (row) { return [row.attrs.id, Buffer.from(row.attrs.configVersion, 'hex').toString('base64')]; }));
        ctx.deflateExtension = deflate || configurationDeflater(true);
    }
    if (ext) ctx.parentPrepared = opts.parentPrepared;
    ctx.serviceTypes = new WeakMap();
    var readOriginal = originalRecordReader(opts.versionSource);
    ctx.originalRecord = !ext && readOriginal;
    ctx.originalExtensionRecord = ext && readOriginal;
    /* the version in configinfo: the compatibility mode; any reference is AnyIBRef from 8.3.24 (the unpack reads it by this version) */
    var compatPattern = /^Version(\d+)_(\d+)_(\d+)$/;
    var cm = compatPattern.exec(text(cprops, 'ConfigurationExtensionCompatibilityMode') || text(cprops, 'CompatibilityMode'));
    var configMode = compatPattern.exec(text(cprops, 'CompatibilityMode'));
    ctx.configCompatibility = configMode ? +configMode[1] * 10000 + +configMode[2] * 100 + +configMode[3] : 0;
    if (!ext && profile === '854' && !kid(cprops, 'CompatibilityMode')) ctx.configCompatibility = 80504;
    ctx.version = cm ? String(+cm[1] * 10000 + +cm[2] * 100 + +cm[3]) : '80327';
    // An extension that controls the configuration's own mode is written by that mode (ERP extensions: 8.3.12 of 8.3.27).
    var fileVersion = ext && configMode ? String(ctx.configCompatibility) : ctx.version;
    // Row-number defaults follow the declared mode, not later reference-name
    // adjustments to the binary format version.
    ctx.rowNumberCompatibility = ext ? cm ? +ctx.version : 0 : ctx.configCompatibility;
    var declaredCompatibility = ctx.configCompatibility || (cm ? +ctx.version : 0);
    ctx.declaredCompatibility = declaredCompatibility;
    var ib = Object.keys(files).some(function (k) { return /\.xml$/.test(k) && k.indexOf('/Ext/') < 0 && typeof files[k] === 'string' && files[k].indexOf('cfg:AnyIBRef') >= 0; });
    ctx.version = fileVersion;
    if (ib && +ctx.version < 80324) ctx.version = '80324';
    /* an export without a compatibility mode (of a file 8.2 wrote) that names any reference AnyRef: a version before 8.3.24 keeps that name */
    else if (!cm && !ib && Object.keys(files).some(function (k) { return /\.xml$/.test(k) && typeof files[k] === 'string' && files[k].indexOf('cfg:AnyRef<') >= 0; })) ctx.version = '80323';
    /* the reading back of a value goes by the mode, as the export does: up to 8.3.6 an absolute font has no scale */
    if (!ext) ctx.exportCtx.compat = ctx.configCompatibility;
    ctx.exportCtx.anyIB = E._.anyInfobaseReference(ext, ctx.declaredCompatibility, +ctx.version >= 80324);
    /* the platform's types the unpack names (ValueStorage, UUID…) */
    var pt = RR.platformTypes || {};
    Object.keys(pt).forEach(function (id) { if (!ctx.ownTypes[pt[id][1]]) ctx.ownTypes[pt[id][1]] = id; });
    /* pass 1: the objects, their names and generated types */
    var objects = [];
    ctx.descriptorIds = new Map();
    if (cfgEl.attrs.uuid) ctx.descriptorIds.set(cfgEl.attrs.uuid.toLowerCase(), 'Configuration');
    /* the root a report form's settings name (urn:form:md:<n>:<id>): the configuration or extension built */
    ctx.configurationId = cfgEl.attrs.uuid ? cfgEl.attrs.uuid.toLowerCase() : null;
    var recordedRegisters = !ext && opts.requireComplete && !opts.versionSource && !opts.retainIndexedVersions ? new Set() : null;
    var queryTables = ctx.freshExtensionImport && opts.requireComplete ? new Map() : null;
    var queryTableLacks = queryTables && Object.create(ctx.parentPrepared?.tableLacks || null);
    declarations.forEach(function (k) {
        var kind = k.tag, name = k.text.trim(), dir = RR.dirs[kind], path = dir + '/' + name + '.xml';
        var input = files[path];
        if (!input) {
            notes.push('Нет файла ' + path);
            checkBuildNotes(ctx.checkNotes, notes);
            return;
        }
        var src = descriptorSource(input), doc = P(src), el = kid(doc, kind);
        if (!el) {
            notes.push('В ' + path + ' нет элемента ' + kind);
            checkBuildNotes(ctx.checkNotes, notes);
            return;
        }
        var fullName = kind + '.' + name;
        if (!registerDescriptor(ctx, fullName, el, path, notes, name)) return;
        // Keep a snapshot of the XML, without retaining every parsed object until serialization.
        var o = { kind: kind, name: name, id: el.attrs.uuid, src: src, descriptorFile: path };
        objects.push(o);
        named(ctx, fullName, el, dir + '/' + name, notes);
        if (queryTables && belongOf(ctx, el) === '0') {
            queryTables.set(fullName.toLowerCase(), fullName);
            if (kind === 'InformationRegister') {
                var periodicity = text(kid(el, 'Properties'), 'InformationRegisterPeriodicity') || CF_OBJECT_DEFAULTS.InformationRegister.InformationRegisterPeriodicity;
                queryTableLacks[fullName] = { Period: periodicity === 'Nonperiodical' };
            }
        }
        if (recordedRegisters && kind === 'Document') {
            kids(kid(kid(el, 'Properties'), 'RegisterRecords'), 'Item').forEach(function (item) {
                recordedRegisters.add(text(item));
            });
        }
        if (kind === 'InformationRegister') {
            if (recordedRegisters) {
                var registerProps = kid(el, 'Properties');
                o.registerWriteMode = text(registerProps, 'WriteMode') || CF_OBJECT_DEFAULTS.InformationRegister.WriteMode;
                if (o.registerWriteMode === 'Independent' && text(registerProps, 'InformationRegisterPeriodicity') === 'RecorderPosition') {
                    notes.push(path + ': периодичность RecorderPosition требует режима записи RecorderSubordinate');
                    checkBuildNotes(ctx.checkNotes, notes);
                }
            }
            if (ctx.importExtensionXml && doc.attrs.xmlns === 'http://v8.1c.ru/8.3/MDClasses' &&
                /^2\.\d+$/.test(doc.attrs.version) && belongOf(ctx, el) === '1' &&
                !kids(kid(el, 'InternalInfo'), 'GeneratedType').length) {
                notes.push(path + ': в InternalInfo заимствованного регистра отсутствуют GeneratedType');
                checkBuildNotes(ctx.checkNotes, notes);
            }
            ctx.masterDimensions[kind + '.' + name] = kids(kid(el, 'ChildObjects'), 'Dimension')
                .map(function (dim) { return kid(dim, 'Properties'); })
                .filter(function (props) { return text(props, 'Master') === 'true'; })
                .map(function (props) { return text(props, 'Name'); });
        }
        var predefined = PREDEFINED_STREAM[kind] && files[dir + '/' + name + '/Ext/Predefined.xml'];
        if (predefined) {
            o.predefinedSource = asString(predefined);
            (function index(parent) {
                kids(parent, 'Item').forEach(function (item) {
                    var itemName = text(item, 'Name');
                    if (itemName && UUID.test(item.attrs.id)) {
                        var fullName = kind + '.' + name + '.' + itemName;
                        ctx.predefinedIds.set(fullName, item.attrs.id);
                        ctx.exportCtx.predefined[item.attrs.id] = fullName;
                        (ctx.exportCtx.predefinedBy[item.attrs.id] ||= {})[kind + '.' + name] = fullName;
                    }
                    index(kid(item, 'ChildItems'));
                });
            })(P(o.predefinedSource));
        }
    });
    if (recordedRegisters) {
        for (var target of objects) {
            var requiresRecorder = target.kind === 'AccumulationRegister' || target.kind === 'AccountingRegister' ||
                target.kind === 'CalculationRegister' || target.registerWriteMode === 'RecorderSubordinate';
            if (!requiresRecorder && target.registerWriteMode !== 'Independent') continue;
            var linked = recordedRegisters.has(target.kind + '.' + target.name) || recordedRegisters.has(target.id);
            if (requiresRecorder === linked) continue;
            notes.push(target.descriptorFile + (requiresRecorder ? ': не задан документ-регистратор в RegisterRecords'
                : ': независимый регистр сведений включён в RegisterRecords документа'));
            checkBuildNotes(ctx.checkNotes, notes);
        }
    }
    var cfgName = text(cprops, 'Name');
    ctx.ids['Configuration.' + cfgName] = cfgEl.attrs.uuid; ctx.exportCtx.names[cfgEl.attrs.uuid] = 'Configuration.' + cfgName;
    delete ctx.descriptorIds;
    if (ctx.freshExtensionImport) {
        ctx.defaultExtensionLanguage = objects.find(function (object) { return object.kind === 'Language'; })?.id;
    }
    if (ctx.parentPrepared) addParentReferences(ctx, ctx.parentPrepared);
    if (queryTables) {
        for (var parentObject of ctx.parentPrepared?.objects || []) {
            var parentTable = parentObject.kind + '.' + parentObject.name;
            if (!queryTables.has(parentTable.toLowerCase())) queryTables.set(parentTable.toLowerCase(), parentTable);
        }
        var commonFields = new Set(Object.keys(ctx.ids).filter(function (name) { return name.startsWith('CommonAttribute.'); })
            .map(function (name) { return name.slice('CommonAttribute.'.length).toLowerCase(); }));
        var queryMetadata = {
            names: ctx.exportCtx.names, duplicateMemberNames: ctx.parentPrepared?.duplicateMemberNames,
            tableLacks: queryTableLacks, commonAttributes: ctx.parentPrepared?.commonAttributes,
        };
        ctx.checkListQuery = function (query) {
            var missing = [];
            for (var [source, fields] of FX._.directListQueryFields(query)) {
                var [kind, name, suffix] = source.split('.');
                var table = queryTables.get(kind + '.' + name);
                if (!table) continue;
                var standardFields = root.BslQueryBuilderCore?.queryStandardFieldNames(table.split('.')[0]) || [];
                var queryTable = suffix ? table + '.' + suffix : table;
                var schema = E._.queryTableFields(queryMetadata, queryTable, standardFields);
                if (schema?.unavailable) missing.push([queryTable, null]);
                if (!schema?.fields) continue;
                for (var field of fields) {
                    var key = field.toLowerCase();
                    if (!schema.fields.has(key) && !commonFields.has(key)) missing.push([queryTable, field]);
                }
            }
            return missing;
        };
    }
    var templateTypes = {};
    Object.keys(ctx.ownTypes).forEach(function (name) { templateTypes[name.split(':').pop()] = ctx.ownTypes[name]; });
    ctx.templateReferences = templateReferencesOf(ctx, declaredCompatibility, templateTypes);
    /* the spreadsheets are built ahead in workers while the objects are written here (opts.templatePool: web/v8-template-pool.js) */
    ctx.templatePool = opts.templatePool ? opts.templatePool(templatePoolSpec(ctx, objects, declaredCompatibility, templateTypes)) : null;
    try {
        objects.forEach(function (o) {
            var doc = P(o.src);
            o.el = kid(doc, o.kind);
            if (o.kind === 'WebService') indexServiceTypes(doc, ctx.serviceTypes);
            if (o.predefinedSource) o.predefined = P(o.predefinedSource);
            var tree = objectStream(ctx, o, notes);
            checkBuildNotes(ctx.checkNotes, notes);
            if (tree) {
                restoreIndexedObjectDescriptor(ctx, o.id, o.kind, tree);
                if (o.kind === 'CommonForm') preserveCfLegacyForm(ctx, o.id, tree);
                if (ctx.cfObjectLayouts?.[o.id]?.kind === o.kind) {
                    tree = preserveCfObjectLayout(ctx, o.id, tree, ctx.cfObjectLayouts[o.id]);
                }
                if (o.kind === 'InformationRegister' && ctx.cfRegisterResources?.[o.id]) {
                    tree = preserveCfRegisterResources(ctx, o.id, tree, ctx.cfRegisterResources[o.id]);
                }
                if (o.kind === 'Report' && ctx.cfLegacyReportStreams?.has(o.id) &&
                    tree[1]?.[0] === '20' && tree[1].length === 19 && tree[1][18] === NIL) {
                    var originalBody = tree[1], shortened = originalBody.slice(0, -1);
                    shortened[0] = '19';
                    tree[1] = shortened;
                    if (!matchesCfRecord(ctx, o.id, tree)) tree[1] = originalBody;
                }
                tree = restoreCfLegacyDescriptor(ctx, o.id, o.kind, tree);
                emitMetadataDescriptor(ctx, o.id, tree, o.descriptorFile, o.kind);
            }
            o.src = o.predefinedSource = o.el = o.predefined = null;
        });
    } finally {
        if (ctx.templatePool) ctx.templatePool.close();
        ctx.templatePool = null;
    }
    function buildRoot(signature) {
        var warnings = [];
        try {
            var tree = rootStream(ctx, cfgEl, cfgSrc, objects, warnings, signature);
            var body = configurationPropertiesSection(tree)?.[1]?.[1], defaultMode;
            if (ctx.ext && !ctx.originalExtensionRecord && body?.[0] === '68' && body.length === 61 &&
                !kid(cprops, 'CompatibilityMode') && /^8\d{4}$/.test(body[43]) && body[26] !== body[43]) {
                // This layout can store the declared extension mode in both cells.
                defaultMode = body[26];
                body[26] = body[43];
            }
            return { tree: tree, warnings: warnings, defaultMode: defaultMode };
        } catch (error) {
            if (error.code !== 'OWN_PACK_UNSUPPORTED_PROPERTY' && error.code !== 'OWN_PACK_PROPERTY_MISMATCH') throw error;
            return { tree: null, warnings: warnings, error: error };
        }
    }
    var selectedRoot = buildRoot();
    /* A root that loses a cell or a class's group gives way to a layout that can write it. */
    var lost = function (list) { return list.filter(function (n) { return /нет ячейки|нет группы/.test(n); }).length; };
    var indexedRoot = ctx.indexedExtensionVersions?.get(cfgEl.attrs.uuid);
    function matchesRootIndex(root) {
        var tree = root.tree;
        if (!indexedRoot || !tree || root.warnings.length) return false;
        function matches() {
            if (matchesIndexedExtensionStream(ctx, tree, indexedRoot)) return true;
            restoreIndexedExtensionRoot(ctx, cfgEl, tree);
            return matchesIndexedExtensionStream(ctx, tree, indexedRoot);
        }
        if (matches()) return true;
        if (root.defaultMode === undefined) return false;
        // A native root may keep the platform default beside the declared mode.
        var body = configurationPropertiesSection(tree)[1][1], mode = body[26];
        body[26] = root.defaultMode;
        if (matches()) return true;
        body[26] = mode;
        return false;
    }
    var matchedRoot = matchesRootIndex(selectedRoot);
    if (!matchedRoot && indexedRoot && ctx.ext && ctx.profile === '854' && !ctx.originalExtensionRecord) {
        var legacyCfg = legacy854RootElement(cfgEl);
        if (legacyCfg) {
            var legacyWarnings = [], legacyTree;
            try {
                legacyTree = rootStream(ctx, legacyCfg, cfgSrc, objects, legacyWarnings, LEGACY_EXTENSION_ROOT_SIGNATURE, true);
            } catch (error) {
                if (error.code !== 'OWN_PACK_UNSUPPORTED_PROPERTY' && error.code !== 'OWN_PACK_PROPERTY_MISMATCH') throw error;
            }
            if (legacyTree && !legacyWarnings.length && matchesLegacy854Root(ctx, legacyCfg, legacyTree, indexedRoot)) {
                selectedRoot = { tree: legacyTree, warnings: legacyWarnings };
                matchedRoot = true;
            }
        }
    }
    if ((selectedRoot.error || lost(selectedRoot.warnings) || indexedRoot && !matchedRoot) &&
        !(ctx.ext ? ctx.originalExtensionRecord : ctx.originalRecord)) {
        var rootKind = ctx.ext ? 'Configuration:cfe' : 'Configuration:cf';
        var signatures = Object.keys((SK()[ctx.fmt] || {})[rootKind] || {}).map(function (key) { return key.slice(key.indexOf('|') + 1); });
        signatures.sort(function (a, b) { return configurationShapePriority(ctx.fmt, b) - configurationShapePriority(ctx.fmt, a); });
        var rootSignature = configurationRecord(selectedRoot.tree)?.sig;
        for (var signature of signatures) {
            if (signature === rootSignature) continue;
            var candidate = buildRoot(signature);
            if (matchesRootIndex(candidate)) { selectedRoot = candidate; matchedRoot = true; break; }
            if (candidate.tree && (selectedRoot.error || lost(candidate.warnings) < lost(selectedRoot.warnings))) {
                selectedRoot = candidate;
                if (!indexedRoot && !lost(selectedRoot.warnings)) break;
            }
        }
    }
    var cfRootLayout = !ctx.ext && opts.cfRootLayout?.name === cfgEl.attrs.uuid && opts.cfRootLayout.layout;
    if (cfRootLayout) {
        var digest = opts.cfStreamDigests[cfgEl.attrs.uuid][0], restoreRoot = req('./v8-record-layout.js').restoreCfRootLayout;
        function matchesCfRoot(candidate) {
            return candidate.tree && !candidate.warnings.length && restoreRoot(candidate.tree, cfRootLayout, digest);
        }
        if (!matchesCfRoot(selectedRoot) && ctx.profile !== '854') {
            var shape = '>' + cfRootLayout.propertyVersion + '/' + cfRootLayout.propertyLength + '>';
            var signature = Object.keys((SK()[ctx.fmt] || {})['Configuration:cf'] || {})
                .map(function (key) { return key.slice(key.indexOf('|') + 1); })
                .find(function (sig) { return sig.includes(shape); });
            if (signature && signature !== configurationRecord(selectedRoot.tree)?.sig) {
                var candidate = buildRoot(signature);
                if (matchesCfRoot(candidate)) selectedRoot = candidate;
            }
        }
    }
    if (selectedRoot.error) throw selectedRoot.error;
    selectedRoot.warnings.forEach(function (n) { notes.push(n); });
    checkBuildNotes(ctx.checkNotes, notes);
    var rt = selectedRoot.tree;
    if (!rt) return Promise.reject(new Error(notes[notes.length - 1]));
    if (ctx.freshExtensionImport && ctx.hasDynamicListServerState && !kid(cprops, 'CompatibilityMode')) {
        var rootProperties = configurationPropertiesSection(rt)[1][1];
        // The platform drops explicit dynamic-list fields below configuration mode 8.3.19.
        if (+rootProperties[26] >= 80300 && +rootProperties[26] < 80319) rootProperties[26] = '80319';
    }
    var tail = rt[rt.length - 1];
    if (ctx.freshExtensionImport && !matchedRoot && Array.isArray(tail) && tail.length === 2 &&
        tail[0]?.length === 3 && tail[0][0] === '1' && tail[0][1]?.s === '' && tail[0][2]?.s === '' &&
        Array.isArray(tail[1]) && tail[1].length === 1 && /^-?\d+$/.test(tail[1][0])) {
        // Native imports assign different numbers to this empty trailer. Zero is accepted on load.
        tail[1][0] = '0';
    }
    emitMetadataDescriptor(ctx, cfgEl.attrs.uuid, rt, 'Configuration.xml', 'Configuration');
    /* the configuration's modules are streams of its properties' record: the ContainedObject of their class */
    var propsId = kids(kid(cfgEl, 'InternalInfo'), 'ContainedObject').filter(function (c) { return text(c, 'ClassId') === CONFIG_PROPS; }).map(function (c) { return text(c, 'ObjectId'); })[0];
    propsId = propsId || cfgEl.attrs.uuid;
    if (ctx.onCfDescriptor) {
        writeHomePage(ctx, propsId + '.8', notes);
        writeClientInterface(ctx, propsId + '.b', notes);
        return Promise.resolve({ notes: notes });
    }
    writeModules(ctx, 'Configuration', propsId, '', notes, 'Configuration');
    writeRootPicture(ctx, propsId + '.1', 'Logo', notes);
    writeRootPicture(ctx, propsId + '.2', 'Splash', notes);
    writeHelp(ctx, propsId + '.3', 'Ext/', notes);
    var rootBinaries = { '4': 'ParentConfigurations.bin', '10': 'MobileClientSignature.bin' };
    Object.keys(rootBinaries).forEach(function (suffix) {
        var data = files['Ext/' + rootBinaries[suffix]];
        if (data != null) streams.push({ name: propsId + '.' + suffix, bytes: asBytes(data) });
    });
    if (opts.mobileCompanionRecord) {
        streams.push({ name: propsId + '.d', packed: configurationDeflater(true)(opts.mobileCompanionRecord) });
    }
    writeHomePage(ctx, propsId + '.8', notes);
    writeCommandInterface(ctx, propsId + '.9', 'Ext/MainSectionCommandInterface.xml', notes);
    writeCommandInterface(ctx, propsId + '.a', 'Ext/CommandInterface.xml', notes);
    writeClientInterface(ctx, propsId + '.b', notes);
    writeRootPicture(ctx, propsId + '.c', 'MainSectionPicture', notes);
    standaloneStream(ctx, propsId, notes);
    // Reject incomplete metadata before staging an embedded supplier configuration.
    checkBuildNotes(ctx.checkNotes, notes);
    return Promise.resolve(parentConfigurationStream(ctx, cfgEl.attrs.uuid, files, notes, opts.stageParent, opts.omittedVendorArchive))
        .then(function () { return pack(ctx, cfgEl.attrs.uuid, streams, notes, opts, deflateCfStream); });
}

/* Module containers include timestamps and page layout. Compare their payloads.
 * Some native modules store the same source directly in the outer stream. */
function sameModuleContents(left, right) {
    function read(bytes) {
        if (!C.formatAt(bytes, 0)) return { info: null, text: Buffer.from(bytes) };
        var box = C.openCf(bytes).payload;
        if (box.entries.length !== 2) return null;
        var info = box.entries.find(function (e) { return e.name === 'info'; });
        var text = box.entries.find(function (e) { return e.name === 'text'; });
        if (!info || !text || !info.hasData || !text.hasData || info.reserved || text.reserved) return null;
        return { info: Buffer.from(box.read(info)), text: Buffer.from(box.read(text)) };
    }
    function withoutBom(bytes) {
        return bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf ? bytes.subarray(3) : bytes;
    }
    try {
        var a = read(left), b = read(right);
        if (!a || !b) return false;
        if (a.info && b.info) return a.info.equals(b.info) && a.text.equals(b.text);
        var info = a.info || b.info;
        return (!info || withoutBom(info).toString('utf8') === PLAIN_MODULE_INFO) &&
            withoutBom(a.text).equals(withoutBom(b.text));
    } catch (err) { return false; }
}

function sameStreamContent(raw, bytes, module, zlib, picture) {
    var expected = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    try {
        var maxOutputLength = Math.max(1, bytes.length) + (module ? 65536 : picture ? Math.ceil(bytes.length / 10) : 0);
        var decoded = zlib.inflateRawSync(raw, { maxOutputLength: maxOutputLength });
        // Native picture records wrap the Base64 payload across lines.
        return decoded.equals(expected) || (module && sameModuleContents(decoded, expected)) ||
            (picture && JSON.stringify(X.parse(decoded.toString('utf8'))) === JSON.stringify(X.parse(expected.toString('utf8'))));
    } catch (err) {
        return expected.equals(raw) || (module && sameModuleContents(raw, expected));
    }
}

/* The original payload supplies evidence for unchanged content. */
function originalStreamVersions(payload, zlib) {
    if (!payload) return null;
    var entry = payload.entries.find(function (item) { return item.name === 'versions'; }), list;
    if (!entry) return null;
    try { list = X.parse(zlib.inflateRawSync(payload.read(entry)).toString('utf8')); } catch (err) { return null; }
    if (!Array.isArray(list) || list[0] !== '1' || list.length !== 2 + 2 * +list[1]) return null;
    var versions = new Map();
    for (var i = 2; i < list.length; i += 2) {
        var name = list[i], stamp = list[i + 1];
        if (!isStr(name) || typeof stamp !== 'string' || !UUID.test(stamp) || versions.has(name.s)) return null;
        versions.set(name.s, stamp);
    }
    return versions;
}

function sameExportedFile(name, original, current) {
    if (Buffer.from(asBytes(original)).equals(asBytes(current))) return true;
    return /\.bsl$/i.test(name) && typeof original === 'string' &&
        original.replace(/(?<!\r)\n/g, '\r\n') === asString(current);
}

/* A form or XML template can keep its original record layout when all
 * streams it can refer to and all of its exported files are unchanged. */
async function retainExportedStreams(ctx, changes, payload, zlib, retained) {
    var candidates = new Map(), owners = new Set();
    changes.forEach(function (change) {
        var stream = change.stream;
        change.pending = new Set([stream.xmlPath + '.xml'].concat(ctx.filesWithPrefix(stream.xmlPath + '/')));
        candidates.set(stream.xmlPath, change);
        owners.add(stream.xmlOwner);
    });
    try {
        await E.unpackConfiguration(E.sourceOf(payload, function (bytes) { return zlib.inflateRawSync(bytes); }), {
            format: ctx.profile,
            parentPrepared: ctx.parentPrepared,
            withParent: !!ctx.parentPrepared,
            only: function (kind, name) { return owners.has(kind + '.' + name); },
            onFile: function (file, value) {
                var path = /^(.*?\/Ext\/(?:Form|Template))(?:\.xml|\/.*)$/.exec(file);
                var candidate = path && candidates.get(path[1]);
                if (!candidate) return;
                if (!candidate.pending.delete(file) || !sameExportedFile(file, value, ctx.files[file])) candidate.changed = true;
            }
        });
    } catch (err) { return; }
    candidates.forEach(function (candidate) {
        if (candidate.changed || candidate.pending.size) return;
        candidate.packed.data = candidate.original;
        if (candidate.version) retained.set(candidate.stream.name, candidate.version);
    });
}

/* A top-level comment lives in the name block and has no cross-stream dependencies. */
function editDescriptorComment(ctx, stream, before, after) {
    var kind = stream.descriptorKind;
    var oldDoc = B.parseXml(before), newDoc = B.parseXml(after);
    function comment(doc) {
        var tags = kids(kid(kid(doc, kind), 'Properties'), 'Comment');
        return tags.length === 1 && !tags[0].kids.length && !Object.keys(tags[0].attrs).length && tags[0];
    }
    var oldComment = comment(oldDoc), newComment = comment(newDoc);
    if (!oldComment || !newComment || oldComment.text === newComment.text) return null;
    oldComment.text = newComment.text;
    if (JSON.stringify(oldDoc) !== JSON.stringify(newDoc)) return null;

    var readOriginal = ctx.ext ? ctx.originalExtensionRecord : ctx.originalRecord;
    var tree = readOriginal(stream.name);
    var record = kind === 'Configuration' ? configurationRecord(tree) : tree && E._.recordOf(tree, stream.name, false);
    var rules = record && kindRules(ctx.fmt, kind, record.sig, ctx);
    if (rules && kind === 'Configuration') rules = E._.configurationRules(rules, record.sig);
    var rule = rules && rules.props.Comment, ctxE = ctx.exportCtx;
    if (!rule || rule.conv !== 'str' || !isStr(record.nb[4]) || getAt(tree, rule.path) !== record.nb[4] ||
        !same(E._.property('Comment', rule, record, ctxE), propLines(before).Comment, 'Comment')) return null;
    record.nb[4] = INV.str(newComment);
    return same(E._.property('Comment', rule, record, ctxE), propLines(after).Comment, 'Comment') ? B.brace(tree) : null;
}

/* Verify independent edits against the original export before retaining other streams. */
async function editedConfigurationStreams(ctx, payload, zlib, streams) {
    var pending = new Set(Object.keys(ctx.files));
    // This index is generated by the platform from the streams.
    pending.delete('ConfigDumpInfo.xml');
    var streamByFile = new Map(), descriptorByFile = new Map(), edited = new Map();
    streams.forEach(function (stream) {
        if (stream.modulePath) streamByFile.set(stream.modulePath, stream.name);
        if (stream.descriptorFile) descriptorByFile.set(stream.descriptorFile, stream);
        if (stream.xmlPath) {
            streamByFile.set(stream.xmlPath + '.xml', stream.name);
            ctx.filesWithPrefix(stream.xmlPath + '/').forEach(function (file) {
                streamByFile.set(file, stream.name);
            });
        }
    });
    var independentEdits = true, verifiedIndex = false;
    try {
        var result = await E.unpackConfiguration(E.sourceOf(payload, function (bytes) { return zlib.inflateRawSync(bytes); }), {
            format: ctx.profile,
            parentPrepared: ctx.parentPrepared,
            withParent: !!ctx.parentPrepared,
            onFile: function (file, value) {
                if (file === 'ConfigDumpInfo.xml') {
                    if (ctx.files[file] == null) return;
                    var originalIndex = asString(value), inputIndex = asString(ctx.files[file]);
                    var canonicalIndex = originalIndex !== inputIndex && canonicalMetadataXml(originalIndex, 'ConfigDumpInfo');
                    verifiedIndex = originalIndex === inputIndex || !!canonicalIndex &&
                        canonicalIndex === canonicalMetadataXml(inputIndex, 'ConfigDumpInfo');
                    return;
                }
                if (!independentEdits) return;
                if (!pending.delete(file)) { independentEdits = false; return; }
                if (sameExportedFile(file, value, ctx.files[file])) return;
                if (streamByFile.has(file)) {
                    edited.set(streamByFile.get(file), null);
                    return;
                }
                if (!file.endsWith('.xml') || file.includes('/Ext/')) { independentEdits = false; return; }
                var before = asString(value), after = asString(ctx.files[file]);
                var canonicalBefore = canonicalMetadataXml(before, 'MetaDataObject'), canonicalAfter = canonicalMetadataXml(after, 'MetaDataObject');
                if (canonicalBefore && canonicalAfter) {
                    if (canonicalBefore === canonicalAfter) return;
                    before = canonicalBefore;
                    after = canonicalAfter;
                }
                var descriptor = descriptorByFile.get(file);
                var replacement = descriptor && editDescriptorComment(ctx, descriptor, before, after);
                if (replacement) edited.set(descriptor.name, replacement);
                else independentEdits = false;
            }
        });
        return independentEdits && pending.size === 0 && (!result.notes.length || verifiedIndex) ? edited : null;
    } catch (err) {
        return null;
    }
}

/* the supported configurations Ext/ParentConfigurations/<name>.cf, one per vendor: the root's stream named by the vendor's id in
 * ParentConfigurations.bin (V8Container.parentVendors; the reverse of the export's parentConfiguration); it is kept deflated once more,
 * in 8.2 ({4, …}) and in 8.3/8.5 ({6, …}) alike (UNF85.cf, конфигурация Б.cf of the platform: the stream inflated twice is the export's .cf
 * byte for byte). omittedArchives: the vendor streams a native save left out of an unindexed container (a name or a list). */
function parentConfigurationStream(ctx, rootId, files, notes, stageParent, omittedArchives) {
    var head = files['Ext/ParentConfigurations.bin'];
    var vendorFiles = Object.keys(files).filter(function (file) { return /^Ext\/ParentConfigurations\/.+\.cf$/i.test(file); });
    if (head == null) {
        if (vendorFiles.length) notes.push('Родительская конфигурация: отсутствует заголовок Ext/ParentConfigurations.bin для ' + vendorFiles[0]);
        return;
    }
    var vendors = C.parentVendors(asBytes(head));
    if (!vendors || !vendors.length) {
        if (vendorFiles.length)
            notes.push('Родительская конфигурация: заголовок ParentConfigurations.bin не описывает файл ' + vendorFiles[0]);
        return;
    }
    var plan;
    try { plan = C.extractionPlan(vendors.map(function (v) { return v.name + '.cf'; })); }
    catch (e) { notes.push('Родительская конфигурация: ' + e.message); return; }
    var omitted = [].concat(omittedArchives || []);
    var wanted = vendors.map(function (v, k) { return { relative: 'Ext/ParentConfigurations/' + plan[k].file, name: rootId + '.' + v.id }; });
    var present = wanted.filter(function (w) {
        if (vendorFiles.includes(w.relative)) return true;
        if (!vendorFiles.length && omitted.includes(w.name)) return false;
        notes.push('Родительская конфигурация: отсутствует файл ' + w.relative + ', указанный в ParentConfigurations.bin');
        return false;
    });
    var extra = vendorFiles.find(function (file) { return !wanted.some(function (w) { return w.relative === file; }); });
    if (extra) notes.push('Родительская конфигурация: ParentConfigurations.bin не описывает файл ' + extra);
    if (present.length < wanted.length || extra) checkBuildNotes(ctx.checkNotes, notes);
    return present.reduce(function (chain, w) {
        return chain.then(function () { return vendorStream(w.relative, w.name); });
    }, Promise.resolve());
    function vendorStream(relative, name) {
        if (!ctx.ext && stageParent) return stageParent(relative, name).then(function (staged) {
            ctx.streams.push({ name: name, staged: staged });
        });
        var file = files[relative];
        if (file == null) return;
        var bytes = asBytes(file);
        validateVendorConfiguration({ size: bytes.length, read: function (at, count) { return bytes.subarray(at, at + count); } }, relative);
        var zlib = req && req('node:zlib');
        if (!zlib) { notes.push('Родительская конфигурация: нет сжатия'); return; }
        bytes = new Uint8Array(zlib.deflateRawSync(Buffer.from(bytes), { level: 6 }));
        ctx.streams.push({ name: name, bytes: bytes });
    }
}

function validateVendorConfiguration(reader, relative) {
    try {
        C.checkConfigurationContainer(reader);
    } catch (error) {
        throw Object.assign(new Error('Родительская конфигурация ' + relative.split('/').pop() + ': ' + error.message, { cause: error }),
            { code: 'OWN_PACK_INCOMPLETE' });
    }
}

/* CF has a root pointer, a platform format record and per-stream versions.
 * CFE keeps its root pointer and hashes of deflated streams in configinfo. */
/* the shell of a configuration file (8.3.27 and 8.5): a 32-bit container with a stub configuration, the same in every file the platform saves */
var SHELL_CF = '////fwACAAAFAAAAAAAAAA0KMDAwMDAwM2MgMDAwMDAyMDAgN2ZmZmZmZmYgDQovAgAArgIAAP///3+TCQAAEgoAAP///38xDAAAcAwAAP///3+PDgAA1A4AAP///3/zEAAAOhEAAP///38AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA0KMDAwMDAwNjAgMDAwMDAwNjAgN2ZmZmZmZmYgDQrwUIddXUMCAPBQh11dQwIAAAAAADMAMABmAGYAZQA0AGMAYwAtAGUAZQBmADIALQA0ADMANwAxAC0AOABiADIANgAtADAANAA2ADUAOQA3AGUAMwA3AGUAMgAyAAAAAAANCjAwMDAwNmM2IDAwMDAwNmM2IDdmZmZmZmZmIA0KvVhLjiQ3Dt0b8B0KNdsUIFKiSC2nxjP3EPU5wACzMvpkXvhIvsK8iMyIrPKnXUY0nCgElFkURZF8j2T88tPPP/Lt++9+THGtmXsPcy4OOSkFcy4h5iJVZ9LJ/OVWNtHah1DsIzRfPRCNHGpOOcSYY5VJvLpucrQ9pG7PuD34/mO8SWpVSl3BisaQs1vwzDmMOXn0WcsU/XJ7fXtT+sHefhAtJVMks/pW5V8p/+ff/+Qk9HrX9/rf/71C+MWVXoa9+Mt4t+HFq7z0lF+OPdD7ChP4pqtoSZSDUmkhD8nBUpLQlFoyUWfqt3SrY/XmvkJpCjFrLZgyhbFkqnkq2gvE4uMTfudxfL58/91++u6X+OUPn5/RdWsz9ZFGC406fOg2g82xcBGWafCw5Pk5TZ8T2gy//93Nv8HQ96tveNQ3E7KYqJw2bpf4mw04QPD6D7hNo62B9OneZ8hsNXjSFKI2aZp9zko32nPk2xnAnxNLp5M2mObt+bAalCBp1RymLA25AebWKQYm82FEvU261X3f6xuAtdv/F7fTxe3x2n6+tj1d2y7Xtpdr2/XadrsYuauRvxg6uug9uug+uuq/i8Djq8i5GD++GD++iD3OF/dfBC9fzD++mH/8zL+98GwqeCvx98JJf3/B/GQfsdfVe53ajbzXrXOVzpWcq3Ku9FzZuarniuJz+dRNT+X01ERPVfTURU9l/FTG7wx9KuOnqbjOuXyazc/T+Hka2+apI+TxseR7Ga+aikcOtbce8kwLzTVyYKRZ0Rg3r9keamK32rVyoNLT1shL8FocvpbobUZ06eMQxXBg1ZBAwmMTLaGlrk9R1XKKrtVj7cFWhgGKmcIz4euQLo2ZhtbTwz7aMglD2kDrWim4YxBoLc45KdUofIiK1iwlhd4ntNKCAZYwrnQkuNcm3un0ZMf8ki30mixkGRFno9GPhCGjKTvRPDIlDpE8PEgmNGWrcLCKmQRNdRl9TWfvh6guXq224KzlnHrk49TzEK0+xsJUETsszMIeKqaJMGrtC6p5kR+iU3LMDePFXLC1oyFsgyhUeIbHaj13O0UV8xaa/Vj0T0KQi+c+qoY1KCEH0HU2bxwS7BpaKqw5tOZpbKNh0Fs5Y44QD75NFI09wQHqox8eELNsGK1CKhOjUIQbzABNNK7Tc5Uax+EBHX3kNGpovUnIFYOkS66BLPMsDYf2dYBQtOeGyIOpYACujLEQIVYcxWURWOuw1YpoTDyDasbMMwkjaPIWZIwyrS1XO7Q+ZtT51RmVPjVF7frakowEjCFxQZxSXjh6aphZRxlckvX0OLrHLLHWGSh5xYW8hDokBsyRMXLkqmf69Y7xUqsF7aDqXAiiOjgoAODqXUgOUZwRa1mO/8kGlQXfLsAB58esSkhNv/PAgxXq6rhEw62M+fDAhoJoMSPiRKveifGYUh5sCotYUk5BY3TEDgRSCfft1ToohSK0fG5GwVwoOyMQXG4RPAAUfx06sdDAfI2YIv7wSJyhClJiDkUaJ/jc8iGqE1+QWaaLDvYC7fwOe1GilDlSWAVX2kX/CDrURWdz5FhCvubsCVaPGaYv/FzU4fCDZxY1IZi5HGZmj4JrYawbfUvITJxOpk2l2UwZ4W3AIvCO4W/4CJYcGUiqVfXELrEPlaDkW+UW4KF3CezRi6y6WjwMKAkiW4i5Tv46Ixg3wnYcyxw3pgXJgqUCZRwF/pR22uoF/25IdSr5T7QiQ+F8KEwCrH9ddFkWIgOAFFlVjMEIvQQ2GQy6d66HaF8ZAQAlJfUzc+P6mLl3UZCsRUWgUD/grC1hTaiGVLcgrMWS+UTFAxgzFUN1oBDbnmLcgX6wWl0pS82rurcTE/HoMQiYGKmA7RiMkysiDmrc3pQN7jWyVHST9wZqr+s2dRpui/IEBOIeBqoKBqb02Z3jPLNozDmq2+a0ArpY4KyMMtA5NpRl+GYvQe+APSbhfHBPZ+C/YQViQI0TQZHx4pL815guqYgMbSGZI/wI/U7wUFFHgoaCwvK0PkWnGBFMBAXWK/DXJsLa3XozcKKWI1sXzDdtFkqeIHqZm2J0CJ7aHA2QiFM/WC+ELTIszJbBY7GgMTW0IMZVSCWi85y/9X7GBQEUDhFVBqjsFbQAYtLVJ0IBpmvv7Z8lJQFwKCnIGpLBJ64MHLuAjxEBOewH/aMAg6xlc6ahYlRHKYBKB28Wy40+2D+LkfFW/zghe5IleF9BkbHTTEkRLf2195uDg7XAK3VuDUmD9RNnejf0LhPZH33Xf39jygoAomrVnjau2N7ELkFWRJjUnNOY8sGk3VH7u7nHj/8HDQowMDAwMDA2MCAwMDAwMDA2MCA3ZmZmZmZmZiANCvBQh11dQwIA8FCHXV1DAgAAAAAAYQBlADMAYwBkADMAZABhAC0AYQAxAGMAMAAtADQAYgA4AGUALQA4AGUAZABmAC0ANABkADIANQBlADgANQAzAGEANQA0AGUAAAAAAA0KMDAwMDAwNjcgMDAwMDAyMDAgN2ZmZmZmZmYgDQp7v3t/taEOL1e1AYgwAhGGOgY6ianGySnGKYm6iYbJBromSRapuhapKWm6JilGpqkWpsaJpiaptTpKFxZcbL7YeLHxwq4LOy7sVILoVioqVcKQAipWApoLhFCgi4WAgVqwGbU6BrUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA0KMDAwMDAwMjAgMDAwMDAwMjAgN2ZmZmZmZmYgDQrwUIddXUMCAPBQh11dQwIAAAAAAHIAbwBvAHQAAAAAAA0KMDAwMDAwODkgMDAwMDAyMDAgN2ZmZmZmZmYgDQp7v3t/tZGOsUFaWqpJcrJuamqaka6JsbmhrkWSkZmugYmZqaV5qrF5qpGRToapqb5veqpRmq9bVUlgsVtmcViOh3FERKRTvn5iWkZZRGFhcWqqqYl3prG3uXthVmpacGlJqGmmm4upu1tEshEvL5ejX5W5u09qpmVKqaGHUWpppKdfeGC6rW0tAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA0KMDAwMDAwMjYgMDAwMDAwMjYgN2ZmZmZmZmYgDQrwUIddXUMCAPBQh11dQwIAAAAAAHYAZQByAHMAaQBvAG4AAAAAAA0KMDAwMDAwMWEgMDAwMDAyMDAgN2ZmZmZmZmYgDQp7v3t/NS9XtZGhmY6BDpBhYWAMYtbycoEQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA0KMDAwMDAwMjggMDAwMDAwMjggN2ZmZmZmZmYgDQrwUIddXUMCAPBQh11dQwIAAAAAAHYAZQByAHMAaQBvAG4AcwAAAAAADQowMDAwMDBlMiAwMDAwMDIwMCA3ZmZmZmZmZiANCj3PP04GMAiH4bt0LkmB0j/HAQqJi1/yaVyMJ3PwSF7BTm4MT8L7+/3++cQ6ainV2kZ1TmjoDD2MwVQVjGUTqan7qYVbZnR3iEiCzhNhGQ1ofciewTOISp3juOxGwNQW9D31KjMwmbbQ+3aSWjTYDx8FRW/QbQWsOAn9kMQSVulRKi4MxDRoPgb0LnQ9+70Iz24sY2gtz8fjvVQO8qkbYZy8lixAt2xoMUX6VCSPWj7i+fbyeC2VJt5cR5CZeN/um7JRIONo5ghO8n/+dn0cD9MOe8QNTp6w72gw8iGmkynz6w8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
function cfShell() { var t = atob(SHELL_CF), b = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b; }
/* a stream's text as stored: UTF-8 with BOM */
function streamBytes(s) { var b = new TextEncoder().encode(s), o = new Uint8Array(b.length + 3); o.set([0xef, 0xbb, 0xbf]); o.set(b, 3); return o; }
function configurationDeflater(extension, memLevel = 9) {
    if (extension) {
        // The platform derives CFE stream versions from the compressed bytes.
        var pako = req('./pako.min.js');
        return function (bytes) { return pako.deflateRaw(bytes, { level: 6, memLevel: memLevel }); };
    }
    var zlib = req('node:zlib');
    return function (bytes) { return new Uint8Array(zlib.deflateRawSync(Buffer.from(bytes), { level: 6 })); };
}
function preserveCfLegacyForm(ctx, id, tree) {
    if (!ctx.cfLegacyFormStreams?.has(id)) return;
    var body = E._.formDescriptorBody({ root: tree, id: id });
    if (body?.[0] !== '14' || body.length !== 6 || body[5] !== '0') return;
    body[0] = '13';
    body.pop();
    if (!matchesCfRecord(ctx, id, tree)) {
        body[0] = '14';
        body.push('0');
    }
}

function preserveCfRegisterResources(ctx, id, tree, resources) {
    var candidate = JSON.parse(JSON.stringify(tree));
    for (var memberId of resources) {
        var member = E._.recordOf(candidate, memberId, true);
        if (member?.sig !== '7/5>27/23>2/3' || member.nb[0] !== '2' || member.nb.length !== 8) return tree;
        var links = member.root[0][1][14];
        if (!Array.isArray(links) || !/^500[46]$/.test(links[0])) return tree;
        member.nb[0] = '3';
        member.nb.push('0');
        var body = member.root[0];
        body[0] = '8';
        body.push('0', ['1', NIL]);
        links[0] = '5006';
    }
    return matchesCfRecord(ctx, id, candidate) ? candidate : tree;
}

function cfStyleColor(tree) {
    var value = tree[1]?.[2];
    if (value?.[0]?.s === '#' && value[1] === '9cd510c7-abfc-11d4-9434-004095e12fc7' &&
        Array.isArray(value[3])) return value[3];
}

function describeCfObjectLayout(kind, tree) {
    if (kind === 'StyleItem') {
        var color = cfStyleColor(tree);
        if (color?.length === 4 && color[0] === '4' && color[3] === color[1]) return { kind: kind };
        return;
    }
    if (kind !== 'Enum' && kind !== 'DataProcessor') return;
    var group = groupsOf(tree, R().memberTags[kind] || {})[kind === 'Enum' ? 'EnumValue' : 'Attribute'];
    var members = [];
    for (var item of (group || []).slice(2)) {
        var rec = E._.recordOf(item, null, false);
        if (!rec) continue;
        var body = item[0];
        var hidden = kind === 'Enum' ? rec.sig === '1/3' && JSON.stringify(body[2]) === DEFAULT_ENUM_VALUE_COLOR :
            rec.sig === '0/2>27/23>2/3' && SV(body[1][19]) === '{"S",""}';
        if (hidden) members.push(rec.id);
    }
    if (members.length) return { kind: kind, members: members };
}

function preserveCfObjectLayout(ctx, id, tree, layout) {
    var candidate = JSON.parse(JSON.stringify(tree));
    if (layout.kind === 'StyleItem') {
        var color = cfStyleColor(candidate);
        if (!color || color[0] !== '3' || color.length !== 3) return tree;
        color[0] = '4';
        color.push(color[1]);
    } else {
        for (var memberId of layout.members) {
            var rec = E._.recordOf(candidate, memberId, true);
            if (!rec) return tree;
            var body = rec.root[0];
            if (layout.kind === 'Enum' && rec.sig === '0/2') {
                body[0] = '1';
                body.push(JSON.parse(DEFAULT_ENUM_VALUE_COLOR));
            } else if (layout.kind === 'DataProcessor' && rec.sig === '0/2>27/23>2/3' && SV(body[1][19]) === '{"U"}') {
                body[1][19] = [S('S'), S('')];
            } else return tree;
        }
    }
    return matchesCfRecord(ctx, id, candidate) ? candidate : tree;
}

function matchesCfStreamText(ctx, name, text) {
    var expected = ctx.cfStreamDigests?.[name]?.[0];
    return expected && req('node:crypto').createHash('sha256').update(streamBytes(text)).digest('hex') === expected;
}

function matchesCfRecord(ctx, name, record) {
    return matchesCfStreamText(ctx, name, B.brace(record));
}

function restoreCfRecordBytes(ctx, name, bytes, layout) {
    var expected = ctx.cfStreamDigests?.[name]?.[0];
    if (!expected) return null;
    var restored = req('./v8-record-layout.js').restoreRecord(bytes, layout, null, ctx.exportCtx.types);
    return restored && req('node:crypto').createHash('sha256').update(restored).digest('hex') === expected ? restored : null;
}

function emitMetadataDescriptor(ctx, name, tree, file, kind) {
    var text = B.brace(tree);
    if (ctx.onCfDescriptor) {
        ctx.onCfDescriptor(name, streamBytes(text), ctx.exportCtx.types);
        return;
    }
    var layout = ctx.cfDescriptorLayouts?.[name];
    var restored = layout && restoreCfRecordBytes(ctx, name, streamBytes(text), layout);
    var stream = { name: name, text: restored ? restored.toString('utf8').slice(1) : text };
    if (file !== undefined) Object.assign(stream, { descriptorFile: file, descriptorKind: kind });
    ctx.streams.push(stream);
}


var CF_LEGACY_CONSTANT_LAYOUTS = {
    '13/11>25/21>2/3': [11, 21],
    '14/12>25/21>2/3': [12, 21], '14/12>26/22>2/3': [12, 22], '14/12>27/23>2/3': [12, 23]
};
var CF_LEGACY_DESCRIPTOR_SHAPES = {
    CommonPicture: new Set(['3/2', '4/4']), Form: new Set(['12', '13']), CommonForm: new Set(['12', '13']),
    Template: new Set(['2/3']), CommonTemplate: new Set(['4/3']), Constant: new Set(Object.keys(CF_LEGACY_CONSTANT_LAYOUTS)),
    CommonModule: new Set(['12/10'])
};

function validCfLegacyDescriptor(layout) {
    if (!layout || !Object.hasOwn(CF_LEGACY_DESCRIPTOR_SHAPES, layout.kind) ||
        !CF_LEGACY_DESCRIPTOR_SHAPES[layout.kind].has(layout.shape) || !Array.isArray(layout.name) ||
        !['0', '1'].includes(layout.name[1])) return false;
    var [version, , ...tail] = layout.name;
    if (version === '0') return tail.length === 0;
    if (!['1', '2'].includes(version) || !['0', '1'].includes(tail[0]) || !['0', '1'].includes(tail[1])) return false;
    if (version === '1' && tail.length === 2) return true;
    if (typeof tail[2] !== 'string' || !UUID.test(tail[2])) return false;
    if (version === '2' && tail.length === 3) return tail[2] === NIL;
    return tail.length === (version === '1' ? 4 : 5) && ['0', '1', '2', '3'].includes(tail[3]) &&
        (version === '1' || tail[4] === NIL);
}

function describeCfLegacyDescriptor(kind, tree, id) {
    if (!Object.hasOwn(CF_LEGACY_DESCRIPTOR_SHAPES, kind)) return;
    var rec = E._.recordOf(tree, id, false);
    if (!rec) return;
    var body = kind === 'Form' || kind === 'CommonForm' ? E._.formDescriptorBody(rec) : null;
    var layout = { kind: kind, shape: body ? body[0] : rec.sig, name: [rec.nb[0], rec.nb[1][0]].concat(rec.nb.slice(5)) };
    if (validCfLegacyDescriptor(layout)) return layout;
}

function restoreCfLegacyDescriptor(ctx, id, kind, tree) {
    var layout = ctx.cfLegacyDescriptors?.[id];
    if (layout?.kind !== kind) return tree;
    var candidate = JSON.parse(JSON.stringify(tree)), rec = E._.recordOf(candidate, id, false);
    if (!rec) return tree;
    var body = candidate[1];
    if (kind === 'CommonPicture' && layout.shape === '3/2' && rec.sig === '4/4' && body.slice(2).every(function (v) { return v === '0'; })) {
        body[0] = '3';
        body.length = 2;
    } else if (kind === 'Form' || kind === 'CommonForm') {
        var form = E._.formDescriptorBody(rec);
        if (!form || form.length !== 5 && (form[0] !== '14' || form.length !== 6 || form[5] !== '0')) return tree;
        form[0] = layout.shape;
        form.length = 5;
    } else if ((kind === 'Template' || kind === 'CommonTemplate') &&
        rec.sig === (kind === 'Template' ? '3/4' : '5/4') && body[3] === '1') {
        body[0] = layout.shape[0];
        body.pop();
    } else if (kind === 'Constant' && rec.sig === '16/17>27/23>2/3') {
        var [bodyLength, propertiesLength] = CF_LEGACY_CONSTANT_LAYOUTS[layout.shape];
        var properties = body[1], [bodyShape, propertiesShape] = layout.shape.split('>');
        body[0] = bodyShape.split('/')[0];
        body.length = bodyLength;
        properties[0] = propertiesShape.split('/')[0];
        properties.length = propertiesLength;
        if (SV(properties[14]) === '{5006,0}') properties[14] = ['5004', '0'];
    }
    var [version, type, ...tail] = layout.name;
    rec.nb[0] = version;
    rec.nb[1][0] = type;
    rec.nb.splice(5, rec.nb.length - 5, ...tail);
    return matchesCfRecord(ctx, id, candidate) ? candidate : tree;
}

function cfStreamDeflater(digests, modules) {
    var crypto = req('node:crypto'), pako = req('./pako.min.js'), fallback = configurationDeflater(false);
    var restoreModule = modules && req('./v8-module-layout.js').restoreModule;
    function hash(bytes) { return crypto.createHash('sha256').update(bytes).digest('hex'); }
    return function (name, bytes, templatePacked) {
        var expected = Object.hasOwn(digests, name) && digests[name];
        var layout = modules && Object.hasOwn(modules, name) && modules[name];
        var original = expected && hash(bytes) === expected[0] ? bytes : layout && restoreModule(bytes, layout);
        if (expected && original && (original === bytes || hash(original) === expected[0])) {
            if (templatePacked && hash(templatePacked) === expected[1]) return templatePacked;
            for (var [level, memLevel] of [[6, 9], [9, 9], [6, 8], [9, 8]]) {
                var candidate = pako.deflateRaw(original, { level: level, memLevel: memLevel });
                if (hash(candidate) === expected[1]) return candidate;
            }
            var generated = fallback(original);
            if (hash(generated) === expected[1]) return generated;
            if (original === bytes) return templatePacked || generated;
        }
        return templatePacked || fallback(bytes);
    };
}
function reproduceExtensionConfigInfo(bytes, sha256) {
    var crypto = req('node:crypto');
    for (var deflate of [configurationDeflater(true), configurationDeflater(true, 8), configurationDeflater(false)]) {
        var packed = deflate(bytes);
        if (crypto.createHash('sha256').update(packed).digest('hex') === sha256) return packed;
    }
    return null;
}

function restoreCfRootPointer(entries, opts, rootId, deflate) {
    var digests = opts.cfStreamDigests;
    if (!opts.cfRootSignature || !digests?.root) return;
    // A vendor's configuration is staged in a file, not held, and its digest is the snapshot's vendorStream
    // (cfStreamDigests leaves it out): exact when the staged stream matched it.
    var exactStaged = entries.filter(function (entry) { return !entry.data && entry.exact && !digests[entry.name]; });
    if (Object.keys(digests).length + exactStaged.length !== entries.length) return;
    var crypto = req('node:crypto');
    function hash(bytes) { return crypto.createHash('sha256').update(bytes).digest('hex'); }
    var root = entries.find(function (entry) { return entry.name === 'root'; });
    if (!root) return;
    var pointer = streamBytes('{2,' + rootId + ',' + opts.cfRootSignature + '}');
    if (hash(pointer) !== digests.root[0]) return;
    var packed = deflate('root', pointer);
    if (hash(packed) !== digests.root[1]) return;
    // The signature belongs to the original streams. Preserve it only for an exact reconstruction.
    if (entries.every(function (entry) {
        return entry === root || (entry.data ? hash(entry.data) === digests[entry.name]?.[1] : exactStaged.includes(entry));
    })) root.data = packed;
}

function restoreExtensionConfigInfo(out, opts, rootId, notes) {
    var info = opts.extensionConfigInfo;
    if (!info || info.order.length !== out.length) return null;
    var entries = new Map(out.map(function (entry) { return [entry.name, entry.data]; }));
    var crypto = req('node:crypto'), list = [String(out.length)];
    // An existing signature belongs to the original compressed streams.
    for (var name of info.order) {
        var data = entries.get(name);
        if (!data || crypto.createHash('sha256').update(data).digest('hex') !== opts.extensionStreamHashes[name]) return null;
        list.push(S(name), crypto.createHash('sha1').update(data).digest('base64'));
    }
    var packed = reproduceExtensionConfigInfo(streamBytes(B.brace(['0', info.version]) + ',\r\n{2,' +
        rootId + ',' + info.signature + '},\r\n' + B.brace(list)), info.sha256);
    if (!packed && opts.requireComplete) {
        notes.push('Поток configinfo собранного CFE отличается от снимка версий.');
        checkBuildNotes(opts.checkNotes, notes);
    }
    return packed;
}

function indexedCfVersions(source, streams, profile) {
    var items = dumpIndexRows(source);
    if (!items.length) throw new Error('В снимке CF отсутствуют версии в ConfigDumpInfo.xml.');
    var names = new Set(streams.map(function (stream) { return stream.name; })), versions = new Map(), invalid = [];
    function swap(part) { return part.match(/../g).reverse().join(''); }
    for (var item of items) {
        var id = item.attrs.id, stamp = item.attrs.configVersion;
        if (stamp === undefined && profile !== '854') stamp = '0'.repeat(40);
        if (!names.has(id) || versions.has(id) || !/^[0-9a-f]{32}00000000$/.test(stamp)) {
            invalid.push(id || item.attrs.name || '?');
            continue;
        }
        versions.set(id, [swap(stamp.slice(0, 8)), swap(stamp.slice(8, 12)), swap(stamp.slice(12, 16)),
            stamp.slice(16, 20), stamp.slice(20, 32)].join('-'));
    }
    if (invalid.length) {
        var suffix = invalid.length > 20 ? ' (всего ' + invalid.length + ')' : '';
        throw new Error('Версия из ConfigDumpInfo.xml не соответствует потоку CF: ' + invalid.slice(0, 20).join(', ') + suffix);
    }
    return versions;
}

async function pack(ctx, rootId, streams, notes, opts, deflateCfStream) {
    streams.forEach(function (s) {
        if (!s.deflating) return;
        s.packed = s.deflating.take(s.ticket);
        delete s.deflating;
        delete s.ticket;
    });
    if (opts.checkNotes) opts.checkNotes(notes);
    var versionSource = opts.versionSource;
    if (opts.retainIndexedVersions && (ctx.ext || versionSource || notes.length)) {
        throw new Error('Версии из снимка доступны только для полной сборки CF без исходного бинарника и замечаний. ' + notes.join(' '));
    }
    var indexed = opts.retainIndexedVersions ? indexedCfVersions(ctx.files['ConfigDumpInfo.xml'], streams, ctx.profile) : null;
    var zlib = req && req('node:zlib');
    if (opts.zeroHelpHashes) {
        var zeroHelpIds = new Set(dumpIndexRows(ctx.files['ConfigDumpInfo.xml']).filter(function (row) {
            return row.attrs.name?.endsWith('.Help') && indexed?.get(row.attrs.id) === NIL;
        }).map(function (row) { return row.attrs.id; }));
        var byId = new Map(streams.map(function (stream) { return [stream.name, stream]; }));
        Object.entries(opts.zeroHelpHashes).forEach(function ([id, hash]) {
            var stream = byId.get(id);
            if (!zeroHelpIds.has(id) || !stream) throw new Error('В снимке отсутствует запись справки с нулевой версией: ' + id);
            var bytes = stream.packed ? zlib.inflateRawSync(stream.packed) : streamBytes(stream.text);
            if (req('node:crypto').createHash('sha256').update(bytes).digest('hex') !== hash) {
                throw new Error('Справка с нулевой версией отличается от снимка: ' + id);
            }
        });
    }
    var enc = streamBytes;
    var deflate = configurationDeflater(ctx.ext);
    streams.sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; });
    var sourceVersions = !ctx.ext && originalStreamVersions(versionSource, zlib), retained = new Map();
    var originalExtension = ctx.ext && versionSource && versionSource.entries.some(function (entry) { return entry.name === 'configinfo'; });
    var originalEntries = (sourceVersions || originalExtension) && new Map(versionSource.entries.map(function (entry) { return [entry.name, entry]; }));
    var rootPointer = '{2,' + rootId + ',}';
    var originalRoot = sourceVersions && originalEntries.get('root');
    var sameRoot = originalRoot && sameStreamContent(versionSource.read(originalRoot), enc(rootPointer), false, zlib);
    // A full CF saved by ibcmd after an XML import can include an empty deletion list.
    var deleted = sourceVersions && originalEntries.get('deleted');
    var emptyDeleted = deleted && sameStreamContent(versionSource.read(deleted), enc('0'), false, zlib);
    var sameStreamCount = originalEntries && (ctx.ext
        ? originalEntries.size === streams.length + 1
        : sameRoot && originalEntries.size === streams.length + 3 + (emptyDeleted ? 1 : 0));
    var compareSource = sameStreamCount && !notes.length && streams.every(function (s) { return originalEntries.has(s.name); });
    var sourceChanged = false;
    var contentChanges = sameStreamCount ? [] : null;
    var out = streams.map(function (s) {
        if (s.packed) return { name: s.name, data: s.packed, compress: false };
        if (s.staged) {
            if (s.staged.version) retained.set(s.name, s.staged.version);
            return Object.assign({ name: s.name }, s.staged);
        }
        var bytes = s.bytes || enc(s.text), version = sourceVersions && sourceVersions.get(s.name);
        var entry = originalEntries && originalEntries.get(s.name), raw = entry && versionSource.read(entry);
        var unchanged = raw && sameStreamContent(raw, bytes, s.module, zlib, ctx.ext && s.picture);
        if (compareSource && !unchanged) sourceChanged = true;
        if (unchanged && version) retained.set(s.name, version);
        var data = unchanged ? raw : deflateCfStream ? deflateCfStream(s.name, bytes, s.templatePacked) : s.templatePacked || deflate(bytes);
        var packed = { name: s.name, data: data, compress: false };
        if (contentChanges && !unchanged) {
            if (raw && s.xmlPath && (ctx.ext || version)) contentChanges.push({ stream: s, packed: packed, original: raw, version: version });
            else contentChanges = null;
        }
        return packed;
    });
    var editedStreams = sourceChanged && await editedConfigurationStreams(ctx, versionSource, zlib, streams);
    if (editedStreams) {
        out.forEach(function (entry) {
            if (editedStreams.has(entry.name)) {
                var replacement = editedStreams.get(entry.name);
                if (replacement !== null) {
                    entry.data = deflate(enc(replacement));
                    retained.delete(entry.name);
                }
                return;
            }
            entry.data = versionSource.read(originalEntries.get(entry.name));
            var stamp = sourceVersions && sourceVersions.get(entry.name);
            if (stamp) retained.set(entry.name, stamp);
        });
    } else if (contentChanges && contentChanges.length) {
        await retainExportedStreams(ctx, contentChanges, versionSource, zlib, retained);
    }
    function append(name, value) {
        var bytes = enc(value), data = deflateCfStream ? deflateCfStream(name, bytes) : deflate(bytes);
        out.push({ name: name, data: data, compress: false });
    }
    function appendOriginal(name) {
        out.push({ name: name, data: versionSource.read(originalEntries.get(name)), compress: false });
    }
    var unchangedSource = compareSource && !sourceChanged || editedStreams && !editedStreams.size;
    if (ctx.ext && unchangedSource) {
        appendOriginal('configinfo');
    } else if (ctx.ext) {
        if (ctx.indexedExtensionVersions) {
            var restoreRecord = opts.recordLayouts && req('./v8-record-layout.js').restoreRecord;
            var deflateMem8 = configurationDeflater(true, 8);
            out.forEach(function (entry) {
                var layout = opts.recordLayouts?.[entry.name], expected = ctx.indexedExtensionVersions.get(entry.name);
                if (!expected || sha1b64(entry.data) === expected) return;
                var raw;
                try { raw = zlib.inflateRawSync(entry.data, { maxOutputLength: 1 << 30 }); } catch { return; }
                if (layout) {
                    var parentBytes = layout.parent && opts.readParentRecord ? opts.readParentRecord(layout.parent.stream) : null;
                    raw = restoreRecord(raw, layout, parentBytes, ctx.exportCtx.types, ctx.exportCtx.names);
                    if (!raw) return;
                    var data = deflate(raw);
                    if (sha1b64(data) === expected) { entry.data = data; return; }
                }
                // The indexed digest distinguishes the Deflate settings used to write the extension.
                var alternative = deflateMem8(raw);
                if (sha1b64(alternative) !== expected) alternative = zlib.deflateRawSync(raw, { level: 6 });
                if (sha1b64(alternative) === expected) entry.data = alternative;
            });
        }
        restoreSegmentedModules(out, ctx, opts, zlib, deflate);
        var restoredConfigInfo = restoreExtensionConfigInfo(out, opts, rootId, notes);
        if (restoredConfigInfo) out.push({ name: 'configinfo', data: restoredConfigInfo, compress: false });
        else {
            var ver = ctx.profile === '854' && +ctx.version >= 80504
                ? ['217', '0', ['80504', '1', ['3b294bed-fed0-4338-ba85-4a9e4d03f4ed']]]
                : ['216', '0', [ctx.version || '80327', '0']];
            var list = [String(out.length)];
            out.forEach(function (e) { list.push(S(e.name), sha1b64(e.data)); });
            append('configinfo', B.brace(['0', ver]) + ',\r\n' + rootPointer + ',\r\n' + B.brace(list));
        }
    } else {
        var platformVersion = ctx.fmt === '85'
            ? ['217', '0', ['80501', '1', ['2dd2d9e1-40c8-430b-a433-a81ec6856ab0']]]
            : ['216', '0', ['80327', '0']];
        var version = opts.configurationVersion?.record || B.brace([platformVersion]);
        var originalVersion = sourceVersions && originalEntries.get('version');
        var sameVersion = originalVersion && sameStreamContent(versionSource.read(originalVersion), enc(version), false, zlib);
        if (unchangedSource && sameVersion) {
            ['root', 'version', 'versions'].forEach(appendOriginal);
            if (emptyDeleted && opts.deletedObjects === undefined) appendOriginal('deleted');
        } else {
            if (sameRoot) {
                appendOriginal('root');
                retained.set('root', sourceVersions.get('root'));
            } else append('root', rootPointer);
            if (sameVersion) {
                appendOriginal('version');
                retained.set('version', sourceVersions.get('version'));
            } else {
                append('version', version);
                if (opts.configurationVersion) retained.set('version', opts.configurationVersion.stamp);
            }
            var versions = ['1', String(out.length + 2)];
            out.forEach(function (entry) {
                versions.push(S(entry.name), (indexed && indexed.get(entry.name)) || retained.get(entry.name) || cfStreamVersion(entry.name, entry.data, entry.digest));
            });
            var versionList = B.brace(versions);
            versions.splice(2, 0, S(''), cfStreamVersion('', versionList));
            versions.push(S('versions'), cfStreamVersion('versions', versionList));
            var versionText = B.brace(versions);
            if (opts.cfVersionSystemStamps) {
                var preserved = versions.slice();
                ['', 'root', 'versions'].forEach(function (name, index) {
                    var position = preserved.findIndex(function (entry, i) { return i >= 2 && i % 2 === 0 && entry?.s === name; });
                    preserved[position + 1] = opts.cfVersionSystemStamps[index];
                });
                var candidate = B.brace(preserved);
                var digest = req('node:crypto').createHash('sha256').update(enc(candidate)).digest('hex');
                if (digest === opts.cfStreamDigests.versions[0]) versionText = candidate;
            }
            append('versions', versionText);
        }
        if (opts.deletedObjects !== undefined) append('deleted', opts.deletedObjects);
        if (deflateCfStream) restoreCfRootPointer(out, opts, rootId, deflateCfStream);
    }
    /* the platform writes the elements in the order of their names (every saved .cf/.cfe of the corpus) and ibcmd finds them
     * so: an extension with configinfo last failed «Ошибка формата потока» / «Неверный формат хранилища» (конфигурация Б 3 of 3) */
    out.sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; });
    /* 8.3.27 and 8.5 save a configuration as a constant 32-bit shell followed by a 64-bit container (UNF85, БСП, ДО, Бух3, AT, конфигурация Б:
     * the same 4953 bytes); a flat 32-bit container cannot address past 2 GB (a configuration with its 1 GB vendor .cf on support) */
    if (opts.entryTimestamps) out.forEach(function (entry) {
        if (Object.hasOwn(opts.entryTimestamps, entry.name)) {
            [entry.created, entry.modified] = opts.entryTimestamps[entry.name];
        }
    });
    var storageOrder = opts.storageOrder;
    if (storageOrder) {
        var names = new Set(out.map(function (entry) { return entry.name; }));
        if (storageOrder.length !== names.size || !storageOrder.every(function (name) { return names.has(name); })) storageOrder = undefined;
    }
    var storedHeader = (ctx.ext || storageOrder) ? opts.containerHeader : undefined;
    var layout = { header: { version: storedHeader?.version ?? (ctx.ext ? 8 : out.length), reserved: storedHeader?.reserved },
        storageOrder: storageOrder, interleavedToc: !!storageOrder && opts.interleavedToc,
        tocPageSize: storageOrder ? opts.tocPageSize : undefined };
    if (!ctx.ext) {
        if (opts.writeCf) return { size: opts.writeCf(cfShell(), out, layout), notes: notes, streams: streams };
        return { bytes: C.writeWrapped(cfShell(), out, layout), notes: notes, streams: streams };
    }
    return { bytes: C.write(32, out, layout),
        notes: notes, streams: streams,
        queryWarnings: ctx.queryWarnings, templateTypeNames: ctx.exportCtx.types, metadataNames: ctx.exportCtx.names };
}

/* a graphical schema of an external file (web/v8-build.js): the same record without the configuration's names */
function flowchartRecord(files, base, fmt, notes) {
    var ctx = { files: files, fmt: fmt, ids: {}, ownTypes: {}, predefinedIds: new Map(), streams: [], filesWithPrefix: function (prefix) {
        return Object.keys(files).filter(function (f) { return f.indexOf(prefix) === 0; });
    } };
    writeFlowchart(ctx, 'x', base, notes);
    return ctx.streams.length ? ctx.streams[0].text : null;
}
var api = { buildConfiguration: buildConfiguration, srcKey: srcKey, configurationShell: cfShell, flowchartRecord: flowchartRecord, validateVendorConfiguration: validateVendorConfiguration, _: { propLines: propLines, templatePoolJob: templatePoolJob, templateReferencesOf: templateReferencesOf, templateRefs: templateRefs,
    formContent: formContent, formCaptureContext: formCaptureContext, describeCfObjectLayout: describeCfObjectLayout, helpLinks: helpLinks,
    describeCfLegacyDescriptor: describeCfLegacyDescriptor, validCfLegacyDescriptor: validCfLegacyDescriptor,
    describeCfAggregateLayout: describeCfAggregateLayout, validCfAggregateLayout: validCfAggregateLayout,
    describeCfCatalogPredefinedLayout: describeCfCatalogPredefinedLayout, validCfCatalogPredefinedLayout: validCfCatalogPredefinedLayout,
    describeCfCharacteristicPredefinedLayout: describeCfCharacteristicPredefinedLayout, validCfCharacteristicPredefinedLayout: validCfCharacteristicPredefinedLayout,
    describeCfLegacyStyleLayout: describeCfLegacyStyleLayout, validCfLegacyStyleLayout: validCfLegacyStyleLayout,
    reproduceExtensionConfigInfo: reproduceExtensionConfigInfo } };
root.V8CfBuild = api;
if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : typeof globalThis !== 'undefined' ? globalThis : this);
