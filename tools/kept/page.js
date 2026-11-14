// A kept state read back into what the page puts back, in the page and in Node alike: it uses
// nothing of either but `atob` and `btoa`. tools/kept/keep.js writes a state at a stage of a play and
// imports this into the page to put one back (`sluice.kept.put`, at the foot of src/main.js); the
// check of keeping, tools/kept/check.mjs, runs the same reading in Node. It is not a check itself,
// which is why it is not an .mjs.
//
// The game is the text `sluice.snapshot(true)` gives: JSON in which whatever JSON would lose is an
// object with a `$` naming what it was (see tools/wander/plain.js, which reads it with Node's
// Buffer). The particles are their floats' bytes in base64, six floats a particle as the liquid
// holds them, so that what is put back is bit for bit what was read.
import { relink } from '../wander/plain.js';

const TYPED = { Uint8Array, Int8Array, Uint16Array, Int16Array, Uint32Array, Int32Array, Float32Array, Float64Array, Uint8ClampedArray };

export function toBase64(view) {
  const b = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(s);
}

export function fromBase64(text) {
  const s = atob(text);
  const bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
  return bytes;
}

const revive = (k, v) => {
  if (v === null || typeof v !== 'object' || typeof v.$ !== 'string') return v;
  if (TYPED[v.$]) return new TYPED[v.$](fromBase64(v.b64).buffer);
  if (v.$ === 'Set') return new Set(v.v);
  if (v.$ === 'Map') return new Map(v.v);
  if (v.$ === 'number') return Number(v.v);
  if (v.$ === 'undefined') return undefined;
  return v;
};

// JSON.parse leaves out a key whose reviver gives back undefined, and a part may hold such a key on
// purpose, so a second pass puts them back where the text had them.
function undefinedBack(raw, out) {
  if (raw === null || typeof raw !== 'object' || out === null || typeof out !== 'object' || ArrayBuffer.isView(out)) return;
  for (const k of Object.keys(raw)) {
    const r = raw[k];
    if (r && typeof r === 'object' && r.$ === 'undefined') out[k] = undefined;
    else if (!(r && typeof r === 'object' && typeof r.$ === 'string')) undefinedBack(r, out[k]);
  }
}

export function parseSnapshot(text) {
  const out = JSON.parse(text, revive);
  if (text.includes('"$":"undefined"')) undefinedBack(JSON.parse(text), out);
  return out;
}

// What `sluice.kept.put` is handed, from a kept state as tools/kept/keep.js wrote it, for the game
// of `level` (the page's own level object): the snapshot read back and made to share with a fresh
// game of that level what the page's shared (a raft's `rest`, a tipper's frozen shapes), the
// particles as floats, and the rest as it was kept.
export function readKept(kept, level) {
  const { snapshot } = parseSnapshot(kept.snapshot);
  return {
    snapshot: relink(level, snapshot),
    particles: new Float32Array(fromBase64(kept.particles).buffer),
    sources: kept.sources,
    sensors: Float32Array.from(kept.sensors),
    seen: Float32Array.from(kept.seen),
    splits: kept.splits,
    log: kept.log,
  };
}
