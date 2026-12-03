// What a learned schema must not hold: texts of the configurations it was learned on. The schemas are rules of the
// formats (element names, enumeration members, defaults of the platform); a query, a data path, a name of an object,
// a synonym, a title or a URL of a configuration is a value EDT keeps, written by a rule, or lost by EDT and kept.

// Names of a configuration's objects in the Russian alphabet (the corpus is Russian; names in it never are format).
const CYRILLIC = /[А-Яа-яЁё]/;
// A reference to an object of a configuration (its kind, then its name), whatever the alphabet of the name.
const KINDS = 'Catalog|Document|DocumentJournal|Enum|ChartOfAccounts|ChartOfCharacteristicTypes|ChartOfCalculationTypes'
  + '|InformationRegister|AccumulationRegister|AccountingRegister|CalculationRegister|BusinessProcess|Task|ExchangePlan|Constant'
  + '|CommonModule|CommonForm|CommonCommand|CommonPicture|CommonTemplate|CommonAttribute|Report|DataProcessor|DefinedType'
  + '|FilterCriterion|SettingsStorage|Subsystem|StyleItem|Role|SessionParameter|FunctionalOption|ExternalDataSource|Sequence'
  + '|EventSubscription|ScheduledJob|WebService|HTTPService|XDTOPackage|WSReference';
const SUFFIX = 'Ref|Object|Manager|List|Selection|RecordSet|RecordKey|RecordManager|Record|TabularSection|TabularSectionRow';
// Words of the formats themselves after a kind (Catalog.Attribute is a context, not an object).
const PARTS = 'Attribute|TabularSection|Form|Command|Template|Dimension|Resource|Predefined|Recalculation|AddressingAttribute'
  + '|Operation|URLTemplate|Method|Parameter|Column|EnumValue|AccountingFlag|ExtDimensionAccountingFlag|Characteristic'
  + '|StandardAttribute|StandardTabularSection|Field|Cube|Table|DimensionTable|Function|Item|Content|Help';
export const CONFIG_REF = new RegExp(`(?:^|[^\\w.])(?:cfg:)?(?:${KINDS})(?:${SUFFIX})?\\.(?!(?:${PARTS})\\b)[A-Za-z_]\\w*`);
// Namespaces of the formats are the only URLs a schema has.
const URL = /\b(?:https?|ftp):\/\/(?!v8\.1c\.ru\/|www\.w3\.org\/)/;

// An id of an object of a configuration (the borrowed object of an extension, a characteristic type). The platform's
// own ids are not: the empty one, and the events the Designer names by id (event:<uuid>, the same in every corpus).
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
const PLATFORM_ID = /^(?:event:)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$|^0{8}-0{4}-0{4}-0{4}-0{12}$/i;

/** The first configuration text in a string, or null. `eventIds`: a bare id is an event's (an event order). */
export function foreignIn(s, eventIds = false) {
  if (typeof s !== 'string') return null;
  if (CYRILLIC.test(s)) return 'cyrillic';
  if (URL.test(s)) return 'url';
  if (/\r|\n/.test(s)) return 'multiline';
  if (CONFIG_REF.test(s)) return 'object-ref';
  if (UUID.test(s) && !(PLATFORM_ID.test(s) && (/^event:|^0{8}-/.test(s) || eventIds))) return 'uuid';
  // A date is data of a configuration (a Gantt chart's interval, a planner's period); the empty one is the format's.
  if (/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d/.test(s.replaceAll('0001-01-01T00:00:00', ''))) return 'date';
  return null;
}

/** Does a learned value (a string, or any JSON of strings, keys included) hold a configuration text? */
export function foreignText(v) {
  if (typeof v === 'string') return !!foreignIn(v);
  if (!v || typeof v !== 'object') return false;
  if (Array.isArray(v)) return v.some(foreignText);
  return Object.entries(v).some(([k, x]) => !!foreignIn(k) || foreignText(x));
}

/** Every configuration text of a schema: [{ path, kind, text }] (the guard test, tests/edt-xml-schema-rules.test.mjs). */
export function foreignTexts(schema, limit = 50) {
  const out = [];
  const walk = (o, p) => {
    if (out.length >= limit) return;
    // Event orders (evOrder) and the properties seen of a context list events by their platform id.
    if (typeof o === 'string') { const k = foreignIn(o, /\/(?:evOrder|seen)\/\d+$/.test(p)); if (k) out.push({ path: p, kind: k, text: o.slice(0, 80) }); return; }
    if (!o || typeof o !== 'object') return;
    for (const [k, v] of Object.entries(o)) {
      const kk = foreignIn(k);
      if (kk && out.length < limit) out.push({ path: `${p}/{key}`, kind: kk, text: k.slice(0, 80) });
      walk(v, `${p}/${k.length > 40 ? `${k.slice(0, 40)}…` : k}`);
    }
  };
  walk(schema, '');
  return out;
}
