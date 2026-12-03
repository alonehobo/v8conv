// AdditionalIndexes: Ext/AdditionalIndexes.xml -> AdditionalIndexes.aindex.
import fs from 'node:fs';
import path from 'node:path';
import { parseXml } from '../v8-xml.mjs';
import { kids, kid } from './shape.mjs';
import { serializeEdt, el } from './xml-write.mjs';

const txt = (n) => (n?.text || '').trim();
const leaf = (name, text) => el(name, [], [], text);

export function aindex({ root, rel }) {
  let t = fs.readFileSync(path.join(root, ...rel.split('/')), 'utf8');
  if (t.charCodeAt(0) === 0xfeff) t = t.slice(1);
  const doc = parseXml(t);
  const indexes = kids(doc, 'AdditionalIndex').map((ix) => {
    const c = [leaf('id', ix.attrs.find((a) => a.local === 'id')?.value || ''), leaf('name', txt(kid(ix, 'Name'))), leaf('table', txt(kid(ix, 'Table')))];
    for (const f of kids(kid(ix, 'IndexedFields') || { children: [] }, 'Field')) c.push(el('indexedFields', [], [leaf('path', txt(f))]));
    for (const f of kids(kid(ix, 'AdditionalFields') || { children: [] }, 'Field')) c.push(el('additionalFields', [], [leaf('path', txt(f))]));
    return el('indexes', [], c);
  });
  return serializeEdt(el('aindex:AdditionalIndexes', [['xmlns:aindex', 'http://g5.1c.ru/v8/dt/md/aindex']], indexes));
}
