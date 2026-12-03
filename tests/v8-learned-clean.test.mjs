// The learned data of the CF and form build and unpacking holds rules, not values of the files it was learned from
// (tools/v8-learned-clean.mjs): no names, synonyms, comments, links or own ids of their objects.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanFile, cleanSkeletons, cleanRules, cleanFormSkeletons, cleanFormRules, mapStrings, MARKER } from '../tools/v8-learned-clean.mjs';

const web = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'web');

test('skeletons and rules are clean (node tools/v8-learned-clean.mjs rewrites them)', () => {
  assert.equal(cleanFile(path.join(web, 'v8-cf-skeletons.js'), 'var api = ', cleanSkeletons).changed, false, 'v8-cf-skeletons.js');
  assert.equal(cleanFile(path.join(web, 'v8-cf-rules.js'), 'var R = ', cleanRules).changed, false, 'v8-cf-rules.js');
  assert.equal(cleanFile(path.join(web, 'v8-form-skeletons.js'), 'var SKELETONS = ', cleanFormSkeletons).changed, false, 'v8-form-skeletons.js');
  assert.equal(cleanFile(path.join(web, 'v8-form-rules.js'), 'root.V8FormRules = ', cleanFormRules).changed, false, 'v8-form-rules.js');
});

test('a skeleton keeps no free text and no file name', () => {
  const { text } = cleanFile(path.join(web, 'v8-cf-skeletons.js'), 'var api = ', cleanSkeletons);
  const api = JSON.parse(text.slice(text.indexOf('var api = ') + 10, text.lastIndexOf('};') + 1));
  for (const kinds of Object.values(api)) for (const keys of Object.values(kinds)) for (const list of Object.values(keys)) for (const e of list) {
    assert.match(e.src, /^f[0-9a-f]{8}$/);
    mapStrings(e.t, (v) => { assert.ok(v === '' || MARKER.test(v) || /^v[0-9a-f]{10}$/.test(v), `string ${v.slice(0, 40)}`); return null; });
  }
});

test('the cleaning keeps markers and equal values, drops texts and single-object rules', () => {
  const api = { 83: { K: { k: [
    { src: 'A.cfe', n: 1, t: '{"#",{"S","Комментарий"},"ru","","Pattern",11111111-2222-3333-4444-555555555555,99999999-2222-3333-4444-555555555555}' },
    { src: 'B.cfe', n: 1, t: '{"Комментарий",99999999-2222-3333-4444-555555555555}' },
  ] } } };
  cleanSkeletons(api, new Set());
  const [a, b] = api[83].K.k;
  assert.match(a.t, /^\{"#",\{"S","v[0-9a-f]{10}"\},"ru","","Pattern",/);
  assert.ok(!a.t.includes('11111111-2222'), 'one file\'s own id is replaced');
  assert.ok(a.t.includes('99999999-2222') && b.t.includes('99999999-2222'), 'an id of two files stays');
  assert.equal(/"(v[0-9a-f]{10})"/.exec(a.t)[1], /"(v[0-9a-f]{10})"/.exec(b.t)[1], 'equal texts stay equal');
  const R = { bag: { props: { p: { map: { '{"S",""}': '<xr:Comment/>', '{"S","Код"}': '<xr:Comment>Код</xr:Comment>', '{"B",1}': '<x>true</x>' } } } },
    k: { LinkByType: { map: { 0: '<LinkByType/>', 1: '<LinkByType><xr:DataPath>Catalog.Товары.Ref</xr:DataPath></LinkByType>' } },
      S: { unless: { tag: 'Name', value: '<Name>Объект</Name>', then: 'x' } } } };
  assert.equal(cleanRules(R), 3);
  assert.deepEqual(Object.keys(R.bag.props.p.map), ['{"S",""}', '{"B",1}']);
  assert.deepEqual(Object.keys(R.k.LinkByType.map), ['0']);
  assert.equal(R.k.S.unless, undefined);
});

test('a form skeleton keeps markers and ids, not names; form rules keep no corpus example', () => {
  const S = { '83 Button 31': { n: 3, c: ['5', [{ s: '#' }, '02023637-7868-4a5f-8576-835a76e0c9ba'], { s: 'СформироватьОтчет' }, [{ s: 'S' }, { s: 'urn:form:ext:14:8f5484b7-7a34-4fce-9a07-a6c7f66f96d9' }], { s: '' }, { s: 'ru' }],
    inline: { suffix: 'ПанельДействийВыделенныхСтрок', block: [{ s: 'ФормаПанельДействийВыделенныхСтрок' }] } } };
  cleanFormSkeletons(S);
  const t = JSON.stringify(S);
  assert.ok(!/СформироватьОтчет|8f5484b7|ФормаПанель/.test(t), t);
  assert.match(t, /"urn:form:ext:14:f0f0f0f0-[0-9a-f-]{27}"/);
  assert.ok(t.includes('02023637-7868') && t.includes('"#"') && t.includes('"ru"') && t.includes('"suffix":"ПанельДействийВыделенныхСтрок"'), t);
  const R = { rules: {}, unresolved: { Pages: { PagesRepresentation: { corpus: { ok: 1, bad: 2, ex: 'File/Form Item rule=null' } } } } };
  assert.equal(cleanFormRules(R), 1);
  assert.deepEqual(R.unresolved.Pages.PagesRepresentation.corpus, { ok: 1, bad: 2 });
});
