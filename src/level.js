// The one level: its tiles, the things in it, and where the liquid starts. Content only:
// nothing here moves. The collision mask is built at the liquid's 2px cell size, and both
// the player and the particles collide against that same mask, so they never disagree.
import { T } from './tuning.js';

export const TILE = 8;
export const CELL = 2;
export const CPT = TILE / CELL;
export const W = 180;
export const H = 64;
export const PX_W = W * TILE;
export const PX_H = H * TILE;
export const GW = W * CPT;
export const GH = H * CPT;

// Mask bits. A grate stops the player and lets water through; a drain swallows water.
export const SOLID_WATER = 1;
export const SOLID_PLAYER = 2;
export const DRAIN = 4;

export const EMPTY = 0;
export const ROCK = 1;
export const METAL = 2;
export const GLASS = 3;
export const GRATE = 4;
export const DRAINPIT = 5;
// A lip is a wall one cell thick, on the left edge of its tile: thin enough for a splash to clear.
export const LIP = 6;
// A flap is a door hung from a hinge: the player pushes through it and it falls shut behind
// them, so it holds water and does not hold the player. It is a grate turned inside out.
export const FLAP = 7;

const MASK_OF = [0, SOLID_WATER | SOLID_PLAYER, SOLID_WATER | SOLID_PLAYER, SOLID_WATER | SOLID_PLAYER, SOLID_PLAYER, DRAIN, SOLID_WATER | SOLID_PLAYER, SOLID_WATER];

export function buildLevel() {
  const tiles = new Uint8Array(W * H);
  const fill = (x0, y0, x1, y1, t) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) tiles[y * W + x] = t;
  };
  const tanks = [];
  const plugs = [];
  const pools = [];
  // A tank is two walls and a floor with a gap in it. The gap is held shut by a plug until its valve is opened.
  const tank = (x0, y0, x1, y1, o0, o1) => {
    fill(x0, y0, x0, y1, METAL);
    fill(x1, y0, x1, y1, METAL);
    fill(x0, y1, x1, y1, METAL);
    fill(o0, y1, o1, y1, EMPTY);
    tanks.push({ x: x0 + 1, y: y0 + 1, w: x1 - x0 - 1, h: y1 - y0 - 1 });
    plugs.push({ x: o0, y: y1, w: o1 - o0 + 1 });
  };
  // A trough is a small open tank bolted to the side of a big one, brim-full from the start. Its
  // water goes nowhere by itself: it is there for the jetpack's wash to throw over the side.
  // The side it goes over is a lip and not a wall, because a splash rises nearly straight and
  // falls back onto a wall a tile thick. A pool is in tiles too, and may start part-way into one.
  const trough = (x0, y0, x1, y1) => {
    fill(x0, y0, x0, y1, LIP);
    fill(x0, y1 + 1, x1, y1 + 1, METAL);
    pools.push({ x: x0 + 1 / CPT, y: y0, w: x1 - x0 + 1 - 1 / CPT, h: y1 - y0 + 1 });
  };
  const drain = (x0, x1, y) => {
    fill(x0, y, x1, y, GRATE);
    fill(x0, y + 1, x1, y + 1, DRAINPIT);
  };

  // The shell.
  fill(0, 0, W - 1, 1, ROCK);
  fill(0, 56, W - 1, H - 1, ROCK);
  fill(0, 0, 1, H - 1, ROCK);
  fill(W - 2, 0, W - 1, H - 1, ROCK);

  // Area 1: a tank over a hanging bucket. The bucket's weight hauls the gate open.
  fill(12, 50, 17, 50, ROCK);
  fill(20, 44, 25, 44, ROCK);
  tank(29, 25, 42, 36, 37, 38);
  // Three ledges up the bare left side, to the corner under the roof and on to the rim of the tank.
  fill(10, 38, 14, 38, ROCK);
  fill(2, 32, 6, 32, ROCK);
  fill(11, 26, 16, 26, ROCK);
  fill(48, 2, 49, 47, ROCK);
  drain(44, 46, 56);

  // Area 2: a tank over a glass well. The well's level drives the lift in the shaft beside it.
  fill(51, 50, 54, 50, ROCK);
  fill(56, 44, 59, 44, ROCK);
  tank(60, 23, 75, 34, 67, 69);
  // A trough on the tank's side, high enough to clear the flight to the valve, and under its
  // lip a ledge for a sprout: far enough from the well that only the trough's water lands there.
  trough(56, 31, 59, 32);
  fill(52, 40, 55, 40, ROCK);
  fill(65, 40, 65, 55, GLASS);
  fill(71, 40, 71, 55, GLASS);
  // A grate over the well's mouth: water falls through it, and the player cannot drop into a dry well they could never climb out of.
  fill(66, 40, 70, 40, GRATE);
  // A step on the far side of the well, so that a player who crosses over the grate before the
  // well is full can climb back over it: the glass is taller than a tank of fuel lifts.
  fill(72, 47, 74, 47, ROCK);
  drain(73, 75, 56);
  fill(77, 2, 77, 47, ROCK);
  fill(78, 56, 83, 56, EMPTY);

  // Area 3: the upper level. A tank pours over a waterwheel, through a grate and along a culvert to the pit.
  fill(84, 32, 113, 55, ROCK);
  tank(85, 5, 106, 18, 101, 103);
  fill(91, 27, 95, 27, ROCK);
  // Rungs up the chimney over the lift, to the rim of the tank. The lowest is out of the
  // jetpack's reach from the foot of the shaft, so the climb starts where the lift ends.
  fill(78, 24, 79, 24, ROCK);
  fill(83, 16, 84, 16, ROCK);
  fill(78, 9, 79, 9, ROCK);
  fill(97, 32, 107, 32, GRATE);
  fill(97, 33, 113, 35, EMPTY);
  fill(112, 2, 113, 23, ROCK);

  // Area 4: the pit. The far rim is out of the jetpack's reach until the pit is flooded.
  fill(114, 36, 117, 55, ROCK);
  fill(118, 42, 141, 55, ROCK);
  fill(142, 29, 177, 55, ROCK);
  // The far bank: two ledges up to a small tank that waters the last sprout, by the way out.
  fill(147, 22, 151, 22, ROCK);
  fill(153, 16, 157, 16, ROCK);
  tank(160, 6, 165, 11, 162, 163);

  // The secret: a glass shaft hung over the pit, off the far bank's first ledge and away from
  // the way out. A slab to land on, a flap to walk in by, a raft on the shaft's floor and a
  // valve over it. The long tank under the roof empties into the shaft, and the raft rides the
  // water up to a shelf whose only other edge is a drop into the pit. The shelf is thirteen
  // tiles over the shaft's floor, which is more than a tank of fuel lifts, and the shaft is
  // shut to the roof on the side the bank's ledges are on, so the water is the only way up.
  // The tank holds a fifth more than the shaft, and the rest runs over the shelf and falls. Its
  // way out is one tile wide, beside the raft's middle, so the shaft takes about nine seconds to
  // fill: slow enough for the raft to keep its rider out of the water, and long enough to be a ride.
  tank(119, 1, 140, 6, 134, 134);
  fill(131, 23, 141, 23, METAL);
  fill(137, 7, 137, 19, GLASS);
  fill(137, 20, 137, 22, FLAP);
  fill(131, 11, 131, 22, GLASS);
  fill(125, 10, 131, 10, METAL);

  const base = new Uint8Array(GW * GH);
  for (let ty = 0; ty < H; ty++) {
    for (let tx = 0; tx < W; tx++) {
      const m = MASK_OF[tiles[ty * W + tx]];
      if (!m) continue;
      const cells = tiles[ty * W + tx] === LIP ? 1 : CPT;
      for (let cy = 0; cy < CPT; cy++) base.fill(m, (ty * CPT + cy) * GW + tx * CPT, (ty * CPT + cy) * GW + tx * CPT + cells);
    }
  }

  return {
    tiles,
    base,
    tanks,
    plugs,
    pools,
    start: { x: 6 * TILE, y: 56 * TILE - T.playerH },
    // Valve handles, in pixels. Each opens the plug of the same index.
    valves: [
      { x: 34 * TILE, y: 37 * TILE, w: 16, h: 16 },
      { x: 63 * TILE, y: 35 * TILE, w: 16, h: 16 },
      { x: 95 * TILE, y: 19 * TILE, w: 16, h: 16 },
      { x: 160 * TILE, y: 12 * TILE, w: 16, h: 16 },
      // In the secret shaft, a short burn above the raft, so whoever opens it comes down aboard.
      { x: 132 * TILE + 4, y: 15 * TILE, w: 16, h: 16 },
    ],
    // The rest are in tiles. The bucket is its outer box; its inside is one tile in on three sides.
    bucket: { x: 33, y: 44, w: 10, h: 8, drop: 3 * TILE },
    gate: { x: 48, y: 48, w: 2, h: 8 },
    well: { x: 66, y: 40, w: 5, h: 16 },
    lift: { x: 78, y: 56, w: 6, travel: 24 * TILE },
    wheel: { cx: 104 * TILE, cy: 25 * TILE, r: 22, zone: { x: 100, y: 21, w: 5, h: 9 } },
    door: { x: 112, y: 24, w: 2, h: 8 },
    pit: { x: 118, y: 36, w: 24, h: 6 },
    exit: { x: 166 * TILE, y: 24 * TILE, w: 24, h: 40 },
    // Gems to pick up and sprouts to water, each { x, y } at the middle of the thing, in pixels.
    // Rafts that float on the liquid, each { x, y, w, h }: its top-left corner at rest and its size, in pixels.
    // `travel` is how far it rises when its vessel is full, in pixels, and `vessel` is the box of
    // tiles its water is counted in: all of the shaft, so that water still falling counts as risen.
    // It lies against the wall the shelf is on and leaves two tiles clear on the flap's side, which
    // is room for the player to come up past it from underneath. Full, its deck is a step above the shelf.
    rafts: [{ x: 132 * TILE, y: 23 * TILE - 4, w: 24, h: 4, travel: 13 * TILE - 2, vessel: { x: 132, y: 7, w: 5, h: 16 } }],
    gems: [
      // In plain sight on the way to the first valve, then inside the bucket, where the water will be.
      { x: 120, y: 376 },
      { x: 184, y: 326 },
      { x: 304, y: 396 },
      // Up the left side: the corner under the roof, and one in the air on the way to the tank's rim.
      { x: 36, y: 236 },
      { x: 184, y: 180 },
      // Just past the gate, to be seen through its bars, and up the lift shaft above what the jetpack reaches from its foot.
      { x: 412, y: 436 },
      { x: 644, y: 304 },
      // By the third valve, and over the third tank at the top of the chimney.
      { x: 744, y: 196 },
      { x: 768, y: 30 },
      // At the blind end of the culvert, which is walked into from the pit once the door is open.
      { x: 784, y: 278 },
      // High over the pit, past where a flight from the near rim is still rising, and on the far bank.
      { x: 1088, y: 210 },
      { x: 1196, y: 156 },
      // The cache on the shelf at the top of the secret shaft, and at its far end the one that is
      // more than a gem. `gold` marks it for the drawing; it is counted as any gem is.
      { x: 1044, y: 72 },
      { x: 1032, y: 72 },
      { x: 1020, y: 72 },
      { x: 1006, y: 70, gold: true },
    ],
    sprouts: [
      // Where the bucket's overflow runs: the one that shows what water does to a sprout.
      { x: 236, y: 448 - T.sproutH / 2 },
      // On its ledge under the trough's lip. Nothing reaches it but what the jetpack throws out of the trough.
      { x: 436, y: 320 - T.sproutH / 2 },
      // Under the little tank on the far bank, whose valve is a climb away.
      { x: 1304, y: 232 - T.sproutH / 2 },
      // In the culvert under the grate, seen from above long before it can be walked to.
      { x: 804, y: 288 - T.sproutH / 2 },
    ],
  };
}

// A small seeded generator, so the same seed lays the same liquid.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Where the liquid starts, in the order the particles are laid: every tank, then every pool. Each
// is { kind, index, source, x, y, w, h }: `index` is its place among its own kind, `source` its
// place in this list, and the box is in tiles. A particle's last float is its `source` plus one,
// so a tool or a shader can tell which tank a drop came from and where it is to go back to.
export function sources(level) {
  return [...level.tanks.map((t, index) => ({ kind: 'tank', index, ...t })), ...level.pools.map((t, index) => ({ kind: 'pool', index, ...t }))].map((s, source) => ({ ...s, source }));
}

// The liquid at the start: every tank filled with real particles, held in by its plug, and every pool.
// Six floats a particle: position, velocity, a drying timer, and which source it was laid in,
// plus one. The shaders take anything of a half or more in that last float as alive, and a
// particle that dries or drains is set to nought, so a source's number is its alive flag too.
export function seedParticles(level, seed) {
  const rnd = mulberry32(seed);
  const out = [];
  const spacing = Math.sqrt((CELL * CELL) / (T.rest * T.tankDensity));
  let source = 0;
  for (const t of level.tanks) {
    const tag = ++source;
    const x0 = t.x * TILE + 0.7;
    const x1 = (t.x + t.w) * TILE - 0.7;
    const y1 = (t.y + t.h) * TILE - 0.7;
    const y0 = y1 - t.h * TILE * T.tankFill;
    for (let y = y1; y > y0; y -= spacing) {
      for (let x = x0; x < x1; x += spacing) out.push(x + (rnd() - 0.5) * 0.5, y + (rnd() - 0.5) * 0.5, 0, 0, 0, tag);
    }
  }
  // A pool is laid to its brim at resting density, so it stands as still as it starts.
  const still = Math.sqrt((CELL * CELL) / T.rest);
  for (const t of level.pools) {
    const tag = ++source;
    for (let y = (t.y + t.h) * TILE - 0.7; y > t.y * TILE + 0.3; y -= still) {
      for (let x = t.x * TILE + 0.7; x < (t.x + t.w) * TILE - 0.7; x += still) out.push(x + (rnd() - 0.5) * 0.5, y + (rnd() - 0.5) * 0.5, 0, 0, 0, tag);
    }
  }
  return new Float32Array(out);
}
