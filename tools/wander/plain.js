// Reading back in Node what `sluice.snapshot()` and `sluice.water()` carry out of the page (see the
// foot of src/main.js), and writing the same shape from Node, so that a finding saved to disk is
// read exactly as one taken from the page. It is not a check, which is why it is not an .mjs.
//
// A snapshot is JSON in which whatever JSON would lose is an object with a `$` naming what it
// was: a typed array (`b64`, its bytes), a Set or a Map (`v`, its entries), a number that is not
// finite (`v`, as a string), and undefined.
import { createGame } from '../../src/game.js';

const TYPED = { Uint8Array, Int8Array, Uint16Array, Int16Array, Uint32Array, Int32Array, Float32Array, Float64Array, Uint8ClampedArray };

const revive = (k, v) => {
  if (v === null || typeof v !== 'object' || typeof v.$ !== 'string') return v;
  if (TYPED[v.$]) {
    const b = Buffer.from(v.b64, 'base64');
    const bytes = new Uint8Array(b.length);
    bytes.set(b);
    return new TYPED[v.$](bytes.buffer);
  }
  if (v.$ === 'Set') return new Set(v.v);
  if (v.$ === 'Map') return new Map(v.v);
  if (v.$ === 'number') return Number(v.v);
  if (v.$ === 'undefined') return undefined;
  return v;
};

// JSON.parse leaves out a key whose reviver gives back undefined, and a part may hold such a key
// on purpose, so a second pass puts them back where the text had them.
function undefinedBack(raw, out) {
  if (raw === null || typeof raw !== 'object' || out === null || typeof out !== 'object' || ArrayBuffer.isView(out)) return;
  for (const k of Object.keys(raw)) {
    const r = raw[k];
    if (r && typeof r === 'object' && r.$ === 'undefined') out[k] = undefined;
    else if (!(r && typeof r === 'object' && typeof r.$ === 'string')) undefinedBack(r, out[k]);
  }
}

export function parsePlain(text) {
  const out = JSON.parse(text, revive);
  if (text.includes('"$":"undefined"')) undefinedBack(JSON.parse(text), out);
  return out;
}

const bytes = (v) => Buffer.from(v.buffer, v.byteOffset, v.byteLength).toString('base64');
const plain = (k, v) => {
  if (ArrayBuffer.isView(v)) return { $: v.constructor.name, b64: bytes(v) };
  if (v instanceof Set) return { $: 'Set', v: [...v] };
  if (v instanceof Map) return { $: 'Map', v: [...v] };
  if (v === undefined) return { $: 'undefined' };
  if (typeof v === 'number' && !Number.isFinite(v)) return { $: 'number', v: String(v) };
  return v;
};
export const toPlain = (value) => JSON.stringify(value, plain);

// The water map as `sluice.water()` gives it, with its cells as bytes.
export const waterOf = (w) => ({ ...w, cells: typeof w.cells === 'string' ? new Uint8Array(Buffer.from(w.cells, 'base64')) : w.cells });
export const waterText = (w) => JSON.stringify({ ...w, cells: typeof w.cells === 'string' ? w.cells : Buffer.from(w.cells.buffer, w.cells.byteOffset, w.cells.byteLength).toString('base64') });

// Every object reachable from a level: what the game shares with it and never copies (`reachable`
// in src/game.js keeps the same list there).
function reachable(level) {
  const out = new WeakSet();
  const walk = (v) => {
    if (v === null || typeof v !== 'object' || out.has(v)) return;
    out.add(v);
    if (ArrayBuffer.isView(v)) return;
    for (const k of Object.keys(v)) walk(v[k]);
  };
  walk(level);
  return out;
}

// A snapshot carried across is all fresh objects, where in the page some of a part's state was the
// level's own (a raft's `rest`) or frozen (a tipper's shapes): neither is ever written, and a copy
// of the game keeps them as they are rather than copying them. Read back, they would be copied into
// every resting place the search keeps. So each is put back to the very object a fresh game of the
// same level holds in its place, which is what the page's was: the same level, never written.
export function relink(level, snap, kinds) {
  const g = createGame(level, kinds);
  const shared = reachable(level);
  const keep = (v) => v !== null && typeof v === 'object' && (shared.has(v) || Object.isFrozen(v));
  const walk = (fresh, s) => {
    if (fresh === null || typeof fresh !== 'object' || s === null || typeof s !== 'object') return s;
    if (keep(fresh)) return fresh;
    if (ArrayBuffer.isView(fresh) || ArrayBuffer.isView(s) || fresh instanceof Set || fresh instanceof Map) return s;
    if (Array.isArray(fresh) !== Array.isArray(s)) return s;
    for (const k of Object.keys(s)) if (Object.hasOwn(fresh, k)) s[k] = walk(fresh[k], s[k]);
    return s;
  };
  snap.parts = snap.parts.map((p, i) => walk(g.parts[i], p));
  return snap;
}
