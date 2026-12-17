/* A business process map (the binary graphical scheme stream) ->
 * Ext/Flowchart.xml as the platform exports it. The input is the brace tree
 * of the stream: {5, {header}, count, <kind, item>...}. */
(function (root) {
'use strict';
var TX = root.V8TemplateXml || (typeof require === 'function' ? require('./v8-template-xml.js') : null);
var NS_HEAD = 'xmlns="http://v8.1c.ru/8.3/xcf/scheme"';
var NS_PAL = ' xmlns:pal="http://v8.1c.ru/8.1/data/ui/colors/palette"';
var NS = ' xmlns:sch="http://v8.1c.ru/8.2/data/graphscheme" xmlns:style="http://v8.1c.ru/8.1/data/ui/style" xmlns:v8="http://v8.1c.ru/8.1/data/core" xmlns:v8ui="http://v8.1c.ru/8.1/data/ui" xmlns:web="http://v8.1c.ru/8.1/data/ui/colors/web" xmlns:win="http://v8.1c.ru/8.1/data/ui/colors/windows" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"';
var SYS = ' xmlns:sys="http://v8.1c.ru/8.1/data/ui/fonts/system"';
var CRLF = String.fromCharCode(13, 10);
var MORE_STD_PICTURES = { 'da0c4924-973c-4ef0-9dcf-f1fc3307e5e2': 'ChangeListItem' };

/* the number in front of each item -> element */
var KINDS = { 0: 'Decoration', 1: 'ConnectionLine', 2: 'Start', 3: 'Completion', 4: 'Condition', 5: 'Activity', 6: 'Switch', 7: 'Split', 8: 'Join', 9: 'Processing', 10: 'SubBusinessProcess' };
var WITH_UUID = { Start: 1, Completion: 1, Condition: 1, Activity: 1, Switch: 1, Split: 1, Join: 1, Processing: 1, SubBusinessProcess: 1 };
var EVENTS = {
    Start: ['BeforeStart'], Completion: ['OnComplete'], Processing: ['Processing'], Condition: ['ConditionCheck'], Switch: ['SwitchProcessing'],
    SubBusinessProcess: ['BeforeCreateTasks', 'OnCreateTask', 'OnCreateSubBusinessProcesses', 'OnExecute', 'BeforeExecute', 'BeforeCreateSubBusinessProcesses'],
    Activity: ['InteractiveActivationProcessing', 'BeforeCreateTasks', 'OnCreateTask', 'OnExecute', 'CheckExecutionProcessing', 'BeforeExecute', 'BeforeExecuteInteractively']
};
var H_ALIGN = { 0: 'Left', 1: 'Center', 2: 'Right' };
var V_ALIGN = { 0: 'Top', 1: 'Center', 2: 'Bottom' };
var PIC_LOC = { 1: 'Left', 2: 'Top', 5: 'Center' };
var PIC_SIZE = { 0: 'RealSize', 2: 'Proportionally', 4: 'AutoSize' };
var READABLE = ' xmlns="http://v8.1c.ru/8.3/xcf/readable"';
var LINE_STYLE = { 0: 'None', 1: 'Solid', 2: 'Dashed', 3: 'Dotted' };
var ARROW = { 0: 'None', 1: 'Filled', 2: 'Blank' };
var GRID = { 0: 'None', 3: 'Lines' };
var FIT = { 0: 'Auto', 1: 'PageWidth' };
var PAGE_ORIENTATION = { 1: 'Portrait', 2: 'Landscape' };
/* VerticalBrackets 9: UNF85, the hint manager's retail scheme (6 decorations) */
var SHAPE = { 0: 'None', 1: 'File', 2: 'Folder', 9: 'VerticalBrackets', 10: 'Document', 11: 'Block', 12: 'HorizontalBrackets', 13: 'Ellipse' };
var PRINT = {
    0: 'Paper', 1: 'PageOrientation', 3: 'Collate', 4: 'Copies', 6: 'TopMargin', 7: 'LeftMargin',
    8: 'BottomMargin', 9: 'RightMargin', 13: 'BlackAndWhite', 15: 'PaperSource', 16: 'FitPageMode'
};
var PRINT_DECIMAL = new Set(['Paper', 'Collate', 'PaperSource']);

/* the XML keeps a line break as LF where the stream has CR LF */
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').split(String.fromCharCode(13, 10)).join(String.fromCharCode(10)); }
function S(v) { return v && v.s !== undefined ? v.s : v == null ? '' : String(v); }
function bool(v) { return String(v) === '1' ? 'true' : 'false'; }
function pick(map, v, what) {
    var k = String(v);
    if (map[k] === undefined) throw new Error('Flowchart: unknown ' + what + ' code ' + k);
    return map[k];
}

function Out() { this.a = []; this.d = 1; }
Out.prototype.line = function (s) { this.a.push(new Array(this.d + 1).join('\t') + s); };
Out.prototype.open = function (s) { this.line(s); this.d++; };
Out.prototype.close = function (s) { this.d--; this.line(s); };

/* a multilingual string {1, n, {lang, text}...} */
function ml(o, tag, v) {
    var n = Array.isArray(v) ? +v[1] : 0;
    if (!n) return o.line('<' + tag + '/>');
    o.open('<' + tag + '>');
    for (var i = 0; i < n; i++) {
        o.open('<v8:item>');
        o.leaf('v8:lang', S(v[2 + i][0]));
        o.leaf('v8:content', S(v[2 + i][1]));
        o.close('</v8:item>');
    }
    o.close('</' + tag + '>');
}

function color(c, ctx) { return TX.colorText(c, ctx.names) || 'auto'; }
function fontLine(o, f, ctx) {
    var a = TX.fontText(f, ctx.names);
    o.line('<Font' + (a == null ? ' kind="AutoFont"' : (a.indexOf('ref="sys:') >= 0 ? SYS : '') + a) + '/>');
}

function borderLine(o, tag, rec) {
    o.open('<' + tag + ' width="' + rec[4] + '" gap="' + bool(rec[5]) + '">');
    o.leaf('v8ui:style xsi:type="sch:ConnectorLineType"', pick(LINE_STYLE, rec[3], 'line style'));
    o.close('</' + tag + '>');
}

/* a ConnectorLineType leaf has attributes in the tag: close with the bare name */
Out.prototype.leaf = function (tag, v) {
    var name = tag.split(' ')[0];
    this.line(v === '' || v == null ? '<' + tag + '/>' : '<' + tag + '>' + esc(v) + '</' + name + '>');
};

function emptyReference(value) {
    var cell = value && value[0] && value[0].s === '#' && value[2];
    return Array.isArray(cell) && cell.length === 3 && /^[0-9a-f-]{36}$/.test(String(cell[1])) && String(cell[2]) === '00000000-0000-0000-0000-000000000000';
}
function addressing(o, list, ctx) {
    /* The stream keeps attributes by UUID. The XML follows the task's declaration order. */
    var rows = [], have = new Set(), order = ctx.addressingOrder;
    for (var i = 1; i < list.length; i++) {
        var id = String(list[i][0]), nm = ctx.names(id), v0 = list[i][1] && list[i][1][0];
        /* A route can retain an empty value or an empty reference for a task attribute that was removed. */
        if (nm == null && v0 && (v0.s === 'U' || emptyReference(list[i][1]))) continue;
        if (nm == null) throw new Error('Flowchart: no name for ' + id);
        rows.push({ nm: nm, val: list[i][1] });
        have.add(nm);
    }
    /* Unset task attributes appear as nil even if the route record omitted them. */
    order.forEach(function (_, nm) {
        if (!have.has(nm)) rows.push({ nm: nm, val: [{ s: 'U' }] });
    });
    if (!rows.length) return o.line('<AddressingAttributes/>');
    o.open('<AddressingAttributes>');
    rows.sort(function (a, b) {
        var difference = (order.get(a.nm) ?? order.size) - (order.get(b.nm) ?? order.size);
        return difference || (a.nm < b.nm ? -1 : a.nm > b.nm ? 1 : 0);
    });
    rows.forEach(function (row) {
        var nm = row.nm, val = row.val;
        o.open('<AddressingAttribute ref="' + esc(nm).replace(/"/g, '&quot;') + '">');
        if (val[0] && val[0].s === 'U') o.line('<Value xsi:nil="true"/>');
        else if (val[0] && val[0].s === '#' && Array.isArray(val[2]) && String(val[2][0]) === '0') {
            var valueId = String(val[2][2]);
            var item;
            if (valueId === '00000000-0000-0000-0000-000000000000') {
                var owner = ctx.referenceOwner(String(val[2][1]));
                if (owner != null) item = owner + '.EmptyRef';
            } else {
                item = ctx.names(valueId);
            }
            if (item == null) throw new Error('Flowchart: no name for ' + val[2][2]);
            o.line('<Value xmlns:d7p1="http://v8.1c.ru/8.3/xcf/readable" xsi:type="d7p1:DesignTimeRef">' + esc(item) + '</Value>');
        } else throw new Error('Flowchart: unknown addressing value');
        o.close('</AddressingAttribute>');
    });
    o.close('</AddressingAttributes>');
}

function events(o, kind, list, ctx) {
    var names = EVENTS[kind], handlers = {};
    for (var i = 1; i < list.length; i++) handlers[String(list[i][0])] = S(list[i][1]);
    o.open('<Events>');
    names.forEach(function (n, k) {
        var h = handlers[k];
        o.line(h ? '<Event name="' + n + '">' + esc(h) + '</Event>' : '<Event name="' + n + '"/>');
    });
    o.close('</Events>');
}

/* split an item into its parts by kind */
function readItem(kind, it) {
    var r = { kind: kind };
    var head = WITH_UUID[kind] ? it[0] : null;
    r.name = head ? head[0] : it[0];
    if (head) r.uuid = String(head[2]);
    r.id = String(r.name[1]); r.title = r.name[2]; r.nm = S(r.name[3]); r.tab = r.name[4];
    if (kind === 'ConnectionLine') {
        r.from = +it[2]; r.deco = String(it[5]) === '1';
        r.body = it[6][0];
        var b = r.body, n = +b[2];
        r.pts = []; for (var i = 0; i < n; i++) r.pts.push([b[3 + 2 * i], b[4 + 2 * i]]);
        r.lineRec = b[3 + 2 * n];
        var t = b.slice(4 + 2 * n);
        r.textMiddle = String(t[0]) === '1';
        r.fromPort = t[1]; r.toPort = t[2];
        var ns = +t[3]; r.segs = [];
        for (i = 0; i < ns; i++) r.segs.push(t.slice(4 + 5 * i, 8 + 5 * i).concat([t[8 + 5 * i]]));
        r.begin = t[4 + 5 * ns]; r.end = t[5 + 5 * ns];
        r.to = +it[4];
        r.fmt = b[0];
        return r;
    }
    if (kind === 'Decoration') {
        r.body = it[2][0]; r.fmt = r.body[0];
        r.loc = r.body.slice(2, 6); r.size = r.body[6]; r.pic = r.body[7];
        r.shape = r.body[9]; r.flip = r.body[10]; r.angle = r.body[11];
        return r;
    }
    var wrap = it[2][0], geo = wrap[0];
    r.fmt = geo[0];
    r.loc = geo.slice(2, 6);
    var np = +geo[6];
    r.size = geo[7 + 2 * np]; r.pic = geo[8 + 2 * np]; r.border = geo[9 + 2 * np];
    if (kind === 'Activity') {
        r.explanation = it[3]; r.group = it[4]; r.events = it[5]; r.addr = it[6]; r.task = it[7];
    } else if (kind === 'Condition') {
        r.truePort = wrap[2]; r.falsePort = wrap[3]; r.events = it[3];
    } else if (kind === 'SubBusinessProcess') {
        /* {head, 1, {{geo, 1}}, events, process, task description} */
        r.events = it[3]; r.process = String(it[4]); r.task = it[5];
    } else if (kind === 'Switch') {
        /* {head, 2, {{geo, 2, n, (title, colour)×n}}, n, name×n, events} */
        var nc = +it[3]; r.cases = [];
        for (var c = 0; c < nc; c++) r.cases.push({ name: it[4 + c], title: wrap[3 + 2 * c], color: wrap[4 + 2 * c] });
        r.events = it[4 + nc];
    } else if (EVENTS[kind]) r.events = it[3];
    return r;
}

function routePointNames(tree) {
    var t = tree && tree.value ? tree.value : tree;
    var names = new Map();
    if (!Array.isArray(t)) return names;
    for (var i = 3; i + 1 < t.length; i += 2) {
        if (!WITH_UUID[KINDS[t[i]]]) continue;
        var head = t[i + 1]?.[0];
        var id = typeof head?.[2] === 'string' ? head[2].toLowerCase() : '';
        var name = head?.[0]?.[3]?.s;
        if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id) || !name) continue;
        names.set(id, names.has(id) && names.get(id) !== name ? null : name);
    }
    return names;
}

function flowchartXml(tree, ctx) {
    ctx = ctx || {};
    var names = ctx.names || function () { return undefined; };
    var format = ctx.format, version = ctx.version;
    ctx = { names: names, referenceOwner: ctx.referenceOwner || names, pictures: ctx.pictures,
        addressingOrder: new Map((ctx.taskAddressing || []).map(function (name, i) { return [name, i]; })) };
    var t = tree && tree.value ? tree.value : tree;
    var h = t[1][0];
    /* the 8.5 records carry a fourth value in a colour cell, tagged 4 */
    /* the export of the platform asked for; a record from before 8.5 goes to its format too */
    var v85 = format ? /^(85|854)$/.test(String(format)) : String(h[1][0]) === '4';
    var o = new Out();
    o.line('<BackColor>' + color(h[1], ctx) + '</BackColor>');
    o.leaf('GridEnabled', bool(h[2]));
    o.leaf('DrawGridMode', pick(GRID, h[5], 'grid mode'));
    o.leaf('GridHorizontalStep', h[3]);
    o.leaf('GridVerticalStep', h[4]);
    var hasPrintParameters = h.length > 8;
    if (hasPrintParameters) o.open('<PrintParameters>');
    else o.line('<PrintParameters/>');
    for (var i = 7; i + 1 < h.length; i += 2) {
        var key = String(h[i]), nm = PRINT[key];
        if (!nm) throw new Error('Flowchart: unknown print parameter ' + key);
        var v = h[i + 1][1];
        if (nm === 'BlackAndWhite') v = bool(v);
        if (nm === 'FitPageMode') v = pick(FIT, v, 'fit mode');
        if (nm === 'PageOrientation') v = pick(PAGE_ORIENTATION, v, 'page orientation');
        if (PRINT_DECIMAL.has(nm)) o.line('<' + nm + ' xsi:type="xs:decimal">' + esc(v) + '</' + nm + '>');
        else o.leaf(nm, v);
    }
    if (hasPrintParameters) o.close('</PrintParameters>');

    var items = [], byId = {};
    for (i = 3; i + 1 < t.length; i += 2) {
        var kind = KINDS[t[i]];
        if (!kind) throw new Error('Flowchart: unknown item kind ' + t[i]);
        var r = readItem(kind, t[i + 1]);
        items.push(r); byId[r.id] = r;
    }
    if (items.length) {
        o.open('<Items>');
        items.forEach(function (r) { item(o, r, byId, ctx); });
        o.close('</Items>');
    } else o.line('<Items/>');
    var xmlVersion = version || (String(format) === '854' ? '2.22' : v85 ? '2.21' : '2.20');
    return String.fromCharCode(0xfeff) + '<?xml version="1.0" encoding="UTF-8"?>' + CRLF + '<GraphicalSchema ' + NS_HEAD + (v85 ? NS_PAL : '') + NS + ' version="' + xmlVersion + '">' + CRLF + o.a.join(CRLF) + CRLF + '</GraphicalSchema>';
}

/* the picture of an element; an embedded one is a file of the element, collected in ctx.pictures */
function picture(o, r, ctx) {
    var P = root.V8Export || (typeof require === 'function' ? require('./v8-export.js') : null);
    var c = P._.pictureContent(r.pic);
    if (!c) { o.line('<Picture/>'); return; }
    o.open('<Picture>');
    c.xml.forEach(function (x) {
        /* a picture the form table does not know: the platform's by the schemas' exports, else the configuration's */
        x = x.replace(/>0:([0-9a-f-]{36})</, function (all, id) { var n = MORE_STD_PICTURES[id] ? 'StdPicture.' + MORE_STD_PICTURES[id] : ctx.names(id); return n ? '>' + esc(n) + '<' : all; });
        o.line(x.replace(/<xr:(\w+)/, '<$1' + READABLE).replace(/<\/xr:/, '</'));
    });
    o.close('</Picture>');
    if (c.file && ctx.pictures) ctx.pictures.push({ file: 'Items/' + r.nm + '/' + c.file.name, data: c.file.data });
}

function item(o, r, byId, ctx) {
    var f = r.fmt, k = r.kind;
    o.open('<' + k + ' id="' + r.id + '"' + (r.uuid ? ' uuid="' + r.uuid + '"' : '') + '>');
    o.open('<Properties>');
    o.leaf('Name', r.nm);
    ml(o, 'Title', r.title);
    ml(o, 'ToolTip', f[5]);
    o.leaf('TabOrder', r.tab);
    o.leaf('BackColor', color(f[1], ctx));
    o.leaf('TextColor', color(f[3], ctx));
    o.leaf('LineColor', color(f[2], ctx));
    o.leaf('GroupNumber', f[12]);
    o.leaf('ZOrder', f[9]);
    o.leaf('Hyperlink', bool(f[10]));
    o.leaf('Transparent', bool(f[11]));
    fontLine(o, f[4], ctx);
    o.leaf('HorizontalAlign', pick(H_ALIGN, f[6], 'horizontal alignment'));
    o.leaf('VerticalAlign', pick(V_ALIGN, f[7], 'vertical alignment'));
    o.leaf('PictureLocation', pick(PIC_LOC, f[8], 'picture location'));
    if (k === 'ConnectionLine') {
        o.open('<PivotPoints>');
        r.pts.forEach(function (p) { o.line('<Point x="' + p[0] + '" y="' + p[1] + '"/>'); });
        o.close('</PivotPoints>');
        if (r.segs.length) {
            o.open('<ManualyMovedSegments>');
            r.segs.forEach(function (s) {
                o.open('<Segment index="' + s[4] + '">');
                o.line('<Start x="' + s[0] + '" y="' + s[1] + '"/>');
                o.line('<End x="' + s[2] + '" y="' + s[3] + '"/>');
                o.close('</Segment>');
            });
            o.close('</ManualyMovedSegments>');
        }
        var a = byId[String(r.from)], b = byId[String(r.to)];
        o.open('<Connect>');
        o.open('<From>'); o.leaf('Item', a ? a.nm : ''); o.leaf('PortIndex', r.fromPort); o.close('</From>');
        o.open('<To>'); o.leaf('Item', b ? b.nm : ''); o.leaf('PortIndex', r.toPort); o.close('</To>');
        o.close('</Connect>');
        borderLine(o, 'Line', r.lineRec);
        o.leaf('DecorativeLine', r.deco ? 'true' : 'false');
        o.leaf('TextLocation', r.textMiddle ? 'Middle' : 'FirstSegment');
        o.leaf('BeginArrow', pick(ARROW, r.begin, 'arrow'));
        o.leaf('EndArrow', pick(ARROW, r.end, 'arrow'));
    } else {
        o.line('<Location top="' + r.loc[1] + '" left="' + r.loc[0] + '" bottom="' + r.loc[3] + '" right="' + r.loc[2] + '"/>');
        if (k !== 'Decoration') borderLine(o, 'Border', r.border);
        picture(o, r, ctx);
        o.leaf('PictureSize', pick(PIC_SIZE, r.size, 'picture size'));
        if (k === 'Activity') {
            o.leaf('TaskDescription', S(r.task));
            o.leaf('Explanation', S(r.explanation));
            o.leaf('Group', bool(r.group));
            addressing(o, r.addr, ctx);
        } else if (k === 'Condition') {
            o.leaf('TruePortIndex', r.truePort);
            o.leaf('FalsePortIndex', r.falsePort);
        } else if (k === 'SubBusinessProcess') {
            o.leaf('Subprocess', /^0{8}-/.test(r.process) ? '' : ctx.names(r.process));
            o.leaf('TaskDescription', S(r.task));
        } else if (k === 'Switch') {
            r.cases.forEach(function (c) {
                o.open('<Case>');
                o.leaf('sch:name', S(c.name));
                ml(o, 'sch:description', c.title);
                o.leaf('sch:backColor', color(c.color, ctx));
                o.close('</Case>');
            });
        } else if (k === 'Decoration') {
            o.leaf('Shape', pick(SHAPE, r.shape, 'shape'));
            o.leaf('FlipMode', r.flip);
            o.line('<Angle xsi:type="xs:decimal">' + r.angle + '</Angle>');
        }
    }
    o.close('</Properties>');
    if (EVENTS[k]) events(o, k, r.events, ctx);
    o.close('</' + k + '>');
}

function braceString(s) { return { s: String(s) }; }

function flowchartTree(doc, ctx) {
    function children(el, tag) { return el ? el.kids.filter(function (child) { return child.tag === tag; }) : []; }
    function child(el, tag) { return el && el.kids.find(function (node) { return node.tag === tag; }); }
    function value(el, tag) { var node = child(el, tag); return node ? node.text.trim() : ''; }
    function literal(el, tag) {
        var node = child(el, tag);
        // Export removes one CR from each CRLF in the stream, leaving any preceding CR.
        return braceString(node ? node.text.replace(/\n/g, CRLF) : '');
    }
    function flag(v) { return v === 'true' ? '1' : '0'; }
    function code(table, name, what) {
        var key = Object.keys(table).find(function (k) { return table[k] === name; });
        if (key === undefined) throw new Error('Flowchart: unknown ' + what + ' ' + name);
        return key;
    }
    function list(values) { return [String(values.length)].concat(values); }
    function localized(el) {
        return ['1'].concat(list(children(el, 'item').map(function (entry) {
            return [literal(entry, 'lang'), literal(entry, 'content')];
        })));
    }
    function required(v, what) {
        if (v == null || v === '') throw new Error('Flowchart: missing ' + what);
        return v;
    }
    function border(node) {
        return ['4', '0', ['0'], code(LINE_STYLE, value(node, 'style'), 'line style'),
            node.attrs.width, flag(node.attrs.gap), 'e45c0cd8-a878-4bcb-8e1a-af934481e1cc', '0'];
    }
    function coordinates(el) { return [el.attrs.x, el.attrs.y]; }
    function pictureCell(node, name) {
        var ref = child(node, 'Ref');
        if (ref) {
            var id = Object.keys(MORE_STD_PICTURES).find(function (uuid) { return ref.text.trim() === 'StdPicture.' + MORE_STD_PICTURES[uuid]; });
            if (id) node = Object.assign({}, node, { kids: node.kids.map(function (entry) {
                return entry === ref ? Object.assign({}, entry, { text: '0:' + id }) : entry;
            }) });
        }
        return required(ctx.picture(node, name), 'picture ' + name);
    }
    function format(p) {
        return ['7', ctx.color(value(p, 'BackColor')), ctx.color(value(p, 'LineColor')), ctx.color(value(p, 'TextColor')),
            required(ctx.font(child(p, 'Font').attrs), 'font'), localized(child(p, 'ToolTip')),
            code(H_ALIGN, value(p, 'HorizontalAlign'), 'horizontal alignment'), code(V_ALIGN, value(p, 'VerticalAlign'), 'vertical alignment'),
            code(PIC_LOC, value(p, 'PictureLocation'), 'picture location'), value(p, 'ZOrder'), flag(value(p, 'Hyperlink')),
            flag(value(p, 'Transparent')), value(p, 'GroupNumber'), '0'];
    }
    function eventCells(node) {
        var byName = new Map(children(child(node, 'Events'), 'Event').map(function (event) { return [event.attrs.name, event.text]; }));
        var cells = [];
        EVENTS[node.tag].forEach(function (name, index) {
            var handler = byName.get(name);
            if (handler) cells.push([String(index), braceString(handler)]);
        });
        return list(cells);
    }
    function addressingCells(p) {
        var cells = children(child(p, 'AddressingAttributes'), 'AddressingAttribute').map(function (el) {
            var val = child(el, 'Value');
            return [required(ctx.id(el.attrs.ref), el.attrs.ref), required(ctx.address(val), 'addressing value')];
        });
        cells.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
        return list(cells);
    }
    function shapePoints(kind, l, t, r, b) {
        var h = b - t, middleX = l + Math.floor((r - l) / 2), middleY = t + Math.floor(h / 2);
        var corner = Math.floor((h - 1) * 0.3);
        var points;
        if (kind === 'Start') points = [[l, t], [r - 1, t], [r - 1, b - corner], [middleX, b - 1], [l, b - corner]];
        else if (kind === 'Completion') points = [[middleX, t], [r - 1, t + corner], [r - 1, b - 1], [l, b - 1], [l, t + corner]];
        else if (kind === 'Condition') points = [[l, middleY], [l + corner, t], [r - 1 - corner, t], [r - 1, middleY], [r - 1 - corner, b - 1], [l + corner, b - 1]];
        else if (kind === 'Split') points = [[l, t], [r - 2, t], [middleX - 1, b - 1]];
        else if (kind === 'Join') points = [[l, b - 1], [r - 2, b - 1], [middleX - 1, t]];
        else points = [[l, t], [r - 1, t], [r - 1, b - 1], [l, b - 1]];
        return [String(points.length)].concat(points.flat().map(String));
    }

    var items = child(doc, 'Items'), nodes = items ? items.kids : [];
    var byName = new Map(nodes.map(function (node) { return [value(child(node, 'Properties'), 'Name'), node]; }));
    var switchBranches = new Map();
    function connection(p, head, fmt) {
        var conn = child(p, 'Connect'), from = child(conn, 'From'), to = child(conn, 'To');
        var a = byName.get(value(from, 'Item')), b = byName.get(value(to, 'Item')), fromPort = value(from, 'PortIndex');
        var branch = '0';
        if (a && a.tag === 'Condition') branch = fromPort === value(child(a, 'Properties'), 'TruePortIndex') ? '1' : '0';
        if (a && a.tag === 'Switch') {
            branch = String(switchBranches.get(a) || 0);
            switchBranches.set(a, +branch + 1);
        }
        var points = children(child(p, 'PivotPoints'), 'Point').map(coordinates);
        var segments = children(child(p, 'ManualyMovedSegments'), 'Segment').map(function (segment) {
            return coordinates(child(segment, 'Start')).concat(coordinates(child(segment, 'End')), segment.attrs.index);
        });
        var body = [fmt, '6', String(points.length)].concat(points.flat(), [
            border(child(p, 'Line')), value(p, 'TextLocation') === 'Middle' ? '1' : '0', fromPort, value(to, 'PortIndex'), String(segments.length)
        ], segments.flat(), [code(ARROW, value(p, 'BeginArrow'), 'begin arrow'), code(ARROW, value(p, 'EndArrow'), 'end arrow')]);
        return [head, '3', a ? a.attrs.id : '0', branch, b ? b.attrs.id : '0', flag(value(p, 'DecorativeLine')), [body]];
    }
    function encode(node) {
        var kind = node.tag, p = child(node, 'Properties'), name = value(p, 'Name');
        var head = ['4', node.attrs.id, localized(child(p, 'Title')), literal(p, 'Name'), value(p, 'TabOrder')];
        var fmt = format(p);
        if (kind === 'ConnectionLine') return connection(p, head, fmt);
        var loc = child(p, 'Location').attrs, rect = [loc.left, loc.top, loc.right, loc.bottom];
        var size = code(PIC_SIZE, value(p, 'PictureSize'), 'picture size');
        var picture = child(p, 'Picture');
        var pic = picture && picture.kids.length ? pictureCell(picture, name)
            : ['4', '0', ['0'], braceString(''), '-1', '-1', '1', '0', braceString('')];
        if (kind === 'Decoration') return [head, '2', [[fmt, '6'].concat(rect, [
            size, pic, fmt[11], code(SHAPE, value(p, 'Shape'), 'shape'), value(p, 'FlipMode'), value(p, 'Angle')
        ])]];
        var geo = [fmt, '5'].concat(rect, shapePoints(kind, +loc.left, +loc.top, +loc.right, +loc.bottom), [size, pic, border(child(p, 'Border'))]);
        var group = [geo, '1'];
        var itemHead = [head, '4', required(node.attrs.uuid, 'UUID ' + name), '0'];
        var version = { Activity: '8', Completion: '2', Start: '2', Switch: '2', Processing: '0' }[kind] || '1';
        var record = [itemHead, version, [group]];
        if (kind === 'Activity') {
            group[1] = '3';
            group.push('2', '0');
            record.push(literal(p, 'Explanation'), flag(value(p, 'Group')), eventCells(node), addressingCells(p), literal(p, 'TaskDescription'));
        } else if (kind === 'Condition') {
            group[1] = '3';
            group.push(value(p, 'TruePortIndex'), value(p, 'FalsePortIndex'));
            record.push(eventCells(node));
        } else if (kind === 'Switch') {
            var cases = children(p, 'Case');
            group[1] = '2';
            group.push(String(cases.length));
            cases.forEach(function (entry) { group.push(localized(child(entry, 'description')), ctx.color(value(entry, 'backColor'))); });
            record.push.apply(record, list(cases.map(function (entry) { return literal(entry, 'name'); })));
            record.push(eventCells(node));
        } else if (kind === 'SubBusinessProcess') {
            var process = value(p, 'Subprocess');
            record.push(eventCells(node), process ? required(ctx.id(process), process) : '00000000-0000-0000-0000-000000000000',
                literal(p, 'TaskDescription'));
        } else if (EVENTS[kind]) record.push(eventCells(node));
        return record;
    }
    if (!doc || doc.tag !== 'GraphicalSchema') throw new Error('Flowchart: no GraphicalSchema root');
    var print = child(doc, 'PrintParameters'), printCells = [];
    Object.keys(PRINT).forEach(function (key) {
        var name = PRINT[key], v = value(print, name);
        if (v === '') return;
        if (name === 'BlackAndWhite') v = flag(v);
        if (name === 'FitPageMode') v = code(FIT, v, 'fit mode');
        if (name === 'PageOrientation') v = code(PAGE_ORIENTATION, v, 'page orientation');
        printCells.push(key, [braceString('N'), v]);
    });
    var header = ['1', ctx.color(value(doc, 'BackColor')), flag(value(doc, 'GridEnabled')), value(doc, 'GridHorizontalStep'),
        value(doc, 'GridVerticalStep'), code(GRID, value(doc, 'DrawGridMode'), 'grid mode'), String(printCells.length / 2)].concat(printCells);
    var result = ['5', [header], String(nodes.length)];
    nodes.forEach(function (node) { result.push(code(KINDS, node.tag, 'item kind'), encode(node)); });
    result.push(String(nodes.length));
    return result;
}

function contextItemsXml(tree, w, ctx) {
    var prefix = 'd4p1:';
    function leaf(tag, value, attrs) {
        if (value === '') w.empty(prefix + tag, attrs);
        else w.leaf(prefix + tag, value, attrs);
    }
    function fields(tags, values) { tags.forEach(function (tag, i) { leaf(tag, values[i]); }); }
    function localized(tag, value) {
        if (value?.[1] === '1') w.local(prefix + tag, ['1', '1', [braceString('#'), value[2][1]]]);
        else if (Number(value?.[1])) w.local(prefix + tag, value);
        else w.empty(prefix + tag);
    }
    function tuple(tag, tags, values) {
        w.open(prefix + tag);
        fields(tags, values);
        w.close(prefix + tag);
    }
    for (var i = 3; i < tree.length - 1; i += 2) {
        var type = tree[i], raw = tree[i + 1];
        if (type !== '0' && type !== '1') throw new Error('Неизвестный элемент графической схемы: ' + type);
        var r = readItem(KINDS[type], raw), f = r.fmt;
        if (!Array.isArray(f) || f[0] !== '7' || f.length !== 14) throw new Error('Неверный формат элемента графической схемы');
        w.open(prefix + 'item');
        fields(['itemType', 'itemId', 'currentLanguage'], [type, r.id, '#']);
        localized('itemTitle', r.title);
        localized('tipText', f[5]);
        fields(['itemCode', 'itemTabOrder', 'backColor', 'textColor', 'lineColor', 'groupNum', 'zOrder', 'hyperlink', 'transparent'],
            [r.nm, r.tab, color(f[1], ctx), color(f[3], ctx), color(f[2], ctx), f[12], f[9], bool(f[10]), bool(f[11])]);
        w.empty(prefix + 'textFont', TX.fontText(f[4], ctx.names) || ' kind="AutoFont"');
        fields(['alignHor', 'alignVer', 'picturePlacement'],
            [pick(H_ALIGN, f[6], 'alignHor'), pick(V_ALIGN, f[7], 'alignVer'), pick(PIC_LOC, f[8], 'picturePlacement')]);
        if (type === '0') {
            fields(['rectLeft', 'rectRight', 'rectTop', 'rectBottom'], [r.loc[0], r.loc[2], r.loc[1], r.loc[3]]);
            if (r.pic?.[0] !== '4' || r.pic[1] !== '0') throw new Error('Неизвестная картинка графической схемы');
            w.empty(prefix + 'picture');
            fields(['pictureStyle', 'shape', 'flipMode'], [r.size, pick(SHAPE, r.shape, 'shape'), r.flip]);
            leaf('angle', r.angle, ' xsi:type="xs:decimal"');
        } else {
            r.pts.forEach(function (point) { tuple('point', ['x', 'y'], point); });
            r.segs.forEach(function (segment) { tuple('userSegment', ['startX', 'startY', 'endX', 'endY', 'startIndex'], segment); });
            w.open(prefix + 'border', ' width="' + r.lineRec[4] + '" gap="' + bool(r.lineRec[5]) + '"');
            w.leaf('v8ui:style', pick(LINE_STYLE, r.lineRec[3], 'line style'), ' xsi:type="d4p1:ConnectorLineType"');
            w.close(prefix + 'border');
            fields(['connectFromItemId', 'connectFromPortIndex', 'connectToItemId', 'decorativeLine', 'portIndexFrom', 'portIndexTo',
                'textPos', 'beginArrowStyle', 'endArrowStyle'], [raw[2], raw[3], raw[4], bool(raw[5]), r.fromPort, r.toPort,
                r.textMiddle ? 'Middle' : 'FirstSegment', pick(ARROW, r.begin, 'begin arrow'), pick(ARROW, r.end, 'end arrow')]);
        }
        w.close(prefix + 'item');
    }
}

function contextItemsTree(items, ctx) {
    function child(node, tag) { return node?.kids.find(function (entry) { return entry.tag === tag; }); }
    function value(node, tag) { return child(node, tag)?.text.trim() || ''; }
    function tuple(node, tags) { return tags.map(function (tag) { return value(node, tag); }); }
    function code(map, name) {
        var value = Object.keys(map).find(function (key) { return map[key] === name; });
        if (value === undefined) throw new Error('Неизвестное значение элемента графической схемы: ' + name);
        return value;
    }
    function flag(text) { return code({ 0: 'false', 1: 'true' }, text); }
    function localized(node) {
        var values = node?.kids || [];
        return ['1', String(values.length)].concat(values.map(function (item) {
            return [braceString(value(item, 'lang')), braceString(child(item, 'content').text.replace(/\n/g, CRLF))];
        }));
    }
    var records = [];
    var common = ['itemType', 'itemId', 'currentLanguage', 'itemTitle', 'tipText', 'itemCode', 'itemTabOrder', 'backColor', 'textColor',
        'lineColor', 'groupNum', 'zOrder', 'hyperlink', 'transparent', 'textFont', 'alignHor', 'alignVer', 'picturePlacement'];
    var decoration = ['rectLeft', 'rectRight', 'rectTop', 'rectBottom', 'picture', 'pictureStyle', 'shape', 'flipMode', 'angle'];
    var connector = ['point', 'userSegment', 'border', 'connectFromItemId', 'connectFromPortIndex', 'connectToItemId', 'decorativeLine',
        'portIndexFrom', 'portIndexTo', 'textPos', 'beginArrowStyle', 'endArrowStyle'];
    items.forEach(function (item) {
        var type = value(item, 'itemType');
        if (value(item, 'currentLanguage') !== '#' || type !== '0' && type !== '1') throw new Error('Неизвестный элемент графической схемы: ' + type);
        var properties = common.concat(type === '0' ? decoration : connector);
        if (item.kids.some(function (entry) { return !properties.includes(entry.tag); })) throw new Error('Неизвестное свойство элемента графической схемы');
        var head = ['4', value(item, 'itemId'), localized(child(item, 'itemTitle')), braceString(value(item, 'itemCode')), value(item, 'itemTabOrder')];
        var fmt = ['7'].concat(tuple(item, ['backColor', 'lineColor', 'textColor']).map(ctx.color), [
            ctx.font(child(item, 'textFont')?.attrs), localized(child(item, 'tipText')), code(H_ALIGN, value(item, 'alignHor')),
            code(V_ALIGN, value(item, 'alignVer')), code(PIC_LOC, value(item, 'picturePlacement')), value(item, 'zOrder'),
            flag(value(item, 'hyperlink')), flag(value(item, 'transparent')), value(item, 'groupNum'), '0']);
        if (fmt.slice(1, 5).some(function (cell) { return !Array.isArray(cell); })) throw new Error('Неверное оформление элемента графической схемы');
        if (type === '0') {
            var picture = child(item, 'picture');
            if (!picture || picture.kids.length || picture.text.trim()) throw new Error('Неизвестная картинка графической схемы');
            var rect = tuple(item, ['rectLeft', 'rectTop', 'rectRight', 'rectBottom']);
            var emptyPic = ['4', '0', ['0'], braceString(''), '-1', '-1', '1', '0', braceString('')];
            var body = [fmt, '6'].concat(rect, [value(item, 'pictureStyle'), emptyPic, fmt[11], code(SHAPE, value(item, 'shape')),
                value(item, 'flipMode'), value(item, 'angle')]);
            records.push(type, [head, '2', [body]]);
            return;
        }
        var points = item.kids.filter(function (entry) { return entry.tag === 'point'; });
        var segments = item.kids.filter(function (entry) { return entry.tag === 'userSegment'; });
        var border = child(item, 'border');
        var line = ['4', '0', ['0'], code(LINE_STYLE, value(border, 'style')), border.attrs.width,
            flag(border.attrs.gap), 'e45c0cd8-a878-4bcb-8e1a-af934481e1cc', '0'];
        var connection = [fmt, '6', String(points.length)].concat(points.flatMap(function (point) { return tuple(point, ['x', 'y']); }), [
            line, code({ 0: 'FirstSegment', 1: 'Middle' }, value(item, 'textPos')), value(item, 'portIndexFrom'), value(item, 'portIndexTo'), String(segments.length)
        ], segments.flatMap(function (segment) { return tuple(segment, ['startX', 'startY', 'endX', 'endY', 'startIndex']); }), [
            code(ARROW, value(item, 'beginArrowStyle')), code(ARROW, value(item, 'endArrowStyle'))]);
        records.push(type, [head, '3', value(item, 'connectFromItemId'), value(item, 'connectFromPortIndex'), value(item, 'connectToItemId'),
            flag(value(item, 'decorativeLine')), [connection]]);
    });
    return records;
}

var api = { flowchartXml: flowchartXml, flowchartTree: flowchartTree, contextItemsXml: contextItemsXml, contextItemsTree: contextItemsTree,
    routePointNames: routePointNames };
root.V8FlowchartXml = api;
if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
