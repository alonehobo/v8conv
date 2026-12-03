// What EDT does not keep of a Configurator dump, kept in the EDT files themselves.
//
// After XML -> EDT the files are converted back (EDT -> XML) and compared with the dump. Where a dump
// file does not come back byte for byte (EDT loses the order of form events, empty elements, the ~ of
// an unresolved path, line ends inside texts …), the EDT file it comes back from gets a comment
// right after its XML declaration:
//   <!--xml-keep:<base64 of deflated JSON>-->
// JSON: { v: 2, f: { <dump path>: { s: <hash of the EDT file it comes from>, p: <patch>, o?: 1 } } }.
// A patch turns the lines the converter writes into the dump's lines (a line keeps its CR, so line
// ends are kept too); p null: the dump has no such file; o: a dump file nothing produces (its whole text).
// A module (.bsl) cannot hold a comment: its entry goes to the XML file of its owner (keepOwner).
// EDT -> XML applies the patches: by position while the source EDT file is unchanged (its hash), by the
// context lines after an edit in EDT; a part that does not fit is a warning and stays as converted.
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { warn } from './warn.mjs';

const MARK = '<!--xml-keep:';
const CONTEXT = 2;

/** Hash of an EDT text without its keep comment. */
export const bodyHash = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 16);
/** Lines with their line feed kept at the end (a CR stays inside the line). */
const lines = (s) => s.match(/[^\n]*\n|[^\n]+$/g) || [];

/** The EDT text without a keep comment, and the comment's data (null when none). */
export function splitKeep(text) {
  const i = text.indexOf(MARK);
  if (i < 0) return { text, keep: null };
  const j = text.indexOf('-->', i);
  const end = text.startsWith('\r\n', j + 3) ? j + 5 : j + 3;
  const data = JSON.parse(zlib.inflateRawSync(Buffer.from(text.slice(i + MARK.length, j), 'base64')).toString('utf8'));
  return { text: text.slice(0, i) + text.slice(end), keep: data };
}

/** EDT text + the patches of its dump files -> the text with the comment (after the XML declaration). */
export function withKeep(text, files) {
  const body = splitKeep(text).text;
  if (!Object.keys(files).length) return body;
  // Entries in path order: several items keep into one owner in whatever order the workers finish them.
  const sorted = Object.fromEntries(Object.keys(files).sort().map((k) => [k, files[k]]));
  const data = zlib.deflateRawSync(Buffer.from(JSON.stringify({ v: 2, f: sorted }), 'utf8'), { level: 9 }).toString('base64');
  const m = /^(﻿?<\?xml[^>]*\?>\r?\n)/.exec(body);
  const head = m ? m[1] : '';
  return `${head}${MARK}${data}-->\r\n${body.slice(head.length)}`;
}

/** Myers diff of two line arrays: hunks [aStart, deleted lines, inserted lines]. */
function diff(a, b) {
  const n = a.length, m = b.length, max = n + m;
  // Equal prefix and suffix are cut first: most files differ in a few places.
  let p = 0;
  while (p < n && p < m && a[p] === b[p]) p++;
  let s = 0;
  while (s < n - p && s < m - p && a[n - 1 - s] === b[m - 1 - s]) s++;
  const A = a.slice(p, n - s), B = b.slice(p, m - s);
  const N = A.length, M = B.length;
  const hunks = [];
  if (!N && !M) return hunks;
  // Too far apart for an edit script worth keeping: the whole middle is replaced.
  if (N * M > 4e8 && Math.abs(N - M) > 5000) return [[p, A, B]];
  // The furthest x per diagonal k at v[OFF + k]; the trace keeps the diagonals -d-1 … d+1 before each step d
  // (a typed copy: a few thousand steps of a big file took a second per file with maps).
  const MAX_D = 3000, OFF = MAX_D + 2;
  const v = new Int32Array(2 * OFF + 1);
  v[OFF + 1] = 0;
  const trace = [];
  let found = false;
  for (let d = 0; d <= N + M && !found; d++) {
    // Past a few thousand changes the middle is replaced whole.
    if (d > MAX_D) return [[p, A, B]];
    trace.push(v.slice(OFF - d - 1, OFF + d + 2));
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[OFF + k - 1] < v[OFF + k + 1]) ? v[OFF + k + 1] : v[OFF + k - 1] + 1;
      let y = x - k;
      while (x < N && y < M && A[x] === B[y]) { x++; y++; }
      v[OFF + k] = x;
      if (x >= N && y >= M) { found = true; break; }
    }
  }
  // Backtrack the edit script: '=' equal, '-' a line of A only, '+' a line of B only.
  const ops = [];
  let x = N, y = M;
  for (let d = trace.length - 1; d >= 0; d--) {
    const vv = trace[d], at = (k) => vv[k + d + 1];
    const k = x - y;
    const prevK = k === -d || (k !== d && at(k - 1) < at(k + 1)) ? k + 1 : k - 1;
    const px = at(prevK), py = px - prevK;
    while (x > px && y > py) { ops.push('='); x--; y--; }
    if (d > 0) ops.push(x === px ? '+' : '-');
    x = px; y = py;
  }
  ops.reverse();
  // Runs of changes -> hunks.
  let i = 0, j = 0, cur = null;
  for (const t of ops) {
    if (t === '=') { if (cur) { hunks.push(cur); cur = null; } i++; j++; continue; }
    if (!cur) cur = [p + i, [], []];
    if (t === '-') cur[1].push(A[i++]); else cur[2].push(B[j++]);
  }
  if (cur) hunks.push(cur);
  return hunks;
}

/** Produced dump text -> patch to the dump's text (null when equal). */
export function makePatch(ours, theirs) {
  if (ours === theirs) return null;
  const a = lines(ours), b = lines(theirs);
  return diff(a, b).map(([at, del, ins]) => [at, del, ins, a.slice(Math.max(0, at - CONTEXT), at), a.slice(at + del.length, at + del.length + CONTEXT)]);
}

/** Applies a patch to produced text. `exact`: the EDT file is the one the patch was made for. */
export function applyPatch(ours, patch, exact, file) {
  const a = lines(ours);
  let failed = 0;
  // Every part is found in the text as converted (before any part is applied), then applied from the end.
  const found = [];
  let floor = 0, drift = 0;
  for (const h of patch) {
    const [at, del, , before, after] = h;
    const fits = (pos) => pos >= floor && pos + del.length <= a.length && [...before, ...del, ...after].every((l, k) => a[pos - before.length + k] === l);
    let pos = at + drift;
    if (!(exact && fits(pos))) {
      // The nearest position where the context and the replaced lines are found.
      pos = -1;
      for (let d = 0; d <= a.length && pos < 0; d++) {
        if (fits(at + drift + d)) pos = at + drift + d;
        else if (d && fits(at + drift - d)) pos = at + drift - d;
      }
    }
    if (pos < 0) { failed++; continue; }
    found.push([pos, h]);
    drift = pos - at;
    floor = pos + del.length;
  }
  for (const [pos, [, del, ins]] of found.reverse()) a.splice(pos, del.length, ...ins);
  if (failed) warn('guess', 'xml-keep-stale', `${file}: ${failed} of ${patch.length} kept parts did not fit the edited EDT file; written as converted`);
  return a.join('');
}


