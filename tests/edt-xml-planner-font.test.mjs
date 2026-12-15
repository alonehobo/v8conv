// Fonts of a planner's settings (v8conv issue #8): PlannerSettings.pnrs <-> <Settings xsi:type="pl:Planner">, as the fonts of form items.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseXml } from '../tools/v8-xml.mjs';
import { plannerFile } from '../tools/edt-xml/form-planner.mjs';
import { plannerSettings } from '../tools/edt-xml/form-planner-rev.mjs';


const pnrs = (font, item = '') => `<?xml version="1.0" encoding="UTF-8"?>
<planner:PlannerSettings xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:core="http://g5.1c.ru/v8/dt/mcore" xmlns:planner="http://g5.1c.ru/v8/dt/planner/model">
${item}${font}
</planner:PlannerSettings>`;
const CASES = {
  'a system font with its height': ['<font xsi:type="core:FontRef"><font>System.DefaultGUIFont</font><height>10.0</height></font>',
    '<pl:font ref="sys:DefaultGUIFont" height="10" kind="WindowsFont"/>'],
  'a style font': ['<font xsi:type="core:FontRef"><font>Style.NormalTextFont</font><bold>true</bold></font>',
    '<pl:font ref="style:NormalTextFont" bold="true" kind="StyleItem"/>'],
  'an absolute font': ['<font xsi:type="core:FontDef"><faceName>Arial</faceName><height>9.5</height><italic>true</italic></font>',
    '<pl:font faceName="Arial" height="9.5" bold="false" italic="true" underline="false" strikeout="false" kind="Absolute" scale="100"/>'],
  'an automatic font': ['<font xsi:type="core:AutoFont"/>', '<pl:font kind="AutoFont"/>'],
};
const flat = (b) => b.toString('utf8').replace(/>\s+</g, '><');
const settings = (raw) => `<Settings xmlns:pl="http://v8.1c.ru/8.3/data/planner" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:v8ui="http://v8.1c.ru/8.1/data/ui" xmlns:sys="http://v8.1c.ru/8.1/data/ui/fonts/system" xmlns:style="http://v8.1c.ru/8.1/data/ui/style" xsi:type="pl:Planner">${raw}</Settings>`;

for (const [name, [edt, xml]] of Object.entries(CASES)) {
  test(`${name} of a planner and of its item is carried both ways`, () => {
    const item = `<items><begin>2026-01-01T00:00:00</begin><end>2026-01-02T00:00:00</end>${edt}<itemId>i1</itemId></items>\n`;
    const lines = plannerSettings(pnrs(edt, item)).raw;
    assert.deepEqual(lines.map((l) => l.trim()).filter((l) => l.startsWith('<pl:font')), [xml, xml]);
    const back = flat(plannerFile(parseXml(settings(lines.join('\n')))));
    assert.equal(back.split(edt).length - 1, 2, back);
  });
}

test('a font of an unknown kind still fails by name', () => {
  assert.throws(() => plannerSettings(pnrs('<font xsi:type="core:OtherFont"/>')), /planner: font not covered yet/);
});
