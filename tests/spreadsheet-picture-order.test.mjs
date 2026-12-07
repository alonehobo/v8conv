import test from 'node:test';
import assert from 'node:assert/strict';
import '../web/v8-pack-cli.js';
import build from '../web/v8-build.js';

test('spreadsheet picture slots follow XML order even when indexes are sparse', () => {
  const red = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC';
  const blue = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNgYPgPAAEDAQAIicLsAAAAAElFTkSuQmCC';
  function compile(firstIndex, secondIndex) {
    const xml = `<document xmlns="http://v8.1c.ru/8.2/data/spreadsheet">
      <columns><size>1</size></columns>
      <height>1</height>
      <picture><index>${firstIndex}</index><picture t="false">${red}</picture></picture>
      <picture><index>${secondIndex}</index><picture t="false">${blue}</picture></picture>
    </document>`;
    const notes = [];
    const stream = build._.templateStream('SpreadsheetDocument', { 'Ext/Template.xml': xml }, '', 'Example', notes, { configuration: true });
    assert.deepEqual(notes, []);
    assert.ok(stream);
    return Buffer.from(stream);
  }

  const dense = compile(0, 1);
  const streamText = dense.toString('utf8').replace(/\s/g, '');
  assert.ok(streamText.includes(red));
  assert.ok(streamText.includes(blue));
  assert.ok(compile(3, 2).equals(dense), 'sparse indexes must produce the same ordered picture table');
});
