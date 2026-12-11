// The learned schemas of the EDT <-> XML converter are rules of the formats, not memory of the configurations they
// were learned on: no query, data path, object name, synonym, title or URL of a configuration may sit in them.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { foreignIn, foreignTexts } from '../tools/edt-xml/schema-guard.mjs';
import { valueRule, fillTpl, isFormatConstant, foreignLiteral, scrubLiteral, bindColorRef } from '../tools/edt-xml/form-rev-tpl.mjs';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'tools', 'edt-xml', 'schema');
const SCHEMAS = ['form-rev.json', 'form-rev-ext.json', 'mdo-rev.json', 'mdo.json', 'form.json', 'form-ext.json', 'form-obj.json'];

test('the guard sees what a configuration writes', () => {
  assert.equal(foreignIn('ВЫБРАТЬ\n\tСправочник.Ссылка'), 'cyrillic');
  assert.equal(foreignIn('SELECT\n\tRef'), 'multiline');
  assert.equal(foreignIn('cfg:CatalogRef.Products'), 'object-ref');
  assert.equal(foreignIn('CommonPicture.Attention'), 'object-ref');
  assert.equal(foreignIn('https://example.org/api'), 'url');
  // An id of a configuration's object; the platform's event ids and the empty id are format.
  assert.equal(foreignIn('79cb9b60-3427-497f-b977-90133964e996'), 'uuid');
  assert.equal(foreignIn('event:01d80ddd-dce5-4db3-beb5-f63c97cb05b9'), null);
  assert.equal(foreignIn('01d80ddd-dce5-4db3-beb5-f63c97cb05b9', true), null);
  assert.equal(foreignIn('00000000-0000-0000-0000-000000000000'), null);
  assert.equal(foreignIn('2016-05-01T00:00:00'), 'date');
  assert.equal(foreignIn('0001-01-01T00:00:00'), null);
  // The formats' own words are not.
  for (const s of ['Catalog.Attribute', 'StdPicture.Information', 'http://v8.1c.ru/8.3/xcf/logform', 'UseIfNecessary', 'xs:decimal', 'cfg:DynamicList']) assert.equal(foreignIn(s), null, s);
});

for (const f of SCHEMAS) {
  test(`${f} holds no text of a configuration`, () => {
    const file = path.join(dir, f);
    if (!fs.existsSync(file)) return;
    const j = JSON.parse(fs.readFileSync(file, 'utf8'));
    const bad = foreignTexts(j, 10);
    assert.deepEqual(bad, [], `${f}: ${bad.map((b) => `${b.kind} ${b.path}: ${b.text}`).join('\n')}`);
    // A value table keeps only exceptions that are format constants; a template writes no literal of a configuration.
    const walk = (o, p) => {
      if (!o || typeof o !== 'object') return;
      if (!Array.isArray(o) && 'r' in o && 's' in o) {
        assert.ok(!('m' in o) || Object.entries(o.m).every(([k, v]) => isFormatConstant(k) && isFormatConstant(v)), `${f} ${p}: ${JSON.stringify(o.m ?? {}).slice(0, 200)}`);
        return;
      }
      if (!Array.isArray(o) && 's' in o && 'm' in o) assert.fail(`${f} ${p}: a value map without its rule`);
      for (const [k, v] of Object.entries(o)) {
        if (k === 'tpl' && v && typeof v === 'object') for (const [sig, t] of Object.entries(v)) assert.ok(!foreignLiteral(t), `${f} ${p}/tpl ${sig.slice(0, 80)}`);
        walk(v, `${p}/${k.slice(0, 40)}`);
      }
    };
    walk(j, '');
  });
}

// The code names no object of a configuration either: a literal in Russian or with an id is the platform's word.
// form-paths.mjs is the query language and the standard fields (both languages); schema-guard.mjs is the guard itself.
const CODE_ALLOWED = new Set([
  // Panels of the client application interface (platform ids).
  "'b553047f-c9aa-4157-978d-448ecad24248'", "'13322b22-3960-4d68-93a6-fe2dd7f28ca3'", "'c933ac92-92cd-459d-81cc-e0c8a83ced99'",
  "'cbab57f2-a0f3-4f0a-89ea-4cb19570ab75'", "'b2735bd3-d822-4430-ba59-c9e869693b24'", "'8e10648b-f52d-4ec2-b4dd-87de33778d95'",
  "'00000000-0000-0000-0000-000000000000'",
  // The platform's name of an automatic chart series; the form's items and current data in both languages.
  "'Сводная'", '/^~?(?:Items|Элементы)\\.([^.~]+)\\.(?:CurrentData|ТекущиеДанные)\\.([^~.]+)$/', '/^(?:Items|Элементы)$/i',
]);
test('the converter code holds no name or id of a configuration', () => {
  const code = path.join(dir, '..');
  const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
  const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
  const bad = [];
  for (const f of fs.readdirSync(code).filter((x) => /\.m?js$/.test(x) && !['form-paths.mjs', 'schema-guard.mjs'].includes(x))) {
    strip(fs.readFileSync(path.join(code, f), 'utf8')).split('\n').forEach((l, i) => {
      for (const s of l.match(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`|\/(?:[^/\\\n]|\\.)+\/[gimsuy]*/g) || []) {
        if ((/[А-Яа-яЁё]/.test(s) || UUID.test(s)) && !CODE_ALLOWED.has(s)) bad.push(`${f}:${i + 1} ${s.slice(0, 100)}`);
      }
    });
  }
  assert.deepEqual(bad, []);
});

test('a value map becomes its rule: identities and texts dropped, enumeration exceptions kept', () => {
  const r = valueRule({ Use: 'use', UseIfNecessary: 'useIfNecessary', Auto: 'auto', ItemsAutoTitlesLeft: 'TitlesLeftDataAuto' });
  assert.equal(r.r, 'lc');
  assert.deepEqual(r.m, { ItemsAutoTitlesLeft: 'TitlesLeftDataAuto' });
  const q = valueRule({ 'ВЫБРАТЬ 1': 'ВЫБРАТЬ 1', 'ВЫБРАТЬ\n2': 'ВЫБРАТЬ\r\n2', A: 'A' });
  assert.equal(q.r, 'id');
  assert.equal(q.m, undefined);
  assert.equal(valueRule({ 'Style.Фон': 'style:Фон', 'Web.Red': 'web:Red' }).r, 'ref');
  assert.equal(valueRule({ '12.0': '12', '1.0': '1' }).r, 'num');
  // An unseen value goes by the rule.
  const t = { n: 'X', t: { s: 0, r: 'lc', m: { ItemsAutoTitlesLeft: 'TitlesLeftDataAuto' } } };
  assert.equal(fillTpl(t, ['Never']).text, 'never');
  assert.equal(fillTpl(t, ['ItemsAutoTitlesLeft']).text, 'TitlesLeftDataAuto');
  // One constant whatever the value (the type of a date value) is the rule, the dates are not kept.
  const c = valueRule({ '0001-01-01T00:00:00': 'xs:dateTime', '2020-01-01T00:00:00': 'xs:dateTime' });
  assert.deepEqual([c.r, c.c, c.m], ['c', 'xs:dateTime', undefined]);
});

test('a literal of a configuration is emptied, a color is bound to its red, green, blue', () => {
  const sig = JSON.stringify([{ n: 'value', a: [['xsi:type', 'core:ColorDef']], c: [{ n: 'red', t: '$' }, { n: 'green', t: '$' }, { n: 'blue', t: '$' }] }]);
  const t = scrubLiteral({ n: 'V', c: [{ n: 'Color', t: '#1C55AE' }, { n: 'Title', t: 'Продажи' }] }, sig);
  assert.equal(t.c[1].t, '');
  assert.equal(fillTpl(t, ['28', '85', '174']).children[0].text, '#1C55AE');
  assert.equal(fillTpl(t, ['255', '0', '16']).children[0].text, '#FF0010');
});

test('a style color of a template is bound to the EDT color reference, an emptied one too', () => {
  const sig = JSON.stringify([{ n: 'appearance', c: [{ n: 'use', t: '$' }, { n: 'values', a: [['xsi:type', 'core:ColorValue']], c: [{ n: 'value', a: [['xsi:type', 'core:ColorRef']], c: [{ n: 'color', t: '$' }] }] }] }]);
  const tpl = (t) => ({ n: 'A', c: [{ n: 'dcscor:use', t: '0' }, { n: 'dcscor:value', a: [['xsi:type', 'v8ui:Color']], t }] });
  for (const t of ['style:ЦветОдной', '']) {
    const b = scrubLiteral(tpl(t), sig);
    assert.equal(fillTpl(b, ['false', 'Style.ДругойЦвет']).children[1].text, 'style:ДругойЦвет');
    assert.equal(fillTpl(bindColorRef(tpl(t), sig), ['false', 'Web.Red']).children[1].text, 'web:Red');
  }
});
