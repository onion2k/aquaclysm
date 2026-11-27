// The game itself, without its picture: the player, the mask and what is stamped into it, the
// sensors, the events and the clock. Everything else is a part of the level, and the rule of
// each kind of part is in its own module in `src/parts/`; this file wires them together and
// knows none of them by name. It runs with no page and no GPU. The liquid reaches it only as
// sensor readings (how many particles are in a box, and how fast they move), so it can be
// stepped in Node with made-up readings, and the liquid can lag a frame or two behind without
// the rules noticing.
import { CELL, levelSize, SOLID_WATER, SOLID_PLAYER, ICE, isSource, liquidOfPart } from './level.js';
import * as KINDS from './parts/index.js';
import { T } from './tuning.js';
import { iceInReach } from './parts/icefield.js';

export { floatRaft, raftTop } from './parts/raft.js';

// What happened in the last step, for whatever wants to make a noise or a spark about it. The
// list is emptied at the start of every step, so it is read straight after `step` returns. A
// part's events are said where they are made, in its kind's `events`; these are the game's own,
// the player's and the win, which the game says for whichever part was reached. Each is its
// name and a line saying its shape: its fields in braces, if it has any, and what it means.
export const EVENTS = {
  jetOn: 'the jetpack lit',
  jetOff: 'the jetpack cut',
  burnOn: 'the jetpack lit turned over, for the down burn',
  burnOff: 'the down burn cut',
  fuelOut: 'the tank ran dry mid-burn',
  land: '{speed} feet touched down',
  splash: '{speed, x, y} the player went under',
  surface: '{x, y} the player came out',
  win: '{x, y} the exit was reached',
};

// Every event there is, from every kind's `events` in the order of the kinds and then the
// game's own, each once: { name, fields, says, from }, `from` the kinds that say it and
// 'game' for the game. This is the list that tools/hear.mjs holds the sound to, so an event is
// added by saying it in its kind and nowhere else. Two kinds may say the same event, and must
// then give it the same fields: one that is said with two shapes is refused, naming both.
export function listEvents(kinds = KINDS) {
  const out = new Map();
  const add = (from, said) => {
    for (const [name, line] of Object.entries(said ?? {})) {
      const shape = /^\{([^}]*)\}\s*/.exec(line);
      const fields = shape ? shape[1].split(',').map((f) => f.trim()).filter(Boolean) : [];
      const has = out.get(name);
      if (!has) out.set(name, { name, fields, says: shape ? line.slice(shape[0].length) : line, from: [from] });
      else if (has.fields.join() !== fields.join()) throw new Error(`the event "${name}" is said by ${has.from.join(', ')} with {${has.fields.join(', ')}} and by ${from} with {${fields.join(', ')}}`);
      else has.from.push(from);
    }
  };
  for (const [name, kind] of Object.entries(kinds)) add(name, kind.events);
  add('game', EVENTS);
  return [...out.values()];
}

// Every kind's rule numbers, gathered into one object for the tuning panel, under the names each
// kind lends them by (`knobs` on a kind, { name: object }): the very objects the rules read, so a
// change made through the panel is the rule's own. Two kinds may lend one object under one name,
// as two kinds of ice may share the melting; a name lent for two different objects is refused,
// naming both kinds. `main.js` hands it to the panel as `rules`.
export function ruleKnobs(kinds = KINDS) {
  const out = {};
  const by = {};
  for (const [kind, k] of Object.entries(kinds)) {
    for (const [name, obj] of Object.entries(k.knobs ?? {})) {
      if (Object.hasOwn(out, name) && out[name] !== obj) throw new Error(`the rule numbers "${name}" are lent by ${by[name]} and by ${kind}, and are not the same numbers`);
      out[name] = obj;
      by[name] ??= kind;
    }
  }
  return out;
}

// The jetpack's numbers that a run can change, each as a multiple of its number in `T`: the
// player's rule reads `T.thrust * pack.thrust`, and so on. A game's `pack` starts as all ones,
// which is `T` as it stands, and a part that changes the jetpack (a better burner) changes its
// game's pack and never `T`. Being multiples and not copies is what keeps the tuning panel
// live: a change to `T` reaches the player at once, with or without a better burner on.
export const PACK = Object.freeze({
  // How hard the jet pushes up, and the fastest it rises: how fast the pack climbs.
  thrust: 1,
  maxRise: 1,
  // How long a full tank burns, and how long it takes to fill on the ground and afloat.
  fuelSeconds: 1,
  refillGround: 1,
  refillWater: 1,
  // How much of the ground's and the air's hold on a body with no direction held is left to it while it is wet (`T.keelWet`): one, the
  // game as it was, and nothing with the keel, which lets a stream carry it. Dry, and with a direction held, it is not read.
  grip: 1,
});

// Which sensor is which. Each reading is four floats: count, summed x velocity, summed y
// velocity, spare. The player's three come first in every level: the box they are in, the one
// above it and the one below. The rest are handed out in the order the level's parts ask for
// them, and each part is told its first as `slot`, which is the only way a part's sensor is found.
export const PROBE = { PLAYER: 0, ABOVE: 1, BELOW: 2 };
export const PROBES = 32;
// Where a sensors array holds each sensor's yellow and green, two floats a sensor, after the four floats a sensor has always had. An array
// that is only `PROBES * 4` long, as a tool's made-up readings are, has none: they read nought.
export const TINT = PROBES * 4;
const PLAYER_PROBES = 3;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const NONE = Object.freeze([]);

// What the game keeps of each game that is not state: the kind of each part, in the list's
// order, how many sensors each was given, which parts take part in each phase of a step, and
// the `ctx` they are handed. It is kept out of the game itself so that the game is plain data
// that a tool can print, copy and compare.
const WIRED = new WeakMap();

// A game of a level. `kinds` is every kind there is unless a tool hands it others besides.
// A level that names a kind there is not, gives two parts one id, wires a part from one that is
// not there, or asks for more sensors than there are, is refused here, by name.
export function createGame(level, kinds = KINDS) {
  const name = `level "${level.id ?? 'unnamed'}"`;
  const defs = level.parts ?? [];
  const byId = {};
  const among = {};
  // Each source's place in the table of inlets, which is the order the particles were told their
  // source in: every part that is a source, in the level's order, as `sources(level)` counts them.
  // A kind is told its part's place as it is made (a part that says where in the mask its water
  // is to be laid again by it needs to know it), and the game keeps it to relay inlets by.
  let sourceAt = 0;
  const sourceOf = defs.map((def) => (isSource(kinds[def.kind], def) ? sourceAt++ : -1));
  const parts = defs.map((def, i) => {
    const kind = kinds[def.kind];
    if (!kind) throw new Error(`${name}: part "${def.id}" is of kind "${def.kind}", and there is no such kind`);
    if (def.id === undefined || def.id === null) throw new Error(`${name}: a part of kind "${def.kind}" has no id`);
    if (byId[def.id]) throw new Error(`${name}: two parts are called "${def.id}"`);
    const part = kind.create ? kind.create(def, level, { source: sourceOf[i] }) : { ...def };
    part.kind = def.kind;
    part.id = def.id;
    part.from = def.from ?? null;
    part.index = among[def.kind] = (among[def.kind] ?? -1) + 1;
    part.out ??= 0;
    byId[def.id] = part;
    return part;
  });
  for (const p of parts) if (p.from !== null && !byId[p.from]) throw new Error(`${name}: part "${p.id}" is wired from "${p.from}", which is not in the level`);
  const wired = { kinds: parts.map((p) => kinds[p.kind]), sensors: parts.map(() => 0), boxes: [], ctx: null, carry: 0 };
  // Which parts take part in each phase of a step, and the members they are called through,
  // worked out once: a step is taken often, and looking each up afresh costs more than the rules.
  const nil = () => {};
  const does = (keep, make) => parts.flatMap((p, i) => (keep(wired.kinds[i]) ? [make(wired.kinds[i], p, i)] : []));
  Object.assign(wired, {
    steps: does((k) => k.step, (k, p, i) => ({ i, p, step: k.step })),
    solid: does((k) => k.solids, (k, p, i) => i),
    later: does(
      (k) => k.after || (k.touch && k.box),
      (k, p, i) => ({ i, p, box: k.touch && k.box ? k.box : null, touch: k.touch ?? nil, after: k.after ?? null }),
    ),
    // Each part's field of cells, and the box and stamp it was last put into the mask with: none
    // yet, so every field is stamped when the game is made.
    fields: does((k) => k.field, (k, p, i) => ({ i, p, field: k.field, x: 0, y: 0, w: 0, h: 0, stamp: NaN })),
  });
  // The mask under the moving solids: the level's own, with every field in it. A solid that moves
  // away puts its cells back to this and not to the bare level, so it never takes a field's cells
  // with it. A level with no fields is the bare level, and costs nothing more than it did.
  wired.under = wired.fields.length ? new Uint8Array(level.base) : level.base;
  // The count of ice, kept as a running sum over the box that holds every field (ice comes from a
  // field and nowhere else), so that `ctx.ice` is four reads however big the box asked about. It
  // is made again only after a field has been stamped, and only when it is next asked for.
  wired.frozen = { stale: true, x: 0, y: 0, w: 0, h: 0, sum: new Int32Array(0) };
  // Everything that is the level's and not the game's: every object reachable from the level, which
  // a part may share with its entry (a raft's `rest`, a crate's `base`) and never writes. A copy of
  // the game (`snapshot`) keeps these as they are rather than copying them.
  wired.shared = reachable(level);
  wired.source = sourceOf;
  let slot = PLAYER_PROBES;
  parts.forEach((p, i) => {
    const boxes = wired.kinds[i].probes?.(p) ?? NONE;
    if (!boxes.length) return;
    if (slot + boxes.length > PROBES) throw new Error(`${name} asks for more sensors than there are: part "${p.id}" wants ${boxes.length} from slot ${slot}, and there are ${PROBES}`);
    p.slot = slot;
    wired.sensors[i] = boxes.length;
    slot += boxes.length;
  });
  // Every count there is a kind for, so that a level with no gems still has a count of none.
  const tally = {};
  for (const kind of Object.values(kinds)) if (kind.tally) tally[kind.tally] ??= { got: 0, total: 0, at: null };
  parts.forEach((p, i) => wired.kinds[i].tally && tally[wired.kinds[i].tally].total++);
  // The gifts held, as names. It prints as a list, so that the game is still plain data to a tool.
  const kit = new Set(level.assumes ?? []);
  kit.toJSON = () => [...kit];

  const g = {
    level,
    // The level's size in tiles, in cells and in pixels, which a part is handed as `ctx.size`.
    size: levelSize(level),
    // Every part, in the level's order, and each by its id.
    parts,
    byId,
    // What there is to collect and to grow, as so many of so many. `at` is the game's clock when
    // the count last rose, or null: the readouts light up by it.
    tally,
    // What the player holds: the gifts (`level.assumes` from the first step, and whatever is found
    // after), and the jetpack's numbers for this run, as multiples of `T`'s (see PACK).
    kit,
    pack: { ...PACK },
    // The controls beyond left, right and jet that the game wants shown, by name: the page shows a
    // control's button only while it is wanted here. `down` is worked out with the player each
    // step: wanted in water, over ice the burn can reach, and while it burns, so that a thumb on it
    // is not let go of as the last of the ice melts. `place` is a part's to want (`ctx.want`): the
    // block's, for as long as the level has one.
    wants: { down: false, place: false },
    // Where a part asked this step to be shown the liquid, in level pixels { x, y }, or null; and
    // the inlets parts changed this step, each { source, entry, liquid } (the liquid the part pours). Both are emptied at the start
    // of every step, and `relay` hands them to the liquid.
    looking: null,
    inlets: [],
    mask: new Uint8Array(level.base),
    maskDirty: true,
    time: 0,
    won: false,
    wonAt: 0,
    moved: false,
    events: [],
    player: { x: level.start.x, y: level.start.y, vx: 0, vy: 0, onGround: true, fuel: 1, thrusting: false, burning: false, facing: 1, wet: 0, walk: 0, swimming: false, dry: false },
    // Everything solid that moves: each part's boxes of cells, stamped into the mask over the
    // static level, in the list's order, one list for each part and empty if it has none.
    solids: parts.map(() => []),
  };
  wired.ctx = context(g, wired);
  WIRED.set(g, wired);
  // Every kind is begun, whether the level has a part of it or not: a level can assume a gift
  // whose kind it has no part of, and it is the kind that knows what holding it does.
  for (const kind of new Set(Object.values(kinds))) kind.begin?.(g, level);
  placeSolids(g);
  return g;
}

// Asks every part where its solids are now, and restamps the mask where one has moved or
// changed what it stops.
function placeSolids(g) {
  const wired = WIRED.get(g);
  let mine = null;
  let n = 0;
  const put = (x, y, w, h, flags) => {
    if (n === mine.length) {
      mine.push({ x: 0, y: 0, w: 0, h: 0, flags: 0, ox: 0, oy: 0, ow: 0, oh: 0, of: 0 });
      wired.boxes = g.solids.flat();
    }
    const d = mine[n++];
    d.x = x;
    d.y = y;
    d.w = w;
    d.h = h;
    d.flags = flags;
  };
  for (const i of wired.solid) {
    mine = g.solids[i];
    n = 0;
    wired.kinds[i].solids(g.parts[i], put);
    // A part that puts fewer boxes than it did leaves the rest empty, so they are put back to the level.
    for (; n < mine.length; n++) mine[n].w = mine[n].h = 0;
  }

  // A field is stamped again only when its part says it has changed, by a new `stamp`, or it has
  // moved. Every field is brought up to date before any is stamped, so that where two overlap,
  // each is stamped as it is now; then where each was and where it is are worked out again.
  let redo = null;
  for (const f of wired.fields) {
    const now = f.field(g.parts[f.i]);
    if (now.stamp === f.stamp && now.x === f.x && now.y === f.y && now.w === f.w && now.h === f.h) continue;
    // A field that changed where it stands, as ice melting does, is worked out once and not twice.
    redo ??= [];
    if (now.x !== f.x || now.y !== f.y || now.w !== f.w || now.h !== f.h) redo.push([f.x, f.y, f.w, f.h]);
    redo.push([now.x, now.y, now.w, now.h]);
    f.x = now.x;
    f.y = now.y;
    f.w = now.w;
    f.h = now.h;
    f.stamp = now.stamp;
  }
  if (redo) {
    for (const box of redo) refield(g, wired, ...box);
    wired.frozen.stale = true;
  }

  // Old boxes are put back to what is under them first, then every solid is stamped again, so two that touch cannot erase each other.
  const under = wired.under;
  let changed = !!redo;
  for (const d of wired.boxes) {
    if (d.x === d.ox && d.y === d.oy && d.w === d.ow && d.h === d.oh && d.flags === d.of) continue;
    changed = true;
    for (let y = d.oy; y < d.oy + d.oh; y++) for (let x = d.ox; x < d.ox + d.ow; x++) g.mask[y * g.size.gw + x] = under[y * g.size.gw + x];
  }
  if (!changed) return;
  for (const d of wired.boxes) {
    for (let y = d.y; y < d.y + d.h; y++) for (let x = d.x; x < d.x + d.w; x++) g.mask[y * g.size.gw + x] |= d.flags;
    d.ox = d.x;
    d.oy = d.y;
    d.ow = d.w;
    d.oh = d.h;
    d.of = d.flags;
  }
  g.maskDirty = true;
}

// Works out what is under the solids in a box of cells (the level, and every field over it,
// whichever part's), and puts the mask there back to that, for the solids to be stamped over.
// Where two fields, or a field and a solid, share a cell, the cell has the bits of each: the
// mask is what all of them say together. So a gate shut over ice is both, and the ice is still
// there when the gate goes; nothing takes another's bits away, and so the order parts are in
// cannot decide which wins. A part that wants a cell clear of ice keeps its own field off it.
function refield(g, wired, x0, y0, w, h) {
  const base = g.level.base;
  const under = wired.under;
  const x1 = Math.min(g.size.gw, x0 + w);
  const y1 = Math.min(g.size.gh, y0 + h);
  x0 = Math.max(0, x0);
  y0 = Math.max(0, y0);
  if (x0 >= x1 || y0 >= y1) return;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) under[y * g.size.gw + x] = base[y * g.size.gw + x];
  for (const f of wired.fields) {
    const cells = f.field(g.parts[f.i]).cells;
    const fx0 = Math.max(x0, f.x);
    const fy0 = Math.max(y0, f.y);
    const fx1 = Math.min(x1, f.x + f.w);
    const fy1 = Math.min(y1, f.y + f.h);
    for (let y = fy0; y < fy1; y++) for (let x = fx0; x < fx1; x++) under[y * g.size.gw + x] |= cells[(y - f.y) * f.w + (x - f.x)];
  }
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) g.mask[y * g.size.gw + x] = under[y * g.size.gw + x];
}

// The running sum of the ice, made again: over the box that holds every field as it was last
// stamped, each entry the cells of ice above and to the left of it, so that a box's count is
// four reads. A field's cells are all the ice there is, and the mask says where two overlap.
function sumIce(g, wired) {
  const s = wired.frozen;
  s.stale = false;
  let x0 = g.size.gw;
  let y0 = g.size.gh;
  let x1 = 0;
  let y1 = 0;
  for (const f of wired.fields) {
    if (!(f.w > 0 && f.h > 0)) continue;
    x0 = Math.min(x0, Math.max(0, f.x));
    y0 = Math.min(y0, Math.max(0, f.y));
    x1 = Math.max(x1, Math.min(g.size.gw, f.x + f.w));
    y1 = Math.max(y1, Math.min(g.size.gh, f.y + f.h));
  }
  s.x = x0;
  s.y = y0;
  s.w = Math.max(0, x1 - x0);
  s.h = Math.max(0, y1 - y0);
  const row = s.w + 1;
  if (s.sum.length < row * (s.h + 1)) s.sum = new Int32Array(row * (s.h + 1));
  const sum = s.sum;
  sum.fill(0, 0, row);
  for (let y = 0; y < s.h; y++) {
    let run = 0;
    const m = (s.y + y) * g.size.gw + s.x;
    const at = (y + 1) * row;
    sum[at] = 0;
    for (let x = 0; x < s.w; x++) {
      if (g.mask[m + x] & ICE) run++;
      sum[at + x + 1] = sum[at - row + x + 1] + run;
    }
  }
}

// Every object reachable from a level, which is the level's and is shared, never copied.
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

// A copy of a part's state, as deep as it goes, but for what the level shares with it and what
// it has frozen, which are kept as they are: both are never written, so a copy may share them.
function copyOf(v, shared) {
  if (v === null || typeof v !== 'object' || shared.has(v) || Object.isFrozen(v)) return v;
  if (ArrayBuffer.isView(v)) return v.slice();
  if (Array.isArray(v)) {
    const out = new Array(v.length);
    for (let i = 0; i < v.length; i++) out[i] = copyOf(v[i], shared);
    return out;
  }
  if (v instanceof Set) return new Set([...v].map((x) => copyOf(x, shared)));
  if (v instanceof Map) return new Map([...v].map(([k, x]) => [k, copyOf(x, shared)]));
  const out = {};
  for (const k of Object.keys(v)) out[k] = copyOf(v[k], shared);
  return out;
}

// Whether two typed arrays of one kind and length hold the same bytes, compared four at a time
// where they line up for it, since a field of ice is tens of thousands of them.
function same(a, b) {
  const n = a.byteLength;
  let i = 0;
  if (a.byteOffset % 4 === 0 && b.byteOffset % 4 === 0) {
    const a4 = new Int32Array(a.buffer, a.byteOffset, n >> 2);
    const b4 = new Int32Array(b.buffer, b.byteOffset, n >> 2);
    for (let k = 0; k < a4.length; k++) if (a4[k] !== b4[k]) return false;
    i = a4.length * 4;
  }
  const a1 = new Uint8Array(a.buffer, a.byteOffset, n);
  const b1 = new Uint8Array(b.buffer, b.byteOffset, n);
  for (; i < n; i++) if (a1[i] !== b1[i]) return false;
  return true;
}

// Puts a snapshot's value into what holds it now, keeping what it can of what is there: an object
// or a list is filled in where it stands, so whatever holds it still does, and a typed array whose
// numbers are the same is kept as it is, so that a field come back unchanged is the same cells.
// Anything else is a fresh copy, so nothing of the snapshot is ever the game's.
function refill(old, v, shared) {
  if (v === null || typeof v !== 'object' || shared.has(v) || Object.isFrozen(v)) return v;
  if (ArrayBuffer.isView(v)) {
    if (old && old.constructor === v.constructor && old.length === v.length && !shared.has(old) && same(old, v)) return old;
    return v.slice();
  }
  if (v instanceof Set || v instanceof Map) return copyOf(v, shared);
  const keep = old !== null && typeof old === 'object' && !shared.has(old) && !Object.isFrozen(old) && !ArrayBuffer.isView(old) && !(old instanceof Set) && !(old instanceof Map) && Array.isArray(old) === Array.isArray(v);
  if (!keep) return copyOf(v, shared);
  if (Array.isArray(v)) {
    old.length = v.length;
    for (let i = 0; i < v.length; i++) old[i] = refill(old[i], v[i], shared);
    return old;
  }
  for (const k of Object.keys(old)) if (!Object.hasOwn(v, k)) delete old[k];
  for (const k of Object.keys(v)) old[k] = refill(old[k], v[k], shared);
  return old;
}

// The whole of a game's state as it stands, to be put back by `restore`: the clock and the run,
// the player, what they hold and the pack, what is wanted, the counts, and every part's own state,
// fields and all. The mask is not copied: it is what the parts say, and `restore` stamps it again
// from them. Nothing of the snapshot is the game's, so playing on cannot change it, and it can
// be put back any number of times. tools/reach.mjs keeps one with each resting place.
//
// Everything a part is must be on the part, as plain data, to be copied here: state a kind kept
// elsewhere (in a WeakMap, or in its module) would not be put back.
export function snapshot(g) {
  const { shared } = WIRED.get(g);
  return {
    time: g.time,
    won: g.won,
    wonAt: g.wonAt,
    moved: g.moved,
    player: { ...g.player },
    kit: [...g.kit],
    pack: { ...g.pack },
    wants: { ...g.wants },
    tally: copyOf(g.tally, shared),
    parts: g.parts.map((p) => copyOf(p, shared)),
  };
}

// Puts a game back as a snapshot of it had it, and stamps the mask again to match. Each part is
// the same object it was, with its state replaced, so whatever holds a part still holds it.
export function restore(g, s) {
  const wired = WIRED.get(g);
  const { shared } = wired;
  g.time = s.time;
  g.won = s.won;
  g.wonAt = s.wonAt;
  g.moved = s.moved;
  Object.assign(g.player, s.player);
  g.kit.clear();
  for (const gift of s.kit) g.kit.add(gift);
  Object.assign(g.pack, s.pack);
  Object.assign(g.wants, s.wants);
  for (const [name, t] of Object.entries(s.tally)) Object.assign(g.tally[name], t);
  // What each field was before, and whether the mask then held it as it was: a field that comes
  // back as the very same cells in the same box needs no stamping, which is most of them, most
  // times, and a large field of ice is dear to stamp again.
  const before = wired.fields.map((f) => {
    const now = f.field(g.parts[f.i]);
    return { now, cells: now.cells, held: now.stamp === f.stamp };
  });
  g.parts.forEach((p, i) => refill(p, s.parts[i], shared));
  g.events.length = 0;
  g.looking = null;
  g.inlets.length = 0;
  // Any other field is stamped again, since a field put back may have the stamp of another that
  // was stamped since; the solids follow from the parts as they always do.
  wired.fields.forEach((f, i) => {
    const now = f.field(g.parts[f.i]);
    const was = before[i];
    const same = was.held && now === was.now && now.cells === was.cells && now.x === f.x && now.y === f.y && now.w === f.w && now.h === f.h;
    f.stamp = same ? now.stamp : NaN;
  });
  placeSolids(g);
}

// The places parts keep a secret in now, each a box in level pixels { x, y, w, h }, put into `into` (emptied first,
// and given back): what each part's rule says in its `hides`. The lights and the sparks are handed this and take
// nothing from inside any box in it. It is worked out from the parts as they are when it is asked, a few parts at
// most and a frame or a step apart, and kept nowhere, so that a part set by hand, as a tool sets one, is never
// seen late, and a game put back (`restore`) needs nothing done for it.
export function hiddenOf(g, into = []) {
  into.length = 0;
  for (const p of g.parts ?? []) {
    const box = KINDS[p.kind]?.hides?.(p);
    if (box) into.push(box);
  }
  return into;
}

export function hits(g, x, y) {
  const x0 = Math.floor(x / CELL);
  const x1 = Math.floor((x + T.playerW - 0.001) / CELL);
  const y0 = Math.floor(y / CELL);
  const y1 = Math.floor((y + T.playerH - 0.001) / CELL);
  if (x0 < 0 || y0 < 0 || x1 >= g.size.gw || y1 >= g.size.gh) return true;
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) if (g.mask[cy * g.size.gw + cx] & SOLID_PLAYER) return true;
  return false;
}

const overlaps = (p, r) => p.x < r.x + r.w && p.x + T.playerW > r.x && p.y < r.y + r.h && p.y + T.playerH > r.y;

// Whether the player's box at x, y would be in a wall of the level's own: a tile that stops the
// player (`level.base`), or ice, which is a field's and never a solid's that moved. Off the grid is
// a wall. What moved, and the fields that move (a tipper's bucket, a flap's plate), are not.
function walled(g, x, y) {
  const x0 = Math.floor(x / CELL);
  const x1 = Math.floor((x + T.playerW - 0.001) / CELL);
  const y0 = Math.floor(y / CELL);
  const y1 = Math.floor((y + T.playerH - 0.001) / CELL);
  if (x0 < 0 || y0 < 0 || x1 >= g.size.gw || y1 >= g.size.gh) return true;
  const base = g.level.base;
  const under = WIRED.get(g).under;
  for (let cy = y0; cy <= y1; cy++)
    for (let cx = x0; cx <= x1; cx++) {
      const c = cy * g.size.gw + cx;
      if (base[c] & SOLID_PLAYER || (under[c] & ICE && under[c] & SOLID_PLAYER)) return true;
    }
  return false;
}

// A solid that moved may now be inside the player: a lift coming up underfoot, a bucket coming down.
// The player is put in the nearest free spot, up first, so a rising floor carries them. The search
// passes through what moved, which is what they are inside, but never through a wall of the level:
// a way is given up where it first meets one, so a wall a tile thick with open space behind it is
// not the nearest free spot. With none in reach the player stays where they are. A player who is in
// a wall already, which nothing in the game does and a tool's set-down can (the golden trace's),
// is searched out of it as they always were.
function unstick(g) {
  const p = g.player;
  if (!hits(g, p.x, p.y)) return;
  const walls = !walled(g, p.x, p.y);
  const shut = (x, y) => walls && walled(g, x, y);
  for (let d = CELL; d <= 12 && !shut(p.x, p.y - d); d += CELL) if (!hits(g, p.x, p.y - d)) return void (p.y -= d);
  let left = true;
  let right = true;
  for (let d = CELL; d <= 48 && (left || right); d += CELL) {
    left &&= !shut(p.x - d, p.y);
    if (left && !hits(g, p.x - d, p.y)) return void (p.x -= d);
    right &&= !shut(p.x + d, p.y);
    if (right && !hits(g, p.x + d, p.y)) return void (p.x += d);
  }
  for (let d = CELL; d <= 12 && !shut(p.x, p.y + d); d += CELL) if (!hits(g, p.x, p.y + d)) return void (p.y += d);
}

// Movement goes a cell at a time, so nothing is tunnelled through and a blocked move can be
// snapped flush to the cell edge that blocked it.
function moveX(g, dx) {
  const p = g.player;
  const n = Math.max(1, Math.ceil(Math.abs(dx) / CELL));
  const d = dx / n;
  for (let i = 0; i < n; i++) {
    if (!hits(g, p.x + d, p.y)) {
      p.x += d;
      continue;
    }
    // A ledge no taller than two cells is walked up, so the cell-high edges of moving things do not stop a run dead.
    let stepped = false;
    if (p.onGround) {
      for (const up of [CELL, CELL * 2]) {
        if (!hits(g, p.x + d, p.y - up)) {
          p.x += d;
          p.y -= up;
          stepped = true;
          break;
        }
      }
    }
    if (stepped) continue;
    p.x = d > 0 ? Math.floor((p.x + T.playerW + d - 0.001) / CELL) * CELL - T.playerW : (Math.floor((p.x + d) / CELL) + 1) * CELL;
    p.vx = 0;
    break;
  }
}

function moveY(g, dy) {
  const p = g.player;
  const n = Math.max(1, Math.ceil(Math.abs(dy) / CELL));
  const d = dy / n;
  for (let i = 0; i < n; i++) {
    if (!hits(g, p.x, p.y + d)) {
      p.y += d;
      continue;
    }
    p.y = d > 0 ? Math.floor((p.y + T.playerH + d - 0.001) / CELL) * CELL - T.playerH : (Math.floor((p.y + d) / CELL) + 1) * CELL;
    p.vy = 0;
    break;
  }
}

function stepPlayer(g, input, sensors, seen, dt) {
  const p = g.player;
  const pack = g.pack;
  unstick(g);
  // Carried across by what they stand on, before they move by themselves: as far as it went, a
  // cell at a time, stopped by what stops them, and their own speed is theirs still.
  const wired = WIRED.get(g);
  if (wired.carry) {
    const vx = p.vx;
    moveX(g, wired.carry);
    p.vx = vx;
    wired.carry = 0;
  }

  // How far under the player is, and which way that water is going. A reading is a few steps
  // old by the time it arrives, and the player has moved since, so three boxes are read, one
  // above the other, and the player's box as it is now is laid over them where they were read.
  // Without this a float chases its own stale reading and bounces from surface to bed.
  const n = sensors[PROBE.PLAYER * 4];
  const full = (T.playerW / CELL) * (T.playerH / CELL) * T.rest * 0.9;
  const readAt = seen[PROBE.PLAYER * 4 + 1] * CELL;
  const top = clamp(p.y, readAt - T.playerH, readAt + T.playerH);
  p.wet = 0;
  for (const [band, at] of [[PROBE.ABOVE, readAt - T.playerH], [PROBE.PLAYER, readAt], [PROBE.BELOW, readAt + T.playerH]]) {
    const share = Math.max(0, Math.min(top, at) + T.playerH - Math.max(top, at)) / T.playerH;
    p.wet += share * clamp(sensors[band * 4] / full, 0, 1);
  }
  const wvx = n > 0.5 ? sensors[PROBE.PLAYER * 4 + 1] / n : 0;
  const wvy = n > 0.5 ? sensors[PROBE.PLAYER * 4 + 2] / n : 0;

  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (dir) {
    p.facing = dir;
    g.moved = true;
    p.vx += dir * (p.onGround ? T.accelGround : T.accelAir) * dt;
    p.vx = clamp(p.vx, -T.maxRun, T.maxRun);
  } else {
    // The ground and the air hold a body still. A wet one is held less: by `1 - (1 - grip) * wet / keelWet` at the most, so with the
    // keel's grip of nothing the hold is gone at `T.keelWet` of wetness; with a grip of one it is exactly what it was.
    const f = (p.onGround ? T.frictionGround : T.frictionAir) * dt * (1 - (1 - pack.grip) * Math.min(1, p.wet / T.keelWet));
    p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f;
  }

  p.vy += T.gravity * dt;
  const wasThrusting = p.thrusting;
  const wasBurning = !!p.burning;
  p.thrusting = !!input.jet && p.fuel > 0;
  // The down burn: the jetpack turned over, held with `down` and not the jet (held together they
  // are the jet, and up wins). It pushes the player down by a share of the jet's thrust and burns
  // the tank as the jet does; and while it is pressed the tank does not fill, so a dry tank does
  // nothing and a player who runs dry under water floats up with it still held.
  const pressing = !!input.down && !input.jet;
  p.burning = pressing && p.fuel > 0;
  // Letting go of the jet while climbing cuts the climb, so holding is the best way up and a tap
  // coasts for nothing. A burn that ends with the tank dry and the jet still held coasts on.
  if (wasThrusting && !input.jet) p.vy = Math.max(p.vy, -T.letGo * T.maxRise * pack.maxRise);
  if (p.thrusting) {
    g.moved = true;
    p.vy -= T.thrust * pack.thrust * dt;
    p.fuel = Math.max(0, p.fuel - dt / (T.fuelSeconds * pack.fuelSeconds));
  }
  if (p.burning) {
    g.moved = true;
    p.vy += T.thrust * pack.thrust * T.downThrust * dt;
    // Under water a dive spends the tank at a share of the rate, as much less as the player is wet:
    // wholly under it lasts `T.diveLasts` times as long, and in the air (wet 0) the share is exactly one.
    const share = 1 - clamp(p.wet, 0, 1) * (1 - 1 / T.diveLasts);
    p.fuel = Math.max(0, p.fuel - (dt / (T.fuelSeconds * pack.fuelSeconds)) * share);
  }
  if (p.thrusting !== wasThrusting) g.events.push({ type: p.thrusting ? 'jetOn' : 'jetOff' });
  if (p.burning !== wasBurning) g.events.push({ type: p.burning ? 'burnOn' : 'burnOff' });
  // The tank running dry is said once, and not again until some fuel has come back.
  if ((input.jet || pressing) && p.fuel <= 0 && !p.dry) g.events.push({ type: 'fuelOut' });
  p.dry = p.fuel <= 0;

  // Water lifts the player and carries them with it. A falling stream pushes down; a pool floats them.
  // The water around the player partly moves with them, so it is only half believed: taken
  // whole, a float never loses its speed and the player bounces between the surface and the bed.
  if (p.wet > 0) {
    p.vy -= T.gravity * T.buoyancy * p.wet * dt;
    p.vx += (wvx * 0.5 - p.vx) * Math.min(1, T.waterDrag * p.wet * dt);
    p.vy += (wvy * 0.5 - p.vy) * Math.min(1, T.waterDrag * 2 * p.wet * dt);
  }
  p.vy = clamp(p.vy, -T.maxRise * pack.maxRise, T.maxFall);

  const falling = p.vy;
  const wasOnGround = p.onGround;
  moveX(g, p.vx * dt);
  moveY(g, p.vy * dt);
  p.onGround = p.vy >= 0 && hits(g, p.x, p.y + CELL);
  if (p.onGround && !wasOnGround && falling > 40) g.events.push({ type: 'land', speed: falling });

  // Going under and coming out are told apart with a gap between them, so bobbing at the surface is not a string of splashes.
  const cx = p.x + T.playerW / 2;
  if (!p.swimming && p.wet > 0.45) {
    p.swimming = true;
    g.events.push({ type: 'splash', speed: Math.abs(falling), x: cx, y: p.y + T.playerH });
  } else if (p.swimming && p.wet < 0.12) {
    p.swimming = false;
    g.events.push({ type: 'surface', x: cx, y: p.y + T.playerH });
  }

  // Fuel comes back on the ground, and slowly while floating, so a swim never strands the player.
  // Not while the down burn is pressed, lit or dry.
  if (pressing) {
    // The tank fills only when it is let go of.
  } else if (p.onGround) p.fuel = Math.min(1, p.fuel + dt / (T.refillGround * pack.refillGround));
  else if (p.wet > 0.4 && !p.thrusting) p.fuel = Math.min(1, p.fuel + dt / (T.refillWater * pack.refillWater));

  p.walk = p.onGround && Math.abs(p.vx) > 10 ? p.walk + dt * 10 : 0;

  // The down burn's button is wanted in water, over ice its flame can reach, and while it burns.
  g.wants.down = p.burning || p.swimming || iceInReach(g.mask, g.level.base, p, g.size);
}

// One step. The machines first, each part in the level's order, so a driver is read by what it
// drives in the same step; then the solids they moved are stamped; then the player moves
// against that mask; then what the player has touched or the water has reached, unless the run
// is already over. `seen` is the boxes the readings in `sensors` were taken in, which is not
// where those boxes are now. `window` is the last window of the liquid's density to have landed
// (`liquid.window`), or null for none: with no liquid there is never one, and a tool that has
// no use for it leaves it out.
export function step(g, input, sensors, seen, dt, window = null) {
  g.time += dt;
  g.events.length = 0;
  g.inlets.length = 0;
  g.looking = null;
  const wired = WIRED.get(g);
  const { ctx } = wired;
  ctx.dt = dt;
  ctx.time = g.time;
  ctx.input = input ?? NO_INPUT;
  ctx.window = window ?? null;
  ctx.read(sensors, seen);
  for (const s of wired.steps) s.step(s.p, ctx.aim(s.i));
  placeSolids(g);
  stepPlayer(g, input, sensors, seen, dt);
  // The run is over at the exit: what is counted after it would not be what was saved as the best.
  for (const s of wired.later) {
    if (g.won) break;
    if (s.box && overlaps(g.player, s.box(s.p))) s.touch(s.p, g.player, ctx.aim(s.i));
    if (s.after && !g.won) s.after(s.p, ctx.aim(s.i));
  }
}
const NO_INPUT = Object.freeze({});

// Hands the liquid what the last step asked of it: a window of its density, if a part asked to
// look, and every inlet a part changed, in the order they were changed. `liquid` is anything
// with `look(x, y)` and `source(i, entry)`, as src/liquid.js gives; `returns` is false when the
// liquid was given no table of inlets (`?noreturn`), so that a part changing its inlet does not
// make a source take its water back that was meant to lose it. What is handed is let go of.
export function relay(g, liquid, returns = true) {
  if (g.looking) liquid.look(g.looking.x, g.looking.y);
  if (returns) for (const { source, entry, liquid: pours } of g.inlets) liquid.source(source, entry && { ...entry, liquid: pours });
  g.looking = null;
  g.inlets.length = 0;
}

// What a part is handed when it is stepped: one object for the game, aimed at one part after
// another, with that part's readings and the boxes they were read in. The readings are views
// onto the sensors, made again only when the game is handed another array to read.
function context(g, wired) {
  let at = -1;
  let views = { sensors: null, boxes: null, readings: [], reads: [], seen: [] };
  const ctx = {
    dt: 0,
    time: 0,
    size: g.size,
    get player() {
      return g.player;
    },
    readings: NONE,
    seen: NONE,
    signal: (id) => (id === null || id === undefined ? 0 : g.byId[id].out),
    emit: (event) => void g.events.push(event),
    touching: (box) => overlaps(g.player, box),
    fits: (x, y) => !hits(g, x, y),
    score() {
      const t = g.tally[wired.kinds[at].tally];
      t.got++;
      t.at = g.time;
      return t.got;
    },
    // Said by the part that was reached, which is named with the middle of where it is touched,
    // so that a level with two ways out answers the win at the one the player came to.
    win() {
      const part = g.parts[at];
      const box = wired.kinds[at].box?.(part) ?? part;
      g.won = true;
      g.wonAt = g.time;
      g.events.push({ type: 'win', x: box.x + (box.w ?? 0) / 2, y: box.y + (box.h ?? 0) / 2, id: part.id });
    },
    // The controls held this step, { left, right, jet, down, place }, to be read and not written.
    input: NO_INPUT,
    // Says a control is wanted shown on the page, or no longer: `name` one of `g.wants`' own.
    want(name, on) {
      if (Object.hasOwn(g.wants, name)) g.wants[name] = !!on;
    },
    // The last window of the liquid's density to land, or null: { x0, y0, w, h, cells, stamp },
    // its corner and size in cells, the particles in each cell row by row, and a count that
    // rises with every window that lands. It is a few steps old, of the place it was asked for,
    // which may be another part's asking: its own box is all that may be assumed of it.
    window: null,
    // Asks to be shown the liquid about a point in level pixels: the window lands a few steps
    // later, if there is a liquid. One is asked for a step, and the last part to ask is shown.
    look(cx, cy) {
      g.looking = { x: cx, y: cy };
    },
    // How many cells of ice there are in a box of cells [x0, y0, x1, y1], the far edges not in it.
    ice([x0, y0, x1, y1]) {
      // Ice only ever comes from a part's field, so a level with none has none, and the many
      // parts that weigh ice with their water are not made to count a box of cells every step.
      if (!wired.fields.length) return 0;
      const s = wired.frozen;
      if (s.stale) sumIce(g, wired);
      // The box asked about, cut to the box the sum is over, in the sum's own corners.
      const ax = Math.max(x0, s.x) - s.x;
      const ay = Math.max(y0, s.y) - s.y;
      const bx = Math.min(x1, s.x + s.w) - s.x;
      const by = Math.min(y1, s.y + s.h) - s.y;
      if (ax >= bx || ay >= by) return 0;
      const row = s.w + 1;
      return s.sum[by * row + bx] - s.sum[ay * row + bx] - s.sum[by * row + ax] + s.sum[ay * row + ax];
    },
    // Whether a cell, in cells, stops the player or the water now: the level, every field and
    // every solid as they were last stamped, which is after the last step's machines. A cell off
    // the grid is solid. It is what a part asks that must not go where something else now is.
    solid(cx, cy) {
      if (cx < 0 || cy < 0 || cx >= g.size.gw || cy >= g.size.gh) return true;
      return (g.mask[cy * g.size.gw + cx] & (SOLID_WATER | SOLID_PLAYER)) !== 0;
    },
    // Whether a cell, in cells, stops the player and is none of the level's own tiles and none of
    // this part's own solids: ice, a crate, a lift, a gate, whatever a part has put there. A cell
    // that stops the water alone (a block) does not. A cell off the grid is not.
    stops(cx, cy) {
      if (cx < 0 || cy < 0 || cx >= g.size.gw || cy >= g.size.gh) return false;
      const c = cy * g.size.gw + cx;
      if (!(g.mask[c] & SOLID_PLAYER) || g.level.base[c] & SOLID_PLAYER) return false;
      for (const d of g.solids[at]) if (cx >= d.x && cx < d.x + d.w && cy >= d.y && cy < d.y + d.h) return false;
      return true;
    },
    // What the player holds, for a part that gives or reads it: the gifts, a Set of names, and the
    // jetpack's numbers as multiples of T's. Both are the game's own, and a part may change them.
    get kit() {
      return g.kit;
    },
    get pack() {
      return g.pack;
    },
    // Carries the player across by this many level pixels this step, as a part they ride does:
    // the game moves them so, before they move themselves, stopped by whatever stops them. Two
    // parts that carry them in one step carry them by the sum.
    carry(dx) {
      wired.carry += dx;
    },
    // Changes this part's inlet, the place its water comes back to, while the game runs: an entry
    // as `inlet` gives one, or null for none. It reaches the liquid after the step (see `relay`).
    inlet(entry) {
      const source = wired.source[at];
      if (source < 0) throw new Error(`part "${g.parts[at].id}" changed its inlet, and its kind is not a source`);
      g.inlets.push({ source, entry: entry ?? null, liquid: liquidOfPart(g.level.parts[at]) });
    },
    read(sensors, seen) {
      if (views.sensors !== sensors || views.boxes !== seen) {
        const each = (array, floats) => g.parts.map((p, i) => (wired.sensors[i] ? Array.from({ length: wired.sensors[i] }, (_, j) => array.subarray((p.slot + j) * 4, (p.slot + j) * 4 + floats)) : NONE));
        // A reading is five numbers, [count, vx, vy, yellow, green]: its own array, since its five are not side by side in the sensors.
        const reads = [];
        const readings = g.parts.map((p, i) =>
          wired.sensors[i]
            ? Array.from({ length: wired.sensors[i] }, (_, j) => {
                const reading = new Float32Array(5);
                reads.push([reading, p.slot + j]);
                return reading;
              })
            : NONE,
        );
        views = { sensors, boxes: seen, readings, reads, seen: each(seen, 4) };
      }
      const tint = sensors.length >= TINT + PROBES * 2;
      for (const [r, slot] of views.reads) {
        r[0] = sensors[slot * 4];
        r[1] = sensors[slot * 4 + 1];
        r[2] = sensors[slot * 4 + 2];
        r[3] = tint ? sensors[TINT + slot * 2] : 0;
        r[4] = tint ? sensors[TINT + slot * 2 + 1] : 0;
      }
    },
    aim(i) {
      at = i;
      ctx.readings = views.readings[i];
      ctx.seen = views.seen[i];
      return ctx;
    },
  };
  return ctx;
}

// The boxes the liquid is asked to count inside, in cells, as x0, y0, x1, y1: the player's
// three, then every part's, each in the slots it was handed.
export function probeRects(g, out) {
  const { kinds, sensors: wants } = WIRED.get(g);
  const p = g.player;
  const put = (i, [x0, y0, x1, y1]) => {
    out[i * 4] = x0;
    out[i * 4 + 1] = y0;
    out[i * 4 + 2] = x1;
    out[i * 4 + 3] = y1;
  };
  const px = Math.floor(p.x / CELL);
  const py = Math.floor(p.y / CELL);
  const pw = T.playerW / CELL;
  const ph = T.playerH / CELL;
  put(PROBE.PLAYER, [px, py, px + pw, py + ph]);
  put(PROBE.ABOVE, [px, py - ph, px + pw, py]);
  put(PROBE.BELOW, [px, py + ph, px + pw, py + ph * 2]);
  g.parts.forEach((part, i) => {
    if (!wants[i]) return;
    const boxes = kinds[i].probes(part);
    for (let j = 0; j < wants[i]; j++) put(part.slot + j, boxes[j]);
  });
  return out;
}
