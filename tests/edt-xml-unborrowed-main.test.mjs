// A borrowed form of an extension that does not borrow its main attribute (#7): Designer 8.3.27 refuses the commands of
// a dynamic list in its root command set and a title path through the attribute; the base object's commands, a path
// Designer wrote by ids and the current row of a table stay.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'tools', 'v8conv.mjs');
const put = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };
const NS = 'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:mdclass="http://g5.1c.ru/v8/dt/metadata/mdclass" xmlns:mdclassExtension="http://g5.1c.ru/v8/dt/metadata/mdclass/extension"';
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const adoptedForm = (name, n) => `  <forms uuid="${uuid(n)}" extendedConfigurationObject="${uuid(n + 100)}">
    <name>${name}</name>
    <objectBelonging>Adopted</objectBelonging>
    <extension xsi:type="mdclassExtension:BasicFormExtension">
      <extendedConfigurationObject>Checked</extendedConfigurationObject>
      <form>Extended</form>
    </extension>
  </forms>`;

const page = (name, id, titlePath) => `    <items xsi:type="form:FormGroup">
      <name>${name}</name>
      <id>${id}</id>
      <visible>true</visible>
      <enabled>true</enabled>
      <extendedTooltip>
        <name>${name}ExtendedTooltip</name>
        <id>${id + 10}</id>
        <type>Label</type>
      </extendedTooltip>
      <type>Page</type>
      <extInfo xsi:type="form:PageGroupExtInfo">
        <group>Vertical</group>
        <titleDataPath xsi:type="form:DataPath">
          <segments>${titlePath}</segments>
        </titleDataPath>
      </extInfo>
    </items>`;

const form = ({ items = '', commands = [] }) => `<?xml version="1.0" encoding="UTF-8"?>
<form:Form xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:form="http://g5.1c.ru/v8/dt/form">
${items}  <autoCommandBar>
    <name>ФормаКоманднаяПанель</name>
    <id>-1</id>
  </autoCommandBar>
${commands.map((c) => `  <excludedCommands>${c}</excludedCommands>\n`).join('')}</form:Form>
`;

/** A borrowed form: the same content in the form and in its base form (BaseForm/Form.form), as EDT keeps it. */
function borrowed(dir, spec) {
  put(path.join(dir, 'Form.form'), form(spec));
  put(path.join(dir, 'BaseForm', 'Form.form'), form(spec));
}

function project() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'v8conv-unborrowed-'));
  const src = path.join(root, 'edt', 'src');
  put(path.join(root, 'edt', 'DT-INF', 'PROJECT.PMF'), 'Manifest-Version: 1.0\nRuntime-Version: 8.3.27\n');
  put(path.join(src, 'Configuration', 'Configuration.mdo'), `<?xml version="1.0" encoding="UTF-8"?>
<mdclass:Configuration ${NS} uuid="${uuid(1)}">
  <name>Sample</name>
  <objectBelonging>Adopted</objectBelonging>
  <namePrefix>s_</namePrefix>
  <configurationExtensionCompatibilityMode>8.3.27</configurationExtensionCompatibilityMode>
  <configurationExtensionPurpose>Customization</configurationExtensionPurpose>
  <catalogs>Catalog.Item</catalogs>
  <dataProcessors>DataProcessor.Tool</dataProcessors>
</mdclass:Configuration>
`);
  put(path.join(src, 'Catalogs', 'Item', 'Item.mdo'), `<?xml version="1.0" encoding="UTF-8"?>
<mdclass:Catalog ${NS} uuid="${uuid(2)}" extendedConfigurationObject="${uuid(102)}">
  <name>Item</name>
  <objectBelonging>Adopted</objectBelonging>
${adoptedForm('ItemForm', 3)}
</mdclass:Catalog>
`);
  put(path.join(src, 'DataProcessors', 'Tool', 'Tool.mdo'), `<?xml version="1.0" encoding="UTF-8"?>
<mdclass:DataProcessor ${NS} uuid="${uuid(4)}" extendedConfigurationObject="${uuid(104)}">
  <name>Tool</name>
  <objectBelonging>Adopted</objectBelonging>
${adoptedForm('ListForm', 5)}
${adoptedForm('ConstantsForm', 6)}
</mdclass:DataProcessor>
`);
  // The base form's main attribute is a dynamic list: Refresh names it.
  borrowed(path.join(src, 'DataProcessors', 'Tool', 'Forms', 'ListForm'), { commands: ['Close', 'Delete', 'Refresh', 'SetDeletionMark'] });
  // A constants set: Write is its own, kept.
  borrowed(path.join(src, 'DataProcessors', 'Tool', 'Forms', 'ConstantsForm'), { commands: ['Write'] });
  // The catalog's object: Delete and Write are its own, kept; a path through Объект goes, one Designer wrote by ids stays.
  borrowed(path.join(src, 'Catalogs', 'Item', 'Forms', 'ItemForm'), {
    commands: ['Delete', 'Write'],
    items: `  <items xsi:type="form:FormGroup">
    <name>Pages</name>
    <id>1</id>
${page('Rows', 2, 'Объект.Rows.RowsCount')}
${page('Others', 3, `1/0:${uuid(9)}/100000000`)}
${page('Current', 4, 'Items.Rows.CurrentData.Name')}
    <type>Pages</type>
    <extInfo xsi:type="form:PagesGroupExtInfo"/>
  </items>
`,
  });
  return root;
}

test('edt2xml leaves out what a form that does not borrow its main attribute cannot resolve', () => {
  const root = project();
  try {
    const out = path.join(root, 'xml');
    const r = spawnSync(process.execPath, [CLI, 'edt2xml', path.join(root, 'edt'), out, '--jobs=1'], { encoding: 'utf8' });
    const read = (rel) => fs.readFileSync(path.join(out, ...rel.split('/'), 'Ext', 'Form.xml'), 'utf8');
    const halves = (t) => { const [own, base] = t.split('<BaseForm'); assert.ok(base, 'the base form is written'); return [own, base]; };
    const excluded = (t) => [...t.matchAll(/<ExcludedCommand>([^<]+)</g)].map((m) => m[1]);

    for (const part of halves(read('DataProcessors/Tool/Forms/ListForm'))) assert.deepEqual(excluded(part), ['Close'], r.stdout + r.stderr);
    for (const part of halves(read('DataProcessors/Tool/Forms/ConstantsForm'))) assert.deepEqual(excluded(part), ['Write']);
    for (const part of halves(read('Catalogs/Item/Forms/ItemForm'))) {
      assert.deepEqual(excluded(part), ['Delete', 'Write']);
      assert.doesNotMatch(part, /Объект\.Rows\.RowsCount/);
      assert.match(part, new RegExp(`<TitleDataPath>1/0:${uuid(9)}/100000000</TitleDataPath>`));
      assert.match(part, /<TitleDataPath>Items\.Rows\.CurrentData\.Name<\/TitleDataPath>/, 'the current row of a table stays');
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
