// The learned data of our CF and form build and unpacking (web/v8-cf-skeletons.js, web/v8-cf-rules.js,
// web/v8-form-skeletons.js, web/v8-form-rules.js) keeps rules, not the
// values of the files it was learned from: names, synonyms, comments and ids of their objects are not data of the
// converter. This removes them; tests/v8-learned-clean.test.mjs keeps them out.
//   Skeletons: a record's strings are placeholders the build writes over from the XML (or leaves unused); a string
//     that is not a marker of the format becomes a stable stand-in, a UUID found in one file only (an object's own
//     id) a stable fake one, the file's name its key (srcKey, which the build's holdout compares).
//   Form skeletons: every string ({s}) that is not a marker becomes a stand-in (names of elements, texts), the id
//     and version of an object's urn a fake one and zeros; the builder writes them from the XML. Bare ids there are
//     types and classes: kept.
//   Form rules: the corpus examples of unresolved properties (a file and an element) are dropped.
//   Rules: map entries learned from a single value (a comment, a mask, a path of one configuration's object),
//     and exceptions keyed by an object's name, are dropped: the general converter takes those values.
//   node tools/v8-learned-clean.mjs [--check]   rewrites both files in place; --check only reports
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const req = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const { srcKey } = req('../web/v8-cf-build.js');

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;
/** Strings that are part of the format: type markers ("#", "B", "S", …), "Pattern", language codes. */
export const MARKER = /^(?:[A-Z#]|Pattern|[a-z]{2}(?:_[A-Z]{2})?)$/;
const hash = (s) => crypto.createHash('sha1').update(s).digest('hex');
/** A stand-in string: the same value gives the same stand-in, so equal strings stay equal. */
export const standIn = (v) => `v${hash(v).slice(0, 10)}`;
/** A stand-in id: f0f0f0f0- marks it, so a second cleaning keeps it. */
const fakeUuid = (u) => { const h = hash(u); return `f0f0f0f0-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`; };
const isStandIn = (v) => /^v[0-9a-f]{10}$/.test(v);

/** Brace-format strings ("…", "" inside) of `t` passed through fn (null keeps the string). */
export function mapStrings(t, fn) {
  let out = '', i = 0;
  while (i < t.length) {
    if (t[i] !== '"') { out += t[i++]; continue; }
    let j = i + 1, v = '';
    for (;;) {
      if (t[j] === '"' && t[j + 1] === '"') { v += '"'; j += 2; } else if (t[j] === '"' || j >= t.length) break; else v += t[j++];
    }
    const r = fn(v);
    out += r === null ? t.slice(i, j + 1) : `"${r.replace(/"/g, '""')}"`;
    i = j + 1;
  }
  return out;
}

/** UUIDs the converter's rules and code name (classes of member groups, types, properties): the platform's. */
function platformIds() {
  const ids = new Set();
  for (const name of ['v8-cf-rules.js', 'v8-cf-build.js', 'v8-cf-export.js', 'v8-export.js', 'v8-build.js', 'v8-metadata-context.js']) {
    const file = path.join(here, '..', 'web', name);
    if (fs.existsSync(file)) for (const u of fs.readFileSync(file, 'utf8').match(UUID) || []) ids.add(u);
  }
  return ids;
}

/** Skeletons ({ fmt: { kind: { key: [{ src, n, t }] } } }) without the values of their source files. */
export function cleanSkeletons(api, known = platformIds()) {
  const entries = [];
  for (const kinds of Object.values(api)) for (const keys of Object.values(kinds)) for (const list of Object.values(keys)) if (Array.isArray(list)) entries.push(...list);
  // A UUID in the records of two or more files is the platform's (a class, a type); one file's own is its object's.
  const files = new Map();
  for (const e of entries) for (const u of e.t.match(UUID) || []) { if (!files.has(u)) files.set(u, new Set()); files.get(u).add(e.src); }
  for (const e of entries) {
    e.t = mapStrings(e.t, (v) => (v === '' || MARKER.test(v) || isStandIn(v) ? null : standIn(v)));
    e.t = e.t.replace(UUID, (u) => (/^(?:0{8}|f0f0f0f0)-/.test(u) || known.has(u) || (files.get(u)?.size ?? 0) > 1 ? u : fakeUuid(u)));
    if (!/^f[0-9a-f]{8}$/.test(e.src)) e.src = srcKey(e.src);
  }
  return api;
}

/** Strings of a report's settings record that are the platform's defaults: the main variant's key, an empty id. */
const FORMAT_VALUES = new Set(['Основной', '00000000-0000-0000-0000-000000000000']);

/** Form skeletons ({ key: { c, inline, … } }, strings as {s}) without the values of the forms they were voted from. */
export function cleanFormSkeletons(S) {
  const walk = (v) => {
    if (!v || typeof v !== 'object') return;
    if (!Array.isArray(v) && typeof v.s === 'string') {
      const urn = /^(urn:form:(?:ext|md):\d+:)([0-9a-f-]{36})(?:@v=(['"])[0-9a-f]*\3)?$/.exec(v.s);
      /* a reference to an object (the report itself, a settings form): its form stays, the id and version do not */
      if (urn) v.s = urn[1] + (/^f0f0f0f0-/.test(urn[2]) ? urn[2] : fakeUuid(urn[2])) + (urn[3] ? `@v=${urn[3]}${'0'.repeat(40)}${urn[3]}` : '');
      /* the report's own name: the prefix tells the builder where to write the name of the one it builds */
      else if (/^Внешн(?:ий|яя)(?:Отчет|Обработка)\./.test(v.s)) { const [head, name] = v.s.split(/\.(.*)/); if (!isStandIn(name)) v.s = `${head}.${standIn(name)}`; }
      else if (!(v.s === '' || MARKER.test(v.s) || FORMAT_VALUES.has(v.s) || isStandIn(v.s))) v.s = standIn(v.s);
      return;
    }
    for (const x of Object.values(v)) walk(x);
  };
  walk(S);
  return S;
}

/** Form rules without the corpus examples of unresolved properties; returns the count of dropped examples. */
export function cleanFormRules(R) {
  let dropped = 0;
  for (const kind of Object.values(R.unresolved || {})) for (const prop of Object.values(kind)) {
    if (prop && prop.corpus && 'ex' in prop.corpus) { delete prop.corpus.ex; dropped++; }
  }
  return dropped;
}

/** A map value naming an object of one configuration (a reference, a data path, a name) or a link. */
const OWN_VALUE = /<(?:xr:)?(?:Ref|DataPath|Name)>[^<]*[А-Яа-яЁё]|https?:\/\//;
/** A map key holding a free text: {"S","text"} or "text". */
const TEXT_KEY = /^\{"S","(?:[^"]|"")+"\}$|^"(?:[^"]|\\")*[А-Яа-яЁё][^"]*"$/;

/** Rules without values learned from single objects; returns the count of dropped entries. */
export function cleanRules(R) {
  let dropped = 0;
  const walk = (v) => {
    if (!v || typeof v !== 'object') return;
    if (v.map && typeof v.map === 'object' && !Array.isArray(v.map)) {
      for (const [k, x] of Object.entries(v.map)) if (TEXT_KEY.test(k) || (typeof x === 'string' && OWN_VALUE.test(x))) { delete v.map[k]; dropped++; }
    }
    if (v.unless && v.unless.tag === 'Name') { delete v.unless; dropped++; }
    for (const x of Object.values(v)) walk(x);
  };
  walk(R);
  return dropped;
}

/** The JSON object literal after `marker` in a generated script: [start, end, value]. */
function literal(text, marker) {
  const start = text.indexOf(marker) + marker.length;
  if (start < marker.length) throw new Error(`no ${marker.trim()}`);
  let depth = 0, inStr = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inStr) { if (c === '\\') i++; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return [start, i + 1, JSON.parse(text.slice(start, i + 1))];
  }
  throw new Error(`unterminated ${marker.trim()}`);
}

export function cleanFile(file, marker, clean) {
  const text = fs.readFileSync(file, 'utf8');
  const [start, end, value] = literal(text, marker);
  const info = clean(value);
  return { text: text.slice(0, start) + JSON.stringify(value) + text.slice(end), info, changed: JSON.stringify(value) !== text.slice(start, end) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const web = path.join(here, '..', 'web');
  const jobs = [
    [path.join(web, 'v8-cf-skeletons.js'), 'var api = ', cleanSkeletons],
    [path.join(web, 'v8-cf-rules.js'), 'var R = ', cleanRules],
    [path.join(web, 'v8-form-skeletons.js'), 'var SKELETONS = ', cleanFormSkeletons],
    [path.join(web, 'v8-form-rules.js'), 'root.V8FormRules = ', cleanFormRules],
  ];
  let dirty = false;
  for (const [file, marker, clean] of jobs) {
    const r = cleanFile(file, marker, clean);
    console.log(`${path.basename(file)}: ${r.changed ? 'cleaned' : 'clean'}${typeof r.info === 'number' ? ` (${r.info} entries)` : ''}`);
    if (r.changed) { dirty = true; if (!check) fs.writeFileSync(file, r.text); }
  }
  if (check && dirty) process.exit(1);
}
