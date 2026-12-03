// Form property names EDT spells differently from the lower-camel rule.
import { lc, kids, kid, attrOf } from './shape.mjs';

const prop = (local, text) => ({ local, name: local, text, attrs: [], children: [] });

/**
 * XML properties of a form node. Attributes other than name and id (DisplayImportance="…")
 * and the title's formatted="…" count as properties of their own.
 */
export function formProps(x) {
  const out = [...x.attrs.filter((a) => !a.name.includes(':') && a.name !== 'xmlns' && !['name', 'id', 'version'].includes(a.local)).map((a) => prop(a.local, a.value)), ...kids(x)];
  const t = kid(x, 'Title');
  const fm = t && attrOf(t, 'formatted');
  return fm === undefined ? out : [...out, prop('Formatted', fm)];
}

const BY_CONTEXT = [
  [/^(Attribute|Parameter)(\.Column)?$/, { Type: 'valueType' }],
  [/\.Settings\[DynamicList\]$/, { ManualQuery: 'customQuery' }],
  [/^Attribute$/, { MainAttribute: 'main', UseAlways: 'notDefaultUseAlwaysAttributes', Save: 'settingsSavedData' }],
  [/^CommandBar$/, { HorizontalLocation: 'horizontalAlign' }],
  [/^Command$/, { ModifiesSavedData: 'modifiesStoredData' }],
  [/^Attribute(\.Column)?$/, { FillCheck: 'fillChecking' }],
  [/^(?!Form$)/, { ChildItemsWidth: 'slaveItemsWidth', EqualColumnsWidth: 'equalElementsWidth', EqualItemsWidth: 'equalElementsWidth' }],
  [/^RadioButtonField$/, { RadioButtonType: 'radioButtonsType' }],
  [/^(LabelField|.*Field)$/, { Hiperlink: 'hyperlink' }],
  [/^Form$/, { Customizable: 'allowFormCustomize', DetailsData: 'detailsInformation', AutoShowState: 'showState', CustomSettingsFolder: 'userSettingsGroup',
    ReportFormType: 'settingsForm', VariantAppearance: 'currentVariantPresentationField' }],
];

export function formFeature(ctxKey, local) {
  for (const [re, map] of BY_CONTEXT) if (re.test(ctxKey) && map[local]) return map[local];
  return lc(local);
}
