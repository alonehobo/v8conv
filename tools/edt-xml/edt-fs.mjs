// Reads of the EDT side by the converters going back (EDT -> XML).
//
// Normally they are the disk. During the single-pass keep of XML -> EDT (keep-inline.mjs) an item is converted
// back right after it is converted, while other workers are still writing the project, so a view is set:
//   - the files the item has just written come from memory (`overlay`);
//   - a file the run writes in the current or a later phase (`planned`) exists before it is on disk, and reading
//     it is an error (a dependency the phases do not order), never a silent miss;
//   - files of earlier phases are complete on disk and read from there.
//
// A run converting a whole project turns on a cache of what it reads (setEdtCache): a form reads the descriptor of
// its object, the configuration, the keep comment of its owner, so half the reads of EDT -> XML were repeats.
import fs from 'node:fs';
import path from 'node:path';

/** { overlay: Map<abs, Buffer>, planned: Map<abs, phase>, dirs: Map<abs dir, Map<name, phase>>, phase } or null. */
let view = null;
export function setEdtView(v) { view = v; }
export const edtView = () => view;

/** { root, files: Map<abs, {buf, str}>, bytes, exists: Map<abs, bool>, dirs: Map<key, entries> } or null. */
let cache = null;
// Past this the cache starts over: items come in path order, so what a form needs is read again soon after.
const CACHE_BYTES = 128 * 2 ** 20;
/** On (the EDT src folder) for a run whose EDT side is only read or written once (a worker, edt2xml): files under
 * it read once stay in memory; other reads (the dump) go to the disk. Null turns it off. */
export function setEdtCache(root) {
  cache = root ? { root: path.resolve(root) + path.sep, files: new Map(), bytes: 0, exists: new Map(), dirs: new Map() } : null;
}
const cached = (k) => cache && k.startsWith(cache.root);

/** A disk read through the cache: a file is written once in a run, so a read that succeeded stays true. */
function diskRead(p, k, opt) {
  if (!cached(k)) return fs.readFileSync(p, opt);
  let e = cache.files.get(k);
  if (!e) {
    e = { buf: fs.readFileSync(p), str: null };
    if (cache.bytes + e.buf.length > CACHE_BYTES) { cache.files.clear(); cache.bytes = 0; }
    cache.files.set(k, e);
    cache.bytes += e.buf.length;
  }
  const en = enc(opt);
  if (!en) return e.buf;
  if (en !== 'utf8' && en !== 'utf-8') return e.buf.toString(en);
  return (e.str ??= e.buf.toString('utf8'));
}

const key = (p) => path.resolve(String(p));
const enc = (opt) => (typeof opt === 'string' ? opt : opt?.encoding);
/** A planned path the current phase cannot rely on being on disk yet. */
const pending = (k) => { const ph = view.planned.get(k); return ph !== undefined && ph >= view.phase; };

/** Directory index of planned files: every ancestor folder -> its entries with the latest phase writing under them. */
export function plannedDirs(planned) {
  const dirs = new Map();
  for (const [file, ph] of planned) {
    let child = file;
    for (let dir = path.dirname(child); dir !== child; child = dir, dir = path.dirname(dir)) {
      let m = dirs.get(dir);
      if (!m) dirs.set(dir, (m = new Map()));
      const name = path.basename(child);
      if ((m.get(name) ?? -1) >= ph) break;
      m.set(name, ph);
    }
  }
  return dirs;
}

export function readFileSync(p, opt) {
  if (view) {
    const k = key(p);
    const b = view.overlay.get(k);
    if (b) return enc(opt) ? b.toString(enc(opt)) : b;
    if (pending(k)) throw new Error(`${p}: read before its phase wrote it (single-pass keep, keep-inline.mjs)`);
    return diskRead(p, k, opt);
  }
  return diskRead(p, key(p), opt);
}

export function existsSync(p) {
  if (view) {
    const k = key(p);
    if (view.overlay.has(k) || pending(k)) return true;
    for (const ph of view.dirs.get(k)?.values() || []) if (ph >= view.phase) return true;
    for (const o of view.overlay.keys()) if (o.startsWith(k + path.sep)) return true;
    return fs.existsSync(p);
  }
  // Without a view nothing is written to the EDT side during the run: what exists is known after one look.
  const k = key(p);
  if (!cached(k)) return fs.existsSync(p);
  let r = cache.exists.get(k);
  if (r === undefined) cache.exists.set(k, (r = cache.files.has(k) || fs.existsSync(p)));
  return r;
}

/** NTFS lists a folder in upper-case ordinal order: names added from the view keep it. */
const ntfsOrder = (a, b) => { const x = a.toUpperCase(), y = b.toUpperCase(); return x < y ? -1 : x > y ? 1 : 0; };

export function readdirSync(p, opt) {
  if (!view) {
    const kp = key(p);
    if (!cached(kp + path.sep)) return fs.readdirSync(p, opt);
    const k = `${opt?.withFileTypes ? 'd' : 'n'}${kp}`;
    let r = cache.dirs.get(k);
    if (!r) cache.dirs.set(k, (r = fs.readdirSync(p, opt)));
    // A copy: callers sort and filter what they get.
    return r.slice();
  }
  const k = key(p);
  const extra = new Map();
  for (const [name, ph] of view.dirs.get(k) || []) if (ph >= view.phase) extra.set(name, true);
  for (const o of view.overlay.keys()) {
    if (!o.startsWith(k + path.sep)) continue;
    const rest = o.slice(k.length + 1);
    const i = rest.indexOf(path.sep);
    extra.set(i < 0 ? rest : rest.slice(0, i), true);
  }
  const disk = fs.existsSync(p) ? fs.readdirSync(p, { withFileTypes: true }) : [];
  if (!extra.size) return opt?.withFileTypes ? disk : disk.map((e) => e.name);
  const isDir = new Map(disk.map((e) => [e.name, e.isDirectory()]));
  for (const name of extra.keys()) {
    if (isDir.has(name)) continue;
    const full = path.join(k, name);
    isDir.set(name, view.dirs.has(full) || [...view.overlay.keys()].some((o) => o.startsWith(full + path.sep)));
  }
  const names = [...isDir.keys()].sort(ntfsOrder);
  if (!opt?.withFileTypes) return names;
  return names.map((name) => ({ name, isDirectory: () => isDir.get(name), isFile: () => !isDir.get(name) }));
}

export default { readFileSync, existsSync, readdirSync, setEdtCache };
