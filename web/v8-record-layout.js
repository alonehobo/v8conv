'use strict';

const { createHash } = require('node:crypto');
const { deflateRawSync, inflateRawSync } = require('node:zlib');
const { parse, _: { htmlResourcePaths } } = require('./v8-export.js');
const { brace, parseXml, _: { binaryTemplateRecord } } = require('./v8-build.js');
const { serializeForm, tableSearchSuffixes, rowActionSuffixes, emptyFormSettings, encodeServerState,
    _: { plainFormatted, formattedControls, legacyDynamicListDefaults } } = require('./v8-form-build.js');
const { ITEM: FORM_ITEM, _: { tables: { STD_PICTURE_UUID } } } = require('./v8-form-export.js');
const FORM_SKELETONS = require('./v8-form-skeletons.js');
const { headPath } = require('./v8-cf-export.js')._;
const { splitCamelCase } = require('./metadata-create.js');

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const textOf = bytes => new TextDecoder('utf-8', { fatal: true }).decode(bytes);
const textWithBom = bytes => new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
const NAMES = new Set(['Navigator', 'NavigatorExtendedTooltip', 'NavigatorРасширеннаяПодсказка', 'Pattern', 'DataParameters', 'ServerState', '#', 'B', 'D', 'N', 'S', 'U']);
const FORM_RECORD_SERIALIZERS = ['record', 'form-full-lines', 'form', 'form-unwrapped'];
const SERIALIZERS = [...FORM_RECORD_SERIALIZERS, 'html-template', 'role-rights-lf', 'spreadsheet-compact'];
const DCS_SERIALIZER = 'dcs-xml';
const DCS_PLAIN_SERIALIZER = 'dcs-plain-xml';
const APPEARANCE_TEMPLATE_SERIALIZER = 'appearance-template-xml';
const DCS_FIELD_ROOT = /^\uFEFF?<\?xml[^<>]*>\s*<(Settings|ConditionalAppearance|Filter|DataParameterValues|Order|GroupItems)(?=[\s/>])/;
const DCS_FIELD_PREFIXES = ['\uFEFF<?x', '<?x'].map(value => Buffer.from(value).toString('base64'));
const UI_NAMESPACE = 'http://v8.1c.ru/8.1/data/ui';
const XSI_NAMESPACE = 'http://www.w3.org/2001/XMLSchema-instance';
const DCS_SETTINGS_NAMESPACE = 'http://v8.1c.ru/8.1/data-composition-system/settings';
const DCS_CORE_NAMESPACE = 'http://v8.1c.ru/8.1/data-composition-system/core';
const DCS_SCHEMA_NAMESPACE = 'http://v8.1c.ru/8.1/data-composition-system/schema';
const APPEARANCE_TEMPLATE_NAMESPACE = 'http://v8.1c.ru/8.1/data-composition-system/appearance-template';
const CORE_NAMESPACE = 'http://v8.1c.ru/8.1/data/core';
const CURRENT_CONFIG_NAMESPACE = 'http://v8.1c.ru/8.1/data/enterprise/current-config';
const ANY_REF_TYPE_ID = '280f5f0e-9c8a-49cc-bf6d-4d296cc17a63';
const DCS_TYPE_NAMESPACES = new Set([CORE_NAMESPACE, 'http://www.w3.org/2001/XMLSchema', CURRENT_CONFIG_NAMESPACE]);
const TYPE_ID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const DESIGN_REFERENCE = '5c14e26f-099b-4d37-84a6-b433d87400da';
const DCS_TEXT_COLOR = ['TextColor', 'ЦветТекста'];
const STYLE_COLOR_NAMESPACE = UI_NAMESPACE + '/style';
const COLOR_NAMESPACES = new Set(['colors/web', 'colors/windows', 'colors/palette', 'style'].map(name => UI_NAMESPACE + '/' + name));
const XML_PREFIX = /^[A-Za-z_][\w.-]*$/;
const SPREADSHEET_SIGNATURE = Buffer.from('MOXCEL\x00\x08\x00\x01\x00');
const SPREADSHEET_HEADER_SIZE = SPREADSHEET_SIGNATURE.length + 2;
const SPREADSHEET_VERSION = 12;
const LEGACY_SPREADSHEET_VERSIONS = [1, 5, 6, 8, 9, 11];
const TOKEN = /^(?:-?\d+(?:\.\d+)?(?:e[+-]?\d+)?|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}|)$/i;
const EDGE_WHITESPACE = /^[ \t\r\n]*$/;
const LANGUAGE_CODE = /^[a-z]{2,3}(?:[-_][A-Za-z0-9]{2,8})*$/;
const METADATA_NAME = /^\p{L}[\p{L}\d_]*$/u;
const REPORT_STAMP_CODES = { '8': '14', '9': '13', '10': '16', '11': '15' };
const REPORT_STAMP = /^urn:form:md:(\d+):[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const EXT_REPORT_STAMP = /^urn:form:ext:(\d+):[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}@v="[a-f0-9]{40}"$/i;
const REPORT_OWNER = /^(?:Отчет\.|ВнешнийОтчет\.(?:CommonForm\.)?)[\p{L}_][\p{L}\p{N}_]{0,149}$/u;
const CONFIGURATION_PROPERTIES = '9cd510cd-abfc-11d4-9434-004095e12fc7';
const MOBILE_SELECTOR_TYPE = 'e4c53f94-e5f7-4a34-8c10-218bd811cae1';
const numericCode = value => typeof value === 'string' && /^(?:0|[1-9]\d{0,4})$/.test(value);
const binaryFlag = value => value === '0' || value === '1';

function cfRootBody(tree) {
    return tree.find(section => Array.isArray(section) && section[0] === CONFIGURATION_PROPERTIES)?.[1]?.[1];
}

function cfRootTrailer(tree) {
    const tail = tree.at(-1);
    if (Array.isArray(tail) && tail.length === 2 && Array.isArray(tail[0]) &&
        tail[0].length === 3 && tail[0][0] === '1' && tail[0][1]?.s === '' && tail[0][2]?.s === '' &&
        Array.isArray(tail[1]) && tail[1].length === 1) return tail[1];
}

function mobileMessageOffset(cell) {
    if (!Array.isArray(cell) || cell[0] !== '2' || !numericCode(cell[1])) return -1;
    const offset = 2 + Number(cell[1]);
    return numericCode(cell[offset]) && cell.length === offset + 1 + Number(cell[offset]) ? offset : -1;
}

function validCfRootLayout(layout) {
    return layout && numericCode(layout.propertyVersion) &&
        Number.isInteger(layout.propertyLength) && layout.propertyLength >= 52 && layout.propertyLength <= 256 &&
        typeof layout.trailer === 'string' && /^-?\d{1,10}$/.test(layout.trailer) &&
        +layout.trailer >= -2147483648 && +layout.trailer <= 2147483647 &&
        Array.isArray(layout.selectors) && layout.selectors.length <= 256 &&
        layout.selectors.every(row => Array.isArray(row) && row.length === 2 &&
            (row[0] === null || numericCode(row[0])) && binaryFlag(row[1])) &&
        new Set(layout.selectors.map(row => row[0])).size === layout.selectors.length &&
        Array.isArray(layout.permissions) && layout.permissions.length <= 256 &&
        layout.permissions.every(row => Array.isArray(row) && row.length === 3 &&
            numericCode(row[0]) && binaryFlag(row[1]) && binaryFlag(row[2])) &&
        new Set(layout.permissions.map(row => row[0])).size === layout.permissions.length &&
        (layout.legacyMessagesOnly === undefined ||
            layout.legacyMessagesOnly === true && layout.permissions.some(row => row[2] === '1'));
}

function describeCfRootLayout(tree) {
    const body = cfRootBody(tree), trailer = cfRootTrailer(tree);
    const selectors = body?.[40], permissions = body?.[51];
    if (!trailer || !Array.isArray(selectors) || selectors[0] !== String(selectors.length - 1) ||
        !Array.isArray(permissions) || permissions[0] !== '2' || permissions[1] !== String(permissions.length - 2)) return null;
    function selector(row) {
        if (!Array.isArray(row) || row.length !== 2 || !Array.isArray(row[0]) ||
            !Array.isArray(row[1]) || row[1].length !== 2 || row[1][0]?.s !== 'B') return undefined;
        if (row[0].length === 1 && row[0][0]?.s === 'U') return [null, row[1][1]];
        if (row[0].length === 3 && row[0][0]?.s === '#' && row[0][1] === MOBILE_SELECTOR_TYPE) return [row[0][2], row[1][1]];
    }
    const layout = {
        propertyVersion: body[0],
        propertyLength: body.length,
        selectors: selectors.slice(1).map(selector),
        permissions: permissions.slice(2).map(row =>
            Array.isArray(row) && (row[2] === '1' ? row.length === 4 && Array.isArray(row[3]) : row.length === 3) ? row.slice(0, 3) : null),
        trailer: trailer[0],
    };
    const messageOffset = mobileMessageOffset(body[53]);
    if (messageOffset >= 0 && body[53][messageOffset] === '0' && layout.permissions.some(row => row?.[2] === '1')) {
        layout.legacyMessagesOnly = true;
    }
    return validCfRootLayout(layout) ? layout : null;
}

function restoreCfRootLayout(tree, layout, expectedDigest) {
    const body = cfRootBody(tree), trailer = cfRootTrailer(tree);
    if (!trailer || body?.[0] !== layout.propertyVersion || body.length !== layout.propertyLength ||
        !Array.isArray(body[51]) || body[51][0] !== '2') return false;
    const messages = new Map(body[51].slice(2).filter(row => row?.[2] === '1').map(row => [row[0], row[3]]));
    const permissions = layout.permissions.map(row => row[2] === '1' ? [...row, messages.get(row[0])] : row);
    if (permissions.some(row => row[2] === '1' && !Array.isArray(row[3]))) return false;
    const selectors = layout.selectors.map(([code, flag]) => [
        code === null ? [{ s: 'U' }] : [{ s: '#' }, MOBILE_SELECTOR_TYPE, code], [{ s: 'B' }, flag],
    ]);
    const messageOffset = layout.legacyMessagesOnly ? mobileMessageOffset(body[53]) : -1;
    if (layout.legacyMessagesOnly && messageOffset < 0) return false;
    const saved = [body[40], body[51], body[53], trailer[0]];
    body[40] = [String(selectors.length), ...selectors];
    body[51] = ['2', String(permissions.length), ...permissions];
    if (messageOffset >= 0) body[53] = [...body[53].slice(0, messageOffset), '0'];
    trailer[0] = layout.trailer;
    if (digest(Buffer.from('\ufeff' + brace(tree))) === expectedDigest) return true;
    [body[40], body[51], body[53], trailer[0]] = saved;
    return false;
}

function emptyDcsSettings(tag) {
    return Object.freeze({ b64: Buffer.from(
        '\uFEFF<?xml version="1.0" encoding="UTF-8"?>\r\n' +
        '<' + tag + ' xmlns="http://v8.1c.ru/8.1/data-composition-system/settings" ' +
        'xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"/>',
    ).toString('base64') });
}

const EMPTY_FIELD_USE_RESTRICTIONS = emptyDcsSettings('AvailableFieldUseRestrictions');
const EMPTY_PARAMETER_USE_RESTRICTIONS = emptyDcsSettings('AvailableParameterUseRestrictions');
const EMPTY_DATA_PARAMETERS = emptyDcsSettings('DataParameterValues');
const EMPTY_MIXED_FORM_SETTINGS = emptyFormSettings('85', true).b64;

function splitDcsXml(xml) {
    const parts = xml.match(/<(?:[^<>"']|"[^"]*"|'[^']*')*>|[^<]+/g);
    if (!parts || parts.join('') !== xml) return null;
    const tokens = [];
    for (const part of parts) {
        const tag = /^(<\/?[\w:.-]+)(.*?)(\/?>)$/s.exec(part);
        if (!tag) { tokens.push(part); continue; }
        const attributes = tag[2].match(/\s+[\w:.-]+="[^"]*"|\s+/g) || [];
        if (attributes.join('') !== tag[2]) return null;
        tokens.push(tag[1], ...attributes, tag[3]);
    }
    return tokens;
}

function dcsField(node) {
    if (typeof node?.b64 !== 'string' || !DCS_FIELD_PREFIXES.some(prefix => node.b64.startsWith(prefix))) return null;
    try {
        const xml = textWithBom(Buffer.from(node.b64, 'base64'));
        const name = DCS_FIELD_ROOT.exec(xml)?.[1];
        if (!name) return null;
        const tokens = splitDcsXml(xml);
        return tokens && { name, tokens };
    } catch { return null; }
}

const LEGACY_CHART_OUTPUT_DEFAULTS = [
    '<outputParameters>',
    '\t\t<dcscor:item xsi:type="SettingsParameterValue">',
    '\t\t\t<dcscor:use>false</dcscor:use>',
    '\t\t\t<dcscor:parameter>ТипДиаграммы</dcscor:parameter>',
    '\t\t\t<dcscor:value xsi:type="v8ui:ChartType">Column3D</dcscor:value>',
    ...['ОписаниеПалитрыЦветов', 'ОписаниеПалитрыЦветовИнформационныхИнтервалов'].flatMap(name => [
        '\t\t\t<dcscor:item xsi:type="SettingsParameterValue">',
        '\t\t\t\t<dcscor:use>false</dcscor:use>',
        '\t\t\t\t<dcscor:parameter>ТипДиаграммы.' + name + '</dcscor:parameter>',
        '\t\t\t\t<dcscor:value xmlns:d5p1="http://v8.1c.ru/8.2/data/chart" xsi:type="d5p1:ChartColorPaletteDescription">',
        '\t\t\t\t\t<d5p1:colorPalette>Palette32</d5p1:colorPalette>',
        '\t\t\t\t</dcscor:value>',
        '\t\t\t</dcscor:item>',
    ]),
    '\t\t</dcscor:item>',
    '\t</outputParameters>',
].join('\r\n');

// Older form records store disabled chart output defaults that the XML dump omits.
function replaceLegacyChartOutput(xml, restore) {
    const empty = '<outputParameters/>', from = restore ? empty : LEGACY_CHART_OUTPUT_DEFAULTS;
    if (!xml.includes(from)) return null;
    const spans = new WeakMap(), root = parseXml(xml, spans);
    if (root?.name !== 'Settings' || root.attrs.xmlns !== DCS_SETTINGS_NAMESPACE ||
        root.attrs['xmlns:dcscor'] !== DCS_CORE_NAMESPACE || root.attrs['xmlns:v8ui'] !== UI_NAMESPACE ||
        root.attrs['xmlns:xsi'] !== XSI_NAMESPACE) return null;
    const outputs = root.kids.filter(node => node.name === 'outputParameters');
    if (outputs.length !== 1) return null;
    const { start, end } = spans.get(outputs[0]);
    const bom = Number(xml.charCodeAt(0) === 0xfeff);
    if (xml.slice(start + bom, end + bom) !== from) return null;
    return xml.slice(0, start + bom) + (restore ? LEGACY_CHART_OUTPUT_DEFAULTS : empty) + xml.slice(end + bom);
}

function dcsDocuments(bytes) {
    const data = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (data.length < 16 || data.readUInt32LE(0) !== 0) return null;
    const variants = data.readUInt32LE(4), head = 16 + 8 * variants;
    if (head > data.length) return null;
    const documents = [];
    let offset = head;
    for (let i = 0; i <= variants + 1; i++) {
        const end = i <= variants ? offset + data.readUInt32LE(8 + 8 * i) : data.length;
        if (end <= offset || end > data.length || (i <= variants && data.readUInt32LE(12 + 8 * i) !== 0)) return null;
        const xml = textWithBom(data.subarray(offset, end));
        const tag = i > 0 && i <= variants ? 'Settings' : 'SchemaFile';
        if (!xml.startsWith('\uFEFF<?xml version="1.0" encoding="UTF-8"?>\r\n<' + tag)) return null;
        const tokens = splitDcsXml(xml);
        if (!tokens) return null;
        documents.push(tokens);
        offset = end;
    }
    return documents;
}

function dcsStructuralTokens(base, typeIds, typeNames, plain) {
    const tags = new Set(['appearance', 'dataParameters', 'inputParameters', 'outputParameters']), types = new Set(), namespaces = new Set(), prefixes = new Set();
    if (typeIds) tags.add('TypeId');
    if (typeIds && base.includes(ANY_REF_TYPE_ID)) {
        tags.add('TypeSet');
        namespaces.add(CURRENT_CONFIG_NAMESPACE);
    }
    if (typeNames) {
        tags.add('Type');
        namespaces.add(CURRENT_CONFIG_NAMESPACE);
    }
    const tagOf = token => /^<\/?(?:([\w.-]+):)?([\w.-]+)$/.exec(token);
    const typeOf = token => /^\s+xsi:type="(?:([\w.-]+):)?([\w.-]+)"$/.exec(token);
    const namespaceOf = token => /^\s+xmlns(?::([\w.-]+))?="([^"<>]*)"$/.exec(token);
    for (const token of base) {
        const tag = tagOf(token), type = typeOf(token), namespace = namespaceOf(token);
        const prefix = (tag || type || namespace)?.[1];
        if (prefix) prefixes.add(prefix);
        if (tag) tags.add(tag[2]);
        if (type) types.add(type[2]);
        if (namespace) namespaces.add(namespace[2]);
    }
    if (plain && tags.has('dataCompositionSchema')) tags.add('DataCompositionSchema');
    if (plain && tags.has('Settings')) tags.add('settings');
    return token => {
        if (EDGE_WHITESPACE.test(token) || token === '>' || token === '/>') return true;
        const tag = tagOf(token), type = typeOf(token), namespace = namespaceOf(token);
        // Native 8.3 streams may declare the palette namespace even if the exported schema has no palette values.
        if (namespace?.[1] === 'pal' && namespace[2] === UI_NAMESPACE + '/colors/palette') return true;
        if (namespace?.[1] === 'style' && namespace[2] === STYLE_COLOR_NAMESPACE) return true;
        const match = tag || type || namespace;
        if (!match || (match[1] && !prefixes.has(match[1]) && !/^d\d+p\d+$/.test(match[1]))) return false;
        return (tag ? tags : type ? types : namespaces).has(match[2]);
    };
}

function dcsValueTokens(tokens, includeDeclarations = false, typeNames, metadataNames) {
    const scopes = [], names = new Map();
    for (let i = 0; i < tokens.length; i++) {
        const tag = /^<(\/?)(?:([\w.-]+):)?([\w.-]+)$/.exec(tokens[i]);
        if (!tag) continue;
        if (tag[1]) { scopes.pop(); continue; }
        const opening = i;
        const parent = scopes.at(-1), namespaces = new Map(parent?.namespaces);
        const designTimeSlot = (tag[3] === 'value' && parent?.tag === 'parameter' && parent.namespace === DCS_SCHEMA_NAMESPACE) ||
            (tag[3] === 'right' && parent?.tag === 'item' && parent.namespace === DCS_SETTINGS_NAMESPACE);
        let type, periodType, periodIndex, pictureRef, pictureIndex, designTimeType, designTimeIndex;
        let otherAttribute = false;
        while (++i < tokens.length && tokens[i] !== '>' && tokens[i] !== '/>') {
            const binding = /^\s+xmlns(?::([\w.-]+))?="([^"<>]*)"$/.exec(tokens[i]);
            if (binding) namespaces.set(binding[1] || '', binding[2]);
            else if (designTimeSlot) {
                const designTime = !designTimeType && tokens[i].endsWith(':DesignTimeValue"') &&
                    /^\s+([\w.-]+):type="([\w.-]+):DesignTimeValue"$/.exec(tokens[i]);
                if (designTime) { designTimeType = designTime; designTimeIndex = i; }
                else otherAttribute = true;
            }
            if (includeDeclarations) {
                const period = /^\s+([\w.-]+):type="([\w.-]+):StandardPeriod"$/.exec(tokens[i]);
                if (period) { periodType = period; periodIndex = i; }
            }
            type ??= /^\s+([\w.-]+):type="([\w.-]+):(Color|Picture)"$/.exec(tokens[i]);
            const picture = tokens[i].startsWith(' ref="') && /^ ref="(0|v8ui):([^"]+)"$/.exec(tokens[i]);
            if (picture) { pictureRef = picture; pictureIndex = i; }
        }
        if (pictureRef && type?.[3] === 'Picture' && namespaces.get(type[1]) === XSI_NAMESPACE &&
            namespaces.get(type[2]) === UI_NAMESPACE) {
            const id = pictureRef[1] === '0' ? pictureRef[2] : undefined;
            const name = id === undefined ? pictureRef[2] : TYPE_ID.test(id) && STD_PICTURE_UUID[id];
            if (name) names.set(pictureIndex, { pictureId: id, pictureName: name, key: 'picture:' + name });
        }
        const namespace = namespaces.get(tag[2] || '');
        if (tokens[i] === '/>' && designTimeType && !otherAttribute && namespace === parent.namespace &&
            namespaces.get(designTimeType[1]) === XSI_NAMESPACE && namespaces.get(designTimeType[2]) === DCS_CORE_NAMESPACE) {
            names.set(opening, { emptyDesignTimeValue: true });
            names.set(designTimeIndex, { emptyDesignTimeValue: true });
        }
        if (tokens[i] !== '>') continue;
        // The compiled state can retain the standard period as a value while the native state also declares its type.
        if (periodType && namespaces.get(periodType[1]) === XSI_NAMESPACE && namespaces.get(periodType[2]) === CORE_NAMESPACE) {
            names.set(periodIndex, {
                alias: periodType[2], name: 'StandardPeriod', typeName: true, key: 'type:' + CORE_NAMESPACE + '#StandardPeriod'
            });
        }
        const appearance = parent?.appearance || tag[3] === 'appearance' && namespace === DCS_SETTINGS_NAMESPACE;
        scopes.push({ namespaces, appearance, tag: tag[3], namespace });
        if (namespace === CORE_NAMESPACE && parent?.tag === 'valueType' && parent.namespace === DCS_SCHEMA_NAMESPACE) {
            const value = tokens[i + 1];
            if (tag[3] === 'TypeId' && TYPE_ID.test(value)) {
                const anyRef = value === ANY_REF_TYPE_ID;
                const name = anyRef ? 'AnyRef' : typeNames?.[value];
                const keyPrefix = anyRef ? 'type-set:' : 'type:';
                names.set(i + 1, name ? {
                    typeId: value, alias: '', name, typeName: true, key: keyPrefix + CURRENT_CONFIG_NAMESPACE + '#' + name
                } : { typeId: value });
            }
            if (tag[3] === 'Type' || tag[3] === 'TypeSet') {
                const qname = /^(?:([A-Za-z_][\w.-]*):)?([\p{L}_][\p{L}\p{N}_.-]*)$/u.exec(value);
                if (qname) {
                    const alias = qname[1] || '', name = qname[2], uri = namespaces.get(alias);
                    const keyPrefix = tag[3] === 'TypeSet' ? 'type-set:' : 'type:';
                    if (DCS_TYPE_NAMESPACES.has(uri)) names.set(i + 1, { alias, name, typeName: true, key: keyPrefix + uri + '#' + name });
                }
            }
        }
        if (appearance && tag[3] === 'parameter' && namespace === DCS_CORE_NAMESPACE) {
            const alias = DCS_TEXT_COLOR.indexOf(tokens[i + 1]);
            if (alias !== -1) names.set(i + 1, { alias, key: 'appearance:TextColor' });
        }
        if (type?.[3] !== 'Color' || namespaces.get(type[1]) !== XSI_NAMESPACE || namespaces.get(type[2]) !== UI_NAMESPACE) continue;
        const color = tokens[i + 1];
        const id = typeof color === 'string' && color.startsWith('0:') && color.slice(2);
        const style = id && TYPE_ID.test(id) && metadataNames?.[id];
        if (typeof style === 'string' && /^StyleItem\.[\p{L}_][\p{L}\p{N}_]*$/u.test(style)) {
            const name = style.slice('StyleItem.'.length);
            names.set(i + 1, { alias: '0', name, key: STYLE_COLOR_NAMESPACE + '#' + name });
            continue;
        }
        const match = /^([\w.-]+):([\p{L}_][\p{L}\p{N}_.-]*)$/u.exec(color);
        if (!match) continue;
        const [, prefix, name] = match, uri = namespaces.get(prefix);
        if (COLOR_NAMESPACES.has(uri)) names.set(i + 1, { alias: prefix, name, key: uri + '#' + name });
    }
    return names;
}

function indexDcsTokens(tokens, { nameAliases = false, typeIds = false, typeNames, plain = false, metadataNames } = {}) {
    const refs = new Map(tokens.map((token, index) => [token, index]));
    const structural = dcsStructuralTokens(tokens, typeIds, typeNames, plain);
    const nameRefs = nameAliases && new Map([...dcsValueTokens(tokens, true, typeNames, metadataNames)].filter(([, value]) => value.key).map(([index, value]) => [value.key, index]));
    return document => {
        const values = (nameAliases || typeIds) && dcsValueTokens(document);
        return document.map((token, index) => {
            if (refs.has(token)) return refs.get(token);
            if (structural(token)) return token;
            const value = values && values.get(index);
            if (typeIds && value?.typeId) return ['type-id', value.typeId];
            if (typeIds && value?.emptyDesignTimeValue) return ['empty-design-time-value', token];
            if (nameAliases && value?.pictureId && nameRefs.has(value.key)) {
                return ['picture-id', nameRefs.get(value.key), value.pictureId];
            }
            if (nameAliases && value?.alias !== undefined && nameRefs.has(value.key)) return [nameRefs.get(value.key), value.alias];
            throw new Error('Unrepresented DCS value');
        });
    };
}

function expandDcsTokens(tokens, { nameAliases = false, typeIds = false, typeNames, plain = false, metadataNames } = {}) {
    const structural = dcsStructuralTokens(tokens, typeIds, typeNames, plain);
    const names = nameAliases && dcsValueTokens(tokens, true, typeNames, metadataNames);
    return operations => {
        const aliases = new Map(), typeIdPositions = [], designTimePositions = [];
        const document = operations.map((token, index) => {
            if (Number.isInteger(token) && token >= 0 && token < tokens.length) return tokens[token];
            if (typeof token === 'string' && structural(token)) return token;
            if (typeIds && Array.isArray(token) && token.length === 2 && token[0] === 'type-id' &&
                typeof token[1] === 'string' && TYPE_ID.test(token[1])) {
                typeIdPositions.push(index);
                return token[1];
            }
            if (typeIds && Array.isArray(token) && token.length === 2 && token[0] === 'empty-design-time-value' &&
                typeof token[1] === 'string') {
                designTimePositions.push(index);
                return token[1];
            }
            if (names && Array.isArray(token) && token.length === 3 && token[0] === 'picture-id') {
                const source = names.get(token[1]), id = token[2];
                if (source?.pictureName && typeof id === 'string' && TYPE_ID.test(id) && STD_PICTURE_UUID[id] === source.pictureName) {
                    aliases.set(index, source.key);
                    return ' ref="0:' + id + '"';
                }
            }
            if (names && Array.isArray(token) && token.length === 2) {
                const [reference, alias] = token, source = names.get(reference);
                let value;
                if (typeof source?.alias === 'number' && Number.isInteger(alias)) value = DCS_TEXT_COLOR[alias];
                else if (typeof source?.alias === 'string' && typeof alias === 'string') {
                    if (XML_PREFIX.test(alias)) value = alias + ':' + source.name;
                    else if (alias === '' && source.typeName) value = source.name;
                }
                if (value) {
                    aliases.set(index, source.key);
                    return value;
                }
            }
            throw new Error('Invalid DCS token');
        });
        if (aliases.size || typeIdPositions.length || designTimePositions.length) {
            const values = dcsValueTokens(document);
            for (const [index, key] of aliases) {
                if (values.get(index)?.key !== key) throw new Error('Invalid DCS name alias');
            }
            if (typeIdPositions.some(index => values.get(index)?.typeId !== document[index])) throw new Error('Invalid DCS type ID');
            if (designTimePositions.some(index => !values.get(index)?.emptyDesignTimeValue)) throw new Error('Invalid empty DCS design-time value');
        }
        return document.join('');
    };
}

/* Older schema streams store their settings variants in the XML document. */
function plainDcsTokens(bytes) {
    const xml = textWithBom(bytes);
    const root = /^\uFEFF?<\?xml[^<>]*\?>\s*<DataCompositionSchema(\s[^<>]*)>/.exec(xml);
    return root?.[1].includes(' xmlns="' + DCS_SCHEMA_NAMESPACE + '"') ? splitDcsXml(xml) : null;
}

/* Preserve namespace spelling, empty properties, and identifiers of native
 * values. Other text and attributes come from the compiled template. */
function createDcsLayout(compiled, original, typeNames, plain = false) {
    try {
        const base = dcsDocuments(compiled), target = plain ? [plainDcsTokens(original)] : dcsDocuments(original);
        if (!base || !target?.every(Boolean) || !plain && base.length !== target.length) return null;
        const operations = target.map(indexDcsTokens(base.flat(), { nameAliases: true, typeIds: true, typeNames, plain }));
        return { base: digest(compiled), serializer: plain ? DCS_PLAIN_SERIALIZER : DCS_SERIALIZER,
            changes: deflateRawSync(JSON.stringify(operations)).toString('base64') };
    } catch { return null; }
}

function restoreDcsLayout(compiled, layout, typeNames) {
    try {
        const base = dcsDocuments(compiled);
        const plain = layout.serializer === DCS_PLAIN_SERIALIZER;
        const operations = JSON.parse(inflateRawSync(Buffer.from(layout.changes, 'base64'), { maxOutputLength: 1 << 30 }));
        if (!base || !Array.isArray(operations) || operations.length !== (plain ? 1 : base.length)) return null;
        const expand = expandDcsTokens(base.flat(), { nameAliases: true, typeIds: true, typeNames, plain });
        const documents = operations.map(document => Buffer.from(expand(document)));
        if (plain) return plainDcsTokens(documents[0]) ? documents[0] : null;
        const head = Buffer.alloc(8 * documents.length);
        head.writeUInt32LE(documents.length - 2, 4);
        for (let i = 0; i < documents.length - 1; i++) head.writeUInt32LE(documents[i].length, 8 + 8 * i);
        return Buffer.concat([head, ...documents]);
    } catch { return null; }
}

function appearanceTemplateTokens(bytes) {
    const xml = textWithBom(bytes);
    const root = /^\uFEFF?<\?xml[^<>]*\?>\s*<AppearanceTemplate(?=[\s/>])([^<>]*)>/.exec(xml);
    return root?.[1].includes(' xmlns="' + APPEARANCE_TEMPLATE_NAMESPACE + '"') ? splitDcsXml(xml) : null;
}

function startsWithXml(bytes) {
    return bytes[0] === 60 || bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf && bytes[3] === 60;
}

function createAppearanceTemplateLayout(compiled, original) {
    try {
        const base = appearanceTemplateTokens(compiled), target = appearanceTemplateTokens(original);
        if (!base || !target) return null;
        const operations = indexDcsTokens(base)(target);
        return { base: digest(compiled), serializer: APPEARANCE_TEMPLATE_SERIALIZER,
            changes: deflateRawSync(JSON.stringify(operations)).toString('base64') };
    } catch { return null; }
}

function restoreAppearanceTemplateLayout(compiled, layout) {
    try {
        const base = appearanceTemplateTokens(compiled);
        if (!base) return null;
        const operations = JSON.parse(inflateRawSync(Buffer.from(layout.changes, 'base64'), { maxOutputLength: 1 << 30 }));
        if (!Array.isArray(operations)) return null;
        const output = Buffer.from(expandDcsTokens(base)(operations));
        return appearanceTemplateTokens(output) ? output : null;
    } catch { return null; }
}

const SERVER_STATE_XML = '\uFEFF<?xml version="1.0" encoding="UTF-8"?>\r\n<UniversalListServerOnlyState';
const SERVER_STATE_PREFIX = Buffer.from([0x41, 0xc1, 0x9a, 2, 0xef, 0xbb]);
const SERVER_STATE_WRAP = '\r\r\n';

const SERVER_STATE_LINE_ENDS = ['\n', '\r\n', SERVER_STATE_WRAP];

function serverStateWrap(bytes, breaks) {
    let from = 0, result = '';
    for (const entry of breaks) {
        if (!Array.isArray(entry) || entry.length !== 2) throw new Error('Invalid server state line ending');
        const [offset, kind] = entry;
        if (!Number.isInteger(offset) || offset < from || offset === 0 || offset > bytes.length ||
            !Number.isInteger(kind) || kind < 0 || kind >= SERVER_STATE_LINE_ENDS.length) {
            throw new Error('Invalid server state line ending');
        }
        result += bytes.slice(from, offset) + SERVER_STATE_LINE_ENDS[kind];
        from = offset;
    }
    return result + bytes.slice(from);
}

function serverStateLineEnds(value, canonical) {
    const breaks = [];
    let previous = 0, offset = 0;
    for (const match of value.matchAll(/\r\r\n|\r\n|\n/g)) {
        offset += match.index - previous;
        breaks.push([offset, SERVER_STATE_LINE_ENDS.indexOf(match[0])]);
        previous = match.index + match[0].length;
    }
    if (!breaks.length) return null;
    try {
        return serverStateWrap(canonical, breaks) === value ? breaks : null;
    } catch { return null; }
}

function serverStateBase64(xml, wrapped, trailing = false) {
    const value = Buffer.from(encodeServerState(xml)).toString('base64');
    if (Array.isArray(wrapped)) return serverStateWrap(value, wrapped);
    return wrapped ? value.match(/.{1,64}/g).join(SERVER_STATE_WRAP) + (trailing ? SERVER_STATE_WRAP : '') : value;
}

function serverState(node) {
    if (typeof node?.s !== 'string' || !node.s.startsWith('QcGa')) return null;
    const bytes = Buffer.from(node.s, 'base64'), end = bytes.length - 2;
    if (!bytes.subarray(0, SERVER_STATE_PREFIX.length).equals(SERVER_STATE_PREFIX)) return null;
    const chunks = [SERVER_STATE_PREFIX.subarray(4)];
    for (let i = SERVER_STATE_PREFIX.length; i < end;) {
        const mark = bytes[i++];
        if (mark !== 0x9a && mark !== 0x9b) return null;
        const size = mark === 0x9a ? 1 : 2;
        if (i + size > end) return null;
        const length = bytes.readUIntLE(i, size);
        i += size;
        if (!length || i + length > end) return null;
        chunks.push(bytes.subarray(i, i + length));
        i += length;
    }
    const xml = Buffer.concat(chunks).toString('utf8');
    let wrapped = node.s.includes(SERVER_STATE_WRAP);
    if (!xml.startsWith(SERVER_STATE_XML)) return null;
    const canonical = serverStateBase64(xml, wrapped), trailing = wrapped && canonical + SERVER_STATE_WRAP === node.s;
    if (canonical !== node.s && !trailing) {
        wrapped = serverStateLineEnds(node.s, serverStateBase64(xml, false));
        if (!wrapped) return null;
    }
    const tokens = splitDcsXml(xml);
    return tokens ? { tokens, wrapped, trailing, empty: xml === EMPTY_SERVER_STATE_XML } : null;
}

const EMPTY_SERVER_STATE_XML = SERVER_STATE_XML + ' xmlns="" xmlns:xs="http://www.w3.org/2001/XMLSchema" ' +
    'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"/>';
const EMPTY_SERVER_STATES = [false, true].map(wrapped => serverStateBase64(EMPTY_SERVER_STATE_XML, wrapped));
const DYNAMIC_LIST_TYPE = '65abad24-838b-4987-8b35-ed9e2bd4d9c8';
const LIST_FIELD_KEY = /^(?:FieldsMapItem(?:SecondaryName|Name|Id)|FiledsMapItem(?:SecondaryName|Name|Id)|ReqMapFieldId)\d{1,10}$/;
const LIST_FIELD_NAME = /^(?=.{1,150}$)(?:\[[\p{L}_][\p{L}\p{N}_]*~[\p{L}_][\p{L}\p{N}_]*\]|[\p{L}_][\p{L}\p{N}_]*)(?:\.[\p{L}_][\p{L}\p{N}_]*)*$/u;
const LEGACY_LIST_DEFAULTS = legacyDynamicListDefaults();
const LEGACY_LIST_DEFAULT_KEYS = new Map(Object.entries(LEGACY_LIST_DEFAULTS).map(([name, value]) => [JSON.stringify(value), name]));
const CAPTION_BUTTON_NAME = /^(?:Left|Right)CaptionButtons(?:ExtendedTooltip)?$/;

function captionButtonLabels(tree) {
    const names = new Set(), body = tree[1];
    if (!['2', '3', '4'].includes(tree[0]) || !Array.isArray(body) || !/^\d+$/.test(body[0])) return names;
    for (let i = 1; i < body.length; i++) {
        const group = body[i], tooltip = group?.[24], label = group?.[6];
        if (body[i - 1] !== '1' || !Array.isArray(group) || group[0] !== '19' || group.length !== 25 || group[5] !== '7' ||
            !/^(?:Left|Right)CaptionButtons$/.test(label?.s || '') || !Array.isArray(tooltip) || tooltip[0] !== '8' || tooltip.length !== 25 ||
            tooltip[6]?.s !== label.s + 'ExtendedTooltip') continue;
        names.add(label);
        names.add(tooltip[6]);
    }
    return names;
}

/* The binary property table can carry field aliases and a recalculation flag
 * which the XML omits. Restore them only in that table. */
function listFieldMetadata(tree) {
    const values = new Set();
    (function visit(record) {
        if (!Array.isArray(record)) return;
        const pattern = record[5], properties = record[14];
        if (record[0] === '9' && pattern?.[0]?.s === 'Pattern' && pattern[1]?.[1] === DYNAMIC_LIST_TYPE &&
            Array.isArray(properties) && properties[0] === '0' && properties[1] === String((properties.length - 2) / 2)) {
            for (let i = 2; i < properties.length; i += 2) {
                const key = properties[i], value = properties[i + 1];
                const legacy = LEGACY_LIST_DEFAULTS[key?.s];
                if (legacy && JSON.stringify(value) === JSON.stringify(legacy)) {
                    values.add(key);
                    values.add(value);
                    continue;
                }
                if (legacy?.[2]?.b64 && Array.isArray(value) && value.length === 3 && value[0]?.s === '#' && value[1] === legacy[1] &&
                    dcsField(value[2])?.name === dcsField(legacy[2])?.name) {
                    values.add(key);
                    continue;
                }
                if (key?.s === 'FieldsForceAdjust' && Array.isArray(value) && value.length === 2 &&
                    value[0]?.s === 'B' && (value[1] === '0' || value[1] === '1')) {
                    values.add(key);
                    continue;
                }
                if (!LIST_FIELD_KEY.test(key?.s)) continue;
                if (key.s.includes('Name')) {
                    if (value?.[0]?.s !== 'S' || !LIST_FIELD_NAME.test(value[1]?.s ?? '')) continue;
                    values.add(value[1]);
                } else if (value?.[0]?.s !== 'N' || !/^-?\d+$/.test(value[1])) continue;
                values.add(key);
            }
        }
        record.forEach(visit);
    })(tree);
    return values;
}

function metadataTitle(name) {
    if (typeof name !== 'string' || !METADATA_NAME.test(name)) return null;
    const words = splitCamelCase(name);
    return words.charAt(0).toUpperCase() + words.slice(1);
}

function omitEmptyOutputParameters(node) {
    if (!node?.b64) return null;
    const xml = Buffer.from(node.b64, 'base64').toString('utf8');
    const root = /^(\uFEFF?<\?xml[^>]+>\r\n<Settings\b[^>]*)>\r\n/.exec(xml);
    const suffix = '\t<outputParameters/>\r\n</Settings>';
    if (!root || !xml.endsWith(suffix)) return null;
    const body = xml.slice(root[0].length, -suffix.length);
    const normalized = body ? root[0] + body + '</Settings>' : root[1] + '/>';
    return { b64: Buffer.from(normalized).toString('base64') };
}

function adoptedCacheSlot(tree, path) {
    if (path.length !== 2 || path[0] !== 1 || !Number.isInteger(path[1])) return false;
    const current = tree[1]?.[path[1]];
    return Array.isArray(current) && current.length === 1 && current[0] === '0' &&
        headPath(tree, null)?.at(-1)?.[5] === '1';
}

// The platform omits this synonym from XML even when it exists in the adopted descriptor.
function adoptedTemplateSynonym(tree) {
    const body = tree[1], name = body?.[2];
    if (tree[0] !== '1' || !Array.isArray(body) || body[0] !== '2' || body.length !== 3 ||
        !Array.isArray(name) || name[5] !== '1' || !/^\d+$/.test(name[6]) ||
        !headPath(tree, null)?.includes(name)) return null;
    const end = 7 + 2 * Number(name[6]);
    if (end > name.length) return null;
    for (let i = 7; i < end; i += 2) {
        if (name[i] === '8eb4fad1-1fa6-403e-970f-2c12dbb43e23' && name[i + 1] === '3') return name[3];
    }
    return null;
}

function localizedTemplateSynonym(value) {
    return Array.isArray(value) && /^[1-9]\d*$/.test(value[0]) && value.length === 1 + 2 * Number(value[0]) &&
        value.slice(1).every((cell, index) => cell && Object.keys(cell).length === 1 &&
            typeof cell.s === 'string' && (index % 2 !== 0 || LANGUAGE_CODE.test(cell.s)));
}

// Older decorators repeat a subset of the formatted title in their plain-title cell.
function formattedTitleCell(tree, path) {
    if (tree[0] !== '4' || path.length < 5 || path.at(-3) !== 7 || path.at(-1) !== 1) return null;
    const item = path.slice(0, -3).reduce((node, index) => Array.isArray(node) ? node[index] : undefined, tree);
    if (!Array.isArray(item) || item[0] !== '12' || item[1]?.[1] !== FORM_ITEM ||
        (item.length !== 34 && item.length !== 36)) return null;
    const title = item[item.length === 34 ? 22 : 23];
    if (!Array.isArray(title) || title[0] !== '1' || title[2] !== '1') return null;
    const index = path.at(-2), cached = item[7], formatted = title[1];
    if (index < 2 || ![cached, formatted].every(block => Array.isArray(block) && block[0] === '1' &&
        /^\d+$/.test(block[1]) && block.length === Number(block[1]) + 2 && index < block.length)) return null;
    const entry = cached[index], sourceEntry = formatted[index];
    if (!Array.isArray(entry) || entry.length !== 2 || !Array.isArray(sourceEntry) || sourceEntry.length !== 2) return null;
    const [language, value] = entry, [sourceLanguage, source] = sourceEntry;
    return LANGUAGE_CODE.test(language?.s) && language.s === sourceLanguage?.s &&
        typeof value?.s === 'string' && typeof source?.s === 'string' ? { value, source: source.s } : null;
}

function describeTitleControls(source, target) {
    const removed = [];
    let start = 0, position = 0;
    for (const [index, marker] of formattedControls(source).entries()) {
        const text = source.slice(start, marker.index);
        if (!target.startsWith(text, position)) return null;
        position += text.length;
        if (target.startsWith(marker[0], position)) position += marker[0].length;
        else removed.push(index);
        start = marker.index + marker[0].length;
    }
    return target.slice(position) === source.slice(start) ? removed : null;
}

function restoreTitleControls(source, removed) {
    if (!Array.isArray(removed)) return null;
    const markers = formattedControls(source);
    let result = '', start = 0, previous = -1;
    for (const index of removed) {
        const marker = markers[index];
        if (!Number.isInteger(index) || index <= previous || !marker) return null;
        result += source.slice(start, marker.index);
        start = marker.index + marker[0].length;
        previous = index;
    }
    return result + source.slice(start);
}

// An adopted descriptor can carry a standard-attribute property bag that its XML omits.
function standardAttributeCache(node) {
    const counted = (values, tag, fields) => Array.isArray(values) && values[0] === tag &&
        /^\d+$/.test(values[1]) && values.length === 2 + fields * Number(values[1]);
    const propertyId = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;
    const attributeValue = value => Array.isArray(value) ? value.every(attributeValue) :
        typeof value === 'string' && TOKEN.test(value) ||
        value && Object.keys(value).length === 1 && typeof value.s === 'string';
    if (!Array.isArray(node) || node.length !== 2 || node[0] !== '1' || !counted(node[1], '1', 3)) return false;
    const rows = node[1];
    for (let i = 2; i < rows.length; i += 3) {
        const [code, marker, properties] = rows.slice(i, i + 3);
        if (!Array.isArray(code) || !code.length || !code.every(v => /^-?\d+$/.test(v)) ||
            marker !== '510405d3-2a0c-4fea-960a-7fee59b32f9b' || !counted(properties, '14', 2)) return false;
        for (let j = 2; j < properties.length; j += 2) {
            if (!propertyId.test(properties[j]) || !attributeValue(properties[j + 1])) return false;
        }
    }
    return true;
}

// The adopted dimension table's cached hierarchy name is absent from the XML.
function dimensionHierarchySlot(tree, path) {
    const record = tree[1];
    return path.length === 2 && path[0] === 1 && path[1] === 26 &&
        record?.[0] === '0' && record.length === 33 && record[1]?.[1]?.[5] === '1' &&
        record[31]?.[0]?.[1]?.[1]?.[1]?.[2]?.s === 'MEMBER_UNIQUE_NAME' &&
        record[32]?.[0]?.[1]?.[1]?.[1]?.[2]?.s === 'PARENT_UNIQUE_NAME';
}

function literal(node) {
    return typeof node === 'string' ? TOKEN.test(node) :
        node && Object.keys(node).length === 1 && typeof node.s === 'string' && NAMES.has(node.s);
}

/* These report form properties are version stamps and a metadata identifier.
 * The native XML export leaves all five out. */
function reportFormMetadata(tree, path, value) {
    if (!Array.isArray(path) || typeof value !== 'string') return false;
    if (path.length === 4 && path[0] === 9) {
        tree = tree?.[9];
        if (tree?.[0] !== '4') return false;
        path = path.slice(1);
    }
    if (path.length !== 3 || path[0] !== 1 || path[2] !== 1) return false;
    const at = path[1], record = tree[1];
    if (!Array.isArray(record) || !/^\d+$/.test(record[18]) || !Number.isInteger(at) || at < 20 || at % 2 ||
        at > 18 + 2 * Number(record[18]) || record[at]?.[0]?.s !== 'S') return false;
    const code = record[at - 1];
    if (code === '12') return REPORT_OWNER.test(value);
    return Object.hasOwn(REPORT_STAMP_CODES, code) && (REPORT_STAMP.exec(value) || EXT_REPORT_STAMP.exec(value))?.[1] === REPORT_STAMP_CODES[code];
}

function reportFormMetadataSlot(tree, baseline, path, value) {
    return reportFormMetadata(tree, path, value) &&
        (tree[0] === '4' || reportFormMetadata(baseline, path, value));
}

function borrowedFormHeaders(tree) {
    if (tree?.[0] !== '4' || tree[8] !== '1' || tree[9]?.[0] !== '4') return null;
    const headers = [tree[1], tree[9][1]];
    return headers.every(header => Array.isArray(header) && /^(?:49|50|59)$/.test(header[0]) && header.length > 22) &&
        headers[0][0] === headers[1][0] ? headers : null;
}

function legacyFormProperties(tree) {
    const headers = borrowedFormHeaders(tree);
    if (!headers || headers[0][0] === '59') return undefined;
    const count = Number(headers[0][18]);
    if ((count !== 4 && count !== 21) ||
        headers.some(header => header[18] !== String(count) || header.length <= 21 + 2 * count)) return undefined;
    const properties = headers[0].slice(19, 19 + 2 * count);
    const defaults = FORM_SKELETONS['83c FormExt 50 ' + count]?.c;
    if (defaults?.length !== properties.length) return undefined;
    if (JSON.stringify(properties) !== JSON.stringify(headers[1].slice(19, 19 + 2 * count))) return undefined;
    for (let i = 0; i < properties.length; i += 2) {
        const code = properties[i], value = properties[i + 1], expected = defaults[i + 1];
        if (code !== defaults[i]) return undefined;
        if (JSON.stringify(value) === JSON.stringify(expected)) continue;
        if (count === 21 && (Object.hasOwn(REPORT_STAMP_CODES, code) || code === '12')) {
            if (!Array.isArray(value) || value.length !== 2 || !reportFormMetadata(tree, [1, 20 + i, 1], value[1]?.s)) return undefined;
        } else if (count === 21 && code === '21') {
            if (!Array.isArray(value) || value.length !== 3 || value[0]?.s !== expected[0].s ||
                value[1] !== expected[1] || (value[2] !== '0' && value[2] !== '1')) return undefined;
        } else return undefined;
    }
    return count;
}

// Add the omitted defaults before comparing the cells that follow them.
function expandLegacyFormProperties(tree, count) {
    const headers = borrowedFormHeaders(tree);
    if (!headers?.every(header => header[18] === '0')) return false;
    const defaults = FORM_SKELETONS['83c FormExt 50 ' + count]?.c;
    if (defaults?.length !== 2 * count) return false;
    for (const header of headers) header.splice(18, 1, String(count), ...defaults);
    return true;
}

/* The form keeps a resolved property path beside the field used in
 * conditional appearance. XML exposes only the field used in the rule. */
function formAppearanceField(tree, path) {
    if (!['3', '4'].includes(tree?.[0]) || !Array.isArray(path)) return null;
    if (path.length === 3 && path[0] === 9 && tree[8] === '1' && tree[9]?.[0] === '4') {
        tree = tree[9];
        path = path.slice(1);
    }
    if (path.length !== 2 || path[0] !== 3) return null;
    const attributes = tree[3], at = path[1];
    if (!Array.isArray(attributes) || attributes[0] !== '4' || !/^\d+$/.test(attributes[1])) return null;
    const groups = 2 + Number(attributes[1]);
    if (!/^\d+$/.test(attributes[groups])) return null;
    const countAt = groups + 1 + Number(attributes[groups]), start = countAt + 1;
    if (!/^\d+$/.test(attributes[countAt])) return null;
    const end = start + 4 * Number(attributes[countAt]);
    if (end !== attributes.length - 1 || !attributes[end]?.b64 || !Number.isInteger(at) ||
        at < start + 1 || at >= end || (at - start) % 4 !== 1 || !Array.isArray(attributes[at + 1])) return null;
    const field = attributes[at - 1]?.s;
    return typeof field === 'string' && field.includes('.') ? field : null;
}

function appearancePathName(field, value) {
    if (!field || typeof value !== 'string' || value.length > 150) return false;
    const [root, ...members] = value.split('.');
    return root === field.split('.')[0] && METADATA_NAME.test(root) && members.length > 0 &&
        members.every(member => METADATA_NAME.test(member));
}

function scalarPattern(pattern) {
    if (!Array.isArray(pattern)) return false;
    if (pattern[0]?.s === 'S') return pattern.length === 1 || pattern.length === 3 && /^\d+$/.test(pattern[1]) && /^[01]$/.test(pattern[2]);
    if (pattern[0]?.s === 'N') return pattern.length === 1 || pattern.length === 4 && /^\d+$/.test(pattern[1]) && /^\d+$/.test(pattern[2]) && /^[01]$/.test(pattern[3]);
    return pattern[0]?.s === 'B' && pattern.length === 1;
}

function detachedColumn(column, otherTypes = false) {
    if (!Array.isArray(column) || column.length !== 10 || column[0] !== '5' ||
        !/^[1-9]\d*$/.test(column[1]) || column[2] !== '0' || typeof column[3]?.s !== 'string' || !METADATA_NAME.test(column[3].s)) return false;
    const title = column[4], type = column[5];
    if (!Array.isArray(title) || title[0] !== '1' || !/^\d+$/.test(title[1]) || title.length !== Number(title[1]) + 2 ||
        !title.slice(2).every(item => Array.isArray(item) && item.length === 2 && LANGUAGE_CODE.test(item[0]?.s) &&
            typeof item[1]?.s === 'string')) return false;
    const pattern = type?.[1];
    return Array.isArray(type) && type.length === 2 && type[0]?.s === 'Pattern' && (scalarPattern(pattern) && (otherTypes || pattern[0].s === 'S') ||
        otherTypes && Array.isArray(pattern) && pattern.length === 2 && pattern[0]?.s === '#' && TYPE_ID.test(pattern[1])) &&
        JSON.stringify(column.slice(6)) === JSON.stringify(FORM_SKELETONS['83 Column 5'].c.slice(6));
}

function unboundColumnGroup(group) {
    if (!Array.isArray(group) || group[0] !== '0' || !/^\d+$/.test(group[2]) || group.length !== 3 + Number(group[2])) return false;
    const path = group[1];
    if (!Array.isArray(path) || !(path.length === 1 && path[0] === '0' || path.length === 2 && path[0] === '1' &&
        Array.isArray(path[1]) && path[1].length === 1 && /^[1-9]\d*$/.test(path[1][0]))) return false;
    const columns = group.slice(3);
    return columns.every(column => detachedColumn(column)) && new Set(columns.map(column => column[1])).size === columns.length;
}

const ADDED_COLUMN_PATH = '5bdad865-f2c5-434b-8041-ba4aad3b6687';

function shadowedColumnGroup(group) {
    if (!Array.isArray(group) || group[0] !== '0' || !/^\d+$/.test(group[2]) || group.length !== 3 + Number(group[2])) return false;
    const path = group[1];
    if (!Array.isArray(path) || Number(path[0]) !== path.length - 1 || path.length < 3 ||
        !Array.isArray(path[1]) || path[1].length !== 1 || !/^[1-9]\d*$/.test(path[1][0]) ||
        !path.slice(2).every(part => Array.isArray(part) &&
            (part.length === 1 && /^[1-9]\d*$/.test(part[0]) || part.length === 2 && /^\d+$/.test(part[0]) && TYPE_ID.test(part[1]))) ||
        path.at(-1)[1] !== ADDED_COLUMN_PATH || !/^[1-9]\d*$/.test(path.at(-1)[0])) return false;
    const columns = group.slice(3);
    return columns.every(column => detachedColumn(column, true)) && new Set(columns.map(column => column[1])).size === columns.length;
}

function shadowedColumnGroupSlot(tree, path, group) {
    if (tree?.[0] !== '4' || tree[8] !== '0' || path.length !== 2 || path[0] !== 3 || !Number.isInteger(path[1])) return false;
    const attrs = tree[3];
    if (!Array.isArray(attrs) || attrs[0] !== '4' || !/^\d+$/.test(attrs[1])) return false;
    const start = 3 + Number(attrs[1]);
    if (!/^\d+$/.test(attrs[start - 1])) return false;
    const end = start + Number(attrs[start - 1]);
    if (!Number.isSafeInteger(end) || end > attrs.length || path[1] < start || path[1] >= end || attrs[path[1]] !== group) return false;
    const groupPath = group[1], parentPath = [String(groupPath.length - 2), ...groupPath.slice(1, -1)];
    const id = groupPath.at(-1)[0], parentKey = JSON.stringify(parentPath);
    return attrs.slice(start, end).some(parent => parent?.[0] === '0' && JSON.stringify(parent[1]) === parentKey &&
        parent.slice(3).some(column => column?.[1] === id && column[5]?.length === 2 && scalarPattern(column[5][1])));
}

function canDetachShadowedColumns(tree, group) {
    const index = Array.isArray(tree?.[3]) ? tree[3].indexOf(group) : -1;
    return index !== -1 && shadowedColumnGroup(group) && shadowedColumnGroupSlot(tree, [3, index], group);
}

// A borrowed form can keep additional columns before the table they refer to is available.
function unboundColumnGroupSlot(tree, path, group) {
    if (tree?.[0] !== '4' || tree[8] !== '1' || tree[9]?.[0] !== '4') return false;
    const base = tree[9];
    let layer = tree;
    if (path.length === 3 && path[0] === 9) { layer = base; path = path.slice(1); }
    if (path.length !== 2 || path[0] !== 3 || !Number.isInteger(path[1])) return false;
    const attrs = layer[3];
    if (!Array.isArray(attrs) || attrs[0] !== '4' || !/^\d+$/.test(attrs[1])) return false;
    const start = 3 + Number(attrs[1]);
    if (!/^\d+$/.test(attrs[start - 1])) return false;
    const end = start + Number(attrs[start - 1]);
    if (!Number.isSafeInteger(end) || end > attrs.length || path[1] < start || path[1] >= end || attrs[path[1]] !== group) return false;
    const id = group[1][1]?.[0];
    return id === undefined || [tree[3], base[3]].every(list => !Array.isArray(list) ||
        !list.slice(2, 2 + Number(list[1])).some(attr => attr?.[1]?.[0] === id));
}

function isForm85(tree) {
    return tree?.[0] === '4' && Array.isArray(tree[1]) && tree[1][0] === '59';
}

function formSettings85(tree) {
    return isForm85(tree) && Array.isArray(tree[3]) ? tree[3].at(-1) : null;
}

/* An additional root bar keeps its platform name or the name from the
 * corresponding bar of the embedded base form. */
function rootCommandBarNames(tree) {
    const names = new Set();
    if (!isForm85(tree)) return names;
    const bars = record => new Map(record.flatMap((bar, index) =>
        Array.isArray(bar) && record[index - 1] === '1' && bar[0] === '22' && bar[5] === '9' &&
        bar[1]?.[1] === FORM_ITEM && /^-[2-4]$/.test(bar[1][0]) && typeof bar[6]?.s === 'string' && METADATA_NAME.test(bar[6].s)
            ? [[bar[1][0], bar[6]]] : []));
    const ownBars = bars(tree[1]);
    const platformNames = { '-2': 'ФормаВерхняяКоманднаяПанель', '-3': 'ФормаНижняяКоманднаяПанель', '-4': 'ФормаFABCommandBar' };
    for (const [id, name] of ownBars) if (name.s === platformNames[id]) names.add(name);
    const base = tree[9];
    if (!isForm85(base)) return names;
    const baseBars = bars(base[1]);
    for (const [id, name] of ownBars) {
        const baseName = baseBars.get(id);
        if (baseName?.s === name.s) {
            names.add(name);
            names.add(baseName);
        }
    }
    return names;
}

function spreadsheetVersion(bytes) {
    const at = SPREADSHEET_SIGNATURE.length;
    if (bytes[at + 1] !== 0 || !SPREADSHEET_SIGNATURE.equals(bytes.subarray(0, at))) return null;
    const version = bytes[at];
    return version === SPREADSHEET_VERSION || LEGACY_SPREADSHEET_VERSIONS.includes(version) ? version : null;
}

function htmlPagePosition(tree, path) {
    if (!Array.isArray(tree) || tree[0] !== '5' || !/^[1-9][0-9]*$/.test(tree[1]) || path.length !== 1) return false;
    const end = 2 + 2 * Number(tree[1]), index = path[0];
    return Number.isSafeInteger(end) && end < tree.length && /^[0-9]+$/.test(tree[end]) &&
        tree.length === end + 1 + 3 * Number(tree[end]) &&
        Number.isInteger(index) && index >= 3 && index < end && index % 2 === 1 &&
        LANGUAGE_CODE.test(tree[index - 1]?.s || '') && typeof tree[index]?.b64 === 'string';
}

/* a binary data template: {1,{#base64:...}} */
function binaryDataRecord(tree) {
    return Array.isArray(tree) && tree.length === 2 && tree[0] === '1' && typeof tree[1]?.b64 === 'string';
}

function htmlPageLineEnds(page, options) {
    if (typeof page?.b64 !== 'string' || !Array.isArray(options) || options.length !== 2 ||
        !['lf', 'crlf'].includes(options[0]) || typeof options[1] !== 'boolean') return null;
    const text = textWithBom(Buffer.from(page.b64, 'base64')).replace(/\r\n/g, '\n') + (options[1] ? '\n' : '');
    const readable = options[0] === 'crlf' ? text.replace(/\n/g, '\r\n') : text;
    return { b64: Buffer.from(readable).toString('base64') };
}

function htmlPageResourceAliases(before, after) {
    const folders = [], aliases = [];
    htmlResourcePaths(textWithBom(Buffer.from(before.b64, 'base64')), folder => { folders.push(folder); });
    let index = 0;
    htmlResourcePaths(textWithBom(Buffer.from(after.b64, 'base64')), folder => {
        if (folders[index] === '_files' && folder !== '_files') aliases.push([index, folder]);
        index++;
    });
    return aliases.length && index === folders.length ? aliases : null;
}

function restoreHtmlPageResourceAliases(page, aliases) {
    if (!Array.isArray(aliases) || !aliases.length) return null;
    const byPosition = new Map();
    for (const alias of aliases) {
        if (!Array.isArray(alias) || alias.length !== 2) return null;
        const [index, folder] = alias;
        if (!Number.isSafeInteger(index) || index < 0 || byPosition.has(index) || typeof folder !== 'string' ||
            folder === '_files' || htmlResourcePaths(' src="' + folder + '/file"', value =>
                value === folder ? '_files' : null) !== ' src="_files/file"') return null;
        byPosition.set(index, folder);
    }
    let index = 0;
    const text = htmlResourcePaths(textWithBom(Buffer.from(page.b64, 'base64')), folder => {
        const position = index++;
        if (folder !== '_files' || !byPosition.has(position)) return null;
        const alias = byPosition.get(position);
        byPosition.delete(position);
        return alias;
    });
    return byPosition.size ? null : { b64: Buffer.from(text).toString('base64') };
}

const HTML_SPACES = /[ \t\r\n]+/g;
const MSHTML_SPACES = /(?:[ \t\r\n\u00a0]|&nbsp;)+/g;
const NORMALIZED_MSHTML = /^(\uFEFF?)<!DOCTYPE html PUBLIC "-\/\/W3C\/\/DTD HTML 4\.0 Transitional\/\/EN"><html((?: xmlns:o="urn:schemas-microsoft-com:office:office")?)><head><meta http-equiv="Content-Type" content="text\/html; charset=utf-8"><\/meta>(<link href="v8help:\/\/service_book\/service_style" type="text\/css" rel="stylesheet"><\/link>)?<meta content="MSHTML ([0-9.]+)" name="GENERATOR"><\/meta><\/head><body>([\s\S]*)<\/body><\/html>$/;

/* fullMarkup: true — every tag in upper case, a leading simple class unquoted; a variant of MSHTML_VARIANTS also
 * drops the end tag of a list item followed by another item, which MSHTML leaves implied (the last item of a list
 * keeps it), and/or unquotes every simple attribute value as MSHTML writes it (size=2, type=text/css) */
const MSHTML_VARIANTS = {
    'implied-end-tags': { implied: true },
    'unquoted': { unquoted: true },
    'unquoted-implied-end-tags': { implied: true, unquoted: true },
};
function legacyMshtmlPage(text, fullMarkup = false) {
    const parts = NORMALIZED_MSHTML.exec(text);
    if (!parts) return null;
    /* an Office page keeps its namespace on the root; the spaces MSHTML writes around its "=" are a space edit */
    const [, bom, namespace, stylesheet, version] = parts;
    let body = parts[5];
    const variant = typeof fullMarkup === 'string' ? MSHTML_VARIANTS[fullMarkup] : null;
    if (typeof fullMarkup === 'string' && !variant) return null;
    if (variant?.implied) {
        const implied = /<\/li>(?=\s*<li[\s>])/g;
        if (!implied.test(body)) return null;
        body = body.replace(implied, '');
    }
    const unquote = variant?.unquoted
        ? attributes => attributes.replace(/( [\w:-]+)="([\w./-]+)"/g, '$1=$2')
        : attributes => attributes.replace(/^ class="([A-Za-z0-9_-]+)"(?=[\s/]|$)/, ' class=$1');
    const restored = fullMarkup
        ? body.replace(/<(\/?)([a-z][a-z0-9]*)(?=[\s>])((?:[^<>"']|"[^"]*"|'[^']*')*)>/g,
            (_, closing, name, attributes) => '<' + closing + name.toUpperCase() + unquote(attributes) + '>')
        : body.replace(/<(\/?)(p|h1)(?=[\s>])/g, (_, closing, name) => '<' + closing + name.toUpperCase());
    return bom + '<HTML' + namespace + '><HEAD>\r\n<META http-equiv=Content-Type content="text/html; charset=utf-8">' +
        (stylesheet ? '<LINK href="v8help://service_book/service_style" type=text/css rel=stylesheet>' : '') + '\r\n' +
        '<META content="MSHTML ' + version + '" name=GENERATOR></HEAD>\r\n<BODY>' + restored + '</BODY></HTML>';
}

function htmlSelfClosingHead(text) {
    return text.replace(/<head>[\s\S]*?<\/head>/, head => head.replace(/<(meta|link)(\s[^<>]*)><\/\1>/g, '<$1$2/>'));
}

function htmlSelfClosingVoidElements(text) {
    return text.replace(/<(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)(?=[\s>])((?:[^<>"']|"[^"]*"|'[^']*')*)>(?:<\/\1>)?/g,
        (element, name, attributes) => attributes.trimEnd().endsWith('/') ? element : '<' + name + attributes + '/>');
}

function cfReferenceLists(tree, exchange) {
    const legacyExchange = exchange && tree?.[0] === '1';
    if (!Array.isArray(tree) || !legacyExchange && tree[0] !== '2') return null;
    let offset = 1;
    const lists = [];
    for (const width of exchange ? [2] : [1, 1, 2]) {
        const size = tree[offset++], count = Number(size);
        if (typeof size !== 'string' || !/^\d+$/.test(size) || count > (tree.length - offset) / width) return null;
        const at = offset, rows = new Map();
        for (let i = 0; i < count; i++, offset += width) {
            const row = tree.slice(offset, offset + width), [id, flag] = row;
            if (typeof id !== 'string' || !TYPE_ID.test(id) || rows.has(id) ||
                (width === 2 && (typeof flag !== 'string' || !(exchange ? /^[01]$/ : /^-?\d+$/).test(flag)))) return null;
            rows.set(id, row);
        }
        lists.push({ at, rows });
    }
    const tail = tree.slice(offset);
    if (exchange) {
        if (tail.length !== (legacyExchange ? 0 : 1) || !legacyExchange && tail[0] !== '0') return null;
    } else if (tail.length !== 6 || !TYPE_ID.test(tail[0]) || !/^[01]$/.test(tail[1]) || tail[4] !== '0' ||
        ![tail[2], tail[3], tail[5]].every(value => /^\d+$/.test(value))) return null;
    return lists;
}

function describeCfReferenceOrder(tree, exchange) {
    const lists = cfReferenceLists(tree, exchange);
    if (!lists) return;
    const order = lists.map(({ rows }) => {
        const positions = new Map([...rows.keys()].sort().map((id, index) => [id, index]));
        return [...rows.keys()].map(id => positions.get(id));
    });
    if (order.some(list => list.some((value, index) => value !== index))) return order;
}

function validCfReferenceOrder(order, exchange) {
    return Array.isArray(order) && order.length === (exchange ? 1 : 3) &&
        order.every(list => Array.isArray(list) && new Set(list).size === list.length &&
            list.every(value => Number.isSafeInteger(value) && value >= 0 && value < list.length)) &&
        order.some(list => list.some((value, index) => value !== index));
}

function restoreCfReferenceOrder(tree, order, exchange) {
    if (!validCfReferenceOrder(order, exchange)) return null;
    const lists = cfReferenceLists(tree, exchange);
    if (!lists || lists.some(({ rows }, index) => rows.size !== order[index].length)) return null;
    const restored = tree.slice();
    lists.forEach(({ at, rows }, index) => {
        const sorted = [...rows.keys()].sort();
        for (const position of order[index]) {
            for (const value of rows.get(sorted[position])) restored[at++] = value;
        }
    });
    return restored;
}

function htmlSpaceRuns(text, pattern) {
    const runs = new Map();
    let skipped = 0;
    for (const match of text.matchAll(pattern)) {
        runs.set(match.index - skipped, match[0]);
        skipped += match[0].length;
    }
    return runs;
}

// A normalized HTML page can omit indentation while retaining every non-whitespace character.
function htmlPageSpaceEdits(compiled, original, pattern = HTML_SPACES) {
    if (compiled.replace(pattern, '') !== original.replace(pattern, '')) return null;
    const oldRuns = htmlSpaceRuns(compiled, pattern), newRuns = htmlSpaceRuns(original, pattern);
    const offsets = Array.from(new Set([...oldRuns.keys(), ...newRuns.keys()])).sort((a, b) => a - b);
    let skipped = 0;
    const edits = [];
    for (const offset of offsets) {
        const a = oldRuns.get(offset) || '', b = newRuns.get(offset) || '';
        if (a !== b) edits.push([offset + skipped, a.length, b]);
        skipped += a.length;
    }
    return edits;
}

function restoreHtmlPageSpaces(text, edits, pattern = HTML_SPACES) {
    if (!Array.isArray(edits)) return null;
    let cursor = 0, previous = -1;
    const parts = [];
    for (const edit of edits) {
        if (!Array.isArray(edit) || edit.length !== 3) return null;
        const [offset, length, spaces] = edit;
        if (!Number.isSafeInteger(offset) || offset < cursor || offset <= previous ||
            !Number.isSafeInteger(length) || length < 0 || offset > text.length - length ||
            typeof spaces !== 'string' || spaces.replace(pattern, '') ||
            text.slice(offset, offset + length).replace(pattern, '')) return null;
        parts.push(text.slice(cursor, offset), spaces);
        previous = offset;
        cursor = offset + length;
    }
    parts.push(text.slice(cursor));
    return parts.join('');
}

function roleRecord(tree) {
    const rows = tree[1];
    return ['8', '9', '10'].includes(tree[0]) && tree.length === 7 && Array.isArray(rows) &&
        String(rows.length - 1) === rows[0];
}

function roleReference(header) {
    if (!Array.isArray(header) || header[0] !== '1') return;
    if (header.length === 4 && header[2] === '0') return header[1];
    if (header.length === 5 && header[2] === '1' || header.length === 6 && header[2] === '2') {
        return [header[1], ...header.slice(3, -1)];
    }
}

function validRoleReference(reference) {
    if (typeof reference === 'string') return TYPE_ID.test(reference);
    return Array.isArray(reference) && (reference.length === 2 || reference.length === 3) &&
        typeof reference[0] === 'string' && TYPE_ID.test(reference[0]) && reference.slice(1).every(field =>
            Array.isArray(field) && field.length === 2 && typeof field[0] === 'string' && /^-?\d+$/.test(field[0]) &&
            typeof field[1] === 'string' && TYPE_ID.test(field[1]));
}

function roleBody(body) {
    if (!Array.isArray(body) || !['0', '1'].includes(body[0])) return null;
    const conditional = body[0] === '1';
    const start = conditional ? 2 : 1;
    const end = conditional ? start + 2 * Number(body[1]) : body.length;
    if (conditional ? !/^\d+$/.test(body[1]) || end >= body.length ||
        String(body.length - end - 1) !== body[end] : body.length % 2 !== 1) return null;
    const cells = new Map();
    for (let i = start; i < end; i += 2) {
        const [id, value] = [body[i], body[i + 1]];
        if (typeof id !== 'string' || !TYPE_ID.test(id) || cells.has(id) || !['1', '-1', '2'].includes(value)) return null;
        cells.set(id, value);
    }
    const restrictions = conditional ? new Map() : null;
    if (restrictions) for (const row of body.slice(end + 1)) {
        if (!Array.isArray(row) || row.length !== 2 || typeof row[0] !== 'string' || !TYPE_ID.test(row[0]) ||
            !Array.isArray(row[1]) || restrictions.has(row[0])) return null;
        restrictions.set(row[0], row);
    }
    return { cells, restrictions };
}

function emptyGeneralRoleCondition(value) {
    return Array.isArray(value) && value.length === 3 && value[0] === '1' && value[1]?.s === '' && value[2] === '0';
}

function describeCfRoleLayout(tree, projectedRights, configurationId) {
    if (!roleRecord(tree) || tree[0] === '10' && tree[1].length <= 1) return undefined;
    const records = tree[1].slice(1);
    const rows = records.map(row => {
        const header = row?.[0], reference = roleReference(header);
        return reference === undefined ? null : [reference, header.at(-1)];
    });
    const layout = { rows };
    if (tree[0] !== '10') layout.version = tree[0];
    if (tree[4] === '0') layout.implicitAttributes = true;
    if (projectedRights) {
        const order = [], emptyRestrictions = [], emptyGeneralConditions = [];
        const plans = records.map((row, index) => {
            const visible = projectedRights[index], body = visible && roleBody(row?.[1]);
            order.push(body?.restrictions?.size > 1 ? [...body.restrictions.keys()] : null);
            const empty = body?.restrictions && [...body.restrictions.values()]
                .filter(row => row[1].length === 1 && row[1][0] === '0').map(row => row[0]);
            emptyRestrictions.push(empty?.length ? empty : null);
            const general = body?.restrictions && [...body.restrictions.values()].filter(([, conditions]) =>
                conditions.length > 2 && String(conditions.length - 1) === conditions[0] &&
                emptyGeneralRoleCondition(conditions[1]) && !conditions.slice(2).some(emptyGeneralRoleCondition)).map(row => row[0]);
            emptyGeneralConditions.push(general?.length ? general : null);
            if (!body) return null;
            const projected = new Set(visible);
            const plan = [...body.cells].map(([id, value]) => projected.has(id) ? id : [id, value]);
            // XML import can materialize implicit administration rights on the configuration itself.
            const legacyConfiguration = configurationId && tree[0] !== '10' && rows[index]?.[0] === configurationId;
            return legacyConfiguration || plan.length !== visible.length || plan.some((cell, i) => cell !== visible[i]) ? plan : null;
        });
        if (plans.some(Boolean)) layout.rights = plans;
        if (order.some(Boolean)) layout.restrictionOrder = order;
        if (emptyRestrictions.some(Boolean)) layout.emptyRestrictions = emptyRestrictions;
        if (emptyGeneralConditions.some(Boolean)) layout.emptyGeneralConditions = emptyGeneralConditions;
    }
    return validCfRoleLayout(layout) ? layout : undefined;
}

function validRoleCellPlan(plan) {
    if (plan === null) return true;
    if (!Array.isArray(plan)) return false;
    const ids = new Set();
    for (const cell of plan) {
        const id = Array.isArray(cell) ? cell[0] : cell;
        if (typeof id !== 'string' || !TYPE_ID.test(id) || ids.has(id) ||
            Array.isArray(cell) && (cell.length !== 2 || !['1', '-1', '2'].includes(cell[1]))) return false;
        ids.add(id);
    }
    return true;
}

function validCfRoleLayout(layout) {
    const rows = layout?.rows;
    const validRestrictionLists = lists => Array.isArray(lists) && lists.length === rows.length &&
        lists.every(list => list === null || Array.isArray(list) && list.length &&
            list.every(id => typeof id === 'string' && TYPE_ID.test(id)) && new Set(list).size === list.length) && lists.some(Boolean);
    return Array.isArray(rows) && (rows.length > 0 || layout.version !== undefined) &&
        (layout.version === undefined || layout.version === '8' || layout.version === '9') &&
        rows.every(row => Array.isArray(row) && row.length === 2 && validRoleReference(row[0]) && ['0', '1', '2', '3'].includes(row[1])) &&
        new Set(rows.map(row => JSON.stringify(row[0]))).size === rows.length &&
        (layout.rights === undefined || Array.isArray(layout.rights) && layout.rights.length === rows.length &&
            layout.rights.every(validRoleCellPlan) && layout.rights.some(Boolean)) &&
        (layout.restrictionOrder === undefined || validRestrictionLists(layout.restrictionOrder)) &&
        (layout.emptyRestrictions === undefined || validRestrictionLists(layout.emptyRestrictions)) &&
        (layout.emptyGeneralConditions === undefined || validRestrictionLists(layout.emptyGeneralConditions)) &&
        (layout.implicitAttributes === undefined || layout.implicitAttributes === true);
}

function restoreCfRoleLayout(tree, layout) {
    const compiled = roleRecord(tree) && tree[1].length === 1 ? { rows: [] } : describeCfRoleLayout(tree);
    if (!compiled || !validCfRoleLayout(layout) || compiled.rows.length > layout.rows.length ||
        layout.implicitAttributes && !['0', '1'].includes(tree[4])) return null;
    const byId = new Map(compiled.rows.map(([id], index) => [JSON.stringify(id), tree[1][index + 1]]));
    const reordered = [];
    for (const [index, [id, mask]] of layout.rows.entries()) {
        const plan = layout.rights?.[index];
        const order = layout.restrictionOrder?.[index];
        const empty = layout.emptyRestrictions?.[index];
        const general = layout.emptyGeneralConditions?.[index];
        const key = JSON.stringify(id);
        let row = byId.get(key);
        if (!row) {
            // XML omits an entire row when the only entries are default denials and empty restrictions.
            if (typeof id !== 'string' || mask !== '0' || !empty?.length || !plan?.length ||
                !plan.every(cell => Array.isArray(cell) && cell[1] === '-1')) return null;
            row = [['1', id, '0', mask], ['0']];
        }
        byId.delete(key);
        const next = [[...row[0].slice(0, -1), mask], ...row.slice(1)];
        if (plan || order || empty || general) {
            const body = roleBody(row[1]);
            if (!body) return null;
            const cells = body.cells, restrictions = body.restrictions || (empty && new Map());
            for (const id of empty || []) {
                const current = restrictions.get(id)?.[1];
                if (current && (current.length !== 1 || current[0] !== '0')) return null;
                restrictions.set(id, [id, ['0']]);
            }
            for (const id of general || []) {
                const current = restrictions?.get(id)?.[1];
                if (!current || current.length < 2 || String(current.length - 1) !== current[0]) return null;
                if (emptyGeneralRoleCondition(current[1])) continue;
                if (current.slice(2).some(emptyGeneralRoleCondition)) return null;
                restrictions.set(id, [id, [String(current.length), ['1', { s: '' }, '0'], ...current.slice(1)]]);
            }
            if (order && (restrictions?.size !== order.length || order.some(id => !restrictions.has(id)))) return null;
            const values = [];
            for (const cell of plan ?? cells.keys()) {
                const [id, fallback] = Array.isArray(cell) ? cell : [cell];
                const value = cells.get(id) ?? fallback;
                if (value === undefined) return null;
                values.push(id, value);
            }
            next[1] = restrictions ? ['1', String(values.length / 2), ...values, String(restrictions.size),
                ...(order ? order.map(id => restrictions.get(id)) : restrictions.values())] : ['0', ...values];
        }
        reordered.push(next);
    }
    if (byId.size) return null;
    const result = tree.slice();
    if (layout.version !== undefined) result[0] = layout.version;
    result[1] = [String(reordered.length), ...reordered];
    if (layout.implicitAttributes) result[4] = '0';
    return result;
}

function encode(tree, serializer, spreadsheet, base64Tails, base64InlineAfter) {
    let index = 0, inlineIndex = 0;
    const tails = base64Tails && new Set(base64Tails);
    const inline = base64InlineAfter && new Set(base64InlineAfter);
    const endLine = tails ? () => tails.has(index++) : serializer === 'form-full-lines';
    const inlineAfter = inline && (() => inline.has(inlineIndex++));
    const text = serializer === 'spreadsheet-compact' ? brace(tree, true)
        : serializer === 'record' ? brace(tree) : serializer === 'html-template' ? binaryTemplateRecord(tree, tails ? endLine : true)
        : serializer === 'role-rights-lf' ? brace(tree).replaceAll('\r\n', '\n')
            : serializeForm(tree, serializer !== 'form-unwrapped', endLine, inlineAfter);
    if (tails && base64Tails.at(-1) >= index || inline && base64InlineAfter.at(-1) >= inlineIndex) return null;
    const body = Buffer.from('\uFEFF' + text);
    if (!spreadsheet) return body;
    const version = spreadsheet === true ? SPREADSHEET_VERSION : spreadsheet;
    return Buffer.concat([SPREADSHEET_SIGNATURE, Buffer.from([version, 0]), body]);
}

function spreadsheetBase64Layout(tree, spans, text) {
    const tails = [], inlineAfter = [];
    let index = 0;
    function walk(nodes) {
        nodes.forEach((node, position) => {
            if (Array.isArray(node)) walk(node);
            else if (node?.b64 !== undefined) {
                const end = spans.get(nodes)[position][1];
                if (text.slice(end - 4, end) === '\r\r\n}') tails.push(index);
                if (text.slice(end, end + 2) !== '\r\n') inlineAfter.push(index);
                index++;
            }
        });
    }
    walk(tree);
    return { tails, inlineAfter };
}

function designReferencePair(node) {
    if (!Array.isArray(node) || node.length !== 3 || node[0]?.s !== '#' || node[1] !== DESIGN_REFERENCE) return null;
    const ref = node[2];
    return Array.isArray(ref) && ref.length === 3 && ref[0] === '0' &&
        typeof ref[1] === 'string' && TYPE_ID.test(ref[1]) &&
        typeof ref[2] === 'string' && TYPE_ID.test(ref[2]) ? ref.slice(1) : null;
}

/* A record snapshot can refer to any exact value already produced from the
 * export, and retain the UUIDs of design references displayed by name. */
/* options.detachedStrings: a string the export cannot carry (a stale column name or text the platform keeps in the
 * stored record but no longer shows in XML) is kept in the layout itself; such a layout is marked detached */
function createLayout(compiled, original, languageCodes, donor, typeNames, projectedDesignReferences, metadataNames, options) {
    if (original[0] === 0 && compiled[0] === 0) return createDcsLayout(compiled, original, typeNames);
    if (compiled[0] === 0 && startsWithXml(original)) return createDcsLayout(compiled, original, typeNames, true);
    if (startsWithXml(original) && startsWithXml(compiled)) return createAppearanceTemplateLayout(compiled, original);
    const rawVersion = spreadsheetVersion(original);
    const spreadsheet = rawVersion === SPREADSHEET_VERSION ? true : rawVersion;
    if (!!spreadsheet !== !!spreadsheetVersion(compiled)) return null;
    const offset = spreadsheet ? SPREADSHEET_HEADER_SIZE : 0;
    let baseline, target, targetText;
    const spans = spreadsheet ? new WeakMap() : undefined;
    try {
        baseline = parse(textOf(compiled.subarray(offset)));
        targetText = textOf(original.subarray(offset));
        target = parse(targetText, spans);
    } catch { return null; }
    if (!Array.isArray(baseline) || !Array.isArray(target)) return null;
    const binaryRecord = !spreadsheet && (htmlPagePosition(target, [3]) || binaryDataRecord(target));
    const fits = mode => (mode !== 'html-template' || binaryRecord) &&
        (mode !== 'role-rights-lf' || !spreadsheet && roleRecord(target)) &&
        (mode !== 'spreadsheet-compact' || spreadsheet) && encode(target, mode, spreadsheet).equals(original);
    /* a binary template is a template record: its own serializer goes first */
    let serializer = binaryDataRecord(target) && fits('html-template') ? 'html-template' : undefined;
    let base64Tails, base64InlineAfter;
    if (!serializer && binaryRecord && !fits('html-template')) {
        /* an HTML page or binary template whose final complete base64 line has no break of its own */
        const recordSpans = new WeakMap();
        let spanned;
        try { spanned = parse(targetText, recordSpans); } catch { return null; }
        const { tails } = spreadsheetBase64Layout(spanned, recordSpans, targetText);
        if (encode(target, 'html-template', spreadsheet, tails)?.equals(original)) {
            serializer = 'html-template';
            base64Tails = tails;
        }
    }
    if (!serializer) serializer = SERIALIZERS.find(fits);
    if (!serializer && spreadsheet) {
        const { tails, inlineAfter } = spreadsheetBase64Layout(target, spans, targetText);
        if (encode(target, 'form', spreadsheet, tails, inlineAfter)?.equals(original)) {
            serializer = 'form';
            base64Tails = tails;
            if (inlineAfter.length) base64InlineAfter = inlineAfter;
        }
    }
    if (!serializer) return null;

    const propertyCount = legacyFormProperties(target);
    const expandedProperties = propertyCount !== undefined && expandLegacyFormProperties(baseline, propertyCount);

    const refs = new Map(), settings = new Map(), strings = new Map(), titles = new Map(), nodeKeys = new WeakMap();
    const donorRefs = new Map(), dcsFields = new Map(), serverStates = [];
    let usesDonor = false, usesDetached = false;
    function key(node) {
        if (!node || typeof node !== 'object') return JSON.stringify(node);
        if (!nodeKeys.has(node)) nodeKeys.set(node, JSON.stringify(node));
        return nodeKeys.get(node);
    }
    function index(node, path) {
        const signature = key(node);
        if (!refs.has(signature)) refs.set(signature, path);
        if (Array.isArray(node)) node.forEach((child, i) => index(child, path.concat(i)));
        if (typeof node?.s === 'string' && !strings.has(node.s)) {
            strings.set(node.s, path);
            const title = metadataTitle(node.s);
            if (title && title !== node.s && !titles.has(title)) titles.set(title, path);
        }
        const normalized = omitEmptyOutputParameters(node);
        if (normalized) settings.set(key(normalized), path);
        const field = dcsField(node);
        if (field) {
            if (!dcsFields.has(field.name)) dcsFields.set(field.name, []);
            dcsFields.get(field.name).push({ path, tokens: field.tokens });
        }
        const state = serverState(node);
        if (state) serverStates.push({ path, index: indexDcsTokens(state.tokens, { nameAliases: true }) });
    }
    index(baseline, []);
    if (donor && !spreadsheet) {
        try {
            const donorTree = parse(textOf(donor.bytes));
            (function indexDonor(node, path) {
                if (Array.isArray(node)) node.forEach((child, i) => indexDonor(child, path.concat(i)));
                else if (typeof node?.s === 'string' || typeof node?.b64 === 'string') {
                    if (!donorRefs.has(key(node))) donorRefs.set(key(node), path);
                }
            })(donorTree, []);
        } catch { return null; }
    }

    let listFields, inheritedNames, captionNames;
    const templateSynonym = adoptedTemplateSynonym(target);
    function derive(node, from, path) {
        const signature = key(node);
        if (signature === key(from)) return ['ref', path];
        if (refs.has(signature)) return ['ref', refs.get(signature)];
        if (projectedDesignReferences?.size) {
            const pair = designReferencePair(node);
            if (pair && projectedDesignReferences.has(pair.join('.')) && designReferencePair(from)) {
                return ['design-reference-alias', path, pair];
            }
        }
        if (Array.isArray(node) && LEGACY_LIST_DEFAULT_KEYS.has(signature) && (listFields ??= listFieldMetadata(target)).has(node)) {
            return ['legacy-list-default', LEGACY_LIST_DEFAULT_KEYS.get(signature)];
        }
        if (serializer === 'html-template' && htmlPagePosition(target, path) && htmlPagePosition(baseline, path)) {
            const original = textWithBom(Buffer.from(node.b64, 'base64'));
            const compiled = textWithBom(Buffer.from(from.b64, 'base64'));
            const breakStyle = original.includes('\r\n') ? 'crlf' : 'lf';
            for (const appendLine of [false, true]) {
                const options = [breakStyle, appendLine];
                if (htmlPageLineEnds(from, options)?.b64 === node.b64) return ['html-page-line-ends', path, options];
            }
            const edits = htmlPageSpaceEdits(compiled, original);
            if (edits?.length && restoreHtmlPageSpaces(compiled, edits) === original) return ['html-page-spaces', path, edits];
            const aliases = htmlPageResourceAliases(from, node);
            if (aliases && restoreHtmlPageResourceAliases(from, aliases)?.b64 === node.b64) return ['html-page-resource-aliases', path, aliases];
            const legacy = legacyMshtmlPage(compiled);
            const legacyEdits = legacy === null ? null : htmlPageSpaceEdits(legacy, original, MSHTML_SPACES);
            if (legacyEdits && restoreHtmlPageSpaces(legacy, legacyEdits, MSHTML_SPACES) === original) return ['html-page-mshtml', path, legacyEdits];
            if (htmlSelfClosingHead(compiled) === original) return ['html-page-self-closing-head', path];
            const markup = legacyMshtmlPage(compiled, true);
            const markupEdits = markup === null ? null : htmlPageSpaceEdits(markup, original, MSHTML_SPACES);
            if (markupEdits && restoreHtmlPageSpaces(markup, markupEdits, MSHTML_SPACES) === original) {
                return ['html-page-mshtml-markup', path, markupEdits];
            }
            for (const variant of Object.keys(MSHTML_VARIANTS)) {
                const page = legacyMshtmlPage(compiled, variant);
                const edits = page === null ? null : htmlPageSpaceEdits(page, original, MSHTML_SPACES);
                if (edits && restoreHtmlPageSpaces(page, edits, MSHTML_SPACES) === original) return ['html-page-mshtml:' + variant, path, edits];
            }
            const voidElements = htmlSelfClosingVoidElements(compiled);
            const voidEdits = htmlPageSpaceEdits(voidElements, original, MSHTML_SPACES);
            if (voidElements !== compiled && voidEdits && restoreHtmlPageSpaces(voidElements, voidEdits, MSHTML_SPACES) === original) {
                return ['html-page-void-elements', path, voidEdits];
            }
        }
        if (settings.has(signature)) return ['settings', settings.get(signature)];
        if (Array.isArray(node) && path.at(-2) === 3 && unboundColumnGroup(node) && unboundColumnGroupSlot(target, path, node)) {
            return ['unbound-form-columns', path, node];
        }
        if (path.at(-2) === 3 && shadowedColumnGroup(node) && shadowedColumnGroupSlot(target, path, node)) {
            return ['shadowed-form-columns', path, node];
        }
        if (typeof node?.s === 'string' && typeof from?.s === 'string' && path.at(-3) === 7) {
            const original = formattedTitleCell(target, path), standard = formattedTitleCell(baseline, path);
            if (original?.value === node && standard?.value === from && original.source === standard.source &&
                from.s === plainFormatted(standard.source)) {
                const removed = describeTitleControls(standard.source, node.s);
                if (removed) return ['formatted-title-controls', path, removed];
            }
        }
        if (node === templateSynonym && localizedTemplateSynonym(node)) return ['adopted-template-synonym', node];
        if (path.length === 2 && standardAttributeCache(node) && adoptedCacheSlot(baseline, path)) {
            return ['standard-attribute-cache', path, node];
        }
        if (node?.b64 === EMPTY_FIELD_USE_RESTRICTIONS.b64) return ['empty-field-use-restrictions'];
        if (node?.b64 === EMPTY_PARAMETER_USE_RESTRICTIONS.b64) return ['empty-parameter-use-restrictions'];
        if (node?.b64 === EMPTY_DATA_PARAMETERS.b64) return ['empty-data-parameters'];
        if (node?.b64 === EMPTY_MIXED_FORM_SETTINGS && (node === formSettings85(target) || node === formSettings85(target[9]))) {
            return ['empty-mixed-form-settings'];
        }
        const field = dcsFields.size && dcsField(node);
        if (field) {
            const compact = field.name === 'Settings' && field.tokens.includes('Column3D') &&
                replaceLegacyChartOutput(field.tokens.join(''), false);
            const tokens = compact ? splitDcsXml(compact) : field.tokens;
            const kind = compact ? 'dcs-field-chart-defaults' : 'dcs-field';
            if (tokens) for (const source of dcsFields.get(field.name) || []) {
                try {
                    return [kind, source.path, indexDcsTokens(source.tokens, { nameAliases: true, metadataNames })(tokens)];
                } catch { /* Try the next DCS field. */ }
            }
        }
        if (Array.isArray(node)) {
            if (!Array.isArray(from)) return ['array', node.map((child, i) => derive(child, undefined, path.concat(i)))];
            if (node.length !== from.length) {
                let start = 0, end = node.length, oldEnd = from.length;
                while (start < end && start < oldEnd && key(node[start]) === key(from[start])) start++;
                while (end > start && oldEnd > start && key(node[end - 1]) === key(from[oldEnd - 1])) { end--; oldEnd--; }
                return ['splice', path, [start, oldEnd - start, node.slice(start, end).map((child, i) => {
                    const index = start + i;
                    return derive(child, index < oldEnd ? from[index] : undefined, path.concat(index));
                })]];
            }
            const edits = [];
            node.forEach((child, i) => {
                if (key(child) !== key(from[i])) edits.push([i, derive(child, from[i], path.concat(i))]);
            });
            return ['edit', path, edits];
        }
        if (literal(node)) return ['value', node];
        if (typeof node?.s === 'string' && dimensionHierarchySlot(baseline, path) && dimensionHierarchySlot(target, path)) {
            return ['dimension-hierarchy-name', node.s];
        }
        if (serializer === 'role-rights-lf' && PLATFORM_RIGHTS.has(node) && rolePermission(target, path)) {
            return ['platform-right', path, node];
        }
        if (typeof node?.s === 'string') {
            if (CAPTION_BUTTON_NAME.test(node.s) && (captionNames ??= captionButtonLabels(target)).has(node)) {
                return ['caption-button-label', node.s];
            }
            const emptyState = EMPTY_SERVER_STATES.indexOf(node.s);
            if (emptyState !== -1) return ['empty-server-state', emptyState];
            if (LIST_FIELD_NAME.test(node.s) && (listFields ??= listFieldMetadata(target)).has(node)) {
                return ['list-field-metadata', node.s];
            }
            const state = serverState(node);
            if (state?.empty && Array.isArray(state.wrapped)) return ['wrapped-empty-server-state', state.wrapped];
            if (state) for (const source of serverStates) {
                try {
                    const changes = [state.wrapped, source.index(state.tokens)];
                    if (state.trailing) changes.push(true);
                    return ['server-state', source.path, changes];
                } catch { /* Try the next dynamic list. */ }
            }
            for (const [kind, suffix] of Object.entries(tableSearchSuffixes)) {
                if (!node.s.endsWith(suffix) || node.s.length === suffix.length) continue;
                const base = node.s.slice(0, -suffix.length);
                if (strings.has(base)) return ['table-search-name', strings.get(base), kind];
            }
            for (const suffix of rowActionSuffixes) {
                if (!node.s.endsWith(suffix) || node.s.length === suffix.length) continue;
                const base = node.s.slice(0, -suffix.length);
                if (strings.has(base)) return ['row-action-name', strings.get(base), suffix];
            }
            for (const [text, source] of strings) {
                const start = text.indexOf(node.s);
                if (start !== -1) return ['slice-string', source, [start, start + node.s.length]];
            }
            const core = node.s.trim(), start = node.s.indexOf(core);
            const leading = node.s.slice(0, start), trailing = node.s.slice(start + core.length);
            if (core && EDGE_WHITESPACE.test(leading) && EDGE_WHITESPACE.test(trailing)) {
                for (const [text, source] of strings) {
                    if (text.trim() === core) return ['pad-string', source, [leading, trailing]];
                }
            }
            if (languageCodes?.has(node.s) && LANGUAGE_CODE.test(node.s)) return ['language-code', node.s];
            if (titles.has(node.s)) return ['metadata-title', titles.get(node.s)];
            if (reportFormMetadataSlot(target, baseline, path, node.s)) {
                return ['report-form-metadata', path, node.s];
            }
            const field = formAppearanceField(baseline, path);
            if (appearancePathName(field, node.s) && field === formAppearanceField(target, path)) {
                return ['appearance-field-path', path, node.s];
            }
        }
        if (donorRefs.has(signature)) {
            usesDonor = true;
            return ['parent-ref', donorRefs.get(signature)];
        }
        if (typeof node?.s === 'string' && (inheritedNames ??= rootCommandBarNames(target)).has(node)) {
            return ['inherited-command-bar-name', node.s];
        }
        if (options?.detachedStrings && typeof node?.s === 'string' && Object.keys(node).length === 1) {
            usesDetached = true;
            return ['detached-string', node.s];
        }
        throw new Error('Unrepresented record value');
    }
    try {
        const tree = derive(target, baseline, []);
        const layout = { base: digest(compiled), serializer, changes: deflateRawSync(JSON.stringify(tree)).toString('base64') };
        if (expandedProperties) layout.legacyFormProperties = propertyCount;
        if (spreadsheet) layout.spreadsheet = spreadsheet;
        if (base64Tails) layout.base64Tails = base64Tails;
        if (base64InlineAfter) layout.base64InlineAfter = base64InlineAfter;
        if (usesDonor) layout.parent = { stream: donor.stream, sha256: digest(donor.bytes) };
        if (usesDetached) layout.detached = true;
        return layout;
    } catch { return null; }
}

function validLayout(value) {
    const xml = [DCS_SERIALIZER, DCS_PLAIN_SERIALIZER, APPEARANCE_TEMPLATE_SERIALIZER].includes(value?.serializer);
    const indexList = indices => Array.isArray(indices) && indices.every((index, position) =>
        Number.isSafeInteger(index) && index >= 0 && (position === 0 || index > indices[position - 1]));
    const validBase64Indices = indices => indices === undefined || value.spreadsheet && value.serializer === 'form' && indexList(indices);
    const validBase64Tails = indices => validBase64Indices(indices) ||
        value.serializer === 'html-template' && value.spreadsheet === undefined && indexList(indices);
    return value && typeof value.base === 'string' && /^[a-f\d]{64}$/.test(value.base) &&
        (!['html-template', 'role-rights-lf'].includes(value.serializer) || value.spreadsheet === undefined && value.parent === undefined) &&
        (value.serializer !== 'spreadsheet-compact' || value.spreadsheet !== undefined) &&
        (SERIALIZERS.includes(value.serializer) || xml && value.spreadsheet === undefined && value.parent === undefined) && typeof value.changes === 'string' &&
        (value.spreadsheet === undefined || value.spreadsheet === true || LEGACY_SPREADSHEET_VERSIONS.includes(value.spreadsheet)) &&
        (value.legacyFormProperties === undefined || !value.spreadsheet && FORM_RECORD_SERIALIZERS.includes(value.serializer) &&
            (value.legacyFormProperties === 4 || value.legacyFormProperties === 21)) &&
        validBase64Tails(value.base64Tails) && validBase64Indices(value.base64InlineAfter) &&
        (value.detached === undefined || value.detached === true && FORM_RECORD_SERIALIZERS.includes(value.serializer) && !value.spreadsheet) &&
        (value.parent === undefined || value.spreadsheet === undefined &&
            value.parent && typeof value.parent.stream === 'string' && /^[a-f0-9-]{36}\.0$/i.test(value.parent.stream) &&
            typeof value.parent.sha256 === 'string' && /^[a-f\d]{64}$/.test(value.parent.sha256));
}

function restoreRecord(compiled, layout, parentBytes, typeNames, metadataNames) {
    if (!validLayout(layout) || digest(compiled) !== layout.base) return null;
    if (layout.serializer === DCS_SERIALIZER || layout.serializer === DCS_PLAIN_SERIALIZER) return restoreDcsLayout(compiled, layout, typeNames);
    if (layout.serializer === APPEARANCE_TEMPLATE_SERIALIZER) return restoreAppearanceTemplateLayout(compiled, layout);
    const offset = layout.spreadsheet ? SPREADSHEET_HEADER_SIZE : 0;
    if (offset && !spreadsheetVersion(compiled)) return null;
    let baseline, tree, parent;
    try {
        baseline = parse(textOf(compiled.subarray(offset)));
        if (layout.legacyFormProperties !== undefined && !expandLegacyFormProperties(baseline, layout.legacyFormProperties)) return null;
        tree = JSON.parse(inflateRawSync(Buffer.from(layout.changes, 'base64'), { maxOutputLength: 1 << 30 }).toString('utf8'));
        if (layout.parent) {
            if (!parentBytes || digest(parentBytes) !== layout.parent.sha256) return null;
            parent = parse(textOf(parentBytes));
        }
    } catch { return null; }
    function at(path, root = baseline) {
        if (!Array.isArray(path)) throw new Error('Invalid record path');
        return path.reduce((node, i) => {
            if (!Array.isArray(node) || !Number.isInteger(i) || i < 0 || i >= node.length) throw new Error('Invalid record path');
            return node[i];
        }, root);
    }
    const listFields = [], captionNames = [], inheritedNames = [], mixedSettings = [], appearanceFields = [], dimensionHierarchyNames = [], reportMetadata = [], formattedTitles = [], unboundColumns = [], shadowedColumns = [];
    let templateSynonym;
    function materialize(op) {
        if (!Array.isArray(op)) throw new Error('Invalid record operation');
        const [kind, data, changes] = op;
        if (kind === 'ref') return at(data);
        if (kind === 'design-reference-alias' && Array.isArray(data) && designReferencePair(at(data)) &&
            Array.isArray(changes) && changes.length === 2 &&
            changes.every(id => typeof id === 'string' && TYPE_ID.test(id))) {
            return [{ s: '#' }, DESIGN_REFERENCE, ['0', ...changes]];
        }
        if (kind === 'unbound-form-columns' && Array.isArray(data) && unboundColumnGroup(changes)) {
            unboundColumns.push({ path: data, group: changes });
            return changes;
        }
        if (kind === 'shadowed-form-columns' && Array.isArray(data) && shadowedColumnGroup(changes)) {
            shadowedColumns.push({ path: data, group: changes });
            return changes;
        }
        if (kind === 'formatted-title-controls' && Array.isArray(data)) {
            const title = formattedTitleCell(baseline, data);
            if (title && title.value.s === plainFormatted(title.source)) {
                const text = restoreTitleControls(title.source, changes);
                if (text !== null) {
                    const value = { s: text };
                    formattedTitles.push({ path: data, source: title.source, value });
                    return value;
                }
            }
        }
        if (kind === 'html-page-line-ends' && layout.serializer === 'html-template' && Array.isArray(data) && htmlPagePosition(baseline, data)) {
            const page = htmlPageLineEnds(at(data), changes);
            if (page) return page;
        }
        const mshtmlVariant = typeof kind === 'string' && kind.startsWith('html-page-mshtml:') && kind.slice('html-page-mshtml:'.length);
        if ((['html-page-spaces', 'html-page-mshtml', 'html-page-mshtml-markup', 'html-page-self-closing-head', 'html-page-void-elements'].includes(kind) ||
            mshtmlVariant && Object.hasOwn(MSHTML_VARIANTS, mshtmlVariant)) &&
            layout.serializer === 'html-template' && Array.isArray(data) && htmlPagePosition(baseline, data)) {
            const compiled = textWithBom(Buffer.from(at(data).b64, 'base64'));
            let page;
            if (kind === 'html-page-spaces' && changes?.length) page = restoreHtmlPageSpaces(compiled, changes);
            if (kind === 'html-page-mshtml' || kind === 'html-page-mshtml-markup' || mshtmlVariant) {
                const legacy = legacyMshtmlPage(compiled, mshtmlVariant || kind === 'html-page-mshtml-markup');
                if (legacy !== null) page = restoreHtmlPageSpaces(legacy, changes, MSHTML_SPACES);
            }
            if (kind === 'html-page-void-elements') {
                const closed = htmlSelfClosingVoidElements(compiled);
                if (closed !== compiled) page = restoreHtmlPageSpaces(closed, changes, MSHTML_SPACES);
            }
            if (kind === 'html-page-self-closing-head' && op.length === 2) {
                const closed = htmlSelfClosingHead(compiled);
                if (closed !== compiled) page = closed;
            }
            if (typeof page === 'string') return { b64: Buffer.from(page).toString('base64') };
        }
        if (kind === 'html-page-resource-aliases' && layout.serializer === 'html-template' && Array.isArray(data) && htmlPagePosition(baseline, data)) {
            const page = restoreHtmlPageResourceAliases(at(data), changes);
            if (page) return page;
        }
        if (kind === 'standard-attribute-cache' && Array.isArray(data) && adoptedCacheSlot(baseline, data) &&
            standardAttributeCache(changes)) return changes;
        if (kind === 'adopted-template-synonym' && !templateSynonym && localizedTemplateSynonym(data)) {
            templateSynonym = data;
            return data;
        }
        if (kind === 'dimension-hierarchy-name' && layout.serializer === 'record' && typeof data === 'string' &&
            dimensionHierarchySlot(baseline, [1, 26])) {
            const value = { s: data };
            dimensionHierarchyNames.push(value);
            return value;
        }
        if (kind === 'empty-server-state' && (data === 0 || data === 1)) return { s: EMPTY_SERVER_STATES[data] };
        if (kind === 'wrapped-empty-server-state' && Array.isArray(data)) return { s: serverStateBase64(EMPTY_SERVER_STATE_XML, data) };
        if (kind === 'list-field-metadata' && typeof data === 'string' && LIST_FIELD_NAME.test(data)) {
            const value = { s: data };
            listFields.push(value);
            return value;
        }
        if (kind === 'legacy-list-default' && typeof data === 'string' && Object.hasOwn(LEGACY_LIST_DEFAULTS, data)) {
            const value = structuredClone(LEGACY_LIST_DEFAULTS[data]);
            listFields.push(value);
            return value;
        }
        if (kind === 'caption-button-label' && typeof data === 'string' && CAPTION_BUTTON_NAME.test(data)) {
            const value = { s: data };
            captionNames.push(value);
            return value;
        }
        if (kind === 'server-state' && Array.isArray(changes) && Array.isArray(changes[1]) &&
            (changes.length === 2 && (typeof changes[0] === 'boolean' || Array.isArray(changes[0])) ||
                changes.length === 3 && changes[0] === true && changes[2] === true)) {
            const state = serverState(at(data));
            if (state) {
                const xml = expandDcsTokens(state.tokens, { nameAliases: true })(changes[1]);
                if (xml.startsWith(SERVER_STATE_XML)) return { s: serverStateBase64(xml, changes[0], changes[2]) };
            }
        }
        if (kind === 'parent-ref' && parent) {
            const value = at(data, parent);
            if (typeof value?.s === 'string' || typeof value?.b64 === 'string') return value;
        }
        if (kind === 'language-code' && typeof data === 'string' && LANGUAGE_CODE.test(data)) return { s: data };
        if (kind === 'report-form-metadata' && Array.isArray(data) && typeof changes === 'string') {
            const value = { s: changes };
            reportMetadata.push({ path: data, value });
            return value;
        }
        if (kind === 'appearance-field-path') {
            const field = formAppearanceField(baseline, data);
            if (appearancePathName(field, changes)) {
                const value = { s: changes };
                appearanceFields.push({ path: data, field, value });
                return value;
            }
        }
        if (kind === 'settings') {
            const result = omitEmptyOutputParameters(at(data));
            if (result) return result;
        }
        if ((kind === 'dcs-field' || kind === 'dcs-field-chart-defaults') && Array.isArray(changes)) {
            const source = dcsField(at(data));
            if (source) {
                const xml = expandDcsTokens(source.tokens, { nameAliases: true, metadataNames })(changes);
                if (DCS_FIELD_ROOT.exec(xml)?.[1] === source.name) {
                    const restored = kind === 'dcs-field' ? xml : replaceLegacyChartOutput(xml, true);
                    if (restored !== null) return { b64: Buffer.from(restored).toString('base64') };
                }
            }
        }
        if (kind === 'empty-field-use-restrictions' && op.length === 1) return EMPTY_FIELD_USE_RESTRICTIONS;
        if (kind === 'empty-parameter-use-restrictions' && op.length === 1) return EMPTY_PARAMETER_USE_RESTRICTIONS;
        if (kind === 'empty-data-parameters' && op.length === 1) return EMPTY_DATA_PARAMETERS;
        if (kind === 'table-search-name' && Object.hasOwn(tableSearchSuffixes, changes)) {
            const text = at(data)?.s;
            if (typeof text === 'string' && text) return { s: text + tableSearchSuffixes[changes] };
        }
        if (kind === 'row-action-name' && rowActionSuffixes.includes(changes)) {
            const name = at(data)?.s;
            if (typeof name === 'string' && name) return { s: name + changes };
        }
        if (kind === 'inherited-command-bar-name' && typeof data === 'string' && METADATA_NAME.test(data)) {
            const value = { s: data };
            inheritedNames.push(value);
            return value;
        }
        if (kind === 'empty-mixed-form-settings' && op.length === 1) {
            const value = { b64: EMPTY_MIXED_FORM_SETTINGS };
            mixedSettings.push(value);
            return value;
        }
        if (kind === 'metadata-title') {
            const title = metadataTitle(at(data)?.s);
            if (title) return { s: title };
        }
        if (kind === 'slice-string' && Array.isArray(changes)) {
            const text = at(data)?.s, [start, end] = changes;
            if (typeof text === 'string' && Number.isInteger(start) && Number.isInteger(end) &&
                start >= 0 && end >= start && end <= text.length) return { s: text.slice(start, end) };
        }
        if (kind === 'pad-string' && Array.isArray(changes)) {
            const text = at(data)?.s, [leading, trailing] = changes;
            if (typeof text === 'string' && typeof leading === 'string' && typeof trailing === 'string' &&
                EDGE_WHITESPACE.test(leading) && EDGE_WHITESPACE.test(trailing)) return { s: leading + text.trim() + trailing };
        }
        if (kind === 'value' && literal(data)) return data;
        if (kind === 'detached-string' && layout.detached === true && typeof data === 'string') return { s: data };
        if (kind === 'array' && Array.isArray(data)) return data.map(materialize);
        if (kind === 'edit' && Array.isArray(changes)) {
            const original = at(data);
            if (!Array.isArray(original)) throw new Error('Invalid record edit');
            const result = original.slice();
            for (const [i, child] of changes) {
                if (!Number.isInteger(i) || i < 0 || i >= result.length) throw new Error('Invalid record edit');
                result[i] = materialize(child);
            }
            return result;
        }
        if (kind === 'splice' && Array.isArray(changes)) {
            const original = at(data), [start, count, items] = changes;
            if (!Array.isArray(original) || !Number.isInteger(start) || !Number.isInteger(count) ||
                start < 0 || count < 0 || start + count > original.length || !Array.isArray(items)) {
                throw new Error('Invalid record splice');
            }
            return original.slice(0, start).concat(items.map(materialize), original.slice(start + count));
        }
        throw new Error('Invalid record operation');
    }
    try {
        const result = materialize(tree);
        if (listFields.length) {
            const valid = listFieldMetadata(result);
            if (!listFields.every(field => valid.has(field))) return null;
        }
        if (captionNames.length) {
            const valid = captionButtonLabels(result);
            if (!captionNames.every(name => valid.has(name))) return null;
        }
        if (inheritedNames.length) {
            const valid = rootCommandBarNames(result);
            if (!inheritedNames.every(name => valid.has(name))) return null;
        }
        if (mixedSettings.length && !mixedSettings.every(value => value === formSettings85(result) || value === formSettings85(result[9]))) {
            return null;
        }
        if (!appearanceFields.every(({ path, field, value }) =>
            formAppearanceField(result, path) === field && at(path, result) === value)) return null;
        if (!unboundColumns.every(({ path, group }) => unboundColumnGroupSlot(result, path, group))) return null;
        if (!shadowedColumns.every(({ path, group }) => shadowedColumnGroupSlot(result, path, group))) return null;
        if (!reportMetadata.every(({ path, value }) =>
            reportFormMetadataSlot(result, baseline, path, value.s) && at(path, result) === value)) return null;
        if (templateSynonym && adoptedTemplateSynonym(result) !== templateSynonym) return null;
        if (layout.legacyFormProperties !== undefined && legacyFormProperties(result) !== layout.legacyFormProperties) return null;
        if (!formattedTitles.every(({ path, source, value }) => {
            const cell = formattedTitleCell(result, path);
            return cell?.value === value && cell.source === source;
        })) return null;
        if (dimensionHierarchyNames.length && (!dimensionHierarchySlot(result, [1, 26]) ||
            !dimensionHierarchyNames.every(value => result[1][26] === value))) return null;
        return encode(result, layout.serializer, layout.spreadsheet, layout.base64Tails, layout.base64InlineAfter);
    } catch { return null; }
}

module.exports = { createLayout, restoreRecord, validLayout, describeCfRootLayout, validCfRootLayout, restoreCfRootLayout,
    describeCfRoleLayout, validCfRoleLayout, restoreCfRoleLayout, describeCfReferenceOrder, validCfReferenceOrder,
    restoreCfReferenceOrder, canDetachShadowedColumns };
