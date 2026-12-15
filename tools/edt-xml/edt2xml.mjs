// EDT project (src/) -> Configurator XML dump. The inverse of layout.mjs/planFromXml:
//   object  — X/X.mdo -> X.xml plus the parts folded into it (mdo-rev.mjs);
//   module  — .bsl with a BOM, or Module.bin for a module without source;
//   text    — the same text with a BOM; XML and HTML text get LF line ends (`lf`);
//   binary  — the same bytes under the dump name;
//   convert — a reverse converter of its own (reverse below); without one the format is pending.
import { warn, warnFile, takeWarnings } from './warn.mjs';
import path from 'node:path';
import { listFiles, readFile, writeFile, toXmlText, configuratorEol } from './io.mjs';
import efs from './edt-fs.mjs';
import { splitKeep, bodyHash, applyPatch, makePatch, wholeFile } from './xml-keep.mjs';
import { mdoToXml, projectFormat } from './mdo-rev.mjs';
import { rightsToXml } from './rights.mjs';
import { dumpRel } from './layout.mjs';
import { edtHas } from './select.mjs';

const MODULE = /^(?:Object|Manager|RecordSet|ValueManager|Command|)Module\.bsl$/;
const CONFIG_MODULE = /^(?:ManagedApplication|OrdinaryApplication|Session|ExternalConnection)Module\.bsl$/;
// Template file -> Ext/Template.*
const TEMPLATE = {
  txt: { kind: 'text', name: 'Template.txt' },
  bin: { kind: 'binary', name: 'Template.bin' },
  addin: { kind: 'binary', name: 'Template.bin' },
  // Templates go with the Configurator's line ends (io.mjs configuratorEol); EDT keeps CRLF.
  mxlx: { kind: 'text', name: 'Template.xml', lf: 'template' },
  // EDT writes AnyRef where the dump may have had AnyIBRef: the common spelling is kept.
  dcs: { kind: 'text', name: 'Template.xml', lf: 'template' },
  dcsat: { kind: 'text', name: 'Template.xml', lf: 'template' },
};
const CONVERT = {
  'Form.form': 'form', 'Rights.rights': 'rights', 'CommandInterface.cmi': 'cmi', 'Schedule.schedule': 'schedule',
  'Flowchart.scheme': 'flowchart', 'Style.style': 'style', 'AdditionalIndexes.aindex': 'aindex',
};
const CONFIG_CONVERT = {
  'Configuration.mdo': 'configuration', 'CommandInterface.cmi': 'cmi', 'MainSectionCommandInterface.cmi': 'cmi',
  'ClientApplicationInterface.cai': 'cai', 'HomePageWorkArea.hpwa': 'hpwa', 'Configuration.distr': 'parent-configurations',
  'ParentConfigurations.bin': 'parent-configurations-bin',
  'MobileApplicationContent.scc': 'scc',
};

/**
 * A module as Designer dumps it: a BOM and CRLF line ends. EDT keeps a line end typed LF as it is
 * (ЕдиныйНалоговыйСчетИнтеграцияПовтИсп of УХ: 3 in EDT, none in the dump); Designer writes CRLF there (one module with
 * a lone LF in 204 thousand of four dumps) and keeps a lone CR (62 modules), so only a lone LF changes.
 */
function moduleText(buf) {
  const b = toXmlText(buf);
  let lone = 0;
  for (let i = 0; i < b.length; i++) if (b[i] === 10 && b[i - 1] !== 13) lone++;
  if (!lone) return b;
  const out = Buffer.allocUnsafe(b.length + lone);
  for (let i = 0, j = 0; i < b.length; i++) { if (b[i] === 10 && b[i - 1] !== 13) out[j++] = 13; out[j++] = b[i]; }
  return out;
}

/** EDT src path -> plan entry { kind, target?, converter?, lf? }. */
export function planFromEdt(rel) {
  const parts = rel.split('/');
  const file = parts[parts.length - 1];
  const dir = parts.slice(0, -1).join('/');
  const up = (n) => parts[parts.length - 1 - n];
  if (parts[0] === 'Configuration') return planConfiguration(parts.slice(1).join('/'));
  // Descriptor: K/N/N.mdo or …/Subsystems/S/S.mdo
  if (file.endsWith('.mdo') && file.slice(0, -4) === up(1)) return { kind: 'object' };
  // The base configuration's form of a borrowed form (BaseForm/…) goes into the form's own Form.xml.
  const bf = parts.indexOf('BaseForm');
  if (bf > 1 && (parts[bf - 2] === 'Forms' || (parts[0] === 'CommonForms' && bf === 2))) return { kind: 'convert', converter: 'form-part' };
  const formDir = up(2) === 'Forms' || (parts[0] === 'CommonForms' && parts.length === 3);
  if (formDir) {
    if (file === 'Module.bsl') return { kind: 'module', target: `${dir}/Ext/Form/Module.bsl` };
    if (file === 'Form.oform') return { kind: 'binary', target: `${dir}/Ext/Form.bin` };
  }
  // Form item pictures: Forms/F/Items/… -> Forms/F/Ext/Form/Items/…
  const items = parts.lastIndexOf('Items');
  if (items > 1 && (parts[items - 2] === 'Forms' || (items === 2 && parts[0] === 'CommonForms'))) {
    return { kind: 'binary', target: `${parts.slice(0, items).join('/')}/Ext/Form/${parts.slice(items).join('/')}` };
  }
  // Parts EDT splits off a form (ConditionalAppearance.dcssca, Attributes/…/ExtInfo/*) go back into Form.xml.
  const form = parts[0] === 'CommonForms' ? 0 : parts.lastIndexOf('Forms');
  if (form >= 0 && (parts.length === form + 3 ? file === 'ConditionalAppearance.dcssca' : parts[form + 2] === 'Attributes')) {
    return { kind: 'convert', converter: 'form-part' };
  }
  if (MODULE.test(file)) return { kind: 'module', target: `${dir}/Ext/${file}` };
  if (file === 'Package.xdto') return { kind: 'text', target: `${dir}/Ext/Package.bin` };
  if (file === 'WsDefinitions.wsdl') return { kind: 'text', target: `${dir}/Ext/WSDefinition.xml` };
  if (file.endsWith('.xsd')) return { kind: 'binary', target: `${dir}/Ext/${file}` };
  if (CONVERT[file]) return { kind: 'convert', converter: CONVERT[file] };
  // Help pages and their pictures: Help/… -> Ext/Help/…
  const help = parts.lastIndexOf('Help');
  if (help > 0) {
    const target = `${parts.slice(0, help).join('/')}/Ext/${parts.slice(help).join('/')}`;
    return file.endsWith('.html') && help === parts.length - 2 ? { kind: 'text', target, lf: true } : { kind: 'binary', target };
  }
  // Templates/<T>/… of an object, or a common template CommonTemplates/<T>/…
  const tpl = parts[0] === 'CommonTemplates' ? 0 : parts.lastIndexOf('Templates');
  if (tpl >= 0 && tpl <= parts.length - 3) {
    const owner = parts.slice(0, tpl + 2).join('/');
    const m = /^Template\.([a-z]+)$/.exec(file);
    if (m && tpl === parts.length - 3) {
      const t = TEMPLATE[m[1]];
      return t ? { ...t, target: `${owner}/Ext/${t.name}` } : { kind: 'convert', converter: `template-${m[1]}` };
    }
    // Files next to an HTML template: Ext/Template/<…>
    const target = `${owner}/Ext/Template/${parts.slice(tpl + 2).join('/')}`;
    return file.endsWith('.html') && tpl === parts.length - 3 ? { kind: 'text', target, lf: true } : { kind: 'binary', target };
  }
  // Common picture files: Ext/Picture/<name>
  if (parts[0] === 'CommonPictures' && parts.length === 3) return { kind: 'binary', target: `${dir}/Ext/Picture/${file}` };
  return { kind: 'unknown' };
}

function planConfiguration(rest) {
  // Configuration help pages: Help/ru.html -> Ext/Help/ru.html.
  if (rest.startsWith('Help/')) return rest.endsWith('.html') ? { kind: 'text', target: `Ext/${rest}`, lf: true } : { kind: 'binary', target: `Ext/${rest}` };
  if (CONFIG_MODULE.test(rest)) return { kind: 'module', target: `Ext/${rest}` };
  const binary = {
    'MobileClientSign.bin': 'Ext/MobileClientSignature.bin',
  };
  if (binary[rest]) return { kind: 'binary', target: binary[rest] };
  // Configuration pictures keep the file type they were loaded from (png, zip, svg, jpg ...).
  const pic = /^(MainSectionPicture|Splash|Logo)\.(\w+)$/.exec(rest);
  if (pic) return { kind: 'binary', target: `Ext/${pic[1]}/Picture.${pic[2]}` };
  if (/^ParentConfigurations\/[^/]+\.cf$/.test(rest)) return { kind: 'binary', target: `Ext/${rest}` };
  if (CONFIG_CONVERT[rest]) return { kind: 'convert', converter: CONFIG_CONVERT[rest] };
  return { kind: 'unknown' };
}

/** Reverse converters: ({ src, rel }) -> [{ path, data }] (paths relative to the dump root).
 * Modules still being written are optional, so the driver reports their formats as pending. */
const optional = async (file, name) => { try { return (await import(file))[name] || {}; } catch (e) { if (e.code === 'ERR_MODULE_NOT_FOUND') return {}; throw e; } };
const rights = ({ src, rel }) => [{ path: rel.replace(/Rights\.rights$/, 'Ext/Rights.xml'), data: rightsToXml({ root: src, rel }) }];
const form = await optional('./form-rev.mjs', 'formToXml');
const reverse = {
  rights,
  ...(await optional('./misc-rev.mjs', 'miscReverse')),
  ...(await optional('./config-rev.mjs', 'configReverse')),
  ...(typeof form === 'function' ? { form } : {}),
};

/** Text resource of the dump: a BOM, and LF line ends where the Configurator writes them. */
const xmlText = (buf, lf) => {
  if (!lf) return toXmlText(buf);
  const t = buf.toString('utf8').replace(/\r\n/g, '\n');
  return toXmlText(Buffer.from(lf === 'template' ? configuratorEol(t) : t, 'utf8'));
};
/** A module without source (encrypted) is not UTF-8 text: it goes back as Module.bin. */
const isSource = (buf) => !buf.includes(0) && Buffer.from(buf.toString('utf8'), 'utf8').equals(buf);

/** Plan of the whole project. */
export function planProject(src, only, files = listFiles(src)) {
  return files.filter((rel) => !only || only.test(rel)).map(planEdtFile);
}

/** Plan item of one EDT file; an external object's folder (ExternalReports/…) is not part of its dump paths (layout.mjs dumpRel). */
export function planEdtFile(rel) {
  const p = { rel, ...planFromEdt(rel) };
  if (p.target) p.target = dumpRel(p.target);
  return p;
}

/**
 * Dump files of one plan item: [[dump path, bytes]]. A form part or an unknown file gives none;
 * a format without a converter throws { pending }.
 */
/** Every file of a dump has the root in the XML format of the project's platform (no 2.20 file in a 2.21 dump). */
function inFormat(data, fmt) {
  if (fmt === '2.20') return data;
  if (typeof data === 'string') return inFormat(Buffer.from(data, 'utf8'), fmt).toString('utf8');
  if (!Buffer.isBuffer(data)) return data;
  const head = data.subarray(0, 2048).toString('utf8');
  const m = /^(﻿?(?:<\?xml[^>]*\?>\s*)?<[^>]*?\sversion=")2\.20"/.exec(head);
  return m ? Buffer.concat([Buffer.from(`${m[1]}${fmt}"`, 'utf8'), data.subarray(Buffer.byteLength(m[0], 'utf8'))]) : data;
}
export function produceItem(src, p) {
  const files = produceRaw(src, p);
  for (const f of files) f[0] = dumpRel(f[0]);
  return files;
}

function produceRaw(src, p) {
  const files = [];
  if (p.kind === 'object') { const fmt = projectFormat(src); for (const f of mdoToXml({ src, rel: p.rel })) files.push([f.path, inFormat(f.data, fmt)]); return files; }
  if (p.converter === 'form-part' || p.kind === 'unknown') return files;
  if (p.kind === 'convert') {
    const convert = reverse[p.converter];
    if (!convert) throw Object.assign(new Error(`${p.converter} is not converted yet`), { pending: p.converter });
    const fmt = projectFormat(src);
    for (const f of convert({ src, rel: p.rel })) files.push([f.path, inFormat(f.data, fmt)]);
    return files;
  }
  const buf = readFile(src, p.rel);
  if (p.kind === 'module') files.push(isSource(buf) ? [p.target, moduleText(buf)] : [p.target.replace(/\.bsl$/, '.bin'), buf]);
  else if (p.kind === 'text') files.push([p.target, xmlText(buf, p.lf)]);
  else if (p.kind === 'binary') files.push([p.target, buf]);
  return files;
}

/** EDT files that are XML and so may hold a keep comment. */
export const KEEP_FILE = /\.(mdo|form|dcs|dcsat|mxlx|cmi|cai|hpwa|rights|schedule|scheme|style|aindex|dcss|dcssca|chart|distr|scc)$/;

/** The XML file holding the keep entries of an EDT file: itself, or the owner of a module (its form or object). */
export function keepOwner(src, rel) {
  if (KEEP_FILE.test(rel)) return rel;
  const parts = rel.split('/');
  const has = (r) => efs.existsSync(path.join(src, ...r.split('/')));
  const form = [...parts.slice(0, -1), 'Form.form'].join('/');
  if (parts[parts.length - 1] === 'Module.bsl' && has(form)) return form;
  for (let i = parts.length - 2; i >= 0; i--) {
    const own = [...parts.slice(0, i + 1), `${parts[i]}.mdo`].join('/');
    if (has(own)) return own;
  }
  return null;
}

/** EDT text of a file without its keep comment. */
const edtBody = (src, rel) => readFile(src, rel).toString('utf8');

/** What EDT does not keep, put back from the keep comment of the item's owner (xml-keep.mjs). */
function restoreKept(src, p, files) {
  const owner = keepOwner(src, p.rel);
  if (!owner) return files;
  // The comment itself: readFile leaves it out.
  const raw = efs.readFileSync(path.join(src, ...owner.split('/')));
  if (raw.indexOf('<!--xml-keep:') < 0) return files;
  const { keep } = splitKeep(raw.toString('utf8'));
  const out = new Map(files);
  const hash = bodyHash(edtBody(src, p.rel));
  for (const [rel, e] of Object.entries(keep.f)) {
    // A dump file nothing produces comes back with the owner itself; others only with the item producing them.
    if (e.o ? owner !== p.rel : !out.has(rel)) continue;
    if (e.o) {
      // Its object was deleted in EDT: the file goes with it.
      if (!e.w || edtHas(src, e.w)) out.set(rel, wholeFile(e, rel));
      continue;
    }
    if (e.p === null) { out.delete(rel); continue; }
    out.set(rel, Buffer.from(applyPatch(out.get(rel).toString('utf8'), e.p, e.s === hash, rel), 'utf8'));
  }
  return [...out];
}

/** Converts plan items of `src` into the dump `out`; same counters as xml2edt. */
export function convertItems(src, out, items) {
  const stats = { written: 0, pending: {}, unknown: [], failed: [], warnings: [] };
  for (const p of items) {
    warnFile(p.rel);
    if (p.kind === 'unknown') { stats.unknown.push(p.rel); warn('drop', 'unknown-file', 'no converter knows this file; not written'); stats.warnings.push(...takeWarnings()); continue; }
    // Parts split off a form are read by the form converter.
    if (p.converter === 'form-part') { stats.folded = (stats.folded || 0) + 1; continue; }
    try {
      for (const [rel, data] of restoreKept(src, p, produceItem(src, p))) { writeFile(out, rel, data); stats.written++; }
    } catch (e) {
      if (e.pending) { stats.pending[e.pending] = (stats.pending[e.pending] || 0) + 1; warn('drop', 'no-converter', `${e.pending} is not converted yet; not written`); }
      else stats.failed.push(`${p.rel}: ${e.message}`);
    }
    for (const w of takeWarnings()) stats.warnings.push(w);
  }
  return stats;
}

const isUtf8 = (b) => Buffer.from(b.toString('utf8'), 'utf8').equals(b);

/**
 * Keep pass after XML -> EDT (xml-keep.mjs): each item converted back in memory and compared with the
 * dump `dump`. Returns `keeps` [[owner EDT file, { dump path: entry }]] and the dump paths produced.
 */
export function keepItems(src, dump, items) {
  const stats = { written: 0, pending: {}, unknown: [], failed: [], warnings: [], keeps: [], produced: [] };
  for (const p of items) keepItem(src, dump, p, stats);
  return stats;
}

/** One plan item of keepItems (also the single-pass keep, keep-inline.mjs): its entries and produced paths into `stats`. */
export function keepItem(src, dump, p, stats) {
  if (p.kind === 'unknown' || p.converter === 'form-part') return;
  // A binary file is copied as it is both ways: nothing to keep, and a parent .cf may not fit in memory twice.
  if (p.kind === 'binary') { stats.produced.push(p.target); return; }
  warnFile(p.rel);
  try {
    const files = {};
    // The hash of the EDT text only when something is kept: reading and hashing every big text took a tenth of keep.
    let hash = null;
    const s = () => (hash ??= bodyHash(edtBody(src, p.rel)));
    for (const [rel, data] of produceItem(src, p)) {
      stats.produced.push(rel);
      let theirs;
      try { theirs = readFile(dump, rel); } catch { files[rel] = { s: s(), p: null }; continue; }
      if (theirs.equals(data)) continue;
      if (!isUtf8(theirs) || !isUtf8(data)) { warn('loss', 'xml-keep-binary', `${rel}: a binary file differs and is not kept`); continue; }
      files[rel] = { s: s(), p: makePatch(data.toString('utf8'), theirs.toString('utf8')) };
    }
    if (Object.keys(files).length) {
      const owner = keepOwner(src, p.rel);
      if (owner) stats.keeps.push([owner, files]);
      else warn('loss', 'xml-keep-no-owner', `${Object.keys(files).join(', ')}: differs and no EDT file can hold it`);
    }
  } catch (e) {
    if (!e.pending) stats.failed.push(`${p.rel}: ${e.message}`);
  }
  for (const w of takeWarnings()) stats.warnings.push(w);
}

/** Single-thread entry: project root (with src/) -> dump. */
export function edt2xml(projectRoot, out, { only } = {}) {
  const src = path.join(projectRoot, 'src');
  efs.setEdtCache(src);
  try { return convertItems(src, out, planProject(src, only)); } finally { efs.setEdtCache(null); }
}
