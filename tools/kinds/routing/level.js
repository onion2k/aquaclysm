// A made-up level for the routing kinds, served to the page in the registry for the length of a
// check and built in Node by the checks beside it: nothing of it is a level of the game. On the
// left, a tank that never runs dry pours onto a flap at a fork; the fork's mouths are two basins,
// each draining back to the tank, and a lever on the floor throws the flap. On the right, a second
// tank pours into a tipper on a ledge, and across the gap beyond the ledge's edge a row of gauges
// over a drain counts where each throw lands. Both tanks are opened by levers that start on.
//
// `opts` changes the tipper, for a check that measures more than one: { w, h, side }.
import { sheet, maskOf, TILE, W, H, ROCK, METAL } from '../../../src/levels/grid.js';
import { T } from '../../../src/tuning.js';

// Where things are, in tiles, for the checks to find them by.
export const AT = {
  // The fork: the hinge on the divider's top-left corner, the two basins' boxes, and the lever.
  hinge: { x: 26, y: 24 },
  left: { x: 22, y: 34, w: 4, h: 7 },
  right: { x: 27, y: 34, w: 3, h: 7 },
  route: { x: 40, y: 54 },
  // The tipper on its ledge, whose right edge is the pivot, and the gauges across the gap: each
  // is `gauge` tiles wide and counts the water falling through it onto the grate under it.
  tipper: { x: 111, y: 30, w: 4, h: 5, side: 1 },
  ledge: 35,
  gauges: { x: 115, y: 40, n: 14, gauge: 2, h: 3 },
};

function build(opts = {}) {
  const { tiles, fill, tank, drain } = sheet();
  fill(0, 0, W - 1, 1, ROCK);
  fill(0, 56, W - 1, H - 1, ROCK);
  fill(0, 0, 1, H - 1, ROCK);
  fill(W - 2, 0, W - 1, H - 1, ROCK);

  // The fork. The tank's two-tile mouth is over the hinge; the plate shuts the left mouth while
  // the lever is off (225 degrees, up and left) and the right one while it is on (315).
  const tankA = { kind: 'tank', id: 'tankA', from: 'tapA', ...tank(20, 4, 31, 12, 25, 26) };
  fill(21, 19, 21, 40, METAL);
  fill(30, 19, 30, 40, METAL);
  fill(26, 24, 26, 40, METAL);
  fill(21, 41, 30, 55, ROCK);
  drain(23, 24, 41);
  drain(28, 28, 41);
  // What splashes over the walls falls to the floor and is drained there too.
  drain(14, 19, 55);
  drain(31, 37, 55);

  // The tipper. Its tank's mouth is a tile wide over the bucket's inside; the bucket stands on a
  // ledge whose edge is its pivot, with a drain on the ledge for what falls there while it is
  // over, and the gap beyond the edge ends in a grate of gauges and a wall to keep the splash in.
  const tankB = { kind: 'tank', id: 'tankB', from: 'tapB', ...tank(110, 16, 117, 22, 113, 113) };
  const t = { ...AT.tipper, ...opts };
  const edge = t.side > 0 ? t.x + t.w : t.x;
  fill(edge - 15, AT.ledge, edge - 1, 55, ROCK);
  drain(edge - 6, edge - 5, AT.ledge);
  // A kerb at the ledge's far end, so what runs that way goes down the drain and not off the end
  // onto a floor where it would lie until it dried.
  fill(edge - 15, AT.ledge - 1, edge - 15, AT.ledge - 1, METAL);
  const g = AT.gauges;
  fill(g.x, g.y + g.h + 1, g.x + g.n * g.gauge + 2, 55, ROCK);
  drain(g.x, g.x + g.n * g.gauge - 1, g.y + g.h);
  fill(g.x + g.n * g.gauge, g.y - 10, g.x + g.n * g.gauge + 2, g.y + g.h, ROCK);

  const parts = [
    { kind: 'lever', id: 'tapA', x: 4, y: 54, on: true },
    { kind: 'lever', id: 'tapB', x: 7, y: 54, on: true },
    tankA,
    tankB,
    { kind: 'lever', id: 'route', ...AT.route },
    { kind: 'flap', id: 'flap', from: 'route', ...AT.hinge, len: 6, a: 225, b: 315 },
    { kind: 'well', id: 'basinL', ...AT.left },
    { kind: 'well', id: 'basinR', ...AT.right },
    { kind: 'tipper', id: 'tipper', ...t },
    ...Array.from({ length: g.n }, (_, i) => ({ kind: 'well', id: `gauge${i + 1}`, x: g.x + i * g.gauge, y: g.y, w: g.gauge, h: g.h })),
    { kind: 'exit', id: 'exit', x: 170 * TILE, y: 50 * TILE, w: 24, h: 40 },
  ];
  return { tiles, base: maskOf(tiles), start: { x: 60 * TILE, y: 56 * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
}

export default { id: 'routing', name: 'Routing', build };
