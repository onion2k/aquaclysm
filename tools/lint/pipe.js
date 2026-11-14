// The made-up levels the pipe's lessons are broken in, for tools/lint.mjs, as tools/lint/levels.js
// has the rest: for each rule, a level built to break it and the same level put right. Each is cut
// out of solid rock, x 2 to 60 and rows 2 to 55, its floor the top of row 56. Not a check, which is
// why it is not an .mjs.
import { sheet, maskOf, TILE, W, H, ROCK, METAL, EMPTY } from '../../src/levels/grid.js';
import { T } from '../../src/tuning.js';

function level(id, paint) {
  const s = sheet();
  s.fill(0, 0, W - 1, H - 1, ROCK);
  s.fill(2, 2, 60, 55, EMPTY);
  const parts = paint(s) ?? [];
  return { id, tiles: s.tiles, base: maskOf(s.tiles), start: { x: 3 * TILE, y: 56 * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
}
const tap = { kind: 'lever', id: 'tap', x: 4, y: 54, on: true };

// A tank over a sump on the floor, the pipe's mouth its floor, and the pipe up to a spout over a
// drain at the left. `wrong` breaks one lesson: 'fed' moves the mouth to a sump the tank's stream
// does not come to; 'rock' turns the spout to throw into the room's wall; 'basin' lets it out into a
// closed basin smaller than the tank; 'pump' has it pumped by a wheel that only its own spout's
// water turns, where put right it is pumped by the lever.
const pipeRoom = (id, wrong = '') =>
  level(id, ({ fill, tank, drain }) => {
    const sumpAt = wrong === 'fed' ? 44 : 28;
    fill(sumpAt - 1, 51, sumpAt - 1, 55, METAL);
    fill(sumpAt + 5, 51, sumpAt + 5, 55, METAL);
    const feed = { kind: 'tank', id: 'feed', from: 'tap', ...tank(24, 30, 36, 41, 29, 31) };
    let spout = { x: 10, y: 20, to: 'down' };
    if (wrong === 'rock') spout = { x: 2, y: 20, to: 'left' };
    if (wrong === 'basin') {
      // A basin nine tiles across and eight deep, walled and floored with metal.
      fill(5, 47, 5, 55, METAL);
      fill(15, 47, 15, 55, METAL);
      spout = { x: 10, y: 46, to: 'down' };
    } else drain(6, 14, 55);
    const pipe = { kind: 'pipe', id: 'pipe', mouth: { x: sumpAt, y: 55, w: 5, h: 1 }, spout, pump: wrong === 'pump' ? 'wheel' : 'tap' };
    const wheel = wrong === 'pump' ? [{ kind: 'wheel', id: 'wheel', cx: 10 * TILE + 4, cy: 26 * TILE, r: 22, zone: { x: 8, y: 22, w: 5, h: 9 } }] : [];
    return [tap, feed, pipe, ...wheel];
  });

export const PIPE_CASES = [
  { rule: "a pipe's mouth is where water comes", holder: 'pipe', broke: 'its mouth in a sump the stream does not come to', says: /pipe "pipe" at tile 44, 55 is fed by nothing/, make: (b) => pipeRoom('pipe-fed', b ? 'fed' : '') },
  { rule: "a pipe's spout throws into the open", holder: 'pipe', broke: 'its spout turned to the wall', says: /pipe "pipe" lets its water out at tile 2, 20 into rock: it has nowhere to go/, make: (b) => pipeRoom('pipe-rock', b ? 'rock' : '') },
  { rule: "what a pipe brings has room to go below its spout", holder: 'pipe', broke: 'a closed basin smaller than the tank under it', says: /pipe "pipe" lets its water out at tile 10, 46, and what comes into its mouth \(\d+ particles\) would stand over the spout/, make: (b) => pipeRoom('pipe-basin', b ? 'basin' : '') },
  { rule: "a pipe that takes every drop is pumped by something that water through it does not have to turn", holder: 'pipe', broke: 'pumped by a wheel under its own spout', says: /pipe "pipe" at tile 28, 55 takes in every drop of the level's water, and is pumped by "wheel", which only water that has come through it turns/, make: (b) => pipeRoom('pipe-pump', b ? 'pump' : '') },
];
