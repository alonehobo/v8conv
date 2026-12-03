// Compares a produced tree with a reference tree file by file.
//   same   — identical bytes;
//   text   — equal after dropping BOM and unifying line ends;
//   xml    — equal as XML (namespace prefixes, attribute order, indentation ignored);
//   diff   — different;
//   missing / extra — present on one side only.
import fs from 'node:fs';
import path from 'node:path';
import { listFiles, stripBom } from './io.mjs';
import { parseXml } from '../v8-xml.mjs';

const FIXED = new Set(['Ext', 'Forms', 'Templates', 'Commands', 'Help', 'Picture', 'Form', 'Subsystems',
  'Recalculations', 'Configuration', 'ParentConfigurations', 'Items', 'Template']);
const FIXED_FILE = /^(?:\w*Module|Rights|Template|Form|Predefined|CommandInterface|MainSectionCommandInterface|Help|Content|Picture|Flowchart|Schedule|Configuration|ClientApplicationInterface|HomePageWorkArea|Splash|MainSectionPicture|HeaderPicture|ValuesPicture|RowsPicture)\.\w+$/;

/** Generalizes a relative path into a report group: `Catalogs/*\/Forms/*\/Form.form`. */
export function groupOf(rel) {
  const s = rel.split('/');
  return s.map((x, i) => {
    if (i === 0 || FIXED.has(x)) return x;
    if (i < s.length - 1) return '*';
    if (FIXED_FILE.test(x)) return x;
    if (/^[a-z]{2}\.html$/.test(x)) return '<lang>.html';
    const dot = x.lastIndexOf('.');
    return dot > 0 ? `*${x.slice(dot)}` : '*';
  }).join('/');
}

function canonical(el) {
  const attrs = el.attrs.map((a) => `${a.ns}|${a.local}=${a.value}`).sort().join(' ');
  const kids = el.children.map(canonical).join('');
  const text = el.children.length ? el.text.trim() : el.text.replace(/\r\n/g, '\n');
  return `<${el.ns}|${el.local} ${attrs}>${text}${kids}</>`;
}

const isUtf8 = (b) => Buffer.from(b.toString('utf8'), 'utf8').equals(b);

export function compareBytes(a, b, rel) {
  if (a.equals(b)) return 'same';
  // Binary files are equal only byte for byte: decoded as UTF-8 two different files may read the same.
  if (!isUtf8(a) || !isUtf8(b)) return 'diff';
  const ta = stripBom(a).toString('utf8').replace(/\r\n/g, '\n');
  const tb = stripBom(b).toString('utf8').replace(/\r\n/g, '\n');
  if (ta === tb) return 'text';
  if (/^\s*</.test(ta) && /^\s*</.test(tb) && !/\.(html|bsl|txt)$/i.test(rel)) {
    try { if (canonical(parseXml(ta)) === canonical(parseXml(tb))) return 'xml'; } catch { /* not XML */ }
  }
  return 'diff';
}

/**
 * Write sink of a check without a produced tree: each file meant for `produced` is compared
 * with the same path under `reference` at once. Statuses go to `checked` (rel -> status).
 */
export function checkSink(produced, reference, checked) {
  return (p, data) => {
    const rel = path.relative(produced, p).split(path.sep).join('/');
    let ref;
    try { ref = fs.readFileSync(path.join(reference, rel)); } catch { checked.set(rel, 'extra'); return; }
    checked.set(rel, compareBytes(data, ref, rel));
  };
}

/** Report of checked files (checkSink) against the reference tree; same shape as compareTrees. */
export function compareChecked(checked, reference, { filter, refFiles } = {}) {
  return compareTrees(null, reference, { filter, checked, refFiles });
}

/** @returns {{ groups: Map<string, Record<string, number>>, samples: Map<string, string[]> }} */
export function compareTrees(produced, reference, { filter, checked, refFiles } = {}) {
  const ours = new Set(checked ? [...checked.keys()].filter((r) => !filter || filter.test(r))
    : listFiles(produced).filter((r) => !filter || filter.test(r)));
  const ref = (refFiles ?? listFiles(reference)).filter((r) => !filter || filter.test(r));
  const groups = new Map();
  const samples = new Map();
  const bump = (rel, status) => {
    const g = groupOf(rel);
    if (!groups.has(g)) groups.set(g, { same: 0, text: 0, xml: 0, diff: 0, missing: 0, extra: 0 });
    groups.get(g)[status]++;
    if (status === 'diff' || status === 'missing' || status === 'extra') {
      const key = `${g} ${status}`;
      if (!samples.has(key)) samples.set(key, []);
      if (samples.get(key).length < 3) samples.get(key).push(rel);
    }
  };
  for (const rel of ref) {
    if (!ours.has(rel)) { bump(rel, 'missing'); continue; }
    ours.delete(rel);
    if (checked) { bump(rel, checked.get(rel)); continue; }
    const a = fs.readFileSync(path.join(produced, rel));
    const b = fs.readFileSync(path.join(reference, rel));
    bump(rel, compareBytes(a, b, rel));
  }
  for (const rel of ours) bump(rel, 'extra');
  return { groups, samples };
}

export function formatReport({ groups, samples }, { top = 80 } = {}) {
  const total = { same: 0, text: 0, xml: 0, diff: 0, missing: 0, extra: 0 };
  for (const g of groups.values()) for (const k in total) total[k] += g[k];
  const all = total.same + total.text + total.xml + total.diff + total.missing;
  const pct = (n) => (all ? (100 * n / all).toFixed(1) : '0.0');
  const lines = [
    `reference files ${all}: same ${total.same} (${pct(total.same)}%), text ${total.text}, xml ${total.xml} — equal ${pct(total.same + total.text + total.xml)}%; diff ${total.diff}, missing ${total.missing}, extra ${total.extra}`,
    '',
    'group | same | text | xml | diff | missing | extra',
  ];
  const rows = [...groups].sort((a, b) => (b[1].diff + b[1].missing + b[1].extra) - (a[1].diff + a[1].missing + a[1].extra));
  for (const [g, c] of rows.slice(0, top)) lines.push(`${g} | ${c.same} | ${c.text} | ${c.xml} | ${c.diff} | ${c.missing} | ${c.extra}`);
  lines.push('', 'samples:');
  for (const [k, v] of samples) lines.push(`${k}: ${v.join(', ')}`);
  return lines.join('\n');
}
