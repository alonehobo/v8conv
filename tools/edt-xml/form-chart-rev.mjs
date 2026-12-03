// Inverse of form-chart.mjs: an EDT chart file (Chart.chart | GanttChart.chart) goes back into the
// `<Settings xsi:type="…:Chart|GanttChart">` subtree of a Configurator Form.xml. The forward side drops
// defaults (false, 0, empty, auto, per-name enum defaults), recomputes some objects and renames features;
// here the fixed element order of the Configurator schema is the template and every field takes its
// value from the model or, when the model omits it, the default the forward converter would have dropped.
import { parseXml } from '../v8-xml.mjs';
import { el } from './xml-write.mjs';
import { kids, kid, attrOf } from './shape.mjs';
import { uiNode } from './form-rev-values.mjs';
import { warn } from './warn.mjs';
import { AUTO_SERIES_TEXT } from './form-chart.mjs';

const NS = 'http://v8.1c.ru/8.2/data/chart';
const STYLE_NS = 'http://v8.1c.ru/8.1/data/ui/style';
const UI_NS = 'http://v8.1c.ru/8.1/data/ui';
const CORE_NS = 'http://v8.1c.ru/8.1/data/core';

/** Enum values the forward converter omits (equal to the EMF default). */
const OMIT = {
  animation: 'Auto', chart3Dcrd: 'SouthWest', circleExpandMode: 'None', circleLabelType: 'None', gaugeValuesPresentation: 'Needle',
  labelsLocation: 'Edge', maxMode: 'NotDefined', paletteKind: 'Palette8', chartType: 'Line', radarScaleType: 'Circle', intervalDrawType: 'Flat',
  intervalTextRepresentation: 'Auto', showData: 'Auto', showPointsText: 'Auto', showValueText: 'None', textPlacement: 'Auto',
  verticalStretch: 'None', placement: 'Top', colorPalette: 'Palette8', isRandomizedNewValues: 'true', xLabelsOrientation: 'Horizontal',
};

/**
 * Field kinds: b bool (false) | n number (0) | d double (0.0) | e enum (per-name default) | t text or
 * localized string (empty) | c color (auto) | L line | B border | F font | R rect | S scale | z empty
 * element | Q gauge bands | o optional text (absent when the model has none) | =x constant text.
 */
export const CHART_FIELDS = `seriesCurId n|pointsCurId n|isSeriesDesign b|realSeriesCount n|realSeriesData P|realExSeriesData P|isPointsDesign b|realPointCount n|realPointData Q2
|curSeries n|curPoint n|chartType e|circleLabelType e|labelsDelimiter t|labelsLocation e|lbFormat t|lbpFormat t|labelsColor c|labelsFont F|transparentLabelsBkg b
|labelsBkgColor c|labelsBorder B|labelsBorderColor c|circleExpandMode e|chart3Dcrd e|title t|isShowTitle b|isShowLegend b|ttlBorder B|ttlBorderColor c
|lgBorder B|lgBorderColor c|chBorder B|chBorderColor c|transparent b|bkgColor c|isTrnspTtl b|ttlColor c|isTrnspLeg b|legColor c|isTrnspCh b|chColor c
|ttlTxtColor c|legTxtColor c|chTxtColor c|ttlFont F|legFont F|chFont F|isShowScale b|isShowScaleVL b|isShowSeriesScale b|isShowPointsScale b
|isShowValuesScale b|vsFormat t|xLabelsOrientation e|scaleLine L|scaleColor c|isAutoSeriesName b|isAutoPointName b|maxMode e|maxSeries n|maxSeriesPrc n
|spaceMode e|baseVal n|isOutline b|realPiePoint n|realStockSeries n|isLight b|isGradient b|isTransposition b|hideBaseVal b|dataTable b|dtVerLines b
|dtHorLines b|dtHAlign e|dtFormat t|dtKeys b|paletteKind e|animation e|rebuildTime n|isTransposed b|autoTransposition b|legendScrollEnable b
|surfaceColor c|radarScaleType e|gaugeValuesPresentation e|gaugeQualityBands Q|beginGaugeAngle n|endGaugeAngle n|gaugeThickness n|gaugeLabelsLocation e
|gaugeLabelsArcDirection b|gaugeBushThickness n|gaugeBushColor c|autoMaxValue b|userMaxValue n|autoMinValue b|userMinValue n|elementsIsInit b
|titleIsInit b|legendIsInit b|chartIsInit b|elementsChart R|elementsLegend R|elementsTitle R|borderColor c|border B|dataSourceDescription z
|isDataSourceMode =false|isRandomizedNewValues e|splineMode o|splineStrain n|translucencePercent n|funnelNeckHeightPercent d|funnelNeckWidthPercent d
|funnelGapSumPercent d|multiStageLinkLine L|multiStageLinkColor c|valuesAxis z|pointsAxis z|minBubbleSize o|maxBubbleSize o|pointsConnection o|pointsScale S|valuesScale S|seriesScale S
|additionalValuesScale S|legendPlacement e|plotAreaPlacement e|titleAreaPlacement e|colorPaletteDescription K|referenceBandsColorPaletteDescription K|valuesReferenceLines V|pointsReferenceLines V|nonnumericValuesUse e
|pointConnectionAcrossSkippedValues e|valuesToolTipShowMode e|valuesToolTipFillType e|selectionMode e|pointsDropLinesShowMode e|valuesDropLinesShowMode e
|distributedKey t|innerRadiusDonutChart n|valuesEditMode e`.replace(/\s*\n\s*/g, '').split('|').map((s) => s.trim().split(' '));

const SCALE_FIELDS = 'showTitle o|titleTextSource o|titleText t?|titleArea A|titlePlacement o|gridLinesShowMode o|gridLine L?|labelColor c?|labelFont F?|labelOrientation o|labelFormat t?|maxLabelRows o|labelAngle o|scaleLabelLocation o|scaleLine L?|showInChart o|scaleLocation o|scaleMarkLocation o'
  .split('|').map((s) => s.split(' '));

const T = (name, text) => el(name, [], [], text);
const E = (name, children, attrs) => el(name, attrs || [], children || []);
const lineStyle = (s) => el('v8ui:style', [['xsi:type', 'v8ui:ChartLineType']], [], s);

/** Back intervals of a Gantt chart: the step in ticks; intervals of the collection are not converted. */
function backIntervalsNode(b) {
  const coll = b && kid(b, 'collection');
  if (coll && kids(coll).length) warn('drop', 'chart-back-intervals', `${kids(coll).length} back intervals not converted`);
  return E('backIntervals', [E('collection', [T('ticks', '0')]), T('ticks', (b && kid(b, 'ticks')?.text) || '0')]);
}

/** Every `v8:item` of a localized string (EDT repeats the feature with key/value children). */
function localizedNode(name, es) {
  const items = es.map((e) => E('v8:item', [T('v8:lang', kid(e, 'key')?.text ?? ''), T('v8:content', kid(e, 'value')?.text ?? '')]));
  return E(name, items);
}
const isLocalized = (e) => e.children.length > 0 && e.children.every((c) => c.local === 'key' || c.local === 'value');

function lineNode(name, e) {
  const w = e && kid(e, 'width')?.text;
  return E(name, [lineStyle((e && (kid(e, 'style')?.text ?? 'None')) || 'Solid')], [['width', w ?? '0'], ['gap', (e && kid(e, 'gap')?.text) === 'true' ? 'true' : 'false']]);
}

const colorNode = (name, es) => {
  const e = es[0];
  if (!e) return T(name, 'auto');
  // A style color of the newer dump keeps its serializer prefix, declared on the element itself.
  const sref = attrOf(e, 'type') === 'core:ColorRef' && /^(d\d+p1):/.exec(kid(e, 'color')?.text ?? '');
  if (sref) return el(name, [[`xmlns:${sref[1]}`, STYLE_NS]], [], kid(e, 'color').text);
  // A style color by id goes back as its id text.
  if (attrOf(e, 'type') === 'core:ColorRef' && /^\d+:[0-9a-f-]{36}$/.test(kid(e, 'color')?.text ?? '')) return T(name, kid(e, 'color').text);
  return uiNode(name, e) || T(name, e.text ?? 'auto');
};
const fontNode = (name, es) => (es[0] && uiNode(name, es[0])) || E(name, [], [['kind', 'AutoFont']]);
const borderNode = (name, es) => (es[0] && uiNode(name, es[0])) || E(name, [el('v8ui:style', [['xsi:type', 'v8ui:ControlBorderType']], [], 'WithoutBorder')], [['width', '0']]);

/** Set by chartSettings: the model comes from the newer dump. */
let MODERN = false;
/** Chart-level trendLinesArray items of the model being converted; each goes back into its series. */
let TRENDS = [];

/** trendLinesArray item -> series trendline (the inner line and marker are written only when they differ from the defaults EDT adds). */
function trendNode(t) {
  const l = kid(t, 'line') || { children: [] };
  const out = [];
  const inner = kid(l, 'line');
  const iw = (inner && kid(inner, 'width')?.text) ?? '1';
  const is = (inner && kid(inner, 'style')?.text) ?? 'Solid';
  if (iw !== '1' || is !== 'Solid') out.push(lineNode('line', inner));
  out.push(T('factor', kid(l, 'factor')?.text ?? 'Linear'));
  out.push(colorNode('color', kids(l, 'color')));
  out.push(T('showInLegend', kid(l, 'showInLegend')?.text ?? 'false'), T('showEquation', kid(l, 'showEquation')?.text ?? 'false'));
  if ((kid(l, 'marker')?.text ?? 'Auto') !== 'Auto') out.push(T('marker', kid(l, 'marker').text));
  out.push(E('equationArea', areaChildren(kid(l, 'equationArea'))), E('details', [], [['xsi:nil', 'true']]));
  return E('trendline', out);
}

/** Settings of the properties object of a series/point: EDT drops everything equal to the default. */
function propsNode(name, p, series) {
  const g = (n) => kid(p, n);
  const out = [T('id', g('id')?.text ?? '0')];
  out.push(colorNode('color', kids(p, 'color')));
  out.push(lineNode('line', g('line')));
  out.push(T('marker', g('marker')?.text ?? 'None'));
  const text = kids(p, 'text');
  if (text.length) out.push(localizedNode('text', text));
  // The newer dump's untouched series (automatic color, marker) has the platform's name, which EDT drops.
  else if (series && !kids(p, 'color').length && out[2] && (g('marker')?.text ?? 'None') === 'Auto') out.push(MODERN ? E('text', [E('v8:item', [T('v8:lang', '#'), T('v8:content', AUTO_SERIES_TEXT)])]) : E('text'));
  out.push(T('strIsChanged', g('strIsChanged')?.text ?? 'false'));
  out.push(T('isExpand', 'false'), T('isIndicator', 'false'), T('colorPriority', 'false'));
  const tr = series && TRENDS.find((t) => kid(t, 'seriesId')?.text === g('id')?.text);
  if (tr) out.push(trendNode(tr));
  // Newer exports add more series fields; EDT keeps them only when they differ from the default.
  if (series) {
    for (const n of ['showGraphicalDataRepresentationInChartLegend', 'showGraphicalDataRepresentationInChart', 'visualType', 'addType', 'valuesAxisUsage', 'valuesEditMode']) {
      if (g(n)) out.push(T(n, g(n).text));
    }
  }
  return E(name, out);
}

function scaleNode(name, e) {
  const out = [];
  for (const [n, k] of SCALE_FIELDS) {
    const es = e ? kids(e, n) : [];
    if (n === 'titleArea') {
      const ta = es[0];
      out.push(E(n, areaChildren(ta)));
      continue;
    }
    if (n === 'labelOrientation' && !es.length) { out.push(T(n, 'Horizontal')); continue; }
    if (!es.length) continue;
    // EDT adds these two when the XML has none.
    if ((n === 'titlePlacement' && es[0].text === 'SpecialArea') || (n === 'labelOrientation' && es[0].text === 'Auto')) continue;
    if (k === 't?') out.push(localizedNode(n, es));
    else if (k === 'L?') out.push(lineNode(n, es[0]));
    else if (k === 'c?') out.push(colorNode(n, es));
    else if (k === 'F?') out.push(fontNode(n, es));
    else out.push(T(n, es[0].text ?? ''));
  }
  return E(name, out);
}

/** Fields newer exports only write: skipped when the model has no trace of them. */
const OPTIONAL = new Set(`nonnumericValuesUse pointConnectionAcrossSkippedValues valuesToolTipShowMode valuesToolTipFillType selectionMode
pointsDropLinesShowMode valuesDropLinesShowMode distributedKey innerRadiusDonutChart additionalValuesAxis valuesEditMode legendPlacement
plotAreaPlacement titleAreaPlacement`.split(/\s+/));

/** Does a scale carry anything besides the defaults EDT adds? */
function scaleIsTrivial(e) {
  if (!e) return true;
  const ta = kid(e, 'titleArea');
  const rest = e.children.filter((c) => c.local !== 'titleArea' && !(c.local === 'titlePlacement' && c.text === 'SpecialArea') && !(c.local === 'labelOrientation' && c.text === 'Auto'));
  // No labelOrientation in the model means the XML had Horizontal.
  if (!kid(e, 'labelOrientation')) return false;
  const taRest = ta ? ta.children.filter((c) => ['textColor', 'backColor', 'borderColor'].includes(c.local) || (c.local === 'font' && attrOf(c, 'type') !== 'core:AutoFont')) : [];
  return !rest.length && !taRest.length;
}

/** Area of a scale title / reference-line label: font, colors, border. */
const areaChildren = (ta) => [fontNode('font', ta ? kids(ta, 'font') : []), colorNode('textColor', ta ? kids(ta, 'textColor') : []), colorNode('backColor', ta ? kids(ta, 'backColor') : []),
  borderNode('border', ta ? kids(ta, 'border') : []), colorNode('borderColor', ta ? kids(ta, 'borderColor') : [])];

/** chartReferenceLine items -> referenceLine; nothing when the list is empty. */
function refLines(name, es) {
  const items = es.flatMap((x) => kids(x, 'chartReferenceLine'));
  if (!items.length) return [];
  return E(name, items.map((it) => {
    const v = kid(kid(it, 'value') || { children: [] }, 'value')?.text ?? '0';
    const sp = kid(kid(it, 'semitransparencyPercent') || { children: [] }, 'value')?.text ?? '0';
    return E('referenceLine', [E('value', [], [['xsi:type', 'xs:decimal']]), E('labelArea', areaChildren(kid(it, 'labelArea'))), lineNode('line', kid(it, 'line')), T('semitransparencyPercent', sp)].map((n, i) => (i === 0 ? { ...n, text: v } : n)));
  }));
}

/** One template field -> list of XML nodes. */
function field(name, kind, e) {
  const es = kids(e, name);
  const first = es[0];
  if (OPTIONAL.has(name) && !es.length) return [];
  if (kind === 'S' && scaleIsTrivial(first)) return [];
  switch (kind) {
    case 'b': return T(name, first?.text ?? 'false');
    case 'n': return T(name, first?.text ?? '0');
    case 'd': return T(name, (first?.text ?? '0').replace(/\.0$/, ''));
    case 'e': return T(name, first?.text ?? OMIT[name] ?? '');
    case 'o': return es.length ? T(name, first.text ?? '') : [];
    case 't': return es.length && isLocalized(first) ? localizedNode(name, es) : es.length && first.text ? T(name, first.text) : E(name);
    case 'c': return colorNode(name, es);
    case 'F': return fontNode(name, es);
    case 'B': return borderNode(name, es);
    case 'L': return lineNode(name, first);
    case 'R': return E(name, ['left', 'right', 'top', 'bottom'].map((n) => T(n, kid(first || { children: [] }, n)?.text ?? '0')));
    case 'S': return scaleNode(name, first);
    case 'z': return E(name);
    case 'V': return refLines(name, es);
    case 'Q': return E(name, [], [['useTextStr', 'false'], ['useTooltipStr', 'false']]);
    case 'K': {
      // colorPalette: absent in the XML <=> EDT "Auto"; the Palette8 default is omitted by EDT.
      if (!first) return [];
      const v = kid(first, 'colorPalette')?.text;
      if (v === 'Auto') return [];
      return E(name, [T('colorPalette', v ?? 'Palette8')]);
    }
    case 'P': return es.map((x) => propsNode(name, kid(x, 'properties') || x, name !== 'realPointData'));
    case 'Q2': return es.map((x) => propsNode(name, kid(x, 'properties') || x, false));
    default:
      if (kind.startsWith('=')) return T(name, kind.slice(1));
      throw new Error(`chart field kind ${kind}`);
  }
}

/** Fields of the chart object (the Settings itself for a Chart, the `chart` element of a Gantt chart). */
function chartBody(e) {
  const out = [];
  for (const [name, kind] of CHART_FIELDS) out.push(...[].concat(field(name, kind, e)));
  return out;
}

const point = (e, withFont) => {
  const v = kid(e, 'value');
  const base = kid(v || { children: [] }, 'baseData')?.text ?? '0';
  const val = [...['itemKey', 'key', 'parentKey', 'leftKey', 'rightKey', 'extKey'].map((n) => T(n, '0')), E('title'), T('cacheKey', '0'), T('baseData', base)];
  if (withFont) val.push(fontNode('font', v ? kids(v, 'font') : []), E('picture'));
  const cc = kid(e, 'contentCacheItem') || { children: [] };
  const cache = [colorNode('mainColor', kids(cc, 'mainColor')), colorNode('secondColor', kids(cc, 'secondColor'))];
  if (withFont) cache.push(colorNode('backColor', kids(cc, 'backColor')), colorNode('textColor', kids(cc, 'textColor')));
  else cache.push(colorNode('hatchBetweenIntervalsColor', kids(cc, 'hatchBetweenIntervalsColor')));
  return [T('testMode', 'false'), E('value', val), E('contentCacheItem', cache), T('autoText', kid(e, 'autoText')?.text ?? 'false'), T('useValuesReverseBehavior', 'false')];
};

function timeScale(e) {
  const lvs = kids(e, 'levels');
  const level = (lv) => E('level', [T('measure', kid(lv, 'measure')?.text ?? 'Day'), T('interval', kid(lv, 'interval')?.text ?? '0'), T('show', kid(lv, 'show')?.text ?? 'false'),
    lineNode('line', kid(lv, 'line')), colorNode('scaleColor', kids(lv, 'scaleColor')), T('dayFormatRule', kid(lv, 'dayFormatRule')?.text ?? 'MonthDay'),
    kids(lv, 'format').length ? localizedNode('format', kids(lv, 'format')) : E('format'), E('labels', [T('ticks', '0')]),
    colorNode('backColor', kids(lv, 'backColor')), colorNode('textColor', kids(lv, 'textColor')), T('showPereodicalLabels', kid(lv, 'showPereodicalLabels')?.text ?? 'false')]);
  return E('timeScale', [T('placement', OMIT.placement), ...(lvs.length ? lvs : [{ children: [] }]).map(level), T('transparent', kid(e, 'transparent')?.text ?? 'false'),
    colorNode('backColor', kids(e, 'backColor')), colorNode('textColor', kids(e, 'textColor')), T('currentLevel', kid(e, 'currentLevel')?.text ?? '0')]);
}

/** Gantt fields after the chart object, in Configurator order. */
function ganttBody(e) {
  const t = (n, d) => T(n, kid(e, n)?.text ?? d);
  const out = [E('chart', chartBody(kid(e, 'chart') || { children: [] })), E('points', point(kid(e, 'points') || { children: [] }, true)),
    E('series', point(kid(e, 'series') || { children: [] }, false)), t('drawEmpty', 'false'), timeScale(kid(e, 'timeScale') || { children: [] }),
    t('keepScaleVariant', ''), t('fixedVariantMeasure', ''), t('fixedVariantInterval', '0'), t('autoFullInterval', 'false'), t('fullIntervalBegin', ''),
    t('fullIntervalEnd', ''), t('visualBegin', ''), t('intervalDrawType', OMIT.intervalDrawType)];
  // noneVariantChars is a double in EDT ("3.0"), an integer here.
  out.push(T('noneVariantChars', (kid(e, 'noneVariantChars')?.text ?? '0').replace(/\.0$/, '')), t('noneVariantMeasure', ''), t('verticalStretch', OMIT.verticalStretch),
    t('verticalScrollEnable', 'false'), t('showValueText', OMIT.showValueText), kids(e, 'extTitle').length ? localizedNode('extTitle', kids(e, 'extTitle')) : E('extTitle'),
    colorNode('outboundColor', kids(e, 'outboundColor')), backIntervalsNode(kid(e, 'backIntervals')),
    colorNode('linksColor', kids(e, 'linksColor')), lineNode('linksLine', kid(e, 'linksLine')), t('showPointsText', OMIT.showPointsText),
    t('showData', OMIT.showData), t('textPlacement', OMIT.textPlacement), t('intervalTextRepresentation', OMIT.intervalTextRepresentation));
  return out;
}

/** Elements / links of a dendrogram: the key counters are zero, EDT keeps the base data and the cache colors. */
function dendPoint(e, link) {
  const v = kid(e, 'value') || { children: [] };
  const val = [...['itemKey', 'key', 'parentKey', 'leftKey', 'rightKey', 'extKey'].map((n) => T(n, '0')), E('title'), T('cacheKey', '0'), T('baseData', kid(v, 'baseData')?.text ?? '0')];
  if (link) val.push(...['firstElementKey', 'secondElementKey', 'distance'].map((n) => T(n, kid(v, n)?.text ?? '0')));
  const cc = kid(e, 'contentCacheItem') || { children: [] };
  return [T('testMode', 'false'), E('value', val), E('contentCacheItem', [colorNode('mainColor', kids(cc, 'mainColor')), colorNode('secondColor', kids(cc, 'secondColor'))]),
    T('autoText', kid(e, 'autoText')?.text ?? 'false'), T('useValuesReverseBehavior', 'false')];
}

/** Dendrogram fields after the chart object, in Configurator order. */
function dendBody(e) {
  const t = (n, d) => T(n, kid(e, n)?.text ?? d);
  return [E('chart', chartBody(kid(e, 'chart') || { children: [] })), E('elements', dendPoint(kid(e, 'elements') || { children: [] }, false)),
    E('links', dendPoint(kid(e, 'links') || { children: [] }, true)), t('orientation', 'Top'), t('scaleType', ''), t('countElements', '0'),
    T('fixedMinWidthElement', (kid(e, 'fixedMinWidthElement')?.text ?? '0').replace(/\.0$/, '')), colorNode('lineColor', kids(e, 'lineColor')),
    lineNode('line', kid(e, 'line')), t('verticalLabels', 'false')];
}

/**
 * The newer dump writes ui values in the default namespace (`<style xmlns=ui xsi:type="ChartLineType">`, `<item xmlns=core>`);
 * the older one uses the `v8ui:` / `v8:` prefixes. Marks the nodes for render(): a name starting with `!` has no prefix.
 */
function modern(n, parent) {
  if (n.name === 'v8ui:style') return { ...n, name: '!style', attrs: [['xmlns', UI_NS], ...n.attrs.map(([k, v]) => [k, v.replace(/^v8ui:/, '')])] };
  // Only the series name is written so; titles and formats keep `v8:item`.
  if (n.name === 'v8:item' && parent === 'text') return { ...n, name: '!item', attrs: [['xmlns', CORE_NS]], children: n.children.map((c) => ({ ...c, name: `!${c.name.replace(/^v8:/, '')}` })) };
  return { ...n, children: n.children.map((c) => modern(c, n.name)) };
}

/** Does the model come from the newer dump? Style colors with a serializer prefix, or an untouched series without its name. */
function isModern(root) {
  const walk = (n) => (attrOf(n, 'type') === 'core:ColorRef' && /^d\d+p1:/.test(kid(n, 'color')?.text ?? '')) || n.children.some(walk);
  return walk(root);
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r\n/g, '\n');
const escAttr = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;').replace(/>/g, '&gt;').replace(/\r/g, '&#xD;').replace(/\n/g, '&#xA;').replace(/\t/g, '&#x9;');

/** Configurator lines of a node; names without a prefix get the chart namespace prefix. */
function render(n, pfx, indent, out) {
  if (!n) return;
  const name = n.name.startsWith('!') ? n.name.slice(1) : n.name.includes(':') ? n.name : `${pfx}:${n.name}`;
  const attrs = n.attrs.map(([k, v]) => ` ${k}="${escAttr(v)}"`).join('');
  if (!n.children.length) {
    out.push(n.text === undefined || n.text === '' ? `${indent}<${name}${attrs}/>` : `${indent}<${name}${attrs}>${esc(n.text)}</${name}>`);
    return;
  }
  out.push(`${indent}<${name}${attrs}>`);
  for (const c of n.children) render(c, pfx, `${indent}\t`, out);
  out.push(`${indent}</${name}>`);
}

/**
 * Raw `<Settings>` node for a chart file: `text` is the file, `kind` Chart | GanttChart, `depth` the
 * indent depth of the Settings element in Form.xml (the generated prefix is d<depth+1>p1).
 */
export function chartSettings(text, kind, depth) {
  const root = parseXml(text);
  const newer = isModern(root);
  MODERN = newer;
  TRENDS = kind === 'Chart' ? kids(root, 'trendLinesArray') : [];
  // The newer dump numbers the chart prefix from 1 whatever the depth.
  const pfx = newer ? 'd1p1' : `d${depth + 1}p1`;
  const body = kind === 'GanttChart' ? ganttBody(root) : kind === 'Dendrogram' ? dendBody(root) : chartBody(root);
  const lines = [];
  for (const n of body.flat()) render(newer ? modern(n) : n, pfx, '\t', lines);
  return { name: 'Settings', attrs: [[`xmlns:${pfx}`, NS], ['xsi:type', `${pfx}:${kind}`]], children: [], raw: lines };
}

/** Chart kind of an attribute extInfo type (`form:ChartExtInfo`), or null. */
export const chartKind = (xsi) => { const m = /^form:(Gantt)?ChartExtInfo$/.exec(xsi || ''); return m ? (m[1] ? 'GanttChart' : 'Chart') : xsi === 'form:DendrogramExtInfo' ? 'Dendrogram' : null; };
// attrOf is re-exported for callers that need the extInfo type.
export { attrOf };
