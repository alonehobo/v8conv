// Command interface: Ext/CommandInterface.xml <-> CommandInterface.cmi.
import { parseXml } from '../v8-xml.mjs';
import { readFile } from './io.mjs';
import { el, serializeEdt } from './xml-write.mjs';
import { kids, kid, attrOf } from './shape.mjs';

const text = (f, v) => el(f, [], [], v);

/** Consecutive commands of one key go into one fragment. */
function runs(commands, keyOf) {
  const out = [];
  for (const c of commands) {
    const key = keyOf(c);
    if (out.length && out.at(-1).key === key) out.at(-1).items.push(c);
    else out.push({ key, items: [c], first: c });
  }
  return out;
}

function visibility(x, item = 'Command', feature = 'command', root = 'commandsVisibility') {
  const fragments = kids(x, item).map((c) => {
    const v = kid(c, 'Visibility');
    const inner = [];
    if (kid(v, 'Common')?.text === 'true') inner.push(text('common', 'true'));
    for (const r of kids(v, 'Value')) {
      const f = [];
      if (r.text === 'true') f.push(text('value', 'true'));
      f.push(text('role', attrOf(r, 'name')));
      inner.push(el('for', [], f));
    }
    return el('visibilityFragments', [], [text(feature, attrOf(c, 'name')), el('visible', [], inner)]);
  });
  return el(root, [], fragments);
}

function placement(x) {
  const groups = runs(kids(x, 'Command'), (c) => `${kid(c, 'CommandGroup')?.text}|${kid(c, 'Placement')?.text}`);
  return el('commandsPlacement', [], groups.map((g) => {
    return el('placementFragments', [], [
      text('group', kid(g.first, 'CommandGroup')?.text ?? ''),
      ...g.items.map((c) => text('commands', attrOf(c, 'name'))),
    ]);
  }));
}

function order(x) {
  const groups = runs(kids(x, 'Command'), (c) => kid(c, 'CommandGroup')?.text);
  return el('commandsOrder', [], groups.map((g) => el('orderFragments', [], [
    text('group', g.key ?? ''),
    ...g.items.map((c) => text('commands', attrOf(c, 'name'))),
  ])));
}

export function cmiToEdt({ root, rel }) {
  const doc = parseXml(readFile(root, rel).toString('utf8'));
  const out = [];
  for (const s of kids(doc)) {
    if (s.local === 'CommandsVisibility') out.push(visibility(s));
    else if (s.local === 'CommandsPlacement') out.push(placement(s));
    else if (s.local === 'CommandsOrder') out.push(order(s));
    else if (s.local === 'SubsystemsVisibility') out.push(visibility(s, 'Subsystem', 'subsystem', 'subsystemsVisibility'));
    else if (s.local === 'SubsystemsOrder') out.push(el('subsystemsOrder', [], kids(s).filter((i) => i.text).map((i) => text('subsystems', i.text))));
    // EDT keeps neither GroupsOrder nor Placement in .cmi.
  }
  return serializeEdt(el('cmi:CommandInterface', [['xmlns:cmi', 'http://g5.1c.ru/v8/dt/cmi']], out));
}
