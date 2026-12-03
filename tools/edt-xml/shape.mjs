// Shared view of a Configurator XML value: what kind of value an element holds.
// Both the learner and the converter use it, so learned contexts and converted
// values are keyed the same way.

export const kids = (el, local) => el.children.filter((c) => !local || c.local === local);
export const kid = (el, local) => el.children.find((c) => c.local === local);
export const attrOf = (el, local) => el.attrs.find((a) => a.local === local)?.value;
export const lc = (s) => (/^[A-Z]{2,}/.test(s) ? s.replace(/^[A-Z]+(?=[A-Z][a-z]|$)/, (m) => m.toLowerCase()) : s.charAt(0).toLowerCase() + s.slice(1));

/**
 * Kind of an XML property value:
 *   nil, empty, text, local (v8:item list), type (v8:Type list + qualifiers),
 *   list (text items: xr:Item, xr:Field, v8:Value …), records (structured items), record.
 */
export function shapeOf(el) {
  if (attrOf(el, 'nil') === 'true') return 'nil';
  const ch = el.children;
  if (!ch.length) return el.text === '' && !attrOf(el, 'type') ? 'empty' : 'text';
  if (ch.every((c) => c.local === 'item' && kid(c, 'lang') && kid(c, 'content'))) return 'local';
  // A type id alone is a type too (УТП Казахстан: an attribute typed by an id only, EDT keeps an empty type).
  if (ch.some((c) => c.local === 'Type' || c.local === 'TypeSet' || c.local === 'TypeId') && ch.every((c) => /^(Type|TypeSet|TypeId|\w+Qualifiers)$/.test(c.local))) return 'type';
  const first = ch[0].local;
  if (ch.every((c) => c.local === first)) {
    if (ch.every((c) => !c.children.length)) return 'list';
    return 'records';
  }
  return 'record';
}

/** XML property -> EDT feature where the lower-camel rule does not hold, per context. */
export const RENAME = {
  '@ChoiceParameterLinks': { DataPath: 'field', ValueChange: 'changeMode' },
  '@LinkByType': { DataPath: 'field' },
  '@Picture': { Ref: 'picture' },
};

/** Enumeration values spelled differently in EDT, per XML property. */
export const VALUE_MAP = {
  UsePurposes: { PlatformApplication: 'PersonalComputer', MobilePlatformApplication: 'MobileDevice' },
};

/** Nested XML records EDT lifts into the parent: the `from` attribute becomes the feature itself. */
const FLATTEN = new Set(['CharacteristicTypes', 'CharacteristicValues']);

/** Properties of an XML record: attributes (name="…") first, then child elements, nested records lifted. */
export function recordProps(el) {
  const out = el.attrs
    .filter((a) => !a.name.startsWith('xmlns') && a.local !== 'type' && a.local !== 'nil')
    .map((a) => ({ local: a.local, attr: true, value: a.value }));
  for (const c of kids(el)) {
    if (FLATTEN.has(c.local)) {
      out.push({ local: c.local, attr: true, value: attrOf(c, 'from') ?? '' });
      for (const g of kids(c)) out.push({ local: g.local, el: g });
    } else out.push({ local: c.local, el: c });
  }
  return out;
}

export const featureOf = (ctxKey, local) => RENAME[ctxKey]?.[local] || lc(local);

/** Canonical short value used for defaults: identical XML values give identical strings. */
export function valueKey(el) {
  if (attrOf(el, 'nil') === 'true') return '@nil';
  const t = attrOf(el, 'type');
  const head = t ? `{${t}}` : '';
  if (!el.children.length) return head + el.text;
  return head + el.children.map((c) => {
    const a = c.attrs.map((x) => `${x.local}=${x.value}`).join(',');
    return `${c.local}${a ? `[${a}]` : ''}(${valueKey(c)})`;
  }).join('');
}
