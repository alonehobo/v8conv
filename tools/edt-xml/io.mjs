// File-system and text helpers shared by both conversion directions.
import fs from 'node:fs';
import path from 'node:path';
import efs from './edt-fs.mjs';

export const BOM = Buffer.from([0xef, 0xbb, 0xbf]);

/** Lists files under root as forward-slash relative paths; skips VCS folders. */
export function listFiles(root) {
  const out = [];
  const walk = (dir, rel) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name === '.git' || e.name === '.svn') continue;
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walk(path.join(dir, e.name), r);
      else out.push(r);
    }
  };
  walk(root, '');
  return out.sort();
}

/** listFiles with many directory reads at once: several times faster on a large tree. */
export async function listFilesAsync(root, concurrency = 32) {
  const out = [];
  const queue = [''];
  let active = 0;
  await new Promise((resolve, reject) => {
    const pump = () => {
      if (!queue.length && !active) { resolve(); return; }
      while (queue.length && active < concurrency) {
        const rel = queue.shift();
        active++;
        fs.promises.readdir(rel ? path.join(root, ...rel.split('/')) : root, { withFileTypes: true }).then((entries) => {
          for (const e of entries) {
            if (e.name === '.git' || e.name === '.svn') continue;
            const r = rel ? `${rel}/${e.name}` : e.name;
            if (e.isDirectory()) queue.push(r); else out.push(r);
          }
          active--;
          pump();
        }, reject);
      }
    };
    pump();
  });
  return out.sort();
}

export function hasBom(buf) {
  return buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf;
}

export function stripBom(buf) {
  return hasBom(buf) ? buf.subarray(3) : buf;
}

/** EDT keeps text resources as UTF-8 without BOM and with CRLF line ends. */
export function toEdtText(buf) {
  const text = stripBom(buf).toString('utf8').replace(/\r*\n/g, '\r\n');
  return Buffer.from(text, 'utf8');
}

/**
 * Line ends of a Configurator template (spreadsheet, composition schema): CRLF between markup lines and
 * inside base64 data, LF inside a text value (a query, a multi-line string, a text of one line feed).
 * EDT keeps CRLF everywhere, so this is how the Configurator writes the same content (ERP 2.5, Бух 3).
 */
// The last text and its result: the single-pass keep runs the rule on a template twice in a row (the forward
// check of template-line-ends, then converting back), and a big template takes seconds.
let eolIn = null, eolOut = null;
export function configuratorEol(text) {
  if (text === eolIn) return eolOut;
  eolOut = configuratorEolOf(text);
  eolIn = text;
  return eolOut;
}
// The rule by line, scanning characters (a regular expression per line took a tenth of the keep on templates):
//   - a base64 block starts with a line ending in 60+ base64 characters (from the line start or after '>') holding
//     a letter or digit; it goes on over lines of 40+ base64 characters: CRLF;
//   - a line ending in '>' followed by a line starting with '<': CRLF, unless it ends with an opening tag whose
//     closing tag starts the next line (<v8:content> LF </v8:content>);
//   - anything else (inside a text value): LF.
// Same output as the per-line regular expressions it replaced on every template of 3 dumps and 20 000 random texts.
const B64 = new Uint8Array(128);
for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/') B64[c.charCodeAt(0)] = 1;
const NAME = new Uint8Array(128);
for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_.:-') NAME[c.charCodeAt(0)] = 1;
const isAlnum = (c) => (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
const ws = (c) => c === 32 || (c >= 9 && c <= 13) || c === 0xa0 || c === 0x1680 || (c >= 0x2000 && c <= 0x200a) || c === 0x2028 || c === 0x2029 || c === 0x202f || c === 0x205f || c === 0x3000 || c === 0xfeff;
function configuratorEolOf(t) {
  const parts = [];
  let last = 0, inB64 = false;
  let s = 0, nl = t.indexOf('\n');
  while (nl >= 0) {
    const ns = nl + 1, nn = t.indexOf('\n', ns), ne = nn < 0 ? t.length : nn;
    // Base64 run ending the line, before trailing '='.
    let e = nl;
    while (e > s && t.charCodeAt(e - 1) === 61) e--;
    let r = e, alnum = false;
    while (r > s) { const c = t.charCodeAt(r - 1); if (c >= 128 || B64[c] !== 1) break; if (!alnum && isAlnum(c)) alnum = true; r--; }
    inB64 = ((r === s || t.charCodeAt(r - 1) === 62) && e - r >= 60 && alnum) || (inB64 && r === s && e - s >= 40);
    let crlf = inB64;
    if (!crlf) {
      let gt = nl - 1; while (gt >= s && ws(t.charCodeAt(gt))) gt--;
      let n0 = ns; while (n0 < ne && ws(t.charCodeAt(n0))) n0++;
      if (gt >= s && t.charCodeAt(gt) === 62 && n0 < ne && t.charCodeAt(n0) === 60) {
        crlf = true;
        // An element whose text is a line feed: <name …> at the end of this line, </name> starting the next.
        let l0 = s; while (l0 < nl && ws(t.charCodeAt(l0))) l0++;
        if (gt > s && t.charCodeAt(gt - 1) !== 47 && !(t.charCodeAt(l0) === 60 && t.charCodeAt(l0 + 1) === 47)) {
          const lt = t.lastIndexOf('<', gt - 1);
          if (lt >= s && t.indexOf('>', lt + 1) === gt) {
            let j = lt + 1;
            while (j < gt) { const c = t.charCodeAt(j); if (c >= 128 || NAME[c] !== 1) break; j++; }
            if (j > lt + 1 && (j === gt || ws(t.charCodeAt(j))) && t.charCodeAt(n0 + 1) === 47 && t.startsWith(t.slice(lt + 1, j), n0 + 2) && t.charCodeAt(n0 + 2 + j - lt - 1) === 62) crlf = false;
          }
        }
      }
    }
    if (crlf) { parts.push(t.slice(last, nl)); last = nl; }
    s = ns; nl = nn;
  }
  if (!parts.length) return t;
  parts.push(t.slice(last));
  return parts.join('\r');
}

/** Configurator writes text resources with a BOM; line ends follow the source. */
export function toXmlText(buf) {
  return Buffer.concat([BOM, stripBom(buf)]);
}

/** When set, written files go to this function (path, data) instead of the disk: a check against a reference. */
let sink = null;
export function setWriteSink(fn) { sink = fn; }
/** When set, sees every file written (path, data) before it is written: the single-pass keep (keep-inline.mjs). */
let observer = null;
export function setWriteObserver(fn) { observer = fn; }
/** When set, sees every file read by readFile (path, bytes): the single-pass keep compares with them, not a re-read. */
let readObserver = null;
export function setReadObserver(fn) { readObserver = fn; }

/** Folders this thread has already created: one mkdir per folder, not per file. */
const madeDirs = new Set();

/**
 * Writes in the background (a worker, parallel.mjs): writeFile hands the file to the I/O threads and the conversion
 * goes on; flushWrites waits for them (before a chunk is reported done, so a later phase finds its files on disk).
 * Creating files costs about a millisecond each, most of it waiting for the disk.
 */
let asyncWrites = false;
const pendingWrites = [];
const dirReady = new Map();
export function setAsyncWrites(on) { asyncWrites = on; }
/** Waits for the background writes; returns the messages of those that failed. */
export async function flushWrites() {
  const done = await Promise.allSettled(pendingWrites.splice(0));
  return done.filter((r) => r.status === 'rejected').map((r) => r.reason?.message || String(r.reason));
}

/**
 * Writing into an existing target (cli --mirror, --objects): every path written is logged, and a file whose
 * bytes are already there is not rewritten. A file equal but for its keep comment is left too and logged
 * in `keepBody`: the keep pass decides its comment.
 */
let track = null;
const newTrack = () => ({ outputs: [], keepBody: [], unchanged: 0 });
export function setTrack(on) { track = on ? newTrack() : null; }
export function takeTrack() {
  const t = track;
  if (t) track = newTrack();
  return t;
}

export function writeFile(root, rel, data) {
  const p = path.join(root, ...rel.split('/'));
  if (observer) observer(p, data);
  if (sink) { sink(p, data); return; }
  if (track) {
    track.outputs.push(p);
    let old = null;
    try { old = fs.readFileSync(p); } catch { /* new file */ }
    if (old) {
      const buf = Buffer.isBuffer(data) ? data : Buffer.from(data);
      if (old.equals(buf)) { track.unchanged++; return; }
      const body = withoutKeep(old);
      if (body !== old && body.equals(buf)) { track.keepBody.push(p); track.unchanged++; return; }
    }
  }
  const dir = path.dirname(p);
  if (asyncWrites) {
    let ready = dirReady.get(dir);
    if (!ready) dirReady.set(dir, (ready = fs.promises.mkdir(dir, { recursive: true })));
    pendingWrites.push(ready.then(() => fs.promises.writeFile(p, data)));
    return;
  }
  if (!madeDirs.has(dir)) { fs.mkdirSync(dir, { recursive: true }); madeDirs.add(dir); }
  fs.writeFileSync(p, data);
}

export function readFile(root, rel) {
  const p = path.join(root, ...rel.split('/'));
  const buf = efs.readFileSync(p);
  if (readObserver) readObserver(p, buf);
  return withoutKeep(buf);
}

/** The keep comment of an EDT file (xml-keep.mjs) is no content of it: converters never see it. */
const KEEP_MARK = Buffer.from('<!--xml-keep:');
export function withoutKeep(buf) {
  const i = buf.indexOf(KEEP_MARK);
  if (i < 0) return buf;
  const j = buf.indexOf('-->', i);
  const end = buf[j + 3] === 0x0d && buf[j + 4] === 0x0a ? j + 5 : j + 3;
  return Buffer.concat([buf.subarray(0, i), buf.subarray(end)]);
}
