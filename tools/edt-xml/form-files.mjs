// Form parts EDT keeps in files of their own next to Form.form:
//   ConditionalAppearance.dcssca            — the form conditional appearance;
//   Attributes/<Name>/ExtInfo/ListSettings.dcss — dynamic list settings.
// Both are the Configurator XML subtree re-rooted: the settings namespace becomes
// the default one, the indentation starts from the new root, CRLF line ends.

const HEAD = '<?xml version="1.0" encoding="UTF-8"?>';
const NS = {
  dcssca: 'xmlns="http://v8.1c.ru/8.1/data-composition-system/settings" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:dcscor="http://v8.1c.ru/8.1/data-composition-system/core" xmlns:style="http://v8.1c.ru/8.1/data/ui/style" xmlns:sys="http://v8.1c.ru/8.1/data/ui/fonts/system" xmlns:v8="http://v8.1c.ru/8.1/data/core" xmlns:v8ui="http://v8.1c.ru/8.1/data/ui" xmlns:web="http://v8.1c.ru/8.1/data/ui/colors/web" xmlns:ent="http://v8.1c.ru/8.1/data/enterprise" xmlns:win="http://v8.1c.ru/8.1/data/ui/colors/windows"',
  dcss: 'xmlns="http://v8.1c.ru/8.1/data-composition-system/settings" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:v8="http://v8.1c.ru/8.1/data/core" xmlns:v8ui="http://v8.1c.ru/8.1/data/ui" xmlns:style="http://v8.1c.ru/8.1/data/ui/style" xmlns:sys="http://v8.1c.ru/8.1/data/ui/fonts/system" xmlns:web="http://v8.1c.ru/8.1/data/ui/colors/web" xmlns:win="http://v8.1c.ru/8.1/data/ui/colors/windows" xmlns:dcscor="http://v8.1c.ru/8.1/data-composition-system/core"',
};

/** Inner lines of a subtree, re-indented from depth `depth` and moved into the settings namespace. */
// A color the dump stores by id (a style item of the configuration): EDT writes #FFFF00 for every one met in the corpus.
import { warn } from './warn.mjs';

function rebase(inner, depth) {
  const cut = new RegExp(`^\\t{${depth}}`);
  return inner.split(/\r?\n/).filter((l, i, a) => i < a.length - 1 || l !== '')
    // EDT drops an empty appearance of a conditional appearance item.
    .filter((l) => !/^\t*<dcsset:appearance\/>$/.test(l))
    // So are empty data parameters of list settings (ТОИР; none kept in the corpus).
    .filter((l) => !/^\t*<dcsset:dataParameters\/>$/.test(l))
    // The settings root declares no xr prefix: EDT keeps an empty picture value as nil (ДО КОРП).
    .map((l) => l.replace(/^(\t*<dcscor:value) xsi:type="xr:Picture"\/>$/, (m, a) => { warn('loss', 'dcs-empty-picture', 'EDT keeps an empty picture as nil'); return `${a} xsi:nil="true"/>`; }))
    .map((l) => l.replace(/(xsi:type="v8ui:Color">)(0:[0-9a-f-]{36})(?=<)/, (m, a, id) => { warn('loss', 'dcs-color-by-id', `${id}: EDT writes a color by id as #FFFF00`); return `${a}#FFFF00`; }))
    .map((l) => l.replace(cut, '').replace(/<(\/?)dcsset:/g, '<$1').replace(/xsi:type="dcsset:/g, 'xsi:type="')
      // Generated prefixes carry the element depth (d10p1 at depth 10): they follow the new root.
      .replace(/\bd(\d+)p(\d+)(?=[:=])/g, (m, n, k) => `d${n - depth}p${k}`));
}

function file(root, ns, lines) {
  const body = lines.length ? [`<${root} ${ns}>`, ...lines, `</${root}>`] : [`<${root} ${ns}/>`];
  return Buffer.from([HEAD, ...body].join('\r\n') + '\r\n', 'utf8');
}

const MXL_NS = 'xmlns="http://v8.1c.ru/8.2/data/spreadsheet" xmlns:style="http://v8.1c.ru/8.1/data/ui/style" xmlns:v8="http://v8.1c.ru/8.1/data/core" xmlns:v8ui="http://v8.1c.ru/8.1/data/ui" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"';

/** Spreadsheet document held by a form attribute: the spreadsheet namespace becomes the default one. */
/** 8.5 projects (БСП 3.2): EDT adds the palette namespace before style, and logform to the conditional appearance. */
const PAL = 'xmlns:pal="http://v8.1c.ru/8.1/data/ui/colors/palette"';
const LF = 'xmlns:lf="http://v8.1c.ru/8.2/managed-application/logform"';
const ns85 = (ns, lf = false) => ns.replace('xmlns:style=', `${lf ? `${LF} ` : ''}${PAL} xmlns:style=`);

// Unlike a template, a form's spreadsheet is re-serialized by EDT: font attributes sorted by name and
// the core namespace declared again on a text item (ЗУП КОРП, the one form spreadsheet with text).
const V8_ITEM = '<v8:item xmlns:v8="http://v8.1c.ru/8.1/data/core">';
const sortFontAttrs = (l) => l.replace(/^(\t*<font )([^>]*?)(\/?>)$/,
  (m, a, attrs, z) => a + [...attrs.matchAll(/(\w+)="[^"]*"/g)].map((x) => x[0]).sort().join(' ') + z);

function mxlFile(inner, v85) {
  const lines = inner.split(/\r?\n/).filter((l, i, a) => i < a.length - 1 || l !== '')
    .map((l) => l.replace(/^\t{3}/, '').replace(/<(\/?)mxl:/g, '<$1').replace(/xsi:type="mxl:/g, 'xsi:type="')
      .replace(/\bd(\d+)p(\d+)(?=[:=])/g, (m, n, k) => `d${n - 3}p${k}`))
    .map((l) => sortFontAttrs(l).replace('<v8:item>', V8_ITEM));
  const items = lines.filter((l) => l.includes(V8_ITEM)).length;
  const fonts = lines.filter((l) => /^\t*<font /.test(l)).length;
  if (items > 1 || fonts > 1) warn('guess', 'form-mxl-reserialize', `${items} text items, ${fonts} fonts: the rule is from one sample`);
  // Like a template's .mxlx, the file has no line end after the root.
  return Buffer.from([HEAD, `<document ${v85 ? ns85(MXL_NS) : MXL_NS}>`, ...lines, '</document>'].join('\r\n'), 'utf8');
}

/** Extra files of one form, from the raw Form.xml text: [{ path, data }] relative to the form folder. */
export function formFiles(text, v85 = false) {
  const out = [];
  const ca = /^\t\t<ConditionalAppearance>\r?\n([\s\S]*?)^\t\t<\/ConditionalAppearance>/m.exec(text);
  if (ca) out.push({ path: 'ConditionalAppearance.dcssca', data: file('ConditionalAppearance', v85 ? ns85(NS.dcssca, true) : NS.dcssca, rebase(ca[1], 2)) });
  const attrRe = /^\t\t<Attribute name="([^"]+)"[^>]*>\r?\n([\s\S]*?)^\t\t<\/Attribute>/gm;
  for (let m; (m = attrRe.exec(text));) {
    const sd = /^\t\t\t<Settings [^>]*xsi:type="mxl:SpreadsheetDocument">\r?\n([\s\S]*?)^\t\t\t<\/Settings>/m.exec(m[2]);
    if (sd) out.push({ path: `Attributes/${m[1]}/ExtInfo/SpreadsheetData.mxlx`, data: mxlFile(sd[1], v85) });
    // Empty settings (<ListSettings/>) get no file.
    const ls = /^\t\t\t\t<ListSettings>\r?\n([\s\S]*?)^\t\t\t\t<\/ListSettings>/m.exec(m[2]);
    // The settings root declares no logform prefix: EDT declares it on the element under a
    // generated prefix that carries the element depth (d6p1 for a line indented by 5 tabs).
    const UNDECLARED = { lf: 'http://v8.1c.ru/8.2/managed-application/logform', ent: 'http://v8.1c.ru/8.1/data/enterprise' };
    const lfLocal = (l) => l.replace(/^(\t*)(<[^ >]+) xsi:type="(lf|ent):/, (s, t, open, pfx) => `${t}${open} xmlns:d${t.length + 1}p1="${UNDECLARED[pfx]}" xsi:type="d${t.length + 1}p1:`);
    if (ls) out.push({ path: `Attributes/${m[1]}/ExtInfo/ListSettings.dcss`, data: file('Settings', v85 ? ns85(NS.dcss) : NS.dcss, rebase(ls[1], 4).map(lfLocal)) });
  }
  return out;
}

/**
 * A borrowed form of an extension keeps the base configuration's form in <BaseForm> (one tab deeper):
 * EDT writes it apart, as BaseForm/Form.form with its own parts. Returns [own form text, base form text | null].
 */
export function splitBaseForm(text) {
  const m = /^\t<BaseForm( version="[^"]*")?>\r?\n([\s\S]*?)^\t<\/BaseForm>\r?\n/m.exec(text);
  if (!m) return [text, null];
  const own = text.slice(0, m.index) + text.slice(m.index + m[0].length);
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  const rootAt = lines.findIndex((l) => /^<Form\b/.test(l));
  const head = lines.slice(0, rootAt + 1);
  if (m[1]) head[rootAt] = head[rootAt].replace(/ version="[^"]*"/, m[1]);
  // Only markup lines are indented by the nesting: a line of a multi-line text (a query) is kept as it is
  // (text never starts with a literal "<").
  // The line that closes such a text belongs to it too (a query ending in "\n\t</QueryText>": ПодсистемыКлиента of конфигурация Г).
  let inText = null;
  const body = m[2].split(/\r?\n/).map((l) => {
    if (inText) { if (l.includes(`</${inText}>`)) inText = null; return l; }
    const open = /^\t*<([\w:]+)(?:\s[^>]*)?>([^<]*)$/.exec(l);
    if (open && open[2] !== '') inText = open[1];
    return /^\t+</.test(l) ? l.slice(1) : l;
  });
  return [own, [...head, ...body.slice(0, body.length - (body[body.length - 1] === '' ? 1 : 0)), '</Form>'].join(eol)];
}
