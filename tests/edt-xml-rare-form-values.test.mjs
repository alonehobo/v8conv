// Rare form values XML -> EDT as EDT's own import writes them (oracle of every element kind, 8.3.27, imported by EDT 2026.2):
// a table without a dynamic list keeps its dynamic list properties in DynamicListTableExtInfo (they were dropped),
// the rectangle of a multiple values picture is Square in EDT.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const node = (args) => spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

test('dynamic list properties of a plain table and a Rect picture shape reach EDT', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'edt-xml-rare-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const dump = path.join(tmp, 'dump');
  assert.equal(node(['tools/v8-pack.mjs', 'unpack', path.join(root, 'tests', 'fixtures', 'v8-export', 'native-flowchart-context-83.epf'), dump]).status, 0);
  const formXml = path.join(dump, 'Проба', 'Forms', 'Форма', 'Ext', 'Form.xml');
  const items = [
    '<Table name="Т1" id="901"><AutoRefresh>true</AutoRefresh><ContextMenu name="Т1КМ" id="902"/><AutoCommandBar name="Т1КП" id="903"/><ExtendedTooltip name="Т1РП" id="904"/></Table>',
    '<Table name="Т2" id="905"><AutoRefresh>false</AutoRefresh><ContextMenu name="Т2КМ" id="906"/><AutoCommandBar name="Т2КП" id="907"/><ExtendedTooltip name="Т2РП" id="908"/></Table>',
    '<InputField name="П1" id="909"><MultipleValuePictureShape>Rect</MultipleValuePictureShape><ContextMenu name="П1КМ" id="910"/><ExtendedTooltip name="П1РП" id="911"/></InputField>',
  ].join('');
  fs.writeFileSync(formXml, fs.readFileSync(formXml, 'utf8').replace('</ChildItems>', `${items}</ChildItems>`));
  const out = path.join(tmp, 'edt', 'work');
  const r = node(['tools/edt-xml/cli.mjs', 'xml2edt', dump, out, '--jobs=1']);
  assert.ok(r.status === 0 || r.status === 3, r.stderr);
  const form = fs.readFileSync(path.join(out, 'src', 'ExternalDataProcessors', 'Проба', 'Forms', 'Форма', 'Form.form'), 'utf8').replace(/<!--xml-keep:[\s\S]*?-->\r?\n?/, '');
  const item = (name) => {
    const m = new RegExp(`<name>${name}</name>[\\s\\S]*?(?=\\n  <items |\\n  <autoCommandBar>)`).exec(form);
    assert.ok(m, name);
    return m[0];
  };
  // Both tables get the extInfo, the one with the default value too (EDT writes its defaults there).
  assert.match(item('Т1'), /<extInfo xsi:type="form:DynamicListTableExtInfo">\s*<autoRefresh>true<\/autoRefresh>/);
  assert.match(item('Т2'), /<extInfo xsi:type="form:DynamicListTableExtInfo">/);
  assert.doesNotMatch(item('Т2'), /<autoRefresh>/);
  assert.match(item('П1'), /<multipleValuePictureShape>Square<\/multipleValuePictureShape>/);
});
