// Configurator XML serializer: BOM, tab indent, CRLF between lines, no trailing line end.
// Text escapes & < > only and keeps embedded line feeds as they are.

const escText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r\n/g, '\n');
const escAttr = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;').replace(/>/g, '&gt;')
  .replace(/\r/g, '&#xD;').replace(/\n/g, '&#xA;').replace(/\t/g, '&#x9;');

function write(node, indent, out) {
  const attrs = node.attrs.map(([k, v]) => ` ${k}="${escAttr(v)}"`).join('');
  if (!node.children.length) {
    out.push(node.text === undefined ? `${indent}<${node.name}${attrs}/>` : `${indent}<${node.name}${attrs}>${escText(node.text)}</${node.name}>`);
    return;
  }
  out.push(`${indent}<${node.name}${attrs}>`);
  for (const c of node.children) write(c, `${indent}\t`, out);
  out.push(`${indent}</${node.name}>`);
}

/** The 8.5 platform (format 2.21) declares the palette namespace at every metadata root, after lf. */
const PAL = ['xmlns:pal', 'http://v8.1c.ru/8.1/data/ui/colors/palette'];
function withPalette(root) {
  const a = root.attrs;
  if (root.name !== 'MetaDataObject' || !a.some(([k, v]) => k === 'version' && v === '2.21') || a.some(([k]) => k === PAL[0])) return;
  const i = a.findIndex(([k]) => k === 'xmlns:lf');
  a.splice(i < 0 ? a.length - 1 : i + 1, 0, PAL);
}
export function serializeCfg(root) {
  withPalette(root);
  const out = ['<?xml version="1.0" encoding="UTF-8"?>'];
  write(root, '', out);
  return Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(out.join('\r\n'), 'utf8')]);
}
