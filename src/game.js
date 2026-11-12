// The game itself, without its picture: the player, the valves and the four mechanisms.
// It runs with no page and no GPU. The liquid reaches it only as sensor readings (how many
// particles are in a box, and how fast they move), so it can be stepped in Node with made-up
// readings, and the liquid can lag a frame or two behind without the rules noticing.
import { TILE, CELL, CPT, GW, GH, SOLID_WATER, SOLID_PLAYER } from './level.js';
import { T } from './tuning.js';

// What happened in the last step, for whatever wants to make a noise or a spark about it. The
// list is emptied at the start of every step, so it is read straight after `step` returns.
//   valve {index, x, y}   a valve was opened       bucketFull            the bucket began to sink
//   gateOpen, doorOpen    it finished opening      liftTop               the lift arrived at the top
//   jetOn, jetOff         the jetpack lit or cut   fuelOut               the tank ran dry mid-burn
//   land {speed}          feet touched down        splash {speed, x, y}  the player went under
//   surface {x, y}        the player came out      win                   the exit was reached
//   gem {x, y, got}       a gem was picked up      bloom {x, y, index}   a sprout was watered into flower
//
// Which sensor is which. Each reading is four floats: count, summed x velocity, summed y velocity, spare.
// SPROUT is the first of a run of them, one for each sprout in the level's order, and RAFT is
// the first of a run of them, one for each raft: there is room for four sprouts and five rafts.
export const PROBE = { PLAYER: 0, BUCKET: 1, WELL: 2, WHEEL: 3, PIT: 4, ABOVE: 5, BELOW: 6, SPROUT: 7, RAFT: 11 };
export const PROBES = 32;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const BOTH = SOLID_WATER | SOLID_PLAYER;

export function createGame(level) {
  const dyn = (flags) => ({ x: 0, y: 0, w: 0, h: 0, ox: 0, oy: 0, ow: 0, oh: 0, flags });
  const g = {
    level,
    mask: new Uint8Array(level.base),
    maskDirty: true,
    time: 0,
    won: false,
    wonAt: 0,
    moved: false,
    events: [],
    // What there is to collect and to grow, each from the level's list. A gem is { x, y, taken }
    // and a sprout is { x, y, water, open }, with x and y the middle of the thing in level pixels.
    // `at` is the game's clock when the count last rose, or null: the readouts light up by it.
    gems: { got: 0, total: level.gems.length, at: null, list: level.gems.map((s) => ({ ...s, taken: false })) },
    blooms: { got: 0, total: level.sprouts.length, at: null, list: level.sprouts.map((s) => ({ ...s, water: 0, open: false })) },
    // Rafts, each { x, y, w, h } in level pixels, with y moving as the raft floats. They are
    // drawn from this list, so the shape is kept whatever moves them. `y` is where the raft is
    // solid, which is on a cell; `rise` is how far it has floated up from rest, in pixels;
    // `fill` is how full its vessel was last read to be, from 0 to 1, smoothed; and `moving`
    // says it has set off after a reading and has not yet got there.
    rafts: level.rafts.map((r) => ({ x: r.x, y: raftTop(r, 0), w: r.w, h: r.h, rise: 0, fill: 0, moving: false })),
    player: { x: level.start.x, y: level.start.y, vx: 0, vy: 0, onGround: true, fuel: 1, thrusting: false, facing: 1, wet: 0, walk: 0, swimming: false, dry: false },
    valves: level.valves.map((v) => ({ ...v, open: false, spin: 0 })),
    bucket: { dy: 0, held: 0, full: false, fill: 0 },
    gate: { open: 0 },
    lift: { rise: 0, charge: 0 },
    wheel: { angle: 0, omega: 0, progress: 0 },
    door: { open: 0 },
    // Everything solid that moves. Each is a box of cells stamped into the mask over the static level.
    solids: {
      plugs: level.plugs.map(() => dyn(BOTH)),
      gate: dyn(BOTH),
      bucket: [dyn(BOTH), dyn(BOTH), dyn(BOTH)],
      // The lift carries the player and lets water through, so the shaft never has to be sealed.
      lift: dyn(SOLID_PLAYER),
      door: dyn(BOTH),
      // A raft is the same: the player stands on it and the water it floats on goes through it.
      rafts: level.rafts.map(() => dyn(SOLID_PLAYER)),
    },
  };
  placeSolids(g);
  return g;
}

function set(d, x, y, w, h) {
  d.x = x;
  d.y = y;
  d.w = w;
  d.h = h;
}

function allSolids(g) {
  const s = g.solids;
  return [...s.plugs, s.gate, ...s.bucket, s.lift, s.door, ...s.rafts];
}

// Works out where every moving solid is from the state, and restamps the mask where one has moved.
function placeSolids(g) {
  const L = g.level;
  const s = g.solids;
  L.plugs.forEach((p, i) => set(s.plugs[i], p.x * CPT, p.y * CPT, g.valves[i].open ? 0 : p.w * CPT, CPT));
  set(s.gate, L.gate.x * CPT, L.gate.y * CPT, L.gate.w * CPT, Math.round(L.gate.h * CPT * (1 - g.gate.open)));
  set(s.door, L.door.x * CPT, L.door.y * CPT, L.door.w * CPT, Math.round(L.door.h * CPT * (1 - g.door.open)));
  const b = L.bucket;
  const by = b.y * CPT + Math.round(g.bucket.dy / CELL);
  set(s.bucket[0], b.x * CPT, by, CPT, b.h * CPT);
  set(s.bucket[1], (b.x + b.w - 1) * CPT, by, CPT, b.h * CPT);
  set(s.bucket[2], b.x * CPT, by + (b.h - 1) * CPT, b.w * CPT, CPT);
  set(s.lift, L.lift.x * CPT, L.lift.y * CPT - Math.round(g.lift.rise / CELL), L.lift.w * CPT, CPT);
  g.rafts.forEach((r, i) => set(s.rafts[i], Math.round(r.x / CELL), Math.round(r.y / CELL), Math.round(r.w / CELL), Math.round(r.h / CELL)));

  const all = allSolids(g);
  const changed = all.filter((d) => d.x !== d.ox || d.y !== d.oy || d.w !== d.ow || d.h !== d.oh);
  if (!changed.length) return;
  // Old boxes are put back to the static level first, then every solid is stamped again, so two that touch cannot erase each other.
  for (const d of changed) {
    for (let y = d.oy; y < d.oy + d.oh; y++) for (let x = d.ox; x < d.ox + d.ow; x++) g.mask[y * GW + x] = L.base[y * GW + x];
  }
  for (const d of all) {
    for (let y = d.y; y < d.y + d.h; y++) for (let x = d.x; x < d.x + d.w; x++) g.mask[y * GW + x] |= d.flags;
    d.ox = d.x;
    d.oy = d.y;
    d.ow = d.w;
    d.oh = d.h;
  }
  g.maskDirty = true;
}

// Where a raft's deck is when it has risen this far: on a cell, because that is where it is solid.
export const raftTop = (rest, rise) => Math.round((rest.y - rise) / CELL) * CELL;

// A raft floats as high as its vessel is full. It is handed only what it needs, so that a level
// can have any number of them: the raft, the level's entry for it (`rest`), the particles last
// counted in its vessel, the player, and `fits(x, y)`, which says whether the player's box is
// clear of everything solid there. It moves the raft and nothing else; the mask is restamped
// from `r.y` afterwards, and a raft that lands on the player is left to `unstick`.
//
// The reading is late and it flickers, so it is smoothed, and the raft goes after it at its own
// slow pace and only once it is off by more than a little: a raft that chased every reading
// would shake whoever stands on it. Being late does not matter here: the vessel does not move,
// so a late reading is still of the right box, and a fifth of a second is nothing to a raft
// that takes three seconds or more to rise.
export function floatRaft(r, rest, count, player, fits, dt) {
  const read = clamp((count - T.raftEmpty) / (T.raftFull - T.raftEmpty), 0, 1);
  r.fill += (read - r.fill) * Math.min(1, dt / T.raftSmooth);
  // Empty and full are steady readings, so the last hair of the way to either is taken at once
  // and the raft comes to rest on its floor or at the top of its travel, not a hair short.
  const ended = read === 0 || read === 1;
  if (ended && Math.abs(read - r.fill) < 0.004) r.fill = read;
  const target = r.fill * rest.travel;
  const off = target - r.rise;
  // Once it has set off it goes all the way to where the reading then says.
  if (!r.moving && Math.abs(off) <= (ended ? 0 : T.raftSlack)) return;
  r.moving = true;
  const next = off > 0 ? Math.min(target, r.rise + T.raftUp * dt) : Math.max(target, r.rise - T.raftDown * dt);
  const top = raftTop(rest, next);
  if (top !== r.y && overlaps(player, { x: r.x, y: top, w: r.w, h: r.h })) {
    // It does not come down onto a player who is under it, and it does not lift one who has no
    // room over their head: it waits where it is, still meaning to go, until they have moved.
    if (off < 0 || !fits(player.x, top - T.playerH)) return;
  }
  r.rise = next;
  r.y = top;
  r.moving = next !== target;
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

function stepMechanisms(g, sensors, dt) {
  const L = g.level;
  const p = g.player;

  for (const v of g.valves) {
    if (!v.open && overlaps(p, v)) {
      v.open = true;
      g.events.push({ type: 'valve', index: g.valves.indexOf(v), x: v.x + v.w / 2, y: v.y + v.h / 2 });
    }
    if (v.open) v.spin = Math.min(1, v.spin + dt * 2);
  }

  // The bucket has to hold its fill for a moment, so a splash passing through does not count as full.
  const b = g.bucket;
  b.fill = clamp(sensors[PROBE.BUCKET * 4] / T.bucketNeed, 0, 1);
  if (!b.full) {
    b.held = b.fill >= 1 ? b.held + dt : 0;
    if (b.held > 0.4) {
      b.full = true;
      g.events.push({ type: 'bucketFull' });
    }
  } else {
    b.dy = Math.min(L.bucket.drop, b.dy + T.bucketSpeed * dt);
  }
  const gateWas = g.gate.open;
  g.gate.open = b.dy / L.bucket.drop;
  if (g.gate.open >= 1 && gateWas < 1) g.events.push({ type: 'gateOpen' });

  // The lift goes as high as the well is full, and only with the player aboard: unridden it waits at the bottom.
  const lift = g.lift;
  lift.charge = clamp((sensors[PROBE.WELL * 4] - T.wellEmpty) / (T.wellFull - T.wellEmpty), 0, 1);
  const top = L.lift.y * TILE - lift.rise;
  const cx = p.x + T.playerW / 2;
  const riding = cx > L.lift.x * TILE && cx < (L.lift.x + L.lift.w) * TILE && p.y + T.playerH <= top + 3;
  const target = riding ? lift.charge * L.lift.travel : 0;
  if (lift.rise < target) {
    lift.rise = Math.min(target, lift.rise + T.liftUp * dt);
    if (lift.rise >= L.lift.travel) g.events.push({ type: 'liftTop' });
  } else if (lift.rise > target) {
    const next = Math.max(target, lift.rise - T.liftDown * dt);
    // It does not come down onto a player standing under it.
    const slab = { x: L.lift.x * TILE, y: L.lift.y * TILE - next, w: L.lift.w * TILE, h: TILE + CELL };
    if (!overlaps(p, slab)) lift.rise = next;
  }

  // Each particle that falls the height of the wheel's box adds that height to the sum of
  // speed over time, so the sum divided by the height is how many particles have gone through.
  const w = g.wheel;
  const flow = Math.max(0, sensors[PROBE.WHEEL * 4 + 2]);
  w.omega += (clamp(flow * 0.0002, 0, 9) - w.omega) * Math.min(1, 3 * dt);
  w.angle += w.omega * dt;
  const doorWas = g.door.open;
  w.progress = Math.min(1, w.progress + (flow * dt) / (L.wheel.zone.h * TILE * T.wheelNeed));
  g.door.open = w.progress;
  if (g.door.open >= 1 && doorWas < 1) g.events.push({ type: 'doorOpen' });

  const fits = (x, y) => !hits(g, x, y);
  g.rafts.forEach((r, i) => floatRaft(r, L.rafts[i], sensors[(PROBE.RAFT + i) * 4], p, fits, dt));

  placeSolids(g);
}

// Gems and sprouts. Neither moves, so a sprout's late reading is still a reading of the right
// place, and a gem is a matter of where the player is now and asks the liquid nothing.
function stepThings(g, sensors, dt) {
  // The run is over at the exit: what is counted after it would not be what was saved as the best.
  if (g.won) return;
  const r = T.gemReach;
  for (const gem of g.gems.list) {
    if (gem.taken || !overlaps(g.player, { x: gem.x - r, y: gem.y - r, w: r * 2, h: r * 2 })) continue;
    gem.taken = true;
    g.gems.got++;
    g.gems.at = g.time;
    g.events.push({ type: 'gem', x: gem.x, y: gem.y, got: g.gems.got });
  }
  g.blooms.list.forEach((s, index) => {
    if (s.open) return;
    // What it has drunk is kept, so water thrown at it a splash at a time adds up.
    const n = sensors[(PROBE.SPROUT + index) * 4];
    if (n >= T.sproutSip) s.water = Math.min(1, s.water + (Math.min(n, T.sproutGulp) * dt) / T.sproutThirst);
    if (s.water < 1) return;
    s.open = true;
    g.blooms.got++;
    g.blooms.at = g.time;
    g.events.push({ type: 'bloom', x: s.x, y: s.y, index });
  });
}

// `seen` is the boxes the readings in `sensors` were taken in, which is not where those boxes are now.
export function step(g, input, sensors, seen, dt) {
  g.time += dt;
  g.events.length = 0;
  stepMechanisms(g, sensors, dt);
  stepPlayer(g, input, sensors, seen, dt);
  stepThings(g, sensors, dt);
  if (!g.won && overlaps(g.player, g.level.exit)) {
    g.won = true;
    g.wonAt = g.time;
    g.events.push({ type: 'win' });
  }
}

// The boxes the liquid is asked to count inside, in cells, as x0, y0, x1, y1.
export function probeRects(g, out) {
  const L = g.level;
  const p = g.player;
  const put = (i, x0, y0, x1, y1) => {
    out[i * 4] = x0;
    out[i * 4 + 1] = y0;
    out[i * 4 + 2] = x1;
    out[i * 4 + 3] = y1;
  };
  const px = Math.floor(p.x / CELL);
  const py = Math.floor(p.y / CELL);
  const pw = T.playerW / CELL;
  const ph = T.playerH / CELL;
  put(PROBE.PLAYER, px, py, px + pw, py + ph);
  put(PROBE.ABOVE, px, py - ph, px + pw, py);
  put(PROBE.BELOW, px, py + ph, px + pw, py + ph * 2);
  const b = L.bucket;
  const by = b.y * CPT + Math.round(g.bucket.dy / CELL);
  put(PROBE.BUCKET, (b.x + 1) * CPT, by + CPT, (b.x + b.w - 1) * CPT, by + (b.h - 1) * CPT);
  const tiles = (i, r) => put(i, r.x * CPT, r.y * CPT, (r.x + r.w) * CPT, (r.y + r.h) * CPT);
  tiles(PROBE.WELL, L.well);
  tiles(PROBE.WHEEL, L.wheel.zone);
  tiles(PROBE.PIT, L.pit);
  L.rafts.forEach((r, i) => tiles(PROBE.RAFT + i, r.vessel));
  // A sprout's box stands on the ground it grows from, so it counts what lies or runs there.
  L.sprouts.forEach((s, i) => {
    const x0 = Math.floor((s.x - T.sproutBoxW / 2) / CELL);
    const y1 = Math.floor((s.y + T.sproutH / 2) / CELL);
    put(PROBE.SPROUT + i, x0, y1 - T.sproutBoxH / CELL, x0 + T.sproutBoxW / CELL, y1);
  });
  return out;
}
