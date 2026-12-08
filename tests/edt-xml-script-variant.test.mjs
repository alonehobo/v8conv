import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { configReverse } from '../tools/edt-xml/config-rev.mjs';

test('EDT configuration uses English when scriptVariant is omitted', (t) => {
  const src = mkdtempSync(path.join(tmpdir(), 'v8conv-script-variant-'));
  t.after(() => rmSync(src, { recursive: true, force: true }));
  const rel = 'Configuration.mdo';
  for (const extension of ['', '<objectBelonging>Adopted</objectBelonging>']) {
    for (const [property, expected] of [['', 'English'], ['<scriptVariant>Russian</scriptVariant>', 'Russian']]) {
      writeFileSync(path.join(src, rel), `<mdclass:Configuration
        uuid="11111111-1111-4111-8111-111111111111" xmlns:mdclass="http://g5.1c.ru/v8/dt/metadata/mdclass">
        <name>Example</name>${extension}${property}
      </mdclass:Configuration>`);
      const [{ data }] = configReverse.configuration({ src, rel });
      const actual = data.toString('utf8').match(/<ScriptVariant>([^<]+)<\/ScriptVariant>/)?.[1];
      assert.equal(actual, expected);
    }
  }
});
