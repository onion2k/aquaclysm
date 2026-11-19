// What every level is drawn on: the size of the grid, the tiles and the collision mask they
// make, and the shapes a level is painted with. Every level is the size of the liquid's grid,
// and the mask is built at the liquid's 2px cell size, so the player and the particles collide
// against the same cells and never disagree. `src/level.js` passes all of this on as it was.
export const TILE = 8;
export const CELL = 2;
export const CPT = TILE / CELL;

// The liquids there are, said once: the name a level's entry says (`liquid: 'yellow'`, `wants: 'green'`) and the number the liquid keeps
// for it. They are here, with what every part and every level is built on, so that a part reads them without reaching up to src/level.js,
// which reads the parts; what a particle's tag says of them is there (`tagOf`, `sourceOf`, `liquidOf`).
export const LIQUIDS = { water: 0, yellow: 1, green: 2 };
export const W = 180;
export const H = 64;
export const PX_W = W * TILE;
export const PX_H = H * TILE;
export const GW = W * CPT;
export const GH = H * CPT;

// The size of a level of w by h tiles, said once: in tiles, in 2px cells and in pixels. A level that
// says nothing of its size is W by H, which is also the size of the tools' made-up rooms.
export function sizeOf(w = W, h = H) {
  return { w, h, gw: w * CPT, gh: h * CPT, pxW: w * TILE, pxH: h * TILE };
}

// Mask bits. A grate stops the player and lets water through; a drain swallows water. A cell
// of ice holds whatever liquid is in it still (see src/liquid.js), and is written by the part
// that makes it as ICE | SOLID_WATER | SOLID_PLAYER, so that it stops the player and the
// liquid alike and lets go of its water where it lies once it thaws.
export const SOLID_WATER = 1;
export const SOLID_PLAYER = 2;
export const DRAIN = 4;
export const ICE = 8;
// The four high bits say who lays again what is lost in a cell: 0 for its own source, as ever, or
// k + 1 for source k, which takes it in that source's place (src/liquid.js). A cell that swallows
// water for another source is written DRAIN | ((k + 1) << LAID_SHIFT). Fifteen sources can be
// named so, the first fifteen in a level's order (`sources` in src/level.js).
export const LAID_SHIFT = 4;
export const LAID_BY = 0xf0;
export const LAID_MOST = 15;

export const EMPTY = 0;
export const ROCK = 1;
export const METAL = 2;
export const GLASS = 3;
export const GRATE = 4;
export const DRAINPIT = 5;
// A lip is a wall one cell thick, on the left edge of its tile: thin enough for a splash to clear.
export const LIP = 6;
// A hatch is a door hung from a hinge: the player pushes through it and it falls shut behind
// them, so it holds water and does not hold the player. It is a grate turned inside out.
export const HATCH = 7;

const MASK_OF = [0, SOLID_WATER | SOLID_PLAYER, SOLID_WATER | SOLID_PLAYER, SOLID_WATER | SOLID_PLAYER, SOLID_PLAYER, DRAIN, SOLID_WATER | SOLID_PLAYER, SOLID_WATER];

// The size a built level says it is, or the size a level has when it says nothing: the made-up
// levels of the tools, which are W by H, are built without one, and a tool may ask of a part with no level at all.
export const levelSize = (level) => level?.size ?? sizeOf();

// A blank sheet of tiles and the brushes a level is painted with. Each shape paints its tiles
// and hands back what a part needs to know of it, so a level's file says where a tank is once
// and both its walls and its part come from that.
export function sheet(w = W, h = H) {
  const tiles = new Uint8Array(w * h);
  const fill = (x0, y0, x1, y1, t) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) tiles[y * w + x] = t;
  };
  return {
    tiles,
    size: sizeOf(w, h),
    fill,
    // A tank is two walls and a floor with a gap in it. The gap is held shut by a plug until
    // the tank is opened. It gives back the inside of the tank and the plug, in tiles.
    tank(x0, y0, x1, y1, o0, o1) {
      fill(x0, y0, x0, y1, METAL);
      fill(x1, y0, x1, y1, METAL);
      fill(x0, y1, x1, y1, METAL);
      fill(o0, y1, o1, y1, EMPTY);
      return { x: x0 + 1, y: y0 + 1, w: x1 - x0 - 1, h: y1 - y0 - 1, plug: { x: o0, y: y1, w: o1 - o0 + 1 } };
    },
    // A trough is a small open tank bolted to the side of a big one, brim-full from the start. Its
    // water goes nowhere by itself: it is there for the jetpack's wash to throw over the side.
    // The side it goes over is a lip and not a wall, because a splash rises nearly straight and
    // falls back onto a wall a tile thick. It gives back the pool it holds, which is in tiles
    // too and starts part-way into the lip's tile.
    trough(x0, y0, x1, y1) {
      fill(x0, y0, x0, y1, LIP);
      fill(x0, y1 + 1, x1, y1 + 1, METAL);
      return { x: x0 + 1 / CPT, y: y0, w: x1 - x0 + 1 - 1 / CPT, h: y1 - y0 + 1 };
    },
    drain(x0, x1, y) {
      fill(x0, y, x1, y, GRATE);
      fill(x0, y + 1, x1, y + 1, DRAINPIT);
    },
  };
}

// The collision mask of a sheet of tiles, before anything that moves is stamped over it.
export function maskOf(tiles, w = W, h = H) {
  const gw = w * CPT;
  const base = new Uint8Array(gw * h * CPT);
  for (let ty = 0; ty < h; ty++) {
    for (let tx = 0; tx < w; tx++) {
      const m = MASK_OF[tiles[ty * w + tx]];
      if (!m) continue;
      const cells = tiles[ty * w + tx] === LIP ? 1 : CPT;
      for (let cy = 0; cy < CPT; cy++) base.fill(m, (ty * CPT + cy) * gw + tx * CPT, (ty * CPT + cy) * gw + tx * CPT + cells);
    }
  }
  return base;
}
