import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fixture = path.join(root, 'tests', 'fixtures', 'context-refs');
const PICTURE = '2b7e4c1a-9d3f-4e58-a6b0-71c5d2e8f904';
const STYLE = '8c3a5f27-1e64-4b9d-b0f2-6d7e9a1c4b58';

function v8conv(args) {
  return spawnSync(process.execPath, [path.join(root, 'tools', 'v8conv.mjs'), ...args], { encoding: 'utf8' });
}

test('pack with --context resolves what a form names of the configuration: pictures, style items, members, references, enumeration values', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'v8conv-context-pictures-'));
  try {
    const epf = path.join(dir, 'PictureRefs.epf'), notes = path.join(dir, 'notes.txt'), dump = path.join(dir, 'dump'), src = path.join(dir, 'src');
    fs.cpSync(path.join(fixture, 'epf'), src, { recursive: true });
    const items = path.join(src, 'PictureRefs', 'Forms', 'Form', 'Ext', 'Form', 'Items');
    fs.renameSync(path.join(items, 'Йод'), path.join(items, 'Йод'.normalize('NFD')));
    const packed = v8conv(['pack', src, epf, '--format=83', '--context=' + path.join(fixture, 'config'),
      '--require-complete', '--notes=' + notes]);
    assert.equal(packed.status, 0, packed.stdout + packed.stderr);
    assert.equal(fs.existsSync(notes) ? fs.readFileSync(notes, 'utf8').trim() : '', '');

    // the binary keeps them by id: unpacked without the context they come back as 0:<id>
    assert.equal(v8conv(['unpack', epf, dump]).status, 0);
    const form = fs.readFileSync(path.join(dump, 'PictureRefs', 'Forms', 'Form', 'Ext', 'Form.xml'), 'utf8');
    assert.match(form, new RegExp(`<ChoiceButtonPicture>\\s*<xr:Ref>0:${PICTURE}</xr:Ref>`));
    assert.match(form, new RegExp(`<Picture>\\s*<xr:Ref>0:${PICTURE}</xr:Ref>`));
    assert.match(form, new RegExp(`<TitleTextColor>0:${STYLE}</TitleTextColor>`));

    // as ibcmd 8.3.24 reads a form written by hand: a button without its type on the form is a usual one, the form's events
    // go by their ids, the group's default arrangement is no loss, and a picture file named in NFD is found
    assert.match(form, /<Button name="MarkButton" id="22">\s*<Type>UsualButton<\/Type>/);
    assert.ok(form.indexOf('<Event name="OnOpen">') < form.indexOf('<Event name="OnCreateAtServer">'), form);
    assert.match(form, /<PictureDecoration name="Йод" id="24">\s*<Picture>\s*<xr:Abs>Picture\.png<\/xr:Abs>/);
    assert.ok(fs.existsSync(path.join(dump, 'PictureRefs', 'Forms', 'Form', 'Ext', 'Form', 'Items', 'Йод', 'Picture.png')));

    // a form over the configuration's document: its attribute and a common attribute by id, an enumeration value of a choice list
    // by its type and value, and no posting properties (ibcmd drops them in an external object's form)
    const order = fs.readFileSync(path.join(dump, 'PictureRefs', 'Forms', 'OrderForm', 'Ext', 'Form.xml'), 'utf8');
    assert.match(order, /<DataPath>1\/0:5b9e2f41-86d3-4c0a-9e75-d1a3b8c06f2e<\/DataPath>/);
    assert.match(order, /<DataPath>1\/0:4e2d9b71-0c58-4f3a-9d16-a7b3c5e81f20<\/DataPath>/);
    assert.match(order, /xr:DesignTimeRef">9b5c2e17-4d83-4a6f-b021-3e8d7c6f5a94\.c3f81a6e-5d02-4b97-a4e3-1f6b9d20c845</);
    assert.doesNotMatch(order, /AutoTime|UsePostingMode|RepostOnWrite/);

    // a path through a reference attribute goes on in the object it refers to: its attribute by id, a standard one by its code,
    // from the configuration's document (Объект.Product.Article) and from the processor's own attribute (Объект.Item.Article)
    assert.match(order, /<DataPath>1\/0:2c58e9b0-7f13-4a6d-81e4-d0b7a3f9c562\/0:f7a04c2e-916b-4d85-b3e0-5c8d2a1f6e97<\/DataPath>/);
    assert.match(order, /<DataPath>1\/0:2c58e9b0-7f13-4a6d-81e4-d0b7a3f9c562\/-2<\/DataPath>/);
    assert.match(form, /<DataPath>1\/0:93d1b6f0-4e27-4c8a-a5f3-0b6e8d2c7a19\/0:f7a04c2e-916b-4d85-b3e0-5c8d2a1f6e97<\/DataPath>/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('without the context the same export is incomplete', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'v8conv-context-pictures-'));
  try {
    const packed = v8conv(['pack', path.join(fixture, 'epf'), path.join(dir, 'x.epf'), '--format=83', '--require-complete']);
    assert.notEqual(packed.status, 0);
    assert.match(packed.stdout + packed.stderr, /OWN_PACK_INCOMPLETE: .* \(замечаний: \d+\)/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
