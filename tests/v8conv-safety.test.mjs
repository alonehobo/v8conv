// What the converter must refuse, report or leave alone: broken and foreign input, exit codes, files it does not own,
// parts EDT has no place for.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { unpackFile } from '../tools/v8-pack.mjs';
import { rmTreeSync } from '../tools/edt-xml/rmtree.mjs';
import { makePatch, applyPatch, wholeEntry, wholeFile } from '../tools/edt-xml/xml-keep.mjs';
import { takeWarnings, warnFile } from '../tools/edt-xml/warn.mjs';
import { isFormat85, isKnownFormat } from '../tools/edt-xml/modes.mjs';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILE = path.join(root, 'tests', 'fixtures', 'v8-export', 'Проба.epf');
const run = (...argv) => {
  const r = spawnSync(process.execPath, [path.join(root, 'tools', 'v8conv.mjs'), ...argv], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });
  return { code: r.status, out: r.stdout + r.stderr };
};
// The folder has a Cyrillic name on purpose: fs.rmSync of Node 24 leaves such a tree on Windows without an error.
function temp(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'v8conv-проверка-'));
  t.after(() => rmTreeSync(dir));
  return (rel, text) => {
    const file = path.join(dir, ...(rel || '').split('/'));
    if (text !== undefined) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); }
    return file;
  };
}
const BOM = '\ufeff';
const HEAD = BOM + '<?xml version="1.0" encoding="UTF-8"?>\r\n<MetaDataObject xmlns="http://v8.1c.ru/8.3/MDClasses" xmlns:v8="http://v8.1c.ru/8.1/data/core"' +
  ' xmlns:xr="http://v8.1c.ru/8.3/xcf/readable" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" version="2.20">\r\n';
const id = (n) => '6f1c2d10-0000-4000-8000-' + String(n).padStart(12, '0');
/** A small configuration: a language, a common module and the objects `extra` lists. */
function dump(at, dir, { uuid = 1, extra = '', compatibility = 'Version8_3_20' } = {}) {
  at(`${dir}/Configuration.xml`, HEAD + `\t<Configuration uuid="${id(uuid)}">\r\n\t\t<InternalInfo/>\r\n\t\t<Properties>\r\n\t\t\t<Name>Проба</Name>\r\n\t\t\t<Synonym/>\r\n\t\t\t<Comment/>\r\n` +
    '\t\t\t<ScriptVariant>Russian</ScriptVariant>\r\n\t\t\t<DefaultLanguage>Language.Русский</DefaultLanguage>\r\n' +
    `\t\t\t<CompatibilityMode>${compatibility}</CompatibilityMode>\r\n\t\t</Properties>\r\n\t\t<ChildObjects>\r\n` +
    `\t\t\t<Language>Русский</Language>\r\n\t\t\t<CommonModule>Общий</CommonModule>\r\n${extra}\t\t</ChildObjects>\r\n\t</Configuration>\r\n</MetaDataObject>`);
  at(`${dir}/Languages/Русский.xml`, HEAD + `\t<Language uuid="${id(2)}">\r\n\t\t<Properties>\r\n\t\t\t<Name>Русский</Name>\r\n\t\t\t<Synonym/>\r\n\t\t\t<Comment/>\r\n\t\t\t<LanguageCode>ru</LanguageCode>\r\n\t\t</Properties>\r\n\t</Language>\r\n</MetaDataObject>`);
  at(`${dir}/CommonModules/Общий.xml`, HEAD + `\t<CommonModule uuid="${id(3)}">\r\n\t\t<Properties>\r\n\t\t\t<Name>Общий</Name>\r\n\t\t\t<Synonym/>\r\n\t\t\t<Comment/>\r\n\t\t\t<Global>false</Global>\r\n` +
    '\t\t\t<ClientManagedApplication>false</ClientManagedApplication>\r\n\t\t\t<Server>true</Server>\r\n\t\t\t<ExternalConnection>false</ExternalConnection>\r\n\t\t\t<ClientOrdinaryApplication>false</ClientOrdinaryApplication>\r\n' +
    '\t\t\t<ServerCall>false</ServerCall>\r\n\t\t\t<Privileged>false</Privileged>\r\n\t\t\t<ReturnValuesReuse>DontUse</ReturnValuesReuse>\r\n\t\t</Properties>\r\n\t</CommonModule>\r\n</MetaDataObject>');
  at(`${dir}/CommonModules/Общий/Ext/Module.bsl`, BOM + 'Процедура А() Экспорт\r\nКонецПроцедуры\r\n');
  return at(dir);
}

test('a truncated, mismatched or empty XML file stops packing and is named', (t) => {
  const at = temp(t), src = dump(at, 'dump');
  const file = at('dump/CommonModules/Общий.xml'), whole = fs.readFileSync(file, 'utf8');
  assert.notEqual(run('pack', src, at('good.cf')).code, 1);
  for (const [name, text] of Object.entries({
    half: whole.slice(0, whole.length >> 1), tail: whole.slice(0, whole.lastIndexOf('</MetaDataObject>')),
    mismatch: whole.replace('</Properties>', '</Propertys>'), empty: '',
  })) {
    fs.writeFileSync(file, text);
    const r = run('pack', src, at(`${name}.cf`));
    assert.equal(r.code, 1, `${name}: ${r.out}`);
    assert.match(r.out, /CommonModules\/Общий\.xml/, name);
    assert.equal(fs.existsSync(at(`${name}.cf`)), false, name);
  }
});

test('a file of another kind and an unknown format version are refused before any work', (t) => {
  const at = temp(t), src = dump(at, 'dump');
  for (const name of ['a.cfe', 'a.epf', 'a.txt']) {
    const r = run('pack', src, at(name));
    assert.equal(r.code, 2, r.out);
    assert.equal(fs.existsSync(at(name)), false);
  }
  assert.equal(run('unpack', src, at('x')).code, 2);
  const file = at('dump/Configuration.xml'), text = fs.readFileSync(file, 'utf8');
  for (const version of ['2.23', '3.0']) {
    fs.writeFileSync(file, text.replace('version="2.20"', `version="${version}"`));
    const packed = run('pack', src, at('v.cf')), converted = run('xml2edt', src, at(`edt-${version}`));
    assert.equal(packed.code, 1, packed.out);
    assert.match(packed.out, new RegExp(version.replace('.', '\\.')));
    assert.equal(converted.code, 1, converted.out);
    assert.match(converted.out, new RegExp(version.replace('.', '\\.')));
  }
  // The version is a number pair: 2.9 is older than 2.21.
  assert.deepEqual(['2.9', '2.20', '2.21', '2.22'].map(isFormat85), [false, false, true, true]);
  assert.deepEqual(['2.9', '2.22', '2.23', '3.0', '1.0'].map(isKnownFormat), [true, true, false, false, false]);
});

test('pack ends with 3 when something was not carried over, with 0 otherwise', (t) => {
  const at = temp(t);
  const clean = run('unpack', FILE, at('epf'));
  assert.equal(clean.code, 0, clean.out);
  assert.equal(run('pack', at('epf'), at('same.epf')).code, 0);
  const src = dump(at, 'dump', { extra: '\t\t\t<CommonModule>Нет</CommonModule>\r\n' });
  const r = run('pack', src, at('a.cf'));
  assert.equal(r.code, 3, r.out);
  assert.match(r.out, /CommonModules\/Нет\.xml/);
});

test('names that lead out of the folder are not unpacked', async (t) => {
  const at = temp(t), E = require('../web/v8-export.js');
  const exported = E.unpackExternal, outside = at('slip.txt');
  t.after(() => { E.unpackExternal = exported; });
  for (const name of ['../slip.txt', 'a/../../slip.txt', 'C:/slip.txt', '..\\slip.txt']) {
    E.unpackExternal = async (...args) => {
      const r = await exported.apply(E, args);
      r.files = { 'Первый.xml': '<a/>', ...r.files, [name]: 'x' };
      return r;
    };
    await assert.rejects(unpackFile(FILE, at('out')), undefined, name);
    assert.equal(fs.existsSync(outside), false, name);
    assert.equal(fs.existsSync(at('out/Первый.xml')), false, 'nothing is written before the names are checked');
  }
});

test('bin2edt passes its scratch folder to a strict unpacking and removes it', (t) => {
  const at = temp(t), src = dump(at, 'dump');
  run('pack', src, at('a.cf'));
  const before = new Set(fs.readdirSync(os.tmpdir()).filter((n) => n.startsWith('v8conv-')));
  const r = run('bin2edt', at('a.cf'), at('edt'), '--require-complete');
  assert.doesNotMatch(r.out, /EEXIST|не пуст/);
  assert.ok(fs.existsSync(at('edt/src/CommonModules/Общий/Общий.mdo')), r.out);
  assert.deepEqual(fs.readdirSync(os.tmpdir()).filter((n) => /^v8conv-(?!проверка|test|ext)/.test(n) && !before.has(n)), []);
});

test('Runtime-Version names the platform of the format when the configuration has no compatibility mode', (t) => {
  const at = temp(t), src = dump(at, 'dump', { compatibility: 'DontUse' });
  const r = run('xml2edt', src, at('edt'));
  assert.notEqual(r.code, 1, r.out);
  assert.match(fs.readFileSync(at('edt/DT-INF/PROJECT.PMF'), 'utf8'), /^Runtime-Version: 8\.3\.27\r?$/m);
});

test('--mirror and --work leave the files of the user alone and refuse the dump of another configuration', (t) => {
  const at = temp(t), src = dump(at, 'dump');
  assert.notEqual(run('xml2edt', src, at('edt')).code, 1);
  assert.notEqual(run('edt2xml', at('edt'), at('work')).code, 1);
  const own = ['.git/HEAD', 'README.md', 'docs/a.xml', 'CommonModules/.gitkeep'];
  for (const rel of own) at(`work/${rel}`, 'x');
  at('work/CommonModules/Старый.xml', 'x');
  const r = run('edt2xml', at('edt'), at('work'), '--mirror');
  assert.notEqual(r.code, 1, r.out);
  assert.deepEqual(own.filter((rel) => !fs.existsSync(at(`work/${rel}`))), []);
  assert.equal(fs.existsSync(at('work/CommonModules/Старый.xml')), false, 'a file of the dump that nothing produces goes');
  const other = dump(at, 'other', { uuid: 9 });
  const refused = run('edt2bin', at('edt'), at('a.cf'), `--work=${other}`);
  assert.equal(refused.code, 2, refused.out);
  assert.ok(fs.existsSync(at('other/CommonModules/Общий.xml')));
});

test('a file EDT has no place for comes back byte for byte and goes with its object', (t) => {
  const at = temp(t), src = dump(at, 'dump');
  const bytes = Buffer.from([0x50, 0x4b, 3, 4, 0xff, 0xfe, 0x80, 0, 13, 10, 0xc3]);
  at('dump/CommonModules/Общий/Ext/Extra.bin', bytes);
  assert.notEqual(run('xml2edt', src, at('edt')).code, 1);
  assert.notEqual(run('edt2xml', at('edt'), at('back')).code, 1);
  assert.deepEqual(fs.readFileSync(at('back/CommonModules/Общий/Ext/Extra.bin')), bytes);
  rmTreeSync(at('edt/src/CommonModules/Общий'));
  const mdo = at('edt/src/Configuration/Configuration.mdo');
  fs.writeFileSync(mdo, fs.readFileSync(mdo, 'utf8').replace(/\s*<commonModules>[^<]*<\/commonModules>/, ''));
  assert.notEqual(run('edt2xml', at('edt'), at('back2')).code, 1);
  assert.equal(fs.existsSync(at('back2/CommonModules')), false);
  // text stays readable in the comment, an empty file stays empty
  assert.ok(wholeEntry(Buffer.from('текст')).p);
  for (const b of [Buffer.alloc(0), bytes, Buffer.from('a\r\nb')]) assert.deepEqual(wholeFile(wholeEntry(b), 'f'), b);
});

test('an object listed in Configuration.xml without its file is reported', (t) => {
  const at = temp(t), src = dump(at, 'dump', { extra: '\t\t\t<Catalog>Нет</Catalog>\r\n' });
  const r = run('xml2edt', src, at('edt'));
  assert.equal(r.code, 3, r.out);
  assert.match(r.out, /missing-object[\s\S]*Catalogs\/Нет\.xml/);
});

test('a kept part among alike lines returns to its own place and an unsure one is reported', () => {
  const row = (n) => ['<row>\n', '<a/>\n', `<v>${n}</v>\n`, '</row>\n'];
  const text = (rows) => rows.flat().join('');
  // Three alike rows: the second has an extra line EDT does not keep.
  const alike = [row(1), row(1), row(1)];
  const want = text([row(1), ['<row>\n', '<a/>\n', '<kept/>\n', '<v>1</v>\n', '</row>\n'], row(1)]);
  const patch = makePatch(text(alike), want);
  assert.equal(applyPatch(text(alike), patch, true, 'f'), want);
  const apply = (body) => { warnFile(`f${Math.random()}`); takeWarnings(); const out = applyPatch(body, patch, false, 'f'); return { out, codes: takeWarnings().map((w) => w.code) }; };
  // An edit above moves the rows: the part stays in the second of them.
  const moved = apply('<head/>\n<new/>\n' + text(alike));
  assert.equal(moved.out, '<head/>\n<new/>\n' + want);
  assert.deepEqual(moved.codes, []);
  // One more such row: which one was meant is a guess, and it is said.
  assert.deepEqual(apply(text([row(1), ...alike])).codes, ['xml-keep-ambiguous']);
  // Rows told apart by a line farther than the nearest two.
  const far = [['<n>1</n>\n', ...row(5)], ['<n>2</n>\n', ...row(5)]];
  const farWant = text(far).replace('<n>2</n>\n<row>\n<a/>\n<v>5</v>\n', '<n>2</n>\n<row>\n<a/>\n<v>5</v>\n<kept/>\n');
  const farPatch = makePatch(text(far), farWant);
  const extra = text([['<n>0</n>\n', ...row(5)]]);
  assert.equal(applyPatch(extra + text(far), farPatch, false, 'f2'), extra + farWant);
});

test('predefined accounts and calculation types of an extension keep their items, flags and states', async (t) => {
  const at = temp(t);
  const generated = (names, n) => names.map(([name, category], i) => `\t\t\t<xr:GeneratedType name="${name}" category="${category}">\r\n\t\t\t\t<xr:TypeId>${id(n + 2 * i)}</xr:TypeId>\r\n` +
    `\t\t\t\t<xr:ValueId>${id(n + 2 * i + 1)}</xr:ValueId>\r\n\t\t\t</xr:GeneratedType>\r\n`).join('');
  const extended = '\t\t\t<xr:PropertyState>\r\n\t\t\t\t<xr:Property>Predefined</xr:Property>\r\n\t\t\t\t<xr:State>Extended</xr:State>\r\n\t\t\t</xr:PropertyState>\r\n';
  const adopted = (pad, name, n) => `${pad}<ObjectBelonging>Adopted</ObjectBelonging>\r\n${pad}<Name>${name}</Name>\r\n${pad}<Comment/>\r\n${pad}<ExtendedConfigurationObject>${id(n)}</ExtendedConfigurationObject>\r\n`;
  const flag = (kind, name, n) => `\t\t\t<${kind} uuid="${id(n)}">\r\n\t\t\t\t<InternalInfo/>\r\n\t\t\t\t<Properties>\r\n${adopted('\t\t\t\t\t', name, n + 1)}` +
    `\t\t\t\t\t<Type>\r\n\t\t\t\t\t\t<v8:Type>xs:boolean</v8:Type>\r\n\t\t\t\t\t</Type>\r\n\t\t\t\t</Properties>\r\n\t\t\t</${kind}>\r\n`;
  const accounts = HEAD + `\t<ChartOfAccounts uuid="${id(100)}">\r\n\t\t<InternalInfo>\r\n` + generated(['Object', 'Ref', 'Selection', 'List', 'Manager'].map((c) => [`ChartOfAccounts${c}.Счета`, c])
    .concat([['ChartOfAccountsExtDimensionTypes.Счета', 'ExtDimensionTypes'], ['ChartOfAccountsExtDimensionTypesRow.Счета', 'ExtDimensionTypesRow']]), 110) + extended +
    `\t\t</InternalInfo>\r\n\t\t<Properties>\r\n${adopted('\t\t\t', 'Счета', 101)}\t\t\t<MaxExtDimensionCount>3</MaxExtDimensionCount>\r\n\t\t\t<CodeLength>8</CodeLength>\r\n` +
    `\t\t\t<DescriptionLength>120</DescriptionLength>\r\n\t\t\t<OrderLength>8</OrderLength>\r\n\t\t</Properties>\r\n\t\t<ChildObjects>\r\n${flag('AccountingFlag', 'Валютный', 130)}${flag('ExtDimensionAccountingFlag', 'Суммовой', 140)}` +
    '\t\t</ChildObjects>\r\n\t</ChartOfAccounts>\r\n</MetaDataObject>';
  const predefined = (type, items) => BOM + '<?xml version="1.0" encoding="UTF-8"?>\r\n<PredefinedData xmlns="http://v8.1c.ru/8.3/xcf/predef" xmlns:v8="http://v8.1c.ru/8.1/data/core" xmlns:xr="http://v8.1c.ru/8.3/xcf/readable"' +
    ` xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:type="${type}" version="2.20">\r\n${items}</PredefinedData>`;
  const account = (pad, n, name, state, dims, kids = '') => `${pad}<Item id="${id(n)}">\r\n${pad}\t<Name>${name}</Name>\r\n${pad}\t<Code>0${n}</Code>\r\n${pad}\t<Description>${name}</Description>\r\n` +
    `${pad}\t<AccountType>Passive</AccountType>\r\n${pad}\t<OffBalance>false</OffBalance>\r\n${pad}\t<Order>0${n}</Order>\r\n${pad}\t<ExtensionState>${state}</ExtensionState>\r\n` +
    `${pad}\t<AccountingFlags>\r\n${pad}\t\t<Flag ref="ChartOfAccounts.Счета.AccountingFlag.Валютный">true</Flag>\r\n${pad}\t</AccountingFlags>\r\n${dims ? `${pad}\t<ExtDimensionTypes>\r\n` +
    `${pad}\t\t<ExtDimensionType name="${id(190)}">\r\n${pad}\t\t\t<Turnover>true</Turnover>\r\n${pad}\t\t\t<AccountingFlags>\r\n${pad}\t\t\t\t<Flag ref="ChartOfAccounts.Счета.ExtDimensionAccountingFlag.Суммовой">true</Flag>\r\n` +
    `${pad}\t\t\t</AccountingFlags>\r\n${pad}\t\t</ExtDimensionType>\r\n${pad}\t</ExtDimensionTypes>\r\n` : `${pad}\t<ExtDimensionTypes/>\r\n`}${kids}${pad}</Item>\r\n`;
  const accountItems = predefined('ChartOfAccountsPredefinedItems', account('\t', 201, 'Износ', 'AdoptedCheck', true,
    `\t\t<ChildItems>\r\n${account('\t\t\t', 202, 'Свой', 'Native', false)}\t\t</ChildItems>\r\n`) + account('\t', 203, 'Касса', 'AdoptedNotify', false));
  const calculation = HEAD + `\t<ChartOfCalculationTypes uuid="${id(300)}">\r\n\t\t<InternalInfo>\r\n` + generated(['Object', 'Ref', 'Selection', 'List', 'Manager'].map((c) => [`ChartOfCalculationTypes${c}.Виды`, c])
    .concat(['DisplacingCalculationTypes', 'DisplacingCalculationTypesRow', 'BaseCalculationTypes', 'BaseCalculationTypesRow', 'LeadingCalculationTypes', 'LeadingCalculationTypesRow'].map((c) => [`${c}.Виды`, c])), 310) + extended +
    `\t\t</InternalInfo>\r\n\t\t<Properties>\r\n${adopted('\t\t\t', 'Виды', 301)}\t\t\t<CodeLength>9</CodeLength>\r\n\t\t\t<DescriptionLength>50</DescriptionLength>\r\n\t\t</Properties>\r\n\t\t<ChildObjects/>\r\n\t</ChartOfCalculationTypes>\r\n</MetaDataObject>`;
  const type = (n, name, state, lists = '') => `\t<Item id="${id(n)}">\r\n\t\t<Name>${name}</Name>\r\n\t\t<Code>0000${n}</Code>\r\n\t\t<Description>${name}</Description>\r\n\t\t<ActionPeriodIsBase>true</ActionPeriodIsBase>\r\n` +
    `${lists}\t\t<ExtensionState>${state}</ExtensionState>\r\n\t</Item>\r\n`;
  const typeItems = predefined('CalculationTypePredefinedItems', type(401, 'Оклад', 'AdoptedCheck') + type(402, 'Премия', 'AdoptedNotify') +
    type(403, 'Своя', 'Native', '\t\t<Displaced>\r\n\t\t\t<CalculationType>ChartOfCalculationTypes.Виды.Оклад</CalculationType>\r\n\t\t</Displaced>\r\n'));
  at('ext/Configuration.xml', HEAD + `\t<Configuration uuid="${id(1)}">\r\n\t\t<Properties>\r\n\t\t\t<ObjectBelonging>Adopted</ObjectBelonging>\r\n\t\t\t<Name>Расш</Name>\r\n\t\t\t<Synonym/>\r\n\t\t\t<Comment/>\r\n` +
    '\t\t\t<ConfigurationExtensionPurpose>Customization</ConfigurationExtensionPurpose>\r\n\t\t\t<KeepMappingToExtendedConfigurationObjectsByIDs>true</KeepMappingToExtendedConfigurationObjectsByIDs>\r\n\t\t\t<NamePrefix>р_</NamePrefix>\r\n' +
    '\t\t</Properties>\r\n\t\t<ChildObjects>\r\n\t\t\t<ChartOfAccounts>Счета</ChartOfAccounts>\r\n\t\t\t<ChartOfCalculationTypes>Виды</ChartOfCalculationTypes>\r\n\t\t</ChildObjects>\r\n\t</Configuration>\r\n</MetaDataObject>');
  const files = {
    'ChartsOfAccounts/Счета.xml': accounts, 'ChartsOfAccounts/Счета/Ext/Predefined.xml': accountItems,
    'ChartsOfCalculationTypes/Виды.xml': calculation, 'ChartsOfCalculationTypes/Виды/Ext/Predefined.xml': typeItems,
  };
  for (const [rel, text] of Object.entries(files)) at(`ext/${rel}`, text);
  // The platform's descriptors declare more namespaces than these.
  const body = (xml) => xml.replace(/<MetaDataObject[^>]*>/, '<MetaDataObject>');
  const packed = run('pack', at('ext'), at('a.cfe'));
  assert.notEqual(packed.code, 1, packed.out);
  assert.doesNotMatch(packed.out, /Счета|Виды/);
  const back = run('unpack', at('a.cfe'), at('back'));
  assert.doesNotMatch(back.out, /Счета|Виды/);
  for (const [rel, text] of Object.entries(files)) assert.equal(body(fs.readFileSync(at(`back/${rel}`), 'utf8')), body(text), rel);

  // The codes the platform stores (8.3.27 import of the same items): 2 AdoptedCheck, 1 AdoptedNotify, 0 Native.
  const C = require('../web/v8-container.js'), { inflateRawSync } = await import('node:zlib');
  const box = C.openCf(new Uint8Array(fs.readFileSync(at('a.cfe')))).payload;
  const stream = inflateRawSync(Buffer.from(box.read(box.entries.find((e) => e.name === `${id(300)}.2`)))).toString('utf8');
  assert.deepEqual([...stream.matchAll(/\{"N",(\d)\},0\}/g)].map((m) => m[1]), ['2', '1', '0']);

  // The same through EDT, without the parts kept in comments: the project itself holds the states.
  const edt = run('xml2edt', at('back'), at('edt'));
  assert.notEqual(edt.code, 1, edt.out);
  for (const rel of ['ChartsOfAccounts/Счета/Счета.mdo', 'ChartsOfCalculationTypes/Виды/Виды.mdo']) {
    const mdo = at(`edt/src/${rel}`);
    fs.writeFileSync(mdo, fs.readFileSync(mdo, 'utf8').replace(/<!--xml-keep[\s\S]*?-->/, ''));
  }
  assert.notEqual(run('edt2xml', at('edt'), at('xml')).code, 1);
  for (const rel of Object.keys(files).filter((f) => f.endsWith('Predefined.xml'))) assert.equal(fs.readFileSync(at(`xml/${rel}`), 'utf8'), files[rel], rel);
});

test('an attribute of a tabular section in an exchange plan of the extension itself has no fill settings', async () => {
  const CB = require('../web/v8-cf-build.js'), { parse } = require('../web/v8-export.js');
  const doc = (body) => `<MetaDataObject version="2.20">${body}</MetaDataObject>`;
  const generated = (names, n) => `<InternalInfo>${names.map(([name, category], i) => `<xr:GeneratedType name="${name}" category="${category}"><xr:TypeId>${id(n + 2 * i)}</xr:TypeId>` +
    `<xr:ValueId>${id(n + 2 * i + 1)}</xr:ValueId></xr:GeneratedType>`).join('')}</InternalInfo>`;
  const { streams } = await CB.buildConfiguration({
    'Configuration.xml': doc(`<Configuration uuid="${id(1)}"><Properties><ObjectBelonging>Adopted</ObjectBelonging><Name>Расш</Name><ConfigurationExtensionPurpose>AddOn</ConfigurationExtensionPurpose></Properties>` +
      '<ChildObjects><ExchangePlan>План</ExchangePlan></ChildObjects></Configuration>'),
    'ExchangePlans/План.xml': doc(`<ExchangePlan uuid="${id(10)}">${generated(['Object', 'Ref', 'Selection', 'List', 'Manager'].map((c) => [`ExchangePlan${c}.План`, c]), 20)}` +
      `<Properties><Name>План</Name></Properties><ChildObjects><TabularSection uuid="${id(11)}">${generated([['ExchangePlanTabularSection.План.Т', 'TabularSection'], ['ExchangePlanTabularSectionRow.План.Т', 'TabularSectionRow']], 40)}` +
      `<Properties><Name>Т</Name></Properties><ChildObjects><Attribute uuid="${id(12)}"><Properties><Name>Р</Name><Type><v8:Type>xs:boolean</v8:Type></Type></Properties></Attribute></ChildObjects></TabularSection></ChildObjects></ExchangePlan>`),
  }, { format: '83' });
  // The record of the attribute is the innermost {n, {27, …}} around its id: version 8, as the platform stores it.
  let version;
  (function walk(node) {
    if (!Array.isArray(node)) return;
    if (Array.isArray(node[1]) && node[1][0] === '27' && JSON.stringify(node).includes(id(12))) version = node[0];
    node.forEach(walk);
  })(parse(streams.find((s) => s.name === id(10)).text));
  assert.equal(version, '8');
});
