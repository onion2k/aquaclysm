// What is seen of a pit: a depth staff painted on its back wall, to show the flood rising. Its
// water is the liquid's.
import { TILE } from '../level.js';
import { C } from '../palette.js';
import { inTiles } from './common.js';

// A pit flooded this far, and where its water stands.
function flood(p, k) {
  p.out = k;
  const h = Math.round(p.h * TILE * k);
  return { water: h ? [{ x: p.x * TILE, y: (p.y + p.h) * TILE - h, w: p.w * TILE, h }] : [] };
}

export default {
  // The middle of the top of its box.
  mark: (p) => ({ x: (p.x + p.w / 2) * TILE, y: p.y * TILE }),
  depth: 74,
  // The states a player must tell apart, for tools/shapes.mjs: how deep it is flooded, which is
  // told by the liquid itself against the staff, so each state says where the water stands.
  pairs: [
    { name: 'dry and half flooded', a: (p) => flood(p, 0), b: (p) => flood(p, 0.5) },
    { name: 'half flooded and full', a: (p) => flood(p, 0.5), b: (p) => flood(p, 1) },
  ],
  paint({ back: x }, pit) {
    const px = pit.x * TILE + 4;
    const top = pit.y * TILE;
    const bottom = (pit.y + pit.h) * TILE;
    x.fillStyle = C.slate;
    x.fillRect(px, top, 3, bottom - top);
    for (let y = bottom - 4; y >= top; y -= 4) {
      const big = (bottom - y) % 16 === 0;
      x.fillStyle = y < top + 10 ? C.red : big ? C.white : C.silver;
      x.fillRect(px, y, big ? 5 : 3, 1);
    }
  },
  keep: (p) => ({ chains: [inTiles(p.x - 3, p.y - 6, p.w + 6, p.h + 12)], mushrooms: [inTiles(p.x - 1, p.y - 1, p.w + 2, p.h + 2)] }),
};
