// Colors and fonts: Configurator XML values -> EDT core value objects.
import { el } from './xml-write.mjs';
import { attrOf } from './shape.mjs';
import { warn } from './warn.mjs';

/** `web:Red` / `style:X` / `win:X` -> `Web.Red` / `Style.X` / `Windows.X`. */
const REF_PREFIX = { web: 'Web', style: 'Style', win: 'Windows', sys: 'System', pal: 'Palette' };

export function colorRef(text) {
  const i = text.indexOf(':');
  // A reference by id (`0:<uuid>`, a style item of Аптека) stays as it is in EDT.
  if (i < 0 || /^\d+:[0-9a-f-]{36}$/.test(text)) return text;
  return `${REF_PREFIX[text.slice(0, i)] || text.slice(0, i)}.${text.slice(i + 1)}`;
}

/** Inner color object: ColorDef (#RRGGBB, zero channels omitted) or ColorRef. */
export function colorDef(text) {
  const m = /^#([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})$/.exec(text);
  if (m) {
    const ch = [['red', m[1]], ['green', m[2]], ['blue', m[3]]]
      .map(([n, h]) => [n, parseInt(h, 16)]).filter(([, v]) => v).map(([n, v]) => el(n, [], [], String(v)));
    return el('value', [['xsi:type', 'core:ColorDef']], ch);
  }
  // EDT 2026.2 rejects `auto` on import ("unknown value type") and leaves an empty ColorDef (= #000000).
  if (text === 'auto') { warn('loss', 'edt-auto-color', 'EDT keeps an automatic color as #000000'); return el('value', [['xsi:type', 'core:ColorDef']], []); }
  // A palette color by id (8.5, `#@0:<uuid>`, УНФ 8.5 extension): EDT keeps an empty reference.
  if (/^#@\d+:[0-9a-f-]{36}$/.test(text)) { warn('loss', 'edt-palette-color-id', `EDT drops the palette color ${text}`); return el('value', [['xsi:type', 'core:ColorRef']], [el('color', [], [], '')]); }
  return el('value', [['xsi:type', 'core:ColorRef']], [el('color', [], [], colorRef(text))]);
}

const height = (v) => (v.includes('.') ? v : `${v}.0`);

/** Inner font object from v8ui:Font attributes: FontRef (ref=…) or FontDef. */
export function fontDef(x) {
  const ref = attrOf(x, 'ref');
  const kids = [];
  if (ref) kids.push(el('font', [], [], colorRef(ref)));
  const face = attrOf(x, 'faceName');
  if (face) kids.push(el('faceName', [], [], face));
  const h = attrOf(x, 'height');
  // An absolute font drops the default height 0 too (Тестировщик: Courier New height="0").
  if (h !== undefined && (ref || h !== '0')) kids.push(el('height', [], [], height(h)));
  // A style font reference keeps every override; an absolute font drops the defaults.
  for (const n of ['bold', 'italic', 'underline', 'strikeout']) {
    const v = attrOf(x, n);
    if (v !== undefined && (ref || v !== 'false')) kids.push(el(n, [], [], v));
  }
  const scale = attrOf(x, 'scale');
  if (scale !== undefined && (ref || scale !== '100')) kids.push(el('scale', [], [], scale));
  const kind = ref ? 'core:FontRef' : attrOf(x, 'kind') === 'AutoFont' ? 'core:AutoFont' : 'core:FontDef';
  return el('value', [['xsi:type', kind]], kids);
}

/** Inner border object: width and a style other than WithoutBorder. */
export function borderDef(x) {
  const kids = [];
  const style = x.children.find((c) => c.local === 'style')?.text;
  if (style && style !== 'WithoutBorder') kids.push(el('style', [], [], style));
  const w = attrOf(x, 'width');
  if (w !== undefined && w !== '0') kids.push(el('width', [], [], w));
  return el('value', [['xsi:type', 'core:BorderDef']], kids);
}

/** Whole value of a v8ui:Color / v8ui:Font element, or null for other types. */
export function uiValue(f, x) {
  const t = attrOf(x, 'type');
  if (t === 'v8ui:Color') return el(f, [['xsi:type', 'core:ColorValue']], [colorDef(x.text)]);
  if (t === 'v8ui:Font') return el(f, [['xsi:type', 'core:FontValue']], [fontDef(x)]);
  if (t === 'v8ui:Border') return el(f, [['xsi:type', 'core:BorderValue']], [borderDef(x)]);
  return null;
}
