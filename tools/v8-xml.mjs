/* ---------- XML with line numbers and namespaces ---------- */

const ENT = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
function decode(s, fail) {
  if (!s.includes('&')) return s;
  return s.replace(/&(?:(#x[0-9a-fA-F]+|#\d+|lt|gt|amp|quot|apos);)?/g, (_, entity) => {
    if (!entity) fail('invalid entity reference');
    if (entity[0] !== '#') return ENT[entity];
    const code = entity[1] === 'x' ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
    if (code === 9 || code === 10 || code === 13 || code >= 0x20 && code <= 0xd7ff ||
        code >= 0xe000 && code <= 0xfffd || code >= 0x10000 && code <= 0x10ffff) return String.fromCodePoint(code);
    fail('invalid character reference');
  });
}

/** Element: { name, prefix, local, ns, attrs: [{name, local, ns, value}], children, text, line, start, end, parent, nsmap }
 * (start, end: offsets of the element's markup in src, end past its closing tag). */
export function parseXml(src) {
  src = String(src).replace(/^\uFEFF/, '');
  let pos = 0, line = 1;
  const root = { children: [], nsmap: { xml: 'http://www.w3.org/XML/1998/namespace' } };
  const stack = [root];
  const openTag = /<([^\s<>/=!?]+)((?:\s+[^\s<>=]+\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>/y;
  const closeTag = /<\/([^\s<>/]+)\s*>/y;
  const adv = (to) => { for (let i = pos; i < to; i++) if (src.charCodeAt(i) === 10) line++; pos = to; };
  const fail = (message) => { throw Object.assign(new Error(`XML: ${message} at line ${line}`), { line }); };
  const endOf = (marker, start, what) => {
    const end = src.indexOf(marker, start);
    if (end < 0) fail(`unterminated ${what}`);
    return end;
  };
  const resolve = (el, qn, isAttr) => {
    const i = qn.indexOf(':');
    const prefix = i < 0 ? '' : qn.slice(0, i), local = i < 0 ? qn : qn.slice(i + 1);
    if (isAttr && !prefix) return { prefix, local, ns: '' };
    const ns = el.nsmap[prefix];
    return { prefix, local, ns: ns ?? (prefix ? `?${prefix}` : '') };
  };
  while (pos < src.length) {
    const lt = src.indexOf('<', pos);
    const parent = stack[stack.length - 1];
    if (lt !== pos) {
      const end = lt < 0 ? src.length : lt, text = src.slice(pos, end);
      if (parent === root) {
        if (/[^\t\r\n ]/.test(text)) fail('text outside the document element');
      } else parent.text += decode(text, fail);
      adv(end);
      if (lt < 0) break;
    }
    if (src.startsWith('<!--', pos)) { adv(endOf('-->', pos + 4, 'comment') + 3); continue; }
    if (src.startsWith('<![CDATA[', pos)) {
      if (parent === root) fail('CDATA outside the document element');
      const end = endOf(']]>', pos + 9, 'CDATA section');
      parent.text += src.slice(pos + 9, end);
      adv(end + 3);
      continue;
    }
    if (src.startsWith('<?', pos)) { adv(endOf('?>', pos + 2, 'processing instruction') + 2); continue; }
    if (src.startsWith('<!', pos)) fail('unsupported markup declaration');
    if (src.startsWith('</', pos)) {
      closeTag.lastIndex = pos;
      const close = closeTag.exec(src);
      if (!close) fail('bad closing tag');
      if (parent.name !== close[1]) fail(parent === root ? `unexpected closing tag </${close[1]}>` : `expected </${parent.name}>, got </${close[1]}>`);
      stack.pop().end = closeTag.lastIndex;
      adv(closeTag.lastIndex);
      continue;
    }
    openTag.lastIndex = pos;
    const m = openTag.exec(src);
    if (!m) fail('bad tag');
    if (parent === root && root.children.length) fail('multiple document elements');
    const el = { name: m[1], attrs: [], children: [], text: '', line, start: pos, parent, nsmap: parent.nsmap };
    const raw = [], seenAttributes = new Set();
    for (const a of m[2].matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
      if (seenAttributes.has(a[1])) fail(`duplicate attribute ${a[1]}`);
      seenAttributes.add(a[1]);
      const v = decode(a[2] ?? a[3], fail);
      if (a[1] === 'xmlns') { el.nsmap = el.nsmap === parent.nsmap ? { ...parent.nsmap } : el.nsmap; el.nsmap[''] = v; }
      else if (a[1].startsWith('xmlns:')) { el.nsmap = el.nsmap === parent.nsmap ? { ...parent.nsmap } : el.nsmap; el.nsmap[a[1].slice(6)] = v; }
      else raw.push([a[1], v]);
    }
    Object.assign(el, resolve(el, el.name, false));
    for (const [n, v] of raw) el.attrs.push({ name: n, value: v, ...resolve(el, n, true) });
    parent.children.push(el);
    adv(openTag.lastIndex);
    if (!m[3]) stack.push(el);
    else { el.selfClosed = true; el.end = openTag.lastIndex; } // <x/>, as opposed to <x></x>
  }
  if (stack.length > 1) fail(`unclosed tag <${stack.at(-1).name}>`);
  if (!root.children.length) fail('missing document element');
  return root.children[0];
}

export const attr = (el, local, ns = '') => el.attrs.find((a) => a.local === local && a.ns === ns)?.value;
/** QName in an attribute or text value → { ns, local } in the element's scope */
export function qname(el, v) {
  if (v[0] === '{') { const e = v.indexOf('}'); return { ns: v.slice(1, e), local: v.slice(e + 1) }; } // memberTypes are written {ns}local
  const i = v.indexOf(':');
  return i < 0 ? { ns: el.nsmap[''] ?? '', local: v } : { ns: el.nsmap[v.slice(0, i)] ?? `?${v.slice(0, i)}`, local: v.slice(i + 1) };
}
