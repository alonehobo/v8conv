// Graphical scheme form attribute: `<Settings xsi:type="dNp1:FlowchartContextType">` of Form.xml (the
// platform's internal graphscheme serialization) <-> Attributes/<A>/ExtInfo/GraphicalScheme.scheme
// (the readable xcf/scheme format a template keeps). Learned from ЗУП КОРП: two schemes, both without
// items; anything else is reported through warn() and left out.
import { parseXml } from '../v8-xml.mjs';
import { el } from './xml-write.mjs';
import { kids, kid, attrOf } from './shape.mjs';
import { warn } from './warn.mjs';

const GS = 'http://v8.1c.ru/8.2/data/graphscheme';
const HEAD = '<?xml version="1.0" encoding="UTF-8"?>\r\n<GraphicalSchema xmlns="http://v8.1c.ru/8.3/xcf/scheme" xmlns:pal="http://v8.1c.ru/8.1/data/ui/colors/palette" xmlns:sch="http://v8.1c.ru/8.2/data/graphscheme" xmlns:style="http://v8.1c.ru/8.1/data/ui/style" xmlns:v8="http://v8.1c.ru/8.1/data/core" xmlns:v8ui="http://v8.1c.ru/8.1/data/ui" xmlns:web="http://v8.1c.ru/8.1/data/ui/colors/web" xmlns:win="http://v8.1c.ru/8.1/data/ui/colors/windows" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">';

/** Scheme properties: internal name -> readable name, in the readable order. */
const PROPS = [['backColor', 'BackColor'], ['enableGrid', 'GridEnabled'], ['drawGridMode', 'DrawGridMode'],
  ['gridHorizontalStep', 'GridHorizontalStep'], ['gridVerticalStep', 'GridVerticalStep']];
/** Print parameters: internal key -> readable name and value mapping. */
const PRINT = [[6, 'TopMargin'], [7, 'LeftMargin'], [8, 'BottomMargin'], [9, 'RightMargin'],
  [13, 'BlackAndWhite', { 0: 'false', 1: 'true' }], [16, 'FitPageMode', { 0: 'Auto' }]];
/** Internal properties EDT does not keep (the values met in the corpus). */
const DROPPED = { bpUUID: '00000000-0000-0000-0000-000000000000', useOutput: 'Auto' };

const isScheme = (s) => /:FlowchartContextType$/.test(attrOf(s, 'type') ?? '');

/** Settings element of a scheme attribute -> GraphicalScheme.scheme bytes. */
export function schemeFile(settings) {
  const v = new Map();
  const print = new Map();
  for (const c of kids(settings)) {
    if (c.local === 'printPropItem') { print.set(+kid(c, 'key')?.text, kid(c, 'val')?.text ?? ''); continue; }
    if (c.local in DROPPED) { if (c.text !== DROPPED[c.local]) warn('drop', 'scheme-property', `${c.local}=${c.text}`); continue; }
    if (!PROPS.some(([n]) => n === c.local)) { warn('drop', 'scheme-element', c.local); continue; }
    v.set(c.local, c.text);
  }
  const lines = [HEAD];
  for (const [n, r] of PROPS) if (v.has(n)) lines.push(`\t<${r}>${v.get(n)}</${r}>`);
  lines.push('\t<PrintParameters>');
  for (const [k, r, map] of PRINT) {
    if (!print.has(k)) continue;
    const raw = print.get(k);
    if (map && !(raw in map)) warn('guess', 'scheme-print-value', `${r}=${raw}`);
    lines.push(`\t\t<${r}>${map ? map[raw] ?? raw : raw}</${r}>`);
  }
  for (const k of print.keys()) if (!PRINT.some(([n]) => n === k)) warn('drop', 'scheme-print-key', k);
  lines.push('\t</PrintParameters>', '\t<Items>', '\t</Items>', '</GraphicalSchema>');
  return Buffer.from(lines.join('\r\n'), 'utf8');
}

/** Scheme attributes of a parsed form -> [{ path, data }] relative to the form folder. */
export function schemeFiles(formXml) {
  const attrs = kid(formXml, 'Attributes');
  return (attrs ? kids(attrs, 'Attribute') : []).filter((a) => kid(a, 'Settings') && isScheme(kid(a, 'Settings')))
    .map((a) => ({ path: `Attributes/${attrOf(a, 'name')}/ExtInfo/GraphicalScheme.scheme`, data: schemeFile(kid(a, 'Settings')) }));
}

/** GraphicalScheme.scheme text -> the Settings node of the attribute (internal format). */
export function schemeSettings(text) {
  const doc = parseXml(text);
  const root = (doc.children || []).find((c) => c.local === 'GraphicalSchema') ?? doc;
  const p = (n, v) => el(`d4p1:${n}`, [], [], v);
  const ch = [];
  for (const [n, r] of PROPS) { const x = kid(root, r); if (x) ch.push(p(n, x.text)); }
  for (const [n, v] of Object.entries(DROPPED)) ch.push(p(n, v));
  const pp = kid(root, 'PrintParameters');
  for (const [k, r, map] of PRINT) {
    const x = pp && kid(pp, r);
    if (!x) continue;
    const raw = map ? Object.keys(map).find((m) => map[m] === x.text) ?? x.text : x.text;
    ch.push(el('d4p1:printPropItem', [], [p('key', String(k)), p('val', raw)]));
  }
  const items = kid(root, 'Items');
  if (items && kids(items).length) warn('drop', 'scheme-items', `${kids(items).length} items not converted`);
  for (const c of kids(root)) if (!['Items', 'PrintParameters', ...PROPS.map(([, r]) => r)].includes(c.local)) warn('drop', 'scheme-element', c.local);
  return el('Settings', [['xmlns:d4p1', GS], ['xsi:type', 'd4p1:FlowchartContextType']], ch);
}

/**
 * Buttons naming a standard alignment command of a graphical scheme field (`Form.Item.<field>.StandardCommand.AlignLeft`)
 * get the EDT command name AlignH* (ДО КОРП). `fields` are the scheme field names; `tag` is the command name element;
 * `map` the rename (forward or back). Works on the element tree either converter builds.
 */
export function renameSchemeCommands(tree, fields, tag, map) {
  if (!fields.size) return;
  const walk = (n) => {
    if (n.name === tag && typeof n.text === 'string') {
      const m = /^Form\.Item\.(.+)\.StandardCommand\.(\w+)$/.exec(n.text);
      if (m && fields.has(m[1]) && map[m[2]]) n.text = `Form.Item.${m[1]}.StandardCommand.${map[m[2]]}`;
    }
    (n.children || []).forEach(walk);
  };
  walk(tree);
}
