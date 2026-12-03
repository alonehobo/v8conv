// Form file lists for the EDT -> Configurator direction (learner and checker).
import fs from 'node:fs';
import path from 'node:path';

const dirs = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name) : []);

/**
 * Forms of a Configurator dump: [{ xml: 'Catalogs/X/Forms/F/Ext/Form.xml', form: 'Catalogs/X/Forms/F/Form.form' }].
 * The walk touches only the known layout (<Kind>/<Object>/Forms/<Form>), not every file.
 */
export function listForms(root, only) {
  const out = [];
  const add = (base) => {
    if (fs.existsSync(path.join(root, ...base.split('/'), 'Ext', 'Form.xml'))) {
      const xml = `${base}/Ext/Form.xml`;
      if (!only || only.test(xml)) out.push({ xml, form: `${base}/Form.form` });
    }
  };
  for (const kind of dirs(root)) {
    if (kind === 'CommonForms') { for (const f of dirs(path.join(root, kind))) add(`${kind}/${f}`); continue; }
    for (const obj of dirs(path.join(root, kind))) {
      for (const f of dirs(path.join(root, kind, obj, 'Forms'))) add(`${kind}/${obj}/Forms/${f}`);
    }
  }
  return out;
}
