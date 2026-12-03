// The learned schemas (schema/*.json) may come gzipped (schema/*.json.gz: the public copy, scripts/export-v8conv.mjs):
// ensureSchemas unpacks each one whose .json is missing or older. Run directly (npm postinstall) or from cli.mjs.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'schema');

/** Unpacks schema/*.json.gz beside themselves when needed; returns the names unpacked. */
export function ensureSchemas() {
  let names;
  try { names = fs.readdirSync(dir).filter((n) => n.endsWith('.json.gz')); } catch { return []; }
  const done = [];
  for (const gz of names) {
    const json = path.join(dir, gz.slice(0, -3));
    const src = path.join(dir, gz);
    if (fs.existsSync(json) && fs.statSync(json).mtimeMs >= fs.statSync(src).mtimeMs) continue;
    const tmp = `${json}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, zlib.gunzipSync(fs.readFileSync(src)));
    // Workers of parallel runs may race here: the rename is atomic, the last one wins with the same bytes.
    fs.renameSync(tmp, json);
    done.push(path.basename(json));
  }
  return done;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const done = ensureSchemas();
  console.log(done.length ? `unpacked: ${done.join(', ')}` : 'schemas are ready');
}
