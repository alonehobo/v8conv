// 8.5 features EDT folds on import, unfolded back before the EDT -> Configurator form learner
// and converter see them (the inverse of the rules in form.mjs node()):
//   editMode=Auto                       <- EditMode=EnterOnInput + AutoEditMode=true;
//   showCommandBarNeedDereferenced=true <- a table's ShowCommandBar=auto.
// The unfolded features map one to one onto XML properties, so their XML position is learned.
import { parseXml } from '../v8-xml.mjs';

const feature = (name, value, parent) => {
  const n = parseXml(`<x><${name}>${value}</${name}></x>`);
  const e = (n.children || []).find((c) => c.local === 'x')?.children?.find((c) => c.local === name)
    ?? (n.children || []).find((c) => c.local === name);
  e.parent = parent;
  return e;
};

/** Unfolds the 8.5 features in place over an EDT form tree; returns the tree. */
export function unfold85(root) {
  const walk = (n) => {
    const ch = n.children || [];
    for (let i = 0; i < ch.length; i++) {
      const c = ch[i];
      if (!c.local) continue;
      if (c.local === 'editMode' && c.text === 'Auto' && !(c.children || []).some((k) => k.local)) {
        c.text = 'EnterOnInput';
        for (const t of c.children || []) if (!t.local && typeof t.text === 'string') t.text = 'EnterOnInput';
        ch.splice(i + 1, 0, feature('autoEditMode', 'true', n));
        i++;
        continue;
      }
      if (c.local === 'showCommandBarNeedDereferenced' && c.text === 'true') {
        ch.splice(i, 1, feature('showCommandBar', 'auto', n));
        continue;
      }
      walk(c);
    }
  };
  walk(root);
  return root;
}
