import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const { parseXml } = require('../web/v8-build.js');
const { buildForm } = require('../web/v8-form-build.js');
const { formXml } = require('../web/v8-form-export.js');

/* cells found by the form property oracle --complex (ibcmd 8.3.27, 8.5.1, 8.5.4) */
function roundtrip(items, format, version) {
  const packed = buildForm(`<Form version="${version}"><ChildItems>${items}</ChildItems></Form>`, { parseXml, format, ext: false });
  assert.deepEqual(packed.notes, []);
  const result = formXml(packed.tree, { plain: true, ext: false, v85: format === '85', version });
  assert.deepEqual(result.notes, []);
  return result.text.replace(/>\s+</g, '><');
}
const CASES = [
  ['PeriodField', '<Font faceName="Arial" height="10" bold="true" italic="false" underline="false" strikeout="false" kind="Absolute" scale="100"/>'],
  ['PeriodField', '<BorderColor>web:Red</BorderColor>'],
  ['TrackBarField', '<BorderColor>#336699</BorderColor>'],
  ['GraphicalSchemaField', '<BorderColor>style:SpecialTextColor</BorderColor>'],
  ['GeographicalSchemaField', '<BorderColor>win:ButtonFace</BorderColor>'],
  ['PDFDocumentField', '<BorderColor>web:Red</BorderColor>'],
  ['FormattedDocumentField', '<TextColor>style:SpecialTextColor</TextColor>'],
  ['PlannerField', '<Shortcut>Ctrl+F5</Shortcut>'],
  ['GanttChartField', '<Shortcut>Ctrl+F5</Shortcut>'],
  ['Button', '<Shortcut>Ctrl+F5</Shortcut>'],
  ['CommandBar', '<Shortcut>Ctrl+F5</Shortcut>'],
  ['Popup', '<Shortcut>Ctrl+F5</Shortcut>'],
];

for (const [format, version] of [['83', '2.20'], ['85', '2.21']]) {
  test(`rare field properties survive the record (${format})`, () => {
    CASES.forEach(([kind, prop], i) => {
      const text = roundtrip(`<${kind} name="E${i}" id="${i + 1}">${prop}</${kind}>`, format, version);
      assert.ok(text.includes(prop), kind + ': ' + prop + '\n' + text);
    });
  });
}
