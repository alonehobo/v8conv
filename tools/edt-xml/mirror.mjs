#!/usr/bin/env node
// Hidden XML mirror of an EDT project (change 2026-11-27-edt-mirror): a Configurator dump built by the
// converter beside the project, kept in step with it object by object.
//   node tools/edt-xml/mirror.mjs init <project> <mirror-dir>   whole EDT -> XML into <mirror-dir>/xml, manifest
//   node tools/edt-xml/mirror.mjs status <mirror-dir>           objects changed in EDT, in the mirror, on both
//   node tools/edt-xml/mirror.mjs pull <mirror-dir>             EDT changes -> mirror (cli edt2xml --objects --mirror)
//   node tools/edt-xml/mirror.mjs push <mirror-dir> [--force]   mirror changes -> EDT (cli xml2edt --objects --mirror)
//   node tools/edt-xml/mirror.mjs path <mirror-dir> <file>      the file of the other side (EDT <-> mirror)
// pull/push --overwrite: conflicts too, the side the command reads from wins.
// status/pull/push --objects=<list> (cli selectors): only these objects are scanned and synced — the fast path
// when the caller knows what it edited (a whole scan of a large project takes tens of seconds).
// Manifest <mirror-dir>/mirror.json: { v, project, edt: { src path: [size, mtime, sha1] }, xml: { dump path: … } }
// as of the last init, pull or push. An object changed on both sides is a conflict: neither side is written,
// status lists it. push first converts the objects XML -> EDT -> XML in a scratch folder: an object whose dump
// files do not come back byte for byte is not written to EDT (--force writes it anyway).
// --jobs=N goes to the converter. Exit code: 0, 4 when conflicts or unpushed objects were left, 1 on a failure.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { listFilesAsync } from './io.mjs';
import { parseSelector, makeSelection, selectionOf, presence, dumpHas, edtHas, listScope } from './select.mjs';
import { planFromEdt } from './edt2xml.mjs';
import { planFromXml } from './layout.mjs';
import { templateTypeReader } from './xml2edt.mjs';
import { rmTree } from './rmtree.mjs';

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), 'cli.mjs');
const MANIFEST = 'mirror.json';

/** The object a file belongs to (select.mjs object path), null for a file of no object. */
export function objectOf(rel, side) {
  if (side === 'xml' && rel === 'ConfigDumpInfo.xml') return null;
  try { return parseSelector(rel); } catch { return null; }
}

/** Objects overlap when equal or one holds the other (a subsystem and its nested subsystem). */
const overlap = (a, b) => a === b || a.startsWith(`${b}/`) || b.startsWith(`${a}/`);

/**
 * Fingerprints of the files under root (or of `files` only): [size, mtime, sha1]; a file with the old size and
 * mtime keeps its old print.
 */
export async function scan(root, old = {}, files = null) {
  files ??= fs.existsSync(root) ? await listFilesAsync(root) : [];
  const out = {};
  for (let i = 0; i < files.length; i += 256) {
    await Promise.all(files.slice(i, i + 256).map(async (rel) => {
      const p = path.join(root, ...rel.split('/'));
      const st = await fs.promises.stat(p);
      const o = old[rel];
      if (o && o[0] === st.size && o[1] === st.mtimeMs) { out[rel] = o; return; }
      out[rel] = [st.size, st.mtimeMs, crypto.createHash('sha1').update(await fs.promises.readFile(p)).digest('hex')];
    }));
  }
  return out;
}

/** Objects whose files differ between two prints of one side (added, removed or changed content). */
export function changedObjects(before, after, side) {
  const out = new Set();
  for (const rel of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (before[rel]?.[2] === after[rel]?.[2]) continue;
    const o = objectOf(rel, side);
    if (o) out.add(o);
  }
  return [...out].sort();
}

/**
 * Changes of both sides since the manifest: { edt, xml, conflicts } (object paths) and the new prints.
 * `sel` (--objects): only these objects are scanned, with the configuration (it may come along when an
 * object is added or removed); `edtAll`/`xmlAll` then also name the configuration when it changed.
 */
async function changes(dir, m, sel) {
  const src = path.join(m.project, 'src'), dump = path.join(dir, 'xml');
  const scope = sel?.withConfiguration();
  const [edtNow, xmlNow] = await Promise.all([
    scan(src, m.edt, scope ? await listScope(src, scope, 'edt') : null),
    scan(dump, m.xml, scope ? await listScope(dump, scope, 'dump') : null),
  ]);
  const before = (prints, test) => (scope ? Object.fromEntries(Object.entries(prints).filter(([rel]) => test.test(rel))) : prints);
  const edtAll = changedObjects(before(m.edt, scope?.edt), edtNow, 'edt');
  const xmlAll = changedObjects(before(m.xml, scope?.dump), xmlNow, 'xml');
  const mine = (list) => (sel ? list.filter((o) => sel.objects.some((s) => overlap(o, s))) : list);
  const edt = mine(edtAll), xml = mine(xmlAll);
  const conflicts = edt.filter((a) => xml.some((b) => overlap(a, b)));
  return { edt, xml, conflicts, edtNow, xmlNow, edtAll, xmlAll };
}

const readManifest = (dir) => {
  const p = path.join(dir, MANIFEST);
  if (!fs.existsSync(p)) throw new Error(`${dir} is not a mirror (no ${MANIFEST}); run init`);
  return JSON.parse(fs.readFileSync(p, 'utf8'));
};
const writeManifest = (dir, m) => fs.writeFileSync(path.join(dir, MANIFEST), JSON.stringify(m));

/** Runs the converter; returns its exit code and the target summary line. Codes 0 and 3 (warnings) are success. */
function cli(args, jobs) {
  const r = spawnSync(process.execPath, ['--max-old-space-size=16384', CLI, ...args, ...(jobs ? [`--jobs=${jobs}`] : [])], { encoding: 'utf8', maxBuffer: 1 << 30 });
  const target = (r.stdout || '').split('\n').find((l) => l.startsWith('{"target"'));
  const warnings = [...(r.stdout || '').matchAll(/"warnings": (\d+)/g)].reduce((n, x) => n + +x[1], 0);
  if (r.status !== 0 && r.status !== 3) process.stderr.write(r.stderr || '');
  return { ok: r.status === 0 || r.status === 3, code: r.status, target: target ? JSON.parse(target).target : null, warnings, stdout: r.stdout, stderr: r.stderr };
}

/**
 * The objects to convert from `from` to `to`: objects on neither side dropped, the configuration added
 * when an object is added or removed (it lists its objects), as the converter does on its own.
 */
function toConvert(objects, inFrom, inTo) {
  const sel = selectionOf(objects);
  const { changed, missing } = presence(sel, inFrom, inTo);
  const list = objects.filter((o) => !missing.includes(o));
  if (changed.length && !list.includes('Configuration')) list.push('Configuration');
  return list.sort();
}

/** Takes the new prints of the files of `objects` into the manifest (both sides). */
function settle(m, objects, edtNow, xmlNow) {
  const sel = selectionOf(objects);
  for (const [side, now, test] of [['edt', edtNow, sel.edt], ['xml', xmlNow, sel.dump]]) {
    for (const rel of Object.keys(m[side])) if (test.test(rel) && !(rel in now)) delete m[side][rel];
    for (const [rel, fp] of Object.entries(now)) if (test.test(rel)) m[side][rel] = fp;
  }
}

/** Dump files of `sel` in two dumps that differ: [path] (missing on one side counts). */
async function dumpDiff(a, b, sel) {
  const fa = await listScope(a, sel, 'dump');
  const fb = await listScope(b, sel, 'dump');
  const out = [];
  for (const rel of new Set([...fa, ...fb])) {
    const pa = path.join(a, ...rel.split('/')), pb = path.join(b, ...rel.split('/'));
    if (!fs.existsSync(pa) || !fs.existsSync(pb) || !fs.readFileSync(pa).equals(fs.readFileSync(pb))) out.push(rel);
  }
  return out.sort();
}

export async function init(project, dir, { jobs } = {}) {
  if (!fs.existsSync(path.join(project, 'src', 'Configuration', 'Configuration.mdo'))) throw new Error(`${project} is not an EDT project (no src/Configuration/Configuration.mdo)`);
  if (fs.existsSync(dir) && fs.readdirSync(dir).length) throw new Error(`mirror folder is not empty: ${dir}`);
  const r = cli(['edt2xml', project, path.join(dir, 'xml')], jobs);
  if (!r.ok) throw new Error(`edt2xml failed (exit ${r.code})`);
  const m = { v: 1, project: path.resolve(project), edt: await scan(path.join(project, 'src')), xml: await scan(path.join(dir, 'xml')) };
  writeManifest(dir, m);
  return { files: { edt: Object.keys(m.edt).length, xml: Object.keys(m.xml).length }, warnings: r.warnings };
}

export async function status(dir, { sel } = {}) {
  const m = readManifest(dir);
  const { edt, xml, conflicts } = await changes(dir, m, sel);
  return { edt, xml, conflicts };
}

/** EDT -> mirror for the objects changed in EDT only. */
export async function pull(dir, { jobs, overwrite, sel } = {}) {
  const m = readManifest(dir);
  const c = await changes(dir, m, sel);
  if (overwrite) c.conflicts = [];
  const objects = c.edt.filter((o) => !c.conflicts.includes(o));
  if (!objects.length) return { pulled: [], conflicts: c.conflicts };
  const src = path.join(m.project, 'src'), xml = path.join(dir, 'xml');
  const list = toConvert(objects, (o) => edtHas(src, o), (o) => dumpHas(xml, o));
  // The configuration added for an added object must not overwrite its own changes in the mirror.
  if (list.includes('Configuration') && !objects.includes('Configuration') && c.xmlAll.includes('Configuration') && !overwrite) {
    return { pulled: [], conflicts: [...c.conflicts, 'Configuration'] };
  }
  const r = list.length ? cli(['edt2xml', m.project, xml, `--objects=${list.join(',')}`, '--mirror'], jobs) : { ok: true };
  if (!r.ok) throw new Error(`edt2xml failed (exit ${r.code})`);
  settle(m, list, c.edtNow, await scan(xml, m.xml, await listScope(xml, selectionOf(list), 'dump')));
  writeManifest(dir, m);
  return { pulled: list, conflicts: c.conflicts, target: r.target, warnings: r.warnings };
}

/** Mirror -> EDT for the objects changed in the mirror only, each checked by a scratch round trip first. */
export async function push(dir, { jobs, force, overwrite, sel } = {}) {
  const m = readManifest(dir);
  const c = await changes(dir, m, sel);
  if (overwrite) c.conflicts = [];
  let objects = c.xml.filter((o) => !c.conflicts.includes(o));
  if (!objects.length) return { pushed: [], conflicts: c.conflicts, unsafe: [] };
  const src = path.join(m.project, 'src'), xml = path.join(dir, 'xml');
  // Scratch round trip XML -> EDT -> XML of the objects: what does not come back is not written to EDT.
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'edt-mirror-'));
  const unsafe = [];
  try {
    const live = objects.filter((o) => o === 'Configuration' || dumpHas(xml, o));
    if (live.length) {
      const sel = selectionOf(live);
      // Only the objects themselves: the configuration of a large project costs more than they do. The reverse
      // converters read it (compatibility mode), so the project's own Configuration.mdo goes along.
      const objs = [`--objects=${live.join(',')}`, '--exact-objects'];
      const a = cli(['xml2edt', xml, path.join(scratch, 'p'), ...objs, '--force'], jobs);
      if (a.ok && !live.includes('Configuration')) {
        fs.mkdirSync(path.join(scratch, 'p', 'src', 'Configuration'), { recursive: true });
        fs.copyFileSync(path.join(src, 'Configuration', 'Configuration.mdo'), path.join(scratch, 'p', 'src', 'Configuration', 'Configuration.mdo'));
      }
      const b = a.ok && cli(['edt2xml', path.join(scratch, 'p'), path.join(scratch, 'x'), ...objs], jobs);
      if (!a.ok || !b.ok) throw new Error('scratch round trip failed');
      for (const rel of await dumpDiff(xml, path.join(scratch, 'x'), sel)) {
        const o = objectOf(rel, 'xml');
        if (o && !unsafe.includes(o)) unsafe.push(o);
      }
    }
  } finally {
    await rmTree(scratch);
  }
  if (!force) objects = objects.filter((o) => !unsafe.includes(o));
  if (!objects.length) return { pushed: [], conflicts: c.conflicts, unsafe };
  const list = toConvert(objects, (o) => dumpHas(xml, o), (o) => edtHas(src, o));
  if (list.includes('Configuration') && !objects.includes('Configuration') && c.edtAll.includes('Configuration') && !overwrite) {
    return { pushed: [], conflicts: [...c.conflicts, 'Configuration'], unsafe };
  }
  const r = cli(['xml2edt', xml, m.project, `--objects=${list.join(',')}`, '--mirror'], jobs);
  if (!r.ok) throw new Error(`xml2edt failed (exit ${r.code})`);
  settle(m, list, await scan(src, m.edt, await listScope(src, selectionOf(list), 'edt')), c.xmlNow);
  writeManifest(dir, m);
  return { pushed: list, conflicts: c.conflicts, unsafe, target: r.target, warnings: r.warnings };
}

/** The file of the other side: an EDT file -> its dump file, a mirror file -> its EDT file (or the object's descriptor). */
export function otherPath(dir, file) {
  const m = readManifest(dir);
  const abs = path.resolve(file);
  const src = path.join(m.project, 'src'), xml = path.resolve(dir, 'xml');
  const under = (root) => { const r = path.relative(root, abs); return r && !r.startsWith('..') && !path.isAbsolute(r) ? r.split(path.sep).join('/') : null; };
  let rel = under(src);
  if (rel) {
    const p = planFromEdt(rel);
    if (p.target) return path.join(xml, ...p.target.split('/'));
    const o = objectOf(rel, 'edt');
    if (!o) return null;
    return path.join(xml, ...(o === 'Configuration' ? ['Configuration.xml'] : `${o}.xml`.split('/')));
  }
  rel = under(xml);
  if (!rel) throw new Error(`${file} is neither in ${src} nor in ${xml}`);
  const p = planFromXml(rel, templateTypeReader(xml));
  const target = p.target || p.owner;
  return target ? path.join(src, ...target.split('/')) : null;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, ...rest] = process.argv.slice(2);
  const flags = Object.fromEntries(rest.filter((a) => a.startsWith('--')).map((a) => { const i = a.indexOf('='); return i < 0 ? [a.slice(2), true] : [a.slice(2, i), a.slice(i + 1)]; }));
  const args = rest.filter((a) => !a.startsWith('--'));
  const opts = { jobs: flags.jobs, force: !!flags.force, overwrite: !!flags.overwrite, sel: flags.objects ? makeSelection(String(flags.objects)) : undefined };
  try {
    let out;
    if (command === 'init' && args.length >= 2) out = await init(args[0], args[1], opts);
    else if (command === 'status' && args.length >= 1) out = await status(args[0], opts);
    else if (command === 'pull' && args.length >= 1) out = await pull(args[0], opts);
    else if (command === 'push' && args.length >= 1) out = await push(args[0], opts);
    else if (command === 'path' && args.length >= 2) out = { path: otherPath(args[0], args[1]) };
    else { console.error('usage: mirror.mjs init <project> <mirror-dir> | status|pull|push <mirror-dir> [--objects=<list>] [--force] [--overwrite] | path <mirror-dir> <file>'); process.exit(2); }
    console.log(JSON.stringify(out, null, 1));
    if (out.conflicts?.length || out.unsafe?.length) process.exitCode = 4;
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
