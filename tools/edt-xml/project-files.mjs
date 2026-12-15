// Files EDT writes outside src/: DT-INF/PROJECT.PMF, .project, .settings/org.eclipse.core.resources.prefs.
//
// Constant parts (identical in both reference projects, EDT 2026.1 and 2026.2.2):
//   .project            tab indent, CRLF, name = configuration name, two natures, xtext builder
//   .settings prefs     two lines, CRLF
//   PROJECT.PMF         Runtime-Version = compatibility mode of Configuration.xml, at least 8.3.27, then Manifest-Version
// An extension (ConfigurationExtensionPurpose in Configuration.xml) has the extension nature and names its
// base project first in the manifest; the dump does not hold that name, so it comes from --base-project.
// External data processors and reports: the external-objects nature; a base project only when given.
import { parseXml } from '../v8-xml.mjs';
import { readFile } from './io.mjs';
import { kids, kid, attrOf } from './shape.mjs';
import { warn, warnFile } from './warn.mjs';
import { isFormat85 } from './modes.mjs';

const crlf = (lines) => Buffer.from(lines.join('\r\n') + '\r\n', 'utf8');

/** EDT 2026.2 imports an older mode (8.3.21, 8.3.24) as Runtime-Version 8.3.27: the oldest platform it targets. */
const RUNTIME_FLOOR = '8.3.27';
const atLeast = (v, floor) => {
  const a = v.split('.').map(Number);
  const b = floor.split('.').map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0) ? v : floor;
  return v;
};

/**
 * External objects (no Configuration.xml, root descriptors <Name>.xml): an external-objects project named after
 * the first of them; the runtime follows the dump format (2.21 -> 8.5.1, else the floor), as EDT imports them.
 */
function externalInfo(dump, names) {
  const doc = parseXml(readFile(dump, `${names[0]}.xml`).toString('utf8'));
  return { name: names[0], external: true, runtime: isFormat85(attrOf(doc, 'version')) ? '8.5.1' : RUNTIME_FLOOR };
}

/** Configuration name and compatibility mode ("8.3.27") of a dump. */
export function projectInfo(dump, externals = []) {
  if (externals.length) return externalInfo(dump, externals);
  const doc = parseXml(readFile(dump, 'Configuration.xml').toString('utf8'));
  const cls = doc.children[0] && kids(doc).find((c) => kid(c, 'Properties'));
  const props = kid(cls, 'Properties');
  const mode = kid(props, 'ConfigurationExtensionCompatibilityMode')?.text || kid(props, 'CompatibilityMode')?.text || '';
  return {
    name: kid(props, 'Name').text,
    extension: !!kid(props, 'ConfigurationExtensionPurpose'),
    // A dump in the format of 8.5 (2.21) is imported as 8.5.1 whatever its mode (УТ 11.6 extension: 8.3.27).
    // Without a mode of its own (DontUse, or none named) the configuration runs as the platform of the dump.
    runtime: atLeast(/^Version\d/.test(mode) ? mode.replace(/^Version/, '').replace(/_/g, '.') : '0', isFormat85(attrOf(doc, 'version')) ? '8.5.1' : RUNTIME_FLOOR),
  };
}

/** @returns {Array<{path: string, data: Buffer}>} paths relative to the EDT project root */
export function projectFiles({ dump, name, runtime, baseProject, externals } = {}) {
  const info = name && runtime ? { name, runtime } : projectInfo(dump, externals);
  if (info.extension && !baseProject) {
    warnFile('Configuration.xml');
    warn('guess', 'extension-base-project', 'an extension without --base-project: the manifest names no base project');
  }
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const project = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<projectDescription>',
    `\t<name>${esc(info.name)}</name>`,
    '\t<comment></comment>',
    '\t<projects>',
    '\t</projects>',
    '\t<buildSpec>',
    '\t\t<buildCommand>',
    '\t\t\t<name>org.eclipse.xtext.ui.shared.xtextBuilder</name>',
    '\t\t\t<arguments>',
    '\t\t\t</arguments>',
    '\t\t</buildCommand>',
    '\t</buildSpec>',
    '\t<natures>',
    `\t\t<nature>com._1c.g5.v8.dt.core.${info.external ? 'V8ExternalObjectsNature' : info.extension ? 'V8ExtensionNature' : 'V8ConfigurationNature'}</nature>`,
    '\t\t<nature>org.eclipse.xtext.ui.shared.xtextNature</nature>',
    '\t</natures>',
    '</projectDescription>',
  ];
  return [
    { path: '.project', data: crlf(project) },
    { path: '.settings/org.eclipse.core.resources.prefs', data: crlf(['eclipse.preferences.version=1', 'encoding/<project>=UTF-8']) },
    { path: 'DT-INF/PROJECT.PMF', data: crlf([...((info.extension || info.external) && baseProject ? [`Base-Project: ${baseProject}`] : []), `Runtime-Version: ${info.runtime}`, 'Manifest-Version: 1.0']) },
  ];
}

/**
 * Metadata classes EDT does not model (Interfaces of the ordinary application, БП 2.0): EDT keeps the dump
 * files under <project>/unknown/ as they are, an XML file without its BOM. `dumpFiles` are the dump's paths.
 */
const UNKNOWN_TO_EDT = /^Interfaces\//;
export const isUnknownToEdt = (rel) => UNKNOWN_TO_EDT.test(rel);
const stripBom = (b) => (b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf ? b.subarray(3) : b);
export function unknownFiles(dump, dumpFiles) {
  return dumpFiles.filter(isUnknownToEdt).map((rel) => {
    const b = readFile(dump, rel);
    return { path: `unknown/${rel}`, data: rel.endsWith('.xml') ? stripBom(b) : b };
  });
}
/** The other way: <project>/unknown/** back into the dump, an XML file with the BOM of the dump. */
export function unknownBack(project, projectFiles) {
  return projectFiles.filter((r) => r.startsWith('unknown/')).map((r) => {
    const b = readFile(project, r);
    const rel = r.slice('unknown/'.length);
    return { path: rel, data: rel.endsWith('.xml') && b[0] !== 0xef ? Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), b]) : b };
  });
}
