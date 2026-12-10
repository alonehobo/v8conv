// An extension's EDT project written back as Designer dumps it: what EDT keeps elsewhere or not at all, measured on
// 59 extension dumps against Designer.
//  - the extension's own compatibility mode: the command interface states, AnyRef or AnyIBRef;
//  - a module file of the configuration: its state Extended, the ordinary application's module included;
//  - Notify in a borrowed object's block: property states after the generated types;
//  - a borrowed exchange plan's changed content: ExtensionProperty with State Modify;
//  - a borrowed defined type with an empty typeExtension: an empty Type; an own object without a synonym: an empty one.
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
  assert.ok(r.status === 0 || r.status === 3, r.stdout + r.stderr);
  return r.stdout + r.stderr;
};

const id = (n) => `33333333-0000-4000-8000-${String(n).padStart(12, '0')}`;
const head = (kind, attrs) => `<?xml version="1.0" encoding="UTF-8"?>
<mdclass:${kind} xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:mdclass="http://g5.1c.ru/v8/dt/metadata/mdclass" xmlns:mdclassExtension="http://g5.1c.ru/v8/dt/metadata/mdclass/extension" ${attrs}>`;
const produced = (kinds, from) => `  <producedTypes>
${kinds.map((k, i) => `    <${k}Type typeId="${id(from + 2 * i)}" valueTypeId="${id(from + 2 * i + 1)}"/>`).join('\n')}
  </producedTypes>`;
const OBJ = ['object', 'ref', 'selection', 'list', 'manager'];

function project(mode) {
  return {
    '.project': `<?xml version="1.0" encoding="UTF-8"?>
<projectDescription><name>Проба</name><comment></comment><projects></projects><buildSpec></buildSpec><natures><nature>com._1c.g5.v8.dt.core.V8ExtensionNature</nature></natures></projectDescription>`,
    'DT-INF/PROJECT.PMF': 'Manifest-Version: 1.0\nRuntime-Version: 8.3.27\n',
    'src/Configuration/Configuration.mdo': `${head('Configuration', `uuid="${id(1)}"`)}
  <name>Проба</name>
  <synonym>
    <key>ru</key>
    <value>Проба</value>
  </synonym>
  <objectBelonging>Adopted</objectBelonging>
  <extension xsi:type="mdclassExtension:ConfigurationExtension">
    <defaultRunMode>Checked</defaultRunMode>
    <defaultLanguage>Checked</defaultLanguage>
    <managedApplicationModule>Extended</managedApplicationModule>
  </extension>
  <keepMappingToExtendedConfigurationObjectsByIDs>true</keepMappingToExtendedConfigurationObjectsByIDs>
  <namePrefix>пр_</namePrefix>
  <configurationExtensionCompatibilityMode>${mode}</configurationExtensionCompatibilityMode>
  <configurationExtensionPurpose>Customization</configurationExtensionPurpose>
  <defaultRunMode>ManagedApplication</defaultRunMode>
  <scriptVariant>Russian</scriptVariant>
  <defaultLanguage>Language.Русский</defaultLanguage>
  <languages uuid="${id(2)}" extendedConfigurationObject="${id(3)}">
    <name>Русский</name>
    <objectBelonging>Adopted</objectBelonging>
    <extension xsi:type="mdclassExtension:LanguageExtension">
      <extendedConfigurationObject>Checked</extendedConfigurationObject>
      <languageCode>Checked</languageCode>
    </extension>
    <languageCode>ru</languageCode>
  </languages>
  <catalogs>Catalog.Контрагенты</catalogs>
  <catalogs>Catalog.пр_Заметки</catalogs>
  <definedTypes>DefinedType.Организация</definedTypes>
  <documents>Document.Заказ</documents>
  <exchangePlans>ExchangePlan.Обмен</exchangePlans>
</mdclass:Configuration>
`,
    'src/Configuration/ManagedApplicationModule.bsl': '\r\n',
    'src/Configuration/OrdinaryApplicationModule.bsl': '\r\n',
    'src/Catalogs/Контрагенты/Контрагенты.mdo': `${head('Catalog', `uuid="${id(10)}" extendedConfigurationObject="${id(11)}"`)}
${produced(OBJ, 100)}
  <name>Контрагенты</name>
  <objectBelonging>Adopted</objectBelonging>
  <extension xsi:type="mdclassExtension:CatalogExtension">
    <extendedConfigurationObject>Checked</extendedConfigurationObject>
  </extension>
</mdclass:Catalog>
`,
    'src/Catalogs/пр_Заметки/пр_Заметки.mdo': `${head('Catalog', `uuid="${id(12)}"`)}
${produced(OBJ, 120)}
  <name>пр_Заметки</name>
  <codeLength>9</codeLength>
  <descriptionLength>25</descriptionLength>
  <attributes uuid="${id(13)}">
    <name>Предмет</name>
    <type>
      <types>AnyRef</types>
    </type>
  </attributes>
</mdclass:Catalog>
`,
    'src/DefinedTypes/Организация/Организация.mdo': `${head('DefinedType', `uuid="${id(20)}" extendedConfigurationObject="${id(21)}"`)}
  <producedTypes>
    <containerType typeId="${id(200)}" valueTypeId="${id(201)}"/>
  </producedTypes>
  <name>Организация</name>
  <objectBelonging>Adopted</objectBelonging>
  <extension xsi:type="mdclassExtension:DefinedTypeExtension">
    <typeExtension/>
  </extension>
</mdclass:DefinedType>
`,
    'src/Documents/Заказ/Заказ.mdo': `${head('Document', `uuid="${id(30)}" extendedConfigurationObject="${id(31)}"`)}
${produced(OBJ, 300)}
  <name>Заказ</name>
  <objectBelonging>Adopted</objectBelonging>
  <extension xsi:type="mdclassExtension:DocumentExtension">
    <extendedConfigurationObject>Notify</extendedConfigurationObject>
    <objectModule>Extended</objectModule>
  </extension>
</mdclass:Document>
`,
    'src/Documents/Заказ/ObjectModule.bsl': '\r\n',
    'src/ExchangePlans/Обмен/Обмен.mdo': `${head('ExchangePlan', `uuid="${id(40)}" extendedConfigurationObject="${id(41)}" thisNode="${id(42)}"`)}
${produced(OBJ, 400)}
  <name>Обмен</name>
  <objectBelonging>Adopted</objectBelonging>
  <extension xsi:type="mdclassExtension:ExchangePlanExtension">
    <extendedConfigurationObject>Checked</extendedConfigurationObject>
    <content>Extended</content>
  </extension>
  <content>
    <mdObject>Catalog.Контрагенты</mdObject>
    <extension xsi:type="mdclassExtension:ExchangePlanContentItemExtension">
      <mdObject>Extended</mdObject>
    </extension>
  </content>
</mdclass:ExchangePlan>
`,
  };
}

function convert(mode) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'edt-xml-states-'));
  try {
    for (const [rel, t] of Object.entries(project(mode))) {
      const f = path.join(tmp, 'edt', ...rel.split('/'));
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, t);
    }
    run('edt2xml', path.join(tmp, 'edt'), path.join(tmp, 'xml'));
    const read = (rel) => fs.readFileSync(path.join(tmp, 'xml', ...rel.split('/')), 'utf8');
    return {
      cfg: read('Configuration.xml'), doc: read('Documents/Заказ.xml'), dt: read('DefinedTypes/Организация.xml'),
      own: read('Catalogs/пр_Заметки.xml'), content: read('ExchangePlans/Обмен/Ext/Content.xml'),
    };
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

const states = (xml) => [...(xml.match(/<InternalInfo>[\s\S]*?<\/InternalInfo>/)?.[0] ?? '')
  .matchAll(/<xr:Property>([^<]+)<\/xr:Property>\s*<xr:State>([^<]+)<\/xr:State>/g)].map((m) => `${m[1]}=${m[2]}`);

test('the extension\'s own compatibility mode decides what EDT keeps nowhere: command interface states, AnyRef', () => {
  const old = convert('8.3.12');
  const now = convert('8.3.27');
  // Below 8.3.27 both command interfaces are listed Extended (33 of 36 dumps), from 8.3.27 they are not (19 of 23).
  assert.deepEqual(states(old.cfg).filter((s) => s.includes('CommandInterface')), ['CommandInterface=Extended', 'MainSectionCommandInterface=Extended']);
  assert.deepEqual(states(now.cfg).filter((s) => s.includes('CommandInterface')), []);
  // A module file is Extended, the ordinary application's one too, which EDT's block leaves out.
  for (const x of [old, now]) {
    assert.ok(states(x.cfg).includes('ManagedApplicationModule=Extended'), x.cfg);
    assert.ok(states(x.cfg).includes('OrdinaryApplicationModule=Extended'), x.cfg);
  }
  // AnyRef is AnyIBRef from 8.3.24, as Designer writes the type set.
  assert.match(old.own, /<v8:TypeSet>cfg:AnyRef<\/v8:TypeSet>/);
  assert.match(now.own, /<v8:TypeSet>cfg:AnyIBRef<\/v8:TypeSet>/);
});

test('borrowed objects: Notify states, the changed content of a plan, an empty Type; own objects: an empty Synonym', () => {
  const x = convert('8.3.27');
  // Notify follows the generated types and leads the other property states.
  assert.deepEqual(states(x.doc), ['ExtendedConfigurationObject=Notify', 'ObjectModule=Extended']);
  const info = x.doc.match(/<InternalInfo>[\s\S]*?<\/InternalInfo>/)[0];
  assert.ok(info.lastIndexOf('<xr:GeneratedType') < info.indexOf('<xr:PropertyState>'), info);
  // The changed item is listed again under ExtensionProperty, after the items.
  assert.match(x.content, /<\/Item>\s*<ExtensionProperty>\s*<Item>\s*<Metadata>Catalog\.Контрагенты<\/Metadata>\s*<State>Modify<\/State>\s*<\/Item>\s*<\/ExtensionProperty>/);
  // A borrowed defined type of no own types: an empty Type, as in 111 of 179 dumps.
  assert.match(x.dt, /<Type\/>/);
  assert.match(x.own, /<Synonym\/>/);
});
