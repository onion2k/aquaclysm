// What is seen of a block: a square of planks (`BLOCK.tiles` tiles across) in the crate's colours, in front of the water it
// stops, outlined as everything in front of the water is, and on the readouts a small square for
// each one the player has, solid for one in hand and hollow for one that is set. Drawn on its tiles,
// where it is solid. The planks are painted once onto a canvas of their own and copied, one call a
// block, so that six of them cost the frame six copies and not a hundred rectangles; their ink is
// drawn with the rest of the frame's (src/ink.js), where blocks side by side are outlined as one.
import { TILE } from '../level.js';
import { BLOCK } from '../parts/block.js';
import { C } from '../palette.js';
import { sprite, seen, canvasOf } from './common.js';

// The planks, `BLOCK.tiles` * 8 pixels square: a frame of dark wood round bands of boards, each a light
// top, two of body and a dark seam, with the crate's silver nails at the corners.
const SIDE = BLOCK.tiles * TILE;
const BANDS = 'YOOR';
const PLANKS = Array.from({ length: SIDE }, (_, r) => {
  if (r === 0 || r === SIDE - 1) return 'P'.repeat(SIDE);
  const c = BANDS[(r - 1) % BANDS.length];
  return `P${c.repeat(SIDE - 2)}P`;
}).map((row, r) => (r === 2 || r === SIDE - 3 ? row.replace(/^P(.)(.*)(.)P$/, (_, a, m, z) => `P${a}S${m.slice(1, -1)}S${z}P`) : row));
const KEY = { P: C.plum, Y: C.yellow, O: C.orange, R: C.red, S: C.silver };
// The readout's squares, five by five: solid for a block in hand, hollow for one set.
const HAND = ['PPPPP', 'PYYYP', 'PYYYP', 'PYYYP', 'PPPPP'];
const SET = ['PPPPP', 'P...P', 'P...P', 'P...P', 'PPPPP'];
const READOUT_KEY = { P: C.plum, Y: C.yellow };

// The planks, painted once: the same for every block there is.
let painted = null;
function planks() {
  if (painted) return painted;
  painted = canvasOf(SIDE, SIDE);
  sprite(painted.getContext('2d'), PLANKS, 0, 0, false, KEY);
  return painted;
}

export default {
  depth: 96,
  // The states a player must tell apart, for tools/shapes.mjs: a block in hand, and one set.
  pairs: [
    {
      name: 'in hand and set',
      a: (b) => void (b.set = []),
      b: (b) => void (b.set = b.plan.flat().slice(0, b.count).map(([tx, ty], i) => ({ tx, ty, at: i, armed: true }))),
    },
  ],
  front(ctx, b, game, view) {
    // Each set block is outlined with the frame's ink, then drawn over it: the ink pass is handed
    // the planks as a sprite, which it outlines as one with its neighbours, and draws none of them.
    if (view.inking) {
      for (const s of b.set) if (seen(view, s.tx * TILE, s.ty * TILE, SIDE, SIDE)) sprite(ctx, PLANKS, s.tx * TILE, s.ty * TILE, false, KEY);
      return;
    }
    for (const s of b.set) if (seen(view, s.tx * TILE, s.ty * TILE, SIDE, SIDE)) ctx.drawImage(planks(), s.tx * TILE, s.ty * TILE);
  },
  // A square for each block, those in hand first.
  readout(b) {
    const hand = b.count - b.set.length;
    const squares = Array.from({ length: b.count }, (_, i) => (i < hand ? HAND : SET));
    const icon = HAND.map((_, r) => squares.map((s) => s[r]).join('.'));
    return { icon, key: READOUT_KEY, text: '', lit: false };
  },
};
