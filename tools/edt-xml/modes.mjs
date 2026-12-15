// Modes of learned per-mode constants: `<XML format>/<compatibility mode>`, e.g. "2.21/8.3.27".
// EDT's defaults follow the XML format the dump was written in (УТ 11.6: compatibility 8.3.27
// written by 8.5 in format 2.21 gets the 8.5 defaults), a few follow the compatibility mode
// (RepostOnWrite below 8.3.27). A key without a format (older reports) takes the format of its
// mode's platform, so a project nearest in format comes first, then nearest in mode.
// EDT-side reads go through edt-fs.mjs: the single-pass keep answers them from memory.
import fs from './edt-fs.mjs';
import path from 'node:path';

/** "8.3.27" -> 8003027 */
export const compatNum = (v) => { const [a, b, c] = String(v).split('.').map(Number); return a * 1e6 + b * 1e3 + (c || 0); };
/** The format a platform of that mode writes: also the format the reverse converter writes. */
export const formatFor = (compat) => (compat >= 8005000 ? '2.21' : '2.20');
const formatNum = (f) => { const [a, b] = String(f).split('.').map(Number); return a * 100 + b; };
/** The format is of platform 8.5 (2.21 and later). Compared as numbers: as text "2.9" comes after "2.21". */
export const isFormat85 = (f) => formatNum(f ?? '2.20') >= 221;
/** The dump's format is one the converter knows: 2.22 (8.5.4) is the last. */
export const isKnownFormat = (f) => /^2\.\d+$/.test(f) && formatNum(f) <= 222;

/** A mode as one number: the format outweighs any distance of compatibility modes. */
export function modeKeyNum(key) {
  const i = key.indexOf('/');
  const compat = compatNum(i < 0 ? key : key.slice(i + 1));
  return formatNum(i < 0 ? formatFor(compat) : key.slice(0, i)) * 1e8 + compat;
}
export const projectModeNum = (format, compat) => formatNum(format ?? formatFor(compat)) * 1e8 + compat;

/** The verdict of the learned mode nearest to the project's (a tie goes to the lower); null when none. */
export function pickMode(modes, project) {
  let best;
  for (const [m, v] of Object.entries(modes)) {
    if (m === '?') continue;
    const n = modeKeyNum(m);
    const d = Math.abs(n - project);
    if (!best || d < best.d || (d === best.d && n < best.n)) best = { d, n, v };
  }
  return best ? best.v : null;
}

/**
 * XML format an EDT project goes back to: that of its platform, DT-INF/PROJECT.PMF Runtime-Version
 * (УТ 11.6: compatibility 8.3.27, Runtime-Version 8.5.1, dump in 2.21); the compatibility mode when absent.
 */
const projectFormats = new Map();
export function formatOfProject(src, compat) {
  const key = src + '|' + compat;
  if (!projectFormats.has(key)) projectFormats.set(key, readProjectFormat(src, compat));
  return projectFormats.get(key);
}
function readProjectFormat(src, compat) {
  try {
    const m = /^Runtime-Version:\s*(\d+\.\d+\.\d+)/m.exec(fs.readFileSync(path.join(src, '..', 'DT-INF', 'PROJECT.PMF'), 'utf8'));
    if (m) return formatFor(compatNum(m[1]));
  } catch { /* a single folder without the project files */ }
  return formatFor(compat);
}

/**
 * Dump of external data processors or reports (no Configuration.xml): the XML format of its root descriptors
 * and the compatibility EDT gives the project (its runtime, project-files.mjs); null for any other folder.
 */
export function externalDumpMode(root) {
  let names;
  try { names = fs.readdirSync(root).filter((f) => f.endsWith('.xml')); } catch { return null; }
  if (names.includes('Configuration.xml')) return null;
  for (const f of names) {
    const text = fs.readFileSync(path.join(root, f), 'utf8').slice(0, 2048);
    if (!/<MetaDataObject\b[^>]*>\s*<External(?:DataProcessor|Report)\b/.test(text)) continue;
    const format = formatOfXml(text);
    return { format, compat: isFormat85(format) ? 8005001 : 8003027 };
  }
  return null;
}

/** XML format of a Configurator file (the version of its root element), undefined when absent. */
export const formatOfXml = (text) => /^﻿?\s*(?:<\?xml[^>]*\?>\s*)?<[^>]*?\sversion="(\d+\.\d+)"/.exec(text)?.[1];

/**
 * Designer's spelling of the type "any infobase reference", which EDT keeps as AnyRef: AnyIBRef from compatibility
 * mode 8.3.24, AnyRef below (59 extensions: 27 of 27 with the type; БП 2.0 at 8.2.16). An extension takes the
 * configuration's mode it keeps, else its own (an extension of another configuration: own 8.3.12, configuration's 8.3.27,
 * AnyIBRef). Read once per project, set for the object being converted.
 */
const anyRefBySrc = new Map();
let anyRef = 'cfg:AnyIBRef';
export function useAnyRefOf(src) {
  if (!anyRefBySrc.has(src)) {
    let t = '';
    try { t = fs.readFileSync(path.join(src, 'Configuration', 'Configuration.mdo'), 'utf8'); } catch { /* an external object */ }
    const m = /<compatibilityMode>(\d+\.\d+\.\d+)</.exec(t) || /<configurationExtensionCompatibilityMode>(\d+\.\d+\.\d+)</.exec(t);
    anyRefBySrc.set(src, m && compatNum(m[1]) < 8003024 ? 'cfg:AnyRef' : 'cfg:AnyIBRef');
  }
  anyRef = anyRefBySrc.get(src);
}
/** The text of a v8:TypeSet the learned table spells cfg:AnyIBRef, in the current project's spelling. */
export const anyRefText = (text) => (text === 'cfg:AnyIBRef' ? anyRef : text);
