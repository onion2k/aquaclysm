// Two made-up rooms for looking at the block with tools/look.mjs, a cave and a room open to the sun: a gap in the floor over a drain, a
// tank over it whose stream falls to it, and three blocks, for the picture to show two set in the gap and one in hand. Not a check.
//
//   node tools/look.mjs --lab tools/kinds/block/look.js --export LOOKS --level look-cave --mode gpu --wait 3 --at 205,420 \
//     --do "g.byId.tap.out=1; g.byId.blocks.set.push({ tx: 30, ty: 56, at: 0, armed: true }, { tx: 31, ty: 56, at: 1, armed: true })"
import { sheet, maskOf, TILE, W, H, ROCK, EMPTY } from '../../../src/levels/grid.js';
import { T } from '../../../src/tuning.js';

function room(id) {
  const { tiles, fill, tank, drain } = sheet();
  fill(0, 0, W - 1, 1, ROCK);
  fill(0, 56, W - 1, H - 1, ROCK);
  fill(0, 0, 1, H - 1, ROCK);
  fill(60, 0, W - 1, H - 1, ROCK);
  // A gap two tiles wide in the floor, over a drain, and a tank over it whose stream falls to it.
  fill(30, 56, 31, 56, EMPTY);
  drain(30, 31, 57);
  const feed = tank(26, 40, 35, 50, 30, 31);
  const parts = [
    { kind: 'lamp', id: 'tap', x: 22 * TILE, y: 50 * TILE },
    { kind: 'tank', id: 'feed', from: 'tap', ...feed },
    { kind: 'block', id: 'blocks', count: 3, plan: [[[30, 56], [31, 56]]] },
  ];
  return { tiles, base: maskOf(tiles), start: { x: 24 * TILE, y: 56 * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
}

// Registry entries, as src/levels/index.js has them: the sun's room is open to the sky over the part the camera sees.
export const LOOKS = [
  { id: 'look-cave', name: 'Look cave', build: () => room('look-cave') },
  { id: 'look-sun', name: 'Look sun', build: () => ({ ...room('look-sun'), sky: [{ x: 2, y: 30, w: 58, h: 26, light: 1 }] }) },
];
