// The game itself, without its picture: the player, the mask and what is stamped into it, the
// sensors, the events and the clock. Everything else is a part of the level, and the rule of
// each kind of part is in its own module in `src/parts/`; this file wires them together and
// knows none of them by name. It runs with no page and no GPU. The liquid reaches it only as
// sensor readings (how many particles are in a box, and how fast they move), so it can be
// stepped in Node with made-up readings, and the liquid can lag a frame or two behind without
// the rules noticing.
import { CELL, GW, GH, SOLID_PLAYER, partsOf } from './level.js';
import * as KINDS from './parts/index.js';
import { T } from './tuning.js';

export { floatRaft, raftTop } from './parts/raft.js';

// What happened in the last step, for whatever wants to make a noise or a spark about it. The
// list is emptied at the start of every step, so it is read straight after `step` returns.
//   valve {index, x, y}   a valve was opened       bucketFull            the bucket began to sink
//   gateOpen, doorOpen    it finished opening      liftTop               the lift arrived at the top
//   jetOn, jetOff         the jetpack lit or cut   fuelOut               the tank ran dry mid-burn
//   land {speed}          feet touched down        splash {speed, x, y}  the player went under
//   surface {x, y}        the player came out      win                   the exit was reached
//   gem {x, y, got}       a gem was picked up      bloom {x, y, index}   a sprout was watered into flower
//
// Which sensor is which. Each reading is four floats: count, summed x velocity, summed y
// velocity, spare. The player's three come first in every level: the box they are in, the one
// above it and the one below. The rest are handed out in the order the level's parts ask for
// them, and each part is told its first as `slot`. These are where level one's land, for the
// modules that still find a mechanism's sensor by its name: SPROUT is the first of a run of
// them, one for each sprout in the level's order, and RAFT the first of a run, one for each raft.
export const PROBE = { PLAYER: 0, ABOVE: 1, BELOW: 2, BUCKET: 3, WELL: 4, WHEEL: 5, PIT: 6, SPROUT: 7, RAFT: 11 };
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
  const defs = partsOf(level);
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
  });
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

  const all = (kind) => parts.filter((p) => p.kind === kind);
  const first = (kind, flavour) => parts.find((p) => p.kind === kind && (!flavour || p.flavour === flavour));
  const g = {
    level,
    // Every part, in the level's order, and each by its id.
    parts,
    byId,
    // What there is to collect and to grow, as so many of so many. `at` is the game's clock when
    // the count last rose, or null: the readouts light up by it.
    tally,
    mask: new Uint8Array(level.base),
    maskDirty: true,
    time: 0,
    won: false,
    wonAt: 0,
    moved: false,
    events: [],
    player: { x: level.start.x, y: level.start.y, vx: 0, vy: 0, onGround: true, fuel: 1, thrusting: false, facing: 1, wet: 0, walk: 0, swimming: false, dry: false },
    // The names from when every mechanism was one of a kind, each the first part of its kind
    // (or all of them, for a list), kept so the picture, the sound, the sparks and the lights
    // run as they did. They are the parts themselves, not copies.
    valves: all('valve'),
    bucket: first('bucket'),
    gate: first('bars', 'gate'),
    lift: first('lift'),
    wheel: first('wheel'),
    door: first('bars', 'door'),
    gems: Object.assign(tally.gems ?? { got: 0, total: 0, at: null }, { list: all('gem') }),
    blooms: Object.assign(tally.blooms ?? { got: 0, total: 0, at: null }, { list: all('sprout') }),
    rafts: all('raft'),
    // Everything solid that moves: each part's boxes of cells, stamped into the mask over the
    // static level, in the list's order, one list for each part and empty if it has none.
    solids: parts.map(() => []),
  };
  wired.ctx = context(g, wired);
  WIRED.set(g, wired);
  placeSolids(g);
  return g;
}

// Asks every part where its solids are now, and restamps the mask where one has moved or
// changed what it stops.
function placeSolids(g) {
  const L = g.level;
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

  // Old boxes are put back to the static level first, then every solid is stamped again, so two that touch cannot erase each other.
  let changed = false;
  for (const d of wired.boxes) {
    if (d.x === d.ox && d.y === d.oy && d.w === d.ow && d.h === d.oh && d.flags === d.of) continue;
    changed = true;
    for (let y = d.oy; y < d.oy + d.oh; y++) for (let x = d.ox; x < d.ox + d.ow; x++) g.mask[y * GW + x] = L.base[y * GW + x];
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
    p.vy -= T.thrust * dt;
    p.fuel = Math.max(0, p.fuel - dt / T.fuelSeconds);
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
  p.vy = clamp(p.vy, -T.maxRise, T.maxFall);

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
  if (p.onGround) p.fuel = Math.min(1, p.fuel + dt / T.refillGround);
  else if (p.wet > 0.4 && !p.thrusting) p.fuel = Math.min(1, p.fuel + dt / T.refillWater);

  p.walk = p.onGround && Math.abs(p.vx) > 10 ? p.walk + dt * 10 : 0;
}

// One step. The machines first, each part in the level's order, so a driver is read by what it
// drives in the same step; then the solids they moved are stamped; then the player moves
// against that mask; then what the player has touched or the water has reached, unless the run
// is already over. `seen` is the boxes the readings in `sensors` were taken in, which is not
// where those boxes are now.
export function step(g, input, sensors, seen, dt) {
  g.time += dt;
  g.events.length = 0;
  const wired = WIRED.get(g);
  const { ctx } = wired;
  ctx.dt = dt;
  ctx.time = g.time;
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
    win() {
      g.won = true;
      g.wonAt = g.time;
      g.events.push({ type: 'win' });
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
