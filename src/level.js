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

const MASK_OF = [0, SOLID_WATER | SOLID_PLAYER, SOLID_WATER | SOLID_PLAYER, SOLID_WATER | SOLID_PLAYER, SOLID_PLAYER, DRAIN];

export function buildLevel() {
  const tiles = new Uint8Array(W * H);
  const fill = (x0, y0, x1, y1, t) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) tiles[y * W + x] = t;
  };
  const tanks = [];
  const plugs = [];
  // A tank is two walls and a floor with a gap in it. The gap is held shut by a plug until its valve is opened.
  const tank = (x0, y0, x1, y1, o0, o1) => {
    fill(x0, y0, x0, y1, METAL);
    fill(x1, y0, x1, y1, METAL);
    fill(x0, y1, x1, y1, METAL);
    fill(o0, y1, o1, y1, EMPTY);
    tanks.push({ x: x0 + 1, y: y0 + 1, w: x1 - x0 - 1, h: y1 - y0 - 1 });
    plugs.push({ x: o0, y: y1, w: o1 - o0 + 1 });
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
  fill(48, 2, 49, 47, ROCK);
  drain(44, 46, 56);

  // Area 2: a tank over a glass well. The well's level drives the lift in the shaft beside it.
  fill(51, 50, 54, 50, ROCK);
  fill(56, 44, 59, 44, ROCK);
  tank(60, 23, 75, 34, 67, 69);
  fill(65, 40, 65, 55, GLASS);
  fill(71, 40, 71, 55, GLASS);
  drain(73, 75, 56);
  fill(77, 2, 77, 47, ROCK);
  fill(78, 56, 83, 56, EMPTY);

  // Area 3: the upper level. A tank pours over a waterwheel, through a grate and along a culvert to the pit.
  fill(84, 32, 113, 55, ROCK);
  tank(85, 5, 106, 18, 101, 103);
  fill(91, 27, 95, 27, ROCK);
  fill(97, 32, 107, 32, GRATE);
  fill(97, 33, 113, 35, EMPTY);
  fill(112, 2, 113, 23, ROCK);

  // Area 4: the pit. The far rim is out of the jetpack's reach until the pit is flooded.
  fill(114, 36, 117, 55, ROCK);
  fill(118, 42, 141, 55, ROCK);
  fill(142, 29, 177, 55, ROCK);

  const base = new Uint8Array(GW * GH);
  for (let ty = 0; ty < H; ty++) {
    for (let tx = 0; tx < W; tx++) {
      const m = MASK_OF[tiles[ty * W + tx]];
      if (!m) continue;
      for (let cy = 0; cy < CPT; cy++) base.fill(m, (ty * CPT + cy) * GW + tx * CPT, (ty * CPT + cy) * GW + (tx + 1) * CPT);
    }
  }

  return {
    tiles,
    base,
    tanks,
    plugs,
    start: { x: 6 * TILE, y: 56 * TILE - T.playerH },
    // Valve handles, in pixels. Each opens the plug of the same index.
    valves: [
      { x: 34 * TILE, y: 37 * TILE, w: 16, h: 16 },
      { x: 63 * TILE, y: 35 * TILE, w: 16, h: 16 },
      { x: 95 * TILE, y: 19 * TILE, w: 16, h: 16 },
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
    gems: [],
    sprouts: [],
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

// The liquid at the start: every tank filled with real particles, held in by its plug.
// Six floats a particle: position, velocity, a drying timer and an alive flag.
export function seedParticles(level, seed) {
  const rnd = mulberry32(seed);
  const out = [];
  const spacing = Math.sqrt((CELL * CELL) / (T.rest * T.tankDensity));
  for (const t of level.tanks) {
    const x0 = t.x * TILE + 0.7;
    const x1 = (t.x + t.w) * TILE - 0.7;
    const y1 = (t.y + t.h) * TILE - 0.7;
    const y0 = y1 - t.h * TILE * T.tankFill;
    for (let y = y1; y > y0; y -= spacing) {
      for (let x = x0; x < x1; x += spacing) out.push(x + (rnd() - 0.5) * 0.5, y + (rnd() - 0.5) * 0.5, 0, 0, 0, 1);
    }
  }
  return new Float32Array(out);
}
