import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const UTF8_DECODER = new TextDecoder('utf-8', { fatal: true });
const MAX_GIT_PATHSPECS_CHARS = 20000;

// Known text file extensions in 1C:EDT projects (binary files like .bin/.png/.zip are skipped even if valid UTF-8)
const EDT_TEXT_EXTENSIONS = new Set([
  '.mdo', '.bsl', '.form', '.oform', '.rights', '.cmi', '.cai', '.hpwa',
  '.schedule', '.style', '.aindex', '.xdto', '.wsdl', '.xsd', '.xml',
  '.mxlx', '.dcs', '.dcsat', '.dcss', '.dcssca', '.dcssch', '.pnrs',
  '.txt', '.scheme', '.geos', '.html', '.htm', '.chart', '.gantt',
  '.distr', '.scc', '.pmf', '.prefs', '.json', '.md',
]);

function isTextEdtFile(relPath) {
  const base = path.basename(relPath).toLowerCase();
  if (base === '.project') return true;
  const ext = path.extname(base);
  return EDT_TEXT_EXTENSIONS.has(ext);
}

function realPathSafe(p) {
  try {
    return fs.realpathSync.native(p);
  } catch {
    return path.resolve(p);
  }
}

function detectEol(buf) {
  if (buf.includes(0)) return 'BIN';
  let crlf = 0;
  let lfOnly = 0;
  for (let i = 0; i < buf.length; i++) {
    if (buf[i] === 0x0a) {
      if (i > 0 && buf[i - 1] === 0x0d) crlf++;
      else lfOnly++;
    }
  }
  if (crlf > 0 && lfOnly === 0) return 'CRLF';
  if (lfOnly > 0 && crlf === 0) return 'LF';
  return 'OTHER';
}

function decodeStrictUtf8(buf) {
  const hasBom = buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf;
  const slice = hasBom ? buf.subarray(3) : buf;
  try {
    return { ok: true, hasBom, text: UTF8_DECODER.decode(slice) };
  } catch {
    return { ok: false, hasBom: false, text: '' };
  }
}

function getGitTopLevel(dir) {
  const res = spawnSync('git', ['-c', 'core.quotepath=false', 'rev-parse', '--show-toplevel'], {
    cwd: dir,
    maxBuffer: 4 * 1024 * 1024,
  });
  if (res.error) {
    throw new Error(`Failed to run git: ${res.error.message}`);
  }
  if (res.status !== 0) {
    throw new Error(`Not a Git repository: ${dir}`);
  }
  return realPathSafe(res.stdout.toString('utf8').trim());
}

export function assertInsideGitRepo(repoRoot, targetDir) {
  const gitTopLevel = getGitTopLevel(repoRoot);
  const resolvedTarget = realPathSafe(targetDir);
  const rel = path.relative(gitTopLevel, resolvedTarget).replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  if (rel === '..' || rel.startsWith('../') || path.isAbsolute(rel)) {
    throw new Error(`Path (${targetDir}) is outside Git repository (${gitTopLevel})`);
  }
  return { gitTopLevel, scopeRel: rel };
}

function buildObjectPrefixes(scopeRel, objects) {
  const basePrefix = scopeRel === '' ? '' : `${scopeRel}/`;
  const prefixes = new Set();
  for (const obj of objects) {
    const clean = obj.trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
    if (!clean) continue;
    prefixes.add(`${basePrefix}src/${clean}`);
  }
  return [...prefixes];
}

function matchesAnyPrefix(rel, prefixes) {
  const norm = rel.replace(/\\/g, '/').replace(/^\/+/, '');
  const low = process.platform === 'win32' ? norm.toLowerCase() : norm;
  for (const p of prefixes) {
    const cmp = process.platform === 'win32' ? p.toLowerCase() : p;
    if (low === cmp || low.startsWith(`${cmp}/`)) return true;
  }
  return false;
}

export function restoreEdtEol(repoRoot, scope = '.', options = {}) {
  const { objects = [], onlyFiles = null } = options;
  const scopeDir = path.resolve(repoRoot, scope);
  const { gitTopLevel, scopeRel } = assertInsideGitRepo(repoRoot, scopeDir);
  const scopeSpec = scopeRel === '' ? '.' : scopeRel;

  let files;
  if (onlyFiles) {
    // Compare written files directly against HEAD blobs so core.autocrlf=true does not mask EOL changes
    const seen = new Set();
    files = [];
    for (const absPath of onlyFiles) {
      const rel = path.relative(gitTopLevel, realPathSafe(absPath)).replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
      if (!rel || rel === '..' || rel.startsWith('../') || path.isAbsolute(rel)) continue;
      if (scopeRel && rel !== scopeRel && !rel.startsWith(`${scopeRel}/`)) continue;
      if (!isTextEdtFile(rel)) continue;
      const dedupKey = process.platform === 'win32' ? rel.toLowerCase() : rel;
      if (seen.has(dedupKey)) continue;
      seen.add(dedupKey);
      files.push(rel);
    }
  } else {
    let gitPathspecs = [scopeSpec];
    let objectFilterPrefixes = null;
    if (objects && objects.length > 0) {
      const objSpecs = buildObjectPrefixes(scopeRel, objects);
      if (objSpecs.length === 0) {
        console.log(`[EOL] Preserved HEAD EOL on 0 file(s) in ${scope}`);
        return 0;
      }
      const approxLen = objSpecs.reduce((acc, s) => acc + s.length + 3, 0);
      if (approxLen <= MAX_GIT_PATHSPECS_CHARS) {
        gitPathspecs = objSpecs;
      } else {
        objectFilterPrefixes = objSpecs;
      }
    }

    // Diff working tree against HEAD with core.autocrlf=false so EOL-only differences are visible
    const list = spawnSync(
      'git',
      ['-c', 'core.quotepath=false', '-c', 'core.autocrlf=false', 'diff', 'HEAD', '--name-only', '-z', '--', ...gitPathspecs],
      {
        cwd: gitTopLevel,
        maxBuffer: 64 * 1024 * 1024,
      }
    );
    if (list.error) {
      throw new Error(`Failed to run git diff: ${list.error.message}`);
    }
    if (list.status !== 0) {
      const err = list.stderr ? list.stderr.toString('utf8').trim() : `exit code ${list.status}`;
      throw new Error(`git diff HEAD failed: ${err}`);
    }

    files = list.stdout.toString('utf8').split('\0').filter(Boolean);
    if (objectFilterPrefixes) {
      files = files.filter((rel) => matchesAnyPrefix(rel, objectFilterPrefixes));
    }
    files = files.filter((rel) => isTextEdtFile(rel));
  }

  if (files.length === 0) {
    console.log(`[EOL] Preserved HEAD EOL on 0 file(s) in ${scope}`);
    return 0;
  }

  // Fetch all HEAD blobs in one git cat-file --batch call
  const batchInput = files.map((f) => `HEAD:${f}\n`).join('');
  const cat = spawnSync('git', ['cat-file', '--batch'], {
    cwd: gitTopLevel,
    input: Buffer.from(batchInput, 'utf8'),
    maxBuffer: 256 * 1024 * 1024,
  });
  if (cat.error) {
    throw new Error(`Failed to run git cat-file: ${cat.error.message}`);
  }
  if (cat.status !== 0) {
    const err = cat.stderr ? cat.stderr.toString('utf8').trim() : `exit code ${cat.status}`;
    throw new Error(`git cat-file --batch failed: ${err}`);
  }

  const raw = cat.stdout;
  let offset = 0;
  let restored = 0;

  for (const rel of files) {
    const nl = raw.indexOf(0x0a, offset);
    if (nl < 0) break;
    const header = raw.subarray(offset, nl).toString('utf8');
    offset = nl + 1;
    if (header.endsWith(' missing')) continue;

    const size = Number(header.split(' ')[2]);
    const oldBuf = raw.subarray(offset, offset + size);
    offset += size + 1; // skip trailing LF after blob

    const fullPath = path.join(gitTopLevel, rel);
    if (!fs.existsSync(fullPath)) continue;

    const oldEol = detectEol(oldBuf);
    if (oldEol !== 'LF' && oldEol !== 'CRLF') continue;
    if (!decodeStrictUtf8(oldBuf).ok) continue;

    const newBuf = fs.readFileSync(fullPath);
    const newEol = detectEol(newBuf);
    if (newEol === 'BIN' || newEol === oldEol) continue;

    const decoded = decodeStrictUtf8(newBuf);
    if (!decoded.ok) continue;

    const normLf = decoded.text.replace(/\r\n/g, '\n');
    const fixed = oldEol === 'CRLF' ? normLf.replace(/\n/g, '\r\n') : normLf;
    const outBuf = decoded.hasBom
      ? Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(fixed, 'utf8')])
      : Buffer.from(fixed, 'utf8');
    fs.writeFileSync(fullPath, outBuf);
    restored++;
  }

  console.log(`[EOL] Preserved HEAD EOL on ${restored} file(s) in ${scope}`);
  return restored;
}

const isMain = process.argv[1]
  && path.resolve(process.argv[1]).toLowerCase() === path.resolve(fileURLToPath(import.meta.url)).toLowerCase();

if (isMain) {
  const scope = process.argv[2] || '.';
  const objArg = process.argv.slice(3).find((a) => a.startsWith('--objects='));
  const objects = objArg ? objArg.slice('--objects='.length).split(',').map((s) => s.trim()).filter(Boolean) : [];
  try {
    restoreEdtEol(process.cwd(), scope, { objects });
  } catch (err) {
    console.error(`[EOL ERROR] ${err.message}`);
    process.exit(1);
  }
}
