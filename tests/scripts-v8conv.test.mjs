// scripts/v8conv: XML and EDT repositories kept in step by commit. A commit carries over only the objects it touched,
// a module keeps the line ends its HEAD has in EDT, and a module written back to XML is UTF-8 BOM + CRLF.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const runner = path.join(root, 'scripts', 'v8conv', '_run_v8conv.mjs');
const v8conv = path.join(root, 'tools', 'v8conv.mjs');

const v8 = (p) => `http://v8.1c.ru/${p}`;
// The namespaces Designer declares on every object file.
const NS = [['app', v8('8.2/managed-application/core')], ['cfg', v8('8.1/data/enterprise/current-config')], ['cmi', v8('8.2/managed-application/cmi')],
  ['ent', v8('8.1/data/enterprise')], ['lf', v8('8.2/managed-application/logform')], ['style', v8('8.1/data/ui/style')],
  ['sys', v8('8.1/data/ui/fonts/system')], ['v8', v8('8.1/data/core')], ['v8ui', v8('8.1/data/ui')], ['web', v8('8.1/data/ui/colors/web')],
  ['win', v8('8.1/data/ui/colors/windows')], ['xen', v8('8.3/xcf/enums')], ['xpr', v8('8.3/xcf/predef')], ['xr', v8('8.3/xcf/readable')],
  ['xs', 'http://www.w3.org/2001/XMLSchema'], ['xsi', 'http://www.w3.org/2001/XMLSchema-instance']];
const md = (body) => `\uFEFF<?xml version="1.0" encoding="UTF-8"?>\r\n<MetaDataObject xmlns="${v8('8.3/MDClasses')}" ${NS.map(([p, u]) => `xmlns:${p}="${u}"`).join(' ')} version="2.20">\r\n${body}\r\n</MetaDataObject>`.replace(/\r?\n/g, '\r\n');
const id = (n) => `33333333-0000-4000-8000-${String(n).padStart(12, '0')}`;
const module = (name, n) => md(`	<CommonModule uuid="${id(n)}">
		<Properties>
			<Name>${name}</Name>
			<Synonym/>
			<Comment/>
			<Global>false</Global>
			<ClientManagedApplication>false</ClientManagedApplication>
			<Server>true</Server>
			<ExternalConnection>false</ExternalConnection>
			<ClientOrdinaryApplication>false</ClientOrdinaryApplication>
			<ServerCall>false</ServerCall>
			<Privileged>false</Privileged>
			<ReturnValuesReuse>DontUse</ReturnValuesReuse>
		</Properties>
	</CommonModule>`);
const bsl = (text) => `\uFEFF${text.replace(/\r?\n/g, '\r\n')}`;
const DUMP = {
  'Configuration.xml': md(`	<Configuration uuid="${id(1)}">
		<Properties>
			<Name>К</Name>
			<Synonym/>
			<Comment/>
			<DefaultLanguage>Language.Русский</DefaultLanguage>
			<ScriptVariant>Russian</ScriptVariant>
			<CompatibilityMode>Version8_3_24</CompatibilityMode>
		</Properties>
		<ChildObjects>
			<Language>Русский</Language>
			<CommonModule>Первый</CommonModule>
			<CommonModule>Второй</CommonModule>
		</ChildObjects>
	</Configuration>`),
  'Languages/Русский.xml': md(`	<Language uuid="${id(2)}">
		<Properties>
			<Name>Русский</Name>
			<Synonym/>
			<Comment/>
			<LanguageCode>ru</LanguageCode>
		</Properties>
	</Language>`),
  'CommonModules/Первый.xml': module('Первый', 3),
  'CommonModules/Первый/Ext/Module.bsl': bsl('Процедура А() Экспорт\nКонецПроцедуры\n'),
  'CommonModules/Второй.xml': module('Второй', 4),
  'CommonModules/Второй/Ext/Module.bsl': bsl('Процедура Б() Экспорт\nКонецПроцедуры\n'),
};

const git = (cwd, ...args) => {
  const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'core.autocrlf=false', '-c', 'core.quotepath=false', ...args], { cwd, encoding: 'utf8' });
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
};
const commit = (cwd, msg) => { git(cwd, 'add', '-A'); git(cwd, 'commit', '-q', '-m', msg); return git(cwd, 'rev-parse', 'HEAD'); };
// Paths only: -z keeps Cyrillic unquoted, and the status letters are dropped before trimming eats their padding.
const changed = (cwd) => git(cwd, 'status', '--porcelain', '-z', '-uall').split('\0').filter(Boolean).map((l) => l.replace(/^.. ?/, '')).sort();
const write = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };
const sync = (settings, ...args) => spawnSync(process.execPath, [runner, ...args], { encoding: 'utf8', env: { ...process.env, V8CONV_SETTINGS: settings } });

test('scripts/v8conv carry a commit over between the XML and EDT repositories', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v8conv-scripts-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const xmlRepo = path.join(tmp, 'xml'), edtRepo = path.join(tmp, 'edt');
  const dump = path.join(xmlRepo, 'src', 'cf'), project = path.join(edtRepo, 'К');
  const settings = path.join(tmp, 'settings.json');
  fs.writeFileSync(settings, JSON.stringify({
    XML_PATCH_REPO: xmlRepo, EDT_MIRROR_PATCH_REPO: edtRepo, CF_PATCH_XML: 'src/cf', CF_EDT_MIRROR_PATCH_XML: 'К',
    TEMP_PATCH_V8CONV: path.join(tmp, 'logs'), SMART_EOL_NORMALIZATION: true,
  }));

  // No settings: a hint, not a stack trace.
  const none = sync(path.join(tmp, 'absent.json'), 'xml2edt', 'cf');
  assert.equal(none.status, 1);
  assert.match(none.stderr, /Settings file not found[\s\S]*settings_v8conv_example\.json/);

  // The EDT repository holds the master, made as the scripts make it (--no-keep), with a module in CRLF as a Windows
  // checkout may have it; the XML repository starts from its slice, as the workflow in scripts/v8conv/README.md does.
  const seed = path.join(tmp, 'seed');
  for (const [rel, text] of Object.entries(DUMP)) write(path.join(seed, rel), text);
  const conv = (...args) => {
    const r = spawnSync(process.execPath, [v8conv, ...args], { encoding: 'utf8' });
    assert.ok(r.status === 0 || r.status === 3, r.stdout + r.stderr);
  };
  conv('xml2edt', seed, project, '--no-keep');
  const edtModule1 = path.join(project, 'src', 'CommonModules', 'Первый', 'Module.bsl');
  fs.writeFileSync(edtModule1, fs.readFileSync(edtModule1, 'utf8').replace(/\r?\n/g, '\r\n'));
  git(edtRepo, 'init', '-q');
  commit(edtRepo, 'master');
  conv('edt2xml', project, dump);
  git(xmlRepo, 'init', '-q');
  commit(xmlRepo, 'slice');

  // XML -> EDT by commit: the touched module only, with the line ends of its HEAD.
  write(path.join(dump, 'CommonModules/Первый/Ext/Module.bsl'), bsl('Процедура А() Экспорт\n\tВозврат;\nКонецПроцедуры\n'));
  const toEdt = sync(settings, 'xml2edt', `commit=${commit(xmlRepo, 'task')}`);
  assert.ok(toEdt.status === 0 || toEdt.status === 3, toEdt.stdout + toEdt.stderr);
  assert.match(toEdt.stdout, /\[COMMIT\] CF objects:\s+CommonModules\/Первый\r?\n/);
  assert.deepEqual(changed(edtRepo), ['К/src/CommonModules/Первый/Module.bsl']);
  const written = fs.readFileSync(edtModule1, 'utf8');
  assert.match(written, /\tВозврат;/);
  assert.ok(!/[^\r]\n/.test(written), 'the module keeps CRLF of its HEAD');
  commit(edtRepo, 'task');

  // EDT -> XML by commit: the touched module only, written back as UTF-8 BOM + CRLF.
  const edtModule2 = path.join(project, 'src', 'CommonModules', 'Второй', 'Module.bsl');
  fs.writeFileSync(edtModule2, 'Процедура Б() Экспорт\n\tВозврат;\nКонецПроцедуры\n');
  const toXml = sync(settings, 'edt2xml', `commit=${commit(edtRepo, 'back')}`);
  assert.ok(toXml.status === 0 || toXml.status === 3, toXml.stdout + toXml.stderr);
  assert.deepEqual(changed(xmlRepo), ['src/cf/CommonModules/Второй/Ext/Module.bsl']);
  const back = fs.readFileSync(path.join(dump, 'CommonModules/Второй/Ext/Module.bsl'));
  assert.deepEqual([...back.subarray(0, 3)], [0xef, 0xbb, 0xbf]);
  assert.ok(!/[^\r]\n/.test(back.toString('utf8')) && back.toString('utf8').includes('\tВозврат;\r\n'));
  commit(xmlRepo, 'back');

  // The whole configuration back to XML changes nothing else; a commit of no configuration object is refused.
  const full = sync(settings, 'edt2xml', 'cf');
  assert.ok(full.status === 0 || full.status === 3, full.stdout + full.stderr);
  assert.deepEqual(changed(xmlRepo), []);
  write(path.join(xmlRepo, 'README.md'), 'x');
  const outside = sync(settings, 'xml2edt', `commit=${commit(xmlRepo, 'readme')}`);
  assert.equal(outside.status, 1);
  assert.match(outside.stderr, /No cf or cfe objects found/);
});
