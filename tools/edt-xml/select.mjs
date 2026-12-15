// Object selection (cli --objects) and mirror mode (cli --mirror).
// A selector names a top-level object (or a nested subsystem) the way the Configurator does,
// `Catalog.Товары`, `Subsystem.A.Subsystem.B`, or as its folder, `Catalogs/Товары`; a deeper name
// (`Catalog.Товары.Form.Элемент`, `Catalogs/Товары/Forms/Элемент`) selects its object: a form, a
// template or a command is folded into the object's .mdo, so it cannot be converted alone.
// `Configuration` selects the root object (Configuration.xml with Ext/ and Languages/, EDT Configuration/):
// the languages of a dump come from Configuration.mdo, so `Language.Русский` selects the configuration.
import fs from 'node:fs';
import path from 'node:path';

/** Folders of the top-level object kinds, the same in a dump and in an EDT project. */
export const KIND_FOLDERS = new Set(['AccountingRegisters', 'AccumulationRegisters', 'Bots', 'BusinessProcesses',
  'CalculationRegisters', 'Catalogs', 'ChartsOfAccounts', 'ChartsOfCalculationTypes', 'ChartsOfCharacteristicTypes',
  'CommandGroups', 'CommonAttributes', 'CommonCommands', 'CommonForms', 'CommonModules', 'CommonPictures',
  'CommonTemplates', 'Constants', 'DataProcessors', 'DefinedTypes', 'DocumentJournals', 'DocumentNumerators',
  'Documents', 'Enums', 'EventSubscriptions', 'ExchangePlans', 'ExternalDataSources', 'FilterCriteria',
  'FunctionalOptions', 'FunctionalOptionsParameters', 'HTTPServices', 'InformationRegisters', 'IntegrationServices',
  'Languages', 'PaletteColors', 'Reports', 'Roles', 'ScheduledJobs', 'Sequences', 'SessionParameters',
  'SettingsStorages', 'StyleItems', 'Styles', 'Subsystems', 'Tasks', 'WSReferences', 'WebServices',
  'WebSocketClients', 'XDTOPackages']);

/** Configurator kind name -> its folder, where the folder is not the name plus `s`. */
const IRREGULAR = { FilterCriterion: 'FilterCriteria', BusinessProcess: 'BusinessProcesses',
  ChartOfAccounts: 'ChartsOfAccounts', ChartOfCharacteristicTypes: 'ChartsOfCharacteristicTypes',
  ChartOfCalculationTypes: 'ChartsOfCalculationTypes' };

const folderOf = (kind) => (KIND_FOLDERS.has(kind) ? kind : IRREGULAR[kind] || `${kind}s`);

/** One selector -> the object path `Catalogs/Товары`, `Subsystems/A/Subsystems/B` or `Configuration`; throws on a bad one. */
export function parseSelector(s) {
  const raw = s.trim().replace(/\\/g, '/').replace(/\/+$/, '');
  if (/^(Configuration(\.xml|\.mdo)?|Ext(\/.*)?|Configuration\/.*|Languages?([./].*)?)$/.test(raw)) return 'Configuration';
  let segs;
  if (raw.includes('/')) {
    segs = raw.split('/');
    segs[segs.length - 1] = segs[segs.length - 1].replace(/\.(xml|mdo)$/, '');
  } else {
    // Dot form: kind names become folders, pairs of (kind, name).
    const d = raw.split('.');
    segs = d.map((x, i) => (i % 2 ? x : folderOf(x)));
  }
  if (segs.length < 2 || !segs[1] || !KIND_FOLDERS.has(segs[0])) throw new Error(`not an object selector: ${s}`);
  let n = 2;
  while (segs[0] === 'Subsystems' && segs[n] === 'Subsystems' && segs[n + 1]) n += 2;
  return segs.slice(0, n).join('/');
}

/** Selection of `--objects=a,b`: object paths and the file tests of both layouts. */
export function makeSelection(list) {
  const objects = [...new Set(list.split(',').filter((x) => x.trim()).map(parseSelector))].sort();
  if (!objects.length) throw new Error('--objects names no object');
  return selectionOf(objects);
}

export function selectionOf(objects) {
  const inDump = (o, rel) => (o === 'Configuration' ? rel === 'Configuration.xml' || rel.startsWith('Ext/') || rel.startsWith('Languages/') : rel === `${o}.xml` || rel.startsWith(`${o}/`));
  const inEdt = (o, rel) => rel.startsWith(`${o === 'Configuration' ? 'Configuration' : o}/`);
  return {
    objects,
    hasConfiguration: objects.includes('Configuration'),
    /** A dump file (relative to the dump root) of a selected object. */
    dump: { test: (rel) => objects.some((o) => inDump(o, rel)) },
    /** An EDT file (relative to src) of a selected object. */
    edt: { test: (rel) => objects.some((o) => inEdt(o, rel)) },
    /** The same selection with Configuration added. */
    withConfiguration: () => selectionOf([...new Set([...objects, 'Configuration'])].sort()),
  };
}

/**
 * Files of the selected objects under `root` (side 'dump' or 'edt'), relative paths, sorted: only their
 * folders are read, not the whole tree (a large project has hundreds of thousands of files).
 */
export async function listScope(root, sel, side) {
  const { listFilesAsync } = await import('./io.mjs');
  const out = new Set();
  const file = (rel) => { if (fs.existsSync(path.join(root, ...rel.split('/')))) out.add(rel); };
  const dir = async (rel) => {
    const p = path.join(root, ...rel.split('/'));
    if (fs.existsSync(p)) for (const r of await listFilesAsync(p)) out.add(`${rel}/${r}`);
  };
  for (const o of sel.objects) {
    if (side === 'edt') await dir(o);
    else if (o === 'Configuration') { file('Configuration.xml'); await dir('Ext'); await dir('Languages'); }
    else { file(`${o}.xml`); await dir(o); }
  }
  return [...out].sort();
}

/** The file holding the object in each layout: whether it exists. */
const nameOf = (o) => o.split('/').pop();
export const dumpHas = (dump, o) => fs.existsSync(path.join(dump, ...(o === 'Configuration' ? ['Configuration.xml'] : `${o}.xml`.split('/'))));
export const edtHas = (src, o) => fs.existsSync(path.join(src, ...(o === 'Configuration' ? ['Configuration', 'Configuration.mdo'] : [...o.split('/'), `${nameOf(o)}.mdo`])));

/**
 * Objects added or removed by this conversion (present on one side only): the configuration lists its
 * objects, so it is converted with them. Objects found on neither side are `missing`.
 */
export function presence(sel, inSource, inTarget) {
  const changed = [], missing = [];
  for (const o of sel.objects) {
    if (o === 'Configuration') continue;
    const s = inSource(o), t = inTarget(o);
    if (!s && !t) missing.push(o);
    else if (s !== t) changed.push(o);
  }
  return { changed, missing };
}

const key = process.platform === 'win32' ? (s) => s.toLowerCase() : (s) => s;

/** Folders a dump and src/ of an EDT project hold besides those of the object kinds. */
const OWN_FOLDERS = { dump: new Set(['Ext', 'Interfaces']), edt: new Set(['Configuration', 'ExternalDataProcessors', 'ExternalReports']) };
/**
 * A file of the side's own layout, so one a mirror may delete. The rest is the user's: files of git anywhere,
 * README.md, .v8-project.json, notes and folders beside the dump (the packer leaves them out as well).
 */
export function isOwnFile(rel, side) {
  if (/(?:^|\/)\.git/.test(rel)) return false;
  const i = rel.indexOf('/');
  if (i < 0) return side === 'dump' && (rel === 'Configuration.xml' || rel === 'ConfigDumpInfo.xml');
  const folder = rel.slice(0, i);
  return KIND_FOLDERS.has(folder) || OWN_FOLDERS[side].has(folder);
}

/**
 * Files under `root` (forward-slash relative paths in `files`) that pass `scope` and were not written by
 * this run (`outputs`: absolute paths). Windows paths compare without case.
 */
export function staleFiles(root, files, outputs, scope) {
  const out = new Set();
  for (const p of outputs) {
    const rel = path.relative(root, p);
    if (!rel.startsWith('..') && !path.isAbsolute(rel)) out.add(key(rel.split(path.sep).join('/')));
  }
  return files.filter((rel) => (!scope || scope.test(rel)) && !out.has(key(rel)));
}

/** Deletes the stale files and the folders they leave empty (never `root` itself). */
export function pruneStale(root, stale) {
  const dirs = new Set();
  for (const rel of stale) {
    // fs.rmSync left a file with a Cyrillic path in place without an error (Node on Windows); unlink removes it.
    try { fs.unlinkSync(path.join(root, ...rel.split('/'))); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    const parts = rel.split('/');
    for (let i = parts.length - 1; i > 0; i--) dirs.add(parts.slice(0, i).join('/'));
  }
  // Deepest first, so a parent is checked after its children.
  for (const d of [...dirs].sort((a, b) => b.split('/').length - a.split('/').length)) {
    const p = path.join(root, ...d.split('/'));
    try { if (!fs.readdirSync(p).length) fs.rmdirSync(p); } catch { /* already gone or not empty */ }
  }
}

/** A mirror target must be empty, absent, or what this side writes; else a wrong path would be wiped. */
export function assertMirrorTarget(dir, marker, what) {
  if (!fs.existsSync(dir) || !fs.readdirSync(dir).length) return;
  if (!fs.existsSync(path.join(dir, ...marker.split('/')))) throw new Error(`--mirror: ${dir} is not empty and holds no ${marker}: not ${what}`);
}

/** The top-level object a dump file belongs to (`Catalogs/Товары`), null for files of the configuration itself. */
export function objectOfFile(rel) {
  const [folder, name] = rel.split('/');
  return name && KIND_FOLDERS.has(folder) && folder !== 'Languages' ? `${folder}/${name.replace(/\.xml$/, '')}` : null;
}

/** Descriptors of the objects Configuration.xml lists in ChildObjects that are not among `files` of the dump. */
export function missingObjects(dump, files) {
  if (!files.includes('Configuration.xml')) return [];
  const text = fs.readFileSync(path.join(dump, 'Configuration.xml'), 'utf8');
  const list = /<ChildObjects>([\s\S]*?)<\/ChildObjects>/.exec(text)?.[1] ?? '';
  const have = new Set(files.map(key));
  return [...list.matchAll(/<(\w+)>([^<]+)<\/\1>/g)].map(([, kind, name]) => `${folderOf(kind)}/${name.trim()}.xml`).filter((rel) => !have.has(key(rel)));
}
