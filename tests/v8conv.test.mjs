import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMMANDS, main, parseArgs, UsageError } from '../tools/v8conv.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** main() with the console and the converters captured. */
function call(argv, codes = []) {
  const out = [], err = [], steps = [];
  const code = main(argv, { out: (s) => out.push(s), err: (s) => err.push(s), run: (s) => { steps.push(s); return codes[steps.length - 1] ?? 0; } });
  return { code, out: out.join('\n'), err: err.join('\n'), steps };
}

test('help: overall, per command, version', () => {
  for (const argv of [['--help'], ['-h'], ['help']]) {
    const r = call(argv);
    assert.equal(r.code, 0);
    for (const name of Object.keys(COMMANDS)) assert.match(r.out, new RegExp(`\\n  ${name} `));
  }
  assert.equal(call([]).code, 2);
  for (const name of Object.keys(COMMANDS)) {
    for (const argv of [['help', name], [name, '--help'], [name, 'a', '-h']]) {
      const r = call(argv);
      assert.equal(r.code, 0);
      assert.match(r.out, new RegExp(`^v8conv ${name} — `));
      for (const o of COMMANDS[name].options) assert.ok(r.out.includes(`--${o.name}`), `${name} --${o.name}`);
      assert.equal(r.steps.length, 0);
    }
  }
  assert.match(call(['-V']).out, /^v8conv \d+\.\d+\.\d+/);
});

test('bad calls exit 2 with a hint and run nothing', () => {
  let r = call(['unpak', 'a', 'b']);
  assert.equal(r.code, 2);
  assert.match(r.err, /«unpack»/);
  r = call(['pack', 'dir', 'f.cf', '--fromat=85']);
  assert.equal(r.code, 2);
  assert.match(r.err, /--format\?/);
  assert.equal(call(['pack', 'dir']).code, 2);
  assert.equal(call(['pack', 'dir', 'f.cf', 'extra']).code, 2);
  assert.equal(call(['pack', 'dir', 'f.cf', '--format']).code, 2);
  assert.equal(call(['pack', 'dir', 'f.cf', '--require-complete=yes']).code, 2);
  assert.equal(call(['pack', 'dir', 'f.cf', '-x']).code, 2);
  assert.equal(call(['help', 'nope']).code, 2);
  assert.throws(() => parseArgs('pack', ['d', 'f', '--notes=a', '--notes=b']), UsageError);
});

test('options pass through as --name=value, both spellings', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v8conv-test-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const cf = path.join(tmp, 'a.cf');
  fs.writeFileSync(path.join(tmp, 'Configuration.xml'), '');
  fs.writeFileSync(cf, '');
  const r = call(['pack', tmp, 'f.cf', '--format', '85', '--source=s.cf', '--require-complete']);
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(r.steps, [{ tool: 'pack', argv: ['pack', tmp, 'f.cf', '--format=85', '--source=s.cf', '--require-complete'] }]);
  // unpack with --hash needs no output folder
  assert.deepEqual(call(['unpack', cf, '--hash=h.json']).steps[0].argv, ['unpack', cf, '--hash=h.json']);
  assert.deepEqual(call(['compare', 'a', 'b', '--', '-odd']).code, 2);
});

test('bin2edt and edt2bin route options to their steps and clean the scratch folder', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v8conv-test-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const cf = path.join(tmp, 'base.cf');
  fs.writeFileSync(cf, '');
  const parent = path.join(tmp, 'parent');
  fs.mkdirSync(parent);
  let r = call(['bin2edt', cf, path.join(tmp, 'edt'), '--format=85', '--jobs', '2', '--parent', parent]);
  assert.equal(r.code, 0, r.err);
  const [unpack, convert] = r.steps;
  assert.equal(unpack.tool, 'pack');
  assert.deepEqual(unpack.argv.slice(0, 2), ['unpack', cf]);
  assert.deepEqual(unpack.argv.slice(3), ['--format=85', `--parent=${parent}`]);
  const work = unpack.argv[2];
  assert.equal(convert.tool, 'edt');
  assert.deepEqual(convert.argv, ['xml2edt', work, path.join(tmp, 'edt'), '--jobs=2', `--base-dump=${parent}`]);
  assert.equal(fs.existsSync(work), false, 'the scratch folder is removed');

  // a failing step stops the run with its code; warnings (3) of the first step do not
  assert.equal(call(['bin2edt', cf, path.join(tmp, 'edt2')], [1]).steps.length, 1);
  assert.equal(call(['bin2edt', cf, path.join(tmp, 'edt2')], [1]).code, 1);
  r = call(['bin2edt', cf, path.join(tmp, 'edt2')], [3, 0]);
  assert.equal(r.steps.length, 2);
  assert.equal(r.code, 3);

  // a non-empty project folder is refused before unpacking
  fs.mkdirSync(path.join(tmp, 'busy'));
  fs.writeFileSync(path.join(tmp, 'busy', 'x'), '');
  assert.equal(call(['bin2edt', cf, path.join(tmp, 'busy')]).code, 2);
  assert.equal(call(['bin2edt', cf, path.join(tmp, 'busy'), '--force']).code, 0);
  // an external data processor or report takes the same two steps
  fs.writeFileSync(path.join(tmp, 'a.epf'), '');
  r = call(['bin2edt', path.join(tmp, 'a.epf'), path.join(tmp, 'e')]);
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(r.steps.map((s) => s.argv[0]), ['unpack', 'xml2edt']);

  // edt2bin: an EDT project of a configuration, --work kept and mirrored
  const project = path.join(tmp, 'proj');
  fs.mkdirSync(path.join(project, 'src', 'Configuration'), { recursive: true });
  fs.writeFileSync(path.join(project, 'src', 'Configuration', 'Configuration.mdo'), '');
  const keep = path.join(tmp, 'keep');
  fs.mkdirSync(keep);
  fs.writeFileSync(path.join(keep, 'Configuration.xml'), '');
  r = call(['edt2bin', project, path.join(tmp, 'out.cf'), '--work', keep, '--jobs=1', '--source=base.cf']);
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(r.steps.map((s) => s.argv), [
    ['edt2xml', project, keep, '--jobs=1', '--mirror'],
    ['pack', keep, path.join(tmp, 'out.cf'), '--source=base.cf'],
  ]);
  assert.equal(fs.existsSync(path.join(keep, 'Configuration.xml')), true, '--work is kept');
  assert.equal(call(['edt2bin', tmp, path.join(tmp, 'out.cf')]).code, 2, 'not an EDT project');
});

test('external data processors and reports: dumps and projects are accepted, edt2bin needs one object of the file kind', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v8conv-ext-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const write = (rel, text = '') => { fs.mkdirSync(path.dirname(path.join(tmp, rel)), { recursive: true }); fs.writeFileSync(path.join(tmp, rel), text); };
  // A dump: the root descriptor of an external object, no Configuration.xml.
  write('dump/Проба.xml', '﻿<?xml version="1.0" encoding="UTF-8"?>\n<MetaDataObject xmlns="http://v8.1c.ru/8.3/MDClasses" version="2.20">\n\t<ExternalDataProcessor uuid="1">');
  let r = call(['xml2edt', path.join(tmp, 'dump'), path.join(tmp, 'p1')]);
  assert.equal(r.code, 0, r.err);
  write('notdump/readme.xml', '<a/>');
  assert.equal(call(['xml2edt', path.join(tmp, 'notdump'), path.join(tmp, 'p2')]).code, 2);
  // A project of external objects.
  write('ep/src/ExternalDataProcessors/Проба/Проба.mdo');
  assert.equal(call(['edt2xml', path.join(tmp, 'ep'), path.join(tmp, 'x1')]).code, 0);
  r = call(['edt2bin', path.join(tmp, 'ep'), path.join(tmp, 'out.epf')]);
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(r.steps.map((s) => s.argv[0]), ['edt2xml', 'pack']);
  assert.match(call(['edt2bin', path.join(tmp, 'ep'), path.join(tmp, 'out.erf')]).err, /\.epf/);
  assert.equal(call(['edt2bin', path.join(tmp, 'ep'), path.join(tmp, 'out.cf')]).code, 2);
  write('ep/src/ExternalReports/Отчёт/Отчёт.mdo');
  assert.match(call(['edt2bin', path.join(tmp, 'ep'), path.join(tmp, 'out.epf')]).err, /2 внешних объектов/);
  // A configuration project does not become an external file.
  write('cp/src/Configuration/Configuration.mdo');
  assert.equal(call(['edt2bin', path.join(tmp, 'cp'), path.join(tmp, 'out.epf')]).code, 2);
});

test('docs/v8conv.md names every command and option', () => {
  /* in the published package this document is its README.md */
  const own = path.join(root, 'docs', 'v8conv.md');
  const doc = fs.readFileSync(fs.existsSync(own) ? own : path.join(root, 'README.md'), 'utf8');
  for (const [name, c] of Object.entries(COMMANDS)) {
    assert.ok(doc.includes(`\`${name} `), `command ${name}`);
    for (const o of c.options) assert.ok(doc.includes(`--${o.name}`), `${name} --${o.name}`);
  }
});
