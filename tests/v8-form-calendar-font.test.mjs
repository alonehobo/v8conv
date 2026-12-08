import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const { parseXml } = require('../web/v8-build.js');
const { buildForm } = require('../web/v8-form-build.js');
const { formXml } = require('../web/v8-form-export.js');

test('managed calendar preserves its explicitly set font', () => {
  const font = '<Font ref="style:NormalTextFont" height="12" kind="StyleItem"/>';
  for (const [format, version] of [['83', '2.20'], ['85', '2.21']]) {
    const source = `<Form version="${version}"><ChildItems><CalendarField name="Calendar" id="1">${font}
      <ContextMenu name="CalendarContextMenu" id="2"/>
      <ExtendedTooltip name="CalendarExtendedTooltip" id="3"/>
    </CalendarField></ChildItems></Form>`;
    const packed = buildForm(source, { parseXml, format, ext: false });
    assert.deepEqual(packed.notes, []);
    const result = formXml(packed.tree, { plain: true, ext: false, v85: format === '85', version });
    assert.deepEqual(result.notes, []);
    assert.ok(result.text.includes(font), result.text);
  }
});

test('managed calendar keeps its representation period', () => {
  const period = '<BeginOfRepresentationPeriod>2020-01-01T00:00:00</BeginOfRepresentationPeriod>'
    + '<EndOfRepresentationPeriod>2030-12-31T00:00:00</EndOfRepresentationPeriod>';
  for (const [format, version] of [['83', '2.20'], ['85', '2.21']]) {
    const source = `<Form version="${version}"><ChildItems><CalendarField name="Calendar" id="1">${period}
      <ContextMenu name="CalendarContextMenu" id="2"/>
      <ExtendedTooltip name="CalendarExtendedTooltip" id="3"/>
    </CalendarField></ChildItems></Form>`;
    const packed = buildForm(source, { parseXml, format, ext: false });
    assert.deepEqual(packed.notes, []);
    const result = formXml(packed.tree, { plain: true, ext: false, v85: format === '85', version });
    assert.deepEqual(result.notes, []);
    assert.ok(result.text.replace(/>\s+</g, '><').includes(period), result.text);
  }
});
