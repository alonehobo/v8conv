// The vendor list an EDT project keeps as the dump has it (v8conv issue #9): Configuration/ParentConfigurations.bin.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'tools', 'v8conv.mjs');
const run = (...args) => { const r = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8' }); return { status: r.status, text: r.stdout + r.stderr }; };
const id = (n) => `44444444-0000-4000-8000-${String(n).padStart(12, '0')}`;
const LIST = Buffer.from(`﻿{6,0,1,${id(1)},0,${id(2)},"2.2.37.1","Фирма ""Поставщик""","Vendor",1,0,0,${id(3)},${id(4)},0,0,1,${id(5)},0,1,0,0,0,1,0,1,0,1,1,1,1}`, 'utf8');
/** The parts every configuration consists of (ids of the platform). */
const CLASSES = ['9cd510cd-abfc-11d4-9434-004095e12fc7', '9fcd25a0-4822-11d4-9414-008048da11f9', 'e3687481-0a87-462c-a166-9f34594f9bba',
  '9de14907-ec23-4a07-96f0-85521cb6b53b', '51f2d5d8-ea4d-4064-8892-82951750031e', 'e68182ea-4237-4383-967f-90c1e3370bc7', 'fb282519-d103-4dd3-bc12-cb271d631dfc'];

function project(t, extra) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'v8conv-vendor-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const put = (rel, data) => { const f = path.join(dir, 'edt', rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); };
  put('.project', '<?xml version="1.0" encoding="UTF-8"?>\n<projectDescription><name>Sample</name><comment></comment><projects></projects><buildSpec></buildSpec><natures><nature>com._1c.g5.v8.dt.core.V8ConfigurationNature</nature></natures></projectDescription>');
  put('DT-INF/PROJECT.PMF', 'Manifest-Version: 1.0\nRuntime-Version: 8.3.27\n');
  put('src/Configuration/Configuration.mdo', `<?xml version="1.0" encoding="UTF-8"?>
<mdclass:Configuration xmlns:mdclass="http://g5.1c.ru/v8/dt/metadata/mdclass" uuid="${id(10)}">
  <name>Sample</name>
${CLASSES.map((c, i) => `  <containedObjects classId="${c}" objectId="${id(20 + i)}"/>`).join('\n')}
  <configurationExtensionCompatibilityMode>8.3.27</configurationExtensionCompatibilityMode>
  <defaultRunMode>ManagedApplication</defaultRunMode>
  <scriptVariant>Russian</scriptVariant>
  <defaultLanguage>Language.Русский</defaultLanguage>
  <compatibilityMode>8.3.27</compatibilityMode>
  <languages uuid="${id(11)}">
    <name>Русский</name>
    <languageCode>ru</languageCode>
  </languages>
</mdclass:Configuration>
`);
  for (const [rel, data] of Object.entries(extra)) put(`src/Configuration/${rel}`, data);
  return { dir, at: (...p) => path.join(dir, ...p) };
}

test('ParentConfigurations.bin goes to the dump byte for byte, and the vendor archive into the .cf', (t) => {
  const plain = project(t, {});
  const built = run('edt2bin', plain.at('edt'), plain.at('vendor.cf'), '--format=83');
  assert.ok(fs.existsSync(plain.at('vendor.cf')), built.text);
  const vendor = fs.readFileSync(plain.at('vendor.cf'));

  const p = project(t, { 'ParentConfigurations.bin': LIST, 'ParentConfigurations/Vendor.cf': vendor });
  const xml = run('edt2xml', p.at('edt'), p.at('xml'));
  assert.match(xml.text, /"unknown": 0/);
  assert.deepEqual(fs.readFileSync(p.at('xml', 'Ext', 'ParentConfigurations.bin')), LIST);

  const r = run('edt2bin', p.at('edt'), p.at('out.cf'), '--format=83');
  assert.ok(fs.existsSync(p.at('out.cf')), r.text);
  const back = run('unpack', p.at('out.cf'), p.at('back'));
  assert.ok(fs.existsSync(p.at('back', 'Ext', 'ParentConfigurations.bin')), r.text + back.text);
  assert.deepEqual(fs.readFileSync(p.at('back', 'Ext', 'ParentConfigurations.bin')), LIST);
  assert.ok(fs.readFileSync(p.at('back', 'Ext', 'ParentConfigurations', 'Vendor.cf')).equals(vendor));
});

test('next to Configuration.distr the list is made of that file, and the leftover is reported', (t) => {
  const distr = `<?xml version="1.0" encoding="UTF-8"?>
<distributionSupport:DistributionSupport xmlns:distributionSupport="http://g5.1c.ru/v8/dt/distribution/model" version="6" updateAvailable="true">
  <parentConfigurationInfos id="${id(1)}" configRelease="3.0" providerName="New" configName="Vendor" configVersion="${id(2)}">
    <items userId="${id(3)}" parentId="${id(4)}"/>
  </parentConfigurationInfos>
  <distributives key="${id(5)}"/>
</distributionSupport:DistributionSupport>
`;
  const p = project(t, { 'ParentConfigurations.bin': LIST, 'Configuration.distr': distr });
  const r = run('edt2xml', p.at('edt'), p.at('xml'));
  assert.equal(r.status, 3, r.text);
  assert.match(r.text, /parent-configurations-both/);
  assert.match(fs.readFileSync(p.at('xml', 'Ext', 'ParentConfigurations.bin'), 'utf8'), /"3\.0","New"/);
});

test('a file no converter knows: a warning as a rule, with --require-complete the build stops and the old file stays', (t) => {
  const p = project(t, { 'Strange.bin': 'x' });
  const usual = run('edt2bin', p.at('edt'), p.at('usual.cf'), '--format=83');
  assert.equal(usual.status, 3, usual.text);
  assert.ok(fs.existsSync(p.at('usual.cf')));
  fs.writeFileSync(p.at('strict.cf'), 'previous build');
  const strict = run('edt2bin', p.at('edt'), p.at('strict.cf'), '--format=83', '--require-complete');
  assert.equal(strict.status, 1, strict.text);
  assert.match(strict.text, /--require-complete: 1 left out, e\.g\. Configuration\/Strange\.bin: unknown-file/);
  assert.equal(fs.readFileSync(p.at('strict.cf'), 'utf8'), 'previous build');
});

test('--require-complete builds a project of which nothing is left out', (t) => {
  const p = project(t, {});
  const r = run('edt2bin', p.at('edt'), p.at('out.cf'), '--format=83', '--require-complete');
  assert.ok(r.status === 0 || r.status === 3, r.text);
  assert.ok(fs.existsSync(p.at('out.cf')), r.text);
});
