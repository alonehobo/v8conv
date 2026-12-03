// External data processors and reports through the own XML <-> EDT converter (tools/edt-xml) and v8conv:
// the dump holds <Name>.xml at its root, EDT keeps the object in src/ExternalDataProcessors|ExternalReports/<Name>/.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { splitKeep } from '../tools/edt-xml/xml-keep.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const node = (args) => spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const fixture = (name) => path.join(root, 'tests', 'fixtures', 'v8-export', name);

/** Relative paths of every file under `dir`. */
function files(dir) {
  const out = [];
  const walk = (d, rel) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walk(path.join(d, e.name), r); else out.push(r);
    }
  };
  walk(dir, '');
  return out.sort();
}

function tmpDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edt-xml-external-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('an external data processor goes XML -> EDT -> XML byte for byte (8.3 and 8.5 formats)', (t) => {
  const tmp = tmpDir(t);
  for (const name of ['native-flowchart-context-83', 'native-flowchart-context-85']) {
    const dump = path.join(tmp, name, 'dump');
    const work = path.join(tmp, name, 'work');
    assert.equal(node(['tools/v8-pack.mjs', 'unpack', fixture(`${name}.epf`), dump]).status, 0);
    const r = node(['tools/edt-xml/cli.mjs', 'xmltrip', dump, work, '--jobs=1']);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /equal 100\.0%; diff 0, missing 0, extra 0/);
    // The EDT project: an external-objects project with the object under its own folder.
    const project = path.join(work, 'edt', 'work');
    const src = files(path.join(project, 'src'));
    assert.deepEqual(src, [
      'ExternalDataProcessors/Проба/Forms/Форма/Attributes/Custom/ExtInfo/GraphicalScheme.scheme',
      'ExternalDataProcessors/Проба/Forms/Форма/Attributes/Lines/ExtInfo/GraphicalScheme.scheme',
      'ExternalDataProcessors/Проба/Forms/Форма/Form.form',
      'ExternalDataProcessors/Проба/ObjectModule.bsl',
      'ExternalDataProcessors/Проба/Templates/Текст/Template.txt',
      'ExternalDataProcessors/Проба/Проба.mdo',
    ]);
    assert.match(fs.readFileSync(path.join(project, '.project'), 'utf8'), /<nature>com\._1c\.g5\.v8\.dt\.core\.V8ExternalObjectsNature<\/nature>/);
    assert.match(fs.readFileSync(path.join(project, 'DT-INF', 'PROJECT.PMF'), 'utf8'), name.endsWith('85') ? /Runtime-Version: 8\.5\.1/ : /Runtime-Version: 8\.3\.27/);
    const mdo = fs.readFileSync(path.join(project, 'src', 'ExternalDataProcessors', 'Проба', 'Проба.mdo'), 'utf8');
    assert.match(mdo, /^<mdclass:ExternalDataProcessor /m);
    assert.match(mdo, /<containedObjects classId="c3831ec8-d8d5-4f93-8a22-f9bfae07327f" objectId="30000000-0000-0000-0000-000000000002"\/>/);
  }
});

test('binary files of an external object are copied, not kept as text in its .mdo', (t) => {
  const tmp = tmpDir(t);
  const dump = path.join(tmp, 'dump');
  assert.equal(node(['tools/v8-pack.mjs', 'unpack', fixture('native-flowchart-context-85.epf'), dump]).status, 0);
  // Not UTF-8: decoded as text it would come back with replacement characters.
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0xff, 0xfe, 0x00, 0x80, 0xc3, 0x28]);
  const rel = 'Проба/Forms/Форма/Ext/Form/Items/Картинка/Picture.png';
  fs.mkdirSync(path.dirname(path.join(dump, rel)), { recursive: true });
  fs.writeFileSync(path.join(dump, rel), png);
  const project = path.join(tmp, 'edt');
  let r = node(['tools/edt-xml/cli.mjs', 'xml2edt', dump, project, '--jobs=1']);
  assert.ok([0, 3].includes(r.status), r.stderr);
  const obj = path.join(project, 'src', 'ExternalDataProcessors', 'Проба');
  assert.ok(fs.readFileSync(path.join(obj, 'Forms', 'Форма', 'Items', 'Картинка', 'Picture.png')).equals(png));
  assert.equal(splitKeep(fs.readFileSync(path.join(obj, 'Проба.mdo'), 'utf8')).keep?.f?.[rel], undefined, 'not kept as text');
  r = node(['tools/edt-xml/cli.mjs', 'edt2xml', project, path.join(tmp, 'back'), '--jobs=1']);
  assert.ok([0, 3].includes(r.status), r.stderr);
  assert.ok(fs.readFileSync(path.join(tmp, 'back', rel)).equals(png));
});

test('an external report goes XML -> EDT -> XML byte for byte', (t) => {
  const tmp = tmpDir(t);
  const dump = path.join(root, 'packages', '1c-form-viewer', 'tests', 'fixtures', 'check-corpus', 'base', 'erf');
  const work = path.join(tmp, 'work');
  const r = node(['tools/edt-xml/cli.mjs', 'xmltrip', dump, work, '--jobs=1']);
  // EDT keeps template line ends as CRLF: a known loss, kept in the EDT file and given back (code 3).
  assert.ok([0, 3].includes(r.status), r.stderr);
  assert.doesNotMatch(r.stderr, /mdo-unseen-context|mdo-rev-unseen-context|mdo-rev-unknown-feature/);
  assert.match(r.stdout, /equal 100\.0%; diff 0, missing 0, extra 0/);
  assert.ok(fs.existsSync(path.join(work, 'edt', 'work', 'src', 'ExternalReports', 'Отчёт', 'Отчёт.mdo')));
});

test('v8conv bin2edt / edt2bin carry an EPF through an EDT project', (t) => {
  const tmp = tmpDir(t);
  const epf = fixture('native-flowchart-context-85.epf');
  const project = path.join(tmp, 'edt');
  let r = node(['tools/v8conv.mjs', 'bin2edt', epf, project, '--jobs=1']);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(fs.existsSync(path.join(project, 'src', 'ExternalDataProcessors', 'Проба', 'Проба.mdo')));
  // A processor is not a report: the file kind must fit the project.
  r = node(['tools/v8conv.mjs', 'edt2bin', project, path.join(tmp, 'back.erf')]);
  assert.equal(r.status, 2);
  r = node(['tools/v8conv.mjs', 'edt2bin', project, path.join(tmp, 'back.epf'), '--jobs=1']);
  assert.equal(r.status, 0, r.stderr);
  for (const [file, out] of [[epf, 'd0'], [path.join(tmp, 'back.epf'), 'd1']]) assert.equal(node(['tools/v8-pack.mjs', 'unpack', file, path.join(tmp, out)]).status, 0);
  const a = files(path.join(tmp, 'd0'));
  assert.deepEqual(files(path.join(tmp, 'd1')), a);
  for (const rel of a) assert.ok(fs.readFileSync(path.join(tmp, 'd0', rel)).equals(fs.readFileSync(path.join(tmp, 'd1', rel))), rel);
});
