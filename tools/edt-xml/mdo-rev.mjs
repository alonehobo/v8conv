// EDT object descriptor (X.mdo) -> Configurator XML (X.xml) plus the parts EDT
// folds into the .mdo (Help, Predefined, Content, Picture, form/template descriptors).
// Driven by schema/mdo-rev.json (learn-rev.mjs).
// EDT-side reads go through edt-fs.mjs: the single-pass keep answers them from memory.
import fs from './edt-fs.mjs';
import { warn } from './warn.mjs';
import { compatNum, formatOfProject, useAnyRefOf, anyRefText } from './modes.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseXml } from '../v8-xml.mjs';
import { el } from './xml-write.mjs';
import { serializeCfg } from './rev-write.mjs';
import { ADOPTED, extEvidence, isExtensionProject, pictureTransparent } from './mdo-ext.mjs';

/** Names whose namespace has no prefix at the file root get a local d<depth>p1 declaration. */
function fixDynamicNames(node, depth) {
  if (node.dq) {
    const pfx = node.dq.pfx || `d${depth}p1`;
    node.attrs = [[`xmlns:${pfx}`, node.dq.ns], ...node.attrs];
    node.text = `${pfx}:${node.dq.local}`;
  }
  for (const c of node.children) fixDynamicNames(c, depth + 1);
}
// Every file goes in the XML format of the project's platform (2.21 for 8.5; modes.mjs formatOfProject).
const serializeXml = (root) => {
  fixDynamicNames(root, 1);
  root.attrs = root.attrs.map(([k, v]) => (k === 'version' && v === '2.20' ? [k, targetFmt] : [k, v]));
  return serializeCfg(root);
};
/** Format of the project being converted, and the cache of it per source root. */
let targetFmt = '2.20';
const fmtBySrc = new Map();
export function projectFormat(src) {
  if (!fmtBySrc.has(src)) {
    let n = 8003027;
    try {
      const m = /<compatibilityMode>(\d+\.\d+\.\d+)</.exec(fs.readFileSync(path.join(src, 'Configuration', 'Configuration.mdo'), 'utf8'));
      if (m) n = compatNum(m[1]);
    } catch { /* a single object without the configuration */ }
    fmtBySrc.set(src, formatOfProject(src, n));
  }
  return fmtBySrc.get(src);
}
/** A learned default the dumps of this format never have is not written. */
const absentHere = (info) => !!info?.absentIn?.includes(targetFmt);
let predefMode = false;
let objectName = '';
let objectOwner = null;
let srcRoot = '';
const pictureCache = new Map();
/** Does the referenced common picture carry a transparent pixel? */
function transparentPicture(ref) {
  if (ref.startsWith('StdPicture.')) return true;
  const m = /^CommonPicture\.(.+)$/.exec(ref);
  if (!m) return false;
  if (!pictureCache.has(m[1])) {
    const f = path.join(srcRoot, 'CommonPictures', m[1], `${m[1]}.mdo`);
    pictureCache.set(m[1], fs.existsSync(f) && pictureTransparent(fs.readFileSync(f, 'utf8')));
  }
  return pictureCache.get(m[1]);
}
/** Types whose XML name lives in a namespace declared at the element itself. */
const NS_TYPES = {
  SpreadsheetDocument: { ns: 'http://v8.1c.ru/8.2/data/spreadsheet', pfx: 'mxl' },
  DataCompositionSettingsComposer: { ns: 'http://v8.1c.ru/8.1/data-composition-system/settings', local: 'SettingsComposer' },
  Chart: { ns: 'http://v8.1c.ru/8.2/data/chart' },
  FormattedDocument: { ns: 'http://v8.1c.ru/8.2/data/formatted-document', pfx: 'fd' },
};
const CURRENT_CONFIG = 'http://v8.1c.ru/8.1/data/enterprise/current-config';
const XML_SCHEMA = 'http://www.w3.org/2001/XMLSchema';
import { kids, kid, attrOf, lc, VALUE_MAP } from './shape.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
let rev = null;
export function loadRev(file = path.join(here, 'schema', 'mdo-rev.json')) {
  rev = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  return rev;
}

const MD_NS = [
  ['xmlns', 'http://v8.1c.ru/8.3/MDClasses'], ['xmlns:app', 'http://v8.1c.ru/8.2/managed-application/core'],
  ['xmlns:cfg', 'http://v8.1c.ru/8.1/data/enterprise/current-config'], ['xmlns:cmi', 'http://v8.1c.ru/8.2/managed-application/cmi'],
  ['xmlns:ent', 'http://v8.1c.ru/8.1/data/enterprise'], ['xmlns:lf', 'http://v8.1c.ru/8.2/managed-application/logform'],
  ['xmlns:style', 'http://v8.1c.ru/8.1/data/ui/style'], ['xmlns:sys', 'http://v8.1c.ru/8.1/data/ui/fonts/system'],
  ['xmlns:v8', 'http://v8.1c.ru/8.1/data/core'], ['xmlns:v8ui', 'http://v8.1c.ru/8.1/data/ui'],
  ['xmlns:web', 'http://v8.1c.ru/8.1/data/ui/colors/web'], ['xmlns:win', 'http://v8.1c.ru/8.1/data/ui/colors/windows'],
  ['xmlns:xen', 'http://v8.1c.ru/8.3/xcf/enums'], ['xmlns:xpr', 'http://v8.1c.ru/8.3/xcf/predef'],
  ['xmlns:xr', 'http://v8.1c.ru/8.3/xcf/readable'], ['xmlns:xs', 'http://www.w3.org/2001/XMLSchema'],
  ['xmlns:xsi', 'http://www.w3.org/2001/XMLSchema-instance'], ['version', '2.20'],
];
const XS = ['xmlns:xs', 'http://www.w3.org/2001/XMLSchema'];
const XSI = ['xmlns:xsi', 'http://www.w3.org/2001/XMLSchema-instance'];
const XR = ['xmlns:xr', 'http://v8.1c.ru/8.3/xcf/readable'];
const EXT_NS = ['xmlns', 'http://v8.1c.ru/8.3/xcf/extrnprops'];

/** Template node ({n,a,c,t}) -> element. */
const NAME_TOKEN = '\u0001N\u0001';
const fillName = (v) => v.split(NAME_TOKEN).join(objectName);
function fromTemplate(t) {
  return el(t.n, (t.a || []).map(([k, v]) => [k, fillName(v)]), (t.c || []).map(fromTemplate), t.c ? undefined : (t.t === undefined ? undefined : fillName(t.t)));
}
const text = (name, v) => el(name, [], [], v === '' ? undefined : v);

/** XML spelling of an EDT type name. */
function xmlType(name) {
  const sp = NS_TYPES[name];
  if (sp) return { tag: 'v8:Type', text: '', dq: { ns: sp.ns, local: sp.local || name, pfx: sp.pfx } };
  // An external data processor or report: EDT names its object type after the object (mdo.mjs typeName).
  const ext = /^External(DataProcessor|Report)\.(.+)$/.exec(name);
  if (ext) return { tag: 'v8:Type', text: `cfg:External${ext[1]}Object.${ext[2]}`, dq: null };
  const dot = name.indexOf('.');
  const m = rev['@types'] || {};
  if (dot >= 0) {
    const k = m[`${name.slice(0, dot)}.`];
    const tag = k ? k.tag : 'v8:Type';
    const pfx = k ? k.pfx : 'cfg';
    return { tag, text: `${pfx}:${name}`, dq: predefMode && pfx === 'cfg' ? { ns: CURRENT_CONFIG, local: name } : null };
  }
  const k = m[name];
  if (k) return { tag: k.tag, text: anyRefText(k.text) };
  return { tag: 'v8:Type', text: `v8:${name}` };
}

function typeNodes(name, e) {
  const out = [];
  const has = (n) => kids(e, n)[0];
  for (const c of kids(e)) {
    if (c.local === 'types') { const t = xmlType(c.text); const n = el(t.tag, [], [], t.text); if (t.dq) n.dq = t.dq; out.push(n); }
    else if (c.local === 'typeId') out.push(el('v8:TypeId', [], [], c.text));
  }
  const q = (n) => kid(has(n) || { children: [] }, n);
  const num = has('numberQualifiers');
  if (num) {
    out.push(el('v8:NumberQualifiers', [], [
      text('v8:Digits', kid(num, 'precision')?.text ?? '0'), text('v8:FractionDigits', kid(num, 'scale')?.text ?? '0'),
      text('v8:AllowedSign', kid(num, 'nonNegative')?.text === 'true' ? 'Nonnegative' : 'Any'),
    ]));
  }
  const str = has('stringQualifiers');
  if (str) {
    out.push(el('v8:StringQualifiers', [], [
      text('v8:Length', kid(str, 'length')?.text ?? '0'), text('v8:AllowedLength', kid(str, 'fixed')?.text === 'true' ? 'Fixed' : 'Variable'),
    ]));
  }
  const dt = has('dateQualifiers');
  if (dt) out.push(el('v8:DateQualifiers', [], [text('v8:DateFractions', kid(dt, 'dateFractions')?.text ?? 'DateTime')]));
  const bin = has('binaryDataQualifiers');
  if (bin) {
    out.push(el('v8:BinaryDataQualifiers', [], [
      text('v8:Length', kid(bin, 'length')?.text ?? '0'), text('v8:AllowedLength', kid(bin, 'fixed')?.text === 'true' ? 'Fixed' : 'Variable'),
    ]));
  }
  void q;
  return el(name, [], out);
}

/** The types of one state as a type description, with the qualifiers that belong to them. */
function typesInState(name, te, items) {
  const types = items.map((t) => kid(t, 'type')).filter(Boolean);
  const own = { stringQualifiers: 'String', numberQualifiers: 'Number', dateQualifiers: 'Date', binaryDataQualifiers: 'BinaryData' };
  return typeNodes(name, { ...te, children: [...types.map((t) => ({ ...t, name: 'types', local: 'types' })),
    ...kids(te).filter((c) => c.local !== 'types' && (items.length === kids(te, 'types').length || !own[c.local] || types.some((t) => t.text === own[c.local])))] });
}
/**
 * The type of a borrowed object: <typeExtension> lists its types with a state. Checked types are the type of
 * the base, Extended ones what the extension adds. Only Checked: a plain type. With Extended: xr:ExtendedProperty,
 * the Checked types as its CheckValue and the Extended ones as its ExtendValue (EDT keeps a type of both states twice,
 * Designer 8.3.27 dumps it in both values: an extension of another configuration, 4 of 4). EDT keeps the qualifiers once; each value
 * carries those of its own types (xs:string 500 in both values). Watched types (Notify) have a value of their own.
 */
function typeFromExtension(name, te) {
  const items = kids(te, 'types');
  const of = (s) => items.filter((t) => (kid(t, 'state')?.text ?? 'Checked') === s);
  const values = [['CheckValue', of('Checked')], ['ExtendValue', of('Extended')], ['NotifyValue', of('Notify')]].filter(([, l]) => l.length);
  if (values.length < 2 && values[0]?.[0] !== 'ExtendValue') return typesInState(name, te, items);
  return el(name, [['xsi:type', 'xr:ExtendedProperty']], values.map(([v, l]) => el(`xr:${v}`, [['xsi:type', 'v8:TypeDescription']], typesInState(v, te, l).children)));
}

const BACK_PREFIX = { Web: 'web', Style: 'style', Windows: 'win', System: 'sys', Palette: 'pal' };
function colorRefBack(v) {
  const i = v.indexOf('.');
  return i < 0 ? v : `${BACK_PREFIX[v.slice(0, i)] || v.slice(0, i).toLowerCase()}:${v.slice(i + 1)}`;
}
const hex2 = (n) => Number(n || 0).toString(16).toUpperCase().padStart(2, '0');

function uiNode(name, e, t) {
  const inner = kid(e, 'value');
  if (t === 'core:ColorValue') {
    const it = attrOf(inner, 'type');
    const v = it === 'core:ColorRef' ? colorRefBack(kid(inner, 'color')?.text ?? '')
      : `#${hex2(kid(inner, 'red')?.text)}${hex2(kid(inner, 'green')?.text)}${hex2(kid(inner, 'blue')?.text)}`;
    return el(name, [['xsi:type', 'v8ui:Color']], [], v);
  }
  if (t === 'core:BorderValue') {
    const w = kid(inner, 'width')?.text ?? '0';
    return el(name, [['xsi:type', 'v8ui:Border'], ['width', w]], [
      el('v8ui:style', [['xsi:type', 'v8ui:ControlBorderType']], [], kid(inner, 'style')?.text ?? 'WithoutBorder')]);
  }
  // Font
  const it = attrOf(inner, 'type');
  const ref = it === 'core:FontRef';
  const a = [['xsi:type', 'v8ui:Font']];
  const g = (n) => kid(inner, n)?.text;
  if (ref) a.push(['ref', colorRefBack(g('font') ?? '')]);
  if (g('faceName') !== undefined) a.push(['faceName', g('faceName')]);
  if (g('height') !== undefined) a.push(['height', g('height').replace(/\.0$/, '')]);
  else if (it === 'core:FontDef') a.push(['height', '0']); // an absolute font always has it, EDT drops 0
  for (const n of ['bold', 'italic', 'underline', 'strikeout']) {
    const v = g(n);
    if (v !== undefined) a.push([n, v]);
    else if (!ref) a.push([n, 'false']);
  }
  const kind = ref ? (/^(Windows|System)\./.test(g('font') ?? '') ? 'WindowsFont' : 'StyleItem') : it === 'core:AutoFont' ? 'Auto' : 'Absolute';
  a.push(['kind', kind]);
  if (g('scale') !== undefined) a.push(['scale', g('scale')]);
  else if (!ref) a.push(['scale', '100']);
  return el(name, a);
}

const TYPED_BACK = {
  'core:StringValue': ['xs:string', ''], 'core:BooleanValue': ['xs:boolean', 'false'], 'core:NumberValue': ['xs:decimal', ''],
  'core:DateValue': ['xs:dateTime', ''], 'core:ReferenceValue': ['xr:DesignTimeRef', ''],
  // EDT omits the default account type.
  'form:AccountTypeValue': ['ent:AccountType', 'Active'],
};

/** EDT core value object -> XML typed value element. */
function typedNode(name, e) {
  const t = attrOf(e, 'type');
  if (t === 'core:UndefinedValue') return el(name, [['xsi:nil', 'true']]);
  if (t === 'core:FixedArrayValue') {
    return el(name, [['xsi:type', 'v8:FixedArray']], kids(e, 'values').map((v) => (attrOf(v, 'type')
      ? typedNode('v8:Value', v) : el('v8:Value', [], [], v.text))));
  }
  if (t === 'core:ColorValue' || t === 'core:FontValue' || t === 'core:BorderValue') return uiNode(name, e, t);
  // 8.5 Color property of a palette color or enum value: a plain #RRGGBB or pal:X text.
  if (t === 'core:ColorRef') return el(name, [], [], colorRefBack(kid(e, 'color')?.text ?? ''));
  if (t === 'core:ColorDef') return el(name, [], [], `#${hex2(kid(e, 'red')?.text)}${hex2(kid(e, 'green')?.text)}${hex2(kid(e, 'blue')?.text)}`);
  const b = TYPED_BACK[t] || (rev['@valueTypes']?.[t] ? [rev['@valueTypes'][t], ''] : null);
  if (!b) return null;
  const v = kid(e, 'value')?.text ?? b[1];
  return el(name, [['xsi:type', b[0]]], [], v === '' ? undefined : v);
}

const backMap = (local, v) => {
  const m = VALUE_MAP[local];
  if (!m) return v;
  const k = Object.keys(m).find((x) => m[x] === v);
  return k ?? v;
};

/** Properties of one context -> XML children (in XML order), attributes separate. */
const defFor = (info, disc) => (disc !== undefined && info.defBy?.[disc]) || info.def;

/**
 * A borrowed object's dump has a property when EDT has the value or the block names it (extEvidence), and these always
 * (4875 borrowed objects of 57 synthetic extensions, 52 kinds of the real ones; a renamed report form has its extended
 * presentation too).
 */
const BORROWED_ALWAYS = new Set(['ObjectBelonging', 'Name', 'Comment', 'FormType', 'TemplateType']);
const BORROWED_LISTS = { [`Document${ADOPTED}`]: 'RegisterRecords', [`Subsystem${ADOPTED}`]: 'Content' };
function recordNodes(ctxKey, edt) {
  const c = rev[ctxKey];
  const attrs = [];
  const nodes = [];
  if (!c) { if (kids(edt).length) warn('drop', 'mdo-rev-unseen-context', ctxKey); return { attrs, nodes }; }
  if (ctxKey === '@Characteristics') return characteristicNodes(c, edt);
  const edtKids = kids(edt);
  const disc = c.props.name?.attr ? kid(edt, 'name')?.text : undefined;
  const ad = ctxKey.endsWith(ADOPTED);
  const evs = ad ? extEvidence(edt) : null;
  const blk = kid(edt, 'extension');
  for (const p of c.xmlOrder) {
    const info = c.props[p];
    const f = featureFor(ctxKey, p);
    const es = edtKids.filter((e) => e.local === f);
    if (ad) {
      if (!evs.has(f.toLowerCase()) && !BORROWED_ALWAYS.has(p) && BORROWED_LISTS[ctxKey] !== p && !(ctxKey === `Report.Form${ADOPTED}` && p === 'ExtendedPresentation' && kid(edt, 'synonym'))) continue;
      if (p === 'ExtendedConfigurationObject') { nodes.push(el(info.names, [], [], attrOf(edt, 'extendedConfigurationObject'))); continue; }
      const te = blk && kid(blk, `${f}Extension`);
      // An empty type extension (<typeExtension/>): the dumps write no type, but for an empty one of a
      // defined type and a filter criterion (111 of 179 defined types in 59 extensions).
      if (te) { if (kids(te).length || p === 'CommandParameterType' || ctxKey.startsWith('FilterCriterion^') || (p === 'Type' && ctxKey.startsWith('DefinedType^'))) nodes.push(typeFromExtension(info.names, te)); continue; }
    }
    if (info.attr) {
      const v = es.length ? es[0].text : defFor(info, disc)?.attr;
      if (v !== undefined) attrs.push([info.names, v]);
      continue;
    }
    if (ctxKey === '@Picture' && p === 'LoadTransparent') {
      nodes.push(el(info.names, [], [], transparentPicture(kid(edt, 'picture')?.text ?? '') ? 'true' : 'false'));
      continue;
    }
    if (!es.length) {
      // A borrowed object decided by its evidence above: the default stands.
      const d = absentHere(info) || (info.defRare && !ad) ? undefined : defFor(info, disc);
      if (d) nodes.push(fromTemplate(d));
      // An own object always has its Synonym, empty when EDT keeps none (15701 of 15701 in 59 extension dumps; a
      // context learned only with synonyms has no default: a tabular section of ИТК_ИсследованиеЗначений).
      else if (p === 'Synonym' && !ad) nodes.push(el(info.names, [], []));
      continue;
    }
    nodes.push(...propNodes(ctxKey, p, info, es));
  }
  // EDT features no learned XML property takes (structure written elsewhere excepted) would be lost.
  const taken = new Set([...c.xmlOrder.map((p) => featureFor(ctxKey, p)),
    ...Object.entries(c.co || {}).filter(([k]) => k.startsWith('kind:')).map(([, f]) => f)]);
  for (const e of edtKids) if (!taken.has(e.local) && !STRUCTURE.has(e.local)) warn('drop', 'mdo-rev-unknown-feature', `${ctxKey} ${e.local}`);
  return { attrs, nodes };
}

/** EDT features written by their own code (child objects, generated types, help …), not by properties. */
const STRUCTURE = new Set(['extension', 'producedTypes', 'containedObjects', 'help', 'predefined', 'content', 'aggregates', 'parentSubsystem', 'parentDataSource', 'parentCube', 'transparentPixel']);

/** XML splits a characteristic into <CharacteristicTypes from=…> and <CharacteristicValues from=…> groups. */
function characteristicNodes(c, edt) {
  const edtKids = kids(edt);
  const out = [];
  let group = null;
  for (const p of c.xmlOrder) {
    const info = c.props[p];
    const es = edtKids.filter((e) => e.local === lc(p));
    if (p === 'CharacteristicTypes' || p === 'CharacteristicValues') {
      group = el(`xr:${p}`, [['from', es[0]?.text ?? '']], []);
      out.push(group);
      continue;
    }
    if (!group) continue;
    if (!es.length) { if (info.def && !absentHere(info)) group.children.push(fromTemplate(info.def)); continue; }
    group.children.push(...propNodes('@Characteristics', p, info, es));
  }
  return { attrs: [], nodes: out };
}

const RENAME = { '@ChoiceParameterLinks': { DataPath: 'field', ValueChange: 'changeMode' }, '@LinkByType': { DataPath: 'field' }, '@Picture': { Ref: 'picture' } };
const featureFor = (ctxKey, local) => RENAME[ctxKey]?.[local] || lc(local);

/** Properties held as a value list of key-value pairs in the dump. */
const KEY_VALUE_LISTS = new Set(['Headers']);

/** Property info of another context where the property is written as records (cached per property). */
const recordsCache = new Map();
function recordsElsewhere(p) {
  if (!recordsCache.has(p)) {
    const found = Object.values(rev).map((c) => c?.props?.[p]).find((i) => i?.shapes?.includes('records') && i.itemName);
    recordsCache.set(p, found || null);
  }
  return recordsCache.get(p);
}

function propNodes(ctxKey, p, info, es) {
  const name = info.names;
  const shapes = info.shapes || [];
  const e0 = es[0];
  if (attrOf(e0, 'type') && (/(^v|V)alue$/.test(p) || (p === 'Color' && /^core:Color(Def|Ref)$/.test(attrOf(e0, 'type'))))) {
    const t = typedNode(name, e0);
    if (t) return [t];
  }
  if (p === 'XDTOPackages') {
    return [el(name, [], es.map((e) => el('xr:Item', [], [
      el('xr:Presentation'), text('xr:CheckState', '0'),
      el('xr:Value', [['xsi:type', attrOf(e, 'type') === 'core:ReferenceValue' ? 'xr:MDObjectRef' : 'xs:string']], [], kid(e, 'value')?.text || undefined),
    ])))];
  }
  if (/^XDTO\w*Type$/.test(p) && kid(e0, 'nsUri')) {
    const ns = kid(e0, 'nsUri').text, nm = kid(e0, 'name')?.text ?? '';
    const known = MD_NS.find(([k, v]) => k.startsWith('xmlns:') && v === ns);
    const n = el(name, [], [], known ? `${known[0].slice(6)}:${nm}` : undefined);
    if (!known) n.dq = { ns, local: nm };
    return [n];
  }
  if (kid(e0, 'types') || kid(e0, 'typeId') || (info.shape === 'type' && e0.children.length)) return [typeNodes(name, e0)];
  if (e0.children.length) {
    // Headers of a WebSocket client: key-value pairs, a value list of v8:KeyAndValue in the dump (not a localized string).
    if (KEY_VALUE_LISTS.has(p)) {
      return [el(name, [['xsi:type', 'xr:ValueList']], es.map((e) => el('xr:Item', [], [
        el('xr:Presentation'), text('xr:CheckState', '0'),
        el('xr:Value', [['xsi:type', 'v8:KeyAndValue']], [
          el('v8:Key', [['xsi:type', 'xs:string']], [], kid(e, 'key')?.text || undefined),
          el('v8:Value', [['xsi:type', 'xs:string']], [], kid(e, 'value')?.text || undefined),
        ]),
      ])))];
    }
    if (es.every((e) => e.children.length === 2 && kid(e, 'key') && kid(e, 'value'))) {
      return [el(name, [], es.map((e) => el('v8:item', [], [text('v8:lang', kid(e, 'key').text), text('v8:content', kid(e, 'value').text)])))];
    }
    // Records here, or records in another context of the same property (ChoiceParameterLinks of a
    // ChartOfCharacteristicTypes attribute only ever met empty: УТ Казахстан has two links).
    const records = shapes.includes('records') ? info : recordsElsewhere(p);
    if (records) {
      if (records !== info) warn('guess', 'mdo-rev-records-from-siblings', `${ctxKey} ${p}: written as records of other contexts`);
      return [el(name, [], es.map((e) => {
        const r = recordNodes(`@${p}`, e);
        return el(records.itemName || 'item', r.attrs, r.nodes);
      }))];
    }
    // A repeated feature the corpus only met once (or empty) would keep its first entry alone.
    if (es.length > 1) warn('drop', 'mdo-rev-repeated-feature', `${ctxKey} ${p}: ${es.length - 1} of ${es.length} left out`);
    const r = recordNodes(`@${p}`, e0);
    return [el(name, [], r.nodes)];
  }
  if (shapes.includes('list') && !shapes.includes('text')) {
    const [it, ia] = info.item || ['xr:Item', []];
    return [el(name, [], es.map((e) => el(it, ia, [], backMap(p, e.text))))];
  }
  const v = e0.text ?? '';
  return [el(name, info.xa || [], [], v === '' ? undefined : backMap(p, v))];
}

/**
 * The property states of a borrowed object, by its block: a property the extension replaces (Extended) or watches
 * (Notify) has that state, a checked one none; a type keeps the state with its types, and one the extension adds
 * types to is MultiState (every state of 57 synthetic extensions against the EDT export: 4875 objects, no exception).
 */
function blockStates(ctxKey, blk) {
  if (!blk) return [];
  const c = rev[ctxKey];
  // A state may spell its property otherwise than the property itself (Tooltip): the learned state decides.
  const names = new Map([...(c?.xmlOrder || []), ...Object.keys(c?.gi || {}).filter((k) => k.startsWith('PS:')).map((k) => k.slice(3))].map((n) => [n.toLowerCase(), n]));
  const xmlName = (f) => names.get(f.toLowerCase()) ?? f[0].toUpperCase() + f.slice(1);
  const out = [];
  for (const e of kids(blk)) {
    if (e.text === 'Extended' || e.text === 'Notify') { out.push([xmlName(e.local), e.text]); continue; }
    // A checked one the dump states all the same: the predefined items of a chart of characteristic types.
    if (e.text === 'Checked' && stateMapping(ctxKey.replace(ADOPTED, ''), `PS:${xmlName(e.local)}`) === 'Checked=>Extended') { out.push([xmlName(e.local), 'Extended']); continue; }
    if (!e.local.endsWith('Extension') || !e.children.length) continue;
    const types = kids(e, 'types').map((t) => kid(t, 'state')?.text);
    if (types.includes('Extended') || new Set(types).size > 1) out.push([xmlName(e.local.slice(0, -9)), 'MultiState']);
    else if (types.length && types.every((s) => s === 'Notify')) out.push([xmlName(e.local.slice(0, -9)), 'Notify']);
  }
  return out;
}

function internalInfo(ctxKey, edt, names, thisNode) {
  const c = rev[ctxKey];
  const produced = kid(edt, 'producedTypes');
  const typesList = produced ? kids(produced) : [];
  const states = blockStates(ctxKey, kid(edt, 'extension'));
  // EDT has no feature for a borrowed recalculation's module (its import refuses the state, its export writes none): the file tells.
  if (ctxKey === `CalculationRegister.Recalculation${ADOPTED}` && srcRoot && !states.some(([p]) => p === 'RecordSetModule')
    && fs.existsSync(path.join(srcRoot, 'CalculationRegisters', names[0], 'Recalculations', names[1], 'RecordSetModule.bsl'))) states.push(['RecordSetModule', 'Extended']);
  // A borrowed object always has one, empty when nothing else (КартаМаршрута of конфигурация В: commands, groups).
  // An external data processor or report: its contained object leads InternalInfo (mdo.mjs containedObjects).
  const contained = kids(edt, 'containedObjects').map((co) => el('xr:ContainedObject', [], [text('xr:ClassId', attrOf(co, 'classId')), text('xr:ObjectId', attrOf(co, 'objectId'))]));
  if (!typesList.length && !thisNode && !states.length && !contained.length) return c?.info?.empty || ctxKey.endsWith(ADOPTED) || kid(edt, 'objectBelonging')?.text === 'Adopted' ? [el('InternalInfo')] : [];
  const rank = (cat) => { const i = (c?.giOrder || []).indexOf(cat); return i < 0 ? 1e3 : i; };
  const gts = [...typesList.map((t) => ({ t, cat: c?.edtKind?.[t.local] })), ...states.map(([ps, state]) => ({ ps, state, cat: `PS:${ps}` }))]
    // Watched properties lead the other states, after the generated types (7 of 7 objects and forms in 59 extensions).
    .sort((a, b) => (a.ps && b.ps ? (b.state === 'Notify') - (a.state === 'Notify') : 0) || rank(a.cat) - rank(b.cat));
  const out = [...contained];
  if (thisNode) out.push(el('xr:ThisNode', [], [], thisNode));
  for (const { t, cat, ps, state } of gts) {
    if (ps) { out.push(el('xr:PropertyState', [], [text('xr:Property', ps), text('xr:State', state)])); continue; }
    const g = c?.gi?.[cat] || '';
    if (!g) warn('guess', 'mdo-rev-generated-type', `${cat}: no learned name rule`);
    const name = g.startsWith('=') ? g.slice(1) : g.endsWith('|^') ? `${g.slice(0, -2)}.${[objectOwner, ...names].join('.')}` : `${g.slice(0, -1)}.${names.join('.')}`;
    out.push(el('xr:GeneratedType', [['name', name], ['category', cat]], [
      text('xr:TypeId', attrOf(t, 'typeId')), text('xr:ValueId', attrOf(t, 'valueTypeId')),
    ]));
  }
  return [el('InternalInfo', [], out)];
}

const nameOf = (e) => kid(e, 'name')?.text ?? '';

/** Child objects of one object -> { nodes, files } */
function childObjects(ctxKey, edt, names, objRel, files) {
  const c = rev[ctxKey];
  if (!c) return [];
  const edtKids = kids(edt);
  const kindFeature = Object.entries(c.co || {}).filter(([k]) => k.startsWith('kind:')).map(([k, f]) => [k.slice(5), f]);
  const out = [];
  const order = [...(c.childOrder || [])];
  for (const [k] of kindFeature) if (!order.includes(k)) order.push(k);
  for (const kind of order) {
    const f = kindFeature.find(([k]) => k === kind)?.[1];
    if (!f) continue;
    for (const e of edtKids.filter((x) => x.local === f)) {
      if (kind === 'Form' || kind === 'Template') {
        out.push(el(kind, [], [], nameOf(e)));
        descriptor(`${ctxKey}.${kind}`, kind, e, objRel, files);
        continue;
      }
      if (kind === 'Recalculation') {
        // A recalculation goes to its own descriptor Recalculations/R.xml; the register lists it by name.
        out.push(el(kind, [], [], nameOf(e)));
        const node = objectNode(`${ctxKey}.${kind}`, kind, e, [...names, nameOf(e)], objRel, files);
        files.push({ path: `${objRel}/Recalculations/${nameOf(e)}.xml`, data: serializeXml(el('MetaDataObject', MD_NS, [node])) });
        continue;
      }
      // A part of an external data source is named in full in EDT: ExternalDataSource.S.Table.T -> T.
      if (!attrOf(e, 'uuid')) { out.push(el(kind, [], [], ctxKey === 'ExternalDataSource' || ctxKey === 'Cube' ? e.text.slice(e.text.lastIndexOf('.') + 1) : e.text)); continue; }
      out.push(objectNode(`${ctxKey}.${kind}`, kind, e, [...names, nameOf(e)], objRel, files));
    }
  }
  return out;
}

/** The context of an object: <key>^A for a borrowed one. */
function adoptedKey(ctxKey, e) {
  if (kid(e, 'objectBelonging')?.text !== 'Adopted') return ctxKey;
  if (rev[ctxKey + ADOPTED]) { completeAdopted(ctxKey); return ctxKey + ADOPTED; }
  // A kind never seen borrowed under this owner: as the most seen one of the same kind (DataProcessor.Template
  // as Report.Template, УТ 11.6 extension).
  const kind = ctxKey.slice(ctxKey.lastIndexOf('.'));
  const depth = ctxKey.split('.').length;
  const near = ctxKey.includes('.') && Object.keys(rev).filter((k) => k.endsWith(kind + ADOPTED) && k.split('.').length === depth)
    .sort((a, b) => (rev[b].n || 0) - (rev[a].n || 0))[0];
  if (near) {
    // As the sibling, completed with the own object's properties (balance of an accounting register's resource).
    warn('guess', 'mdo-rev-sibling-adopted', `${ctxKey}: borrowed object written as in ${near.slice(0, -ADOPTED.length)}`);
    // The generated types are the own kind's (ChartOfCharacteristicTypesTabularSection, not the sibling's).
    const s = rev[near];
    const own = rev[ctxKey];
    const ps = (s.giOrder || []).filter((g) => g.startsWith('PS:'));
    rev[ctxKey + ADOPTED] = own?.gi ? { ...s, gi: { ...own.gi, ...Object.fromEntries(ps.map((g) => [g, s.gi[g]])) },
      giOrder: [...(own.giOrder || []), ...ps], edtKind: own.edtKind ?? s.edtKind } : s;
    completeAdopted(ctxKey);
    return ctxKey + ADOPTED;
  }
  if (adoptedFromOwn(ctxKey)) {
    warn('guess', 'mdo-rev-unseen-adopted', `${ctxKey}: no borrowed object of this kind learned, written by the rule of borrowed objects`);
    return ctxKey + ADOPTED;
  }
  warn('guess', 'mdo-rev-unseen-adopted', `${ctxKey}: no borrowed object of this kind learned, written as an own one`);
  return ctxKey;
}

/**
 * The context of a borrowed object of a kind never learned borrowed, made from the own one by the rule every learned
 * borrowed context follows (52 of them): ObjectBelonging first, ExtendedConfigurationObject after Comment, the head as
 * in the most seen borrowed context of the same level; any other property only on the evidence of EDT (the extension
 * block or the feature itself), no default; the property states are the modules and other features the block marks
 * Extended, in the order the learned borrowed contexts give them.
 */
const HEAD = ['ObjectBelonging', 'Name', 'Comment', 'ExtendedConfigurationObject'];
const headTemplate = (ctxKey) => {
  const top = !ctxKey.includes('.');
  return Object.entries(rev).filter(([k]) => k.endsWith(ADOPTED) && !k.slice(0, -ADOPTED.length).includes('.') === top
    && HEAD.every((p) => rev[k].props?.[p])).sort((a, b) => (b[1].n || 0) - (a[1].n || 0))[0]?.[1];
};
const headProp = (tpl, p) => (p === 'ExtendedConfigurationObject' ? { ...tpl.props[p], def: undefined, defRare: undefined } : tpl.props[p]);
/**
 * A property of the own object a borrowed one writes only on the evidence of EDT; its default (a constant of the
 * format) stands when the block marks it Checked and EDT keeps no value (HierarchyType HierarchyFoldersAndItems).
 */
const evidenceOnly = (info) => ({ ...info, ev: { with: true, without: false }, defRare: undefined });
/** Property states of every learned borrowed context, in their first-seen order (modules and other features). */
const learnedStates = () => [...new Set(Object.entries(rev).filter(([k]) => k.endsWith(ADOPTED))
  .flatMap(([, c]) => (c.giOrder || []).filter((g) => g.startsWith('PS:'))))];
/**
 * The state mapping of a property state of a borrowed object of this kind (`XmlState=>EdtState`), as the forward
 * schema learned it (a borrowed chart of characteristic types: Predefined Extended in the dump is Checked in EDT).
 */
let fwdExt = null;
function stateMapping(ctxKey, ps) {
  if (!fwdExt) { const f = path.join(here, 'schema', 'mdo.json'); fwdExt = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}; }
  /* the forward schema maps the dump's state to EDT's (`MultiState=>-`: a type the extension adds is MultiState in
   * the dump, no feature in EDT's block); this schema keeps it the other way round (`-=>MultiState`, DefinedType^A) */
  const m = fwdExt[ctxKey]?.ext?.state?.[`#${ps.slice(3)}`];
  if (!m || !m.includes('=>')) return 'Extended=>Extended';
  const [xml, edt] = m.split('=>');
  return xml && xml !== '-' ? `${edt}=>${xml}` : 'Extended=>Extended';
}
/**
 * A learned borrowed context completed by the same rule: the head properties it never met (AccumulationRegister^A was
 * learned without ExtendedConfigurationObject) and the properties of the own object it never met (DefaultObjectForm
 * of a borrowed catalog), each where the own order puts it, on evidence only.
 */
const completed = new Set();
function completeAdopted(ctxKey) {
  if (completed.has(ctxKey)) return;
  completed.add(ctxKey);
  const c = rev[ctxKey + ADOPTED];
  const own = rev[ctxKey];
  const tpl = headTemplate(ctxKey);
  if (!c?.xmlOrder || !own?.xmlOrder) return;
  const order = [...c.xmlOrder];
  // What EDT leaves out and how a value is written is the property's, not the borrowing's: a borrowed context seen with
  // empty lists only, or without a default, has those of the own object (the fixed code of a borrowed chart, the content
  // of a filter criterion).
  const props = Object.fromEntries(Object.entries(c.props).map(([p, a]) => {
    const o = own.props[p];
    return [p, o ? { ...o, ...a, def: o.def ?? a.def, shape: a.shape === 'empty' ? o.shape : a.shape, shapes: [...new Set([...(a.shapes || []), ...(o.shapes || [])])] } : a];
  }));
  if (tpl) for (const p of HEAD) if (!props[p]) {
    props[p] = headProp(tpl, p);
    const before = HEAD.slice(0, HEAD.indexOf(p)).reverse().find((q) => order.includes(q));
    order.splice(before ? order.indexOf(before) + 1 : 0, 0, p);
  }
  for (const [i, p] of own.xmlOrder.entries()) {
    if (props[p]) continue;
    props[p] = evidenceOnly(own.props[p]);
    const prev = own.xmlOrder.slice(0, i).reverse().find((q) => order.includes(q));
    order.splice(prev ? order.indexOf(prev) + 1 : order.length, 0, p);
  }
  // A property state the context never met (the manager module of a borrowed enum): after the learned ones.
  const gi = { ...c.gi };
  const giOrder = [...(c.giOrder || [])];
  for (const k of learnedStates()) if (!gi[k]) { gi[k] = stateMapping(ctxKey, k); giOrder.push(k); }
  rev[ctxKey + ADOPTED] = { ...c, xmlOrder: order, props, gi, giOrder };
}
function adoptedFromOwn(ctxKey) {
  const own = rev[ctxKey];
  if (!own?.xmlOrder) return false;
  const learned = Object.entries(rev).filter(([k]) => k.endsWith(ADOPTED));
  const tpl = headTemplate(ctxKey);
  if (!tpl) return false;
  const props = {};
  for (const p of HEAD) props[p] = headProp(tpl, p);
  // A property every learned borrowed context writes whatever EDT has (TemplateType of Document.Template and
  // Report.Template) is written so here too: a borrowed common template has its TemplateType (2 of 2 in 59 extensions).
  const always = (p) => {
    const seen = learned.map(([, c]) => c.props?.[p]).filter(Boolean);
    return seen.length > 0 && seen.every((i) => i.ev && i.ev.with !== false && i.ev.without);
  };
  for (const p of own.xmlOrder) if (!HEAD.includes(p)) props[p] = always(p) ? { ...own.props[p], ev: { with: true, without: true } } : evidenceOnly(own.props[p]);
  const at = own.xmlOrder.indexOf('Comment');
  const xmlOrder = ['ObjectBelonging', ...own.xmlOrder.slice(0, at + 1), 'ExtendedConfigurationObject', ...own.xmlOrder.slice(at + 1)]
    .filter((p, i, a) => props[p] && a.indexOf(p) === i);
  const ps = [...new Set(learned.flatMap(([, c]) => (c.giOrder || []).filter((g) => g.startsWith('PS:'))))];
  const gi = { ...own.gi };
  for (const k of ps) gi[k] = stateMapping(ctxKey, k);
  rev[ctxKey + ADOPTED] = { ...own, n: 0, xmlOrder, props, gi, giOrder: [...(own.giOrder || []), ...ps], info: { ...own.info, empty: 1 } };
  return true;
}

function objectNode(ctxKey, kind, e, names, objRel, files) {
  const k = adoptedKey(ctxKey, e);
  const c = rev[k];
  const r = recordNodes(k, e);
  const inner = [...internalInfo(k, e, names), el('Properties', [], r.nodes)];
  const co = childObjects(ctxKey, e, names, objRel, files);
  if (co.length) inner.push(el('ChildObjects', [], co));
  else if (listsChildren(c)) inner.push(el('ChildObjects'));
  return el(kind, [['uuid', attrOf(e, 'uuid')]], inner);
}

function help(edt) {
  const h = kid(edt, 'help');
  if (!h) return null;
  return el('Help', [EXT_NS, XS, XSI, ['version', '2.20']], kids(h, 'pages').map((p) => text('Page', kid(p, 'lang')?.text ?? '')));
}

function descriptor(ctxKey, kind, e, objRel, files) {
  const nm = nameOf(e);
  const k = adoptedKey(ctxKey, e);
  const r = recordNodes(k, e);
  const info = k.endsWith(ADOPTED) ? internalInfo(k, e, [nm]) : [];
  const node = el(kind, [['uuid', attrOf(e, 'uuid')]], [...info, el('Properties', [], r.nodes)]);
  files.push({ path: `${objRel}/${kind}s/${nm}.xml`, data: serializeXml(el('MetaDataObject', MD_NS, [node])) });
  const h = help(e);
  if (h) files.push({ path: `${objRel}/${kind}s/${nm}/Ext/Help.xml`, data: serializeXml(h) });
}

/** A kind that has children in the dumps writes the empty list too; a kind without them has no such element. */
const listsChildren = (c) => { const { empty = 0, full = 0, none = 0 } = c?.co || {}; return empty ? empty >= none : full > 0 && !none; };

const PREDEF_CLASSES = new Set(['Catalog', 'ChartOfAccounts', 'ChartOfCharacteristicTypes', 'ChartOfCalculationTypes']);
const PREDEF_TYPE = { ChartOfCharacteristicTypes: 'PlanOfCharacteristicKindPredefinedItems', ChartOfCalculationTypes: 'CalculationTypePredefinedItems' };
const NESTED_ITEMS = { ChartOfAccounts: 'childItems' };

function predefined(cls, edt) {
  const pe = kid(edt, 'predefined');
  if (!pe) return null;
  const ctxKey = `${cls}.Predefined`;
  const borrowed = kid(edt, 'objectBelonging')?.text === 'Adopted';
  const item = (e) => {
    const nodes = [];
    const c = rev[ctxKey];
    const edtKids = kids(e);
    const order = c?.xmlOrder || [];
    for (const p of order) {
      const info = c.props[p];
      if (p === 'ChildItems' || p === 'ExtensionState') continue;
      if (cls === 'ChartOfAccounts' && (p === 'AccountingFlags' || p === 'ExtDimensionTypes')) {
        // A chart without extra dimensions (MaxExtDimensionCount 0, absent in EDT) has no ExtDimensionTypes in its items.
        if (p === 'ExtDimensionTypes' && !(+(kid(edt, 'maxExtDimensionCount')?.text || 0))) continue;
        nodes.push(accountsNode(p, e, edt)); continue;
      }
      const f = featureFor(ctxKey, p);
      const es = edtKids.filter((x) => x.local === f);
      if (!es.length) { if (info.def && !absentHere(info)) nodes.push(fromTemplate(info.def)); continue; }
      if (p === 'Code' && attrOf(es[0], 'type')) {
        const v = kid(es[0], 'value')?.text ?? '';
        const num = attrOf(es[0], 'type') === 'core:NumberValue';
        nodes.push(el('Code', num ? [['xsi:type', 'xs:decimal']] : [], [], v === '' ? undefined : v));
        continue;
      }
      nodes.push(...propNodes(ctxKey, p, info, es));
    }
    // An item of a borrowed object: its state in the extension (AdoptedCheck in the block; none kept for Native).
    // An account lists its flags and extra dimensions after it.
    if (borrowed) {
      const lists = nodes.findIndex((n) => cls === 'ChartOfAccounts' && (n.name === 'AccountingFlags' || n.name === 'ExtDimensionTypes'));
      nodes.splice(lists < 0 ? nodes.length : lists, 0, text('ExtensionState', kid(kid(e, 'extension') || { children: [] }, 'state')?.text ?? 'Native'));
    }
    const ch = kids(e, NESTED_ITEMS[cls] || 'content');
    if (ch.length) nodes.push(el('ChildItems', [], ch.map(item)));
    return el('Item', [['id', attrOf(e, 'id')]], nodes);
  };
  predefMode = true;
  const items = kids(pe, 'items').map(item);
  predefMode = false;
  return el('PredefinedData', [['xmlns', 'http://v8.1c.ru/8.3/xcf/predef'], ['xmlns:v8', 'http://v8.1c.ru/8.1/data/core'], XR, XS, XSI,
    ['xsi:type', PREDEF_TYPE[cls] || `${cls}PredefinedItems`], ['version', '2.20']], items);
}

/** Account flags list every flag of the chart; EDT keeps only the ones set. */
function accountsNode(p, e, edt) {
  const chart = `ChartOfAccounts.${objectName}`;
  const flags = (item, list, kind) => {
    const set = new Set(kids(item, kind === 'AccountingFlag' ? 'accountingFlags' : 'extDimensionAccountingFlags').map((x) => x.text));
    return kids(edt, list).map((f) => {
      const ref = `${chart}.${kind}.${nameOf(f)}`;
      return el('Flag', [['ref', ref]], [], set.has(ref) ? 'true' : 'false');
    });
  };
  if (p === 'AccountingFlags') {
    const fl = flags(e, 'accountingFlags', 'AccountingFlag');
    return fl.length ? el('AccountingFlags', [], fl) : el('AccountingFlags');
  }
  const ets = kids(e, 'extDimensionTypes');
  if (!ets.length) return el('ExtDimensionTypes');
  return el('ExtDimensionTypes', [], ets.map((x) => {
    const fl = flags(x, 'extDimensionAccountingFlags', 'ExtDimensionAccountingFlag');
    return el('ExtDimensionType', [['name', kid(x, 'characteristicType')?.text ?? '']], [
      text('Turnover', kid(x, 'turnover')?.text ?? 'false'), fl.length ? el('AccountingFlags', [], fl) : el('AccountingFlags'),
    ]);
  }));
}

function content(edt) {
  const cs = kids(edt, 'content');
  if (!cs.length) return null;
  const items = cs.map((c) => el('Item', [], [
    text('Metadata', kid(c, 'mdObject')?.text ?? ''), text('AutoRecord', kid(c, 'autoRecord')?.text ?? 'Deny'),
  ]));
  // An extension's plan: the items it changes (their block marks the object Extended) are listed again with State
  // Modify, as mdo.mjs exchangeContent reads them (БР_ОбменСБитрикс24 of AT, VKDoc of AT).
  const modified = cs.filter((c) => kid(kid(c, 'extension') || { children: [] }, 'mdObject')?.text === 'Extended');
  if (modified.length) {
    items.push(el('ExtensionProperty', [], modified.map((c) => el('Item', [], [
      text('Metadata', kid(c, 'mdObject')?.text ?? ''), text('State', 'Modify'),
    ]))));
  }
  return el('ExchangePlanContent', [EXT_NS, XR, XS, XSI, ['version', '2.20']], items);
}

/** AccumulationRegister <aggregates> -> Ext/Aggregates.xml: every register dimension, true where the aggregate uses it. */
function aggregates(edt, name) {
  const a = kid(edt, 'aggregates');
  if (!a) return null;
  const dims = kids(edt, 'dimensions').map((d) => kid(d, 'name')?.text ?? '');
  return el('AccumulationRegisterAggregates', [EXT_NS, ['xmlns:v8', 'http://v8.1c.ru/8.1/data/core'], XR, XS, XSI, ['version', '2.20']], kids(a, 'aggregates').map((g) => {
    const used = new Set(kids(g, 'dimensions').map((d) => d.text));
    return el('Aggregate', [['id', attrOf(g, 'id')]], [
      text('Use', kid(g, 'use')?.text ?? 'Auto'),
      text('Periodicity', kid(g, 'periodicity')?.text ?? 'Auto'),
      el('Dimensions', [], dims.map((d) => {
        const ref = `AccumulationRegister.${name}.Dimension.${d}`;
        return el('Dimension', [['ref', ref]], [], used.has(ref) ? 'true' : 'false');
      })),
    ]);
  }));
}

function picture(src, rel, edt) {
  const dir = path.join(src, ...rel.split('/').slice(0, -1));
  const f = fs.existsSync(dir) ? fs.readdirSync(dir).find((n) => /^Picture\.\w+$/.test(n)) : null;
  if (!f) return null;
  const tp = kid(edt, 'transparentPixel');
  const nodes = [text('xr:Abs', f), text('xr:LoadTransparent', tp ? 'true' : 'false')];
  if (tp) nodes.push(el('xr:TransparentPixel', [['x', kid(tp, 'x')?.text ?? '0'], ['y', kid(tp, 'y')?.text ?? '0']]));
  return el('ExtPicture', [EXT_NS, XR, XS, XSI, ['version', '2.20']], [el('Picture', [], nodes)]);
}

/** Converter entry: { src, rel } (rel = path of the .mdo relative to src) -> [{ path, data }]. */
export function mdoToXml({ src, rel }) {
  if (!rev) loadRev();
  const edt = parseXml(fs.readFileSync(path.join(src, ...rel.split('/')), 'utf8'));
  const cls = edt.local;
  objectName = kid(edt, 'name')?.text ?? '';
  // ExternalDataSources/<owner>/Tables/<table>/<table>.mdo: the owner names the generated types too.
  objectOwner = rel.split('/').length > 4 ? rel.split('/').slice(0, -2).filter((p, i) => i % 2).join('.') : null;
  srcRoot = src;
  targetFmt = projectFormat(src);
  useAnyRefOf(src);
  const parts = rel.split('/');
  const name = nameOf(edt);
  // Subsystems/A/Subsystems/B/B.mdo -> Subsystems/A/Subsystems/B.xml
  const objRel = parts.slice(0, -2).concat(name).join('/');
  const files = [];
  const thisNode = attrOf(edt, 'thisNode');
  const k = adoptedKey(cls, edt);
  const r = recordNodes(k, edt);
  const inner = [...internalInfo(k, edt, [name], thisNode), el('Properties', [], r.nodes)];
  const co = childObjects(cls, edt, [name], objRel, files);
  const c = rev[k];
  if (co.length) inner.push(el('ChildObjects', [], co));
  else if (listsChildren(c)) inner.push(el('ChildObjects'));
  const body = el(cls, [['uuid', attrOf(edt, 'uuid')]], inner);
  files.unshift({ path: `${objRel}.xml`, data: serializeXml(el('MetaDataObject', MD_NS, [body])) });
  const h = help(edt);
  if (h) files.push({ path: `${objRel}/Ext/Help.xml`, data: serializeXml(h) });
  if (PREDEF_CLASSES.has(cls)) {
    const p = predefined(cls, edt);
    if (p) files.push({ path: `${objRel}/Ext/Predefined.xml`, data: serializeXml(p) });
  }
  if (cls === 'ExchangePlan') {
    const x = content(edt);
    if (x) files.push({ path: `${objRel}/Ext/Content.xml`, data: serializeXml(x) });
  }
  if (cls === 'AccumulationRegister') {
    const x = aggregates(edt, name);
    if (x) files.push({ path: `${objRel}/Ext/Aggregates.xml`, data: serializeXml(x) });
  }
  if (cls === 'CommonPicture') {
    const x = picture(src, rel, edt);
    if (x) files.push({ path: `${objRel}/Ext/Picture.xml`, data: serializeXml(x) });
  }
  return files;
}
