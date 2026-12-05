// What is seen of a crate: a box of planks bound at its corners, drawn behind the water so that
// the water stands over its lower half and it sits in it rather than on it, and its lid in front,
// so the deck it gives the player is read as somewhere to stand. Drawn on a cell, where it is solid.
import { C } from '../palette.js';
import { sprite, seen, snap } from './common.js';

// Twelve by eight: a frame of dark wood, planks of orange with red seams between, light along
// the top of each, and nail heads at the corners. The lid is its top row and the one under it.
const BODY = [
  'PPPPPPPPPPPP',
  'PYYYYYYYYYYP',
  'POOOOOOOOOOP',
  'PRRRRRRRRRRP',
  'PYOOOOOOOOOP',
  'POOOOOOOOORP',
  'PRRRRRRRRRRP',
  'PPPPPPPPPPPP',
];
const KEY = { P: C.plum, Y: C.yellow, O: C.orange, R: C.red };

export default {
  // The middle of its top, where it is now.
  mark: (c) => ({ x: Math.round(c.x + c.w / 2), y: Math.round(c.y) }),
  depth: 95,
  back(ctx, c, game, view) {
    const x = snap(c.x);
    const y = snap(c.y);
    if (!seen(view, x, y, c.w, c.h)) return;
    sprite(ctx, BODY, x, y, false, KEY);
    // A brace across the middle plank, and the nails, each corner's.
    ctx.fillStyle = C.plum;
    ctx.fillRect(x + 3, y + 4, 1, 1);
    ctx.fillRect(x + 5, y + 5, 1, 1);
    ctx.fillRect(x + 7, y + 4, 1, 1);
    ctx.fillStyle = C.silver;
    for (const [dx, dy] of [[1, 1], [10, 1], [1, 6], [10, 6]]) ctx.fillRect(x + dx, y + dy, 1, 1);
  },
  front(ctx, c, game, view) {
    const x = snap(c.x);
    const y = snap(c.y);
    if (!seen(view, x, y, c.w, 2)) return;
    ctx.fillStyle = C.plum;
    ctx.fillRect(x, y, c.w, 1);
    ctx.fillStyle = C.yellow;
    ctx.fillRect(x + 1, y + 1, c.w - 2, 1);
    ctx.fillStyle = C.silver;
    ctx.fillRect(x + 1, y + 1, 1, 1);
    ctx.fillRect(x + c.w - 2, y + 1, 1, 1);
  },
};
