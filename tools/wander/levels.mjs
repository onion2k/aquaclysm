// Made-up levels for tools/wander.mjs to be seen to find what is there and nothing that is not,
// served to the page by `openLab` for the length of a wander and nowhere else: nothing here is a
// level of the game.
//
//   leak     a trap only the liquid can spring. A shut tank sunk in the floor, open at the top,
//            deeper than a tank of fuel lifts the player: full, it is a pool to swim out of, which
//            is what tools/reach.mjs takes a shut tank to be. But it leaks, through a hole low in
//            its wall into a sealed sump, and within a minute it is a dry pit nobody can leave.
//   sound    the same room with the same leak, the tank shallow enough to jump out of dry: no trap.
//   nograte  level one with the grate over the dry well's mouth taken away, which is the one
//            thing that keeps the player out of a well too deep to climb out of until it is full;
//            from level one's own start, with its stages, so that a carried wander comes to it.
//   wellstep the same, begun on the step by the well with the gate taken out (see below).
import '../steady.mjs';
import { sheet, maskOf, TILE, W, H, ROCK, GRATE, EMPTY } from '../../src/levels/grid.js';
import { T } from '../../src/tuning.js';
import one from '../../src/levels/one.js';
import two from '../../src/levels/two.js';

// The room both leaking levels share: a floor at row 40 from wall to wall, the tank sunk in it with
// `deep` rows inside, its left wall holed at its lowest row into a sump under the floor that holds
// more than the tank does, and the way out at the far end. Everything past the room is rock.
function room(deep) {
  const { tiles, fill, tank } = sheet();
  fill(0, 0, W - 1, H - 1, ROCK);
  fill(2, 2, 60, 39, EMPTY);
  // The tank's walls stand a tile over the floor, so that its water is held to the brim.
  fill(22, 40, 29, 39 + deep, EMPTY);
  const inside = tank(21, 39, 30, 40 + deep, 25, 25);
  const bottom = 39 + deep;
  // The sump: sealed under the floor, its top at the tank's lowest row and running on under the
  // tank's floor, so that it takes all of the tank's water below the hole: none of it is ever lost
  // (and so none comes back) and the tank empties to its floor.
  fill(3, bottom, 20, Math.min(H - 2, bottom + 7), EMPTY);
  fill(3, bottom + 2, 58, Math.min(H - 2, bottom + 7), EMPTY);
  fill(21, bottom, 21, bottom, EMPTY);
  const parts = [
    // Wired from nothing, it never opens: the only way its water goes is the hole.
    { kind: 'tank', id: 'tank', ...inside },
    { kind: 'exit', id: 'exit', x: 56 * TILE, y: 40 * TILE - 40, w: 24, h: 40 },
  ];
  return {
    tiles,
    base: maskOf(tiles),
    start: { x: 6 * TILE, y: 40 * TILE - T.playerH },
    parts,
    stages: [{ name: 'start', worked: [], reach: ['exit'], not: [] }],
    medals: [],
    splits: [],
  };
}

export const leak = { id: 'leak', name: 'A leaking well', build: () => room(16) };
export const sound = { id: 'sound', name: 'A leaking puddle', build: () => room(6) };

export const nograte = {
  id: 'nograte',
  name: 'Level one without its grate',
  build() {
    const level = one.build();
    const well = level.parts.find((p) => p.kind === 'well');
    const tiles = level.tiles.slice();
    let taken = 0;
    for (let x = well.x; x < well.x + well.w; x++) {
      if (tiles[well.y * W + x] !== GRATE) continue;
      tiles[well.y * W + x] = EMPTY;
      taken++;
    }
    if (!taken) throw new Error('level one has no grate over its well any more: tools/wander/levels.mjs looks for it on the well\'s top row');
    return { ...level, tiles, base: maskOf(tiles) };
  },
};

// The same copy begun on the step beside the well's far wall, with the gate between the two rooms
// taken out: how the uncarried wander was first seen to find the well, since from level one's start
// it never left the first room. The stages are level one's, so the first valve is what is due until
// it is opened, and from the dry well it is out of reach, as every goal is.
export const wellstep = {
  id: 'wellstep',
  name: 'Level one without its grate, begun by the well',
  build() {
    const level = nograte.build();
    const well = level.parts.find((p) => p.kind === 'well');
    const bucket = level.parts.find((p) => p.kind === 'bucket');
    const gate = level.parts.find((p) => p.kind === 'bars' && p.from === bucket.id);
    return {
      ...level,
      start: { x: (well.x + well.w + 2) * TILE, y: (well.y + 7) * TILE - T.playerH },
      parts: level.parts.filter((p) => p !== gate),
      splits: level.splits.filter((s) => s.id !== gate.id),
    };
  },
};

// Level two with a dry well dug behind the reservoir, in its second half: the air over the pond is
// carried on two tiles past its far wall, and from there a shaft two tiles wide goes down thirty
// rows, deeper than the twin burner lifts. The pond's wall is left standing, so its water stays
// where it is and the well stays dry. Nothing the plain pack can get to comes near it: only a
// player holding the twin burner, come to the top of the frozen fall, flies out over the pond and
// can drop in, so a sweep of the level's start alone cannot find it. It is played by level two's
// own play (`play`), which never goes there.
export const pondwell = {
  id: 'pondwell',
  name: 'Coldstore with a dry well behind the reservoir',
  play: 'two',
  build() {
    const level = two.build();
    const pond = level.parts.find((p) => p.id === 'pond');
    const fall = level.parts.find((p) => p.id === 'fall');
    if (!pond || !fall) throw new Error('level two has no pond and fall any more: tools/wander/levels.mjs digs its well behind them');
    const tiles = level.tiles.slice();
    const wall = pond.x + pond.w;
    const open = (x0, y0, x1, y1) => {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) tiles[y * W + x] = EMPTY;
    };
    // The air over the pond, from the top of the fall's chamber down to the top of the ice, on past the wall.
    open(wall, 5, wall + 2, fall.y - 1);
    // The well, beside the wall and down from the air.
    open(wall + 1, fall.y, wall + 2, fall.y + 30);
    return { ...level, tiles, base: maskOf(tiles) };
  },
};

export default [leak, sound, nograte, wellstep, pondwell];
