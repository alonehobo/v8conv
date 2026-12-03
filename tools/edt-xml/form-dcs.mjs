// Data composition items inside a form (dynamic list query fields, calculated
// fields, parameters): dcssch:* XML -> the EDT data composition schema model.
import { el } from './xml-write.mjs';
import { kids, kid, attrOf, lc } from './shape.mjs';
import { convertType } from './mdo.mjs';
import { colorDef } from './ui-values.mjs';
import { warn } from './warn.mjs';

/** Is this XML element a data composition schema record (children in the dcssch namespace)? */
// The namespace decides, not the prefix: a record of a form without it at the root declares it on each child (ESD).
const DCSSCH = 'http://v8.1c.ru/8.1/data-composition-system/schema';
export const isDcsRecord = (p) => p.children.length > 0 && p.children.every((c) => c.name.startsWith('dcssch:') || c.ns === DCSSCH);

const ITEM = {
  Field: { f: 'fields', xsi: { 'dcssch:DataSetFieldField': 'schema:DataCompositionSchemaDataSetField', 'dcssch:DataSetFieldNestedDataSet': 'schema:DataCompositionSchemaNestedDataSet', 'dcssch:DataSetFieldFolder': 'schema:DataCompositionSchemaDataSetFieldFolder' } },
  CalculatedField: { f: 'calculatedFields' },
  Parameter: { f: 'parameters' },
};

/** Localized or plain string -> EDT localValue / value. */
function localString(f, x) {
  if (attrOf(x, 'type') === 'v8:LocalStringType') {
    return el(f, [], [el('localValue', [], kids(x).map((i) => el('content', [], [
      el('key', [], [], kid(i, 'lang')?.text ?? ''), el('value', [], [], kid(i, 'content')?.text ?? '')])))]);
  }
  return el(f, [], [el('value', [], [], x.text)]);
}

/** Typed value as the composition model writes it: defaults kept, except false and the zero uuid. */
export function dcsValue(f, x) {
  const t = attrOf(x, 'type');
  const v = (core, text) => el(f, [['xsi:type', core]], text === undefined ? [] : [el('value', [], [], text)]);
  switch (t) {
    case undefined: return v('core:UndefinedValue');
    case 'xs:string': return v('core:StringValue', x.text);
    case 'xs:decimal': return v('core:NumberValue', x.text);
    case 'xs:dateTime': return v('core:DateValue', x.text);
    case 'xs:boolean': return v('core:BooleanValue', x.text === 'true' ? 'true' : undefined);
    case 'v8:UUID': return el(f, [['xsi:type', 'core:UuidValue'], ['value', x.text]]);
    // A standard period: its dates; the variant Custom is the default (Битрикс24, a list form's parameter).
    case 'v8:StandardPeriod': return el(f, [['xsi:type', 'core:StandardPeriodValue']], [el('value', [], kids(x).filter((c) => !(c.local === 'variant' && c.text === 'Custom')).map((c) => el(c.local, [], [], c.text)))]);
    case 'v8:Type': return v('core:TypeValue', x.text.replace(/^\w+:/, ''));
    case 'xr:DesignTimeRef': return v('core:ReferenceValue', x.text);
    case 'dcscor:DesignTimeValue': return el(f, [['xsi:type', 'core_1:DesignTimeValueValue']], [el('value', [], [el('value', [], [], x.text)])]);
    case 'dcscor:ChoiceParameters': return el(f, [['xsi:type', 'core_1:DataCompositionChoiceParameters']], kids(x).map((i) => el('items', [], [
      el('name', [], [], kid(i, 'choiceParameter')?.text ?? ''), ...kids(i).filter((c) => c.local === 'value').map((c) => dcsValue('value', c))])));
    case 'dcscor:TypeLink': return el(f, [['xsi:type', 'core_1:DataCompositionTypeLink']], [
      el('field', [], [el('value', [], [], kid(x, 'field')?.text ?? '')]), ...(kid(x, 'linkItem') ? [el('linkItem', [], [], kid(x, 'linkItem').text)] : [])]);
    case 'v8ui:Color': return el(f, [['xsi:type', 'core:ColorValue']], [colorDef(x.text)]);
    default:
      // Settings enumerations: dcsset:T -> the settings model enum literal.
      // Platform enumerations of the metadata model: ent:AccumulationRecordType -> metadata/common#….
      if (/^ent:/.test(t)) return v('core:EnumValue', `http://g5.1c.ru/v8/dt/metadata/common#${t.slice(4)}/${x.text}`);
      if (/^dcsset:/.test(t)) return v('core:EnumValue', `http://g5.1c.ru/v8/dt/data-composition-system/settings#${t.slice(7)}/${x.text}`);
      warn('drop', 'dcs-unknown-value-type', `${t}: written as an undefined value`);
      return v('core:UndefinedValue');
  }
}

/** Order expression: ascending, non-automatic are the defaults. */
function orderExpression(x) {
  const out = [el('expression', [], [], kid(x, 'expression')?.text ?? '')];
  const ot = kid(x, 'orderType')?.text;
  if (ot && ot !== 'Asc') out.push(el('orderType', [], [], ot));
  if (kid(x, 'autoOrder')?.text === 'true') out.push(el('autoOrder', [], [], 'true'));
  return el('orderExpression', [], out);
}

/** Input parameters of a field: parameter / value items. */
function inputParameters(x) {
  return el('inputParameters', [], kids(x).map((i) => el('items', [], [
    ...(kid(i, 'use')?.text === 'false' ? [el('use', [], [], 'false')] : []),
    el('parameter', [], [el('value', [], [], kid(i, 'parameter')?.text ?? '')]),
    ...kids(i).filter((c) => c.local === 'value').map((c) => dcsValue('values', c)),
  ])));
}

/** Field appearance: settings parameter values. */
function appearance(x) {
  return el('appearance', [], kids(x).map((i) => el('items', [['xsi:type', 'settings:SettingsParameterValue']], [
    ...(kid(i, 'use')?.text === 'false' ? [el('use', [], [], 'false')] : []),
    el('parameter', [], [el('value', [], [], kid(i, 'parameter')?.text ?? '')]),
    ...kids(i).filter((c) => c.local === 'value').map((c) => dcsValue('values', c)),
  ])));
}

function prop(c) {
  switch (c.local) {
    case 'title': case 'presentation': return [localString(c.local, c)];
    case 'valueType': return convertType('valueType', c, { typeIdAsTypes: true });
    case 'value': return [dcsValue('values', c)];
    case 'orderExpression': return [orderExpression(c)];
    case 'appearance': return [appearance(c)];
    case 'inputParameters': return [inputParameters(c)];
    case 'availableValue': return [el('availableValues', [], kids(c).map((v) => (v.local === 'value' ? dcsValue('value', v) : localString(v.local, v))))];
    case 'useRestriction': case 'valueListAllowed':
      if (!c.children.length && c.text === 'false') return [];
      // falls through
    default:
      if (c.children.length) return [el(lc(c.local), [], kids(c).flatMap(prop))];
      return [el(lc(c.local), [], [], c.text)];
  }
}

/** One dcssch record (Field, CalculatedField, Parameter) -> EDT node. */
export function dcsItem(p) {
  const spec = ITEM[p.local] || { f: lc(p.local) };
  const t = attrOf(p, 'type');
  const xsi = t && spec.xsi?.[t];
  // A data set field keeps its order expressions in the plural feature, a calculated field in the singular.
  const ch = kids(p).flatMap(prop).map((n) => (spec.f === 'fields' && n.name === 'orderExpression' ? { ...n, name: 'orderExpressions' } : n));
  return el(spec.f, xsi ? [['xsi:type', xsi]] : [], ch);
}
