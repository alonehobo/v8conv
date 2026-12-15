// Managed form: EDT Form.form (+ split-off parts) -> Configurator Ext/Form.xml,
// driven by schema/form-rev.json (learn-form-rev.mjs).
// EDT-side reads go through edt-fs.mjs: the single-pass keep answers them from memory.
import fs from './edt-fs.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseXml } from '../v8-xml.mjs';
import { el } from './xml-write.mjs';
import { kids, kid, attrOf } from './shape.mjs';
import { edtSig, fillTpl } from './form-rev-tpl.mjs';
import { valueKey } from './learn-form-rev.mjs';
import { isTypeNode, typeNodes, uiNode, commandInterface, setTypes, choiceListBack, choiceParametersBack, typedBack } from './form-rev-values.mjs';
import { rawFile } from './form-rev-raw.mjs';
import { chartSettings, chartKind } from './form-chart-rev.mjs';
import { plannerSettings } from './form-planner-rev.mjs';
import { schemeSettings, renameSchemeCommands } from './form-scheme.mjs';
import { unfold85 } from './form-rev-85.mjs';
import { warn } from './warn.mjs';
import { isExtensionProject, pictureTransparent } from './mdo-ext.mjs';
import { makePathMarker } from './form-paths.mjs';
import { formatOfProject, pickMode, projectModeNum, isFormat85, useAnyRefOf } from './modes.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
let rev = null;
let index = null;
let fwd = {};
export const stats = { missing: new Map() };

let revFile = null;
/**
 * Extensions have form schemas of their own (learned with the extension pairs): EDT omits there what it writes
 * in a configuration (a button's command 0), as in the forward direction (form.mjs, form-ext.json).
 */
export function loadFormRev(file = path.join(here, 'schema', 'form-rev.json'), fwdFile = path.join(here, 'schema', 'form.json')) {
  revFile = file;
  rev = JSON.parse(fs.readFileSync(file, 'utf8'));
  fwd = JSON.parse(fs.readFileSync(fwdFile, 'utf8'));
  setTypes(rev.types);
  index = new Map();
  for (const [k, c] of Object.entries(rev.ctx)) {
    const byP = new Map();
    for (const [wf, pi] of Object.entries(c.props)) {
      if (!byP.has(pi.p)) byP.set(pi.p, []);
      byP.get(pi.p).push(wf);
    }
    index.set(k, byP);
  }
  glob = new Map();
  const best = new Map();
  for (const [k, c] of Object.entries(rev.ctx)) {
    if (k.includes('#') || k.startsWith('DCS.')) continue;
    for (const [wf, pi] of Object.entries(c.props)) if (!pi.rec && (!best.has(wf) || best.get(wf) < c.n)) { best.set(wf, c.n); glob.set(wf, pi); }
  }
  return rev;
}

/** EDT children that are structure or kind markers, not properties. */
const NOT_PROPS = new Set(['name', 'id', 'items', 'extinfo', 'type', 'handlers', 'columns', 'additionalcolumns', 'attributes', 'formcommands', 'parameters',
  'commandinterface', 'contextmenu', 'extendedtooltip', 'autocommandbar', 'searchstringaddition', 'viewstatusaddition', 'searchcontroladdition', 'autotable', 'formatted']);
const STRUCT_TAGS = new Set(['ChildItems', 'Events', 'ContextMenu', 'ExtendedTooltip', 'AutoCommandBar', 'SearchStringAddition', 'ViewStatusAddition', 'SearchControlAddition', 'Columns', 'Settings', 'Table']);
let glob = new Map();

// A gap of the learned templates: the property is guessed or left out of the XML.
const miss = (what) => { stats.missing.set(what, (stats.missing.get(what) || 0) + 1); warn('drop', 'form-rev-gap', what); };
const text = (name, v) => el(name, [], [], v === '' || v === undefined ? undefined : v);

const COMPANION = { ContextMenu: 'contextMenu', ExtendedTooltip: 'extendedTooltip', AutoCommandBar: 'autoCommandBar',
  SearchStringAddition: 'searchStringAddition', ViewStatusAddition: 'viewStatusAddition', SearchControlAddition: 'searchControlAddition' };

/**
 * A localized string no learned template takes, its items as they are: a language with an empty code
 * (КлеверенсТСД_ОсновнаяОбработка of CleverenceMainExtension: <key></key>, 4 titles in 2 forms). Null for other values.
 */
function localString(p, ns) {
  if (!ns.every((n) => n.children.length === 2 && kid(n, 'key') && kid(n, 'value'))) return null;
  return el(p, [], ns.map((n) => el('v8:item', [], [text('v8:lang', kid(n, 'key').text), text('v8:content', kid(n, 'value').text)])));
}

/** One property: EDT nodes of a feature -> XML element(s), by hand or by learned template. */
function propNodes(key, wf, pi, ns) {
  const p = pi.p;
  const e0 = ns[0];
  if (pi.attr) return { attr: [p, e0.text] };
  if (isTypeNode(e0)) return [typeNodes(p, e0)];
  // A color EDT could not resolve (<color/>: a palette color of the base that the extension does not borrow,
  // an extension of another configuration 8.5, 2 of 2): Designer's reference is lost, and an empty color is no value to load.
  if (ns.length === 1 && attrOf(e0, 'type') === 'core:ColorRef' && !kid(e0, 'color')?.text) {
    warn('loss', 'form-rev-unresolved-color', `${key} ${p}: EDT keeps no color, none written`);
    return [];
  }
  const ui = ns.length === 1 ? uiNode(p, e0) : null;
  if (ui) return [ui];  if (/^ChoiceList$/.test(p) && ns.every((n) => kid(n, 'value'))) return [choiceListBack(p, ns)];
  if (p === 'ChoiceParameters') return [choiceParametersBack(p, ns)];
  if (p === 'Parameter' && ns.length === 1 && attrOf(e0, 'type') === 'core:TypeDescriptionValue') {
    const t = typeNodes(p, kid(e0, 'value') || { children: [] });
    t.attrs = [['xsi:type', 'v8:TypeDescription'], ...t.attrs];
    return [t];
  }
  if (p === 'Parameter' && ns.length === 1 && attrOf(e0, 'type') === 'core:ReferenceValue') return [el(p, [['xsi:type', 'xr:MDObjectRef']], [], kid(e0, 'value')?.text)];
  if (wf === 'orderexpression' && /^DCS\./.test(key)) {
    const common = (n, v) => el(n, [['xmlns', 'http://v8.1c.ru/8.1/data-composition-system/common']], [], v);
    return ns.map((n) => el(p, [], [common('expression', kid(n, 'expression')?.text ?? ''), common('orderType', kid(n, 'orderType')?.text ?? 'Asc'),
      common('autoOrder', kid(n, 'autoOrder')?.text ?? 'false')]));
  }
  // Handlers of an extension's command (extensionActions): split into <Action callType> after writing.
  if (p === 'Action' && ns.length === 1 && e0.text?.startsWith(CALL_MARK)) return [text(p, e0.text)];
  if (pi.rec) return ns.map((n) => record(key, pi, n));
  if (pi.flat) {
    const items = ns.map((n) => {
      const { sig, slots } = edtSig([n]);
      const t = pi.tpl[sig];
      if (!t) { miss(`${key} ${wf} flat`); return null; }
      return fillTpl(t, slots);
    });
    return items.filter(Boolean);
  }
  if (pi.rep) {
    const items = ns.map((n) => {
      const { sig, slots } = edtSig([n]);
      const t = pi.tpl[sig];
      if (!t) { miss(`${key} ${wf} rep`); return null; }
      return fillTpl(t, slots);
    });
    if (items.includes(null)) { const ls = localString(p, ns); return ls ? [ls] : []; }
    return [el(pi.rep.n, pi.rep.a.map((q) => [...q]), items)];
  }
  const { sig, slots } = edtSig(ns);
  const t = pi.tpl[sig];
  if (t) return [fillTpl(t, slots)];
  const ls = localString(p, ns);
  if (ls) return [ls];
  miss(`${key} ${wf}`);
  if (ns.length === 1 && !e0.children.length) return [text(p, e0.text)];
  return [];
}

/** A data composition record (field, parameter ...): its kind gives the element attributes. */
function record(key, pi, n) {
  const k = rev.dcsKinds?.[`${n.local}|${attrOf(n, 'type') || '-'}`];
  // A data set field keeps order expressions in the plural feature; the XML element is the same.
  for (const c of n.children || []) if (c.local === 'orderExpressions') { c.local = 'orderExpression'; c.name = 'orderExpression'; }
  const node = body(`DCS.${pi.p.replace(/^\w+:/, '')}`, k?.n ?? pi.p, n, null, curCtx, true);
  node.attrs = [...(k?.a || []).map((q) => [...q]), ...node.attrs];
  // The learned default for the value is one sample's text; the real one comes from the node itself.
  const val = n.local === 'availableValues' && kid(n, 'value');
  const at = val && node.children.findIndex((c) => c.name === 'dcssch:value');
  if (val && at >= 0) node.children[at] = typedBack('dcssch:value', val) ?? node.children[at];
  // A platform type as a parameter's value (Undefined): its name is declared on the value itself (d<depth>p1, 11 of 11).
  const tv = n.local === 'parameters' && kids(n, 'values').find((v) => attrOf(v, 'type') === 'core:TypeValue');
  const tname = tv && kid(tv, 'value')?.text;
  const vi = tname && !tname.includes('.') ? node.children.findIndex((c) => c.name === 'dcssch:value') : -1;
  if (vi >= 0) node.children[vi] = Object.assign(el('dcssch:value', [['xsi:type', 'v8:Type']]), { dq: { ns: 'http://v8.1c.ru/8.2/data/types', local: tname } });
  // Input parameters of plain values no learned template takes (a list parameter's БыстрыйВыбор in another
  // configuration): items of parameter and value, before <use>, as form-dcs.mjs inputParameters reads them.
  const ip = kid(n, 'inputParameters');
  if (ip && !node.children.some((c) => c.name === 'dcssch:inputParameters')) {
    const items = kids(ip, 'items').map((i) => {
      const v = kids(i, 'values')[0];
      const tv = v && typedBack('dcscor:value', v);
      return tv && el('dcscor:item', [], [
        ...(kid(i, 'use')?.text === 'false' ? [el('dcscor:use', [], [], 'false')] : []),
        el('dcscor:parameter', [], [], kid(kid(i, 'parameter') || { children: [] }, 'value')?.text ?? ''), tv]);
    });
    if (items.length && items.every(Boolean)) {
      const at = node.children.findIndex((c) => c.name === 'dcssch:use');
      node.children.splice(at < 0 ? node.children.length : at, 0, el('dcssch:inputParameters', [], items));
    } else warn('drop', 'form-rev-dcs-input-parameters', `${pi.p}: input parameters of an unknown value kind`);
  }
  return node;
}
let curCtx = null;

/** Does the XML write the property for these EDT nodes? */
function writes(pi, ns, key, wf) {
  // The forward converter injects the constant when the property is absent, so only a value
  // equal to that constant may be left out; anything else has to be written.
  if (!injects(key, wf) || !isInjectConst(key, wf, ns)) return true;
  const { sig, slots } = edtSig(ns);
  const v = pi.has[valueKey(sig, slots)] ?? pi.has[`${sig}\u0004*`];
  return v === undefined ? false : !!v;
}

/** Does the forward converter inject this feature when the XML lacks the property? */
/** The forward converter's constants for this project's compatibility mode (the nearest learned mode decides). */
const modeNum = (v) => { const [a, b, c] = String(v).split('.').map(Number); return a * 1e6 + b * 1e3 + (c || 0); };
let projectCompat = 8003027;
/** Mode of the XML written back: its format is that of the project's platform (modes.mjs formatOfProject), as config-rev writes it. */
let projectMode = projectModeNum(undefined, projectCompat);
/** The XML is written in the format of 8.5 (2.21 and later). */
let projectV85 = false;
/** The property written when EDT lacks its feature, in this format (learn-form-rev abs / abs85). */
const absOf = (pi) => (projectV85 && pi && 'abs85' in pi ? pi.abs85 : pi?.abs);
const compatCache = new Map();
function compatOfProject(src) {
  if (!compatCache.has(src)) {
    const f = path.join(src, 'Configuration', 'Configuration.mdo');
    const m = fs.existsSync(f) ? /<compatibilityMode>(\d+\.\d+\.\d+)<\/compatibilityMode>/.exec(fs.readFileSync(f, 'utf8')) : null;
    compatCache.set(src, m ? modeNum(m[1]) : 8003027);
  }
  return compatCache.get(src);
}
/** The root's namespaces of the project's compatibility mode (an extension: its own mode); the nearest learned one. */
// The configuration's modes, read once per project: Configuration.mdo of a big project is megabytes, read per form it
// took a tenth of a whole EDT -> XML run.
const modeCache = new Map();
function rootAttrsOf(src) {
  if (!modeCache.has(src)) {
    const f = path.join(src, 'Configuration', 'Configuration.mdo');
    const t = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
    modeCache.set(src, (/<compatibilityMode>(\d+\.\d+\.\d+)</.exec(t) ?? /<configurationExtensionCompatibilityMode>(\d+\.\d+\.\d+)</.exec(t))?.[1]);
  }
  const m = modeCache.get(src);
  const by = rev.rootAttrsBy;
  if (!m || !by || !Object.keys(by).length) return rev.rootAttrs;
  const near = Object.keys(by).sort((a, b) => Math.abs(modeNum(a) - modeNum(m)) - Math.abs(modeNum(b) - modeNum(m)) || modeNum(a) - modeNum(b))[0];
  return by[near];
}
/** The root in the XML format of the project's platform: 8.5 (2.21) adds the palette namespace after lf. */
function rootAttrsIn(attrs, format) {
  if (!isFormat85(format)) return attrs;
  const out = attrs.map(([k, v]) => (k === 'version' ? [k, format] : [k, v]));
  if (!out.some(([k]) => k === 'xmlns:pal')) {
    const i = out.findIndex(([k]) => k === 'xmlns:lf');
    out.splice(i + 1, 0, ['xmlns:pal', 'http://v8.1c.ru/8.1/data/ui/colors/palette']);
  }
  return out;
}
const injectCache = new Map();
function injectedOf(key) {
  const ck = key + '|' + projectMode;
  if (injectCache.has(ck)) return injectCache.get(ck);
  const out = { ...(fwd[key]?.inject || {}) };
  for (const [k, modes] of Object.entries(fwd[key]?.injectModes || {})) {
    const v = pickMode(modes, projectMode);
    if (v) out[k] = v; else delete out[k];
  }
  injectCache.set(ck, out);
  return out;
}
/** Lower-case feature -> its first constant key, per context and mode. */
const injectKeyCache = new Map();
function injectKey(key, wf) {
  let hit = injectKeyCache.get(key);
  if (!hit || hit.mode !== projectMode) {
    const m = new Map();
    for (const k of Object.keys(injectedOf(key))) { const f = k.slice(k.indexOf(':') + 1).toLowerCase(); if (!m.has(f)) m.set(f, k); }
    hit = { mode: projectMode, m };
    injectKeyCache.set(key, hit);
  }
  return hit.m.get(wf);
}
const injects = (key, wf) => injectKey(key, wf) !== undefined;
/** Injected into this kind of extInfo ('-': none)? An extInfo constant exists only in the kinds it was seen in
 * (form.mjs injectExt): a table without a dynamic list gets no showRoot, so its XML needs no ShowRoot. */
const injectsInto = (key, wf, extType) => {
  const k = injectKey(key, wf);
  const only = k !== undefined && fwd[key]?.injectExt?.[k];
  return k !== undefined && (!only || only.includes(extType));
};

/** Is the EDT node equal to the constant the forward converter injects? */
function isInjectConst(key, wf, ns) {
  const k = injectKey(key, wf);
  if (!k || ns.length !== 1) return false;
  const eq = (t, n) => t.name === n.name && (t.children || []).length === n.children.length
    && (t.children || []).every((c, i) => eq(c, n.children[i])) && ((t.children || []).length || (t.text ?? '') === (n.text ?? ''))
    && (t.attrs || []).every(([an, av], i) => n.attrs[i] && n.attrs[i].name === an && n.attrs[i].value === av);
  const iv = injectedOf(key)[k];
  return eq(iv.sample ?? iv, ns[0]);
}

const absNode = (t) => el(t.n, (t.a || []).map((q) => [...q]), (t.c || []).map(absNode), t.c && t.c.length ? undefined : (t.t === '' ? undefined : t.t));

/** Item kind key of an EDT node: { key (context), tag, type }. */
function kindOf(e) {
  const k = `${attrOf(e, 'type') || '-'}|${kid(e, 'type')?.text || '-'}|${attrOf(kid(e, 'extInfo') || { attrs: [] }, 'type') || '-'}`;
  const ik = rev.kinds[k];
  if (!ik) { miss(`kind ${k}`); return { key: k, tag: kid(e, 'type')?.text || 'Unknown', type: null }; }
  const m = /^(\w+)\[(\w+)\]$/.exec(ik);
  return { key: ik, tag: m ? m[1] : ik, type: m ? m[2] : null };
}

/** Events: item and extInfo handlers, ordered like the Configurator does. */
function eventsNode(key, e, ext) {
  const a = kids(e, 'handlers');
  const b = ext ? kids(ext, 'handlers') : [];
  if (!a.length && !b.length) return null;
  // EDT keeps each list (item handlers, extInfo handlers) in the Configurator order; only their
  // interleaving needs the learned order. An event it has not placed ranks as the one before it.
  const order = rev.ctx[key]?.evOrder || [];
  const ranks = (list) => {
    let prev = -1;
    return list.map((h) => {
      const k = order.indexOf(kid(h, 'event')?.text);
      if (k >= 0) return (prev = k);
      return prev;
    });
  };
  const ra = ranks(a), rb = ranks(b);
  const out = [];
  let i = 0, j = 0;
  const guessed = (h) => order.indexOf(kid(h, 'event')?.text) < 0;
  while (i < a.length || j < b.length) {
    if (j >= b.length || (i < a.length && ra[i] <= rb[j])) {
      if (b.length && guessed(a[i])) warn('guess', 'form-rev-event-order', `${key}: ${kid(a[i], 'event')?.text} placed after its EDT neighbour`);
      out.push(a[i++]);
    } else {
      if (a.length && guessed(b[j])) warn('guess', 'form-rev-event-order', `${key}: ${kid(b[j], 'event')?.text} placed after its EDT neighbour`);
      out.push(b[j++]);
    }
  }
  // A handler of an extension (form:EventHandlerExtension) is called before (the default EDT omits), after or instead.
  const callType = (h) => (attrOf(h, 'type') === 'form:EventHandlerExtension' ? [['callType', kid(h, 'callType')?.text ?? 'Before']] : []);
  return el('Events', [], out.map((h) => el('Event', [['name', kid(h, 'event')?.text ?? ''], ...callType(h)], [], kid(h, 'name')?.text)));
}

/** Settings of an attribute, by the kind of its extInfo. */
function settingsNode(key, e, ext, ctx) {
  const xsi = ext && attrOf(ext, 'type');
  if (xsi === 'form:DynamicListExtInfo') {
    const n = body(`${key}.Settings[DynamicList]`, 'Settings', ext, null, ctx, true);
    n.attrs = [['xsi:type', 'DynamicList'], ...n.attrs];
    return n;
  }
  if (xsi === 'form:ValueListExtInfo') {
    const t = kids(ext, 'itemValueType')[0];
    // No item type, and the list keeps columns or saved data: an extension writes no settings (16 of 16), a
    // configuration writes them for saved data too (БСП 5, конфигурация А 19 of 21, УТ 11).
    if (!t?.children.length && (kids(e, 'columns').length || (ctx.extension && kid(e, 'savedData')?.text === 'true'))) return null;
    const n = t && (t.children.length) ? typeNodes('Settings', t) : el('Settings');
    n.attrs = [['xsi:type', 'v8:TypeDescription']];
    return n;
  }
  if (xsi === 'form:SpreadsheetDocumentExtInfo') {
    const raw = ctx.extra(`Attributes/${kid(e, 'name')?.text}/ExtInfo/SpreadsheetData.mxlx`);
    return raw ? rawFile('mxl', 'Settings', raw, ctx.depth) : null;
  }
  if (xsi === 'form:GraphicalSchemeExtInfo') {
    const raw = ctx.extra(`Attributes/${kid(e, 'name')?.text}/ExtInfo/GraphicalScheme.scheme`);
    return raw ? schemeSettings(raw) : null;
  }
  if (xsi === 'form:PlannerExtInfo') {
    const raw = ctx.extra(`Attributes/${kid(e, 'name')?.text}/ExtInfo/PlannerSettings.pnrs`);
    return raw ? plannerSettings(raw) : null;
  }
  const ck = chartKind(xsi);
  if (ck) {
    const raw = ctx.extra(`Attributes/${kid(e, 'name')?.text}/ExtInfo/${ck}.chart`);
    return raw ? chartSettings(raw, ck, ctx.depth) : null;
  }
  return null;
}

/** Learned orders as sets, for membership tests. */
const orderSets = new WeakMap();

/** Builds one XML element for an EDT node; `asSettings` makes extInfo children the item level. */
function body(key, tag, e, kind, ctx, asSettings = false) {
  // A context the learner never met (a companion inside extInfo) borrows the one of a table's companion.
  const rkey = rev.ctx[key] ? key : key.replace(/^[^>]*>/, 'Table>');
  const c = rev.ctx[rkey];
  const ext = asSettings ? null : kid(e, 'extInfo');
  const itemEl = e;
  const attrs = [];
  const nodes = new Map();
  const byP = index.get(rkey) || new Map();
  const depth = ctx.depth;
  ctx.depth = depth + 1;
  const name = kid(e, 'name')?.text;
  if (!asSettings) {
    attrs.push(['name', name ?? '']);
    const id = kid(e, 'id')?.text ?? (key === 'Attribute' ? '0' : undefined);
    if (id !== undefined) attrs.push(['id', id]);
  }
  if (!c) { miss(`ctx ${key}`); ctx.depth = depth; return el(tag, attrs); }
  const cx = ext && attrOf(ext, 'type') ? rev.ctx[`${rkey}#${attrOf(ext, 'type')}`] : null;
  const done = new Set();
  const out = [];
  // EDT nodes by lower-case feature: item level first, then extInfo.
  const byFeature = new Map();
  for (const src of [itemEl, ext]) if (src) for (const k of src.children) {
    const f = k.local.toLowerCase();
    if (!byFeature.has(f)) byFeature.set(f, []);
    byFeature.get(f).push(k);
  }
  const emitProp = (p) => {
    for (const wf of byP.get(p) || []) {
      // Defaults differ by the kind of extInfo: its own statistics come first.
      emitFeature(wf, cx?.props[wf] ?? c.props[wf], c.props[wf]);
    }
  };
  const emitFeature = (wf, pi, alt) => {
    const p = pi.p;
    // EDT keeps no `enabled` for the additions of a chart table; the forward converter would add one back.
    if (wf === 'enabled' && /^(Chart|GanttChart)Field>Table>\w+Addition$/.test(key)) return;
    {
      // The feature sits at item level or in extInfo depending on the kind of the element.
      const ns = (byFeature.get(wf) || []).slice();
      if (ns.length) {
        if (!writes(pi, ns, key, wf)) return;
        let r = propNodes(key, wf, pi, ns);
        if (!r.attr && !r.length && alt !== pi) r = propNodes(key, wf, alt, ns);
        if (r.attr) attrs.push(r.attr); else out.push(...r);
      } else if (p === 'RepostOnWrite' && curCtx?.extension) {
        // An extension's dump has RepostOnWrite exactly where EDT has it (113 of 113 borrowed forms).
      } else if (p === 'CheckBoxType' && byFeature.get('threestate')?.[0]?.text === 'true') {
        // A check box with three states has no default check box type (конфигурация А 68 of 68), as EDT's export.
      } else if (injectsInto(key, wf, (ext && attrOf(ext, 'type')) || '-')) {
        // The forward converter would inject the feature: the XML must carry the EMF default.
        const ab = absOf(pi);
        const emf = fwd[key]?.emfDefault?.[p] ?? ab?.t;
        if (emf !== undefined) { if (pi.attr) attrs.push([p, emf]); else out.push(ab && ab.t === emf ? absNode(ab) : text(p, emf)); }
      } else if (absOf(pi)) {
        const ab = absOf(pi);
        if (pi.attr) attrs.push([p, ab.t ?? '']); else out.push(absNode(ab));
      }
    }
  };
  // Structure the learned order has not met in this context still has to be written.
  const order = [...c.order];
  if (!order.includes('Events') && (kids(e, 'handlers').length || (ext && kids(ext, 'handlers').length))) order.push('Events');
  if (!order.includes('ChildItems') && kids(e, 'items').length) order.push('ChildItems');
  // A button parameter the learning set never had in this context follows the command name.
  if (!order.includes('Parameter') && kid(e, 'parameter') && order.includes('CommandName')) order.splice(order.indexOf('CommandName') + 1, 0, 'Parameter');
  for (const [n, f] of Object.entries(COMPANION)) if (!order.includes(n) && (kid(e, f) || (ext && kid(ext, f)))) order.push(n);
  for (const n of order) {
    if (n === 'Type' && kind?.type) { out.push(text('Type', kind.type)); continue; }
    if (n === 'Events') { const ev = eventsNode(key, e, ext); if (ev) out.push(ev); continue; }
    if (n === 'ChildItems') {
      const items = kids(e, 'items');
      if (items.length) out.push(el('ChildItems', [], deeper(ctx, () => items.map((i) => item(i, ctx)))));
      continue;
    }
    if (COMPANION[n]) {
      const ce = kid(e, COMPANION[n]) ?? (ext && kid(ext, COMPANION[n]));
      if (ce) out.push(body(`${key}>${n}`, n, ce, null, ctx));
      continue;
    }
    if (n === 'Table') {
      const ce = ext && kid(ext, 'autoTable');
      if (ce) {
        const t = body(`${key}>Table`, 'Table', ce, null, ctx);
        const dp = kid(kid(e, 'dataPath') || { children: [] }, 'segments')?.text;
        if (dp && !t.children.some((x) => x.name === 'DataPath')) {
          const at = t.children.findIndex((x) => STRUCT_TAGS.has(x.name));
          t.children.splice(at < 0 ? t.children.length : at, 0, text('DataPath', dp));
        }
        out.push(t);
      }
      continue;
    }
    if (n === 'Attributes' && key === 'Form') {
      const l = list('Attribute', 'Attributes', kids(e, 'attributes'), ctx);
      // A form with no attribute writes an empty list: every such form of the dumps (конфигурация А 87, БСП 18, extensions 119).
      out.push(l || el('Attributes'));
      continue;
    }
    if (n === 'Commands' && key === 'Form') { const l = list('Command', 'Commands', kids(e, 'formCommands'), ctx); if (l) out.push(l); continue; }
    if (n === 'Parameters' && key === 'Form') { const l = list('Parameter', 'Parameters', kids(e, 'parameters'), ctx); if (l) out.push(l); continue; }
    if (n === 'CommandInterface') { const ci = kid(e, 'commandInterface'); const x = ci && commandInterface(ci); if (x) out.push(x); continue; }
    if (n === 'Settings') { const s = settingsNode(key, e, ext, ctx); if (s) out.push(s); continue; }
    if (n === 'ListSettings') {
      const raw = ctx.extra(`Attributes/${ctx.attrName}/ExtInfo/ListSettings.dcss`);
      // Empty settings leave no file in EDT; a dynamic list always has them in the dump (конфигурация А 58, УТ 49, БСП 2 empty).
      out.push(raw ? rawFile('dcss', 'ListSettings', raw, ctx.depth) : el('ListSettings'));
      continue;
    }
    if (n === 'Columns') { const l = columns(key, e, ctx); if (l) out.push(l); continue; }
    // A command parameter (the shared FEATURE map of the learner calls it parameters).
    if (n === 'Parameter') {
      const pe = [itemEl, ext].filter(Boolean).flatMap((q) => kids(q, 'parameter'))[0];
      if (pe && attrOf(pe, 'type') === 'core:ReferenceValue') { out.push(el('Parameter', [['xsi:type', 'xr:MDObjectRef']], [], kid(pe, 'value')?.text)); done.add(n); continue; }
      if (pe && attrOf(pe, 'type') === 'core:TypeDescriptionValue') {
        const tn = typeNodes('Parameter', kid(pe, 'value') || { children: [] });
        tn.attrs = [['xsi:type', 'v8:TypeDescription'], ...tn.attrs];
        out.push(tn); done.add(n); continue;
      }
    }
    if (done.has(n)) continue;
    done.add(n);
    // A formatted flag without any title text: the title element carries only the attribute.
    if (n === 'Title' && !kids(e, 'title').length && [itemEl, ext].some((q) => q && kids(q, 'formatted').length)) {
      const fm = [itemEl, ext].filter(Boolean).flatMap((q) => kids(q, 'formatted'))[0];
      out.push(el('Title', [['formatted', fm.text]]));
      done.add('Formatted');
      continue;
    }
    emitProp(n);
  }
  // A table bound to no data has no command set: Designer writes none (no Table without DataPath has one: 950 in the
  // borrowed forms of 8 extensions, 7 in конфигурация А) and rejects one on load ("Неверное имя команды элемента формы").
  // EDT keeps the base form's set in a borrowed form whose attribute the extension does not borrow (РаботаСФайлами.
  // ПрисоединенныйФайл: ЭлектронныеПодписи without its ValueTable).
  if (tag === 'Table' && !key.includes('>') && !asSettings && !out.some((n) => n.name === 'DataPath')) {
    const at = out.findIndex((n) => n.name === 'CommandSet');
    if (at >= 0) {
      warn('loss', 'form-rev-unbound-table-commands', `${name}: a table without DataPath keeps no excluded commands (${out[at].children.length})`);
      out.splice(at, 1);
    }
  }
  if (key.startsWith('GraphicalSchemaField')) {
    const back = { AlignHLeft: 'AlignLeft', AlignHCenter: 'AlignCenter', AlignHRight: 'AlignRight' };
    for (const n of out) if (n.name === 'CommandSet') for (const c of n.children) if (back[c.text]) c.text = back[c.text];
  }
  // Properties the learned order does not know about go last.
  let known = orderSets.get(c.order);
  if (!known) { known = new Set(c.order); orderSets.set(c.order, known); }
  for (const p of byP.keys()) if (!done.has(p) && !known.has(p)) emitProp(p);
  // Features this context never met in the learning set: the best-known property of that name.
  // (Attribute extInfo features belong to its Settings; injected constants are the forward converter's own.)
  if (!asSettings && key !== 'Attribute' && key !== 'Parameter') {
    const seen = new Set();
    for (const src of [itemEl, ext].filter(Boolean)) {
      for (const k of kids(src)) {
        const wf = k.local.toLowerCase();
        if (seen.has(wf) || c.props[wf] || NOT_PROPS.has(wf)) continue;
        // A command parameter is written with the command name above.
        if (wf === 'parameter' && done.has('Parameter')) continue;
        if (injects(key, wf) && isInjectConst(key, wf, byFeature.get(wf) || [])) continue;
        if (!glob.has(wf)) { seen.add(wf); warn('drop', 'form-rev-unknown-feature', `${key}: ${k.local} (no learned property)`); continue; }
        seen.add(wf);
        const before = out.length;
        emitFeature(wf, glob.get(wf), glob.get(wf));
        if (out.length > before) warn('guess', 'form-rev-unseen-property', `${key}: ${glob.get(wf).p} placed before the structure`);
        // Unordered properties go ahead of the structural children.
        const added = out.splice(before);
        const at = out.findIndex((x) => STRUCT_TAGS.has(x.name));
        out.splice(at < 0 ? out.length : at, 0, ...added);
      }
    }
  }
  // The title keeps its formatted flag as an attribute.
  const fi = out.findIndex((x) => x.name === 'Formatted');
  if (fi >= 0) {
    const [fm] = out.splice(fi, 1);
    const t = out.find((x) => x.name === 'Title');
    if (t) t.attrs.push(['formatted', fm.text]);
  }
  // A tooltip title is always written with its formatted flag.
  if (key.endsWith('>ExtendedTooltip')) { const t = out.find((x) => x.name === 'Title'); if (t && !t.attrs.some(([k]) => k === 'formatted')) t.attrs.push(['formatted', 'false']); }
  const aorder = c.attrOrder || [];
  attrs.sort((a, b) => (aorder.indexOf(a[0]) < 0 ? 1e6 : aorder.indexOf(a[0])) - (aorder.indexOf(b[0]) < 0 ? 1e6 : aorder.indexOf(b[0])));
  ctx.depth = depth;
  return el(tag, attrs, out);
}

function columns(key, e, ctx) {
  if (!/^(Attribute|Parameter)$/.test(key)) return null;
  const cs = kids(e, 'columns');
  const ac = kids(e, 'additionalColumns');
  if (!cs.length && !ac.length) return null;
  return deeper(ctx, () => {
    const out = cs.map((c) => body(`${key}.Column`, 'Column', c, null, ctx));
    for (const a of ac) {
      out.push(el('AdditionalColumns', [['table', kid(kid(a, 'tablePath') || { children: [] }, 'segments')?.text ?? '']],
        deeper(ctx, () => kids(a, 'columns').map((c) => body(`${key}.Column`, 'Column', c, null, ctx)))));
    }
    return el('Columns', [], out);
  });
}

/** Runs `fn` one indentation level deeper. */
function deeper(ctx, fn) {
  ctx.depth++;
  try { return fn(); } finally { ctx.depth--; }
}

function list(key, tag, es, ctx) {
  // The form conditional appearance is written inside the attribute list, after the attributes.
  const ca = key === 'Attribute' ? ctx.extra('ConditionalAppearance.dcssca') : null;
  if (!es.length && !ca) return null;
  return el(tag, [], deeper(ctx, () => {
    const out = es.map((x) => {
      const prev = ctx.attrName;
      ctx.attrName = kid(x, 'name')?.text;
      const n = body(key, key, x, null, ctx);
      ctx.attrName = prev;
      return n;
    });
    if (ca) out.push(rawFile('dcssca', 'ConditionalAppearance', ca, ctx.depth));
    return out;
  }));
}

function item(e, ctx) {
  const k = kindOf(e);
  return body(k.key, k.tag, e, k, ctx);
}

/** Configurator writer: BOM, tabs, CRLF, no trailing line end; raw nodes carry ready lines. */
function write(node, indent, out) {
  const attrs = node.attrs.map(([k, v]) => ` ${k}="${v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;').replace(/>/g, '&gt;').replace(/\r/g, '&#xD;').replace(/\n/g, '&#xA;').replace(/\t/g, '&#x9;')}"`).join('');
  if (node.raw) {
    if (!node.raw.length) { out.push(`${indent}<${node.name}${attrs}/>`); return; }
    out.push(`${indent}<${node.name}${attrs}>`);
    for (const l of node.raw) out.push(indent + l);
    out.push(`${indent}</${node.name}>`);
    return;
  }
  if (!node.children.length) {
    const t = node.text === undefined ? undefined : node.text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r\n/g, '\n');
    out.push(t === undefined ? `${indent}<${node.name}${attrs}/>` : `${indent}<${node.name}${attrs}>${t}</${node.name}>`);
    return;
  }
  out.push(`${indent}<${node.name}${attrs}>`);
  for (const c of node.children) write(c, `${indent}\t`, out);
  out.push(`${indent}</${node.name}>`);
}

/** Names declared on the element itself (d<depth>p1) for namespaces the root does not declare. */
function fixDynamicNames(node, depth) {
  if (node.dq) {
    const pfx = node.dq.pfx || `d${depth}p1`;
    node.attrs = [[`xmlns:${pfx}`, node.dq.ns], ...node.attrs];
    node.text = `${pfx}:${node.dq.local}`;
  }
  for (const c of node.children || []) fixDynamicNames(c, depth + 1);
}

const pictureCache = new Map();
/** Does the referenced picture carry a transparent pixel? (EDT keeps the flag on the picture itself.) */
function transparentPicture(src, ref) {
  if (ref.startsWith('StdPicture.')) return true;
  // A picture by id (0:<uuid>, not resolved by EDT): 16 of 20 such references in the dumps load transparent.
  if (/^0:[0-9a-f-]{36}$/.test(ref)) { warn('guess', 'form-rev-picture-by-id', `${ref}: transparent, as most pictures by id`); return true; }
  const m = /^CommonPicture.(.+)$/.exec(ref);
  if (!m) return false;
  const k = `${src}|${m[1]}`;
  if (!pictureCache.has(k)) {
    const file = path.join(src, 'CommonPictures', m[1], `${m[1]}.mdo`);
    // A picture follows its transparent pixel (mdo-ext.mjs pictureTransparent). A picture of the base configuration
    // the extension does not borrow loads opaque: 56 of 57 references in 59 extensions (8 of 8 transparent in the
    // first sample). The rest is not kept by EDT (xml-keep.mjs brings it back).
    pictureCache.set(k, fs.existsSync(file) ? pictureTransparent(fs.readFileSync(file, 'utf8')) : false);
  }
  return pictureCache.get(k);
}

/** xr:LoadTransparent follows the picture the reference points to. */
const PATH_TAGS = new Set(['DataPath', 'Field', 'RowPictureDataPath', 'FooterDataPath']);
function markPaths(node, mark, items = itemPaths(node)) {
  const leaf = typeof node.text === 'string' && !(node.children || []).length;
  // The current row of a table item (Items.Список.CurrentData.Ref) follows the field of the list it shows; a path
  // into a tabular section of the row is left as EDT has it.
  const cur = leaf && /^~?(?:Items|Элементы)\.([^.~]+)\.(?:CurrentData|ТекущиеДанные)\.([^~.]+)$/.exec(node.text);
  if (cur && items.has(cur[1]) && !mark.tabular?.(items.get(cur[1]), cur[2]) && (PATH_TAGS.has(node.name) || node.name === 'Attribute')) {
    const plain = node.text.replace(/^~/, '');
    node.text = mark(`${items.get(cur[1])}.${cur[2]}`).startsWith('~') ? `~${plain}` : plain;
  } else if (PATH_TAGS.has(node.name) && leaf) node.text = mark(node.text);
  for (const c of node.children || []) markPaths(c, mark, items);
}
// Commands of a dynamic list (and of the documents it lists) and the subset that is never an object form's command.
const LIST_DATA_COMMANDS = new Set(['Create', 'CreateFolder', 'Copy', 'Change', 'Delete', 'SetDeletionMark', 'Refresh', 'Find',
  'CancelSearch', 'ListSettings', 'OutputList', 'Post', 'UndoPosting', 'PostAndClose', 'Write', 'WriteAndClose', 'Reread',
  'ShowInList', 'Activate', 'Execute', 'ExecuteAndClose']);
const LIST_ONLY_COMMANDS = new Set(['Create', 'CreateFolder', 'Change', 'Refresh', 'Find', 'CancelSearch', 'ListSettings', 'OutputList']);
// Owners whose forms have no object of their own that could delete, copy or mark (a data processor, a report, a common form).
const NO_OBJECT_COMMANDS = new Set(['DataProcessors', 'Reports', 'CommonForms']);

/**
 * A form of an extension (or its base form) that does not borrow its main attribute: Designer 8.3.27 resolves neither a
 * title path through that attribute nor the commands of a dynamic list ("Неверный путь к данным", "Неверное имя команды
 * элемента формы"; issue 7). A list's commands need a table bound to the list in the form itself (synthetic check: a
 * root Delete of a list form without that table is refused even in the base configuration); the commands of the base's
 * object (Write of a constants set, Delete of a catalog item) stay valid. EDT keeps the base form's paths and set.
 * Designer itself writes a path through an attribute it does not borrow by ids (1/0:<uuid>/100000000), which EDT keeps
 * as it is: such a path is left alone, and so is the current row of a table (Items.Список.CurrentData.Наименование).
 * Without the base configuration neither can be resolved, so both are left out. A project of 8.5 keeps its commands: the
 * 8.5.1 dump of an extension writes a list's CreateFolder there (the platform not checked).
 */
function unborrowedMainData(root, rel) {
  const attrs = root.children.find((c) => c.name === 'Attributes')?.children.filter((c) => c.name === 'Attribute') ?? [];
  const names = new Set(attrs.map((a) => (a.attrs.find(([k]) => k === 'name')?.[1] ?? '').toLowerCase()));
  const titles = [];
  const walk = (n) => {
    for (const c of n.children || []) {
      if (c.name === 'TitleDataPath' && typeof c.text === 'string') {
        const head = c.text.replace(/^~/, '').split('.')[0];
        if (head && !/^\d|\//.test(c.text.replace(/^~/, '')) && !/^(?:Items|Элементы)$/i.test(head) && !names.has(head.toLowerCase())) titles.push([n, c]);
      } else if (c.name !== 'Attributes') walk(c);
    }
  };
  walk(root);
  for (const [n, c] of titles) {
    n.children = n.children.filter((x) => x !== c);
    warn('loss', 'form-rev-unborrowed-title-path', `${rel}: ${c.text}: the form has no attribute ${c.text.replace(/^~/, '').split('.')[0]}, title path left out`);
  }
  if (projectV85 || attrs.some((a) => a.children.some((c) => c.name === 'MainAttribute' && c.text === 'true'))) return;
  const set = root.children.find((c) => c.name === 'CommandSet');
  if (!set) return;
  const cmds = set.children.map((c) => c.text);
  const owner = rel.split('/')[0];
  const listed = cmds.some((c) => LIST_ONLY_COMMANDS.has(c))
    || (NO_OBJECT_COMMANDS.has(owner) && cmds.some((c) => c === 'Copy' || c === 'Delete' || c === 'SetDeletionMark'));
  if (!listed) return;
  const gone = cmds.filter((c) => LIST_DATA_COMMANDS.has(c));
  set.children = set.children.filter((c) => !LIST_DATA_COMMANDS.has(c.text));
  if (!set.children.length) root.children = root.children.filter((c) => c !== set);
  warn('loss', 'form-rev-unborrowed-list-commands', `${rel}: commands of a dynamic list the form does not borrow left out (${gone.join(', ')})`);
}

/** Table items of a form with the attribute they show (a path of one segment). */
function itemPaths(root) {
  const out = new Map();
  const walk = (n) => {
    if (n.name === 'Table') {
      const name = n.attrs.find(([k]) => k === 'name')?.[1];
      const dp = n.children.find((c) => c.name === 'DataPath')?.text;
      if (name && dp && !dp.includes('.')) out.set(name, dp.replace(/^~/, ''));
    }
    for (const c of n.children || []) walk(c);
  };
  walk(root);
  return out;
}

function fixPictures(node, src, dir, item = '') {
  if (node.attrs.some(([k, v]) => k === 'xsi:type' && v === 'ent:AccountType') && !node.text) node.text = 'Active';
  const ref = node.children.find((c) => c.name === 'xr:Ref');
  const lt = node.children.find((c) => c.name === 'xr:LoadTransparent');
  if (ref && lt && ref.text) lt.text = transparentPicture(src, ref.text) ? 'true' : 'false';
  // An item's own picture keeps the type of its file (Items/<item>/RowsPicture.zip: a picture set), not the learned .png.
  const abs = node.children.find((c) => c.name === 'xr:Abs');
  if (abs && item && dir && /^\w+\.\w+$/.test(abs.text || '')) {
    const stem = abs.text.slice(0, abs.text.indexOf('.') + 1);
    const d = path.join(dir, 'Items', item);
    const f = fs.existsSync(d) && fs.readdirSync(d).find((x) => x.startsWith(stem) && !x.slice(stem.length).includes('.'));
    if (f) abs.text = f;
  }
  const name = node.attrs.find(([k]) => k === 'name')?.[1];
  for (const c of node.children) fixPictures(c, src, dir, name || item);
}

/**
 * A command of an extension's borrowed form keeps its handler in form:FormExtensionCommandHandlerContainer
 * (name, callType; Before omitted), one per handler: each is written as <Action callType="…">name</Action>. The
 * container becomes a plain action whose text carries the call types, split again after writing (actionCallTypes).
 */
const CALL_MARK = '\u0001';
function extensionActions(node) {
  for (const c of node.children || []) {
    if (c.local === 'action' && attrOf(c, 'type') === 'form:FormExtensionCommandHandlerContainer') {
      // Every handler (Before, After, Override): the platform writes one <Action callType> each, in their order.
      c.text = kids(c, 'handlers').map((h) => `${CALL_MARK}${kid(h, 'callType')?.text ?? 'Before'}${CALL_MARK}${kid(h, 'name')?.text ?? ''}`).join('');
      c.children = [];
      c.attrs = c.attrs.filter((a) => a.local !== 'type' && a.name !== 'xsi:type');
      continue;
    }
    extensionActions(c);
  }
}
/** The table of a Gantt chart field has the field's data path in the dump; EDT keeps none for it (form.mjs). */
function ganttTablePaths(node) {
  for (const c of node.children || []) {
    if (c.name === 'GanttChartField') {
      const path = c.children?.find((x) => x.name === 'DataPath')?.text;
      const table = c.children?.find((x) => x.name === 'Table');
      const tp = table?.children?.find((x) => x.name === 'DataPath');
      if (tp && path !== undefined) tp.text = path;
    }
    ganttTablePaths(c);
  }
}
function actionCallTypes(node) {
  if (!node.children) return;
  node.children = node.children.flatMap((c) => {
    if (c.name !== 'Action' || typeof c.text !== 'string' || !c.text.startsWith(CALL_MARK)) return [c];
    const parts = c.text.split(CALL_MARK).slice(1);
    const out = [];
    for (let i = 0; i < parts.length; i += 2) out.push({ ...c, attrs: [...c.attrs, ['callType', parts[i]]], text: parts[i + 1] });
    return out;
  });
  for (const c of node.children) actionCallTypes(c);
}

const EXT_INFO_PROPS = /^\t<(?:AutoTime|UsePostingMode|RepostOnWrite|UseForFoldersAndItems|ReportFormType|AutoShowState|ReportResultViewMode)>/;
/** The written base form -> the lines of <BaseForm>: its root's version, its body one tab deeper (markup lines only). */
function baseFormLines(data) {
  const ls = data.toString('utf8').replace(/^\uFEFF/, '').split('\r\n');
  const at = ls.findIndex((l) => /^<Form\b/.test(l));
  const version = / version="[^"]*"/.exec(ls[at])?.[0] ?? '';
  const end = ls.lastIndexOf('</Form>');
  let body = ls.slice(at + 1, end);
  // A base form with no items (the extension borrowed it empty): the dumps keep no properties of its kind
  // (document, catalog, report form: 31 of 31), whatever defaults EDT holds for them.
  if (!body.some((l) => l.startsWith('\t<ChildItems>'))) body = body.filter((l) => !EXT_INFO_PROPS.test(l));
  return [`\t<BaseForm${version}>`, ...body.map((l) => (/^\t+</.test(l) ? `\t${l}` : l)), '\t</BaseForm>'];
}

/** Base form lines given the kind properties of the written form, in its place: before the element that follows them there. */
function withKindOf(base, lines) {
  const kind = lines.filter((l) => EXT_INFO_PROPS.test(l));
  const rest = base.filter((l) => !EXT_INFO_PROPS.test(l.slice(1)));
  if (!kind.length) return rest;
  const after = lines[lines.lastIndexOf(kind[kind.length - 1]) + 1] ?? '';
  const tag = /^\t<(\w+)/.exec(after)?.[1] ?? 'AutoCommandBar';
  let at = rest.findIndex((l) => l.startsWith(`\t\t<${tag}>`) || l.startsWith(`\t\t<${tag} `) || l === `\t\t<${tag}/>`);
  if (at < 0) at = rest.findIndex((l) => /^\t\t<(?:AutoCommandBar|Events|ChildItems|Attributes)\b/.test(l));
  if (at < 0) at = rest.length - 1;
  return [...rest.slice(0, at), ...kind.map((l) => `\t${l}`), ...rest.slice(at)];
}

export { isExtensionProject };

/** Converter entry: { src, rel } (rel = Form.form relative to src) -> [{ path, data }]. */
/** Loads the form schema of a configuration or an extension unless it is the one loaded. */
// The forward schema the reverse rules check against: form-obj.json for the forms of external data processors and
// reports (EDT's import of them keeps fewer properties than a configuration's forms: form.mjs formSchemaFile).
let fwdFileLoaded = null;
export function warmFormRev(extension, external = false) {
  const extFile = path.join(here, 'schema', 'form-rev-ext.json');
  const want = extension && fs.existsSync(extFile) ? extFile : path.join(here, 'schema', 'form-rev.json');
  const objFile = path.join(here, 'schema', 'form-obj.json');
  const fwdWant = external && fs.existsSync(objFile) ? objFile : path.join(here, 'schema', want === extFile ? 'form-ext.json' : 'form.json');
  if (!rev || revFile !== want || fwdFileLoaded !== fwdWant) { loadFormRev(want, fwdWant); fwdFileLoaded = fwdWant; }
}

/** A form of an external data processor or report (ExternalDataProcessors/<name>/Forms/...). */
const isExternalForm = (rel) => /^External(?:DataProcessors|Reports)\//.test(rel);

const DCS_SCHEMA = 'http://v8.1c.ru/8.1/data-composition-system/schema';
/** A dcssch element no ancestor declares the prefix for (a dynamic list's parameter, whose fields EDT lost: the fields
 * declare it each for itself) is written as Designer writes it there: unprefixed, the schema the default namespace of
 * each child (an extension of another configuration; Designer rejected "Namespace prefix dcssch on name is not defined"). */
function undeclaredSchemaPrefix(n, declared, inSchema = false) {
  if (!n || typeof n !== 'object' || !Array.isArray(n.children)) return;
  const own = (n.attrs || []).filter(([k]) => k.startsWith('xmlns:')).map(([k]) => k.slice(6));
  const scope = own.length ? new Set([...declared, ...own]) : declared;
  let schema = inSchema;
  if (typeof n.name === 'string' && n.name.startsWith('dcssch:') && !scope.has('dcssch')) {
    n.name = n.name.slice(7);
    if (!inSchema) n.attrs = [['xmlns', DCS_SCHEMA], ...(n.attrs || [])];
    schema = true;
  }
  for (const c of n.children) undeclaredSchemaPrefix(c, scope, schema && c?.name?.startsWith?.('dcssch:'));
}

export function formToXml({ src, rel }) {
  warmFormRev(isExtensionProject(src), isExternalForm(rel));
  useAnyRefOf(src);
  // A borrowed form of an extension: the base configuration's form (BaseForm/Form.form) is converted first
  // and goes into <BaseForm> at the end of the own form, one tab deeper (inverse of form-files.mjs splitBaseForm).
  const baseRel = rel.replace(/Form\.form$/, 'BaseForm/Form.form');
  const base = fs.existsSync(path.join(src, ...baseRel.split('/'))) ? baseFormLines(formToXml({ src, rel: baseRel })[0].data) : null;
  // EDT keeps no kind of the base form (no extInfo): the dumps give it the kind of the borrowed form (599 of 615 base forms
  // in 59 extensions; a document's base form without AutoTime made Designer reject its AfterWrite).
  const baseKindless = base && !/\n  <extInfo /.test(fs.readFileSync(path.join(src, ...baseRel.split('/')), 'utf8'));
  projectCompat = compatOfProject(src);
  const format = formatOfProject(src, projectCompat);
  projectMode = projectModeNum(format, projectCompat);
  projectV85 = isFormat85(format);
  const dir = path.join(src, ...rel.split('/').slice(0, -1));
  const edt = parseXml(fs.readFileSync(path.join(src, ...rel.split('/')), 'utf8'));
  // A project of the 8.5 platform (format 2.21) keeps the 8.5 forms of properties, whatever its compatibility mode.
  if (isFormat85(format)) unfold85(edt);
  const extra = (p) => {
    const f = path.join(dir, ...p.split('/'));
    return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
  };
  // The forward converter reads an omitted RepostOnWrite of a document form as true: EDT's omitted false is written out
  // (an extension's form of a document too: 6 of 6 dumps write false, AT, конфигурация Г, конфигурация А).
  const fext = kid(edt.children?.[0]?.local === 'Form' ? edt.children[0] : edt, 'extInfo');
  if (fext && attrOf(fext, 'type') === 'form:DocumentFormExtInfo' && !kid(fext, 'repostOnWrite') && (!isExtensionProject(src) || rel.startsWith('Documents/'))) {
    const n = kids(parseXml('<x><repostOnWrite>false</repostOnWrite></x>'))[0] ?? kid(parseXml('<x><repostOnWrite>false</repostOnWrite></x>').children[0], 'repostOnWrite');
    n.parent = fext;
    fext.children.push(n);
  }
  // A document form kind outside Documents holding nothing but repostOnWrite: an extension's dump writes no kind (2 of
  // 2; with handlers 11 of 11 write it); a configuration's does (конфигурация А 1 of 1).
  {
    const fe = edt.children?.[0]?.local === 'Form' ? edt.children[0] : edt;
    const k = kid(fe, 'extInfo');
    if (isExtensionProject(src) && !rel.startsWith('Documents/') && k && attrOf(k, 'type') === 'form:DocumentFormExtInfo' && kids(k).every((c) => c.local === 'repostOnWrite')) {
      fe.children = fe.children.filter((c) => c !== k);
      warn('guess', 'form-rev-bare-document-kind', `${rel}: a document form kind with no handlers outside Documents left out`);
    }
  }
  extensionActions(edt);
  const ctx = { depth: 0, extra, attrName: '', extension: isExtensionProject(src) };
  curCtx = ctx;
  const root = body('Form', 'Form', edt, null, ctx);
  actionCallTypes(root);
  ganttTablePaths(root);
  root.attrs = [...rootAttrsIn(rootAttrsOf(src), format), ...root.attrs.filter(([k]) => k !== 'name' && k !== 'id')];
  fixPictures(root, src, dir);
  undeclaredSchemaPrefix(root, new Set(root.attrs.filter(([k]) => k.startsWith('xmlns:')).map(([k]) => k.slice(6))));
  // Paths of dynamic lists the dump could not resolve get their ~ back (form-paths.mjs).
  {
    const fe = edt.children?.[0]?.local === 'Form' ? edt.children[0] : edt;
    const lists = new Map();
    for (const a of kids(fe, 'attributes')) {
      const x = kid(a, 'extInfo');
      if (x && attrOf(x, 'type') === 'form:DynamicListExtInfo') {
        lists.set(kid(a, 'name')?.text ?? '', { query: kid(x, 'queryText')?.text, mainTable: kid(x, 'mainTable')?.text, custom: kid(x, 'customQuery')?.text === 'true', fields: kids(x, 'fields').map((f) => kid(f, 'dataPath')?.text).filter(Boolean), calculated: kids(x, 'calculatedFields').map((f) => kid(f, 'dataPath')?.text).filter(Boolean) });
      }
    }
    if (lists.size) markPaths(root, makePathMarker(src, lists));
  }
  if (ctx.extension) unborrowedMainData(root, rel);
  fixDynamicNames(root, 1);
  // A borrowed form (and its base) whose command bar EDT names FormCommandBar: the dumps keep it unnamed (6 of 6;
  // a named bar of a borrowed form is always the base configuration's own name).
  if (base || /\/BaseForm\/Form\.form$/.test(rel)) {
    const bar = root.children?.find((c) => c.name === 'AutoCommandBar');
    const at = bar?.attrs.findIndex(([k, v]) => k === 'name' && v === 'FormCommandBar') ?? -1;
    if (at >= 0) {
      bar.attrs = bar.attrs.map((a, i) => (i === at ? ['name', ''] : a));
      warn('guess', 'form-rev-borrowed-bar-name', `${rel}: FormCommandBar of a borrowed form written unnamed, as in the dumps`);
    }
  }
  const schemeFields = new Set();
  const findFields = (n) => { if (n.name === 'GraphicalSchemaField') schemeFields.add(n.attrs.find(([k]) => k === 'name')?.[1]); (n.children || []).forEach(findFields); };
  findFields(root);
  renameSchemeCommands(root, schemeFields, 'CommandName', { AlignHLeft: 'AlignLeft', AlignHCenter: 'AlignCenter', AlignHRight: 'AlignRight' });
  const lines = ['<?xml version="1.0" encoding="UTF-8"?>'];
  write(root, '', lines);
  if (base) lines.splice(lines.length - 1, 0, ...(baseKindless ? withKindOf(base, lines) : base));
  const data = Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(lines.join('\r\n'), 'utf8')]);
  const outPath = rel.replace(/\/Form\.form$/, '/Ext/Form.xml');
  return [{ path: outPath, data }];
}
