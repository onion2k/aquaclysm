// What is seen of a tipper: a bucket of red staves bound with iron, turned about the pin at the
// foot of the side it tips to, with a bearing block behind the pin. It is drawn at the angle of
// the shape it is in the mask as, each angle drawn once and kept, so it is seen to lean as it
// fills and to go over as it throws, and what is seen is where it is solid. A work lamp hangs on
// the wall behind the side it does not tip to, clear of its swing, so it is seen in the dark.
import { TILE, CELL } from '../level.js';
import { C } from '../palette.js';
import { sprite, seen, canvasOf, inTiles, LANTERN, LANTERN_KEY } from './common.js';
import { inked } from '../ink.js';

// Its light, kept here and lent to `LIGHTS` in src/lights.js, where the tuning panel finds it.
const LIGHTS = {
  tipper: { radius: 52, strength: 0.9, waver: 0.06, rgb: [1, 0.75, 0.45] },
};

// Each angle of each bucket, drawn once onto a canvas of its own.
const DRAWN = new Map();
// The walls are this thick, as the rule has them.
const WALL = 4;

// The colour of a point of the bucket upright, from its top-left, or null where it is not. The
// staves are lit along one edge and parted by a dark seam; two hoops go round the walls and one
// along the floor; the rims are pale.
function paintAt(lx, ly, W, H) {
  if (lx < 0 || ly < 0 || lx >= W || ly >= H) return null;
  const inWall = lx < WALL || lx >= W - WALL;
  const inFloor = ly >= H - WALL;
  if (!inWall && !inFloor) return null;
  const hoop = (ly >= 5 && ly < 8) || (ly >= H - 13 && ly < H - 10);
  if (inWall && !inFloor) {
    if (ly < 1) return C.orange;
    if (hoop) return ly === 5 || ly === H - 13 ? C.silver : C.slate;
    const k = (lx < WALL ? lx : lx - (W - WALL)) % 4;
    return k === 0 ? C.orange : k === 3 ? C.plum : C.red;
  }
  if (ly === H - 1 || ly === H - 2) return ly === H - 2 ? C.silver : C.slate;
  if (ly === H - WALL) return C.orange;
  return lx % 11 === 5 ? C.plum : C.red;
}

// The bucket at the angle of shape `at`, on a canvas the size of the box every shape fits in.
function drawn(t, at) {
  const key = `${t.x},${t.y},${t.w},${t.h},${t.side},${t.angles.join('/')}:${at}`;
  let got = DRAWN.get(key);
  if (got) return got;
  const box = t.shapes[at];
  const x0 = box.x * CELL;
  const y0 = box.y * CELL;
  const w = box.w * CELL;
  const h = box.h * CELL;
  // A pixel of margin all round for the ink, which is painted first and then the bucket over it.
  const canvas = canvasOf(w + 2, h + 2);
  const real = canvas.getContext('2d');
  real.translate(1, 1);
  for (const ctx of [inked(real, 1, 1), real]) {
    const deg = (t.angles[at] * Math.PI) / 180;
    const c = Math.cos(deg);
    const s = Math.sin(deg);
    const W = t.w * TILE;
    const H = t.h * TILE;
    for (let y = 0; y < h; y++) {
      let run = null;
      let from = 0;
      for (let x = 0; x <= w; x++) {
        let col = null;
        if (x < w) {
          // Turned back upright about the pivot, as the rule turns its cells, and mirrored for one
          // that tips to the left.
          const mx = (x0 + x + 0.5 - t.pivot.x) * t.side;
          const dy = y0 + y + 0.5 - t.pivot.y;
          const ux = mx * c + dy * s;
          const uy = -mx * s + dy * c;
          col = paintAt(Math.floor(ux + W), Math.floor(uy + H), W, H);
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

// Where it turns, in level pixels, from its entry in the level.
const pivotOf = (t) => ({ x: ((t.side ?? 1) < 0 ? t.x : t.x + t.w) * TILE, y: (t.y + t.h) * TILE });
// Where its work lamp hangs: a tile out from the side it does not tip to, half-way up it.
const lampOf = (t) => ({ x: ((t.side ?? 1) < 0 ? t.x + t.w + 1 : t.x - 1) * TILE, y: (t.y + t.h / 2) * TILE });

export default {
  // The middle of its mouth as it stands upright.
  mark: (t) => ({ x: (t.x + t.w / 2) * TILE, y: t.y * TILE }),
  knobs: { lights: LIGHTS },
  depth: 55,
  // The bearing block the pin turns in, bolted to the wall under the pivot, and the lamp's bracket.
  paint({ back: x }, t) {
    const l = lampOf(t);
    x.fillStyle = C.steel;
    x.fillRect(l.x, l.y - 6, 1, 4);
    sprite(x, LANTERN, l.x - 2, l.y - 2, false, LANTERN_KEY);
    const p = pivotOf(t);
    x.fillStyle = C.slate;
    x.fillRect(p.x - 4, p.y - 3, 8, 9);
    x.fillStyle = C.steel;
    x.fillRect(p.x - 4, p.y - 3, 8, 1);
    x.fillStyle = C.silver;
    x.fillRect(p.x - 3, p.y + 4, 1, 1);
    x.fillRect(p.x + 2, p.y + 4, 1, 1);
  },
  front(ctx, t, game, view) {
    const d = drawn(t, t.at);
    if (!seen(view, d.x, d.y, d.w, d.h)) return;
    ctx.drawImage(d.canvas, d.x, d.y);
    // The pin it turns on.
    ctx.fillStyle = C.slate;
    ctx.fillRect(t.pivot.x - 2, t.pivot.y - 2, 4, 4);
    ctx.fillStyle = C.silver;
    ctx.fillRect(t.pivot.x - 1, t.pivot.y - 1, 2, 2);
  },
  // The work lamp, wavering a little.
  lights(t, game, put) {
    const l = lampOf(t);
    put(l.x, l.y, LIGHTS.tipper, 1 + LIGHTS.tipper.waver * Math.sin(game.time * 4.7 + 1.3));
  },
  // Its whole swing is kept clear: it goes over as far as it stands tall.
  keep(t) {
    const r = Math.max(t.w, t.h) + 2;
    const p = pivotOf(t);
    const room = inTiles(Math.floor(p.x / TILE) - r, t.y - 2, r * 2, t.h + r);
    return { chains: [room], mushrooms: [room] };
  },
};
