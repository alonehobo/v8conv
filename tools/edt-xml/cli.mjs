#!/usr/bin/env node
// Own Configurator XML <-> 1C:EDT converter.
//   node tools/edt-xml/cli.mjs xml2edt <dump> <project> [--jobs=N] [--only=<regex>] [--force]
//   node tools/edt-xml/cli.mjs edt2xml <project> <dump> [--jobs=N] [--only=<regex>] [--force]
//   node tools/edt-xml/cli.mjs roundtrip <project> <work-dir> [--only=<regex>]  (EDT -> XML -> EDT, compared with the project)
//   --objects=<list> (xml2edt, edt2xml): only these objects, written into an existing target; comma-separated
//   `Catalog.Товары`, `Catalogs/Товары`, `Subsystem.A.Subsystem.B`, `Configuration` (select.mjs). An object added
//   or removed brings the configuration along (it lists its objects). Files of the selected objects that the run
//   no longer writes are reported as stale; with --mirror they are deleted. --exact-objects: the configuration is
//   never added.
//   --mirror (xml2edt, edt2xml): the target follows the source: a non-empty target is allowed (an EDT project /
//   a dump), files already equal are not rewritten, files the run does not write are deleted (in src/ of the
//   project, in the whole dump; with --objects in the selected objects only).
//   --check=<reference> (xml2edt, edt2xml; roundtrip --check): nothing is written, each file is compared
//   with the reference in the workers and the compare report is printed.
//   node tools/edt-xml/cli.mjs xmltrip <dump> <work-dir>  (XML -> EDT -> XML, compared with the dump;
//   what EDT cannot hold is kept in comments of its files, xml-keep.mjs; xml2edt --no-keep leaves them out)
// xml2edt of an extension: --base-project=<name of the base EDT project> (the manifest names it; the dump does not),
// --base-dump=<XML dump of the base configuration> (a borrowed form without a main attribute takes its kind from there).
//   node tools/edt-xml/cli.mjs compare <produced> <reference> [--only=<regex>] [--top=N] [--json=<file>]
// --jobs=1 runs in this thread; the default is all cores but one, fewer when free memory is short (parallel.mjs).
// Anything the converter cannot carry over exactly (a guess, a default, a dropped part) is a warning:
// a summary goes to stderr, the full list to --warnings=<file.json>, and the exit code is 3
// (1 when a file failed). Exit code 0 means every file was converted by known rules.
import fs from 'node:fs';
import path from 'node:path';
import { planConversion, ensureEmptyDir, dumpExternals } from './xml2edt.mjs';
import { projectFiles, unknownFiles, unknownBack, isUnknownToEdt } from './project-files.mjs';
import { withKeep, splitKeep, wholeEntry, wholeFile } from './xml-keep.mjs';
import { writeFile, setWriteSink, listFilesAsync, setTrack, takeTrack } from './io.mjs';
import { makeSelection, selectionOf, parseSelector, listScope, presence, dumpHas, edtHas, staleFiles, pruneStale, assertMirrorTarget, isOwnFile, objectOfFile, missingObjects } from './select.mjs';
import { formatOfXml, isKnownFormat } from './modes.mjs';
import { runParallel, startPool, defaultJobs } from './parallel.mjs';
import { compareTrees, compareChecked, checkSink, formatReport } from './compare.mjs';
import { formatWarnings, takeWarnings, warn, warnFile } from './warn.mjs';
import { ensureSchemas } from './schemas.mjs';

// A public copy keeps its big schemas gzipped: unpacked before any worker loads them.
ensureSchemas();

const [command, ...rest] = process.argv.slice(2);
const flags = Object.fromEntries(rest.filter((a) => a.startsWith('--')).map((a) => {
  const i = a.indexOf('=');
  return i < 0 ? [a.slice(2), true] : [a.slice(2, i), a.slice(i + 1)];
}));
const args = rest.filter((a) => !a.startsWith('--'));

/** Small LCS line diff: `-` reference only, `+` ours only. */
function lineDiff(a0, b0, context) {
  // Common head and tail are not diffed.
  let h = 0;
  while (h < a0.length && h < b0.length && a0[h] === b0[h]) h++;
  let t = 0;
  while (t < a0.length - h && t < b0.length - h && a0[a0.length - 1 - t] === b0[b0.length - 1 - t]) t++;
  const a = a0.slice(Math.max(0, h - context), a0.length - Math.max(0, t - context));
  const b = b0.slice(Math.max(0, h - context), b0.length - Math.max(0, t - context));
  const n = a.length, m = b.length;
  if (n * m > 4e7) return `too large to diff (${n} x ${m} lines)`;
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const ops = [];
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { ops.push([' ', a[i]]); i++; j++; }
    else if (j < m && (i >= n || dp[i][j + 1] >= dp[i + 1][j])) { ops.push(['+', b[j]]); j++; }
    else { ops.push(['-', a[i]]); i++; }
  }
  const keep = ops.map((o, k) => o[0] !== ' ' || ops.slice(Math.max(0, k - context), k + context + 1).some((x) => x[0] !== ' '));
  const out = [];
  ops.forEach((o, k) => { if (keep[k]) out.push(`${o[0]} ${o[1]}`); else if (keep[k - 1]) out.push('…'); });
  const changed = ops.filter((o) => o[0] !== ' ').length;
  return changed ? `${changed} changed lines\n${out.join('\n')}` : 'identical';
}
const only = flags.only ? new RegExp(flags.only) : undefined;

/** Progress line on stderr, at most twice a second. */
function progress(label) {
  let last = 0;
  return (done, total) => {
    const now = Date.now();
    if (now - last < 500 && done < total) return;
    last = now;
    process.stderr.write(`\r${label} ${done}/${total} (${Math.floor((100 * done) / total)}%)`);
    if (done === total) process.stderr.write('\n');
  };
}

/** All warnings of the run (both passes of a round trip). */
const allWarnings = [];

function report(stats, t0, tPlan, extra) {
  const { unknown, failed, warnings = [], outputs, keepBody, unchanged, ...rest } = stats;
  // A large project has more warnings than a spread call takes arguments (ERP 2.5).
  for (const w of warnings) allWarnings.push(w);
  console.log(JSON.stringify({
    ...rest, ...extra, unknown: unknown.length, unknownSamples: unknown.slice(0, 10),
    failed: failed.length, failedSamples: failed.slice(0, 10), warnings: warnings.length,
    planSeconds: (tPlan - t0) / 1000, seconds: (Date.now() - t0) / 1000,
  }, null, 1));
  if (failed.length) process.exitCode = 1;
  // Warnings go to stderr: what could not be carried over exactly, with sample files.
  for (const l of formatWarnings(warnings)) console.error(l);
}

/** End of a conversion: the full list to --warnings=<file>; exit code 3 when anything was guessed or dropped. */
process.on('beforeExit', () => {
  if (flags.warnings) fs.writeFileSync(flags.warnings, JSON.stringify(allWarnings, null, 1));
  // --require-complete: data left out is an error; what EDT itself does not keep (loss) and a guess stay warnings.
  const dropped = flags['require-complete'] ? allWarnings.filter((w) => w.kind === 'drop') : [];
  if (dropped.length) {
    console.error(`--require-complete: ${dropped.length} left out, e.g. ${dropped[0].file}: ${dropped[0].code} ${dropped[0].detail}`);
    process.exitCode = 1;
  }
  if (allWarnings.length && !process.exitCode) process.exitCode = 3;
});

const jobs = +flags.jobs || defaultJobs();

/** Configurator dump -> EDT project. */
async function runXml2Edt(dump, project, filter, reference, checkFilter, { sel, mirror } = {}) {
  const track = !reference && (mirror || !!sel);
  const src = path.join(project, 'src');
  if (!flags.force && !track && !reference) ensureEmptyDir(project);
  if (mirror && !sel && !reference) try { assertMirrorTarget(src, 'Configuration/Configuration.mdo', 'an EDT project'); } catch (e) { console.error(e.message); process.exit(2); }
  // The configuration's keep entries before it is rewritten: what nothing produces is kept there (runKeep).
  const oldConfigKeep = sel && !reference ? readKeep(path.join(src, 'Configuration', 'Configuration.mdo')) : null;
  const only = filter;
  if (sel) filter = both(sel.dump, filter);
  setTrack(track);
  const t0 = Date.now();
  // Workers inherit the environment: the base configuration's dump for borrowed forms (form.mjs).
  if (flags['base-dump']) process.env.EDT_XML_BASE_DUMP = path.resolve(flags['base-dump']);
  const check = reference && { produced: project, reference };
  // What EDT loses goes into the EDT files (xml-keep.mjs) — for a whole dump or selected objects written to disk.
  // By default in the same pass: each item is converted back in its worker right after it is written
  // (keep-inline.mjs); --keep-two-pass converts the written project back afterwards (the former way, for comparison).
  const keep = !check && (!filter || (sel && !only)) && !flags['no-keep'];
  const inline = keep && !flags['keep-two-pass'];
  // A whole dump: the workers start (and load their schemas) while the dump is walked and planned.
  const pool = filter ? null : startPool(inline ? 'xml2edt-keep' : 'xml2edt', { root: dump, out: src, check, track, extension: isExtensionDump(dump), jobs });
  // Selected objects: only their folders are read (listScope).
  let dumpFiles, items, merges, merged;
  try {
    dumpFiles = sel ? await listScope(dump, sel, 'dump') : await listFilesAsync(dump);
    checkFormat(dump, dumpFiles);
    ({ items, merges, merged } = planConversion(dump, filter, dumpFiles));
  } catch (e) { await pool?.close(); throw e; }
  // The configuration lists an object the dump does not hold: the project would name an object without files.
  const missing = filter ? [] : missingObjects(dump, dumpFiles);
  const tPlan = Date.now();
  const convert = (direction, opts) => (pool ? pool.run(opts) : runParallel(direction, { root: dump, out: src, check, track, jobs, ...opts }));
  const extras = () => {
    // Project files outside src (.project, DT-INF/PROJECT.PMF, .settings) — for a whole dump only:
    // a configuration or external data processors and reports.
    if (filter) return 0;
    const isConfiguration = fs.existsSync(path.join(dump, 'Configuration.xml'));
    const externals = isConfiguration ? [] : [...dumpExternals(dump, dumpFiles).keys()].sort();
    if (!isConfiguration && !externals.length) return 0;
    let n = 0;
    for (const f of [...projectFiles({ dump, baseProject: flags['base-project'], externals }), ...unknownFiles(dump, dumpFiles)]) { writeFile(project, f.path, f.data); n++; }
    return n;
  };
  let stats;
  if (inline) {
    // Converting back reads the project's format (DT-INF/PROJECT.PMF): the project files go first.
    const early = extras();
    const warnings = takeWarnings();
    const { keepPhase } = await import('./keep-inline.mjs');
    const phased = items.map((p) => ({ ...p, phase: keepPhase(p) })).sort((a, b) => a.phase - b.phase);
    const planned = phased.filter((p) => p.target).map((p) => [p.target, p.phase]);
    stats = await convert('xml2edt-keep', { items: phased, shared: merges, keep: { planned }, onProgress: progress('xml2edt') });
    stats.written += early;
    for (const w of warnings) stats.warnings.push(w);
  } else {
    stats = await convert('xml2edt', { items, shared: merges, onProgress: progress('xml2edt') });
  }
  const checked = new Map(stats.checked);
  if (check) setWriteSink(checkSink(project, reference, checked));
  if (!inline) {
    stats.written += extras();
    for (const w of takeWarnings()) stats.warnings.push(w);
  }
  setWriteSink(null);
  if (missing.length) {
    warnFile('Configuration.xml');
    for (const m of missing) warn('loss', 'missing-object', `${m} is listed in ChildObjects, the dump has no such file`);
    for (const w of takeWarnings()) stats.warnings.push(w);
  }
  delete stats.checked;
  const kept = { keeps: stats.keeps, produced: stats.produced, failed: stats.keepFailed };
  delete stats.keeps; delete stats.produced; delete stats.keepFailed;
  const tracked = takeTracked(stats);
  report(stats, t0, tPlan, { merged, jobs });
  if (check) await printCheck(checked, reference, checkFilter, !!filter);
  else if (inline) applyKeep(dump, project, dumpFiles, kept, { sel, keepBody: tracked?.keepBody, oldConfigKeep });
  else if (keep) await runKeep(dump, project, dumpFiles, { sel, keepBody: tracked?.keepBody, oldConfigKeep });
  else if (tracked?.keepBody.length) for (const p of tracked.keepBody) rewrite(p, (t) => withKeep(t, {}));
  if (tracked) await finishTracked(src, tracked, sel, 'edt', mirror, stats.failed);
  return stats;
}

/** A dump in a format newer than the converter knows is refused: its new elements would be dropped or guessed. */
function checkFormat(dump, files) {
  const root = files.includes('Configuration.xml') ? 'Configuration.xml' : [...dumpExternals(dump, files).keys()].map((n) => `${n}.xml`)[0];
  if (!root) return;
  const format = formatOfXml(fs.readFileSync(path.join(dump, root), 'utf8').slice(0, 4096));
  if (format && !isKnownFormat(format)) {
    console.error(`${root}: XML format ${format} is not supported, the last known one is 2.22`);
    process.exit(1);
  }
}

/** The dump is of an extension (its form schema differs, form-rev.mjs). */
function isExtensionDump(dump) {
  try { return fs.readFileSync(path.join(dump, 'Configuration.xml'), 'utf8').includes('<ConfigurationExtensionPurpose>'); } catch { return false; }
}

/** A filter of both tests (either may be absent). */
const both = (a, b) => (b ? { test: (r) => a.test(r) && b.test(r) } : a);

/** Keep entries of an EDT file ({} when none or no file). */
function readKeep(p) {
  try { return splitKeep(fs.readFileSync(p, 'utf8')).keep?.f || {}; } catch { return {}; }
}

/** Rewrites a text file through `fn` when that changes it. */
function rewrite(p, fn) {
  const text = fs.readFileSync(p, 'utf8');
  const next = fn(text);
  if (next !== text) fs.writeFileSync(p, next, 'utf8');
  return next !== text;
}

/** Tracked writes of workers and of this thread (setTrack), taken out of the stats before the report. */
function takeTracked(stats) {
  const own = takeTrack();
  setTrack(false);
  if (!own) return null;
  const t = { outputs: [...stats.outputs, ...own.outputs], keepBody: [...stats.keepBody, ...own.keepBody], unchanged: stats.unchanged + own.unchanged };
  delete stats.outputs; delete stats.keepBody; delete stats.unchanged;
  return t;
}

/** Files of the target scope not written by the run: reported, deleted with --mirror. */
async function finishTracked(root, tracked, sel, side, mirror, failed = []) {
  const files = sel ? await listScope(root, sel, side) : fs.existsSync(root) ? await listFilesAsync(root) : [];
  // Files that are not of a dump or a project are the user's own: never stale.
  let stale = staleFiles(root, files.filter((rel) => isOwnFile(rel, side)), tracked.outputs, sel?.[side]);
  // An object whose conversion failed wrote nothing: its old files in the target are not stale (#6). A failure that
  // names no object (a write error) keeps every file.
  const kept = keptByFailures(failed);
  const keep = kept === 'all' ? stale : stale.filter((rel) => kept?.[side].test(rel));
  if (keep.length) {
    const held = new Set(keep);
    stale = stale.filter((rel) => !held.has(rel));
  }
  if (mirror) pruneStale(root, stale);
  console.log(JSON.stringify({ target: { unchanged: tracked.unchanged, [mirror ? 'deleted' : 'stale']: stale.length, samples: stale.slice(0, 10), ...(keep.length ? { keptAfterFailure: keep.length } : {}) } }));
  if (keep.length && mirror) console.error(`${keep.length} files of the target kept: their objects failed to convert, e.g. ${keep[0]}`);
  if (stale.length && !mirror) console.error(`${stale.length} files of the target are not written by this run (--mirror deletes them), e.g. ${stale[0]}`);
}

/** Selection of the objects whose conversion failed (`rel: message` entries), 'all' when one names no object. */
function keptByFailures(failed) {
  if (!failed.length) return null;
  const objects = new Set();
  for (const f of failed) {
    const rel = /^(.+?): /.exec(String(f))?.[1];
    try { objects.add(parseSelector(rel ?? '')); } catch { return 'all'; }
  }
  return selectionOf([...objects].sort());
}

/** Keep pass: the project converted back, every dump file that does not come back is kept in its EDT file. */
async function runKeep(dump, project, dumpFiles, { sel, keepBody = [], oldConfigKeep } = {}) {
  const t0 = Date.now();
  const { planProject } = await import('./edt2xml.mjs');
  const src = path.join(project, 'src');
  const items = planProject(src, sel?.edt, sel ? await listScope(src, sel, 'edt') : await listFilesAsync(src)).filter((p) => p.kind !== 'skip');
  const stats = await runParallel('keep', { root: src, out: dump, items, jobs, onProgress: progress('keep') });
  applyKeep(dump, project, dumpFiles, stats, { sel, keepBody, oldConfigKeep, t0, tWorkers: Date.now() });
}

/**
 * Keep entries of the converted-back items (`stats`: keeps, produced) into the EDT files: what differs, and the dump
 * files nothing produces (into Configuration.mdo).
 */
function applyKeep(dump, project, dumpFiles, stats, { sel, keepBody = [], oldConfigKeep, t0 = Date.now(), tWorkers = t0 } = {}) {
  const src = path.join(project, 'src');
  // Dump files nothing produces (the Configurator's own index excepted) go whole into Configuration.mdo.
  const produced = new Set(stats.produced);
  const orphans = {};
  const whole = (rel, full) => {
    const object = objectOfFile(rel);
    return wholeEntry(fs.readFileSync(full), object && edtHas(src, object) ? object : undefined);
  };
  for (const rel of dumpFiles) {
    // Selected objects: only their files are looked at (the rest is not produced by this run).
    if (sel && !sel.dump.test(rel)) continue;
    if (produced.has(rel) || rel === 'ConfigDumpInfo.xml' || isUnknownToEdt(rel) || !rel.includes('.')) continue;
    const full = path.join(dump, ...rel.split('/'));
    // A text patch holds at most a few hundred megabytes: a bigger file is reported, not kept.
    if (fs.statSync(full).size > 256 * 1024 * 1024) { warn('loss', 'xml-keep-too-large', `${rel}: too large to keep in Configuration.mdo`); continue; }
    orphans[rel] = whole(rel, full);
  }
  // Several items may keep into one owner (a module and its form): their entries add up.
  const byFile = new Map();
  for (const [owner, files] of stats.keeps) byFile.set(owner, { ...(byFile.get(owner) || {}), ...files });
  // The keeper of orphans: Configuration.mdo, or the descriptor of an external object (no configuration there).
  const CFG = orphanOwner(src);
  if (!sel) {
    if (Object.keys(orphans).length) byFile.set(CFG, { ...(byFile.get(CFG) || {}), ...orphans });
  } else if (fs.existsSync(path.join(src, ...CFG.split('/')))) {
    // Selected objects: the orphans of other objects stay in the configuration's entries (refreshed from the
    // dump when the configuration itself was converted), those of the selected objects are replaced.
    const entries = sel.hasConfiguration ? { ...(byFile.get(CFG) || {}) } : { ...oldConfigKeep };
    for (const [rel, e] of Object.entries(oldConfigKeep || {})) {
      if (!e.o) continue;
      if (sel.dump.test(rel)) { delete entries[rel]; continue; }
      if (!sel.hasConfiguration) continue;
      const full = path.join(dump, ...rel.split('/'));
      if (fs.existsSync(full)) entries[rel] = whole(rel, full);
    }
    byFile.set(CFG, { ...entries, ...orphans });
  }
  // Files written equal to their old text but for the keep comment (cli --mirror): their comment is decided here.
  for (const p of keepBody) {
    const rel = path.relative(src, p).split(path.sep).join('/');
    if (!byFile.has(rel)) byFile.set(rel, {});
  }
  let kept = 0, parts = 0;
  for (const [rel, files] of byFile) {
    const p = path.join(src, ...rel.split('/'));
    // A file of the target left as it was keeps its bytes when its comment does not change.
    rewrite(p, (t) => withKeep(t, files));
    if (!Object.keys(files).length) continue;
    kept++;
    parts += Object.keys(files).length;
  }
  // The Configurator's index of the dump goes as it is beside src (EDT does not read .xml-keep) — whole dump only.
  if (!sel && dumpFiles.includes('ConfigDumpInfo.xml')) {
    fs.mkdirSync(path.join(project, '.xml-keep'), { recursive: true });
    fs.copyFileSync(path.join(dump, 'ConfigDumpInfo.xml'), path.join(project, '.xml-keep', 'ConfigDumpInfo.xml'));
  }
  // A file whose way back failed has nothing kept: what EDT loses of it is lost.
  for (const f of stats.failed) { warnFile(f.split(': ')[0]); warn('loss', 'xml-keep-failed', f); }
  const added = [...(stats.warnings || []), ...takeWarnings()];
  for (const w of added) allWarnings.push(w);
  if (stats.failed.length) for (const l of formatWarnings(added)) console.error(l);
  console.log(JSON.stringify({ keep: { files: kept, dumpFiles: parts, orphans: Object.keys(orphans).length, failed: stats.failed.length, failedSamples: stats.failed.slice(0, 5), workerSeconds: (tWorkers - t0) / 1000, seconds: (Date.now() - t0) / 1000 } }));
}

/** EDT file keeping the dump files nothing produces: Configuration.mdo, else the first external object's .mdo. */
function orphanOwner(src) {
  const cfg = 'Configuration/Configuration.mdo';
  if (fs.existsSync(path.join(src, 'Configuration', 'Configuration.mdo'))) return cfg;
  for (const folder of ['ExternalDataProcessors', 'ExternalReports']) {
    let names = [];
    try { names = fs.readdirSync(path.join(src, folder)).sort(); } catch { continue; }
    for (const name of names) if (fs.existsSync(path.join(src, folder, name, `${name}.mdo`))) return `${folder}/${name}/${name}.mdo`;
  }
  return cfg;
}

/** EDT project -> Configurator dump. */
async function runEdt2Xml(project, dump, filter, reference, { sel, mirror } = {}) {
  const track = !reference && (mirror || !!sel);
  if (!flags.force && !track && !reference) ensureEmptyDir(dump);
  if (mirror && !sel && !reference) try { assertMirrorTarget(dump, 'Configuration.xml', 'a Configurator dump'); } catch (e) { console.error(e.message); process.exit(2); }
  if (sel) filter = both(sel.edt, filter);
  setTrack(track);
  const { planProject } = await import('./edt2xml.mjs');
  const t0 = Date.now();
  const src = path.join(project, 'src');
  const check = reference && { produced: dump, reference };
  // A whole project: the workers start (and load the form schema) while the project is walked and planned.
  const pool = filter ? null : startPool('edt2xml', { root: src, out: dump, check, track, jobs });
  let items;
  try {
    items = planProject(src, filter, sel ? await listScope(src, sel, 'edt') : await listFilesAsync(src)).filter((p) => p.kind !== 'skip');
  } catch (e) { await pool?.close(); throw e; }
  const tPlan = Date.now();
  const stats = await (pool ? pool.run({ items, onProgress: progress('edt2xml') }) : runParallel('edt2xml', { root: src, out: dump, items, check, track, jobs, onProgress: progress('edt2xml') }));
  const checked = new Map(stats.checked);
  // Files EDT keeps unmodelled (<project>/unknown) go back as they are — for a whole project only.
  if (!filter && fs.existsSync(path.join(project, 'unknown'))) {
    if (check) setWriteSink(checkSink(dump, reference, checked));
    const pf = (await listFilesAsync(path.join(project, 'unknown'))).map((r) => `unknown/${r}`);
    for (const f of unknownBack(project, pf)) { writeFile(dump, f.path, f.data); stats.written++; }
    setWriteSink(null);
  }
  // The dump index kept by xml2edt (runKeep).
  const cdi = path.join(project, '.xml-keep', 'ConfigDumpInfo.xml');
  if (!filter && fs.existsSync(cdi)) {
    if (check) setWriteSink(checkSink(dump, reference, checked));
    writeFile(dump, 'ConfigDumpInfo.xml', fs.readFileSync(cdi));
    stats.written++;
    setWriteSink(null);
  }
  // Selected objects without the configuration: dump files nothing produces are kept whole in Configuration.mdo
  // (xml-keep.mjs); those of the selected objects come back here.
  if (sel && !sel.hasConfiguration) {
    if (check) setWriteSink(checkSink(dump, reference, checked));
    for (const [rel, e] of Object.entries(readKeep(path.join(src, 'Configuration', 'Configuration.mdo')))) {
      if (!e.o || !sel.dump.test(rel) || (e.w && !edtHas(src, e.w))) continue;
      writeFile(dump, rel, wholeFile(e, rel));
      stats.written++;
    }
    setWriteSink(null);
  }
  delete stats.checked;
  const tracked = takeTracked(stats);
  report(stats, t0, tPlan, { jobs });
  if (check) await printCheck(checked, reference, undefined, !!filter);
  if (tracked) await finishTracked(dump, tracked, sel, 'dump', mirror, stats.failed);
  return stats;
}

/**
 * Compare report of a --check run. `partial`: --only picked source files, whose reference paths
 * differ, so only the files written are compared (nothing counts as missing).
 */
async function printCheck(checked, reference, filter, partial) {
  const refFiles = (await listFilesAsync(reference)).filter((r) => !partial || checked.has(r));
  console.log(formatReport(compareChecked(checked, reference, { filter, refFiles }), { top: +flags.top || 80 }));
}

const need = (n, usage) => { if (args.length < n) { console.error(usage); process.exit(2); } };
/**
 * --objects of a command: the selection, with the configuration added when an object is added or removed;
 * an object on neither side stops the run.
 */
function selection(inSource, inTarget) {
  if (flags.mirror && only) { console.error('--mirror with --only: the files to delete are not known; use --objects'); process.exit(2); }
  if (!flags.objects) return undefined;
  let sel;
  try { sel = makeSelection(String(flags.objects)); } catch (e) { console.error(e.message); process.exit(2); }
  const { changed, missing } = presence(sel, inSource, inTarget);
  if (missing.length) { console.error(`not found in the source or the target: ${missing.join(', ')}`); process.exit(2); }
  // --exact-objects: no configuration added (a scratch round trip of objects, mirror.mjs push).
  if (changed.length && !sel.hasConfiguration && !flags['exact-objects']) {
    console.error(`added or removed: ${changed.join(', ')} — the configuration is converted too`);
    sel = sel.withConfiguration();
  }
  return sel;
}

if (command === 'xml2edt') {
  need(2, 'usage: cli.mjs xml2edt <dump> <project>');
  const src = path.join(args[1], 'src');
  const sel = selection((o) => dumpHas(args[0], o), (o) => edtHas(src, o));
  await runXml2Edt(args[0], args[1], only, flags.check, undefined, { sel, mirror: !!flags.mirror });
} else if (command === 'edt2xml') {
  need(2, 'usage: cli.mjs edt2xml <project> <dump>');
  const src = path.join(args[0], 'src');
  const sel = selection((o) => edtHas(src, o), (o) => dumpHas(args[1], o));
  await runEdt2Xml(args[0], args[1], only, flags.check, { sel, mirror: !!flags.mirror });
} else if (command === 'roundtrip') {
  // EDT -> XML -> EDT; the result must equal the project byte for byte where we may write back.
  need(2, 'usage: cli.mjs roundtrip <project> <work-dir>');
  const [project, work] = args;
  const name = path.basename(path.resolve(project));
  await runEdt2Xml(project, path.join(work, 'xml'), only);
  // --check: the second pass is compared with the project in the workers, work/edt is not written.
  if (flags.check) await runXml2Edt(path.join(work, 'xml'), path.join(work, 'edt', name), undefined, project, only);
  else {
    await runXml2Edt(path.join(work, 'xml'), path.join(work, 'edt', name));
    const result = compareTrees(path.join(work, 'edt', name, 'src'), path.join(project, 'src'), { filter: only });
    console.log(formatReport(result, { top: +flags.top || 60 }));
  }
} else if (command === 'xmltrip') {
  // XML -> EDT (what EDT loses kept in its files) -> XML; the result must equal the dump byte for byte.
  need(2, 'usage: cli.mjs xmltrip <dump> <work-dir>');
  const [dump, work] = args;
  const project = path.join(work, 'edt', path.basename(path.resolve(work)));
  await runXml2Edt(dump, project);
  await runEdt2Xml(project, path.join(work, 'xml'), undefined, dump);
} else if (command === 'compare') {
  const [produced, reference] = args;
  const result = compareTrees(produced, reference, { filter: only });
  console.log(formatReport(result, { top: +flags.top || 80 }));
  if (flags.json) fs.writeFileSync(flags.json, JSON.stringify(Object.fromEntries(result.groups), null, 1));
} else if (command === 'file') {
  // One file of a converter: node cli.mjs file <converter> <dump> <rel> <edt-src>
  const [name, dump, rel, ref] = args;
  const { converters } = await import('./converters.mjs');
  const { planFromXml } = await import('./layout.mjs');
  const { templateTypeReader } = await import('./xml2edt.mjs');
  const pathMod = await import('node:path');
  const target = planFromXml(rel, templateTypeReader(dump)).target;
  const ours = converters.xml2edt[name]({ root: dump, rel }).toString('utf8').split('\r\n');
  const theirs = fs.readFileSync(pathMod.join(ref, ...target.split('/')), 'utf8').split('\r\n');
  console.log(lineDiff(theirs, ours, +flags.context || 2));
} else if (command === 'object') {
  // One descriptor: node cli.mjs object <dump> <Kind/Name> <edt-src> — prints a line diff with the reference.
  const [dump, name, ref] = args;
  const { xmlToMdo } = await import('./mdo.mjs');
  const { planFromXml } = await import('./layout.mjs');
  const { templateTypeReader } = await import('./xml2edt.mjs');
  const pathMod = await import('node:path');
  const objDir = pathMod.join(dump, ...name.split('/'));
  const parts = [];
  const walk = (d, rel) => {
    if (!fs.existsSync(d)) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const r = `${rel}/${e.name}`;
      if (e.isDirectory()) walk(pathMod.join(d, e.name), r); else parts.push(r);
    }
  };
  walk(objDir, name);
  const tt = templateTypeReader(dump);
  const target = planFromXml(`${name}.xml`, tt).target;
  const merged = parts.filter((r) => { const p = planFromXml(r, tt); return p.kind === 'merge' && p.owner === target; });
  const data = xmlToMdo({ root: dump, rel: `${name}.xml`, parts: merged });
  if (flags.out) fs.writeFileSync(flags.out, data); // for an external diff of large objects
  const ours = data.toString('utf8').split('\r\n');
  const theirs = fs.readFileSync(pathMod.join(ref, ...target.split('/')), 'utf8').split('\r\n');
  console.log(lineDiff(theirs, ours, +flags.context || 2));
} else {
  console.error('usage: cli.mjs xml2edt <dump> <project> | edt2xml <project> <dump> | compare <produced> <reference>');
  process.exit(2);
}
