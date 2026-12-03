// Converters for the small template kinds: htmldoc, scheme (GraphicalSchema), addin, geos.
// Each converter has the signature ({ root, rel }) => Buffer.
import fs from 'node:fs';
import path from 'node:path';
import { parseXml } from '../v8-xml.mjs';
import { kids } from './shape.mjs';
import { serializeEdt, el } from './xml-write.mjs';

function readText(root, rel) {
  let t = fs.readFileSync(path.join(root, ...rel.split('/')), 'utf8');
  if (t.charCodeAt(0) === 0xfeff) t = t.slice(1);
  return t;
}

/** HTMLDocument: Ext/Template.xml (<Help><Page>lang</Page>...) -> htmldoc:HtmlDocument. */
export function templateHtmldoc({ root, rel }) {
  const doc = parseXml(readText(root, rel));
  const pages = kids(doc, 'Page').map((p) => (p.text || '').trim());
  const out = el('htmldoc:HtmlDocument', [['xmlns:htmldoc', 'http://g5.1c.ru/v8/dt/html-document']],
    pages.map((lang) => el('pages', [['lang', lang]])));
  return serializeEdt(out);
}

/**
 * Configurator keeps these schemas in the same dialect EDT stores them in: the
 * body is copied verbatim, only the BOM and the root `version` attribute go away.
 */
function copyDialect(root, rel) {
  let t = readText(root, rel);
  t = t.replace(/^(<[?]xml[^>]*[?]>\s*<\w[^>]*?)\s+version="[^"]*"/, '$1');
  return Buffer.from(t.replace(/\r?\n/g, '\r\n'), 'utf8');
}

/** GraphicalSchema: Ext/Template.xml -> Template.scheme. */
export function templateScheme({ root, rel }) { return copyDialect(root, rel); }

/** Business process Flowchart: Ext/Flowchart.xml -> Flowchart.scheme (same dialect). */
export function flowchart({ root, rel }) { return copyDialect(root, rel); }

/** AddIn template: carried as is until a corpus pair shows otherwise. */
export function templateAddin({ root, rel }) { return copyDialect(root, rel); }

/** GeographicalSchema template: carried as is until a corpus pair shows otherwise. */
export function templateGeos({ root, rel }) { return copyDialect(root, rel); }
