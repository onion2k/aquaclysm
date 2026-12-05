// What is seen of a flap: a steel plate on a hinge, riveted, its lit face uppermost and a yellow
// kick plate at its tip, with the hinge's boss in front of its foot and a bracket behind it on
// the wall. The plate is drawn at the angle of the shape it is in the mask as, so what is seen
// is where it is solid, a few angles a swing and each drawn once and kept.
import { TILE, CELL } from '../level.js';
import { C } from '../palette.js';
import { seen, canvasOf, around } from './common.js';
import { inked } from '../ink.js';

// Each angle of each plate, drawn once onto a canvas of its own: a plate is the same plate every
// time it is at an angle, and a canvas copied is one call where the plate is dozens of runs.
const DRAWN = new Map();

// The colour of a point of the plate, `u` along it from the hinge and `v` across, or null off
// it. `up` is which side of it faces up, so the lit face is always the top.
function paintAt(u, v, len, up) {
  const half = 2.5;
  if (u < -half || u > len || Math.abs(v) > half) return null;
  const face = v * up;
  if (u > len - 4) return Math.abs(v) < 1.5 || face > 1.5 ? C.yellow : C.orange;
  if (face > 1.5) return C.silver;
  if (face < -1.5) return C.slate;
  if (u > 3 && Math.abs(v) < 0.5 && Math.round(u) % 10 === 5) return C.white;
  return C.steel;
}

// The plate at the angle of shape `at`, on a canvas the size of the box every shape fits in.
function drawn(f, at) {
  const key = `${f.x},${f.y},${f.len},${f.angles.join('/')}:${at}`;
  let got = DRAWN.get(key);
  if (got) return got;
  const box = f.shapes[at];
  const x0 = box.x * CELL;
  const y0 = box.y * CELL;
  const w = box.w * CELL;
  const h = box.h * CELL;
  // A pixel of margin all round for the ink, which is painted first and then the plate over it.
  const canvas = canvasOf(w + 2, h + 2);
  const real = canvas.getContext('2d');
  real.translate(1, 1);
  for (const ctx of [inked(real, 1, 1), real]) {
    const deg = (f.angles[at] * Math.PI) / 180;
    const c = Math.cos(deg);
    const s = Math.sin(deg);
    const up = c < 0 ? 1 : -1;
    const len = f.len * TILE;
    for (let y = 0; y < h; y++) {
      let run = null;
      let from = 0;
      for (let x = 0; x <= w; x++) {
        let col = null;
        if (x < w) {
          const dx = x0 + x + 0.5 - f.x * TILE;
          const dy = y0 + y + 0.5 - f.y * TILE;
          col = paintAt(dx * c + dy * s, -dx * s + dy * c, len, up);
        }
        if (col === run) continue;
        if (run) {
          ctx.fillStyle = run;
          ctx.fillRect(from, y, x - from, 1);
        }
        run = col;
        from = x;
      }
    }
    if (ctx !== real) ctx.flush();
  }
  got = { canvas, x: x0 - 1, y: y0 - 1, w: w + 2, h: h + 2 };
  DRAWN.set(key, got);
  return got;
}

export default {
  // Its hinge, the corner of its tile.
  mark: (f) => ({ x: f.x * TILE, y: f.y * TILE }),
  depth: 45,
  // The states a player must tell apart, for tools/shapes.mjs: swung one way, and the other.
  pairs: [{ name: 'one way and the other', a: (f) => Object.assign(f, { at: 0, out: 0 }), b: (f) => Object.assign(f, { at: f.angles.length - 1, out: 1 }) }],
  // A bracket on the wall behind the hinge, riveted at its corners.
  paint({ back: x }, f) {
    const hx = f.x * TILE;
    const hy = f.y * TILE;
    x.fillStyle = C.slate;
    x.fillRect(hx - 5, hy - 5, 10, 10);
    x.fillStyle = C.steel;
    x.fillRect(hx - 5, hy - 5, 10, 1);
    x.fillStyle = C.silver;
    for (const [rx, ry] of [[-4, -3], [3, -3], [-4, 3], [3, 3]]) x.fillRect(hx + rx, hy + ry, 1, 1);
  },
  // A wire from a lever ends at the hinge, which is the part of it that does not move.
  socket: (f) => ({ x: f.x * TILE, y: f.y * TILE }),
  front(ctx, f, game, view) {
    const d = drawn(f, f.at);
    if (!seen(view, d.x, d.y, d.w, d.h)) return;
    ctx.drawImage(d.canvas, d.x, d.y);
    // The hinge's boss over the foot of the plate.
    const hx = f.x * TILE;
    const hy = f.y * TILE;
    ctx.fillStyle = C.slate;
    ctx.fillRect(hx - 3, hy - 2, 6, 4);
    ctx.fillRect(hx - 2, hy - 3, 4, 6);
    ctx.fillStyle = C.steel;
    ctx.fillRect(hx - 2, hy - 2, 4, 4);
    ctx.fillStyle = C.silver;
    ctx.fillRect(hx - 1, hy - 1, 2, 2);
  },
  keep: (f) => ({ mushrooms: [around(f.x * TILE, f.y * TILE, f.len * TILE + 6)], chains: [around(f.x * TILE, f.y * TILE, f.len * TILE + 6)] }),
};
