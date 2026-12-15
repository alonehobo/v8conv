/* Minimal read-only XML DOM: the repository's browser modules (spreadsheet
 * templates of web/v8-build.js, the form model) run in Node with it. Only the
 * DOM surface they use, no third-party dependency. Shared by tools/ (through
 * tools/pure-xml-dom.mjs) and web/v8-pack-cli.js, which ships inside BSLEdit.
 * Linear in the size of the text: names and attributes are matched in place
 * (sticky expressions, no copy of the rest), and an element's textContent is
 * computed on first read, since most elements are never asked for it. */
'use strict';
const NAME = /[A-Za-z_][\w:.-]*/y;
const ATTRIBUTE = /([A-Za-z_][\w:.-]*)\s*=\s*("([^"]*)"|'([^']*)')/y;
const SPACE = /\s*/y;
const decode = (value) => {
  value = String(value);
  if (value.indexOf('&') < 0) return value;
  return value
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'").replace(/&amp;/g, '&');
};
/* An element; its methods live on the prototype, so a big template costs one small object per element. */
class XmlElement {
  constructor(tagName, attributes) {
    this.tagName = tagName;
    this.localName = tagName.slice(tagName.lastIndexOf(':') + 1);
    this.children = [];
    this.childNodes = this.children;
    this.attributes = attributes;
    this.ownText = '';
    this.text = null;
  }
  /* the element's own text followed by its children's, entities decoded, white space collapsed */
  get textContent() {
    if (this.text === null) {
      let all = this.ownText;
      for (const child of this.children) all += child.textContent;
      this.text = decode(all).replace(/\s+/g, ' ').trim();
    }
    return this.text;
  }
  set textContent(value) { this.text = value; }
  getAttribute(name) { return Object.hasOwn(this.attributes, name) ? this.attributes[name] : null; }
  querySelector() { return null; }
}
function parseXmlDom(xml) {
  xml = String(xml).replace(/^\uFEFF/, '').replace(/<\?xml[\s\S]*?\?>/, '').replace(/<!--[\s\S]*?-->/g, '');
  let pos = 0;
  const skipWhitespace = () => { SPACE.lastIndex = pos; SPACE.exec(xml); pos = SPACE.lastIndex; };
  function parseName() {
    NAME.lastIndex = pos;
    const match = NAME.exec(xml);
    if (!match) return '';
    pos += match[0].length;
    return match[0];
  }
  function parseAttributes() {
    const attributes = {};
    for (;;) {
      skipWhitespace();
      ATTRIBUTE.lastIndex = pos;
      const match = ATTRIBUTE.exec(xml);
      if (!match) break;
      attributes[match[1]] = decode(match[3] != null ? match[3] : match[4]);
      pos += match[0].length;
    }
    return attributes;
  }
  function parseNode() {
    skipWhitespace();
    if (xml[pos] !== '<' || xml[pos + 1] === '/') return null;
    pos += 1;
    const tagName = parseName();
    const value = new XmlElement(tagName, parseAttributes());
    skipWhitespace();
    if (xml.startsWith('/>', pos)) { pos += 2; return value; }
    if (xml[pos] !== '>') throw new Error(`Malformed XML near offset ${pos}`);
    pos += 1;
    for (;;) {
      if (xml.startsWith('</', pos)) {
        pos += 2;
        const closed = parseName();
        skipWhitespace();
        if (closed !== tagName || xml[pos] !== '>') throw new Error(`Malformed XML near offset ${pos}: <${tagName}> is closed by </${closed}>`);
        pos += 1;
        break;
      }
      if (xml[pos] === '<') {
        const child = parseNode();
        if (child) value.children.push(child);
      } else {
        const end = xml.indexOf('<', pos);
        value.ownText += xml.slice(pos, end < 0 ? xml.length : end);
        pos = end < 0 ? xml.length : end;
      }
      if (pos >= xml.length) throw new Error(`Malformed XML: <${tagName}> is not closed`);
    }
    return value;
  }
  skipWhitespace();
  const documentElement = parseNode();
  return {
    documentElement,
    children: documentElement ? [documentElement] : [],
    querySelector() { return null; },
    getElementsByTagName() { return []; },
  };
}

function DOMParser() {
  this.parseFromString = (xml) => parseXmlDom(xml);
}
module.exports = { parseXmlDom: parseXmlDom, DOMParser: DOMParser };
