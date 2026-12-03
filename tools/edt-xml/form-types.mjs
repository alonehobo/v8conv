// Value-type keys used to pick an extInfo kind: the root of the first type name.
import { kids, kid, attrOf } from './shape.mjs';

/** `cfg:CatalogObject.X` -> `CatalogObject`, `v8:ValueTable` -> `ValueTable`. */
export function typeRoot(typeEl) {
  const types = typeEl ? kids(typeEl).filter((c) => c.local === 'Type' || c.local === 'TypeSet') : [];
  // A composite type gets no type-specific extInfo.
  if (types.length > 1) return 'Composite';
  const t = types[0];
  return t ? t.text.replace(/^\w+:/, '').replace(/\..*$/, '') : '-';
}

/** Form attribute name -> type root (columns too, as `Attr.Column`). */
export function attributeTypes(form) {
  const out = new Map();
  const attrs = kid(form, 'Attributes');
  for (const a of attrs ? kids(attrs) : []) {
    out.set(attrOf(a, 'name'), typeRoot(kid(a, 'Type')));
    const cols = kid(a, 'Columns');
    for (const c of cols ? kids(cols) : []) out.set(`${attrOf(a, 'name')}.${attrOf(c, 'name')}`, typeRoot(kid(c, 'Type')));
  }
  return out;
}

/**
 * Data paths of the base configuration's form by element name, for a borrowed form (form.mjs, --base-dump):
 * an element the extension keeps unchanged is dumped without its data path, EDT takes it from the base form.
 */
let baseDataPaths = null;
export function setBaseDataPaths(map) { baseDataPaths = map; }

/** Type key of an element: its own <Type> (attributes) or the type of its DataPath root (tables, fields). */
export function typeKeyOf(x, attrTypes) {
  const own = kid(x, 'Type');
  if (own && kids(own).length) return typeRoot(own);
  const dp = kid(x, 'DataPath')?.text ?? baseDataPaths?.get(attrOf(x, 'name'));
  if (!dp) return '-';
  if (attrTypes.has(dp)) return attrTypes.get(dp);
  // A path into a property of the attribute (List.Filter, Object.Goods) is not the attribute itself.
  const root = attrTypes.get(dp.split('.')[0]);
  return root ? `${root}.*` : '-';
}
