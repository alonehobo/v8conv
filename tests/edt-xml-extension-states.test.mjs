// States of a borrowed object's properties in an extension: EDT holds them in the <extension> block, the dump in
// InternalInfo. Read from EDT's own import and export of tools/v8-ext-xdto-oracle.mjs extensions (value-oracle.mjs --base).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { configurationToEdt } from '../tools/edt-xml/configuration.mjs';
import { configReverse } from '../tools/edt-xml/config-rev.mjs';
import { xmlToMdo } from '../tools/edt-xml/mdo.mjs';
import { mdoToXml } from '../tools/edt-xml/mdo-rev.mjs';

const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const NS = 'xmlns="http://v8.1c.ru/8.3/MDClasses" xmlns:v8="http://v8.1c.ru/8.1/data/core" xmlns:xr="http://v8.1c.ru/8.3/xcf/readable" ' +
  'xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"';
const wrap = (inner) => `\uFEFF<?xml version="1.0" encoding="UTF-8"?>\r\n<MetaDataObject ${NS} version="2.20">${inner}</MetaDataObject>`;
const states = (list) => `<InternalInfo>${Object.entries(list).map(([p, s]) => `<xr:PropertyState><xr:Property>${p}</xr:Property><xr:State>${s}</xr:State></xr:PropertyState>`).join('')}</InternalInfo>`;
const statesOf = (xml) => Object.fromEntries([...xml.matchAll(/<xr:Property>(\w+)<\/xr:Property>\s*<xr:State>(\w+)/g)].map((m) => [m[1], m[2]]));
const adopted = (name, n) => `<ObjectBelonging>Adopted</ObjectBelonging><Name>${name}</Name><Comment/><ExtendedConfigurationObject>${id(n)}</ExtendedConfigurationObject>`;
const root = (info = '<InternalInfo/>', props = '', mode = '8_3_27') => wrap(`<Configuration uuid="${id(1)}">${info}<Properties><ObjectBelonging>Adopted</ObjectBelonging><Name>E</Name><Synonym/><Comment/>` +
  '<ConfigurationExtensionPurpose>Customization</ConfigurationExtensionPurpose><KeepMappingToExtendedConfigurationObjectsByIDs>true</KeepMappingToExtendedConfigurationObjectsByIDs>' +
  `<NamePrefix>E_</NamePrefix><ConfigurationExtensionCompatibilityMode>Version${mode}</ConfigurationExtensionCompatibilityMode><ScriptVariant>Russian</ScriptVariant>${props}</Properties><ChildObjects><Catalog>K</Catalog></ChildObjects></Configuration>`);
const S10 = '<v8:Type>xs:string</v8:Type><v8:StringQualifiers><v8:Length>10</v8:Length><v8:AllowedLength>Variable</v8:AllowedLength></v8:StringQualifiers>';
const value = (tag, types) => `<xr:${tag} xsi:type="v8:TypeDescription">${types}</xr:${tag}>`;
const attribute = (n, info, type) => `<Attribute uuid="${id(n)}">${info}<Properties>${adopted(`A${n}`, n + 100)}${type}</Properties></Attribute>`;

function both(t, files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edt-states-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, 'xml', rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, 'xml', rel), text);
  }
  const src = path.join(dir, 'src');
  const put = (rel, data) => { fs.mkdirSync(path.dirname(path.join(src, rel)), { recursive: true }); fs.writeFileSync(path.join(src, rel), data); };
  const config = configurationToEdt({ root: path.join(dir, 'xml') });
  put('Configuration/Configuration.mdo', config);
  let mdo, xml;
  if (files['Catalogs/K.xml']) {
    mdo = xmlToMdo({ root: path.join(dir, 'xml'), rel: 'Catalogs/K.xml', parts: [] }).toString('utf8');
    put('Catalogs/K/K.mdo', mdo);
    xml = mdoToXml({ src, rel: 'Catalogs/K/K.mdo' })[0].data.toString('utf8');
  }
  return { mdo, xml, config: config.toString('utf8'), back: () => configReverse.configuration({ src })[0].data.toString('utf8') };
}
const flat = (s) => s.replace(/>\s+</g, '><');
const catalog = (info, props, children = '') => wrap(`<Catalog uuid="${id(2)}">${info}<Properties>${adopted('K', 3)}${props}</Properties><ChildObjects>${children}</ChildObjects></Catalog>`);

test('a property the extension is notified of stands so in the block and comes back', (t) => {
  const r = both(t, { 'Configuration.xml': root(), 'Catalogs/K.xml': catalog(states({ CodeLength: 'Notify', DefaultListForm: 'Notify' }),
    '<CodeLength>9</CodeLength><DescriptionLength>25</DescriptionLength><DefaultListForm/>') });
  assert.match(r.mdo, /<codeLength>Notify</);
  assert.match(r.mdo, /<descriptionLength>Checked</);
  assert.match(r.mdo, /<defaultListForm>Notify</);
  const back = statesOf(r.xml);
  assert.equal(back.CodeLength, 'Notify');
  assert.equal(back.DefaultListForm, 'Notify');
  assert.equal(back.DescriptionLength, undefined);
});

test('a type keeps the state of each of its values, the qualifiers go with their types', (t) => {
  const several = (inner) => `<Type xsi:type="xr:ExtendedProperty">${inner}</Type>`;
  const multi = states({ Type: 'MultiState' }), bool = '<v8:Type>xs:boolean</v8:Type>';
  const cases = { 10: [multi, several(value('CheckValue', S10) + value('ExtendValue', bool))], 11: [multi, several(value('ExtendValue', bool))],
    12: [multi, several(value('CheckValue', S10) + value('ExtendValue', bool) + value('NotifyValue', S10))], 13: [multi, several(value('ExtendValue', bool) + value('NotifyValue', S10))],
    14: [states({ Type: 'Notify' }), `<Type>${S10}</Type>`], 15: ['<InternalInfo/>', `<Type>${S10}</Type>`] };
  const r = both(t, { 'Configuration.xml': root(), 'Catalogs/K.xml': catalog('<InternalInfo/>', '', Object.entries(cases).map(([n, [info, type]]) => attribute(+n, info, type)).join('')) });
  const of = (n) => flat(r.mdo.slice(r.mdo.indexOf(`uuid="${id(n)}"`))).split('</attributes>')[0];
  const typesOf = (n) => [...of(n).matchAll(/<types><state>(\w+)<\/state><type>(\w+)</g)].map((m) => `${m[1]} ${m[2]}`);
  assert.deepEqual(typesOf(10), ['Checked String', 'Extended Boolean']);
  assert.deepEqual(typesOf(11), ['Extended Boolean']);
  assert.deepEqual(typesOf(12), ['Checked String', 'Extended Boolean', 'Notify String']);
  assert.deepEqual(typesOf(13), ['Extended Boolean', 'Notify String']);
  assert.deepEqual(typesOf(14), ['Notify String']);
  assert.deepEqual(typesOf(15), ['Checked String']);
  for (const [n, count] of [[10, 1], [11, 0], [12, 1]]) assert.equal((of(n).match(/<stringQualifiers>/g) || []).length, count);
  for (const [n, [info, type]] of Object.entries(cases)) {
    const at = flat(r.xml.slice(r.xml.indexOf(`uuid="${id(n)}"`))).split('</Attribute>')[0];
    assert.ok(at.includes(type), `${n}: ${at}`);
    assert.equal(statesOf(at).Type, statesOf(info).Type);
  }
});

test('the root states the forms it replaces, whatever the dump said, and gives the settings of the base back', (t) => {
  const props = '<DefaultReportForm/><DefaultStyle/><ModalityUseMode>DontUse</ModalityUseMode><CompatibilityMode>Version8_3_27</CompatibilityMode>';
  const r = both(t, { 'Configuration.xml': root('<InternalInfo/>', props) });
  assert.match(r.config, /<defaultReportForm>Extended</);
  assert.match(r.config, /<modalityUseMode>Checked</);
  const back = r.back();
  assert.deepEqual(statesOf(back), { DefaultReportForm: 'Extended', DefaultStyle: 'Extended' });
  for (const p of [/<DefaultReportForm\/>/, /<DefaultStyle\/>/, /<ModalityUseMode>DontUse</, /<CompatibilityMode>Version8_3_27</]) assert.match(back, p);
});

test('a borrowed object takes the defaults and the kind of list from its own kind', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edt-borrowed-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const write = (rel, s) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), s); };
  const mdo = (kind, block, rest) => `<?xml version="1.0" encoding="UTF-8"?>\n<mdclass:${kind} xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:mdclass="http://g5.1c.ru/v8/dt/metadata/mdclass" ` +
    `xmlns:mdclassExtension="http://g5.1c.ru/v8/dt/metadata/mdclass/extension" uuid="${id(1)}" extendedConfigurationObject="${id(2)}">\n  <name>O</name>\n  <objectBelonging>Adopted</objectBelonging>\n` +
    `  <extension xsi:type="mdclassExtension:${kind}Extension">\n    <extendedConfigurationObject>Checked</extendedConfigurationObject>\n    ${block}\n  </extension>\n  ${rest}\n</mdclass:${kind}>`;
  write('ChartsOfCharacteristicTypes/O/O.mdo', mdo('ChartOfCharacteristicTypes', '<codeLength>Checked</codeLength><codeAllowedLength>Checked</codeAllowedLength>', '<codeLength>9</codeLength>'));
  write('FilterCriteria/O/O.mdo', mdo('FilterCriterion', '<content>Extended</content>', '<content>Document.A.Attribute.B</content><content>Document.A.Attribute.C</content>'));
  const chart = mdoToXml({ src: dir, rel: 'ChartsOfCharacteristicTypes/O/O.mdo' })[0].data.toString('utf8');
  assert.match(chart, /<CodeAllowedLength>Fixed</);
  const criterion = mdoToXml({ src: dir, rel: 'FilterCriteria/O/O.mdo' })[0].data.toString('utf8');
  assert.deepEqual([...criterion.matchAll(/<xr:Item xsi:type="xr:MDObjectRef">([^<]+)/g)].map((m) => m[1]), ['Document.A.Attribute.B', 'Document.A.Attribute.C']);
});

test('a cube names its dimension tables, a dimension table its cube, both ways', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edt-cube-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const write = (rel, s) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), s); };
  const type = (name, category, n) => `<xr:GeneratedType name="${name}" category="${category}"><xr:TypeId>${id(n)}</xr:TypeId><xr:ValueId>${id(n + 1)}</xr:ValueId></xr:GeneratedType>`;
  const cube = 'ExternalDataSources/S/Cubes/C', table = `${cube}/DimensionTables/T`;
  const managers = type('ExternalDataSourceCubeDimensionsTablesManager.S.C', 'DimensionTables', 20), ref = type('ExternalDataSourceCubeDimensionTableRef.S.C.T', 'Ref', 30);
  write(`xml/${cube}.xml`, wrap(`<Cube uuid="${id(5)}"><InternalInfo>${managers}</InternalInfo><Properties><Name>C</Name><Synonym/><Comment/></Properties><ChildObjects><DimensionTable>T</DimensionTable></ChildObjects></Cube>`));
  write(`xml/${table}.xml`, wrap(`<DimensionTable uuid="${id(6)}"><InternalInfo>${ref}</InternalInfo><Properties><Name>T</Name><Synonym/><Comment/></Properties><ChildObjects/></DimensionTable>`));
  for (const rel of [cube, table]) write(`src/${rel}/${path.posix.basename(rel)}.mdo`, xmlToMdo({ root: path.join(dir, 'xml'), rel: `${rel}.xml`, parts: [] }));
  const read = (rel) => fs.readFileSync(path.join(dir, 'src', rel), 'utf8');
  assert.match(read(`${cube}/C.mdo`), /<dimensionTables>ExternalDataSource\.S\.Cube\.C\.DimensionTable\.T<\/dimensionTables>/);
  assert.match(read(`${cube}/C.mdo`), /<dimensionTablesManagerType /);
  assert.match(read(`${table}/T.mdo`), /<parentCube>ExternalDataSource\.S\.Cube\.C<\/parentCube>/);
  const back = (rel) => flat(mdoToXml({ src: path.join(dir, 'src'), rel })[0].data.toString('utf8'));
  assert.ok(back(`${cube}/C.mdo`).includes('<DimensionTable>T</DimensionTable>'));
  assert.ok(back(`${cube}/C.mdo`).includes(managers));
  assert.ok(back(`${table}/T.mdo`).includes(ref));
});

/** Project files of one object there and back, with the files put beside its .mdo. */
function object(t, files, rel, mdo, beside = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edt-states-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const put = (f, data) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), data); };
  for (const [f, text] of Object.entries(files)) put(`xml/${f}`, text);
  const text = xmlToMdo({ root: path.join(dir, 'xml'), rel, parts: Object.keys(files).filter((f) => f !== rel && f !== 'Configuration.xml') }).toString('utf8');
  put('src/Configuration/Configuration.mdo', configurationToEdt({ root: path.join(dir, 'xml') }));
  put(`src/${mdo}`, text);
  for (const [f, data] of Object.entries(beside)) put(`src/${f}`, data);
  return { mdo: flat(text), back: Object.fromEntries(mdoToXml({ src: path.join(dir, 'src'), rel: mdo }).map((f) => [f.path, flat(f.data.toString('utf8'))])) };
}

test('qualifiers of checked and added types stand in the order of one type description', (t) => {
  const number = '<v8:Type>xs:decimal</v8:Type><v8:NumberQualifiers><v8:Digits>5</v8:Digits><v8:FractionDigits>0</v8:FractionDigits><v8:AllowedSign>Any</v8:AllowedSign></v8:NumberQualifiers>';
  const r = both(t, { 'Configuration.xml': root(), 'Catalogs/K.xml': catalog('<InternalInfo/>', '', attribute(10, states({ Type: 'MultiState' }),
    `<Type xsi:type="xr:ExtendedProperty">${value('CheckValue', S10)}${value('ExtendValue', number)}</Type>`)) });
  assert.match(flat(r.mdo), /<numberQualifiers><precision>5<\/precision><\/numberQualifiers><stringQualifiers>/);
});

test('a borrowed subscription with an added source is Extended with an empty list', (t) => {
  const r = object(t, { 'Configuration.xml': root(), 'EventSubscriptions/S.xml': wrap(`<EventSubscription uuid="${id(2)}">${states({ Source: 'MultiState' })}<Properties>${adopted('S', 3)}` +
    `<Source xsi:type="xr:ExtendedProperty">${value('ExtendValue', '<v8:Type>cfg:CatalogObject.K</v8:Type>')}</Source></Properties></EventSubscription>`) },
  'EventSubscriptions/S.xml', 'EventSubscriptions/S/S.mdo');
  assert.match(r.mdo, /<source>Extended<\/source><\/extension><source\/>/);
});

test('a borrowed recalculation: dimensions, and a module whose state EDT does not hold', (t) => {
  const recalculation = (name, n, info, children = '') => wrap(`<Recalculation uuid="${id(n)}">${info}<Properties>${adopted(name, n + 1)}</Properties>${children ? `<ChildObjects>${children}</ChildObjects>` : '<ChildObjects/>'}</Recalculation>`);
  const module = 'CalculationRegisters/R/Recalculations/M/RecordSetModule.bsl';
  const r = object(t, { 'Configuration.xml': root(),
    'CalculationRegisters/R.xml': wrap(`<CalculationRegister uuid="${id(2)}"><InternalInfo/><Properties>${adopted('R', 3)}</Properties><ChildObjects><Recalculation>M</Recalculation><Recalculation>D</Recalculation></ChildObjects></CalculationRegister>`),
    'CalculationRegisters/R/Recalculations/M.xml': recalculation('M', 10, states({ RecordSetModule: 'Extended' })),
    'CalculationRegisters/R/Recalculations/D.xml': recalculation('D', 20, '<InternalInfo/>', `<Dimension uuid="${id(30)}"><InternalInfo/><Properties>${adopted('I', 31)}</Properties></Dimension>`) },
  'CalculationRegisters/R.xml', 'CalculationRegisters/R/R.mdo', { [module]: '\uFEFF' });
  assert.doesNotMatch(r.mdo, /recordSetModule|DimensionExtension/);
  assert.match(r.mdo, /<name>I<\/name><objectBelonging>Adopted<\/objectBelonging><extension xsi:type="mdclassExtension:MdObjectExtension">/);
  assert.deepEqual(statesOf(r.back['CalculationRegisters/R/Recalculations/M.xml']), { RecordSetModule: 'Extended' });
  assert.deepEqual(statesOf(r.back['CalculationRegisters/R/Recalculations/D.xml']), {});
  assert.match(r.back['CalculationRegisters/R/Recalculations/D.xml'], /<Dimension uuid="[^"]+"><InternalInfo\/><Properties><ObjectBelonging>Adopted<\/ObjectBelonging><Name>I<\/Name>/);
});
