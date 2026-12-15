// Scheduled job schedule: Ext/Schedule.xml <-> Schedule.schedule.
import { parseXml } from '../v8-xml.mjs';
import { readFile } from './io.mjs';
import { el, serializeEdt } from './xml-write.mjs';
import { kids, kid, lc } from './shape.mjs';

const EDT_ATTRS = ['beginDate', 'endDate', 'daysRepeatPeriod', 'beginTime', 'endTime', 'completionTime',
  'completionInterval', 'repeatPeriodInDay', 'repeatPause', 'weeksPeriod', 'dayInMonth', 'weekDayInMonth'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Attributes in EDT order without the zero defaults; a daily schedule also drops the empty dates (EDT's import keeps
 * them in the schedule itself: 1446 of 1450 jobs of the imported configurations). */
function attrs(x, daily) {
  const m = new Map(x.attrs.map((a) => [lc(a.local), a.value]));
  return EDT_ATTRS.filter((n) => m.has(n) && m.get(n) !== '0'
    && !(daily && (n === 'beginDate' || n === 'endDate') && m.get(n) === '0001-01-01')
    && !(daily && n === 'weeksPeriod' && m.get(n) === '1'))
    .map((n) => [n, m.get(n)]);
}

function lists(x) {
  const out = [];
  const days = kid(x, 'WeekDays')?.text.trim();
  if (days) for (const d of days.split(/\s+/)) out.push(el('weekDays', [], [], DAYS[+d - 1]));
  const months = kid(x, 'Months')?.text.trim();
  if (months) for (const mo of months.split(/\s+/)) out.push(el('months', [], [], MONTHS[+mo - 1]));
  return out;
}

export function scheduleToEdt({ root, rel }) {
  const doc = parseXml(readFile(root, rel).toString('utf8'));
  const s = kid(doc, 'Schedule');
  const children = [
    ...lists(s),
    ...kids(s, 'DetailedDailySchedules').map((d) => el('dailySchedules', attrs(d, true), lists(d))),
  ];
  const node = el('schedule:Schedule', [['xmlns:schedule', 'http://g5.1c.ru/v8/dt/schedule'], ...attrs(s, false)], children);
  return serializeEdt(node);
}
