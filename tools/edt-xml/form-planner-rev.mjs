// Planner form attribute, EDT -> Configurator: Attributes/<A>/ExtInfo/PlannerSettings.pnrs ->
// `<Settings xmlns:pl=… xsi:type="pl:Planner">` of Form.xml. The inverse of form-planner.mjs:
// the Configurator writes every property, so the defaults EDT omits come back here.
// Shapes not met in the corpus (values other than Undefined, dimensions) fail loudly.
import { parseXml } from '../v8-xml.mjs';
import { kids, kid, attrOf } from './shape.mjs';
import { uiNode } from './form-rev-values.mjs';

const PL = 'http://v8.1c.ru/8.3/data/planner';
const CHART = 'http://v8.1c.ru/8.2/data/chart';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r\n/g, '\n');
const E = (name, children = [], attrs = []) => ({ name, attrs, children });
const T = (name, text, attrs = []) => ({ name, attrs, children: [], text });

function render(n, indent, out) {
  const attrs = n.attrs.map(([k, v]) => ` ${k}="${esc(v).replace(/"/g, '&quot;')}"`).join('');
  if (!n.children.length) {
    out.push(n.text === undefined || n.text === '' ? `${indent}<${n.name}${attrs}/>` : `${indent}<${n.name}${attrs}>${esc(n.text)}</${n.name}>`);
    return;
  }
  out.push(`${indent}<${n.name}${attrs}>`);
  for (const c of n.children) render(c, `${indent}\t`, out);
  out.push(`${indent}</${n.name}>`);
}

const val = (e, f, d) => kid(e, f)?.text ?? d;
const unsupported = (what) => { throw new Error(`planner: ${what} not covered yet`); };

/** Automatic color only: EDT omits it. */
const REF_BACK = { Web: 'web', Style: 'style', Windows: 'win', System: 'sys', Palette: 'pal' };
function color(name, e, f, a = []) {
  const c = kid(e, f);
  if (!c) return T(name, 'auto', a);
  const t = attrOf(c, 'type');
  if (t === 'core:ColorRef') {
    const v = val(c, 'color', '');
    const i = v.indexOf('.');
    return T(name, i < 0 ? v : `${REF_BACK[v.slice(0, i)] || v.slice(0, i)}:${v.slice(i + 1)}`, a);
  }
  if (t === 'core:ColorDef') {
    const h = (ch) => Number(val(c, ch, '0')).toString(16).toUpperCase().padStart(2, '0');
    return T(name, `#${h('red')}${h('green')}${h('blue')}`, a);
  }
  return unsupported(f);
}
/** The font of the planner or of an item: written as the font of a form item (form-rev-values.mjs uiNode). */
function font(name, e) {
  const f = kid(e, 'font');
  if (!f) return T(name, '', [['kind', 'AutoFont']]);
  return /^core:(?:FontRef|FontDef|AutoFont)$/.test(attrOf(f, 'type') ?? '') ? uiNode(name, f) : unsupported('font');
}
function border(name, e) {
  const b = kid(e, 'border');
  const w = b ? val(b, 'width', '0') : '0';
  const st = b && val(b, 'style');
  return E(name, st ? [T('v8ui:style', st, [['xsi:type', 'v8ui:ControlBorderType']])] : [], [['width', w]]);
}
/** EDT key/value pairs -> v8:item list. */
function localized(name, list) {
  return E(name, list.map((p) => E('v8:item', [T('v8:lang', val(p, 'key', '')), T('v8:content', val(p, 'value', ''))])));
}
function value(name, e) {
  const v = kid(e, 'value');
  if (v && attrOf(v, 'type') !== 'core:UndefinedValue') unsupported('item value');
  return T(name, '', [['xsi:nil', 'true']]);
}

function item(it) {
  if (kids(it, 'dimensionValues').length) unsupported('dimension values');
  const tip = kids(it, 'tooltip');
  return E('pl:item', [
    value('pl:value', it), T('pl:text', val(it, 'text', '')), tip.length ? localized('pl:tooltip', tip) : T('pl:tooltip', ''),
    T('pl:begin', val(it, 'begin', '0001-01-01T00:00:00')), T('pl:end', val(it, 'end', '0001-01-01T00:00:00')),
    color('pl:borderColor', it, 'borderColor'), color('pl:backColor', it, 'backColor'), color('pl:textColor', it, 'textColor'), font('pl:font', it),
    T('pl:dimensionValues', ''), T('pl:replacementDate', val(it, 'replacementDate', '0001-01-01T00:00:00')), T('pl:deleted', 'false'),
    T('pl:id', val(it, 'itemId', '')), T('pl:textFormatted', 'false'), border('pl:border', it), T('pl:editMode', 'EnableEdit'),
  ]);
}

function level(lv) {
  const line = kid(lv, 'line');
  const st = line ? val(line, 'style', 'None') : 'None';
  const fmt = kids(lv, 'format');
  return E('level', [
    T('measure', val(lv, 'measure', 'Second')), T('interval', val(lv, 'interval', '0')), T('show', val(lv, 'show', 'false')),
    E('line', st ? [T('v8ui:style', st, [['xsi:type', 'v8ui:ChartLineType']])] : [], [['width', line ? val(line, 'width', '0') : '0'], ['gap', 'false']]),
    color('scaleColor', lv, 'scaleColor'), T('dayFormatRule', val(lv, 'dayFormatRule', 'MonthDay')),
    fmt.length ? localized('format', fmt) : T('format', ''), E('labels', [T('ticks', '0')]),
    color('backColor', lv, 'backColor'), color('textColor', lv, 'textColor'), T('showPereodicalLabels', val(lv, 'showPereodicalLabels', 'false')),
  ], [['xmlns', CHART]]);
}

function timeScale(ts) {
  const x = [['xmlns', CHART]];
  return E('pl:timeScale', [
    T('placement', val(ts, 'placement', 'Top'), x), ...kids(ts, 'levels').map(level),
    T('transparent', 'false', x), color('backColor', ts, 'backColor', x), color('textColor', ts, 'textColor', x), T('currentLevel', '0', x),
  ]);
}

/** An EDT day format `#`/`DLF="DD"` is what the forward converter makes of an empty format. */
function wrapFormat(e) {
  const f = kids(e, 'wrappedTimeScaleHeaderFormat');
  if (!f.length || (f.length === 1 && val(f[0], 'key') === '#' && val(f[0], 'value') === 'DLF="DD"')) return T('pl:timeScaleWrapHeadersFormat', '');
  return localized('pl:timeScaleWrapHeadersFormat', f);
}

/** PlannerSettings.pnrs text -> raw Settings node (lines relative to the Settings element). */
export function plannerSettings(text) {
  const root = parseXml(text);
  const b = (f) => val(root, f, 'false');
  const b2 = (f, d) => val(root, f, d);
  const ts = kid(root, 'timeScale');
  const body = [
    ...kids(root, 'items').map(item),
    color('pl:borderColor', root, 'borderColor'), color('pl:backColor', root, 'backColor'), color('pl:textColor', root, 'textColor'),
    color('pl:lineColor', root, 'lineColor'), font('pl:font', root),
    T('pl:beginOfRepresentationPeriod', val(root, 'beginOfRepresentationPeriod', '0001-01-01T00:00:00')),
    T('pl:endOfRepresentationPeriod', val(root, 'endOfRepresentationPeriod', '0001-01-01T00:00:00')),
    T('pl:alignElementsOfTimeScale', b('alignItemBoundariesByTimeScale')), T('pl:displayTimeScaleWrapHeaders', b('showWrappedTimeScaleHeaders')),
    T('pl:displayWrapHeaders', b('showWrappedHeaders')), wrapFormat(root),
    T('pl:periodicVariantUnit', val(root, 'periodicVariantUnit', 'Day')), T('pl:periodicVariantRepetition', val(root, 'periodicVariantRepetition', '0')),
    T('pl:timeScaleWrapBeginIndent', '0'), T('pl:timeScaleWrapEndIndent', '0'),
    ...(ts ? [timeScale(ts)] : []),
    ...kids(root, 'periods').map((p) => E('pl:period', [T('pl:begin', val(p, 'begin', '')), T('pl:end', val(p, 'end', ''))])),
    T('pl:displayCurrentDate', b('showCurrentDate')), T('pl:itemsTimeRepresentation', val(root, 'itemsTimeRepresentation', 'DontDisplay')),
    T('pl:itemsBehaviorWhenSpaceInsufficient', val(root, 'itemsBehaviorWhenSpaceInsufficient', 'CollapseItems')), T('pl:autoMinColumnWidth', val(root, 'autoMinColumnWidth', 'true')), T('pl:autoMinRowHeight', b2('autoMinRowHeight', 'true')),
    T('pl:minColumnWidth', val(root, 'minColumnWidth', '0')), T('pl:minRowHeight', val(root, 'minRowHeight', '0')), T('pl:fixDimensionsHeader', val(root, 'fixDimensionsHeader', 'auto')), T('pl:fixTimeScaleHeader', val(root, 'fixTimeScaleHeader', 'auto')),
    border('pl:border', root), T('pl:newItemsTextType', val(root, 'newItemsTextType', 'String')),
  ];
  for (const f of ['dimensions', 'backgroundIntervals']) {
    if (kid(root, f)) unsupported(f);
  }
  const lines = [];
  for (const n of body) render(n, '\t', lines);
  return { name: 'Settings', attrs: [['xmlns:pl', PL], ['xsi:type', 'pl:Planner']], children: [], raw: lines };
}
