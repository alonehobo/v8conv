// Value templates for the EDT -> Configurator form direction.
// A template pairs the shape of EDT nodes (leaf values become numbered slots) with the
// XML element they came from (leaves bound to a slot or kept as a literal). The learner
// (learn-form-rev.mjs) fills a TplStore from aligned pairs; the converter (form-rev.mjs)
// applies the learned templates to new EDT nodes.
import { el } from './xml-write.mjs';
import { warn } from './warn.mjs';
import { foreignIn } from './schema-guard.mjs';

const NO_XMLNS = (a) => !/^xmlns(:|$)/.test(a.name);

/** Slots (leaf texts and attribute values) and the value-free signature of EDT nodes. */
export function edtSig(nodes) {
  const slots = [];
  const walk = (n) => {
    const o = { n: n.name };
    const a = n.attrs.filter(NO_XMLNS).map((q) => {
      if (q.name === 'xsi:type') return [q.name, q.value];
      slots.push(q.value);
      return [q.name, '$'];
    });
    if (a.length) o.a = a;
    if (n.children.length) o.c = n.children.map(walk);
    else if (n.text === '') o.t = '';
    // The Configurator side keeps bare line feeds inside texts; EDT files may carry CRLF there.
    else { slots.push(n.text.replace(/\r\n/g, '\n')); o.t = '$'; }
    return o;
  };
  const sig = JSON.stringify(nodes.map(walk));
  return { sig, slots };
}

/** XML element -> skeleton (leaves numbered into `leaves`) and its value-free key. */
function xmlSkeleton(x, leaves) {
  const o = { n: x.name };
  const a = x.attrs.map((q) => {
    if (/^xmlns(:|$)/.test(q.name)) return [q.name, q.value, 1];
    leaves.push(q.value);
    return [q.name, `\u0000${leaves.length - 1}`];
  });
  if (a.length) o.a = a;
  if (x.children.length) o.c = x.children.map((c) => xmlSkeleton(c, leaves));
  else if (x.text === '') o.t = '';
  else { leaves.push(x.text); o.t = `\u0000${leaves.length - 1}`; }
  return o;
}

const bump = (m, k, by = 1) => m.set(k, (m.get(k) || 0) + by);

export class TplStore {
  constructor() { this.groups = new Map(); }

  /** One observation: EDT slots, signature and the XML element they produced. */
  learn(sig, slots, x) {
    const leaves = [];
    const sk = xmlSkeleton(x, leaves);
    // The skeleton without leaf numbers identifies the shape of the XML side.
    const shape = JSON.stringify(sk, (k, v) => (typeof v === 'string' && v.startsWith('\u0000') ? '$' : v));
    const key = `${sig}\u0002${shape}`;
    let g = this.groups.get(key);
    if (!g) this.groups.set(key, (g = { sig, sk, n: 0, slot: leaves.map(() => new Map()), lit: leaves.map(() => new Map()), vt: leaves.map(() => new Map()) }));
    g.n++;
    leaves.forEach((t, j) => {
      bump(g.lit[j], t);
      slots.forEach((s, i) => { if (s === t) bump(g.slot[j], i); });
      // A single EDT value: remember what it was written as (enumeration spellings differ between the formats).
      if (slots.length === 1) {
        if (!g.vt[j].has(slots[0])) g.vt[j].set(slots[0], new Map());
        bump(g.vt[j].get(slots[0]), t);
      }
    });
  }

  /** Best template per signature: { sig: skeleton with slots resolved }. */
  finish() {
    const best = new Map();
    for (const g of this.groups.values()) {
      const b = best.get(g.sig);
      if (!b || g.n > b.n) best.set(g.sig, g);
    }
    const out = {};
    for (const [sig, g] of best) {
      if (handledByRule(sig)) continue;
      let last = -1;
      const pick = (j) => {
        // Ties (equal texts in several slots) go to the first slot after the previous leaf's slot.
        const rank = (i) => (i > last ? i - last : 1e6 + Math.abs(i - j));
        const s = [...g.slot[j]].sort((a, b) => b[1] - a[1] || rank(a[0]) - rank(b[0]))[0];
        if (s) last = s[0];
        const l = [...g.lit[j]].sort((a, b) => b[1] - a[1])[0];
        const byValue = [...g.vt[j]].map(([v, m]) => [v, [...m].sort((a, b) => b[1] - a[1])[0]]);
        const acc = byValue.reduce((a, [, [, c]]) => a + c, 0);
        const exceptions = byValue.filter(([v, [t]]) => t !== v);
        // A value map beats both the identity and a literal when it explains more instances. A single EDT value
        // written otherwise is a map too, not a literal: another value must not become that text (ТОИР:
        // a report form's VerticalScroll UseWithoutStretch). The map keeps every value seen, identities included.
        if (exceptions.length && (byValue.length > 1 ? acc > Math.max(s ? s[1] : 0, l[1]) : acc >= l[1])) {
          return valueRule(Object.fromEntries(byValue.map(([v, [t]]) => [v, t])));
        }
        return s && s[1] >= l[1] ? `\u0001${s[0]}` : l[0];
      };
      const res = (v) => (typeof v === 'string' && v.startsWith('\u0000') ? pick(+v.slice(1)) : v);
      const walk = (o) => ({
        n: o.n,
        ...(o.a ? { a: o.a.map(([k, v, lit]) => [k, lit ? v : res(v)]) } : {}),
        ...(o.c ? { c: o.c.map(walk) } : {}),
        ...(o.t !== undefined ? { t: res(o.t) } : {}),
      });
      out[sig] = scrubLiteral(walk(g.sk), sig);
    }
    return out;
  }
}

const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1);
// The spelling rules a value slot may follow; a table stores the rule, never the values that taught it.
const RULES = {
  id: (x) => x,
  lc,
  // Numbers: EDT writes 12.0 where the Configurator writes 12.
  num: (x) => (/^-?\d+\.0$/.test(x) ? x.slice(0, -2) : x),
  // References to styles and colors: Style.X -> style:X (form-rev-values.mjs writes the same for a color feature).
  ref: (x) => {
    const i = x.indexOf('.');
    return i < 0 ? x : `${REF_PREFIX[x.slice(0, i)] || x.slice(0, i).toLowerCase()}:${x.slice(i + 1)}`;
  },
};
const REF_PREFIX = { Web: 'web', Style: 'style', Windows: 'win', System: 'sys', Palette: 'pal' };
/**
 * A format constant may stay in a table as an exception to its rule: an enumeration member, a boolean, a number.
 * Texts of a configuration (queries, paths, names of objects, pictures, styles) never do: they are what EDT keeps,
 * and a rule (or keep, for what EDT loses) writes them.
 */
export const isFormatConstant = (s) => s === '' || /^-?\d+(\.\d+)?$/.test(s)
  || (/^[A-Za-z][A-Za-z0-9]*(?:[.:][A-Za-z][A-Za-z0-9]*)?$/.test(s) && !foreignIn(s));

/**
 * A learned value map -> its rule: { s, r, m }. `r` names the rule the values seen mostly follow (RULES, or `path` for data
 * paths, whose ~ of an unresolved path EDT does not keep); `w` asks for a warning when a value not in `m` is written
 * (the values disagreed); `m` keeps only the exceptions that are format constants.
 */
export function valueRule(map, s = 0) {
  const all = Object.entries(map);
  const fits = (f) => all.filter(([k, t]) => f(k) === t).length;
  const same = fits(RULES.id);
  const tilde = all.filter(([k, t]) => t.startsWith(`~${k}`)).length;
  let r = 'id', w = 0, c;
  if (tilde && tilde + same === all.length) r = 'path';
  else if (!(same >= 2 && 2 * same > all.length)) {
    // The rule explaining most values (as is on a tie); free texts mostly written as is keep `id` without a warning.
    let best = same;
    for (const k of ['lc', 'num', 'ref']) { const n = fits(RULES[k]); if (n > best) { best = n; r = k; } }
    // One format constant written whatever the value (the type of a value: dates -> xs:dateTime): the constant is the rule.
    const tops = new Map();
    for (const [, t] of all) tops.set(t, (tops.get(t) || 0) + 1);
    const [top, tn] = [...tops].sort((a, b) => b[1] - a[1])[0];
    if (tn > best && isFormatConstant(top)) { best = tn; r = 'c'; c = top; }
    w = best < all.length || best < 2 ? 1 : 0;
  }
  const m = {};
  const by = r === 'c' ? () => c : RULES[r];
  for (const [k, t] of all) if (r !== 'path' && by(k) !== t && isFormatConstant(k) && isFormatConstant(t)) m[k] = t;
  return { s, r, ...(r === 'c' ? { c } : {}), ...(w ? { w } : {}), ...(Object.keys(m).length ? { m } : {}) };
}

// Features form-rev.mjs writes by hand before any template (form-rev-values.mjs typeNodes, uiNode): a template of
// theirs is never used, and its literals would be the texts of the configurations it was learned on (type names).
const UI_TYPES = new Set(['core:ColorRef', 'core:ColorDef', 'core:BorderDef', 'core:FontRef', 'core:FontDef', 'core:AutoFont']);
export function handledByRule(sig) {
  const ns = JSON.parse(sig);
  const e0 = ns[0];
  if (!e0) return false;
  if ((e0.c || []).some((c) => /^(types|typeId|\w+Qualifiers)$/.test(c.n))) return true;
  return ns.length === 1 && (e0.a || []).some(([k, v]) => k === 'xsi:type' && UI_TYPES.has(v));
}

/**
 * Does a template (or a learned default element) write a text of a configuration as a literal? Such a template was
 * learned from one configuration's value; it is left out, and the property is a gap (keep brings the value back).
 */
export function foreignLiteral(o) {
  if (!o || typeof o !== 'object') return false;
  const bad = (v) => typeof v === 'string' && !/^[\u0001\u0003]/.test(v) && !isFormatConstant(v);
  if ((o.a || []).some(([k, v, lit]) => !lit && !/^xmlns(:|$)/.test(k) && bad(v))) return true;
  if (bad(o.t)) return true;
  return (o.c || []).some(foreignLiteral);
}

/**
 * The same template (or default element) with every literal text of a configuration emptied: the element keeps its place
 * and shape (a placeholder the converter fills from EDT, form-rev.mjs record), the text is a gap keep brings back.
 */
export function scrubLiteral(o, sig) {
  o = bindColorRef(o, sig);
  if (!foreignLiteral(o)) return o;
  // A color written as #RRGGBB comes from the red, green, blue of an EDT color definition: bound to them (a rule, as
  // form-rev-values.mjs uiNode writes a color feature), not kept as the color one configuration had.
  const rgb = sig ? colorSlot(sig) : -1;
  const bad = (v) => typeof v === 'string' && !/^[\u0001\u0003]/.test(v) && !isFormatConstant(v);
  const fix = (v) => (rgb >= 0 && /^#[0-9A-F]{6}$/i.test(v) ? `\u0003${rgb}` : '');
  const walk = (x) => ({
    ...x,
    ...(x.a ? { a: x.a.map((q) => (!q[2] && !/^xmlns(:|$)/.test(q[0]) && bad(q[1]) ? [q[0], fix(q[1])] : q)) } : {}),
    ...(x.c ? { c: x.c.map(walk) } : {}),
    ...(bad(x.t) ? { t: fix(x.t) } : {}),
  });
  return walk(o);
}

/**
 * A color written as a reference (style:X, web:X ...) comes from the color of the only EDT color reference of a
 * signature: bound to it by the reference rule (Style.X -> style:X), not kept as the style item one configuration had.
 * An emptied one (a schema scrubbed before this rule) is bound the same way: an XML color is never empty.
 */
export function bindColorRef(o, sig) {
  const at = sig ? leafSlots(sig, 'color') : [];
  if (at.length !== 1) return o;
  const walk = (x) => {
    const color = (x.a || []).some(([k, v]) => k === 'xsi:type' && v === 'v8ui:Color');
    const ref = typeof x.t === 'string' && (/^(?:style|web|win|sys|pal):/.test(x.t) || (color && x.t === ''));
    return { ...x, ...(x.c ? { c: x.c.map(walk) } : {}), ...(ref ? { t: { s: at[0], r: 'ref' } } : {}) };
  };
  return walk(o);
}

/** Slots of the leaves of a signature named `name`, in slot order. */
function leafSlots(sig, name) {
  const names = [];
  const walk = (o) => {
    for (const [k, v] of o.a || []) if (v === '$') names.push(`@${k}`);
    if (o.c) o.c.forEach(walk);
    else if (o.t === '$') names.push(o.n);
  };
  JSON.parse(sig).forEach(walk);
  return names.flatMap((n, i) => (n === name ? [i] : []));
}

/** Slot of the red of the only EDT color definition (red, green, blue leaves in a row) of a signature, else -1. */
export function colorSlot(sig) {
  const names = [];
  const walk = (o) => {
    for (const [k, v] of o.a || []) if (v === '$') names.push(`@${k}`);
    if (o.c) o.c.forEach(walk);
    else if (o.t === '$') names.push(o.n);
  };
  JSON.parse(sig).forEach(walk);
  const at = [];
  for (let i = 0; i + 2 < names.length; i++) if (names[i] === 'red' && names[i + 1] === 'green' && names[i + 2] === 'blue') at.push(i);
  return at.length === 1 ? at[0] : -1;
}
const hex2 = (n) => Number(n || 0).toString(16).toUpperCase().padStart(2, '0');

/** Template + slots -> writer node. */
export function fillTpl(t, slots) {
  const val = (v, name) => {
    if (v && typeof v === 'object') {
      const x = slots[v.s] ?? '';
      if (v.m && x in v.m) return v.m[x];
      if (x === '') return x;
      // Data paths: the ~ of an unresolved path is not in EDT, so a path is written as is (form-paths.mjs marks it).
      if (v.r === 'path') {
        warn('loss', 'form-rev-unresolved-path', 'EDT keeps no ~ mark of an unresolved data path: paths written as resolved');
        return x;
      }
      const r = v.r === 'c' ? v.c : (RULES[v.r] || RULES.id)(x);
      // LoadTransparent is written again by the picture's own rule (form-rev.mjs fixPictures): no guess to report.
      if (v.w && name !== 'xr:LoadTransparent') warn('guess', 'form-rev-unseen-value', `${x} written as ${r}`);
      return r;
    }
    if (typeof v === 'string' && v.startsWith('\u0003')) {
      const i = +v.slice(1);
      return `#${hex2(slots[i])}${hex2(slots[i + 1])}${hex2(slots[i + 2])}`;
    }
    return typeof v === 'string' && v.startsWith('\u0001') ? slots[+v.slice(1)] ?? '' : v;
  };
  const node = (o) => el(o.n, (o.a || []).map(([k, v]) => [k, val(v)]),
    (o.c || []).map(node), o.c || o.t === undefined || o.t === '' ? undefined : val(o.t, o.n));
  return node(t);
}

/** Leaf-only wrapper check used to decide how a repeated feature is written. */
export const sameNames = (nodes) => nodes.every((n) => n.name === nodes[0].name);
