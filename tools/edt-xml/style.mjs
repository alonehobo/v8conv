// Style: Styles/<Name>/Ext/Style.xml -> Style.style.
import fs from 'node:fs';
import path from 'node:path';
import { parseXml } from '../v8-xml.mjs';
import { kids, attrOf } from './shape.mjs';
import { serializeEdt, el } from './xml-write.mjs';
import { colorDef, fontDef, borderDef, colorRef } from './ui-values.mjs';

const rename = (node, name) => ({ ...node, name });

function item(it) {
  const name = attrOf(it, 'name') || '';
  const c = [el('name', [], [], name)];
  const v = it.children[0];
  let type;
  if (v?.local === 'Color') {
    type = 'style:ColorStyleItem';
    c.push(rename(colorDef(v.text), 'color'));
  } else if (v?.local === 'Font') {
    type = 'style:FontStyleItem';
    c.push(rename(fontDef(v), 'font'));
  } else if (v?.local === 'Border') {
    type = 'style:BorderStyleItem';
    const ref = attrOf(v, 'ref');
    c.push(ref
      ? el('border', [['xsi:type', 'core:BorderRef']], [el('border', [], [], colorRef(ref))])
      : rename(borderDef(v), 'border'));
  } else {
    throw new Error(`style item ${name}: unknown value ${v?.local}`);
  }
  return el('items', [['xsi:type', type]], c);
}

export function style({ root, rel }) {
  let t = fs.readFileSync(path.join(root, ...rel.split('/')), 'utf8');
  if (t.charCodeAt(0) === 0xfeff) t = t.slice(1);
  const doc = parseXml(t);
  return serializeEdt(el('style:Style', [
    ['xmlns:xsi', 'http://www.w3.org/2001/XMLSchema-instance'],
    ['xmlns:core', 'http://g5.1c.ru/v8/dt/mcore'],
    ['xmlns:style', 'http://g5.1c.ru/v8/dt/style'],
  ], kids(doc, 'Item').map(item)));
}
