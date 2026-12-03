// A command of an extension's borrowed form with several handlers (Before, After): the platform dumps one
// <Action callType> each (checked: an extension built and dumped by 8.5.1), EDT keeps them in one container.
// Both directions keep every handler, without keep comments.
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
  // 3: converted with warnings (the borrowed form's base is not given here).
  assert.ok(r.status === 0 || r.status === 3, r.stderr);
  return r.stdout + r.stderr;
};

const v8 = (p) => `http://v8.1c.ru/${p}`;
const NS = [['app', v8('8.2/managed-application/core')], ['cfg', v8('8.1/data/enterprise/current-config')], ['cmi', v8('8.2/managed-application/cmi')],
  ['ent', v8('8.1/data/enterprise')], ['lf', v8('8.2/managed-application/logform')], ['pal', v8('8.1/data/ui/colors/palette')],
  ['style', v8('8.1/data/ui/style')], ['sys', v8('8.1/data/ui/fonts/system')], ['v8', v8('8.1/data/core')], ['v8ui', v8('8.1/data/ui')],
  ['web', v8('8.1/data/ui/colors/web')], ['win', v8('8.1/data/ui/colors/windows')], ['xen', v8('8.3/xcf/enums')], ['xpr', v8('8.3/xcf/predef')],
  ['xr', v8('8.3/xcf/readable')], ['xs', 'http://www.w3.org/2001/XMLSchema'], ['xsi', 'http://www.w3.org/2001/XMLSchema-instance']];
const FNS = [['app', v8('8.2/managed-application/core')], ['cfg', v8('8.1/data/enterprise/current-config')], ['dcscor', v8('8.1/data-composition-system/core')],
  ['dcssch', v8('8.1/data-composition-system/schema')], ['dcsset', v8('8.1/data-composition-system/settings')], ['ent', v8('8.1/data/enterprise')],
  ['lf', v8('8.2/managed-application/logform')], ['pal', v8('8.1/data/ui/colors/palette')], ['style', v8('8.1/data/ui/style')],
  ['sys', v8('8.1/data/ui/fonts/system')], ['v8', v8('8.1/data/core')], ['v8ui', v8('8.1/data/ui')], ['web', v8('8.1/data/ui/colors/web')],
  ['win', v8('8.1/data/ui/colors/windows')], ['xr', v8('8.3/xcf/readable')], ['xs', 'http://www.w3.org/2001/XMLSchema'], ['xsi', 'http://www.w3.org/2001/XMLSchema-instance']];
const xmlns = (def, l) => [`xmlns="${def}"`, ...l.map(([p, u]) => `xmlns:${p}="${u}"`)].join(' ');
const md = (body) => `<MetaDataObject ${xmlns(v8('8.3/MDClasses'), NS)} version="2.21">\n${body}\n</MetaDataObject>`;
const id = (n) => `11111111-0000-4000-8000-${String(n).padStart(12, '0')}`;
const state = (p) => `\t\t\t<xr:PropertyState>\n\t\t\t\t<xr:Property>${p}</xr:Property>\n\t\t\t\t<xr:State>Extended</xr:State>\n\t\t\t</xr:PropertyState>`;
const empty = (l) => l.map((n) => `\t\t\t<${n}/>`).join('\n');

const FILES = {
  'Configuration.xml': md(`\t<Configuration uuid="${id(1)}">
\t\t<InternalInfo>
${state('CommandInterface')}
${state('MainSectionCommandInterface')}
\t\t</InternalInfo>
\t\t<Properties>
\t\t\t<ObjectBelonging>Adopted</ObjectBelonging>
\t\t\t<Name>Р</Name>
${empty(['Synonym', 'Comment'])}
\t\t\t<ConfigurationExtensionPurpose>Patch</ConfigurationExtensionPurpose>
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
\t\t\t<DataProcessor>Обработка</DataProcessor>
\t\t</ChildObjects>
\t</Configuration>`),
  'Languages/Русский.xml': md(`\t<Language uuid="${id(2)}">
\t\t<InternalInfo/>
\t\t<Properties>
\t\t\t<ObjectBelonging>Adopted</ObjectBelonging>
\t\t\t<Name>Русский</Name>
\t\t\t<Comment/>
\t\t\t<LanguageCode>ru</LanguageCode>
\t\t</Properties>
\t</Language>`),
  'DataProcessors/Обработка.xml': md(`\t<DataProcessor uuid="${id(3)}">
\t\t<InternalInfo>
\t\t\t<xr:GeneratedType name="DataProcessorObject.Обработка" category="Object">
\t\t\t\t<xr:TypeId>${id(4)}</xr:TypeId>
\t\t\t\t<xr:ValueId>${id(5)}</xr:ValueId>
\t\t\t</xr:GeneratedType>
\t\t\t<xr:GeneratedType name="DataProcessorManager.Обработка" category="Manager">
\t\t\t\t<xr:TypeId>${id(6)}</xr:TypeId>
\t\t\t\t<xr:ValueId>${id(7)}</xr:ValueId>
\t\t\t</xr:GeneratedType>
\t\t</InternalInfo>
\t\t<Properties>
\t\t\t<ObjectBelonging>Adopted</ObjectBelonging>
\t\t\t<Name>Обработка</Name>
\t\t\t<Comment/>
\t\t\t<ExtendedConfigurationObject>${id(8)}</ExtendedConfigurationObject>
\t\t</Properties>
\t\t<ChildObjects>
\t\t\t<Form>Форма</Form>
\t\t</ChildObjects>
\t</DataProcessor>`),
  'DataProcessors/Обработка/Forms/Форма.xml': md(`\t<Form uuid="${id(9)}">
\t\t<InternalInfo>
${state('Form')}
\t\t</InternalInfo>
\t\t<Properties>
\t\t\t<ObjectBelonging>Adopted</ObjectBelonging>
\t\t\t<Name>Форма</Name>
\t\t\t<Comment/>
\t\t\t<ExtendedConfigurationObject>${id(10)}</ExtendedConfigurationObject>
\t\t\t<FormType>Managed</FormType>
\t\t</Properties>
\t</Form>`),
  'DataProcessors/Обработка/Forms/Форма/Ext/Form.xml': `<Form ${xmlns(v8('8.3/xcf/logform'), FNS)} version="2.21">
\t<AutoCommandBar name="ФормаКоманднаяПанель" id="-1"/>
\t<Attributes/>
\t<Commands>
\t\t<Command name="Команда" id="1000000">
\t\t\t<Action callType="Before">Р_КомандаПеред</Action>
\t\t\t<Action callType="After">Р_КомандаПосле</Action>
\t\t</Command>
\t</Commands>
\t<BaseForm version="2.21">
\t\t<AutoCommandBar name="ФормаКоманднаяПанель" id="-1"/>
\t\t<Attributes/>
\t</BaseForm>
</Form>`,
};

test('every handler of an extension command survives XML -> EDT -> XML without keep', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'edt-xml-actions-'));
  try {
    const dump = path.join(tmp, 'xml');
    for (const [rel, t] of Object.entries(FILES)) {
      const f = path.join(dump, ...rel.split('/'));
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, `﻿<?xml version="1.0" encoding="UTF-8"?>\n${t}`.replace(/\n/g, '\r\n'));
    }
    run('xml2edt', dump, path.join(tmp, 'edt'), '--no-keep');
    const form = fs.readFileSync(path.join(tmp, 'edt', 'src', 'DataProcessors', 'Обработка', 'Forms', 'Форма', 'Form.form'), 'utf8');
    const container = form.match(/<action xsi:type="form:FormExtensionCommandHandlerContainer">[\s\S]*?<\/action>/)?.[0] ?? '';
    assert.deepEqual([...container.matchAll(/<name>([^<]*)<\/name>/g)].map((m) => m[1]), ['Р_КомандаПеред', 'Р_КомандаПосле']);
    assert.match(container, /<callType>After<\/callType>/);
    const log = run('edt2xml', path.join(tmp, 'edt'), path.join(tmp, 'back'));
    assert.doesNotMatch(log, /form-rev-gap|form-rev-command-handlers/);
    const rel = ['DataProcessors', 'Обработка', 'Forms', 'Форма', 'Ext', 'Form.xml'];
    assert.equal(fs.readFileSync(path.join(tmp, 'back', ...rel), 'utf8'), fs.readFileSync(path.join(dump, ...rel), 'utf8'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
