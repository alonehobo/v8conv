// Runs plan items on worker threads. Workers ask for the next chunk when done, so
// big forms and small modules even out without knowing file sizes in advance.
import os from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const DIRECTIONS = {
  xml2edt: async () => (await import('./xml2edt.mjs')).convertItems,
  edt2xml: async () => (await import('./edt2xml.mjs')).convertItems,
  keep: async () => (await import('./edt2xml.mjs')).keepItems,
  'xml2edt-keep': async () => { const m = await import('./keep-inline.mjs'); return Object.assign(m.convertKeepItems, { finish: m.finishKeepItems }); },
};

/** Default worker count: all cores but one, at most 16. */
// Workers also fit in free memory: on ERP 2.5 the process takes about 2.5 GB plus 0.8 GB per worker
// (16 workers 10.6 GB, 4 — 4.7–5.9 GB, 1 — 2.2 GB), so 5 GB free gives 3 workers.
const GB = 2 ** 30;
export const defaultJobs = () => Math.max(1, Math.min(16, (os.availableParallelism?.() ?? os.cpus().length) - 1,
  Math.floor((os.freemem() - 2.5 * GB) / (0.8 * GB))));

/** Merges counters returned by convertItems. */
function addStats(a, b) {
  a.written += b.written;
  for (const [k, n] of Object.entries(b.pending)) a.pending[k] = (a.pending[k] || 0) + n;
  a.unknown.push(...b.unknown);
  a.failed.push(...b.failed);
  for (const w of b.warnings || []) a.warnings.push(w);
  for (const c of b.checked || []) a.checked.push(c);
  for (const k of b.keeps || []) a.keeps.push(k);
  for (const r of b.produced || []) a.produced.push(r);
  for (const f of b.keepFailed || []) a.keepFailed.push(f);
  for (const p of b.outputs || []) a.outputs.push(p);
  for (const p of b.keepBody || []) a.keepBody.push(p);
  a.unchanged += b.unchanged || 0;
  return a;
}

const emptyTotal = () => ({ written: 0, pending: {}, unknown: [], failed: [], warnings: [], checked: [], keeps: [], produced: [], keepFailed: [], outputs: [], keepBody: [], unchanged: 0 });

/**
 * Starts `jobs` workers before the plan is known: they load their converters and schemas (the form schema takes
 * 1–2 s a worker) while the main thread walks the tree. `run` hands them the items; `close` stops them unused.
 * `extension`: the project is an extension (which form schema to load before its Configuration.mdo exists).
 */
export function startPool(direction, { root, out, check, track, extension, jobs = defaultJobs() }) {
  const workers = [], ready = [];
  let onReady = null, onMessage = null, failure = null, onFailure = null, alive = jobs, onExit = null;
  for (let i = 0; i < jobs; i++) {
    const w = new Worker(new URL(import.meta.url), { workerData: { direction, root, out, check, track, extension } });
    workers.push(w);
    w.on('message', (m) => {
      if (m.ready) { if (onReady) onReady(w); else ready.push(w); return; }
      onMessage(w, m);
    });
    w.on('error', (e) => { failure ??= e; onFailure?.(e); });
    w.on('exit', (code) => {
      if (code && !failure) { failure = new Error(`worker exited with ${code}`); onFailure?.(failure); }
      if (--alive === 0) onExit?.();
    });
  }
  return {
    close: () => Promise.all(workers.map((w) => w.terminate())),
    /** Converts `items`; `shared` (merges map) and `keep` go to every worker once. Returns the summed counters. */
    run({ items, shared, keep, chunk = 64, onProgress }) {
      const total = emptyTotal();
      // Items may carry a phase (sorted ascending): a chunk of a later phase starts only when every chunk of the
      // earlier ones is done (keep-inline.mjs); a worker asking meanwhile waits. A worker is told to finish only when
      // no chunk is left running, so what it does at its end (convert.finish) sees every file written.
      const phaseOf = (i) => items[i]?.phase ?? 0;
      let next = 0, done = 0, inflight = 0, phase = phaseOf(0);
      const parked = [];
      return new Promise((resolve, reject) => {
        if (failure) return reject(failure);
        onFailure = reject;
        onExit = () => resolve(total);
        const feed = (w) => {
          if (inflight && (next >= items.length || phaseOf(next) > phase)) { parked.push(w); return; }
          phase = phaseOf(next);
          let end = next;
          while (end < items.length && end - next < chunk && phaseOf(end) === phase) end++;
          const part = items.slice(next, end);
          next = end;
          if (part.length) inflight++;
          w.postMessage(part.length ? part : null);
        };
        onMessage = (w, m) => {
          addStats(total, m.stats);
          if (m.final) return;
          inflight--;
          done += m.count;
          onProgress?.(done, items.length);
          // The last chunk of a phase releases the waiting workers along with this one.
          const waiting = inflight ? [] : parked.splice(0);
          feed(w);
          for (const p of waiting) feed(p);
        };
        const begin = (w) => { w.postMessage({ setup: { shared, keep } }); feed(w); };
        onReady = begin;
        for (const w of ready.splice(0)) begin(w);
      });
    },
  };
}

/** Converts `items` with `jobs` workers (startPool + run). Returns the summed counters of convertItems. */
export function runParallel(direction, { root, out, items, shared, check, track, keep, extension, jobs = defaultJobs(), chunk = 64, onProgress }) {
  if (!items.length) return Promise.resolve(emptyTotal());
  const pool = startPool(direction, { root, out, check, track, extension, jobs: Math.min(jobs, Math.ceil(items.length / chunk)) });
  return pool.run({ items, shared, keep, chunk, onProgress });
}

if (!isMainThread && workerData?.direction) {
  const convert = await DIRECTIONS[workerData.direction]();
  const { root, out, check, track } = workerData;
  let shared, keep;
  const io = await import('./io.mjs');
  // What the worker reads of the EDT project stays in memory (edt-fs.mjs): forms read their object, configuration, owner.
  const edtSrc = workerData.direction === 'xml2edt-keep' ? out : workerData.direction === 'xml2edt' ? null : root;
  if (edtSrc) (await import('./edt-fs.mjs')).setEdtCache(edtSrc);
  // A check (`check`: { produced, reference }) compares each file with the reference instead of writing it.
  const checked = new Map();
  if (check) {
    const { checkSink } = await import('./compare.mjs');
    io.setWriteSink(checkSink(check.produced, check.reference, checked));
  }
  // Writing into an existing target: paths written and files left as they were (io.mjs setTrack).
  if (track) io.setTrack(true);
  // Files are written in the background while the next items convert (io.mjs flushWrites before each report) when
  // the process has enough I/O threads: Node's pool is 4 unless UV_THREADPOOL_SIZE is set before the process starts,
  // and 4 threads shared by every worker made it slower. With 64: XML -> EDT 3–6 % faster (БСП, конфигурация А).
  if (!check && +process.env.UV_THREADPOOL_SIZE >= 16) io.setAsyncWrites(true);
  // The schemas the direction needs, loaded while the main thread is still planning (startPool).
  if (workerData.direction !== 'xml2edt') {
    const fr = await import('./form-rev.mjs');
    fr.warmFormRev(workerData.direction === 'xml2edt-keep' ? !!workerData.extension : fr.isExtensionProject(root));
  }
  parentPort.on('message', async (part) => {
    if (part?.setup) { ({ shared, keep } = part.setup); return; }
    if (!part) {
      // A direction with work left for the end (keep-inline.mjs: phase-0 files converted back) sends it last.
      const last = convert.finish?.(root, out);
      if (last) parentPort.postMessage({ count: 0, stats: last, final: true });
      parentPort.close();
      return;
    }
    const stats = convert(root, out, part, shared, keep);
    for (const e of await io.flushWrites()) stats.failed.push(e);
    if (track) Object.assign(stats, io.takeTrack());
    stats.checked = [...checked];
    checked.clear();
    parentPort.postMessage({ count: part.length, stats });
  });
  parentPort.postMessage({ ready: true });
}
