// Ordinary form: Ext/Form.bin -> Form.oform. EDT keeps the binary container as is.
import fs from 'node:fs';
import path from 'node:path';

export function oform({ root, rel }) {
  return fs.readFileSync(path.join(root, ...rel.split('/')));
}
