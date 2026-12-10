import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadSettings } from './_load_settings.mjs';

const KIND_FOLDERS = new Set([
  'AccountingRegisters', 'AccumulationRegisters', 'Bots', 'BusinessProcesses',
  'CalculationRegisters', 'Catalogs', 'ChartsOfAccounts', 'ChartsOfCalculationTypes',
  'ChartsOfCharacteristicTypes', 'CommandGroups', 'CommonAttributes', 'CommonCommands',
  'CommonForms', 'CommonModules', 'CommonPictures', 'CommonTemplates', 'Constants',
  'DataProcessors', 'DefinedTypes', 'DocumentJournals', 'DocumentNumerators',
  'Documents', 'Enums', 'EventSubscriptions', 'ExchangePlans', 'ExternalDataSources',
  'FilterCriteria', 'FunctionalOptions', 'FunctionalOptionsParameters', 'HTTPServices',
  'InformationRegisters', 'IntegrationServices', 'Languages', 'PaletteColors', 'Reports',
  'Roles', 'ScheduledJobs', 'Sequences', 'SessionParameters', 'SettingsStorages',
  'StyleItems', 'Styles', 'Subsystems', 'Tasks', 'WSReferences', 'WebServices',
  'WebSocketClients', 'XDTOPackages',
]);

function pathToSelector(rel) {
  const clean = rel.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  if (!clean || clean === 'ConfigDumpInfo.xml') return null;
  if (/^(Configuration(\.xml|\.mdo|\/.*)?|Ext(\/.*)?|Languages(\/.*)?)$/.test(clean)) return 'Configuration';
  const segs = clean.split('/');
  if (segs.length < 2 || !KIND_FOLDERS.has(segs[0])) return null;
  segs[segs.length - 1] = segs[segs.length - 1].replace(/\.(xml|mdo)$/, '');
  if (!segs[1]) return null;
  let n = 2;
  while (segs[0] === 'Subsystems' && segs[n] === 'Subsystems' && segs[n + 1]) n += 2;
  return segs.slice(0, n).join('/');
}

function runGit(cwd, args) {
  return spawnSync('git', ['-c', 'core.quotepath=false', ...args], {
    cwd,
    maxBuffer: 64 * 1024 * 1024,
  });
}

function realPathSafe(p) {
  try {
    return fs.realpathSync.native(p);
  } catch {
    return path.resolve(p);
  }
}

function getGitTopLevel(repoDir) {
  if (!fs.existsSync(repoDir)) {
    throw new Error(`Repository directory not found: ${repoDir}`);
  }
  const res = runGit(repoDir, ['rev-parse', '--show-toplevel']);
  if (res.status !== 0) {
    const err = res.stderr.toString('utf8').trim();
    throw new Error(`Not a Git repository: ${repoDir}${err ? ` (${err})` : ''}`);
  }
  return realPathSafe(res.stdout.toString('utf8').trim());
}

function toGitSubpath(gitTopLevel, absTargetDir, label) {
  if (!absTargetDir) return null;
  const resolved = realPathSafe(absTargetDir);
  const rel = path.relative(gitTopLevel, resolved).replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  if (rel === '..' || rel.startsWith('../') || path.isAbsolute(rel)) {
    throw new Error(`${label} (${absTargetDir}) is outside Git repository (${gitTopLevel})`);
  }
  return rel === '' ? '.' : rel;
}

function verifyCommitSha(gitTopLevel, ref) {
  if (!ref || ref.startsWith('-')) {
    throw new Error(`Invalid commit reference: ${ref || '(empty)'}`);
  }
  const res = runGit(gitTopLevel, ['rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`]);
  if (res.status !== 0) {
    const err = res.stderr.toString('utf8').trim();
    throw new Error(`Cannot resolve commit "${ref}"${err ? `: ${err}` : ''}`);
  }
  return res.stdout.toString('utf8').trim();
}

function getFirstParentSha(gitTopLevel, sha) {
  const res = runGit(gitTopLevel, ['rev-parse', '--verify', '--quiet', `${sha}^1`]);
  if (res.status !== 0) return null;
  return res.stdout.toString('utf8').trim() || null;
}

function parseSpecList(rawSpec) {
  const specs = rawSpec.split(',').map((s) => s.trim()).filter(Boolean);
  if (specs.length === 0) {
    throw new Error('Empty commit specification');
  }
  return specs;
}

function matchPrefix(filePath, gitRoot) {
  const normFile = filePath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (gitRoot === '.') return normFile;
  const prefix = `${gitRoot}/`;
  if (process.platform === 'win32') {
    if (normFile.toLowerCase().startsWith(prefix.toLowerCase())) {
      return normFile.slice(prefix.length);
    }
    return null;
  }
  return normFile.startsWith(prefix) ? normFile.slice(prefix.length) : null;
}

export function resolveCommitObjects(settings, rawSpec, layout = 'xml') {
  if (layout !== 'xml' && layout !== 'edt') {
    throw new Error(`Unsupported layout: ${layout}`);
  }
  const specs = parseSpecList(rawSpec);
  const repoDir = layout === 'edt' ? settings.EDT_REPO : settings.XML_REPO;
  const gitTopLevel = getGitTopLevel(repoDir);

  const cfTarget = layout === 'edt'
    ? (settings.CF_EDT ? path.join(settings.CF_EDT, 'src') : '')
    : settings.CF_XML;
  const cfeTarget = layout === 'edt'
    ? (settings.CFE_EDT ? path.join(settings.CFE_EDT, 'src') : '')
    : settings.CFE_XML;

  const cfRoot = toGitSubpath(gitTopLevel, cfTarget, layout === 'edt' ? 'CF_EDT_MIRROR_PATCH_XML' : 'CF_PATCH_XML');
  const cfeRoot = toGitSubpath(gitTopLevel, cfeTarget, layout === 'edt' ? 'CFE_EDT_MIRROR_PATCH_XML' : 'CFE_PATCH_XML');

  const roots = [];
  if (cfRoot) roots.push({ kind: 'cf', root: cfRoot });
  if (cfeRoot) roots.push({ kind: 'cfe', root: cfeRoot });
  if (roots.length === 0) {
    throw new Error('Neither CF nor CFE paths are configured in settings_v8conv.json');
  }

  // Match more specific paths first (important if one root is '.' and another is a nested subfolder)
  roots.sort((a, b) => (b.root === '.' ? 0 : b.root.length) - (a.root === '.' ? 0 : a.root.length));
  const gitPaths = roots.map((r) => r.root);

  const cfObjects = new Set();
  const cfeObjects = new Set();

  for (const spec of specs) {
    if (spec.includes('...')) {
      throw new Error(`Unsupported range syntax "${spec}". Use two dots A..B.`);
    }

    let res;
    if (spec.includes('..')) {
      const parts = spec.split('..');
      if (parts.length !== 2 || !parts[0] || !parts[1]) {
        throw new Error(`Invalid range "${spec}". Expected A..B with both commits specified.`);
      }
      const fromSha = verifyCommitSha(gitTopLevel, parts[0]);
      const toSha = verifyCommitSha(gitTopLevel, parts[1]);
      res = runGit(gitTopLevel, ['diff', '--no-renames', '--name-only', '-z', fromSha, toSha, '--', ...gitPaths]);
    } else {
      const sha = verifyCommitSha(gitTopLevel, spec);
      const parent1 = getFirstParentSha(gitTopLevel, sha);
      res = parent1
        ? runGit(gitTopLevel, ['diff', '--no-renames', '--name-only', '-z', parent1, sha, '--', ...gitPaths])
        : runGit(gitTopLevel, ['diff-tree', '--root', '--no-commit-id', '--no-renames', '--name-only', '-r', '-z', sha, '--', ...gitPaths]);
    }

    if (res.status !== 0) {
      const err = res.stderr.toString('utf8').trim();
      throw new Error(`git failed for "${spec}"${err ? `: ${err}` : ''}`);
    }

    const files = res.stdout.toString('utf8').split('\0').filter(Boolean);
    for (const f of files) {
      for (const entry of roots) {
        const rel = matchPrefix(f, entry.root);
        if (rel === null) continue;
        const sel = pathToSelector(rel);
        if (sel) {
          if (entry.kind === 'cf') cfObjects.add(sel);
          else cfeObjects.add(sel);
        }
        break;
      }
    }
  }

  return {
    cfObjects: [...cfObjects].sort(),
    cfeObjects: [...cfeObjects].sort(),
  };
}

const isMain = process.argv[1]
  && path.resolve(process.argv[1]).toLowerCase() === path.resolve(fileURLToPath(import.meta.url)).toLowerCase();

if (isMain) {
  const configPath = process.argv[2];
  const rawSpec = process.argv[3];
  const layoutArg = process.argv.slice(4).find((a) => a.startsWith('--layout='));
  const layout = layoutArg ? layoutArg.slice('--layout='.length) : 'xml';

  if (!configPath || !rawSpec || (layout !== 'xml' && layout !== 'edt')) {
    console.error('Usage: node _commit_to_v8conv_objects.mjs <settings_v8conv.json> <commit[,commit2,...]|A..B> [--layout=xml|edt]');
    process.exit(2);
  }

  try {
    const settings = loadSettings(configPath);
    const { cfObjects, cfeObjects } = resolveCommitObjects(settings, rawSpec, layout);
    console.log(`CF_OBJECTS=${cfObjects.join(',')}`);
    console.log(`CFE_OBJECTS=${cfeObjects.join(',')}`);
  } catch (err) {
    console.error(`[ERROR] ${err.message}`);
    process.exit(1);
  }
}
