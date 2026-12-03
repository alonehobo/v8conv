// Configurator XML dump -> EDT project.
import fs from 'node:fs';
import path from 'node:path';
import { listFiles, readFile, writeFile, toEdtText } from './io.mjs';
import { planFromXml, externalObjects, externalRel, dumpRel } from './layout.mjs';
import { converters } from './converters.mjs';
import { projectFiles } from './project-files.mjs';
import { warn, warnFile, takeWarnings } from './warn.mjs';

/** Reads TemplateType from a template descriptor without a full XML parse. */
export function templateTypeReader(root) {
  const cache = new Map();
  return (rel) => {
    if (!cache.has(rel)) {
      let type;
      try {
        const m = /<TemplateType>([^<]+)<\/TemplateType>/.exec(readFile(root, rel).toString('utf8'));
        type = m?.[1];
      } catch { /* descriptor missing */ }
      cache.set(rel, type);
    }
    return cache.get(rel);
  };
}

/** Builds the plan for the whole dump. */
export function planDump(root, files = listFiles(root)) {
  const read = templateTypeReader(root);
  // External objects: planned under their EDT folder (layout.mjs externalRel), descriptors read at their dump path.
  const ext = externalObjects(files, (rel) => headOf(root, rel));
  const templateType = ext.size ? (rel) => read(dumpRel(rel)) : read;
  return files.map((rel) => ({ rel, ...planFromXml(externalRel(rel, ext), templateType) }));
}

/** The first kilobyte of a dump file as text. */
function headOf(root, rel) {
  const fd = fs.openSync(path.join(root, ...rel.split('/')), 'r');
  try {
    const buf = Buffer.alloc(1024);
    return buf.subarray(0, fs.readSync(fd, buf, 0, 1024, 0)).toString('utf8');
  } finally { fs.closeSync(fd); }
}

/** External objects of a dump (name -> EDT folder); empty for a configuration. */
export const dumpExternals = (root, files = listFiles(root)) => externalObjects(files, (rel) => headOf(root, rel));

/** Plan of a whole conversion: items to convert and the parts folded into each .mdo. */
export function planConversion(dumpRoot, only, files) {
  const plan = planDump(dumpRoot, files).filter((p) => !only || only.test(p.rel));
  // Descriptors sort before their Ext/ folders, so parts folded into a .mdo are collected first.
  const merges = {};
  let merged = 0;
  for (const p of plan) {
    if (p.kind !== 'merge') continue;
    (merges[p.owner] ||= []).push(p.rel);
    merged++;
  }
  return { items: plan.filter((p) => p.kind !== 'skip' && p.kind !== 'merge'), merges, merged };
}

/** Converts plan items into `src`; returns counters. */
export function convertItems(dumpRoot, src, items, merges) {
  const stats = { written: 0, pending: {}, unknown: [], failed: [], warnings: [] };
  for (const p of items) {
    warnFile(p.rel);
    if (p.kind === 'unknown') { stats.unknown.push(p.rel); warn('drop', 'unknown-file', 'no converter knows this file; not written'); stats.warnings.push(...takeWarnings()); continue; }
    try {
      if (p.kind === 'text') { writeFile(src, p.target, toEdtText(readFile(dumpRoot, p.rel))); stats.written++; continue; }
      if (p.kind === 'binary') { writeFile(src, p.target, readFile(dumpRoot, p.rel)); stats.written++; continue; }
      const name = p.kind === 'object' ? 'object' : p.converter;
      const convert = converters.xml2edt[name];
      if (!convert) { stats.pending[name] = (stats.pending[name] || 0) + 1; warn('drop', 'no-converter', `${name} is not converted yet; not written`); continue; }
      const parts = p.kind === 'object' ? merges[p.target] || [] : undefined;
      const data = convert({ root: dumpRoot, rel: p.rel, parts });
      writeFile(src, p.target, data);
      stats.written++;
      // Parts a converter splits into files of their own, relative to the target folder.
      for (const e of data.extra || []) { writeFile(src, `${path.posix.dirname(p.target)}/${e.path}`, e.data); stats.written++; }
    } catch (e) {
      stats.failed.push(`${p.rel}: ${e.message}`);
    }
    stats.warnings.push(...takeWarnings());
  }
  return stats;
}

/**
 * Converts the dump into `<out>/src` in one thread. Returns per-kind counters and the list
 * of files the converter does not handle yet.
 */
export function xml2edt(dumpRoot, projectRoot, { only } = {}) {
  const src = path.join(projectRoot, 'src');
  const { items, merges, merged } = planConversion(dumpRoot, only);
  const stats = { ...convertItems(dumpRoot, src, items, merges), merged };
  // Project files outside src (.project, DT-INF/PROJECT.PMF, .settings) — for a whole dump only.
  if (!only) for (const f of projectFiles({ dump: dumpRoot })) { writeFile(projectRoot, f.path, f.data); stats.written++; }
  return stats;
}

export function ensureEmptyDir(dir) {
  if (fs.existsSync(dir) && fs.readdirSync(dir).length) throw new Error(`target is not empty: ${dir}`);
  fs.mkdirSync(dir, { recursive: true });
}
