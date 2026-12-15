// An extension's EDT project written back as Designer 8.3.27 loads it (/LoadConfigFromFiles): what it rejected
// with an XDTO error or "Неверное имя команды элемента формы" (issue 5).
//  - a schedule without dates: 0001-01-01, not 0;
//  - a borrowed attribute of Checked and Extended types: MultiState, CheckValue and ExtendValue (both ways);
//  - a table of a borrowed form bound to no data: no command set, whatever EDT keeps;
//  - a module typed with LF: CRLF, a lone CR kept.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const cli = path.join(root, 'tools', 'edt-xml', 'cli.mjs');
const run = (...args) => {
  const r = spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  // 3: converted with warnings (an extension without its base project).
  assert.ok(r.status === 0 || r.status === 3, r.stdout + r.stderr);
  return r.stdout + r.stderr;
};

const v8 = (p) => `http://v8.1c.ru/${p}`;
const NS = [['app', v8('8.2/managed-application/core')], ['cfg', v8('8.1/data/enterprise/current-config')], ['cmi', v8('8.2/managed-application/cmi')],
  ['ent', v8('8.1/data/enterprise')], ['lf', v8('8.2/managed-application/logform')], ['style', v8('8.1/data/ui/style')],
  ['sys', v8('8.1/data/ui/fonts/system')], ['v8', v8('8.1/data/core')], ['v8ui', v8('8.1/data/ui')], ['web', v8('8.1/data/ui/colors/web')],
  ['win', v8('8.1/data/ui/colors/windows')], ['xen', v8('8.3/xcf/enums')], ['xpr', v8('8.3/xcf/predef')], ['xr', v8('8.3/xcf/readable')],
  ['xs', 'http://www.w3.org/2001/XMLSchema'], ['xsi', 'http://www.w3.org/2001/XMLSchema-instance']];
const FNS = [['app', v8('8.2/managed-application/core')], ['cfg', v8('8.1/data/enterprise/current-config')], ['dcscor', v8('8.1/data-composition-system/core')],
  ['dcssch', v8('8.1/data-composition-system/schema')], ['dcsset', v8('8.1/data-composition-system/settings')], ['ent', v8('8.1/data/enterprise')],
  ['lf', v8('8.2/managed-application/logform')], ['style', v8('8.1/data/ui/style')], ['sys', v8('8.1/data/ui/fonts/system')], ['v8', v8('8.1/data/core')],
  ['v8ui', v8('8.1/data/ui')], ['web', v8('8.1/data/ui/colors/web')], ['win', v8('8.1/data/ui/colors/windows')], ['xr', v8('8.3/xcf/readable')],
  ['xs', 'http://www.w3.org/2001/XMLSchema'], ['xsi', 'http://www.w3.org/2001/XMLSchema-instance']];
const xmlns = (def, l) => [`xmlns="${def}"`, ...l.map(([p, u]) => `xmlns:${p}="${u}"`)].join(' ');
const md = (body) => `<MetaDataObject ${xmlns(v8('8.3/MDClasses'), NS)} version="2.20">\n${body}\n</MetaDataObject>`;
const id = (n) => `22222222-0000-4000-8000-${String(n).padStart(12, '0')}`;
const empty = (l) => l.map((n) => `\t\t\t<${n}/>`).join('\n');
const generated = (kind, name, cats, from) => cats.map((c, i) => `\t\t\t<xr:GeneratedType name="${kind}${c}.${name}" category="${c}">
\t\t\t\t<xr:TypeId>${id(from + 2 * i)}</xr:TypeId>
\t\t\t\t<xr:ValueId>${id(from + 2 * i + 1)}</xr:ValueId>
\t\t\t</xr:GeneratedType>`).join('\n');
const multiState = `\t\t\t\t<InternalInfo>
\t\t\t\t\t<xr:PropertyState>
\t\t\t\t\t\t<xr:Property>Type</xr:Property>
\t\t\t\t\t\t<xr:State>MultiState</xr:State>
\t\t\t\t\t</xr:PropertyState>
\t\t\t\t</InternalInfo>`;
const string500 = `\t\t\t\t\t\t\t<v8:Type>xs:string</v8:Type>
\t\t\t\t\t\t\t<v8:StringQualifiers>
\t\t\t\t\t\t\t\t<v8:Length>500</v8:Length>
\t\t\t\t\t\t\t\t<v8:AllowedLength>Variable</v8:AllowedLength>
\t\t\t\t\t\t\t</v8:StringQualifiers>`;
const table = (ind) => `${ind}<ChildItems>
${ind}\t<Table name="Подписи" id="1">
${ind}\t\t<ContextMenu name="ПодписиКонтекстноеМеню" id="2"/>
${ind}\t\t<AutoCommandBar name="ПодписиКоманднаяПанель" id="3"/>
${ind}\t</Table>
${ind}</ChildItems>`;

const FILES = {
  'Configuration.xml': md(`\t<Configuration uuid="${id(1)}">
\t\t<InternalInfo/>
\t\t<Properties>
\t\t\t<ObjectBelonging>Adopted</ObjectBelonging>
\t\t\t<Name>Р</Name>
${empty(['Synonym', 'Comment'])}
\t\t\t<ConfigurationExtensionPurpose>Customization</ConfigurationExtensionPurpose>
\t\t\t<KeepMappingToExtendedConfigurationObjectsByIDs>true</KeepMappingToExtendedConfigurationObjectsByIDs>
\t\t\t<NamePrefix>Р_</NamePrefix>
\t\t\t<ConfigurationExtensionCompatibilityMode>Version8_3_24</ConfigurationExtensionCompatibilityMode>
\t\t\t<UsePurposes>
\t\t\t\t<v8:Value xsi:type="app:ApplicationUsePurpose">PlatformApplication</v8:Value>
\t\t\t</UsePurposes>
\t\t\t<ScriptVariant>Russian</ScriptVariant>
${empty(['Vendor', 'Version', 'Caption', 'ShortCaption', 'BriefInformation', 'DetailedInformation', 'Copyright', 'VendorInformationAddress', 'ConfigurationInformationAddress'])}
\t\t</Properties>
\t\t<ChildObjects>
\t\t\t<Language>Русский</Language>
\t\t\t<CommonModule>Р_Модуль</CommonModule>
\t\t\t<ScheduledJob>Р_Задание</ScheduledJob>
\t\t\t<Catalog>Справочник</Catalog>
\t\t\t<DataProcessor>Обработка</DataProcessor>
\t\t</ChildObjects>
\t</Configuration>`),
  'Languages/Русский.xml': md(`\t<Language uuid="${id(2)}">
\t\t<InternalInfo/>
\t\t<Properties>
\t\t\t<ObjectBelonging>Adopted</ObjectBelonging>
\t\t\t<Name>Русский</Name>
\t\t\t<Comment/>
\t\t\t<ExtendedConfigurationObject>${id(3)}</ExtendedConfigurationObject>
\t\t\t<LanguageCode>ru</LanguageCode>
\t\t</Properties>
\t</Language>`),
  'CommonModules/Р_Модуль.xml': md(`\t<CommonModule uuid="${id(4)}">
\t\t<Properties>
\t\t\t<Name>Р_Модуль</Name>
${empty(['Synonym', 'Comment'])}
\t\t\t<Global>false</Global>
\t\t\t<ClientManagedApplication>false</ClientManagedApplication>
\t\t\t<Server>true</Server>
\t\t\t<ExternalConnection>false</ExternalConnection>
\t\t\t<ClientOrdinaryApplication>false</ClientOrdinaryApplication>
\t\t\t<ServerCall>false</ServerCall>
\t\t\t<Privileged>false</Privileged>
\t\t\t<ReturnValuesReuse>DontUse</ReturnValuesReuse>
\t\t</Properties>
\t</CommonModule>`),
  'CommonModules/Р_Модуль/Ext/Module.bsl': 'Процедура Выполнить() Экспорт\r\nКонецПроцедуры',
  'ScheduledJobs/Р_Задание.xml': md(`\t<ScheduledJob uuid="${id(5)}">
\t\t<Properties>
\t\t\t<Name>Р_Задание</Name>
${empty(['Synonym', 'Comment'])}
\t\t\t<MethodName>CommonModule.Р_Модуль.Выполнить</MethodName>
${empty(['Description', 'Key'])}
\t\t\t<Use>false</Use>
\t\t\t<Predefined>true</Predefined>
\t\t\t<RestartCountOnFailure>3</RestartCountOnFailure>
\t\t\t<RestartIntervalOnFailure>10</RestartIntervalOnFailure>
\t\t</Properties>
\t</ScheduledJob>`),
  'ScheduledJobs/Р_Задание/Ext/Schedule.xml': `<JobSchedule xmlns="http://v8.1c.ru/8.3/xcf/extrnprops" xmlns:ent="http://v8.1c.ru/8.1/data/enterprise" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" version="2.20">
\t<Schedule BeginDate="0001-01-01" EndDate="0001-01-01" BeginTime="03:05:00" EndTime="00:00:00" CompletionTime="00:00:00" CompletionInterval="0" RepeatPeriodInDay="0" RepeatPause="0" WeekDayInMonth="0" DayInMonth="0" WeeksPeriod="0" DaysRepeatPeriod="1">
\t\t<ent:WeekDays/>
\t\t<ent:Months/>
\t</Schedule>
</JobSchedule>`,
  'Catalogs/Справочник.xml': md(`\t<Catalog uuid="${id(10)}">
\t\t<InternalInfo>
${generated('Catalog', 'Справочник', ['Object', 'Ref', 'Selection', 'List', 'Manager'], 100)}
\t\t</InternalInfo>
\t\t<Properties>
\t\t\t<ObjectBelonging>Adopted</ObjectBelonging>
\t\t\t<Name>Справочник</Name>
\t\t\t<Comment/>
\t\t\t<ExtendedConfigurationObject>${id(11)}</ExtendedConfigurationObject>
\t\t</Properties>
\t\t<ChildObjects>
\t\t\t<Attribute uuid="${id(12)}">
${multiState}
\t\t\t\t<Properties>
\t\t\t\t\t<ObjectBelonging>Adopted</ObjectBelonging>
\t\t\t\t\t<Name>ВидЗатрат</Name>
\t\t\t\t\t<Comment/>
\t\t\t\t\t<ExtendedConfigurationObject>${id(13)}</ExtendedConfigurationObject>
\t\t\t\t\t<Type xsi:type="xr:ExtendedProperty">
\t\t\t\t\t\t<xr:CheckValue xsi:type="v8:TypeDescription">
${string500}
\t\t\t\t\t\t</xr:CheckValue>
\t\t\t\t\t\t<xr:ExtendValue xsi:type="v8:TypeDescription">
${string500}
\t\t\t\t\t\t</xr:ExtendValue>
\t\t\t\t\t</Type>
\t\t\t\t</Properties>
\t\t\t</Attribute>
\t\t\t<Attribute uuid="${id(14)}">
${multiState}
\t\t\t\t<Properties>
\t\t\t\t\t<ObjectBelonging>Adopted</ObjectBelonging>
\t\t\t\t\t<Name>КомуВыдана</Name>
\t\t\t\t\t<Comment/>
\t\t\t\t\t<ExtendedConfigurationObject>${id(15)}</ExtendedConfigurationObject>
\t\t\t\t\t<Type xsi:type="xr:ExtendedProperty">
\t\t\t\t\t\t<xr:CheckValue xsi:type="v8:TypeDescription">
\t\t\t\t\t\t\t<v8:Type>cfg:CatalogRef.Справочник</v8:Type>
\t\t\t\t\t\t</xr:CheckValue>
\t\t\t\t\t\t<xr:ExtendValue xsi:type="v8:TypeDescription">
\t\t\t\t\t\t\t<v8:Type>xs:boolean</v8:Type>
\t\t\t\t\t\t</xr:ExtendValue>
\t\t\t\t\t</Type>
\t\t\t\t</Properties>
\t\t\t</Attribute>
\t\t</ChildObjects>
\t</Catalog>`),
  'DataProcessors/Обработка.xml': md(`\t<DataProcessor uuid="${id(20)}">
\t\t<InternalInfo>
${generated('DataProcessor', 'Обработка', ['Object', 'Manager'], 200)}
\t\t</InternalInfo>
\t\t<Properties>
\t\t\t<ObjectBelonging>Adopted</ObjectBelonging>
\t\t\t<Name>Обработка</Name>
\t\t\t<Comment/>
\t\t\t<ExtendedConfigurationObject>${id(21)}</ExtendedConfigurationObject>
\t\t</Properties>
\t\t<ChildObjects>
\t\t\t<Form>Форма</Form>
\t\t</ChildObjects>
\t</DataProcessor>`),
  'DataProcessors/Обработка/Forms/Форма.xml': md(`\t<Form uuid="${id(22)}">
\t\t<InternalInfo>
\t\t\t<xr:PropertyState>
\t\t\t\t<xr:Property>Form</xr:Property>
\t\t\t\t<xr:State>Extended</xr:State>
\t\t\t</xr:PropertyState>
\t\t</InternalInfo>
\t\t<Properties>
\t\t\t<ObjectBelonging>Adopted</ObjectBelonging>
\t\t\t<Name>Форма</Name>
\t\t\t<Comment/>
\t\t\t<ExtendedConfigurationObject>${id(23)}</ExtendedConfigurationObject>
\t\t\t<FormType>Managed</FormType>
\t\t</Properties>
\t</Form>`),
  'DataProcessors/Обработка/Forms/Форма/Ext/Form.xml': `<Form ${xmlns(v8('8.3/xcf/logform'), FNS)} version="2.20">
\t<AutoCommandBar name="ФормаКоманднаяПанель" id="-1"/>
${table('\t')}
\t<Attributes/>
\t<BaseForm version="2.20">
\t\t<AutoCommandBar name="ФормаКоманднаяПанель" id="-1"/>
${table('\t\t')}
\t\t<Attributes/>
\t</BaseForm>
</Form>`,
};

const EXCLUDED = ['Add', 'Change', 'Copy', 'Delete', 'EndEdit', 'MoveDown', 'MoveUp', 'SelectAll', 'SortListAsc', 'SortListDesc'];

test('an extension project goes back to XML Designer 8.3.27 loads: schedule dates, mixed types, unbound tables, module line ends', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'edt-xml-xdto-'));
  try {
    const dump = path.join(tmp, 'xml'), edt = path.join(tmp, 'edt'), back = path.join(tmp, 'back');
    for (const [rel, t] of Object.entries(FILES)) {
      const f = path.join(dump, ...rel.split('/'));
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, rel.endsWith('.bsl') ? `﻿${t}` : `﻿<?xml version="1.0" encoding="UTF-8"?>\n${t}`.replace(/\n/g, '\r\n'));
    }
    run('xml2edt', dump, edt, '--no-keep');
    const src = path.join(edt, 'src');

    // EDT keeps a type of both states twice, the checked types first, the qualifiers once
    const catalog = fs.readFileSync(path.join(src, 'Catalogs', 'Справочник', 'Справочник.mdo'), 'utf8');
    const ext = catalog.match(/<name>ВидЗатрат<\/name>[\s\S]*?<\/typeExtension>/)[0];
    assert.deepEqual([...ext.matchAll(/<state>(\w+)<\/state>\s*<type>(\w+)<\/type>/g)].map((m) => `${m[1]} ${m[2]}`), ['Checked String', 'Extended String']);
    assert.equal((ext.match(/<stringQualifiers>/g) || []).length, 1);
    const mixed = catalog.match(/<name>КомуВыдана<\/name>[\s\S]*?<\/typeExtension>/)[0];
    assert.deepEqual([...mixed.matchAll(/<state>(\w+)<\/state>\s*<type>([^<]+)<\/type>/g)].map((m) => `${m[1]} ${m[2]}`),
      ['Checked CatalogRef.Справочник', 'Extended Boolean']);
    // EDT's import keeps the empty dates of a schedule (1446 of 1450 jobs of the imported configurations)
    assert.match(fs.readFileSync(path.join(src, 'ScheduledJobs', 'Р_Задание', 'Schedule.schedule'), 'utf8'), /beginDate="0001-01-01" endDate="0001-01-01"/);

    // What EDT 2025.2 writes itself: the schedule of the issue, a module typed with LF (and a lone CR),
    // the base form's command set of a table whose attribute the extension does not borrow.
    fs.writeFileSync(path.join(src, 'ScheduledJobs', 'Р_Задание', 'Schedule.schedule'),
      '<?xml version="1.0" encoding="UTF-8"?>\n<schedule:Schedule xmlns:schedule="http://g5.1c.ru/v8/dt/schedule" daysRepeatPeriod="1" beginTime="03:05:00"/>\n');
    fs.writeFileSync(path.join(src, 'CommonModules', 'Р_Модуль', 'Module.bsl'), '﻿Процедура Выполнить() Экспорт\n\t// а\rб\r\nКонецПроцедуры\n');
    for (const f of ['Form.form', path.join('BaseForm', 'Form.form')]) {
      const file = path.join(src, 'DataProcessors', 'Обработка', 'Forms', 'Форма', f);
      const t = fs.readFileSync(file, 'utf8');
      const at = t.indexOf('\n', t.indexOf('<id>1</id>', t.indexOf('<name>Подписи</name>')));
      assert.ok(at > 0, `${f}: no table`);
      const ind = t.slice(t.lastIndexOf('\n', at - 1) + 1, at).match(/^\s*/)[0];
      fs.writeFileSync(file, t.slice(0, at + 1) + EXCLUDED.map((c) => `${ind}<excludedCommands>${c}</excludedCommands>\n`).join('') + t.slice(at + 1));
    }

    const log = run('edt2xml', edt, back);
    assert.doesNotMatch(log, /mdo-rev-mixed-type-extension/);

    const schedule = fs.readFileSync(path.join(back, 'ScheduledJobs', 'Р_Задание', 'Ext', 'Schedule.xml'), 'utf8');
    assert.match(schedule, /<Schedule BeginDate="0001-01-01" EndDate="0001-01-01" BeginTime="03:05:00" /);

    const rel = ['Catalogs', 'Справочник.xml'];
    assert.equal(fs.readFileSync(path.join(back, ...rel), 'utf8'), fs.readFileSync(path.join(dump, ...rel), 'utf8'));

    const form = fs.readFileSync(path.join(back, 'DataProcessors', 'Обработка', 'Forms', 'Форма', 'Ext', 'Form.xml'), 'utf8');
    assert.equal((form.match(/<Table name="Подписи"/g) || []).length, 2);
    assert.doesNotMatch(form, /CommandSet|ExcludedCommand/);
    assert.match(log, /form-rev-unbound-table-commands/);

    const module = fs.readFileSync(path.join(back, 'CommonModules', 'Р_Модуль', 'Ext', 'Module.bsl'), 'utf8');
    assert.equal(module, '﻿Процедура Выполнить() Экспорт\r\n\t// а\rб\r\nКонецПроцедуры\r\n');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('a property state learned XML-to-EDT is read back the other way: Predefined Checked in EDT is Extended in the dump', () => {
  // The forward schema of a borrowed chart of characteristic types maps the dump's Extended to EDT's Checked; read back
  // as it stood, the state came out Checked, which no dump has (Predefined Extended: 4 charts of 2 extensions).
  const files = {
    'Configuration.xml': FILES['Configuration.xml'].replace(/\t\t\t<CommonModule>[\s\S]*?<\/ChildObjects>/, '\t\t\t<ChartOfCharacteristicTypes>Статьи</ChartOfCharacteristicTypes>\n\t\t</ChildObjects>'),
    'Languages/Русский.xml': FILES['Languages/Русский.xml'],
    'ChartsOfCharacteristicTypes/Статьи.xml': md(`\t<ChartOfCharacteristicTypes uuid="${id(30)}">
\t\t<InternalInfo>
${generated('ChartOfCharacteristicTypes', 'Статьи', ['Object', 'Ref', 'Selection', 'List'], 300)}
\t\t\t<xr:GeneratedType name="Characteristic.Статьи" category="Characteristic">
\t\t\t\t<xr:TypeId>${id(310)}</xr:TypeId>
\t\t\t\t<xr:ValueId>${id(311)}</xr:ValueId>
\t\t\t</xr:GeneratedType>
${generated('ChartOfCharacteristicTypes', 'Статьи', ['Manager'], 320)}
\t\t\t<xr:PropertyState>
\t\t\t\t<xr:Property>Predefined</xr:Property>
\t\t\t\t<xr:State>Extended</xr:State>
\t\t\t</xr:PropertyState>
\t\t</InternalInfo>
\t\t<Properties>
\t\t\t<ObjectBelonging>Adopted</ObjectBelonging>
\t\t\t<Name>Статьи</Name>
\t\t\t<Comment/>
\t\t\t<ExtendedConfigurationObject>${id(31)}</ExtendedConfigurationObject>
\t\t\t<CodeLength>9</CodeLength>
\t\t\t<CodeAllowedLength>Fixed</CodeAllowedLength>
\t\t\t<DescriptionLength>100</DescriptionLength>
\t\t</Properties>
\t</ChartOfCharacteristicTypes>`),
    'ChartsOfCharacteristicTypes/Статьи/Ext/Predefined.xml': `<PredefinedData xmlns="http://v8.1c.ru/8.3/xcf/predef" xmlns:v8="http://v8.1c.ru/8.1/data/core" xmlns:xr="http://v8.1c.ru/8.3/xcf/readable" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:type="PlanOfCharacteristicKindPredefinedItems" version="2.20">
\t<Item id="${id(32)}">
\t\t<Name>Себестоимость</Name>
\t\t<Code>000000001</Code>
\t\t<Description>Себестоимость</Description>
\t\t<Type/>
\t\t<IsFolder>false</IsFolder>
\t\t<ExtensionState>AdoptedCheck</ExtensionState>
\t</Item>
</PredefinedData>`,
  };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'edt-xml-xdto-'));
  try {
    const dump = path.join(tmp, 'xml');
    for (const [rel, t] of Object.entries(files)) {
      const f = path.join(dump, ...rel.split('/'));
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, `\uFEFF<?xml version="1.0" encoding="UTF-8"?>\n${t}`.replace(/\n/g, '\r\n'));
    }
    run('xml2edt', dump, path.join(tmp, 'edt'), '--no-keep');
    assert.match(fs.readFileSync(path.join(tmp, 'edt', 'src', 'ChartsOfCharacteristicTypes', 'Статьи', 'Статьи.mdo'), 'utf8'), /<predefined>Checked<\/predefined>/);
    run('edt2xml', path.join(tmp, 'edt'), path.join(tmp, 'back'));
    const out = fs.readFileSync(path.join(tmp, 'back', 'ChartsOfCharacteristicTypes', 'Статьи.xml'), 'utf8');
    assert.match(out, /<xr:Property>Predefined<\/xr:Property>\s*<xr:State>Extended<\/xr:State>/);
    // (the place of ExtendedConfigurationObject among a borrowed chart's properties is learned apart: not this test's)
    const info = (t) => t.match(/<InternalInfo>[\s\S]*?<\/InternalInfo>/)[0];
    assert.equal(info(out), info(fs.readFileSync(path.join(dump, 'ChartsOfCharacteristicTypes', 'Статьи.xml'), 'utf8')));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
