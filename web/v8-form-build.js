/* A managed form's content from the Designer's Form.xml: the reverse of
 * web/v8-form-export.js. Each record starts from the bare record learned from
 * binaries (web/v8-form-skeletons.js); a property is put into its cell by the
 * same rules the export reads it with (web/v8-form-rules.js); children,
 * companions and the kind's extra list go back where the learned record says.
 * The result is checked by exporting it again: what does not come back the same
 * is a note (the build is then not trusted).
 *   buildForm(xml, { format, parseXml, info, module }) → { text, tree, notes } */
(function (root) {
'use strict';

var req = typeof require === 'function' ? require : null;
var FX = root.V8FormExport || (req ? req('./v8-form-export.js') : null);
var SK = root.V8FormSkeletons || (req ? req('./v8-form-skeletons.js') : {});
var RULES = (root.V8FormRules || (req ? req('./v8-form-rules.js') : { rules: {} })).rules;
var NAMES = root.V8FormNames || (req ? req('./v8-form-names.js') : { commands: {}, events: {} });
var X = root.V8Export || (req ? req('./v8-export.js') : null);

var ITEM = FX.ITEM, COMMAND = '409b9a53-7f7e-4178-86c1-33176c7c7a7a';
var NIL = '00000000-0000-0000-0000-000000000000';
var UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/* a line break: LF in the XML, CRLF in the stream (CRLF in the XML, CR CRLF) */
function S(v) { return { s: String(v).replace(/\n/g, '\r\n') }; }
function clone(x) { return JSON.parse(JSON.stringify(x)); }
function kid(el, tag) { if (!el) return null; for (var i = 0; i < el.kids.length; i++) if (el.kids[i].tag === tag) return el.kids[i]; return null; }
function kids(el, tag) { return el ? el.kids.filter(function (k) { return k.tag === tag; }) : []; }
function text(el, tag) { var k = tag ? kid(el, tag) : el; return k ? String(k.text || '').trim() : ''; }
function ser(v) { return Array.isArray(v) ? '{' + v.map(ser).join(',') + '}' : v && v.s !== undefined ? JSON.stringify(v.s) : String(v); }
/* a cell value as the rules write it ("0", "{1,0}") */
function cellOf(str) { return /^\{/.test(str) ? X.parse(str) : str; }
function setAt(c, path, v) {
    var a = c;
    for (var i = 0; i < path.length - 1; i++) { if (!Array.isArray(a[path[i]])) return false; a = a[path[i]]; }
    a[path[path.length - 1]] = v;
    return true;
}

/* a property of several cells the XML leaves out: the skeleton voted someone's value; the cells of the first value not written instead */
function getAt(c, path) { return path.reduce(function (a, i) { return Array.isArray(a) ? a[i] : undefined; }, c); }
function ensureParent(c, path, defaultValue) {
    var parentPath = path.slice(0, -1), parent = getAt(c, parentPath);
    return Array.isArray(parent) && parent[0] !== '0' || setAt(c, parentPath, cellOf(defaultValue));
}
function absentDefaults(c, tag, el) {
    var rules = rulesOf(tag);
    Object.keys(rules).forEach(function (name) {
        var r = rules[name];
        if (!r || !r.multi || !r.skip || !r.skip.length || r.v85 || kid(el, name) && !leftOut(tag, name, text(el, name))) return;
        /* a cell of a block the record does not have (a field's multiple values {0}): setting it would leave holes, a broken stream (ДО) */
        if (r.multi.some(function (p) { return getAt(c, p) === undefined; })) return;
        var key = r.multi.map(function (p) { return ser(getAt(c, p)); }).join('|');
        if (!r.values || r.values[key] === undefined || r.skip.indexOf(key) >= 0) return;
        var parts = r.skip[0].split('|');
        if (parts.indexOf('undefined') >= 0) return;
        r.multi.forEach(function (p, i) { setAt(c, p, cellOf(parts[i])); });
    });
}

/* the kind of an element by its tag: class uuid and kind cell */
var KIND = {};
Object.keys(FX.CLASSES).forEach(function (cls) {
    var k = FX.CLASSES[cls];
    if (typeof k === 'string') KIND[k] = { cls: cls, kind: null };
    else Object.keys(k).forEach(function (code) { KIND[k[code]] = { cls: cls, kind: code }; });
});
/* the record version of a class whose kind has no rules of its own: that of its siblings */
var CLASS_VERSION = { '77ffcc29-7f2d-4223-b22f-19666e7250ba': '37', 'cd5394d0-7dda-4b56-8927-93ccbe967a01': '22', '3d3cb80c-508b-41fa-8a18-680cdf5f1712': '12' };
/* companions are records without a class */
var COMPANION = { ContextMenu: 'ContextMenu', ExtendedTooltip: 'ExtendedTooltip', AutoCommandBar: 'AutoCommandBar',
    SearchStringAddition: 'Addition0', ViewStatusAddition: 'Addition1', SearchControlAddition: 'Addition2' };
var ADDITION_TAGS = ['SearchStringAddition', 'ViewStatusAddition', 'SearchControlAddition'];
var TABLE_SEARCH_SUFFIXES = Object.freeze({ string: 'СтрокаПоиска', control: 'УправлениеПоиском' });
var ROW_ACTION_PANEL_SUFFIX = 'ПанельДействийВыделенныхСтрок';
var ROW_ACTION_BAR_SUFFIX = 'ДействияСтроки';
var ROW_ACTION_MENU_SUFFIX = 'КонтекстноеМеню';
var ROW_ACTION_TOOLTIP_SUFFIX = 'РасширеннаяПодсказка';
var ROW_ACTION_SUFFIXES = Object.freeze([ROW_ACTION_PANEL_SUFFIX, ROW_ACTION_BAR_SUFFIX].concat(
    Object.values(TABLE_SEARCH_SUFFIXES).flatMap(function (suffix) {
        var name = ROW_ACTION_PANEL_SUFFIX + suffix;
        return [name, name + ROW_ACTION_MENU_SUFFIX, name + ROW_ACTION_TOOLTIP_SUFFIX];
    })));

/* the format being built: the parts outside the records (tree, attributes, commands) are learned per format */
var FMT = '83';
var SKELETON_LIKE = { DendrogramField: '13', GeographicalSchemaField: '16' };
/* a geographical schema's block 39 has one more cell before its border colour (ВитринаЭлементов: {2, 30, 8, 0, 0, 0, {0,1,0}, colour, 1, 0, 0, 1, 0}) */
var SKELETON_BLOCK = { '16': ['2', '50', '10', '1', '1', '0', ['0', '1', '0'], ['3', '4', ['0']], '1', '0', '0', '1', '0'] };
/* the learned bare record of a part at the version its rules describe */
function skeleton(key, notes) {
    var s = FMT === '85' && /^(Tree|Attribute|Column|Command|AutoCommandBar|ContextMenu|ExtendedTooltip|Page|ColumnGroup|CommandBar) /.test(key) ? SK['85 ' + key] || SK['83 ' + key] : SK['83 ' + key] || SK['85 ' + key];
    /* a kind no binary showed alone: a chart's record with its own kind (a dendrogram 13, a geographical schema 16: ВитринаЭлементов keeps them as a chart) */
    var likeKind = !s && SKELETON_LIKE[key.split(' ')[0]];
    if (likeKind) { s = SK['83 ChartField ' + key.split(' ')[1]] || SK['85 ChartField ' + key.split(' ')[1]]; if (s) { s = Object.assign({}, s, { c: clone(s.c).map(function (x, i) { return i === 5 ? likeKind : i === 39 && SKELETON_BLOCK[likeKind] ? clone(SKELETON_BLOCK[likeKind]) : x; }) }); } }
    if (!s) { notes.push('нет записи-образца для ' + key); return null; }
    var c = clone(s.c), tag = key.replace(/ .*$/, ''), rules = rulesOf(TAG_RULES[tag] || tag);
    /* the cells the rules know start at their base: the vote may have taken a set value */
    if (rules && (!rules._version || rules._version === key.split(' ')[1])) Object.keys(rules).forEach(function (n) {
        var r = rules[n];
        if (!r || !r.at || r.base === undefined || /never/.test(r.base) || r.ext || r.multi ||
            (r.rawVersion && r.rawVersion !== c[0])) return;
        /* a cell of a block the record does not have (a field's multiple values {0}) stays absent: holes break the stream (ДО) */
        if (r.at.length > 2 && getAt(c, r.at) === undefined) return;
        /* a rule of the XDTO oracle (8.5.4) fills its cell only where the block has it: an older block is shorter (a page's block 18) */
        if (r.inBlock && getAt(c, r.at) === undefined) return;
        setAt(c, r.at, cellOf(r.base));
    });
    return { c: c, flags: s.flags, items: s.items, events: s.events, eventAt: s.eventAt, eventIds: s.eventIds };
}
var TAG_RULES = { Addition0: 'SearchStringAddition', Addition1: 'ViewStatusAddition', Addition2: 'SearchControlAddition' };
function ruleVersion(tag) {
    var r = RULES[tag] || RULES[{ AutoCommandBar: 'CommandBar', ContextMenu: 'CommandBar' }[tag]];
    return r && r._version;
}

/* events: name → uuid (the platform's table first, then the extra one) */
var EVENT_ID = null;
/* the ids the records of a kind were seen with (the skeletons): one name has several ids, the kind picks */
var EVENT_IDS_OF = null;
function eventIdsOf(tag) {
    if (!EVENT_IDS_OF) {
        EVENT_IDS_OF = {};
        Object.keys(SK).forEach(function (k) { var t = k.split(' ')[1]; (SK[k].eventIds || []).forEach(function (u) { (EVENT_IDS_OF[t] = EVENT_IDS_OF[t] || {})[u] = 1; }); });
    }
    return EVENT_IDS_OF[tag] || {};
}
var EVENT_AT_OF = null;
function eventAtOf(tag) {
    if (!EVENT_AT_OF) {
        EVENT_AT_OF = {};
        Object.keys(SK).forEach(function (k) { var t = k.split(' ')[1], m = SK[k].eventAt || {}; Object.keys(m).forEach(function (u) { var o = EVENT_AT_OF[t] = EVENT_AT_OF[t] || {}; if (!o[u]) o[u] = m[u]; }); });
        /* A known event can also be in the default block of another version of this control. */
        Object.keys(SK).forEach(function (key) {
            var sk = SK[key], t = key.split(' ')[1];
            if (!sk.events || !sk.eventIds) return;
            var byId = EVENT_AT_OF[t] = EVENT_AT_OF[t] || {};
            sk.eventIds.forEach(function (u) { if (!byId[u]) byId[u] = sk.events; });
        });
        /* Creating is stored with the input field's choice and editing events. */
        EVENT_AT_OF.InputField = EVENT_AT_OF.InputField || {};
        EVENT_AT_OF.InputField['aeba313d-c467-44b3-b4a2-956340932c8f'] = [39, 36];
        EVENT_AT_OF.InputField['49ede602-af78-4a50-b821-ec81f6778f2d'] = [39, 36];
        EVENT_AT_OF.InputField['9d59f117-9183-4044-be98-829c9cd48754'] = [39, 36];
        EVENT_AT_OF.InputField['e6e68c5f-dc83-43c1-b6ca-438be00b77c1'] = [39, 36];
        EVENT_AT_OF.InputField['f75a0501-1b1e-4107-b3c8-d42cf3c76f78'] = [39, 36];
        EVENT_AT_OF.InputField['26b8cded-3de1-4118-90ea-08e3cde193ec'] = [39, 36];
        EVENT_AT_OF.CalendarField = EVENT_AT_OF.CalendarField || {};
        Object.values(KIND_EVENT_IDS.CalendarField).forEach(function (id) { EVENT_AT_OF.CalendarField[id] = [39, 14]; });
        EVENT_AT_OF.PictureField = EVENT_AT_OF.PictureField || {};
        EVENT_AT_OF.PictureField['0d644ff6-443b-4390-86fa-7f9105e42711'] = [39, 16];
        EVENT_AT_OF.PictureField['8ad48496-8d0b-4f6c-ae48-99d95227884b'] = [39, 16];
        /* A graphical schema field stores both handlers in its own event block. */
        EVENT_AT_OF.GraphicalSchemaField = EVENT_AT_OF.GraphicalSchemaField || {};
        EVENT_AT_OF.GraphicalSchemaField['3c3da18f-fc18-4f77-8c2d-96c25bec40a5'] = [39, 6];
        EVENT_AT_OF.GraphicalSchemaField['83c14f85-ab1f-4c77-bd3b-81970b72543b'] = [39, 6];
        EVENT_AT_OF.GanttChartField = EVENT_AT_OF.GanttChartField || {};
        // OnChange belongs to the outer field record. Chart handlers use the chart block.
        EVENT_AT_OF.GanttChartField[KIND_EVENT_IDS.GanttChartField.OnChange] = [40];
        ['Selection', 'OnIntervalEditEnd', 'OnActivateValue', 'BeforeExpand'].forEach(function (name) {
            EVENT_AT_OF.GanttChartField[KIND_EVENT_IDS.GanttChartField[name]] = [39, 5];
        });
        EVENT_AT_OF.SpreadSheetDocumentField = EVENT_AT_OF.SpreadSheetDocumentField || {};
        EVENT_AT_OF.SpreadSheetDocumentField['61455593-0982-4415-bc2e-2e8722a7abd0'] = [39, 18];
        EVENT_AT_OF.SpreadSheetDocumentField[KIND_EVENT_IDS.SpreadSheetDocumentField.URLProcessing] = [39, 18];
        /* OnChange of a spreadsheet field: a list of its own after the field's block (УТ 11, ibcmd import) */
        EVENT_AT_OF.SpreadSheetDocumentField['fe115cc8-9e33-4684-a166-bd5136fe7a9f'] = [40];
        EVENT_AT_OF.ChartField = EVENT_AT_OF.ChartField || {};
        EVENT_AT_OF.ChartField['515cd17b-dd4c-4181-bbbf-8676467acf49'] = [39, 5];
        EVENT_AT_OF.ChartField[KIND_EVENT_IDS.ChartField.DetailProcessing] = [39, 5];
        EVENT_AT_OF.ChartField[KIND_EVENT_IDS.ChartField.OnActivate] = [39, 5];
        EVENT_AT_OF.ChartField['b62a217b-7727-40c9-9651-3773fdcd8360'] = [39, 5];
        EVENT_AT_OF.HTMLDocumentField = EVENT_AT_OF.HTMLDocumentField || {};
        EVENT_AT_OF.HTMLDocumentField[KIND_EVENT_IDS.HTMLDocumentField.BeforePrint] = [39, 5];
        EVENT_AT_OF.HTMLDocumentField[KIND_EVENT_IDS.HTMLDocumentField.OnChange] = [40];
    }
    return EVENT_AT_OF[tag] || {};
}
var KIND_EVENT_IDS = {
    UsualGroup: { Click: 'a3da1388-983a-4d28-87f2-5096d7e3a4ef' },
    HTMLDocumentField: {
        BeforePrint: '7de586c4-b5b7-40f7-917f-8049b127e015',
        OnChange: 'fe115cc8-9e33-4684-a166-bd5136fe7a9f'
    },
    PlannerField: invert(T().PLANNER_EVENTS),
    CalendarField: {
        Selection: '2feb1ee9-b750-4352-bb4c-67ba1c608dc6', OnPeriodOutput: '1490ede6-6f33-4c6d-b971-53b2541331ea',
        OnActivateDate: '3793cac5-9f9a-4b7c-adda-386e5cccf794',
        DragCheck: '0d644ff6-443b-4390-86fa-7f9105e42711', Drag: '8ad48496-8d0b-4f6c-ae48-99d95227884b'
    },
    ChartField: {
        Selection: '515cd17b-dd4c-4181-bbbf-8676467acf49',
        DetailProcessing: '650da4af-3233-4ce0-a1ae-23f87a226eee',
        OnActivate: '97b47b15-7987-4fb4-915f-3ed53d69adfa'
    },
    SpreadSheetDocumentField: { URLProcessing: '06d41ccc-4e8a-46f8-aeff-b3303cf753d2' },
    GraphicalSchemaField: { Selection: '3c3da18f-fc18-4f77-8c2d-96c25bec40a5', OnActivate: '83c14f85-ab1f-4c77-bd3b-81970b72543b' },
    GanttChartField: { OnChange: 'fe115cc8-9e33-4684-a166-bd5136fe7a9f',
        Selection: '3aab5acd-9e00-4d33-8242-3cdb677bb0f3',
        OnIntervalEditEnd: 'fe4544e7-5b1a-441c-8ab9-198137e6d3c7',
        OnActivateValue: 'cb9edbbe-3f19-4173-b664-e2cfe2c4b7e7',
        BeforeExpand: 'ebd6ed3f-b3f2-4918-aad3-56bddfc7aa40' },
    Form: {
        ValueChoice: '0bf5cb1e-85d7-4344-8e8e-e8e131006339',
        BeforeLoadUserSettingsAtServer: '40925042-2517-455b-a600-d68282829334',
        OnUpdateUserSettingSetAtServer: 'd817bccf-504e-4133-a79a-dd16e3a4df73',
        OnLoadUserSettingsAtServer: '7b15b3db-1cd0-4e1d-a74b-2c972c9e2226',
        OnSaveUserSettingsAtServer: '961ee7c6-0327-422b-adcb-97a90c46753d'
    },
    Table: {
        BeforeLoadUserSettingsAtServer: 'c41e7b98-098c-433e-8ac3-56ec2a2c49e2',
        OnUpdateUserSettingSetAtServer: 'e91128e6-621d-4dc8-b12e-bd65aeb37e2d',
        OnLoadUserSettingsAtServer: '336b3ee5-d67f-4651-b098-e2c53f8317e2',
        OnSaveUserSettingsAtServer: 'a73dae96-734d-42e4-8ae7-b70249ecd233'
    }
};
function eventId(name, tag, ctx) {
    var events = KIND_EVENT_IDS[tag];
    if (events && Object.hasOwn(events, name)) return events[name];
    var mainType = ctx.mainType || ctx.opts && ctx.opts.parentMainType;
    if (tag === 'Form' && /^cfg:DocumentObject\./.test(mainType || '')) {
        if (name === 'BeforeWrite') return '8a5894c9-d2ff-4c1d-b433-89cc352bbfbc';
        if (name === 'BeforeWriteAtServer') return '8f42e083-be92-4102-b1f0-fa58452c1a63';
        if (name === 'NewWriteProcessing') return '3b644f4f-055f-4808-bdc6-a50ce895e4d9';
    }
    if (tag === 'SpreadSheetDocumentField' && name === 'Selection') return '22287505-97d8-4258-a318-209e2493f7eb';
    if (tag === 'SpreadSheetDocumentField' && name === 'DetailProcessing') return '2988b2a5-c887-4928-94ae-5d0c9c31e999';
    /* the field's own BeforeWrite, not the form's 9cc34712 (БСП ФормаОтчета: ОтчетТабличныйДокументПередЗаписью) */
    if (tag === 'SpreadSheetDocumentField' && name === 'BeforeWrite') return 'b7646583-04d3-4905-8f04-8985914bd1b7';
    if (tag === 'ExtendedTooltip' && name === 'URLProcessing') return 'd710ea07-5c96-4c43-ab6e-e138d3653780';
    /* a tooltip is a label decoration: its click is the label's (РасширениеКонфигурации: Начисления.ФормаВидаРасчета) */
    if (tag === 'ExtendedTooltip' && name === 'Click') return '11707a99-4eb9-4373-bc8c-84891483a034';
    var seen = Object.keys(eventIdsOf(tag)), extra = T().EXTRA_EVENTS || {};
    for (var i = 0; i < seen.length; i++) if ((NAMES.events || {})[seen[i]] === name || extra[seen[i]] === name) return seen[i];
    if (!EVENT_ID) {
        EVENT_ID = {};
        var extra = T().EXTRA_EVENTS || {};
        Object.keys(extra).forEach(function (u) { if (!EVENT_ID[extra[u]]) EVENT_ID[extra[u]] = u; });
        Object.keys(NAMES.events || {}).forEach(function (u) { EVENT_ID[NAMES.events[u]] = u; });
    }
    return EVENT_ID[name];
}
/* {n, (event, "handler")×n, 1, 0, (event, 0, 1)×n} */
function eventsBlock(el, ctx, owner, tag) {
    var list = kids(el, 'Event'), out = [String(list.length)], tail = [];
    if (list.some(function (e) { return e.attrs.callType; })) return borrowedEvents(list, ctx, owner, tag);
    list.forEach(function (e) {
        var name = e.attrs.name, u = /^[0-9a-f-]{36}$/.test(name) ? name : eventId(name, tag || owner, ctx);
        if (!u) { ctx.note(owner + ': событие ' + name); return; }
        if (e.attrs.callType) ctx.note(owner + ': событие ' + name + ' callType');
        out.push(u, S(e.text || ''));
        tail.push(u, '0', '1');
    });
    out[0] = String((out.length - 1) / 2);
    /* the platform keeps a form's own events by their ids (every form ibcmd 8.3.24 wrote: 13 of 13); an export written by hand may list them otherwise */
    if (owner === 'Form' && !tag) {
        var pairs = [];
        for (var i = 1; i < out.length; i += 2) pairs.push([out[i], out[i + 1]]);
        pairs.sort(function (x, y) { return x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0; });
        out = [String(pairs.length)].concat([].concat.apply([], pairs));
        tail = [];
        pairs.forEach(function (pr) { tail.push(pr[0], '0', '1'); });
    }
    return out.concat(['1', '0'], tail);
}
/* What the platform completes when it reads a form written by hand (ibcmd 8.3.25, 8.3.27 and 8.5.1, every item kind): a button
 * without its type is a usual one wherever it stands; an item gets the menus, tooltips and additions it has no element for,
 * named after the item and numbered on from the form's last id; an addition of a table serves that table. */
var COMPANION_SUFFIX = { ContextMenu: ROW_ACTION_MENU_SUFFIX, AutoCommandBar: 'КоманднаяПанель', ExtendedTooltip: ROW_ACTION_TOOLTIP_SUFFIX,
    SearchStringAddition: 'СтрокаПоиска', ViewStatusAddition: 'СостояниеПросмотра', SearchControlAddition: 'УправлениеПоиском' };
var ADDITION_SOURCE = { SearchStringAddition: 'SearchStringRepresentation', ViewStatusAddition: 'ViewStatusRepresentation', SearchControlAddition: 'SearchControl' };
var TOOLTIP_ONLY = { Button: 1, ButtonGroup: 1, ColumnGroup: 1, CommandBar: 1, Page: 1, Pages: 1, Popup: 1, UsualGroup: 1 };
function companionsOf(tag) {
    if (TOOLTIP_ONLY[tag]) return ['ExtendedTooltip'];
    if (tag === 'Table') return ['ContextMenu', 'AutoCommandBar', 'ExtendedTooltip'].concat(ADDITION_TAGS);
    if (tag === 'PDFDocumentField') return ['ContextMenu', 'ExtendedTooltip', 'ViewStatusAddition'];
    return /(?:Field|Decoration)$/.test(tag) || ADDITION_TAGS.indexOf(tag) >= 0 ? ['ContextMenu', 'ExtendedTooltip'] : [];
}
function completeItems(form, keepLostSources) {
    var last = 0;
    function element(tag, attrs, kids, value) { return { name: tag, tag: tag, attrs: attrs || {}, kids: kids || [], text: value || '' }; }
    function isItem(el) { return el.attrs.name !== undefined && /^-?\d+$/.test(el.attrs.id || ''); }
    function items(el, visit) {
        el.kids.forEach(function (k) {
            if (k.tag === 'Attributes' || k.tag === 'Commands' || k.tag === 'Parameters' || k.tag === 'CommandInterface' || k.tag === 'BaseForm') return;
            if (isItem(k)) visit(k);
            if (k.tag === 'ChildItems' || isItem(k)) items(k, visit);
        });
    }
    items(form, function (k) { last = Math.max(last, +k.attrs.id); });
    function complete(el) {
        var own = companionsOf(el.tag);
        el.kids.forEach(function (p) {
            var older = OLDER_VALUES[el.tag] && OLDER_VALUES[el.tag][p.tag], v = text(p);
            if (older && !p.kids.length && older[v]) p.text = older[v];
        });
        if (el.tag === 'Button' && !kid(el, 'Type')) el.kids.unshift(element('Type', {}, [], 'UsualButton'));
        own.forEach(function (t) {
            var companion = kid(el, t);
            if (!companion) {
                companion = element(t, { name: el.attrs.name + COMPANION_SUFFIX[t], id: String(++last) });
                var at = el.kids.findIndex(function (k) { return k.tag === 'ChildItems' || k.tag === 'Events'; });
                el.kids.splice(at < 0 ? el.kids.length : at, 0, companion);
            }
            /* a whole addition without a source is the platform's own export of one it has lost (Бух3: ОсновныеСредства.ФормаСписка);
             * its import gives the source back, a rebuild of the same binary keeps the loss */
            if (ADDITION_SOURCE[t] && !kid(companion, 'AdditionSource') && !(keepLostSources && companionsOf(t).every(function (c) { return kid(companion, c); }))) {
                companion.kids.unshift(element('AdditionSource', {}, [element('Item', {}, [], el.attrs.name), element('Type', {}, [], ADDITION_SOURCE[t])]));
            }
            complete(companion);
        });
        el.kids.forEach(function (k) {
            if (k.tag === 'ChildItems') k.kids.filter(isItem).forEach(complete);
            else if (isItem(k) && own.indexOf(k.tag) < 0) complete(k);
        });
    }
    form.kids.forEach(function (k) {
        if (k.tag === 'ChildItems') k.kids.filter(isItem).forEach(complete);
        else if (k.tag === 'AutoCommandBar' && isItem(k)) complete(k);
    });
}
/* an adopted form's events (the reverse of the export's borrowedEvents): {n, (event, "before or instead")×n, 1, 0,
 * (event, 0 | 2 instead, 1 | 2, "after", 1)×n} */
function borrowedEvents(list, ctx, owner, tag) {
    var order = [], by = {};
    list.forEach(function (e) {
        var name = e.attrs.name, u = /^[0-9a-f-]{36}$/.test(name) ? name : eventId(name, tag || owner, ctx);
        if (!u) { ctx.note(owner + ': событие ' + name); return; }
        if (!by[u]) { by[u] = { before: '', mode: '0', after: null }; order.push(u); }
        var ct = e.attrs.callType || 'Before', h = e.text || '';
        if (ct === 'After') by[u].after = h;
        else { by[u].before = h; if (ct === 'Override') by[u].mode = '2'; }
    });
    var out = [String(order.length)], tail = [];
    order.forEach(function (u) {
        out.push(u, S(by[u].before));
        tail.push(u, by[u].mode);
        if (by[u].after !== null) tail.push('2', S(by[u].after), '1'); else tail.push('1');
    });
    return out.concat(['1', '0'], tail);
}
/* <Title> and the like: {1, n, {"lang", "text"}…} */
/* the text of a formatted string without its markup: <b>, <i>, <color …>, <link …>, </> */
var FORMATTED_MARKUP = /<<|>>|<\/>|<(?:b|i|u|s|color|colorstyle|bgcolor|bgcolorstyle|font|fontsize|link|img|vpos|hpos)(?:\s[^<>]*)?>/gi;
function plainFormatted(s) {
    return String(s).replace(FORMATTED_MARKUP, function (token) {
        return token === '<<' || token === '>>' ? token[0] : '';
    });
}
function formattedControls(s) {
    return Array.from(s.matchAll(FORMATTED_MARKUP)).filter(function (match) { return match[0] !== '<<' && match[0] !== '>>'; });
}
function localBlock(el) {
    var items = el ? kids(el, 'item') : [];
    var out = ['1', String(items.length)];
    items.forEach(function (i) { out.push([S(text(i, 'lang')), S(kid(i, 'content') ? kid(i, 'content').text : '')]); });
    return out;
}

/* the export's own tables (web/v8-form-export.js api._.tables) */
function T() { return FX._ && FX._.tables || {}; }
/* the rules of a kind as the export merges them */
var MERGED = {};
function rulesOf(tag) {
    if (MERGED[tag]) return MERGED[tag];
    var t = T(), shared = (t.SHARED_RULES || { AutoCommandBar: 'CommandBar', ContextMenu: 'CommandBar' })[tag];
    var r = RULES[tag] || RULES[shared] || {};
    if (t.EXTRA_RULES && t.EXTRA_RULES[tag]) r = Object.assign({}, t.EXTRA_RULES[tag], r);
    if (t.OVERRIDE_RULES && t.OVERRIDE_RULES[tag] && r._version) r = Object.assign({}, r, t.OVERRIDE_RULES[tag]);
    return (MERGED[tag] = r);
}
function refuseProperty(tag, p, el, ctx) {
    if (ctx.opts.onQueryWarning && foreignProperty(tag, p)) ctx.opts.onQueryWarning(tag + ' ' + el.attrs.name + ': свойства ' + p.tag + ' у этого вида элемента нет, платформа его пропускает');
    else ctx.note(tag + '.' + p.tag + ' не переводится');
}
/* a property by its rule: the cell whose value the export writes as this text */
function applyRule(c, tag, name, el, ctx, onRaw85) {
    return setByRule(c, tag, name, el, ctx, onRaw85) || explicitDefault(tag, name, el);
}
/* Values the platform reads and exports under another name, or leaves out (null): the older names of an enumeration and the
 * defaults the property model gives otherwise (ibcmd 8.3.27 and 8.5.1, tools/v8-form-xdto-oracle.mjs). */
var OLDER_ALIGN = { TitlesLeftDataLeft: 'ItemsLeftTitlesLeft', TitlesLeftDataRight: 'ItemsRightTitlesLeft', TitlesRightDataLeft: 'ItemsLeftTitlesRight',
    TitlesRightDataRight: 'ItemsRightTitlesRight' };
var OLDER_VALUES = {
    '*': { EditMode: { Enter: null } },
    InputField: { QuickChoice: { auto: null }, AutoChoiceIncomplete: { auto: null }, ChoiceFoldersAndItems: { Auto: null }, MultipleValuePictureShape: { Square: 'Rect' } },
    SpreadSheetDocumentField: { ShowCellNames: { 'false': null }, ShowRowAndColumnNames: { 'false': null } },
    Button: { HorizontalStretch: { 'false': null }, VerticalStretch: { 'false': null } },
    UsualGroup: { ChildrenAlign: OLDER_ALIGN, Representation: { GroupBox: 'StrongSeparation', Margin: 'NormalSeparation', Line: 'WeakSeparation' } },
    Page: { ChildrenAlign: OLDER_ALIGN, ScrollOnCompress: { 'false': null } },
    Pages: { PagesRepresentation: { Auto: null } },
    ColumnGroup: { ShowTitle: { 'true': null } },
    Table: { AutoMaxRowsCount: { 'true': null } }
};
function leftOut(tag, name, value) {
    var older = OLDER_VALUES[tag] && OLDER_VALUES[tag][name] || OLDER_VALUES['*'][name];
    return !!older && Object.hasOwn(older, value) && older[value] === null;
}
/* A property the item's kind does not have (<Width> of a CheckBoxField): the platform reads the form and drops it. The
 * property model names every scalar property of the platform's schema (8.3.27, 8.5.1, 8.5.4). */
function foreignProperty(tag, el) {
    var props = T().PROPS, kind = props && props.kinds[tag];
    return !!kind && !el.kids.length && !Object.keys(el.attrs).length && !Object.hasOwn(kind.props, el.tag) && el.tag !== 'DataPath' && !rulesOf(tag)[el.tag];
}
/* The default written out (<Group>Vertical</Group> of a page): the platform reads it as the property left out and does
 * not export it (ibcmd 8.3.27, every property of every item kind: tools/v8-form-xdto-oracle.mjs). */
function explicitDefault(tag, name, el) {
    var props = T().PROPS, kind = props && props.kinds[tag], definition = kind && kind.props[name];
    var v = text(el);
    return !el.kids.length && (!!definition && definition.default !== undefined && String(definition.default) === v ||
        leftOut(tag, name, v));
}
function setByRule(c, tag, name, el, ctx, onRaw85) {
    if (ctx.opts.format === '85' && name === 'Group' && T().V85_UNSET[tag + '.Group'] && text(el) === 'AutoScreenTypeSensitive') return true;
    /* the form's settings storage: cell 8, the storage's id (a uuid as it stands when the file does not hold it) */
    if (tag === 'Form' && name === 'SettingsStorage') {
        var ssn = text(el), sid = UUID.test(ssn) ? ssn : ctx.opts.refId ? ctx.opts.refId(ssn) : null;
        if (!sid || !UUID.test(String(c[8] || ''))) return false;
        c[8] = sid;
        return true;
    }
    var r = rulesOf(tag)[name];
    /* a value of 8.5: 8.3 reads the form without it, and a record which holds it cannot be exported */
    if (ctx.opts.format !== '85' && tag === 'Table' && name === 'RowSelectionMode' && text(el) === 'Cell') return true;
    if (tag === 'UsualGroup' && name === 'Behavior' && text(el) === 'Auto') return setAt(c, r.at, r.base);
    /* a record of an older version keeps the property where the export reads it from that version (ChartField 37: Width, stretch; Designer's own build) */
    if (!r && ctx.opts.format !== '85' && T().VERSION_RULES) r = (T().VERSION_RULES[tag + ' ' + c[0]] || {})[name];
    if (!r) return false;
    if (r.always !== undefined) return true;
    if (r.ext) return false;
    /* a property of 8.5 only; one read from the 8.5 record itself waits until the record is moved there */
    if (r.v85 && ctx.opts.format !== '85') return false;
    if (r.v85 && r.raw && !onRaw85) { ctx.raw85.push([tag, name, el]); return true; }
    if (r.rawVersion && c[0] !== r.rawVersion) return false;
    /* a record older than the property's own cell keeps it in another one (8.5 MarkRequiredComplete before version 48: AutoMarkIncomplete) */
    if (r.older) {
        if (!(+c[0] < r.older.below)) { if (!r.multi) return false; }
        else { var ok = null; Object.keys(r.older.values).forEach(function (k) { if (r.older.values[k] === text(el)) ok = k; }); return ok !== null && setAt(c, r.older.at, cellOf(ok)); }
    }
    if (r.multi) {
        /* several cells, the values keyed by their joined values: a key with every cell known */
        var mk = null;
        Object.keys(r.values || {}).forEach(function (k) { if (mk === null && r.values[k] === text(el) && k.split('|').indexOf('undefined') < 0) mk = k; });
        if (mk === null) return false;
        var parts = mk.split('|');
        return r.multi.every(function (path, i) { return setAt(c, path, cellOf(parts[i])); });
    }
    var props = T().PROPS, definition = props && props.kinds[tag] && props.kinds[tag].props[name];
    var pk = definition ? definition.kind : '';
    var v = text(el), vals = r.values || {};
    if (ctx.opts.format === '85' || ctx.sourceSchemaMinor === 21 || ctx.sourceSchemaMinor === 22) {
        /* Newer XML names the same defaults and uses aliases for some legacy enum values. */
        var sp = T().V85_VALUES && T().V85_VALUES[name];
        if (sp) Object.keys(sp).forEach(function (k) { if (sp[k] === v) v = k; });
        var df = T().V85_DEFAULTS && T().V85_DEFAULTS[tag];
        if (df && df[name] === v && r.at && r.base !== undefined && !/never/.test(r.base)) return setAt(c, r.at, cellOf(r.base));
    }
    if (r.date) { var dm = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)$/.exec(v); return !!dm && setAt(c, r.at, dm.slice(1).join('')); }
    if (pk === 'localString' || Object.keys(vals).some(function (k) { return vals[k] === null; })) return setAt(c, r.at, localBlock(el));
    if (pk === 'number' && /^-?\d+(\.\d+)?$/.test(v)) return setAt(c, r.at, v);
    if (pk === 'string') return setAt(c, r.at, S(el.text || ''));
    var extra = T().EXTRA_VALUES && T().EXTRA_VALUES[tag] && T().EXTRA_VALUES[tag][name];
    if (extra) for (var ek in extra) if (extra[ek] === v) return setAt(c, r.at, cellOf(ek));
    /* the value written for the base cell */
    if (r.baseXml !== undefined && v === r.baseXml) return setAt(c, r.at, cellOf(r.base));
    /* Boolean rules often list only the nondefault bit. An explicit default
     * is still writable when the property model and the opposite bit agree. */
    if (pk === 'boolean' && definition.default === v && r.at && /^[01]$/.test(r.base) &&
        v === (r.base === '1' ? 'true' : 'false') && vals[r.base === '1' ? '0' : '1'] === (v === 'true' ? 'false' : 'true')) {
        return setAt(c, r.at, cellOf(r.base));
    }
    var cell = null;
    /* several codes for one text (8.5 ShowCommandBar: 2 and 3 share the cell with CommandBarLocation): the code already there stays */
    var now = ser(r.at.reduce(function (a, i) { return Array.isArray(a) ? a[i] : undefined; }, c));
    Object.keys(vals).forEach(function (k) { if (vals[k] === v && ser(cellOf(k)) === now) cell = k; });
    Object.keys(vals).forEach(function (k) { if (cell === null && vals[k] === v) cell = k; });
    if (cell !== null) {
        if (r.parentDefault && !ensureParent(c, r.at, r.parentDefault)) return false;
        return setAt(c, r.at, cellOf(cell));
    }
    /* a number: the rules saw a few values that are the cell itself */
    var keys = Object.keys(vals);
    if ((r.numeric || keys.length && keys.every(function (k) { return vals[k] === k; })) && /^-?\d+(\.\d+)?$/.test(v)) return setAt(c, r.at, v);
    return false;
}

/* ---------------------------------------------------------------- 8.5: the record at the version of the rules moved into the
 * 8.5 record by the export's map from that version (VERSIONS, the reverse of upgrade); what the map does not carry stays as the
 * learned 8.5 record has it. Then the 8.5 properties read from the 8.5 record itself. */
/* 8.3.27 too keeps a newer record where the XML has what only it holds: a table's ShowCommandBar or DisplayImportance (version 73; БСП: 328 tables) */
var NEWER_83 = { Table: function (el) { return !!kid(el, 'ShowCommandBar') || !!el.attrs.DisplayImportance; },
    /* an input field's picture (version 48; БСП: 5 fields) */
    InputField: function (el) { return !!kid(el, 'Picture') || !!el.attrs.DisplayImportance; },
    /* a button's VerticalStretch (version 34; Sbis: ДобавитьСотрудника) */
    Button: function (el) { return text(el, 'VerticalStretch') === 'true'; } };
function to85(key, tag, c, raws, ctx, el) {
    var pre = ctx.opts.format === '85' ? '85' : NEWER_83[tag] && NEWER_83[tag](el) ? '83' : null;
    if (!pre) return null;
    var V = T().VERSIONS || {}, nested = T().NESTED_KIND || {}, best = null, newer = new RegExp('^' + pre + ' (\\S+) (\\d+)$');
    Object.keys(SK).forEach(function (k) {
        var m = newer.exec(k);
        if (!m || m[1] !== (SKELETON_LIKE[tag] ? 'ChartField' : tag) || m[2] === c[0]) return;
        var v = V[key + ' ' + m[2] + ' ' + c[5]] || V[key + ' ' + m[2]];
        if (v && v.to === c[0] && (!best || +m[2] > +best.ver)) best = { ver: m[2], map: v.map, sk: SK[k] };
    });
    if (!best) {
        if (pre === '83') { ctx.note(tag + ': нет записи новой версии'); return null; }
        if (raws.length) raws.forEach(function (x) { if (!applyRule(c, x[0], x[1], x[2], ctx, true)) ctx.note(x[0] + '.' + x[1] + ' не переводится'); });
        post85(c, tag, el, ctx);
        return null;
    }
    var out = clone(best.sk.c), own = nested[key + ' ' + best.ver];
    if (SKELETON_LIKE[tag]) out[5] = SKELETON_LIKE[tag];
    /* the 8.5 cells the rules read from the 8.5 record start at their base: the vote may have taken a set value */
    var rr = pre === '85' ? rulesOf(tag) : {};
    Object.keys(rr).forEach(function (n) {
        var r = rr[n];
        if (!r || !r.v85 || !r.raw || r.base === undefined || /never/.test(r.base)) return;
        if (r.rawVersion && best.ver !== r.rawVersion) return;
        if (r.multi) { var bs = String(r.base).split('|'); r.multi.forEach(function (p, i) { if (bs[i] !== undefined) setAt(out, p, cellOf(bs[i])); }); }
        else if (r.at) setAt(out, r.at, cellOf(r.base));
    });
    (function put(dst, src, m, top) {
        m.forEach(function (x, j) {
            var val = src[j];
            if (x === -1 || x == null || val === undefined) return;
            if (typeof x === 'number') {
                /* an inner block of a newer version in the 8.5 record (a field's block 39: 36 → 38, five cells more at the end): ours over its head */
                var d = dst[x];
                var buttonCommand = top && tag === 'Button' && x === 8;
                if (top && tag === 'RadioButtonField' && x === 39 && Array.isArray(d) &&
                    Array.isArray(val) && val.length >= 12 && d[0] === '11' && val[0] === '8') {
                    // The three properties at the end belong to the new block.
                    for (var r = 1; r < 12; r++) d[r] = clone(val[r]);
                    return;
                }
                if (!buttonCommand && Array.isArray(d) && Array.isArray(val) && !FX.isRecord(d) && /^\d+$/.test(d[0]) && /^\d+$/.test(val[0]) && d[0] !== val[0] && d.length > val.length) {
                    var merged = clone(d);
                    for (var q = 1; q < val.length; q++) merged[q] = clone(val[q]);
                    dst[x] = merged;
                } else if (top && Array.isArray(d) && Array.isArray(val) && val[0] === c[0] && d[0] === best.ver) {
                    /* a block headed by the record's own version (the form's {50, 0} is {59, 0} in 8.5) */
                    dst[x] = clone(val); dst[x][0] = best.ver;
                } else dst[x] = clone(val);
                return;
            }
            if (Array.isArray(x)) {
                if (top && own && own[x[0]] !== undefined && own[x[0]] !== c[5]) { dst[x[0]] = clone(val); return; }
                if (Array.isArray(dst[x[0]]) && Array.isArray(val)) put(dst[x[0]], val, x[1], false); else dst[x[0]] = clone(val);
                return;
            }
            if (x.at !== undefined) dst[x.at] = clone(val);
        });
    })(out, c, best.map, true);
    out[0] = best.ver;
    if (pre === '83') {
        /* the bar's visibility apart from its location, as the 8.5 table of the same version keeps it */
        var shown = { false: '0', true: '1', auto: '2' }[text(el, 'ShowCommandBar')];
        if (tag === 'Table') {
            out[103] = shown === undefined ? '0' : '1';
            out[104] = shown === undefined ? '2' : shown;
        }
        if (tag === 'Button' && text(el, 'VerticalStretch') === 'true') out[39] = '1';
        displayImportance(out, tag, el);
        return { c: out, sk: { c: out, flags: best.sk.flags, items: best.sk.items, events: best.sk.events, inline: best.sk.inline } };
    }
    raws.forEach(function (x) { if (!applyRule(out, x[0], x[1], x[2], ctx, true)) ctx.note(x[0] + '.' + x[1] + ' не переводится'); });
    post85(out, tag, el, ctx);
    return { c: out, sk: { c: out, flags: best.sk.flags, items: best.sk.items, events: best.sk.events, inline: best.sk.inline } };
}

/* 8.5 writes colours {4, kind, {value}, kind} and fonts of version 8: the cells the records took from the 8.3 skeletons, all of them */
function colors85(x, keepLegacyAutoFont) {
    if (!Array.isArray(x)) return;
    for (var i = 0; i < x.length; i++) {
        var a = x[i];
        if (!Array.isArray(a)) continue;
        if (a.length === 3 && a[0] === '3' && /^[0-4]$/.test(a[1]) && Array.isArray(a[2])) { x[i] = ['4', a[1], a[2], a[1]]; continue; }
        if (a[0] === '7' && /^[0-3]$/.test(a[1]) && /^\d+$/.test(a[2]) && a.length >= 5 &&
            (!keepLegacyAutoFont || a.join(',') !== '7,3,0,0,100')) a[0] = '8';
        colors85(a, keepLegacyAutoFont);
    }
}

/* the cells only an 8.5 record has: the unset marks (V85_UNSET; the cell keeps the code of the value, a value of its own when not set)
 * and a table's switches of lines and row colouring (HorizontalLinesBWA…: 1 on, 0 off, 2 not set) */
var BWA_CELL = { HorizontalLines: 93, VerticalLines: 94, UseAlternationRowColor: 102 };
var BWA_UNSET_OLD = { HorizontalLines: '1', VerticalLines: '0', UseAlternationRowColor: '0' };
function post85(out, tag, el, ctx) {
    if (!el) return;
    displayImportance(out, tag, el);
    if (out[0] === '48' && rulesOf(tag).AutoEditMode && !kid(el, 'AutoEditMode')) {
        out[59] = ctx.sourceSchemaMinor < 21 && out[26] === '2' ? '3' : out[26];
    }
    if (out[0] === '48' && rulesOf(tag).CellHyperlink && rulesOf(tag).CellHyperlinkRepresentation) {
        // The legacy boolean sets the representation. Enabling it also sets the display mode.
        var legacy = el.kids.findLastIndex(function (prop) { return prop.tag === 'CellHyperlink'; });
        var representation = el.kids.findLastIndex(function (prop) { return prop.tag === 'CellHyperlinkRepresentation'; });
        if (legacy > representation) out[69] = text(el.kids[legacy]) === 'true' ? '1' : '0';
        var enabled = el.kids.findLastIndex(function (prop) { return prop.tag === 'CellHyperlink' && text(prop) === 'true'; });
        var display = el.kids.findLastIndex(function (prop) { return prop.tag === 'CellHyperlinkDisplayVariant'; });
        if (enabled > display) out[70] = '1';
        out[22] = out[69] === '1' ? '1' : '0';
    }
    if (tag === 'RadioButtonField' && ctx.sourceSchemaMinor < 19 && !kid(el, 'Orientation')) {
        setAt(out, [39, 13], '2');
    }
    if (tag === 'Button' && out[0] === '34') {
        var importance = text(el, 'ButtonImportance');
        out[51] = text(el, 'ShowAsCard') === 'true' ? '1' : '0';
        out[56] = { Main: '0', Supplementary: '2' }[importance] || '1';
    }
    if (tag === 'Form' && out[0] === '59') {
        var location = text(el, 'CommandBarLocation'), showBar = text(el, 'ShowCommandBar');
        // Version 59 stores the explicit visibility overrides separately from the location.
        out[53] = showBar === 'false' || location === 'None' ? '0' :
            showBar === 'true' || location === 'Top' || location === 'Bottom' ? '1' : '2';
        var showTitle = text(el, 'ShowTitle');
        out[57] = showTitle === 'false' ? '0' : showTitle === 'true' ? '1' : '2';
    }
    var U = T().V85_UNSET || {}, df = (T().V85_DEFAULTS || {})[tag] || {}, sp = T().V85_VALUES || {};
    Object.keys(U).forEach(function (key) {
        var dot = key.indexOf('.'), u = U[key];
        if (key.slice(0, dot) !== tag || u.value === undefined) return;
        var name = key.slice(dot + 1), pe = kid(el, name), code = u.value;
        if (!pe && name === 'Group' && ctx.sourceSchemaMinor < 20) {
            if (tag === 'UsualGroup') code = '2';
            if (tag === 'Page') code = '0';
        }
        if (pe) {
            var r = rulesOf(tag)[name] || {}, v = text(pe);
            if (sp[name]) Object.keys(sp[name]).forEach(function (k) { if (sp[name][k] === v) v = k; });
            code = null;
            if (name === 'Group' && v === 'AutoScreenTypeSensitive') code = '5';
            if (df[name] === v || r.baseXml === v) code = r.base;
            Object.keys(r.values || {}).forEach(function (k) { if (code === null && r.values[k] === v) code = k; });
            if (code === null || code === undefined || /never/.test(code)) { ctx.note(tag + '.' + name + ' ' + v + ': нет кода 8.5'); return; }
        }
        if (u.end) out[out.length - u.end] = String(code); else setAt(out, u.path, String(code));
    });
    if (tag === 'Table' && out[0] === '73') {
        var visibility = { false: '0', true: '1', auto: '2' }[text(el, 'ShowCommandBar')];
        out[103] = visibility === undefined ? '0' : '1';
        out[104] = visibility === undefined ? '2' : visibility;
    }
    if (tag === 'Table') Object.keys(BWA_CELL).forEach(function (name) {
        var pe = el.kids.findLast(function (prop) { return prop.tag === name || prop.tag === name + 'BWA'; });
        out[BWA_CELL[name]] = pe ? (text(pe) === 'true' ? '1' : '0') : '2';
        /* the switch's cell of the older records too (the platform reads it): off is 0 (the row colouring: its base), on is 1 */
        var r = rulesOf('Table')[name], v = (T().VERSIONS || {})['143c00f7 ' + out[0]], x = r && r.at && v ? v.map[r.at[0]] : undefined;
        /* not set: what the 8.5 corpus keeps there (horizontal lines 7 of 9 on, vertical 9 of 9 off, row colouring 4 of 4 off) */
        if (typeof x === 'number') out[x] = pe ? (text(pe) === 'true' ? '1' : '0') : BWA_UNSET_OLD[name];
    });
}

/* ---------------------------------------------------------------- colours and fonts: the reverse of colorText/fontText */
var TX = root.V8TemplateXml || (req ? req('./v8-template-xml.js') : null);
function invert(map) { var o = {}; Object.keys(map || {}).forEach(function (k) { o[map[k]] = k; }); return o; }
var STYLE_COLOR_CODE = invert(TX && TX.STYLE_COLORS), STYLE_FONT_CODE = invert(TX && TX.STYLE_FONTS), PALETTE_CODE = invert(TX && TX.PALETTE_COLORS);
/* a style item of the configuration by name → its id (opts.styleId), else the id written as is */
function styleRef(name, ctx) {
    if (/^[0-9a-f-]{36}$/.test(name)) return name;
    return ctx && ctx.opts.styleId ? ctx.opts.styleId(name) : null;
}
/* #RRGGBB, web:Name, win:Name, style:Name, pal:Name, 0:uuid → {3, kind, {value}} */
function colorCell(v, ctx) {
    var c = colorCell3(v, ctx);
    /* The trailing code distinguishes a palette colour from an automatic colour. */
    /* 8.3.27 holds a palette colour only so too (БСП 3.2: pal:FirstBrand {4, 4, {0}, 5}) */
    var palette = /^(?:pal:|#@0:)/.test(v);
    return c && ctx && (ctx.opts.format === '85' || palette) ? ['4', c[1], c[2], palette ? '5' : c[1]] : c;
}
function colorCell3(v, ctx) {
    var m;
    /* the automatic colour: the default cell (ibcmd 8.3.27 writes a palette colour so: ВитринаЭлементов) */
    if (v === 'auto') return ['3', '4', ['0']];
    if ((m = /^#([0-9A-Fa-f]{6})$/.exec(v))) { var rgb = parseInt(m[1], 16); return ['3', '0', [String(((rgb & 255) << 16) | (rgb & 0xff00) | (rgb >>> 16))]]; }
    if ((m = /^web:(.+)$/.exec(v)) && TX.WEB_COLORS.indexOf(m[1]) >= 0) return ['3', '2', [String(TX.WEB_COLORS.indexOf(m[1]) + 1)]];
    if ((m = /^win:(.+)$/.exec(v)) && TX.WIN_COLORS.indexOf(m[1]) >= 0) return ['3', '1', [String(TX.WIN_COLORS.indexOf(m[1]))]];
    if ((m = /^pal:(.+)$/.exec(v))) {
        if (Object.hasOwn(PALETTE_CODE, m[1])) return ['3', '4', [PALETTE_CODE[m[1]]]];
        var paletteId = ctx && ctx.opts.paletteId && ctx.opts.paletteId(m[1]);
        return paletteId ? ['3', '4', ['0', paletteId]] : null;
    }
    if ((m = /^(?:style:)?(-?\d+)$/.exec(v)) && TX.STYLE_COLORS[m[1]] === undefined) return ['3', '3', [m[1]]];
    if ((m = /^style:(.+)$/.exec(v))) {
        if (STYLE_COLOR_CODE[m[1]]) return ['3', '3', [STYLE_COLOR_CODE[m[1]]]];
        var id = styleRef(m[1], ctx); return id ? ['3', '3', ['0', id]] : null;
    }
    if ((m = /^0:([0-9a-f-]{36})$/.exec(v))) return ['3', '3', ['0', m[1]]];
    /* a palette colour by its id alone (an extension's form with a colour of its parent the extension has not adopted) */
    if ((m = /^#@0:([0-9a-f-]{36})$/.exec(v))) return ['3', '4', ['0', m[1]]];
    return null;
}
/* <Font ref faceName height bold italic underline strikeout kind scale/> → {7, kind, flags, …} */
function fontCell(a, ctx) {
    var kind = { Absolute: 0, WindowsFont: 1, StyleItem: 2, AutoFont: 3 }[a.kind];
    if (kind === undefined) return null;
    var f = fontCell7(a, ctx, kind);
    /* 8.5 writes version 8 of the same */
    if (f && ctx && ctx.opts.format === '85') {
        f[0] = '8';
        if (kind === 0) {
            // The absolute font record adds explicit attribute flags and a
            // final default cell in version 8.
            f[2] = a.scale === undefined ? '63' : '575';
            f.splice(11, 5, '0', '0', '0', '0', '0');
            f.push('0');
        }
    }
    return f;
}
function fontCell7(a, ctx, kind) {
    var b = function (x) { return x === 'true' ? '1' : '0'; }, w = function (x) { return x === 'true' ? '700' : '400'; };
    if (kind === 0) {
        if (a.ref) return null;
        return ['7', '0', '0', String(Math.round(+a.height * 10)), '0', '0', '0', w(a.bold), b(a.italic), b(a.underline), b(a.strikeout),
            '1', '3', '2', '1', '34', S(a.faceName || ''), '1', a.scale || '100'];
    }
    var out = ['7', String(kind), '0'], flags = 0, ref = a.ref || '', m;
    if (kind === 1) { var sys = TX.SYS_FONTS.indexOf(ref.replace(/^sys:/, '')); if (sys < 0) return null; out.push([String(sys)]); }
    if (kind === 2) {
        if (/^-?\d+$/.test(ref)) out.push([ref]);
        else if (ref.indexOf('0:') === 0 && UUID.test(ref.slice(2))) out.push(['0', ref.slice(2).toLowerCase()]);
        else if ((m = /^style:(.+)$/.exec(ref))) {
            if (STYLE_FONT_CODE[m[1]]) out.push([STYLE_FONT_CODE[m[1]]]);
            else { var id = styleRef(m[1], ctx); if (!id) return null; out.push(['0', id]); }
        } else return null;
    }
    if (a.height != null) { flags |= 2; out.push(String(Math.round(+a.height * 10))); }
    if (a.bold != null) { flags |= 4; out.push(w(a.bold)); }
    [['italic', 8], ['underline', 16], ['strikeout', 32]].forEach(function (p) { if (a[p[0]] != null) { flags |= p[1]; out.push(b(a[p[0]])); } });
    if (a.faceName != null) { flags |= 1; out.push(S(a.faceName)); }
    if (a.scale != null) flags |= 512;
    out[2] = String(flags);
    return out.concat(['1', a.scale || '100']);
}
/* a colour or font property by COLOR_PATHS: true when put */
function colorProp(c, tag, name, el, ctx) {
    var cp = T().COLOR_PATHS && T().COLOR_PATHS[tag], pa = cp && cp[name];
    if (!pa) return false;
    if (tag === 'InputField' && pa.length === 3 && pa[0] === 39 && pa[1] === 62 && !ensureParent(c, pa, T().MULTIPLE_VALUES_DEFAULT)) {
        ctx.note(tag + '.' + name + ': нет блока множественных значений');
        return true;
    }
    var isFont = /Font$/.test(name), cell = isFont ? fontCell(el.attrs, ctx) : colorCell(text(el), ctx);
    if (!cell) { ctx.note(tag + '.' + name + ' ' + (isFont ? JSON.stringify(el.attrs) : text(el))); return true; }
    if (tag === 'RadioButtonField' && name === 'TitleFont' && cell[1] === '3' && cell[2] === '0') cell[3] = '0';
    if (tag === 'Button' && name === 'BackColor' && text(el) === 'auto') cell[2][0] = '-1';
    if (ctx.opts.format === '83' && tag === 'Popup' && name === 'BackColor' && text(el) === 'auto') {
        // The unset background uses zero. A stored automatic background still appears in the XML.
        cell[2][0] = '55295';
    }
    if (ctx.opts.format === '83' && tag === 'LabelDecoration' && name === 'TextColor' && text(el) === 'auto') {
        // The legacy decoration's stored colour is written as auto in 8.3.
        cell[2][0] = '2';
    }
    if (ctx.opts.format === '83' && ctx.opts.compat > 0 && ctx.opts.compat < 80300) {
        // In 8.2 compatibility explicit auto uses a different cell from the unset default.
        if (isFont && cell.join(',') === '7,3,0,1,100') cell[3] = '0';
        if (!isFont && /^(Title)?TextColor$/.test(name) && text(el) === 'auto') {
            cell[2][0] = name === 'TitleTextColor' ? '-21' : '-1';
        }
    }
    if (ctx.opts.format === '85' && ctx.opts.compat > 0 && ctx.opts.compat < 80300 && isFont &&
        cell.join(',') === '8,3,0,1,100') cell = ['7', '3', '0', '0', '100'];
    if (!setAt(c, pa, cell)) ctx.note(tag + '.' + name + ': нет ячейки');
    return true;
}

/* ---------------------------------------------------------------- pictures: the reverse of pictureValue */
function isPicture(a) {
    return Array.isArray(a) && a[0] === '4' && a.length >= 9 && /^-?[0-9]+$/.test(a[4]) && /^-?[0-9]+$/.test(a[5]) && typeof a[1] === 'string' && Array.isArray(a[2]);
}
function b64(bytes) {
    if (typeof Buffer === 'function') return Buffer.from(bytes).toString('base64');
    var parts = [];
    for (var i = 0; i < bytes.length; i += 8192) parts.push(String.fromCharCode.apply(null, bytes.subarray(i, i + 8192)));
    return btoa(parts.join(''));
}
var STD_PIC = null;
/* <Picture><xr:Ref|xr:Abs/><xr:LoadTransparent/><xr:TransparentPixel x y/></Picture> → {4, kind, ref, "", x, y, transparent, [data,] 0, ""};
 * dir: where the export put the file (Items/<name>/, Commands/<name>/) */
function standardPictureRef(name) {
    if (!STD_PIC) {
        STD_PIC = Object.create(null);
        var u = T().STD_PICTURE_UUID || {}, n = T().STD_PICTURE_NUM || {};
        /* a numeric code among the ids is a picture by number: {-12}, not {0, -12} (ДО: StdPicture.GrayedAll) */
        Object.keys(u).forEach(function (k) { STD_PIC[u[k]] = /^-?\d+$/.test(k) ? [k] : ['0', k]; });
        Object.keys(n).forEach(function (k) { STD_PIC[n[k]] = [k]; });
    }
    return STD_PIC[name] ? STD_PIC[name].slice() : null;
}
function pictureCell(el, dir, ctx, owner) {
    var ref = text(el, 'Ref'), abs = text(el, 'Abs'), px = kid(el, 'TransparentPixel'), m;
    /* transparent unless it is said not to be */
    var lt = text(el, 'LoadTransparent') === 'false' ? '0' : '1';
    var x = px ? px.attrs.x : '-1', y = px ? px.attrs.y : '-1';
    if (ref) {
        var r = null;
        if (ref === '0') r = ['0'];
        else if ((m = /^StdPicture\.(.+)$/.exec(ref))) r = standardPictureRef(m[1]);
        else if ((m = /^0:([0-9a-f-]{36})$/.exec(ref))) r = ['0', m[1]];
        else if ((m = /^CommonPicture\.(.+)$/.exec(ref)) && ctx.opts.pictureId && ctx.opts.pictureId(m[1])) r = ['0', ctx.opts.pictureId(m[1])];
        if (!r) { ctx.note(owner + ': картинка ' + ref); return null; }
        return ['4', '1', r, S(''), x, y, lt, '0', S('')];
    }
    if (abs) {
        var data = ctx.opts.file ? ctx.opts.file(dir + abs) : null;
        if (!data) { ctx.note(owner + ': нет файла картинки ' + dir + abs); return null; }
        return ['4', '3', ['0'], S(''), x, y, lt, [{ b64: b64(data) }], '0', S('')];
    }
    ctx.note(owner + ': картинка без ссылки');
    return null;
}
/* the picture properties of a kind in the export's order, and the record's picture cells depth first outside records */
function pictureProps(tag) {
    var kind = T().PROPS && T().PROPS.kinds[tag];
    if (!kind) return [];
    return kind.order.filter(function (n) { return /Picture$/.test(n) && n !== 'PictureColor' && kind.props[n] && kind.props[n].kind === 'complex'; });
}
function picturePaths(c) {
    var out = [];
    (function scan(a, p) { a.forEach(function (v, i) { if (isPicture(v)) out.push(p.concat([i])); else if (Array.isArray(v) && !FX.isRecord(v)) scan(v, p.concat([i])); }); })(c, []);
    return out;
}
function pictureProp(c, tag, name, el, ctx, itemName) {
    var props = pictureProps(tag), j = props.indexOf(name);
    if (j < 0) return false;
    var at;
    if (tag === 'InputField') {
        at = T().INPUT_FIELD_PICTURES[name];
        if (name === 'MultipleValuesPicture' && !ensureParent(c, at, T().MULTIPLE_VALUES_DEFAULT)) at = null;
        if (at && !isPicture(getAt(c, at))) at = null;
    } else if (tag === 'Button' && name === 'BackPicture' && c[0] === '34') {
        at = [52];
    } else {
        var paths = picturePaths(c), pm = T().pictureCells(tag, paths.length);
        at = paths[pm ? pm[name] : j];
    }
    if (!at) { ctx.note(tag + '.' + name + ': нет ячейки картинки'); return true; }
    var cell = pictureCell(el, 'Items/' + itemName + '/', ctx, tag + '.' + name);
    if (cell) setAt(c, at, cell);
    return true;
}

/* ---------------------------------------------------------------- command source of a command bar, a button group, a popup:
 * the pair {item id | 0, form source} or {0, global source} in the kind's block at 20 ({0} none) */
var SOURCE_AT = { CommandBar: 2, ButtonGroup: 1, Popup: 2 };
function commandSourcePair(v, ctx) {
    var m, F = T().FORM_SOURCE_UUID || ITEM;
    if (v === 'Form') return ['0', F];
    if ((m = /^Item\.(.+)$/.exec(v)) && ctx.allItemIds[m[1]] !== undefined) return [ctx.allItemIds[m[1]], F];
    if ((m = /^(-?\d+):([0-9a-f-]{36})$/.exec(v))) return [m[1], m[2]];
    var g = T().COMMAND_SOURCES || {};
    for (var u in g) if (g[u] === v) return ['0', u];
    return null;
}
function clearCommandSource(c, tag) {
    var at = SOURCE_AT[tag];
    if (at !== undefined && Array.isArray(c[20])) c[20][at] = ['0'];
}
function commandSourceProp(c, tag, v, ctx) {
    var at = SOURCE_AT[tag], pair = commandSourcePair(v, ctx);
    if (at === undefined || !Array.isArray(c[20]) || !pair) { ctx.note(tag + '.CommandSource ' + v); return; }
    c[20][at] = pair;
}

/* put back what canon() took out: children at the learned place, companions after their flags */
function assemble(c, sk, children, companions, visibility, visibilityAt) {
    var inserts = [];
    if (children.length) {
        if (sk.items < 0) return null;
        inserts.push({ at: sk.items, set: String(children.length), add: [].concat.apply([], children.map(function (ch) { return [ch.cls, ch.rec]; })) });
    }
    Object.keys(companions).forEach(function (t) {
        var f = sk.flags[t];
        if (f === undefined) return;
        inserts.push({ at: f, set: '1', add: [companions[t]] });
    });
    inserts.sort(function (a, b) { return b.at - a.at; });
    var out = c.slice();
    inserts.forEach(function (x) { out[x.at] = x.set; out.splice.apply(out, [x.at + 1, 0].concat(x.add)); });
    if (visibility) { out[visibilityAt] = '1'; out.splice(visibilityAt + 1, 0, visibility); }
    return out;
}

/* ---------------------------------------------------------------- items */

function Ctx(opts, notes) {
    this.opts = opts;
    this.notes = notes;
    this.attrIds = {};      /* attribute name → id */
    this.columnIds = {};    /* attribute name → { column name → id } */
    this.columnTypes = {};
    this.commandIds = {};   /* command name → id */
    this.itemIds = {};      /* item name → id */
    this.copyPaths = [];
    this.valueLists = {};
    this.attrTypes = {};
    this.standardPeriods = new Set();
    this.dynamicLists = new Map();
    this.dynamicListAliases = new Map();
    this.nestedListPaths = [];
    this.usedColumns = {};
    this.reportComposers = {};
    this.typedColumns = [];
    this.listMainKinds = new Map();
    this.pendingListSettings = [];
    this.listColumns = [];  /* [value list attribute, column code] the form's paths use */
    this.attrTypeIds = {};  /* attribute → the uuid of its one type */
    this.composers = {};    /* attributes of the settings composer type, by name */   /* attributes of the value list type, by name */    /* copyinfo paths the form asks for */
    this.raw85 = [];        /* the 8.5 properties read from the 8.5 record: [tag, name, element] */
    this.allItemIds = {};   /* every item and companion of the form: name → id */
    this.itemPaths = {};    /* item name → its DataPath */
    this.tablePaths = new Map();
    this.itemCommandKinds = new Map();
    this.added = {};        /* a table's path → { column the form adds → id } */
    this.addedTypes = new Map();
    this.addedValueLists = new Set();
    this.addedGroups = [];  /* {0, the table's path, n, column…} in the order of the attributes */
}
Ctx.prototype.note = function (m) { this.notes.push(m); };

/* DataPath "Attr" → {1,{id}}, "Attr.Column" → {2,{id},{column}}, "Объект.Member" → {2,{id},{0,uuid}} */
var CORRESPONDENCE_CELLS = { AccountDr: '-6', AccountCr: '-7' }, EXT_DIMENSION_SIDE = { Dr: '1ab44b24-3315-40a9-b495-f1f1227ac205', Cr: 'f77758c9-9fcd-490f-9bbd-1e446541f536' };
function correspondenceCell(name, type, ctx) {
    if (name === 'Filter' && /^cfg:(?:Information|Accounting)RegisterRecordSet\./.test(type || '')) return ['-60001'];
    var t = /^cfg:AccountingRegisterRecordSet\.(.+)$/.exec(type || '');
    if (!t) return null;
    if (CORRESPONDENCE_CELLS[name]) return [CORRESPONDENCE_CELLS[name]];
    var dimension = FX._.accountingDimensionSlot(name);
    if (dimension) return dimension;
    var ed = /^ExtDimension(Dr|Cr)(\d+)$/.exec(name);
    if (ed) return [String(+ed[2] - 1), EXT_DIMENSION_SIDE[ed[1]]];
    var m = /^(.+)(Dr|Cr)$/.exec(name), id = m && ctx.opts.refId && (ctx.opts.refId('AccountingRegister.' + t[1] + '.Dimension.' + m[1]) || ctx.opts.refId('AccountingRegister.' + t[1] + '.Resource.' + m[1]));
    return id ? [m[2] === 'Dr' ? '2' : '3', id] : null;
}
/* the prefixes of a nested list field (A, A.B for A.B.C) the map holds, put before the field's own step in place of the `had` put earlier; their count */
function nestedPrefixes(out, list, field, had) {
    var segs = field.split('.'), prefixes = [];
    for (var k = 1; k < segs.length; k++) { var pre = segs.slice(0, k).join('.'); if (list.has(pre)) prefixes.push([list.get(pre)]); }
    out.splice.apply(out, [out.length - 1 - had, had].concat(prefixes));
    out[0] = String(out.length - 1);
    return prefixes.length;
}
var CURRENT_ROW_PATH = /^(~?)Items\.([^.]+)\.CurrentData\.(.+)$/;
function columnPathType(col) {
    var columnType = kid(col, 'Type');
    var types = columnType ? columnType.kids.filter(function (item) { return /^(Type|TypeSet|TypeId)$/.test(item.tag); }) : [];
    var type = types.length === 1 && text(types[0]);
    return type && (type === 'v8:ValueListType' || /^cfg:(?:\w+Ref|DefinedType)\./.test(type)) ? type : null;
}
function dataPathCell(path, ctx, owner) {
    /* by ids, as the export writes what it cannot name: "attr/0:member/-2", a column by its id ("3/1/-4": УправлениеДопРекв,
     * a value table's column of a type the file does not know) */
    var raw = /^\d+(\/(-?\d+|\d+:[0-9a-f-]{36}))*$/;
    if (raw.test(path)) {
        var steps = path.split('/');
        return [String(steps.length), [steps[0]]].concat(steps.slice(1).map(function (st) { return st.split(':'); }));
    }
    /* the first step with its source too ("555:<form source>/0:<member>/1": a borrowed form's field over the parent's attribute) */
    if (/^\d+:[0-9a-f-]{36}(\/|$)/.test(path) && RAW_LINK.test(path)) return linkCells(path, ctx, owner);
    /* the current row of a table: {n, {item id, form source}, the steps below the table's own path} (the export's Items.<table>.CurrentData.<rest>) */
    var cd = CURRENT_ROW_PATH.exec(path);
    if (cd) {
        var tpath = ctx.itemPaths[cd[2]], tid = ctx.allItemIds[cd[2]];
        /* a dynamic list's field: "~" and the second name after "~" go over to the table's own path (the export's halves) */
        var rest = tpath ? cd[3].split('~Items.' + cd[2] + '.CurrentData.').join('~' + tpath.replace(/^~/, '') + '.') : null;
        var td = tpath && tid !== undefined ? dataPathCell(tpath, ctx, owner) : null, full = td && dataPathCell(cd[1] + tpath.replace(/^~/, '') + '.' + rest, ctx, owner);
        if (!full) { if (td) ctx.note(owner + ': путь ' + path); return null; }
        var src = T().FORM_SOURCE_UUID || ITEM;
        var res = [String(+full[0] - +td[0] + 1), [String(tid), src]].concat(full.slice(+td[0] + 1));
        /* a field of a field gets its prefixes once the list's map is complete, as the path below the table does */
        ctx.nestedListPaths.slice().forEach(function (p) { if (p.out === full) ctx.nestedListPaths.push({ out: res, list: p.list, field: p.field, pre: p.pre }); });
        return res;
    }
    var parts = path.replace(/^~/, '').split('.'), first = ROW_INDEX.exec(parts[0]), id = ctx.attrIds[first ? first[1] : parts[0]];
    if (id === undefined) {
        var root = parts[0], parentIds = ctx.opts.parentAttributeIds;
        var inherited = parentIds && Object.hasOwn(parentIds, root) && parentIds[root];
        if (inherited && !Object.values(ctx.attrIds).includes(inherited) && !first &&
            (path === root || parts.length === 2 && path === root + '.' + parts[1])) {
            if (parts.length === 1) return ['1', [inherited]];
            var type = ctx.opts.parentAttributeTypes?.[inherited];
            var members = type && ctx.opts.parentAttributeMembers?.[type]?.byName;
            if (members && Object.hasOwn(members, parts[1])) return ['2', [inherited], members[parts[1]].split(':')];
        }
        ctx.note(owner + ': путь ' + path);
        return null;
    }
    var out = ['0', [id]], named = [parts[0]], composerAt = ctx.composers[parts[0]] ? 1 : -1, objectComposer = false;
    if (first) { out.push([first[2], ROW_UUID]); parts[0] = first[1]; }
    var list = ctx.dynamicLists.get(parts[0]), indexedListMember = list && ROW_INDEX.exec(parts[1] || '')?.[1];
    var listMemberName = indexedListMember && T().COMPOSER_COLUMNS[indexedListMember] ? indexedListMember : parts[1];
    var listMember = list && DYNAMIC_LIST_PATH.get(listMemberName);
    if (list && parts.length > 1 && !listMember) {
        var prefix = parts[0] + '.', field = path.replace(/^~/, '').slice(prefix.length);
        var split = field.indexOf('~' + prefix);
        if (split >= 0) {
            var second = field.slice(split + prefix.length + 1);
            ctx.dynamicListAliases.get(list).set(field.slice(0, split), second);
            field = field.slice(0, split);
            /* the second name of a folded step (Ref.БР_Статус~Ссылка.БР_Статус): the path goes through that step, so the map holds it */
            var dot = field.indexOf('.');
            if (dot > 0 && second.indexOf('.') > 0 && second.slice(second.indexOf('.')) === field.slice(dot)) dynamicFieldId(list, field.slice(0, dot));
        }
        /* the map holds each prefix of a field of a field before it (the originals of the bench: 25 of 25; РасширениеКонфигурации:
         * БР_Спецтехника, ЗаказНаПроизводство.Number with ЗаказНаПроизводство, else ibcmd reads ~Список.Number) */
        field.split('.').slice(0, -1).forEach(function (seg, k, segs) { dynamicFieldId(list, segs.slice(0, k + 1).join('.')); });
        out.push([dynamicFieldId(list, field)]);
        out[0] = String(out.length - 1);
        /* a field of a field (A.B): the path goes through each prefix, {3,{list},{A},{A.B}} (Бух3, БСП: 17 of 17); the prefixes are
         * put in once the list's settings complete the map */
        /* the prefixes the map already holds go in at once: the item's record may be copied before the settings (an adopted form of 8.5) */
        if (field.indexOf('.') > 0) ctx.nestedListPaths.push({ out: out, list: list, field: field, pre: nestedPrefixes(out, list, field, 0) });
        return out;
    }
    var row = null, addedType, addedTypeAt;
    for (var i = 1; i < parts.length; i++) {
        if (row !== null) { out.push([row, ROW_UUID]); row = null; }
        /* the steps below a settings composer: the set, its part, the part's column; a row by its index */
        if (composerAt >= 0) {
            var rm = ROW_INDEX.exec(parts[i]), nm = rm ? rm[1] : parts[i], code = composerCode(named, composerAt, nm);
            if (code === null) { ctx.note(owner + ': путь ' + path); return null; }
            /* the step from a settings composer attribute is resolved through copyinfo: {{code}, composer type, {code}}; without it
             * Designer drops the path (КонтрольОригиналовДоговоров: <attr>.Settings.Filter) */
            /* and the next step through the settings' type: {{1}, 3c72ff56…, {1}} for Settings.Filter */
            /* the same for a composer attribute of the object (Объект.<composer>.Settings.Filter, UploadToLD) */
            var step = i - composerAt, stepType = step === 0 ? COMPOSER_TYPE : step === 1 && parts[composerAt] === 'Settings' ? SETTINGS_TYPE : null;
            if (stepType && (ctx.composers[parts[0]] || objectComposer)) {
                var cp = [[code], stepType, [code]];
                if (!ctx.copyPaths.some(function (q) { return JSON.stringify(q) === JSON.stringify(cp); })) ctx.copyPaths.push(cp);
            }
            out.push([code]); named.push(parts[i]);
            if (rm) out.push([rm[2], ROW_UUID]);
            continue;
        }
        named.push(parts[i]);
        var indexed = ROW_INDEX.exec(parts[i]);
        if (indexed) { parts[i] = indexed[1]; row = indexed[2]; }
        if (i === 1 && listMember) {
            out.push([listMember]);
            if (listMember === '-6') composerAt = 2;
            continue;
        }
        var listColumns = i === 2 && listMember && T().COMPOSER_COLUMNS[listMemberName];
        if (listColumns) {
            var listColumn = Object.keys(listColumns).find(function (key) { return listColumns[key] === parts[i]; });
            if (listColumn !== undefined) { out.push([listColumn]); continue; }
        }
        if (parts[i] === 'SettingsComposer' && T().REPORT_COMPOSER) {
            out.push(['0', T().REPORT_COMPOSER]); composerAt = i + 1;
            /* copyinfo resolves the report's composer through the report's type (Designer's own build of СравнениеПЗКиЗК) */
            if (i === 1) ctx.reportComposers[parts[0]] = 1;
            continue;
        }
        /* a record set of an accounting register: its sides' fields (AccountDr, ExtDimensionCr2, СуммаDr), the export's correspondenceField */
        var previousStep = out[out.length - 1];
        var registerObject = parts[i - 2] === 'RegisterRecords' && out[out.length - 2]?.length === 1 && out[out.length - 2][0] === '-8';
        var setType = i === 1 ? ctx.attrTypes[parts[0]] : previousStep?.[0] === '0' && ctx.opts.recordSetType?.(previousStep[1], registerObject);
        var corr = correspondenceCell(parts[i], setType, ctx);
        if (corr) { out.push(corr); continue; }
        var throughRow = previousStep?.[1] === ROW_UUID;
        var memberStep = throughRow ? out[out.length - 2] : previousStep;
        var memberType = memberStep?.[0] === '0' && ctx.opts.metadataMemberType?.(memberStep[1]);
        var metadataColumns = (!throughRow || memberType === 'v8:ValueListType') && T().METADATA_MEMBER_COLUMNS[memberType];
        var memberColumn = metadataColumns && Object.keys(metadataColumns).find(function (key) { return metadataColumns[key] === parts[i]; });
        if (memberColumn) { out.push([memberColumn]); continue; }
        var cols = ctx.columnIds[parts[i - 1]] || (i === 1 ? ctx.columnIds[parts[0]] : null);
        var col = i === 1 && ctx.columnIds[parts[0]] ? ctx.columnIds[parts[0]][parts[1]] : undefined;
        if (col !== undefined) { out.push([col]); ctx.usedColumns[parts[0] + '|' + col] = 1; continue; }
        if (i === 2 && ctx.columnTypes[parts[0]]?.[parts[1]] === 'v8:ValueListType' && VALUE_LIST_COLUMN[parts[i]] !== undefined) {
            out.push([VALUE_LIST_COLUMN[parts[i]]]);
            continue;
        }
        /* the fixed columns of a value list attribute */
        if (i === 1 && ctx.valueLists[parts[0]] && VALUE_LIST_COLUMN[parts[1]] !== undefined) { out.push([VALUE_LIST_COLUMN[parts[1]]]); ctx.listColumns.push([parts[0], VALUE_LIST_COLUMN[parts[1]]]); continue; }
        if (VALUE_LIST_COLUMN[parts[i]] !== undefined && ctx.addedValueLists.has(parts.slice(0, i).join('.'))) {
            out.push([VALUE_LIST_COLUMN[parts[i]]]);
            continue;
        }
        /* the fixed columns of a Gantt chart attribute's table (the export's GANTT_COLUMNS) */
        if (i === 1 && /:GanttChart$/.test(ctx.attrTypes[parts[0]] || '') && GANTT_COLUMN[parts[1]] !== undefined) {
            out.push([GANTT_COLUMN[parts[1]]]);
            /* copyinfo resolves the column through the chart's type {{n}, 3a6e63bf…, {n}} (Designer's own build of СпецтехникаДиаграммаГанта) */
            var gp = [[GANTT_COLUMN[parts[1]]], GANTT_VALUE, [GANTT_COLUMN[parts[1]]]];
            if (!ctx.copyPaths.some(function (q) { return JSON.stringify(q) === JSON.stringify(gp); })) ctx.copyPaths.push(gp);
            continue;
        }
        var dateColumns = ctx.standardPeriods.has(parts[0]) ? STANDARD_PERIOD_COLUMN :
            ctx.attrTypes[parts[0]] === 'v8:StandardBeginningDate' ? STANDARD_BEGINNING_DATE_COLUMN : null;
        if (i === 1 && dateColumns && dateColumns[parts[1]] !== undefined) {
            var column = [dateColumns[parts[1]]];
            out.push(column);
            /* copyinfo resolves the field of the platform date type */
            var sp = [column, dateColumns === STANDARD_PERIOD_COLUMN ? STANDARD_PERIOD_TYPE : STANDARD_BEGINNING_DATE_TYPE, column];
            if (!ctx.copyPaths.some(function (q) { return JSON.stringify(q) === JSON.stringify(sp); })) ctx.copyPaths.push(sp);
            continue;
        }
        /* a column the form adds to the table before it: {id, 5bdad865…} */
        var addedAt = ctx.added[parts.slice(0, i).join('.')];
        if (addedAt && addedAt[parts[i]] !== undefined) {
            out.push([addedAt[parts[i]], ADDED_COLUMN]);
            addedType = ctx.addedTypes.get(parts.slice(0, i + 1).join('.'));
            addedTypeAt = i + 1;
            /* copyinfo resolves the column through the table's type: {{n, 5bdad865…}, table type, {n, 5bdad865…}} (without it Designer drops the path) */
            var tableType = i === 1 ? ctx.attrTypeIds[parts[0]] : i === 2 && ctx.opts.tableType ? ctx.opts.tableType(parts[1]) : null;
            var ap = tableType && [[addedAt[parts[i]], ADDED_COLUMN], tableType, [addedAt[parts[i]], ADDED_COLUMN]];
            if (ap && !ctx.copyPaths.some(function (q) { return JSON.stringify(q) === JSON.stringify(ap); })) ctx.copyPaths.push(ap);
            continue;
        }
        var columnType = i > 1 && ctx.columnTypes[parts[0]] && ctx.columnTypes[parts[0]][parts[1]];
        var typeAt = addedType ? addedTypeAt : columnType ? 2 : 1;
        var chain = parts.slice(typeAt, i), parent = chain[chain.length - 1] || null;
        var rootType = addedType || columnType || ctx.attrTypes[parts[0]];
        /* a standard field of a register of the object's records (Объект.RegisterRecords.<register>.Period: -2, LineNumber -4) */
        if (i === 3 && parts[1] === 'RegisterRecords' && ctx.opts.refId && ctx.opts.standardCode) {
            var rk = ['AccumulationRegister', 'InformationRegister', 'AccountingRegister', 'CalculationRegister'].filter(function (k) { return ctx.opts.refId(k + '.' + parts[2]); })[0];
            var rsc = rk && ctx.opts.standardCode(parts[i], 'cfg:' + rk + 'RecordSet.' + parts[2]);
            if (rsc) { out.push([rsc]); continue; }
        }
        var mem = ctx.opts.memberId && ctx.opts.memberId(parts[i], parent, chain, rootType);
        if (mem) {
            out.push(Array.isArray(mem) ? mem : ['0', mem]);
            /* an attribute of the object of the settings composer type: its sets follow */
            var sets = T().COMPOSER_SETS || {};
            if (i + 1 < parts.length && Object.keys(sets).some(function (k) { return sets[k] === parts[i + 1].replace(ROW_INDEX, '$1'); })) { composerAt = i + 1; objectComposer = true; }
            continue;
        }
        /* A value-list column can follow an attribute of a processor or report. */
        if (i === parts.length - 1 && i >= 2 && VALUE_LIST_COLUMN[parts[i]] !== undefined && /^cfg:(?:DataProcessor|Report)Object\./.test(rootType || '') &&
            Array.isArray(out[out.length - 1]) && out[out.length - 1][0] === '0' && out[out.length - 1].length === 2) {
            out.push([VALUE_LIST_COLUMN[parts[i]]]);
            continue;
        }
        if (i === 1 && parts[i] === 'RegisterRecords' && /^cfg:DocumentObject\./.test(rootType || '')) {
            out.push(['-8']);
            continue;
        }
        /* a standard attribute of the configuration's object ({-k}: a register's Period, Recorder…), by the configuration's build */
        var sc = i === typeAt && ctx.opts.standardCode && (ctx.opts.standardCode(parts[i], rootType) ||
            /* by its Russian name (Объект.Наименование): the platform reads it and exports Объект.Description */
            Object.hasOwn(T().STD_FIELD_NAMES, parts[i]) && ctx.opts.standardCode(T().STD_FIELD_NAMES[parts[i]], rootType));
        if (sc) { out.push([sc]); continue; }
        /* standard members: the row number, the row count, the total of a column */
        if (parts[i] === 'LineNumber') { out.push(['-2']); continue; }
        if (parts[i] === 'RowsCount') { out.push(['100000000']); continue; }
        var tot = /^Total(.+)$/.exec(parts[i]), tm = tot && ctx.opts.memberId && ctx.opts.memberId(tot[1], parent, chain, rootType);
        if (tm) { out.push(['101000000', tm]); continue; }
        ctx.note(owner + ': путь ' + path);
        return null;
    }
    if (row !== null) out.push([row, ROW_UUID]);
    out[0] = String(out.length - 1);
    return out;
}
/* a row of a collection by its index: Name[n] → {n, e67e2953…} after the step */
var ADDED_COLUMN = '5bdad865-f2c5-434b-8041-ba4aad3b6687';
var STANDARD_PERIOD_COLUMN = { Variant: '0', StartDate: '1', EndDate: '2' };
var STANDARD_BEGINNING_DATE_COLUMN = { Variant: '0', Date: '1' };
var STANDARD_BEGINNING_DATE_TYPE = '0387f3a2-7df5-4804-948b-4580a51e4a15';
var DYNAMIC_LIST_PATH = new Map([['Order', '-1'], ['Filter', '-2'], ['Group', '-3'], ['Parameters', '-5'], ['SettingsComposer', '-6']]);
var ROW_INDEX = /^(.+)\[(\d+)\]$/, ROW_UUID = 'e67e2953-cebe-4d97-bb93-12b17e6384f8';
var COMPOSER_TYPE = 'cab0d12b-3c88-4993-8edc-8c3827cadc7d', SETTINGS_TYPE = '3c72ff56-7e04-4385-bc03-92d4bd6c351c';
var STANDARD_PERIOD_TYPE = '2fdc88ec-7c9b-43cd-8ba5-873f043bdd88';
/* the code of a step below a settings composer: the one the export names so (its composerStep, read backwards) */
function composerStep(parts, at, id) {
    var t = T(), depth = parts.length - at, bare = function (x) { return String(x).replace(/\[\d+\]$/, ''); }, get = function (m, k) { return m && m[k] !== undefined ? m[k] : null; };
    if (depth === 0) return get(t.COMPOSER_SETS, id);
    if (bare(parts[at]) === 'UserSettings') {
        if (depth === 1) return get(t.USER_SETTINGS_COLUMNS, id) || get(t.USER_SETTINGS_ROW_PARTS, id);
        if (depth === 2 && get(t.COMPOSER_AVAILABLE, parts[at + 1])) return id === '0' ? t.COMPOSER_AVAILABLE[parts[at + 1]] : get(t.COMPOSER_COLUMNS[parts[at + 1]], id);
        if (depth === 3 && parts[at + 2] === get(t.COMPOSER_AVAILABLE, parts[at + 1])) return get(t.COMPOSER_AVAILABLE_COLUMNS, id);
        return null;
    }
    if (parts[at] !== 'Settings' && parts[at] !== 'FixedSettings') return null;
    if (depth === 1) return get(t.COMPOSER_FIELDS, id);
    var part = bare(parts[at + 1]);
    if (depth === 2) return id === '0' && get(t.COMPOSER_AVAILABLE, part) && parts[at + 1] === part ? t.COMPOSER_AVAILABLE[part] : get(t.COMPOSER_COLUMNS && t.COMPOSER_COLUMNS[part], id);
    if (depth === 3) {
        if (parts[at + 2] === get(t.COMPOSER_AVAILABLE, part)) return get(t.COMPOSER_AVAILABLE_COLUMNS, id);
        if (part === 'ConditionalAppearance' && parts[at + 1] !== part) return get(t.COMPOSER_ITEM_COLUMNS && t.COMPOSER_ITEM_COLUMNS[parts[at + 2]], id);
    }
    return null;
}
var COMPOSER_IDS = null;
function composerCode(named, at, name) {
    if (!COMPOSER_IDS) {
        var t = T(), ids = { '0': 1 }, add = function (m) { Object.keys(m || {}).forEach(function (k) { ids[k] = 1; }); };
        ['COMPOSER_SETS', 'COMPOSER_FIELDS', 'COMPOSER_AVAILABLE_COLUMNS', 'USER_SETTINGS_ROW_PARTS', 'USER_SETTINGS_COLUMNS'].forEach(function (k) { add(t[k]); });
        ['COMPOSER_COLUMNS', 'COMPOSER_ITEM_COLUMNS'].forEach(function (k) { Object.keys(t[k] || {}).forEach(function (p) { add(t[k][p]); }); });
        COMPOSER_IDS = Object.keys(ids);
    }
    for (var i = 0; i < COMPOSER_IDS.length; i++) if (composerStep(named, at, COMPOSER_IDS[i]) === name) return COMPOSER_IDS[i];
    return null;
}

/* the field's choice links {5006, n, (name, path, change)×n} in a sub-record of its own; the link by type 16 cells after them {3, n, path, item} */
function choiceLinksAt(c) {
    for (var h = 0; h < c.length; h++) {
        var sub = c[h];
        if (!Array.isArray(sub) || (Array.isArray(sub[1]) && sub[1][1] === ITEM)) continue;
        for (var i = 0; i < sub.length; i++) if (Array.isArray(sub[i]) && sub[i][0] === '5006' && /^\d+$/.test(sub[i][1])) return { c: sub, k: i };
    }
    return null;
}
/* a newer field block repeats the links {5007, n, (name, path, change, "", "")×n} further on: the platform reads that one */
function links7(at) {
    for (var i = at.k + 1; i < at.c.length; i++) if (Array.isArray(at.c[i]) && at.c[i][0] === '5007' && /^\d+$/.test(at.c[i][1])) return i;
    return -1;
}
function clearChoiceLinks(c) {
    var at = choiceLinksAt(c);
    if (!at) return;
    if (at.c[at.k][1] !== '0') at.c[at.k] = ['5006', '0'];
    var k7 = links7(at);
    if (k7 >= 0 && at.c[k7][1] !== '0') at.c[k7] = ['5007', '0'];
    var tl = at.c[at.k + 16];
    if (Array.isArray(tl) && tl[0] === '3' && tl[1] !== '0') at.c[at.k + 16] = ['3', '0', '0'];
    var cp = at.c[at.k + 1];
    if (Array.isArray(cp) && cp[0] === '0' && cp[1] !== '0') at.c[at.k + 1] = ['0', '0'];
}
/* the choice parameters: {0, n, ("name", {"#", choice item, value})×n} right after the choice links (the reverse of the export's choiceParams) */
function choiceParamsProp(c, tag, p, ctx, owner) {
    var at = choiceLinksAt(c), items = kids(p, 'item'), out = ['0', String(items.length)];
    if (!at) { ctx.note(tag + '.ChoiceParameters: нет места'); return; }
    for (var i = 0; i < items.length; i++) {
        var value = kid(items[i], 'value');
        if (value && value.attrs['xsi:nil'] === 'true') {
            out.push(S(items[i].attrs.name), [S('U')]);
            continue;
        }
        var cell = choiceValueCell(value, ctx);
        if (!cell) { ctx.note(owner + '.ChoiceParameters ' + items[i].attrs.name); return; }
        out.push(S(items[i].attrs.name), [S('#'), CHOICE_ITEM, cell]);
    }
    at.c[at.k + 1] = out;
}
/* a value of a choice list or parameter: {0, literal?, value, object, value id, presentation} */
function choiceValueCell(w, ctx) {
    if (!w) return null;
    var v = kid(w, 'Value'), pres = localBlock(kid(w, 'Presentation'));
    if (!v) return null;
    if (v.attrs['xsi:type'] === 'v8:FixedArray') {
        var vs = kids(v, 'Value'), arr = [String(vs.length)];
        for (var i = 0; i < vs.length; i++) { var e = choiceValueCell(vs[i], ctx); if (!e) return null; arr.push([S('#'), CHOICE_ITEM, e]); }
        return ['0', '1', [S('#'), FIXED_ARRAY, arr], NIL, NIL, pres];
    }
    if (v.attrs['xsi:type'] === 'xr:DesignTimeRef') {
        if (!text(v).trim()) return ['0', '0', [S('U')], NIL, NIL, pres];
        var ref = ctx.opts.designRef ? ctx.opts.designRef(text(v)) : null;
        /* a value of an object the file does not hold, as the export writes it: the type and value ids (an enumeration of the configuration) */
        var ids = !ref && /^([0-9a-f-]{36})\.([0-9a-f-]{36})$/.exec(text(v).trim());
        if (ids) ref = [ids[1], ids[2]];
        return ref ? ['0', '0', [S('U')], ref[0], ref[1], pres] : null;
    }
    /* nil is the literal undefined; with the literal flag 0 the export reads an empty reference (конфигурация Б: ВыборДействующихМаршрутныхКарт) */
    if (v.attrs['xsi:nil'] === 'true') return ['0', '1', [S('U')], NIL, NIL, pres];
    var val = typedLiteral(v);
    return val ? ['0', '1', val, NIL, NIL, pres] : null;
}
var FIXED_ARRAY = '4500381b-db30-4a10-9db4-990038032acf';
/* a link's path the export could not name is its cells joined ("17:<form source>/0:<member>": a borrowed form's attribute the extension
 * does not hold, РасширениеКонфигурации); else a path of the form */
var RAW_LINK = /^-?\d+(?::[0-9a-f-]{36})?(?:\/-?\d+(?::[0-9a-f-]{36})?)*$/;
function linkCells(path, ctx, owner) {
    if (RAW_LINK.test(path) && path.indexOf(':') >= 0) {
        var steps = path.split('/');
        return [String(steps.length)].concat(steps.map(function (st) { return st.split(':'); }));
    }
    return dataPathCell(path, ctx, owner);
}
function choiceLinksProp(c, tag, p, ctx, owner) {
    var at = choiceLinksAt(c);
    if (!at) { ctx.note(tag + '.' + p.tag + ': нет места'); return; }
    if (p.tag === 'TypeLink') {
        var dp = dataPathCell(text(p.kids.find(function (k) { return k.tag === 'DataPath'; })), ctx, owner);
        var li = p.kids.find(function (k) { return k.tag === 'LinkItem'; });
        if (dp) at.c[at.k + 16] = ['3'].concat(dp, [li ? text(li) : '0']);
        return;
    }
    var out = ['5006', '0'], out7 = ['5007', '0'];
    p.kids.filter(function (k) { return k.tag === 'Link'; }).forEach(function (l) {
        var get = function (n) { var e = l.kids.find(function (k) { return k.tag === n; }); return e ? text(e) : ''; };
        var cells = linkCells(get('DataPath'), ctx, owner);
        if (!cells) return;
        out.push(S(get('Name')));
        out.push.apply(out, cells);
        out.push(get('ValueChange') === 'DontChange' ? '1' : '0');
        out[1] = String(+out[1] + 1);
        out7.push(S(get('Name')));
        out7.push.apply(out7, cells);
        out7.push(get('ValueChange') === 'DontChange' ? '1' : '0', S(''), S(''));
        out7[1] = String(+out7[1] + 1);
    });
    at.c[at.k] = out;
    var k7 = links7(at);
    if (k7 >= 0) at.c[k7] = out7;
}

var HANDLED = { ChildItems: 1, ContextMenu: 1, ExtendedTooltip: 1, AutoCommandBar: 1, Events: 1, DataPath: 1, Title: 1,
    SearchStringAddition: 1, ViewStatusAddition: 1, SearchControlAddition: 1, AdditionSource: 1, CommandName: 1 };

function buildUserVisible(el, tag, ctx) {
    var common = text(el, 'Common'), roles = kids(el, 'Value');
    if (!/^(true|false)$/.test(common) || el.kids.length !== roles.length + 1) {
        ctx.note(tag + '.UserVisible не переводится');
        return null;
    }
    var block = ['0', [S('B'), common === 'true' ? '1' : '0'], String(roles.length)];
    for (var i = 0; i < roles.length; i++) {
        var name = roles[i].attrs.name, value = text(roles[i]);
        var id = name === '' ? '00000000-0000-0000-0000-000000000000' : UUID.test(name || '') ? name :
            /^Role\./.test(name || '') && ctx.opts.refId && ctx.opts.refId(name);
        if (!id || !UUID.test(id) || !/^(true|false)$/.test(value)) {
            ctx.note(tag + '.UserVisible: ' + name);
            return null;
        }
        block.push(id, [S('B'), value === 'true' ? '1' : '0']);
    }
    return ['0', block];
}

/* The native export includes parts which have no stored record. Materializing
 * their empty names makes the platform rename them on the next load. */
function virtualCompanion(el, owner, generatedChild) {
    if (el.attrs.name !== '' && !(generatedChild && /^[1-9]\d*$/.test(el.attrs.name || ''))) return false;
    if ((el.text || '').trim() || Object.keys(el.attrs).some(function (key) { return key !== 'name' && key !== 'id'; })) return false;
    if (el.tag === 'ContextMenu' || el.tag === 'AutoCommandBar' || el.tag === 'ExtendedTooltip') return !el.kids.length;
    var types = { SearchStringAddition: 'SearchStringRepresentation', ViewStatusAddition: 'ViewStatusRepresentation', SearchControlAddition: 'SearchControl' };
    if (!types[el.tag] || el.attrs.name !== '') return false;
    var source = kid(el, 'AdditionSource');
    if (!source || Object.keys(source.attrs).length || source.kids.length !== 2 ||
        text(source, 'Item') !== owner.attrs.name || text(source, 'Type') !== types[el.tag]) return false;
    if (source.kids.some(function (part) { return (part.tag !== 'Item' && part.tag !== 'Type') || part.kids.length || Object.keys(part.attrs).length; })) return false;
    return el.kids.every(function (part) {
        return part === source || (part.tag === 'ContextMenu' || part.tag === 'ExtendedTooltip') && virtualCompanion(part, el, true);
    });
}

function buildCompanion(el, tag, ctx) {
    var key = COMPANION[tag], ver = ruleVersion(tag) || ruleVersion(key);
    var sk = skeleton(key + ' ' + ver, ctx.notes);
    if (!sk) return null;
    var c = sk.c;
    c[1] = [el.attrs.id, ITEM];
    c[6] = S(el.attrs.name);
    var addition = ADDITION_TAGS.indexOf(tag) >= 0;
    if (!addition) displayImportance(c, tag, el);
    var comps = {}, children = [], uv = null;
    el.kids.forEach(function (p) {
        if (p.tag === 'UserVisible') { uv = buildUserVisible(p, tag, ctx); return; }
        if (p.tag === 'ChildItems') { p.kids.forEach(function (ch) { var b = buildItem(ch, ctx); if (b) children.push(b); }); return; }
        if (p.tag === 'ContextMenu' || p.tag === 'ExtendedTooltip') {
            if (virtualCompanion(p, el)) return;
            var r = buildCompanion(p, p.tag, ctx); if (r) comps[p.tag] = r; return;
        }
        if (p.tag === 'Events' && tag === 'ExtendedTooltip') {
            var at = sk.events || eventsAt(c);
            if (!at || !setAt(c, at, eventsBlock(p, ctx, tag))) ctx.note(tag + '.Events: нет места');
            return;
        }
        /* the item served: {its id, the addition's kind} near the end of the record (the skeleton's is someone's) */
        if (p.tag === 'AdditionSource') {
            var item = text(p, 'Item'), srcId = ctx.allItemIds[item], slot = FX._.additionSourceSlot(c);
            if (srcId === undefined && /^\d+:/.test(item) && item.endsWith(':' + ITEM)) srcId = item.split(':')[0];
            if (slot >= 0) {
                if (srcId !== undefined) c[slot] = [String(srcId), c[5]];
                else ctx.note(tag + '.AdditionSource ' + item);
            }
            return;
        }
        /* a tooltip's text: {1, {text}, formatted} in cell 22 */
        /* and its plain text in cell 7, as the platform keeps it (БСП, УНФ: every tooltip with a title) */
        if (p.tag === 'Title' && tag === 'ExtendedTooltip') {
            if (!Array.isArray(c[22])) { ctx.note(tag + '.Title'); return; }
            var tb = localBlock(p), tf = p.attrs.formatted === 'true';
            c[22] = ['1', tb, tf ? '1' : '0'];
            if (Array.isArray(c[7])) c[7] = tf ? tb.map(function (x, i) { return i < 2 ? x : [x[0], { s: plainFormatted(x[1].s) }]; }) : clone(tb);
            return;
        }
        if (p.tag === 'Title' && ADDITION_TAGS.indexOf(tag) >= 0) { c[7] = localBlock(p); return; }
        if (p.tag === 'Border' && T().BORDER_PATHS[tag]) { borderProp(c, tag, p, ctx); return; }
        if (colorProp(c, tag, p.tag, p, ctx)) return;
        if (!applyRule(c, tag, p.tag, p, ctx)) refuseProperty(tag, p, el, ctx);
    });
    /* an addition without a source keeps {-1, -1} in the source cell (Бух3: ОсновныеСредства.ФормаСписка) */
    if (addition && !el.kids.some(function (p) { return p.tag === 'AdditionSource'; })) {
        var noSrc = FX._.additionSourceSlot(c);
        if (noSrc >= 0) c[noSrc] = ['-1', '-1'];
    }
    if (ctx.opts.format === '85' && c[0] === '5' && addition) {
        c[0] = '6';
        c.push(S(''));
    }
    if (tag === 'SearchControlAddition' && children.length && sk.items < 0) {
        var sourceAt = FX._.additionSourceSlot(c);
        if (sourceAt >= 0 && c[sourceAt + 1] === '0') sk.items = sourceAt + 1;
    }
    var record = assemble(c, sk, children, comps, uv, 4);
    if (!record) ctx.note(tag + ' ' + el.attrs.name + ': нет места дочерним элементам');
    if (record && addition && el.attrs.DisplayImportance) displayImportance(record, tag, el);
    return record;
}

function buildItem(el, ctx) {
    var tag = el.tag === 'LableField' ? 'LabelField' : el.tag === 'LableDecoration' ? 'LabelDecoration' : el.tag;
    var k = KIND[tag];
    if (!k) { ctx.note('элемент ' + tag + ' не переводится'); return null; }
    var representableDocument = tag === 'RepresentableDocumentField';
    if (representableDocument && !ctx.opts.v854) { ctx.note(tag + ' требует формат 2.22'); return null; }
    if (ADDITION_TAGS.indexOf(tag) >= 0 || tag === 'ContextMenu' || tag === 'AutoCommandBar') {
        var addition = buildCompanion(el, tag, ctx);
        if (!addition) return null;
        ctx.itemIds[el.attrs.name] = el.attrs.id;
        return { cls: k.cls, rec: addition };
    }
    var ver = representableDocument ? '48' : ruleVersion(tag) || CLASS_VERSION[k.cls];
    var sk = skeleton(tag + ' ' + ver, ctx.notes);
    if (!sk) return null;
    var c = sk.c, nameAt = c[5] && c[5].s !== undefined ? 5 : 6, uv = null;
    // The schema's size block has a required colour before its width and height limits.
    if (tag === 'GeographicalSchemaField' && c[39]?.[0] === '2' && !Array.isArray(c[39][7])) c[39][7] = ['3', '4', ['0']];
    var pictureColorMirror = ctx.opts.format === '85' && T().PICTURE_COLOR_MIRROR[tag];
    clearCommandSource(c, tag);
    clearChoiceLinks(c);
    displayImportance(c, tag, el);
    /* a data path the skeleton learned from someone's field: none until the XML gives one */
    if ((k.cls === '77ffcc29-7f2d-4223-b22f-19666e7250ba' || tag === 'Table') && Array.isArray(c[11]) && c[11][0] !== '0') c[11] = ['0'];
    if (tag === 'Button') { c[8] = ['0']; c[9] = ['0']; }
    /* a choice list the skeleton learned from someone's field: none until the XML gives one */
    if (Array.isArray(c[39]) && Array.isArray(c[39][1]) && c[39][1][0] === '3' && /^\d+$/.test(c[39][1][1])) c[39][1] = ['3', '0'];
    var detached = ctx.detachedBindings?.get(el.attrs.id);
    if (detached) {
        var fieldTag = FX._.DETACHED_FORM_FIELD_TAGS[detached[0]];
        if (tag !== fieldTag || kid(el, 'DataPath')) throw new Error('Снимок привязки ' + fieldTag + ' не соответствует форме.');
        c[11] = ['2', [detached[2]], [detached[3]]];
        ctx.detachedBindings.delete(el.attrs.id);
    }
    c[1] = [el.attrs.id, ITEM];
    c[nameAt] = S(el.attrs.name);
    ctx.itemIds[el.attrs.name] = el.attrs.id;
    var comps = {}, children = [], outerRaw = ctx.raw85, tableExtra = [], listProps = null;
    // The native CFE XML reader materializes explicitly listed parts of an owned table.
    var importTableCompanions = tag === 'Table' && ctx.opts.freshExtensionImport && !ctx.opts.borrowed;
    ctx.raw85 = [];
    el.kids.forEach(function (p) {
        var t = p.tag;
        if (t === 'ChildItems') { p.kids.forEach(function (ch) { var b = buildItem(ch, ctx); if (b) children.push(b); }); return; }
        if (COMPANION[t]) {
            if (!importTableCompanions && virtualCompanion(p, el)) return;
            var r = buildCompanion(p, t, ctx); if (r) comps[ADDITION_TAGS.indexOf(t) >= 0 ? COMPANION[t] : t] = r; return;
        }
        /* a Gantt chart field's own table: a table record after the field's last flag, without a class (СпецтехникаДиаграммаГанта) */
        if (t === 'Table' && tag === 'GanttChartField') { var gt = buildItem(p, ctx); if (gt) comps['companion?'] = gt.rec; else ctx.note('GanttChartField.Table ' + p.attrs.name); return; }
        if (t === 'DataPath') {
            var dp = dataPathCell(text(p), ctx, tag + ' ' + el.attrs.name);
            if (dp) c[tag === 'Button' ? 9 : 11] = dp;
            return;
        }
        if (t === 'TitleDataPath' && Object.hasOwn(T().TITLE_PATH_AT, tag)) {
            /* its cells as the export writes them may end with a positive step (100000000: the title of a field, ПродажаКлючей) */
            var titlePath = dataPathCell(text(p), ctx, tag + ' ' + el.attrs.name + '.TitleDataPath');
            if (titlePath) setAt(c, [20, T().TITLE_PATH_AT[tag]], titlePath);
            return;
        }
        if (t === 'HeaderDataPath' && tag === 'ColumnGroup') {
            var headerPath = dataPathCell(text(p), ctx, tag + ' ' + el.attrs.name + '.HeaderDataPath');
            if (headerPath) setAt(c, [20, 7], headerPath);
            return;
        }
        if (t === 'AssociatedTableElementId' && (tag === 'UsualGroup' || tag === 'Pages')) return;
        /* an item's shortcut: {0, key, modifiers} where the export reads it (SHORTCUT_AT; АнализНачисленнойЗП: a group's F5) */
        if (t === 'Shortcut' && T().SHORTCUT_AT && T().SHORTCUT_AT[tag] !== undefined && Array.isArray(c[T().SHORTCUT_AT[tag]])) {
            var shortcut = shortcutCell(text(p));
            if (shortcut) c[T().SHORTCUT_AT[tag]] = shortcut; else ctx.note(tag + '.Shortcut ' + text(p));
            return;
        }
        /* a table's shortcut: cell 51 of the v73 record (Sbis: ФормаГлавноеОкно Ctrl+S); v55 has the same {0,0,0} there */
        if (t === 'Shortcut' && tag === 'Table' && (c[0] === '73' || c[0] === '55') && Array.isArray(c[51])) {
            var tableShortcut = shortcutCell(text(p));
            if (tableShortcut) c[51] = tableShortcut; else ctx.note(tag + '.Shortcut ' + text(p));
            return;
        }
        if (t === 'UserVisible') { uv = buildUserVisible(p, tag, ctx); return; }
        if (t === 'FooterDataPath') { var fp = dataPathCell(text(p), ctx, tag + ' ' + el.attrs.name); if (fp) c[12] = fp; return; }
        if (tag === 'InputField' && Object.hasOwn(T().MULTIPLE_VALUE_PATHS, t)) {
            var where = tag + ' ' + el.attrs.name + '.' + t;
            var parent = dataPathCell(text(el, 'DataPath'), ctx, where);
            var full = dataPathCell(text(p), ctx, where);
            if (!parent || !full) return;
            if (+full[0] <= +parent[0] || parent.slice(1).some(function (step, i) { return ser(step) !== ser(full[i + 1]); })) {
                ctx.note(where + ': путь вне DataPath поля');
                return;
            }
            var slot = [39, 62, T().MULTIPLE_VALUE_PATHS[t]];
            if (ensureParent(c, slot, T().MULTIPLE_VALUES_DEFAULT)) {
                setAt(c, slot, [String(+full[0] - +parent[0])].concat(full.slice(+parent[0] + 1)));
            } else ctx.note(where + ': нет блока множественных значений');
            return;
        }
        if (t === 'RowPictureDataPath' && tag === 'Table') { var rp = rowPicturePath(text(p), text(el, 'DataPath'), ctx); if (rp) c[43] = rp; else ctx.note('Table.RowPictureDataPath ' + text(p)); return; }
        if (t === 'Events') {
            // Native XML import omits these row events when neither the form nor its parent binds the table.
            var unboundBorrowedTable = tag === 'Table' && ctx.opts.freshExtensionImport && ctx.opts.borrowed &&
                !kid(el, 'DataPath') && !ctx.opts.parentTableSources?.[el.attrs.id]?.hasData;
            var at = tag === 'PlannerField' ? [39, 7] : sk.events || eventsAt(c);
            if (!at) { ctx.note(tag + '.Events: нет места'); return; }
            /* a field keeps some events in its own block: each event to the block the kind keeps it in */
            var groups = {}, order = [];
            kids(p, 'Event').forEach(function (e) {
                if (unboundBorrowedTable) {
                    var eventName = e.attrs.name;
                    if (eventName === 'Selection' || eventName === 'OnActivateRow' ||
                        eventName === 'BeforeAddRow' && (e.attrs.callType === 'Before' ||
                            !ctx.opts.extensionOverlay && !e.attrs.callType ||
                            e.attrs.callType === 'After' && ctx.opts.inheritedTableIds?.has(el.attrs.id))) return;
                }
                var u = /^[0-9a-f-]{36}$/.test(e.attrs.name) ? e.attrs.name : eventId(e.attrs.name, tag, ctx);
                var local = u && (sk.eventAt && sk.eventAt[u] || sk.eventIds && sk.eventIds.indexOf(u) >= 0 && sk.events);
                // The explicit spreadsheet write UUID belongs to the field's outer event block.
                var rawSpreadsheetWrite = tag === 'SpreadSheetDocumentField' &&
                    e.attrs.name === 'b7646583-04d3-4905-8f04-8985914bd1b7';
                var rawPlannerEvent = tag === 'PlannerField' && e.attrs.name === KIND_EVENT_IDS.PlannerField.InsideDragCheck;
                var path = rawSpreadsheetWrite || rawPlannerEvent ? [40] : local || u && eventAtOf(tag)[u] || at;
                var key = path.join(',');
                if (!groups[key]) { groups[key] = { path: path, kids: [] }; order.push(key); }
                groups[key].kids.push(e);
            });
            order.forEach(function (key) { setAt(c, groups[key].path, eventsBlock({ kids: groups[key].kids }, ctx, tag)); });
            return;
        }
        if (t === 'Type' && tag === 'Button') { var bt = { CommandBarButton: '0', UsualButton: '1', Hyperlink: '2', CommandBarHyperlink: '3' }[text(p)]; if (bt) c[45] = bt; else ctx.note('Button.Type ' + text(p)); return; }
        if (tag === 'Button' && t === 'Parameter' && p.attrs['xsi:type'] === 'v8:TypeDescription') {
            c[32] = [S('#'), TYPE_DESCRIPTION, typePattern(p, ctx, 'Button.Parameter')];
            return;
        }
        if (tag === 'Button' && t === 'Parameter' && p.attrs['xsi:type'] === 'xr:MDObjectRef') {
            /* an object by its id (a borrowed form of an extension without the parent) */
            var ref = ctx.opts.refId && ctx.opts.refId(text(p)) || (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(text(p)) ? text(p) : null);
            if (ref) c[32] = [S('#'), T().BUTTON_PARAMETER_TYPE, ref];
            else ctx.note('Button.Parameter: ' + text(p));
            return;
        }
        /* nil: the export writes it for a table of a value table or a tabular section */
        if (t === 'RowFilter' && tag === 'Table' && p.attrs['xsi:nil'] === 'true') { tableExtra.push(['13', [S('U')]]); return; }
        if (tag === 'Table' && t === 'ViewMode') {
            var mode = Object.keys(T().TABLE_VIEW_MODES).find(function (id) { return T().TABLE_VIEW_MODES[id] === text(p); });
            if (mode !== undefined) tableExtra.push(['3', [S('#'), T().TABLE_VIEW_MODE_TYPE, mode]]);
            else ctx.note('Table.ViewMode ' + text(p));
            return;
        }
        if (tag === 'Table' && t === 'SettingsNamedItemDetailedRepresentation') {
            var detailed = text(p);
            if (detailed === 'true' || detailed === 'false') tableExtra.push(['4', [S('B'), detailed === 'true' ? '1' : '0']]);
            else ctx.note('Table.SettingsNamedItemDetailedRepresentation ' + detailed);
            return;
        }
        if (tag === 'Table' && t === 'ComplexSettingsViewMode' && ctx.opts.format === '85' &&
            text(p) === 'Show' && /\.UserSettings$/.test(text(el, 'DataPath'))) return;
        /* a dynamic list's table: its properties go to the extra list */
        if (tag === 'Table' && LIST_PROPS.indexOf(t) >= 0) { (listProps = listProps || {})[t] = p; return; }
        /* a decoration's title: cell 7 and {1, title, formatted} in cell 22 */
        /* a formatted title keeps its markup in cell 22 only; cell 7 holds the plain text (ДО: <color …>, <link …>, ibcmd import) */
        if (t === 'Title' && (tag === 'LabelDecoration' || tag === 'PictureDecoration')) {
            var lb = localBlock(p), fmtd = p.attrs.formatted === 'true';
            c[7] = fmtd ? lb.map(function (x, i) { return i < 2 ? x : [x[0], { s: plainFormatted(x[1].s) }]; }) : lb;
            c[22] = ['1', clone(lb), fmtd ? '1' : '0'];
            return;
        }
        if (t === 'CommandName') { var cmd = commandRef(text(p), ctx); if (cmd) c[8] = cmd; else ctx.note(tag + '.CommandName ' + text(p)); return; }
        if (t === 'PictureColor' && pictureColorMirror) return;
        if (colorProp(c, tag, t, p, ctx)) return;
        if (t === 'ChoiceParameters') { choiceParamsProp(c, tag, p, ctx, tag + ' ' + el.attrs.name); return; }
        if (t === 'ChoiceForm' && tag === 'InputField') {
            var formName = text(p), formId = UUID.test(formName) ? formName : ctx.opts.refId && ctx.opts.refId(formName);
            if (!formName) formId = NIL;
            if (!formId || !setAt(c, [39, 25], formId)) ctx.note(tag + '.ChoiceForm ' + formName);
            return;
        }
        if (t === 'ChoiceParameterLinks' || t === 'TypeLink') { choiceLinksProp(c, tag, p, ctx, tag + ' ' + el.attrs.name); return; }
        if (t === 'CommandSource') { commandSourceProp(c, tag, text(p), ctx); return; }
        // HTML fields acquire their Border cell when converted to the 8.5 record.
        if (t === 'Border' && tag === 'HTMLDocumentField') return;
        if (t === 'Border' && T().BORDER_PATHS && T().BORDER_PATHS[tag]) { borderProp(c, tag, p, ctx); return; }
        if (t === 'ChoiceList' && Array.isArray(c[39])) { var cl = choiceListCell(p, ctx, tag, el.attrs.name); if (cl) c[39][1] = cl; return; }
        if ((t === 'MinValue' || t === 'MaxValue') && tag === 'InputField' && Array.isArray(c[39])) { var mv = typedLiteral(p); if (mv) c[39][t === 'MinValue' ? 16 : 17] = mv; else ctx.note(tag + '.' + t + ' ' + p.attrs['xsi:type']); return; }
        if (t === 'CommandSet' && tag === 'Table') { var tl = commandSetList(p, ctx, 'table', text(el, 'DataPath')); if (tl) c[56] = tl; return; }
        /* the selection of a spreadsheet field: cell 30 of its block, 0 when active, 2 never, 3 with several cells (the export's reading) */
        if (t === 'SelectionShowMode' && tag === 'SpreadSheetDocumentField' && Array.isArray(c[39]) && c[39].length > 30) {
            /* 4: with several cells while active (ibcmd 8.5.4 XDTO oracle) */
            var ssm = { WhenActive: '0', Always: '1', DontShow: '2', WhenMultipleCellsSelected: '3', WhenMultipleCellsSelectedWhenActive: '4' }[text(p)];
            /* ibcmd 8.3.27 also clears cell 11 for WhenActive alone (ВитринаЭлементов's field with each mode) */
            if (ssm) { c[39][30] = ssm; c[39][11] = ssm === '0' ? '0' : '1'; } else ctx.note(tag + '.SelectionShowMode ' + text(p));
            return;
        }
        /* the scroll bars: cells 28 and 29 by the export's rule, and ibcmd 8.3.27 clears cells 7 and 8 for false (true and absent keep 1) */
        if ((t === 'VerticalScrollBar' || t === 'HorizontalScrollBar') && tag === 'SpreadSheetDocumentField' && Array.isArray(c[39]) && c[39].length > 29 && (c[39][0] === '13' || c[39][0] === '15')) {
            var sb = { 'false': '0', 'true': '1' }[text(p)], vert = t === 'VerticalScrollBar';
            if (sb) { c[39][vert ? 28 : 29] = sb; c[39][vert ? 7 : 8] = sb; } else ctx.note(tag + '.' + t + ' ' + text(p));
            return;
        }
        /* the selection of drawings: cell 31, 2 = Auto, 0 Show, 1 DontShow */
        if (t === 'DrawingSelectionShowMode' && tag === 'SpreadSheetDocumentField' && Array.isArray(c[39]) && c[39].length > 31) {
            var dsm = { Auto: '2', Show: '0', DontShow: '1' }[text(p)];
            if (dsm) c[39][31] = dsm; else ctx.note(tag + '.DrawingSelectionShowMode ' + text(p));
            return;
        }
        /* the groups of a spreadsheet field: cell 14 of a block of version 13, 0 = hidden */
        if (t === 'ShowGroups' && tag === 'SpreadSheetDocumentField' && Array.isArray(c[39]) && (c[39][0] === '13' || c[39][0] === '15')) {
            if (text(p) === 'false') c[39][14] = '0'; else if (text(p) !== 'true') ctx.note(tag + '.ShowGroups ' + text(p));
            return;
        }
        /* the pointer: cell 27, 1 = Regular */
        if (t === 'PointerType' && tag === 'SpreadSheetDocumentField' && Array.isArray(c[39]) && c[39].length > 27) {
            if (text(p) === 'Regular') c[39][27] = '1'; else ctx.note(tag + '.PointerType ' + text(p));
            return;
        }
        if (t === 'CommandSet' && T().FIELD_COMMAND_SET_TAGS.has(tag)) {
            var excluded = commandSetList(p, ctx, tag);
            if (excluded) c[47] = excluded;
            return;
        }
        if (t === 'Picture' && tag === 'InputField') return;
        if (ctx.opts.format === '85' && tag === 'Button' && t === 'BackPicture') return;
        if (pictureProp(c, tag, t, p, ctx, el.attrs.name)) return;
        if (tag === 'Table' && t === 'ShowCommandBar') return;
        /* the types an input field takes: the pattern in cell 34 of its block, as the export reads it */
        if (tag === 'InputField' && t === 'AvailableTypes' && ctx.opts.pattern && Array.isArray(c[39]) && c[39].length > 34) { c[39][34] = typePattern(p, ctx, tag + ' ' + (el.attrs.name || '')); return; }
        if (ctx.opts.format !== '85' && tag === 'Button' && t === 'VerticalStretch' && NEWER_83.Button(el)) return;
        if (ctx.opts.format === '85' && tag === 'UsualGroup' && (t === 'ShowAsCard' || t === 'CollapsedRepresentationItem')) return;
        if (ctx.opts.format === '85' && tag === 'ColumnGroup' && t === 'ShowTitle' && getAt(c, [20, 0]) === '5') return;
        if (ctx.opts.format === '85' && tag === 'Button' && (t === 'ButtonImportance' || t === 'ShowAsCard')) return;
        if (ctx.opts.format === '85' && /BWA$/.test(t) && BWA_CELL[t.slice(0, -3)] !== undefined) return;
        if (!applyRule(c, tag, t, p, ctx)) refuseProperty(tag, p, el, ctx);
    });
    absentDefaults(c, tag, el);
    var raws = ctx.raw85;
    ctx.raw85 = outerRaw;
    var moved = to85(k.cls.slice(0, 8), tag, c, raws, ctx, el);
    if (moved) { c = moved.c; sk = moved.sk; }
    var htmlBorder = tag === 'HTMLDocumentField' && ctx.opts.format === '85' && kid(el, 'Border');
    if (htmlBorder) borderProp(c, tag, htmlBorder, ctx);
    var buttonBackground = tag === 'Button' && ctx.opts.format === '85' && kid(el, 'BackPicture');
    if (buttonBackground) pictureProp(c, tag, 'BackPicture', buttonBackground, ctx, el.attrs.name);
    if (pictureColorMirror) {
        // PictureColor is the 8.5 alias of TextColor and takes precedence on import.
        var pictureColor = kid(el, 'PictureColor');
        if (pictureColor) colorProp(c, tag, 'TextColor', pictureColor, ctx);
        var textColor = getAt(c, T().COLOR_PATHS[tag].TextColor);
        if (Array.isArray(textColor) && getAt(c, pictureColorMirror) !== undefined) setAt(c, pictureColorMirror, clone(textColor));
    }
    if (tag === 'Button') c[15] = { 1: '0', 2: '1', 3: '1' }[c[48]] || '2';
    // The input field's Picture cell only exists in its 8.5 record.
    var inputPicture = tag === 'InputField' && kid(el, 'Picture');
    if (inputPicture) pictureProp(c, tag, 'Picture', inputPicture, ctx, el.attrs.name);
    /* a group's block of version 38: cells 22 and 1 follow the grouping of cell 27 (0 vertical: 0 and 0; 1 and 3 horizontal: 1 and 1;
     * 2 by default: 2 and 1), cell 41 is the title on purpose (1 shown, 0 hidden, 2 not set; the 8.5 platform reads it) */
    if (tag === 'UsualGroup' && Array.isArray(c[20]) && c[20][0] === '38' && c[20].length > 41) {
        var gb = c[20], gk = { 0: '0', 1: '1', 2: '2', 3: '1' }[gb[27]];
        if (gk !== undefined) { gb[22] = gb[36] === '5' ? '1' : gk; gb[1] = gb[27] === '0' ? '0' : '1'; }
        gb[29] = text(el, 'ShowAsCard') === 'true' ? '1' : '0';
        // Before 8.3.20 a new group defaults to Usual, while an exported group can omit Auto.
        if (ctx.opts.compat > 0 && ctx.opts.compat < 80320 && !kid(el, 'Behavior')) {
            gb[28] = ctx.opts.preserveOmittedGroupBehavior && !ctx.opts.borrowed &&
                Number.isFinite(ctx.sourceSchemaMinor) && ctx.sourceSchemaMinor >= 21 ? '3' : '0';
        }
        // The platform preserves explicit AutoFont in 8.2 compatibility with the version 6 font cell.
        var titleFont = kid(el, 'TitleFont');
        if (ctx.opts.format === '85' && ctx.opts.compat > 0 && ctx.opts.compat < 80300 &&
            titleFont?.attrs.kind === 'AutoFont' && Object.keys(titleFont.attrs).length === 1) c[17] = ['6', '3', '0', '0'];
        /* the item shown when the group is collapsed: its id in cell 40 */
        var collapsedItem = kid(el, 'CollapsedRepresentationItem');
        if (collapsedItem) {
            var collapsedName = text(collapsedItem), collapsedRaw = /^([1-9]\d*):/.exec(collapsedName);
            var collapsedId = ctx.allItemIds[collapsedName] || collapsedRaw && collapsedRaw[1];
            if (collapsedId) gb[40] = String(collapsedId);
            else ctx.note(tag + '.CollapsedRepresentationItem ' + collapsedName);
        }
    }
    var groupBlock = c[20];
    var associated = kid(el, 'AssociatedTableElementId');
    if (associated && (tag === 'UsualGroup' || tag === 'Pages')) {
        var associatedAt = FX._.associatedTableAt(tag, groupBlock);
        var associatedName = text(associated), associatedRaw = /^([1-9]\d*):/.exec(associatedName);
        var associatedId = ctx.allItemIds[associatedName] || associatedRaw && associatedRaw[1];
        if (associatedAt !== undefined && associatedId) groupBlock[associatedAt] = String(associatedId);
        else ctx.note(tag + '.AssociatedTableElementId ' + associatedName);
    }
    if (ctx.opts.format === '85' && tag === 'Popup' && Array.isArray(groupBlock) &&
        groupBlock[0] === '7' && groupBlock.length === 10) groupBlock[0] = '8';
    var titleAt = Array.isArray(groupBlock) ? T().GROUP_TITLE_85[tag + ' ' + groupBlock[0]] : undefined;
    if (ctx.opts.format === '85' && titleAt !== undefined) {
        var showTitle = text(el, 'ShowTitle');
        groupBlock[titleAt] = showTitle === 'true' ? '1' : showTitle === 'false' ? '0' : '2';
    }
    /* the 8.5 skeleton's data path is someone's too: none until the XML gives one */
    if (moved && !detached && !kid(el, 'DataPath') && (k.cls === '77ffcc29-7f2d-4223-b22f-19666e7250ba' || tag === 'Table') && Array.isArray(c[11]) && c[11][0] !== '0') c[11] = ['0'];
    // Record 48 keeps the Gantt table flag in the same canonical cell as record 37.
    if (tag === 'GanttChartField' && c[0] === '48' && comps['companion?']) {
        sk = Object.assign({}, sk, { flags: Object.assign({}, sk.flags, { 'companion?': 56 }) });
    }
    /* 8.5: the block an 8.5 field keeps after a flag (its bar of the selected rows), named after the field; the XML does not have it */
    if (moved && sk.inline) {
        var blk = clone(sk.inline.block);
        blk[6] = S(el.attrs.name + sk.inline.suffix);
        comps.__inline = blk;
        sk = Object.assign({}, sk, { flags: Object.assign({}, sk.flags, { __inline: sk.inline.at }) });
    }
    var evBlock = sk.events && sk.events.length === 1 ? c[sk.events[0]] : null;
    var rec = assemble(c, sk, children, comps, uv, tag === 'Button' ? 3 : 4);
    if (!rec) { ctx.note(tag + ': дети некуда поставить'); return null; }
    if (tag === 'Table' && comps.__inline && rec[0] === '73') tableRowActions(rec, comps.__inline, el, ctx, comps);
    /* the extra properties are in the list right before the events */
    var extra = listProps ? tableExtra.concat(listExtra(listProps, ctx, tag + ' ' + el.attrs.name)) : tableExtra;
    /* 8.5: a table writes 19 = "" too (УНФ 8.5: 4 500 of 5 600 tables, ДО by ibcmd import: all) */
    if (tag === 'Table' && comps.__inline && rec[0] === '73' && !extra.some(function (x) { return x[0] === '19'; })) extra = extra.concat([['19', [S('S'), S('')]]]);
    if (extra.length && evBlock) {
        extra.sort(function (a, b) { return a[0] - b[0]; });
        var ei = rec.indexOf(evBlock);
        if (ei > 0 && rec[ei - 1] === '0') rec.splice.apply(rec, [ei - 1, 1, String(extra.length)].concat([].concat.apply([], extra)));
        else ctx.note(tag + ': дополнительным свойствам нет места');
    } else if (extra.length) ctx.note(tag + ': дополнительным свойствам нет места');
    return { cls: k.cls, rec: rec };
}
/* 8.5: a table keeps, besides the bar of its selected rows, the bar of a row's actions (22, kind 11) and the search string and search
 * control of that bar (6, kinds 0 and 2, each with its context menu and tooltip), all without ids and absent from the XML. The search
 * controls require stored source additions; the export allocates ids for omitted virtual parts too (storedRowActions).
 * Their flags: 5 cells after the bar of the selected rows, and its last two cells */
var ROW_ACTIONS_BAR = ['22', ['0'], '1', '0', '0', '11', null, ['1', '0'], ['1', '0'], '0', '1', '0', '0', '0', '2', '2', ['4', '4', ['0'], '4'],
    ['8', '3', '0', '1', '100'], ['0', '0', '0'], '1', ['0', '1', '0', '1'], '0', '1', '0', '0', '0', '3', '3', '0'];
function rowActionAddition(kind, name, tableId, source) {
    var view = kind === '0' ? ['1', '0', '2', ['4', '4', ['0'], '4'], ['4', '4', ['0'], '4'], ['4', '4', ['0'], '4'], ['8', '3', '0', '1', '100'], ['0', '1', '0'], '1', '0', '0']
        : ['1', '0', ['4', '4', ['0'], '4'], ['4', '4', ['0'], '4'], ['4', '4', ['0'], '4'], ['8', '3', '0', '1', '100'], ['0', '1', '0'], '1', '0', '0', '2'];
    var menu = ['22', ['0'], '0', '0', '0', '8', S(name + ROW_ACTION_MENU_SUFFIX), ['1', '0'], ['1', '0'], '0', '1', '0', '0', '0', '2', '2', ['4', '4', ['0'], '4'],
        ['8', '3', '0', '1', '100'], ['0', '0', '0'], '1', ['1', '1'], '0', '1', '0', '0', '0', '3', '3', '0'];
    var tip = ['12', ['0'], '0', '0', '0', '0', S(name + ROW_ACTION_TOOLTIP_SUFFIX), ['1', '0'], ['1', '0'], '1', '0', '0', '2', '2', ['4', '4', ['0'], '4'],
        ['8', '3', '0', '1', '100'], ['0', '0', '0'], '1', ['5', '0', '0', '3', '0', ['0', '1', '0'], ['4', '4', ['0'], '4'], ['4', '4', ['0'], '4'],
            ['3', '0', ['0'], '0', '1', '0', '48312c09-257f-4b29-b280-284dd89efc1e']], '0', '1', '2', ['1', ['1', '0'], '0'], '0', '0', '1', '0', '0', '1', '0', '3', '3', '0', '0'];
    return ['6', ['0'], '0', '0', '0', kind, S(name), ['1', '0'], ['1', '0'], '1', '1', '0', '1', view, '1', menu, '1', tip, '2', [String(tableId), kind], '0', '3', '3', '0', S(source)];
}
function tableRowActions(rec, panel, el, ctx, companions) {
    var p = rec.indexOf(panel), name = el.attrs.name, panelName = name + ROW_ACTION_PANEL_SUFFIX;
    if (p < 0 || rec.length !== p + 17 || rec[p + 5] !== '0' || rec[p + 15] !== '0' || rec[p + 16] !== '0') { ctx.note('Table ' + name + ': нет места действиям строки'); return; }
    var bar = clone(ROW_ACTIONS_BAR);
    bar[6] = S(name + ROW_ACTION_BAR_SUFFIX);
    /* A row's search controls refer to stored additions by name. A virtual
     * addition has no such target; a dangling reference makes native export fail. */
    var search = companions.Addition0 && kid(el, 'SearchStringAddition');
    var control = companions.Addition2 && kid(el, 'SearchControlAddition');
    if (control) {
        rec[p + 16] = '1';
        rec.push(rowActionAddition('2', panelName + TABLE_SEARCH_SUFFIXES.control, el.attrs.id, control.attrs.name));
    }
    if (search) {
        rec[p + 15] = '1';
        rec.splice(p + 16, 0, rowActionAddition('0', panelName + TABLE_SEARCH_SUFFIXES.string, el.attrs.id, search.attrs.name));
    }
    /* the cell before the bar's flag: 0 for a table without its command bar, else 2 (ДО: 9 of 9 tables) */
    if (text(el, 'CommandBarLocation') === 'None') rec[p + 4] = '0';
    rec[p + 5] = '1';
    rec.splice(p + 6, 0, bar);
}
/* a dynamic list's table: code, typed value (the reverse of the export's listBlock); 15 and 19 as every list writes them */
var LIST_PROPS = ['AutoRefresh', 'AutoRefreshPeriod', 'Period', 'ChoiceFoldersAndItems', 'RestoreCurrentRow', 'TopLevelParent', 'ShowRoot', 'AllowRootChoice', 'UpdateOnDataChange', 'UserSettingsGroup', 'AllowGettingCurrentRowURL'];
function listExtra(props, ctx, owner) {
    var b = function (n, def) { var p = props[n]; return [S('B'), (p ? text(p) === 'true' : def) ? '1' : '0']; };
    var cf = { Items: '0', Folders: '1', FoldersAndItems: '2' }[props.ChoiceFoldersAndItems ? text(props.ChoiceFoldersAndItems) : 'Items'];
    var per = props.AutoRefreshPeriod ? text(props.AutoRefreshPeriod) : '60';
    var pv = props.Period, pvv = pv && text(pv, 'variant');
    if (pv && (pvv !== 'Custom' || text(pv, 'startDate') !== '0001-01-01T00:00:00' || text(pv, 'endDate') !== '0001-01-01T00:00:00')) ctx.note(owner + ': период списка ' + pvv);
    if (props.TopLevelParent && props.TopLevelParent.attrs['xsi:nil'] !== 'true') ctx.note(owner + ': TopLevelParent');
    var update = props.UpdateOnDataChange ? text(props.UpdateOnDataChange) : 'Auto';
    if (update !== 'Auto' && update !== 'DontUpdate') ctx.note(owner + ': UpdateOnDataChange ' + update);
    var g = props.UserSettingsGroup ? text(props.UserSettingsGroup) : '', gid = g ? ctx.allItemIds[g] : '0';
    var group = [S('N'), '0'];
    if (gid !== undefined) group[1] = String(gid);
    else {
        var gm = /^(\d+):/.exec(g);
        if (gm) group[1] = gm[1];
        else if (ctx.opts.format === '85' && g.endsWith(ROW_ACTION_PANEL_SUFFIX)) {
            (ctx.rowActionGroupRefs ||= []).push({ group: group, name: g, owner: owner });
        } else ctx.note(owner + ': группа настроек ' + g);
    }
    var extra = [['5', b('AutoRefresh', false)], ['6', [S('N'), /^\d+$/.test(per) ? per : '60']],
        ['7', [S('#'), '2fdc88ec-7c9b-43cd-8ba5-873f043bdd88', ['0', '00010101000000', '00010101000000']]],
        ['8', [S('#'), '59ef2b80-c86b-11d5-a3c1-0050bae0a776', cf || '0']], ['9', b('RestoreCurrentRow', false)], ['10', [S('U')]],
        ['11', b('ShowRoot', true)], ['12', b('AllowRootChoice', false)], ['14', [S('#'), 'eac7bfa0-10b4-4369-996c-d258871ad519', update === 'DontUpdate' ? '1' : '0']],
        ['15', [S('U')]], ['16', group], ['19', [S('S'), S('')]]];
    if (props.AllowGettingCurrentRowURL) extra.push(['20', b('AllowGettingCurrentRowURL', false)]);
    /* a list's table is exported with its whole block (the period always); a table that is no list keeps only the properties
     * it sets (ibcmd 8.5.4 XDTO oracle: AutoRefresh alone gives the code 5 alone) */
    if (!props.Period) {
        var codes = { AutoRefresh: '5', AutoRefreshPeriod: '6', TopLevelParent: '10', ChoiceFoldersAndItems: '8', RestoreCurrentRow: '9', ShowRoot: '11',
            AllowRootChoice: '12', UpdateOnDataChange: '14', UserSettingsGroup: '16', AllowGettingCurrentRowURL: '20' };
        var own = {};
        Object.keys(props).forEach(function (n) { if (codes[n]) own[codes[n]] = true; });
        extra = extra.filter(function (x) { return own[x[0]]; });
    }
    return extra;
}
/* the event block: the first {n, (event, handler)×n, 1, 0, …} breadth first outside records (as the export reads it), a path */
function isEvents(x) {
    if (!(Array.isArray(x) && x.length >= 3 && /^\d+$/.test(x[0]) && x[1 + 2 * +x[0]] === '1' && x[2 + 2 * +x[0]] === '0')) return false;
    /* the pairs are (event id, "handler"): a block of properties can fit the counts by chance */
    for (var j = 0; j < +x[0]; j++) if (!/^[0-9a-f]{8}-[0-9a-f-]{27}$/.test(x[1 + 2 * j]) || !x[2 + 2 * j] || x[2 + 2 * j].s === undefined) return false;
    return true;
}
function eventsAt(c) {
    var queue = [[c, []]];
    for (var depth = 0; depth < 3; depth++) {
        var next = [];
        for (var q = 0; q < queue.length; q++) {
            var a = queue[q][0], p = queue[q][1];
            for (var i = depth ? 0 : 2; i < a.length; i++) {
                if (!Array.isArray(a[i]) || FX.isRecord(a[i])) continue;
                if (isEvents(a[i])) return p.concat([i]);
                next.push([a[i], p.concat([i])]);
            }
        }
        queue = next;
    }
    return null;
}
/* a standard command: its name → id (the platform's names first, then the export's learned ones) */
var COMMAND_ID = null;
function standardCommandId(name) {
    if (!COMMAND_ID) {
        COMMAND_ID = {};
        var t = T();
        [t.LEARNED_COMMANDS, t.TABLE_COMMANDS, t.EXTRA_COMMANDS, NAMES.commands].forEach(function (m) {
            Object.keys(m || {}).forEach(function (u) { COMMAND_ID[m[u]] = u; });
        });
    }
    return COMMAND_ID[name];
}
var TABLE_COMMAND_ID = null;
var ITEM_COMMAND_IDS = {
    SpreadSheetDocumentField: {
        Print: 'd673d512-f71a-48a6-ae5d-527a64ffd813',
        Save: 'd8e20c4d-3519-49aa-80e5-d6d66fee741a',
        Find: '0cf34151-92d3-42fd-954f-5938433908a4',
        FindNext: '29fc1bfc-7bf8-4849-9b4b-3e42d12ebcbb',
        FindPrevious: '474180f3-c5bd-49bf-bfd4-fddb03918295',
        Preview: '5aa38159-2001-42ae-8451-f8cabe0762c3',
        CopyToClipboard: '1ba33890-92e9-42a3-95bd-a5c783f46d55',
        /* УТ 11 (ibcmd import): the table's SelectAll is another command */
        SelectAll: 'cca9b248-5f35-477f-a49d-95da3b7becad',
        /* a picture into the sheet (конфигурация В: МакетРекламы) */
        Picture: 'a97ea34e-7af2-412c-aa9d-b3393b1914ac'
    },
    GraphicalSchemaField: { Print: 'e2d6f793-b786-4640-a91b-8d77f73860f1' },
    PDFDocumentField: { ScaleUp: 'd9117be6-f436-40fd-9670-8d71b99b2477' }
};
function composerAvailableTable(path, ctx) {
    var parts = path.split('.');
    if (parts.length < 4 || T().COMPOSER_AVAILABLE[parts.at(-2)] !== parts.at(-1)) return false;
    if (parts.slice(0, -2).includes('SettingsComposer')) return true;
    var row = CURRENT_ROW_PATH.exec(path);
    var source = row && ctx.tablePaths.get(row[2]);
    return !!source && (Object.hasOwn(ctx.composers, source.split('.')[0]) || source.split('.').includes('SettingsComposer'));
}
function namedTableCommandId(name, type, listKind, path, ctx) {
    if (name === 'Ungroup' && FX._.isComposerStructureTable(path, type)) return T().COMPOSER_UNGROUP_COMMAND;
    if (name === 'Delete') return type === 'cfg:DynamicList' && (listKind === 'Catalog' || listKind === 'Document') ?
        'ec576e13-1e76-4c33-98aa-a33204514227' : '8d772f97-c0ef-47c0-9cb0-efea28c61341';
    if (name === 'Choose' && (type === 'dcsset:SettingsComposer' || composerAvailableTable(path, ctx))) return 'd77e5787-b130-4355-8f8f-01ecec82f843';
    if (name === 'OutputList' && type && type !== 'cfg:DynamicList') return '49602716-fea6-497f-8047-726404038857';
    if (!TABLE_COMMAND_ID) {
        TABLE_COMMAND_ID = {};
        var commands = T().TABLE_COMMANDS;
        Object.keys(commands).forEach(function (id) { if (!TABLE_COMMAND_ID[commands[id]]) TABLE_COMMAND_ID[commands[id]] = id; });
    }
    return TABLE_COMMAND_ID[name];
}
function formCommandAliases(ctx, named) {
    var parentType = ctx.opts && ctx.opts.parentMainType;
    var actual = ctx.mainType || !parentType ? ctx : Object.assign({}, ctx, { mainType: parentType });
    return FX._.formCommandAliases(actual, named);
}
/* {N, 409b9a53…} a form command; {0, uuid} a standard command of the form; {item id, uuid} one of an item; "n:uuid" as it is */
function commandRef(name, ctx) {
    /* a button without a command */
    if (name === '0') return ['0'];
    var m = /^Form\.Command\.(.+)$/.exec(name);
    if (m) {
        var id = ctx.commandIds[m[1]] ?? ctx.opts.parentCommandIds?.[m[1]];
        if (id !== undefined) return [id, COMMAND];
    }
    m = /^Form\.StandardCommand\.(.+)$/.exec(name);
    if (m) {
        var aliases = formCommandAliases(ctx, true);
        var formId = Object.hasOwn(aliases, m[1]) ? aliases[m[1]][0] : standardCommandId(m[1]);
        if (formId) return ['0', formId];
    }
    m = /^Form\.Item\.(.+)\.StandardCommand\.([^.]+)$/.exec(name);
    /* the item may come after the button (a command bar before its field) */
    var iid = m ? (ctx.itemIds[m[1]] !== undefined ? ctx.itemIds[m[1]] : ctx.allItemIds[m[1]]) : undefined;
    if (m && iid !== undefined) {
        if (m[2] === 'AddMultiple' && FMT !== '85') return null;
        var tablePath = ctx.tablePaths.get(m[1]), itemKind = ctx.itemCommandKinds.get(m[1]), commands = ITEM_COMMAND_IDS[itemKind];
        var field = T().FIELD_COMMANDS[itemKind];
        var tableAttr = tablePath !== undefined ? tablePath.split('.')[0] : null;
        var command = (commands && commands[m[2]]) ||
            (field && Object.keys(field).find(function (id) { return field[id] === m[2]; })) ||
            (tableAttr !== null && namedTableCommandId(m[2], ctx.attrTypes[tableAttr], ctx.listMainKinds.get(tableAttr), tablePath, ctx)) || standardCommandId(m[2]);
        if (command) return [iid, command];
    }
    m = /^(\d+):([0-9a-f-]{36})$/.exec(name);
    if (m) return [m[1], m[2]];
    var registerCommand = ctx.opts.interfaceCommand && ctx.opts.interfaceCommand(name);
    if (registerCommand) return registerCommand;
    m = /^(\w+)\.([^.]+)\.StandardCommand\.([^.]+)$/.exec(name);
    if (m) {
        var id = ctx.opts.refId && ctx.opts.refId(m[1] + '.' + m[2]);
        if (!id) return null;
        var tables = T(), commands = tables.OBJECT_COMMANDS[m[1]] || {};
        var code = tables.OPEN_COMMANDS[m[1]] === m[3] ? '0' :
            Object.keys(commands).find(function (key) { return commands[key] === m[3]; });
        return code === undefined ? null : [code, id];
    }
    /* a command of the configuration (Kind.Name.Command.X, a common command) or an object it opens: {0, id} by the configuration's build */
    var rid = ctx.opts.refId && ctx.opts.refId(name);
    if (rid) return ['0', rid];
    return null;
}

var COMMAND_INTERFACE_GROUPS = Object.fromEntries(Object.entries(FX._.CI_GROUPS).map(function (entry) { return [entry[1], entry[0]]; }));
var COMMAND_INTERFACE_TYPES = invert(T().CI_TYPES);
function commandInterfaceSection(section, ctx) {
    var items = kids(section, 'Item'), records = [];
    for (var i = 0; i < items.length; i++) {
        var item = items[i], name = text(item, 'Command'), type = COMMAND_INTERFACE_TYPES[text(item, 'Type')], group = text(item, 'CommandGroup');
        var index = text(item, 'Index') || '0', visible = kid(item, 'Visible');
        var where = 'CommandInterface.' + section.tag;
        var command = /^\d+$/.test(name) ? [name] : (ctx.opts.interfaceCommand && ctx.opts.interfaceCommand(name)) || commandRef(name, ctx);
        var groupId = group && (COMMAND_INTERFACE_GROUPS[group] || (ctx.opts.refId && ctx.opts.refId(group)) ||
            (/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(group) ? group : null));
        if (!command || typeof type !== 'string' || group && !groupId || !/^-?\d+$/.test(index)) {
            ctx.note(where + ': ' + name);
            return null;
        }
        var attr = text(item, 'Attribute');
        var path = attr ? dataPathCell(attr, ctx, where + '.Attribute') : ['0'];
        var visibility = rolesCell(visible, ctx, where + '.Visible');
        if (!path || !visibility) return null;
        var defaultVisible = text(item, 'DefaultVisible') === 'false' ? '0' : '1';
        records.push(['3', String(i), command, path, type, groupId ? ['0', groupId] : ['0'], index, defaultVisible, visibility]);
    }
    return ['0', String(records.length)].concat(records);
}

/* ---------------------------------------------------------------- attributes, commands */

var TYPE_DESCRIPTION = 'f5c65050-3bbb-11d5-b988-0050bae0a95d';
var SPREADSHEET_DOCUMENT = 'e603103e-a318-4edc-a014-b1c6cf94d49f';
var SPREADSHEET_NS = 'http://v8.1c.ru/8.2/data/spreadsheet';
/* an attribute, a column or a parameter without <Type> is a string of any length; an empty <Type/> is a value of any type */
function ownTypePattern(el, ctx, owner) {
    var type = kid(el, 'Type');
    return type ? typePattern(type, ctx, owner) : [S('Pattern'), [S('S')]];
}
function typePattern(el, ctx, owner) {
    if (!el) return [S('Pattern')];
    return ctx.opts.pattern(el, function (m) { ctx.note(owner + ': ' + m); });
}
function buildAttribute(el, ctx) {
    var cols = kid(el, 'Columns'), colList = cols ? kids(cols, 'Column') : [];
    var sk = skeleton('Attribute 9 ' + (colList.length ? 'columns' : 'plain'), ctx.notes);
    if (!sk) return null;
    var r = sk.c, name = el.attrs.name;
    r[1] = [el.attrs.id];
    r[3] = S(name);
    r[4] = kid(el, 'Title') ? localBlock(kid(el, 'Title')) : ['1', '0'];
    r[5] = ownTypePattern(el, ctx, 'Реквизит ' + name);
    ['View', 'Edit'].forEach(function (tag, i) {
        var roleSwitch = kid(el, tag);
        if (!roleSwitch) return;
        var value = rolesCell(roleSwitch, ctx, 'Реквизит ' + name + '.' + tag);
        if (value) r[6 + i] = value;
    });
    r[10] = text(el, 'MainAttribute') === 'true' ? '1' : '0';
    r[11] = text(el, 'SavedData') === 'true' ? '1' : '0';
    r[12] = text(el, 'FillCheck') === 'ShowError' ? '1' : '0';
    /* Save and UseAlways: {0, n, path…}, a path from the attribute ({0} the attribute itself) */
    r[9] = fieldList(kid(el, 'Save'), el, ctx);
    var list = ctx.dynamicLists.get(name), listSettings = null;
    r[8] = list ? ['0', '0'] : fieldList(kid(el, 'UseAlways'), el, ctx);
    el.kids.forEach(function (p) {
        if (p.tag === 'Settings' && p.attrs['xsi:type'] === 'DynamicList' && list) {
            listSettings = p;
            return;
        }
        if (p.tag === 'FunctionalOptions') { var fo = functionalOptionsCell(p, ctx, 'Реквизит ' + name); if (fo) r[15] = fo; return; }
        /* a value list keeps the type of its items in the property bag {0, 1, "ElementType", {"#", type description, pattern}} */
        if (p.tag === 'Settings' && p.attrs['xsi:type'] === 'v8:TypeDescription') { r[14] = ['0', '1', S('ElementType'), [S('#'), TYPE_DESCRIPTION, typePattern(p, ctx, 'Реквизит ' + name)]]; return; }
        if (p.tag === 'Settings' && writeSpreadsheetSettings(el, p, ctx, r)) return;
        if (p.tag === 'Settings' && writeChartSettings(el, p, ctx, r)) return;
        if (p.tag === 'Settings' && writePlannerSettings(el, p, ctx, r)) return;
        if (p.tag === 'Settings' && writeFlowchartSettings(el, p, ctx, r)) return;
        if (['Title', 'Type', 'View', 'Edit', 'MainAttribute', 'SavedData', 'FillCheck', 'Columns', 'Save', 'UseAlways'].indexOf(p.tag) < 0) ctx.note('Реквизит ' + name + '.' + p.tag + ' не переводится');
    });
    var colRec = function (col) {
        var cs = skeleton('Column 5', ctx.notes);
        if (!cs) return null;
        var x = cs.c;
        x[1] = col.attrs.id; x[3] = S(col.attrs.name);
        x[4] = kid(col, 'Title') ? localBlock(kid(col, 'Title')) : ['1', '0'];
        x[5] = ownTypePattern(col, ctx, 'Колонка ' + name + '.' + col.attrs.name);
        x[9] = text(col, 'FillCheck') === 'ShowError' ? '1' : '0';
        /* viewing and editing by roles in cells 6 and 7, as an attribute's (the export's rolesXml of a column) */
        ['View', 'Edit'].forEach(function (tag, i) {
            var roleSwitch = kid(col, tag), value = roleSwitch && rolesCell(roleSwitch, ctx, 'Колонка ' + col.attrs.name + '.' + tag);
            if (value) x[6 + i] = value;
        });
        col.kids.forEach(function (p) {
            if (p.tag === 'FunctionalOptions') { var fo = functionalOptionsCell(p, ctx, 'Колонка ' + name + '.' + col.attrs.name); if (fo) x[8] = fo; return; }
            if (['Title', 'Type', 'FillCheck', 'View', 'Edit'].indexOf(p.tag) < 0) ctx.note('Колонка ' + col.attrs.name + '.' + p.tag + ' не переводится');
        });
        return x;
    };
    var colRecs = colList.map(colRec).filter(Boolean);
    /* the columns the form adds to a table of the attribute: a group after the attributes, {0, the table's path, n, column…} */
    kids(cols, 'AdditionalColumns').forEach(function (ac) {
        var tp = dataPathCell(ac.attrs.table || '', ctx, 'Реквизит ' + name + ': AdditionalColumns');
        if (!tp) return;
        var acs = kids(ac, 'Column').map(colRec).filter(Boolean);
        ctx.addedGroups.push(['0', tp, String(acs.length)].concat(acs));
    });
    r[13] = String(colRecs.length);
    /* the columns of a typed collection as copyinfo paths {{column}, type, {column}} (8.5 resolves a field's path to a column through them) */
    var tp = r[5], tid = tp.length === 2 && Array.isArray(tp[1]) && tp[1][0] && tp[1][0].s === '#' ? tp[1][1] : null;
    /* only the columns a path uses (Designer's own build of АРМ_Менеджер: 12 of 22), put in when the paths are known */
    if (tid) colRecs.forEach(function (x) { ctx.typedColumns.push([name, x[1], tid]); });
    if (tid) ctx.attrTypeIds[name] = tid;
    var record = r.slice(0, 14).concat(colRecs, r.slice(14));
    if (listSettings) ctx.pendingListSettings.push({ attr: el, settings: listSettings, fields: list, record: record, index: 14 + colRecs.length });
    return record;
}
function nextDynamicFieldId(list, count) {
    if (!list.detachedIds) return String(count + 1);
    var id;
    do { id = String(list.nextFieldId++); } while (id === '10000000' || list.detachedIds.has(id));
    return id;
}
function dynamicFieldId(list, name) {
    if (name === 'DefaultPicture' || name === '10000000') return '10000000';
    if (!list.has(name)) list.set(name, nextDynamicFieldId(list, list.size));
    return list.get(name);
}
function escapeXml(value, attribute) {
    var escaped = String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return attribute === false ? escaped : escaped.replace(/"/g, '&quot;');
}
function writeSpreadsheetSettings(attr, settings, ctx, record) {
    var scope = Object.assign({}, ctx.attributeScope, attr.attrs, settings.attrs);
    var type = /^(?:([^:]+):)?SpreadsheetDocument$/.exec(settings.attrs['xsi:type'] || '');
    if (!type || scope[type[1] ? 'xmlns:' + type[1] : 'xmlns'] !== SPREADSHEET_NS) return false;
    function attributes(attrs) {
        return Object.keys(attrs).map(function (key) {
            return ' ' + key + '="' + escapeXml(attrs[key]) + '"';
        }).join('');
    }
    function element(node) {
        return '<' + node.name + attributes(node.attrs) + '>' + escapeXml(node.text, false) +
            node.kids.map(element).join('') + '</' + node.name + '>';
    }
    var namespaces = { xmlns: SPREADSHEET_NS };
    Object.keys(scope).forEach(function (key) {
        if (key.indexOf('xmlns:') === 0) namespaces[key] = scope[key];
    });
    try {
        if (!root.TemplateExport) throw new Error('Не загружен экспорт табличных документов.');
        var xml = '<document' + attributes(namespaces) + '>' + settings.kids.map(element).join('') + '</document>';
        var options = Object.assign({}, ctx.opts.templateReferences, { configuration: true, embedded: true });
        var tree = X.parse(root.TemplateExport.create(xml, options));
        record[14] = ['0', '1', S('Moxel'), [S('#'), SPREADSHEET_DOCUMENT, tree]];
    } catch (e) {
        ctx.note('Реквизит ' + attr.attrs.name + '.Settings: ' + e.message);
    }
    return true;
}
/* a planner attribute: {0, 1, "Planner", {"#", 43dc7f37…, {8, …}}} (web/v8-planner-xml.js) */
function writePlannerSettings(attr, settings, ctx, record) {
    var scope = Object.assign({}, ctx.attributeScope, attr.attrs, settings.attrs);
    var type = /^(?:([^:]+):)?Planner$/.exec(settings.attrs['xsi:type'] || '');
    if (!type || scope[type[1] ? 'xmlns:' + type[1] : 'xmlns'] !== 'http://v8.1c.ru/8.3/data/planner') return false;
    var PX = root.V8PlannerXml || (typeof require === 'function' ? require('./v8-planner-xml.js') : null);
    try {
        if (!PX) throw new Error('не загружен web/v8-planner-xml.js');
        var c83 = Object.assign({}, ctx, { opts: Object.assign({}, ctx.opts, { format: '83' }) });
        record[14] = ['0', '1', S('Planner'), PX.plannerValue(settings, { format: ctx.opts.format,
            color: function (v) { return colorCell(v, c83); }, font: function (a) { return fontCell(a, c83); } })];
    } catch (e) { ctx.note('Реквизит ' + attr.attrs.name + '.Settings: ' + e.message); }
    return true;
}

function writeFlowchartSettings(attr, settings, ctx, record) {
    var context = FX._.flowchartContext;
    var scope = Object.assign({}, ctx.attributeScope, attr.attrs, settings.attrs);
    var type = /^(?:([^:]+):)?FlowchartContextType$/.exec(settings.attrs['xsi:type'] || '');
    if (!type || scope[type[1] ? 'xmlns:' + type[1] : 'xmlns'] !== context.ns) return false;
    var allowed = ['backColor', 'enableGrid', 'drawGridMode', 'gridHorizontalStep', 'gridVerticalStep', 'bpUUID', 'useOutput', 'printPropItem', 'item'];
    var color = colorCell(text(settings, 'backColor'), ctx);
    var grid = Object.keys(context.grid).find(function (code) { return context.grid[code] === text(settings, 'drawGridMode'); });
    var enabled = text(settings, 'enableGrid'), x = text(settings, 'gridHorizontalStep'), y = text(settings, 'gridVerticalStep');
    var print = kids(settings, 'printPropItem').map(function (item) { return [text(item, 'key'), text(item, 'val')]; });
    if (!color || grid === undefined || !/^(true|false)$/.test(enabled) || !/^\d+$/.test(x) || !/^\d+$/.test(y) ||
        text(settings, 'bpUUID') !== NIL || text(settings, 'useOutput') !== 'Auto' ||
        settings.kids.some(function (item) { return !allowed.includes(item.tag); }) ||
        new Set(print.map(function (entry) { return entry[0]; })).size !== print.length ||
        print.some(function (entry) { return !/^\d+$/.test(entry[0]) || !/^-?\d+(?:\.\d+)?$/.test(entry[1]); })) {
        ctx.note('Реквизит ' + attr.attrs.name + '.Settings: неизвестные свойства графической схемы');
        return true;
    }
    var block = ['1', color, enabled === 'true' ? '1' : '0', x, y, grid, String(print.length)];
    print.sort(function (a, b) { return Number(a[0]) - Number(b[0]); }).forEach(function (entry) {
        block.push(entry[0], [S('N'), entry[1]]);
    });
    var items = kids(settings, 'item'), records = [];
    if (items.length) {
        var FC = root.V8FlowchartXml || (typeof require === 'function' ? require('./v8-flowchart-xml.js') : null);
        try {
            if (!FC) throw new Error('не загружен web/v8-flowchart-xml.js');
            records = FC.contextItemsTree(items, { color: function (value) { return colorCell(value, ctx); },
                font: function (attrs) { return fontCell(attrs, ctx); } });
        } catch (error) {
            ctx.note('Реквизит ' + attr.attrs.name + '.Settings: ' + error.message);
            return true;
        }
    }
    record[14] = ['0', '1', S('Flowchart'), [S('#'), context.id, ['5', [block], String(items.length)].concat(records, ['0'])]];
    return true;
}

/* a chart attribute keeps its chart in the property bag {0, 1, "Chart", {"#", 3543ef08…, {11}, chart}}: the chart is the one of a
 * spreadsheet drawing, so it is made by the spreadsheet's writer from a document holding only that drawing (Отчет_РентабельностьПродаж…) */
var CHART_VALUE = '3543ef08-3316-4f7e-9447-0cd0a1cbf1d5', CHART_NS = 'http://v8.1c.ru/8.2/data/chart', CHART_OBJECT = 'a8b97779-1a4b-4059-b09c-807f86d2a461';
/* a Gantt chart: the value {"#", 3a6e63bf…, {19…}} and, in a spreadsheet's drawing, the object e5fdc112… (web/template-export.js) */
var GANTT_VALUE = '3a6e63bf-16aa-42eb-b48c-2fff9670ad2f', GANTT_OBJECT = 'e5fdc112-5c84-4a16-9728-72b85692b6e2';
function writeChartSettings(attr, settings, ctx, record) {
    var scope = Object.assign({}, ctx.attributeScope, attr.attrs, settings.attrs);
    var type = /^(?:([^:]+):)?(Gantt)?Chart$/.exec(settings.attrs['xsi:type'] || '');
    if (!type || scope[type[1] ? 'xmlns:' + type[1] : 'xmlns'] !== CHART_NS) return false;
    var gantt = !!type[2];
    function attributes(attrs) { return Object.keys(attrs).map(function (key) { return ' ' + key + '="' + escapeXml(attrs[key]) + '"'; }).join(''); }
    function element(node) { return '<' + node.name + attributes(node.attrs) + '>' + escapeXml(node.text, false) + node.kids.map(element).join('') + '</' + node.name + '>'; }
    var namespaces = { xmlns: SPREADSHEET_NS };
    Object.keys(scope).forEach(function (key) { if (key.indexOf('xmlns:') === 0) namespaces[key] = scope[key]; });
    try {
        if (!root.TemplateExport) throw new Error('Не загружен экспорт табличных документов.');
        var xml = '<document' + attributes(namespaces) + '><drawing><drawingType>' + (gantt ? 'GanttChart' : 'Chart') + '</drawingType><id>1</id><beginRow>0</beginRow><beginRowOffset>0</beginRowOffset>' +
            '<endRow>1</endRow><endRowOffset>0</endRowOffset><beginColumn>0</beginColumn><beginColumnOffset>0</beginColumnOffset><endColumn>1</endColumn><endColumnOffset>0</endColumnOffset>' +
            '<object' + attributes(settings.attrs) + '>' + settings.kids.map(element).join('') + '</object></drawing></document>';
        var options = Object.assign({}, ctx.opts.templateReferences, { configuration: true, embedded: true });
        options.v854 = ctx.opts.v854;
        var tree = X.parse(root.TemplateExport.create(xml, options)), chart = null;
        (function find(a) {
            if (chart || !Array.isArray(a)) return;
            for (var i = 0; i + 1 < a.length; i++) if (a[i] === (gantt ? GANTT_OBJECT : CHART_OBJECT) && Array.isArray(a[i + 1]) && Array.isArray(a[i + 1][0]) && (gantt || a[i + 1][0][0] === '11')) { chart = a[i + 1]; return; }
            a.forEach(find);
        })(tree);
        if (!chart) throw new Error('диаграмма не найдена в документе');
        record[14] = gantt ? ['0', '1', S('GanttChart'), [S('#'), GANTT_VALUE].concat(chart)] : ['0', '1', S('Chart'), [S('#'), CHART_VALUE].concat(chart)];
    } catch (e) {
        ctx.note('Реквизит ' + attr.attrs.name + '.Settings: ' + e.message);
    }
    return true;
}
function dynamicListServerState(attr, settings, ctx) {
    var fields = kids(settings, 'Field'), calculated = kids(settings, 'CalculatedField'), parameters = kids(settings, 'Parameter');
    if (!fields.length && !calculated.length && !parameters.length) return null;
    function xml(node, depth, tag, extra, inherited) {
        var pad = '\t'.repeat(depth), name = tag || node.name, attrs = Object.assign({}, node.attrs, extra);
        var namespaces = Object.assign(Object.create(inherited || scope), attrs);
        var open = pad + '<' + name + Object.keys(attrs).map(function (k) { return ' ' + k + '="' + escapeXml(attrs[k]) + '"'; }).join('');
        if (!node.kids.length) {
            var type = /^([^:]+):Color$/.exec(attrs['xsi:type'] || ''), value = node.text;
            if (value && type && namespaces['xmlns:' + type[1]] === LIST_SETTINGS_NS.v8ui) value = storedStyleReference(value, ctx);
            return value ? open + '>' + escapeXml(value) + '</' + name + '>' : open + '/>';
        }
        return open + '>\r\n' + node.kids.map(function (k) { return xml(k, depth + 1, undefined, undefined, namespaces); }).join('\r\n') + '\r\n' + pad + '</' + name + '>';
    }
    function typeNode(node, root) {
        var name = text(node), id;
        if (node.tag === 'Type' || node.tag === 'TypeSet') id = ctx.opts.typeId && ctx.opts.typeId(name);
        if (!id && node.tag === 'TypeSet') {
            var sets = FX.typeTables.sets;
            id = Object.keys(sets).find(function (uuid) { return sets[uuid] === name; });
        }
        return Object.assign({}, node, {
            name: id ? 'TypeId' : node.tag,
            text: id || node.text,
            attrs: root ? Object.assign({}, node.attrs, { xmlns: 'http://v8.1c.ru/8.1/data/core' }) : node.attrs,
            kids: node.kids.map(function (child) { return typeNode(child, false); })
        });
    }
    /* the stored parameter's and calculated field's children are dcssch:-prefixed, the export writes them in the schema's default namespace */
    /* an element without a prefix inside a schema child inherits its namespace (useRestriction/condition): it is written dcssch: too */
    function schemaInherited(node) {
        return Object.assign({}, node, { kids: (node.kids || []).map(function (k) {
            if (!k || !k.tag || String(k.name || k.tag).indexOf(':') >= 0 || (k.attrs && k.attrs.xmlns !== undefined)) return k;
            return schemaInherited(Object.assign({}, k, { name: 'dcssch:' + k.tag }));
        }) });
    }
    function schemaChildren(node) {
        return Object.assign({}, node, { kids: node.kids.map(function (child) {
            var attrs = Object.assign({}, child.attrs);
            if (attrs.xmlns === 'http://v8.1c.ru/8.1/data-composition-system/schema') delete attrs.xmlns;
            var named = Object.assign({}, child, { name: 'dcssch:' + child.tag, attrs: attrs });
            if (child.tag !== 'valueType') return schemaInherited(named);
            return Object.assign(named, { kids: child.kids.map(function (type) { return typeNode(type, true); }) });
        }) });
    }
    function parameter(node) {
        return xml(schemaChildren(node), 1, 'Parameter', { 'xsi:type': 'dcssch:Parameter' });
    }
    // This XML is stored apart from the form. Its fields still use the prefixes
    // declared by the form, including in QName-valued attributes such as xsi:type.
    var scope = Object.assign({
        'xmlns:xs': 'http://www.w3.org/2001/XMLSchema',
        'xmlns:xsi': 'http://www.w3.org/2001/XMLSchema-instance',
        'xmlns:dcssch': 'http://v8.1c.ru/8.1/data-composition-system/schema',
        'xmlns:v8': 'http://v8.1c.ru/8.1/data/core',
        'xmlns:cfg': 'http://v8.1c.ru/8.1/data/enterprise/current-config'
    }, ctx.attributeScope, attr.attrs, settings.attrs);
    var declarations = Object.keys(scope).filter(function (key) { return key.indexOf('xmlns:') === 0; })
        .map(function (key) { return ' ' + key + '="' + escapeXml(scope[key]) + '"'; }).join('');
    var body = '\uFEFF<?xml version="1.0" encoding="UTF-8"?>\r\n' +
        '<UniversalListServerOnlyState xmlns=""' + declarations + '>\r\n' +
        fields.map(function (node) { return xml(schemaChildren(node), 1); }).concat(calculated.map(function (node) {
            return xml(schemaChildren(node), 1, 'ExpressionField', { 'xsi:type': 'dcssch:CalculatedField' });
        }), parameters.map(parameter)).join('\r\n') + '\r\n</UniversalListServerOnlyState>';
    return [S('S'), S(b64(encodeServerState(body)))];
}

function encodeServerState(body) {
    // The BOM begins in the envelope. The rest of the UTF-8 stream is carried in blocks.
    var data = new TextEncoder().encode(body).subarray(2), bytes = [0x41, 0xc1, 0x9a, 2, 0xef, 0xbb];
    for (var i = 0; i < data.length; i += 32768) {
        var chunk = data.subarray(i, i + 32768);
        if (chunk.length < 256) bytes.push(0x9a, chunk.length);
        else bytes.push(0x9b, chunk.length & 255, chunk.length >> 8);
        for (var j = 0; j < chunk.length; j++) bytes.push(chunk[j]);
    }
    bytes.push(32, 32);
    return new Uint8Array(bytes);
}
var LIST_VIRTUAL_CATEGORY = {
    AccumulationRegister: { Balance: '3', Turnovers: '4' },
    InformationRegister: { SliceLast: '3' },
    AccountingRegister: { RecordsWithExtDimensions: '3', Balance: '4' },
    Task: { TasksByExecutive: '2' }
};
var LIST_SETTINGS_PARTS = [
    ['filter', 'Filter', 'Filter', 'f6841c6b-6c71-4c82-ae9e-d08b49db326c', 'dfcece9d-5077-440b-b6b3-45a5cb4538eb'],
    ['dataParameters', 'DataParameters', 'DataParameterValues', '6217eee1-6289-49d2-9315-d87888cd2d62'],
    ['order', 'Order', 'Order', '11743ff3-2db3-4cfc-9404-90ed8209437f', '88619765-ccb3-46c6-ac52-38e9c992ebd4'],
    ['conditionalAppearance', 'Appearance', 'ConditionalAppearance', '93de27ad-a2d8-4b10-a82b-483c9b0648fe', 'b75fecce-942b-4aed-abc9-e6a02e460fb3']
];
var LIST_GROUP_SETTING_ID = '911b6018-f537-43e8-a417-da56b22f9aec';
var LIST_GROUP_ITEMS_TYPE = 'e2e2f2e9-e309-4212-9c70-3ab32dd93b4d';
var LIST_SETTINGS_NS = {
    dcsset: 'http://v8.1c.ru/8.1/data-composition-system/settings',
    dcscor: 'http://v8.1c.ru/8.1/data-composition-system/core',
    xs: 'http://www.w3.org/2001/XMLSchema',
    xsi: 'http://www.w3.org/2001/XMLSchema-instance',
    v8: 'http://v8.1c.ru/8.1/data/core',
    v8ui: 'http://v8.1c.ru/8.1/data/ui',
    ent: 'http://v8.1c.ru/8.1/data/enterprise',
    style: 'http://v8.1c.ru/8.1/data/ui/style',
    sys: 'http://v8.1c.ru/8.1/data/ui/fonts/system',
    web: 'http://v8.1c.ru/8.1/data/ui/colors/web',
    win: 'http://v8.1c.ru/8.1/data/ui/colors/windows',
    pal: 'http://v8.1c.ru/8.1/data/ui/colors/palette'
};
function storedStyleReference(value, ctx) {
    var id = value.indexOf('style:') === 0 && ctx.opts.styleId && ctx.opts.styleId(value.slice(6));
    return id ? '0:' + id : value;
}
function listSettingsPart(part, tag, type, defaultId, ctx, parentScope) {
    if (!part) return;
    if (defaultId && part.kids.length === 2 && text(part, 'viewMode') === 'Normal' && text(part, 'userSettingID') === defaultId) return;
    var rootScope = Object.assign({ '': LIST_SETTINGS_NS.dcsset }, LIST_SETTINGS_NS);
    function addDeclarations(scope, attrs) {
        Object.keys(attrs).forEach(function (key) {
            if (key.indexOf('xmlns:') === 0) scope[key.slice(6)] = attrs[key];
        });
        return scope;
    }
    addDeclarations(rootScope, Object.assign({}, parentScope, part.attrs));
    var rootNamespaces = { '': LIST_SETTINGS_NS.dcsset, xs: LIST_SETTINGS_NS.xs, xsi: LIST_SETTINGS_NS.xsi };
    function xmlns(prefix, uri) {
        return ' xmlns' + (prefix ? ':' + prefix : '') + '="' + escapeXml(uri) + '"';
    }
    function write(node, depth, inherited, current) {
        var scope = addDeclarations(Object.assign({}, inherited), node.attrs), declared = Object.assign({}, current), declarations = '';
        if (node.attrs.xmlns !== undefined) scope[''] = node.attrs.xmlns;
        function declare(prefix, uri) {
            if (!uri || declared[prefix] === uri) return;
            declared[prefix] = uri;
            declarations += xmlns(prefix, uri);
        }
        function prefixOf(name) { return name.indexOf(':') >= 0 ? name.split(':')[0] : ''; }
        var prefix = prefixOf(node.name), name = node.name, uri = scope[prefix];
        if (!prefix || uri === LIST_SETTINGS_NS.dcscor ||
            (uri === LIST_SETTINGS_NS.dcsset && declared[''] !== LIST_SETTINGS_NS.dcscor)) {
            declare('', uri || LIST_SETTINGS_NS.dcsset);
            name = node.tag;
        } else declare(prefix, uri);
        var qtype = node.attrs['xsi:type'] || '', value = node.text, isUi = scope[prefixOf(qtype)] === LIST_SETTINGS_NS.v8ui;
        var color = isUi && /:Color$/.test(qtype), font = isUi && /:Font$/.test(qtype);
        if (color) value = storedStyleReference(value, ctx);
        function declareValuePrefix(value) {
            var match = /^([\w.-]+):[\w.\p{L}-]+$/u.exec(value);
            if (match) declare(match[1], scope[match[1]]);
        }
        if (!node.kids.length) declareValuePrefix(value);
        var attrs = '', emptyPicture = !node.kids.length && !value && /:Picture$/.test(qtype) &&
            scope[prefixOf(qtype)] === 'http://v8.1c.ru/8.3/xcf/readable';
        if (emptyPicture) {
            /* an empty picture is stored as the platform's type under a generated prefix (ДО: xr:Picture → d5p1:Picture) */
            var uiPrefix = 'd' + (depth + 1) + 'p1';
            declare(uiPrefix, LIST_SETTINGS_NS.v8ui);
        }
        Object.keys(node.attrs).forEach(function (key) {
            if (key === 'xmlns' || key.indexOf('xmlns:') === 0) return;
            var val = node.attrs[key], ns = prefixOf(key);
            if (key === 'xsi:type' && emptyPicture) {
                if (ns) declare(ns, scope[ns]);
                attrs += ' ' + key + '="' + uiPrefix + ':Picture"';
                return;
            }
            if (ns) declare(ns, scope[ns]);
            if (key === 'ref' && font && node.attrs.kind === 'StyleItem') val = storedStyleReference(val, ctx);
            if (key === 'xsi:type' && declared[''] === LIST_SETTINGS_NS.dcsset && scope[prefixOf(val)] === declared['']) val = val.slice(val.indexOf(':') + 1);
            else if (key === 'xsi:type' || key === 'ref') declareValuePrefix(val);
            attrs += ' ' + key + '="' + escapeXml(val) + '"';
        });
        var pad = '\t'.repeat(depth), opening = pad + '<' + name + declarations + attrs;
        if (!node.kids.length) return value ? opening + '>' + escapeXml(value, false) + '</' + name + '>' : opening + '/>';
        return opening + '>\r\n' + node.kids.map(function (child) { return write(child, depth + 1, scope, declared); }).join('\r\n') +
            '\r\n' + pad + '</' + name + '>';
    }
    var root = '<' + tag + Object.keys(rootNamespaces).map(function (key) {
        return xmlns(key, rootNamespaces[key]);
    }).join('');
    var lines = ['\uFEFF<?xml version="1.0" encoding="UTF-8"?>'];
    if (!part.kids.length) lines.push(root + '/>');
    else lines.push.apply(lines, [root + '>'].concat(part.kids.map(function (child) { return write(child, 1, rootScope, rootNamespaces); }), '</' + tag + '>'));
    return [S('#'), type, { b64: b64(new TextEncoder().encode(lines.join('\r\n'))) }];
}
function legacyDynamicListDefaults() {
    var result = Object.create(null);
    LIST_SETTINGS_PARTS.forEach(function ([, name, rootName, type, defaultId]) {
        if (!defaultId) return;
        var kids = [['viewMode', 'Normal'], ['userSettingID', defaultId]].map(function ([tag, value]) {
            return { name: tag, tag: tag, text: value, attrs: {}, kids: [] };
        });
        result[name] = listSettingsPart({ kids: kids, attrs: {} }, rootName, type, null, { opts: {} });
    });
    result.Group = listSettingsPart({ kids: [], attrs: {} }, 'GroupItems', LIST_GROUP_ITEMS_TYPE, null, { opts: {} });
    result.GroupSelectedSettingId = [S('S'), S(LIST_GROUP_SETTING_ID)];
    result.GroupSelectedSettingViewMode = [S('N'), '0'];
    return result;
}
function expandEmptyDataParameters(part, settings) {
    if (!part || part.kids.length) return part;
    // An explicit empty block is exported when all stored settings are disabled empty references.
    var entries = kids(settings, 'Parameter').flatMap(function (parameter) {
        var types = kid(parameter, 'valueType')?.kids || [], name = text(parameter, 'name');
        if (!name || types.length !== 1 || types[0].tag !== 'Type' ||
            !/^cfg:\w+Ref\.[^<]+$/.test(text(types[0])) || text(parameter, 'valueListAllowed') === 'true') return [];
        return [{
            name: 'dcscor:item', tag: 'item', attrs: { 'xsi:type': 'dcsset:SettingsParameterValue' }, text: '', kids: [
                { name: 'dcscor:use', tag: 'use', attrs: {}, text: 'false', kids: [] },
                { name: 'dcscor:parameter', tag: 'parameter', attrs: {}, text: name, kids: [] },
                { name: 'dcscor:value', tag: 'value', attrs: { 'xsi:nil': 'true' }, text: '', kids: [] }
            ]
        }];
    });
    return entries.length ? Object.assign({}, part, { kids: entries }) : part;
}
function dynamicListSettings(attr, settings, fields, ctx) {
    // Left out, they are the platform's defaults: a list on a table read dynamically (ibcmd 8.3.27 and 8.5.1).
    var manual = text(settings, 'ManualQuery') || 'false', dynamic = text(settings, 'DynamicDataRead') || 'true';
    var main = text(settings, 'MainTable'), category = main ? '1' : '0', table = NIL;
    var owner = 'Реквизит ' + attr.attrs.name;
    if (main) {
        var raw = /^(\d+):([0-9a-f-]{36})$/.exec(main), parts = main.split('.');
        if (raw) { category = raw[1]; table = raw[2]; }
        else {
            var external = parts[0] === 'ExternalDataSource';
            var virtual = LIST_VIRTUAL_CATEGORY[parts[0]] || {};
            if (!external && parts.length === 3) category = virtual[parts[2]];
            table = ctx.opts.refId && ctx.opts.refId(external ? main : parts.slice(0, 2).join('.'));
        }
    }
    if (!category || !table || !/^(true|false)$/.test(manual) || !/^(true|false)$/.test(dynamic)) {
        ctx.note(owner + '.Settings: не распознана основная таблица или режим запроса ' + main);
        return null;
    }
    var out = ['0', '0'];
    function put(name, value) { out.push(S(name), value); }
    function bool(v) { return [S('B'), v ? '1' : '0']; }
    function num(v) { return [S('N'), v]; }
    function string(v) { return [S('S'), S(v)]; }
    var query = kid(settings, 'QueryText');
    if (manual === 'true' && dynamic === 'true' && query && ctx.opts.checkListQuery) {
        ctx.opts.checkListQuery(query.text).forEach(function ([table, field]) {
            var message = owner + '.QueryText: ' + (field === null ? 'таблица ' + table + ' недоступна' :
                'поле ' + field + ' отсутствует в таблице ' + table);
            if (ctx.opts.onQueryWarning) ctx.opts.onQueryWarning(message);
            else ctx.note(message);
        });
    }
    put('QueryText', string(query ? query.text : ''));
    put('MainTable', [S('#'), 'fc01b5df-97fe-449b-83d4-218a090e681e', table]);
    put('MainTableCategory', num(category));
    var keyNames = kids(settings, 'KeyField').map(function (k) { return text(k); });
    put('KeyType', num({ FieldValue: '1', RowKey: '2', RowNumber: '3' }[text(settings, 'KeyType')] || '0'));
    put('KeyFields', [S('#'), '51e7a0d2-530b-11d4-b98a-008048da3034', [String(keyNames.length)].concat(keyNames.map(function (n) { return [S('S'), S(n)]; }))]);
    put('DynamicalDataSelection', bool(dynamic === 'false'));
    put('AutoFillAvailableFields', bool(text(settings, 'AutoFillAvailableFields') !== 'false'));
    put('ManualQuery', bool(manual === 'true'));
    var prefix = attr.attrs.name + '.', required = [], secondaryNames = ctx.dynamicListAliases.get(fields), declaredFields = new Set();
    kids(settings, 'Field').concat(kids(settings, 'CalculatedField')).forEach(function (el) {
        var name = text(el, 'dataPath');
        if (name) {
            dynamicFieldId(fields, name);
            if (el.tag === 'Field') declaredFields.add(name);
        }
    });
    var always = kids(kid(attr, 'UseAlways'), 'Field').map(function (el) { return text(el); });
    var active = new Set(always.filter(function (entry) { return entry[0] !== '~'; })
        .map(function (entry) { return entry.split('~', 1)[0]; }));
    var displaced = new Map();
    always.forEach(function (entry) {
        var value = entry.replace(/^~/, '');
        var names = value.indexOf(prefix) === 0 ? value.slice(prefix.length).split('~' + prefix) : [];
        if (!names[0] || names.length > 2 || names.length === 2 && !names[1]) {
            ctx.note(owner + '.UseAlways: ' + value);
            return;
        }
        // The saved schema can keep a field whose inherited requirement points to its older ID.
        var savedOnly = ctx.opts.borrowed && manual === 'true' && declaredFields.has(names[0]);
        if (entry !== value && (active.has(prefix + names[0]) || names.length === 1 && savedOnly) &&
            names[0] !== 'DefaultPicture' && !DYNAMIC_LIST_PATH.has(names[0])) {
            displaced.set(value, names);
            if (names[1] && !secondaryNames.has(names[0])) secondaryNames.set(names[0], names[1]);
            return;
        }
        var member = names.length === 1 && !fields.has(names[0]) && DYNAMIC_LIST_PATH.get(names[0]);
        required.push(member || dynamicFieldId(fields, names[0]));
        if (names[1]) secondaryNames.set(names[0], names[1]);
        else if (names[0] === 'LineNumber' && manual === 'true' && dynamic === 'true' && entry === value) {
            secondaryNames.set(names[0], 'НомерСтроки');
        }
    });
    var index = 0;
    function writeField(id, name, secondary) {
        put('FieldsMapItemId' + index, num(id));
        put('FieldsMapItemName' + index, string(name));
        if (secondary) put('FieldsMapItemSecondaryName' + index, string(secondary));
        put('FiledsMapItemId' + index, num(id));
        put('FiledsMapItemName' + index, string(name));
        index++;
    }
    fields.forEach(function (id, name) { writeField(id, name, secondaryNames.get(name)); });
    displaced.forEach(function (names) {
        var id = nextDynamicFieldId(fields, index);
        writeField(id, names[0], names[1]);
        required.push(id);
    });
    var detached = ctx.detachedRequirements?.get(attr.attrs.id);
    if (detached) {
        detached.sort(function (a, b) { return a[2] - b[2]; }).forEach(function (row) {
            if (row[2] > required.length || required.includes(row[3])) throw new Error('Снимок UseAlways не соответствует форме.');
            required.splice(row[2], 0, row[3]);
        });
        ctx.detachedRequirements.delete(attr.attrs.id);
    }
    put('FieldsMapSecondaryNamesLoaded', bool(true));
    required.forEach(function (id, i) { put('ReqMapFieldId' + i, num(id)); });
    if (ctx.absentListAutoSave?.delete(attr.attrs.id)) {
        if (kid(settings, 'AutoSaveUserSettings')) throw new Error('Снимок настроек списка не соответствует AutoSaveUserSettings.');
    } else put('AutoSaveUserSettings', bool(text(settings, 'AutoSaveUserSettings') !== 'false'));
    settings.kids.forEach(function (el) {
        if (['ManualQuery', 'DynamicDataRead', 'MainTable', 'QueryText', 'AutoFillAvailableFields',
            'AutoSaveUserSettings', 'GetInvisibleFieldPresentations', 'ListSettings', 'Field', 'CalculatedField', 'Parameter', 'KeyType', 'KeyField'].indexOf(el.tag) < 0) ctx.note(owner + '.Settings.' + el.tag + ' не переводится');
    });
    var listSettings = kid(settings, 'ListSettings');
    // Every export names ManualQuery; settings written by hand without either part are empty ones for the platform.
    if (!listSettings && !kid(settings, 'ManualQuery')) listSettings = { name: 'ListSettings', tag: 'ListSettings', attrs: {}, text: '', kids: [] };
    var listScope = Object.assign({}, ctx.attributeScope, attr.attrs, settings.attrs, listSettings && listSettings.attrs);
    var emptyPart = { kids: [], attrs: {} }, partValues = {};
    LIST_SETTINGS_PARTS.forEach(function (part) {
        var source = kid(listSettings, part[0]) || (listSettings && part[4] ? emptyPart : null);
        if (part[0] === 'dataParameters') source = expandEmptyDataParameters(source, settings);
        var value = listSettingsPart(source, part[2], part[3], part[4], ctx, listScope);
        if (value) partValues[part[1]] = value;
    });
    if (partValues.Filter) put('Filter', partValues.Filter);
    if (partValues.Order) put('Order', partValues.Order);
    if (listSettings) {
        var groups = kids(listSettings, 'item'), group = groups.length === 1 ? groups[0] : null;
        var groupItems = group && /(?:^|:)StructureItemGroup$/.test(group.attrs['xsi:type'] || '') &&
            group.kids.length === 1 && kid(group, 'groupItems');
        /* each next field as a grouping nested in the one before: the list keeps them in one list (the export's nesting) */
        if (group && !groupItems && /(?:^|:)StructureItemGroup$/.test(group.attrs['xsi:type'] || '')) {
            var flat = [], g = group, first = null;
            while (g) {
                var gi = kid(g, 'groupItems'), inner = kids(g, 'item');
                if (!gi || g.kids.length !== 1 + inner.length || inner.length > 1) { flat = null; break; }
                first = first || gi;
                flat = flat.concat(kids(gi, 'item'));
                g = inner[0] && /(?:^|:)StructureItemGroup$/.test(inner[0].attrs['xsi:type'] || '') ? inner[0] : inner.length ? (flat = null, null) : null;
                if (!flat) break;
            }
            if (flat && first) groupItems = Object.assign({}, first, { kids: flat });
        }
        var view = text(listSettings, 'itemsViewMode'), groupId = text(listSettings, 'itemsUserSettingID');
        var presentation = kid(listSettings, 'itemsUserSettingPresentation');
        if (view && view !== 'Normal') ctx.note(owner + '.Settings.ListSettings.itemsViewMode: ' + view);
        if (groupItems || presentation || view !== 'Normal' || groupId !== LIST_GROUP_SETTING_ID) {
            put('GroupSelectedSettingId', string(groupId));
            put('GroupSelectedSettingViewMode', num(view === 'Normal' ? '0' : '1'));
            put('Group', listSettingsPart(groupItems || emptyPart, 'GroupItems', LIST_GROUP_ITEMS_TYPE, null, ctx, listScope));
            var localized = kids(presentation, 'item'), labels = [String(localized.length)];
            localized.forEach(function (item) { labels.push(S(text(item, 'lang')), S(kid(item, 'content') ? kid(item, 'content').text : '')); });
            put('GroupSelectedSettingPresentation', [S('#'), '87024738-fc2a-4436-ada1-df79d395c424', labels]);
        }
        listSettings.kids.forEach(function (el) {
            if (el.tag === 'itemsViewMode' || el.tag === 'itemsUserSettingID' || el === presentation || (el === group && groupItems) ||
                LIST_SETTINGS_PARTS.some(function (p) { return p[0] === el.tag; })) return;
            ctx.note(owner + '.Settings.ListSettings.' + el.tag + ' не переводится');
        });
    }
    // the platform writes the parts in this order: Filter, Order, grouping, Appearance, then the server state and DataParameters
    if (partValues.Appearance) put('Appearance', partValues.Appearance);
    put('GetInvisibleFieldPresentations', bool(text(settings, 'GetInvisibleFieldPresentations') !== 'false'));
    var state = dynamicListServerState(attr, settings, ctx);
    if (state) {
        put('ServerState', state);
        ctx.hasDynamicListServerState = true;
    }
    if (partValues.DataParameters) put('DataParameters', partValues.DataParameters);
    out[1] = String((out.length - 2) / 2);
    return out;
}
function functionalOptionsCell(el, ctx, owner) {
    var items = kids(el, 'Item'), out = ['0', String(items.length)];
    for (var i = 0; i < items.length; i++) {
        /* an option the extension does not have: its id as the export wrote it */
        var name = text(items[i]), id = name === '' ? NIL : UUID.test(name) ? name : ctx.opts.refId && ctx.opts.refId(name);
        if (!id) { ctx.note(owner + '.FunctionalOptions: ' + name); return null; }
        out.push(id);
    }
    return out;
}
function fieldList(el, attr, ctx) {
    var out = ['0', '0'];
    kids(el, 'Field').forEach(function (f) {
        var path = text(f), own = attr.attrs.name;
        if (path === own) { out.push(['0']); return; }
        var full = dataPathCell(path, ctx, 'Реквизит ' + own);
        if (!full || String(full[1][0]) !== String(attr.attrs.id)) { if (full) ctx.note('Реквизит ' + own + ': поле ' + path); return; }
        out.push([String(+full[0] - 1)].concat(full.slice(2)));
    });
    out[1] = String(out.length - 2);
    return out;
}
function rolesCell(el, ctx, where) {
    var common = text(el, 'Common') || 'true', entries = kids(el, 'Value');
    if (common !== 'true' && common !== 'false') { ctx.note(where + ': ' + common); return null; }
    var b = ['0', [S('B'), common === 'true' ? '1' : '0'], String(entries.length)];
    for (var i = 0; i < entries.length; i++) {
        var name = entries[i].attrs.name, value = text(entries[i]);
        var id = name === '' ? NIL : UUID.test(name || '') ? name : ctx.opts.refId && ctx.opts.refId(name);
        if (!id || (value !== 'true' && value !== 'false')) { ctx.note(where + ': роль ' + name); return null; }
        b.push(id, [S('B'), value === 'true' ? '1' : '0']);
    }
    return ['0', b];
}
function buildCommand(el, ctx) {
    /* 8.3.27 too where the command keeps the use of the selected rows (БСП: 401 commands) */
    var sk = skeleton((FMT === '85' || kid(el, 'SelectedRowsUse')) && SK[FMT + ' Command 11'] ? 'Command 11' : 'Command 9', ctx.notes);
    if (!sk) return null;
    var r = sk.c, name = el.attrs.name;
    r[1] = [el.attrs.id, COMMAND];
    r[2] = S(name);
    r[3] = kid(el, 'Title') ? localBlock(kid(el, 'Title')) : ['1', '0'];
    r[4] = kid(el, 'ToolTip') ? localBlock(kid(el, 'ToolTip')) : ['1', '0'];
    var use = kid(el, 'Use'), rights = use && rolesCell(use, ctx, 'Команда ' + name + '.Use');
    if (rights) r[5] = rights;
    r[8] = S(text(el, 'Action'));
    r[9] = { Text: '0', Picture: '1', TextPicture: '2' }[text(el, 'Representation')] || '3';
    r[10] = text(el, 'ModifiesSavedData') === 'true' ? '1' : '0';
    r[18] = text(el, 'CurrentRowUse') === 'DontUse' ? '1' : text(el, 'CurrentRowUse') === 'Use' ? '0' : '2';
    r[19] = { Create: '1', Finish: '2' }[text(el, 'ActionPurpose')] || '0';
    var selected = { Use: '1', DontUse: '2' }[text(el, 'SelectedRowsUse')];
    var storesSelectedRows = r[0] === '11' && r.length === 21;
    if (storesSelectedRows) r[20] = selected || '0';
    el.kids.forEach(function (p) {
        if (p.tag === 'FunctionalOptions') { var fo = functionalOptionsCell(p, ctx, 'Команда ' + name); if (fo) r[12] = fo; return; }
        if (p.tag === 'Picture') { var pc = pictureCell(p, 'Commands/' + name + '/', ctx, 'Команда ' + name); if (pc) r[7] = pc; return; }
        /* the table the command is bound to: its item id in cell 14 (an id the form lacks: id:<form source>) */
        if (p.tag === 'AssociatedTableElementId') { var at = ctx.allItemIds[text(p)], am = /^(\d+):/.exec(text(p)); if (at !== undefined || am) r[14] = String(at !== undefined ? at : am[1]); else ctx.note('Команда ' + name + '.AssociatedTableElementId ' + text(p)); return; }
        if (p.tag === 'Shortcut') { var sc = shortcutCell(text(p)); if (sc) r[6] = sc; else ctx.note('Команда ' + name + '.Shortcut ' + text(p)); return; }
        if (p.tag === 'SelectedRowsUse' && storesSelectedRows && selected) return;
        if (['Title', 'ToolTip', 'Use', 'Action', 'Representation', 'ModifiesSavedData', 'CurrentRowUse', 'ActionPurpose'].indexOf(p.tag) < 0) ctx.note('Команда ' + name + '.' + p.tag + ' не переводится');
    });
    /* a command of a borrowed form joins the base's handler: 15 = 1 (before or instead, 16 = 2 instead), 15 = 2 with the handler after it
     * as the pair {handler, 1} put in at 17 (РасширениеКонфигурации: ИПРрк_…Вместо {…,1,2,0,2}, ИПРрк_…После {…,2,0,"…",1,0,2}) */
    var actions = kids(el, 'Action');
    if (actions.length === 2 && actions.every(function (a) { return !a.attrs.callType; }) && r.length >= 19) {
        // A merged configuration exports the original and appended handlers without call types.
        r[15] = '2';
        r[16] = '0';
        r.splice(17, 0, S(actions[1].text || ''), '1');
    } else if (actions.some(function (a) { return a.attrs.callType; })) {
        var first = actions.filter(function (a) { return a.attrs.callType === 'Before' || a.attrs.callType === 'Override'; })[0];
        var after = actions.filter(function (a) { return a.attrs.callType === 'After'; })[0];
        if (r.length < 19) ctx.note('Команда ' + name + ': запись без ячеек присоединения обработчика');
        else {
            r[8] = S(first ? first.text || '' : '');
            r[15] = after ? '2' : '1';
            r[16] = first && first.attrs.callType === 'Override' ? '2' : '0';
            if (after) r.splice(17, 0, S(after.text || ''), '1');
        }
    }
    return r;
}

/* Ctrl+Alt+Shift+key → {0, key code, modifiers: 4 Shift, 8 Ctrl, 16 Alt} (the reverse of the export's shortcutText) */
function shortcutCell(v) {
    var value = String(v), prefix = /^(?:(?:Ctrl|Alt|Shift)\+)*/.exec(value)[0], key = value.slice(prefix.length), m = 0, k;
    if (prefix.includes('Shift+')) m |= 4;
    if (prefix.includes('Ctrl+')) m |= 8;
    if (prefix.includes('Alt+')) m |= 16;
    var named = T().SHORTCUT_KEYS, num = /^Num ([0-9*+./-])$/.exec(key);
    if (Object.hasOwn(named, key)) k = named[key];
    else if (/^[A-Z0-9]$/.test(key)) k = key.charCodeAt(0);
    else if (/^F([1-9]|1[0-2])$/.test(key)) k = 111 + +key.slice(1);
    else if (num) k = /[0-9]/.test(num[1]) ? 96 + +num[1] : 106 + '*+ -./'.indexOf(num[1]);
    return k ? ['0', String(k), String(m)] : null;
}
/* ---------------------------------------------------------------- excluded commands {n, ids}: of a table (cell 56) by the table's ids,
 * of the form (cell 20) by the main attribute's commands */
function commandSetList(el, ctx, kind, dataPath) {
    var names = kids(el, 'ExcludedCommand').map(function (e) { return text(e); }), ids = [], t = T();
    /* an adopted form without its attributes: commands of a dynamic list tell its main attribute (РасширениеКонфигурации: ФормаСпискаДокументов) */
    var guessed = kind === 'form' && !ctx.mainType && names.some(function (n) { return /DynamicList/.test(n); });
    if (guessed) ctx.mainType = 'cfg:DynamicList';
    var preferred = kind === 'form' ? formCommandAliases(ctx, false) : {};
    if (guessed) {
        ctx.mainType = undefined;
        /* the list of the form's own document */
        if (/^Document\./.test(ctx.opts.objectName || '')) preferred.Post = ['4c569466-1af5-4fc1-9b63-7bf6493097bf'];
    }
    if (kind === 'SpreadSheetDocumentField') {
        var commands = ITEM_COMMAND_IDS[kind];
        Object.keys(commands).forEach(function (name) { preferred[name] = [commands[name]]; });
    }
    if (kind === 'table') {
        var attr = dataPath.split(/[.\[]/, 1)[0];
        var type = ctx.attrTypes[attr], isList = type === 'cfg:DynamicList';
        var currentRow = CURRENT_ROW_PATH.exec(dataPath), nestedTable = currentRow && ctx.tablePaths.has(currentRow[2]);
        if (Object.hasOwn(ctx.attrIds, attr) && !isList || nestedTable) {
            preferred.OutputList = ['49602716-fea6-497f-8047-726404038857'];
        }
        if (Object.hasOwn(ctx.attrIds, attr) && (!isList || ctx.listMainKinds.get(attr) === 'InformationRegister') || nestedTable) {
            preferred.Delete = ['8d772f97-c0ef-47c0-9cb0-efea28c61341'];
        }
        if (type === 'dcsset:SettingsComposer' || composerAvailableTable(dataPath, ctx)) preferred.Choose = ['d77e5787-b130-4355-8f8f-01ecec82f843'];
        if (FX._.isComposerStructureTable(dataPath, type)) preferred.Ungroup = [t.COMPOSER_UNGROUP_COMMAND];
    }
    var byName = {}, add = function (m) { Object.keys(m || {}).forEach(function (u) { if (!byName[m[u]]) byName[m[u]] = u; }); };
    if (kind === 'table') add(t.TABLE_COMMANDS);
    else {
        add(t.FIELD_COMMANDS[kind]);
        add(NAMES.commands);
        add(t.EXTRA_COMMANDS);
        if (kind === 'form') { add(t.LEARNED_COMMANDS); add(t.TABLE_COMMANDS); }
        if (kind === 'SpreadSheetDocumentField' || kind === 'FormattedDocumentField') add(t.LEARNED_COMMANDS);
    }
    Object.keys(preferred).forEach(function (name) { byName[name] = preferred[name][0]; });
    for (var i = 0; i < names.length; i++) {
        if (!byName[names[i]]) {
            var owner = kind === 'table' ? 'Table' : kind === 'form' ? 'Form' : kind;
            ctx.note(owner + '.CommandSet ' + names[i]);
            return null;
        }
        if (kind === 'SpreadSheetDocumentField' && names[i] === 'FormattedString') {
            // The platform excludes both internal commands for this XML name.
            var fieldCommands = t.FIELD_COMMANDS[kind];
            ids.push.apply(ids, Object.keys(fieldCommands).filter(function (id) { return fieldCommands[id] === 'FormattedString'; }));
        } else ids.push(byName[names[i]]);
    }
    return [String(ids.length)].concat(ids.sort());
}

/* ---------------------------------------------------------------- the form's conditional appearance: a settings document in the
 * last cell of the attribute list, before it the attributes it refers to {n, {id}…} and those of the items it formats */
var SETTINGS_ROOT = {
    '83': '<Settings xmlns="http://v8.1c.ru/8.1/data-composition-system/settings" xmlns:dcscor="http://v8.1c.ru/8.1/data-composition-system/core" xmlns:style="http://v8.1c.ru/8.1/data/ui/style" xmlns:sys="http://v8.1c.ru/8.1/data/ui/fonts/system" xmlns:v8="http://v8.1c.ru/8.1/data/core" xmlns:v8ui="http://v8.1c.ru/8.1/data/ui" xmlns:web="http://v8.1c.ru/8.1/data/ui/colors/web" xmlns:win="http://v8.1c.ru/8.1/data/ui/colors/windows" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">',
    '85': '<Settings xmlns="http://v8.1c.ru/8.1/data-composition-system/settings" xmlns:dcscor="http://v8.1c.ru/8.1/data-composition-system/core" xmlns:pal="http://v8.1c.ru/8.1/data/ui/colors/palette" xmlns:style="http://v8.1c.ru/8.1/data/ui/style" xmlns:sys="http://v8.1c.ru/8.1/data/ui/fonts/system" xmlns:v8="http://v8.1c.ru/8.1/data/core" xmlns:v8ui="http://v8.1c.ru/8.1/data/ui" xmlns:web="http://v8.1c.ru/8.1/data/ui/colors/web" xmlns:win="http://v8.1c.ru/8.1/data/ui/colors/windows" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">'
};
function emptyFormSettings(format, outputParameters) {
    var root = SETTINGS_ROOT[format];
    var xml = '\ufeff<?xml version="1.0" encoding="UTF-8"?>\r\n' +
        (outputParameters ? root + '\r\n\t<outputParameters/>\r\n</Settings>' : root.replace(/>$/, '/>'));
    return { b64: b64(typeof TextEncoder === 'function' ? new TextEncoder().encode(xml) : Buffer.from(xml, 'utf8')) };
}
/* the elements of a source as the export lays them out: one to a line, a tab for a level; the text of a value is kept */
function exportLines(source, depth) {
    var tokens = source.replace(/<!--[\s\S]*?-->/g, '').match(/<[^>]*>|[^<]+/g) || [], out = [];
    for (var i = 0; i < tokens.length; i++) {
        var token = tokens[i], next = tokens[i + 1] || '', after = tokens[i + 2] || '';
        if (token.charAt(0) !== '<') continue;
        if (token.charAt(1) === '/') { out.push('\t'.repeat(--depth) + token); continue; }
        var line = '\t'.repeat(depth);
        if (/\/>$/.test(token)) out.push(line + token);
        else if (next.slice(0, 2) === '</') { out.push(line + token.replace(/\s*>$/, '/>')); i++; }
        else if (next.charAt(0) !== '<' && after.slice(0, 2) === '</') { out.push(line + token + next + after); i += 2; }
        else { out.push(line + token); depth++; }
    }
    return out.join('\r\n');
}
function formAppearance(xml, ctx) {
    /* a base form (BaseForm of an adopted one) is cut out of its form one level deeper (РасширениеКонфигурации: 16 base forms lost it) */
    var m = /\n(\t\t\t?)<ConditionalAppearance>\r?\n([\s\S]*?)\r?\n\1<\/ConditionalAppearance>/.exec(xml), deeper = m ? m[1].slice(2) : '';
    /* a source laid out otherwise than the export (in one line, with spaces) says the same: its lines are made anew */
    if (xml.indexOf('<ConditionalAppearance') >= 0 && (!m || m[2].split(/\r?\n/).some(function (l, i) { return />[ \t]*<(?!\/)/.test(l) || /^\t* /.test(l) || !i && !/^\t\t\t/.test(l); }))) {
        xml = xml.replace(/^\ufeff/, ''); /* the parser counts from after the mark */
        var spans = new WeakMap(), doc0 = ctx.opts.parseXml(xml, spans), form = doc0 && doc0.tag === 'Form' ? doc0 : kid(doc0, 'Form');
        var element = kid(kid(form, 'Attributes'), 'ConditionalAppearance'), at = element && element.kids.length && spans.get(element);
        deeper = '';
        m = at ? ['', '\t\t', exportLines(xml.slice(at.openEnd, at.closeStart), 3)] : null;
    }
    var fmt = ctx.opts.format === '85' ? '85' : '83';
    /* without an appearance the document is there all the same (every form of the corpora has it; the platform refuses the form
     * without it): 8.3 with the empty output parameters, 8.5 an empty root */
    if (!m) return ['0', '0', emptyFormSettings(fmt, fmt === '83')];
    var lines = m[2].split(/\r?\n/).map(function (l) {
        l = l.replace(/(xsi:type="v8ui:Color">)(style:[^<]+)</, function (_, start, value) {
            return start + storedStyleReference(value, ctx) + '<';
        });
        if (/xsi:type="v8ui:Font"/.test(l) && /kind="StyleItem"/.test(l)) {
            l = l.replace(/ref="(style:[^"]+)"/, function (_, value) {
                return 'ref="' + storedStyleReference(value, ctx) + '"';
            });
        }
        if (deeper && l.indexOf(deeper) === 0) l = l.slice(deeper.length);
        /* a type of a prefix the stored root lacks (lf:TableCellMarkType, ДО) declares it on its element, as the platform stores it;
           undeclared, the document is a broken stream */
        /* an empty picture is stored as the platform's type (ДО: <dcscor:value xsi:type="xr:Picture"/> → v8ui:Picture) */
        l = l.replace(/xsi:type="xr:Picture"\/>$/, 'xsi:type="v8ui:Picture"/>');
        var tp = /^(\s*<[\w:]+)( [^>]*?)?xsi:type="(\w+):/.exec(l);
        if (tp && tp[3] !== 'dcsset' && SETTINGS_ROOT[fmt].indexOf(' xmlns:' + tp[3] + '="') < 0 && l.indexOf(' xmlns:' + tp[3] + '="') < 0) {
            var decl = new RegExp(' xmlns:' + tp[3] + '="([^"]*)"').exec(xml.slice(0, xml.indexOf('>', xml.indexOf('<Form')) + 1));
            if (decl) l = tp[1] + ' xmlns:' + tp[3] + '="' + decl[1] + '"' + l.slice(tp[1].length);
        }
        return '\t\t' + l.replace(/^\t\t\t/, '').replace(/<(\/?)dcsset:/g, '<$1').replace(/xsi:type="dcsset:/g, 'xsi:type="');
    });
    /* 8.3 writes the empty output parameters after it, 8.5 does not */
    var doc = '\ufeff<?xml version="1.0" encoding="UTF-8"?>\r\n' + SETTINGS_ROOT[fmt] + '\r\n\t<conditionalAppearance>\r\n' + lines.join('\r\n') +
        '\r\n\t</conditionalAppearance>\r\n' + (fmt === '83' ? '\t<outputParameters/>\r\n' : '') + '</Settings>';
    /* the fields its filters name, each once in order of appearance: name, name again (empty when the path does not resolve),
     * the path's cells and the attribute it goes through ({0} for an attribute itself) */
    var fields = [], quiet = Object.create(ctx);
    quiet.note = function () {};
    m[2].split(/\r?\n/).forEach(function (l) {
        var v = /xsi:type="dcscor:Field">([^<]*)</.exec(l);
        if (v && fields.indexOf(v[1]) < 0) fields.push(v[1]);
    });
    var out = ['0', String(fields.length)];
    fields.forEach(function (fld) {
        var cells = dataPathCell(fld, quiet, '');
        if (!cells) { out.push(S(fld), S(''), ['0'], ['0']); return; }
        out.push(S(fld), S(fld), cells, +cells[0] > 1 ? ['1', cells[1]] : ['0']);
    });
    var bytes = typeof TextEncoder === 'function' ? new TextEncoder().encode(doc) : Buffer.from(doc, 'utf8');
    out.push({ b64: b64(bytes) });
    return out;
}

/* a table's row picture {1, {column}}: a column of the table's attribute, its default picture (10000000), a column of a value list */
var VALUE_LIST_COLUMN = { Value: '0', Presentation: '1', Check: '2', Picture: '3', ValueType: '-1' };
var GANTT_COLUMN = { Point: '0', Text: '1' };
function rowPicturePath(v, tablePath, ctx) {
    /* a table without a data path: the column's code as it is */
    if (/^\d+$/.test(v) && !tablePath) return ['1', [v]];
    if (!tablePath && ctx.opts.v854 && ctx.opts.parentAttributeIds && Object.hasOwn(ctx.opts.parentAttributeIds, v)) {
        return dataPathCell(v, ctx, 'Table.RowPictureDataPath');
    }
    var raw = /^(\d+)\/(\d+)$/.exec(v);
    if (raw && (String(ctx.attrIds[tablePath]) === raw[1] || tablePath === raw[1])) return ['1', [raw[2]]];
    var m = /^~?([^./]+)[./](.+)$/.exec(v);
    if (!m) return null;
    if (m[2] === '10000000' || m[2] === 'DefaultPicture') return ['1', ['10000000']];
    var list = ctx.dynamicLists.get(m[1]);
    if (list) return ['1', [dynamicFieldId(list, m[2])]];
    var cols = ctx.columnIds[m[1]];
    if (cols && cols[m[2]] !== undefined) { ctx.usedColumns[m[1] + '|' + cols[m[2]]] = 1; return ['1', [cols[m[2]]]]; }
    if (VALUE_LIST_COLUMN[m[2]] !== undefined) { ctx.listColumns.push([m[1], VALUE_LIST_COLUMN[m[2]]]); return ['1', [VALUE_LIST_COLUMN[m[2]]]]; }
    if (tablePath && (v.startsWith(tablePath + '.') || v.startsWith(tablePath + '['))) {
        var base = dataPathCell(tablePath, ctx, 'Table.RowPictureDataPath');
        var full = dataPathCell(v, ctx, 'Table.RowPictureDataPath');
        if (base && full && +full[0] > +base[0]) return [String(+full[0] - +base[0])].concat(full.slice(+base[0] + 1));
    }
    return null;
}

/* ---------------------------------------------------------------- a choice list of a field (cell 1 of its block 39):
 * {3, n, ("", {"#", choice item, {0, 1, value, type, ref, presentation}})×n, ({0, picture})×n} */
var CHOICE_ITEM = '0e704aa2-07bd-48b9-8223-a0212c4d5fc2', EMPTY_PICTURE = ['4', '0', ['0'], { s: '' }, '-1', '-1', '1', '0', { s: '' }];
/* <Value xsi:type="xs:string">…</Value> → {"S", "…"}; nil → {"U"} */
function typedLiteral(v) {
    if (!v) return null;
    if (v.attrs['xsi:nil'] === 'true') return [S('U')];
    var t = v.attrs['xsi:type'], x = v.text || '';
    if (t === 'xs:string') return [S('S'), S(x)];
    if (t === 'xs:decimal') return [S('N'), x.trim()];
    if (t === 'xs:boolean') return [S('B'), x.trim() === 'true' ? '1' : '0'];
    if (t === 'xs:dateTime') {
        var date = choiceDateCell(x.trim());
        return date ? [S('D'), date] : null;
    }
    if (t === 'v8:StandardPeriod') {
        var codes = T().STANDARD_PERIOD_VARIANTS;
        var variant = codes.indexOf(text(v, 'variant'));
        var start = choiceDateCell(text(v, 'startDate') || '0001-01-01T00:00:00');
        var end = choiceDateCell(text(v, 'endDate') || '0001-01-01T00:00:00');
        return variant >= 0 && start && end ? [S('#'), STANDARD_PERIOD_TYPE, [String(variant), start, end]] : null;
    }
    if (t === 'xr:ValueList') {
        var types = T(), items = kids(v, 'Item'), rows = [String(items.length)];
        for (var i = 0; i < items.length; i++) {
            var item = items[i], value = typedLiteral(kid(item, 'Value'));
            var checked = text(item, 'CheckState') || '0', presentation = kid(item, 'Presentation');
            if (!value || !/^\d+$/.test(checked)) return null;
            var picture = clone(EMPTY_PICTURE);
            picture[6] = '0';
            rows.push([types.VALUE_LIST_ITEM, [S(presentation ? presentation.text || '' : ''), checked, value, picture, String(i), '0', S('')]]);
        }
        return [S('#'), types.VALUE_LIST_TYPE, ['6', types.VALUE_LIST_ITEM, '0', '0', rows, [S('Pattern')], '0', String(items.length - 1)]];
    }
    /* a value of a system enumeration (ent:AccountType: БСП ФормаСчета): its type and code */
    var se = T().SYSTEM_ENUM_VALUES || {}, seType = Object.keys(se).filter(function (u) { return se[u].type === t; })[0];
    var code = seType && Object.keys(se[seType].values).find(function (k) { return se[seType].values[k] === x.trim(); });
    if (code !== undefined) return [S('#'), seType, code];
    return null;
}
function choiceDateCell(value) {
    return /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/.test(value) ? value.replace(/[-T:]/g, '') : null;
}
function choiceListCell(el, ctx, owner, itemName) {
    var items = kids(el, 'Item'), out = ['3', String(items.length)];
    for (var i = 0; i < items.length; i++) {
        var w = kid(items[i], 'Value'), value = choiceValueCell(w, ctx);
        if (!value) {
            var wv = kid(w, 'Value');
            ctx.note(owner + '.ChoiceList ' + (wv ? wv.attrs['xsi:type'] : '?'));
            return null;
        }
        var picture = kid(w, 'Picture');
        if (picture) {
            var cell = pictureCell(picture, 'Items/' + itemName + '/', ctx, owner + '.ChoiceList.Picture');
            if (!cell) return null;
            value.push(cell);
        }
        /* the platform writes every item at version 1 with its picture, an empty one too (УНФ 8.5, БСП: 7 600 items) */
        else value.push(clone(EMPTY_PICTURE));
        value[0] = '1';
        out.push(S(''), [S('#'), CHOICE_ITEM, value]);
    }
    items.forEach(function () { out.push(['0', clone(EMPTY_PICTURE)]); });
    return out;
}

/* A border cell stores either a literal line or a style reference. */
function borderProp(c, tag, el, ctx) {
    var bp = T().BORDER_PATHS[tag], styles = invert(T().BORDER_STYLES), b = Array.isArray(c[bp[0]]) ? c[bp[0]][bp[1]] : null;
    if (Array.isArray(b) && el.attrs.ref === '0') {
        c[bp[0]][bp[1]] = ['3', '1', ['0'], '0', '0', '0'];
        return;
    }
    var ref = /^style:(.+)$/.exec(el.attrs.ref || '');
    if (Array.isArray(b) && ref) {
        var code = invert(T().BORDER_REFS)[ref[1]], id = code === undefined ? styleRef(ref[1], ctx) : null;
        if (code !== undefined || id) {
            c[bp[0]][bp[1]] = ['3', '1', id ? ['0', id] : [code], '0', '0', '0'];
            return;
        }
    }
    var st = styles[text(el, 'style')];
    if (!Array.isArray(b) || st === undefined || !/^\d+$/.test(el.attrs.width || '')) { ctx.note(tag + '.Border'); return; }
    b[1] = '0'; b[3] = st; b[4] = el.attrs.width;
}

/* DisplayImportance="High" on the element's tag. */
function displayImportance(c, tag, el) {
    var v = el.attrs.DisplayImportance, at = FX._.displayImportanceIndex(tag, c);
    if (at === undefined) return;
    var code = invert(T().DISPLAY_IMPORTANCE)[v];
    c[at] = code === undefined ? '0' : code;
}

/* ---------------------------------------------------------------- the properties of a report form: `code, value` pairs after the count in cell 18,
 * the learned list of 21 with the values the export reads set from the XML */
var FORM_EXT = { GroupList: '1', ReportResult: '5', DetailsData: '6', VariantAppearance: '20', CustomSettingsFolder: '23' };
function formExt(ver, props, ctx) {
    /* the list holding every code the XML sets: of an external report the learned 21; of a configuration's form (opts.configuration)
     * the shortest of its kind's lists (a catalog's item form: 2, a list form: 4…), the most seen first */
    var need = Object.keys(props).map(function (n) { return FORM_EXT[n] || (rulesOf('Form')[n] || {}).ext; });
    var holds = function (s) { var codes = s.c.filter(function (x, i) { return i % 2 === 0; }); return need.every(function (c) { return codes.indexOf(c) >= 0; }); };
    var sk = null;
    /* the report's list of 21 is a report's form only */
    var reportOwner = !/^(?!Report\.)\w+\./.test(ctx.opts.objectName || '');
    if (ctx.opts.configuration) Object.keys(SK).filter(function (k) { return k.indexOf(FMT + 'c FormExt ' + ver + ' ') === 0 || k.indexOf('83c FormExt ' + ver + ' ') === 0; }).map(function (k) { return SK[k]; })
        .filter(function (s) { return holds(s) && (reportOwner || s.c.length < 42); })
        .sort(function (a, b) { return a.c.length - b.c.length || b.n - a.n; }).slice(0, 1).forEach(function (s) { sk = s; });
    /* a configuration's form whose item code no learned list of its kind holds (the user settings group of a processor's form,
     * Tormozit: 16, 23, 28): the shortest list without it, the item pair put in the codes' order */
    var itemCodes = ['1', '23'], insert = [];
    if (!sk && ctx.opts.configuration) {
        var rest = need.filter(function (c) { return itemCodes.indexOf(c) < 0; });
        var holdsRest = function (s) { var codes = s.c.filter(function (x, i) { return i % 2 === 0; }); return rest.every(function (c) { return codes.indexOf(c) >= 0; }); };
        Object.keys(SK).filter(function (k) { return k.indexOf(FMT + 'c FormExt ' + ver + ' ') === 0 || k.indexOf('83c FormExt ' + ver + ' ') === 0; }).map(function (k) { return SK[k]; })
            .filter(function (s) { return holdsRest(s) && s.c.length < 42; }).sort(function (a, b) { return a.c.length - b.c.length || b.n - a.n; }).slice(0, 1).forEach(function (s) { sk = s; });
        if (sk) insert = need.filter(function (c) { return itemCodes.indexOf(c) >= 0; });
    }
    if (!sk) sk = SK['83 FormExt ' + ver + ' 21'] || SK['85 FormExt ' + ver + ' 21'];
    if (!sk) { ctx.note('Form: нет записи-образца свойств отчёта ' + ver); return null; }
    var list = clone(sk.c), at = function (code) { for (var i = 0; i < list.length; i += 2) if (list[i] === code) return i + 1; return -1; };
    insert.forEach(function (code) {
        if (at(code) >= 0) return;
        var pos = 0; while (pos < list.length && +list[pos] < +code) pos += 2;
        list.splice(pos, 0, code, [S('N'), '0']);
    });
    /* the learned values that are someone's: the report's own name and id, the settings' version stamps (a fresh build writes zeros) */
    list.forEach(function (v, i) {
        var str = Array.isArray(v) && v[0] && v[0].s === 'S' && v[1] && v[1].s;
        if (typeof str !== 'string') return;
        if (/^ВнешнийОтчет\./.test(str) && ctx.opts.objectName) list[i] = [S('S'), S('ВнешнийОтчет.' + ctx.opts.objectName)];
        /* in a configuration or an extension the platform names its root, with no version stamp (ibcmd's load of XML) */
        else if (/^urn:form:(?:ext|md):\d+:/.test(str) && ctx.opts.configuration && ctx.opts.configurationId) list[i] = [S('S'), S(str.replace(/^urn:form:(?:ext|md):(\d+):.*$/, 'urn:form:md:$1:' + ctx.opts.configurationId))];
        else if (/^urn:form:ext:/.test(str)) list[i] = [S('S'), S(str.replace(/@v=(['"]).*\1$/, '@v="' + new Array(41).join('0') + '"')
            .replace(/^(urn:form:ext:\d+:)[0-9a-f-]{36}/, function (m, head) { return ctx.opts.objectId ? head + ctx.opts.objectId : m; }))];
    });
    Object.keys(props).forEach(function (name) {
        var p = props[name], v = text(p), r = rulesOf('Form')[name], code = FORM_EXT[name] || r.ext, i = at(code);
        if (r && r.bool && (v === 'true' || v === 'false')) {
            var cell = [S('B'), v === 'true' ? '1' : '0'];
            if (i < 0) list.push(code, cell); else list[i] = cell;
            return;
        }
        if (i < 0) { ctx.note('Form.' + name + ': нет кода ' + code); return; }
        if (name === 'ReportResult' || name === 'DetailsData' || name === 'VariantAppearance') {
            if (p.attrs['xsi:type'] === 'xs:decimal' && /^\d+$/.test(v)) {
                list[i] = [S('N'), v];
                return;
            }
            var id = ctx.attrIds[v];
            /* an attribute of the parent by its id */
            if (id === undefined && /^\d+$/.test(v)) id = v;
            if (id === undefined) { ctx.note('Form.' + name + ' ' + v); return; }
            list[i][2] = ['1', [id], S('')];
            return;
        }
        if (name === 'GroupList' || name === 'CustomSettingsFolder') {
            var item = ctx.allItemIds[v];
            if (item === undefined && v.endsWith(':' + ITEM)) item = v.slice(0, -(ITEM.length + 1));
            if (!/^\d+$/.test(item)) { ctx.note('Form.' + name + ' ' + v); return; }
            list[i] = [S('N'), item];
            return;
        }
        var key = null;
        Object.keys(r.values || {}).forEach(function (k) { if (key === null && r.values[k] === v && k !== 'undefined') key = k; });
        if (key === null || !Array.isArray(list[i]) || list[i].length < 3) { ctx.note('Form.' + name + ' ' + v); return; }
        list[i][2] = key;
    });
    return list;
}

/* ---------------------------------------------------------------- the form */
function mobileCommandBarCell(el, version, ctx) {
    var items = kids(el, 'Item'), cell = [version, String(items.length)];
    for (var i = 0; i < items.length; i++) {
        var item = items[i], value = kid(item, 'Value'), name = text(value), id = ctx.allItemIds[name];
        if (name === '') id = '0';
        else if (id === undefined && name.endsWith(':' + ITEM)) id = name.slice(0, -(ITEM.length + 1));
        if (!value || value.attrs['xsi:type'] !== 'xs:string' || text(item, 'CheckState') !== '0' ||
                text(item, 'Presentation') || kid(item, 'Presentation')?.kids.length || !/^\d+$/.test(id)) {
            ctx.note('Form.MobileDeviceCommandBarContent: неизвестный элемент ' + name);
            return null;
        }
        cell.push(S(''), [S('N'), id]);
    }
    return cell;
}

function hasMainFormAttribute(form) {
    return kids(kid(form, 'Attributes'), 'Attribute').some(function (attr) { return text(attr, 'MainAttribute') === 'true'; });
}

function inheritedFormKind(form, ctx) {
    if (!ctx.opts.borrowed || !kids(kid(form, 'CommandSet'), 'ExcludedCommand').length ||
            hasMainFormAttribute(form)) return null;
    var kind = /^cfg:(\w+)\./.exec(ctx.opts.parentMainType || '');
    return kind && kind[1];
}

function formKindDefaults(opts) {
    var parent = /^cfg:(\w+)\./.exec(opts.parentMainType || '');
    var kind = parent ? parent[1] : (opts.objectName || '').split('.')[0] + 'Object';
    var defaults = {};
    Object.entries(T().KIND_FORM_DEFAULTS).forEach(function (entry) {
        if (entry[1][kind] !== undefined) defaults[entry[0]] = entry[1][kind];
    });
    return defaults;
}

function matchesFormDefaults(form, values) {
    return Object.keys(values).every(function (name) {
        var property = kid(form, name);
        return !property || text(property) === values[name];
    });
}

function legacyOverlayDefaults(form, ctx) {
    var opts = ctx.opts;
    if (!opts.importExtensionXml || !opts.v854 || !opts.extensionOverlay || ctx.sourceSchemaMinor !== 20 ||
        kids(kid(form, 'CommandSet'), 'ExcludedCommand').length ||
        hasMainFormAttribute(form)) return {};
    var defaults = kids(kid(form, 'Attributes'), 'Attribute').length ? {} : formKindDefaults(opts);
    if (!matchesFormDefaults(form, defaults)) defaults = {};
    var report = { ReportFormType: 'Main', AutoShowState: 'Auto', ReportResultViewMode: 'Auto',
        ViewModeApplicationOnSetReportResult: 'Auto' };
    if (kid(form, 'ReportFormType') && matchesFormDefaults(form, report)) Object.assign(defaults, report);
    return defaults;
}

function oldBorrowedFormDefaults(form, base, opts) {
    if (!base || form.attrs.version !== '2.17' || base.attrs.version !== '2.17') return null;
    var defaults = formKindDefaults(opts);
    return [form, base].every(function (layer) {
        return !kids(kid(layer, 'Attributes'), 'Attribute').length &&
            !kids(kid(layer, 'CommandSet'), 'ExcludedCommand').length &&
            matchesFormDefaults(layer, defaults);
    }) ? defaults : null;
}

function inheritedTableIds(base) {
    var ids = new Set();
    (function visit(element) {
        if (element.tag === 'Table') ids.add(element.attrs.id);
        var items = kid(element, 'ChildItems');
        if (items) items.kids.forEach(visit);
    })(base);
    return ids;
}

function buildForm(xml, opts) {
    /* The inherited form goes in cell 9. Use XML boundaries so either layer can
     * be edited with compact markup or different indentation. */
    var parsed, formSource, baseSource, formRange, baseRange;
    if (/<(?:[\w.-]+:)?BaseForm(?=[\s/>])/.test(xml)) {
        xml = String(xml).replace(/^﻿/, '');
        var spans = new WeakMap();
        parsed = opts.parseXml(xml, spans);
        formSource = parsed?.tag === 'Form' ? parsed : kid(parsed, 'Form');
        baseSource = kid(formSource, 'BaseForm');
        formRange = formSource && spans.get(formSource);
        baseRange = baseSource && spans.get(baseSource);
    }
    if (formRange && baseRange) {
        var head = xml.slice(formRange.start, formRange.openEnd);
        var hasNamedTableHook = /<Event\b[^>]*\bname\s*=\s*["']BeforeAddRow["']/.test(xml);
        var readLegacyDefaults = opts.freshExtensionImport && opts.v854 && formSource.attrs.version === '2.17';
        var borrowed = Object.assign({}, opts, { borrowed: true,
            borrowedDefaults: readLegacyDefaults ? oldBorrowedFormDefaults(formSource, baseSource, opts) : null });
        var baseXml = head + xml.slice(baseRange.openEnd, baseRange.closeStart) + '</' + formSource.name + '>';
        var base = buildForm(baseXml, Object.assign({}, borrowed, { module: '', extensionOverlay: false,
            onQueryWarning: opts.onQueryWarning && function (message) { opts.onQueryWarning('BaseForm: ' + message); } }));
        var own = buildForm(xml.slice(0, baseRange.start) + xml.slice(baseRange.end),
            Object.assign({}, borrowed, { extensionOverlay: true, baseFormHasMainAttribute: base.hasMainAttribute,
                inheritedTableIds: hasNamedTableHook && opts.freshExtensionImport && opts.v854 ? inheritedTableIds(baseSource) : null }));
        if (!base.tree || !own.tree) return { notes: own.notes.concat(base.notes.map(function (n) { return 'BaseForm: ' + n; })), tree: null, text: null };
        /* the mark {version, 0}, unless the record already ends with one of values {version, k, ("", {"N", n})×k} */
        [own.tree[1], base.tree[1]].forEach(function (r) {
            var mark = function (x) { return Array.isArray(x) && x[0] === r[0] && /^\d+$/.test(x[1]) && x.length === 2 + 2 * +x[1]; };
            // Newer form records keep more cells after their existing mark.
            if (!r.some(mark)) r.push([r[0], '0']);
        });
        own.tree[8] = '1'; own.tree[9] = base.tree; own.tree[10] = '0';
        return { tree: own.tree, text: '﻿' + brace(own.tree), notes: own.notes.concat(base.notes.map(function (n) { return 'BaseForm: ' + n; })), copyPaths: own.copyPaths,
            hasDynamicListServerState: own.hasDynamicListServerState || base.hasDynamicListServerState };
    }
    var notes = [], ctx = new Ctx(opts, notes);
    FMT = opts.format === '85' ? '85' : '83';
    var doc = parsed || opts.parseXml(xml);
    var form = doc && doc.tag === 'Form' ? doc : doc && kid(doc, 'Form');
    if (!form) return { notes: ['не форма'], tree: null, text: null };
    /* absentParts: the parts the XML leaves out get no record, as in a file where the platform has not stored them */
    if (!opts.absentParts) completeItems(form, opts.keepLostSources);
    var sourceSchema = /^2\.(\d+)$/.exec(form.attrs.version || '');
    ctx.sourceSchemaMinor = sourceSchema ? Number(sourceSchema[1]) : Infinity;
    var hasMainAttribute = hasMainFormAttribute(form);
    /* names first: the paths and commands refer to them */
    var attrsEl = kid(form, 'Attributes'), cmdsEl = kid(form, 'Commands');
    var detachedByAttribute, detachedLists;
    if (opts.detachedFormFields !== undefined) {
        if (!FX._.validDetachedFormFields(opts.detachedFormFields)) throw new Error('Некорректный снимок неразрешённых полей формы.');
        detachedByAttribute = new Map();
        detachedLists = new Map();
        ctx.detachedBindings = new Map();
        ctx.detachedRequirements = new Map();
        ctx.absentListAutoSave = new Set();
        opts.detachedFormFields.forEach(function (row) {
            if (row[0] === 'list-auto-save-absent') { ctx.absentListAutoSave.add(row[1]); return; }
            if (row[0] === 'map') {
                detachedLists.set(row[1], row);
                return;
            }
            var isBinding = Object.hasOwn(FX._.DETACHED_FORM_FIELD_TAGS, row[0]), attr = isBinding ? row[2] : row[1];
            if (!detachedByAttribute.has(attr)) detachedByAttribute.set(attr, new Set());
            detachedByAttribute.get(attr).add(row[3]);
            if (isBinding) ctx.detachedBindings.set(row[1], row);
            else {
                if (!ctx.detachedRequirements.has(attr)) ctx.detachedRequirements.set(attr, []);
                ctx.detachedRequirements.get(attr).push(row);
            }
        });
    }
    ctx.attributeScope = Object.assign({}, doc.attrs, form.attrs, attrsEl && attrsEl.attrs);
    kids(attrsEl, 'Attribute').forEach(function (a) {
        ctx.attrIds[a.attrs.name] = a.attrs.id;
        var cl = kid(a, 'Columns');
        var ty = kid(a, 'Type'), tys = ty ? kids(ty, 'Type').map(function (t) { return text(t); }) : [];
        var pathTypes = ty ? ty.kids.filter(function (t) { return /^(Type|TypeSet|TypeId)$/.test(t.tag); }) : [];
        if (pathTypes.length === 1) ctx.attrTypes[a.attrs.name] = text(pathTypes[0]);
        if (tys.length === 1 && tys[0] === 'v8:ValueListType') ctx.valueLists[a.attrs.name] = 1;
        if (tys.length === 1 && text(a, 'MainAttribute') === 'true') {
            ctx.mainType = tys[0];
            ctx.mainAttr = a.attrs.name;
        }
        if (tys.length === 1 && tys[0] === 'v8:StandardPeriod') ctx.standardPeriods.add(a.attrs.name);
        var settings = kid(a, 'Settings');
        if (tys.length === 1 && tys[0] === 'cfg:DynamicList' && settings) {
            var fields = new Map(), aliases = new Map();
            if (detachedByAttribute?.has(a.attrs.id)) {
                fields.detachedIds = detachedByAttribute.get(a.attrs.id);
                fields.nextFieldId = 1;
                detachedByAttribute.delete(a.attrs.id);
                var savedMap = detachedLists.get(a.attrs.id);
                if (savedMap) {
                    fields.detachedIds.add(savedMap[2]);
                    fields.set(savedMap[3], savedMap[2]);
                    if (savedMap[4] !== null) aliases.set(savedMap[3], savedMap[4]);
                }
            }
            ctx.dynamicLists.set(a.attrs.name, fields);
            ctx.dynamicListAliases.set(fields, aliases);
            ctx.listMainKinds.set(a.attrs.name, text(settings, 'MainTable').split('.')[0]);
        }
        if (tys.length === 1 && /:SettingsComposer$/.test(tys[0])) ctx.composers[a.attrs.name] = 1;
        if (cl) {
            var m = ctx.columnIds[a.attrs.name] = {}, types = ctx.columnTypes[a.attrs.name] = {};
            kids(cl, 'Column').forEach(function (col) {
                m[col.attrs.name] = col.attrs.id;
                var type = columnPathType(col);
                if (type) types[col.attrs.name] = type;
            });
        }
        /* the columns the form adds to a table of the attribute: by the table's path */
        kids(cl, 'AdditionalColumns').forEach(function (ac) {
            var table = ac.attrs.table, am = ctx.added[table] = ctx.added[table] || {};
            kids(ac, 'Column').forEach(function (col) {
                am[col.attrs.name] = col.attrs.id;
                var path = table + '.' + col.attrs.name, type = columnPathType(col);
                if (type) ctx.addedTypes.set(path, type);
                var types = kids(kid(col, 'Type'), 'Type');
                if (types.length === 1 && text(types[0]) === 'v8:ValueListType') ctx.addedValueLists.add(path);
            });
        });
    });
    if (detachedByAttribute?.size) throw new Error('В снимке указан отсутствующий реквизит динамического списка.');
    kids(cmdsEl, 'Command').forEach(function (c) { ctx.commandIds[c.attrs.name] = c.attrs.id; });
    /* the items and companions by name: a command source may name one further down */
    (function walk(el) {
        el.kids.forEach(function (k) {
            if (k.tag === 'Attributes' || k.tag === 'Commands' || k.tag === 'Parameters') return;
            var name = k.attrs.name;
            if (name !== undefined && k.attrs.id !== undefined) ctx.allItemIds[name] = k.attrs.id;
            if (name !== undefined && (Object.hasOwn(T().FIELD_COMMANDS, k.tag) || Object.hasOwn(ITEM_COMMAND_IDS, k.tag))) {
                ctx.itemCommandKinds.set(name, k.tag);
            }
            if (name !== undefined && kid(k, 'DataPath')) ctx.itemPaths[name] = text(k, 'DataPath');
            if (name !== undefined && k.tag === 'Table') ctx.tablePaths.set(name, text(k, 'DataPath'));
            walk(k);
        });
    })(form);

    var ver = ruleVersion('Form'), sk = skeleton('Form ' + ver, notes);
    var tsk = skeleton('Tree 10', notes);
    if (!sk || !tsk) return { notes: notes, tree: null, text: null };
    var c = sk.c, children = [], comps = {}, extProps = {};
    var inheritedKind = inheritedFormKind(form, ctx);
    var importedDefaults = opts.borrowedDefaults || legacyOverlayDefaults(form, ctx);
    // With no main attribute in either layer, 8.5.4 drops this document write hook on XML 2.20 import.
    var omitInheritedWriteHook = opts.freshExtensionImport && opts.v854 && opts.extensionOverlay &&
        ctx.sourceSchemaMinor === 20 && !hasMainAttribute && !opts.baseFormHasMainAttribute &&
        /^cfg:DocumentObject\./.test(opts.parentMainType || '');
    ctx.raw85 = [];
    form.kids.forEach(function (p) {
        var t = p.tag;
        if (t === 'Title') { c[10] = localBlock(p); return; }
        if ((t === 'CreateButtonsGroupTitle' || t === 'CreateButtonsGroupPicture') && ctx.opts.format === '85') return;
        if (t === 'AutoCommandBar') { var r = buildCompanion(p, 'AutoCommandBar', ctx); if (r) comps.AutoCommandBar = r; return; }
        if (t === 'Events') {
            if (omitInheritedWriteHook) {
                p = { kids: p.kids.filter(function (event) {
                    return event.tag !== 'Event' || event.attrs.name !== 'OnWriteAtServer' || event.attrs.callType !== 'After';
                }) };
            }
            c[19] = eventsBlock(p, ctx, 'Form');
            return;
        }
        if (t === 'ChildItems') { p.kids.forEach(function (ch) { var b = buildItem(ch, ctx); if (b) children.push(b); }); return; }
        if (t === 'Attributes' || t === 'Commands' || t === 'Parameters' || t === 'CommandInterface' || t === 'MobileDeviceCommandBarContent') return;
        if (t === 'CommandSet') { var fl = commandSetList(p, ctx, 'form'); if (fl) c[20] = fl; return; }
        if (FORM_EXT[t] || (rulesOf('Form')[t] && rulesOf('Form')[t].ext)) {
            var defaults = inheritedKind && T().KIND_FORM_DEFAULTS[t];
            if (importedDefaults[t] !== text(p) && (!defaults || defaults[inheritedKind] !== text(p))) extProps[t] = p;
            return;
        }
        if (ctx.opts.format === '85' && t === 'ShowTitle') { ctx.raw85.push(['Form', 'ShowTitle85', p]); return; }
        if (!applyRule(c, 'Form', t, p, ctx)) ctx.note('Form.' + t + ' не переводится');
    });
    var moved = to85('Form', 'Form', c, ctx.raw85, ctx, form);
    if (moved) { c = moved.c; sk = moved.sk; }
    if (ctx.opts.format === '85' && c[0] === '59') {
        var createTitle = kid(form, 'CreateButtonsGroupTitle');
        if (createTitle) c[47] = localBlock(createTitle);
        var createPicture = kid(form, 'CreateButtonsGroupPicture');
        if (createPicture) {
            var groupPicture = pictureCell(createPicture, '', ctx, 'Form.CreateButtonsGroupPicture');
            if (groupPicture) c[48] = groupPicture;
        }
    }
    var mobileBar = kid(form, 'MobileDeviceCommandBarContent');
    if (mobileBar) {
        var mobileCell = mobileCommandBarCell(mobileBar, c[0], ctx);
        if (mobileCell) c[45] = mobileCell;
    }
    var formRec = assemble(c, sk, children, comps);
    // In 8.2 compatibility the old font marker distinguishes explicit AutoFont from the default.
    if (formRec && ctx.opts.format === '85') colors85(formRec, ctx.opts.compat > 0 && ctx.opts.compat < 80300);
    /* a form of an external object keeps no properties of a configuration object's form (a form over cfg:DocumentObject.X,
     * cfg:CatalogObject.X): ibcmd 8.3.24 drops AutoTime, UsePostingMode, RepostOnWrite and UseForFoldersAndItems there, and so does this build */
    if (!ctx.opts.configuration && ctx.opts.objectName) ['AutoTime', 'UsePostingMode', 'RepostOnWrite', 'UseForFoldersAndItems'].forEach(function (n) { delete extProps[n]; });
    if (formRec && Object.keys(extProps).length) {
        var ext = formExt(ver, extProps, ctx);
        if (ext) { formRec[18] = String(ext.length / 2); formRec.splice.apply(formRec, [19, 0].concat(ext)); }
    }
    var tree = tsk.c;
    tree[1] = formRec;
    tree[2] = { s: String(opts.module || '') };   /* the module as it is: its line breaks are its own */
    var commandInterface = kid(form, 'CommandInterface');
    if (commandInterface) {
        ['NavigationPanel', 'CommandBar'].forEach(function (name, index) {
            var section = commandInterfaceSection(kid(commandInterface, name), ctx);
            if (section) tree[6 + index] = section;
        });
    }
    var attrs = kids(attrsEl, 'Attribute').map(function (a) { return buildAttribute(a, ctx); }).filter(Boolean);
    /* the fixed columns of a value list the paths use, as copyinfo paths {{column}, type, {column}} (the platform's own build writes them) */
    ctx.listColumns.forEach(function (lc) { var tid = ctx.attrTypeIds[lc[0]], p = tid && [[lc[1]], tid, [lc[1]]]; if (p && !ctx.copyPaths.some(function (q) { return JSON.stringify(q) === JSON.stringify(p); })) ctx.copyPaths.push(p); });
    var ca = formAppearance(xml, ctx);
    ctx.pendingListSettings.forEach(function (entry) {
        var bag = dynamicListSettings(entry.attr, entry.settings, entry.fields, ctx);
        if (bag) entry.record[entry.index] = bag;
    });
    if (ctx.detachedBindings?.size || ctx.detachedRequirements?.size) throw new Error('Неразрешённые поля в снимке не соответствуют форме.');
    if (ctx.absentListAutoSave?.size) throw new Error('Снимок настроек списка не соответствует реквизитам формы.');
    ctx.nestedListPaths.forEach(function (p) { nestedPrefixes(p.out, p.list, p.field, p.pre || 0); });
    var tail = ca || ['0', '0'];
    tail = [String(ctx.addedGroups.length)].concat(ctx.addedGroups, tail.slice(1));
    tree[3] = ['4', String(attrs.length)].concat(attrs, tail);
    var cmds = kids(cmdsEl, 'Command').map(function (x) { return buildCommand(x, ctx); }).filter(Boolean);
    tree[5] = ['0', String(cmds.length)].concat(cmds);
    /* {0, n, {0, "Name", {Pattern}, key}…} */
    var params = kids(kid(form, 'Parameters'), 'Parameter').map(function (pe) {
        pe.kids.forEach(function (q) { if (q.tag !== 'Type' && q.tag !== 'KeyParameter') ctx.note('Параметр ' + pe.attrs.name + '.' + q.tag + ' не переводится'); });
        return ['0', S(pe.attrs.name), ownTypePattern(pe, ctx, 'Параметр ' + pe.attrs.name), text(pe, 'KeyParameter') === 'true' ? '1' : '0'];
    });
    tree[4] = ['0', String(params.length)].concat(params);
    Object.keys(ctx.reportComposers).forEach(function (a) {
        var tid = ctx.attrTypeIds[a], rc = T().REPORT_COMPOSER, p = tid && [['0', rc], tid, ['0', rc]];
        if (p && !ctx.copyPaths.some(function (q) { return JSON.stringify(q) === JSON.stringify(p); })) ctx.copyPaths.push(p);
    });
    ctx.typedColumns.forEach(function (c) { if (ctx.usedColumns[c[0] + '|' + c[1]]) ctx.copyPaths.push([[c[1]], c[2], [c[1]]]); });
    if (ctx.rowActionGroupRefs) {
        var panelIds = new Map();
        FX.formXml(tree, { plain: true, ext: false, v85: true, onRowActionPanels: function (panels) {
            panels.forEach(function (name, id) { panelIds.set(name, id); });
        } });
        ctx.rowActionGroupRefs.forEach(function (ref) {
            if (panelIds.has(ref.name)) ref.group[1] = panelIds.get(ref.name);
            else ctx.note(ref.owner + ': группа настроек ' + ref.name);
        });
    }
    return { tree: tree, text: '﻿' + brace(tree), notes: notes, copyPaths: ctx.copyPaths, hasMainAttribute: hasMainAttribute,
        hasDynamicListServerState: ctx.hasDynamicListServerState };
}

/* the stored text: a newline before every nested brace and before a closing one after a closing one */
function brace(v, wrapBase64, endFullBase64Line, inlineAfterBase64) {
    var out = [];
    (function w(x) {
        /* binary data stands on lines of its own, as the platform writes it */
        if (x && x.b64 !== undefined) {
            var data = wrapBase64 ? (x.b64.match(/.{1,64}/g) || []).join('\r\r\n') : x.b64;
            var endLine = typeof endFullBase64Line === 'function' ? endFullBase64Line(x) : endFullBase64Line;
            if (endLine && x.b64.length && x.b64.length % 64 === 0) data += '\r\r\n';
            var inlineAfter = typeof inlineAfterBase64 === 'function' && inlineAfterBase64(x);
            out.push('\r\n{#base64:' + data + '}' + (inlineAfter ? '' : '\r\n'));
            return;
        }
        if (!Array.isArray(x)) { out.push(x && x.s !== undefined ? '"' + String(x.s).replace(/"/g, '""') + '"' : String(x)); return; }
        out.push('{');
        x.forEach(function (y, i) {
            if (i) out.push(',');
            if (Array.isArray(y)) out.push('\r\n');
            w(y);
        });
        if (x.length && Array.isArray(x[x.length - 1])) out.push('\r\n');
        out.push('}');
    })(v);
    return out.join('');
}

var api = { buildForm: buildForm, serializeForm: brace, tableSearchSuffixes: TABLE_SEARCH_SUFFIXES, rowActionSuffixes: ROW_ACTION_SUFFIXES, emptyFormSettings: emptyFormSettings, encodeServerState: encodeServerState, _: { pictureCell: pictureCell, standardPictureRef: standardPictureRef, assemble: assemble, localBlock: localBlock, eventsBlock: eventsBlock, dataPathCell: dataPathCell, colorCell: colorCell, fontCell: fontCell, plainFormatted: plainFormatted, formattedControls: formattedControls, legacyDynamicListDefaults: legacyDynamicListDefaults } };
root.V8FormBuild = api;
if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
