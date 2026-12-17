/* The settings of a planner attribute of a form (<Settings xsi:type="pl:Planner">) <-> the value
 * {"#", 43dc7f37…, {8, …}} the form keeps in the attribute's property bag {0, 1, "Planner", value}.
 * The record was read off ibcmd's builds of synthetic forms (one property at a time); the names are
 * those of the XDTO package http://v8.1c.ru/8.3/data/planner. Items (with their replacements),
 * dimensions (with nested items), periods and background intervals translate; an item's schedule,
 * actions or picture and an interval's labels are refused: ibcmd 8.3.27 builds none of them. */
(function (root) {
'use strict';
var TX = root.V8TemplateXml || (typeof require === 'function' ? require('./v8-template-xml.js') : null);
var GX = root.V8GeoXml || (typeof require === 'function' ? require('./v8-geo-xml.js') : null);

var PLANNER = '43dc7f37-5b1d-42a7-8f28-f545080d0255', CHART_NS = 'http://v8.1c.ru/8.2/data/chart';
var BORDER_ID = '48312c09-257f-4b29-b280-284dd89efc1e', LINE_ID = 'e5cabe59-d992-4d31-8086-3116931aff81';
var UNIT = { 5: 'Second', 10: 'Minute', 20: 'Hour', 30: 'Day', 40: 'Week', 50: 'Month', 60: 'Quarter', 70: 'Year' };
var PLACEMENT = ['Top', 'Bottom', 'Left', 'Right'];
var DAY_RULE = { 1: 'MonthDay', 2: 'WeekDay', 3: 'MonthDayWeekDay', 4: 'WeekDayMonthDay' };
var TIME_REPRESENTATION = ['DontDisplay', 'BeginTime', 'BeginAndEndTime'];
var BEHAVIOR = ['CollapseItems', 'ShowAllItems'];
var BWA = ['false', 'true', 'auto'];
var TEXT_TYPE = ['String', 'FormattedString'];
var LINE_STYLE = ['None', 'Solid', 'Dotted', 'Dashed', 'DashDotted', 'DashDottedDotted'];
var EDIT_MODE = ['DisableEdit', 'DisableDragAndStretch', 'DisableStretch', 'EnableEdit'];
var EMPTY_PICTURE = ['4', '0', ['0'], { s: '' }, '-1', '-1', '1', '0', { s: '' }];
var NO_DATE = '00010101000000';
var BORDER = { 0: 'WithoutBorder', 1: 'Single', 2: 'Embossed', 3: 'Indented', 4: 'Underline', 5: 'DoubleUnderline', 6: 'Rounded', 7: 'Overline', 200: 'Double' };

function fail(m) { throw new Error('Планировщик: ' + m); }
function pick(map, v, what) { var x = map[+v]; if (x === undefined) fail('неизвестный код ' + what + ' ' + v); return x; }
function code(map, v, what) {
    var keys = Object.keys(map);
    for (var i = 0; i < keys.length; i++) if (map[keys[i]] === v) return keys[i];
    fail('неизвестное значение ' + what + ' ' + v);
}
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function b(v) { return String(v) === '1' ? 'true' : 'false'; }
function date(v) { var s = String(v); return s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6, 8) + 'T' + s.slice(8, 10) + ':' + s.slice(10, 12) + ':' + s.slice(12, 14); }
function from85(c) { return GX ? GX.cellFrom85(c) : c; }
function defaultBorder() { return ['3', '0', ['0'], '1', '1', '0', BORDER_ID]; }

// ---------------------------------------------------------------- record -> XML

/* the lines of <Settings> at `depth` tabs; `value` is {"#", 43dc7f37…, record} */
function plannerXml(value, opts) {
    opts = opts || {};
    if (!Array.isArray(value) || value[1] !== PLANNER || !Array.isArray(value[2])) fail('неизвестная запись');
    var r = value[2], names = opts.names || function () { return undefined; }, lines = [];
    var early = r[0] === '2', legacy = r[0] === '6';
    if (!early && !legacy && r[0] !== '8') fail('версия ' + r[0]);
    var tab = function (d) { return new Array(d + 1).join('\t'); }, d0 = opts.depth || 0;
    function line(d, s) { lines.push(tab(d0 + d) + s); }
    function leaf(d, tag, v, attrs) { line(d, '<' + tag + (attrs || '') + '>' + v + '</' + tag + '>'); }
    function color(c) { return TX.colorText(from85(c), names) || 'auto'; }
    function font(d, tag, c) {
        var a = TX.fontText(from85(c), names);
        line(d, '<' + tag + (a == null ? ' kind="AutoFont"' : a) + '/>');
    }
    function local(d, tag, c) {
        var n = +c[1];
        if (!n) return line(d, '<' + tag + '/>');
        line(d, '<' + tag + '>');
        for (var i = 0; i < n; i++) {
            line(d + 1, '<v8:item>'); leaf(d + 2, 'v8:lang', esc(c[2 + i][0].s)); leaf(d + 2, 'v8:content', esc(c[2 + i][1].s)); line(d + 1, '</v8:item>');
        }
        line(d, '</' + tag + '>');
    }
    function lineEl(d, tag, c, ns) {
        if (!Array.isArray(c) || c[0] !== '4' || c[6] !== LINE_ID) fail('линия');
        var a = (ns || '') + ' width="' + c[4] + '" gap="' + b(c[7]) + '"';
        line(d, '<' + tag + a + '>'); leaf(d + 1, 'v8ui:style', pick(LINE_STYLE, c[3], 'линии'), ' xsi:type="v8ui:ChartLineType"'); line(d, '</' + tag + '>');
    }
    function str(d, tag, v) { var t = v && v.s != null ? v.s : ''; if (t === '') line(d, '<' + tag + '/>'); else leaf(d, tag, esc(t)); }
    /* a value of anyType: undefined, string, number, boolean, date */
    function anyValue(d, tag, v) {
        var k = Array.isArray(v) && v[0] && v[0].s;
        if (k === 'U' && v.length === 1) return line(d, '<' + tag + ' xsi:nil="true"/>');
        if (k === 'S' && v.length === 2) return v[1].s === '' ? line(d, '<' + tag + ' xsi:type="xs:string"/>') : leaf(d, tag, esc(v[1].s), ' xsi:type="xs:string"');
        if (k === 'N' && v.length === 2) return leaf(d, tag, String(v[1]), ' xsi:type="xs:decimal"');
        if (k === 'B' && v.length === 2) return leaf(d, tag, b(v[1]), ' xsi:type="xs:boolean"');
        if (k === 'D' && v.length === 2) return leaf(d, tag, date(v[1]), ' xsi:type="xs:dateTime"');
        fail('значение ' + JSON.stringify(v));
    }
    function pairs(d, tag, c) {
        if (!Array.isArray(c) || +c[0] !== c.length - 1) fail('значения измерений');
        if (c[0] === '0') return line(d, '<' + tag + '/>');
        line(d, '<' + tag + '>');
        for (var i = 1; i < c.length; i++) { line(d + 1, '<v8:pair>'); anyValue(d + 2, 'v8:Key', c[i][0]); anyValue(d + 2, 'v8:Value', c[i][1]); line(d + 1, '</v8:pair>'); }
        line(d, '</' + tag + '>');
    }
    function borderEl(d, br) {
        if (!Array.isArray(br) || br[0] !== '3' ||
            br[6] !== BORDER_ID && br[6] !== '00000000-0000-0000-0000-000000000000') fail('рамка');
        line(d, '<pl:border width="' + br[4] + '">'); leaf(d + 1, 'v8ui:style', pick(BORDER, br[3], 'рамки'), ' xsi:type="v8ui:ControlBorderType"'); line(d, '</pl:border>');
    }
    /* {1, {1, 1, {"#", text}}, formatted}: the text again as a local string and the formatted flag */
    function textTail(d, c, text) {
        var t = text && text.s != null ? text.s : '';
        var want = t === '' ? ['1', '0'] : ['1', '1', [{ s: '#' }, { s: t }]];
        if (!Array.isArray(c) || c[0] !== '1' || JSON.stringify(c[1]) !== JSON.stringify(want) || c.length !== 3) fail('текст ' + JSON.stringify(c));
        leaf(d, 'pl:textFormatted', b(c[2]));
    }
    function colors(d, c, at) { leaf(d, 'pl:borderColor', color(c[at])); leaf(d, 'pl:backColor', color(c[at + 2])); leaf(d, 'pl:textColor', color(c[at + 1])); font(d, 'pl:font', c[at + 3]); }
    /* an item {3, value, picture, begin, end, text, 3 colours, font, deleted, replaced at, dimension values, schedule, n, replacement…, tooltip, id, border, actions, formatted, edit mode} */
    function item(d, tag, c) {
        if (!Array.isArray(c) || c[0] !== '2' && c[0] !== '3') fail('элемент');
        var legacyItem = c[0] === '2';
        if (JSON.stringify(c[2]) !== JSON.stringify(EMPTY_PICTURE)) fail('картинка элемента');
        if (c[13] !== '0') fail('расписание элемента');
        var n = +c[14], at = 15 + n;
        if (c.length !== at + (legacyItem ? 2 : 6)) fail('поля элемента');
        if (!legacyItem && c[at + 3] !== '0') fail('действия элемента');
        line(d, '<' + tag + '>');
        anyValue(d + 1, 'pl:value', c[1]); str(d + 1, 'pl:text', c[5]); str(d + 1, 'pl:tooltip', c[at]);
        leaf(d + 1, 'pl:begin', date(c[3])); leaf(d + 1, 'pl:end', date(c[4]));
        colors(d + 1, c, 6);
        pairs(d + 1, 'pl:dimensionValues', c[12]);
        leaf(d + 1, 'pl:replacementDate', date(c[11])); leaf(d + 1, 'pl:deleted', b(c[10]));
        for (var i = 0; i < n; i++) item(d + 1, 'pl:replacementItem', c[15 + i]);
        leaf(d + 1, 'pl:id', c[at + 1]);
        leaf(d + 1, 'pl:textFormatted', legacyItem ? 'false' : b(c[at + 4]));
        borderEl(d + 1, legacyItem ? defaultBorder() : c[at + 2]);
        leaf(d + 1, 'pl:editMode', legacyItem ? 'EnableEdit' : pick(EDIT_MODE, c[at + 5], 'редактирования'));
        line(d, '</' + tag + '>');
    }
    /* a dimension {1, value, text, 3 colours, font, n, item…, text tail}; its item {3, …, n, item…, only subordinates, text tail} */
    function dimension(d, tag, c, top) {
        if (!Array.isArray(c) || c[0] !== (top ? '1' : '3')) fail('измерение');
        var n = +c[7], at = 8 + n;
        if (c.length !== at + (top ? 1 : 2)) fail('поля измерения');
        line(d, '<' + tag + '>');
        anyValue(d + 1, 'pl:value', c[1]); str(d + 1, 'pl:text', c[2]); colors(d + 1, c, 3);
        if (!top) leaf(d + 1, 'pl:showOnlySubordinatesAreas', b(c[at]));
        for (var i = 0; i < n; i++) dimension(d + 1, 'pl:item', c[8 + i], false);
        textTail(d + 1, c[top ? at : at + 1], c[2]);
        line(d, '</' + tag + '>');
    }
    /* the record: {8, n, item…, n, dimension…, 16 fields, time scale, n, period…, n, interval…, 11 fields} */
    var ni = +r[1], pos = 2 + ni, items = r.slice(2, pos), nd = +r[pos], dims = r.slice(pos + 1, pos + 1 + nd);
    r = ['8', '0', '0'].concat(r.slice(pos + 1 + nd));
    var np = +r[19], periods = r.slice(20, 20 + np), nb = +r[20 + np], backs = r.slice(21 + np, 21 + np + nb);
    r = r.slice(0, 19).concat(['0', '0'], r.slice(21 + np + nb));
    if (early) {
        if (r.length !== 23) fail('лишние поля записи');
        // This version ends at the time representation; the platform supplies the remaining defaults.
        r.push('0', '1', '1', '0', '0', '2', '2', defaultBorder(), '0');
    }
    line(0, '<Settings xmlns:pl="http://v8.1c.ru/8.3/data/planner" xsi:type="pl:Planner">');
    items.forEach(function (c) { item(1, 'pl:item', c); });
    dims.forEach(function (c) { dimension(1, 'pl:dimension', c, true); });
    leaf(1, 'pl:borderColor', color(r[3])); leaf(1, 'pl:backColor', color(r[5])); leaf(1, 'pl:textColor', color(r[4])); leaf(1, 'pl:lineColor', color(r[6]));
    font(1, 'pl:font', r[7]);
    leaf(1, 'pl:beginOfRepresentationPeriod', date(r[8])); leaf(1, 'pl:endOfRepresentationPeriod', date(r[9]));
    leaf(1, 'pl:alignElementsOfTimeScale', b(r[10])); leaf(1, 'pl:displayTimeScaleWrapHeaders', b(r[11])); leaf(1, 'pl:displayWrapHeaders', b(r[12]));
    local(1, 'pl:timeScaleWrapHeadersFormat', r[13]);
    leaf(1, 'pl:periodicVariantUnit', pick(UNIT, r[14], 'единицы')); leaf(1, 'pl:periodicVariantRepetition', r[15]);
    leaf(1, 'pl:timeScaleWrapBeginIndent', r[16]); leaf(1, 'pl:timeScaleWrapEndIndent', r[17]);
    /* the time scale {3, placement, n, level…, transparent, back colour, text colour, current level} */
    var ts = r[18], NS = ' xmlns="' + CHART_NS + '"';
    if (!Array.isArray(ts) || ts[0] !== '3') fail('шкала времени');
    var nl = +ts[2];
    line(1, '<pl:timeScale>');
    leaf(2, 'placement', pick(PLACEMENT, ts[1], 'размещения шкалы'), NS);
    for (var i = 0; i < nl; i++) {
        var lv = ts[3 + i];
        if (!Array.isArray(lv) || lv[0] !== '8') fail('уровень шкалы');
        if (JSON.stringify(lv[8]) !== JSON.stringify(['0', ['1', '0', '0']])) fail('метки уровня шкалы');
        line(2, '<level' + NS + '>');
        leaf(3, 'measure', pick(UNIT, lv[1], 'единицы')); leaf(3, 'interval', lv[2]); leaf(3, 'show', b(lv[3]));
        lineEl(3, 'line', lv[4]);
        leaf(3, 'scaleColor', color(lv[5])); leaf(3, 'dayFormatRule', pick(DAY_RULE, lv[6], 'правила дней'));
        local(3, 'format', lv[7]);
        line(3, '<labels>'); leaf(4, 'ticks', '0'); line(3, '</labels>');
        leaf(3, 'backColor', color(lv[9])); leaf(3, 'textColor', color(lv[10])); leaf(3, 'showPereodicalLabels', b(lv[11]));
        line(2, '</level>');
    }
    var at = 3 + nl;
    leaf(2, 'transparent', b(ts[at]), NS); leaf(2, 'backColor', color(ts[at + 1]), NS); leaf(2, 'textColor', color(ts[at + 2]), NS); leaf(2, 'currentLevel', ts[at + 3], NS);
    line(1, '</pl:timeScale>');
    periods.forEach(function (c) {
        if (!Array.isArray(c) || c[0] !== '1') fail('период');
        // The current day: the platform writes the day of the export in place of the stored one (БЛМ, ibcmd 8.5.4).
        var today = opts.today && c[3] === '1' && c.length === 5 && JSON.stringify(c[4]) === JSON.stringify(['1', NO_DATE, NO_DATE]) &&
            /000000$/.test(c[1]) && c[2] === c[1].slice(0, 8) + '235959' ? opts.today : '';
        if (!today && (c[3] !== '0' || c.length !== 4)) fail('период');
        line(1, '<pl:period>'); leaf(2, 'pl:begin', date(today ? today + '000000' : c[1])); leaf(2, 'pl:end', date(today ? today + '235959' : c[2])); line(1, '</pl:period>');
    });
    /* an interval {3, begin, end, colour, 1, dimension values, labels, border, border colour} */
    backs.forEach(function (c) {
        if (!Array.isArray(c) || c[0] !== '3' || c[4] !== '1' || c.length !== 9) fail('интервал фона');
        if (c[6] !== '0') fail('метки интервала фона');
        line(1, '<pl:backInterval>'); leaf(2, 'pl:begin', date(c[1])); leaf(2, 'pl:end', date(c[2])); leaf(2, 'pl:color', color(c[3]));
        pairs(2, 'pl:dimensionValues', c[5]); leaf(2, 'pl:borderColor', color(c[8])); borderEl(2, c[7]);
        line(1, '</pl:backInterval>');
    });
    leaf(1, 'pl:displayCurrentDate', b(r[21])); leaf(1, 'pl:itemsTimeRepresentation', pick(TIME_REPRESENTATION, r[22], 'вывода времени'));
    leaf(1, 'pl:itemsBehaviorWhenSpaceInsufficient', pick(BEHAVIOR, r[23], 'поведения'));
    leaf(1, 'pl:autoMinColumnWidth', b(r[24])); leaf(1, 'pl:autoMinRowHeight', b(r[25])); leaf(1, 'pl:minColumnWidth', r[26]); leaf(1, 'pl:minRowHeight', r[27]);
    leaf(1, 'pl:fixDimensionsHeader', pick(BWA, r[28], 'фиксации')); leaf(1, 'pl:fixTimeScaleHeader', pick(BWA, r[29], 'фиксации'));
    if (r.length !== (legacy ? 30 : 32)) fail('лишние поля записи');
    borderEl(1, legacy ? defaultBorder() : r[30]);
    leaf(1, 'pl:newItemsTextType', legacy ? 'String' : pick(TEXT_TYPE, r[31], 'вида текста'));
    line(0, '</Settings>');
    return lines;
}

// ---------------------------------------------------------------- XML -> record

function kid(el, tag) { for (var i = 0; i < el.kids.length; i++) if (el.kids[i].tag === tag) return el.kids[i]; return null; }
function need(el, tag) { var k = kid(el, tag); if (!k) fail('нет ' + tag); return k; }
function txt(el) { return el.text.trim(); }
function flag(el, tag, dflt) { var k = kid(el, tag); return k ? (txt(k) === 'true' ? '1' : '0') : dflt; }
function stamp(v) { var m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)/.exec(String(v).trim()); if (!m) fail('дата ' + v); return m.slice(1).join(''); }
function localCell(el) {
    var items = el ? el.kids.filter(function (k) { return k.tag === 'item'; }) : [], out = ['1', String(items.length)];
    items.forEach(function (it) { out.push([{ s: txt(need(it, 'lang')) }, { s: kid(it, 'content') ? kid(it, 'content').text : '' }]); });
    return out;
}

/* `settings` is the parsed <Settings> ({ tag, attrs, kids, text }); opts.color(v) / opts.font(attrs) give a form's cells of 8.3 */
function plannerValue(settings, opts) {
    var ctx = opts || {}, to85 = ctx.format === '85' && GX ? GX.cellTo85 : function (c) { return c; };
    function color(el) { var v = el ? txt(el) : 'auto', c = ctx.color && ctx.color(v); if (!c) fail('цвет ' + v); return to85(c); }
    function font(el) {
        var a = el ? Object.assign({}, el.attrs) : { kind: 'AutoFont' };
        var c = a.kind === 'Absolute' && !a.ref && GX ? GX.xdtoFont(a) : ctx.font && ctx.font(a);
        if (!c) fail('шрифт ' + JSON.stringify(a));
        return to85(c);
    }
    function num(el, tag, dflt) { var k = kid(el, tag); return k ? txt(k) : dflt; }
    function border(el) {
        if (!el) return defaultBorder();
        var st = kid(el, 'style'), name = st ? txt(st) : 'WithoutBorder';
        return ['3', '0', ['0'], code(BORDER, name, 'рамки'), el.attrs.width || '1', '0', BORDER_ID];
    }
    function lineCell(el) {
        if (!el) fail('нет line');
        var st = kid(el, 'style');
        return ['4', '0', ['0'], st ? String(LINE_STYLE.indexOf(txt(st))) : '0', el.attrs.width || '1', '0', LINE_ID, el.attrs.gap === 'true' ? '1' : '0'];
    }
    function kidsOf(el, tag) { return el.kids.filter(function (k) { return k.tag === tag; }); }
    function S(v) { return { s: v }; }
    function value(el) {
        if (!el || el.attrs['xsi:nil'] === 'true') return [S('U')];
        var t = el.attrs['xsi:type'], x = el.text || '';
        if (t === 'xs:string') return [S('S'), S(x)];
        if (t === 'xs:decimal') return [S('N'), x.trim()];
        if (t === 'xs:boolean') return [S('B'), x.trim() === 'true' ? '1' : '0'];
        if (t === 'xs:dateTime') return [S('D'), stamp(x)];
        fail('значение типа ' + t);
    }
    function str(el) { return S(el ? el.text : ''); }
    function pairs(el) {
        var ps = el ? kidsOf(el, 'pair') : [], out = [String(ps.length)];
        ps.forEach(function (p) { out.push([value(kid(p, 'Key')), value(kid(p, 'Value'))]); });
        return out;
    }
    function textTail(el, text) { return ['1', text.s === '' ? ['1', '0'] : ['1', '1', [S('#'), S(text.s)]], flag(el, 'textFormatted', '0')]; }
    function colors(el) { return [color(kid(el, 'borderColor')), color(kid(el, 'textColor')), color(kid(el, 'backColor')), font(kid(el, 'font'))]; }
    function item(el) {
        if (kid(el, 'schedule')) fail('расписание элемента');
        if (kid(el, 'action')) fail('действия элемента');
        var pic = kid(el, 'picture');
        if (pic && pic.kids.length) fail('картинка элемента');
        var repl = kidsOf(el, 'replacementItem').map(item), em = kid(el, 'editMode');
        var rd = kid(el, 'replacementDate'), del = kid(el, 'deleted');
        return ['3', value(kid(el, 'value')), EMPTY_PICTURE.slice(), stamp(txt(need(el, 'begin'))), stamp(txt(need(el, 'end'))), str(kid(el, 'text'))]
            .concat(colors(el), [del && txt(del) === 'true' ? '1' : '0', rd && rd.attrs['xsi:nil'] !== 'true' ? stamp(txt(rd)) : '00010101000000', pairs(kid(el, 'dimensionValues')), '0', String(repl.length)],
                repl, [str(kid(el, 'tooltip')), txt(need(el, 'id')), border(kid(el, 'border')), '0', flag(el, 'textFormatted', '0'), em ? String(EDIT_MODE.indexOf(txt(em))) : '3']);
    }
    function dimension(el, top) {
        var subs = kidsOf(el, 'item').map(function (k) { return dimension(k, false); }), text = str(kid(el, 'text'));
        var out = [top ? '1' : '3', value(kid(el, 'value')), text].concat(colors(el), [String(subs.length)], subs);
        if (!top) out.push(flag(el, 'showOnlySubordinatesAreas', '0'));
        out.push(textTail(el, text));
        return out;
    }
    function interval(el) {
        if (kid(el, 'label')) fail('метки интервала фона');
        return ['3', stamp(txt(need(el, 'begin'))), stamp(txt(need(el, 'end'))), color(kid(el, 'color')), '1', pairs(kid(el, 'dimensionValues')), '0', border(kid(el, 'border')), color(kid(el, 'borderColor'))];
    }
    var s = settings, ts = need(s, 'timeScale'), levels = ts.kids.filter(function (k) { return k.tag === 'level'; });
    var tsCell = ['3', code(PLACEMENT, txt(need(ts, 'placement')), 'размещения шкалы'), String(levels.length)];
    levels.forEach(function (lv) {
        var labels = kid(lv, 'labels'), ticks = labels && kid(labels, 'ticks');
        if (ticks && txt(ticks) !== '0') fail('метки уровня шкалы');
        tsCell.push(['8', code(UNIT, txt(need(lv, 'measure')), 'единицы'), num(lv, 'interval', '1'), flag(lv, 'show', '1'), lineCell(kid(lv, 'line')), color(kid(lv, 'scaleColor')),
            code(DAY_RULE, txt(need(lv, 'dayFormatRule')), 'правила дней'), localCell(kid(lv, 'format')), ['0', ['1', '0', '0']],
            color(kid(lv, 'backColor')), color(kid(lv, 'textColor')), flag(lv, 'showPereodicalLabels', '1')]);
    });
    tsCell.push(flag(ts, 'transparent', '0'), color(kid(ts, 'backColor')), color(kid(ts, 'textColor')), num(ts, 'currentLevel', '0'));
    var items = kidsOf(s, 'item').map(item), dims = kidsOf(s, 'dimension').map(function (k) { return dimension(k, true); });
    var periods = kidsOf(s, 'period').map(function (p) { return ['1', stamp(txt(need(p, 'begin'))), stamp(txt(need(p, 'end'))), '0']; });
    var backs = kidsOf(s, 'backInterval').map(interval);
    var r = ['8', '0', '0', color(kid(s, 'borderColor')), color(kid(s, 'textColor')), color(kid(s, 'backColor')), color(kid(s, 'lineColor')), font(kid(s, 'font')),
        stamp(txt(need(s, 'beginOfRepresentationPeriod'))), stamp(txt(need(s, 'endOfRepresentationPeriod'))),
        flag(s, 'alignElementsOfTimeScale', '0'), flag(s, 'displayTimeScaleWrapHeaders', '1'), flag(s, 'displayWrapHeaders', '1'), localCell(kid(s, 'timeScaleWrapHeadersFormat')),
        code(UNIT, txt(need(s, 'periodicVariantUnit')), 'единицы'), num(s, 'periodicVariantRepetition', '1'), num(s, 'timeScaleWrapBeginIndent', '0'), num(s, 'timeScaleWrapEndIndent', '0'),
        tsCell, '0', '0', flag(s, 'displayCurrentDate', '1'), code(TIME_REPRESENTATION, txt(need(s, 'itemsTimeRepresentation')), 'вывода времени'),
        code(BEHAVIOR, txt(need(s, 'itemsBehaviorWhenSpaceInsufficient')), 'поведения'), flag(s, 'autoMinColumnWidth', '1'), flag(s, 'autoMinRowHeight', '1'),
        num(s, 'minColumnWidth', '0'), num(s, 'minRowHeight', '0'), code(BWA, kid(s, 'fixDimensionsHeader') ? txt(kid(s, 'fixDimensionsHeader')) : 'auto', 'фиксации'),
        code(BWA, kid(s, 'fixTimeScaleHeader') ? txt(kid(s, 'fixTimeScaleHeader')) : 'auto', 'фиксации'), border(kid(s, 'border')),
        code(TEXT_TYPE, txt(need(s, 'newItemsTextType')), 'вида текста')];
    r = ['8', String(items.length)].concat(items, [String(dims.length)], dims, r.slice(3, 19), [String(periods.length)], periods, [String(backs.length)], backs, r.slice(21));
    return [{ s: '#' }, PLANNER, r];
}

var api = { plannerXml: plannerXml, plannerValue: plannerValue, PLANNER: PLANNER };
root.V8PlannerXml = api;
if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
