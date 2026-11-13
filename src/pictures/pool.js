// What is seen of a pool: a back plate as a tank has, so it reads as a thing that holds water even
// once it is empty. Its water is the liquid's.
import { plate, inTiles } from './common.js';

export default {
  depth: 10,
  paint: ({ back }, t) => plate(back, t),
  keep: (t) => ({ wall: [inTiles(t.x, t.y, t.w, t.h)] }),
};
