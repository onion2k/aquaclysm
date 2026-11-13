// What is seen of a pit: a depth staff painted on its back wall, to show the flood rising. Its
// water is the liquid's.
import { TILE } from '../level.js';
import { C } from '../palette.js';
import { inTiles } from './common.js';

export default {
  depth: 74,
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
