#!/usr/bin/env node
// Removes folder trees, files unlinked by many requests at once.
//   node tools/edt-xml/rmtree.mjs <dir>...
// Not fs.rmSync: in Node 24 on Windows it silently leaves a tree whose path has Cyrillic letters
// (fs.cpSync likewise copies nothing). Against `rm -rf` of Git Bash: 24 000 files in 78 s, not 179 s.
import fs from 'node:fs';
import path from 'node:path';

export async function rmTree(root, concurrency = 64) {
  if (!fs.existsSync(root)) return;
  const files = [];
  const dirs = [];
  const walk = (d) => {
    dirs.push(d);
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p); else files.push(p);
    }
  };
  walk(root);
  let next = 0;
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (next < files.length) await fs.promises.unlink(files[next++]);
  }));
  for (const d of dirs.reverse()) fs.rmdirSync(d); // deepest first
  if (fs.existsSync(root)) throw new Error(`not removed: ${root}`);
}

/** The same at once: fs.rmSync, and what it left (a path with Cyrillic letters) one by one. */
export function rmTreeSync(root) {
  fs.rmSync(root, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  const remove = (p) => {
    const st = fs.lstatSync(p, { throwIfNoEntry: false });
    if (!st) return;
    if (!st.isDirectory()) { fs.unlinkSync(p); return; }
    for (const n of fs.readdirSync(p)) remove(path.join(p, n));
    fs.rmdirSync(p);
  };
  remove(root);
}

if (process.argv[1]?.endsWith('rmtree.mjs')) {
  for (const d of process.argv.slice(2)) await rmTree(d);
}
