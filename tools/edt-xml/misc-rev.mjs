// EDT -> Configurator XML for the small formats: command interface, schedule,
// flowchart, style, additional indexes, htmldoc/scheme/geos templates.
// Each function takes { src, rel } (rel = EDT path under src) and returns [{ path, data }]
// with the path relative to the dump root.
// EDT-side reads go through edt-fs.mjs: the single-pass keep answers them from memory.
import fs from './edt-fs.mjs';
import path from 'node:path';
import { parseXml } from '../v8-xml.mjs';
import { serializeCfg, } from './rev-write.mjs';
import { el } from './xml-write.mjs';
import { kids, kid, attrOf } from './shape.mjs';
import { withoutKeep } from './io.mjs';

const BOM = Buffer.from([0xef, 0xbb, 0xbf]);
const VER = ['version', '2.20'];

const readText = (src, rel) => {
  // A keep comment (xml-keep.mjs) is no content of the resource.
  const t = withoutKeep(fs.readFileSync(path.join(src, ...rel.split('/')))).toString('utf8');
  return t.charCodeAt(0) === 0xfeff ? t.slice(1) : t;
};
const readEdt = (src, rel) => parseXml(readText(src, rel));
const txt = (n) => (n?.text ?? '');

/** Dump path of the Ext file next to an EDT resource: Configuration/ maps to the root. */
function extPath(rel, name) {
  const parts = rel.split('/');
  parts.pop();
  if (parts.length === 1 && parts[0] === 'Configuration') parts.pop();
  return [...parts, 'Ext', `${name}.xml`].join('/');
}

const out = (rel, name, root) => [{ path: extPath(rel, name), data: serializeCfg(root) }];

// ---- command interface ----

const CMI_NS = [['xmlns', 'http://v8.1c.ru/8.3/xcf/extrnprops'], ['xmlns:xr', 'http://v8.1c.ru/8.3/xcf/readable'],
  ['xmlns:xs', 'http://www.w3.org/2001/XMLSchema'], ['xmlns:xsi', 'http://www.w3.org/2001/XMLSchema-instance'], VER];

const leaf = (name, text, attrs) => el(name, attrs || [], [], text);
const cmd = (name, children) => el('Command', [['name', name]], children);

export function cmi({ src, rel }) {
  const doc = readEdt(src, rel);
  // Only the main section file keeps manual placement; every other file places automatically.
  const placement = rel.endsWith('/MainSectionCommandInterface.cmi') ? 'Manual' : 'Auto';
  const sections = [];
  const groupsSeen = [];
  for (const s of kids(doc)) {
    if (s.local === 'commandsVisibility') {
      sections.push(el('CommandsVisibility', [], kids(s, 'visibilityFragments').map((f) => {
        const v = kid(f, 'visible');
        const inner = [leaf('xr:Common', kid(v, 'common')?.text === 'true' ? 'true' : 'false')];
        for (const r of kids(v, 'for')) inner.push(leaf('xr:Value', kid(r, 'value')?.text === 'true' ? 'true' : 'false', [['name', txt(kid(r, 'role'))]]));
        return cmd(txt(kid(f, 'command')), [el('Visibility', [], inner)]);
      })));
    } else if (s.local === 'commandsPlacement') {
      sections.push(el('CommandsPlacement', [], kids(s, 'placementFragments').flatMap((f) => {
        const g = txt(kid(f, 'group'));
        return kids(f, 'commands').map((c) => cmd(c.text, [leaf('CommandGroup', g), leaf('Placement', placement)]));
      })));
    } else if (s.local === 'commandsOrder') {
      sections.push(el('CommandsOrder', [], kids(s, 'orderFragments').flatMap((f) => {
        const g = txt(kid(f, 'group'));
        if (!groupsSeen.includes(g)) groupsSeen.push(g);
        return kids(f, 'commands').map((c) => cmd(c.text, [leaf('CommandGroup', g)]));
      })));
    } else if (s.local === 'subsystemsVisibility') {
      sections.push(el('SubsystemsVisibility', [], kids(s, 'visibilityFragments').map((f) => {
        const v = kid(f, 'visible');
        const inner = [leaf('xr:Common', kid(v, 'common')?.text === 'true' ? 'true' : 'false')];
        for (const r of kids(v, 'for')) inner.push(leaf('xr:Value', kid(r, 'value')?.text === 'true' ? 'true' : 'false', [['name', txt(kid(r, 'role'))]]));
        return el('Subsystem', [['name', txt(kid(f, 'subsystem'))]], [el('Visibility', [], inner)]);
      })));
    } else if (s.local === 'subsystemsOrder') {
      sections.push(el('SubsystemsOrder', [], kids(s, 'subsystems').map((i) => leaf('Subsystem', i.text))));
    }
  }
  // GroupsOrder is the groups of CommandsOrder in order of first appearance; it follows the other sections.
  const hasOrder = sections.some((s) => s.name === 'CommandsOrder');
  if (hasOrder) sections.push(el('GroupsOrder', [], groupsSeen.map((g) => leaf('Group', g))));
  const name = rel.endsWith('MainSectionCommandInterface.cmi') ? 'MainSectionCommandInterface' : 'CommandInterface';
  return out(rel, name, el('CommandInterface', CMI_NS, sections));
}

// ---- schedule ----

const XML_ATTRS = ['BeginDate', 'EndDate', 'BeginTime', 'EndTime', 'CompletionTime', 'CompletionInterval',
  'RepeatPeriodInDay', 'RepeatPause', 'WeekDayInMonth', 'DayInMonth', 'WeeksPeriod', 'DaysRepeatPeriod'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Full attribute set in Configurator order; the zero defaults EDT drops come back. An empty date is 0001-01-01
 * in the schedule and in its daily schedules alike (Designer 8.3.27, formats 2.20-2.22); "0" fails XDTO on load. */
function scheduleAttrs(x, daily) {
  const m = new Map(x.attrs.map((a) => [a.local, a.value]));
  const dflt = (n) => {
    if (n.endsWith('Date')) return '0001-01-01';
    if (n.endsWith('Time')) return '00:00:00';
    if (n === 'WeeksPeriod' && daily) return '1';
    return '0';
  };
  return XML_ATTRS.map((n) => {
    const e = n.charAt(0).toLowerCase() + n.slice(1);
    return [n, m.has(e) ? m.get(e) : dflt(n)];
  });
}

function scheduleLists(x, names, list) {
  const key = (l) => (l === list ? l : l);
  const vals = kids(x, key(list)).map((n) => names.indexOf(n.text) + 1);
  return vals.join(' ');
}

const ENT_NS = [['xmlns', 'http://v8.1c.ru/8.3/xcf/extrnprops'], ['xmlns:ent', 'http://v8.1c.ru/8.1/data/enterprise'],
  ['xmlns:xs', 'http://www.w3.org/2001/XMLSchema'], ['xmlns:xsi', 'http://www.w3.org/2001/XMLSchema-instance'], VER];

const entList = (name, v) => el(`ent:${name}`, [], [], v || undefined);

export function schedule({ src, rel }) {
  const s = readEdt(src, rel);
  const body = (x) => [
    entList('WeekDays', scheduleLists(x, DAYS, 'weekDays')),
    entList('Months', scheduleLists(x, MONTHS, 'months')),
  ];
  const children = [
    ...body(s),
    ...kids(s, 'dailySchedules').map((d) => el('ent:DetailedDailySchedules', scheduleAttrs(d, true), body(d))),
  ];
  return out(rel, 'Schedule', el('JobSchedule', ENT_NS, [el('Schedule', scheduleAttrs(s, false), children)]));
}

// ---- schemes copied in their own dialect (flowchart, graphical and geographical schema) ----

function dialect({ src, rel }, name) {
  let t = readText(src, rel);
  // The root gets back the format version the Configurator writes.
  t = t.replace(/^(<[?]xml[^>]*[?]>\s*<\w[^>]*?)(\s*\/?>)/, '$1 version="2.20"$2');
  return [{ path: extPath(rel, name), data: Buffer.concat([BOM, Buffer.from(t, 'utf8')]) }];
}

export const flowchart = (a) => dialect(a, 'Flowchart');
export const templateScheme = (a) => dialect(a, 'Template');
export const templateGeos = (a) => dialect(a, 'Template');

// ---- html document template ----

export function templateHtmldoc({ src, rel }) {
  const doc = readEdt(src, rel);
  const root = el('Help', [['xmlns', 'http://v8.1c.ru/8.3/xcf/extrnprops'], ['xmlns:xs', 'http://www.w3.org/2001/XMLSchema'],
    ['xmlns:xsi', 'http://www.w3.org/2001/XMLSchema-instance'], VER],
  kids(doc, 'pages').map((p) => leaf('Page', attrOf(p, 'lang') ?? '')));
  return out(rel, 'Template', root);
}

// ---- additional indexes ----

export function aindex({ src, rel }) {
  const doc = readEdt(src, rel);
  const fields = (ix, from, to) => {
    const list = kids(ix, from);
    return list.length ? [el(to, [], list.map((f) => leaf('Field', txt(kid(f, 'path')))))] : [];
  };
  const items = kids(doc, 'indexes').map((ix) => el('AdditionalIndex', [['id', txt(kid(ix, 'id'))]], [
    leaf('Name', txt(kid(ix, 'name'))), leaf('Table', txt(kid(ix, 'table'))),
    ...fields(ix, 'indexedFields', 'IndexedFields'), ...fields(ix, 'additionalFields', 'AdditionalFields'),
  ]));
  return out(rel, 'AdditionalIndexes', el('AdditionalIndexes', [['xmlns', 'http://v8.1c.ru/8.3/xcf/extrnprops'],
    ['xmlns:v8', 'http://v8.1c.ru/8.1/data/core'], ['xmlns:xr', 'http://v8.1c.ru/8.3/xcf/readable'],
    ['xmlns:xs', 'http://www.w3.org/2001/XMLSchema'], ['xmlns:xsi', 'http://www.w3.org/2001/XMLSchema-instance'], VER], items));
}

// ---- style ----

const PREFIX = { Web: 'web', Style: 'style', Windows: 'win', System: 'sys', Palette: 'pal' };
const unref = (s) => {
  const i = s.indexOf('.');
  return i < 0 ? s : `${PREFIX[s.slice(0, i)] || s.slice(0, i)}:${s.slice(i + 1)}`;
};
const hex2 = (n) => Number(n).toString(16).toUpperCase().padStart(2, '0');

function colorText(c) {
  if (attrOf(c, 'type') === 'core:ColorDef') {
    const ch = (n) => hex2(txt(kid(c, n)) || 0);
    return `#${ch('red')}${ch('green')}${ch('blue')}`;
  }
  return unref(txt(kid(c, 'color')));
}

function fontNode(f) {
  const type = attrOf(f, 'type');
  const val = (n) => kid(f, n)?.text;
  if (type === 'core:FontRef') {
    const a = [['ref', unref(txt(kid(f, 'font')))]];
    for (const n of ['faceName', 'height']) if (val(n) !== undefined) a.push([n, n === 'height' ? val(n).replace(/\.0$/, '') : val(n)]);
    for (const n of ['bold', 'italic', 'underline', 'strikeout']) if (val(n) !== undefined) a.push([n, val(n)]);
    a.push(['kind', 'StyleItem']);
    if (val('scale') !== undefined) a.push(['scale', val('scale')]);
    return el('Font', a);
  }
  if (type === 'core:AutoFont') return el('Font', [['kind', 'AutoFont']]);
  const a = [];
  if (val('faceName') !== undefined) a.push(['faceName', val('faceName')]);
  if (val('height') !== undefined) a.push(['height', val('height').replace(/\.0$/, '')]);
  for (const n of ['bold', 'italic', 'underline', 'strikeout']) a.push([n, val(n) ?? 'false']);
  a.push(['kind', 'Absolute'], ['scale', val('scale') ?? '100']);
  return el('Font', a);
}

function styleItem(it) {
  const name = txt(kid(it, 'name'));
  const type = attrOf(it, 'type');
  let v;
  if (type === 'style:ColorStyleItem') v = leaf('Color', colorText(kid(it, 'color')));
  else if (type === 'style:FontStyleItem') v = fontNode(kid(it, 'font'));
  else if (type === 'style:BorderStyleItem') {
    const b = kid(it, 'border');
    if (attrOf(b, 'type') === 'core:BorderRef') v = el('Border', [['ref', unref(txt(kid(b, 'border')))]]);
    else {
      v = el('Border', [['width', txt(kid(b, 'width')) || '0']], [leaf('v8ui:style', txt(kid(b, 'style')) || 'WithoutBorder', [['xsi:type', 'v8ui:ControlBorderType']])]);
    }
  } else throw new Error(`style item ${name}: unknown type ${type}`);
  return el('Item', [['name', name]], [v]);
}

export function style({ src, rel }) {
  const doc = readEdt(src, rel);
  const ns = [['xmlns', 'http://v8.1c.ru/8.3/xcf/extrnprops'], ['xmlns:style', 'http://v8.1c.ru/8.1/data/ui/style'],
    ['xmlns:sys', 'http://v8.1c.ru/8.1/data/ui/fonts/system'], ['xmlns:v8ui', 'http://v8.1c.ru/8.1/data/ui'],
    ['xmlns:web', 'http://v8.1c.ru/8.1/data/ui/colors/web'], ['xmlns:win', 'http://v8.1c.ru/8.1/data/ui/colors/windows'],
    ['xmlns:xr', 'http://v8.1c.ru/8.3/xcf/readable'], ['xmlns:xs', 'http://www.w3.org/2001/XMLSchema'],
    ['xmlns:xsi', 'http://www.w3.org/2001/XMLSchema-instance'], VER];
  return out(rel, 'Style', el('Style', ns, kids(doc, 'items').map(styleItem)));
}

export const miscReverse = {
  cmi, schedule, flowchart, style, aindex,
  'template-htmldoc': templateHtmldoc, 'template-scheme': templateScheme, 'template-geos': templateGeos,
};
