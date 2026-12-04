// What is seen of a raft: a deck of planks lashed with rope, and under it the floats it rides on,
// drawn behind the water so they are seen through it, under. Drawn on a cell, where it is solid.
import { C } from '../palette.js';
import { seen, snap } from './common.js';

export default {
  // The middle of the deck, where it is now.
  mark: (r) => ({ x: Math.round(r.x + r.w / 2), y: snap(r.y) }),
  depth: 90,
  back(ctx, r, game, view) {
    const x = Math.round(r.x);
    const y = snap(r.y);
    const w = Math.round(r.w);
    const h = Math.max(4, Math.round(r.h));
    if (!seen(view, x, y, w, h + 4)) return;
    const fw = Math.min(12, Math.max(4, Math.floor(w / 3)));
    const places = w >= fw * 2 + 4 ? [x + 1, x + w - fw - 1] : [x + Math.floor((w - fw) / 2)];
    for (const fx of places) {
      ctx.fillStyle = C.steel;
      ctx.fillRect(fx, y + 3, fw, h - 2);
      ctx.fillStyle = C.silver;
      ctx.fillRect(fx + 1, y + 3, fw - 2, 1);
      ctx.fillStyle = C.slate;
      ctx.fillRect(fx, y + h, fw, 1);
      ctx.fillStyle = C.red;
      ctx.fillRect(fx + 2, y + 3, 1, h - 2);
      ctx.fillRect(fx + fw - 3, y + 3, 1, h - 2);
    }
  },
  front(ctx, r, game, view) {
    const x = Math.round(r.x);
    const y = snap(r.y);
    const w = Math.round(r.w);
    if (w < 2 || !seen(view, x, y, w, 4)) return;
    ctx.fillStyle = C.orange;
    ctx.fillRect(x, y, w, 3);
    ctx.fillStyle = C.yellow;
    ctx.fillRect(x, y, w, 1);
    ctx.fillStyle = C.red;
    for (let px = x + 5; px < x + w - 1; px += 5) ctx.fillRect(px, y, 1, 3);
    ctx.fillStyle = C.plum;
    ctx.fillRect(x, y + 3, w, 1);
    ctx.fillStyle = C.yellow;
    for (const px of w > 8 ? [x + 2, x + w - 3] : [x + Math.floor(w / 2)]) ctx.fillRect(px, y - 1, 1, 5);
  },
};
