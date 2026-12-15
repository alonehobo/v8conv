#!/usr/bin/env node
/* Our 1C container module (web/v8-container.js) from the command line.
 *   list <file>                         layout, shell and payload elements (JSON)
 *   extract <file> <dir> [--part=payload|shell] [--raw]
 *                                       elements as files of a new or empty <dir>;
 *                                       inflated unless --raw; never overwrites
 *   repack <in> <out> [--format=32|64|wrapped] [--chunk=<bytes>]
 *                                       the payload inflated and deflated anew
 * Node's zlib does the (de)compression, with the module's limits. */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
export const C = require('../web/v8-container.js');

export function inflateRawWithExtent(bytes, max) {
  // pieces of the size of the stream: most are a few hundred bytes, and 16 KB by default for each cost more than the inflate
  const chunkSize = Math.min(1 << 20, Math.max(1024, bytes.length * 8));
  const r = zlib.inflateRawSync(bytes, { chunkSize, maxOutputLength: Math.max(1, max), info: true });
  return { data: new Uint8Array(r.buffer.buffer, r.buffer.byteOffset, r.buffer.length), extent: r.engine.bytesWritten };
}

/* strict raw inflate: the whole input is one deflate stream, within `max` */
export function inflateRaw(bytes, max) {
  const { data, extent } = inflateRawWithExtent(bytes, max);
  if (extent !== bytes.length) throw new Error('лишние байты после потока deflate');
  return data;
}
export function deflateRaw(bytes) {
  const b = zlib.deflateRawSync(bytes);
  return new Uint8Array(b.buffer, b.byteOffset, b.length);
}

export function readFile(file) {
  const b = fs.readFileSync(file);
  return new Uint8Array(b.buffer, b.byteOffset, b.length);
}

function describe(c) {
  return c && {
    format: c.format, base: c.base, extent: c.extent, header: { ...c.header, first: String(c.header.first) }, freePages: c.freePages,
    entries: c.entries.map((e) => ({ name: e.name, size: e.size, hasData: e.hasData, created: C.ticksToDate(e.created).toISOString(), modified: C.ticksToDate(e.modified).toISOString() }))
  };
}
export function list(file) {
  const f = C.openCf(readFile(file));
  return { layout: f.layout, prefix: f.prefix.length, shell: describe(f.shell), payload: describe(f.payload) };
}

/* Elements into `dir`: every path is checked to stay inside it, files are
 * created exclusively ('wx'), the directory must be new or empty. */
export async function extract(file, dir, { part = 'payload', raw = false } = {}) {
  const f = C.openCf(readFile(file));
  const c = part === 'shell' ? f.shell : f.payload;
  if (!c) throw new Error('В файле нет части ' + part);
  const plan = C.extractionPlan(c.names());
  fs.mkdirSync(dir, { recursive: true });
  if (fs.readdirSync(dir).length) throw new Error('Каталог не пуст: ' + dir);
  const target = fs.realpathSync(dir);
  const written = [];
  for (const p of plan) {
    const to = path.resolve(target, p.file);
    const rel = path.relative(target, to);
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel) || path.dirname(to) !== target) throw new Error('Путь вне каталога: ' + p.name);
    const r = await c.load(p.name, { compression: raw ? 'none' : 'auto', inflateRaw });
    fs.writeFileSync(to, r.data, { flag: 'wx' });
    written.push({ name: p.name, bytes: r.data.length, compressed: r.compressed });
  }
  return written;
}

/* The payload's elements, inflated (or as stored when they are not deflated),
 * in the payload's order, with their dates. */
export async function payloadEntries(bytes) {
  const f = C.openCf(bytes);
  const loaded = await f.payload.loadAll({ compression: 'auto', inflateRaw });
  return { cf: f, entries: loaded.map((r, i) => ({ name: r.name, data: r.data, compress: r.compressed, created: f.payload.entries[i].created, modified: f.payload.entries[i].modified })) };
}
export async function repack(bytes, { format = '32', chunk } = {}) {
  const { cf, entries } = await payloadEntries(bytes);
  const opts = { deflateRaw, chunk };
  if (format === 'wrapped') {
    if (cf.layout !== 'wrapped64') throw new Error('У файла нет оболочки: ' + cf.layout);
    const packed = await Promise.all(entries.map(async (e) => ({ ...e, data: e.compress ? deflateRaw(e.data) : e.data })));
    return C.writeWrapped(cf.prefix, packed, { ...opts, header: cf.payload.header });
  }
  return C.pack(Number(format), entries, opts);
}

async function main(argv) {
  const [cmd, ...rest] = argv;
  const flags = Object.fromEntries(rest.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
  const args = rest.filter((a) => !a.startsWith('--'));
  if (cmd === 'list' && args[0]) return console.log(JSON.stringify(list(args[0]), null, 2));
  if (cmd === 'extract' && args[1]) return console.log(JSON.stringify(await extract(args[0], args[1], { part: flags.part, raw: !!flags.raw }), null, 2));
  if (cmd === 'repack' && args[1]) {
    const out = await repack(readFile(args[0]), { format: flags.format || '32', chunk: flags.chunk ? Number(flags.chunk) : undefined });
    fs.writeFileSync(args[1], out, { flag: 'wx' });
    return console.log(JSON.stringify({ out: args[1], bytes: out.length }));
  }
  console.error('Использование: list <file> | extract <file> <dir> [--part=payload|shell] [--raw] | repack <in> <out> [--format=32|64|wrapped] [--chunk=N]');
  process.exitCode = 2;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((e) => { console.error((e.code ? e.code + ': ' : '') + e.message); process.exitCode = 1; });
}
