// The made-up level the ice is proved in, in Node and on the page: three small scenes after level
// two's beats in plans/levels.md, side by side, each with gauges (a made-up kind, ./gauge.mjs)
// counting the liquid where its water should and should not go.
//
//   floor   a floor of wet ice over a drop, a gem under it in plain sight and a way out below
//   store   a frozen store of water in a vessel over two chutes, each to a basin of its own
//   fall    a frozen fall, a column of wet ice standing on the floor, to be melted from the top
//
// Imported by tools/kinds/ice.mjs in Node, and served to the page in the registry for the length
// of the check, so the two are the same level. Its imports are relative, which both resolve.
import { sheet, maskOf, TILE, CPT, W, H, ROCK, EMPTY } from '../../../src/level.js';
import { T } from '../../../src/tuning.js';

// Where the player is put to burn each scene: standing on the middle of the ice to be melted.
export const SPOTS = {
  floor: { x: 23 * TILE - T.playerW / 2, y: 44 * TILE - T.playerH },
  store: { x: 65.5 * TILE - T.playerW / 2, y: 33 * TILE - T.playerH },
  fall: { x: 138 * TILE - T.playerW / 2, y: 30 * TILE - T.playerH },
};

const box = (x0, y0, x1, y1) => [x0 * CPT, y0 * CPT, x1 * CPT, y1 * CPT];

export function build() {
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, H - 1, ROCK);

  // The floor: a ledge from wall to wall but for a gap of ice, and the drop under it.
  fill(3, 24, 43, 57, EMPTY);
  fill(3, 44, 17, 45, ROCK);
  fill(28, 44, 43, 45, ROCK);

  // The store: a room, a vessel sunk in its floor and filled with ice, two chutes out of the
  // vessel's floor, and a basin under each with rock between them.
  fill(50, 10, 99, 32, EMPTY);
  fill(61, 33, 78, 36, EMPTY);
  fill(64, 37, 66, 43, EMPTY);
  fill(73, 37, 75, 43, EMPTY);
  fill(56, 44, 68, 54, EMPTY);
  fill(71, 44, 83, 54, EMPTY);

  // The fall: a tall chamber and a column of ice standing on its floor.
  fill(108, 8, 170, 50, EMPTY);

  const parts = [
    { kind: 'ice', id: 'floor', x: 18, y: 44, w: 10, h: 2, wet: true },
    { kind: 'ice', id: 'store', x: 61, y: 33, w: 18, h: 4, wet: true },
    { kind: 'ice', id: 'fall', x: 136, y: 30, w: 4, h: 21, wet: true },
    { kind: 'gauge', id: 'under', box: box(3, 46, 44, 58) },
    { kind: 'gauge', id: 'vessel', box: box(61, 33, 79, 37) },
    { kind: 'gauge', id: 'basinA', box: box(56, 44, 69, 55) },
    { kind: 'gauge', id: 'basinB', box: box(71, 44, 84, 55) },
    { kind: 'gauge', id: 'column', box: box(134, 20, 142, 51) },
    { kind: 'gem', id: 'gem', x: 23 * TILE, y: 58 * TILE - 6 },
    { kind: 'exit', id: 'exit', x: 38 * TILE, y: 52 * TILE, w: 16, h: 6 * TILE },
  ];
  return { tiles, base: maskOf(tiles), start: { x: 6 * TILE, y: 44 * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
}

export default { id: 'icecheck', name: 'Ice, made up', build };

// A level of its own, the shape of level two's frozen fall: a column of wet ice two tiles wide
// standing on a chamber's floor, the wall of a reservoir laid three tiles under its top, with rock
// behind it below the reservoir; the chamber in front of it open to its floor, where what runs
// over the ice is gauged. tools/kinds/ice/liquid.mjs burns it down off centre, as the user did.
//
//   fall    the column of ice, from its top at row 16 to the floor at row 51
//   pond    the reservoir, rows 19 to 25, behind it
//   spill   a gauge over the chamber's floor, where the reservoir's water comes once it runs
export const DAM = {
  fall: { x: 46, y: 16, w: 2, h: 35 },
  pond: { x: 48, y: 19, w: 17, h: 7 },
};
// Where the player is put to burn it: feet on its top, the middle of the player three pixels to
// the chamber's side of the middle of the ice, so that the flame's cone leaves the two cells on
// the reservoir's side standing.
DAM.spot = { x: (DAM.fall.x + DAM.fall.w / 2) * TILE - 3 - T.playerW / 2, y: DAM.fall.y * TILE - T.playerH };

export const dam = {
  id: 'icedam',
  name: 'A frozen fall, made up',
  build() {
    const { tiles, fill } = sheet();
    fill(0, 0, W - 1, H - 1, ROCK);
    const { fall: f, pond: p } = DAM;
    fill(20, 6, f.x - 1, f.y + f.h - 1, EMPTY);
    fill(f.x, 8, p.x + p.w - 1, f.y - 1, EMPTY);
    fill(f.x, f.y, f.x + f.w - 1, f.y + f.h - 1, EMPTY);
    fill(p.x, f.y, p.x + p.w - 1, p.y + p.h - 1, EMPTY);
    const parts = [
      { kind: 'ice', id: 'fall', ...f, wet: true },
      { kind: 'pool', id: 'pond', ...p },
      { kind: 'gauge', id: 'spill', box: box(20, 40, f.x, f.y + f.h) },
      { kind: 'gauge', id: 'behind', box: box(p.x, f.y, p.x + p.w, p.y + p.h) },
    ];
    return { tiles, base: maskOf(tiles), start: { x: 24 * TILE, y: (f.y + f.h) * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
  },
};

// Two places for the down burn (the jetpack turned over), side by side in a level of their own.
//
//   lid     a pool six tiles deep, a lid of ice a tile thick let into its floor over a shaft with a
//           drain at its foot: the player dives to the lid, burns it open, and the pool drains
//   thick   a floor of ice four tiles thick across a gap in a ledge, with air under it: burnt
//           through standing, and through again hovering with the jet, each timed
//
// tools/kinds/ice/liquid.mjs works both, with `?noreturn` so that the drained pool stays drained.
export const BURN = {
  pool: { x: 20, y: 40, w: 14, h: 6 },
  lid: { x: 25, y: 46, w: 4, h: 1 },
  shaft: { x: 25, y: 47, w: 4, h: 8 },
  slab: { x: 100, y: 30, w: 12, h: 4 },
};
// Where the player is put: floating at the middle of the pool's surface, over the lid; and standing
// on the middle of the thick floor, their edge on a cell's edge.
BURN.float = { x: (BURN.lid.x + BURN.lid.w / 2) * TILE - T.playerW / 2, y: BURN.pool.y * TILE - 4 };
BURN.stand = { x: (BURN.slab.x + BURN.slab.w / 2) * TILE - 6, y: BURN.slab.y * TILE - T.playerH };

export const burns = {
  id: 'iceburn',
  name: 'The down burn, made up',
  build() {
    const { tiles, fill, drain } = sheet();
    fill(0, 0, W - 1, H - 1, ROCK);
    const { pool: p, lid: l, shaft: s, slab: b } = BURN;
    // The pool and the room over it, the lid's place and the shaft under it, the drain at its foot.
    fill(4, 20, 50, p.y - 1, EMPTY);
    fill(p.x, p.y, p.x + p.w - 1, p.y + p.h - 1, EMPTY);
    fill(l.x, l.y, l.x + l.w - 1, l.y + l.h - 1, EMPTY);
    fill(s.x, s.y, s.x + s.w - 1, s.y + s.h - 1, EMPTY);
    drain(s.x, s.x + s.w - 1, s.y + s.h);
    // The thick floor: a room, a ledge across it, a gap in the ledge filled with ice, air under it.
    fill(80, 10, 130, 50, EMPTY);
    fill(80, b.y, b.x - 1, b.y + b.h - 1, ROCK);
    fill(b.x + b.w, b.y, 130, b.y + b.h - 1, ROCK);
    const parts = [
      { kind: 'pool', id: 'pool', ...p },
      { kind: 'ice', id: 'lid', ...l },
      { kind: 'ice', id: 'slab', ...b },
      { kind: 'gauge', id: 'inPool', box: box(p.x, p.y, p.x + p.w, p.y + p.h) },
      { kind: 'gauge', id: 'inShaft', box: box(s.x, s.y, s.x + s.w, s.y + s.h) },
    ];
    return { tiles, base: maskOf(tiles), start: { x: 8 * TILE, y: p.y * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
  },
};

// The ember, on the real liquid (tools/kinds/ice/liquid.mjs, with the level built with `{ held: true }`
// and `{ held: false }`): two corridors two tiles tall under a roof of rock, a plug of ice three tiles
// by two across each, the lower wet (water frozen in it, let go where it melts) and the upper dry, with
// gauges counting what is let go. The player is put on each corridor's floor a hand's breadth from its plug.
export const EMBER = {
  wet: { x: 20, y: 54, w: 3, h: 2 },
  dry: { x: 20, y: 44, w: 3, h: 2 },
};
EMBER.wetAt = { x: EMBER.wet.x * TILE - 3 - T.playerW, y: 56 * TILE - T.playerH };
EMBER.dryAt = { x: EMBER.dry.x * TILE - 3 - T.playerW, y: 46 * TILE - T.playerH };

export const embers = {
  id: 'iceember',
  name: 'The ember, made up',
  build({ held = true } = {}) {
    const { tiles, fill } = sheet();
    fill(0, 0, W - 1, H - 1, ROCK);
    fill(3, 54, 60, 55, EMPTY);
    fill(3, 44, 60, 45, EMPTY);
    const parts = [
      { kind: 'ice', id: 'wet', ...EMBER.wet, wet: true, ember: true, back: null },
      { kind: 'ice', id: 'dry', ...EMBER.dry, ember: true },
      { kind: 'gauge', id: 'wetAll', box: box(3, 54, 61, 56) },
      { kind: 'gauge', id: 'dryAll', box: box(3, 44, 61, 46) },
    ];
    return { tiles, base: maskOf(tiles), start: { x: EMBER.wetAt.x, y: EMBER.wetAt.y }, parts, assumes: held ? ['ember'] : [], stages: [], medals: [], splits: [] };
  },
};
