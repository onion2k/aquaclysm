// What is seen of a lever: a riveted mount on the floor with a dial of two notches, and a handle
// on a pivot leaning over to one side or the other, a ball on its end. Which way the handle
// leans is what says how it is thrown, so it is read without its colour; the ball and the lamp
// in the notch it points at are red while it is off and green while it is on, to say so twice.
import { TILE } from '../level.js';
import { C } from '../palette.js';
import { seen, line, around } from './common.js';

// Its lights, kept here and lent to `LIGHTS` in src/lights.js, where the tuning panel finds
// them: a small one on the lit notch, so a lever is found in the dark and its state read there.
const LIGHTS = {
  leverOff: { radius: 22, strength: 0.55, rgb: [1, 0.3, 0.3] },
  leverOn: { radius: 22, strength: 0.6, rgb: [0.55, 1, 0.35] },
};
// How far over the handle leans from upright at each end of its throw, in degrees, how long it
// is from the pivot to the ball, in pixels.
const PICTURE = { leverLean: 42, leverReach: 10 };

// Where the end of the handle is for how far it has been thrown, from the pivot.
function tip(swing) {
  const a = ((-1 + 2 * swing) * PICTURE.leverLean * Math.PI) / 180;
  return { dx: Math.round(Math.sin(a) * PICTURE.leverReach), dy: -Math.round(Math.cos(a) * PICTURE.leverReach) };
}

export default {
  knobs: { lights: LIGHTS, picture: PICTURE },
  depth: 80,
  // The states a player must tell apart, for tools/shapes.mjs: thrown one way, and the other.
  pairs: [{ name: 'off and on', a: (l) => Object.assign(l, { on: false, swing: 0, out: 0 }), b: (l) => Object.assign(l, { on: true, swing: 1, out: 1 }) }],
  front(ctx, l, game, view) {
    const { x, y, w, h } = l.box;
    if (!seen(view, x - 2, y - 4, w + 4, h + 4)) return;
    const px = x + w / 2;
    const py = y + h - 5;
    // The dial behind the handle: a notch to each side, the one it points at lit.
    for (const side of [-1, 1]) {
      const lit = (side > 0) === l.on;
      ctx.fillStyle = C.slate;
      ctx.fillRect(px + side * 6 - 1, py - 8, 3, 3);
      ctx.fillStyle = lit ? (l.on ? C.lime : C.red) : C.deep;
      ctx.fillRect(px + side * 6, py - 7, 1, 1);
    }
    // The handle, from the pivot to its ball, two pixels thick with its lit edge along one side.
    const { dx, dy } = tip(l.swing);
    line(ctx, px - 1, py - 1, px - 1 + dx, py - 1 + dy, C.steel, 2);
    line(ctx, px - 1, py - 1, px - 1 + dx, py - 1 + dy, C.silver, 1);
    ctx.fillStyle = C.slate;
    ctx.fillRect(px - 2 + dx, py - 2 + dy, 4, 4);
    ctx.fillStyle = l.on ? C.lime : C.red;
    ctx.fillRect(px - 2 + dx, py - 2 + dy, 3, 3);
    ctx.fillStyle = C.white;
    ctx.fillRect(px - 2 + dx, py - 2 + dy, 1, 1);
    // The mount on the floor and the pivot pin, in front of the foot of the handle.
    ctx.fillStyle = C.slate;
    ctx.fillRect(x + 2, y + h - 4, w - 4, 4);
    ctx.fillRect(px - 3, py - 2, 6, 3);
    ctx.fillStyle = C.steel;
    ctx.fillRect(x + 2, y + h - 4, w - 4, 1);
    ctx.fillStyle = C.silver;
    ctx.fillRect(x + 3, y + h - 2, 1, 1);
    ctx.fillRect(x + w - 4, y + h - 2, 1, 1);
    ctx.fillRect(px - 1, py - 1, 2, 2);
  },
  lights(l, game, put) {
    put(l.box.x + l.box.w / 2 + (l.on ? 6 : -6), l.box.y + l.box.h - 12, l.on ? LIGHTS.leverOn : LIGHTS.leverOff);
  },
  keep: (l) => ({ mushrooms: [around((l.x + 1) * TILE, (l.y + 1) * TILE, 16)] }),
};
