// Minimal read-only XML DOM for the repository's browser modules in Node: the
// one source is web/pure-xml-dom.js (web/v8-pack-cli.js ships it in BSLEdit).
import { createRequire } from 'node:module';
const dom = createRequire(import.meta.url)('../web/pure-xml-dom.js');
export const parseXmlDom = dom.parseXmlDom;
export const DOMParser = dom.DOMParser;
