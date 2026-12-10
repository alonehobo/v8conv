import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { loadSettings } from './_load_settings.mjs';
import { resolveCommitObjects } from './_commit_to_v8conv_objects.mjs';
import { restoreEdtEol, assertInsideGitRepo } from './_restore_edt_eol.mjs';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
// V8CONV_SETTINGS points to another settings file, e.g. one per project
const CFG_FILE = process.env.V8CONV_SETTINGS
  ? path.resolve(process.env.V8CONV_SETTINGS)
  : path.join(SCRIPT_DIR, 'settings_v8conv.json');
const UTF8_DECODER = new TextDecoder('utf-8', { fatal: true });
const UTF8_BOM = Buffer.from([0xef, 0xbb, 0xbf]);
const MAX_WIN_CMDLINE = 30000;

function formatSec(ms) {
  return `${(ms / 1000).toFixed(2)} s`;
}

function makeRunId() {
  const now = new Date();
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  const stamp = [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
    '_',
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds()),
    '_',
    pad(now.getMilliseconds(), 3),
  ].join('');
  return `${stamp}_${process.pid}`;
}

function findV8ConvRunner() {
  // The v8conv these scripts ship with (repository checkout or npm package) comes first
  const own = path.join(SCRIPT_DIR, '..', '..', 'tools', 'v8conv.mjs');
  if (fs.existsSync(own)) {
    return { cmd: process.execPath, prefixArgs: [own] };
  }

  const pathEnv = process.env.PATH || process.env.Path || '';
  const dirs = pathEnv.split(path.delimiter).map((d) => d.trim().replace(/^"|"$/g, '')).filter(Boolean);

  for (const dir of dirs) {
    const candidates = [
      path.join(dir, 'node_modules', 'v8conv', 'tools', 'v8conv.mjs'),
      path.join(dir, '..', 'lib', 'node_modules', 'v8conv', 'tools', 'v8conv.mjs'),
    ];
    for (const mjs of candidates) {
      if (fs.existsSync(mjs)) {
        return { cmd: process.execPath, prefixArgs: [mjs] };
      }
    }

    const cmdShim = path.join(dir, 'v8conv.cmd');
    if (fs.existsSync(cmdShim)) {
      try {
        const text = fs.readFileSync(cmdShim, 'utf8');
        const dp0Match = text.match(/%dp0%[\\/]([^\s"']+\.mjs)/i);
        if (dp0Match) {
          const target = path.resolve(dir, dp0Match[1].replace(/\\/g, path.sep));
          if (fs.existsSync(target)) {
            return { cmd: process.execPath, prefixArgs: [target] };
          }
        }
        const absQuoted = text.match(/"([A-Za-z]:[\\/][^"]+\.mjs)"/i);
        if (absQuoted && fs.existsSync(absQuoted[1])) {
          return { cmd: process.execPath, prefixArgs: [absQuoted[1]] };
        }
        const absBare = text.match(/(?:^|\s)([A-Za-z]:[\\/][^\s"']+\.mjs)(?:\s|$)/i);
        if (absBare && fs.existsSync(absBare[1])) {
          return { cmd: process.execPath, prefixArgs: [absBare[1]] };
        }
      } catch {
        // Ignore unreadable shim and continue scanning
      }
    }

    const exe = path.join(dir, process.platform === 'win32' ? 'v8conv.exe' : 'v8conv');
    if (fs.existsSync(exe) && fs.statSync(exe).isFile()) {
      return { cmd: exe, prefixArgs: [] };
    }
  }

  return null;
}

function printUsage(direction, settings) {
  const batName = direction === 'edt2xml'
    ? 'convert_from_edt_to_xml_v8conv.bat'
    : 'convert_from_xml_to_edt_v8conv.bat';
  const cfPair = direction === 'edt2xml'
    ? `${settings.CF_EDT || '(not set)'} -> ${settings.CF_XML || '(not set)'}`
    : `${settings.CF_XML || '(not set)'} -> ${settings.CF_EDT || '(not set)'}`;
  const cfePair = direction === 'edt2xml'
    ? `${settings.CFE_EDT || '(not set)'} -> ${settings.CFE_XML || '(not set)'}`
    : `${settings.CFE_XML || '(not set)'} -> ${settings.CFE_EDT || '(not set)'}`;
  const repoLabel = direction === 'edt2xml' ? 'EDT' : 'XML';

  console.log(`Usage: ${batName} cf | cfe | all | commit=<hash[,hash2,...]|A..B>`);
  console.log(`  cf                      - ${cfPair}`);
  console.log(`  cfe                     - ${cfePair}`);
  console.log('  all                     - convert both cf and cfe');
  console.log(`  commit=<h1[,h2]|A..B>   - select objects from ${repoLabel} Git history, convert current working tree via --objects`);
}

function parseCliArgs(rawArgs) {
  if (rawArgs.length === 0) return { mode: '', commitSpec: '' };
  const first = rawArgs[0];
  const low = first.toLowerCase();

  if (low === 'commit') {
    const spec = rawArgs.slice(1).join(',');
    return { mode: 'commit', commitSpec: spec };
  }
  if (low.startsWith('commit=')) {
    const tail = [first.slice(7), ...rawArgs.slice(1)].filter((x) => x.length > 0);
    return { mode: 'commit', commitSpec: tail.join(',') };
  }
  if (rawArgs.length > 1) {
    throw new Error(`Unexpected extra arguments: ${rawArgs.slice(1).join(' ')}`);
  }
  if (low === 'cf' || low === 'cfe' || low === 'all') {
    return { mode: low, commitSpec: '' };
  }
  throw new Error(`Unknown mode: ${first}. Use cf, cfe, all, or commit=<hash[,hash2,...]|A..B>.`);
}

function collectRootsForSnapshot(rootDir, objects, side) {
  if (!objects || objects.length === 0) {
    return [rootDir];
  }
  const dirs = new Set();
  for (const obj of objects) {
    if (obj === 'Configuration') {
      dirs.add(side === 'dump' ? path.join(rootDir, 'Ext') : path.join(rootDir, 'Configuration'));
    } else {
      dirs.add(path.join(rootDir, ...obj.split('/')));
    }
  }
  // v8conv may also touch Configuration when selected objects are added or removed
  dirs.add(side === 'dump' ? path.join(rootDir, 'Ext') : path.join(rootDir, 'Configuration'));
  return [...dirs];
}

function normKey(p) {
  try {
    return fs.realpathSync.native(p).toLowerCase();
  } catch {
    return path.resolve(p).toLowerCase();
  }
}

function snapshotFiles(dirs, bslOnly) {
  const map = new Map();
  function walk(d) {
    if (!fs.existsSync(d)) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) {
        walk(p);
        continue;
      }
      if (!e.isFile()) continue;
      if (bslOnly && !e.name.toLowerCase().endsWith('.bsl')) continue;
      const st = fs.statSync(p);
      map.set(normKey(p), { path: p, mtimeMs: st.mtimeMs, size: st.size });
    }
  }
  for (const d of dirs) walk(d);
  return map;
}

function diffSnapshots(before, after) {
  const changed = new Set();
  for (const [key, cur] of after) {
    const prev = before.get(key);
    if (!prev || prev.mtimeMs !== cur.mtimeMs || prev.size !== cur.size) {
      changed.add(key);
    }
  }
  return changed;
}

function fixBslEol(xmlDir, objects, beforeSnap) {
  const dirs = collectRootsForSnapshot(xmlDir, objects, 'dump');
  const afterSnap = snapshotFiles(dirs, true);
  const changedKeys = diffSnapshots(beforeSnap, afterSnap);
  let normalized = 0;

  for (const key of changedKeys) {
    const entry = afterSnap.get(key);
    if (!entry) continue;
    const buf = fs.readFileSync(entry.path);
    if (buf.includes(0)) continue;

    const hasBom = buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf;
    const slice = hasBom ? buf.subarray(3) : buf;
    let body;
    try {
      body = UTF8_DECODER.decode(slice);
    } catch {
      continue;
    }

    const fixed = body.replace(/\r\n/g, '\n').replace(/\n/g, '\r\n');
    if (!hasBom || fixed !== body) {
      fs.writeFileSync(entry.path, Buffer.concat([UTF8_BOM, Buffer.from(fixed, 'utf8')]));
      normalized++;
    }
  }

  console.log(`[EOL] Normalized ${normalized} .bsl file(s) to UTF-8 BOM + CRLF`);
}

function dumpHas(xmlDir, obj) {
  if (!xmlDir) return false;
  if (obj === 'Configuration') return fs.existsSync(path.join(xmlDir, 'Configuration.xml'));
  return fs.existsSync(path.join(xmlDir, ...`${obj}.xml`.split('/')));
}

function edtHas(edtDir, obj) {
  if (!edtDir) return false;
  const srcDir = path.join(edtDir, 'src');
  if (obj === 'Configuration') return fs.existsSync(path.join(srcDir, 'Configuration', 'Configuration.mdo'));
  const parts = obj.split('/');
  const name = parts[parts.length - 1];
  return fs.existsSync(path.join(srcDir, ...parts, `${name}.mdo`));
}

function filterPresentObjects(objects, xmlDir, edtDir) {
  const present = [];
  const absent = [];
  for (const obj of objects) {
    if (dumpHas(xmlDir, obj) || edtHas(edtDir, obj)) present.push(obj);
    else absent.push(obj);
  }
  return { present, absent };
}

function validateTarget(direction, kind, settings) {
  const isCf = kind === 'cf';
  const xmlDir = isCf ? settings.CF_XML : settings.CFE_XML;
  const edtDir = isCf ? settings.CF_EDT : settings.CFE_EDT;
  const xmlKey = isCf ? 'CF_PATCH_XML' : 'CFE_PATCH_XML';
  const edtKey = isCf ? 'CF_EDT_MIRROR_PATCH_XML' : 'CFE_EDT_MIRROR_PATCH_XML';

  if (!xmlDir) throw new Error(`${xmlKey} is not configured in settings_v8conv.json`);
  if (!edtDir) throw new Error(`${edtKey} is not configured in settings_v8conv.json`);

  if (direction === 'edt2xml') {
    if (!fs.existsSync(path.join(edtDir, '.project'))) {
      throw new Error(`EDT project (.project) not found in: ${edtDir}`);
    }
    if (!fs.existsSync(path.join(edtDir, 'src'))) {
      throw new Error(`EDT project src directory not found in: ${path.join(edtDir, 'src')}`);
    }
  } else {
    if (!fs.existsSync(path.join(xmlDir, 'Configuration.xml'))) {
      throw new Error(`Configuration.xml not found in: ${xmlDir}`);
    }
    if (!fs.existsSync(path.join(edtDir, 'src', 'Configuration', 'Configuration.mdo'))) {
      throw new Error(`EDT project (src\\Configuration\\Configuration.mdo) not found in: ${edtDir}`);
    }
    if (settings.SMART_EOL_NORMALIZATION) {
      assertInsideGitRepo(settings.EDT_REPO, edtDir);
    }
  }
}

function validateDistinctTargets(direction, targets, settings) {
  if (targets.length < 2) return;
  const cfDst = direction === 'edt2xml' ? settings.CF_XML : settings.CF_EDT;
  const cfeDst = direction === 'edt2xml' ? settings.CFE_XML : settings.CFE_EDT;
  if (cfDst && cfeDst && normKey(cfDst) === normKey(cfeDst)) {
    const pair = direction === 'edt2xml'
      ? 'CF_PATCH_XML and CFE_PATCH_XML'
      : 'CF_EDT_MIRROR_PATCH_XML and CFE_EDT_MIRROR_PATCH_XML';
    throw new Error(`${pair} point to the same target directory: ${cfDst}`);
  }
}

function main() {
  const direction = process.argv[2];
  if (direction !== 'edt2xml' && direction !== 'xml2edt') {
    console.error('[ERROR] Internal usage: node _run_v8conv.mjs <edt2xml|xml2edt> <args...>');
    process.exit(2);
  }

  let settings;
  try {
    settings = loadSettings(CFG_FILE);
  } catch (err) {
    console.error(`[ERROR] ${err.message}`);
    process.exit(1);
  }

  const rawArgs = process.argv.slice(3);
  let parsed;
  try {
    parsed = parseCliArgs(rawArgs);
  } catch (err) {
    console.error(`[ERROR] ${err.message}`);
    process.exit(1);
  }

  if (!parsed.mode) {
    printUsage(direction, settings);
    process.exit(1);
  }

  if (parsed.mode === 'commit' && !parsed.commitSpec.replace(/,/g, '').trim()) {
    const batName = direction === 'edt2xml'
      ? 'convert_from_edt_to_xml_v8conv.bat'
      : 'convert_from_xml_to_edt_v8conv.bat';
    console.error(`[ERROR] Commit hash is required. Usage: ${batName} commit=<hash[,hash2,...]|A..B>`);
    process.exit(1);
  }

  if (!fs.existsSync(settings.XML_REPO)) {
    console.error(`[ERROR] XML repository directory not found: ${settings.XML_REPO}`);
    process.exit(1);
  }
  if (!fs.existsSync(settings.EDT_REPO)) {
    console.error(`[ERROR] EDT repository directory not found: ${settings.EDT_REPO}`);
    process.exit(1);
  }

  const runner = findV8ConvRunner();
  if (!runner) {
    console.error(
      '[ERROR] v8conv not found in PATH. Supported installations: '
      + 'global npm package (npm install -g v8conv), v8conv.exe in PATH, '
      + 'or v8conv.cmd in PATH referencing v8conv.mjs.'
    );
    process.exit(1);
  }

  const tTotal = performance.now();
  let cfObjects = [];
  let cfeObjects = [];
  let targets = [];

  if (parsed.mode === 'commit') {
    const srcRepo = direction === 'edt2xml' ? settings.EDT_REPO : settings.XML_REPO;
    const layout = direction === 'edt2xml' ? 'edt' : 'xml';
    console.log(`[COMMIT] Resolving changed objects for ${parsed.commitSpec} in ${srcRepo}`);
    try {
      const resolved = resolveCommitObjects(settings, parsed.commitSpec, layout);
      cfObjects = resolved.cfObjects;
      cfeObjects = resolved.cfeObjects;
    } catch (err) {
      console.error(`[ERROR] ${err.message}`);
      console.log(`[TIME] Total: ${formatSec(performance.now() - tTotal)}`);
      process.exit(1);
    }

    if (cfObjects.length === 0 && cfeObjects.length === 0) {
      console.error(`[ERROR] No cf or cfe objects found in commit: ${parsed.commitSpec}`);
      console.log(`[TIME] Total: ${formatSec(performance.now() - tTotal)}`);
      process.exit(1);
    }

    // Validate configured targets before filtering intermediate objects
    try {
      const candidateTargets = [];
      if (cfObjects.length > 0) candidateTargets.push('cf');
      if (cfeObjects.length > 0) candidateTargets.push('cfe');
      validateDistinctTargets(direction, candidateTargets, settings);
      for (const kind of candidateTargets) {
        validateTarget(direction, kind, settings);
      }
    } catch (err) {
      console.error(`[ERROR] ${err.message}`);
      console.log(`[TIME] Total: ${formatSec(performance.now() - tTotal)}`);
      process.exit(1);
    }

    // Drop intermediate objects (e.g. created in h1 and renamed/deleted in h2) absent on both sides
    if (cfObjects.length > 0) {
      const f = filterPresentObjects(cfObjects, settings.CF_XML, settings.CF_EDT);
      if (f.absent.length > 0) {
        console.log(`[COMMIT] Skipping intermediate CF object(s) absent on both sides: ${f.absent.join(',')}`);
      }
      cfObjects = f.present;
    }
    if (cfeObjects.length > 0) {
      const f = filterPresentObjects(cfeObjects, settings.CFE_XML, settings.CFE_EDT);
      if (f.absent.length > 0) {
        console.log(`[COMMIT] Skipping intermediate CFE object(s) absent on both sides: ${f.absent.join(',')}`);
      }
      cfeObjects = f.present;
    }

    if (cfObjects.length === 0 && cfeObjects.length === 0) {
      console.log('[COMMIT] All touched objects are absent on both sides; nothing to convert.');
      console.log(`[TIME] Total: ${formatSec(performance.now() - tTotal)}`);
      process.exit(0);
    }

    if (cfObjects.length > 0) {
      console.log(`[COMMIT] CF objects:  ${cfObjects.join(',')}`);
      targets.push('cf');
    }
    if (cfeObjects.length > 0) {
      console.log(`[COMMIT] CFE objects: ${cfeObjects.join(',')}`);
      targets.push('cfe');
    }
  } else if (parsed.mode === 'all') {
    targets = ['cf', 'cfe'];
  } else {
    targets = [parsed.mode];
  }

  // Preflight validation for non-commit modes before writing anything to disk
  if (parsed.mode !== 'commit') {
    try {
      validateDistinctTargets(direction, targets, settings);
      for (const kind of targets) {
        validateTarget(direction, kind, settings);
      }
    } catch (err) {
      console.error(`[ERROR] ${err.message}`);
      console.log(`[TIME] Total: ${formatSec(performance.now() - tTotal)}`);
      process.exit(1);
    }
  }

  const workDir = path.join(settings.TEMP_BASE, `v8conv_${direction}`, makeRunId());
  fs.mkdirSync(workDir, { recursive: true });

  let rc = 0;

  for (const kind of targets) {
    const isCf = kind === 'cf';
    const label = isCf ? 'CF' : 'CFE';
    const xmlDir = isCf ? settings.CF_XML : settings.CFE_XML;
    const edtDir = isCf ? settings.CF_EDT : settings.CFE_EDT;
    const edtRel = isCf ? settings.CF_EDT_REL : settings.CFE_EDT_REL;
    const objects = isCf ? cfObjects : cfeObjects;
    const warnFile = path.join(workDir, `warnings_${kind}.json`);

    if (direction === 'edt2xml') {
      fs.mkdirSync(xmlDir, { recursive: true });
    }

    const v8Args = [direction];
    let usesMirror = false;

    if (direction === 'edt2xml') {
      v8Args.push(edtDir, xmlDir);
      if (parsed.mode === 'commit') {
        v8Args.push('--mirror', `--objects=${objects.join(',')}`);
        usesMirror = true;
      } else {
        v8Args.push('--force');
      }
      v8Args.push(`--warnings=${warnFile}`);
    } else {
      v8Args.push(xmlDir, edtDir, '--mirror', '--no-keep');
      usesMirror = true;
      if (!isCf) {
        if (settings.BASE_PROJECT_NAME_EDT) {
          v8Args.push(`--base-project=${settings.BASE_PROJECT_NAME_EDT}`);
        }
        if (settings.CF_XML && fs.existsSync(path.join(settings.CF_XML, 'Configuration.xml'))) {
          v8Args.push(`--base-dump=${settings.CF_XML}`);
        }
      }
      if (parsed.mode === 'commit') {
        v8Args.push(`--objects=${objects.join(',')}`);
      }
      v8Args.push(`--warnings=${warnFile}`);
    }

    const fullArgs = [...runner.prefixArgs, ...v8Args];
    const approxCmdLen = runner.cmd.length + fullArgs.reduce((acc, a) => acc + a.length + 3, 0);
    if (process.platform === 'win32' && approxCmdLen > MAX_WIN_CMDLINE) {
      console.error(
        `[ERROR] Command line for ${label} exceeds Windows ~32 KB limit (${approxCmdLen} chars, ${objects.length} objects). `
        + 'Run full cf/cfe mode or split the commit range.'
      );
      rc = 1;
      break;
    }

    const srcDisplay = direction === 'edt2xml' ? edtDir : xmlDir;
    const dstDisplay = direction === 'edt2xml' ? xmlDir : edtDir;
    console.log(`[${label}] ${srcDisplay} -> ${dstDisplay}`);

    let preSnap = null;
    if (settings.SMART_EOL_NORMALIZATION) {
      if (direction === 'edt2xml') {
        preSnap = snapshotFiles(collectRootsForSnapshot(xmlDir, objects, 'dump'), true);
      } else {
        const edtSrcDir = path.join(edtDir, 'src');
        preSnap = snapshotFiles(collectRootsForSnapshot(edtSrcDir, objects, 'edt'), false);
      }
    }

    const tStep = performance.now();
    const res = spawnSync(runner.cmd, fullArgs, {
      stdio: 'inherit',
      cwd: settings.EDT_REPO,
    });

    if (res.error) {
      console.error(`[ERROR] Failed to launch v8conv: ${res.error.message}`);
      console.log(`[TIME] ${label}: ${formatSec(performance.now() - tStep)}`);
      rc = 1;
      break;
    }

    const stepRc = res.status ?? 1;

    if ((stepRc === 0 || stepRc === 3) && settings.SMART_EOL_NORMALIZATION) {
      try {
        if (direction === 'edt2xml') {
          fixBslEol(xmlDir, objects, preSnap);
        } else {
          const edtSrcDir = path.join(edtDir, 'src');
          const afterSnap = snapshotFiles(collectRootsForSnapshot(edtSrcDir, objects, 'edt'), false);
          const changedKeys = diffSnapshots(preSnap, afterSnap);
          const changedPaths = [...changedKeys].map((k) => afterSnap.get(k).path);
          const eolObjects = objects.length > 0 ? [...new Set([...objects, 'Configuration'])] : [];
          restoreEdtEol(settings.EDT_REPO, edtRel, { objects: eolObjects, onlyFiles: changedPaths });
        }
      } catch (err) {
        console.error(`[ERROR] EOL normalization failed for ${label}: ${err.message}`);
        console.log(`[TIME] ${label}: ${formatSec(performance.now() - tStep)}`);
        rc = 1;
        break;
      }
    }

    console.log(`[TIME] ${label}: ${formatSec(performance.now() - tStep)}`);

    if (stepRc === 0) {
      console.log(`[OK] ${dstDisplay}`);
    } else if (stepRc === 3) {
      console.log(`[WARN] ${kind} convert completed with warnings (exit code 3). Details: ${warnFile}`);
      if (rc === 0) rc = 3;
    } else {
      console.error(`[ERROR] ${kind} convert failed, exit code ${stepRc}`);
      if (usesMirror) {
        console.error('[HINT] --mirror may have removed files of failed objects in target. Inspect git status and restore only the affected files (git checkout -- <file>).');
      }
      rc = stepRc;
      break;
    }
  }

  console.log(`[TIME] Total: ${formatSec(performance.now() - tTotal)}`);
  if (rc === 3) {
    console.log(`[WARN] Finished with warnings. Inspect logs in: ${workDir}`);
  }
  process.exit(rc);
}

main();
