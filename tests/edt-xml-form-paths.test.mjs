// The ~ mark of a dynamic list path through a reference attribute: the next segment must be a field of the
// referenced object when the project has that object whole (its own), and stays unjudged for a borrowed one.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { makePathMarker } from '../tools/edt-xml/form-paths.mjs';

const mdo = (name, attrs, adopted = false) => `<?xml version="1.0" encoding="UTF-8"?>
<mdclass:Document xmlns:mdclass="http://g5.1c.ru/v8/dt/metadata/mdclass" uuid="00000000-0000-0000-0000-000000000001">
  <name>${name}</name>${adopted ? '\n  <objectBelonging>Adopted</objectBelonging>' : ''}
${attrs.map(([n, t]) => `  <attributes uuid="00000000-0000-0000-0000-000000000002">
    <name>${n}</name>
    <type>
      <types>${t}</types>
    </type>
  </attributes>`).join('\n')}
</mdclass:Document>
`;

function project() {
  const src = fs.mkdtempSync(path.join(os.tmpdir(), 'form-paths-'));
  const put = (name, text) => {
    fs.mkdirSync(path.join(src, 'Documents', name), { recursive: true });
    fs.writeFileSync(path.join(src, 'Documents', name, `${name}.mdo`), text);
  };
  put('Рейс', mdo('Рейс', [['Начало', 'DocumentRef.Начало'], ['Чужой', 'DocumentRef.Заимствованный'], ['Сумма', 'Number']]));
  put('Начало', mdo('Начало', [['Водитель', 'String']]));
  put('Заимствованный', mdo('Заимствованный', [['Поле', 'String']], true));
  return src;
}

test('a path through a reference attribute is checked against its own target object', () => {
  const src = project();
  try {
    const mark = makePathMarker(src, new Map([['Список', { mainTable: 'Document.Рейс', custom: false }]]));
    assert.equal(mark('Список.Начало.Водитель'), 'Список.Начало.Водитель');
    assert.equal(mark('Список.Начало.Номер'), 'Список.Начало.Номер', 'a standard field of the target');
    assert.equal(mark('Список.Начало.Одометр'), '~Список.Начало.Одометр');
    // A borrowed target lists only what it borrows: its missing field may be the base's.
    assert.equal(mark('Список.Чужой.Одометр'), 'Список.Чужой.Одометр');
    // A list with its own query: its fields are the query's, not the table's.
    const custom = makePathMarker(src, new Map([['Список', { mainTable: 'Document.Рейс', custom: true, query: 'ВЫБРАТЬ Т.Начало КАК Начало ИЗ Документ.Рейс КАК Т' }]]));
    assert.equal(custom('Список.Начало.Одометр'), 'Список.Начало.Одометр');
  } finally {
    fs.rmSync(src, { recursive: true, force: true });
  }
});
