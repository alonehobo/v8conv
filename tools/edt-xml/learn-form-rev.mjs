#!/usr/bin/env node
// Learns the EDT -> Configurator form rules (Form.form -> Ext/Form.xml) from the paired corpus.
// Per context (form root, item kind, companion, attribute ...) it records:
//   order  — Configurator child order (merged over all pairs);
//   props  — per EDT feature (item level / extInfo): the XML property, value templates
//            (EDT value shape -> XML element), and the emit rule: does the XML write the
//            property for this EDT value, and what does it write when EDT omits the feature;
//   kinds  — EDT item kind (xsi / type / extInfo) -> XML tag.
//   node tools/edt-xml/learn-form-rev.mjs <xml-ref> <edt-src> <out.json> [--only=<regex>] [--limit=N] [--every=K] [--also=<xml-ref>,<edt-src>]...
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseXml } from '../v8-xml.mjs';
import { kids, kid, attrOf } from './shape.mjs';
import { formProps, formFeature } from './form-names.mjs';
import { mergeOrder } from './order.mjs';
import { TplStore, edtSig, scrubLiteral } from './form-rev-tpl.mjs';
import { listForms } from './form-rev-files.mjs';
import { unfold85 } from './form-rev-85.mjs';
import { formatOfXml } from './modes.mjs';
import { splitBaseForm } from './form-files.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
// --ext: extension pairs; the forward schema of extensions (form-ext.json) is the one their dumps follow.
const fwd = JSON.parse(fs.readFileSync(path.join(here, 'schema', process.argv.includes('--ext') ? 'form-ext.json' : 'form.json'), 'utf8'));

export const STRUCT = new Set(['ChildItems', 'ContextMenu', 'ExtendedTooltip', 'AutoCommandBar', 'SearchStringAddition',
  'ViewStatusAddition', 'SearchControlAddition', 'Events', 'Attributes', 'Commands', 'Parameters', 'Columns',
  'CommandInterface', 'ConditionalAppearance', 'Settings', 'ListSettings', 'Table']);
export const COMPANION = { ContextMenu: 'contextMenu', ExtendedTooltip: 'extendedTooltip', AutoCommandBar: 'autoCommandBar',
  SearchStringAddition: 'searchStringAddition', ViewStatusAddition: 'viewStatusAddition', SearchControlAddition: 'searchControlAddition',
  Table: 'autoTable' };

export function itemKey(x) {
  const t = kid(x, 'Type')?.text;
  return t && /^(Button|UsualGroup|Popup|LabelDecoration|PictureDecoration|ButtonGroup)$/.test(x.local) ? `${x.local}[${t}]` : x.local;
}

const bump = (m, k, by = 1) => m.set(k, (m.get(k) || 0) + by);
const sub = (m, k, mk) => { if (!m.has(k)) m.set(k, mk()); return m.get(k); };

/** Key of an EDT value for the emit rule: exact for short values, the bare shape otherwise. */
export function valueKey(sig, slots) {
  const v = slots.join('\u0003');
  return v.length < 80 ? `${sig}\u0004${v}` : `${sig}\u0004*`;
}

function pairs(map, names) {
  const u = names.filter((n, i) => names.indexOf(n) === i);
  u.forEach((a, i) => {
    if (!map[a]) map[a] = { n: 0, after: {} };
    map[a].n++;
    for (let j = 0; j < i; j++) map[a].after[u[j]] = (map[a].after[u[j]] || 0) + 1;
  });
}

const ctxs = new Map();
// Pass 1 collects every XML property seen per context, so pass 2 can count its absence too.
const known = new Map();
let collecting = false;
const kinds = new Map();
const rootAttrs = new Map();
// The root's namespaces by the compatibility mode of the dump (older modes declare fewer): mode -> Map.
const rootAttrsBy = new Map();
let dumpMode = '';
// The dump is in the format of 8.5 (2.21 and later): some properties absent in EDT are written in one format only.
let dumpV85 = false;
const ctxOf = (key) => sub(ctxs, key, () => ({ n: 0, order: {}, attrOrder: {}, evOrder: {}, props: new Map() }));
const propOf = (c, wf, p) => sub(c.props, wf, () => ({
  names: new Map(), plain: new TplStore(), rep: new TplStore(), flat: new TplStore(), wrap: new Map(), repEv: 0, flatEv: 0, repPossible: 0,
  has: new Map(), absNone: 0, absVals: new Map(), absNone85: 0, absVals85: new Map(), attr: 0,
}));

/** Learns one EDT feature (all its nodes) against the XML property element(s) it came from. */
function learnValue(pi, ns, Ps, isAttr) {
  const P = Ps[0];
  if (Ps.length === 1) {
    const { sig, slots } = edtSig(ns);
    pi.plain.learn(sig, slots, P);
  }
  if (isAttr) return;
  // A repeated feature may be written as one wrapper with one child per node ...
  if (Ps.length === 1 && P.children.length === ns.length) {
    pi.repPossible++;
    if (ns.length > 1) pi.repEv++;
    ns.forEach((n, i) => { const s = edtSig([n]); pi.rep.learn(s.sig, s.slots, P.children[i]); });
    bump(pi.wrap, JSON.stringify({ n: P.name, a: P.attrs.map((a) => [a.name, a.value]) }));
  }
  // ... or as sibling elements of the same name (one per node).
  if (Ps.length === ns.length) {
    if (ns.length > 1) pi.flatEv++;
    ns.forEach((n, i) => { const s = edtSig([n]); pi.flat.learn(s.sig, s.slots, Ps[i]); });
  }
}

/** EDT feature names that differ from the XML property name (the forward converter renames them in `value`). */
const FEATURE = { AdditionSource: 'source', CommandSet: 'excludedCommands', Field: 'fields', CalculatedField: 'calculatedFields', Parameter: 'parameters' };
const FEATURE_DCS = { value: 'values', availableValue: 'availableValues' };

/** Type names of an aligned type description: EDT name -> XML element (tag, text / prefix). */
function learnTypes(ns, P) {
  const es = kids(ns[0], 'types').filter((t) => !UUID.test(t.text));
  const xs = P.children.filter((c) => c.local === 'Type' || c.local === 'TypeSet');
  if (es.length !== xs.length) return;
  const ROOT_PFX = /^(v8|xs|cfg|ent|app|lf|dcscor|dcssch|dcsset|v8ui|xr)$/;
  es.forEach((t, i) => {
    const x = xs[i];
    const m = /^(\w+):(.*)$/.exec(x.text);
    if (m && /^d\d+p\d+$/.test(m[1]) && x.nsmap?.[m[1]] && !t.text.includes('.')) {
      // Declared on the element itself: keep the namespace, the prefix is generated.
      bump(sub(typeNames, t.text, () => new Map()), JSON.stringify({ tag: x.name, dq: { ns: x.nsmap[m[1]], local: m[2] } }));
      return;
    }
    if (!m || !ROOT_PFX.test(m[1])) return;
    const dot = t.text.indexOf('.');
    if (dot >= 0 && m[2].startsWith(t.text.slice(0, dot))) bump(sub(typeNames, `${t.text.slice(0, dot)}.`, () => new Map()), JSON.stringify({ tag: x.name, pfx: m[1] }));
    else if (dot < 0) bump(sub(typeNames, t.text, () => new Map()), JSON.stringify({ tag: x.name, text: x.text }));
  });
}
const typeNames = new Map();
const dcsKinds = new Map();
/** A data composition schema record: every child is in the dcssch namespace. */
const isDcsRecord = (p) => p.children.length > 0 && p.children.every((c) => c.name.startsWith('dcssch:'));
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** `split`: the same node learned again under its extInfo kind (`Table#form:DynamicListTableExtInfo`), where defaults differ by kind. */
function learnNode(key, x, e, itemEl, extEl, split = false) {
  const base = key.replace(/#.*$/, '');
  if (collecting) {
    const set = sub(known, key, () => new Set());
    for (const p of formProps(x)) {
      if (STRUCT.has(p.local)) continue;
      set.add(p.local);
      if (isDcsRecord(p)) learnNode(`DCS.${p.local}`, p, null, null, null);
    }
    return;
  }
  const c = ctxOf(key);
  c.n++;
  pairs(c.order, x.children.map((k) => k.name));
  pairs(c.attrOrder, x.attrs.filter((a) => !/^xmlns(:|$)/.test(a.name) && !a.name.includes(':')).map((a) => a.name));
  const s = fwd[base] || {};
  const present = new Map();
  for (const p of formProps(x)) if (!STRUCT.has(p.local)) { if (!present.has(p.local)) present.set(p.local, []); present.get(p.local).push(p); }
  const names = new Set([...Object.keys(s.place || {}).filter((k) => !k.startsWith('event:') && !k.startsWith('companion:')), ...present.keys(), ...(known.get(base) || [])]);
  const attrNames = new Set(x.attrs.map((a) => a.local));
  for (const p of names) {
    if (p === 'Type' && s.type && s.type !== '-') continue;
    const place = s.place?.[p];
    const where = place ? place.split(':')[0] : 'item';
    const f = base.startsWith('DCS.') ? (FEATURE_DCS[p] || p.charAt(0).toLowerCase() + p.slice(1)) : FEATURE[p] || (place ? place.split(':')[1] : formFeature(base, p));
    // The same feature may sit at item level or in extInfo depending on the kind: both are searched.
    const wf = f.toLowerCase();
    const ns = [itemEl, extEl].filter(Boolean).flatMap((src) => kids(src).filter((k) => k.local.toLowerCase() === wf));
    // The title's formatted flag is an EDT feature of its own: the attribute is not part of the template.
    const Ps = (present.get(p) || []).map((q) => (q.attrs.some((a) => a.name === 'formatted') ? { ...q, attrs: q.attrs.filter((a) => a.name !== 'formatted') } : q));
    const pi = propOf(c, wf, p);
    const isAttr = attrNames.has(p) && Ps.length === 1 && !x.children.includes(present.get(p)[0]);
    if (Ps.length) bump(pi.names, Ps[0].name);
    if (isAttr) pi.attr++;
    if (ns.length && Ps.length) {
      const rec = Ps.length === ns.length && Ps.every(isDcsRecord);
      if (rec) {
        pi.rec = true;
        if (!split) ns.forEach((n, i) => {
          bump(sub(dcsKinds, `${n.local}|${attrOf(n, 'type') || '-'}`, () => new Map()), JSON.stringify({ n: Ps[i].name, a: Ps[i].attrs.map((a) => [a.name, a.value]) }));
          learnNode(`DCS.${p}`, Ps[i], n, n, null);
        });
      } else learnValue(pi, ns, Ps, isAttr);
      if (!split && ns[0] && Ps[0].children.some((q) => q.local === 'Type' || q.local === 'TypeSet')) learnTypes(ns, Ps[0]);
      const { sig, slots } = edtSig(ns);
      const k1 = valueKey(sig, slots);
      for (const k of [k1, `${sig}\u0004*`]) { const h = sub(pi.has, k, () => [0, 0]); h[0]++; }
    } else if (ns.length) {
      const { sig, slots } = edtSig(ns);
      for (const k of [valueKey(sig, slots), `${sig}\u0004*`]) { const h = sub(pi.has, k, () => [0, 0]); h[1]++; }
    } else if (Ps.length) {
      const P = Ps[0];
      const v = JSON.stringify({ n: P.name, a: P.attrs.map((a) => [a.name, a.value]), c: P.children.map(tmplOf), t: P.children.length ? undefined : P.text });
      bump(pi.absVals, v);
      if (dumpV85) bump(pi.absVals85, v);
    } else { pi.absNone++; if (dumpV85) pi.absNone85++; }
  }
  // Event order.
  const ev = kid(x, 'Events');
  if (ev) pairs(c.evOrder, kids(ev, 'Event').map((q) => attrOf(q, 'name')));
}

const tmplOf = (n) => ({ n: n.name, a: n.attrs.map((a) => [a.name, a.value]), c: n.children.map(tmplOf), t: n.children.length ? undefined : n.text });

function learnTree(key, x, e) {
  const ext = kid(e, 'extInfo');
  learnNode(key, x, e, e, ext);
  if (ext && attrOf(ext, 'type')) learnNode(`${key}#${attrOf(ext, 'type')}`, x, e, e, ext, true);
  const st = kid(x, 'Settings');
  const stType = st && attrOf(st, 'type');
  if (stType === 'DynamicList' && ext) learnNode(`${key}.Settings[${stType}]`, st, ext, ext, null);
  for (const [tag, f] of Object.entries(COMPANION)) {
    const xc = kid(x, tag);
    const ec = kid(e, f) || (f === 'autoTable' && ext ? kid(ext, f) : undefined);
    if (xc && ec) learnTree(`${key}>${tag}`, xc, ec);
  }
  const byName = (list) => new Map(list.map((k) => [kid(k, 'name')?.text, k]));
  const xi = kid(x, 'ChildItems');
  if (xi) {
    const m = byName(kids(e, 'items'));
    for (const ch of kids(xi)) {
      const ec = m.get(attrOf(ch, 'name'));
      if (!ec) continue;
      const ik = itemKey(ch);
      const kk = `${attrOf(ec, 'type') || '-'}|${kid(ec, 'type')?.text || '-'}|${attrOf(kid(ec, 'extInfo') || { attrs: [] }, 'type') || '-'}`;
      bump(sub(kinds, kk, () => new Map()), ik);
      learnTree(ik, ch, ec);
    }
  }
  const acx = kid(x, 'AutoCommandBar');
  const ace = kid(e, 'autoCommandBar');
  if (acx && ace && kid(acx, 'ChildItems')) {
    const m = byName(kids(ace, 'items'));
    for (const ch of kids(kid(acx, 'ChildItems'))) {
      const ec = m.get(attrOf(ch, 'name'));
      if (!ec) continue;
      const ik = itemKey(ch);
      bump(sub(kinds, `${attrOf(ec, 'type') || '-'}|${kid(ec, 'type')?.text || '-'}|${attrOf(kid(ec, 'extInfo') || { attrs: [] }, 'type') || '-'}`, () => new Map()), ik);
      learnTree(ik, ch, ec);
    }
  }
}

function learnList(key, xs, es) {
  const byName = new Map(es.map((k) => [kid(k, 'name')?.text, k]));
  for (const x of xs) {
    const e = byName.get(attrOf(x, 'name'));
    if (!e) continue;
    learnTree(key, x, e);
    const xc = kid(x, 'Columns');
    if (xc) learnList(`${key}.Column`, kids(xc), kids(e, 'columns'));
  }
}

function learnForm(xml, edt, text) {
  // The root's namespace declarations are not kept as attributes by the parser: read the open tag.
  const open = /<Form\s([^>]*)>/.exec(text)?.[1] ?? '';
  const ra = JSON.stringify([...open.matchAll(/([^\s=]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
  bump(rootAttrs, ra);
  if (dumpMode) { if (!rootAttrsBy.has(dumpMode)) rootAttrsBy.set(dumpMode, new Map()); bump(rootAttrsBy.get(dumpMode), ra); }
  learnTree('Form', xml, edt);
  for (const [tag, f, key] of [['Attributes', 'attributes', 'Attribute'], ['Commands', 'formCommands', 'Command'], ['Parameters', 'parameters', 'Parameter']]) {
    const xs = kid(xml, tag);
    if (xs) learnList(key, kids(xs).filter((q) => q.local !== 'ConditionalAppearance'), kids(edt, f));
  }
}

/** Finished schema of one property. */
function finishProp(pi) {
  const top = (m) => [...m].sort((a, b) => b[1] - a[1])[0]?.[0];
  const useFlat = pi.flatEv > 0;
  const useRep = !useFlat && pi.repEv > 0;
  // The bare-shape rule is the default; an exact value is kept only where it disagrees.
  const has = {};
  for (const [k, [y, n]] of pi.has) if (k.endsWith('\u0004*')) has[k] = y >= n ? 1 : 0;
  for (const [k, [y, n]] of pi.has) {
    if (k.endsWith('\u0004*')) continue;
    const star = has[`${k.slice(0, k.indexOf('\u0004'))}\u0004*`];
    const v = y >= n ? 1 : 0;
    if (star !== v) has[k] = v;
  }
  const absTotal = [...pi.absVals.values()].reduce((a, b) => a + b, 0);
  // Older formats decide the plain rule when they have enough files; 8.5 its own (abs85) where it disagrees.
  const v20 = new Map([...pi.absVals].map(([k, n]) => [k, n - (pi.absVals85.get(k) || 0)]).filter(([, n]) => n > 0));
  const abs20Total = [...v20.values()].reduce((a, b) => a + b, 0), none20 = pi.absNone - pi.absNone85;
  let abs = abs20Total + none20 >= 10 ? (abs20Total > none20 ? JSON.parse(top(v20)) : null)
    : absTotal > pi.absNone ? JSON.parse(top(pi.absVals)) : null;
  // Dumps of 8.5 disagreeing with the majority (CheckBoxType Auto: written in 2.20 only, конфигурация А 10 437 / БСП, УТ 11.6 none).
  const abs85Total = [...pi.absVals85.values()].reduce((a, b) => a + b, 0);
  let abs85 = abs85Total + pi.absNone85 >= 10 ? (abs85Total > pi.absNone85 ? JSON.parse(top(pi.absVals85)) : null) : abs;
  const diff85 = JSON.stringify(abs85) !== JSON.stringify(abs);
  // A default holding a configuration's text (a data path, a value) keeps its element, the text emptied: keep brings it back.
  abs = abs && scrubLiteral(abs);
  abs85 = abs85 && scrubLiteral(abs85);
  return {
    p: top(pi.names), attr: pi.attr > 0 || undefined, rec: pi.rec || undefined,
    tpl: (useFlat ? pi.flat : useRep ? pi.rep : pi.plain).finish(),
    ...(useFlat ? { flat: 1 } : useRep ? { rep: JSON.parse(top(pi.wrap)) } : {}),
    has, abs, ...(diff85 ? { abs85 } : {}),
  };
}

export function finish() {
  const out = { rootAttrs: JSON.parse(top1(rootAttrs)), rootAttrsBy: {}, kinds: {}, types: {}, dcsKinds: {}, ctx: {} };
  for (const [k, m] of rootAttrsBy) out.rootAttrsBy[k] = JSON.parse(top1(m));
  for (const [k, m] of dcsKinds) out.dcsKinds[k] = JSON.parse(top1(m));
  for (const [k, m] of typeNames) out.types[k] = JSON.parse(top1(m));
  for (const [k, m] of kinds) out.kinds[k] = top1(m);
  for (const [k, c] of ctxs) {
    out.ctx[k] = { n: c.n, order: mergeOrder(c.order), attrOrder: mergeOrder(c.attrOrder), evOrder: mergeOrder(c.evOrder), props: {} };
    for (const [wf, pi] of c.props) {
      const fp = finishProp(pi);
      if (fp.p) out.ctx[k].props[wf] = fp;
    }
  }
  return out;
}
const top1 = (m) => [...m].sort((a, b) => b[1] - a[1])[0]?.[0];

export function learnFrom(xmlRoot, edtSrc, opts = {}) {
  collecting = true;
  scan(xmlRoot, edtSrc, opts);
  collecting = false;
  return scan(xmlRoot, edtSrc, opts);
}

function scan(xmlRoot, edtSrc, { only, limit = Infinity, every = 1, offset = 0 } = {}) {
  let done = 0, failed = 0, i = 0;
  // Dumps in the format of 8.5 (2.21 and later, whatever the compatibility mode): EDT's folded features
  // are unfolded first (form-rev-85.mjs), as the converter does.
  const cfgText = fs.readFileSync(path.join(xmlRoot, 'Configuration.xml'), 'utf8');
  const v85 = (formatOfXml(cfgText) ?? '2.20') >= '2.21';
  dumpV85 = v85;
  // The dump's compatibility mode (an extension: ConfigurationExtensionCompatibilityMode), Version8_3_10 -> 8.3.10.
  dumpMode = (/<CompatibilityMode>Version(\d+)_(\d+)_(\d+)</.exec(cfgText) ?? /<ConfigurationExtensionCompatibilityMode>Version(\d+)_(\d+)_(\d+)</.exec(cfgText))?.slice(1).join('.') ?? '';
  for (const f of listForms(xmlRoot, only)) {
    if (i++ % every !== offset) continue;
    const target = path.join(edtSrc, ...f.form.split('/'));
    if (!fs.existsSync(target)) continue;
    try {
      // A borrowed form: the own part against Form.form, the base form against BaseForm/Form.form.
      const [text, baseText] = splitBaseForm(fs.readFileSync(path.join(xmlRoot, ...f.xml.split('/')), 'utf8'));
      const edt = parseXml(fs.readFileSync(target, 'utf8'));
      learnForm(parseXml(text), v85 ? unfold85(edt) : edt, text);
      const baseTarget = path.join(path.dirname(target), 'BaseForm', 'Form.form');
      if (baseText && fs.existsSync(baseTarget)) {
        const be = parseXml(fs.readFileSync(baseTarget, 'utf8'));
        learnForm(parseXml(baseText), v85 ? unfold85(be) : be, baseText);
      }
      done++;
    } catch (err) { failed++; if (failed < 5) console.error(f.xml, err.stack); }
    if (done >= limit) break;
  }
  return { done, failed };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [xmlRoot, edtSrc, outFile, ...rest] = process.argv.slice(2);
  const flag = (n) => rest.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const r = learnFrom(xmlRoot, edtSrc, { only: flag('only') ? new RegExp(flag('only')) : null, limit: +(flag('limit') || Infinity), every: +(flag('every') || 1), offset: +(flag('offset') || 0) });
  // More projects: --also=<xml-ref>,<edt-src> (repeatable); their statistics add up.
  for (const pair of rest.filter((x) => x.startsWith('--also=')).map((x) => x.slice(7).split(','))) {
    const q = learnFrom(pair[0], pair[1], {});
    r.done += q.done; r.failed += q.failed;
  }
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(finish()));
  console.log(`forms ${r.done}, failed ${r.failed}, contexts ${ctxs.size}`);
}
