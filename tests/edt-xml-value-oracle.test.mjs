/* Values no configuration of the corpus had, found by tools/edt-xml/value-oracle.mjs against EDT itself. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { configurationToEdt } from '../tools/edt-xml/configuration.mjs';
import { xmlToMdo } from '../tools/edt-xml/mdo.mjs';

const cli = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../tools/edt-xml/cli.mjs');
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const NS = 'xmlns="http://v8.1c.ru/8.3/MDClasses" xmlns:v8="http://v8.1c.ru/8.1/data/core" xmlns:xr="http://v8.1c.ru/8.3/xcf/readable" ' +
  'xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"';
const wrap = (inner, version) => `\uFEFF<?xml version="1.0" encoding="UTF-8"?>\r\n<MetaDataObject ${NS} version="${version}">${inner}</MetaDataObject>`;
function tree(t, files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'edt-value-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  }
  return root;
}
const configuration = (props, children = '', version = '2.20') => wrap(`<Configuration uuid="${id(1)}"><Properties><Name>T</Name>${props}</Properties>` +
  `<ChildObjects><Language>L</Language>${children}</ChildObjects></Configuration>`, version);
const language = (version) => wrap(`<Language uuid="${id(2)}"><Properties><Name>L</Name><Synonym/><Comment/><LanguageCode>ru</LanguageCode></Properties></Language>`, version);

test('the first literal of an enumeration of the configuration is left out, the window mode follows the addresses', (t) => {
  const root = tree(t, { 'Languages/L.xml': language('2.20'), 'Configuration.xml': configuration('<DefaultRunMode>Auto</DefaultRunMode><ScriptVariant>English</ScriptVariant>' +
    '<MainClientApplicationWindowMode>Workplace</MainClientApplicationWindowMode><DefaultLanguage>Language.L</DefaultLanguage><ConfigurationInformationAddress/>' +
    '<ObjectAutonumerationMode>AutoFree</ObjectAutonumerationMode>') });
  const mdo = configurationToEdt({ root }).toString('utf8');
  assert.doesNotMatch(mdo, /defaultRunMode|scriptVariant|objectAutonumerationMode/);
  assert.match(mdo, /<defaultLanguage>Language\.L<\/defaultLanguage>\s*<mainClientApplicationWindowMode>Workplace</);
});

test('only the owner keeps its type reduction mode among the standard attributes', (t) => {
  const attribute = (name, mode) => `<xr:StandardAttribute name="${name}"><xr:TypeReductionMode>${mode}</xr:TypeReductionMode><xr:Comment>c</xr:Comment></xr:StandardAttribute>`;
  const mdo = (owner, code) => {
    const root = tree(t, { 'Catalogs/O.xml': wrap(`<Catalog uuid="${id(3)}"><Properties><Name>O</Name><StandardAttributes>${attribute('Owner', owner)}${attribute('Code', code)}` +
      '</StandardAttributes></Properties><ChildObjects/></Catalog>', '2.20') });
    return xmlToMdo({ root, rel: 'Catalogs/O.xml', parts: [] }).toString('utf8').match(/typeReductionMode>\w+/g);
  };
  assert.deepEqual(mdo('TransformValues', 'DeleteData'), ['typeReductionMode>TransformValues']);
  assert.equal(mdo('Deny', 'Deny'), null);
});

test('an 8.5 configuration keeps its auxiliary forms and its palette colors in place through EDT', (t) => {
  const forms = ['Report', 'ReportVariant', 'ReportSettings', 'DynamicListSettings', 'DataHistoryChangeHistory', 'DataHistoryVersionData',
    'DataHistoryVersionDifferences', 'CollaborationSystemUsersChoice'].map((n) => `<Auxiliary${n}Form>CommonForm.F</Auxiliary${n}Form>`);
  const root = tree(t, { 'dump/Languages/L.xml': language('2.21'),
    'dump/Configuration.xml': configuration(`<ScriptVariant>Russian</ScriptVariant>${forms.join('')}<DefaultLanguage>Language.L</DefaultLanguage><CompatibilityMode>Version8_5_1</CompatibilityMode>`,
      '<PaletteColor>C</PaletteColor><CommonCommand>K</CommonCommand>', '2.21'),
    'dump/PaletteColors/C.xml': wrap(`<PaletteColor uuid="${id(4)}"><Properties><Name>C</Name><Synonym/><Comment/></Properties></PaletteColor>`, '2.21'),
    'dump/CommonCommands/K.xml': wrap(`<CommonCommand uuid="${id(5)}"><Properties><Name>K</Name><Synonym/><Comment/></Properties></CommonCommand>`, '2.21') });
  for (const list of [['xml2edt', path.join(root, 'dump'), path.join(root, 'edt/T'), '--no-keep'], ['edt2xml', path.join(root, 'edt/T'), path.join(root, 'back')]]) {
    const r = spawnSync(process.execPath, [cli, ...list, '--jobs=1'], { encoding: 'utf8' });
    assert.ok(r.status === 0 || r.status === 3, r.stderr);
  }
  const xml = fs.readFileSync(path.join(root, 'back/Configuration.xml'), 'utf8');
  for (const f of forms) assert.ok(xml.includes(f), f);
  assert.ok(xml.indexOf('<PaletteColor>') < xml.indexOf('<CommonCommand>') && xml.includes('<PaletteColor>C<'));
});

test('values the corpus lacked come back from EDT: defaults written, lists as lists', (t) => {
  const plan = `<ChartOfAccounts uuid="${id(6)}"><Properties><Name>A</Name><Synonym/><Comment/>` +
    '<BasedOn><xr:Item xsi:type="xr:MDObjectRef">Catalog.O</xr:Item></BasedOn><DataLockFields><xr:Field>ChartOfAccounts.A.StandardAttribute.Code</xr:Field></DataLockFields>' +
    `</Properties><ChildObjects><Attribute uuid="${id(7)}"><Properties><Name>S</Name><Synonym/><Comment/><Type><v8:Type>xs:boolean</v8:Type></Type><CreateOnInput>Auto</CreateOnInput>` +
    '</Properties></Attribute></ChildObjects></ChartOfAccounts>';
  const root = tree(t, { 'dump/Languages/L.xml': language('2.20'),
    'dump/Configuration.xml': configuration('<ScriptVariant>Russian</ScriptVariant><DefaultLanguage>Language.L</DefaultLanguage><CompatibilityMode>Version8_3_27</CompatibilityMode>',
      '<Catalog>O</Catalog><ChartOfAccounts>A</ChartOfAccounts>'),
    'dump/Catalogs/O.xml': wrap(`<Catalog uuid="${id(3)}"><Properties><Name>O</Name></Properties><ChildObjects/></Catalog>`, '2.20'),
    'dump/ChartsOfAccounts/A.xml': wrap(plan, '2.20') });
  for (const list of [['xml2edt', path.join(root, 'dump'), path.join(root, 'edt/T'), '--no-keep'], ['edt2xml', path.join(root, 'edt/T'), path.join(root, 'back')]]) {
    const r = spawnSync(process.execPath, [cli, ...list, '--jobs=1'], { encoding: 'utf8' });
    assert.ok(r.status === 0 || r.status === 3, r.stderr);
  }
  const xml = fs.readFileSync(path.join(root, 'back/ChartsOfAccounts/A.xml'), 'utf8');
  for (const part of ['<Synonym/>', '<CreateOnInput>Auto</CreateOnInput>', '<xr:Item xsi:type="xr:MDObjectRef">Catalog.O</xr:Item>', '<xr:Field>ChartOfAccounts.A.StandardAttribute.Code</xr:Field>']) assert.ok(xml.includes(part), part);
});

test('a property the 8.5 dump repeats is written to EDT once', (t) => {
  const once = '<OnMainServerUnavalableBehavior>MakeDisable</OnMainServerUnavalableBehavior>';
  const root = tree(t, { 'dump/Languages/L.xml': language('2.21'),
    'dump/Configuration.xml': configuration('<ScriptVariant>Russian</ScriptVariant><DefaultLanguage>Language.L</DefaultLanguage><CompatibilityMode>Version8_5_1</CompatibilityMode>', '<CommonForm>F</CommonForm>', '2.21'),
    'dump/CommonForms/F.xml': wrap(`<CommonForm uuid="${id(8)}"><Properties><Name>F</Name><FormType>Managed</FormType></Properties></CommonForm>`, '2.21'),
    'dump/CommonForms/F/Ext/Form.xml': '\uFEFF<?xml version="1.0" encoding="UTF-8"?>\r\n<Form xmlns="http://v8.1c.ru/8.3/xcf/logform" version="2.21"><ChildItems>' +
      `<LabelField name="T" id="1">${once.repeat(3)}<ContextMenu name="C" id="2"/><ExtendedTooltip name="E" id="3"/></LabelField></ChildItems></Form>` });
  const r = spawnSync(process.execPath, [cli, 'xml2edt', path.join(root, 'dump'), path.join(root, 'edt/T'), '--no-keep', '--jobs=1'], { encoding: 'utf8' });
  assert.ok(r.status === 0 || r.status === 3, r.stderr);
  const form = fs.readFileSync(path.join(root, 'edt/T/src/CommonForms/F/Form.form'), 'utf8');
  assert.equal(form.match(/<onMainServerUnavalableBehavior>/gi)?.length, 1);
});
