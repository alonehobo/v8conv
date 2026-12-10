// The ~ mark of an unresolved data path (form-rev): the Configurator writes `~Список.Поле` for a path it cannot
// resolve, EDT keeps the path without the mark. For a dynamic list the path is resolved here as the dump does it:
// against the fields its query selects, or, with a main table, the fields of that table (its own and standard).
// Other heads (object attributes, value tables) are written as resolved: their misses are rare in the dumps.
// EDT-side reads go through edt-fs.mjs: the single-pass keep answers them from memory.
import fs from './edt-fs.mjs';
import path from 'node:path';

const W = '[\\wА-Яа-яЁё]';
/** Standard fields by kind, English and Russian in pairs (the table of tools/v8-form-paths.mjs, with registers). */
const STD = {
  Catalog: 'Ref Ссылка DeletionMark ПометкаУдаления Predefined Предопределенный PredefinedDataName ИмяПредопределенныхДанных Code Код Description Наименование Owner Владелец Parent Родитель IsFolder ЭтоГруппа',
  Document: 'Ref Ссылка DeletionMark ПометкаУдаления Date Дата Number Номер Posted Проведен',
  Enum: 'Ref Ссылка Order Порядок',
  ChartOfCharacteristicTypes: 'Ref Ссылка DeletionMark ПометкаУдаления Predefined Предопределенный PredefinedDataName ИмяПредопределенныхДанных Code Код Description Наименование Parent Родитель IsFolder ЭтоГруппа ValueType ТипЗначения',
  ChartOfAccounts: 'Ref Ссылка DeletionMark ПометкаУдаления Predefined Предопределенный PredefinedDataName ИмяПредопределенныхДанных Code Код Description Наименование Parent Родитель Order Порядок Type Вид OffBalance Забалансовый',
  ChartOfCalculationTypes: 'Ref Ссылка DeletionMark ПометкаУдаления Predefined Предопределенный PredefinedDataName ИмяПредопределенныхДанных Code Код Description Наименование ActionPeriodIsBasic ПериодДействияБазовый',
  ExchangePlan: 'Ref Ссылка DeletionMark ПометкаУдаления Code Код Description Наименование SentNo НомерОтправленного ReceivedNo НомерПринятого ThisNode ЭтотУзел',
  BusinessProcess: 'Ref Ссылка DeletionMark ПометкаУдаления Date Дата Number Номер Started Стартован Completed Завершен HeadTask ВедущаяЗадача',
  Task: 'Ref Ссылка DeletionMark ПометкаУдаления Date Дата Number Номер Executed Выполнена Description Наименование BusinessProcess БизнесПроцесс RoutePoint ТочкаМаршрута',
  DocumentJournal: 'Ref Ссылка Type Тип Date Дата Number Номер Posted Проведен DeletionMark ПометкаУдаления',
  InformationRegister: 'Period Период Recorder Регистратор LineNumber НомерСтроки Active Активность',
  AccumulationRegister: 'Period Период Recorder Регистратор LineNumber НомерСтроки Active Активность RecordType ВидДвижения',
  AccountingRegister: 'Period Период Recorder Регистратор LineNumber НомерСтроки Active Активность Account Счет AccountDr СчетДт AccountCr СчетКт PeriodAdjustment УточнениеПериода',
  CalculationRegister: 'Recorder Регистратор LineNumber НомерСтроки Active Активность CalculationType ВидРасчета RegistrationPeriod ПериодРегистрации ReversingEntry Сторно ActionPeriod ПериодДействия BegOfActionPeriod ПериодДействияНачало EndOfActionPeriod ПериодДействияКонец BegOfBasePeriod БазовыйПериодНачало EndOfBasePeriod БазовыйПериодКонец',
};
// Objects with references keep a data version too.
for (const k of ['Catalog', 'Document', 'ChartOfCharacteristicTypes', 'ChartOfAccounts', 'ChartOfCalculationTypes', 'ExchangePlan', 'BusinessProcess', 'Task']) STD[k] += ' DataVersion ВерсияДанных';
const FOLDER = {
  Catalog: 'Catalogs', Document: 'Documents', Enum: 'Enums', ChartOfCharacteristicTypes: 'ChartsOfCharacteristicTypes',
  ChartOfAccounts: 'ChartsOfAccounts', ChartOfCalculationTypes: 'ChartsOfCalculationTypes', ExchangePlan: 'ExchangePlans',
  BusinessProcess: 'BusinessProcesses', Task: 'Tasks', DocumentJournal: 'DocumentJournals', InformationRegister: 'InformationRegisters',
  AccumulationRegister: 'AccumulationRegisters', AccountingRegister: 'AccountingRegisters', CalculationRegister: 'CalculationRegisters',
};
/** Table kinds of the query language, Russian and English (lower case) -> kind. */
const KIND = {};
for (const [k, ru] of Object.entries({
  Catalog: 'Справочник', Document: 'Документ', Enum: 'Перечисление', ChartOfCharacteristicTypes: 'ПланВидовХарактеристик',
  ChartOfAccounts: 'ПланСчетов', ChartOfCalculationTypes: 'ПланВидовРасчета', ExchangePlan: 'ПланОбмена',
  BusinessProcess: 'БизнесПроцесс', Task: 'Задача', DocumentJournal: 'ЖурналДокументов', InformationRegister: 'РегистрСведений',
  AccumulationRegister: 'РегистрНакопления', AccountingRegister: 'РегистрБухгалтерии', CalculationRegister: 'РегистрРасчета',
})) { KIND[k.toLowerCase()] = k; KIND[ru.toLowerCase()] = k; }
/** Fields a query may take from a table that a list does not show: the presentation, the point in time, standard tables. */
const QUERY_ONLY = new Set(['presentation', 'представление', 'pointintime', 'моментвремени',
  // Standard tabular sections of charts of accounts and of calculation types.
  'extdimensiontypes', 'видысубконто', 'basecalculationtypes', 'базовыевидырасчета', 'leadingcalculationtypes',
  'ведущиевидырасчета', 'displacingcalculationtypes', 'вытесняющиевидырасчета']);
/** Fields of every list with a main table. */
const LIST_ALL = new Set(['defaultpicture', 'стандартнаякартинка']);
// Service fields of the main table a list with its own query adds when the query does not select them: the key and
// what the default picture and the hierarchy need (ПисьмоОбменСБанками.Ref, РаботаСНоменклатурой.IsFolder).
const SERVICE = new Set(['ref', 'ссылка', 'deletionmark', 'пометкаудаления', 'isfolder', 'этогруппа', 'posted', 'проведен', 'owner', 'владелец']);
// Properties of the dynamic list itself, not fields of its rows: always resolved.
const LIST_PROPS = new Set(['filter', 'отбор', 'order', 'порядок', 'group', 'группировка', 'parameters', 'параметры',
  'conditionalappearance', 'условноеоформление', 'settingscomposer', 'компоновщикнастроек']);
/** A standard field in the other language: Ref <-> Ссылка (lower case). */
const PAIR = new Map();
for (const v of Object.values(STD)) {
  const w = v.toLowerCase().split(' ');
  for (let i = 0; i + 1 < w.length; i += 2) { PAIR.set(w[i], w[i + 1]); PAIR.set(w[i + 1], w[i]); }
}
/**
 * The other spelling of a field name: a standard field in the other language, and the debit and credit sides of an
 * accounting register (КоличествоDr -> количестводт, ExtDimensionDr1 -> субконтодт1, ВидСубконтоКт2 -> extdimensiontypecr2).
 */
/** The Russian name of a standard field by its English one, as STD writes them. */
const RU_STD = new Map();
for (const v of Object.values(STD)) { const w = v.split(' '); for (let i = 0; i + 1 < w.length; i += 2) RU_STD.set(w[i], w[i + 1]); }

function otherName(f) {
  if (PAIR.has(f)) return PAIR.get(f);
  let m = /^(extdimensiontype|extdimension)(dr|cr)?(\d)$/.exec(f);
  if (m) return `${m[1] === 'extdimension' ? 'субконто' : 'видсубконто'}${m[2] ? (m[2] === 'dr' ? 'дт' : 'кт') : ''}${m[3]}`;
  m = /^(видсубконто|субконто)(дт|кт)?(\d)$/.exec(f);
  if (m) return `${m[1] === 'субконто' ? 'extdimension' : 'extdimensiontype'}${m[2] ? (m[2] === 'дт' ? 'dr' : 'cr') : ''}${m[3]}`;
  m = /^(.+)(dr|cr)$/.exec(f);
  if (m) return `${m[1]}${m[2] === 'dr' ? 'дт' : 'кт'}`;
  m = /^(.+)(дт|кт)$/.exec(f);
  if (m) return `${m[1]}${m[2] === 'дт' ? 'dr' : 'cr'}`;
  return undefined;
}

const commonCache = new Map();
/**
 * Common attributes of the project: name, whether they apply by default (autoUse, Use when absent) and the use of each
 * object in their content (Use, DontUse; Auto when absent).
 */
function commonAttributes(src) {
  if (!commonCache.has(src)) {
    const d = path.join(src, 'CommonAttributes');
    const out = [];
    for (const n of fs.existsSync(d) ? fs.readdirSync(d) : []) {
      const f = path.join(d, n, `${n}.mdo`);
      if (!fs.existsSync(f)) continue;
      const t = fs.readFileSync(f, 'utf8');
      const use = new Map();
      for (const m of t.matchAll(/<content>\s*<metadata>([^<]+)<\/metadata>(?:\s*<use>([^<]+)<\/use>)?/g)) use.set(m[1], m[2] || 'Auto');
      out.push({ name: n.toLowerCase(), auto: !/<autoUse>DontUse</.test(t), use });
    }
    commonCache.set(src, out);
  }
  return commonCache.get(src);
}
/** Whether a common attribute is a field of the object `Kind.Name`. */
const appliesTo = (c, object) => {
  const u = c.use.get(object) ?? 'Auto';
  return u === 'Use' || (u === 'Auto' && c.auto);
};

const tableCache = new Map();
/** Lower-case field names of a main table `Kind.Name[.Virtual]` of the project, or null when it is not known. */
function tableFields(src, table) {
  const k = `${src}|${table}`;
  if (tableCache.has(k)) return tableCache.get(k);
  const [kind, name] = table.split('.');
  let out = null;
  const file = FOLDER[kind] && path.join(src, FOLDER[kind], name, `${name}.mdo`);
  if (file && fs.existsSync(file)) {
    const t = fs.readFileSync(file, 'utf8');
    out = new Set(STD[kind].toLowerCase().split(' '));
    out.std = new Set(out);
    // Standard fields the object's properties switch off: a code or a description of zero length, no owners, no
    // hierarchy, a hierarchy of items without folders.
    const top = (tag) => new RegExp(`\\n {2}<${tag}>([^<]*)<`).exec(t)?.[1];
    const drop = (...w) => { for (const x of w) out.delete(x); };
    if (/^(Catalog|ChartOfCharacteristicTypes|ChartOfAccounts|ChartOfCalculationTypes|ExchangePlan)$/.test(kind)) {
      if (!+(top('codeLength') || 0)) drop('code', 'код');
      if (!+(top('descriptionLength') || 0)) drop('description', 'наименование');
    }
    if (kind === 'Catalog' && !/\n {2}<owners>/.test(t)) drop('owner', 'владелец');
    // Standard attributes the object lists by name that the table above lacks (ExchangeDate of an exchange plan).
    for (const m of t.matchAll(/\n {2}<standardAttributes>\s*(?:<[^n][^>]*>[^<]*<\/[^>]+>\s*)*<name>(\w+)<\/name>/g)) {
      if (!PAIR.has(m[1].toLowerCase())) out.add(m[1].toLowerCase());
    }
    // A register without periodicity has no period.
    if (kind === 'InformationRegister' && (top('informationRegisterPeriodicity') || 'Nonperiodical') === 'Nonperiodical') drop('period', 'период');
    if (/^(Catalog|ChartOfCharacteristicTypes)$/.test(kind)) {
      if (top('hierarchical') !== 'true') drop('parent', 'родитель', 'isfolder', 'этогруппа');
      else if (top('hierarchyType') === 'HierarchyOfItems') drop('isfolder', 'этогруппа');
    }
    for (const c of commonAttributes(src)) if (appliesTo(c, `${kind}.${name}`)) out.add(c.name);
    // The default picture of a row; a list of enumeration values has none.
    if (kind !== 'Enum') for (const x of LIST_ALL) out.add(x);
    // Top-level members only (two spaces in): attributes, dimensions, resources, columns of a journal; a list has
    // no field for a tabular section.
    const hidden = new Set();
    // Reference types of each member (a single type only): a path through the field reaches that object's fields.
    const types = out.types = new Map();
    // A borrowed object lists only what it borrows: a field missing there may still be the base's.
    out.adopted = /\n {2}<objectBelonging>Adopted</.test(t);
    const re = /\n {2}<(attributes|dimensions|resources|columns|accountingFlags|addressingAttributes)(?: [^>]*)?>\s*<name>([^<]+)<\/name>/g;
    for (const m of t.matchAll(re)) {
      const n = m[2].toLowerCase();
      // A field in password mode is not shown by a list (НастройкиОбменаСЭТП.Пароль); a query may still select it.
      const end = t.indexOf('\n  <', m.index + m[0].length);
      const body = t.slice(m.index, end < 0 ? undefined : end);
      if (/\n {4}<passwordMode>true</.test(body)) { hidden.add(n); continue; }
      out.add(n);
      const ty = [...body.matchAll(/\n {6}<types>([^<]+)<\/types>/g)].map((x) => x[1]);
      if (ty.length === 1) types.set(n, ty[0]);
      // A register with correspondence splits dimensions and resources into the debit and the credit side.
      if (kind === 'AccountingRegister' && m[1] !== 'attributes') for (const x of ['dr', 'cr', 'дт', 'кт']) out.add(n + x);
    }
    // Tabular sections: no field of a list, but a query may select them.
    out.hidden = hidden;
    out.tabular = new Set([...t.matchAll(/\n {2}<tabularSections[^>]*>[\s\S]*?\n {4}<name>([^<]+)<\/name>/g)].map((m) => m[1].toLowerCase()));
    // The key of a row of an independent information register (its period and dimensions): a list with its own
    // query keeps these fields even when the query does not select them.
    const keys = out.keys = new Set();
    if (kind === 'InformationRegister' && top('writeMode') !== 'RecorderSubordinate') {
      if ((top('informationRegisterPeriodicity') || 'Nonperiodical') !== 'Nonperiodical') keys.add('period').add('период');
      for (const m of t.matchAll(/\n {2}<dimensions[^>]*>\s*<name>([^<]+)<\/name>/g)) keys.add(m[1].toLowerCase());
    }
    if (kind === 'AccountingRegister') {
      for (let i = 1; i <= 9; i++) {
        for (const x of ['ExtDimensionDr', 'ExtDimensionCr', 'ExtDimension', 'СубконтоДт', 'СубконтоКт', 'Субконто',
          'ExtDimensionTypeDr', 'ExtDimensionTypeCr', 'ВидСубконтоДт', 'ВидСубконтоКт']) out.add(`${x}${i}`.toLowerCase());
      }
    }
  }
  tableCache.set(k, out);
  return out;
}

/** Select-list aliases of the list's query (lower case), `star` when it selects `*`; null if unreadable. */
export function queryFields(text) {
  let all = text.replace(/\/\/[^\n]*/g, ' ').replace(/"(?:[^"]|"")*"/g, '""');
  // Data composition extensions in braces ({ВЫБРАТЬ ...}, {ГДЕ ...}) add no field of the select list.
  for (let prev; prev !== all;) { prev = all; all = all.replace(/\{[^{}]*\}/g, ' '); }
  // A package: the list shows its last query that fills no temporary table.
  const into = new RegExp(`(?<!${W})(поместить|into)(?!${W})`, 'i');
  // УНИЧТОЖИТЬ ВТ (DROP) at the end of a package selects nothing.
  const drop = new RegExp(`^\\s*(уничтожить|drop)(?!${W})`, 'i');
  const parts = all.split(';').filter((x) => x.trim() && !drop.test(x));
  const t = [...parts].reverse().find((x) => !into.test(x)) ?? all;
  const sel = new RegExp(`(?<!${W})(выбрать|select)(?!${W})`, 'i').exec(t);
  if (!sel) return null;
  // A query without a source ends its select list at ГДЕ (ВЫБРАТЬ 0 КАК Код ГДЕ ЛОЖЬ) or at its union.
  const end = new RegExp(`^(из|from|где|where|объединить|union)(?!${W})`, 'i');
  const items = [];
  let i = sel.index + sel[0].length, depth = 0, start = i;
  for (; i < t.length; i++) {
    const c = t[i];
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (depth === 0 && c === ',') { items.push(t.slice(start, i)); start = i + 1; }
    else if (depth === 0 && /\s/.test(t[i - 1] || ' ') && end.test(t.slice(i, i + 12))) break;
  }
  items.push(t.slice(start, i));
  const fields = new Set(), implicit = new Set();
  let star = false;
  const lead = /^(различные|distinct|разрешенные|allowed|первые\s+\d+|top\s+\d+)\s+/i;
  const as = new RegExp(`\\s(?:как|as)\\s+(${W}+)\\s*$`, 'i');
  const plain = new RegExp(`^(${W}+(?:\\.${W}+)*)$`);
  // Select items taken straight from a source: alias and field (Т.Ссылка КАК Договор -> т, ссылка).
  const picked = [];
  for (let it of items) {
    it = it.trim();
    while (lead.test(it)) it = it.replace(lead, '').trim();
    if (!it) continue;
    const pk = new RegExp(`^(${W}+)\\.(${W}+)(?:\\s+(?:как|as)\\s+${W}+)?\\s*$`, 'i').exec(it);
    if (pk) picked.push({ alias: pk[1].toLowerCase(), field: pk[2].toLowerCase() });
    const a = as.exec(it);
    if (a) { fields.add(a[1].toLowerCase()); continue; }
    // Every field of a source (* or Т.*); the fields of a tabular section or a reference (Т.Товары.*) are not the row's.
    if (/(^|\.)\*$/.test(it)) { if (!/\.[^.]*\./.test(it)) star = true; continue; }
    // A parameter without an alias names the field after itself (&Партнер).
    const par = new RegExp(`^&(${W}+)$`).exec(it);
    if (par) { fields.add(par[1].toLowerCase()); continue; }
    const m = plain.exec(it);
    // An alias without КАК after an expression: 0 ЕстьФайлы.
    const bare = !m && new RegExp(`\\s(${W}+)\\s*$`).exec(it);
    if (bare && !/^(конец|end|null|истина|ложь|true|false|неопределено|undefined)$/i.test(bare[1])) {
      fields.add(bare[1].toLowerCase());
      continue;
    }
    // A table alias first, then the field path, its segments run together (Т.Контрагент.Наименование -> КонтрагентНаименование).
    if (m) {
      const s = m[1].split('.');
      const n = (s.length > 1 ? s.slice(1).join('') : s[0]).toLowerCase();
      fields.add(n);
      implicit.add(n);
      // A longer path is also known by its last segment (Т.Ссылка.Статус -> Статус: ПлановаяКалькуляция).
      if (s.length > 2) fields.add(s[s.length - 1].toLowerCase());
    }
  }
  // Fields the statement takes from real tables of the configuration: Справочник.Имя КАК Т ... Т.Поле.
  const refs = [];
  const src = new RegExp(`(?<!${W}|\\.)(${Object.keys(KIND).join('|')})\\.(${W}+)\\s+(?:как|as)\\s+(${W}+)`, 'gi');
  const named = (a) => t.match(new RegExp(`\\s(?:как|as)\\s+${a}(?!${W})`, 'gi'))?.length ?? 0;
  for (const s of t.matchAll(src)) {
    // An alias given once only: a name reused by another table or a nested query is left unchecked.
    // An alias spelled as a table kind (КАК Документ) is not told apart from Документ.Имя: left unchecked too.
    if (named(s[3]) !== 1 || KIND[s[3].toLowerCase()]) continue;
    const table = `${KIND[s[1].toLowerCase()]}.${s[2]}`;
    const use = new RegExp(`(?<!${W}|\\.)${s[3]}\\.(${W}+)`, 'gi');
    for (const u of t.matchAll(use)) refs.push({ table, field: u[1].toLowerCase() });
  }
  // Tables of each alias, without the checks above: what a select item takes from the main table.
  const tablesOf = new Map();
  for (const s of t.matchAll(src)) {
    const k = s[3].toLowerCase();
    if (!tablesOf.has(k)) tablesOf.set(k, new Set());
    tablesOf.get(k).add(`${KIND[s[1].toLowerCase()]}.${s[2]}`);
  }
  const selected = picked.flatMap(({ alias, field }) => [...(tablesOf.get(alias) || [])].map((table) => ({ table, field })));
  // Sources (after ИЗ or СОЕДИНЕНИЕ): a table the configuration does not have breaks the query.
  // A virtual table or a tabular section (РегистрНакопления.Имя.Остатки, Документ.Имя.Товары) names its object too.
  const from = new RegExp(`(?<!${W})(?:из|from|соединение|join)\\s+(${Object.keys(KIND).join('|')})\\.(${W}+)(?!${W})`, 'gi');
  // Every statement of a package: a temporary table filled from a missing table breaks the list too (конфигурация Г:
  // a register neither the extension nor its base has).
  const tables = [...new Set([...all.matchAll(from)].map((s) => `${KIND[s[1].toLowerCase()]}.${s[2]}`))];
  return { fields, implicit, star, refs, selected, tables, batch: parts.length > 1 };
}

/**
 * Resolver of one form: `lists` maps a dynamic list attribute to { query, mainTable, custom, fields }. Returns
 * path -> path with the ~ mark where the dump would write it; a path the resolver cannot judge stays as it is.
 */
export function makePathMarker(src, lists) {
  const judged = new Map();
  for (const [name, { query, mainTable, custom, fields, calculated }] of lists) {
    const q = custom && query ? queryFields(query) : null;
    if (custom && !q) continue;
    const main = mainTable ? tableFields(src, mainTable) : null;
    if (!custom && !main) continue;
    // A query naming a field its table does not have is an error: the list then has no fields at all.
    const broken = !!q && q.refs.some(({ table, field }) => {
      const m = tableFields(src, table);
      return m && !m.has(field) && !m.tabular.has(field) && !m.hidden.has(field) && !QUERY_ONLY.has(field);
    }) || (!!q && q.tables.some((tb) => FOLDER[tb.split('.')[0]] && !tableFields(src, tb)));
    judged.set(name.toLowerCase(), {
      q, main, custom, broken, mainTable, real: !!mainTable && mainTable.split('.').length === 2,
      dataset: new Set((fields || []).map((x) => x.toLowerCase())),
      calculated: new Set((calculated || []).map((x) => x.toLowerCase())),
    });
  }
  const mark = (raw) => {
    // A path Designer wrote damaged, a standard field under both its names (~Список.[Description~Список].Наименование,
    // an extension of another configuration, 22 of 22): EDT keeps it cut at the second mark (Список.[Description).
    const cut = raw && /^~?([^.~[\]]+)\.\[([A-Za-z]+)$/.exec(raw);
    if (cut && RU_STD.has(cut[2])) return `~${cut[1]}.[${cut[2]}~${cut[1]}].${RU_STD.get(cut[2])}`;
    // A path with an alternative (~A~B) is left as it came; a single leading mark is decided again here.
    if (!raw || raw.slice(1).includes('~')) return raw;
    const p = raw.replace(/^~/, '');
    const segs = p.split('.');
    if (segs.length < 2) return raw;
    const j = judged.get(segs[0].toLowerCase());
    if (!j) return raw;
    const f = segs[1].toLowerCase();
    let ok;
    // An element of a list property (Filter[0].RightValue) is the property's too.
    if (LIST_PROPS.has(f.replace(/\[.*$/, ''))) ok = true;
    // A broken query leaves the list no field but the default picture of its main table.
    else if (j.broken) ok = LIST_ALL.has(f) && !!j.main?.has(f);
    else if (j.custom) {
      // A dataset field the query no longer selects is not a field of the list.
      const has = (x) => j.q.fields.has(x) || j.calculated.has(x);
      // A standard field by its other name: the query selects it as a plain field, without an alias, and the list
      // keeps no dataset field of that name (a dataset field names it once, by the query's name).
      const other = otherName(f);
      // A service field of the main table the select list does not take (under any name) is added by the list itself.
      // So is a standard field the list keeps as a dataset field, with a single query (СписокДОПП.Дата; a package
      // leaves it out: ВидыЗаказовПокупателей СписокСостояний.Предопределенный).
      const service = j.real && (SERVICE.has(f) || (j.dataset.has(f) && !j.q.batch)) && !!j.main?.std.has(f) && j.main.has(f)
        && !j.q.selected.some((r) => r.table === j.mainTable && (r.field === f || r.field === other));
      ok = has(f) || service || (j.main && ((LIST_ALL.has(f) && j.main.has(f)) || j.main.keys.has(f))) || (other && j.q.implicit.has(other) && !j.dataset.has(other))
        || (j.q.star && (j.main ? j.main.has(f) : true));
    // A list without its own query shows the tabular sections of its table too (УстановкаБлокировокЯчеек.СкладскиеЯчейки).
    // So is the point in time of a document (НаработкаОбъектовЭксплуатации.PointInTime, 5 of 5 in the corpus).
    } else {
      ok = !!j.main?.has(f) || !!j.main?.tabular.has(f) || j.dataset.has(f) || j.calculated.has(f)
        || ((f === 'pointintime' || f === 'моментвремени') && /^Document\./.test(j.mainTable));
    }
    // A field through the row's reference (Список.Ссылка.Поле) must be a field of the main table.
    if (ok && segs.length > 2 && (f === 'ref' || f === 'ссылка') && j.real && j.main) {
      const x = segs[2].toLowerCase().replace(/\[.*$/, '');
      if (!j.main.has(x) && !j.main.tabular.has(x) && !j.main.hidden.has(x) && !QUERY_ONLY.has(x)) ok = false;
    }
    // A field through a reference attribute of a list without its own query (Список.Рейс.Поле,
    // an extension of AT): the next segment must be a field of the referenced object, when the project
    // has that object whole (its own, not borrowed).
    else if (ok && segs.length > 2 && !j.custom && j.real && j.main?.types) {
      const ty = /^(\w+)Ref\.(.+)$/.exec(j.main.types.get(f) ?? '');
      const target = ty && FOLDER[ty[1]] ? tableFields(src, `${ty[1]}.${ty[2]}`) : null;
      const x = segs[2].toLowerCase().replace(/\[.*$/, '');
      if (target && !target.adopted && !target.has(x) && !target.tabular.has(x) && !target.hidden.has(x) && !QUERY_ONLY.has(x)) ok = false;
    }
    return ok ? p : `~${p}`;
  };
  /** Whether a field of a list is a tabular section of its main table (no list field, but a row has it). */
  mark.tabular = (list, f) => !!judged.get(list.toLowerCase())?.main?.tabular?.has(f.toLowerCase());
  return mark;
}
