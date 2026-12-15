// The fixed bodies of metadata records (recordBodyRules in web/v8-cf-export.js): every kind of field and command keeps
// every value of its enumerations both ways. The cells were read from records ibcmd built (tools/v8-md-xdto-oracle.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const C = require('../web/v8-container.js');
const X = require('../web/v8-export.js');
require('../web/v8-form-export.js');
const rules = require('../web/v8-cf-rules.js');
const E = require('../web/v8-cf-export.js'), B = require('../web/v8-cf-build.js');
E._.fixFormatRules(rules);

const id = (n) => '6f7a0000-0000-4000-8000-' + String(n).padStart(12, '0');
const STRING = '<Type><v8:Type>xs:string</v8:Type></Type>';
const FIELD = { PasswordMode: [2, 'false', 'true'], MarkNegatives: [5, 'false', 'true'], MultiLine: [7, 'false', 'true'], ExtendedEdit: [17, 'false', 'true'],
  ChoiceFoldersAndItems: [10, 'Items', 'Folders', 'FoldersAndItems'], QuickChoice: [12, 'DontUse', 'Use', 'Auto'], FillChecking: [13, 'DontCheck', 'ShowError'],
  CreateOnInput: [21, 'Auto', 'DontUse', 'Use'], ChoiceHistoryOnInput: [22, 'Auto', 'DontUse'] };
const COMMAND = { Representation: [2, 'Text', 'Picture', 'PictureAndText', 'Auto'], ModifiesData: [10, 'false', 'true'],
  ParameterUseMode: [11, 'Single', 'Multiple'], OnMainServerUnavalableBehavior: [12, 'Auto', 'MakeDisable', 'DontChangeBehavior'] };
const FIELDS = [['Report', 'Attribute'], ['Task', 'Attribute'], ['Task', 'AddressingAttribute'], ['BusinessProcess', 'Attribute'], ['ChartOfAccounts', 'AccountingFlag'],
  ['ChartOfAccounts', 'ExtDimensionAccountingFlag'], ['ChartOfAccounts', 'Attribute'], ['ChartOfCharacteristicTypes', 'Attribute'], ['ChartOfCalculationTypes', 'Attribute'],
  ['AccountingRegister', 'Dimension'], ['AccumulationRegister', 'Attribute'], ['CalculationRegister', 'Resource'], ['ExchangePlan', 'Attribute']];
const COMMANDS = ['Enum', 'CalculationRegister', 'ChartOfCalculationTypes', 'AccumulationRegister', 'DocumentJournal', 'FilterCriterion', 'ChartOfAccounts', 'ExchangePlan'];

async function roundtrip(format, owner, member, props) {
  const files = {
    'Configuration.xml': `<MetaDataObject><Configuration uuid="${id(1)}"><Properties><Name>T</Name></Properties><ChildObjects><${owner}>O</${owner}></ChildObjects></Configuration></MetaDataObject>`,
    [`${rules.dirs[owner]}/O.xml`]: `<MetaDataObject><${owner} uuid="${id(2)}"><Properties><Name>O</Name></Properties><ChildObjects>` +
      `<${member} uuid="${id(3)}"><Properties><Name>M</Name>${props}</Properties></${member}></ChildObjects></${owner}></MetaDataObject>`,
  };
  const built = await B.buildConfiguration(files, { format });
  const source = E.sourceOf(C.openCf(new Uint8Array(built.bytes)).payload, (b) => zlib.inflateRawSync(b));
  const record = E._.recordOf(X.parse(new TextDecoder().decode(await source.load(id(2))).replace(/^\uFEFF/, '')), id(3), true);
  const back = await E.unpackConfiguration(source, { format });
  return { record, xml: back.files[`${rules.dirs[owner]}/O.xml`], notes: built.notes.filter((n) => n.includes('M')) };
}
/** the record's body: the version-27 field or the version-9 command */
function bodyOf(v, version, length) {
  if (!Array.isArray(v)) return null;
  if (v[0] === version && v.length === length) return v;
  for (const x of v) { const b = bodyOf(x, version, length); if (b) return b; }
  return null;
}
async function checkValues(format, owner, member, spec, base, version, length) {
  const waves = Math.max(...Object.values(spec).map((s) => s.length - 1));
  for (let w = 0; w < waves; w++) {
    const set = Object.entries(spec).map(([tag, [cell, ...values]]) => ({ tag, cell, code: w % values.length, value: values[w % values.length] }));
    const r = await roundtrip(format, owner, member, base + set.map((s) => `<${s.tag}>${s.value}</${s.tag}>`).join(''));
    const body = bodyOf(r.record.root, version, length), at = r.xml.slice(r.xml.indexOf('<Name>M</Name>'));
    for (const s of set) {
      assert.equal(body[s.cell], String(s.code), `${format} ${owner}/${member} ${s.tag}=${s.value}: cell ${s.cell}`);
      assert.ok(at.includes(`<${s.tag}>${s.value}</${s.tag}>`), `${format} ${owner}/${member} ${s.tag}=${s.value}: XML`);
    }
  }
}

for (const format of ['83', '85']) {
  test(`fields of every owner keep their enumerations (${format})`, async () => {
    for (const [owner, member] of FIELDS) await checkValues(format, owner, member, FIELD, STRING, '27', 23);
  });
  test(`commands of every owner keep their enumerations (${format})`, async () => {
    for (const owner of COMMANDS) await checkValues(format, owner, 'Command', COMMAND, '<Group>FormCommandBarImportant</Group>', '9', 13);
  });
  test(`a member for the folders alone keeps its use (${format})`, async () => {
    for (const [owner, member, type] of [['Catalog', 'TabularSection', ''], ['ChartOfCharacteristicTypes', 'TabularSection', ''], ['ChartOfCharacteristicTypes', 'Attribute', STRING]]) {
      const r = await roundtrip(format, owner, member, `${type}<Use>ForFolder</Use>`);
      assert.deepEqual(r.notes, []);
      assert.ok(r.xml.includes('<Use>ForFolder</Use>'), `${owner}/${member}`);
    }
  });
}

test('a field of an older record reads its own cells, not the mask', () => {
  for (const format of ['83', '85']) for (const [kind, shapes] of Object.entries(rules.kinds[format])) for (const [sig, shape] of Object.entries(shapes)) {
    if (!/>25\/21>2\/3$/.test(sig) || !/\.1\.1\.4$/.test(shape.props.Comment?.path || '')) continue;
    const head = shape.props.Comment.path.slice(0, -6);
    for (const [tag, cell] of Object.entries({ Format: 3, ToolTip: 4, Mask: 6, MaxValue: 9, ChoiceForm: 11, LinkByType: 15, ChoiceParameters: 16, EditFormat: 18 })) {
      if (shape.props[tag]) assert.equal(shape.props[tag].path, `${head}.${cell}`, `${format} ${kind} ${sig} ${tag}`);
    }
  }
});

/* --- the values an oracle run found lost outside the bodies --- */
const base = (kind, inner, child = '', mode = 'Version8_3_27') => ({
  'Configuration.xml': `<MetaDataObject><Configuration uuid="${id(1)}"><Properties><Name>T</Name><CompatibilityMode>${mode}</CompatibilityMode>` +
    `<DatabaseTablespacesUseMode>Use</DatabaseTablespacesUseMode></Properties><ChildObjects><${kind}>O</${kind}></ChildObjects></Configuration></MetaDataObject>`,
  [`${rules.dirs[kind]}/O.xml`]: `<MetaDataObject><${kind} uuid="${id(2)}"><Properties><Name>O</Name>${inner}</Properties><ChildObjects>${child}</ChildObjects></${kind}></MetaDataObject>`,
});
async function back(files, format = '83') {
  const built = await B.buildConfiguration(files, { format });
  const r = await E.unpackConfiguration(E.sourceOf(C.openCf(new Uint8Array(built.bytes)).payload, (b) => zlib.inflateRawSync(b)), { format });
  return { files: r.files, notes: [...built.notes, ...r.notes] };
}

test('a standard attribute keeps every value of its properties', async () => {
  const values = ['<xr:PasswordMode>true</xr:PasswordMode>', '<xr:ExtendedEdit>true</xr:ExtendedEdit>', '<xr:MarkNegatives>true</xr:MarkNegatives>', '<xr:MultiLine>true</xr:MultiLine>',
    '<xr:TypeReductionMode>DeleteData</xr:TypeReductionMode>', '<xr:Mask>99</xr:Mask>', '<xr:Comment>note</xr:Comment>', '<xr:QuickChoice>DontUse</xr:QuickChoice>'];
  for (const format of ['83', '85']) {
    const r = await back(base('Catalog', `<StandardAttributes><xr:StandardAttribute name="Code">${values.join('')}</xr:StandardAttribute></StandardAttributes>`), format);
    assert.deepEqual(r.notes, []);
    const xml = r.files['Catalogs/O.xml'], code = xml.slice(xml.indexOf('<xr:StandardAttribute name="Code">'));
    for (const v of values) assert.ok(code.slice(0, code.indexOf('</xr:StandardAttribute>')).includes(v), format + ' ' + v);
  }
});

test('the mode of the tablespaces is kept up to 8.3.22, as the platform does', async () => {
  for (const [mode, value] of [['Version8_3_20', 'Use'], ['Version8_3_22', 'Use'], ['Version8_3_23', 'DontUse'], ['Version8_3_27', 'DontUse']]) {
    const r = await back(base('Catalog', '', '', mode));
    assert.match(r.files['Configuration.xml'], new RegExp(`<DatabaseTablespacesUseMode>${value}<`), mode);
  }
});

test('the exchange date of a node is a standard attribute from 8.3.22', async () => {
  for (const [mode, has] of [['Version8_3_21', false], ['Version8_3_22', true]]) {
    const r = await back(base('ExchangePlan', '<StandardAttributes><xr:StandardAttribute name="Ref"/></StandardAttributes>', '', mode));
    assert.equal(r.files['ExchangePlans/O.xml'].includes('<xr:StandardAttribute name="ExchangeDate">'), has, mode);
    assert.ok(r.files['ExchangePlans/O.xml'].includes('<xr:StandardAttribute name="ThisNode">'), mode);
  }
});

test('a register of balances has every dimension in its totals, one of turnovers as set', async () => {
  for (const [type, value] of [['Balance', 'true'], ['Turnovers', 'false']]) {
    const r = await back(base('AccumulationRegister', `<RegisterType>${type}</RegisterType>`,
      `<Dimension uuid="${id(3)}"><Properties><Name>M</Name>${STRING}<UseInTotals>false</UseInTotals></Properties></Dimension>`));
    assert.match(r.files['AccumulationRegisters/O.xml'], new RegExp(`<UseInTotals>${value}<`), type);
  }
});

test('tooltips of tabular sections are kept', async () => {
  const tip = '<ToolTip><v8:item><v8:lang>ru</v8:lang><v8:content>hint</v8:content></v8:item></ToolTip>';
  for (const kind of ['Report', 'ExchangePlan', 'ChartOfCharacteristicTypes']) {
    const r = await back(base(kind, '', `<TabularSection uuid="${id(3)}"><Properties><Name>M</Name>${tip}</Properties></TabularSection>`));
    assert.match(r.files[`${rules.dirs[kind]}/O.xml`], /<v8:content>hint<\/v8:content>/, kind);
  }
});

test('a short old record keeps the only value the property ever had', () => {
  const shape = rules.kinds['83']['ChartOfAccounts/AccountingFlag'];
  for (const [sig, r] of Object.entries(shape)) if (sig.startsWith('6/3') && r.props.DataHistory?.conv === 'map') {
    assert.equal(E._.property('DataHistory', r.props.DataHistory, { root: [['6', []]] }, {}), '<DataHistory>Use</DataHistory>', sig);
  }
});

test('a value the record cannot hold is reported, not dropped', async () => {
  const shape = Object.values(rules.kinds['83'].Language)[0], saved = shape.props.LanguageCode;
  shape.props.LanguageCode = { conv: 'const', value: '<LanguageCode>ru</LanguageCode>' };
  try {
    const files = base('Language', '<LanguageCode>en</LanguageCode>');
    const built = await B.buildConfiguration(files, { format: '83' });
    assert.ok(built.notes.some((n) => n.includes('LanguageCode')), built.notes.join('\n'));
  } finally { shape.props.LanguageCode = saved; }
});

test('a comment of spaces is a value: an object and a member keep it', async () => {
  for (const format of ['83', '85']) {
    const files = {
      'Configuration.xml': `<MetaDataObject><Configuration uuid="${id(1)}"><Properties><Name>T</Name></Properties><ChildObjects><Report>O</Report></ChildObjects></Configuration></MetaDataObject>`,
      'Reports/O.xml': `<MetaDataObject><Report uuid="${id(2)}"><Properties><Name>O</Name><Comment> </Comment></Properties><ChildObjects>` +
        `<Attribute uuid="${id(3)}"><Properties><Name>M</Name><Comment>  </Comment>${STRING}</Properties></Attribute></ChildObjects></Report></MetaDataObject>`,
    };
    const built = await B.buildConfiguration(files, { format });
    const source = E.sourceOf(C.openCf(new Uint8Array(built.bytes)).payload, (b) => zlib.inflateRawSync(b));
    const xml = (await E.unpackConfiguration(source, { format })).files['Reports/O.xml'];
    assert.match(xml, /<Comment> <\/Comment>/, format);
    assert.match(xml, /<Comment> {2}<\/Comment>/, format);
  }
});
