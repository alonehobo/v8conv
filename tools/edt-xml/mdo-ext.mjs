// Borrowed objects of a configuration extension (ObjectBelonging=Adopted): EDT keeps the state of every property
// the dump writes in an <extension xsi:type="mdclassExtension:<Kind>Extension"> block — Checked (its value is
// checked against the base configuration) or Extended (the extension adds to it). A property listed in
// InternalInfo/PropertyState (a module, a form, rights) is Extended there. A type is not a feature of a borrowed
// object: <typeExtension> lists its types, each Checked, or Extended for xr:ExtendedProperty/ExtendValue.
// The states and the order of the block are learned from the extension corpus (learn.mjs, schema ext).
// EDT-side reads go through edt-fs.mjs: the single-pass keep answers them from memory.
import fs from './edt-fs.mjs';
import path from 'node:path';
import { kids, kid, attrOf, shapeOf, featureOf } from './shape.mjs';

export const EXT_NS = 'http://g5.1c.ru/v8/dt/metadata/mdclass/extension';
/** Properties with no state in the block. */
export const EXT_SKIP = new Set(['Name', 'ObjectBelonging', 'Comment']);
/** Type properties: kept as <…Extension> lists of typed states. */
export const TYPE_PROPS =new Set(['Type', 'CommandParameterType']);

export const adopted = (props) => props.some((p) => p.local === 'ObjectBelonging' && p.el?.text === 'Adopted');
/** A type description (not the text Type of a style item; an event source stays a feature, Extended). */
export const isExtType = (p) => !!p.el && TYPE_PROPS.has(p.local) && (['type', 'empty'].includes(shapeOf(p.el)) || attrOf(p.el, 'type') === 'xr:ExtendedProperty');
/** The block's feature of a dump property. */
export const extFeature = (ctxKey, p) => (isExtType(p) ? `${featureOf(ctxKey, p.local)}Extension` : featureOf(ctxKey, p.local));
/** InternalInfo/PropertyState: [{ property, state }]. */
export const propertyStates = (info) => (info ? kids(info, 'PropertyState').map((s) => ({ property: kid(s, 'Property')?.text ?? '', state: kid(s, 'State')?.text ?? '' })) : []);
/** Learned state key of a property: an empty one (`<DefaultRoles/>`) is learned apart, as `P=`. */
export const extStateKey = (p) => (p.el && !p.el.children.length && !p.el.text ? `${p.local}=` : p.local);
/** A learned state of an extension in the 8.5 mode: `P@85`, where EDT marks more (auxiliary forms Extended). */
export const V85 = '@85';
const versions = new Map();
export function isV85Extension(root) {
  if (!versions.has(root)) {
    const f = path.join(root, 'Configuration.xml');
    versions.set(root, fs.existsSync(f) && /<ConfigurationExtensionCompatibilityMode>Version8_5/.test(fs.readFileSync(f, 'utf8')));
  }
  return versions.get(root);
}
const PARTS = new Set(['ParentConfigurations', 'ManagedApplicationModule', 'SessionModule', 'ExternalConnectionModule', 'OrdinaryApplicationModule', 'Help',
  'MobileClientSignature', 'CommandInterface', 'MainSectionCommandInterface', 'HomePageWorkArea', 'MainSectionPicture', 'ClientApplicationInterface', 'Logo', 'Splash']);
/** A part of the extension's configuration named in its states while the dump has no such file: EDT keeps nothing of it. */
export function hasNoPart(root, name) {
  const dir = path.join(root, 'Ext');
  return PARTS.has(name) && !(fs.existsSync(dir) && fs.readdirSync(dir).some((f) => f.replace(/\..*$/, '') === name));
}
/** The base object's id: written as the extendedConfigurationObject attribute. */
export const baseObjectId = (props) => props.find((p) => p.local === 'ExtendedConfigurationObject')?.el?.text;

/** Top learned value of a count map ({ value: n }). */
export const topOf = (m) => (m ? Object.entries(m).sort((a, b) => b[1] - a[1])[0]?.[0] : undefined);

/**
 * A borrowed object of an extension (ObjectBelonging Adopted) is learned in a context of its own, `<key>^A`:
 * its dump writes only some properties. Whether one is written is learned against the evidence of EDT — the
 * feature in the object itself or in its extension block (a type as <feature>Extension, the base object's id
 * as the extendedConfigurationObject attribute).
 */
export const ADOPTED = '^A';
export function extEvidence(edt) {
  const ev = new Set(kids(edt).map((e) => e.local.toLowerCase()));
  const blk = kid(edt, 'extension');
  if (blk) for (const e of kids(blk)) ev.add(e.local.toLowerCase().replace(/extension$/, ''));
  if (attrOf(edt, 'extendedConfigurationObject')) ev.add('extendedconfigurationobject');
  return ev;
}

const extensionCache = new Map();
/** Is the EDT project (its src) an extension: its configuration borrowed from a base one? */
export function isExtensionProject(src) {
  if (!extensionCache.has(src)) {
    const f = path.join(src, 'Configuration', 'Configuration.mdo');
    extensionCache.set(src, fs.existsSync(f) && fs.readFileSync(f, 'utf8').includes('\n  <objectBelonging>Adopted</objectBelonging>'));
  }
  return extensionCache.get(src);
}

/**
 * A common picture (its .mdo text) loads transparent when it has a transparent pixel. EDT keeps no flag of the
 * reference itself: in an extension its own picture is referenced with false mostly (1747 of 1965 references in
 * 59 extensions; by extension 6 of 12 mostly true), and 1cedtcli writes false too.
 */
export function pictureTransparent(mdo) {
  return mdo.includes('<transparentPixel');
}
