// Minimal XML tree and the two serializers: EDT (2-space indent, CRLF, no BOM)
// and Configurator (tab indent, BOM).

/** @typedef {{ name: string, attrs?: Array<[string, string]>, children?: N[], text?: string }} N */

/** text undefined -> self-closing element; '' -> <x></x> (an empty string value). */
export const el = (name, attrs, children, text) => ({ name, attrs: attrs || [], children: children || [], text });

const escText = (s) => !/[&<"\r\n]/.test(s) ? s : s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
  // XML line-end normalization: a lone CR is a line end too (EDT writes it as CRLF).
  .replace(/\r\n|\r|\n/g, '\r\n');
const escAttr = (s) => !/[&<"\n\r\t]/.test(s) ? s : s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
  .replace(/\n/g, '&#xA;').replace(/\r/g, '&#xD;').replace(/\t/g, '&#x9;');

function write(node, indent, unit, eol, out) {
  const attrs = node.attrs.map(([k, v]) => ` ${k}="${escAttr(v)}"`).join('');
  if (!node.children.length) {
    out.push(node.text === undefined ? `${indent}<${node.name}${attrs}/>` : `${indent}<${node.name}${attrs}>${escText(node.text)}</${node.name}>`);
    return;
  }
  out.push(`${indent}<${node.name}${attrs}>`);
  for (const c of node.children) write(c, indent + unit, unit, eol, out);
  out.push(`${indent}</${node.name}>`);
}

/** EDT resource: `<?xml …?>`, two-space indent, CRLF, trailing line end. */
export function serializeEdt(root) {
  const out = ['<?xml version="1.0" encoding="UTF-8"?>'];
  write(root, '', '  ', '\r\n', out);
  return Buffer.from(out.join('\r\n') + '\r\n', 'utf8');
}

/** Configurator file: BOM, tab indent, CRLF, no trailing line end. */
export function serializeXml(root) {
  const out = ['<?xml version="1.0" encoding="UTF-8"?>'];
  write(root, '', '\t', '\r\n', out);
  return Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(out.join('\r\n'), 'utf8')]);
}
