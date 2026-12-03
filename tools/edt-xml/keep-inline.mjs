// Single-pass keep of XML -> EDT (xml-keep.mjs): each dump item is converted, and what it wrote is converted
// back right away in the same worker and compared with the dump — no second plan of the project, no second
// read of its files.
//
// Converting back reads other files of the project too (the configuration's modes, common pictures and
// attributes, the main table of a list), so the items run in phases with a barrier between them (parallel.mjs):
//   0 — Configuration, CommonPictures, CommonAttributes: converted back at the start of the worker's next
//       phase or at its end, when every phase-0 file is on disk;
//   1 — the other descriptors (.mdo);
//   2 — everything else (forms, modules, templates …).
// What a phase reads of its own or a later phase is answered by the view of edt-fs.mjs.
import path from 'node:path';
import { convertItems } from './xml2edt.mjs';
import { planEdtFile, keepItem } from './edt2xml.mjs';
import { setWriteObserver, setReadObserver } from './io.mjs';
import { setEdtView, plannedDirs } from './edt-fs.mjs';
import { takeWarnings } from './warn.mjs';

const EARLY = /^(Configuration|CommonPictures|CommonAttributes)\//;

/** Phase of a plan item of the dump by its EDT target. */
export const keepPhase = (p) => (EARLY.test(p.target || '') ? 0 : p.kind === 'object' ? 1 : 2);

let state = null;
/** Worker state: planned EDT files (abs -> phase), their folders, phase-0 files waiting to be converted back. */
function init(src, planned) {
  if (state) return state;
  const map = new Map(planned.map(([rel, ph]) => [path.resolve(src, ...rel.split('/')), ph]));
  state = { planned: map, dirs: plannedDirs(map), deferred: [] };
  return state;
}

const newStats = () => ({ written: 0, pending: {}, unknown: [], failed: [], warnings: [], keeps: [], produced: [], keepFailed: [] });
function add(a, b) {
  a.written += b.written;
  for (const [k, n] of Object.entries(b.pending)) a.pending[k] = (a.pending[k] || 0) + n;
  a.unknown.push(...b.unknown);
  for (const f of b.failed) a.failed.push(f);
  for (const w of b.warnings) a.warnings.push(w);
  for (const k of b.keeps || []) a.keeps.push(k);
  for (const r of b.produced || []) a.produced.push(r);
}

/** Converts EDT files (src-relative) back and compares them with the dump; `overlay`: their texts in memory. */
function back(src, dump, rels, overlay, phase, stats) {
  setEdtView({ overlay, planned: state.planned, dirs: state.dirs, phase });
  // A file that does not convert back is a failure of the keep, not of the conversion (cli applyKeep reports it).
  const own = { failed: [], warnings: stats.warnings, keeps: stats.keeps, produced: stats.produced };
  try {
    for (const rel of rels) keepItem(src, dump, planEdtFile(rel), own);
  } finally {
    setEdtView(null);
  }
  for (const f of own.failed) stats.keepFailed.push(f);
}

/** Phase-0 files converted back once nothing of phase 0 is still being written (they may read no later phase). */
function flushDeferred(src, dump, stats) {
  if (!state.deferred.length) return;
  const rels = state.deferred;
  state.deferred = [];
  back(src, dump, rels, new Map(), 1, stats);
}

/** Worker entry (parallel.mjs, direction xml2edt-keep): items carry `phase`; `shared` is the merges map. */
export function convertKeepItems(dump, src, items, merges, { planned }) {
  init(src, planned);
  const stats = newStats();
  if (items[0]?.phase > 0) flushDeferred(src, dump, stats);
  for (const p of items) {
    const overlay = new Map();
    // What the item writes, and the dump files it reads: converting back compares with them without a second read
    // (a dump on a slow drive took most of the former keep pass).
    const written = [];
    setWriteObserver((abs, data) => { const k = path.resolve(abs); written.push(k); overlay.set(k, Buffer.isBuffer(data) ? data : Buffer.from(data)); });
    setReadObserver((abs, buf) => { const k = path.resolve(abs); if (!overlay.has(k)) overlay.set(k, buf); });
    let s;
    try { s = convertItems(dump, src, [p], merges); } finally { setWriteObserver(null); setReadObserver(null); }
    add(stats, s);
    const rels = written.map((k) => path.relative(src, k).split(path.sep).join('/'));
    if (p.phase === 0) { state.deferred.push(...rels); continue; }
    back(src, dump, rels, overlay, p.phase, stats);
    for (const w of takeWarnings()) stats.warnings.push(w);
  }
  return stats;
}

/** End of the worker: its phase-0 files not converted back yet (phase 0 is done when the last chunk is handed out). */
export function finishKeepItems(dump, src) {
  if (!state?.deferred.length) return null;
  const stats = newStats();
  flushDeferred(src, dump, stats);
  return stats;
}
