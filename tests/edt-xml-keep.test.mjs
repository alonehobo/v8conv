import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import efs, { setEdtView, plannedDirs, setEdtCache } from '../tools/edt-xml/edt-fs.mjs';
import { makePatch, applyPatch } from '../tools/edt-xml/xml-keep.mjs';
import { rightsToXml } from '../tools/edt-xml/rights.mjs';
import { keepPhase } from '../tools/edt-xml/keep-inline.mjs';
import { configuratorEol } from '../tools/edt-xml/io.mjs';

const temp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'edt-xml-keep-'));

test('the single-pass keep view: own files from memory, planned files exist, a too early read fails', () => {
  const src = temp();
  try {
    fs.mkdirSync(path.join(src, 'Catalogs', 'А'), { recursive: true });
    fs.writeFileSync(path.join(src, 'Catalogs', 'А', 'А.mdo'), 'disk');
    const abs = (rel) => path.resolve(src, ...rel.split('/'));
    const planned = new Map([[abs('Catalogs/А/А.mdo'), 1], [abs('Catalogs/Б/Б.mdo'), 1], [abs('Catalogs/Б/Forms/Ф/Form.form'), 2]]);
    const overlay = new Map([[abs('Catalogs/Б/Forms/Ф/Form.form'), Buffer.from('mine')]]);
    setEdtView({ overlay, planned, dirs: plannedDirs(planned), phase: 2 });
    try {
      assert.equal(efs.readFileSync(abs('Catalogs/Б/Forms/Ф/Form.form'), 'utf8'), 'mine');
      // An earlier phase is on disk.
      assert.equal(efs.readFileSync(abs('Catalogs/А/А.mdo'), 'utf8'), 'disk');
      assert.ok(efs.existsSync(abs('Catalogs/Б/Forms')));
      assert.deepEqual(efs.readdirSync(abs('Catalogs')), ['А', 'Б']);
      setEdtView({ overlay: new Map(), planned, dirs: plannedDirs(planned), phase: 1 });
      // Not written yet by another worker: it exists, and reading it is an error, not a miss.
      assert.ok(efs.existsSync(abs('Catalogs/Б/Б.mdo')));
      assert.throws(() => efs.readFileSync(abs('Catalogs/Б/Б.mdo')), /before its phase wrote it/);
    } finally {
      setEdtView(null);
    }
    assert.ok(!efs.existsSync(abs('Catalogs/Б/Б.mdo')));
    assert.deepEqual(efs.readdirSync(path.join(src, 'Catalogs')), ['А']);
  } finally {
    fs.rmSync(src, { recursive: true, force: true });
  }
});

test('phases: the configuration, common pictures and attributes first, then descriptors, then the rest', () => {
  assert.equal(keepPhase({ kind: 'object', target: 'Configuration/Configuration.mdo' }), 0);
  assert.equal(keepPhase({ kind: 'binary', target: 'CommonPictures/К/Picture.png' }), 0);
  assert.equal(keepPhase({ kind: 'object', target: 'Catalogs/А/А.mdo' }), 1);
  assert.equal(keepPhase({ kind: 'convert', target: 'Catalogs/А/Forms/Ф/Form.form' }), 2);
});

test('a keep patch brings the dump text back, also past the change limit of the diff', () => {
  const ours = Array.from({ length: 9000 }, (_, i) => `line ${i % 97}\r\n`).join('');
  const theirs = ours.split('\r\n').map((l, i) => (i % 2 ? l : `${l}!`)).join('\r\n');
  for (const [a, b] of [[ours, theirs], ['a\r\nb\r\nc\r\n', 'a\r\nB\nc\r\n'], ['', 'x\r\n']]) {
    assert.equal(applyPatch(a, makePatch(a, b), true, 'f'), b);
  }
  assert.equal(makePatch('same', 'same'), null);
});

test('rights go back with LF inside a restriction condition, CRLF elsewhere', () => {
  const src = temp();
  try {
    fs.mkdirSync(path.join(src, 'Roles', 'Р'), { recursive: true });
    const edt = '<?xml version="1.0" encoding="UTF-8"?>\r\n<Rights xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns="http://v8.1c.ru/8.2/roles" xsi:type="Rights">\r\n\t<condition>#Если\r\n#Тогда</condition>\r\n</Rights>\r\n';
    fs.writeFileSync(path.join(src, 'Roles', 'Р', 'Rights.rights'), edt);
    const xml = rightsToXml({ root: src, rel: 'Roles/Р/Rights.rights' }).toString('utf8');
    assert.match(xml, /<condition>#Если\n#Тогда<\/condition>\r\n<\/Rights>$/);
  } finally {
    fs.rmSync(src, { recursive: true, force: true });
  }
});

test('the read cache of a run keeps files under the EDT folder only', () => {
  const dir = temp();
  try {
    const src = path.join(dir, 'src'), other = path.join(dir, 'dump');
    fs.mkdirSync(src); fs.mkdirSync(other);
    const a = path.join(src, 'a.mdo'), b = path.join(other, 'b.xml');
    fs.writeFileSync(a, 'one'); fs.writeFileSync(b, 'one');
    setEdtCache(src);
    try {
      assert.equal(efs.readFileSync(a, 'utf8'), 'one');
      assert.equal(efs.readFileSync(b, 'utf8'), 'one');
      fs.writeFileSync(a, 'two'); fs.writeFileSync(b, 'two');
      assert.equal(efs.readFileSync(a, 'utf8'), 'one');
      assert.equal(efs.readFileSync(b, 'utf8'), 'two');
      const names = efs.readdirSync(src);
      names.push('x');
      assert.deepEqual(efs.readdirSync(src), ['a.mdo']);
    } finally {
      setEdtCache(null);
    }
    assert.equal(efs.readFileSync(a, 'utf8'), 'two');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('the Configurator line ends of a template: CRLF between markup and in base64, LF in texts', () => {
  const b64 = 'QUJD'.repeat(20), more = 'QUJD'.repeat(11);
  const t = ['<a>', '\t<v8:content>', '</v8:content>', '<q>ВЫБРАТЬ', 'ИЗ Т</q>', `<d>${b64}`, more, '</d>', '<e/>', '</a>'].join('\n');
  const want = ['<a>\r\n', '\t<v8:content>\n', '</v8:content>\r\n', '<q>ВЫБРАТЬ\n', 'ИЗ Т</q>\r\n', `<d>${b64}\r\n`, `${more}\r\n`, '</d>\r\n', '<e/>\r\n', '</a>'].join('');
  assert.equal(configuratorEol(t), want);
});
