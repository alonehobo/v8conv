// Managed form: Ext/Form.xml -> Form.form, driven by the learned form schema.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseXml } from '../v8-xml.mjs';
import { readFile } from './io.mjs';
import { el, serializeEdt } from './xml-write.mjs';
import { kids, kid, attrOf, lc, shapeOf } from './shape.mjs';
import { convertType, typedValue } from './mdo.mjs';
import { warn } from './warn.mjs';
import { borrowedRank } from './order-borrow.mjs';
import { schemeFiles, renameSchemeCommands } from './form-scheme.mjs';
import { formFeature, formProps } from './form-names.mjs';
import { colorDef, fontDef, borderDef } from './ui-values.mjs';
import { attributeTypes, setBaseDataPaths, typeKeyOf } from './form-types.mjs';
import { isDcsRecord, dcsItem } from './form-dcs.mjs';
import { formFiles, splitBaseForm } from './form-files.mjs';
import { chartFiles } from './form-chart.mjs';
import { plannerFiles } from './form-planner.mjs';
import { compatNum, externalDumpMode, formatFor, formatOfXml, modeKeyNum, pickMode, projectModeNum, isFormat85 } from './modes.mjs';

let attrTypes = new Map();

const here = path.dirname(fileURLToPath(import.meta.url));
let schema = null;
let schemaFile = null;
/**
 * schema/form.json: learned on configurations; schema/form-ext.json: on them and on configuration extensions,
 * for an extension's forms (a borrowed form keeps fewer defaults: no commandName 0, ERP 2.5 keeps it).
 */
/**
 * The schema of a project's forms. schema/form-obj.json: on configurations and on EDT's import of external data
 * processors and reports, which keeps fewer properties (ShowCommandBar never, WindowOpeningMode not always): learned
 * into form.json they became defaults of every configuration form and dropped LockOwner from 732 forms of БСП.
 */
export function formSchemaFile(extension, external) {
  const f = (n) => path.join(here, 'schema', n);
  if (external && fs.existsSync(f('form-obj.json'))) return f('form-obj.json');
  return extension && fs.existsSync(f('form-ext.json')) ? f('form-ext.json') : f('form.json');
}

export function loadFormSchema(file = path.join(here, 'schema', 'form.json')) {
  schemaFile = file;
  schema = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  learnedModes = new Set();
  JSON.stringify(schema, (k, v) => { if (/^\d+\.\d+\/\d+\.\d+\.\d+$/.test(k)) learnedModes.add(modeKeyNum(k)); return v; });
  return schema;
}

const STRUCT = new Set(['ChildItems', 'ContextMenu', 'ExtendedTooltip', 'AutoCommandBar', 'SearchStringAddition',
  'ViewStatusAddition', 'SearchControlAddition', 'Events', 'Attributes', 'Commands', 'Parameters', 'Columns',
  'CommandInterface', 'ConditionalAppearance', 'Settings', 'ListSettings', 'Table']);
/** Events never seen in the learned forms, placed by single observations. */
const UNSEEN_EVENT_PLACE = { ValueChoice: 'ext' };
const COMPANION = { ContextMenu: 'contextMenu', ExtendedTooltip: 'extendedTooltip', AutoCommandBar: 'autoCommandBar',
  SearchStringAddition: 'searchStringAddition', ViewStatusAddition: 'viewStatusAddition', SearchControlAddition: 'searchControlAddition',
  Table: 'autoTable' }; // a chart field's own table

function itemKey(x) {
  const t = kid(x, 'Type')?.text;
  return t && /^(Button|UsualGroup|Popup|LabelDecoration|PictureDecoration|ButtonGroup)$/.test(x.local) ? `${x.local}[${t}]` : x.local;
}

// A language repeated in a localized string is one map entry in EDT: first position, last text.
const local = (f, x) => {
  const m = new Map();
  for (const i of kids(x)) m.set(kid(i, 'lang')?.text ?? '', kid(i, 'content')?.text ?? '');
  return [...m].map(([k, v]) => el(f, [], [el('key', [], [], k), el('value', [], [], v)]));
};

/** Adjustable boolean (xr:Common + per-role xr:Value) -> EDT common/for records. */
function adjustable(f, p) {
  const inner = [];
  if (kid(p, 'Common')?.text === 'true') inner.push(el('common', [], [], 'true'));
  for (const r of kids(p, 'Value')) {
    // A value for a removed role (name="") is dropped by EDT (Аптека).
    if (!attrOf(r, 'name')) { warn('loss', 'form-role-without-name', `${f}: EDT drops a value for a role without a name`); continue; }
    inner.push(el('for', [], [...(r.text === 'true' ? [el('value', [], [], 'true')] : []), el('role', [], [], attrOf(r, 'name'))]));
  }
  return el(f, [], inner);
}

/** Enumeration literal written lower-camel by the Configurator (useIfNecessary -> UseIfNecessary). */
const enumCase = (t) => (/^[a-z]+[A-Z][A-Za-z]*$/.test(t) ? t[0].toUpperCase() + t.slice(1) : t);

/** Data path as EDT keeps it: without a leading ~ and without the alternative after ~. */
const dataPath = (t) => {
  // The Configurator marks a path it could not resolve with ~; EDT does not keep the mark.
  if (t.includes('~')) warn('loss', 'form-unresolved-path', 'EDT drops the ~ mark of an unresolved data path');
  return t.replace(/^~/, '').split('~')[0];
};

const plainAction = (p) => p.local === 'Action' && !p.children.length;

/** One XML property -> EDT nodes. */
function value(f, p) {
  if (p.children.length && kid(p, 'Common')) return [adjustable(f, p)];
  if (p.local === 'AdditionSource') return [el('source', [], [], kid(p, 'Item')?.text ?? '')];
  if (p.local === 'Action' && !p.children.length) {
    // A command of a borrowed form the extension handles Before / After / instead of (Override) the base one.
    const call = attrOf(p, 'callType');
    const handler = (q, c) => el('handlers', [], [el('name', [], [], q.text), ...(c === 'Before' ? [] : [el('callType', [], [], c)])]);
    if (call) return [el(f, [['xsi:type', 'form:FormExtensionCommandHandlerContainer']], (p.calls ?? [p]).map((q) => handler(q, attrOf(q, 'callType'))))];
    return [el(f, [['xsi:type', 'form:FormCommandHandlerContainer']], [el('handler', [], [el('name', [], [], p.text)])])];
  }
  if (/DataPath$/.test(p.local) && !p.children.length) {
    return [el(f, [['xsi:type', 'form:DataPath']], [el('segments', [], [], dataPath(p.text))])];
  }
  if (isDcsRecord(p)) {
    // A field declaring the schema namespace itself (a form whose root lacks it, compatibility 8.3.16): EDT drops it
    // (12 of 12, ESD of конфигурация В).
    if (p.nsmap?.dcssch && !p.parent?.nsmap?.dcssch) {
      warn('loss', 'form-dcs-local-namespace', `${kid(p, 'dataPath')?.text ?? p.local}: EDT drops a schema record declaring its own namespace`);
      return [];
    }
    return [dcsItem(p)];
  }
  if (!p.children.length && p.text !== '' && !p.text.trim() && !attrOf(p, 'type')) return [];
  if (attrOf(p, 'nil') === 'true') return [el(f, [['xsi:type', 'core:UndefinedValue']])];
  if (p.local === 'Border' && attrOf(p, 'width') !== undefined) { const b = borderDef(p); return [el(f, b.attrs, b.children)]; }
  // A style border: ref="style:ControlBorder" -> Style.ControlBorder.
  if (p.local === 'Border' && /^style:/.test(attrOf(p, 'ref') ?? '')) {
    return [el(f, [['xsi:type', 'core:BorderRef']], [el('border', [], [], `Style.${attrOf(p, 'ref').slice(6)}`)])];
  }
  // An embedded picture lives in a file of its own; the form keeps an empty picture object.
  if (/Picture$/.test(p.local) && kid(p, 'Abs')) {
    // The transparent pixel keeps its non-zero coordinates.
    const tp = kid(p, 'TransparentPixel');
    const xy = tp ? ['x', 'y'].map((n) => [n, attrOf(tp, n)]).filter(([, v]) => v && v !== '0').map(([n, v]) => el(n, [], [], v)) : [];
    return [el(f, [['xsi:type', 'form:FormPicture']], tp ? [el('transparentPixel', [], xy)] : [])];
  }
  if (p.local === 'MobileDeviceCommandBarContent') return kids(p, 'Item').map((i) => el(f, [], [typedValue('value', kid(i, 'Value')) || el('value', [], [], kid(i, 'Value')?.text ?? '')]));
  if (/Picture$/.test(p.local) && kid(p, 'Ref')) return [el(f, [['xsi:type', 'core:PictureRef']], [el('picture', [], [], kid(p, 'Ref').text)])];
  if (p.local === 'ChoiceList') return kids(p, 'Item').map(choiceItem);
  // The form scale is a double in EDT.
  if (p.local === 'Scale' && /^\d+$/.test(p.text ?? '')) return [el(f, [], [], `${p.text}.0`)];
  if (p.local === 'Type' && (!p.children.length || kids(p).every((c) => c.local === 'TypeId'))) return [el(f)];
  if (attrOf(p, 'type') === 'xr:MDObjectRef' && !p.children.length) return [el(f, [['xsi:type', 'core:ReferenceValue']], [el('value', [], [], p.text)])];
  if (attrOf(p, 'type') && !p.children.length && /Value$|^(AssociatedTableElementId|Parameter)$/.test(p.local)) { const t = typedValue(f, p); if (t) return [t]; }
  // A button parameter of a type description (CreateByParameter).
  if (p.local === 'Parameter' && attrOf(p, 'type') === 'v8:TypeDescription') return [typedValue(f, p)];
  if (p.local === 'TypeLink') return [typeLink(f, p)];
  if (p.local === 'ChoiceParameters') return kids(p).map(choiceParameter);
  if (p.local === 'ChoiceParameterLinks') return kids(p).map(choiceLink);
  // Older spelling of the children alignment: TitlesLeftDataAuto -> ItemsAutoTitlesLeft.
  const OLD_ALIGN = /^Titles(Left|Right)Data(\w+)$/;
  if (p.local === 'ChildrenAlign' && OLD_ALIGN.test(p.text)) return [el(f, [], [], p.text.replace(OLD_ALIGN, 'Items$2Titles$1'))];
  const HCV = { UseContentHeight: 'ByContent', UseHeightInFormRows: 'InFormRows', UseHeightInTableRows: 'InTableRows' };
  if (p.local === 'HeightControlVariant' && HCV[p.text]) return [el(f, [], [], HCV[p.text])];
  // EDT names the rectangle of the multiple values picture Square (the oracle import, 8.3.27).
  if (p.local === 'MultipleValuePictureShape' && p.text === 'Rect') return [el(f, [], [], 'Square')];
  if (/ScrollBar$/.test(p.local) && p.text === 'true') return [el(f, [], [], 'ScrollAlways')];
  if (p.local === 'UseAlways' || p.local === 'Save') return kids(p).map((i) => el(f, [['xsi:type', 'form:DataPath']], [el('segments', [], [], dataPath(i.text))]));
  if (/Color$/.test(p.local) && !p.children.length && !/^(true|false)$/.test(p.text)) {
    const inner = colorDef(p.text);
    return [el(f, inner.attrs, inner.children)];
  }
  if (/Font$/.test(p.local) && attrOf(p, 'kind') !== undefined) {
    const inner = fontDef(p);
    return [el(f, inner.attrs, inner.children)];
  }
  if (p.local === 'CommandSet') return kids(p).map((c) => el('excludedCommands', [], [], c.text));
  switch (shapeOf(p)) {
    case 'local': return local(f, p);
    case 'type': return convertType(f, p, { typeIdAsTypes: true });
    case 'list': return kids(p).filter((i) => i.text !== '').map((i) => el(f, [], [], i.text)); // an empty item is not kept
    case 'empty': return [];
    // Old dumps spell scroll modes in lower case (use); EDT writes the enum literal.
    case 'text': return [el(f, [], [], /Scroll$/.test(p.local) && /^[a-z]+$/.test(p.text) ? p.text[0].toUpperCase() + p.text.slice(1) : enumCase(p.text))];
    default: return [el(f, [], record(p))];
  }
}

/** A design-time choice value, or a fixed array of them. */
function choiceValue(v) {
  if (attrOf(v, 'type') === 'v8:FixedArray') {
    return el('value', [['xsi:type', 'core:FixedArrayValue']], kids(v).map((i) => {
      const iv = kid(i, 'Value');
      const inner = [];
      const pr = kid(i, 'Presentation');
      if (pr && pr.children.length) inner.push(...local('presentation', pr));
      if (iv) inner.push(typedValue('value', iv) || el('value', [], [], iv.text));
      return el('values', [['xsi:type', 'form:FormChoiceListDesTimeValue']], inner);
    }));
  }
  return typedValue('value', v) || el('value', [], [], v.text);
}

/** Type link: the data path and the link item (0 is the default). */
function typeLink(f, p) {
  const out = [];
  const li = kid(p, 'LinkItem')?.text;
  if (li && li !== '0') out.push(el('linkItem', [], [], li));
  out.push(el('datapath', [['xsi:type', 'form:DataPath']], [el('segments', [], [], kid(p, 'DataPath')?.text ?? '')]));
  return el(f, [], out);
}

/** Choice parameter: name and a design-time value. */
function choiceParameter(it) {
  const v = kid(it, 'value');
  const out = [el('name', [], [], attrOf(it, 'name') ?? '')];
  if (v && attrOf(v, 'nil') === 'true') out.push(el('value', [['xsi:type', 'core:UndefinedValue']]));
  else if (v) {
    const inner = [];
    const pr = kid(v, 'Presentation');
    if (pr && pr.children.length) inner.push(...local('presentation', pr));
    const iv = kid(v, 'Value');
    if (iv) inner.push(choiceValue(iv));
    out.push(el('value', [['xsi:type', 'form:FormChoiceListDesTimeValue']], inner));
  } else if (kid(it, 'Value')) {
    out.push(choiceValue(kid(it, 'Value')));
  }
  return el('choiceParameters', [], out);
}

/** Choice parameter link: name, data path, and the change mode unless it is Clear. */
function choiceLink(l) {
  const out = [el('name', [], [], kid(l, 'Name')?.text ?? '')];
  const vc = kid(l, 'ValueChange')?.text;
  if (vc && vc !== 'Clear') out.push(el('changeMode', [], [], vc));
  out.push(el('datapath', [['xsi:type', 'form:DataPath']], [el('segments', [], [], kid(l, 'DataPath')?.text ?? '')]));
  return el('choiceParameterLinks', [], out);
}

/** Choice list item: presentation and a typed value (the check state 0 is not written). */
function choiceItem(it) {
  const v = kid(it, 'Value');
  const out = [];
  if (v && attrOf(v, 'type') === 'FormChoiceListDesTimeValue') {
    const pr = kid(v, 'Presentation');
    if (pr) out.push(...local('presentation', pr));
    const inner = kid(v, 'Value');
    if (inner) out.push(typedValue('value', inner) || el('value', [], [], inner.text));
    // A picture of the item (8.5 БСП): a picture reference.
    const pic = kid(v, 'Picture');
    if (pic && kid(pic, 'Ref')) out.push(el('picture', [['xsi:type', 'core:PictureRef']], [el('picture', [], [], kid(pic, 'Ref').text)]));
  } else if (v) out.push(typedValue('value', v) || el('value', [], [], v.text));
  const cs = kid(it, 'CheckState')?.text;
  if (cs && cs !== '0') out.push(el('checkState', [], [], cs));
  return el('choiceList', [], out);
}

/** Structured value (period …): lower-camel children; the default variant is not written. */
function record(p) {
  const out = [];
  for (const c of kids(p)) {
    if (c.local === 'variant' && c.text === 'Custom') continue;
    out.push(...value(lc(c.local), c));
  }
  return out;
}

/** Learned orders (`which`: itemOrder, extOrder) of the contexts of the same kind: the same companion (`*>ExtendedTooltip`) or the other items. */
const siblingsCache = new Map();
function siblingOrders(ctxKey, which) {
  const key = `${ctxKey}|${which}`;
  if (!siblingsCache.has(key)) {
    const kind = (k) => (k.includes('>') ? k.slice(k.lastIndexOf('>')) : k.includes('.') ? '.' : '');
    siblingsCache.set(key, Object.entries(schema).filter(([k, e]) => k !== ctxKey && kind(k) === kind(ctxKey) && e?.[which]).map(([, e]) => e[which]));
  }
  return siblingsCache.get(key);
}

/** Place (`item:feature` / `ext:feature`) of a property in contexts of the same kind, the most frequent; undefined when none had it. */
function siblingPlace(ctxKey, prop) {
  const votes = new Map();
  const kind = (k) => (k.includes('>') ? k.slice(k.lastIndexOf('>')) : k.includes('.') ? '.' : '');
  for (const [k, e] of Object.entries(schema)) {
    if (k === ctxKey || kind(k) !== kind(ctxKey) || !e?.place?.[prop]) continue;
    votes.set(e.place[prop], (votes.get(e.place[prop]) || 0) + 1);
  }
  if (!votes.size) return undefined;
  const place = [...votes].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0][0];
  warn('guess', 'form-unseen-place', `${ctxKey} ${prop}: ${place} as in contexts of the same kind`);
  return place;
}

/** No context of the same kind had it: the place most contexts give it, when this one has an extInfo (ESD: a search
 * string's BorderColor goes to extInfo, as in 15 of 20 contexts). */
function anyPlace(ctxKey, prop, s) {
  if (!s.ext || s.ext === '-') return undefined;
  const votes = new Map();
  for (const e of Object.values(schema)) if (e?.place?.[prop]) votes.set(e.place[prop], (votes.get(e.place[prop]) || 0) + 1);
  if (!votes.size) return undefined;
  const place = [...votes].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0][0];
  warn('guess', 'form-unseen-place', `${ctxKey} ${prop}: ${place} as in most contexts`);
  return place;
}

/**
 * Orders nodes by a learned feature order. With `ctxKey`, a feature the context never had takes its
 * place from contexts of the same kind (order-borrow.mjs, УТ 11.6: groupVerticalAlign of a button's
 * extended tooltip); without a verdict it goes last.
 */
const ranks = new WeakMap();
function ordered(order, nodes, ctxKey, which, fromXml = 0) {
  let rank = order && ranks.get(order);
  if (!rank) { rank = new Map((order || []).map((n, i) => [n, i])); if (order) ranks.set(order, rank); }
  const of = nodes.map((n, i) => {
    const r = rank.get(n.name);
    if (r !== undefined || !ctxKey || !order?.length) return r ?? 1e6;
    // EDT keeps such a feature before the property that follows it in the dump (УТ 11.6: groupHorizontalAlign
    // of a decoration's tooltip before groupVerticalAlign); failing that, as in contexts of the same kind.
    // Contexts of the same kind first (VKDoc of AT: a page tooltip's width after type, as in other tooltips).
    const borrowed = borrowedRank(n.name, rank, siblingOrders(ctxKey, which));
    const next = borrowed === undefined && i < fromXml ? nodes.slice(i + 1, fromXml).find((m) => rank.has(m.name)) : undefined;
    const b = next ? rank.get(next.name) - 0.5 : borrowed;
    if (b === undefined) return 1e6;
    warn('guess', 'form-unseen-order', `${ctxKey} ${n.name}: placed ${next ? `before ${next.name} as in the dump` : 'as in contexts of the same kind'}`);
    return b + i * 1e-6;
  });
  return nodes.map((n, i) => [n, i]).sort((a, b) => of[a[1]] - of[b[1]] || a[1] - b[1]).map(([n]) => n);
}

/** Learned JSON element -> writer node. */
const fromTree = (t) => el(t.name, t.attrs, (t.children || []).map(fromTree), t.text);

/** Form extInfo kind from the main attribute type (CatalogObject.X -> CatalogFormExtInfo). */
function formExt(x) {
  const attrs = kid(x, 'Attributes');
  const main = attrs && kids(attrs).find((a) => kid(a, 'MainAttribute')?.text === 'true');
  const t = main ? (kid(kid(main, 'Type') || { children: [] }, 'Type')?.text || '').replace(/^\w+:/, '').replace(/\..*$/, '') : '-';
  return schema.Form?.extByMain?.[t] ?? '-';
}

/** Converts one node (form, item, companion, attribute, command) by its context. */
const SCHEME_COMMANDS = { AlignLeft: 'AlignHLeft', AlignCenter: 'AlignHCenter', AlignRight: 'AlignHRight' };

function node(ctxKey, x, edtName, extKind) {
  if (!schema[ctxKey]) warn('guess', 'form-unseen-context', ctxKey);
  const s = schema[ctxKey] || {};
  const item = [];
  const ext = [];
  const set = new Set();
  const injectedNodes = new Set();
  const name = attrOf(x, 'name');
  const id = attrOf(x, 'id');
  if (name !== undefined) item.push(el('name', [], [], name === '' && edtName === 'autoCommandBar' ? 'FormCommandBar' : name));
  if (id !== undefined && !(id === '0' && ctxKey === 'Attribute')) item.push(el('id', [], [], id));
  // 8.5: EditMode=EnterOnInput with AutoEditMode=true is EDT's editMode Auto (БСП 3.2: 6338 of 6338).
  const extProps = []; // extInfo features of the dump's properties, a default value included
  const autoEdit = kids(x).some((c) => c.local === 'AutoEditMode' && c.text === 'true');
  const props = formProps(x);
  for (const [i, p] of props.entries()) {
    if (STRUCT.has(p.local)) continue;
    // The 2.21 dump repeats the server behavior of a field, EDT keeps it once.
    if (p.local === 'OnMainServerUnavalableBehavior' && props.findIndex((q) => q.local === p.local) < i) continue;
    // Handlers of an extension (Before, After, Override: one <Action callType> each, as the platform dumps them)
    // all go to one container.
    if (plainAction(p) && attrOf(p, 'callType')) {
      const actions = props.filter(plainAction);
      if (actions.length > 1 && actions.every((q) => attrOf(q, 'callType'))) {
        if (actions[0] !== p) continue;
        p.calls = actions;
      }
    }
    // Otherwise a command keeps one handler: of repeated Action elements EDT takes the last (AT: a handler of an
    // extension left beside the main one), the others are lost.
    if (!p.calls && plainAction(p) && props.slice(i + 1).some(plainAction)) {
      warn('loss', 'form-repeated-action', `${ctxKey} ${name ?? ''}: ${p.text}`);
      continue;
    }
    if (autoEdit && p.local === 'AutoEditMode') continue;
    // The table of a Gantt chart field has the field's data path; EDT keeps none (form-rev.mjs ganttTablePaths).
    if (p.local === 'DataPath' && ctxKey.endsWith('GanttChartField>Table')) {
      if (p.text !== (kid(x.parent, 'DataPath')?.text ?? '')) warn('loss', 'form-gantt-table-path', `${name}: EDT keeps no data path of the table, the field's is written back`);
      continue;
    }
    // 8.5: a table's ShowCommandBar=auto is EDT's showCommandBarNeedDereferenced (БСП 3.2: 262 of 262).
    if (p.local === 'ShowCommandBar' && p.text === 'auto' && ctxKey === 'Table') { set.add('showcommandbar'); item.push(el('showCommandBarNeedDereferenced', [], [], 'true')); continue; }
    if (autoEdit && p.local === 'EditMode' && p.text === 'EnterOnInput') { set.add('editmode'); item.push(el('editMode', [], [], 'Auto')); continue; }
    if (p.local === 'Type' && s.type && s.type !== '-' && !kids(p).length) continue; // item kind, written from the schema
    // A property the context never had takes its place from contexts of the same kind (УТ 11.6: a decoration
    // tooltip's BackColor goes to extInfo as in a label's tooltip).
    const unseen = !!schema[ctxKey]?.seen && !schema[ctxKey].seen.includes(p.local);
    const place = s.place?.[p.local] ?? (unseen ? siblingPlace(ctxKey, p.local) ?? anyPlace(ctxKey, p.local, s) : undefined);
    // A property the learning corpus never had here: its EDT feature and place are guesses.
    if (unseen) warn('guess', 'form-unseen-property', `${ctxKey} ${p.local}`);
    const where = place ? place.split(':')[0] : 'item';
    const f = place ? place.split(':')[1] : formFeature(ctxKey, p.local);
    set.add(f.toLowerCase());
    if (where === 'ext') extProps.push(f);
    if (s.emfDefault?.[p.local] !== undefined && s.emfDefault[p.local] === p.text && !p.children.length) continue;
    // A graphical scheme field names the horizontal alignment commands AlignH* in EDT (ЗУП КОРП).
    if (p.local === 'CommandSet' && ctxKey.startsWith('GraphicalSchemaField')) {
      (where === 'ext' ? ext : item).push(...kids(p).map((c) => el('excludedCommands', [], [], SCHEME_COMMANDS[c.text] ?? c.text)));
      continue;
    }
    (where === 'ext' ? ext : item).push(...value(f, p));
  }
  // Nodes of the dump's properties, in its order: an unknown feature is placed by its neighbours among them.
  const fromXmlItem = item.length;
  const fromXmlExt = ext.length;
  // extInfo properties of an item whose type gives no extInfo: EDT makes the one kind the context has (the oracle:
  // a table without a dynamic list keeps AutoRefresh in DynamicListTableExtInfo, 17 of 17); else they were lost silently.
  if (!extKind && extProps.length && (s.extByType?.[typeKeyOf(x, attrTypes)] ?? s.ext ?? '-') === '-') {
    const kinds = [...new Set(Object.values(s.extByType || {}).filter((k) => k !== '-'))];
    if (kinds.length === 1) extKind = kinds[0];
    else warn('drop', 'form-ext-without-kind', `${ctxKey} ${name ?? ''}: ${extProps.join(', ')}`);
  }
  // Attribute settings go to extInfo: a type description (value list items), or a record (dynamic list …).
  const st = kid(x, 'Settings');
  const stType = st && attrOf(st, 'type');
  const itemType = () => { const t = convertType('itemValueType', st, { typeIdAsTypes: true }); return t.length ? t : [el('itemValueType')]; };
  const settings = stType === 'v8:TypeDescription' ? itemType()
    : stType === 'DynamicList' ? node(`${ctxKey}.Settings[${stType}]`, st, 'extInfo').children
    : ctxKey === 'Attribute' && typeKeyOf(x, attrTypes) === 'ValueListType' && kids(kid(x, 'Type')).length === 1 ? [el('itemValueType')] : [];
  for (const n of settings) set.add(n.name.toLowerCase());
  ext.push(...settings);
  // Learned constants; where compatibility modes disagree, the nearest mode decides.
  for (const [k, v, where, feature] of injectedOf(s)) {
    if (set.has(feature)) continue;
    // An extInfo feature exists only in the kinds of extInfo it was seen in.
    if (where === 'ext' && s.injectExt?.[k] && !s.injectExt[k].includes(extKind ?? s.extByType?.[typeKeyOf(x, attrTypes)] ?? s.ext ?? '-')) continue;
    const n = fromTree(v);
    injectedNodes.add(n);
    (where === 'ext' ? ext : item).push(n);
  }
  // A document form without RepostOnWrite reposts on write: EDT writes true (fo-test); other forms have no such default.
  if (ctxKey === 'Form' && !set.has('repostonwrite') && !ext.some((n) => n.name === 'repostOnWrite') && (extKind ?? s.ext) === 'form:DocumentFormExtInfo') {
    ext.push(el('repostOnWrite', [], [], 'true'));
  }
  // Event handlers, item level or extInfo per event.
  const ev = kid(x, 'Events');
  if (ev) {
    for (const e of kids(ev, 'Event')) {
      const evName = attrOf(e, 'name');
      // An extension's handler of a borrowed form's event runs Before (the default, not written) / After / instead of (Override) the base one.
      const call = attrOf(e, 'callType');
      const h = call
        ? el('handlers', [['xsi:type', 'form:EventHandlerExtension']], [el('event', [], [], evName), el('name', [], [], e.text), ...(call === 'Before' ? [] : [el('callType', [], [], call)])])
        : el('handlers', [], [el('event', [], [], evName), el('name', [], [], e.text)]);
      let place = s.place?.[`event:${evName}`];
      // Unseen in the learned corpus: ValueChoice of an object form is an extInfo event (ESD of конфигурация В, 1 of 1).
      if (!place && s.place) {
        place = UNSEEN_EVENT_PLACE[evName] ?? 'item';
        warn('guess', 'form-unseen-event', `${ctxKey} ${evName}: placed in ${place === 'ext' ? 'extInfo' : 'the item'}`);
      }
      (place === 'ext' ? ext : item).push(h);
    }
  }
  const cols = kid(x, 'Columns');
  if (cols && /^(Attribute|Parameter)$/.test(ctxKey)) {
    for (const c of kids(cols)) {
      if (c.local === 'AdditionalColumns') {
        // Columns added to a table of the main attribute: the table path, then its columns.
        item.push(el('additionalColumns', [], [
          el('tablePath', [['xsi:type', 'form:DataPath']], [el('segments', [], [], attrOf(c, 'table') ?? '')]),
          ...kids(c).map((k) => node(`${ctxKey}.Column`, k, 'columns')),
        ]));
      } else item.push(node(`${ctxKey}.Column`, c, 'columns'));
    }
  }
  for (const [tag, f] of Object.entries(COMPANION)) {
    const c = kid(x, tag);
    // A companion EDT keeps in extInfo (a chart's table, a PDF field's view status) goes there.
    const inExt = f === 'autoTable' || (s.extOrder?.includes(f) && !s.itemOrder?.includes(f));
    // A chart's own table bound to the chart's data path keeps no path of its own.
    let own = c && f === 'autoTable' && kid(c, 'DataPath')?.text === kid(x, 'DataPath')?.text
      ? { ...c, children: c.children.filter((k) => k.local !== 'DataPath') } : c;
    // EDT keeps no visibility of an extended tooltip (none in 11 422 AT forms; YAxUnit of конфигурация В writes it).
    if (c && f === 'extendedTooltip' && c.children.some((k) => k.local === 'Visible' || k.local === 'Enabled')) {
      warn('loss', 'form-tooltip-visibility', `${attrOf(c, 'name')}: EDT drops Visible / Enabled of an extended tooltip`);
      own = { ...c, children: c.children.filter((k) => k.local !== 'Visible' && k.local !== 'Enabled') };
    }
    if (c) (inExt ? ext : item).push(node(`${ctxKey}>${tag}`, own, f));
  }
  const ci = kid(x, 'ChildItems');
  if (ci) {
    // Command bar children live under the bar itself; other children under the item.
    for (const ch of kids(ci)) item.push(node(itemKey(ch), ch, 'items'));
  }
  if (s.type && s.type !== '-') item.push(el('type', [], [], s.type));
  const byType = s.extByType?.[typeKeyOf(x, attrTypes)];
  const extType = extKind ?? byType ?? s.ext;
  // A learned constant never doubles an element the XML produced (autoTable, source …).
  const dedupe = (list) => { for (let i = list.length - 1; i >= 0; i--) if (injectedNodes.has(list[i]) && list.some((o) => o !== list[i] && o.name === list[i].name)) list.splice(i, 1); };
  dedupe(item);
  dedupe(ext);
  if (extType && extType !== '-') item.push(el('extInfo', [['xsi:type', extType]], ordered(s.extOrder, ext, ctxKey, 'extOrder', fromXmlExt)));
  const attrs = s.xsi && s.xsi !== '-' ? [['xsi:type', s.xsi]] : [];
  return el(edtName, attrs, ordered(s.itemOrder, item, ctxKey, 'itemOrder', fromXmlItem));
}

/** Form command interface: navigation panel and command bar records. */
function commandInterface(x) {
  const ci = kid(x, 'CommandInterface');
  const part = (tag, f) => {
    const p = ci && kid(ci, tag);
    return el(f, [], (p ? kids(p) : []).map((it) => {
      const r = [el('command', [], [], kid(it, 'Command')?.text ?? '')];
      const type = kid(it, 'Type')?.text;
      if (type && type !== 'Auto') r.push(el('type', [], [], type));
      const attr = kid(it, 'Attribute')?.text;
      if (attr && type && type !== 'Auto') r.push(el('commandParameter', [['xsi:type', 'form:DataPath']], [el('segments', [], [], dataPath(attr))]));
      const group = kid(it, 'CommandGroup')?.text;
      const index = kid(it, 'Index')?.text;
      if (group) r.push(el('group', [], [], group));
      if (group || index) r.push(el('index', [], [], index ?? '0'));
      const vis = kid(it, 'Visible');
      if (vis) r.push(adjustable('userVisible', vis));
      else if (kid(it, 'DefaultVisible')?.text === 'false') r.push(el('userVisible', [], [el('common', [], [], 'true')]));
      return el('cmiFragmentRecord', [], r);
    }));
  };
  return el('commandInterface', [], [part('NavigationPanel', 'navigationPanel'), part('CommandBar', 'commandBar')]);
}

function list(ctxKey, parent, tag, edtName) {
  const xs = kid(parent, tag);
  // The form conditional appearance sits among the attributes; it goes to a file of its own.
  return xs ? kids(xs).filter((x) => x.local !== 'ConditionalAppearance').map((x) => node(ctxKey, x, edtName)) : [];
}

const compatCache = new Map();
/** Compatibility mode of the dump as a number (8.3.27 -> 8003027; 8.3.27 when unknown, a single form) and its mode with the XML format. */
function compatOf(root) {
  if (!compatCache.has(root)) {
    let n = 8003027, format, extension = false, external = false;
    try {
      const text = readFile(root, 'Configuration.xml').toString('utf8');
      extension = text.includes('<ObjectBelonging>Adopted</ObjectBelonging>');
      const m = /<CompatibilityMode>Version(\d+_\d+_\d+)<\/CompatibilityMode>/.exec(text);
      if (m) n = compatNum(m[1].replace(/_/g, '.'));
      format = formatOfXml(text);
    } catch {
      // External data processors and reports: the format of their descriptors, the mode of EDT's runtime.
      const ext = externalDumpMode(root);
      if (ext) ({ format, compat: n } = ext);
      external = !!ext;
    }
    compatCache.set(root, { compat: n, mode: projectModeNum(format, n), format85: isFormat85(format ?? formatFor(n)), extension, external });
  }
  return compatCache.get(root);
}
/** A per-mode injection: the verdict of the learned mode nearest to the project's (a tie goes to the lower). */
/** Learned constants of a context for the project's mode: [key, tree, where, lower-case feature]; cached per mode. */
const injectedCache = new WeakMap();
function injectedOf(s) {
  const hit = injectedCache.get(s);
  if (hit && hit.mode === projectMode) return hit.list;
  const injected = { ...(s.inject || {}) };
  for (const [k, modes] of Object.entries(s.injectModes || {})) { const v = pickMode(modes, projectMode); if (v) injected[k] = v; else delete injected[k]; }
  const list = Object.entries(injected).map(([k, v]) => [k, v, k.split(':')[0], k.slice(k.indexOf(':') + 1).toLowerCase()]);
  injectedCache.set(s, { mode: projectMode, list });
  return list;
}
let projectCompat = 8003027;
/** Modes (format/compatibility) the form schema was learned on, and the unlearned ones already reported. */
let learnedModes = new Set();
const unlearnedReported = new Set();
let projectMode = projectModeNum(undefined, projectCompat);
/** The dump is in the format of 8.5 (2.21 and later): parts of a form declare its namespaces (УТ 11.6 at 8.3.27 too). */
let projectFormat85 = false;

export function formToEdt({ root, rel }) {
  let extension, external;
  ({ compat: projectCompat, mode: projectMode, format85: projectFormat85, extension, external } = compatOf(root));
  const want = formSchemaFile(extension, external);
  if (!schema || schemaFile !== want) loadFormSchema(want);
  // Defaults of a form depend on the mode: one not in the learning set takes the nearest learned one.
  if (learnedModes.size && !learnedModes.has(projectMode) && !unlearnedReported.has(projectMode)) {
    unlearnedReported.add(projectMode);
    warn('guess', 'form-mode-not-learned', `mode ${Math.floor(projectMode / 1e10)}.${Math.floor(projectMode / 1e8) % 100}/${Math.floor(projectCompat / 1e6)}.${Math.floor(projectCompat / 1e3) % 1e3}.${projectCompat % 1e3} is not learned: form defaults of the nearest learned mode`);
  }
  return formTextToEdt(readFile(root, rel).toString('utf8'), '-', baseDumpForm(rel));
}

/**
 * The form at the same place in the base configuration's dump (--base-dump: EDT_XML_BASE_DUMP), parsed, or null.
 * A borrowed form keeps no main attribute of its own: its extInfo kind and the types of its attributes are the
 * base form's, which only the base configuration has.
 */
function baseDumpForm(rel) {
  const dir = process.env.EDT_XML_BASE_DUMP;
  if (!dir || !fs.existsSync(path.join(dir, ...rel.split('/')))) return null;
  return parseXml(splitBaseForm(readFile(dir, rel).toString('utf8'))[0]);
}

/**
 * Properties an older Configurator leaves out of a borrowed form, which EDT takes from the base configuration's
 * form: a table's AllowGettingCurrentRowURL (РасширениеКонфигурации and VKDoc of AT, 28 of 28 tables).
 */
const FROM_BASE = { Table: ['AllowGettingCurrentRowURL'] };
function fillFromBase(x, baseX) {
  const byName = new Map();
  const walk = (n, f) => { for (const c of kids(n)) { const nm = attrOf(c, 'name'); if (nm) f(c, nm); walk(c, f); } };
  walk(baseX, (c, nm) => { if (FROM_BASE[c.local]) byName.set(`${c.local}:${nm}`, c); });
  walk(x, (c, nm) => {
    const b = byName.get(`${c.local}:${nm}`);
    for (const p of b ? FROM_BASE[c.local] : []) {
      const v = kid(b, p);
      if (!v || kid(c, p)) continue;
      c.children.push({ ...v, parent: c, children: [...v.children] });
      warn('guess', 'form-property-from-base', `${nm} ${p}: from the base configuration's form`);
    }
  });
}

/** `ownExt`: for a base form, the extInfo kind of its borrowed form (a base form dumped without attributes has none). */
function formTextToEdt(text0, ownExt = '-', baseX = null) {
  const [text, baseText] = splitBaseForm(text0);
  const x = parseXml(text);
  let extKind = formExt(x) === '-' ? ownExt : formExt(x);
  // A borrowed form without a main attribute: the base configuration's form tells its kind.
  // An empty borrowed form (a command bar and no attributes: borrowed for its module only) has no extInfo.
  const empty = kids(x).every((c) => c.local === 'AutoCommandBar' && !c.children.length || c.local === 'Attributes' && !c.children.length);
  if (baseText !== null && extKind === '-' && !empty) {
    if (baseX) extKind = formExt(baseX);
    else warn('guess', 'form-borrowed-kind', 'a borrowed form without a main attribute: its extInfo kind is that of the base form (xml2edt --base-dump)');
  }
  if (baseX) fillFromBase(x, baseX);
  // The base form first: the module-level state of a form (attribute types) is the own form's after it.
  // A base form without the main attribute of its borrowed form has no extInfo (ПодсистемыКлиента of конфигурация Г, конфигурация Б: 2 of 2).
  const base = baseText === null ? null : formTextToEdt(baseText, formExt(x) !== '-' ? '-' : extKind, baseX);
  // A borrowed form dumps only the attributes it changes: the others' types are the base configuration's form's.
  attrTypes = baseX ? new Map([...attributeTypes(baseX), ...attributeTypes(x)]) : attributeTypes(x);
  const paths = new Map();
  const walk = (n) => { for (const c of kids(n)) { const nm = attrOf(c, 'name'), dp = kid(c, 'DataPath')?.text; if (nm && dp) paths.set(nm, dp); walk(c); } };
  if (baseX) walk(baseX);
  setBaseDataPaths(baseX ? paths : null);
  const body = node('Form', x, 'form:Form', extKind);
  body.children.push(commandInterface(x));
  body.children.push(...list('Attribute', x, 'Attributes', 'attributes'));
  body.children.push(...list('Command', x, 'Commands', 'formCommands'));
  body.children.push(...list('Parameter', x, 'Parameters', 'parameters'));
  body.children = ordered(schema.Form?.itemOrder, body.children);
  // Namespaces: xsi, then every prefix used by an xsi:type, alphabetically (core, form, schema, settings …).
  const NS = { core: 'http://g5.1c.ru/v8/dt/mcore', form: 'http://g5.1c.ru/v8/dt/form',
    schema: 'http://g5.1c.ru/v8/dt/data-composition-system/schema', settings: 'http://g5.1c.ru/v8/dt/data-composition-system/settings',
    core_1: 'http://g5.1c.ru/v8/dt/data-composition-system/core' };
  const used = new Set(['form']);
  let xsi = false;
  const scan = (n) => { for (const [k, v] of n.attrs) if (k === 'xsi:type') { xsi = true; if (v.includes(':')) used.add(v.split(':')[0]); } n.children.forEach(scan); };
  scan(body);
  body.attrs = [...(xsi ? [['xmlns:xsi', 'http://www.w3.org/2001/XMLSchema-instance']] : []),
    ...[...used].sort().map((p) => { if (!NS[p]) warn('guess', 'form-unknown-namespace', p); return [`xmlns:${p}`, NS[p] ?? `urn:unknown:${p}`]; }), ...body.attrs];
  const schemeFields = new Set();
  const findFields = (n) => { if (n.local === 'GraphicalSchemaField') schemeFields.add(attrOf(n, 'name')); (n.children || []).forEach(findFields); };
  findFields(x);
  renameSchemeCommands(body, schemeFields, 'commandName', SCHEME_COMMANDS);
  const out = serializeEdt(body);
  out.extra = [...formFiles(text, projectFormat85), ...chartFiles(x), ...plannerFiles(x), ...schemeFiles(x)];
  if (base) out.extra.push({ path: 'BaseForm/Form.form', data: base }, ...base.extra.map((e) => ({ ...e, path: `BaseForm/${e.path}` })));
  return out;
}
