// Property states of an extension's own root and the types of form attributes, as ibcmd writes them
// (tools/v8-ext-xdto-oracle.mjs): each goes XML -> .cfe -> XML unchanged.
import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const C = require('../web/v8-container.js');
require('../web/v8-form-export.js');
const rules = require('../web/v8-cf-rules.js');
const E = require('../web/v8-cf-export.js'), B = require('../web/v8-cf-build.js');
E._.fixFormatRules(rules);

const id = (n) => '6f7a0000-0000-4000-8000-' + String(n).padStart(12, '0');
async function trip(files, format) {
  const built = await B.buildConfiguration(files, { format });
  const source = E.sourceOf(C.openCf(new Uint8Array(built.bytes)).payload, (b) => zlib.inflateRawSync(b));
  return { notes: built.notes, files: (await E.unpackConfiguration(source, { format })).files };
}
const state = (p, s) => `<xr:PropertyState><xr:Property>${p}</xr:Property><xr:State>${s}</xr:State></xr:PropertyState>`;
const statesOf = (xml) => [...xml.matchAll(/<xr:Property>(\w+)<\/xr:Property>\s*<xr:State>(\w+)/g)].map((m) => `${m[1]}=${m[2]}`);

for (const format of ['83', '85', '854']) {
  test(`the root of an extension keeps the states of its forms, style and roles (${format})`, async () => {
    const stated = ['DefaultReportForm', 'DefaultReportVariantForm', 'DefaultSearchForm', 'DefaultStyle'];
    {
      // An empty form the dump calls Extended is imported as a checked one, by the platform too.
      const s = 'Notify';
      const r = await trip({ 'Configuration.xml': `<MetaDataObject><Configuration uuid="${id(1)}"><InternalInfo>${stated.map((p) => state(p, s)).join('')}</InternalInfo>` +
        '<Properties><ObjectBelonging>Adopted</ObjectBelonging><Name>E</Name><ConfigurationExtensionPurpose>AddOn</ConfigurationExtensionPurpose>' +
        `<KeepMappingToExtendedConfigurationObjectsByIDs>true</KeepMappingToExtendedConfigurationObjectsByIDs>${stated.map((p) => `<${p}/>`).join('')}` +
        '</Properties></Configuration></MetaDataObject>' }, format);
      assert.deepEqual(statesOf(r.files['Configuration.xml']), stated.map((p) => `${p}=${s}`));
      for (const p of stated) assert.match(r.files['Configuration.xml'], new RegExp(`<${p}/>`));
    }
  });

  test(`a borrowed property notified or checked keeps its state (${format})`, async () => {
    const r = await trip({
      'Configuration.xml': `<MetaDataObject><Configuration uuid="${id(1)}"><Properties><ObjectBelonging>Adopted</ObjectBelonging><Name>E</Name>` +
        '<ConfigurationExtensionPurpose>AddOn</ConfigurationExtensionPurpose></Properties><ChildObjects><Catalog>K</Catalog></ChildObjects></Configuration></MetaDataObject>',
      'Catalogs/K.xml': `<MetaDataObject><Catalog uuid="${id(2)}"><InternalInfo>${state('DefaultListForm', 'Notify')}${state('CodeLength', 'Notify')}</InternalInfo><Properties>` +
        `<ObjectBelonging>Adopted</ObjectBelonging><Name>K</Name><ExtendedConfigurationObject>${id(3)}</ExtendedConfigurationObject><CodeLength>9</CodeLength>` +
        '<DescriptionLength>25</DescriptionLength><DefaultListForm/></Properties><ChildObjects/></Catalog></MetaDataObject>',
    }, format);
    const xml = r.files['Catalogs/K.xml'];
    assert.deepEqual(statesOf(xml).sort(), ['CodeLength=Notify', 'DefaultListForm=Notify']);
    assert.match(xml, /<CodeLength>9<\/CodeLength>/);
    assert.match(xml, /<DescriptionLength>25<\/DescriptionLength>/);
  });
}

test('a register of accounting keeps its data lock control mode', async () => {
  for (const mode of ['Automatic', 'Managed', 'AutomaticAndManaged']) {
    const r = await trip({
      'Configuration.xml': `<MetaDataObject><Configuration uuid="${id(1)}"><Properties><Name>T</Name></Properties><ChildObjects><AccountingRegister>R</AccountingRegister></ChildObjects></Configuration></MetaDataObject>`,
      'AccountingRegisters/R.xml': `<MetaDataObject><AccountingRegister uuid="${id(2)}"><Properties><Name>R</Name><DataLockControlMode>${mode}</DataLockControlMode></Properties></AccountingRegister></MetaDataObject>`,
    }, '83');
    assert.match(r.files['AccountingRegisters/R.xml'], new RegExp(`<DataLockControlMode>${mode}</DataLockControlMode>`));
  }
});

test('a type of any platform package is named with the prefix of the depth it stands at', async () => {
  const misc = (n) => `<v8:Type xmlns:d${n}p1="http://v8.1c.ru/8.2/misc">d${n}p1:Order</v8:Type>`;
  const form = '<Form xmlns="http://v8.1c.ru/8.3/xcf/logform" xmlns:v8="http://v8.1c.ru/8.1/data/core" xmlns:xs="http://www.w3.org/2001/XMLSchema" version="2.20">' +
    '<AutoCommandBar name="ФормаКоманднаяПанель" id="-1"/><Attributes>' +
    `<Attribute name="A" id="1"><Type>${misc(5)}</Type></Attribute><Attribute name="S" id="2"><Type><v8:Type>v8:Structure</v8:Type></Type></Attribute>` +
    '<Attribute name="P" id="3"><Type><v8:Type>v8:Type</v8:Type></Type></Attribute>' +
    `<Attribute name="T" id="4"><Type><v8:Type>v8:ValueTable</v8:Type></Type><Columns><Column name="C" id="1"><Type>${misc(7)}</Type></Column></Columns></Attribute></Attributes></Form>`;
  const r = await trip({
    'Configuration.xml': `<MetaDataObject><Configuration uuid="${id(1)}"><Properties><Name>T</Name></Properties><ChildObjects><CommonForm>F</CommonForm></ChildObjects></Configuration></MetaDataObject>`,
    'CommonForms/F.xml': `<MetaDataObject><CommonForm uuid="${id(2)}"><Properties><Name>F</Name><FormType>Managed</FormType></Properties></CommonForm></MetaDataObject>`,
    'CommonForms/F/Ext/Form.xml': form,
  }, '83');
  const xml = r.files['CommonForms/F/Ext/Form.xml'];
  assert.deepEqual([...xml.matchAll(/<v8:Type(?: [^>]*)?>([^<]*)/g)].map((m) => m[1]), ['d5p1:Order', 'v8:Structure', 'v8:Type', 'v8:ValueTable', 'd7p1:Order']);
  for (const n of [5, 7]) assert.ok(xml.includes(misc(n)));
});
