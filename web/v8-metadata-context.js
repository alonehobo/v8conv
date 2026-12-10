/* The metadata context of an external data processor, report or extension: the configuration (and its
 * extensions) its references name. A binary keeps a reference to a configuration's type by the TypeId of
 * that object's generated type and, in copyinfo, the object's id, class and name; the XML export names it
 * (cfg:CatalogRef.Контрагенты). The index maps one to the other both ways.
 *
 * index: {
 *   types:   { typeId: 'CatalogRef.X' },          the generated types of the objects
 *   typeOf:  { typeId: objectId },                 the object a generated type belongs to
 *   objects: { objectId: { kind, name, cls } },    the objects of the configuration (cls: the class id)
 *   names:   { id: 'Catalog.X' | 'Catalog.X.Attribute.Y' },
 *   predefined: { id: 'Catalog.X.Item' },
 *   sources: [{ path, kind: 'xml' | 'cf' | 'cfe', name }]
 * }
 * An extension's adopted objects keep ids of their own in the extension (its CatalogRef.X is not the
 * configuration's): only the extension's own objects come into the index, the adopted ones come from the
 * configuration. */
(function (root) {
'use strict';

var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/* the folders of an export by kind (as Designer and ibcmd write them) */
var DIRS = {
    Language: 'Languages', Subsystem: 'Subsystems', StyleItem: 'StyleItems', Style: 'Styles', CommonPicture: 'CommonPictures',
    SessionParameter: 'SessionParameters', Role: 'Roles', CommonTemplate: 'CommonTemplates', FilterCriterion: 'FilterCriteria',
    CommonModule: 'CommonModules', CommonAttribute: 'CommonAttributes', ExchangePlan: 'ExchangePlans', XDTOPackage: 'XDTOPackages',
    WebService: 'WebServices', HTTPService: 'HTTPServices', WSReference: 'WSReferences', EventSubscription: 'EventSubscriptions',
    ScheduledJob: 'ScheduledJobs', SettingsStorage: 'SettingsStorages', FunctionalOption: 'FunctionalOptions',
    FunctionalOptionsParameter: 'FunctionalOptionsParameters', DefinedType: 'DefinedTypes', PaletteColor: 'PaletteColors',
    CommonCommand: 'CommonCommands', CommandGroup: 'CommandGroups', Constant: 'Constants', CommonForm: 'CommonForms', Catalog: 'Catalogs',
    Document: 'Documents', DocumentNumerator: 'DocumentNumerators', Sequence: 'Sequences', DocumentJournal: 'DocumentJournals', Enum: 'Enums',
    Report: 'Reports', DataProcessor: 'DataProcessors', InformationRegister: 'InformationRegisters', AccumulationRegister: 'AccumulationRegisters',
    ChartOfCharacteristicTypes: 'ChartsOfCharacteristicTypes', ChartOfAccounts: 'ChartsOfAccounts', AccountingRegister: 'AccountingRegisters',
    ChartOfCalculationTypes: 'ChartsOfCalculationTypes', CalculationRegister: 'CalculationRegisters', BusinessProcess: 'BusinessProcesses',
    Task: 'Tasks', ExternalDataSource: 'ExternalDataSources', IntegrationService: 'IntegrationServices', Bot: 'Bots',
    WebSocketClient: 'WebSocketClients', Queue: 'Queues'
};
/* the kinds by length, the longest first: a generated type's name begins with its object's kind */
var KINDS = Object.keys(DIRS).sort(function (a, b) { return b.length - a.length; });
/* a type set of a chart of characteristic types is named Characteristic.X */
var TYPE_PREFIX_KIND = { Characteristic: 'ChartOfCharacteristicTypes' };

var classIds = null;
/* kind → class id, from the rules of the configuration's records (web/v8-cf-rules.js) */
function classOf(kind) {
    if (!classIds) {
        classIds = Object.create(null);
        var R = root.V8CfRules || (typeof require === 'function' ? (function () { try { return require('./v8-cf-rules.js'); } catch (e) { return null; } })() : null);
        var classes = R && R.classes || {};
        Object.keys(classes).forEach(function (id) { if (!classIds[classes[id]]) classIds[classes[id]] = id; });
    }
    return classIds[kind] || null;
}

/* 'CatalogRef.X' → { kind: 'Catalog', name: 'X' }; null for a type of no object */
function ownerOfType(typeName) {
    var dot = typeName.indexOf('.');
    if (dot < 0) return null;
    var head = typeName.slice(0, dot), rest = typeName.slice(dot + 1), name = rest.split('.')[0];
    if (TYPE_PREFIX_KIND[head]) return { kind: TYPE_PREFIX_KIND[head], name: name };
    for (var i = 0; i < KINDS.length; i++) if (head.indexOf(KINDS[i]) === 0) return { kind: KINDS[i], name: name };
    return null;
}

function empty() { return { types: {}, typeOf: {}, objects: {}, names: {}, predefined: {}, refs: {}, sources: [] }; }

// ---------------------------------------------------------------- an XML export

/* An export is scanned, not parsed: the root element, its belonging, the generated types, the members with ids
 * and the predefined items are where Designer and ibcmd write them (a full parse of a large configuration
 * costs twenty times as much). */
var BOM = String.fromCharCode(0xFEFF);
function asText(v) {
    if (v == null) return null;
    var s = typeof v === 'string' ? v : new TextDecoder('utf-8').decode(v);
    return s.charAt(0) === BOM ? s.slice(1) : s;
}
function unescape(s) {
    return s.replace(/&(lt|gt|amp|quot|apos);/g, function (m, e) { return { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }[e]; });
}
/* the members that carry an id of their own (a <Form>Name</Form> reference in ChildObjects has none) */
var MEMBER_TAG = /<(\/?)(Attribute|TabularSection|EnumValue|Dimension|Resource|AccountingFlag|ExtDimensionAccountingFlag|AddressingAttribute|Command|Form|Template|Column|Recalculation|Operation|Parameter|URLTemplate|Method|Channel|IntegrationServiceChannel)((?:\s+[\w:]+="[^"]*")*)\s*(\/?)>/g;
var NAME_AFTER = /<Name>([^<]*)<\/Name>/g;
function scanObject(src, kind, name, index) {
    var head = new RegExp('<' + kind + '[ \\t\\r\\n]+uuid="([^"]+)"').exec(src);
    var id = head && head[1].toLowerCase();
    if (!id || !UUID.test(id)) return false;
    var firstChild = src.indexOf('<ChildObjects', head.index), props = firstChild < 0 ? src : src.slice(0, firstChild);
    /* an adopted object of an extension: its ids are the extension's, the configuration's come from the configuration */
    if (/<ObjectBelonging>Adopted<\/ObjectBelonging>/.test(props)) return false;
    var full = kind + '.' + name;
    index.objects[id] = { kind: kind, name: name, cls: classOf(kind) };
    index.names[id] = full;
    var gen = /<xr:GeneratedType\s+name="([^"]+)"[^>]*>\s*<xr:TypeId>([^<]+)<\/xr:TypeId>/g, g;
    while ((g = gen.exec(src))) {
        var tid = g[2].trim().toLowerCase();
        if (UUID.test(tid)) { index.types[tid] = unescape(g[1]); index.typeOf[tid] = id; }
    }
    if (firstChild < 0) return true;
    var stack = [], m;
    MEMBER_TAG.lastIndex = firstChild;
    while ((m = MEMBER_TAG.exec(src))) {
        if (m[1]) { stack.pop(); continue; }
        if (m[4]) continue;
        var uuid = /\buuid="([^"]+)"/.exec(m[3]), entry = null;
        if (uuid && UUID.test(uuid[1])) {
            NAME_AFTER.lastIndex = MEMBER_TAG.lastIndex;
            var n = NAME_AFTER.exec(src);
            var parent = null;
            for (var k = stack.length - 1; k >= 0; k--) if (stack[k]) { parent = stack[k]; break; }
            if (n) {
                entry = (parent || full) + '.' + m[2] + '.' + unescape(n[1]);
                index.names[uuid[1].toLowerCase()] = entry;
                /* a member of one reference type: the object a form's path goes on through (Объект.Товары.Номенклатура.Артикул) */
                if (m[2] !== 'TabularSection' && m[2] !== 'Form' && m[2] !== 'Command' && m[2] !== 'Template') {
                    var end = src.indexOf('</Properties>', MEMBER_TAG.lastIndex), props = end < 0 ? '' : src.slice(MEMBER_TAG.lastIndex, end);
                    var typeStart = props.indexOf('<Type>'), typeEnd = props.indexOf('</Type>', typeStart);
                    var types = typeStart < 0 || typeEnd < 0 ? [] : props.slice(typeStart, typeEnd).match(/<v8:Type>[^<]*<\/v8:Type>/g) || [];
                    var ref = types.length === 1 && /<v8:Type>cfg:([A-Za-z]+Ref\.[^<]+)<\/v8:Type>/.exec(types[0]);
                    var target = ref && ownerOfType(unescape(ref[1]));
                    if (target) index.refs[entry] = target.kind + '.' + target.name;
                }
            }
        }
        stack.push(entry);
    }
    return true;
}
function scanPredefined(src, full, index) {
    var item = /<Item\s+id="([^"]+)"[^>]*>\s*<Name>([^<]*)<\/Name>/g, m;
    while ((m = item.exec(src))) if (UUID.test(m[1])) index.predefined[m[1].toLowerCase()] = full + '.' + unescape(m[2]);
}

/* read(path) → the file's text (or bytes) or null; path relative to the export's root, with "/".
 * only: the objects wanted ('Catalog.X', …) — just their files are read (what a file refers to is known by name
 * in its export and by object in its copyinfo); without it every object of the configuration. */
function fromExport(read, label, only) {
    var index = empty(), dumpInfo;
    /* an object renamed since the file was saved: its copyinfo keeps the old name, the dump info knows it by its id */
    function nameById(kind, id) {
        if (dumpInfo === undefined) dumpInfo = asText(read('ConfigDumpInfo.xml'));
        if (!dumpInfo) return null;
        var m = new RegExp('<Metadata name="' + kind + '\\.([^".]+)" id="' + id + '"', 'i').exec(dumpInfo);
        return m ? unescape(m[1]) : null;
    }
    function scan(kind, name, id) {
        var dir = DIRS[kind];
        if (!dir || !name) return;
        var src = asText(read(dir + '/' + name + '.xml'));
        if (id) {
            var head = src && new RegExp('<' + kind + '[ \t\r\n]+uuid="([^"]+)"').exec(src);
            if (!head || head[1].toLowerCase() !== id) {
                var renamed = nameById(kind, id);
                if (!renamed || renamed === name) return;
                name = renamed;
                src = asText(read(dir + '/' + name + '.xml'));
            }
        }
        if (src == null || !scanObject(src, kind, name, index)) return;
        var pre = asText(read(dir + '/' + name + '/Ext/Predefined.xml'));
        if (pre != null) scanPredefined(pre, kind + '.' + name, index);
    }
    if (only) {
        index.sources.push({ path: label || '', kind: 'xml', name: '' });
        /* 'Kind.Name', or 'Kind.Name#id' when the object's id is known (copyinfo) */
        Array.from(only).forEach(function (key) {
            var hash = key.indexOf('#'), id = hash > 0 ? key.slice(hash + 1).toLowerCase() : '', k = hash > 0 ? key.slice(0, hash) : key, dot = k.indexOf('.');
            if (dot > 0) scan(k.slice(0, dot), k.slice(dot + 1), UUID.test(id) ? id : '');
        });
        /* the objects the members of the read ones refer to, three steps down: a form's path goes on through them */
        for (var depth = 0; depth < 3; depth++) {
            var next = Object.keys(index.refs).map(function (k) { return index.refs[k]; }).filter(function (o, i, all) {
                return all.indexOf(o) === i && !Object.keys(index.objects).some(function (id) { return index.names[id] === o; });
            });
            if (!next.length) break;
            next.forEach(function (o) { var dot = o.indexOf('.'); scan(o.slice(0, dot), o.slice(dot + 1), ''); });
        }
        /* the common attributes are members of every object a file may name by a path (Объект.Комментарий): a few files, all read */
        var cfgText = asText(read('Configuration.xml')), ca = /<CommonAttribute>([^<]+)<\/CommonAttribute>/g, c;
        while (cfgText && (c = ca.exec(cfgText))) if (!only.has('CommonAttribute.' + unescape(c[1].trim()))) scan('CommonAttribute', unescape(c[1].trim()), '');
        return index;
    }
    var cfg = asText(read('Configuration.xml'));
    if (cfg == null) throw new Error('Нет Configuration.xml в выгрузке ' + (label || ''));
    var at = cfg.indexOf('<ChildObjects'), props = at < 0 ? cfg : cfg.slice(0, at);
    var cfgName = (/<Name>([^<]*)<\/Name>/.exec(props) || [])[1] || '';
    var extension = /<ConfigurationExtensionPurpose>/.test(props) || /<ObjectBelonging>Adopted<\/ObjectBelonging>/.test(props);
    index.sources.push({ path: label || '', kind: 'xml', name: unescape(cfgName), extension: extension });
    if (at < 0) return index;
    var child = /<(\w+)>([^<]+)<\/\1>/g, m;
    child.lastIndex = at;
    while ((m = child.exec(cfg))) scan(m[1], unescape(m[2].trim()));
    return index;
}

/* the objects an export names by its types: 'cfg:CatalogRef.X', 'd5p1:DocumentObject.Y', 'Characteristic.Z' → Catalog.X, …
 * (a name of no object is harmless: its file is not there) */
function wantedOfTexts(texts) {
    var out = new Set(), re = /:([A-Z][A-Za-z]+)\.([^\s<>"'.,;:()\[\]{}]+)/g;
    texts.forEach(function (t) {
        if (typeof t !== 'string') return;
        var m;
        re.lastIndex = 0;
        while ((m = re.exec(t))) {
            var owner = ownerOfType(m[1] + '.' + m[2]);
            if (owner && owner.kind !== 'ExternalDataProcessor' && owner.kind !== 'ExternalReport') out.add(owner.kind + '.' + unescape(owner.name));
        }
        /* a form names a common picture, a style item and a palette colour of the configuration by name, not by a type:
         * CommonPicture.X (in <xr:Ref> or ref="…"), style:X and pal:X (a standard one is no file of the export: harmless) */
        NAMED_OBJECTS.lastIndex = 0;
        while ((m = NAMED_OBJECTS.exec(t))) if (DIRS[m[1]]) out.add(m[1] + '.' + unescape(m[2]));
        NAMED.forEach(function (n) {
            n.re.lastIndex = 0;
            while ((m = n.re.exec(t))) out.add(n.kind + '.' + unescape(m[1]));
        });
    });
    return out;
}
var NAMED = [
    { kind: 'CommonPicture', re: /\bCommonPicture\.([^\s<>"'.,;:()\[\]{}]+)/g },
    { kind: 'StyleItem', re: /\bstyle:([^\s<>"'.,;:()\[\]{}]+)/g },
    { kind: 'PaletteColor', re: /\bpal:([^\s<>"'.,;:()\[\]{}]+)/g },
    /* a role of an item's UserVisible: <xr:Value name="Role.X"> */
    { kind: 'Role', re: /\bname="Role\.([^\s<>"'.,;:()\[\]{}]+)"/g },
    /* a functional option of an attribute or a command: <FunctionalOptions><Item>FunctionalOption.X</Item> */
    { kind: 'FunctionalOption', re: /\bFunctionalOption\.([^\s<>"'.,;:()\[\]{}]+)/g }
];
/* a value of the configuration by name (xr:DesignTimeRef: Enum.X.EnumValue.Y) and a dynamic list's main table (Document.X) */
var NAMED_OBJECTS = /(?:xr:DesignTimeRef"\s*>|<MainTable>)([A-Z][A-Za-z]+)\.([^\s<>"'.,;:()\[\]{}]+)/g;

/* 'CommonPicture.X', 'Document.X.Attribute.Y', 'Enum.X.EnumValue.Y' → its id in the context; null when the context has none or two of that name */
function idOfName(index, full) {
    if (!index) return null;
    if (!index._ids) {
        var ids = Object.create(null), twice = Object.create(null);
        /* the objects and their members (Document.X.Attribute.Y, Enum.X.EnumValue.Y), then the predefined items (Catalog.X.Y) */
        [index.names, index.predefined].forEach(function (map) {
            Object.keys(map || {}).forEach(function (id) {
                var n = map[id];
                if (ids[n] && ids[n] !== id) twice[n] = true;
                ids[n] = id;
            });
        });
        Object.keys(twice).forEach(function (n) { delete ids[n]; });
        Object.defineProperty(index, '_ids', { value: ids, enumerable: false });
    }
    return index._ids[full] || null;
}
/* the objects of the configuration a binary refers to, from its copyinfo: {id,id,n,{class,"Name"}} → 'Kind.Name#id' */
function wantedOfCopyinfo(text) {
    var out = new Set(), re = /\{([0-9a-f-]{36}),\1,\d+,\s*\{([0-9a-f-]{36}),"((?:[^"]|"")*)"\}/g, m;
    var R = root.V8CfRules || (typeof require === 'function' ? (function () { try { return require('./v8-cf-rules.js'); } catch (e) { return null; } })() : null);
    var classes = R && R.classes || {};
    while ((m = re.exec(String(text || '')))) {
        var kind = classes[m[2]];
        if (kind && DIRS[kind]) out.add(kind + '.' + m[3].replace(/""/g, '"') + '#' + m[1]);
    }
    return out;
}

// ---------------------------------------------------------------- a binary (.cf/.cfe)

/* the parent index of web/v8-cf-export.js (onPrepared) → the context index */
function fromPrepared(prepared, label, kind) {
    var index = empty(), adopted = Object.create(null);
    index.sources.push({ path: label || '', kind: kind || 'cf', name: '' });
    (prepared.objects || []).forEach(function (o) {
        var key = o.kind + '.' + o.name;
        if (o.kind === 'Configuration') { index.sources[0].name = o.name; return; }
        if (o.belong === '1') { adopted[key] = true; return; }
        if (!UUID.test(o.id || '')) return;
        index.objects[o.id.toLowerCase()] = { kind: o.kind, name: o.name, cls: o.cls || classOf(o.kind) };
    });
    var byName = Object.create(null);
    Object.keys(index.objects).forEach(function (id) { var o = index.objects[id]; byName[o.kind + '.' + o.name] = id; });
    function ownerKey(path) { var p = path.split('.'); return p[0] + '.' + p[1]; }
    Object.keys(prepared.names || {}).forEach(function (id) {
        var n = prepared.names[id];
        if (!UUID.test(id) || typeof n !== 'string' || /^Configuration\./.test(n)) return;
        if (adopted[ownerKey(n)]) return;
        index.names[id.toLowerCase()] = n;
    });
    Object.keys(prepared.types || {}).forEach(function (id) {
        var n = prepared.types[id], owner = typeof n === 'string' && ownerOfType(n);
        if (!UUID.test(id) || !owner) return;
        var key = owner.kind + '.' + owner.name;
        if (adopted[key]) return;
        index.types[id.toLowerCase()] = n;
        if (byName[key]) index.typeOf[id.toLowerCase()] = byName[key];
    });
    Object.keys(prepared.predefined || {}).forEach(function (id) {
        var n = prepared.predefined[id];
        if (!UUID.test(id) || typeof n !== 'string' || adopted[ownerKey(n)]) return;
        index.predefined[id.toLowerCase()] = n;
    });
    return index;
}

// ---------------------------------------------------------------- several sources

/* the first source wins an id it shares with a later one */
function merge(list) {
    var out = empty();
    list.filter(Boolean).forEach(function (index) {
        ['types', 'typeOf', 'objects', 'names', 'predefined', 'refs'].forEach(function (k) {
            Object.keys(index[k] || {}).forEach(function (id) { if (!Object.hasOwn(out[k], id)) out[k][id] = index[k][id]; });
        });
        out.sources = out.sources.concat(index.sources || []);
    });
    return out;
}

/* 'cfg:CatalogRef.X' or 'CatalogRef.X' → its TypeId; null when the context has none or two */
function typeIdOf(index, name) {
    if (!index) return null;
    if (!index._typeIds) {
        var ids = Object.create(null), twice = Object.create(null);
        Object.keys(index.types).forEach(function (id) { var n = index.types[id]; if (ids[n] && ids[n] !== id) twice[n] = true; ids[n] = id; });
        Object.keys(twice).forEach(function (n) { delete ids[n]; });
        Object.defineProperty(index, '_typeIds', { value: ids, enumerable: false });
    }
    var bare = String(name).replace(/^cfg:/, '');
    return index._typeIds[bare] || null;
}
function typeNameOf(index, id) { return index && index.types[String(id).toLowerCase()] || null; }

/* the generated types of the context as the builder's own types are keyed: 'cfg:CatalogRef.X' → TypeId */
function typeMap(index) {
    var out = Object.create(null);
    if (!index) return out;
    Object.keys(index.types).forEach(function (id) { var n = 'cfg:' + index.types[id]; if (typeIdOf(index, n) === id) out[n] = id; });
    return out;
}

/* copyinfo of the context types a built file uses: the objects {id, [class, "Name"]} and the types {TypeId, objectId, 1} */
function copyEntries(index, usedIds) {
    var objects = [], types = [], seen = Object.create(null);
    usedIds.forEach(function (typeId) {
        var objectId = index.typeOf[typeId], o = objectId && index.objects[objectId];
        if (!o || !o.cls) return;
        types.push([typeId, objectId, '1']);
        if (!seen[objectId]) { seen[objectId] = true; objects.push([objectId, [o.cls, { s: o.name }]]); }
    });
    return { objects: objects, types: types };
}

/* the object a member of one reference type refers to: 'Document.X.TabularSection.T.Attribute.Y' → 'Catalog.Z' */
function refOf(index, member) { return index && index.refs && index.refs[member] || null; }

var api = { refOf: refOf, fromExport: fromExport, fromPrepared: fromPrepared, merge: merge, typeIdOf: typeIdOf, typeNameOf: typeNameOf, idOfName: idOfName,
    typeMap: typeMap, copyEntries: copyEntries, wantedOfTexts: wantedOfTexts, wantedOfCopyinfo: wantedOfCopyinfo, ownerOfType: ownerOfType, classOf: classOf, DIRS: DIRS };
root.V8MetadataContext = api;
if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
