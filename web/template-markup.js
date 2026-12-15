/* Markup editing of a 1C spreadsheet template (Ext/Template.xml): named areas,
 * parameter and template cells. Used by the MCP tools set_area, set_parameter
 * and list_markup, so an agent marks up a converted print form and checks the
 * result in the preview without touching the XML by hand.
 *
 * Works on the XML text in the browser and in Node alike. The document is read
 * into a plain element tree that keeps prefixes, attribute order and the
 * Designer's tab indentation on output, so an edit changes only what it must.
 *
 * Rows and columns in the public API are 1-based, as the preview and the
 * configurator number them; the XML stores them 0-based. */
(function (root) {
'use strict';

/* Designer's Template.xml starts with a byte order mark. */
var BOM = String.fromCharCode(0xFEFF);

/* ---------- XML tree ---------- */

function decode(s) {
    if (s.indexOf('&') < 0) return s;
    return s.replace(/&(#x[0-9a-fA-F]+|#\d+|lt|gt|amp|quot|apos);/g, function (m, e) {
        if (e === 'lt') return '<';
        if (e === 'gt') return '>';
        if (e === 'amp') return '&';
        if (e === 'quot') return '"';
        if (e === 'apos') return "'";
        return String.fromCodePoint(e.charAt(1) === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    });
}
function encodeText(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function encodeAttr(s) {
    return encodeText(s).replace(/"/g, '&quot;');
}

/* A run of edits on one document (edit_template batch, apply_spec) works on one tree: between the edits the
 * text is a token that parse turns into the tree; the text is written once, after the last of them. A failed
 * edit fails the run, so a tree changed halfway is never written. */
var held = null;
function session(xml, run) {
    if (held) throw new Error('TemplateMarkup.session does not nest.');
    held = { token: '@held-template@', doc: parse(xml) };
    try { run(held.token); var doc = held.doc; } finally { held = null; }
    return toXml(doc, xml);
}

/* Element: { tag (qualified), name (local), attrs: [[k, v]], kids, text }. */
function parse(xml, options) {
    if (held && xml === held.token) return held.doc;
    xml = String(xml);
    options = options || {};
    var doc ={ tag: '#document', name: '#document', attrs: [], kids: [], text: '' };
    var stack = [doc];
    var re = /<(\/?)([A-Za-z_][\w.:-]*)((?:\s+[^\s=\/>]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|<!\[CDATA\[([\s\S]*?)\]\]>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<[?!][\s\S]*?>|([^<]+)/g;
    var m, end = 0, rowStart = 0, rowTags = [];
    function invalid() { throw new Error('Исправьте ошибки XML перед экспортом макета.'); }
    function read(value) {
        if (options.strict && /&(?!#x[0-9a-fA-F]+;|#\d+;|(?:lt|gt|amp|quot|apos);)/.test(value)) invalid();
        return decode(value);
    }
    while ((m = re.exec(xml))) {
        if (options.strict && m.index !== end) invalid();
        end = re.lastIndex;
        var top = stack[stack.length - 1];
        if (rowTags.length) {
            if (m[2]) {
                if (m[1]) { if (rowTags.pop() !== m[2]) invalid(); }
                else if (!m[4]) rowTags.push(m[2]);
                if (!rowTags.length) options.rowRanges.push([rowStart, end]);
            }
            continue;
        }
        if (options.rowRanges && stack.length === 2 && m[2] && !m[1] && m[2].split(':').pop() === 'rowsItem') {
            rowStart = m.index;
            if (m[4]) options.rowRanges.push([rowStart, end]);
            else rowTags.push(m[2]);
            continue;
        }
        if (m[6] != null) { top.text += read(m[6]); continue; }
        if (m[5] != null) { top.text += m[5]; continue; }
        if (!m[2]) {
            if (options.strict && m[0].startsWith('<!') && !m[0].startsWith('<!--')) invalid();
            if (/^<!--|^<\?(?!xml(?:\s|\?))/i.test(m[0])) {
                if (!top.trivia) top.trivia = [];
                top.trivia.push({ after: top.kids.length ? top.kids[top.kids.length - 1] : null, offset: top.text.length, raw: m[0] });
            }
            continue;
        }
        if (m[1]) {
            if (options.strict && (stack.length === 1 || top.tag !== m[2] || m[3] || m[4])) invalid();
            if (stack.length > 1) stack.pop();
            continue;
        }
        var attrs = [];
        var ar = /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
        var a;
        while ((a = ar.exec(m[3]))) {
            var value = a[2] != null ? a[2] : a[3];
            if (options.strict && (value.includes('<') || attrs.some(function (pair) { return pair[0] === a[1]; }))) invalid();
            attrs.push([a[1], read(value)]);
        }
        var el = { tag: m[2], name: m[2].slice(m[2].indexOf(':') + 1), attrs: attrs, kids: [], text: '' };
        top.kids.push(el);
        if (!m[4]) stack.push(el);
    }
    if (options.strict && (end !== xml.length || stack.length !== 1 || rowTags.length || doc.kids.length !== 1 || doc.text.trim())) invalid();
    var rootEl = doc.kids[0];
    if (!rootEl || rootEl.name !== (options.rootName || 'document')) throw new Error('Это не табличный документ: нет корневого элемента document.');
    rootEl.outsideTrivia = doc.trivia || [];
    return rootEl;
}

function triviaAt(el, after, pad, eol) {
    return (el.trivia || []).filter(function (t) { return t.after === after; })
        .map(function (t) { return pad + t.raw + eol; }).join('');
}
function leafText(el) {
    var out = '', at = 0;
    (el.trivia || []).forEach(function (t) {
        var offset = Math.min(t.offset, el.text.length);
        out += encodeText(el.text.slice(at, offset)) + t.raw; at = offset;
    });
    return out + encodeText(el.text.slice(at));
}

/* eol separates elements only: text inside an element keeps its own line
 * breaks, which Designer leaves as LF even in a CRLF file. */
function serialize(el, depth, eol) {
    eol = eol || '\n';
    var pad = new Array(depth + 1).join('\t');
    var open = '<' + el.tag + el.attrs.map(function (a) { return ' ' + a[0] + '="' + encodeAttr(a[1]) + '"'; }).join('');
    if (el.kids.length) {
        var childPad = pad + '\t';
        var body = triviaAt(el, null, childPad, eol) + el.kids.map(function (k) {
            return serialize(k, depth + 1, eol) + triviaAt(el, k, childPad, eol);
        }).join('');
        body += (el.trivia || []).filter(function (t) { return t.after && el.kids.indexOf(t.after) < 0; })
            .map(function (t) { return childPad + t.raw + eol; }).join('');
        return pad + open + '>' + eol + body + pad + '</' + el.tag + '>' + eol;
    }
    if (el.text === '' && !el.keepOpen && !(el.trivia && el.trivia.length)) return pad + open + '/>' + eol;
    return pad + open + '>' + leafText(el) + '</' + el.tag + '>' + eol;
}

/* Designer writes no newline after </document>; line endings follow the source. */
function toXml(rootEl, source) {
    if (held && rootEl === held.doc) return held.token;
    dropUnusedTailFormats(rootEl);
    var eol = /^[^\n]*\r\n/.test(source || '') ? '\r\n' : '\n';
    var outside = rootEl.outsideTrivia || [];
    var before = outside.filter(function (t) { return !t.after; }).map(function (t) { return t.raw + eol; }).join('');
    var after = outside.filter(function (t) { return t.after; }).map(function (t) { return eol + t.raw; }).join('');
    return BOM + '<?xml version="1.0" encoding="UTF-8"?>' + eol + before + serialize(rootEl, 0, eol).slice(0, -eol.length) + after;
}

/* formatWith appends a format for every new look, so a cell restyled twice
 * leaves the first one behind. Formats at the end of the list that nothing
 * references go before writing; dropping them shifts no index. */
function dropUnusedTailFormats(rootEl) {
    var doc = rootEl && rootEl.name === 'document' ? rootEl : kid(rootEl, 'document') || rootEl;
    var used = {};
    (function walk(el) {
        if ((el.name === 'f' || /formatIndex$/i.test(el.name)) && /^\d+$/.test(el.text)) used[el.text] = true;
        el.kids.forEach(walk);
    })(doc);
    var list = formats(doc);
    var last = list.length;
    while (last > 0 && !used[String(last)]) last--;
    if (last === list.length) return;
    var gone = list.slice(last);
    doc.kids = doc.kids.filter(function (k) { return gone.indexOf(k) < 0; });
}

function node(tag, text, kids) {
    return { tag: tag, name: tag.slice(tag.indexOf(':') + 1), attrs: [], kids: kids || [], text: text == null ? '' : String(text), keepOpen: text != null };
}
function kid(el, name) {
    for (var i = 0; el && i < el.kids.length; i++) if (el.kids[i].name === name) return el.kids[i];
    return null;
}
function kids(el, name) {
    return el ? el.kids.filter(function (k) { return k.name === name; }) : [];
}
function intOf(el, dflt) {
    var n = el ? parseInt(el.text, 10) : NaN;
    return isNaN(n) ? dflt : n;
}
/* Text of a <tl> in the template's language, falling back to the first item. */
function localizedText(tl, lang) {
    var items = kids(tl, 'item');
    var pick = items.filter(function (it) { return kid(it, 'lang') && kid(it, 'lang').text === lang; })[0] || items[0];
    var content = pick && kid(pick, 'content');
    return content ? content.text : '';
}

/* ---------- template model helpers ---------- */

/* Element order inside <format>, derived from templates the configurator wrote. */
var FORMAT_ORDER = ['font', 'leftBorder', 'topBorder', 'rightBorder', 'bottomBorder', 'border', 'borderColor', 'height', 'width',
    'widthWeightFactor', 'horizontalAlignment', 'drawingBorder', 'verticalAlignment', 'textColor', 'backColor', 'patternColor',
    'pattern', 'textPlacement', 'fillType', 'protection', 'hidden', 'textOrientation', 'detailsUse', 'bySelectedColumns', 'markNegatives',
    'containsValue', 'valueType', 'format', 'hyperLink', 'picIndex', 'controlType', 'autoMarkIncomplete', 'markIncomplete',
    'indent', 'autoIndent', 'editFormat', 'columnSizeChange', 'mask', 'pictureSizeMode', 'picHorizontalAlignment',
    'picVerticalAlignment', 'textPosition', 'leftMargin', 'topMargin', 'rightMargin', 'bottomMargin'];

function formats(doc) { return kids(doc, 'format'); }

function languageOf(doc) {
    var ls = kid(doc, 'languageSettings');
    var cur = ls && kid(ls, 'defaultLanguage');
    return cur && cur.text ? cur.text : 'ru';
}

function insertAfterLast(doc, el, afterNames, beforeNames) {
    var idx = -1;
    doc.kids.forEach(function (k, i) { if (afterNames.indexOf(k.name) >= 0) idx = i; });
    if (idx < 0) {
        for (var i = 0; i < doc.kids.length; i++) {
            if (beforeNames.indexOf(doc.kids[i].name) >= 0) { idx = i - 1; break; }
        }
        if (idx < 0 && !doc.kids.some(function (k) { return beforeNames.indexOf(k.name) >= 0; })) idx = doc.kids.length - 1;
    }
    doc.kids.splice(idx + 1, 0, el);
}

/* The row element for a 0-based index, splitting an <indexTo> range so the
 * edit touches one row only. Creates the row when it does not exist. */
function rowFor(doc, index) {
    /* A run of edits goes down the sheet: the row of the last edit, the one after it or the place after it,
     * without a walk over all the rows. */
    if (held && held.doc === doc) {
        var at = held.row && doc.kids[held.rowAt] === held.row ? held.rowAt : -1, near = null;
        if (at >= 0) {
            var spot = rowSpan(doc.kids[at]), next = doc.kids[at + 1], after = next && next.name === 'rowsItem' ? rowSpan(next) : null;
            if (spot.from === index && spot.to === index) near = doc.kids[at];
            else if (after && after.from === index && after.to === index) { near = next; at++; }
            else if (spot.to < index && !after) {
                near = node('rowsItem', null, [node('index', index), node('row', null, [])]);
                doc.kids.splice(++at, 0, near);
                growHeight(doc, index + 1);
            }
        }
        if (near) { held.row = near; held.rowAt = at; return kid(near, 'row') || addRow(near); }
        var row = findRow(doc, index);
        held.rowAt = doc.kids.findIndex(function (k) { return k.name === 'rowsItem' && k.kids.indexOf(row) >= 0; });
        held.row = doc.kids[held.rowAt];
        return row;
    }
    return findRow(doc, index);
}
function rowSpan(item) {
    var from = intOf(kid(item, 'index'), -1), to = kid(item, 'indexTo');
    return { from: from, to: to ? intOf(to, from) : from };
}
function findRow(doc, index) {
    var items = kids(doc, 'rowsItem');
    for (var i = 0; i < items.length; i++) {
        var item = items[i];
        var from = intOf(kid(item, 'index'), -1);
        var toEl = kid(item, 'indexTo');
        var to = toEl ? intOf(toEl, from) : from;
        if (index < from || index > to) continue;
        if (from === to) return kid(item, 'row') || addRow(item);
        var pos = doc.kids.indexOf(item);
        var pieces = [];
        if (index > from) pieces.push(rangeItem(item, from, index - 1));
        var single = rangeItem(item, index, index);
        pieces.push(single);
        if (index < to) pieces.push(rangeItem(item, index + 1, to));
        doc.kids.splice.apply(doc.kids, [pos, 1].concat(pieces));
        return kid(single, 'row');
    }
    var fresh = node('rowsItem', null, [node('index', index), node('row', null, [])]);
    var after = -1;
    doc.kids.forEach(function (k, j) {
        if (k.name === 'columns') after = Math.max(after, j);
        if (k.name === 'rowsItem' && intOf(kid(k, 'index'), 0) < index) after = j;
    });
    doc.kids.splice(after + 1, 0, fresh);
    growHeight(doc, index + 1);
    return kid(fresh, 'row');
}

function addRow(item) {
    var row = node('row', null, []);
    item.kids.push(row);
    return row;
}

function rangeItem(item, from, to) {
    var copy = JSON.parse(JSON.stringify(item));
    copy.kids = copy.kids.filter(function (k) { return k.name !== 'index' && k.name !== 'indexTo'; });
    var head = [node('index', from)];
    if (to !== from) head.push(node('indexTo', to));
    copy.kids = head.concat(copy.kids);
    return copy;
}

function growHeight(doc, rows) {
    ['height', 'vgRows'].forEach(function (name) {
        var el = kid(doc, name);
        if (el && intOf(el, 0) < rows) el.text = String(rows);
    });
}

/* Cells of a row as [{ col, group }] where group is the outer <c>. */
function rowCells(row) {
    var out = [];
    var col = 0;
    kids(row, 'c').forEach(function (group) {
        var i = kid(group, 'i');
        if (i) col = intOf(i, col);
        out.push({ col: col, group: group });
        col++;
    });
    return out;
}

/* Re-emit the row's cells in column order with <i> wherever the implicit
 * running index would be wrong. */
function writeRowCells(row, cells) {
    cells.sort(function (a, b) { return a.col - b.col; });
    var rest = row.kids.filter(function (k) { return k.name !== 'c' && k.name !== 'empty'; });
    var expected = 0;
    var groups = cells.map(function (cell) {
        cell.group.kids = cell.group.kids.filter(function (k) { return k.name !== 'i'; });
        if (cell.col !== expected) cell.group.kids.unshift(node('i', cell.col));
        expected = cell.col + 1;
        return cell.group;
    });
    row.kids = rest.concat(groups);
    if (!groups.length) row.kids.push(node('empty', 'true'));
}

function cellContent(group) {
    return kid(group, 'c') || (function () {
        var c = node('c', null, []);
        group.kids.push(c);
        return c;
    })();
}

/* The column set an element (row, area) is laid out in: its columnsID, or
 * the first set when it names none — the way validateTemplate reads it. */
function columnSetFor(doc, el) {
    var sets = kids(doc, 'columns');
    var id = el && kid(el, 'columnsID') ? kid(el, 'columnsID').text : '';
    if (!id) return sets[0] || null;
    return sets.filter(function (s) { return kid(s, 'id') && kid(s, 'id').text === id; })[0] || null;
}

function growColumns(set, cols) {
    var size = set && kid(set, 'size');
    if (size && intOf(size, 0) < cols) size.text = String(cols);
}

function columnCount(doc) {
    var size = 0;
    kids(doc, 'columns').forEach(function (set) { size = Math.max(size, intOf(kid(set, 'size'), 0)); });
    return size;
}

/* A copy of format `index` (1-based, 0 = none) with some properties set or
 * (value null) removed, deduplicated against the existing list. Properties go
 * where Designer writes them. Returns the 1-based index. */
function formatWith(doc, index, changes) {
    var list = formats(doc);
    var base = index > 0 && list[index - 1] ? JSON.parse(JSON.stringify(list[index - 1])) : node('format', null, []);
    Object.keys(changes).forEach(function (name) {
        base.kids = base.kids.filter(function (k) { return k.name !== name; });
        var value = changes[name];
        if (value == null) return;
        var el = typeof value === 'object' ? value : node(name, value);
        var rank = FORMAT_ORDER.indexOf(name);
        var at = base.kids.length;
        for (var i = 0; rank >= 0 && i < base.kids.length; i++) {
            var r = FORMAT_ORDER.indexOf(base.kids[i].name);
            if (r > rank) { at = i; break; }
        }
        base.kids.splice(at, 0, el);
    });
    var key = serialize(base, 0), known = formatKeys(doc, list);
    if (known[key]) return known[key];
    insertAfterLast(doc, base, ['format'], []);
    known[key] = list.length + 1;
    if (held && held.keys) held.keys.count = list.length + 1;
    return list.length + 1;
}

/* The 1-based index of each format by its text. A run of edits only adds formats, so its index is kept. */
function formatKeys(doc, list) {
    if (held && held.doc === doc && held.keys && held.keys.count === list.length) return held.keys.map;
    var map = Object.create(null);
    list.forEach(function (el, i) { var key = serialize(el, 0); if (!map[key]) map[key] = i + 1; });
    if (held && held.doc === doc) held.keys = { map: map, count: list.length };
    return map;
}

function formatWithFill(doc, index, fillType) {
    return formatWith(doc, index, { fillType: fillType || null });
}

function requirePosition(value, label) {
    var n = Number(value);
    if (!Number.isInteger(n) || n < 1) throw new Error(label + ' должен быть целым числом от 1.');
    return n;
}

function validName(name) {
    return /^[A-Za-zА-Яа-яЁё_][0-9A-Za-zА-Яа-яЁё_]*$/.test(name);
}

/* ---------- public operations ---------- */

/* Parameter names inside a template text; numeric footnote marks like [5] in
 * official forms are not parameters. */
function templateNames(text) {
    var out = [];
    String(text || '').replace(/\[([^\[\]]+)\]/g, function (m, name) {
        name = name.trim();
        if (!/^\d+$/.test(name) && name.charAt(0) !== '&' && out.indexOf(name) < 0) out.push(name);
        return m;
    });
    return out;
}

/* Everything an agent needs to write the print procedure: areas top to bottom
 * with the parameters they carry, Rows × Columns intersections for GetArea,
 * detail (drill-down) parameters and the names hidden inside template texts. */
/* A doc-level <font> by its 0-based index, the same base <font> in a <format> uses. */
function fontInfo(doc, index) {
    var el = index >= 0 ? kids(doc, 'font')[index] : null;
    var info = { index: index };
    if (!el) return info;
    info.face = attr(el, 'faceName') || '';
    info.size = Number(attr(el, 'height') || 0);
    ['bold', 'italic', 'underline', 'strikeout'].forEach(function (k) { info[k] = attr(el, k) === 'true'; });
    return info;
}

function listMarkup(xml) {
    var doc = parse(xml);
    var list = formats(doc);
    var lang = languageOf(doc);
    var result = { rows: intOf(kid(doc, 'height'), 0), columns: columnCount(doc), fonts: kids(doc, 'font').map(function (_, i) { return fontInfo(doc, i); }), areas: [], parameters: [], templates: [], intersections: [] };
    var sets = kids(doc, 'columns');
    if (sets.length > 1) {
        result.columnSets = sets.map(function (s) { return { id: kid(s, 'id') ? kid(s, 'id').text : '', size: intOf(kid(s, 'size'), 0) }; });
    }
    kids(doc, 'namedItem').forEach(function (item) {
        var area = kid(item, 'area');
        var entry = { name: kid(item, 'name') ? kid(item, 'name').text : '' };
        if (!area) { entry.type = 'Drawing'; result.areas.push(entry); return; }
        entry.type = kid(area, 'type') ? kid(area, 'type').text : 'Rows';
        var br = intOf(kid(area, 'beginRow'), -1), er = intOf(kid(area, 'endRow'), -1);
        var bc = intOf(kid(area, 'beginColumn'), -1), ec = intOf(kid(area, 'endColumn'), -1);
        if (br >= 0) { entry.beginRow = br + 1; entry.endRow = er + 1; }
        if (bc >= 0) { entry.beginColumn = bc + 1; entry.endColumn = ec + 1; }
        result.areas.push(entry);
    });
    result.areas.sort(function (a, b) {
        var ka = a.beginRow != null ? a.beginRow : Infinity, kb = b.beginRow != null ? b.beginRow : Infinity;
        return ka !== kb ? ka - kb : (a.beginColumn || 0) - (b.beginColumn || 0);
    });
    function areasAt(row, column) {
        return result.areas.filter(function (a) {
            if (a.type === 'Drawing') return false;
            var inRows = a.beginRow == null || (row >= a.beginRow && row <= a.endRow);
            var inCols = a.beginColumn == null || (column >= a.beginColumn && column <= a.endColumn);
            return inRows && inCols && a.type !== 'Columns';
        }).map(function (a) { return a.name; });
    }
    kids(doc, 'rowsItem').forEach(function (item) {
        var r = intOf(kid(item, 'index'), 0);
        rowCells(kid(item, 'row') || node('row')).forEach(function (cell) {
            var content = kid(cell.group, 'c');
            if (!content) return;
            var f = list[intOf(kid(content, 'f'), 0) - 1];
            var fill = f && kid(f, 'fillType') ? kid(f, 'fillType').text : '';
            var param = kid(content, 'parameter');
            var detail = kid(content, 'detailParameter');
            var at = { row: r + 1, column: cell.col + 1 };
            var entry;
            if (fill === 'Parameter' || param) {
                entry = { row: at.row, column: at.column, name: param ? param.text : '' };
                result.parameters.push(entry);
            } else if (fill === 'Template') {
                var text = localizedText(kid(content, 'tl'), lang);
                entry = { row: at.row, column: at.column, text: text, names: templateNames(text) };
                result.templates.push(entry);
            } else if (detail) {
                entry = { row: at.row, column: at.column, name: '' };
                result.parameters.push(entry);
            }
            if (!entry) return;
            entry.font = fontInfo(doc, inheritedFont(doc, kid(item, 'row') || node('row'), cell.col, f));
            if (detail && detail.text) entry.detail = detail.text;
            var owners = areasAt(at.row, at.column);
            if (owners.length) entry.areas = owners;
        });
    });
    result.areas.forEach(function (a) {
        if (a.type === 'Drawing' || a.type === 'Columns') return;
        var inside = function (e) { return (e.areas || []).indexOf(a.name) >= 0; };
        var names = [];
        result.parameters.filter(inside).forEach(function (p) { if (p.name && names.indexOf(p.name) < 0) names.push(p.name); });
        result.templates.filter(inside).forEach(function (t) { t.names.forEach(function (n) { if (names.indexOf(n) < 0) names.push(n); }); });
        a.parameters = names;
    });
    var ps = kid(doc, 'printSettings');
    var pa = kid(doc, 'printArea');
    var print = {};
    if (ps) {
        print.settings = {};
        ps.kids.forEach(function (k) { if (k.name !== 'printerName') print.settings[k.name] = k.text; });
    }
    if (pa) {
        print.area = { type: kid(pa, 'type') ? kid(pa, 'type').text : '' };
        if (intOf(kid(pa, 'beginRow'), -1) >= 0) { print.area.beginRow = intOf(kid(pa, 'beginRow'), 0) + 1; print.area.endRow = intOf(kid(pa, 'endRow'), 0) + 1; }
        if (intOf(kid(pa, 'beginColumn'), -1) >= 0) { print.area.beginColumn = intOf(kid(pa, 'beginColumn'), 0) + 1; print.area.endColumn = intOf(kid(pa, 'endColumn'), 0) + 1; }
    }
    ['Header', 'Footer'].forEach(function (kind) {
        var texts = {};
        ['left', 'center', 'right'].forEach(function (slot) {
            var el = kid(doc, slot + kind);
            var text = el ? localizedText(kid(el, 'tl'), lang) : '';
            if (text) texts[slot] = text;
        });
        if (Object.keys(texts).length) print[kind.toLowerCase()] = texts;
    });
    if (Object.keys(print).length) result.print = print;

    result.areas.filter(function (a) { return a.type === 'Rows'; }).forEach(function (rows) {
        result.areas.filter(function (a) { return a.type === 'Columns'; }).forEach(function (cols) {
            result.intersections.push(rows.name + '|' + cols.name);
        });
    });
    /* Sheet drawings (remove_drawing takes the id) and cell notes, 1-based like the cells. */
    var drawings = [];
    kids(doc, 'drawing').forEach(function (d) {
        drawings.push({ id: intOf(kid(d, 'id'), -1), type: kid(d, 'drawingType') ? kid(d, 'drawingType').text : '',
            row: intOf(kid(d, 'beginRow'), 0) + 1, column: intOf(kid(d, 'beginColumn'), 0) + 1,
            toRow: intOf(kid(d, 'endRow'), 0) + 1, toColumn: intOf(kid(d, 'endColumn'), 0) + 1 });
    });
    kids(doc, 'rowsItem').forEach(function (item) {
        var row = kid(item, 'row');
        if (!row) return;
        rowCells(row).forEach(function (cell) {
            var note = kid(kid(cell.group, 'c') || cell.group, 'note');
            if (note) drawings.push({ id: intOf(kid(note, 'id'), -1), type: 'Note', row: intOf(kid(item, 'index'), 0) + 1, column: cell.col + 1,
                text: localizedText(kid(note, 'text'), lang) });
        });
    });
    if (drawings.length) result.drawings = drawings;
    return result;
}

/* Structural checks before the template goes to the configurator: indexes
 * point at existing formats, fonts, lines and pictures, rows go in order,
 * areas have a known type and unique names. Not checked, since the typical
 * configurations' working templates have all of these: <height> and a column
 * set's <size> as bounds (rows past the height, cells past the size, size 0),
 * a parameter's name (any text), areas with end before begin, merges with -1. */
function validateTemplate(xml) {
    var doc = parse(xml);
    var errors = [];
    var warnings = [];
    var list = formats(doc);
    var fonts = kids(doc, 'font').length;
    var lines = kids(doc, 'line').length;
    var pictures = kids(doc, 'picture').length;

    function checkFormat(idx, where) {
        if (idx == null) return;
        if (!(idx >= 0 && idx <= list.length)) errors.push(where + ': формат ' + idx + ' не существует (форматов ' + list.length + ').');
    }
    var sets = {};
    kids(doc, 'columns').forEach(function (s, i) {
        var id = kid(s, 'id') ? kid(s, 'id').text : '';
        if (sets[id] != null) errors.push('Набор колонок ' + (id || 'по умолчанию') + ' объявлен дважды.');
        var size = intOf(kid(s, 'size'), -1);
        sets[id] = size;
        if (i === 0 && sets[''] == null) sets[''] = size;
        kids(s, 'columnsItem').forEach(function (item) {
            var idx = intOf(kid(item, 'index'), -1);
            if (idx < 0) warnings.push('Колонка ' + (idx + 1) + ' вне набора ' + (id || 'по умолчанию') + ' (' + size + ').');
            var col = kid(item, 'column');
            if (col && kid(col, 'formatIndex')) checkFormat(intOf(kid(col, 'formatIndex'), -1), 'Колонка ' + (idx + 1));
        });
    });
    function sizeOf(id, where) {
        if (sets[id || ''] == null) { errors.push(where + ': нет набора колонок ' + id + '.'); return Infinity; }
        return sets[id || ''];
    }
    if (kid(doc, 'defaultFormatIndex')) checkFormat(intOf(kid(doc, 'defaultFormatIndex'), -1), 'defaultFormatIndex');

    var lastIndex = -1;
    kids(doc, 'rowsItem').forEach(function (item) {
        var from = intOf(kid(item, 'index'), -1);
        var to = kid(item, 'indexTo') ? intOf(kid(item, 'indexTo'), -1) : from;
        var label = 'Строка ' + (from + 1);
        if (from < 0 || to < from) { errors.push(label + ': неверный диапазон index/indexTo.'); return; }
        if (from <= lastIndex) errors.push(label + ': строки идут не по порядку или повторяются.');
        lastIndex = to;
        var row = kid(item, 'row');
        if (!row) return;
        sizeOf(kid(row, 'columnsID') ? kid(row, 'columnsID').text : '', label);
        if (kid(row, 'formatIndex')) checkFormat(intOf(kid(row, 'formatIndex'), -1), label);
        rowCells(row).forEach(function (cell) {
            var at = 'Ячейка ' + (from + 1) + ':' + (cell.col + 1);
            var content = kid(cell.group, 'c');
            if (!content) return;
            var f = kid(content, 'f') ? intOf(kid(content, 'f'), -1) : null;
            checkFormat(f, at);
            var fmt = f > 0 ? list[f - 1] : null;
            var fill = fmt && kid(fmt, 'fillType') ? kid(fmt, 'fillType').text : '';
            var param = kid(content, 'parameter');
            if (fill === 'Parameter' && (!param || !param.text)) warnings.push(at + ': ячейка-параметр без имени параметра.');
            if (fill === 'Template' && !templateNames(localizedText(kid(content, 'tl'), languageOf(doc))).length) {
                warnings.push(at + ': шаблон без [Параметров].');
            }
        });
    });

    list.forEach(function (fmt, i) {
        var label = 'Формат ' + (i + 1);
        var font = kid(fmt, 'font');
        if (font && !(intOf(font, -1) >= 0 && intOf(font, -1) < fonts)) errors.push(label + ': шрифт ' + font.text + ' не существует (шрифтов ' + fonts + ').');
        ['border', 'leftBorder', 'topBorder', 'rightBorder', 'bottomBorder', 'drawingBorder'].forEach(function (name) {
            var el = kid(fmt, name);
            if (el && !(intOf(el, -1) >= 0 && intOf(el, -1) < lines)) errors.push(label + ': линия ' + name + '=' + el.text + ' не существует (линий ' + lines + ').');
        });
    });

    /* A merge without columnsID uses the column set of the row it starts on. */
    var rowSet = {};
    kids(doc, 'rowsItem').forEach(function (item) {
        var row = kid(item, 'row');
        var from = intOf(kid(item, 'index'), 0);
        var to = kid(item, 'indexTo') ? intOf(kid(item, 'indexTo'), from) : from;
        for (var r = from; r <= to && r - from < 100000; r++) rowSet[r] = row && kid(row, 'columnsID') ? kid(row, 'columnsID').text : '';
    });
    var rects = [];
    kids(doc, 'merge').forEach(function (m) {
        var x = mergeRect(m);
        var id = kid(m, 'columnsID') ? kid(m, 'columnsID').text : (rowSet[x.r] || '');
        var label = 'Объединение ' + (x.r + 1) + ':' + (x.c + 1);
        if (x.r < 0) return;
        sizeOf(id, label);
        rects.forEach(function (y) {
            if (y.id === id && x.r <= y.r + y.h && y.r <= x.r + x.h && x.c <= y.c + y.w && y.c <= x.c + x.w) {
                warnings.push(label + ': пересекается с объединением ' + (y.r + 1) + ':' + (y.c + 1) + '.');
            }
        });
        x.id = id;
        rects.push(x);
    });

    var names = {};
    kids(doc, 'namedItem').forEach(function (item) {
        var name = kid(item, 'name') ? kid(item, 'name').text : '';
        var label = 'Область «' + name + '»';
        if (!validName(name)) errors.push(label + ': имя не идентификатор 1С.');
        /* 1C compares names ignoring case: Подвал and подвал collide. */
        if (names[name.toUpperCase()]) errors.push(label + ': имя повторяется.');
        names[name.toUpperCase()] = true;
        var area = kid(item, 'area');
        if (!area) return;
        var type = kid(area, 'type') ? kid(area, 'type').text : '';
        var br = intOf(kid(area, 'beginRow'), -1), er = intOf(kid(area, 'endRow'), -1);
        var bc = intOf(kid(area, 'beginColumn'), -1), ec = intOf(kid(area, 'endColumn'), -1);
        sizeOf(kid(area, 'columnsID') ? kid(area, 'columnsID').text : '', label);
        if (['Rows', 'Columns', 'Rectangle'].indexOf(type) < 0) errors.push(label + ': неизвестный тип ' + type + '.');
        if (type === 'Rows' && (bc !== -1 || ec !== -1)) warnings.push(label + ': у области строк заданы колонки.');
        if (type === 'Columns' && (br !== -1 || er !== -1)) warnings.push(label + ': у области колонок заданы строки.');
    });

    var printSettings = kid(doc, 'printSettings');
    if (printSettings && kid(printSettings, 'scale')) {
        var sc = intOf(kid(printSettings, 'scale'), 0);
        if (sc < 10 || sc > 400) warnings.push('Масштаб печати ' + sc + ' вне 10–400.');
    }

    kids(doc, 'drawing').forEach(function (d, i) {
        var label = 'Рисунок ' + (i + 1);
        if (kid(d, 'formatIndex')) checkFormat(intOf(kid(d, 'formatIndex'), -1), label);
        var pic = kid(d, 'pictureIndex');
        if (pic && !(intOf(pic, 0) >= 1 && intOf(pic, 0) <= pictures)) errors.push(label + ': картинка ' + pic.text + ' не существует.');
    });

    return { ok: errors.length === 0, errors: errors, warnings: warnings };
}

/* setArea(xml, { name, beginRow, endRow, beginColumn, endColumn, remove })
 * Rows only → Rows area, columns only → Columns, both → Rectangle. */
function setArea(xml, args) {
    var doc = parse(xml);
    var name = String(args.name || '').trim();
    if (!validName(name)) throw new Error('Имя области должно быть идентификатором 1С: «' + name + '».');
    var all = kids(doc, 'namedItem');
    var existing = all.filter(function (item) { return kid(item, 'name') && kid(item, 'name').text.toUpperCase() === name.toUpperCase(); });
    /* Another case names the same area: it is redefined under its own spelling. */
    if (existing.length) name = kid(existing[0], 'name').text;
    existing.forEach(function (item) { doc.kids.splice(doc.kids.indexOf(item), 1); });
    if (args.remove) {
        if (!existing.length) {
            var names = all.map(function (item) { return kid(item, 'name') ? kid(item, 'name').text : ''; }).filter(Boolean);
            var near = root.FormEdit && root.FormEdit.nearestNames ? root.FormEdit.nearestNames(name, names) : [];
            var error = new Error('В макете нет области «' + name + '».' + (near.length ? ' Похожие: ' + near.join(', ') + '.' : '') + ' Имена — list_markup.');
            error.code = 'NOT_FOUND';
            error.value = name;
            error.candidates = near;
            throw error;
        }
        return { xml: toXml(doc, xml), result: { removed: name } };
    }
    var hasRows = args.beginRow != null || args.endRow != null;
    var hasCols = args.beginColumn != null || args.endColumn != null;
    if (!hasRows && !hasCols) throw new Error('Укажите строки (begin_row/end_row) и/или колонки (begin_column/end_column).');
    var br = -1, er = -1, bc = -1, ec = -1;
    if (hasRows) {
        br = requirePosition(args.beginRow != null ? args.beginRow : args.endRow, 'begin_row') - 1;
        er = requirePosition(args.endRow != null ? args.endRow : args.beginRow, 'end_row') - 1;
        if (er < br) throw new Error('end_row меньше begin_row.');
    }
    if (hasCols) {
        bc = requirePosition(args.beginColumn != null ? args.beginColumn : args.endColumn, 'begin_column') - 1;
        ec = requirePosition(args.endColumn != null ? args.endColumn : args.beginColumn, 'end_column') - 1;
        if (ec < bc) throw new Error('end_column меньше begin_column.');
    }
    var type = hasRows && hasCols ? 'Rectangle' : hasRows ? 'Rows' : 'Columns';
    var item = node('namedItem', null, [
        node('name', name),
        node('area', null, [node('type', type), node('beginRow', br), node('endRow', er), node('beginColumn', bc), node('endColumn', ec)])
    ]);
    item.attrs.push(['xsi:type', 'NamedItemCells']);
    insertAfterLast(doc, item, ['namedItem', 'merge', 'verticalUnmerge'], ['line', 'font', 'format', 'picture']);
    var heightBefore = kid(doc, 'height') ? intOf(kid(doc, 'height'), 0) : 0;
    if (hasRows) growHeight(doc, er + 1);
    if (hasCols) growColumns(columnSetFor(doc, null), ec + 1);
    var entry = { name: name, type: type };
    if (hasRows) { entry.beginRow = br + 1; entry.endRow = er + 1; }
    if (hasCols) { entry.beginColumn = bc + 1; entry.endColumn = ec + 1; }
    var reply = { area: entry, replaced: existing.length > 0 };
    // An area past the last row adds rows: say so, a misprinted row number would otherwise grow the template silently.
    if (hasRows && heightBefore && er + 1 > heightBefore) reply.warning = 'Макет вырос с ' + heightBefore + ' до ' + (er + 1) + ' строк, чтобы вместить область.';
    return { xml: toXml(doc, xml), result: reply };
}

/* setParameter(xml, { row, column, name, template, text, detail })
 * - name: the cell becomes a parameter (its text is dropped);
 * - template: the cell shows the text with [Имя] parameters inside;
 * - text: the cell becomes plain text again (name and template omitted).
 *
 * An empty `name` or `template` is a kind too, not a missing argument: the
 * Designer lets a cell be a parameter before it has a name — the sheet draws
 * «<>» there — and a template before anything is written into it. The fill
 * type is a property of the cell, and it is set by the argument that names it,
 * so a template without a single [Имя] is legal: it prints its own text. */
/* Items of a <tl> with the template's language set to value. The other
 * languages are translations of the same cell and stay as they were, like
 * the Designer keeps them when one language is edited. */
function withTranslation(tl, lang, value) {
    var items = tl ? kids(tl, 'item') : [];
    var replaced = false;
    var out = items.map(function (it) {
        if (replaced || !kid(it, 'lang') || kid(it, 'lang').text !== lang) return it;
        replaced = true;
        return node('v8:item', null, [node('v8:lang', lang), node('v8:content', value)]);
    });
    if (!replaced) out.unshift(node('v8:item', null, [node('v8:lang', lang), node('v8:content', value)]));
    return out;
}

function setParameter(xml, args) {
    var doc = parse(xml);
    var r = requirePosition(args.row, 'row') - 1;
    var c = requirePosition(args.column, 'column') - 1;
    var hasName = args.name != null;
    var name = hasName ? String(args.name).trim() : '';
    var hasTemplate = args.template != null;
    var hasText = args.text != null;
    var hasDetail = args.detail != null;
    var detail = hasDetail ? String(args.detail).trim() : '';
    var kinds = [hasName, hasTemplate, hasText].filter(Boolean).length;
    if (kinds > 1 || (kinds === 0 && !hasDetail)) {
        throw new Error('Передайте одно из: name (параметр), template (шаблон с [Имя]) или text (обычный текст); detail можно задать вместе с ними или отдельно.');
    }
    if (name && !validName(name)) throw new Error('Имя параметра должно быть идентификатором 1С: «' + name + '».');

    var row = rowFor(doc, r);
    var cells = rowCells(row);
    var cell = cells.filter(function (x) { return x.col === c; })[0];
    if (!cell) {
        cell = { col: c, group: node('c', null, [node('c', null, [])]) };
        cells.push(cell);
    }
    var content = cellContent(cell.group);
    var fEl = kid(content, 'f');
    var lang = languageOf(doc);
    var previous = {
        text: localizedText(kid(content, 'tl'), lang),
        parameter: kid(content, 'parameter') ? kid(content, 'parameter').text : '',
        detail: kid(content, 'detailParameter') ? kid(content, 'detailParameter').text : ''
    };
    var fill;
    var head;
    if (kinds) {
        fill = hasName ? 'Parameter' : hasTemplate ? 'Template' : '';
        head = [node('f', formatWithFill(doc, fEl ? intOf(fEl, 0) : 0, fill))];
        if (hasName) { if (name) head.push(node('parameter', name)); }
        else {
            var value = hasTemplate ? String(args.template) : String(args.text);
            if (value !== '') head.push(node('tl', null, withTranslation(kid(content, 'tl'), lang, value)));
        }
    } else {
        /* detail only: the cell keeps what it shows. */
        head = content.kids.filter(function (k) { return ['f', 'tl', 'parameter'].indexOf(k.name) >= 0; });
        var f = fEl ? intOf(fEl, 0) : 0;
        var fmt = f > 0 ? formats(doc)[f - 1] : null;
        fill = fmt && kid(fmt, 'fillType') ? kid(fmt, 'fillType').text : '';
    }
    var keep = content.kids.filter(function (k) { return ['f', 'tl', 'parameter', 'detailParameter'].indexOf(k.name) < 0; });
    var detailEl = hasDetail ? (detail ? [node('detailParameter', detail)] : [])
        : content.kids.filter(function (k) { return k.name === 'detailParameter'; });
    content.kids = head.concat(detailEl, keep);
    writeRowCells(row, cells);
    growColumns(columnSetFor(doc, row), c + 1);
    return {
        xml: toXml(doc, xml),
        result: { row: r + 1, column: c + 1, fillType: fill || 'Text', parameter: name || undefined,
            template: hasTemplate ? String(args.template) : undefined, detail: hasDetail ? detail || null : undefined, previous: previous,
            /* The platform keeps any text there and typical templates have expressions: allowed, but said. */
            warning: detail && !validName(detail) ? 'Имя параметра расшифровки — не идентификатор 1С: «' + detail + '».' : undefined }
    };
}

/* ---------- structure: rows and columns ---------- */

function setInt(el, name, value) {
    var k = kid(el, name);
    if (k) k.text = String(value);
}

function requireCount(value) {
    if (value == null) return 1;
    var n = Number(value);
    if (!Number.isInteger(n) || n < 1) throw new Error('count должен быть целым числом от 1.');
    return n;
}

function documentHeight(doc) {
    return intOf(kid(doc, 'height'), 0);
}

function setHeight(doc, rows) {
    ['height', 'vgRows'].forEach(function (name) {
        var el = kid(doc, name);
        if (el) el.text = String(Math.max(rows, name === 'height' ? 1 : 0));
    });
}

/* Break every rowsItem range that straddles `at`, so rows before and from `at`
 * live in separate items. */
/* A rowsItem copy that keeps only how its cells look: each cell keeps its
 * <f>, cells without one are dropped. */
function blankCopy(item) {
    var row = kid(item, 'row');
    if (!row) return item;
    var cells = rowCells(row).filter(function (cell) {
        var f = kid(cellContent(cell.group), 'f');
        if (!f || intOf(f, 0) <= 0) return false;
        cell.group.kids = [node('c', null, [node('f', f.text)])];
        return true;
    });
    writeRowCells(row, cells);
    return item;
}

function splitRangeAt(doc, at) {
    kids(doc, 'rowsItem').forEach(function (item) {
        var from = intOf(kid(item, 'index'), 0);
        var toEl = kid(item, 'indexTo');
        var to = toEl ? intOf(toEl, from) : from;
        if (from < at && at <= to) {
            var pos = doc.kids.indexOf(item);
            doc.kids.splice(pos, 1, rangeItem(item, from, at - 1), rangeItem(item, at, to));
        }
    });
}

/* Shift a [begin, begin + extent] span on one axis when `count` rows (or
 * columns) are inserted at `at` (count > 0) or removed from `at` (count < 0).
 * Returns null when a removal swallows the span. */
function shiftSpan(begin, extent, at, count) {
    var end = begin + extent;
    if (count > 0) {
        if (begin >= at) return { begin: begin + count, extent: extent };
        if (end >= at) return { begin: begin, extent: extent + count };
        return { begin: begin, extent: extent };
    }
    var gone = -count;
    var last = at + gone - 1;
    if (end < at) return { begin: begin, extent: extent };
    if (begin > last) return { begin: begin - gone, extent: extent };
    var keptBefore = Math.max(0, at - begin);
    var keptAfter = Math.max(0, end - last);
    if (keptBefore + keptAfter === 0) return null;
    return { begin: Math.min(begin, at), extent: keptBefore + keptAfter - 1 };
}

function removeKid(doc, el) {
    var i = doc.kids.indexOf(el);
    if (i >= 0) doc.kids.splice(i, 1);
}

/* insertRows / deleteRows: { at (1-based), count }. Everything below moves;
 * merges, areas and drawings that cross the edit grow or shrink with it. */
function shiftRows(xml, args, insert) {
    var doc = parse(xml);
    var at = requirePosition(args.at, 'at') - 1;
    var count = requireCount(args.count);
    var height = documentHeight(doc);
    if (!insert && at >= height) throw new Error('В макете ' + height + ' строк: нет элементов для удаления.');
    /* Past the last row an insert appends: the sheet has no gap to keep. */
    if (insert && at > height) at = height;
    if (!insert) count = Math.min(count, height - at);
    var delta = insert ? count : -count;
    var report = { removedAreas: [], removedMerges: 0, removedDrawings: 0 };

    splitRangeAt(doc, at);
    if (!insert) splitRangeAt(doc, at + count);
    /* Like a column, a new row copies the format of the row it is inserted
     * before (the last row when appending): height, row format, column set
     * and cell formats, without content. */
    var source = insert && height ? Math.min(at, height - 1) : -1;
    var sourceItem = null;
    kids(doc, 'rowsItem').forEach(function (item) {
        var from = intOf(kid(item, 'index'), 0);
        var to = kid(item, 'indexTo') ? intOf(kid(item, 'indexTo'), from) : from;
        if (source >= from && source <= to) sourceItem = item;
    });
    var copies = [];
    for (var k = 0; sourceItem && k < count; k++) copies.push(blankCopy(rangeItem(sourceItem, at + k, at + k)));
    /* columnsId names the set of the new rows, a row of its own where no row
     * stands to copy. */
    var rowSet = insert && args.columnsId ? columnSet(doc, args.columnsId) : null;
    for (var n = 0; rowSet && !sourceItem && n < count; n++) copies.push(node('rowsItem', null, [node('index', at + n), node('row', null, [node('empty', 'true')])]));
    if (rowSet) copies.forEach(function (item) { setRowColumns(item, rowSet); });
    kids(doc, 'rowsItem').forEach(function (item) {
        var from = intOf(kid(item, 'index'), 0);
        var toEl = kid(item, 'indexTo');
        var to = toEl ? intOf(toEl, from) : from;
        if (from < at) return;
        if (!insert && from < at + count) { removeKid(doc, item); return; }
        setInt(item, 'index', from + delta);
        if (toEl) toEl.text = String(to + delta);
    });
    if (copies.length) {
        var pos = sourceItem ? doc.kids.indexOf(sourceItem) + (source < at ? 1 : 0) : rowSlot(doc, at);
        doc.kids.splice.apply(doc.kids, [pos, 0].concat(copies));
    }

    ['merge', 'verticalUnmerge'].forEach(function (name) {
        kids(doc, name).forEach(function (m) {
            var r = intOf(kid(m, 'r'), 0);
            if (r < 0) return;
            var span = shiftSpan(r, intOf(kid(m, 'h'), 0), at, delta);
            if (!span) { removeKid(doc, m); report.removedMerges++; return; }
            setInt(m, 'r', span.begin);
            setExtent(m, 'h', span.extent, ['r', 'c']);
        });
    });
    kids(doc, 'namedItem').forEach(function (item) {
        var area = kid(item, 'area');
        if (!area) return;
        var br = intOf(kid(area, 'beginRow'), -1);
        if (br < 0) return;
        var span = shiftSpan(br, intOf(kid(area, 'endRow'), br) - br, at, delta);
        if (!span) { removeKid(doc, item); report.removedAreas.push(kid(item, 'name') ? kid(item, 'name').text : ''); return; }
        setInt(area, 'beginRow', span.begin);
        setInt(area, 'endRow', span.begin + span.extent);
    });
    kids(doc, 'drawing').forEach(function (d) {
        var b = intOf(kid(d, 'beginRow'), -1), e = intOf(kid(d, 'endRow'), b);
        if (b < 0) return;
        var span = shiftSpan(b, e - b, at, delta);
        if (!span) { removeKid(doc, d); report.removedDrawings++; return; }
        setInt(d, 'beginRow', span.begin);
        setInt(d, 'endRow', span.begin + span.extent);
    });
    setHeight(doc, height + delta);
    report.rows = height + delta;
    report[insert ? 'inserted' : 'deleted'] = { at: at + 1, count: count };
    if (rowSet) report.inserted.columnsId = args.columnsId;
    return { xml: toXml(doc, xml), result: report };
}

/* The row takes the column set: cells past the set's width go. The first set
 * may go without an id, and so does its row. */
function setRowColumns(item, set) {
    var row = kid(item, 'row');
    if (!row) { row = node('row', null, []); item.kids.push(row); }
    var id = kid(set, 'id') ? kid(set, 'id').text : '';
    var el = kid(row, 'columnsID');
    if (!id) { if (el) removeKid(row, el); }
    else if (el) el.text = id;
    else row.kids.unshift(node('columnsID', id));
    var size = intOf(kid(set, 'size'), 0);
    writeRowCells(row, rowCells(row).filter(function (cell) { return cell.col < size; }));
}

/* Where a row of index at stands in the document: after the column sets and
 * the rows above it. */
function rowSlot(doc, at) {
    var pos = -1;
    doc.kids.forEach(function (k, i) {
        if (k.name === 'columns' || (k.name === 'rowsItem' && intOf(kid(k, 'index'), 0) < at)) pos = i;
    });
    return pos + 1;
}

/* <h>/<w> are omitted when zero, and follow the given siblings. */
function setExtent(el, name, value, after) {
    var existing = kid(el, name);
    if (value === 0) { if (existing) removeKid(el, existing); return; }
    if (existing) { existing.text = String(value); return; }
    var pos = 0;
    el.kids.forEach(function (k, i) { if (after.indexOf(k.name) >= 0) pos = i + 1; });
    el.kids.splice(pos, 0, node(name, value));
}

/* The column set the edit applies to: the default one or `columnsId`. */
function columnSet(doc, columnsId) {
    var sets = kids(doc, 'columns');
    var want = columnsId || '';
    var set = sets.filter(function (s) { return (kid(s, 'id') ? kid(s, 'id').text : '') === want; })[0];
    if (!set && !want) set = sets[0];
    if (!set) throw new Error(want ? 'В макете нет набора колонок ' + want + '.' : 'В макете нет колонок.');
    return set;
}

function rowUsesSet(row, set, doc) {
    var id = kid(row, 'columnsID') ? kid(row, 'columnsID').text : '';
    var setId = kid(set, 'id') ? kid(set, 'id').text : '';
    return id === setId || (!id && set === kids(doc, 'columns')[0]);
}

function shiftColumns(xml, args, insert) {
    var doc = parse(xml);
    var set = columnSet(doc, args.columnsId);
    var setId = kid(set, 'id') ? kid(set, 'id').text : '';
    /* Elements without columnsID belong to the first set, whatever its id. */
    var isDefault = set === kids(doc, 'columns')[0];
    var at = requirePosition(args.at, 'at') - 1;
    var count = requireCount(args.count);
    var size = intOf(kid(set, 'size'), 0);
    if (!insert && at >= size) throw new Error('В наборе ' + size + ' колонок: нет элементов для удаления.');
    if (insert && at > size) at = size;
    if (!insert) count = Math.min(count, size - at);
    var delta = insert ? count : -count;
    var report = { removedAreas: [], removedMerges: 0, removedDrawings: 0 };

    /* A new column looks like the one it is inserted before (the last one
     * when appending), as in the Designer: same width and the same cell
     * formats down the sheet, but no content. */
    var source = insert && size ? Math.min(at, size - 1) : -1;
    var sourceItem = null;
    setInt(set, 'size', size + delta);
    kids(set, 'columnsItem').forEach(function (item) {
        var i = intOf(kid(item, 'index'), 0);
        if (i === source) sourceItem = item;
        if (i < at) return;
        if (!insert && i < at + count) { removeKid(set, item); return; }
        setInt(item, 'index', i + delta);
    });
    if (sourceItem) {
        var pos = set.kids.indexOf(sourceItem) + (source < at ? 1 : 0);
        var copies = [];
        for (var k = 0; k < count; k++) {
            var copy = JSON.parse(JSON.stringify(sourceItem));
            setInt(copy, 'index', at + k);
            copies.push(copy);
        }
        set.kids.splice.apply(set.kids, [pos, 0].concat(copies));
    }
    kids(doc, 'rowsItem').forEach(function (item) {
        var row = kid(item, 'row');
        if (!row || !rowUsesSet(row, set, doc)) return;
        var cells = rowCells(row);
        if (!cells.length) return;
        var kept = [];
        cells.forEach(function (cell) {
            if (cell.col === source) {
                var f = kid(cellContent(cell.group), 'f');
                for (var n = 0; f && intOf(f, 0) > 0 && n < count; n++) {
                    kept.push({ col: at + n, group: node('c', null, [node('c', null, [node('f', f.text)])]) });
                }
            }
            if (cell.col < at) kept.push(cell);
            else if (insert) kept.push({ col: cell.col + count, group: cell.group });
            else if (cell.col >= at + count) kept.push({ col: cell.col - count, group: cell.group });
        });
        writeRowCells(row, kept);
    });
    function inSet(el) {
        var id = kid(el, 'columnsID') ? kid(el, 'columnsID').text : '';
        return id ? id === setId : isDefault;
    }
    ['merge', 'verticalUnmerge'].forEach(function (name) {
        kids(doc, name).forEach(function (m) {
            if (!inSet(m)) return;
            var span = shiftSpan(intOf(kid(m, 'c'), 0), intOf(kid(m, 'w'), 0), at, delta);
            if (!span) { removeKid(doc, m); report.removedMerges++; return; }
            setInt(m, 'c', span.begin);
            setExtent(m, 'w', span.extent, ['r', 'c', 'h']);
        });
    });
    kids(doc, 'namedItem').forEach(function (item) {
        var area = kid(item, 'area');
        if (!area || !inSet(area)) return;
        var bc = intOf(kid(area, 'beginColumn'), -1);
        if (bc < 0) return;
        var span = shiftSpan(bc, intOf(kid(area, 'endColumn'), bc) - bc, at, delta);
        if (!span) { removeKid(doc, item); report.removedAreas.push(kid(item, 'name') ? kid(item, 'name').text : ''); return; }
        setInt(area, 'beginColumn', span.begin);
        setInt(area, 'endColumn', span.begin + span.extent);
    });
    if (isDefault) {
        kids(doc, 'drawing').forEach(function (d) {
            var b = intOf(kid(d, 'beginColumn'), -1), e = intOf(kid(d, 'endColumn'), b);
            if (b < 0) return;
            var span = shiftSpan(b, e - b, at, delta);
            if (!span) { removeKid(doc, d); report.removedDrawings++; return; }
            setInt(d, 'beginColumn', span.begin);
            setInt(d, 'endColumn', span.begin + span.extent);
        });
    }
    report.columns = size + delta;
    report[insert ? 'inserted' : 'deleted'] = { at: at + 1, count: count };
    return { xml: toXml(doc, xml), result: report };
}

/* Restore deleted grid bands from a baseline. The inverse is intentionally
 * conservative: format indices must still refer to identical tables and the
 * document must not contain coordinate metadata that would need a semantic
 * merge (merged cells, named areas, drawings or print areas). */
function sameNamedNodes(a, b, name) {
    var aa = kids(a, name), bb = kids(b, name);
    return aa.length === bb.length && aa.every(function (item, i) {
        return serialize(item, 0, '\n') === serialize(bb[i], 0, '\n');
    });
}
function assertRestoreCompatible(current, source) {
    ['font', 'line', 'format'].forEach(function (name) {
        if (!sameNamedNodes(current, source, name))
            throw new Error('Таблицы ' + name + ' отличаются от эталона; структуру нельзя восстановить безопасно.');
    });
    ['merge', 'verticalUnmerge', 'namedItem', 'drawing', 'printArea'].forEach(function (name) {
        if (kids(current, name).length || kids(source, name).length)
            throw new Error('В документе есть ' + name + '; безопасное восстановление строки/колонки не подтверждено.');
    });
}
function cloneNode(el) { return JSON.parse(JSON.stringify(el)); }

function restoreRows(xml, sourceXml, args) {
    var at = requirePosition(args.at, 'at') - 1;
    var sourceAt = requirePosition(args.sourceAt, 'source_at') - 1;
    var count = requireCount(args.count);
    var current = parse(xml), source = parse(sourceXml);
    assertRestoreCompatible(current, source);
    if (!sameNamedNodes(current, source, 'columns'))
        throw new Error('Наборы колонок изменились; строку нельзя восстановить без риска.');
    var inserted = shiftRows(xml, { at: at + 1, count: count }, true);
    current = parse(inserted.xml);
    for (var i = 0; i < count; i++) {
        var originalRow = rowFor(source, sourceAt + i);
        var targetRow = rowFor(current, at + i);
        targetRow.attrs = cloneNode(originalRow.attrs);
        targetRow.kids = cloneNode(originalRow.kids);
        targetRow.text = originalRow.text;
    }
    return { xml: toXml(current, inserted.xml), result: { restored: { at: at + 1, count: count } } };
}

function restoreColumns(xml, sourceXml, args) {
    var at = requirePosition(args.at, 'at') - 1;
    var sourceAt = requirePosition(args.sourceAt, 'source_at') - 1;
    var count = requireCount(args.count);
    var current = parse(xml), source = parse(sourceXml);
    assertRestoreCompatible(current, source);
    var currentSets = kids(current, 'columns'), sourceSets = kids(source, 'columns');
    if (currentSets.length !== 1 || sourceSets.length !== 1
        || (kid(currentSets[0], 'id') && kid(currentSets[0], 'id').text)
        || (kid(sourceSets[0], 'id') && kid(sourceSets[0], 'id').text))
        throw new Error('Восстановление поддерживает только один набор колонок по умолчанию.');
    if (documentHeight(current) !== documentHeight(source))
        throw new Error('Число строк изменилось; колонку нельзя сопоставить без риска.');
    var inserted = shiftColumns(xml, { at: at + 1, count: count }, true);
    current = parse(inserted.xml);
    var destSet = kids(current, 'columns')[0], srcSet = kids(source, 'columns')[0];
    var sourceItems = kids(srcSet, 'columnsItem');
    var destItems = kids(destSet, 'columnsItem');
    for (var c = 0; c < count; c++) {
        var sourceItem = sourceItems.filter(function (item) { return intOf(kid(item, 'index'), -1) === sourceAt + c; })[0];
        var destItem = destItems.filter(function (item) { return intOf(kid(item, 'index'), -1) === at + c; })[0];
        if (destItem) removeKid(destSet, destItem);
        if (sourceItem) {
            var copy = cloneNode(sourceItem);
            setInt(copy, 'index', at + c);
            var position = destSet.kids.length;
            for (var p = 0; p < destSet.kids.length; p++) {
                if (destSet.kids[p].name === 'columnsItem' && intOf(kid(destSet.kids[p], 'index'), -1) > at + c) { position = p; break; }
            }
            destSet.kids.splice(position, 0, copy);
        }
    }
    for (var r = 0; r < documentHeight(source); r++) {
        var sourceRow = rowFor(source, r), targetRow = rowFor(current, r);
        var sourceCells = rowCells(sourceRow), targetCells = rowCells(targetRow);
        for (c = 0; c < count; c++) {
            var sourceCell = sourceCells.filter(function (cell) { return cell.col === sourceAt + c; })[0];
            targetCells = targetCells.filter(function (cell) { return cell.col !== at + c; });
            if (sourceCell) targetCells.push({ col: at + c, group: cloneNode(sourceCell.group) });
        }
        writeRowCells(targetRow, targetCells);
    }
    return { xml: toXml(current, inserted.xml), result: { restored: { at: at + 1, count: count } } };
}

/* ---------- structure: merges and sizes ---------- */

function mergeRect(m) {
    return { r: intOf(kid(m, 'r'), 0), c: intOf(kid(m, 'c'), 0), h: intOf(kid(m, 'h'), 0), w: intOf(kid(m, 'w'), 0) };
}

/* mergeCells: { row, column, rows, columns } or { row, column, toRow, toColumn }
 * — a rows × columns block (or the range) from the top-left cell. unmerge: true removes the merge that covers row/column. */
function mergeCells(xml, args) {
    var doc = parse(xml);
    var r = requirePosition(args.row, 'row') - 1;
    var c = requirePosition(args.column, 'column') - 1;
    var merges = kids(doc, 'merge').filter(function (m) { return !kid(m, 'columnsID') && intOf(kid(m, 'r'), 0) >= 0; });
    if (args.unmerge) {
        var hit = merges.filter(function (m) {
            var x = mergeRect(m);
            return r >= x.r && r <= x.r + x.h && c >= x.c && c <= x.c + x.w;
        })[0];
        if (!hit) throw new Error('Ячейка ' + (r + 1) + ':' + (c + 1) + ' не входит в объединение.');
        var gone = mergeRect(hit);
        removeKid(doc, hit);
        return { xml: toXml(doc, xml), result: { unmerged: { row: gone.r + 1, column: gone.c + 1, rows: gone.h + 1, columns: gone.w + 1 } } };
    }
    var h, w;
    if (args.rows == null && args.columns == null && (args.toRow != null || args.toColumn != null)) {
        /* A range: row,column .. to_row,to_column. */
        var toR = args.toRow != null ? requirePosition(args.toRow, 'to_row') - 1 : r;
        var toC = args.toColumn != null ? requirePosition(args.toColumn, 'to_column') - 1 : c;
        if (toR < r || toC < c) throw new Error('to_row/to_column меньше row/column.');
        h = toR - r;
        w = toC - c;
    } else {
        h = (args.rows == null ? 1 : requireCount(args.rows)) - 1;
        w = (args.columns == null ? 1 : requireCount(args.columns)) - 1;
    }
    if (!h && !w) throw new Error('Объединение из одной ячейки: укажите to_row/to_column или rows/columns больше 1.');
    merges.forEach(function (m) {
        var x = mergeRect(m);
        if (r <= x.r + x.h && x.r <= r + h && c <= x.c + x.w && x.c <= c + w) {
            throw new Error('Пересекается с объединением ' + (x.r + 1) + ':' + (x.c + 1) + ' (' + (x.h + 1) + '×' + (x.w + 1) + '). Сначала снимите его.');
        }
    });
    var el = node('merge', null, [node('r', r), node('c', c)]);
    if (h) el.kids.push(node('h', h));
    if (w) el.kids.push(node('w', w));
    insertAfterLast(doc, el, ['merge'], ['verticalUnmerge', 'namedItem', 'line', 'font', 'format', 'picture']);
    if (r + h + 1 > documentHeight(doc)) growHeight(doc, r + h + 1);
    return { xml: toXml(doc, xml), result: { merged: { row: r + 1, column: c + 1, rows: h + 1, columns: w + 1 } } };
}

/* setSize: { column, width, hidden } in the template's width units (as the
 * configurator shows them), or { row, height, hidden } in points. Ranges
 * through toColumn / toRow; height 0 removes a fixed height (auto); hidden
 * true/false sets or clears the hidden flag independently of width/height —
 * at least one of width/height and hidden must be given. */
function setSize(xml, args) {
    var doc = parse(xml);
    var changed = [];
    var hasHidden = Object.prototype.hasOwnProperty.call(args, 'hidden');
    if (args.column != null && args.row != null) throw new Error('Укажите column (ширина колонок) или row (высота строк), не оба сразу.');
    if (args.column != null) {
        var hasWidth = args.width != null;
        if (!hasWidth && !hasHidden) throw new Error('Для колонки укажите width и/или hidden.');
        var width;
        if (hasWidth) {
            width = Number(args.width);
            if (!(width >= 0)) throw new Error('width должен быть числом от 0.');
        }
        var set = columnSet(doc, args.columnsId);
        var from = requirePosition(args.column, 'column') - 1;
        var to = args.toColumn != null ? requirePosition(args.toColumn, 'to_column') - 1 : from;
        for (var c = from; c <= to; c++) {
            var item = kids(set, 'columnsItem').filter(function (it) { return intOf(kid(it, 'index'), -1) === c; })[0];
            if (!item) {
                item = node('columnsItem', null, [node('index', c), node('column', null, [])]);
                var after = -1;
                set.kids.forEach(function (k, i) {
                    if (k.name === 'size' || k.name === 'id' || (k.name === 'columnsItem' && intOf(kid(k, 'index'), 0) < c)) after = i;
                });
                set.kids.splice(after + 1, 0, item);
            }
            var column = kid(item, 'column') || (function () { var x = node('column', null, []); item.kids.push(x); return x; })();
            var fEl = kid(column, 'formatIndex');
            var colChanges = {};
            if (hasWidth) colChanges.width = Math.round(width);
            if (hasHidden) colChanges.hidden = args.hidden ? 'true' : null;
            var idx = formatWith(doc, fEl ? intOf(fEl, 0) : 0, colChanges);
            if (fEl) fEl.text = String(idx); else column.kids.unshift(node('formatIndex', idx));
            var colEntry = { column: c + 1 };
            if (hasWidth) colEntry.width = Math.round(width);
            if (hasHidden) colEntry.hidden = !!args.hidden;
            changed.push(colEntry);
        }
        if (to + 1 > intOf(kid(set, 'size'), 0)) setInt(set, 'size', to + 1);
    } else if (args.row != null) {
        var hasHeight = args.height != null;
        if (!hasHeight && !hasHidden) throw new Error('Для строки укажите height и/или hidden (height 0 — автовысота).');
        var pt;
        if (hasHeight) {
            pt = Number(args.height);
            if (!(pt >= 0)) throw new Error('height должен быть числом от 0.');
        }
        var rFrom = requirePosition(args.row, 'row') - 1;
        var rTo = args.toRow != null ? requirePosition(args.toRow, 'to_row') - 1 : rFrom;
        for (var r = rFrom; r <= rTo; r++) {
            var row = rowFor(doc, r);
            var rf = kid(row, 'formatIndex');
            var rowChanges = {};
            if (hasHeight) rowChanges.height = pt ? Math.round(pt * 4) : null;
            if (hasHidden) rowChanges.hidden = args.hidden ? 'true' : null;
            var rIdx = formatWith(doc, rf ? intOf(rf, 0) : 0, rowChanges);
            if (rf) rf.text = String(rIdx);
            else {
                var pos = kid(row, 'columnsID') ? 1 : 0;
                row.kids.splice(pos, 0, node('formatIndex', rIdx));
            }
            var rowEntry = { row: r + 1 };
            if (hasHeight) rowEntry.height = pt || 'auto';
            if (hasHidden) rowEntry.hidden = !!args.hidden;
            changed.push(rowEntry);
        }
    } else {
        throw new Error('Укажите column (и width и/или hidden) или row (и height и/или hidden).');
    }
    return { xml: toXml(doc, xml), result: { changed: changed } };
}

/* ---------- cell format ---------- */

/* The platform's cell line types, in its own order: None, Solid, Dotted,
 * Double, ThinDashed, ThickDashed, LargeDashed — «Нет линии», «Сплошная»,
 * «Точечная», «Двойная», «Редкий пунктир», «Частый пунктир», «Большой
 * пунктир». A cell has no dash-dot line; that belongs to drawings. */
var LINE_STYLES = ['None', 'Solid', 'Dotted', 'Double', 'ThinDashed', 'ThickDashed', 'LargeDashed'];
var H_ALIGNS = ['Left', 'Center', 'Right', 'Justify', 'Auto'];
var V_ALIGNS = ['Top', 'Center', 'Bottom'];
var PLACEMENTS = ['Auto', 'Wrap', 'Cut', 'Block'];

function pickEnum(value, allowed, label) {
    var hit = allowed.filter(function (a) { return a.toLowerCase() === String(value).toLowerCase(); })[0];
    if (!hit) throw new Error(label + ': одно из ' + allowed.join(', ') + '.');
    return hit;
}

function colorValue(value, label) {
    var v = String(value).trim();
    if (/^#[0-9a-fA-F]{6}$/.test(v)) return v.toUpperCase();
    if (v === 'auto' || /^(style|web|win):[A-Za-zА-Яа-яЁё0-9_]+$/.test(v)) return v;
    throw new Error(label + ': цвет #RRGGBB, style:/web:/win:Имя или auto.');
}

function attr(el, name) {
    for (var i = 0; i < el.attrs.length; i++) if (el.attrs[i][0] === name) return el.attrs[i][1];
    return null;
}

/* The 0-based <font> a cell shows now, resolved like the preview does: the
 * cell's own format, then its row, its column and the sheet default. -1 when
 * none of them names a font. Starting a font change anywhere else turns
 * «make it bold» into a different face or size too. */
function inheritedFont(doc, row, col, cellFmt) {
    var list = formats(doc);
    function fontOf(fmt) { return fmt && kid(fmt, 'font') ? intOf(kid(fmt, 'font'), -1) : -1; }
    function byIndex(el) { var i = el ? intOf(el, 0) : 0; return i > 0 ? list[i - 1] : null; }
    var set = null;
    var id = kid(row, 'columnsID') ? kid(row, 'columnsID').text : '';
    kids(doc, 'columns').forEach(function (s) {
        if (!set && (kid(s, 'id') ? kid(s, 'id').text : '') === id) set = s;
    });
    if (!set && !id) set = kids(doc, 'columns')[0] || null;
    var colFmt = null;
    kids(set, 'columnsItem').forEach(function (item) {
        if (intOf(kid(item, 'index'), -1) === col) colFmt = byIndex(kid(kid(item, 'column'), 'formatIndex'));
    });
    var chain = [cellFmt, byIndex(kid(row, 'formatIndex')), colFmt, byIndex(kid(doc, 'defaultFormatIndex'))];
    for (var i = 0; i < chain.length; i++) {
        var f = fontOf(chain[i]);
        if (f >= 0) return f;
    }
    return -1;
}

/* The index of a doc-level <font> equal to base + changes, added when new. */
function fontIndex(doc, baseIndex, changes) {
    var fonts = kids(doc, 'font');
    var base = fonts[baseIndex];
    /* ref: the font of a style item (style:Имя) or of the system (sys:DefaultGUIFont) with the overrides given. */
    if (changes.ref != null) {
        if (!/^(style|sys):[A-Za-zА-Яа-яЁё_][\wА-Яа-яЁё]*$/.test(String(changes.ref))) throw new Error('font.ref: style:Имя элемента стиля или sys:DefaultGUIFont.');
        base = node('font', null, []);
        base.attrs.push(['ref', String(changes.ref)], ['kind', /^sys:/.test(changes.ref) ? 'WindowsFont' : 'StyleItem']);
        return relativeFontIndex(doc, base, changes);
    }
    /* A style or Windows font changes as its item plus overrides: the platform
     * drops every override of a StyleItem/WindowsFont without ref and shows the
     * default font (Microsoft Sans Serif 8). Without a ref the new font is absolute. */
    var ref = base ? attr(base, 'ref') : null, baseKind = base ? attr(base, 'kind') : null;
    if (ref && (baseKind === 'StyleItem' || baseKind === 'WindowsFont')) return relativeFontIndex(doc, base, changes);
    var props = {
        faceName: base ? attr(base, 'faceName') || 'Arial' : 'Arial',
        height: base ? attr(base, 'height') || '8' : '8',
        bold: base ? attr(base, 'bold') || 'false' : 'false',
        italic: base ? attr(base, 'italic') || 'false' : 'false',
        underline: base ? attr(base, 'underline') || 'false' : 'false',
        strikeout: base ? attr(base, 'strikeout') || 'false' : 'false',
        kind: 'Absolute',
        scale: base ? attr(base, 'scale') || '100' : '100'
    };
    if (changes.face != null) props.faceName = String(changes.face);
    if (changes.size != null) {
        /* Typical templates have fonts of height 0 (the platform takes its own size). */
        if (!(Number(changes.size) >= 0)) throw new Error('font.size: число от 0.');
        props.height = String(Number(changes.size));
    }
    if (changes.scale != null) {
        if (!(Number(changes.scale) > 0)) throw new Error('font.scale должен быть положительным числом.');
        props.scale = String(Number(changes.scale));
    }
    ['bold', 'italic', 'underline', 'strikeout'].forEach(function (k) {
        if (changes[k] != null) props[k] = changes[k] ? 'true' : 'false';
    });
    var order = ['faceName', 'height', 'bold', 'italic', 'underline', 'strikeout', 'kind', 'scale'];
    for (var i = 0; i < fonts.length; i++) {
        if (order.every(function (k) { return attr(fonts[i], k) === props[k]; })) return i;
    }
    var el = node('font', null, []);
    el.keepOpen = false;
    order.forEach(function (k) { el.attrs.push([k, props[k]]); });
    insertAfterLast(doc, el, ['font'], ['format', 'picture']);
    return fonts.length;
}

/* The index of a font equal to a style/Windows base font with its own
 * overrides and `changes`, added when new; ref and kind stay the base's. */
function relativeFontIndex(doc, base, changes) {
    var fonts = kids(doc, 'font');
    var order = ['ref', 'faceName', 'height', 'bold', 'italic', 'underline', 'strikeout', 'kind', 'scale'];
    var props = {};
    order.forEach(function (k) { var v = attr(base, k); if (v != null) props[k] = v; });
    if (changes.face != null) props.faceName = String(changes.face);
    if (changes.size != null) {
        if (!(Number(changes.size) > 0)) throw new Error('font.size должен быть положительным числом.');
        props.height = String(Number(changes.size));
    }
    if (changes.scale != null) {
        if (!(Number(changes.scale) > 0)) throw new Error('font.scale должен быть положительным числом.');
        props.scale = String(Number(changes.scale));
    }
    ['bold', 'italic', 'underline', 'strikeout'].forEach(function (k) {
        if (changes[k] != null) props[k] = changes[k] ? 'true' : 'false';
    });
    for (var i = 0; i < fonts.length; i++) {
        if (order.every(function (k) { return (attr(fonts[i], k) == null ? null : attr(fonts[i], k)) === (props[k] == null ? null : props[k]); })) return i;
    }
    var el = node('font', null, []);
    el.keepOpen = false;
    if (/^sys:/.test(props.ref || '')) el.attrs.push(['xmlns:sys', 'http://v8.1c.ru/8.1/data/ui/fonts/system']);
    order.forEach(function (k) { if (props[k] != null) el.attrs.push([k, props[k]]); });
    insertAfterLast(doc, el, ['font'], ['format', 'picture']);
    return fonts.length;
}

/* The index of a doc-level cell <line>, added when new. */
function lineIndex(doc, spec) {
    var style = typeof spec === 'string' ? spec : spec && spec.style;
    style = pickEnum(style || 'Solid', LINE_STYLES, 'Стиль линии');
    var width = spec && typeof spec === 'object' && spec.width != null ? Number(spec.width) : 1;
    if (!(width >= 0 && width <= 20)) throw new Error('Толщина линии: от 0 до 20.');
    var lines = kids(doc, 'line');
    for (var i = 0; i < lines.length; i++) {
        var st = kid(lines[i], 'style');
        var kind = st ? attr(st, 'xsi:type') || '' : '';
        if (attr(lines[i], 'width') === String(width) && attr(lines[i], 'gap') !== 'true' && st && st.text === style && kind.indexOf('CellLineType') >= 0) return i;
    }
    if (!attr(doc, 'xmlns:v8ui')) doc.attrs.push(['xmlns:v8ui', 'http://v8.1c.ru/8.1/data/ui']);
    var styleEl = node('v8ui:style', style);
    styleEl.attrs.push(['xsi:type', 'v8ui:SpreadsheetDocumentCellLineType']);
    var el = node('line', null, [styleEl]);
    el.attrs.push(['width', String(width)], ['gap', 'false']);
    insertAfterLast(doc, el, ['line'], ['font', 'format', 'picture']);
    return lines.length;
}

/* setFormat: { row, column, toRow, toColumn, font{...}, horizontalAlignment,
 * verticalAlignment, textPlacement, indent, textColor, backColor, border,
 * leftBorder, topBorder, rightBorder, bottomBorder, borderColor, drawingBorder,
 * format, protection, mask, editFormat, autoIndent, widthWeightFactor,
 * patternColor }. A property set to null goes back to the inherited value. */
function setFormat(xml, args) {
    var doc = parse(xml);
    var r0 = requirePosition(args.row, 'row') - 1;
    var c0 = requirePosition(args.column, 'column') - 1;
    var r1 = args.toRow != null ? requirePosition(args.toRow, 'to_row') - 1 : r0;
    var c1 = args.toColumn != null ? requirePosition(args.toColumn, 'to_column') - 1 : c0;
    if (r1 < r0 || c1 < c0) throw new Error('to_row/to_column меньше row/column.');
    var keys = ['font', 'horizontalAlignment', 'verticalAlignment', 'textPlacement', 'indent', 'textColor', 'backColor',
        'border', 'leftBorder', 'topBorder', 'rightBorder', 'bottomBorder', 'borderColor', 'drawingBorder', 'format',
        'protection', 'mask', 'editFormat', 'autoIndent', 'widthWeightFactor', 'patternColor'];
    var given = keys.filter(function (k) { return Object.prototype.hasOwnProperty.call(args, k); });
    if (!given.length) throw new Error('Не задано ни одного свойства оформления.');

    /* Validate once, independent of the cell, before touching the document. */
    var fixed = {};
    given.forEach(function (k) {
        var v = args[k];
        if (v == null) { fixed[k] = null; return; }
        if (k === 'horizontalAlignment') fixed[k] = pickEnum(v, H_ALIGNS, 'horizontal_alignment');
        else if (k === 'verticalAlignment') fixed[k] = pickEnum(v, V_ALIGNS, 'vertical_alignment');
        else if (k === 'textPlacement') fixed[k] = pickEnum(v, PLACEMENTS, 'text_placement');
        else if (k === 'textColor' || k === 'backColor' || k === 'borderColor' || k === 'patternColor') fixed[k] = colorValue(v, k);
        else if (k === 'indent') {
            if (!(Number.isInteger(Number(v)) && Number(v) >= 0)) throw new Error('indent: целое число от 0.');
            fixed[k] = Number(v) || null;
        } else if (k === 'protection' || k === 'autoIndent') fixed[k] = v ? 'true' : null;
        else if (k === 'format') fixed[k] = String(v) || null;
        else if (k === 'mask' || k === 'editFormat') {
            if (!String(v).trim()) throw new Error(k + ': непустая строка.');
            fixed[k] = String(v);
        } else if (k === 'widthWeightFactor') {
            var factor = Number(v);
            if (!(factor > 0)) throw new Error('width_weight_factor должен быть положительным числом.');
            fixed[k] = factor;
        } else fixed[k] = v;
    });
    if (fixed.font && typeof fixed.font !== 'object') throw new Error('font: объект { face, size, bold, italic, underline, strikeout }.');
    var lang = languageOf(doc);
    var touched = 0;

    for (var r = r0; r <= r1; r++) {
        var row = rowFor(doc, r);
        var cells = rowCells(row);
        for (var c = c0; c <= c1; c++) {
            var cell = cells.filter(function (x) { return x.col === c; })[0];
            if (!cell) {
                cell = { col: c, group: node('c', null, [node('c', null, [])]) };
                cells.push(cell);
            }
            var content = cellContent(cell.group);
            var fEl = kid(content, 'f');
            var current = fEl ? intOf(fEl, 0) : 0;
            var baseFmt = current > 0 ? formats(doc)[current - 1] : null;
            var changes = {};
            Object.keys(fixed).forEach(function (k) {
                var v = fixed[k];
                if (k === 'font') {
                    if (v == null) { changes.font = null; return; }
                    changes.font = fontIndex(doc, inheritedFont(doc, row, c, baseFmt), v);
                } else if (k === 'border' || /Border$/.test(k) && k !== 'borderColor') {
                    var sides = k === 'border' ? ['leftBorder', 'topBorder', 'rightBorder', 'bottomBorder'] : [k];
                    if (k === 'border') changes.border = null;
                    sides.forEach(function (side) { changes[side] = v == null ? null : lineIndex(doc, v); });
                } else if (k === 'format' || k === 'mask' || k === 'editFormat') {
                    changes[k] = v == null ? null
                        : node(k, null, [node('v8:item', null, [node('v8:lang', lang), node('v8:content', v)])]);
                } else {
                    changes[k] = v;
                }
            });
            var idx = formatWith(doc, current, changes);
            if (fEl) fEl.text = String(idx);
            else content.kids.unshift(node('f', idx));
            touched++;
        }
        writeRowCells(row, cells);
        growColumns(columnSetFor(doc, row), c1 + 1);
    }
    return { xml: toXml(doc, xml), result: { cells: touched, properties: given } };
}

/* ---------- printing ---------- */

/* Element order inside <printSettings>, as the configurator writes it. */
var PRINT_ORDER = ['pageOrientation', 'scale', 'collate', 'copies', 'perPage', 'topMargin', 'leftMargin', 'bottomMargin',
    'rightMargin', 'headerSize', 'footerSize', 'fitToPage', 'blackAndWhite', 'printerName', 'paper', 'paperSource',
    'pageWidth', 'pageHeight', 'duplexType', 'pagePlacementAlternation', 'firstPageNumber'];

/* Document-level elements that come after the grid, in Designer's order. */
var TAIL_ORDER = ['leftHeader', 'centerHeader', 'rightHeader', 'leftFooter', 'centerFooter', 'rightFooter', 'templateMode',
    'defaultFormatIndex', 'height', 'vgRows', 'merge', 'verticalUnmerge', 'namedItem', 'printSettings', 'printArea',
    'line', 'font', 'format', 'picture'];

/* Put `el` where Designer would: after every sibling that precedes it. */
function placeInTail(doc, el) {
    var rank = TAIL_ORDER.indexOf(el.name);
    var at = doc.kids.length;
    for (var i = 0; i < doc.kids.length; i++) {
        var r = TAIL_ORDER.indexOf(doc.kids[i].name);
        if (r > rank) { at = i; break; }
    }
    doc.kids.splice(at, 0, el);
}

function millimetres(value, label) {
    var n = Number(value);
    if (!(n >= 0 && n <= 1000)) throw new Error(label + ': миллиметры от 0 до 1000.');
    return Math.round(n * 100);
}

/* setPrintSettings: { orientation, scale, fitToPage, paper, copies, blackAndWhite,
 * firstPageNumber, topMargin, leftMargin, bottomMargin, rightMargin, headerSize,
 * footerSize (millimetres), printArea: { beginRow, endRow, beginColumn, endColumn } | null }. */
function setPrintSettings(xml, args) {
    var doc = parse(xml);
    var values = {};
    if (args.orientation != null) values.pageOrientation = pickEnum(args.orientation, ['Portrait', 'Landscape'], 'orientation');
    if (args.scale != null) {
        var scale = Number(args.scale);
        if (!(Number.isInteger(scale) && scale >= 10 && scale <= 400)) throw new Error('scale: целое от 10 до 400.');
        values.scale = scale;
    }
    if (args.fitToPage != null) values.fitToPage = args.fitToPage ? 'true' : 'false';
    if (args.blackAndWhite != null) values.blackAndWhite = args.blackAndWhite ? 'true' : 'false';
    ['paper', 'copies', 'firstPageNumber'].forEach(function (k) {
        if (args[k] == null) return;
        var n = Number(args[k]);
        if (!(Number.isInteger(n) && n >= 0)) throw new Error(k + ': целое число от 0.');
        values[k] = n;
    });
    ['topMargin', 'leftMargin', 'bottomMargin', 'rightMargin', 'headerSize', 'footerSize'].forEach(function (k) {
        if (args[k] != null) values[k] = millimetres(args[k], k);
    });
    var hasArea = Object.prototype.hasOwnProperty.call(args, 'printArea');
    if (!Object.keys(values).length && !hasArea) throw new Error('Не задано ни одного параметра печати.');

    if (Object.keys(values).length) {
        var ps = kid(doc, 'printSettings');
        if (!ps) {
            ps = node('printSettings', null, []);
            placeInTail(doc, ps);
        }
        Object.keys(values).forEach(function (k) {
            var existing = kid(ps, k);
            if (existing) { existing.text = String(values[k]); return; }
            var rank = PRINT_ORDER.indexOf(k);
            var at = ps.kids.length;
            for (var i = 0; i < ps.kids.length; i++) {
                if (PRINT_ORDER.indexOf(ps.kids[i].name) > rank) { at = i; break; }
            }
            ps.kids.splice(at, 0, node(k, values[k]));
        });
    }
    var area = null;
    if (hasArea) {
        var old = kid(doc, 'printArea');
        if (old) removeKid(doc, old);
        var a = args.printArea;
        if (a) {
            var hasCols = a.beginColumn != null || a.endColumn != null;
            /* Columns alone: whole columns. */
            var hasRows = a.beginRow != null || a.endRow != null || !hasCols;
            var br = hasRows ? requirePosition(a.beginRow != null ? a.beginRow : a.endRow, 'print_area.begin_row') - 1 : -1;
            var er = hasRows ? requirePosition(a.endRow != null ? a.endRow : a.beginRow, 'print_area.end_row') - 1 : -1;
            var bc = hasCols ? requirePosition(a.beginColumn != null ? a.beginColumn : a.endColumn, 'print_area.begin_column') - 1 : -1;
            var ec = hasCols ? requirePosition(a.endColumn != null ? a.endColumn : a.beginColumn, 'print_area.end_column') - 1 : -1;
            if (er < br || ec < bc) throw new Error('print_area: конец раньше начала.');
            placeInTail(doc, node('printArea', null, [node('type', hasCols ? hasRows ? 'Rectangle' : 'Columns' : 'Rows'), node('beginRow', br),
                node('endRow', er), node('beginColumn', bc), node('endColumn', ec)]));
            area = hasRows ? { beginRow: br + 1, endRow: er + 1 } : {};
            if (hasCols) { area.beginColumn = bc + 1; area.endColumn = ec + 1; }
        }
    }
    var result = { printSettings: {} };
    var current = kid(doc, 'printSettings');
    if (current) current.kids.forEach(function (k) { result.printSettings[k.name] = k.text; });
    if (hasArea) result.printArea = area;
    return { xml: toXml(doc, xml), result: result };
}

/* setHeaderFooter: { kind: 'header' | 'footer', left, center, right, font,
 * remove }. Texts may carry [&НомерСтраницы], [&СтраницВсего], [&Дата], [&Время].
 * A slot left out keeps its text; an empty string clears it. */
function setHeaderFooter(xml, args) {
    var doc = parse(xml);
    var kind = pickEnum(args.kind, ['header', 'footer'], 'kind');
    var suffix = kind === 'header' ? 'Header' : 'Footer';
    var slots = ['left', 'center', 'right'];
    if (args.remove) {
        slots.forEach(function (s) { var el = kid(doc, s + suffix); if (el) removeKid(doc, el); });
        return { xml: toXml(doc, xml), result: { removed: kind } };
    }
    if (!slots.some(function (s) { return args[s] != null; }) && !args.font) throw new Error('Передайте left, center, right или font.');
    var lang = languageOf(doc);
    var fontChange = args.font;
    if (fontChange && typeof fontChange !== 'object') throw new Error('font: объект { face, size, bold, italic, underline, strikeout }.');
    var result = {};
    slots.forEach(function (s) {
        var el = kid(doc, s + suffix);
        if (!el) {
            el = node(s + suffix, null, [node('f', 0), node('tl', null, [])]);
            kid(el, 'tl').keepOpen = false;
            placeInTail(doc, el);
        }
        if (args[s] != null) {
            var tl = kid(el, 'tl') || (function () { var x = node('tl', null, []); el.kids.push(x); return x; })();
            var text = String(args[s]);
            tl.kids = text === '' ? [] : [node('v8:item', null, [node('v8:lang', lang), node('v8:content', text)])];
            tl.keepOpen = false;
        }
        if (fontChange) {
            var fEl = kid(el, 'f') || (function () { var x = node('f', 0); el.kids.unshift(x); return x; })();
            var current = intOf(fEl, 0);
            var baseFmt = current > 0 ? formats(doc)[current - 1] : null;
            var baseFont = baseFmt && kid(baseFmt, 'font') ? intOf(kid(baseFmt, 'font'), 0) : 0;
            fEl.text = String(formatWith(doc, current, { font: fontIndex(doc, baseFont, fontChange) }));
        }
        result[s] = localizedText(kid(el, 'tl'), lang);
    });
    return { xml: toXml(doc, xml), result: { kind: kind, slots: result } };
}

/* ---------- drawings: notes and pictures ---------- */

/* Drawings and cell notes share one id sequence. */
function nextDrawingId(doc) {
    var max = 0;
    (function walk(el) {
        if ((el.name === 'drawing' || el.name === 'note') && kid(el, 'id')) max = Math.max(max, intOf(kid(el, 'id'), 0) + 1);
        el.kids.forEach(walk);
    })(doc);
    return max;
}
/* The anchor of a drawing: 0-based rows and columns, offsets in the sheet's units. */
function anchor(r, c, toR, toC) {
    return [node('beginRow', r), node('beginRowOffset', 0), node('endRow', toR), node('endRowOffset', 0),
        node('beginColumn', c), node('beginColumnOffset', 0), node('endColumn', toC), node('endColumnOffset', 0)];
}

/* A note (comment) of the cell row,column: text sets it, remove=true drops it. */
function setNote(xml, args) {
    var doc = parse(xml);
    var r = requirePosition(args.row, 'row') - 1;
    var c = requirePosition(args.column, 'column') - 1;
    var row = rowFor(doc, r);
    var cells = rowCells(row);
    var cell = cells.filter(function (x) { return x.col === c; })[0];
    if (!cell) {
        if (args.remove) throw new Error('У ячейки нет примечания.');
        cell = { col: c, group: node('c', null, [node('c', null, [])]) };
        cells.push(cell);
    }
    var content = cellContent(cell.group);
    var old = kid(content, 'note');
    content.kids = content.kids.filter(function (k) { return k.name !== 'note'; });
    if (args.remove) {
        if (!old) throw new Error('У ячейки нет примечания.');
        writeRowCells(row, cells);
        return { xml: toXml(doc, xml), result: { row: r + 1, column: c + 1, removed: true } };
    }
    if (typeof args.text !== 'string' || !args.text) throw new Error('Передайте text — текст примечания (или remove=true).');
    var lang = languageOf(doc);
    var id = old && kid(old, 'id') ? intOf(kid(old, 'id'), 0) : nextDrawingId(doc);
    var note = node('note', null, [node('drawingType', 'Comment'), node('id', id), node('formatIndex', formatWith(doc, 0, {})),
        node('text', null, withTranslation(old && kid(old, 'text'), lang, args.text))]
        .concat(anchor(r, c + 1, r + 3, c + 3), [node('autoSize', 'true'), node('pictureSize', 'Stretch')]));
    content.kids.push(note);
    writeRowCells(row, cells);
    growColumns(columnSetFor(doc, row), c + 1);
    return { xml: toXml(doc, xml), result: { row: r + 1, column: c + 1, id: id, replaced: !!old } };
}

/* A picture over the cells row,column..to_row,to_column: data is the image in
 * base64 (PNG, BMP, JPEG...); size Stretch|RealSize|Proportionally. */
var PICTURE_SIZES = ['Stretch', 'RealSize', 'Proportionally', 'AutoSize', 'Tile'];
function addPicture(xml, args) {
    var doc = parse(xml);
    var r = requirePosition(args.row, 'row') - 1, c = requirePosition(args.column, 'column') - 1;
    var toR = args.toRow != null ? requirePosition(args.toRow, 'to_row') - 1 : r + 3;
    var toC = args.toColumn != null ? requirePosition(args.toColumn, 'to_column') - 1 : c + 3;
    if (toR < r || toC < c) throw new Error('to_row/to_column не раньше row/column.');
    var data = String(args.data || '').replace(/\s+/g, '');
    if (!data || !/^[A-Za-z0-9+/]+=*$/.test(data) || data.length % 4) throw new Error('Передайте data — картинку в base64.');
    // PNG, JPEG, GIF, BMP, ICO, TIFF, EMF, WMF or SVG (an XML or <svg text): other bytes would be stored as a broken picture.
    if (!/^(iVBORw0KGgo|\/9j\/|R0lGOD|Qk|AAABAA|SUkq|TU0AK|AQAAA|183Gm|PD94|PHN2Zy)/.test(data))
        throw new Error('data — не картинка: ожидается base64 файла PNG, JPEG, GIF, BMP, ICO, TIFF, EMF, WMF или SVG.');
    var size = args.size == null ? 'Stretch' : pickEnum(args.size, PICTURE_SIZES, 'size');
    var pictures = kids(doc, 'picture'), index = 0;
    pictures.forEach(function (p) { index = Math.max(index, intOf(kid(p, 'index'), -1) + 1); });
    var lines = []; for (var i = 0; i < data.length; i += 64) lines.push(data.slice(i, i + 64));
    var body = node('picture', lines.join('\n'));
    body.attrs = [['t', 'false']];
    placeInTail(doc, node('picture', null, [node('index', index), body]));
    var z = 0; kids(doc, 'drawing').forEach(function (d) { z = Math.max(z, intOf(kid(d, 'zOrder'), 0)); });
    var id = nextDrawingId(doc);
    var drawing = node('drawing', null, [node('drawingType', 'Picture'), node('id', id), node('formatIndex', 0)]
        .concat(anchor(r, c, toR, toC), [node('autoSize', 'false'), node('pictureSize', size), node('zOrder', z + 1), node('pictureIndex', index + 1)]));
    insertAfterLast(doc, drawing, ['rowsItem', 'drawing'], ['templateMode', 'defaultFormatIndex', 'height']);
    return { xml: toXml(doc, xml), result: { id: id, picture: index, row: r + 1, column: c + 1, toRow: toR + 1, toColumn: toC + 1 } };
}

/* Removes a sheet drawing by id, with its picture when nothing else shows it. */
function removeDrawing(xml, args) {
    var doc = parse(xml);
    var id = Number(args.id);
    var hit = kids(doc, 'drawing').filter(function (d) { return intOf(kid(d, 'id'), -1) === id; })[0];
    if (!hit) throw new Error('Нет рисунка с id ' + args.id + '.');
    doc.kids.splice(doc.kids.indexOf(hit), 1);
    var pic = intOf(kid(hit, 'pictureIndex'), 0);
    if (pic > 0 && !kids(doc, 'drawing').some(function (d) { return intOf(kid(d, 'pictureIndex'), 0) === pic; })) {
        var gone = kids(doc, 'picture').filter(function (p) { return intOf(kid(p, 'index'), -1) === pic - 1; })[0];
        if (gone) doc.kids.splice(doc.kids.indexOf(gone), 1);
    }
    return { xml: toXml(doc, xml), result: { removed: id } };
}

root.TemplateMarkup = {
    setNote: setNote,
    addPicture: addPicture,
    removeDrawing: removeDrawing,
    setFormat: setFormat,
    setPrintSettings: setPrintSettings,
    setHeaderFooter: setHeaderFooter,
    listMarkup: listMarkup,
    setArea: setArea,
    setParameter: setParameter,
    insertRows: function (xml, args) { return shiftRows(xml, args, true); },
    deleteRows: function (xml, args) { return shiftRows(xml, args, false); },
    restoreRows: restoreRows,
    insertColumns: function (xml, args) { return shiftColumns(xml, args, true); },
    deleteColumns: function (xml, args) { return shiftColumns(xml, args, false); },
    restoreColumns: restoreColumns,
    mergeCells: mergeCells,
    validateTemplate: validateTemplate,
    setSize: setSize,
    /* The element tree a template parses into, for readers of the whole sheet. */
    parse: parse,
    session: session,
    _test: { parse: parse, toXml: toXml }
};

})(typeof window !== 'undefined' ? window : globalThis);
