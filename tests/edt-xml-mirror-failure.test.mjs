// --mirror with --objects (#6): an object whose source fails to convert keeps its old files in the target;
// an object gone from the source is still deleted there.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'tools', 'v8conv.mjs');
const run = (...args) => spawnSync(process.execPath, [CLI, ...args, '--jobs=1', ...(args[0] === 'xml2edt' ? ['--no-keep'] : [])], { encoding: 'utf8' });
const put = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };

function pair() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'v8conv-mirror-'));
  const xml = path.join(root, 'xml'), edt = path.join(root, 'edt');
  put(path.join(xml, 'Configuration.xml'), `<MetaDataObject xmlns="http://v8.1c.ru/8.3/MDClasses" version="2.21">
  <Configuration uuid="11111111-0000-4000-8000-000000000001">
    <Properties><Name>Sample</Name></Properties>
  </Configuration>
</MetaDataObject>
`);
  put(path.join(edt, 'src', 'Configuration', 'Configuration.mdo'), `<mdclass:Configuration xmlns:mdclass="http://g5.1c.ru/v8/dt/metadata/mdclass" uuid="11111111-0000-4000-8000-000000000001">
  <name>Sample</name>
</mdclass:Configuration>
`);
  return { root, xml, edt };
}

test('xml2edt --mirror keeps the files of an object whose source fails', () => {
  const { root, xml, edt } = pair();
  try {
    const target = path.join(edt, 'src', 'Catalogs', 'Sample', 'Sample.mdo');
    put(target, '<mdclass:Catalog xmlns:mdclass="http://g5.1c.ru/v8/dt/metadata/mdclass" uuid="11111111-0000-4000-8000-000000000002">\n  <name>Sample</name>\n</mdclass:Catalog>\n');
    put(path.join(xml, 'Catalogs', 'Sample.xml'), 'malformed description\n');
    const r = run('xml2edt', xml, edt, '--mirror', '--objects=Catalogs/Sample');
    assert.equal(r.status, 1, r.stderr);
    assert.ok(fs.existsSync(target), 'the old EDT file is kept');
    assert.match(r.stdout, /"keptAfterFailure":1/);
    // The object gone from the source (with the configuration, as a removal needs): --mirror deletes it.
    fs.rmSync(path.join(xml, 'Catalogs'), { recursive: true });
    const g = run('xml2edt', xml, edt, '--mirror', '--objects=Catalogs/Sample,Configuration');
    assert.ok(!fs.existsSync(target), 'a removed object is deleted');
    // This minimal Configuration.xml does not convert: its EDT file stays too.
    assert.ok(fs.existsSync(path.join(edt, 'src', 'Configuration', 'Configuration.mdo')), g.stdout);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('edt2xml --mirror keeps the files of an object whose source fails', () => {
  const { root, xml, edt } = pair();
  try {
    const target = path.join(xml, 'Catalogs', 'Sample.xml');
    put(target, '<MetaDataObject xmlns="http://v8.1c.ru/8.3/MDClasses" version="2.21"><Catalog uuid="11111111-0000-4000-8000-000000000002"><Properties><Name>Sample</Name></Properties></Catalog></MetaDataObject>\n');
    put(path.join(edt, 'src', 'Catalogs', 'Sample', 'Sample.mdo'), 'malformed description\n');
    const r = run('edt2xml', edt, xml, '--mirror', '--objects=Catalogs/Sample');
    assert.equal(r.status, 1, r.stderr);
    assert.ok(fs.existsSync(target), 'the old XML file is kept');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
