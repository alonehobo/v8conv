// Role rights: Ext/Rights.xml <-> Rights.rights. The body is the same XML;
// only the root declaration, BOM and the trailing line end differ.
import { readFile, stripBom } from './io.mjs';
import { formatOfProject } from './modes.mjs';

const XML_ROOT = '<Rights xmlns="http://v8.1c.ru/8.2/roles" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:type="Rights" version="2.20">';
const EDT_ROOT = '<Rights xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns="http://v8.1c.ru/8.2/roles" xsi:type="Rights">';

export function rightsToEdt({ root, rel }) {
  let text = stripBom(readFile(root, rel)).toString('utf8').replace(/\r?\n/g, '\r\n');
  text = text.replace(/<Rights [^>]*>/, EDT_ROOT);
  if (!text.endsWith('\r\n')) text += '\r\n';
  return Buffer.from(text, 'utf8');
}

export function rightsToXml({ root, rel }) {
  let text = readFile(root, rel).toString('utf8').replace(/\r\n$/, '');
  // EDT keeps every line end as CRLF; the Configurator writes LF inside the text of a restriction condition
  // (10 of 10 dumps: 99.6–100 % of such line ends; the rest comes back from the keep comment, xml-keep.mjs).
  text = text.replace(/<condition>[^<]*<\/condition>/g, (c) => c.replace(/\r\n/g, '\n'));
  // In the XML format of the project's platform (2.21 for 8.5).
  text = text.replace(/<Rights [^>]*>/, XML_ROOT.replace('2.20', formatOfProject(root, 8003027)));
  return Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(text, 'utf8')]);
}
