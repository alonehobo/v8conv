// Inverse of form-files.mjs: the files EDT splits off a form (.dcssca, .dcss, .mxlx) go back
// into Form.xml as ready lines. The forward direction re-roots a subtree (namespace prefix
// dropped, indentation reduced by the element depth, generated prefixes d<n>p<k> shifted);
// here every step is undone.

/** Inner lines of a split-off file: between the root open and close tags. */
function innerLines(text) {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/);
  lines.shift(); // XML declaration
  const open = lines.shift();
  if (/\/>\s*$/.test(open ?? '')) return [];
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  lines.pop(); // closing root tag
  return lines;
}

/** Puts the dropped namespace prefix back on unprefixed tags and xsi:type values. */
function prefixBack(l, pfx) {
  return l.replace(/<(\/?)(?![\w.-]*:)([A-Za-z_][\w.-]*)/g, (m, s, n) => `<${s}${pfx}:${n}`)
    .replace(/xsi:type="(?![\w.-]*:)/g, `xsi:type="${pfx}:`);
}

const PFX = { dcssca: 'dcsset', dcss: 'dcsset', mxl: 'mxl' };

const FONT_ORDER = ['faceName', 'height', 'bold', 'italic', 'underline', 'strikeout', 'kind', 'scale'];
function configuratorMxl(l) {
  const out = l.replace(' xmlns:v8="http://v8.1c.ru/8.1/data/core">', '>');
  return out.replace(/^(\t*<mxl:font )([^>]*?)(\/?>)$/, (m, a, attrs, z) => {
    const rank = (n) => (FONT_ORDER.indexOf(n) + 1) || 99;
    return a + [...attrs.matchAll(/(\w+)="[^"]*"/g)].sort((x, y) => rank(x[1]) - rank(y[1])).map((x) => x[0]).join(' ') + z;
  });
}

/**
 * Raw element for a split-off file `text`: `name` is the element it replaces, `depth` its
 * own indent depth in Form.xml (children sit one tab deeper, as the forward `rebase` assumed).
 */
export function rawFile(kind, name, text, depth) {
  const pfx = PFX[kind];
  const lines = innerLines(text).map((l) => prefixBack(l, pfx)
    .replace(/\bd(\d+)p(\d+)(?=[:=])/g, (m, n, k) => `d${+n + depth}p${k}`));
  // A form spreadsheet: EDT's sorted font attributes and repeated core namespace back to the Configurator form.
  if (kind === 'mxl') for (let i = 0; i < lines.length; i++) lines[i] = configuratorMxl(lines[i]);
  const node = { name, attrs: [], children: [], raw: lines };
  if (kind === 'mxl') node.attrs = [['xmlns:mxl', 'http://v8.1c.ru/8.2/data/spreadsheet'], ['xsi:type', 'mxl:SpreadsheetDocument']];
  return node;
}
