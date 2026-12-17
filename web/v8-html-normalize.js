/* A help page or an HTML template of a file of 8.2 keeps the editor's HTML as it was typed
 * (<HTML><HEAD>, unquoted attributes, no end tags of list items); the platform of 8.3 stores
 * and exports the page the HTML parser read: elements and attributes in lower case, omitted end
 * tags closed, whitespace between block elements dropped, empty elements as <meta ...></meta>,
 * behind <!DOCTYPE html PUBLIC "-//W3C//DTD HTML 4.0 Transitional//EN">. Learned on 624 pages of
 * УТ 10.3 against the export of the same file loaded by ibcmd 8.3.27. */
(function (root) {
'use strict';

var EMPTY = set('area base basefont br col frame hr img input isindex link meta param embed source track keygen');
/* a new element closes these open ones */
var START_CLOSE = {};
var FONTSTYLE = 'tt i b u s strike big small';
[
    'form form p hr h1 h2 h3 h4 h5 h6 dl ul ol menu dir address pre listing xmp head',
    'head p', 'title p', 'body head style script title', 'frameset head style script title',
    'li p h1 h2 h3 h4 h5 h6 dl address pre listing xmp head li', 'hr p head',
    /* a heading does not close another: an h2 in an open h1 stays inside it */
    'h1 p head', 'h2 p head', 'h3 p head', 'h4 p head', 'h5 p head', 'h6 p head',
    'dir p head', 'address p head ul', 'pre p head ul', 'listing p head', 'xmp p', 'blockquote p head',
    'dl p dt menu dir address pre listing xmp head', 'dt p menu dir address pre listing xmp head dd',
    'dd p menu dir address pre listing xmp head dt', 'ul p head ol menu dir address pre listing xmp',
    'ol p head ul', 'menu p head ul', 'p p head h1 h2 h3 h4 h5 h6 ' + FONTSTYLE, 'div p head',
    'noscript script', 'center font b i p head', 'a a head', 'caption p', 'colgroup caption colgroup col p',
    'col caption col p', 'table p head h1 h2 h3 h4 h5 h6 pre listing xmp a',
    'th th td p span font a b i u', 'td th td p span font a b i u', 'tr th td tr caption col colgroup p',
    'thead caption col colgroup', 'tfoot th td tr caption col colgroup thead tbody p',
    'tbody th td tr caption col colgroup thead tfoot tbody p', 'optgroup option', 'option option',
    'fieldset legend p head h1 h2 h3 h4 h5 h6 pre listing xmp a',
    'tt head', 'i head', 'b head', 'u head', 's head', 'strike head', 'big head', 'small head',
    'em head', 'strong head', 'dfn head', 'code head', 'samp head', 'kbd head', 'var head', 'cite head',
    'abbr head', 'acronym head', 'img head', 'font head', 'br head', 'map head', 'q head', 'sub head',
    'sup head', 'span head', 'bdo head', 'iframe head'
].forEach(function (line) { var w = line.split(' '); START_CLOSE[w[0]] = set(w.slice(1).join(' ')); });
/* an end tag closes the elements above its own only up to one of a higher priority */
var END_PRIORITY = { div: 150, td: 160, th: 160, tr: 170, thead: 180, tbody: 180, tfoot: 180, table: 190, head: 200, body: 200, html: 220 };
/* whitespace kept as the first child of these, or after them */
var ALLOW_PCDATA = set('a abbr acronym address applet b bdo big blockquote body button caption center cite code dd del dfn div dt em font form h1 h2 h3 h4 h5 h6 i iframe ins kbd label legend li map object p pre q s samp small span strike strong td th tt u var');
var HEAD_ONLY = set('script style meta link title base');
var RAW_TEXT = set('script style');
var ENTITIES = (function () {
    var e = { quot: 34, amp: 38, apos: 39, lt: 60, gt: 62 };
    'nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm raquo frac14 frac12 frac34 iquest Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH Ntilde Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ecirc euml igrave iacute icirc iuml eth ntilde ograve oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml yacute thorn yuml'
        .split(' ').forEach(function (n, i) { e[n] = 160 + i; });
    var greek = 'Alpha Beta Gamma Delta Epsilon Zeta Eta Theta Iota Kappa Lambda Mu Nu Xi Omicron Pi Rho'.split(' ');
    greek.forEach(function (n, i) { e[n] = 913 + i; e[n.toLowerCase()] = 945 + i; });
    'Sigma Tau Upsilon Phi Chi Psi Omega'.split(' ').forEach(function (n, i) { e[n] = 931 + i; e[n.toLowerCase()] = 963 + i; });
    e.sigmaf = 962;
    var more = 'OElig 338 oelig 339 Scaron 352 scaron 353 Yuml 376 fnof 402 circ 710 tilde 732 thetasym 977 upsih 978 piv 982 ensp 8194 emsp 8195 thinsp 8201 zwnj 8204 zwj 8205 lrm 8206 rlm 8207 ndash 8211 mdash 8212 lsquo 8216 rsquo 8217 sbquo 8218 ldquo 8220 rdquo 8221 bdquo 8222 dagger 8224 Dagger 8225 bull 8226 hellip 8230 permil 8240 prime 8242 Prime 8243 lsaquo 8249 rsaquo 8250 oline 8254 frasl 8260 euro 8364 image 8465 weierp 8472 real 8476 trade 8482 alefsym 8501 larr 8592 uarr 8593 rarr 8594 darr 8595 harr 8596 crarr 8629 lArr 8656 uArr 8657 rArr 8658 dArr 8659 hArr 8660 forall 8704 part 8706 exist 8707 empty 8709 nabla 8711 isin 8712 notin 8713 ni 8715 prod 8719 sum 8721 minus 8722 lowast 8727 radic 8730 prop 8733 infin 8734 ang 8736 and 8743 or 8744 cap 8745 cup 8746 int 8747 there4 8756 sim 8764 cong 8773 asymp 8776 ne 8800 equiv 8801 le 8804 ge 8805 sub 8834 sup 8835 nsub 8836 sube 8838 supe 8839 oplus 8853 otimes 8855 perp 8869 sdot 8901 lceil 8968 rceil 8969 lfloor 8970 rfloor 8971 lang 9001 rang 9002 loz 9674 spades 9824 clubs 9827 hearts 9829 diams 9830'.split(' ');
    for (var i = 0; i < more.length; i += 2) e[more[i]] = +more[i + 1];
    return e;
})();

function set(s) { var o = {}; s.split(' ').forEach(function (w) { if (w) o[w] = 1; }); return o; }
function isBlank(c) { return c === ' ' || c === '\t' || c === '\n' || c === '\r'; }
function isLetter(c) { return /[A-Za-z]/.test(c || ''); }
function fromCode(n) { return n > 0xffff ? String.fromCharCode(0xd800 + ((n - 0x10000) >> 10), 0xdc00 + ((n - 0x10000) & 0x3ff)) : String.fromCharCode(n); }

/* the page as the platform of 8.3 keeps it, its line ends as they were; null for a page kept so
 * already (any page of a file of 8.3, or HTML5) */
/* the order the platform writes namespace declarations in: by prefix, the default namespace last
 * (54 of 54 pages of the exports with two or more: БП2, Бух3, UNF85, БСП) */
function nsOrder(a, b) {
    var x = a[0].slice(6), y = b[0].slice(6);
    if (!x !== !y) return x ? -1 : 1;
    return x < y ? -1 : x > y ? 1 : 0;
}
/* a page kept so already: only the declarations of its root element put in that order, null when they are */
function keptNs(bom, s) {
    var m = /^(<!DOCTYPE[^>]*><html)((?: xmlns(?::[\w.-]+)?="[^"]*")+)(?=[\s>\/])/.exec(s);
    if (!m) return null;
    var list = [], re = / (xmlns(?::[\w.-]+)?)="[^"]*"/g, d;
    while ((d = re.exec(m[2]))) list.push([d[1], d[0]]);
    var text = list.slice().sort(nsOrder).map(function (a) { return a[1]; }).join('');
    if (text === m[2]) return null;
    return (bom ? String.fromCharCode(0xfeff) : '') + m[1] + text + s.slice(m[0].length);
}
function normalize(page) {
    var bom = page.charCodeAt(0) === 0xfeff;
    var s = bom ? page.slice(1) : page;
    var nativeHeader = /^<!DOCTYPE html PUBLIC "-\/\/W3C\/\/DTD HTML 4\.0 Transitional\/\/EN">([ \t\r\n]*)(?=<html[\s>])/.exec(s);
    if (nativeHeader && !nativeHeader[1]) {
        var ordered = keptNs(bom, s) || page;
        var rawTag = '';
        var expanded = ordered.replace(/<!--[\s\S]*?(?:-->|$)|<!DOCTYPE[^>]*>|<(\/?)([a-z][\w:-]*)(?=\s|\/?>)(?:[^"'<>]|"[^"]*"|'[^']*')*>|<\/?[^\s<>\/a-z!?][^<>]*>|[^<]+/gi, function (tag, end, name) {
            if (!name) {
                // <...> is an element of that name to the platform: its bracket is not text.
                // The platform emits quotation marks literally in text and escapes them in attributes. A closing angle bracket it escapes in both.
                return rawTag || tag[0] === '<' ? tag : tag.replace(/&quot;/g, '"').replace(/>/g, '&gt;');
            }
            name = name.toLowerCase();
            if (rawTag) {
                if (end && name === rawTag) rawTag = '';
                return tag;
            }
            if (!end && !tag.endsWith('/>') && /^(?:script|style|textarea|title)$/.test(name)) rawTag = name;
            // The binary page can use XML empty-tag syntax. The export writes HTML end tags.
            if (end || !Object.hasOwn(EMPTY, name) || !tag.endsWith('/>')) return tag;
            return tag.slice(0, -2).trimEnd() + '>' + (name === 'br' ? '' : '</' + name + '>');
        });
        return expanded === page ? null : expanded;
    }
    if (/^\s*<!DOCTYPE html\s*>/i.test(s)) return null;
    // A formatted document can use the native doctype before going through the HTML serializer.
    if (nativeHeader) s = s.slice(nativeHeader[0].length);
    /* a page 8.2 wrote so already: only the names of its elements in capitals (9 of 9) */
    if (/^\s*<!DOCTYPE/i.test(s)) return page.replace(/<(\/?)([A-Za-z][A-Za-z0-9:]*)/g, function (all, slash, name) { return '<' + slash + name.toLowerCase(); });
    var doc = { children: [] }, stack = [], i = 0, n = s.length, hadHead = false, hadBody = false;
    var cur = function () { return stack.length ? stack[stack.length - 1] : null; };
    var curName = function () { var c = cur(); return c ? c.name : null; };
    function append(node) { var c = cur(); (c ? c.children : doc.children).push(node); }
    function push(name, attrs) {
        var el = { name: name, attrs: attrs || [], children: [] };
        append(el); stack.push(el);
        if (name === 'head') hadHead = true;
        if (name === 'body') hadBody = true;
        return el;
    }
    function autoClose(name) {
        while (stack.length && START_CLOSE[name] && START_CLOSE[name][curName()]) stack.pop();
    }
    function checkImplied(name) {
        if (name === 'html') return;
        if (!stack.length) push('html');
        if (name === 'body' || name === 'head') return;
        if (stack.length <= 1 && HEAD_ONLY[name]) { if (!hadHead) push('head'); return; }
        if (name === 'noframes' || name === 'frame' || name === 'frameset') return;
        if (hadBody) return;
        for (var k = 0; k < stack.length; k++) if (stack[k].name === 'body' || stack[k].name === 'head') return;
        push('body');
    }
    function checkParagraph() {
        var t = curName();
        if (t === null || t === 'html' || t === 'head') { autoClose('p'); checkImplied('p'); push('p'); }
    }
    function text(t) {
        var c = cur(), list = c ? c.children : doc.children, last = list[list.length - 1];
        if (last && last.text !== undefined) last.text += t; else list.push({ text: t });
    }
    function blanksDropped(t, next) {
        if (/[^ \t\n\r]/.test(t)) return false;
        if (next === undefined) return true;
        if (next !== '<') return false;
        var name = curName();
        if (name === null || name === 'html' || name === 'head') return true;
        var c = cur(), last = c.children[c.children.length - 1];
        for (var k = c.children.length - 1; last && last.comment !== undefined; ) last = c.children[--k];
        if (!last) return !ALLOW_PCDATA[name];
        if (last.text !== undefined) return false;
        /* the parser compares the name without its prefix: blanks after </o:p> stay as after </p> */
        return !ALLOW_PCDATA[last.name.replace(/^[^:]*:/, '')];
    }
    function decode(str, inAttr) {
        return str.replace(/&(#[xX]?[0-9a-fA-F]+;?|[A-Za-z][A-Za-z0-9]*;?)/g, function (all, body) {
            if (body[0] === '#') {
                var m = /^#([xX])?([0-9a-fA-F]+);?$/.exec(body), v = m ? parseInt(m[2], m[1] ? 16 : 10) : NaN;
                if (!m || !m[1] && /[a-fA-F]/.test(m[2])) return all;
                return v > 0 && v < 0x110000 ? fromCode(v) : all;
            }
            var semi = body[body.length - 1] === ';', name = semi ? body.slice(0, -1) : body;
            if (semi && ENTITIES[name] !== undefined) return fromCode(ENTITIES[name]);
            return '&' + name + (semi ? ';' : '');
        });
    }
    while (i < n) {
        var c = s[i];
        if (c === '<' && s.substr(i, 4) === '<!--') {
            var end = s.indexOf('-->', i + 4);
            if (end < 0) end = n;
            append({ comment: s.slice(i + 4, end) });
            i = end + 3;
            continue;
        }
        if (c === '<' && (s[i + 1] === '!' || s[i + 1] === '?')) {
            var gt = s.indexOf('>', i);
            i = gt < 0 ? n : gt + 1;
            continue;
        }
        if (c === '<' && s[i + 1] === '/') {
            var m = /^<\/([A-Za-z][A-Za-z0-9:_.-]*)[^>]*>?/.exec(s.slice(i, i + 200));
            if (!m) { text('</'); i += 2; continue; }
            i += m[0].length;
            var en = m[1].toLowerCase(), at = -1;
            for (var k = stack.length - 1; k >= 0; k--) if (stack[k].name === en) { at = k; break; }
            if (at < 0) continue;
            var pr = END_PRIORITY[en] || 100, blocked = false;
            for (var q = stack.length - 1; q > at; q--) if ((END_PRIORITY[stack[q].name] || 100) > pr) { blocked = true; break; }
            if (blocked) continue;
            stack.length = at;
            continue;
        }
        if (c === '<' && isLetter(s[i + 1])) {
            var j = i + 1, nm = '';
            while (j < n && /[A-Za-z0-9:_.-]/.test(s[j])) nm += s[j++];
            var name = nm.toLowerCase(), attrs = [], seen = {}, self = false;
            for (;;) {
                while (j < n && isBlank(s[j])) j++;
                if (j >= n) break;
                if (s[j] === '>') { j++; break; }
                if (s[j] === '/' && s[j + 1] === '>') { self = true; j += 2; break; }
                /* a name starts with a letter, _ or :; anything else is skipped up to a blank (libxml2: "error parsing attribute name") */
                if (!/[A-Za-z_:]/.test(s[j])) { while (j < n && !isBlank(s[j]) && s[j] !== '>' && !(s[j] === '/' && s[j + 1] === '>')) j++; continue; }
                var an = '';
                while (j < n && !isBlank(s[j]) && s[j] !== '=' && s[j] !== '>' && !(s[j] === '/' && s[j + 1] === '>')) an += s[j++];
                if (!an) { j++; continue; }
                while (j < n && isBlank(s[j])) j++;
                var val = null;
                if (s[j] === '=') {
                    j++;
                    while (j < n && isBlank(s[j])) j++;
                    if (s[j] === '"' || s[j] === "'") {
                        var qc = s[j], e2 = s.indexOf(qc, j + 1);
                        if (e2 < 0) e2 = n;
                        val = decode(s.slice(j + 1, e2), true); j = e2 + 1;
                    } else {
                        var v0 = j;
                        while (j < n && !isBlank(s[j]) && s[j] !== '>') j++;
                        val = decode(s.slice(v0, j), true);
                    }
                }
                an = an.toLowerCase();
                if (!seen[an]) { seen[an] = 1; attrs.push([an, val]); }
            }
            i = j;
            if (name === 'html' && stack.length) continue;
            if (name === 'head' && (stack.length !== 1 || hadHead)) continue;
            if (name === 'body' && hadBody) continue;
            autoClose(name);
            checkImplied(name);
            push(name, attrs);
            if (EMPTY[name] || self) { stack.pop(); continue; }
            if (RAW_TEXT[name]) {
                var re = new RegExp('</' + name + '\\s*>', 'i'), rest = s.slice(i), mm = re.exec(rest), stop = mm ? mm.index : rest.length;
                if (stop) text(rest.slice(0, stop));
                i += stop + (mm ? mm[0].length : 0);
                stack.pop();
            }
            continue;
        }
        /* character data up to the next tag */
        var lt = s.indexOf('<', c === '<' ? i + 1 : i);
        if (lt < 0) lt = n;
        var chunk = s.slice(i, lt);
        i = lt;
        if (blanksDropped(chunk, i < n ? '<' : undefined)) continue;
        if (/[^ \t\n\r]/.test(chunk)) checkParagraph();
        else if (curName() === null) continue;
        text(decode(chunk, false));
    }
    return (bom ? '﻿' : '') + '<!DOCTYPE html PUBLIC "-//W3C//DTD HTML 4.0 Transitional//EN">' + doc.children.map(serialize).join('');
}

function escText(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function escAttr(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/\n/g, '&#10;').replace(/\r/g, '&#13;').replace(/\t/g, '&#9;'); }
function serialize(node) {
    if (node.text !== undefined) return escText(node.text);
    if (node.comment !== undefined) return '<!--' + node.comment + '-->';
    var out = '<' + node.name;
    /* namespace declarations first, in the platform's order (<HTML xmlns:v xmlns:o> → xmlns:o xmlns:v) */
    var ns = node.attrs.filter(function (a) { return /^xmlns(:|$)/.test(a[0]); }).sort(nsOrder);
    ns.concat(node.attrs.filter(function (a) { return !/^xmlns(:|$)/.test(a[0]); })).forEach(function (a) { out += ' ' + a[0] + '="' + (a[1] == null ? '' : escAttr(a[1])) + '"'; });
    /* a line break alone has no end tag (745 of 745; meta, link, img, hr, base have theirs) */
    if (node.name === 'br' && !node.children.length) return out + '>';
    var content = RAW_TEXT[node.name] ? node.children.map(function (child) { return child.text; }).join('') : node.children.map(serialize).join('');
    return out + '>' + content + '</' + node.name + '>';
}

var api = { normalize: normalize };
root.V8HtmlNormalize = api;
if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
