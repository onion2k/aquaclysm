// The made-up levels the scales' lessons are broken in, for tools/lint.mjs, as tools/lint/levels.js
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

// Scales with their pivot at tile 30, 30, pans six tiles by four on arms of ten, four tiles of
// travel, the left pan the one to fill, under a tank of 780 particles whose mouth is over the left
// pan's middle, the floor at row 46 with a drain under the left pan. `wrong` breaks one lesson:
// 'fed' takes the tank away; 'need' asks 900 of it; 'way' lays the floor at row 43, which the pans
// come down to within a tile of; 'leak' leaks the left pan over a bare floor, where put right
// ('leaks') the drain is under it; 'roof' lays a block of rock over each wall of the left pan, a tile over its top at its highest, where put right they are
// three tiles over it.
const scalesRoom = (id, wrong = '') =>
  level(id, ({ fill, tank, drain }) => {
    fill(2, wrong === 'way' ? 43 : 46, 60, 55, ROCK);
    for (const x of [16, 23]) fill(x, wrong === 'roof' ? 27 : 25, x, wrong === 'roof' ? 28 : 26, ROCK);
    if (wrong !== 'leak' && wrong !== 'way') drain(14, 26, 45);
    const feed = wrong === 'fed' ? [] : [{ kind: 'tank', id: 'feed', from: 'tap', ...tank(17, 10, 23, 16, 20, 20) }];
    const leak = wrong === 'leak' || wrong === 'leaks' ? { leak: 'left' } : {};
    return [tap, ...feed, { kind: 'scales', id: 'scales', x: 30, y: 30, arm: 10, pan: { w: 6, h: 4 }, travel: 4, heavy: 'left', need: wrong === 'need' ? 900 : 400, ...leak }];
  });

export const SCALES_CASES = [
  { rule: "the scales' heavy pan is fed", holder: 'scales', broke: 'no tank over it', says: /scales "scales" at tile 30, 30 have their left pan, the one to be filled, fed by nothing/, make: (b) => scalesRoom('scales-fed', b ? 'fed' : '') },
  { rule: 'the scales need no more than what feeds the heavy pan holds', holder: 'scales', broke: 'a need of 900 under a tank of 780', says: /need 900 particles more in their left pan than in the other, and what feeds it \("feed"\) holds 780/, make: (b) => scalesRoom('scales-need', b ? 'need' : '') },
  { rule: "a pan's travel does not shut a way under it", holder: 'scales', broke: 'the floor at row 43, a tile under the pans at their lowest', says: /bring their left pan down to 8 pixels over the floor at row 43, and a way runs under it there/, make: (b) => scalesRoom('scales-way', b ? 'way' : '') },
  { rule: 'a pan raised to a roof leaves two tiles clear over it, or a player is sealed in it', holder: 'scales', broke: 'a block of rock a tile over each wall of the left pan at its highest', says: /raise their left pan to row 29, and tile 16 over its wall is solid within two tiles of it/, make: (b) => scalesRoom('scales-roof', b ? 'roof' : '') },
  { rule: 'a leaking pan has a drain under it', holder: 'scales', broke: 'a bare floor under the leaking pan', says: /leak from their left pan, and what leaks from it falls about tile 19, 38 to no drain/, make: (b) => scalesRoom('scales-leak', b ? 'leak' : 'leaks') },
];
