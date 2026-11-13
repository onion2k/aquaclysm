// The game itself, without its picture: the player, the mask and what is stamped into it, the
// sensors, the events and the clock. Everything else is a part of the level, and the rule of
// each kind of part is in its own module in `src/parts/`; this file wires them together and
// knows none of them by name. It runs with no page and no GPU. The liquid reaches it only as
// sensor readings (how many particles are in a box, and how fast they move), so it can be
// stepped in Node with made-up readings, and the liquid can lag a frame or two behind without
// the rules noticing.
import { CELL, GW, GH, SOLID_PLAYER, ICE } from './level.js';
import * as KINDS from './parts/index.js';
import { T } from './tuning.js';

export { floatRaft, raftTop } from './parts/raft.js';

// What happened in the last step, for whatever wants to make a noise or a spark about it. The
// list is emptied at the start of every step, so it is read straight after `step` returns. A
// part's events are said where they are made, in its kind's `events`; these are the game's own,
// the player's and the win, which the game says for whichever part was reached. Each is its
// name and a line saying its shape: its fields in braces, if it has any, and what it means.
export const EVENTS = {
  jetOn: 'the jetpack lit',
  jetOff: 'the jetpack cut',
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
});

// Which sensor is which. Each reading is four floats: count, summed x velocity, summed y
// velocity, spare. The player's three come first in every level: the box they are in, the one
// above it and the one below. The rest are handed out in the order the level's parts ask for
// them, and each part is told its first as `slot`, which is the only way a part's sensor is found.
export const PROBE = { PLAYER: 0, ABOVE: 1, BELOW: 2 };
export const PROBES = 32;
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
  const parts = defs.map((def) => {
    const kind = kinds[def.kind];
    if (!kind) throw new Error(`${name}: part "${def.id}" is of kind "${def.kind}", and there is no such kind`);
    if (def.id === undefined || def.id === null) throw new Error(`${name}: a part of kind "${def.kind}" has no id`);
    if (byId[def.id]) throw new Error(`${name}: two parts are called "${def.id}"`);
    const part = kind.create ? kind.create(def, level) : { ...def };
    part.kind = def.kind;
    part.id = def.id;
    part.from = def.from ?? null;
    part.index = among[def.kind] = (among[def.kind] ?? -1) + 1;
    part.out ??= 0;
    byId[def.id] = part;
    return part;
  });
  for (const p of parts) if (p.from !== null && !byId[p.from]) throw new Error(`${name}: part "${p.id}" is wired from "${p.from}", which is not in the level`);
  const wired = { kinds: parts.map((p) => kinds[p.kind]), sensors: parts.map(() => 0), boxes: [], ctx: null };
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
  // Each source's place in the table of inlets, which is the order the particles were told their
  // source in: every part that is a source, in the level's order, as `sources(level)` counts them.
  let sourceAt = 0;
  wired.source = parts.map((p, i) => (wired.kinds[i].source ? sourceAt++ : -1));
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
    // The controls beyond left, right and jet that something in the game wants shown, by name:
    // the page shows a control's button only while it is wanted here.
    wants: { freeze: false },
    // Where a part asked this step to be shown the liquid, in level pixels { x, y }, or null; and
    // the inlets parts changed this step, each { source, entry }. Both are emptied at the start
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
    player: { x: level.start.x, y: level.start.y, vx: 0, vy: 0, onGround: true, fuel: 1, thrusting: false, facing: 1, wet: 0, walk: 0, swimming: false, dry: false },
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
  if (redo) for (const box of redo) refield(g, wired, ...box);

  // Old boxes are put back to what is under them first, then every solid is stamped again, so two that touch cannot erase each other.
  const under = wired.under;
  let changed = !!redo;
  for (const d of wired.boxes) {
    if (d.x === d.ox && d.y === d.oy && d.w === d.ow && d.h === d.oh && d.flags === d.of) continue;
    changed = true;
    for (let y = d.oy; y < d.oy + d.oh; y++) for (let x = d.ox; x < d.ox + d.ow; x++) g.mask[y * GW + x] = under[y * GW + x];
  }
  if (!changed) return;
  for (const d of wired.boxes) {
    for (let y = d.y; y < d.y + d.h; y++) for (let x = d.x; x < d.x + d.w; x++) g.mask[y * GW + x] |= d.flags;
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
  const x1 = Math.min(GW, x0 + w);
  const y1 = Math.min(GH, y0 + h);
  x0 = Math.max(0, x0);
  y0 = Math.max(0, y0);
  if (x0 >= x1 || y0 >= y1) return;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) under[y * GW + x] = base[y * GW + x];
  for (const f of wired.fields) {
    const cells = f.field(g.parts[f.i]).cells;
    const fx0 = Math.max(x0, f.x);
    const fy0 = Math.max(y0, f.y);
    const fx1 = Math.min(x1, f.x + f.w);
    const fy1 = Math.min(y1, f.y + f.h);
    for (let y = fy0; y < fy1; y++) for (let x = fx0; x < fx1; x++) under[y * GW + x] |= cells[(y - f.y) * f.w + (x - f.x)];
  }
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) g.mask[y * GW + x] = under[y * GW + x];
}

export function hits(g, x, y) {
  const x0 = Math.floor(x / CELL);
  const x1 = Math.floor((x + T.playerW - 0.001) / CELL);
  const y0 = Math.floor(y / CELL);
  const y1 = Math.floor((y + T.playerH - 0.001) / CELL);
  if (x0 < 0 || y0 < 0 || x1 >= GW || y1 >= GH) return true;
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) if (g.mask[cy * GW + cx] & SOLID_PLAYER) return true;
  return false;
}

const overlaps = (p, r) => p.x < r.x + r.w && p.x + T.playerW > r.x && p.y < r.y + r.h && p.y + T.playerH > r.y;

// A solid that moved may now be inside the player: a lift coming up underfoot, a bucket coming down.
// The player is put in the nearest free spot, up first, so a rising floor carries them.
function unstick(g) {
  const p = g.player;
  if (!hits(g, p.x, p.y)) return;
  for (let d = CELL; d <= 12; d += CELL) if (!hits(g, p.x, p.y - d)) return void (p.y -= d);
  for (let d = CELL; d <= 48; d += CELL) {
    if (!hits(g, p.x - d, p.y)) return void (p.x -= d);
    if (!hits(g, p.x + d, p.y)) return void (p.x += d);
  }
  for (let d = CELL; d <= 12; d += CELL) if (!hits(g, p.x, p.y + d)) return void (p.y += d);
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
    const f = (p.onGround ? T.frictionGround : T.frictionAir) * dt;
    p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f;
  }

  p.vy += T.gravity * dt;
  const wasThrusting = p.thrusting;
  p.thrusting = !!input.jet && p.fuel > 0;
  if (p.thrusting) {
    g.moved = true;
    p.vy -= T.thrust * pack.thrust * dt;
    p.fuel = Math.max(0, p.fuel - dt / (T.fuelSeconds * pack.fuelSeconds));
  }
  if (p.thrusting !== wasThrusting) g.events.push({ type: p.thrusting ? 'jetOn' : 'jetOff' });
  // The tank running dry is said once, and not again until some fuel has come back.
  if (input.jet && p.fuel <= 0 && !p.dry) g.events.push({ type: 'fuelOut' });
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
  if (p.onGround) p.fuel = Math.min(1, p.fuel + dt / (T.refillGround * pack.refillGround));
  else if (p.wet > 0.4 && !p.thrusting) p.fuel = Math.min(1, p.fuel + dt / (T.refillWater * pack.refillWater));

  p.walk = p.onGround && Math.abs(p.vx) > 10 ? p.walk + dt * 10 : 0;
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
  if (returns) for (const { source, entry } of g.inlets) liquid.source(source, entry);
  g.looking = null;
  g.inlets.length = 0;
}

// What a part is handed when it is stepped: one object for the game, aimed at one part after
// another, with that part's readings and the boxes they were read in. The readings are views
// onto the sensors, made again only when the game is handed another array to read.
function context(g, wired) {
  let at = -1;
  let views = { sensors: null, boxes: null, readings: [], seen: [] };
  const ctx = {
    dt: 0,
    time: 0,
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
    // The controls held this step, { left, right, jet, freeze }, to be read and not written.
    input: NO_INPUT,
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
      let n = 0;
      for (let y = Math.max(0, y0); y < Math.min(GH, y1); y++) for (let x = Math.max(0, x0); x < Math.min(GW, x1); x++) if (g.mask[y * GW + x] & ICE) n++;
      return n;
    },
    // What the player holds, for a part that gives or reads it: the gifts, a Set of names, and the
    // jetpack's numbers as multiples of T's. Both are the game's own, and a part may change them.
    get kit() {
      return g.kit;
    },
    get pack() {
      return g.pack;
    },
    // Says whether a control beyond the three is wanted, so the page shows its button.
    want(control, on = true) {
      g.wants[control] = !!on;
    },
    // Changes this part's inlet, the place its water comes back to, while the game runs: an entry
    // as `inlet` gives one, or null for none. It reaches the liquid after the step (see `relay`).
    inlet(entry) {
      const source = wired.source[at];
      if (source < 0) throw new Error(`part "${g.parts[at].id}" changed its inlet, and its kind is not a source`);
      g.inlets.push({ source, entry: entry ?? null });
    },
    read(sensors, seen) {
      if (views.sensors === sensors && views.boxes === seen) return;
      const each = (array, floats) => g.parts.map((p, i) => (wired.sensors[i] ? Array.from({ length: wired.sensors[i] }, (_, j) => array.subarray((p.slot + j) * 4, (p.slot + j) * 4 + floats)) : NONE));
      views = { sensors, boxes: seen, readings: each(sensors, 3), seen: each(seen, 4) };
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
