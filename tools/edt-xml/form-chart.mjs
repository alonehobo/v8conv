// Form attributes of chart types (Chart, GanttChart): the chart model lives in its own EDT file
// `Attributes/<Attr>/ExtInfo/Chart.chart | GanttChart.chart` (an EMF model: renamed features,
// defaults omitted, core value objects). Mapping learned from the конфигурация А corpus (27 files).
import { el, serializeEdt } from './xml-write.mjs';
import { kids, kid, attrOf } from './shape.mjs';
import { colorDef, fontDef, borderDef } from './ui-values.mjs';

const NS = {
  Chart: [['xmlns:xsi', 'http://www.w3.org/2001/XMLSchema-instance'], ['xmlns:chart', 'http://g5.1c.ru/v8/dt/chart/model'], ['xmlns:core', 'http://g5.1c.ru/v8/dt/mcore']],
  GanttChart: [['xmlns:xsi', 'http://www.w3.org/2001/XMLSchema-instance'], ['xmlns:core', 'http://g5.1c.ru/v8/dt/mcore'], ['xmlns:ganttchart', 'http://g5.1c.ru/v8/dt/ganttchart/model']],
  Dendrogram: [['xmlns:xsi', 'http://www.w3.org/2001/XMLSchema-instance'], ['xmlns:core', 'http://g5.1c.ru/v8/dt/mcore'], ['xmlns:dendrogram', 'http://g5.1c.ru/v8/dt/dendrogram/model']],
};
const ROOT = { Chart: 'chart:Chart', GanttChart: 'ganttchart:GanttChart', Dendrogram: 'dendrogram:Dendrogram' };

/** Feature order inside the chart object (union of everything seen in EDT files). */
const CHART_ORDER = `seriesCurId pointsCurId isSeriesDesign realSeriesCount realSeriesData realExSeriesData realPointCount realPointData
isPointsDesign curSeries curPoint chartType circleLabelType labelsDelimiter labelsLocation lbFormat lbpFormat labelsColor
labelsFont transparentLabelsBkg labelsBkgColor labelsBorder circleExpandMode title isShowTitle isShowLegend ttlBorder
ttlBorderColor lgBorder lgBorderColor chBorder chBorderColor transparent bkgColor isTrnspTtl ttlColor isTrnspLeg legColor
isTrnspCh chColor ttlTxtColor legTxtColor chTxtColor ttlFont legFont chFont isShowScale isShowScaleVL isShowSeriesScale
isShowPointsScale isShowValuesScale vsFormat xLabelsOrientation scaleLine scaleColor isAutoSeriesName isAutoPointName maxMode
maxSeries maxSeriesPrc spaceMode baseVal isOutline isLight hideBaseVal dtVerLines dtHorLines dtHAlign dtKeys paletteKind
legendScrollEnable surfaceColor gaugeQualityBands endGaugeAngle gaugeThickness gaugeLabelsLocation gaugeBushThickness
gaugeBushColor autoMaxValue autoMinValue elementsIsInit titleIsInit legendIsInit chartIsInit elementsChart elementsLegend
elementsTitle borderColor border autoTransposition splineMode splineStrain translucenceMode funnelNeckHeightPercent
funnelNeckWidthPercent funnelGapSumPercent multiStageLinkLine multiStageLinkColor animation rebuildTime valuesAxis pointsAxis
bubbleSizeValueSource bubbleSizeCommonSeries bubbleSizing minBubbleSize maxBubbleSize pointsConnection pointsScale
valuesScale seriesScale trendLinesArray colorPaletteDescription referenceBandsColorPaletteDescription valuesReferenceLines
pointsReferenceLines valuesReferenceBands pointsReferenceBands innerRadiusDonutChart selectionMode valuesToolTipShowMode
pointsDropLinesShowMode valuesDropLinesShowMode legendPlacement plotAreaPlacement titleAreaPlacement additionalValuesScale
additionalValuesAxis`.split(/\s+/);

const ORDERS = {
  chart: CHART_ORDER,
  Settings: CHART_ORDER,
  scale: 'showTitle titleTextSource titleText titleArea titlePlacement gridLinesShowMode gridLine labelColor labelFont scaleLabelLocation labelOrientation labelFormat maxLabelRows labelAngle scaleLine scaleLocation scaleMarkLocation showInChart'.split(' '),
  titleArea: 'location font transparent border marker orientation'.split(' '),
  properties: 'id valInfo color line marker text strIsChanged key'.split(' '),
  realPointData: 'id valInfo marker text strIsChanged color line key'.split(' '),
  font: 'font faceName height bold italic underline strikeout scale'.split(' '),
};

const SCALES = new Set(['pointsScale', 'valuesScale', 'seriesScale', 'additionalValuesScale']);
const RECTS = new Set(['elementsChart', 'elementsLegend', 'elementsTitle']);
const DOUBLES = new Set(['funnelNeckHeightPercent', 'funnelNeckWidthPercent', 'funnelGapSumPercent', 'noneVariantChars', 'fixedMinWidthElement']);
/** XML elements EDT has no feature for (or recomputes). */
const DROP = new Set(['realDataItems', 'valuesAxis', 'pointsAxis', 'additionalValuesAxis', 'dataSourceDescription', 'isDataSourceMode']);
/** Enum values equal to the EMF default are not written. */
const OMIT = {
  animation: 'Auto', chart3Dcrd: 'SouthWest', circleExpandMode: 'None', circleLabelType: 'None', gaugeValuesPresentation: 'Needle',
  labelsLocation: 'Edge', maxMode: 'NotDefined', paletteKind: 'Palette8', chartType: 'Line', radarScaleType: 'Circle', intervalDrawType: 'Flat',
  intervalTextRepresentation: 'Auto', showData: 'Auto', showPointsText: 'Auto', showValueText: 'None', textPlacement: 'Auto',
  verticalStretch: 'None', placement: 'Top', colorPalette: 'Palette8', isRandomizedNewValues: 'true',
  xLabelsOrientation: 'Horizontal', orientation: 'Top', dayFormatRule: 'MonthDay',
};
/** Scale label orientation: Horizontal is the EMF default; an absent element becomes Auto (see fillChart). */
const HIDDEN = Symbol('hidden');
const KEEP_ZERO = new Set(['baseVal', 'minBubbleSize']);
const RENAME = { level: 'levels' };

const text = (name, v) => el(name, [], [], v);
const typed = (name, type, children) => el(name, [['xsi:type', type]], children || []);
const asFeature = (name, v) => ({ ...v, name });

// `dNp1:Name` is a style color of the style namespace the serializer declares on the element itself.
// A style color written by id (`0:<uuid>`, ДО КОРП) is a color reference too.
const isColorText = (t) => /^(#[0-9A-Fa-f]{6}|auto|(style|web|win|sys|pal):[\p{L}\p{N}_.]+|d\d+p1:\w+|\d+:[0-9a-f]{8}-[0-9a-f-]{27})$/u.test(t);
const isStyleRef = (t) => /^(d\d+p1:\w+|\d+:[0-9a-f]{8}-[0-9a-f-]{27})$/.test(t);
const typeName = (t) => (t || '').replace(/^.*:/, '');
const sortBy = (list, order) => {
  if (!order) return list;
  const idx = (n) => { const i = order.indexOf(n); return i < 0 ? order.length : i; };
  return list.map((e, i) => [e, i]).sort((a, b) => idx(a[0].name) - idx(b[0].name) || a[1] - b[1]).map(([e]) => e);
};

/** The platform's own name of a series in the Russian configuration language (`#` language, default text): EDT keeps no feature for it. */
export const AUTO_SERIES_TEXT = 'Сводная';
const isAutoText = (x) => { const it = kids(x, 'item'); return it.length === 1 && kid(it[0], 'lang')?.text === '#' && kid(it[0], 'content')?.text === AUTO_SERIES_TEXT; };

/** v8:item list -> repeated <name><key>lang</key><value>text</value></name>. */
const localized = (name, x) => kids(x, 'item').map((it) => el(name, [], [text('key', kid(it, 'lang')?.text ?? ''), text('value', kid(it, 'content')?.text ?? '')]));

function color(name, x) {
  const t = x.text ?? '';
  if (t === 'auto' || t === '') return null;
  // The style reference keeps its generated prefix (the file does not declare it).
  if (isStyleRef(t)) return el(name, [['xsi:type', 'core:ColorRef']], [text('color', t)]);
  return asFeature(name, colorDef(t));
}

function line(name, x) {
  const ch = [];
  const w = attrOf(x, 'width');
  if (w && w !== '0') ch.push(text('width', w));
  const st = kid(x, 'style')?.text;
  if (st && st !== 'None') ch.push(text('style', st));
  if (attrOf(x, 'gap') === 'true') ch.push(text('gap', 'true'));
  return el(name, [], ch);
}

function convLeaf(x, parent) {
  const n = x.local;
  const raw = x.text ?? '';
  if (/color$/i.test(n) && isColorText(raw)) return color(n, x) || [];
  if (DOUBLES.has(n)) {
    if (!raw || Number(raw) === 0) return [];
    return text(n, raw.includes('.') ? raw : `${raw}.0`);
  }
  if (RECTS.has(parent)) return text(n, raw);
  if (n === 'labelOrientation' && raw === 'Horizontal' && SCALES.has(parent)) return { ...text(n, raw), [HIDDEN]: true };
  if (!raw) return [];
  if (raw === 'false') return [];
  if (raw === '0' && !KEEP_ZERO.has(n)) return [];
  if (OMIT[n] === raw) return [];
  if (n === 'marker' && raw === 'None' && parent === 'properties') return [];
  return text(n, raw);
}

function convRecord(x, parentKey) {
  const n = x.local;
  const out = [];
  for (const c of x.children) out.push(...[].concat(conv(c, n)));
  return sortBy(out, ORDERS[SCALES.has(n) ? 'scale' : n] || ORDERS[parentKey === 'timeScale' ? '' : '']);
}

/** One XML element -> list of EDT elements (usually 0 or 1). */
function conv(x, parent) {
  const n = x.local;
  if (DROP.has(n)) return [];
  const name = RENAME[n] && parent === 'timeScale' ? RENAME[n] : n;
  const items = kids(x, 'item');
  if (items.length && items.length === x.children.length) return localized(name, x);
  const type = attrOf(x, 'type');
  if (attrOf(x, 'kind') || attrOf(x, 'ref')) return asFeature(name, fontDef(x));
  if (type === 'v8ui:Font') return asFeature(name, fontDef(x));
  const st = kid(x, 'style');
  // The style element is in the ui namespace, written with a prefix or as the default namespace.
  const stType = st && typeName(attrOf(st, 'type'));
  if (stType === 'ControlBorderType') return asFeature(name, borderDef(x));
  if (stType === 'ChartLineType') return line(name, x);
  if (n === 'referenceLine') return refLine(x);
  if (n === 'realExSeriesData' || n === 'realSeriesData') return el(name, [], [el('properties', [], seriesProps(x))]);
  if (n === 'realPointData') return el(name, [], sortBy(seriesProps(x), ORDERS.realPointData));
  if (n === 'value' && parent === 'points') return el(name, [], sortBy(convChildren(x, n), ['baseData', 'font']));
  if (!x.children.length) {
    if (x.attrs.some((a) => !a.name.startsWith('xmlns') && !['nil', 'type'].includes(a.local))) return el(name, [], []);
    return convLeaf(x, parent);
  }
  return el(name, [], sortBy(convChildren(x, n), orderFor(n)));
}

/** referenceLine of valuesReferenceLines/pointsReferenceLines -> chartReferenceLine. */
function refLine(x) {
  const out = [];
  for (const c of x.children) {
    if (c.local === 'value') out.push(el('value', [['xsi:type', 'core:NumberValue']], [text('value', c.text ?? '')]));
    else if (c.local === 'semitransparencyPercent') out.push(el(c.local, [['xsi:type', 'core:NumberValue']], [text('value', c.text ?? '0')]));
    else out.push(...[].concat(conv(c, 'referenceLine')));
  }
  const la = out.find((e) => e.name === 'labelArea');
  if (la) {
    for (const d of SCALE_AREA()) if (!la.children.some((e) => e.name === d.name)) la.children.push(d);
    la.children = sortBy(la.children, ORDERS.titleArea);
  }
  out.push(typed('details', 'core:UndefinedValue'));
  return el('chartReferenceLine', [], sortBy(out, ['value', 'labelArea', 'line', 'semitransparencyPercent', 'details']));
}

const orderFor = (n) => (SCALES.has(n) ? ORDERS.scale : ORDERS[n]);
const convChildren = (x, n) => x.children.flatMap((c) => [].concat(conv(c, n)));

/** Trend lines live at chart level (trendLinesArray), keyed by the series id; collected while the series are converted. */
let TRENDS = [];
function trendLine(x, seriesId) {
  const ch = [];
  const ln = kid(x, 'line');
  ch.push(ln ? line('line', ln) : el('line', [], [text('width', '1'), text('style', 'Solid')]));
  for (const c of x.children) if (c.local !== 'line') ch.push(...[].concat(conv(c, 'trendline')));
  if (!ch.some((e) => e.name === 'marker')) ch.push(text('marker', 'Auto'));
  const ea = ch.find((e) => e.name === 'equationArea');
  if (ea) {
    for (const d of SCALE_AREA()) if (!ea.children.some((e) => e.name === d.name)) ea.children.push(d);
    ea.children = sortBy(ea.children, ORDERS.titleArea);
  }
  return el('trendLinesArray', [], [text('seriesId', seriesId), el('line', [], sortBy(ch, ['line', 'factor', 'color', 'showInLegend', 'showEquation', 'marker', 'equationArea']))]);
}

/** realSeriesData / realExSeriesData / realPointData: EDT adds the undefined valInfo and key objects. */
function seriesProps(x) {
  // An untouched series (automatic color and marker) carries the platform's own name; of the two dump generations
  // only the newer one (ui values written in the default namespace, no `v8ui:` prefix) loses that text in EDT.
  const plain = kid(kid(x, 'line') || { children: [] }, 'style')?.prefix === '' && kid(x, 'color')?.text === 'auto' && kid(x, 'marker')?.text === 'Auto' && kid(x, 'text') && isAutoText(kid(x, 'text'));
  const tl = kid(x, 'trendline');
  if (tl) TRENDS.push(trendLine(tl, kid(x, 'id')?.text ?? '0'));
  const ch = [...x.children.filter((c) => !(plain && c === kid(x, 'text')) && c !== tl).flatMap((c) => [].concat(conv(c, 'properties'))), typed('valInfo', 'core:UndefinedValue'), typed('key', 'core:UndefinedValue')];
  return sortBy(ch, ORDERS.properties);
}

const SCALE_AREA = () => [text('location', 'Auto'), text('transparent', 'true'), el('border', [['xsi:type', 'core:BorderDef']], [text('width', '1')]), text('marker', 'Auto'), text('orientation', 'Auto')];

/** Add the objects EDT always creates when the XML has no counterpart. */
function fillChart(ch) {
  const has = (n) => ch.some((e) => e.name === n);
  const add = (e) => { if (!has(e.name)) ch.push(e); };
  // Observed: a pie chart always keeps the points scale on, whatever the XML says.
  if (ch.find((e) => e.name === 'chartType')?.text === 'Pie') add(text('isShowPointsScale', 'true'));
  add(text('isShowValuesScale', 'true'));
  add(el('realExSeriesData', [], [el('properties', [], [text('id', '1'), typed('valInfo', 'core:UndefinedValue'), el('line', [], [text('width', '2'), text('style', 'Solid')]), text('marker', 'Auto'), typed('key', 'core:UndefinedValue')])]));
  const axis = (n) => el(n, [], [el('interval', [], [text('leftIsNum', 'true'), text('rightIsNum', 'true')])]);
  add(axis('valuesAxis')); add(axis('pointsAxis')); add(axis('additionalValuesAxis'));
  add(text('bubbleSizeValueSource', 'NextSeries')); add(text('bubbleSizeCommonSeries', '-2')); add(text('bubbleSizing', 'IncreaseArea'));
  add(text('translucenceMode', 'Auto'));
  add(el('colorPaletteDescription', [], [text('colorPalette', 'Auto')]));
  add(el('referenceBandsColorPaletteDescription', [], [text('colorPalette', 'Auto')]));
  for (const n of ['valuesReferenceLines', 'pointsReferenceLines', 'valuesReferenceBands', 'pointsReferenceBands']) add(el(n, [], []));
  for (const n of SCALES) {
    let sc = ch.find((e) => e.name === n);
    if (!sc) { sc = el(n, [], []); ch.push(sc); }
    const sh = (m) => sc.children.some((e) => e.name === m);
    const hid = sc.children.some((e) => e[HIDDEN]);
    let ta = sc.children.find((e) => e.name === 'titleArea');
    if (!ta) { ta = el('titleArea', [], []); sc.children.push(ta); }
    const have = (m) => ta.children.some((e) => e.name === m);
    const defaults = SCALE_AREA();
    for (const d of defaults) if (!have(d.name)) ta.children.push(d);
    ta.children = sortBy(ta.children, ORDERS.titleArea);
    if (!sh('titlePlacement')) sc.children.push(text('titlePlacement', 'SpecialArea'));
    if (!sh('labelOrientation') && !hid) sc.children.push(text('labelOrientation', 'Auto'));
    sc.children = sortBy(sc.children.filter((e) => !e[HIDDEN]), ORDERS.scale);
  }
  return sortBy(ch, CHART_ORDER);
}

/** Converted children of the chart object (`Chart` settings itself or the `chart` of a Gantt chart). */
function chartObject(x) {
  TRENDS = [];
  const ch = sortBy(convChildren(x, 'Settings'), CHART_ORDER);
  ch.push(...TRENDS);
  return fillChart(ch);
}

/** EMF model element of one Settings node (parsed XML). `kind`: Chart | GanttChart. */
export function chartModel(settings, kind) {
  let children;
  if (kind === 'Chart') children = chartObject(settings);
  else {
    children = [];
    for (const c of settings.children) {
      if (c.local === 'chart') children.push(el('chart', [], chartObject(c)));
      else children.push(...[].concat(conv(c, 'Settings')));
    }
  }
  return el(ROOT[kind], NS[kind], children);
}

/** Chart files of one form: [{ path, data }], path relative to the form folder. */
export function chartFiles(formXml) {
  const out = [];
  const attrs = kid(formXml, 'Attributes');
  for (const a of attrs ? kids(attrs, 'Attribute') : []) {
    const s = kid(a, 'Settings');
    const t = s && attrOf(s, 'type');
    const m = t && /:(Chart|GanttChart|Dendrogram)$/.exec(t);
    if (!m) continue;
    out.push({ path: `Attributes/${attrOf(a, 'name')}/ExtInfo/${m[1]}.chart`, data: serializeEdt(chartModel(s, m[1])) });
  }
  return out;
}
