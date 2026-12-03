import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseSelector, makeSelection, presence, staleFiles, pruneStale, assertMirrorTarget } from '../tools/edt-xml/select.mjs';

test('selectors name an object in Configurator or folder form; deeper names select their object', () => {
  assert.equal(parseSelector('Catalog.Товары'), 'Catalogs/Товары');
  assert.equal(parseSelector('Catalogs/Товары'), 'Catalogs/Товары');
  assert.equal(parseSelector('Catalogs/Товары.xml'), 'Catalogs/Товары');
  assert.equal(parseSelector('Catalogs\\Товары\\Товары.mdo'), 'Catalogs/Товары');
  assert.equal(parseSelector('Catalog.Товары.Form.ФормаЭлемента'), 'Catalogs/Товары');
  assert.equal(parseSelector('FilterCriterion.К'), 'FilterCriteria/К');
  assert.equal(parseSelector('ChartOfCharacteristicTypes.В'), 'ChartsOfCharacteristicTypes/В');
  assert.equal(parseSelector('BusinessProcess.П'), 'BusinessProcesses/П');
  assert.equal(parseSelector('Subsystem.А.Subsystem.Б'), 'Subsystems/А/Subsystems/Б');
  assert.equal(parseSelector('Subsystems/А/Subsystems/Б/Subsystems'), 'Subsystems/А/Subsystems/Б');
  assert.equal(parseSelector('Configuration'), 'Configuration');
  assert.equal(parseSelector('Ext/ManagedApplicationModule.bsl'), 'Configuration');
  assert.equal(parseSelector('Language.Русский'), 'Configuration');
  assert.equal(parseSelector('Languages/Русский.xml'), 'Configuration');
  assert.throws(() => parseSelector('Foo.Bar'), /not an object selector/);
  assert.throws(() => parseSelector('Catalog'), /not an object selector/);
});

test('a selection picks the files of its objects in both layouts', () => {
  const sel = makeSelection('Catalog.А, Configuration');
  assert.deepEqual(sel.objects, ['Catalogs/А', 'Configuration']);
  for (const rel of ['Catalogs/А.xml', 'Catalogs/А/Forms/Ф/Ext/Form.xml', 'Configuration.xml', 'Ext/SessionModule.bsl', 'Languages/Русский.xml']) assert.ok(sel.dump.test(rel), rel);
  for (const rel of ['Catalogs/АБ.xml', 'Catalogs/АБ/Ext/ObjectModule.bsl', 'Documents/А.xml']) assert.ok(!sel.dump.test(rel), rel);
  assert.ok(sel.edt.test('Catalogs/А/А.mdo') && sel.edt.test('Configuration/Configuration.mdo'));
  assert.ok(!sel.edt.test('Catalogs/АБ/АБ.mdo'));
  assert.ok(!makeSelection('Catalog.А').hasConfiguration && makeSelection('Catalog.А').withConfiguration().hasConfiguration);
});

test('an object on one side only is added or removed; on neither side it is missing', () => {
  const sel = makeSelection('Catalog.Есть,Catalog.Новый,Catalog.Удалён,Catalog.Нет');
  const src = new Set(['Catalogs/Есть', 'Catalogs/Новый']), dst = new Set(['Catalogs/Есть', 'Catalogs/Удалён']);
  assert.deepEqual(presence(sel, (o) => src.has(o), (o) => dst.has(o)), { changed: ['Catalogs/Новый', 'Catalogs/Удалён'], missing: ['Catalogs/Нет'] });
});

test('stale files are those of the scope the run did not write; pruning removes them and empty folders', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'edt-xml-select-'));
  try {
    const files = ['Catalogs/А/А.mdo', 'Catalogs/А/Forms/Ф/Form.form', 'Catalogs/Б/Б.mdo', 'Documents/Д/Д.mdo'];
    for (const rel of files) {
      fs.mkdirSync(path.join(root, path.dirname(rel)), { recursive: true });
      fs.writeFileSync(path.join(root, rel), 'x');
    }
    const outputs = [path.join(root, 'Catalogs', 'А', 'А.mdo')];
    const scope = makeSelection('Catalog.А,Document.Д').edt;
    const stale = staleFiles(root, files, outputs, scope);
    assert.deepEqual(stale, ['Catalogs/А/Forms/Ф/Form.form', 'Documents/Д/Д.mdo']);
    assert.deepEqual(staleFiles(root, files, outputs), files.slice(1));
    pruneStale(root, stale);
    assert.ok(!fs.existsSync(path.join(root, 'Catalogs', 'А', 'Forms')));
    assert.ok(!fs.existsSync(path.join(root, 'Documents')));
    assert.ok(fs.existsSync(path.join(root, 'Catalogs', 'А', 'А.mdo')) && fs.existsSync(path.join(root, 'Catalogs', 'Б', 'Б.mdo')));
    assert.throws(() => assertMirrorTarget(root, 'Configuration.xml', 'a dump'), /holds no Configuration.xml/);
    assert.doesNotThrow(() => assertMirrorTarget(path.join(root, 'absent'), 'Configuration.xml', 'a dump'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('mirror: files map to objects and changed prints name the changed objects', async () => {
  const { objectOf, changedObjects } = await import('../tools/edt-xml/mirror.mjs');
  assert.equal(objectOf('Catalogs/А/Forms/Ф/Form.form', 'edt'), 'Catalogs/А');
  assert.equal(objectOf('Catalogs/А/Ext/ObjectModule.bsl', 'xml'), 'Catalogs/А');
  assert.equal(objectOf('Languages/Русский.xml', 'xml'), 'Configuration');
  assert.equal(objectOf('ConfigDumpInfo.xml', 'xml'), null);
  const before = { 'Catalogs/А/А.mdo': [1, 1, 'a'], 'Catalogs/Б/Б.mdo': [1, 1, 'b'], 'Documents/Д/Д.mdo': [1, 1, 'd'] };
  const after = { 'Catalogs/А/А.mdo': [1, 2, 'a'], 'Catalogs/Б/Б.mdo': [2, 2, 'b2'], 'Enums/П/П.mdo': [1, 1, 'p'] };
  assert.deepEqual(changedObjects(before, after, 'edt'), ['Catalogs/Б', 'Documents/Д', 'Enums/П']);
});
