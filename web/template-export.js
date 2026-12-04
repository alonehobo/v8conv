/* Template.xml -> the native 8.1.12 spreadsheet stream. File and clipboard
 * share the body; only files have the MOXCEL header. Read the source tree,
 * never the rendered grid: translations, sparse rows and formats matter.
 * Unknown properties fail before the host touches the file or clipboard. */
(function (root) {
'use strict';
var ZERO = '00000000-0000-0000-0000-000000000000';
var LINE = 'f527dc88-1d39-40b3-bcbb-d98b690ead68';
function atom(s) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)
        && !/^[+-]?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(s)
        && !/^#base64:[A-Za-z0-9+/]*={0,2}(\r\n)?$/.test(s)) throw new Error('Некорректное значение потока MXL.');
    return { atom: s };
}
function write(v) {
    if (Array.isArray(v)) return '{' + v.map(write).join(',') + '}';
    if (typeof v === 'number') { if (!isFinite(v)) throw new Error('Некорректное число MXL.'); return String(v); }
    if (v && typeof v.atom === 'string') return v.atom;
    return '"' + String(v == null ? '' : v).replace(/"/g, '""').replace(/\r\n|\n/g, function (ending) {
        return '\r' + ending;
    }) + '"';
}
function children(n, tag) { return n ? n.kids.filter(function (k) { return k.name === tag; }) : []; }
/* of equal formats the export names the one stored last, and a dump numbers formats by first use: the default format that has an
 * equal one numbered after it was stored after it. Swapping the references of the two puts the default last again
 * (БСП ПФ_MXL_РасходнаяНакладная: formats 4 and 5 equal, the default 4 came back as 5) */
function lastOfEqualDefault(doc) {
    /* once per parsed document: a cached parse comes back to a second build */
    if (!doc || doc.__lastOfEqualDefault) return doc && doc.__lastOfEqualDefault.pair;
    doc.__lastOfEqualDefault = { pair: null };
    var d = +text(doc, 'defaultFormatIndex') || 0, fs = children(doc, 'format');
    if (!d || !fs[d - 1]) return null;
    var ser = function (n) { return n.name + JSON.stringify(n.attrs || {}) + String(n.text || '').trim() + '[' + (n.kids || []).map(ser).join(',') + ']'; };
    var want = ser(fs[d - 1]), m = 0;
    for (var i = d; i < fs.length; i++) if (ser(fs[i]) === want) m = i + 1;
    if (!m) return null;
    var pair = [String(d), String(m)];
    doc.__lastOfEqualDefault.pair = pair;
    swapFormatRefs(doc, pair);
    return pair;
}
/* the references of two formats swapped in a parsed part (rows parsed apart from the document too) */
function swapFormatRefs(node, pair) {
    if (!pair) return node;
    (function walk(n) {
        (n.kids || []).forEach(function (k) {
            if (k.name === 'formatIndex' || k.name === 'f' && (n.name === 'c' || /^(left|center|right)(Header|Footer)$/.test(n.name))) { var t = String(k.text || '').trim(); if (t === pair[0]) k.text = pair[1]; else if (t === pair[1]) k.text = pair[0]; }
            walk(k);
        });
    })(node);
    return node;
}
function child(n, tag) { return children(n, tag)[0]; }
function text(n, tag, def) { var k = child(n, tag); return k ? k.text : def == null ? '' : def; }
function num(n, tag, def) { var s = text(n, tag, def == null ? '0' : String(def)), v = Number(s); if (!isFinite(v)) throw new Error('Некорректное число: ' + tag); return v; }
function attrs(n) { return Object.fromEntries(n.attrs); }
function only(n, allowed) {
    if (!n) return;
    n.kids.forEach(function (k) { if (allowed.indexOf(k.name) < 0) throw new Error('Экспорт MXL: не поддерживается ' + n.name + '/' + k.name + '.'); });
}
/* Web colours are {3,2,{n}} with n from 1 and Windows colours {3,1,{n}} from 0,
 * in the platform's own order (read back from MXL that 1C wrote itself). */
var WEB_COLOR_NAMES = ('AliceBlue AntiqueWhite Aqua Aquamarine Azure Beige Bisque Black BlanchedAlmond Blue BlueViolet Brown BurlyWood CadetBlue '
    + 'Chartreuse Chocolate Coral CornFlowerBlue CornSilk Cream Crimson Cyan DarkBlue DarkCyan DarkGoldenRod DarkGray DarkGreen DarkKhaki DarkMagenta '
    + 'DarkOliveGreen DarkOrange DarkOrchid DarkRed DarkSalmon DarkSeaGreen DarkSlateBlue DarkSlateGray DarkTurquoise DarkViolet DeepPink DeepSkyBlue '
    + 'DimGray DodgerBlue FireBrick FloralWhite ForestGreen Fuchsia Gainsboro GhostWhite Gold Goldenrod Gray Green GreenYellow HoneyDew HotPink IndianRed '
    + 'Indigo Ivory Khaki Lavender LavenderBlush LawnGreen LemonChiffon LightBlue LightCoral LightCyan LightGoldenRod LightGoldenRodYellow LightGreen '
    + 'LightGray LightPink LightSalmon LightSeaGreen LightSkyBlue LightSlateBlue LightSlateGray LightSteelBlue LightYellow Lime LimeGreen Linen Magenta '
    + 'Maroon MediumAquaMarine MediumBlue MediumGray MediumGreen MediumOrchid MediumPurple MediumSeaGreen MediumSlateBlue MediumSpringGreen MediumTurquoise '
    + 'MediumVioletRed MidnightBlue MintCream MistyRose Moccasin NavajoWhite Navy OldLace Olive Olivedrab Orange OrangeRed Orchid PaleGoldenrod PaleGreen '
    + 'PaleTurquoise PaleVioletRed PapayaWhip PeachPuff Peru Pink Plum PowderBlue Purple Red RosyBrown RoyalBlue SaddleBrown Salmon SandyBrown Seagreen '
    + 'SeaShell Sienna Silver SkyBlue SlateBlue SlateGray Snow SpringGreen SteelBlue Tan Teal Thistle Tomato Turquoise Violet VioletRed Wheat White '
    + 'WhiteSmoke Yellow YellowGreen').toLowerCase().split(' ');
var WIN_COLOR_NAMES = ('ScrollBar Desktop ActiveTitleBar InactiveTitleBar MenuBar WindowBackground WindowFrame MenuItemText WindowText ActiveTitleBarText '
    + 'ActiveBorder InactiveBorder ApplicationWorkspace Highlight HighlightText ButtonFace ButtonShadow DisabledText ButtonText InactiveTitleBarText '
    + 'ButtonHighlight ButtonDarkShadow ButtonLightShadow ToolTipText ToolTip').toLowerCase().split(' ');
/* «d3p1:DarkGreen» names its group only through the namespace of the prefix. */
function colorRef(node, value, doc) {
    var m = /^([\w.-]+):(.+)$/.exec(value || '');
    if (!m || /^(style|web|win|windows|auto)$/i.test(m[1])) return value;
    var uri = attrs(node)['xmlns:' + m[1]] || (doc && attrs(doc)['xmlns:' + m[1]]) || '';
    if (/\/ui\/colors\/web$/.test(uri)) return 'web:' + m[2];
    if (/\/ui\/colors\/windows$/.test(uri)) return 'win:' + m[2];
    if (/\/ui\/colors\/palette$/.test(uri)) return 'pal:' + m[2];
    if (/\/ui\/style$/.test(uri)) return 'style:' + m[2];
    return value;
}
function choice(v, map, name) { if (!Object.prototype.hasOwnProperty.call(map, v)) throw new Error('Экспорт MXL: неизвестное ' + name + ' = ' + v); return map[v]; }
function localized(n) {
    var pairs = children(n, 'item').map(function (k) { return [text(k, 'lang'), text(k, 'content')]; });
    if (!pairs.length && n && n.text) pairs.push(['#',n.text]);
    return [1, pairs.length].concat(pairs);
}
function tableIndex(table, value) {
    var key = write(value), i = table.findIndex(function (v) { return write(v) === key; });
    if (i < 0) { i = table.length; table.push(value); } return i;
}
function base64(text) {
    var bytes = new TextEncoder().encode(text), parts = [];
    for (var i=0;i<bytes.length;i+=8192) parts.push(String.fromCharCode.apply(null,bytes.subarray(i,i+8192)));
    return atom('#base64:' + btoa(parts.join('')));
}
function pictureSize(value) {
    return choice(value,{RealSize:0,Stretch:1,Proportionally:2,Tile:3,AutoSize:4,RealSizeIgnoreScale:5,AutoSizeIgnoreScale:6,ByFontSize:7},'pictureSize');
}
function put(n, name, value) {
    var k=child(n,name);
    if(!k){k={tag:name,name:name,attrs:[],kids:[],text:''};n.kids.push(k);}
    k.text=String(value);return k;
}
/* Crop source nodes, rather than copying the rendered text. Each columns set
 * retains its own widths and each cell retains its complete source payload. */
function crop(doc, selection) {
    var rect=selection.rect || selection;
    ['r0','r1','c0','c1'].forEach(function(k){if(!Number.isSafeInteger(rect[k])||rect[k]<0)throw new Error('Некорректное выделение макета.');});
    if(rect.r1<rect.r0||rect.c1<rect.c0)throw new Error('Пустое выделение макета.');
    var h=rect.r1-rect.r0+1,w=rect.c1-rect.c0+1;
    doc.kids=doc.kids.filter(function(k){
        if(k.name==='rowsItem'){
            var start=Math.max(rect.r0,num(k,'index')),end=Math.min(rect.r1,num(k,'indexTo',num(k,'index')));
            if(start>end)return false;
            put(k,'index',start-rect.r0);
            if(child(k,'indexTo'))put(k,'indexTo',end-rect.r0);
            var row=child(k,'row'),col=0;
            row.kids=row.kids.filter(function(c){if(c.name!=='c')return true;col=num(c,'i',col);var index=col++;if(index<rect.c0||index>rect.c1)return false;put(c,'i',index-rect.c0);return true;});
        }else if(k.name==='columns'){
            put(k,'size',w);
            k.kids=k.kids.filter(function(c){if(c.name!=='columnsItem')return true;var i=num(c,'index');if(i<rect.c0||i>rect.c1)return false;put(c,'index',i-rect.c0);return true;});
        }else if(['merge','verticalUnmerge','horizontalUnmerge'].indexOf(k.name)>=0){
            var r=num(k,'r'),c=num(k,'c'),b=r+num(k,'h'),right=c+num(k,'w');
            if(b<rect.r0||r>rect.r1||right<rect.c0||c>rect.c1)return false;
            put(k,'r',Math.max(r,rect.r0)-rect.r0);put(k,'c',Math.max(c,rect.c0)-rect.c0);
            put(k,'h',Math.min(b,rect.r1)-Math.max(r,rect.r0));put(k,'w',Math.min(right,rect.c1)-Math.max(c,rect.c0));
        }else if(k.name==='drawing'){
            if(num(k,'endRow')<rect.r0||num(k,'beginRow')>rect.r1||num(k,'endColumn')<rect.c0||num(k,'beginColumn')>rect.c1)return false;
            function shift(d){['beginRow','endRow'].forEach(function(t){put(d,t,num(d,t)-rect.r0);});['beginColumn','endColumn'].forEach(function(t){put(d,t,num(d,t)-rect.c0);});children(d,'nestedDrawing').forEach(shift);}
            shift(k);
        }else if(k.name==='namedItem'){
            var a=child(k,'area');if(!a)return false;
            var type=text(a,'type');
            if(type!=='Columns'){
                var r0=Math.max(num(a,'beginRow'),rect.r0),r1=Math.min(num(a,'endRow'),rect.r1);if(r1<r0)return false;
                put(a,'beginRow',r0-rect.r0);put(a,'endRow',r1-rect.r0);
            }
            if(type!=='Rows'){
                var c0=Math.max(num(a,'beginColumn'),rect.c0),c1=Math.min(num(a,'endColumn'),rect.c1);if(c1<c0)return false;
                put(a,'beginColumn',c0-rect.c0);put(a,'endColumn',c1-rect.c0);
            }
        }else if(['printArea','repeatRows','repeatColumns','vgRows','vgColumns','verticalPageBreak','horizontalPageBreak','printSettings','viewSettings','leftHeader','centerHeader','rightHeader','leftFooter','centerFooter','rightFooter'].indexOf(k.name)>=0)return false;
        return true;
    });
    put(doc,'height',h);
    return doc;
}
/* XML style references use names, the clipboard uses UUIDs. The host reads
 * descriptors through its existing bounded file transport. */
async function styles(xml, path, io) {
    var out = Object.create(null);
    if (!io || !root.FormContext) return out;
    var names = root.FormContext.referencedStyleItems(xml), visited=Object.create(null);
    while(names.length) {
    var dependencies=[];
    await Promise.all(names.filter(function(name){if(visited[name])return false;visited[name]=true;return true;}).map(async function (name) {
        var paths = root.FormContext.styleItemCandidates(path, name);
        var bytes = io.readMany ? await io.readMany(paths, 1024 * 1024) : await Promise.all(paths.map(function (p) { return io.readBytes(p, 1024 * 1024); }));
        for (var i = 0; i < bytes.length; i++) {
            if (!bytes[i]) continue;
            var xmlText = root.FormContext.decodeText(bytes[i]).content;
            var doc = new DOMParser().parseFromString(xmlText, 'application/xml');
            var all = doc.getElementsByTagName('*'), entry = {};
            for (var j = 0; j < all.length; j++) {
                var node = all[j], tag = node.localName || node.nodeName;
                if (tag === 'StyleItem') entry.uuid = node.getAttribute('uuid');
                if (tag === 'Value') entry.value = node;
            }
            if (entry.value) { out[name] = entry;dependencies.push.apply(dependencies,root.FormContext.referencedStyleItems(xmlText)); break; }
        }
    }));
    names=dependencies;
    }
    return out;
}
/* A library picture is embedded as its data, the way 1C writes MXL: a single
 * file as is, a ZIP set by its manifest's ldpi variant for the plain interface
 * (checked against 1C on the конфигурация А common pictures). Platform pictures are not
 * in the export and stay unresolved. */
function zipEntries(bytes) {
    var view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), out = [];
    for (var p = 0; p + 46 <= bytes.length; p++) {
        if (view.getUint32(p, true) !== 0x02014b50) continue;
        var nameLen = view.getUint16(p + 28, true), skip = nameLen + view.getUint16(p + 30, true) + view.getUint16(p + 32, true);
        out.push({ name: new TextDecoder('utf-8').decode(bytes.subarray(p + 46, p + 46 + nameLen)).replace(/\\/g, '/').toLowerCase(),
            method: view.getUint16(p + 10, true), size: view.getUint32(p + 20, true), offset: view.getUint32(p + 42, true) });
        p += 45 + skip;
    }
    return out;
}
async function zipRead(bytes, entry) {
    var view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), at = entry.offset;
    if (at + 30 > bytes.length || view.getUint32(at, true) !== 0x04034b50) return null;
    var start = at + 30 + view.getUint16(at + 26, true) + view.getUint16(at + 28, true), packed = bytes.subarray(start, start + entry.size);
    if (entry.method === 0) return packed;
    if (entry.method !== 8 || typeof DecompressionStream === 'undefined') return null;
    return new Uint8Array(await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
}
async function zipPicture(bytes) {
    var entries = zipEntries(bytes), byName = Object.create(null), names = [];
    entries.forEach(function (e) { byName[e.name] = e; });
    var manifest = byName['manifest.xml'] && await zipRead(bytes, byName['manifest.xml']), re = /<PictureVariant\b([^>]*)>/gi, m, variants = [];
    if (manifest) while ((m = re.exec(new TextDecoder('utf-8').decode(manifest)))) {
        var a = m[1], name = (/\bname\s*=\s*"([^"]+)"/i.exec(a) || [])[1], density = (/\bscreenDensity\s*=\s*"([^"]*)"/i.exec(a) || [])[1] || '',
            face = (/\binterfaceVariant\s*=\s*"([^"]*)"/i.exec(a) || [])[1] || '';
        if (!name || /^version8_5$/i.test(face)) continue;
        variants.push({ name: name.toLowerCase(), rank: (/^ldpi$/i.test(density) ? 0 : /^bldpi$/i.test(density) ? 1 : 2) * 10 + (!face ? 0 : /^version8_2$/i.test(face) ? 1 : 2) });
    }
    variants.sort(function (x, y) { return x.rank - y.rank; }).forEach(function (v) { names.push(v.name); });
    names.push('100.png', 'picture.png', 'picture.gif', 'picture.svg', 'l.png');
    for (var i = 0; i < names.length; i++) if (byName[names[i]]) return zipRead(bytes, byName[names[i]]);
    return null;
}
function bytesBase64(bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
}
async function pictures(xml, path, io) {
    var out = Object.create(null), seen = Object.create(null), re = /\bref="(?:[\w.-]+:)?([^"\s:]+)"/g, m, wanted = [];
    if (!io || !path) return out;
    while ((m = re.exec(xml))) if (!seen[m[1]]) { seen[m[1]] = 1; wanted.push(m[1]); }
    var dirs = [], p = String(path).replace(/\\/g, '/');
    for (var cut = p.lastIndexOf('/'); cut > 0; cut = p.lastIndexOf('/', cut - 1)) dirs.push(p.slice(0, cut));
    async function read(paths) {
        var bytes = io.readMany ? await io.readMany(paths, 16 * 1024 * 1024) : await Promise.all(paths.map(function (q) { return io.readBytes(q, 16 * 1024 * 1024); }));
        for (var i = 0; i < bytes.length; i++) if (bytes[i]) return { dir: paths[i].replace(/\/Picture\.xml$/, ''), bytes: bytes[i] };
        return null;
    }
    await Promise.all(wanted.map(async function (name) {
        var desc = await read(dirs.map(function (d) { return d + '/CommonPictures/' + name + '/Ext/Picture.xml'; }));
        if (!desc) return;
        var abs = (/<xr:Abs>([^<]+)<\/xr:Abs>/.exec(new TextDecoder('utf-8').decode(desc.bytes)) || [])[1];
        var file = abs && await read([desc.dir + '/Picture/' + abs]);
        if (!file) return;
        var data = /\.zip$/i.test(abs) ? await zipPicture(file.bytes) : file.bytes;
        if (data && data.length) out[name] = bytesBase64(data);
    }));
    return out;
}
/* A reference value type is stored as the TypeId of its generated type, read
 * from the object's descriptor next to the template in the export. */
var REF_FOLDERS = {CatalogRef:'Catalogs',DocumentRef:'Documents',EnumRef:'Enums',ChartOfCharacteristicTypesRef:'ChartsOfCharacteristicTypes',
    ChartOfAccountsRef:'ChartsOfAccounts',ChartOfCalculationTypesRef:'ChartsOfCalculationTypes',ExchangePlanRef:'ExchangePlans',
    BusinessProcessRef:'BusinessProcesses',TaskRef:'Tasks'};
async function types(xml, path, io) {
    var out = Object.create(null), seen = Object.create(null), re = /<(?:\w+:)?Type\b[^>]*>(?:[\w.-]+:)?(\w+Ref)\.([^<\s]+)<\/(?:\w+:)?Type>/g, m;
    if (!io || !path) return out;
    var dirs = [], p = String(path).replace(/\\/g, '/');
    for (var cut = p.lastIndexOf('/'); cut > 0; cut = p.lastIndexOf('/', cut - 1)) dirs.push(p.slice(0, cut));
    var wanted = [];
    while ((m = re.exec(xml))) if (REF_FOLDERS[m[1]] && !seen[m[1] + '.' + m[2]]) { seen[m[1] + '.' + m[2]] = 1; wanted.push([m[1], m[2]]); }
    await Promise.all(wanted.map(async function (w) {
        var paths = dirs.map(function (d) { return d + '/' + REF_FOLDERS[w[0]] + '/' + w[1] + '.xml'; });
        var bytes = io.readMany ? await io.readMany(paths, 16 * 1024 * 1024) : await Promise.all(paths.map(function (q) { return io.readBytes(q, 16 * 1024 * 1024); }));
        for (var i = 0; i < bytes.length; i++) {
            if (!bytes[i]) continue;
            var text = root.FormContext ? root.FormContext.decodeText(bytes[i]).content : new TextDecoder().decode(bytes[i]);
            var id = new RegExp('GeneratedType name="' + w[0] + '\\.' + w[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '" category="Ref">\\s*<xr:TypeId>([0-9a-f-]{36})<').exec(text);
            if (id) { out[w[0] + '.' + w[1]] = id[1]; break; }
        }
    }));
    return out;
}
function create(xml, options) {
    options = options || {};
    /* an adopted template keeps the sheet of its base configuration after its own: the flag 1 and that sheet's record where 0 stands
     * (РасширениеКонфигурации: ПФ_MXL_Т9, ПФ_MXL_М11, ТТН) */
    var chartIds = options.spreadsheetChartIds && new Map(Object.entries(options.spreadsheetChartIds));
    var base = null, bm = typeof xml === 'string' && /\r?\n\t<baseSheet>([\s\S]*?)\r?\n\t<\/baseSheet>(?:\r?\n\t<extensionMethod>([^<]*)<\/extensionMethod>)?/.exec(xml);
    var baseViewFlags = options.spreadsheetViewFlags?.base;
    if (baseViewFlags && !bm) throw new Error('Снимок флагов вида содержит отсутствующий базовый лист.');
    if (bm) {
        var headTag = /^[\s\S]*?<document\b[^>]*>/.exec(xml)[0];
        var baseChartIds;
        if (chartIds) {
            baseChartIds = Object.create(null);
            chartIds.forEach(function (layout, id) {
                if (!id.startsWith('base/')) return;
                baseChartIds[id.slice(5)] = layout;
                chartIds.delete(id);
            });
        }
        base = {
            method: choice(bm[2] === undefined ? 'Merge' : bm[2].trim(), { Merge: 1, Replace: 0 }, 'extensionMethod'),
            body: create(headTag + bm[1] + '\r\n</document>', Object.assign({}, options, {
                clipboard: false, spreadsheetChartIds: baseChartIds,
                spreadsheetViewFlags: baseViewFlags && { sheet: baseViewFlags }
            }))
        };
        xml = xml.slice(0, bm.index) + xml.slice(bm.index + bm[0].length);
    }
    var rowRanges = options.configuration && !options.clipboard && (!options.selection || options.selection.mode === 'all') ? [] : null;
    if (typeof xml !== 'string' || (!rowRanges && xml.length > 64 * 1024 * 1024)) throw new Error('Макет слишком велик для экспорта.');
    if (!rowRanges) {
        var checked = new DOMParser().parseFromString(xml, 'application/xml');
        if (checked.querySelector && checked.querySelector('parsererror')) throw new Error('Исправьте ошибки XML перед экспортом макета.');
    }
    if (!root.TemplateMarkup) throw new Error('Не загружен редактор макета.');
    var doc = root.TemplateMarkup.parse(xml, rowRanges ? { strict: true, rowRanges: rowRanges } : undefined);
    var body = writeSheet(doc, options, xml, rowRanges, base, chartIds);
    if (chartIds && chartIds.size) throw new Error('Снимок номеров диаграмм содержит отсутствующий рисунок.');
    return body;
}

function writeSheet(doc, options, xml, rowRanges, base, chartIds) {
    if (options.selection && options.selection.mode !== 'all') doc = crop(doc, options.selection);
    only(doc, ['languageSettings','columns','rowsItem','templateMode','stepDirection','defaultFormatIndex','height','vgRows','vgColumns','vgLevels','vg','hg','namedItem','line','font','format','merge','verticalUnmerge','horizontalUnmerge',
        'drawing','picture','backPicture','fixedBackground','leftHeader','centerHeader','rightHeader','leftFooter','centerFooter','rightFooter','printSettingsName','printSettings','printArea','repeatRows','repeatColumns','verticalPageBreak','horizontalPageBreak',
        'drawingDataSource','drawingsDataSource','groupsBackColor','groupsColor','headersBackColor','headersColor','embeddedTable','saveViewSettings','viewSettings','readOnly','textDirection','savedPicturesDensity']);
    var formatPair = lastOfEqualDefault(doc);
    var styleItems = options.styles || {}, colors = [[3,3,[-1]],[3,3,[-3]]], formats = [], fonts = [], numberFormats = [], types = [], controls = [], masks = [];
    var usedStyles=Object.create(null), fontReplacements=[], refTypes=options.types||{};
    function style(ref) { return styleItems[String(ref).replace(/^style:/i, '')]; }
    function color(value, chain, absolute) {
        if(!value || value==='auto')return [3,4,[0]];
        if (!absolute && value.startsWith('pal:') && root.V8TemplateXml) {
            var name = value.slice(4), palette = root.V8TemplateXml.PALETTE_COLORS;
            var code = Object.keys(palette).find(function (index) { return palette[index] === name; });
            if (code !== undefined) return [4,4,[Number(code)],5];
            var paletteId = options.paletteId && options.paletteId(name);
            if (paletteId) return [4,4,[0,atom(paletteId)],5];
        }
        var rawStyle = /^0:([0-9a-f-]{36})$/i.exec(value);
        if (rawStyle && !absolute && !options.clipboard) return [3,3,[0,atom(rawStyle[1])]];
        var named = /^(web|win|windows):(.+)$/i.exec(value);
        if (named && !absolute) {
            var web = /^web$/i.test(named[1]), at = (web ? WEB_COLOR_NAMES : WIN_COLOR_NAMES).indexOf(named[2].toLowerCase());
            if (at >= 0) return web ? [3,2,[at+1]] : [3,1,[at]];
        }
        if (/^style:/i.test(value)) {
            var key = value.slice(value.indexOf(':') + 1), item = style(value);
            var configurationId = !absolute && options.styleId && options.styleId(key);
            if (configurationId) return [3,3,[0,atom(configurationId)]];
            if (options.clipboard && !absolute && item && item.uuid) { usedStyles[key]=item;return [3,3,[0,atom(item.uuid)]]; }
            if (item && item.value) {
                if ((chain || []).indexOf(key) >= 0) throw new Error('Цикл элементов стиля: ' + key);
                return color(item.value.textContent.trim(), (chain || []).concat(key), absolute);
            }
            var builtin = {TextColor:-1, BackColor:-3, FormBackColor:-1,FormTextColor:-3,ButtonBackColor:-7,ButtonTextColor:-21,FieldBackColor:-10,FieldTextColor:-11,
                FieldSelectionBackColor:-14,FieldSelectedTextColor:-15,FieldAlternativeBackColor:-13,ToolTipBackColor:-23,ToolTipTextColor:-24,SpecialTextColor:-16,NegativeTextColor:-17,
                BorderColor:-22,ReportHeaderBackColor:-25,ReportGroup1BackColor:-26,ReportGroup2BackColor:-27,ReportLineColor:-28,ButtonBorderColor:-34,TableHeaderBackColor:-35,TableHeaderTextColor:-36,
                TableFooterBackColor:-37,TableFooterTextColor:-38,ActivityColor:-44,AccentColor:-46,NavigationColor:-42,AuxiliaryNavigationColor:-43,ImportantColor:-47,LinkTextColor:-2001};
            if (Object.prototype.hasOwnProperty.call(builtin,key)) return [3,3,[builtin[key]]];
        }
        var css = value === 'style:SpecialTextColor' ? '#ff0000' : root.TemplatePreview && root.TemplatePreview.resolveColor(value);
        if (!css || !/^#[0-9a-f]{6}$/i.test(css)) throw new Error('Не удалось разрешить цвет ' + value + ' для экспорта.');
        var rgb = parseInt(css.slice(1),16), bgr = ((rgb & 255)<<16) | (rgb & 65280) | ((rgb>>>16)&255);
        return [3,0,[bgr]];
    }
    function fontFrom(a, seen, absolute) {
        function referenced(kind, ref) {
            var flags=0, fields=[];
            ['height','bold','italic','underline','strikeout','faceName'].forEach(function(k,i){
                if(a[k]==null)return;flags+=Math.pow(2,i===5?0:i+1);
                fields.push(k==='height'?Math.round(Number(a[k])*10):k==='faceName'?a[k]:k==='bold'?(a[k]==='true'?700:400):a[k]==='true'?1:0);
            });
            if(a.scale!=null)flags+=512;
            return [7,kind,flags].concat(ref?[ref]:[],fields,[1,Number(a.scale||100)]);
        }
        if(a.kind==='AutoFont')return referenced(3,null);
        if (a.ref) {
            // An unnamed platform style is serialized as a numeric identifier.
            if (a.kind === 'StyleItem' && /^-?\d+$/.test(a.ref) && Number.isSafeInteger(Number(a.ref))) {
                return referenced(2, [Number(a.ref)]);
            }
            var item = style(a.ref);
            var configurationId = !absolute && /^style:/i.test(a.ref) && options.styleId && options.styleId(a.ref.slice(a.ref.indexOf(':') + 1));
            if (configurationId) return referenced(2,[0,atom(configurationId)]);
            if (options.clipboard && !absolute && item && item.uuid) {
                usedStyles[a.ref.replace(/^style:/i,'')]=item;return referenced(2,[0,atom(item.uuid)]);
            }
            var builtinFonts={TextFont:-20,SmallTextFont:-30,NormalTextFont:-31,LargeTextFont:-32,ExtraLargeTextFont:-33,TitleLevel1:-48,TitleLevel2:-59,TitleLevel3:-50,TitleLevel4:-51,TitleLevel5:-52,TextLevel1:-53,TextLevel2:-54,TextLevel3:-55,SubtitleLevel1:-56,SubtitleLevel2:-57};
            var systemFonts={DefaultGUIFont:0,OEMFixedFont:1,ANSIFixedFont:2,ANSIVariableFont:3,SystemFont:4};
            var fontName=a.ref.split(':').pop();
            if(!item && /^style:/i.test(a.ref) && Object.prototype.hasOwnProperty.call(builtinFonts,fontName))return referenced(2,[builtinFonts[fontName]]);
            if(/^sys:/i.test(a.ref) && Object.prototype.hasOwnProperty.call(systemFonts,fontName))return referenced(1,[systemFonts[fontName]]);
            if ((!item || !item.value) && a.ref !== 'style:NormalTextFont') throw new Error('Не удалось разрешить шрифт ' + a.ref + ' для экспорта.');
            if ((seen || []).indexOf(a.ref) >= 0) throw new Error('Цикл шрифтов: ' + a.ref);
            var inherited = {};
            if (item && item.value) Array.from(item.value.attributes).forEach(function (p) { if (p.name !== 'xsi:type') inherited[p.name] = p.value; });
            else inherited = {faceName:'Arial',height:'8',kind:'Absolute',scale:'100'};
            Object.keys(a).forEach(function(k){if(k!=='ref'&&k!=='kind')inherited[k]=a[k];});
            return fontFrom(inherited, (seen || []).concat(a.ref), absolute);
        }
        var allowed = ['faceName','height','bold','italic','underline','strikeout','kind','scale'];
        Object.keys(a).forEach(function (k) { if (allowed.indexOf(k)<0) throw new Error('Экспорт MXL: свойство шрифта ' + k); });
        if (a.kind && a.kind !== 'Absolute') throw new Error('Экспорт MXL: вид шрифта ' + a.kind);
        return [7,0,575,Math.round(Number(a.height || 8)*10),0,0,0,a.bold==='true'?700:400,
            a.italic==='true'?1:0,a.underline==='true'?1:0,a.strikeout==='true'?1:0,0,0,0,0,0,a.faceName != null ? a.faceName : 'Arial',1,Number(a.scale || 100)];
    }
    children(doc,'font').forEach(function (f) {
        var a=attrs(f), value=fontFrom(a), index=fonts.length;
        fonts.push(value);
        if(options.clipboard && value[1]===2 && value[3].length===2)fontReplacements.push(index,fontFrom(a,[],true));
    });
    function valueType(n) {
        only(n,['Type','TypeId','StringQualifiers','NumberQualifiers','DateQualifiers']);
        var ts=n.kids.filter(function(k){return k.name==='Type'||k.name==='TypeId';});
        return ['Pattern'].concat(ts.map(function(type) {
            var t=type.text.split(':').pop(), q;
            if(type.name==='TypeId'){if(!/^[0-9a-f-]{36}$/i.test(t))throw new Error('Некорректный TypeId');return ['#',atom(t)];}
            if(t==='string') { q=child(n,'StringQualifiers'); return num(q,'Length') ? ['S',num(q,'Length'),text(q,'AllowedLength')==='Fixed'?0:1] : ['S']; }
            if(t==='decimal') { q=child(n,'NumberQualifiers'); return q ? ['N',num(q,'Digits'),num(q,'FractionDigits'),text(q,'AllowedSign')==='Nonnegative'?1:0] : ['N']; }
            if(t==='boolean') return ['B'];
            if(t==='dateTime') { q=text(child(n,'DateQualifiers'),'DateFractions');return q && q!=='DateTime'?['D',choice(q,{Date:'D',Time:'T'},'DateFractions')]:['D']; }
            if(t==='Null')return ['L'];
            if(t==='Type')return ['T'];
            /* a value list of the platform: its own type id (Sbis: ПротоколПроверкиИниФайлов) */
            if(type.text==='v8:ValueListType')return ['#',atom('4772b3b4-f4a3-49c0-a1a5-8cb5961511a3')];
            if(refTypes[t])return ['#',atom(refTypes[t])];
            throw new Error('Экспорт MXL: не разрешён тип значения ' + t + '.');
        }));
    }
    var bits = {font:0,leftBorder:1,topBorder:2,rightBorder:3,bottomBorder:4,borderColor:5,height:6,width:7,
        horizontalAlignment:8,verticalAlignment:9,textColor:10,backColor:11,pattern:12,patternColor:13,textPlacement:14,
        fillType:15,protection:16,hidden:17,textOrientation:18,detailsUse:19,bySelectedColumns:20,markNegatives:21,containsValue:22,valueType:23,format:24,controlType:25,hyperLink:26,
        quickDrag:27,autoMarkIncomplete:28,markIncomplete:29,indent:30,autoIndent:31,editFormat:32,columnSizeChange:33,mask:34,picIndex:35,picHorizontalAlignment:36,picVerticalAlignment:37,
        pictureSizeMode:38,textPosition:39,autoWidthCalculation:40,widthWeightFactor:41,leftMargin:42,topMargin:43,rightMargin:44,bottomMargin:45,highlightMode:46,showEditMode:47,drawingBorder:1,print:4};
    function format(f) {
        var values = {}, flags = 0;
        f.kids.forEach(function (k) {
            var name = k.name, value = k.text, bit = bits[name];
            if(name==='border') { for(var b=1;b<=4;b++) values[b]=Number(value); return; }
            if(/^drawingHave(Left|Top|Right|Bottom)Border$/.test(name)){var side=['Left','Top','Right','Bottom'].findIndex(function(s){return name.indexOf(s)>=0;});values[3]=(values[3]||0)+(value==='true'?Math.pow(2,side):0);return;}
            if(bit==null) throw new Error('Экспорт MXL: свойство оформления ' + name + ' не поддерживается.');
            if(/Color$/.test(name)) value=tableIndex(colors,color(colorRef(k,value,doc)));
            else if(name==='horizontalAlignment'||name==='picHorizontalAlignment') value=choice(value,{Left:0,Right:2,Center:6,Justify:4,Auto:5},name);
            else if(name==='verticalAlignment'||name==='picVerticalAlignment') value=choice(value,{Top:0,Bottom:8,Center:24},name);
            else if(name==='textPlacement') value=choice(value,{Auto:0,Cut:1,Block:2,Wrap:3},name);
            else if(name==='fillType') {
                // Older worksheets can store the raw 255 marker instead of a named fill type.
                value=choice(value,{Text:0,Parameter:1,Template:2,'255':255},name);
            }
            else if(name==='protection'||name==='print') value=value==='true'?0:1;
            else if(['hidden','containsValue','hyperLink','bySelectedColumns','markNegatives','quickDrag','autoMarkIncomplete','markIncomplete','autoWidthCalculation'].indexOf(name)>=0) value=value==='true'?1:0;
            else if(name==='autoIndent') value=value==='true'?1:value==='false'?0:Number(value);
            else if(name==='detailsUse') value=choice(value,{Cell:0,Row:1,WithoutProcessing:2},name);
            else if(name==='columnSizeChange') value=choice(value,{Normal:0,Change:0,QuickChange:1},name);
            else if(name==='pictureSizeMode') value=pictureSize(value);
            else if(name==='textPosition') value=choice(value,{Left:0,Right:1,Top:2,Bottom:3,OnTop:4,Auto:5},name);
            // 8.5.1: the codes as ibcmd 8.5.4 writes them for each name
            else if(name==='showEditMode') value=choice(value,{Auto:0,AsInputField:1,Regular:2},name);
            else if(name==='highlightMode') value=choice(value,{Auto:0,Cell:1,Row:2,DontHighlight:3},name);
            else if(name==='pattern') value=/^Pattern\d+$/.test(value)?Number(value.slice(7)):value==='Solid'?0:value==='WithoutPattern'?-1:Number(value);
            else if(name==='textOrientation') value=Number(value);
            else if(name==='valueType') value=tableIndex(types,valueType(k));
            else if(name==='controlType') { if(!/^[0-9a-f-]{36}$/i.test(value)) throw new Error('Некорректный controlType'); value=tableIndex(controls,atom(value)); }
            else if(name==='format'||name==='editFormat') value=tableIndex(numberFormats,localized(k));
            else if(name==='mask') value=tableIndex(masks,localized(k));
            else value=Number(value);
            if(!isFinite(value)) throw new Error('Некорректное значение ' + name);
            values[bit]=value;
        });
        var out=[0]; Object.keys(values).map(Number).sort(function(a,b){return a-b;}).forEach(function(b){flags+=Math.pow(2,b);out.push(values[b]);});out[0]=flags;return out;
    }
    children(doc,'format').forEach(function (f) { formats.push(format(f)); });
    function value(v) {
        var vt=(attrs(v)['xsi:type']||'').split(':').pop();
        if(vt==='string')return ['S',v.text];
        if(vt==='decimal')return ['N',atom(v.text)];
        if(vt==='boolean')return ['B',v.text==='true'?1:0];
        if(vt==='dateTime')return ['D',atom(v.text.replace(/[-:T]/g,'').replace(/\.\d+$/,''))];
        if(vt==='Undefined'||attrs(v)['xsi:nil']==='true')return ['U'];
        if(vt==='Null')return ['L'];
        if(vt==='Structure')return ['#',atom('4238019d-7e49-4fc9-91db-b6b951d5cf8e'),[children(v,'Property').length].concat(children(v,'Property').map(function(p){return [['S',attrs(p).name],value(child(p,'Value'))];}))];
        if(vt==='Array')return ['#',atom('51e7a0d2-530b-11d4-b98a-008048da3034'),[children(v,'Value').length].concat(children(v,'Value').map(value))];
        if (vt === 'Map') {
            only(v, ['pair']);
            var pairs = children(v, 'pair').map(function (pair) {
                only(pair, ['Key', 'Value']);
                return [value(child(pair, 'Key')), value(child(pair, 'Value'))];
            });
            var stack = pairs.length > 16 && root.V8TemplateXml
                ? root.V8TemplateXml.spreadsheetMapStack(pairs.map(function (pair) { return pair[0]; }))
                    .map(function (index) { return pairs[index]; })
                : pairs.reverse();
            return ['#', atom('3d48feae-a9c6-4c5a-a099-9eb6477630c6'), [stack.length].concat(stack)];
        }
        if (vt === 'ValueListType') {
            only(v, ['valueType', 'lastId', 'item']);
            var itemType = atom('1e512aab-1b41-4ef6-9375-f0137be9dd91'), items = children(v, 'item');
            var pattern = child(v, 'valueType');
            var entries = items.map(function (item) {
                only(item, ['value', 'presentation', 'id']);
                var picture = [4, 0, [0], '', -1, -1, 0, 0, ''];
                return [itemType, [text(item, 'presentation'), 0, value(child(item, 'value')), picture, num(item, 'id'), 0, '']];
            });
            return ['#', atom('4772b3b4-f4a3-49c0-a1a5-8cb5961511a3'),
                [6, itemType, 0, 0, [entries.length].concat(entries), pattern ? valueType(pattern) : ['Pattern'], 0, num(v, 'lastId')]];
        }
        throw new Error('Экспорт MXL: значение типа '+vt);
    }
    function cell(n) {
        only(n,['f','tl','tfl','parameter','detailParameter','pictureParameter','v','d','r','control','note']);
        var tl=child(n,'tl')||child(n,'tfl'), parameter=child(n,'parameter'), dp=child(n,'detailParameter'), pp=child(n,'pictureParameter'), v=child(n,'v'), d=child(n,'d'), r=child(n,'r'), note=child(n,'note'), control=child(n,'control'), mask=(tl||parameter?16:0)+(dp?8:0)+(v?2:0)+(control?1:0)+(d||r?4:0)+(note?32:0)+(pp?64:0), a=[mask,num(n,'f')];
        if(control){var b64=control.text.replace(/\s/g,'');if(!/^[A-Za-z0-9+/]*={0,2}$/.test(b64)||b64.length%4)throw new Error('Некорректные данные контрола');a.push(1,[atom('#base64:'+b64)]);}
        if(v)a.push(value(v));
        if(d)a.push(value(d));
        if(r)a.push(['#',atom('3031edd8-c3df-47b2-98ca-47f628d4ec18'),[Number(r.text)]]);
        if(dp) a.push(dp.text);
        if(pp)a.push(pp.text);
        if(tl||parameter)a.push(parameter?[1,1,['',parameter.text]]:localized(tl));
        if(note)a.push(localized(child(note,'text')),1,drawing(note));
        if(tl||parameter) { a.push(tl && tl.name==='tfl'?1:0);if(tl && tl.name==='tfl')a.push([1,localized(tl),1]); }
        return a;
    }
    var sources = doc.kids.filter(function (node) {
        return node.name === 'drawingDataSource' || node.name === 'drawingsDataSource';
    }).map(function (node) { return [num(node, 'drawingID'), area(child(node, 'area'))]; });
    var restoredSources = new Map();
    function restoreChartIds(id, object, type) {
        var layout = chartIds && chartIds.get(String(id));
        if (!layout) return;
        var TX = root.V8TemplateXml;
        var linked = sources.some(function (source) { return source[0] === id; });
        var materialized = layout[4];
        var keepsSource = !materialized;
        var mode = child(object, 'isDataSourceMode');
        if (!TX || !TX.validSpreadsheetChartIds(layout) || type !== 'Chart' || linked !== keepsSource ||
            !mode || mode.text !== String(keepsSource)) {
            throw new Error('Снимок номеров диаграммы ' + id + ' не соответствует макету.');
        }
        function restoreAxis(counterTag, itemTag, first, ids) {
            var counter = child(object, counterTag), data = children(object, itemTag);
            if (!counter || +counter.text !== first + ids.length || data.length !== ids.length) {
                throw new Error('Снимок номеров диаграммы ' + id + ' не соответствует макету.');
            }
            data.forEach(function (item, i) {
                var prop = child(item, 'id');
                if (!prop || +prop.text !== first + i + 1) {
                    throw new Error('Снимок номеров диаграммы ' + id + ' не соответствует макету.');
                }
                prop.text = String(ids[i]);
            });
            counter.text = String(first);
        }
        restoreAxis('seriesCurId', 'realSeriesData', layout[0], layout[2]);
        restoreAxis('pointsCurId', 'realPointData', layout[1], layout[3]);
        if (materialized) {
            // Older XML stores the range's values in place of its link. The snapshot restores the link.
            var description = child(object, 'dataSourceDescription');
            var values = child(object, 'realDataItems');
            if (!description || description.text || children(values, 'item').length !== layout[2].length * layout[3].length) {
                throw new Error('Снимок источника диаграммы ' + id + ' не соответствует макету.');
            }
            var [position, firstColumn, firstRow, lastColumn, lastRow, columnsId] = materialized;
            if (restoredSources.has(position)) throw new Error('Снимок порядка источников диаграмм не соответствует макету.');
            restoredSources.set(position, [id, [3, firstColumn, firstRow, lastColumn, lastRow, atom(columnsId)]]);
            description.text = 'R' + (firstRow + 1) + 'C' + (firstColumn + 1) + ':R' + (lastRow + 1) + 'C' + (lastColumn + 1);
            mode.text = 'true';
            object.kids = object.kids.filter(function (node) {
                return node !== values && node.name !== 'isRandomizedNewValues';
            });
        }
        chartIds.delete(String(id));
    }
    function drawing(n) {
        only(n,['drawingType','id','formatIndex','parameter','text','tfl','value','detailValue','detailParameter','beginRow','beginRowOffset','endRow','endRowOffset','beginColumn','beginColumnOffset','endColumn','endColumnOffset','autoSize','pictureSize','zOrder','pictureIndex','nestedDrawing','object']);
        var drawingType=text(n,'drawingType','Text');
        var type=choice(drawingType,{Line:1,Rectangle:2,Text:3,Object:4,Picture:5,Comment:6,Ellipse:7,Group:8,Chart:10,GanttChart:10,Dendrogram:10},'drawingType');
        if(child(n,'object')&&type!==10)throw new Error('Экспорт MXL: содержимое объекта рисунка не поддерживается.');
        // The native XML describes the frame of an OLE object. Its payload is in the version snapshot.
        var embedded, embeddedId, TX = root.V8TemplateXml;
        if (type === 4) {
            embeddedId = num(n, 'id');
            var stored = options.embeddedObjects && options.embeddedObjects[embeddedId];
            if (!stored && options.readEmbeddedObject) stored = options.readEmbeddedObject(embeddedId);
            embedded = stored && TX && TX.embeddedObjectRecord(stored);
            if (stored && !embedded) throw new Error('Экспорт MXL: некорректный встроенный объект ' + embeddedId);
            if (!embedded) {
                type = 5;
                if (options.note) options.note('рисунок-объект ' + embeddedId + ' без содержимого записан пустой картинкой');
            }
        }
        var c={kids:[],name:'c'};
        ['parameter','detailParameter'].forEach(function(k){if(child(n,k))c.kids.push(child(n,k));});
        var t=child(n,'text')||child(n,'tfl');if(t)c.kids.push(Object.assign({},t,{name:t.name==='tfl'?'tfl':'tl'}));
        var v=child(n,'value');if(v)c.kids.push(Object.assign({},v,{name:'v'}));
        /* the drawing's detail value, as a cell's d (an empty one written xsi:nil: конфигурация Б ЗаказНаПроизводство) */
        var dv=child(n,'detailValue');if(dv)c.kids.push(Object.assign({},dv,{name:'d'}));
        put(c,'f',num(n,'formatIndex'));
        var a=[cell(c),type,num(n,'beginColumn'),num(n,'beginRow'),num(n,'beginColumnOffset'),num(n,'beginRowOffset'),num(n,'endColumn'),num(n,'endRow'),num(n,'endColumnOffset'),num(n,'endRowOffset'),num(n,'id')];
        if (type === 4) a.push(atom(TX.EMBEDDED_OBJECT_CLASS), { atom: embedded });
        if(type===5)a.push(num(n,'pictureIndex'),pictureSize(text(n,'pictureSize','Stretch')));
        if(type===8){var ds=children(n,'nestedDrawing');a.push(ds.length);ds.forEach(function(d){a.push(drawing(d));});}
        if(type===10){
            if(!root.TemplateChartExport)throw new Error('Не загружен экспорт диаграмм.');
            /* a chart that keeps its settings (titleIsInit…): an external file's too, as ibcmd dumps it (KonturFocus) */
            var preservedChart=function(o){return !!(o&&o.kids&&o.kids.some(function(c){return String(c.name).replace(/^.*:/,'')==='titleIsInit';}));};
            var absolute=options.clipboard || !options.styleId;
            var object=child(n,'object'), objectType=object&&(attrs(object)['xsi:type']||'').split(':').pop();
            if((drawingType==='GanttChart'||drawingType==='Dendrogram')&&objectType!==drawingType)throw new Error('Экспорт MXL: неверный тип объекта диаграммы.');
            restoreChartIds(a[10], object, drawingType);
            var chartId={GanttChart:'e5fdc112-5c84-4a16-9728-72b85692b6e2',Dendrogram:'984981b1-622d-4ebc-94f7-885f0cdfb59a'};
            a.push(atom(Object.hasOwn(chartId,objectType)?chartId[objectType]:'a8b97779-1a4b-4059-b09c-807f86d2a461'),
                root.TemplateChartExport.create(object,{atom:atom,localized:localized,value:value,color:function(v,n){return color(n?colorRef(n,v,doc):v,[],absolute);},font:function(v){return fontFrom(v,[],absolute);}},options.configuration||preservedChart(object),options.chartCompatibility??options.compatibility,options.v854));
        }
        a.push((type===3||type===6)&&text(n,'autoSize')==='true'?1:0);return a;
    }
    var lang=child(doc,'languageSettings'), infos=children(lang,'languageInfo'), langRec=[text(lang,'currentLanguage','#'),text(lang,'defaultLanguage',''),1,infos.length];
    infos.forEach(function(l){langRec.push(text(l,'id'),text(l,'code'),text(l,'description'));});langRec.push(text(lang,'defaultLanguage')?1:0);
    // Imported language lists keep their IDs and names with the two internal flags cleared.
    if (options.importSpreadsheetXml && langRec[1] && infos.some(function (l) { return text(l, 'id') === langRec[1]; })) {
        langRec[2] = langRec[langRec.length - 1] = 0;
    }
    if (!lang && (options.embedded || options.dumpDefaultFormat)) langRec = ['#', '', 0, 1, '#', 'Язык по умолчанию', 'Язык по умолчанию', 0];
    var lines=children(doc,'line'), lineRec=[lines.length];
    lines.forEach(function(l){
        var a=attrs(l),style=child(l,'style'),drawingLine=style&&/DrawingLineType$/.test(attrs(style)['xsi:type']||'');
        var styles=drawingLine ? {None:0,Solid:1,Dash:2,Dashed:2,Dotted:3,DashDotted:4,DashDotDot:5,DashDottedDotted:5,Double:6}
            : {None:0,Solid:1,Dotted:2,Double:3,Dash:4,DashDot:5,DashDotDot:6,ThinDashed:4,ThickDashed:5,LargeDashed:6};
        lineRec.push(1,[4,0,[0],style ? choice(text(l,'style'),styles,'line') : 0,Number(a.width||1),0,
            atom(!style ? ZERO : drawingLine ? 'b7438842-27cc-42a3-846f-2250cd9c1bc3' : LINE),a.gap==='true'?1:0],0);
    });
    /* a dump without defaultFormatIndex had the empty format {0} (the export writes an index for any other one: СчетФактура_Внешняя0104) */
    var def = num(doc,'defaultFormatIndex'), defaultFmt=def?formats[def-1]:options.configuration||options.dumpDefaultFormat?[0]:[128,72];
    if(!defaultFmt) throw new Error('Некорректный defaultFormatIndex.');
    function picture(n){
        var a=attrs(n),b64=n.text.replace(/\s/g,''),ref=a.ref;
        var native=null;
        if(ref){
            var name=ref.split(':').pop();
            native=!options.clipboard && options.pictureReference && options.pictureReference(name);
            if (!native) {
                b64 = (options.pictures || {})[name] || (root.PlatformPictures || {})[name];
                if (!b64) {
                    var library = root.FP_PLATFORM_85 && root.FP_PLATFORM_85.library854;
                    for (var key in library) {
                        if (key === name || library[key].ru === name) {
                            b64 = library[key].bytes;
                            break;
                        }
                    }
                }
                if (!b64) throw new Error('Экспорт MXL: не разрешена картинка '+ref+' (нет в выгрузке и среди картинок платформы: tools/platform-pictures-gen.mjs).');
            }
        }
        /* transparent unless t="false": Designer dumps <picture/> of a transparent one (БР_СчетДоговор, 8.3.27) */
        var transparent = a.t !== 'false';
        var p=[4,native?1:a.url?2:b64?3:0,native?native.map(atom):[0],a.url||'',a.tx==null?-1:Number(a.tx),a.ty==null?-1:Number(a.ty),transparent?1:0];
        /* a full last line ends with the break the record stores before "}" when the XML has one (the reader's tail) */
        if(b64&&!native)p.push([[atom('#base64:'+b64+(!ref&&b64.length%64===0&&/[\r\n]\s*$/.test(n.text)?'\r\n':''))]]);
        p.push(0,'');return p;
    }
    var out=[8,1,12,langRec,defaultFmt,lineRec];
    var bg=child(doc,'backPicture');if(bg)out.push(1,picture(bg));else out.push(0);
    ['leftHeader','leftFooter','centerHeader','centerFooter','rightHeader','rightFooter'].forEach(function(k){out.push(child(doc,k)?cell(child(doc,k)):[0,0]);});
    out.push(!options.clipboard && text(doc,'templateMode')==='true'?1:0,choice(text(doc,'stepDirection','ByColumns'),{ByRows:1,ByColumns:2,WithoutMove:3},'stepDirection'));
    var rows=[], rowGroups=[], sets=children(doc,'columns'), extra=sets.filter(function(s){return !!text(s,'id');});
    var assignmentOnlyRows=new Set(options.assignmentOnlyRows), missingRowRanges=options.missingRowRanges||[];
    function missingRowEnd(index){
        var low=0, high=missingRowRanges.length-1;
        while(low<=high){
            var middle=Math.floor((low+high)/2), range=missingRowRanges[middle];
            if(index<range[0])high=middle-1;
            else if(index>range[1])low=middle+1;
            else return range[1];
        }
        return -1;
    }
    function addRows(ri){
        only(ri,['index','indexTo','row']);var row=child(ri,'row');only(row,['columnsID','formatIndex','empty','c']);
        var cells=[], col=0;children(row,'c').forEach(function(c){only(c,['i','c']);col=num(c,'i',col);cells.push(col,cell(child(c,'c')));col++;});
        var first=num(ri,'index'),end=num(ri,'indexTo',first),format=num(row,'formatIndex'),id=text(row,'columnsID');
        if(!Number.isSafeInteger(first)||!Number.isSafeInteger(end))throw new Error('Некорректный диапазон строк.');
        var set=id?extra.findIndex(function(s){return text(s,'id')===id;}):-1;
        if(id&&set<0)throw new Error('Не найдены колонки '+id);
        // A plain default run can stand for gaps in the native row table.
        // Store its last row to preserve the range on export.
        var empty=text(row,'empty')==='true'&&!format&&!cells.length;
        if(rowRanges&&!missingRowRanges.length&&set<0&&empty&&rows.length+end-first+1>1000000)first=end;
        for(var r=first;r<=end;r++){
            var gapEnd=empty?missingRowEnd(r):-1;
            if(gapEnd>=0&&set<0){r=Math.min(gapEnd,end);continue;}
            if(rows.length>=1000000||rowGroups.length>=2000000) throw new Error('Слишком много строк для экспорта.');
            if(gapEnd<0&&(!empty||set<0||!assignmentOnlyRows.has(r))){
                var record=[r,format,cells.length/2].concat(cells);
                rows.push(rowRanges ? [r,record.map(write).join(',')] : record);
            }
            if(set>=0)rowGroups.push(r,set);
        }
    }
    if (rowRanges) {
        // Parse one row item at a time and release its XML tree after serialization.
        var rowOptions={strict:true,rootName:'rowsItem'};
        rowRanges.forEach(function(range){addRows(swapFormatRefs(root.TemplateMarkup.parse(xml.slice(range[0],range[1]),rowOptions),formatPair));});
    } else children(doc,'rowsItem').forEach(addRows);
    rows.sort(function(a,b){return a[0]-b[0];});out.push(rows.length);
    var rowsAt=out.length;
    if (!rowRanges) rows.forEach(function(r){out.push.apply(out,r);});
    function columns(s){var cs=children(s,'columnsItem'),a=[num(s,'size',!s&&options.importSpreadsheetXml?0:1),num(s,'formatIndex'),atom(text(s,'id',ZERO)||ZERO),cs.length];only(s,['id','size','formatIndex','columnsItem']);cs.forEach(function(c){a.push(num(c,'index'),num(child(c,'column'),'formatIndex'));});return a;}
    out.push(columns(sets.find(function(s){return !text(s,'id');})),num(doc,'height'),extra.length);
    extra.forEach(function(s){out.push(columns(s));});out.push(rowGroups.length/2);rowGroups.forEach(function(v){out.push(v);});
    var drawings=children(doc,'drawing').sort(function(a,b){return num(a,'zOrder')-num(b,'zOrder');});
    out.push(drawings.reduce(function(id,d){return Math.max(id,num(d,'id'));},0),drawings.length);
    drawings.forEach(function(d){out.push(drawing(d));});
    function groups(tag) {
        var gs=children(doc,tag),flat=[],nested=gs.some(function(g){return !!child(g,tag);});
        function visit(g,level){
            only(g,['b','e','t','o','g','columnsID',tag]);
            flat.push([g,level]);children(g,tag).forEach(function(k){visit(k,level+1);});
        }
        gs.forEach(function(g){visit(g,0);});
        var records=flat.map(function(entry){
            var g=entry[0],first=num(g,'b'),id=text(g,'columnsID'),t=child(g,'t');
            var set=tag==='vg'||!id?-1:extra.findIndex(function(s){return text(s,'id')===id;});
            return [[first,num(g,'e',first),entry[1],t?localized(t):[1,0],text(g,'o','true')==='true'?0:1,
                choice(text(g,'g','Auto'),{Auto:0,Begin:1,End:2},'groupHeader')],set];
        });
        // The flat export lists groups in preorder. Equal ranges can be siblings.
        function inferLevels(strict) {
            var stack=[];
            return records.map(function(pair){
                var rec=pair[0];
                while(stack.length){
                    var parent=stack[stack.length-1], bounds=parent[0];
                    if(parent[1]===pair[1]&&bounds[0]<=rec[0]&&bounds[1]>=rec[1]&&
                        (!strict||bounds[0]!==rec[0]||bounds[1]!==rec[1]))break;
                    stack.pop();
                }
                var level=stack.length;
                stack.push(pair);
                return level;
            });
        }
        function depth(levels) {
            return levels.reduce(function(max,level){return Math.max(max,level+1);},0);
        }
        if(!nested){
            var levels=inferLevels(false),declared=tag==='vg'?num(doc,'vgLevels'):0;
            if(options.compatibility>0&&options.compatibility<80300&&declared&&depth(levels)>declared){
                var siblings=inferLevels(true);
                if(depth(siblings)===declared)levels=siblings;
            }
            var storedLevels = tag === 'vg' && options.verticalGroupLevels;
            if (storedLevels) {
                if (storedLevels.length !== records.length || depth(storedLevels) !== declared) {
                    throw new Error('Уровни вертикальных групп не соответствуют макету.');
                }
                levels = storedLevels;
            }
            records.forEach(function(pair,i){pair[0][2]=levels[i];});
        }
        out.push(records.length);
        records.forEach(function(pair){out.push(pair[0],pair[1]);});
    }
    groups('vg');groups('hg');
    ['verticalPageBreak','horizontalPageBreak'].forEach(function(tag){
        var breaks=children(doc,tag);
        out.push(breaks.length);
        breaks.forEach(function(b){
            only(b,['position']);
            var position=text(b,'position');
            if(!/^-?\d+$/.test(position)||!Number.isSafeInteger(Number(position)))throw new Error('Экспорт MXL: позиция '+tag);
            out.push(Number(position));
        });
    });
    function merge(m, flag) {
        only(m, ['r', 'c', 'h', 'w', 'columnsID']);
        var r = num(m, 'r'), c = num(m, 'c');
        return [c, r, c + num(m, 'w'), r + num(m, 'h'), flag];
    }
    function merges(tag,flag){return children(doc,tag).map(function(m){return merge(m,flag);});}
    var allMerges=children(doc,'merge'),ms=merges('merge',0).filter(function(m){return m[0]>=0&&m[1]>=0;}).concat(merges('horizontalUnmerge',1),merges('verticalUnmerge',2));
    var rowMerges=merges('merge',0).filter(function(m){return m[0]<0;}),columnMerges=[];
    allMerges.forEach(function(m){if(num(m,'r')<0)columnMerges.push(merge(m,0).concat(atom(text(m,'columnsID',ZERO)||ZERO)));});
    out.push([ms.length].concat(ms),[rowMerges.length].concat(rowMerges),[columnMerges.length].concat(columnMerges));
    function area(a){return [choice(text(a,'type','Table'),{Table:0,Rows:1,Columns:2,Rectangle:3},'area'),num(a,'beginColumn',-1),num(a,'beginRow',-1),num(a,'endColumn',-1),num(a,'endRow',-1),atom(text(a,'columnsID',ZERO)||ZERO)];}
    var named=children(doc,'namedItem'), names=[named.length];
    named.forEach(function (n) {
        only(n, ['name', 'area', 'drawingID', 'embeddedTableID']);
        var a = child(n, 'area'), embeddedId = child(n, 'embeddedTableID');
        if (embeddedId && !a) throw new Error('Экспорт MXL: у встроенной таблицы отсутствует область.');
        var record = a ? [1, area(a), 0] : [2, num(n, 'drawingID'), 0];
        if (embeddedId) record = [1, area(a), 1, num(n, 'embeddedTableID')];
        names.push(text(n, 'name'), record);
    });
    // Native document property defaults: six numeric entries (6..11).
    var properties=[0,6];for(var property=6;property<=11;property++)properties.push(property,['N',1000]);
    var ps=child(doc,'printSettings');
    if(ps){
        var props={paper:0,pageSize:0,pageOrientation:1,scale:2,collate:3,copies:4,perPage:5,topMargin:6,leftMargin:7,bottomMargin:8,rightMargin:9,headerSize:10,footerSize:11,fitToPage:12,blackAndWhite:13,printerName:14,paperSource:15,pageWidth:16,pageHeight:17,printAccuracy:18,duplexType:19,pagePlacementAlternation:20,firstPageNumber:21};
        var enums={pageOrientation:{Portrait:1,Landscape:2},printAccuracy:{Auto:0,Accurate:1},duplexType:{None:1,FlipPagesLeft:2,FlipPagesUp:3,UsePrinterSettings:4},pagePlacementAlternation:{Auto:0,DontUse:1,MirrorOnLeft:2,MirrorOnTop:3}};
        properties=[0,ps.kids.length];
        ps.kids.forEach(function(k){if(props[k.name]==null)throw new Error('Экспорт MXL: свойство печати '+k.name);var v=k.text,t=k.name==='pageSize'||k.name==='printerName'?'S':'N';if(enums[k.name])v=choice(v,enums[k.name],k.name);else if(v==='true'||v==='false')v=v==='true'?1:0;else if(t==='N')v=Number(v);properties.push(props[k.name],[t,v]);});
        // An explicit block of default margins keeps the native first-page
        // entry. With only the six margins the platform omits the whole block.
        if (ps.kids.length === 6 && ['topMargin', 'leftMargin', 'bottomMargin', 'rightMargin', 'headerSize', 'footerSize']
            .every(function (key) { return Number(text(ps, key)) === 1000; })) {
            properties[1]++;
            properties.push(21, ['N', 1]);
        }
    }
    out.push(names,text(doc,'printSettingsName'),[properties],area(child(doc,'printArea')));
    var rr=child(doc,'repeatRows'),rc=child(doc,'repeatColumns');out.push(num(rr,'beginRow'),num(rr,'endRow'),num(rc,'beginColumn'),num(rc,'endColumn'),text(rc,'columnsID')?1:0);if(text(rc,'columnsID'))out.push(atom(text(rc,'columnsID')));
    if (restoredSources.size) {
        var orderedSources = new Array(sources.length + restoredSources.size), nextSource = 0;
        restoredSources.forEach(function (source, position) {
            if (position >= orderedSources.length) throw new Error('Снимок порядка источников диаграмм не соответствует макету.');
            orderedSources[position] = source;
        });
        for (var si = 0; si < orderedSources.length; si++) {
            if (!orderedSources[si]) orderedSources[si] = sources[nextSource++];
        }
        sources = orderedSources;
    }
    out.push(sources.length);
    sources.forEach(function (source) { out.push(source[0], source[1]); });
    ['groupsBackColor','groupsColor','headersBackColor','headersColor'].forEach(function(k,i){out.push(child(doc,k)?tableIndex(colors,color(colorRef(child(doc,k),text(doc,k),doc))):i%2);});
    out.push(formats.length);out.push.apply(out,formats);out.push(fonts.length);out.push.apply(out,fonts);
    out.push(numberFormats.length);out.push.apply(out,numberFormats);out.push(types.length);out.push.apply(out,types);out.push(controls.length);out.push.apply(out,controls);out.push(colors.length);out.push.apply(out,colors);
    var pictures=children(doc,'picture'),pictureTable=[];
    pictures.forEach(function(p){pictureTable[num(p,'index')]=picture(child(p,'picture'));});
    out.push(pictureTable.length);for(var pi=0;pi<pictureTable.length;pi++)out.push(pictureTable[pi]||[4,0,[0],'',-1,-1,0,0,'']);
    var view=child(doc,'viewSettings'),viewRec=[3,num(view,'currentColumn'),num(view,'currentRow'),num(view,'scale',100)];
    ['showGrid','showHeaders','showNames','showGroups','showGroupsText','showPageBreaks','blackAndWhite'].forEach(function(k,i){viewRec.push(text(view,k,i===0||i===1||i===3||i===4?'true':'false')==='true'?1:0);});
    ['fixedColumn','fixedRow','fixationPointColumn','fixationPointRow','topFixationPointColumn','topFixationPointRow','screenBeginPointColumn','screenBeginPointRow'].forEach(function(k){viewRec.push(num(view,k));});
    viewRec.push(text(view,'showNamedRowsAndColumns')==='true'?1:0,text(view,'showNamedRowsAndColumnsText')==='true'?1:0,text(view,'currentLanguage'),text(view,'showComments')==='true'?1:0);
    var selections=children(view,'selection'),selectedDrawings=children(view,'selectedDrawing');viewRec.push(selections.length);selections.forEach(function(a){viewRec.push(area(a));});viewRec.push(selectedDrawings.length);selectedDrawings.forEach(function(d){viewRec.push(Number(d.text));});
    var viewFlags = options.spreadsheetViewFlags?.sheet;
    if (viewFlags !== undefined && (!Array.isArray(viewFlags) || viewFlags.length !== 3 ||
        !Array.from(viewFlags).every(function (flag) { return flag === 0 || flag === 1; }))) {
        throw new Error('Некорректные флаги вида макета.');
    }
    var inferredFlags = ['screenBegin', 'fixation', 'topFixation'].map(function (point) {
        return Number(num(view, point + 'PointColumn') > 0 || num(view, point + 'PointRow') > 0);
    });
    viewRec.push.apply(viewRec, viewFlags || inferredFlags);
    viewRec.push(num(view, 'fixedColumnRow'));
    var saved=text(doc,'saveViewSettings')==='true';out.push(saved?1:0);if(saved)out.push(text(doc,'readOnly')==='true'?1:0,viewRec);
    out.push.apply(out, writeEmbeddedTables(doc, options));
    out.push('');if(!saved)out.push(text(doc,'readOnly')==='true'?1:0,viewRec);
    out.push([0],masks.length);out.push.apply(out,masks);out.push(text(doc,'fixedBackground')==='true'?1:0,base?1:0);
    if (base) out.push({ atom: base.body.replace(/^\uFEFF/, '') });
    out.push(base ? base.method : 1,0,choice(text(doc,'textDirection','LeftToRight'),{LeftToRight:0,RightToLeft:1},'textDirection'),0);
    var body='\uFEFF' + (rowRanges && rows.length
        ? '{'+out.slice(0,rowsAt).map(write).join(',')+','+rows.map(function(r){return r[1];}).join(',')+','+out.slice(rowsAt).map(write).join(',')+'}'
        : write(out));
    if(options.clipboard){
        var keys=Object.keys(usedStyles), metadata=[0], replacements=[-1].concat(fontReplacements,[-1]);
        if(keys.length){
            var entries=[keys.length];
            keys.forEach(function(name){var id=usedStyles[name].uuid;entries.push([atom(id),atom(id),1,[atom('58848766-36ea-4076-8800-e91eb49590d7'),name]]);});
            metadata=[1,[base64('\uFEFF'+write([4,entries,[0],[0],[0,0],[0]]))]];
        }
        colors.forEach(function(c,index){
            if(c[1]!==3 || c[2].length!==2)return;
            var id=c[2][1].atom, key=keys.find(function(k){return usedStyles[k].uuid===id;});
            if(key)replacements.push(index,color('style:'+key,[],true));
        });
        replacements.push(-1,-1);
        // A clipboard stream has three top-level values, unlike an MXL file:
        // document, metadata references, then concrete font/color replacements.
        body+=','+write(metadata)+','+write([[base64('\uFEFF'+replacements.map(write).join(','))]]);
    }
    return body;
}
function writeEmbeddedTables(doc, options) {
    var tables = children(doc, 'embeddedTable');
    if (!tables.length) return [0];
    var schema = root.V8TemplateXml && root.V8TemplateXml.PIVOT_TABLE, slots = [];
    var nestedOpts = Object.assign({}, options, { embedded: true, clipboard: false, selection: null, spreadsheetViewFlags: undefined });
    tables.forEach(function (item) {
        only(item, ['id', 'table']);
        var id = num(item, 'id'), table = child(item, 'table');
        if (!Number.isSafeInteger(id) || id < 0 || id >= 0xffffffff || slots[id]) {
            throw new Error('Экспорт MXL: некорректный идентификатор встроенной таблицы.');
        }
        if (!schema || !table || (attrs(table)['xsi:type'] || '').split(':').pop() !== 'PivotTable') {
            throw new Error('Экспорт MXL: неизвестный вид встроенной таблицы.');
        }
        only(table, schema.fields.map(function (field) { return field[0]; }).concat(
            ['standardAppearance', 'notStandardAppearance', 'horizontalAdditionalSize', 'verticalAdditionalSize', 'showLines']));
        var record = [5];
        schema.fields.forEach(function (field) {
            var name = field[0], type = field[1], value = text(table, name);
            if (Array.isArray(type)) {
                var code = type.indexOf(value || 'Separately');
                if (code < 0) throw new Error('Экспорт MXL: неизвестное значение ' + name + '.');
                record.push(code);
            } else if (type === 'boolean' || type === 'flag') {
                if (value && !/^(?:true|false|0|1)$/.test(value)) throw new Error('Экспорт MXL: неверное значение ' + name + '.');
                record.push(value === 'true' || value === '1' ? 1 : 0);
            } else record.push(num(table, name));
        });
        var appearance = child(table, 'notStandardAppearance');
        if (appearance) {
            if ((attrs(appearance)['xsi:type'] || '').split(':').pop() !== 'SpreadsheetDocument') {
                throw new Error('Экспорт MXL: неизвестный вид оформления сводной таблицы.');
            }
            var appearanceDoc = Object.assign({}, appearance, { attrs: doc.attrs.concat(appearance.attrs) });
            var body = writeSheet(appearanceDoc, nestedOpts, null, null, null);
            record.push(0, 1, atom(schema.appearanceId), [{ atom: body.replace(/^\uFEFF/, '') }]);
        } else {
            var style = schema.appearances.indexOf(text(table, 'standardAppearance', 'None'));
            if (style < 0) throw new Error('Экспорт MXL: неизвестное оформление сводной таблицы.');
            record.push(1, style);
        }
        var showLines = schema.showLines.indexOf(text(table, 'showLines', 'Auto'));
        if (showLines < 0) throw new Error('Экспорт MXL: неизвестный режим линий сводной таблицы.');
        record.push(num(table, 'horizontalAdditionalSize'), num(table, 'verticalAdditionalSize'), showLines);
        slots[id] = ['', '', atom(schema.id), [record]];
    });
    var out = [slots.length];
    for (var i = 0; i < slots.length; i++) {
        if (slots[i]) out.push(1, slots[i]);
        else out.push(0);
    }
    return out;
}

function dimensions(xml, selection) {
    if(selection && selection.mode!=='all') { var r=selection.rect||selection;return {columns:r.c1-r.c0+1,rows:r.r1-r.r0+1}; }
    var doc=root.TemplateMarkup.parse(xml), width=1, height=Math.max(1,num(doc,'height'));
    children(doc,'columns').forEach(function(s){width=Math.max(width,num(s,'size'));});
    children(doc,'rowsItem').forEach(function(r){height=Math.max(height,num(r,'indexTo',num(r,'index'))+1);});
    return {columns:width,rows:height};
}
root.TemplateExport={create:create,styles:styles,types:types,pictures:pictures,dimensions:dimensions,file:function(body){return 'MOXCEL\x00\x08\x00\x01\x00\x0c\x00'+body;},_test:{write:write}};
})(typeof window !== 'undefined' ? window : globalThis);
