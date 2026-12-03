// Planner form attribute: `<Settings xsi:type="pl:Planner">` of Form.xml -> the EDT file
// Attributes/<A>/ExtInfo/PlannerSettings.pnrs (an EMF model: renamed features, defaults omitted).
// Mapping learned from the corpus (Диаграммы: one planner); extend it as new planners appear.
import { el, serializeEdt } from './xml-write.mjs';
import { kids, kid, attrOf } from './shape.mjs';
import { colorDef } from './ui-values.mjs';

const NS = [['xmlns:xsi', 'http://www.w3.org/2001/XMLSchema-instance'], ['xmlns:core', 'http://g5.1c.ru/v8/dt/mcore'], ['xmlns:planner', 'http://g5.1c.ru/v8/dt/planner/model']];

const RENAME = {
  item: 'items', id: 'itemId', alignElementsOfTimeScale: 'alignItemBoundariesByTimeScale', displayWrapHeaders: 'showWrappedHeaders',
  displayTimeScaleWrapHeaders: 'showWrappedTimeScaleHeaders', displayCurrentDate: 'showCurrentDate',
  timeScaleWrapHeadersFormat: 'wrappedTimeScaleHeaderFormat', period: 'periods', level: 'levels',
};
const ORDER = {
  root: 'items alignItemBoundariesByTimeScale showWrappedHeaders showWrappedTimeScaleHeaders showCurrentDate wrappedTimeScaleHeaderFormat periodicVariantRepetition periodicVariantUnit border borderColor lineColor backColor textColor font beginOfRepresentationPeriod endOfRepresentationPeriod itemsTimeRepresentation timeScale periods'.split(' '),
  items: 'value begin end text border borderColor backColor textColor font replacementDate itemId'.split(' '),
  timeScale: 'placement levels'.split(' '),
  levels: 'measure interval show line scaleColor dayFormatRule format labels backColor textColor showPereodicalLabels'.split(' '),
  periods: 'begin end'.split(' '),
};
/** Values EDT does not write (EMF defaults). */
const DEFAULT = {
  deleted: 'false', textFormatted: 'false', editMode: 'EnableEdit', itemsBehaviorWhenSpaceInsufficient: 'CollapseItems',
  autoMinColumnWidth: 'true', autoMinRowHeight: 'true', minColumnWidth: '0', minRowHeight: '0', timeScaleWrapBeginIndent: '0',
  timeScaleWrapEndIndent: '0', fixDimensionsHeader: 'auto', fixTimeScaleHeader: 'auto', newItemsTextType: 'String',
  transparent: 'false', currentLevel: '0', ticks: '0', alignElementsOfTimeScale: 'false', placement: 'Top',
  displayWrapHeaders: 'false', displayTimeScaleWrapHeaders: 'false', displayCurrentDate: 'false', itemsTimeRepresentation: 'DontDisplay',
  periodicVariantRepetition: '0', measure: 'Second', dayFormatRule: 'MonthDay',
};
/** An empty wrapped header format is EDT's default day format. */
const DEFAULT_WRAP_FORMAT = [el('key', [], [], '#'), el('value', [], [], 'DLF="DD"')];

const sortBy = (list, order) => (order
  ? list.map((e, i) => [e, i]).sort((a, b) => (order.indexOf(a[0].name) + 1 || 1e3) - (order.indexOf(b[0].name) + 1 || 1e3) || a[1] - b[1]).map(([e]) => e)
  : list);

function border(name, x) {
  const ch = [];
  const st = kids(x).find((c) => c.local === 'style')?.text;
  if (st) ch.push(el('style', [], [], st));
  const w = attrOf(x, 'width');
  if (w && w !== '0') ch.push(el('width', [], [], w));
  return el(name, [['xsi:type', 'core:BorderDef']], ch);
}

function node(x, ctx) {
  const name = RENAME[x.local] || x.local;
  if (DEFAULT[x.local] === x.text && !x.children.length) return null;
  if (x.text === 'auto' && !x.children.length) return null; // automatic colors
  if (/Color$/.test(x.local) && x.text && !x.children.length) {
    const v = colorDef(x.text);
    return el(name, [['xsi:type', v.attrs.find(([k]) => k === 'xsi:type')[1]]], v.children);
  }
  if (attrOf(x, 'nil') === 'true') return el(name, [['xsi:type', 'core:UndefinedValue']]);
  if (x.local === 'font' && attrOf(x, 'kind') === 'AutoFont') return el(name, [['xsi:type', 'core:AutoFont']]);
  if (x.local === 'border') return border(name, x);
  if (x.local === 'line') {
    const ch = [];
    const w = attrOf(x, 'width');
    if (w && w !== '0') ch.push(el('width', [], [], w));
    const st = kids(x).find((c) => c.local === 'style')?.text;
    if (st && st !== 'None') ch.push(el('style', [], [], st));
    return el(name, [], ch);
  }
  const ch = kids(x);
  if (ch.length && ch.every((c) => c.local === 'item' && kid(c, 'lang'))) {
    return ch.map((i) => el(name, [], [el('key', [], [], kid(i, 'lang').text), el('value', [], [], kid(i, 'content')?.text ?? '')]));
  }
  if (x.local === 'timeScaleWrapHeadersFormat' && !ch.length) return el(name, [], DEFAULT_WRAP_FORMAT);
  if (!ch.length) return x.text === '' ? (['labels'].includes(x.local) ? el(name) : null) : el(name, [], [], x.text);
  const inner = ch.flatMap((c) => node(c, name) ?? []);
  if (!inner.length && ['tooltip', 'dimensionValues'].includes(x.local)) return null;
  return el(name, [], sortBy(inner, ORDER[name]));
}

/** Settings element of a planner attribute -> PlannerSettings.pnrs bytes. */
export function plannerFile(settings) {
  const inner = kids(settings).flatMap((c) => node(c, 'root') ?? []);
  return serializeEdt(el('planner:PlannerSettings', NS, sortBy(inner, ORDER.root)));
}

/** Planner attributes of a parsed form -> [{ path, data }] relative to the form folder. */
export function plannerFiles(formXml) {
  const attrs = kid(formXml, 'Attributes');
  return (attrs ? kids(attrs, 'Attribute') : [])
    .filter((a) => /:Planner$/.test(attrOf(kid(a, 'Settings') || { attrs: [] }, 'type') ?? ''))
    .map((a) => ({ path: `Attributes/${attrOf(a, 'name')}/ExtInfo/PlannerSettings.pnrs`, data: plannerFile(kid(a, 'Settings')) }));
}
