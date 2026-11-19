// What is seen of bars across a way through, a gate or a door alike: the frame they run in,
// painted once, and the portcullis itself, drawn up into its lintel as far as it is open.
import { TILE } from '../level.js';
import { C } from '../palette.js';
import { seen, snap, inTiles } from './common.js';

export default {
  depth: 40,
  // Where a wire from a lever ends on it, if a lever drives it (level seven's, which opens the floor of its well): the middle of the bars.
  socket: (r) => ({ x: Math.round((r.x + r.w / 2) * TILE), y: Math.round((r.y + r.h / 2) * TILE) }),
  // The states a player must tell apart, for tools/shapes.mjs: shut, on its way, and open.
  pairs: [
    { name: 'shut and moving', a: (r) => Object.assign(r, { open: 0, out: 0 }), b: (r) => Object.assign(r, { open: 0.5, out: 0.5 }) },
    { name: 'moving and open', a: (r) => Object.assign(r, { open: 0.5, out: 0.5 }), b: (r) => Object.assign(r, { open: 1, out: 1 }) },
    { name: 'shut and open', a: (r) => Object.assign(r, { open: 0, out: 0 }), b: (r) => Object.assign(r, { open: 1, out: 1 }) },
  ],
  // Posts either side it runs in, and a lintel it rises into.
  paint({ front: x }, r) {
    const x0 = r.x * TILE;
    const x1 = (r.x + r.w) * TILE;
    const y0 = r.y * TILE;
    const y1 = (r.y + r.h) * TILE;
    for (const px of [x0 - 3, x1]) {
      x.fillStyle = C.slate;
      x.fillRect(px, y0 - 2, 3, y1 - y0 + 2);
      x.fillStyle = C.steel;
      x.fillRect(px + 1, y0 - 2, 1, y1 - y0 + 2);
      x.fillStyle = C.silver;
      for (let y = y0 + 3; y < y1; y += 10) x.fillRect(px + 1, y, 1, 1);
    }
    x.fillStyle = C.slate;
    x.fillRect(x0 - 4, y0 - 5, x1 - x0 + 8, 4);
    x.fillStyle = C.silver;
    x.fillRect(x0 - 4, y0 - 5, x1 - x0 + 8, 1);
    x.fillStyle = C.yellow;
    for (let px = x0 - 2; px < x1 + 3; px += 4) x.fillRect(px, y0 - 3, 2, 1);
  },
  // A portcullis: bars and cross-bars that keep their place on it as it rises, teeth at its foot.
  front(ctx, r, game, view) {
    const h = snap(r.h * TILE * (1 - r.open));
    if (h <= 0) return;
    const x = r.x * TILE;
    const y = r.y * TILE;
    const w = r.w * TILE;
    if (!seen(view, x, y, w, h)) return;
    ctx.fillStyle = C.slate;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = C.silver;
    for (let i = 1; i < w; i += 4) ctx.fillRect(x + i, y, 2, h - 1);
    ctx.fillStyle = C.white;
    for (let i = 1; i < w; i += 4) ctx.fillRect(x + i, y, 1, h - 1);
    const foot = y + h;
    for (let j = foot - 6; j >= y; j -= 10) {
      ctx.fillStyle = C.steel;
      ctx.fillRect(x, j, w, 2);
      ctx.fillStyle = C.silver;
      ctx.fillRect(x, j, w, 1);
    }
    ctx.fillStyle = C.slate;
    for (let i = 0; i < w; i += 4) ctx.fillRect(x + i, foot - 1, 1, 1);
  },
  keep: (r) => ({ chains: [inTiles(r.x - 3, r.y - 6, r.w + 6, r.h + 12)], mushrooms: [inTiles(r.x - 1, r.y - 1, r.w + 2, r.h + 2)] }),
};
