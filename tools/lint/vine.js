// The made-up levels the vine's lessons are broken in, for tools/lint.mjs, as tools/lint/levels.js
// has the rest: for each rule, a level built to break it and the same level put right. Each is cut
// out of solid rock, x 2 to 60 and rows 2 to 55, its floor the top of row 56. Not a check, which is
// why it is not an .mjs.
import { sheet, maskOf, TILE, W, H, ROCK, EMPTY } from '../../src/levels/grid.js';
import { T } from '../../src/tuning.js';

function level(id, paint) {
  const s = sheet();
  s.fill(0, 0, W - 1, H - 1, ROCK);
  s.fill(2, 2, 60, 55, EMPTY);
  const parts = paint(s) ?? [];
  return { id, tiles: s.tiles, base: maskOf(s.tiles), start: { x: 3 * TILE, y: 56 * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
}
const tap = { kind: 'lever', id: 'tap', x: 4, y: 54, on: true };

// A vine twelve tiles tall at tile 40 on the floor, over the end of a drain, and a tank to its right whose
// stream runs along the floor to its foot. `wrong` breaks one lesson: 'fed' walls the stream off
// from the foot; 'rock' stands it against a wall on its left with its leaves put out in turn, where
// put right it leans to the right; 'gap' leans it to the right against a buttress that shuts seven
// of its leaves out in a row, where put right there is no buttress.
const vineRoom = (id, wrong = '') =>
  level(id, ({ fill, tank, drain }) => {
    // The drain is under the whole of the foot's sensor, so the stream runs into it to find it.
    drain(39, 41, 56);
    const feed = { kind: 'tank', id: 'feed', from: 'tap', ...tank(44, 30, 56, 41, 49, 51) };
    if (wrong === 'fed') fill(45, 50, 45, 55, ROCK);
    const lean = {};
    if (wrong === 'rock' || id === 'vine-rock') {
      fill(38, 44, 39, 55, ROCK);
      if (!wrong) lean.lean = 'right';
    }
    if (id === 'vine-gap') {
      lean.lean = 'right';
      if (wrong) fill(41, 46, 41, 52, ROCK);
    }
    return [tap, feed, { kind: 'vine', id: 'vine', x: 40, y: 55, height: 12, ...lean }];
  });

// A shaft down from row 40 to the floor, a tank over it pouring down it onto a vine at its foot that
// leans to the right. Its stage is proved with the vine not grown. Wrong, the shaft is two tiles
// wide, and a leaf with the stem beside it fills it; put right it is three.
const shaftRoom = (id, wrong = '') => {
  const lv = level(id, ({ fill, tank, drain }) => {
    fill(wrong ? 39 : 38, 40, wrong ? 39 : 38, 55, ROCK);
    fill(42, 40, 42, 55, ROCK);
    drain(40, 41, 56);
    const feed = { kind: 'tank', id: 'feed', from: 'tap', ...tank(35, 20, 46, 30, 40, 41) };
    return [tap, feed, { kind: 'vine', id: 'vine', x: 40, y: 55, height: 12, lean: 'right' }];
  });
  lv.stages = [{ name: 'down the shaft', worked: [], reach: [], not: [] }];
  return lv;
};

export const VINE_CASES = [
  { rule: "water comes to a vine's foot", holder: 'vine', broke: 'a wall across the floor between the stream and its foot', says: /vine "vine" at tile 40, 55 stands where no water comes/, make: (b) => vineRoom('vine-fed', b ? 'fed' : '') },
  { rule: "a vine's leaves have room to open", holder: 'vine', broke: 'stood against a wall with its leaves put out in turn', says: /vine "vine" at tile 40, 55 would have to open 6 leaves into rock, at tiles 39, 54; 39, 52/, make: (b) => vineRoom('vine-rock', b ? 'rock' : '') },
  { rule: "a vine's leaves are no further apart than a held burn of the plain pack lands", holder: 'vine', broke: 'a buttress shutting seven leaves out in a row', says: /leaves a gap of 8 tiles \(64 pixels\) up its climb, from its leaf on row 53 to its leaf on row 45/, make: (b) => vineRoom('vine-gap', b ? 'gap' : '') },
  { rule: 'a vine grown early shuts no way a stage is proved without it', holder: 'vine', broke: 'a shaft two tiles wide', says: /vine "vine" at tile 40, 55 grown shuts the way down past it at row 55: its leaf at tile 41, 55 leaves 8 pixels beside it where a player needs 10, and the stage "down the shaft"/, make: (b) => shaftRoom('vine-shut', b) },
];
