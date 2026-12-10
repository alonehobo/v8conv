// Hand-written inverses of the form value shapes templates cannot express:
// type descriptions, colors, fonts, borders, role-adjustable booleans, command interface.
import fs from 'node:fs';
import { anyRefText } from './modes.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { el } from './xml-write.mjs';
import { kids, kid, attrOf } from './shape.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
let typeMap = null;
const typesTable = () => {
  if (!typeMap) {
    const f = path.join(here, 'schema', 'mdo-rev.json');
    typeMap = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8'))['@types'] || {} : {};
  }
  return typeMap;
};

/** Types whose XML name lives in a namespace declared at the element itself. */
const NS_TYPES = {
  SpreadsheetDocument: { ns: 'http://v8.1c.ru/8.2/data/spreadsheet', pfx: 'mxl' },
  DataCompositionSettingsComposer: { ns: 'http://v8.1c.ru/8.1/data-composition-system/settings', local: 'SettingsComposer' },
  Chart: { ns: 'http://v8.1c.ru/8.2/data/chart' },
  PDFDocument: { ns: 'http://v8.1c.ru/8.3/data/pdf', pfx: 'pdfdoc' },
  Planner: { ns: 'http://v8.1c.ru/8.3/data/planner', pfx: 'pl' },
  FormattedDocument: { ns: 'http://v8.1c.ru/8.2/data/formatted-document', pfx: 'fd' },
};

/** XML spelling of an EDT type name -> { tag, text, dq }. */
function xmlType(name) {
  if (learnedTypes[name]?.dq) return { tag: learnedTypes[name].tag, text: '', dq: learnedTypes[name].dq };
  const sp = learnedTypes[name] ? null : NS_TYPES[name];
  if (sp) return { tag: 'v8:Type', text: '', dq: { ns: sp.ns, local: sp.local || name, pfx: sp.pfx } };
  const m = { ...typesTable(), ...learnedTypes };
  const dot = name.indexOf('.');
  if (dot >= 0) {
    const k = m[`${name.slice(0, dot)}.`];
    return { tag: k ? k.tag : 'v8:Type', text: `${k ? k.pfx : 'cfg'}:${name}` };
  }
  const k = m[name];
  if (k) return { tag: k.tag, text: anyRefText(k.text) };
  return { tag: 'v8:Type', text: `v8:${name}` };
}

let learnedTypes = {};
/** Type names learned from the corpus (EDT name -> XML element), ahead of the descriptor table. */
export const setTypes = (t) => { learnedTypes = t || {}; };

const text = (name, v) => el(name, [], [], v === '' ? undefined : v);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Is this EDT feature a type description? */
export const isTypeNode = (e) => kids(e).some((c) => /^(types|typeId|\w+Qualifiers)$/.test(c.local));

/** EDT type description -> XML element `name` (children v8:Type ..., qualifiers). */
export function typeNodes(name, e) {
  const out = [];
  for (const c of kids(e)) {
    if (c.local !== 'types') continue;
    if (UUID.test(c.text)) { out.push(el('v8:TypeId', [], [], c.text)); continue; }
    const t = xmlType(c.text);
    const n = el(t.tag, [], [], t.text === '' ? undefined : t.text);
    if (t.dq) n.dq = t.dq;
    out.push(n);
  }
  const g = (n) => kids(e, n)[0];
  const num = g('numberQualifiers');
  if (num) {
    out.push(el('v8:NumberQualifiers', [], [text('v8:Digits', kid(num, 'precision')?.text ?? '0'), text('v8:FractionDigits', kid(num, 'scale')?.text ?? '0'),
      text('v8:AllowedSign', kid(num, 'nonNegative')?.text === 'true' ? 'Nonnegative' : 'Any')]));
  }
  const str = g('stringQualifiers');
  if (str) out.push(el('v8:StringQualifiers', [], [text('v8:Length', kid(str, 'length')?.text ?? '0'), text('v8:AllowedLength', kid(str, 'fixed')?.text === 'true' ? 'Fixed' : 'Variable')]));
  const dt = g('dateQualifiers');
  if (dt) out.push(el('v8:DateQualifiers', [], [text('v8:DateFractions', kid(dt, 'dateFractions')?.text ?? 'DateTime')]));
  const bin = g('binaryDataQualifiers');
  if (bin) out.push(el('v8:BinaryDataQualifiers', [], [text('v8:Length', kid(bin, 'length')?.text ?? '0'), text('v8:AllowedLength', kid(bin, 'fixed')?.text === 'true' ? 'Fixed' : 'Variable')]));
  return el(name, [], out);
}

const BACK_PREFIX = { Web: 'web', Style: 'style', Windows: 'win', System: 'sys', Palette: 'pal' };
const refBack = (v) => {
  const i = v.indexOf('.');
  return i < 0 ? v : `${BACK_PREFIX[v.slice(0, i)] || v.slice(0, i).toLowerCase()}:${v.slice(i + 1)}`;
};
const hex2 = (n) => Number(n || 0).toString(16).toUpperCase().padStart(2, '0');

/** Color / font / border / role-adjustable boolean features; null when `e` is none of them. */
export function uiNode(name, e) {
  const t = attrOf(e, 'type');
  if (t === 'core:ColorDef') return el(name, [['xsi:type', 'v8ui:Color']].slice(0, 0), [], `#${hex2(kid(e, 'red')?.text)}${hex2(kid(e, 'green')?.text)}${hex2(kid(e, 'blue')?.text)}`);
  if (t === 'core:ColorRef') return el(name, [], [], refBack(kid(e, 'color')?.text ?? ''));
  if (t === 'core:BorderDef') {
    return el(name, [['width', kid(e, 'width')?.text ?? '0']], [el('v8ui:style', [['xsi:type', 'v8ui:ControlBorderType']], [], kid(e, 'style')?.text ?? 'WithoutBorder')]);
  }
  if (t === 'core:FontRef' || t === 'core:FontDef' || t === 'core:AutoFont') {
    const ref = t === 'core:FontRef';
    const g = (n) => kid(e, n)?.text;
    const a = [];
    if (ref) a.push(['ref', refBack(g('font') ?? '')]);
    if (g('faceName') !== undefined) a.push(['faceName', g('faceName')]);
    // An absolute font always names its face; EDT drops an empty one (no absolute font of the dumps lacks it).
    else if (t === 'core:FontDef') a.push(['faceName', '']);
    if (g('height') !== undefined) a.push(['height', g('height').replace(/\.0$/, '')]);
    else if (t === 'core:FontDef') a.push(['height', '0']); // an absolute font always has it, EDT drops 0
    for (const n of ['bold', 'italic', 'underline', 'strikeout']) {
      if (g(n) !== undefined) a.push([n, g(n)]);
      else if (!ref && t !== 'core:AutoFont') a.push([n, 'false']);
    }
    a.push(['kind', ref ? (/^(Windows|System)\./.test(g('font') ?? '') ? 'WindowsFont' : 'StyleItem') : t === 'core:AutoFont' ? 'AutoFont' : 'Absolute']);
    if (g('scale') !== undefined) a.push(['scale', g('scale')]);
    else if (!ref && t !== 'core:AutoFont') a.push(['scale', '100']);
    return el(name, a);
  }
  const adjustable = e.children.length ? true : e.text === '' && /^(userVisible|view|edit)$/.test(e.local);
  if (!attrOf(e, 'type') && adjustable && e.children.every((c) => c.local === 'common' || c.local === 'for')) {
    return el(name, [], [text('xr:Common', kid(e, 'common')?.text === 'true' ? 'true' : 'false'),
      ...kids(e, 'for').map((r) => el('xr:Value', [['name', kid(r, 'role')?.text ?? '']], [], kid(r, 'value')?.text === 'true' ? 'true' : 'false'))]);
  }
  return null;
}

/** EDT command interface -> XML CommandInterface (null when both parts are empty). */
export function commandInterface(e) {
  const part = (src, tag) => {
    const recs = src ? kids(src, 'cmiFragmentRecord') : [];
    if (!recs.length) return null;
    return el(tag, [], recs.map((r) => {
      const out = [text('Command', kid(r, 'command')?.text ?? '')];
      out.push(text('Type', kid(r, 'type')?.text ?? 'Auto'));
      const cp = kid(r, 'commandParameter');
      if (cp) out.push(text('Attribute', kid(cp, 'segments')?.text ?? ''));
      if (kid(r, 'group')) out.push(text('CommandGroup', kid(r, 'group').text));
      // Index 0 next to a group is what the forward converter writes for a missing Index.
      if (kid(r, 'index') && !(kid(r, 'group') && kid(r, 'index').text === '0')) out.push(text('Index', kid(r, 'index').text));
      const uv = kid(r, 'userVisible');
      if (uv) {
        const common = kid(uv, 'common')?.text === 'true';
        const roles = kids(uv, 'for');
        if (common && !roles.length) out.push(text('DefaultVisible', 'false'));
        else out.push(text('DefaultVisible', 'false'), uiNode('Visible', uv));
      }
      return el('Item', [], out);
    }));
  };
  const nav = part(kid(e, 'navigationPanel'), 'NavigationPanel');
  const bar = part(kid(e, 'commandBar'), 'CommandBar');
  const ch = [nav, bar].filter(Boolean);
  return ch.length ? el('CommandInterface', [], ch) : null;
}

const TYPED_BACK = {
  'core:StringValue': 'xs:string', 'core:BooleanValue': 'xs:boolean', 'core:NumberValue': 'xs:decimal',
  'core:DateValue': 'xs:dateTime', 'core:ReferenceValue': 'xr:DesignTimeRef',
};
let valueTypes = null;
const valueTypeTable = () => {
  if (!valueTypes) {
    const f = path.join(here, 'schema', 'mdo-rev.json');
    valueTypes = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8'))['@valueTypes'] || {} : {};
  }
  return valueTypes;
};

const localItems = (name, pres) => (pres.length
  ? el(name, [], pres.map((p) => el('v8:item', [], [text('v8:lang', kid(p, 'key')?.text ?? ''), text('v8:content', kid(p, 'value')?.text ?? '')])))
  : el(name));

/** EDT core value object -> XML typed element `name` (null when the kind is not known). */
export function typedBack(name, e) {
  const t = attrOf(e, 'type');
  if (t === 'core:UndefinedValue') return el(name, [['xsi:nil', 'true']]);
  if (t === 'core:ValueList' && !e.children.length) return el(name, [['xsi:type', 'xr:ValueList']]);
  if (t === 'core:FixedArrayValue') {
    return el(name, [['xsi:type', 'v8:FixedArray']], kids(e, 'values').map((v) => designValue('v8:Value', v)));
  }
  if (t === 'core:SysEnumValue') {
    const [type, member] = (kid(e, 'value')?.text ?? '').split('.');
    return el(name, [['xsi:type', `${type === 'ComparisonType' ? 'ent' : 'dcsset'}:${type}`]], [], member);
  }
  if (t === 'core:StandardPeriodValue') {
    // The variant (Custom when absent) and the dates EDT keeps.
    const v = kid(e, 'value') || { children: [] };
    const ch = [el('v8:variant', [['xsi:type', 'v8:StandardPeriodVariant']], [], kid(v, 'variant')?.text ?? 'Custom'),
      ...kids(v).filter((c) => c.local !== 'variant').map((c) => el(`v8:${c.local}`, [], [], c.text))];
    return el(name, [['xsi:type', 'v8:StandardPeriod']], ch);
  }
  if (t === 'form:AccountTypeValue') return el(name, [['xsi:type', 'ent:AccountType']], [], kid(e, 'value')?.text || 'Active');
  const x = TYPED_BACK[t] || valueTypeTable()[t];
  if (!x) return null;
  const v = kid(e, 'value')?.text ?? (t === 'core:BooleanValue' ? 'false' : '');
  return el(name, [['xsi:type', x]], [], v === '' ? undefined : v);
}

/** A design-time value: presentation plus a typed value (EDT keeps it as a FormChoiceListDesTimeValue). */
function designValue(name, e) {
  const inner = kid(e, 'value');
  const v = inner && (typedBack('Value', inner) ?? text('Value', inner.text));
  // EDT drops LoadTransparent of a choice item picture; false is the Configurator's usual value.
  const pic = kids(e, 'picture').find((p) => attrOf(p, 'type') === 'core:PictureRef');
  const picture = pic ? [el('Picture', [], [el('xr:Ref', [], [], kid(pic, 'picture')?.text), el('xr:LoadTransparent', [], [], 'false')])] : [];
  return el(name, [['xsi:type', 'FormChoiceListDesTimeValue']], [localItems('Presentation', kids(e, 'presentation')), ...(v ? [v] : []), ...picture]);
}

/** EDT choiceList nodes -> XML ChoiceList. */
export function choiceListBack(name, ns) {
  return el(name, [], ns.map((n) => el('xr:Item', [], [el('xr:Presentation'), text('xr:CheckState', kid(n, 'checkState')?.text ?? '0'), designValue('xr:Value', n)])));
}

/** EDT choiceParameters nodes -> XML ChoiceParameters. */
export function choiceParametersBack(name, ns) {
  return el(name, [], ns.map((n) => {
    const v = kid(n, 'value');
    const val = !v ? null : attrOf(v, 'type') === 'form:FormChoiceListDesTimeValue' ? designValue('app:value', v)
      : attrOf(v, 'type') === 'core:UndefinedValue' ? el('app:value', [['xsi:nil', 'true']]) : designValue('app:value', { children: [v], attrs: [], local: 'x' });
    return el('app:item', [['name', kid(n, 'name')?.text ?? '']], val ? [val] : []);
  }));
}
