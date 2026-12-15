// Configurator object descriptor (X.xml + folded parts) -> EDT .mdo.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseXml, qname } from '../v8-xml.mjs';
import { readFile } from './io.mjs';
import { el, serializeEdt } from './xml-write.mjs';
import { kids, kid, attrOf, lc, shapeOf, valueKey, recordProps, featureOf, VALUE_MAP } from './shape.mjs';
import { uiValue, colorDef } from './ui-values.mjs';
import { warn } from './warn.mjs';
import { borrowedRank } from './order-borrow.mjs';
import { adopted, baseObjectId, EXT_NS, EXT_SKIP, extFeature, extStateKey, hasNoPart, isExtType, isV85Extension, propertyStates, TYPE_PROPS, V85 } from './mdo-ext.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
let schema = null;
export function loadSchema(file = path.join(here, 'schema', 'mdo.json')) {
  schema = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  return schema;
}
/** The loaded schema (loaded on first use). */
export const mdoSchema = () => schema || loadSchema();

const NS = {
  xsi: 'http://www.w3.org/2001/XMLSchema-instance',
  core: 'http://g5.1c.ru/v8/dt/mcore',
  mdclass: 'http://g5.1c.ru/v8/dt/metadata/mdclass',
};

/** XML properties EDT does not keep at all. */
const DROP = {
  '@Picture': new Set(['LoadTransparent']),
};

const TYPED = {
  'xr:DesignTimeRef': 'core:ReferenceValue',
  'xs:string': 'core:StringValue',
  'xs:boolean': 'core:BooleanValue',
  'xs:decimal': 'core:NumberValue',
  'xs:dateTime': 'core:DateValue',
};
const EMPTY_TYPED = new Set(['', 'false']);

const PRIMITIVE = {
  'xs:string': 'String', 'xs:decimal': 'Number', 'xs:boolean': 'Boolean', 'xs:dateTime': 'Date',
  'xs:base64Binary': 'BinaryData',
};

/** Type names EDT spells differently (the 8.3.27 "any infobase reference" is AnyRef there). */
const TYPE_ALIAS = { AnyIBRef: 'AnyRef', FlowchartContextType: 'GraphicalSchema' };
/** Prefixed type names EDT spells differently. */
const QUALIFIED_ALIAS = {
  'v8:ValueListType': 'ValueList',
  'dcsset:SettingsComposer': 'DataCompositionSettingsComposer',
  // The platform type of input parameters is DataCompositionEditParameters in EDT (InfostartToolkit of конфигурация Г, 3 of 3).
  'dcscor:InputParameters': 'DataCompositionEditParameters',
};

// Canonical prefixes of namespaces a type name may come with under a generated prefix (d7p1:SettingsComposer).
const NS_PREFIX = {
  'http://v8.1c.ru/8.1/data-composition-system/settings': 'dcsset',
  'http://v8.1c.ru/8.1/data-composition-system/core': 'dcscor',
  'http://v8.1c.ru/8.1/data-composition-system/schema': 'dcssch',
};
/** Type text with a locally declared generated prefix replaced by the canonical one. */
function canonicalPrefix(c) {
  const m = /^(d\d+p\d+):(.+)$/.exec(c.text);
  if (!m) return c.text;
  const ns = c.nsmap?.[m[1]];
  return NS_PREFIX[ns] ? `${NS_PREFIX[ns]}:${m[2]}` : c.text;
}

function typeName(text) {
  if (PRIMITIVE[text]) return PRIMITIVE[text];
  if (QUALIFIED_ALIAS[text]) return QUALIFIED_ALIAS[text];
  const i = text.indexOf(':');
  const name = i < 0 ? text : text.slice(i + 1);
  // Data composition types carry the DataComposition prefix in EDT (dcsset:Filter -> DataCompositionFilter).
  if (/^dcs(set|cor|sch):/.test(text) && !name.startsWith('DataComposition')) return `DataComposition${name}`;
  // The object type of an external data processor or report is named after the object in EDT
  // (cfg:ExternalReportObject.R -> ExternalReport.R; AT: 507 of 507).
  const ext = EXTERNAL_OBJECT_TYPE.exec(name);
  if (ext) return `External${ext[1]}.${ext[2]}`;
  return TYPE_ALIAS[name] || name;
}
const EXTERNAL_OBJECT_TYPE = /^External(DataProcessor|Report)Object\.(.+)$/;

/** <Type> with v8:Type / qualifiers -> EDT <type>. */
export function convertType(f, x, { typeIdAsTypes = false } = {}) {
  const out = [];
  for (const c of kids(x)) {
    if (c.local === 'Type' || c.local === 'TypeSet') out.push(el('types', [], [], typeName(canonicalPrefix(c))));
    // Forms keep a type id among the types; a descriptor's type id is dropped by EDT (an empty type, УТП Казахстан).
    else if (c.local === 'TypeId') {
      if (typeIdAsTypes) out.push(el('types', [], [], c.text));
      else warn('loss', 'mdo-type-id', `${f} type id ${c.text}: EDT keeps an empty type`);
    }
    else if (c.local === 'StringQualifiers') {
      const q = [];
      const len = kid(c, 'Length')?.text;
      if (len && len !== '0') q.push(el('length', [], [], len));
      if (kid(c, 'AllowedLength')?.text === 'Fixed') q.push(el('fixed', [], [], 'true'));
      out.push(el('stringQualifiers', [], q));
    } else if (c.local === 'NumberQualifiers') {
      const q = [];
      const d = kid(c, 'Digits')?.text;
      const s = kid(c, 'FractionDigits')?.text;
      if (d && d !== '0') q.push(el('precision', [], [], d));
      if (s && s !== '0') q.push(el('scale', [], [], s));
      if (kid(c, 'AllowedSign')?.text === 'Nonnegative') q.push(el('nonNegative', [], [], 'true'));
      out.push(el('numberQualifiers', [], q));
    } else if (c.local === 'DateQualifiers') {
      const q = [];
      const fr = kid(c, 'DateFractions')?.text;
      if (fr && fr !== 'DateTime') q.push(el('dateFractions', [], [], fr));
      out.push(el('dateQualifiers', [], q));
    } else if (c.local === 'BinaryDataQualifiers') {
      const q = [];
      const len = kid(c, 'Length')?.text;
      if (len && len !== '0') q.push(el('length', [], [], len));
      if (kid(c, 'AllowedLength')?.text === 'Fixed') q.push(el('fixed', [], [], 'true'));
      out.push(el('binaryDataQualifiers', [], q));
    }
  }
  return [el(f, [], out)];
}

/** A value-typed XML element (xsi:type / nil) -> EDT core value object, or null. */
export function typedValue(f, x, state = {}) {
  if (attrOf(x, 'nil') === 'true') { state.xsi = true; return el(f, [['xsi:type', 'core:UndefinedValue']]); }
  const t = attrOf(x, 'type');
  if (t === 'v8:FixedArray') {
    state.xsi = true;
    return el(f, [['xsi:type', 'core:FixedArrayValue']], kids(x).map((v) => typedValue('values', v, state) || el('values', [], [], v.text)));
  }
  const ui = uiValue(f, x);
  if (ui) { state.xsi = true; return ui; }
  // An account type is a form-model value.
  // Active is the default and is not written.
  if (t === 'ent:AccountType') { state.xsi = true; state.form = true; return el(f, [['xsi:type', 'form:AccountTypeValue']], x.text === 'Active' ? [] : [el('value', [], [], x.text)]); }
  // An empty value list.
  if (t === 'xr:ValueList' && !x.children.length) { state.xsi = true; return el(f, [['xsi:type', 'core:ValueList']]); }
  // A standard period: the variant (Custom is the default) and the dates the dump writes.
  if (t === 'v8:StandardPeriod') {
    state.xsi = true;
    const ch = kids(x).filter((c) => !(c.local === 'variant' && c.text === 'Custom')).map((c) => el(c.local, [], [], c.text));
    return el(f, [['xsi:type', 'core:StandardPeriodValue']], [el('value', [], ch)]);
  }
  // A type description value holds a type description (possibly empty).
  if (t === 'v8:TypeDescription') { state.xsi = true; return el(f, [['xsi:type', 'core:TypeDescriptionValue']], convertType('value', x)); }
  // The comparison type system enumeration (a choice list of a filter form).
  if (t === 'ent:ComparisonType') { state.xsi = true; return el(f, [['xsi:type', 'core:SysEnumValue']], [el('value', [], [], `ComparisonType.${x.text}`)]); }
  // A data composition enumeration literal: DataCompositionComparisonType.Equal.
  if (t && /^dcs(cor|set|sch):/.test(t) && !x.children.length) {
    state.xsi = true;
    return el(f, [['xsi:type', 'core:SysEnumValue']], [el('value', [], [], `${typeName(t)}.${x.text}`)]);
  }
  const core = TYPED[t];
  if (!core) return null;
  state.xsi = true;
  const inner = EMPTY_TYPED.has(x.text) ? [] : [el('value', [], [], x.text)];
  return el(f, [['xsi:type', core]], inner);
}

/** Properties holding a value of any type (core value objects in EDT). */
const isValueProp = (local) => /(^v|V)alue$/.test(local);

/** The default of `prop` in contexts with the same tail as `ctxKey` (X.Attribute for Y.Attribute), when at least two agree. */
function siblingDefault(ctxKey, prop) {
  const i = ctxKey.indexOf('.');
  if (i < 0) return undefined;
  const tail = ctxKey.slice(i);
  const ds = new Set();
  let n = 0;
  for (const [k, s] of Object.entries(schema)) {
    if (k === ctxKey || !k.endsWith(tail) || k.indexOf('.') !== k.length - tail.length) continue;
    const d = s.defaults?.[prop];
    if (d !== undefined) { ds.add(d); n++; }
  }
  return ds.size === 1 && n >= 2 ? [...ds][0] : undefined;
}

/** Converts one XML property into EDT nodes (none when it holds the default). */
function convertProp(ctxKey, p, state) {
  if (DROP[ctxKey]?.has(p.local) || schema?.[ctxKey]?.never?.includes(p.local)) return [];
  // A context or property the learning corpus never had: its EDT name, place and defaults are guesses.
  // Languages are written inside Configuration.mdo by configuration.mjs (name, synonym, comment, code).
  if (schema && !schema[ctxKey] && ctxKey !== 'Language') warn('guess', 'mdo-unseen-context', ctxKey);
  else if (schema?.[ctxKey] && !p.attr && !schema[ctxKey].xmlOrder?.includes(p.local)) warn('guess', 'mdo-unseen-property', `${ctxKey} ${p.local}`);
  const f = featureOf(ctxKey, p.local);
  if (p.attr) return [el(f, [], [], p.value)];
  const x = p.el;
  const def = schema?.[ctxKey]?.defaults?.[p.local];
  const vk = valueKey(x);
  // The owner's TransformValues is a value, not the default of the other standard attributes (record()).
  if (def !== undefined && def === vk && !(ctxKey === '@StandardAttributes' && p.local === 'TypeReductionMode')) return [];
  // No default learned here: contexts of the same kind (a catalog's, a document's attribute) agreeing on one
  // decide, as a guess (Диаграммы 8.3.8: DataHistory DontUse of a characteristic types attribute).
  if (def === undefined && schema?.[ctxKey]?.xmlOrder?.includes(p.local) && siblingDefault(ctxKey, p.local) === vk) {
    warn('guess', 'mdo-default-from-siblings', `${ctxKey} ${p.local}=${vk}`);
    return [];
  }
  const map = VALUE_MAP[p.local];
  // 8.5 colors of palette colors and enum values: #RRGGBB -> ColorDef, pal:X -> ColorRef Palette.X.
  if (p.local === 'Color' && x.text && !x.children.length && !attrOf(x, 'type')) {
    state.xsi = true;
    const v = colorDef(x.text);
    return [el(f, v.attrs, v.children)];
  }
  // A value list of key-value pairs (headers of a WebSocket client): one <f><key/><value/></f> per item.
  if (attrOf(x, 'type') === 'xr:ValueList' && kids(x).length && kids(x).every((i) => attrOf(kid(i, 'Value'), 'type') === 'v8:KeyAndValue')) {
    return kids(x).map((i) => {
      const kv = kid(i, 'Value');
      return el(f, [], [el('key', [], [], kid(kv, 'Key')?.text ?? ''), el('value', [], [], kid(kv, 'Value')?.text ?? '')]);
    });
  }
  if (/^XDTO\w*Type$/.test(p.local) && x.text) {
    // A QName: prefix resolved against the descriptor's namespaces.
    const q = qname(x, x.text);
    return [el(f, [], [el('name', [], [], q.local), el('nsUri', [], [], q.ns)])];
  }
  if (p.local === 'XDTOPackages') {
    state.xsi = true;
    return kids(x).map((i) => {
      const v = kid(i, 'Value');
      const t = attrOf(v, 'type') === 'xr:MDObjectRef' ? 'core:ReferenceValue' : 'core:StringValue';
      return el(f, [['xsi:type', t]], [el('value', [], [], v?.text ?? '')]);
    });
  }
  if (isValueProp(p.local) && (attrOf(x, 'type') || attrOf(x, 'nil'))) {
    const v = typedValue(f, x, state);
    if (v) return [v];
    warn('guess', 'mdo-unknown-value-type', `${ctxKey} ${p.local} ${attrOf(x, 'type')}`);
  }
  switch (shapeOf(x)) {
    case 'nil': state.xsi = true; return [el(f, [['xsi:type', 'core:UndefinedValue']])];
    // An empty type description stays as an empty type.
    case 'empty': return p.local === 'Type' ? [el(f)] : def !== undefined ? [el(f, [], [], '')] : [];
    case 'text': return [el(f, [], [], map?.[x.text] ?? x.text)];
    case 'local': return kids(x).map((i) => el(f, [], [el('key', [], [], kid(i, 'lang').text), el('value', [], [], kid(i, 'content').text)]));
    case 'type': return convertType(f, x);
    case 'list': {
      // A nil item (xsi:nil, a broken form descriptor of ESD) is dropped by EDT.
      const items = kids(x).filter((i) => attrOf(i, 'nil') !== 'true');
      if (items.length < kids(x).length) warn('loss', 'mdo-nil-list-item', `${ctxKey} ${p.local}: EDT drops nil items`);
      return items.map((i) => el(f, [], [], map?.[i.text] ?? i.text));
    }
    case 'records': return kids(x).map((i) => record(`@${p.local}`, f, i, state));
    case 'record': return [record(`@${p.local}`, f, x, state)];
    default: return [];
  }
}

const propsOf = recordProps;

/** Learned orders of the contexts of the same kind: top-level classes, or the same nested kind (`*.TabularSection`). */
const siblingsCache = new Map();
function siblingOrders(ctxKey) {
  if (!siblingsCache.has(ctxKey)) {
    const kind = (k) => (k.includes('.') ? k.slice(k.indexOf('.')) : '');
    siblingsCache.set(ctxKey, Object.entries(schema || {}).filter(([k, e]) => k !== ctxKey && kind(k) === kind(ctxKey) && e?.edtOrder)
      .map(([, e]) => e.edtOrder));
  }
  return siblingsCache.get(ctxKey);
}

/**
 * Orders EDT children by the learned feature order of the context. A feature the context never had
 * takes its place from contexts of the same kind (order-borrow.mjs); failing that, one of the first
 * `fromXml` nodes (in the dump's order) follows its predecessor in the dump; the other unknown ones go last.
 */
function ordered(ctxKey, nodes, fromXml = 0) {
  const order = schema?.[ctxKey]?.edtOrder || [];
  const rank = new Map(order.map((n, i) => [n, i]));
  let prev = -1;
  const ranks = nodes.map((n, i) => {
    if (rank.has(n.name)) return (prev = rank.get(n.name));
    if (!order.length) return 1e6;
    const borrowed = borrowedRank(n.name, rank, siblingOrders(ctxKey));
    if (borrowed !== undefined) {
      warn('guess', 'mdo-unseen-order', `${ctxKey} ${n.name}: placed as in contexts of the same kind`);
      return (prev = borrowed + i * 1e-6);
    }
    if (i < fromXml && prev >= 0) {
      warn('guess', 'mdo-unseen-order', `${ctxKey} ${n.name}: placed after its predecessor in the dump`);
      return (prev += 1e-3);
    }
    return 1e6;
  });
  const out = nodes.map((n, i) => [n, i]).sort((a, b) => ranks[a[1]] - ranks[b[1]] || a[1] - b[1]).map(([n]) => n);
  // Two learned features never met in one object: their relative order is the merge's guess.
  const met = schema?.[ctxKey]?.met;
  if (met) {
    const names = [...new Set(out.map((n) => n.name).filter((n) => rank.has(n)))];
    for (let j = 1; j < names.length; j++) {
      for (let i = 0; i < j; i++) {
        const a = names[i], b = names[j];
        if (!met[b]?.includes(a) && !met[a]?.includes(b)) warn('guess', 'mdo-order-unseen-pair', `${ctxKey}: ${a} before ${b} never seen together`);
      }
    }
  }
  return out;
}

/**
 * In a borrowed object EDT writes only name, objectBelonging, producedTypes and synonym before the <extension> block
 * (1 020 borrowed objects of 152 extensions): a property never met with the block in one object goes after it
 * (an adopted style item's type, УНФ 8.5).
 */
const INFO_TEXTS = new Set(['BriefInformation', 'DetailedInformation', 'Copyright', 'VendorInformationAddress', 'ConfigurationInformationAddress']);
const BEFORE_EXTENSION = new Set(['name', 'objectBelonging', 'producedTypes', 'synonym']);
function afterExtension(ctxKey, out) {
  const at = out.findIndex((n) => n.name === 'extension');
  const met = schema?.[ctxKey]?.met || {};
  const moved = out.slice(0, at).filter((n) => !BEFORE_EXTENSION.has(n.name) && !met[n.name]?.includes('extension') && !met.extension?.includes(n.name));
  if (at < 0 || !moved.length) return out;
  const rest = out.filter((n) => !moved.includes(n));
  const i = rest.indexOf(out[at]) + 1;
  return [...rest.slice(0, i), ...moved, ...rest.slice(i)];
}

/** Records EDT stores as a typed object. */
const RECORD_TYPE = { '@Picture': 'core:PictureRef' };

/** `info`: the InternalInfo of the object whose Properties `x` are (property states of a borrowed object). */
function record(ctxKey, f, x, state, extra = [], info = null, inAdopted = false) {
  let props = propsOf(x);
  // EDT keeps the reduction mode of one standard attribute, the owner (Deny left out), and drops every other.
  if (ctxKey === '@StandardAttributes') {
    const owner = props.some((p) => p.attr && p.local === 'name' && p.value === 'Owner');
    props = props.filter((p) => p.local !== 'TypeReductionMode' || (owner && p.el.text !== 'Deny'));
  }
  const attrs = RECORD_TYPE[ctxKey] ? [['xsi:type', RECORD_TYPE[ctxKey]]] : [];
  if (attrs.length) state.xsi = true;
  if (adopted(props)) {
    const dropped = new Set(schema?.[ctxKey]?.ext?.dropped || []);
    const nodes = props.filter((p) => !isExtType(p) && p.local !== 'ExtendedConfigurationObject' && !dropped.has(p.local))
      // 8.5 marks the balance of an accounting register's resource nowhere and leaves the value out (states stand).
      .filter((p) => !(state.root && isV85Extension(state.root) && schema?.[ctxKey]?.ext?.state?.[p.local + V85] === '-' && schema[ctxKey].ext.state[p.local] !== '-'
        && !propertyStates(info).some((x) => x.property === p.local)))
      // A borrowed subscription without a source keeps the empty list; so does one whose source the extension adds to: EDT has
      // no place for the added types (its block says Extended), they stay in the kept dump.
      .flatMap((p) => (ctxKey === 'EventSubscription' && p.local === 'Source' && (!p.el.children.length || addedSource(p)) ? [el('source')] : convertProp(ctxKey, p, state)));
    const id = baseObjectId(props);
    if (id) attrs.push(['extendedConfigurationObject', id]);
    return el(f, attrs, afterExtension(ctxKey, ordered(ctxKey, [...nodes, extensionNode(ctxKey, props, info, state, 'ext', extra), ...extra], nodes.length)));
  }
  const nodes = props.flatMap((p) => convertProp(ctxKey, p, state));
  // An own child of a borrowed object (an attribute the extension adds): a block of its own, when EDT writes one.
  // An own enum value of a borrowed enum: a synonym block as an own tabular section's (VKDoc of AT; never learned).
  if (inAdopted && schema?.[ctxKey] && !schema[ctxKey].ownExt && ctxKey.endsWith('.EnumValue')) {
    schema[ctxKey].ownExt = { n: 0, type: 'mdclassExtension:MdObjectExtension', order: ['synonym'], state: { Synonym: 'Extended' } };
    warn('guess', 'mdo-ext-own-enum-value', `${ctxKey}: own value block as a tabular section's`);
  }
  // A context never seen as an own child takes the block of the most seen one of the same kind (an own tabular section of a
  // borrowed catalog and its attributes as a document's, an own attribute of a borrowed processor: ЦА_Взаимодействие of AT).
  const ownBlock = inAdopted && schema?.[ctxKey] ? (schema[ctxKey].ownExt ?? siblingExt(ctxKey, 'ownExt')) : null;
  const own = ownBlock?.type && ownBlock.type !== '-' ? extensionNode(ctxKey, props, info, state, 'ownExt') : null;
  return el(f, attrs, afterExtension(ctxKey, ordered(ctxKey, [...nodes, ...(own?.children.length ? [own] : []), ...extra], nodes.length)));
}

const addedSource = (p) => p.local === 'Source' && !!p.el && attrOf(p.el, 'type') === 'xr:ExtendedProperty';
/** The values of a type in several states, in the order EDT keeps their types. */
const TYPE_STATES = [['CheckValue', 'Checked'], ['ExtendValue', 'Extended'], ['NotifyValue', 'Notify']];
/** The qualifiers of one type description stand in this order, whichever state brought them (EDT import of an extended attribute). */
const QUALIFIERS = ['NumberQualifiers', 'StringQualifiers', 'DateQualifiers', 'BinaryDataQualifiers'];
/** <type> of a borrowed object -> <typeExtension>: its types, each with its state (checked, added, watched), and the qualifiers. */
function typeExtension(f, x, stated) {
  const several = attrOf(x, 'type') === 'xr:ExtendedProperty';
  const values = several ? TYPE_STATES.map(([v, s]) => [kid(x, v), s]).filter(([v]) => v) : [[x, stated === 'Notify' ? 'Notify' : 'Checked']];
  const isType = (c) => !/Qualifiers$/.test(c.local);
  const states = values.flatMap(([v, s]) => kids(v).filter(isType).map(() => s));
  const qualifiers = new Map(values.flatMap(([v]) => kids(v).filter((c) => !isType(c)).map((c) => [c.local, c])));
  // As a type description; the qualifiers as in <type>.
  const [t] = convertType(f, several ? { children: [...values.flatMap(([v]) => kids(v).filter(isType)), ...[...qualifiers.values()].sort((a, b) => QUALIFIERS.indexOf(a.local) - QUALIFIERS.indexOf(b.local))] } : x);
  let i = 0;
  t.children = t.children.map((c) => (c.name !== 'types' ? c : el('types', [], [el('state', [], [], states[i++] ?? 'Checked'), el('type', [], [], c.text)])));
  return t;
}

/**
 * The block of a context never seen borrowed, from the most seen context of the same kind (DataProcessor.Template
 * as Report.Template: УТ 11.6 extension).
 */
function siblingExt(ctxKey, which) {
  const kind = ctxKey.slice(ctxKey.lastIndexOf('.') + 1);
  if (kind === ctxKey) return undefined;
  const best = Object.keys(schema || {}).filter((k) => k !== ctxKey && k.endsWith(`.${kind}`) && k.split('.').length === ctxKey.split('.').length && schema[k][which])
    .sort((a, b) => (schema[b][which].n || 0) - (schema[a][which].n || 0))[0];
  if (best) warn('guess', 'mdo-ext-sibling-context', `${ctxKey}: block as in ${best}`);
  return best ? schema[best][which] : undefined;
}

/** The block's spelling of a feature unseen in this context, as any learned block writes it (tooltip, VKDoc of AT). */
let spellings;
function blockSpelling(f0) {
  if (!spellings) {
    spellings = new Map();
    for (const e of Object.values(schema || {})) for (const b of [e?.ext, e?.ownExt]) for (const n of b?.order || []) spellings.set(n.toLowerCase(), n);
  }
  return spellings.get(f0.toLowerCase()) ?? f0;
}

/** The block follows the object's own feature order: rank of the nearest feature before `name` there (hierarchyType after
 * hierarchical, РасширениеКонфигурации of AT). */
function objectPredecessor(order, name, rank) {
  // A type block (typeExtension) stands where the type does.
  const at = (n) => (order || []).findIndex((o) => o === n || `${o}Extension` === n);
  const i = at(name);
  if (i < 0) return undefined;
  const known = (j) => [order[j], `${order[j]}Extension`].find((n) => rank.has(n));
  let before, after;
  for (let j = i - 1; j >= 0 && before === undefined; j--) if (known(j)) before = rank.get(known(j));
  for (let j = i + 1; j < order.length && after === undefined; j++) if (known(j)) after = rank.get(known(j));
  // The block keeps its own order where the object's disagrees: just before the follower then (a document's numerator
  // before numberType, not after its list presentation: РасширениеКонфигурации of AT).
  if (before !== undefined && after !== undefined && before > after) return after - 1;
  if (before !== undefined) return before;
  // None before it: just before the nearest known one after it (numerator before numberType).
  for (let j = i + 1; j < order.length; j++) if (known(j)) return rank.get(known(j)) - 1;
  return undefined;
}

/** A feature the object's order lacks (never written by EDT there): its place in the order of another object kind that has
 * it, the most seen first (a document's numerator before numberType as a business process's, РасширениеКонфигурации of AT). */
function otherObjectPredecessor(ctxKey, name, rank) {
  const others = Object.entries(schema || {}).filter(([k, e]) => k !== ctxKey && !k.includes('.') && e?.edtOrder?.includes?.(name))
    .sort((a, b) => (b[1].n || 0) - (a[1].n || 0));
  for (const [, e] of others) { const r = objectPredecessor(e.edtOrder, name, rank); if (r !== undefined) return r; }
  return undefined;
}

/**
 * A default or auxiliary form the block never had: before the nearest known form that follows it in the object's order,
 * else after the nearest one before it, else last. Blocks keep forms apart from the object's order (a catalog's folder
 * forms first, a register's forms after its modules): РасширениеКонфигурации of AT.
 */
const FORM_FEATURE = /^(default|auxiliary)\w*Form$/;
const CONFIG_INTERFACE = { homePageWorkArea: 0.2, mainSectionCommandInterface: 0.4 };
function formPredecessor(order, name, rank) {
  if (!FORM_FEATURE.test(name)) return undefined;
  const i = (order || []).indexOf(name);
  if (i < 0) return undefined;
  for (let j = i + 1; j < order.length; j++) if (FORM_FEATURE.test(order[j]) && rank.has(order[j])) return rank.get(order[j]) - 1;
  for (let j = i - 1; j >= 0; j--) if (FORM_FEATURE.test(order[j]) && rank.has(order[j])) return rank.get(order[j]);
  return Math.max(...rank.values(), 0);
}

/** Rank of the nearest learned predecessor of `name` in any learned block order that has both. */
function blockPredecessor(name, rank) {
  for (const e of Object.values(schema || {})) for (const b of [e?.ext, e?.ownExt]) {
    const o = b?.order || [];
    const i = o.indexOf(name);
    for (let j = i - 1; j >= 0; j--) if (rank.has(o[j])) return rank.get(o[j]);
  }
  // First in a learned block (extendedConfigurationObject: Report.Template, Role): first here too (РасширениеКонфигурации of AT).
  for (const e of Object.values(schema || {})) for (const b of [e?.ext, e?.ownExt]) if (b?.order?.[0] === name) return -1;
  return undefined;
}

/** Is the form `Kind.Object.Form.Name` part of the extension's dump (its own or borrowed)? */
function formInExtension(state, ref) {
  const m = /^\w+\.[^.]+\.Form\.([^.]+)$/.exec(ref || '');
  return !!m && fs.existsSync(path.join(state.root, ...state.objRel.split('/'), 'Forms', `${m[1]}.xml`));
}

/** The <extension> block of a borrowed object (mdo-ext.mjs): the learned state of every property the dump writes. */
export function extensionNode(ctxKey, props, info, state, which = 'ext', extra = []) {
  if (!schema) loadSchema();
  const e = schema?.[ctxKey]?.[which] ?? siblingExt(ctxKey, which);
  if (!e) warn('guess', 'mdo-ext-unseen-context', `${ctxKey}: properties written as Checked`);
  const learned = e?.state || {};
  const v85 = state.root && isV85Extension(state.root);
  const standing = (k) => (v85 ? learned[k + V85] ?? learned[k] : learned[k] ?? learned[k + V85]);
  const stated = new Map(propertyStates(info).map((x) => [x.property, x.state]));
  const nodes = [];
  for (const p of props) {
    if (EXT_SKIP.has(p.local)) continue;
    // The block's spelling of the feature (tooltip for ToolTip), as learned.
    const f0 = extFeature(ctxKey, p);
    const f = (e?.order || []).find((n) => n.toLowerCase() === f0.toLowerCase()) ?? blockSpelling(f0);
    if (isExtType(p) && which === 'ext') { nodes.push(typeExtension(f, p.el, stated.get(p.local))); continue; }
    // An empty property whose empty form is unseen adds nothing: no state, not the filled one's (a subsystem's empty
    // Content, РасширениеКонфигурации of AT).
    const sk = extStateKey(p);
    // An empty numerator is a reference left unset: Checked as any other (РасширениеКонфигурации of AT, 2 of 2).
    let s = standing(sk) ?? (sk.endsWith('=') && e && p.local !== 'Numerator' && (standing(p.local) === 'Extended' || standing(p.local) === undefined) ? '-' : standing(p.local));
    // A filled synonym the context never had: the extension renames the object, Extended (РасширениеКонфигурации of AT).
    if (s === undefined && p.local === 'Synonym') s = 'Extended';
    // The 8.5 captions of an extension's configuration carry no state (УНФ 8.5, the only 8.5 extension seen).
    if (s === undefined && ctxKey === 'Configuration' && (p.local === 'Caption' || p.local === 'ShortCaption')) s = '-';
    // A filled information text has the state of an empty one, as Synonym, Vendor and Version (ESD of конфигурация В).
    if (s === undefined && ctxKey === 'Configuration' && INFO_TEXTS.has(p.local)) s = standing(`${p.local}=`);
    // An own child's block lists only what the extension changes (synonym, tooltip, choice form): an unseen one has none.
    // A filled property of an own child whose empty form is learned changes like its synonym: Extended (VKDoc of AT: a tooltip).
    if (s === undefined && which === 'ownExt' && standing(`${p.local}=`) !== undefined && extStateKey(p) !== `${p.local}=`) s = standing('Synonym') ?? 'Extended';
    if (s === undefined) { s = which === 'ownExt' ? '-' : 'Checked'; if (e) warn('guess', 'mdo-ext-unseen-property', `${ctxKey} ${p.local}: ${s}`); }
    // A default form the extension has (its own or a borrowed one) is Extended; one only the base has stays Checked
    // (РасширениеКонфигурации of AT).
    if (s === 'Checked' && /^Default\w*Form$/.test(p.local) && state.root && formInExtension(state, p.el?.text)) s = 'Extended';
    // A state the dump gives the property itself stands (Notify: the extension is told of the base object's change);
    // the configuration's own properties keep the usual one.
    if (addedSource(p)) s = 'Extended';
    else if (stated.has(p.local)) s = learned[`#${p.local}:${stated.get(p.local)}`] ?? (ctxKey === 'Configuration' ? s : stated.get(p.local));
    if (s === '-') continue;
    if (s === '<>') { warn('guess', 'mdo-ext-structured-state', `${ctxKey} ${p.local}: left out`); continue; }
    nodes.push(el(f, [], [], s));
  }
  for (const { property, state: xs } of propertyStates(info)) {
    if (TYPE_PROPS.has(property) || props.some((p) => p.local === property)) continue;
    if (ctxKey === 'Configuration' && state.root && hasNoPart(state.root, property)) continue;
    const own = learned[`#${property}:${xs}`], l = own !== undefined ? `${xs}=>${own}` : learned[`#${property}`];
    // EDT keeps no state of the ordinary application module (YAxUnit of конфигурация В: Extended in the dump, none in EDT).
    let s = own === undefined && xs === 'Notify' ? xs : l ? l.slice(l.indexOf('=>') + 2) : ctxKey === 'Configuration' && property === 'OrdinaryApplicationModule' ? '-' : xs;
    // The command interface of an extension's configuration is Extended when the dump has it (Ext/CommandInterface.xml:
    // ПодсистемыКлиента of конфигурация Г, ОбменИМ of конфигурация Б, 2 of 2); the state alone gives none. So is the main section's
    // (Ext/MainSectionCommandInterface.xml: ke of AT, 1 of 1).
    if (ctxKey === 'Configuration' && /^(Main(Section)?)?CommandInterface$/.test(property) && state.root && fs.existsSync(path.join(state.root, 'Ext', `${property}.xml`))) s = xs;
    if (!l) warn('guess', 'mdo-ext-unseen-property', `${ctxKey} state of ${property}: ${xs}`);
    if (s === '-' || s === '<>' || nodes.some((n) => n.name === lc(property))) continue;
    nodes.push(el(lc(property), [], [], s));
  }
  // Predefined items of a borrowed object are Extended, listed in InternalInfo or not (Битрикс24, НаборыУпаковок).
  if (extra.some((n) => n.name === 'predefined') && !nodes.some((n) => n.name === 'predefined')) nodes.push(el('predefined', [], [], 'Extended'));
  // A type the dump leaves out of a borrowed object (a command without a parameter type) is still an empty list.
  for (const f of e?.always || []) if (f.endsWith('Extension') && !nodes.some((n) => n.name === f)) nodes.push(el(f));
  // The rights of a borrowed role are Extended when the dump has them, named in the states or not (оз_ОтчетыЗакупок of конфигурация В).
  if (ctxKey === 'Role' && state.root && !nodes.some((n) => n.name === 'rights')
    && fs.existsSync(path.join(state.root, ...state.objRel.split('/'), 'Ext', 'Rights.xml'))) nodes.push(el('rights', [], [], 'Extended'));
  const rank = new Map((e?.order || []).map((n, i) => [n, i]));
  // An unseen feature follows the feature that precedes it in another learned block (tooltip after synonym, VKDoc of AT).
  for (const n of nodes) {
    if (!e || rank.has(n.name)) continue;
    // The synonym is a base feature: before everything, extendedConfigurationObject included.
    // The configuration's interface parts (files, absent from its feature order) follow its command interface:
    // home page, then main section (ke of AT).
    const cfgAt = ctxKey === 'Configuration' && CONFIG_INTERFACE[n.name] !== undefined && rank.has('commandInterface') ? rank.get('commandInterface') + CONFIG_INTERFACE[n.name] - 0.5 : undefined;
    const at = cfgAt ?? (n.name === 'synonym' ? -2.5 : formPredecessor(schema[ctxKey]?.edtOrder, n.name, rank) ?? objectPredecessor(schema[ctxKey]?.edtOrder, n.name, rank)
      ?? otherObjectPredecessor(ctxKey, n.name, rank) ?? blockPredecessor(n.name, rank));
    if (at !== undefined) rank.set(n.name, at + 0.5);
    warn('guess', 'mdo-ext-unseen-order', `${ctxKey} ${n.name}: ${at !== undefined ? 'placed as in another block' : 'placed last'}`);
  }
  const sorted = nodes.map((n, i) => [n, i]).sort((a, b) => (rank.get(a[0].name) ?? 1e6) - (rank.get(b[0].name) ?? 1e6) || a[1] - b[1]).map(([n]) => n);
  state.xsi = true;
  state.ext = true;
  const kind = ctxKey.slice(ctxKey.lastIndexOf('.') + 1);
  return el('extension', [['xsi:type', e?.type || `mdclassExtension:${kind}Extension`]], sorted);
}

/** GeneratedType category -> EDT producedTypes entry, where not `<lowerCamel>Type`. */
const CATEGORY = {
  TabularSection: 'objectType', TabularSectionRow: 'rowType', RoutePointRef: 'routePointRef',
  ExtDimensionTypes: 'extDimensionTypes', ExtDimensionTypesRow: 'extDimensionTypesRow',
  Characteristic: 'containerType', DefinedType: 'containerType', DimensionTables: 'dimensionTablesManagerType',
};
/** EDT writes produced types in its own feature order, not in the dump order. */
const CATEGORY_ORDER = ['Object', 'Ref', 'Selection', 'List', 'Manager', 'RecordSet', 'RecordKey', 'Record', 'RecordManager',
  'ExtDimensions', 'Recalcs', 'RoutePointRef', 'ExtDimensionTypes', 'ExtDimensionTypesRow',
  'DisplacingCalculationTypes', 'DisplacingCalculationTypesRow', 'BaseCalculationTypes', 'BaseCalculationTypesRow',
  'LeadingCalculationTypes', 'LeadingCalculationTypesRow', 'Characteristic', 'ValueManager', 'ValueKey',
  'TabularSection', 'TabularSectionRow', 'DefinedType'];
const CATEGORY_ORDER_BY_CLASS = { Sequence: ['Record', 'Manager', 'RecordSet'], Recalculation: ['Record', 'Manager', 'RecordSet'],
  Table: ['Ref', 'List', 'Object', 'Manager', 'RecordManager', 'RecordSet', 'Record', 'RecordKey'],
  Cube: ['Manager', 'List', 'RecordManager', 'RecordSet', 'Record', 'RecordKey', 'DimensionTables'], DimensionTable: ['Ref', 'List', 'Object', 'Manager'] };

function producedTypes(cls) {
  const info = kid(cls, 'InternalInfo');
  if (!info) return [];
  const order = CATEGORY_ORDER_BY_CLASS[cls.local] || CATEGORY_ORDER;
  const rank = (c) => { const i = order.indexOf(c); return i < 0 ? 1e3 : i; };
  const types = kids(info, 'GeneratedType')
    .map((g) => ({ g, cat: attrOf(g, 'category') }))
    .sort((a, b) => rank(a.cat) - rank(b.cat))
    .map(({ g, cat }) => el(CATEGORY[cat] || `${lc(cat)}Type`, [
      ['typeId', kid(g, 'TypeId')?.text || ''], ['valueTypeId', kid(g, 'ValueId')?.text || ''],
    ]));
  return types.length ? [el('producedTypes', [], types)] : [];
}

/** InternalInfo/ContainedObject (an external data processor or report) -> containedObjects, placed by the learned order. */
function containedObjects(cls) {
  const info = kid(cls, 'InternalInfo');
  return info ? kids(info, 'ContainedObject').map((c) => el('containedObjects', [['classId', kid(c, 'ClassId')?.text || ''], ['objectId', kid(c, 'ObjectId')?.text || '']])) : [];
}

export function helpNode(root, rel) {
  if (!rel) return [];
  const h = parseXml(readFile(root, rel).toString('utf8'));
  const pages = kids(h, 'Page').map((p) => el('pages', [], [el('lang', [], [], p.text)]));
  return pages.length ? [el('help', [], pages)] : [];
}

/** Child objects: by uuid inline, forms and templates from their descriptor files. */
function childObjects(ctxKey, cls, objRel, root, parts, state, inAdopted = false) {
  const co = kid(cls, 'ChildObjects');
  if (!co) return [];
  const here = inAdopted || adopted(propsOf(kid(cls, 'Properties') || { attrs: [], children: [] }));
  const partSet = new Set(parts);
  const out = [];
  for (const x of kids(co)) {
    const f = `${lc(x.local)}s`;
    if (x.local === 'Form' || x.local === 'Template') {
      const descRel = `${objRel}/${x.local}s/${x.text}.xml`;
      if (!partSet.has(descRel)) continue;
      const d = parseXml(readFile(root, descRel).toString('utf8'));
      const dc = d.children.find((k) => attrOf(k, 'uuid')) || d.children[0];
      const helpRel = `${objRel}/${x.local}s/${x.text}/Ext/Help.xml`;
      const extra = partSet.has(helpRel) ? helpNode(root, helpRel) : [];
      const node = record(`${ctxKey}.${x.local}`, f, kid(dc, 'Properties'), state, extra, kid(dc, 'InternalInfo'), here);
      node.attrs.unshift(['uuid', attrOf(dc, 'uuid')]);
      out.push(node);
      continue;
    }
    // A recalculation of a calculation register: its own descriptor Recalculations/R.xml, folded in as an object.
    if (x.local === 'Recalculation' && !attrOf(x, 'uuid')) {
      const descRel = `${objRel}/Recalculations/${x.text}.xml`;
      if (!partSet.has(descRel)) continue;
      const d = parseXml(readFile(root, descRel).toString('utf8'));
      const dc = d.children.find((k) => attrOf(k, 'uuid')) || d.children[0];
      const nested = childObjects(`${ctxKey}.Recalculation`, dc, objRel, root, parts, state, here);
      const node = record(`${ctxKey}.Recalculation`, 'recalculations', kid(dc, 'Properties'), state, [...producedTypes(dc), ...nested], kid(dc, 'InternalInfo'), here);
      node.attrs.unshift(['uuid', attrOf(dc, 'uuid')]);
      out.push(node);
      continue;
    }
    if (x.local === 'Subsystem' && !attrOf(x, 'uuid')) { out.push(el('subsystems', [], [], x.text)); continue; }
    // Tables, cubes and functions of an external data source are objects of their own: the source names them.
    if (cls.local === 'ExternalDataSource' && SOURCE_PART[x.local] && !attrOf(x, 'uuid')) {
      out.push(el(SOURCE_PART[x.local], [], [], `ExternalDataSource.${nameOf(objRel)}.${x.local}.${x.text}`));
      continue;
    }
    // A dimension table is an object of its own too: the cube names it.
    if (cls.local === 'Cube' && x.local === 'DimensionTable' && !attrOf(x, 'uuid')) {
      out.push(el('dimensionTables', [], [], `${cubeName(objRel)}.DimensionTable.${x.text}`));
      continue;
    }
    const xp = kid(x, 'Properties');
    const nested = childObjects(`${ctxKey}.${x.local}`, x, objRel, root, parts, state, here);
    const node = record(`${ctxKey}.${x.local}`, CHILD_NAME[`${ctxKey}.${x.local}`] || f, xp || { attrs: [], children: [] }, state, [...producedTypes(x), ...nested], kid(x, 'InternalInfo'), here);
    node.attrs.unshift(['uuid', attrOf(x, 'uuid')]);
    out.push(node);
  }
  return out;
}

/** Classes whose predefined code is a typed value in EDT; others keep plain text. */
const TYPED_CODE = new Set(['Catalog', 'ChartOfCalculationTypes']);
/** Element name of nested predefined items, where not `content`. */
const NESTED_ITEMS = { ChartOfAccounts: 'childItems' };

/** References of the flags set to true. */
const trueFlags = (x) => (x ? kids(x, 'Flag').filter((g) => g.text === 'true').map((g) => attrOf(g, 'ref')) : []);

/** Ext/Predefined.xml -> <predefined><items id="…">…</items></predefined>. */
function predefinedNode(ctxKey, cls, root, rel, state) {
  if (!rel) return [];
  const doc = parseXml(readFile(root, rel).toString('utf8'));
  const codeType = kid(kid(cls, 'Properties'), 'CodeType')?.text === 'Number' ? 'core:NumberValue' : 'core:StringValue';
  const item = (it, f) => {
    const props = recordProps(it).filter((p) => p.local !== 'id' && p.local !== 'ChildItems');
    const nodes = props.flatMap((p) => {
      if (p.local === 'Code' && p.el && TYPED_CODE.has(cls.local)) {
        // The code is a typed value; an empty string code still keeps <value></value>.
        state.xsi = true;
        const t = TYPED[attrOf(p.el, 'type')] || codeType;
        return [el('code', [['xsi:type', t]], [el('value', [], [], p.el.text)])];
      }
      // Account flags: only the set ones, by reference.
      if (p.local === 'AccountingFlags' && p.el) return trueFlags(p.el).map((r) => el('accountingFlags', [], [], r));
      if (p.local === 'ExtDimensionTypes' && p.el) {
        return kids(p.el, 'ExtDimensionType').map((d) => el('extDimensionTypes', [], [
          el('characteristicType', [], [], attrOf(d, 'name') ?? ''),
          ...(kid(d, 'Turnover')?.text === 'true' ? [el('turnover', [], [], 'true')] : []),
          ...trueFlags(kid(d, 'AccountingFlags')).map((r) => el('extDimensionAccountingFlags', [], [], r)),
        ]));
      }
      // A predefined item of a borrowed object: its state in the extension (AdoptedCheck); an item the
      // extension adds (Native, the default) has no block.
      if (p.local === 'ExtensionState' && p.el?.text === 'Native') return [];
      if (p.local === 'ExtensionState' && p.el) {
        state.xsi = true;
        state.ext = true;
        return [el('extension', [['xsi:type', 'mdclassExtension:PredefinedItemExtension']], [el('state', [], [], p.el.text)])];
      }
      // A characteristic kind without types (a folder) keeps an empty type.
      if (p.local === 'Type' && p.el && !p.el.children.length && cls.local === 'ChartOfCharacteristicTypes') return [el('type')];
      return convertProp(`${ctxKey}.Predefined`, p, state);
    });
    const ch = kid(it, 'ChildItems');
    const children = ch ? kids(ch, 'Item').map((c) => item(c, NESTED_ITEMS[cls.local] || 'content')) : [];
    return el(f, [['id', attrOf(it, 'id')]], ordered(`${ctxKey}.Predefined`, [...nodes, ...children]));
  };
  const items = kids(doc, 'Item').map((it) => item(it, 'items'));
  return items.length ? [el('predefined', [], items)] : [];
}

/** ExchangePlan Ext/Content.xml -> <content><mdObject/><autoRecord/></content> (Deny is the default). */
function exchangeContent(root, rel, state = {}) {
  if (!rel) return [];
  const doc = parseXml(readFile(root, rel).toString('utf8'));
  // An extension's plan: the items it changes (ExtensionProperty, State Modify) carry a block of their own (VKDoc of AT).
  const modified = new Set(kids(kid(doc, 'ExtensionProperty') || { children: [] }, 'Item')
    .filter((i) => kid(i, 'State')?.text === 'Modify').map((i) => kid(i, 'Metadata')?.text));
  return kids(doc, 'Item').map((i) => {
    const ar = kid(i, 'AutoRecord')?.text;
    const md = kid(i, 'Metadata')?.text ?? '';
    if (modified.has(md)) { state.xsi = true; state.ext = true; }
    return el('content', [], [
      el('mdObject', [], [], md),
      ...(ar && ar !== 'Deny' ? [el('autoRecord', [], [], ar)] : []),
      ...(modified.has(md) ? [el('extension', [['xsi:type', 'mdclassExtension:ExchangePlanContentItemExtension']], [el('mdObject', [], [], 'Extended')])] : []),
    ]);
  });
}

/** CommonPicture Ext/Picture.xml -> <transparentPixel> (zero coordinates omitted). */
function pictureExtras(root, rel) {
  if (!rel) return [];
  const doc = parseXml(readFile(root, rel).toString('utf8'));
  const tp = kid(kid(doc, 'Picture') || doc, 'TransparentPixel');
  if (!tp) return [];
  const xy = ['x', 'y'].map((n) => [n, attrOf(tp, n)]).filter(([, v]) => v && v !== '0').map(([n, v]) => el(n, [], [], v));
  return [el('transparentPixel', [], xy)];
}

/** AccumulationRegister Ext/Aggregates.xml -> <aggregates>: periodicity, the dimensions set to true; Use=Auto is the default. */
function aggregatesNode(root, rel, state) {
  if (!rel) return [];
  const doc = parseXml(readFile(root, rel).toString('utf8'));
  const items = kids(doc, 'Aggregate').map((a) => {
    const use = kid(a, 'Use')?.text;
    const dims = kids(kid(a, 'Dimensions') || { children: [] }, 'Dimension').filter((d) => d.text === 'true');
    return el('aggregates', [['id', attrOf(a, 'id')]], [
      ...(use && use !== 'Auto' ? [el('use', [], [], use)] : []),
      ...(kid(a, 'Periodicity') ? [el('periodicity', [], [], kid(a, 'Periodicity').text)] : []),
      ...dims.map((d) => el('dimensions', [], [], attrOf(d, 'ref'))),
    ]);
  });
  state.xsi = true;
  state.aggregates = true;
  return [el('aggregates', [['xsi:type', 'aggregates:AccumulationRegisterAggregates']], items)];
}

/** Parts of an external data source and their EDT features. */
const SOURCE_PART = { Table: 'tables', Cube: 'cubes', Function: 'functions' };
/** Child objects whose EDT feature is not `<lowerCamel>s`. */
const CHILD_NAME = { 'Table.Field': 'tableFields' };
const nameOf = (objRel) => objRel.slice(objRel.lastIndexOf('/') + 1);

/** A table, cube or function of an external data source names its source: ExternalDataSources/S/Tables/T. */
const cubeName = (objRel) => objRel.split('/').slice(1, 4).reduce((s, p, i) => (i === 1 ? `${s}.Cube` : `${s}.${p}`), 'ExternalDataSource');
/** A dimension table names its cube: ExternalDataSources/S/Cubes/C/DimensionTables/T. */
function parentDataSource(objRel) {
  const parts = objRel.split('/');
  if (parts[0] === 'ExternalDataSources' && parts[4] === 'DimensionTables') return [el('parentCube', [], [], cubeName(objRel))];
  if (parts[0] !== 'ExternalDataSources' || parts.length !== 4) return [];
  return [el('parentDataSource', [], [], `ExternalDataSource.${parts[1]}`)];
}

/** A nested subsystem names its parent: Subsystems/A/Subsystems/B -> Subsystem.A. */
function parentSubsystem(objRel) {
  const parts = objRel.split('/');
  if (parts[0] !== 'Subsystems' || parts.length < 4) return [];
  const chain = [];
  for (let i = 1; i < parts.length - 2; i += 2) chain.push(`Subsystem.${parts[i]}`);
  return [el('parentSubsystem', [], [], chain.join('.'))];
}

/** Converter entry: { root, rel, parts } -> .mdo bytes. */
export function xmlToMdo({ root, rel, parts = [] }) {
  if (!schema) loadSchema();
  const doc = parseXml(readFile(root, rel).toString('utf8'));
  const cls = doc.children.find((c) => attrOf(c, 'uuid')) || doc.children[0];
  const objRel = rel.slice(0, -4);
  const state = { xsi: false, root, objRel };
  const help = parts.find((p) => p === `${objRel}/Ext/Help.xml`);
  const predefined = parts.find((p) => p === `${objRel}/Ext/Predefined.xml`);
  const extra = [
    ...producedTypes(cls),
    ...containedObjects(cls),
    ...helpNode(root, help),
    ...predefinedNode(cls.local, cls, root, predefined, state),
    ...childObjects(cls.local, cls, objRel, root, parts, state),
    ...parentSubsystem(objRel),
    ...parentDataSource(objRel),
    ...exchangeContent(root, parts.find((p) => p === `${objRel}/Ext/Content.xml`), state),
    ...pictureExtras(root, parts.find((p) => p === `${objRel}/Ext/Picture.xml`)),
    ...aggregatesNode(root, parts.find((p) => p === `${objRel}/Ext/Aggregates.xml`), state),
  ];
  const body = record(cls.local, `mdclass:${cls.local}`, kid(cls, 'Properties'), state, extra, kid(cls, 'InternalInfo'));
  // core only when a value needs it (an extension block alone brings xsi, not core).
  const core = !state.ext || String(serializeEdt(body)).includes('"core:');
  const xmlns = state.xsi
    ? [['xmlns:xsi', NS.xsi], ...(state.aggregates ? [['xmlns:aggregates', 'http://g5.1c.ru/v8/dt/aggregates']] : []), ...(core ? [['xmlns:core', NS.core]] : []), ...(state.form ? [['xmlns:form', 'http://g5.1c.ru/v8/dt/form']] : []), ['xmlns:mdclass', NS.mdclass], ...(state.ext ? [['xmlns:mdclassExtension', EXT_NS]] : [])]
    : [['xmlns:mdclass', NS.mdclass]];
  const thisNode = kid(kid(cls, 'InternalInfo') || { children: [] }, 'ThisNode')?.text;
  const base = body.attrs.find(([k]) => k === 'extendedConfigurationObject');
  body.attrs = [...xmlns, ['uuid', attrOf(cls, 'uuid')], ...(base ? [base] : []), ...(thisNode ? [['thisNode', thisNode]] : [])];
  return serializeEdt(body);
}
