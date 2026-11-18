// What is seen of a lift: the rails it runs in, the height of its travel; the pipe it is fed by
// from what drives it, with light running along it once there is something to send; and the
// lift itself, a deck with a hazard-striped skirt, shoes on its rails, a lamp in the colour of
// its charge and a piston under it that telescopes out as it rises.
import { TILE } from '../level.js';
import { C } from '../palette.js';
import { seen, snap, fract, inTiles } from './common.js';

// Its light, kept here and lent to `LIGHTS` in src/lights.js, where the tuning panel finds it.
// The lamp on the lift, in the colour the drawing gives it: red, then yellow, then green.
const LIGHTS = {
  lift: { radius: 30, strength: 0.75, empty: [1, 0.3, 0.3], some: [1, 0.8, 0.45], full: [0.6, 1, 0.4] },
};

// The pipe runs from the far side of what drives the lift, a box in tiles, to the foot of the lift.
const pipe = (lf, wl) => ({ x0: (wl.x + wl.w + 1) * TILE, x1: lf.x * TILE + 4 });

export default {
  knobs: { lights: LIGHTS },
  depth: 70,
  paint({ back: x }, lf, level, place) {
    // The rails, braced to nothing but themselves.
    const x0 = lf.x * TILE;
    const x1 = (lf.x + lf.w) * TILE;
    const top = lf.y * TILE - lf.travel - TILE * 2;
    const bottom = (lf.y + 1) * TILE;
    for (const px of [x0 + 1, x1 - 4]) {
      x.fillStyle = C.slate;
      x.fillRect(px, top, 3, bottom - top);
      x.fillStyle = C.steel;
      x.fillRect(px + 1, top, 1, bottom - top);
      for (let y = top + 4; y < bottom; y += 16) {
        x.fillStyle = C.silver;
        x.fillRect(px, y, 3, 1);
        x.fillStyle = C.deep;
        x.fillRect(px, y + 1, 3, 1);
      }
    }
    // Height marks between the rails, so the lift's climb is seen.
    for (let y = lf.y * TILE - TILE; y > top; y -= TILE * 2) {
      x.fillStyle = (lf.y * TILE - y) % (TILE * 8) === 0 ? C.yellow : C.slate;
      x.fillRect(x0 + 6, y, 3, 1);
    }
    // The pipe from what drives it to its piston, over the rails' foot, since what the lift runs
    // on is what comes down it.
    const wl = place.byId[lf.from];
    if (!wl) return;
    const { x0: p0, x1: p1 } = pipe(lf, wl);
    const y = lf.y * TILE - 5;
    x.fillStyle = C.slate;
    x.fillRect(p0, y, p1 - p0, 5);
    x.fillStyle = C.steel;
    x.fillRect(p0, y + 1, p1 - p0, 1);
    x.fillStyle = C.deep;
    x.fillRect(p0, y + 4, p1 - p0, 1);
    for (let px = p0 + 6; px < p1 - 2; px += 14) {
      x.fillStyle = C.steel;
      x.fillRect(px, y - 1, 2, 7);
      x.fillStyle = C.silver;
      x.fillRect(px, y - 1, 1, 1);
    }
  },
  // Light runs along the pipe towards the lift once there is anything to send.
  back(ctx, lf, game, view) {
    const wl = game.byId[lf.from];
    if (!wl || !(lf.charge > 0)) return;
    const { x0, x1 } = pipe(lf, wl);
    const y = lf.y * TILE - 4;
    if (!seen(view, x0, y - 2, x1 - x0, 6)) return;
    ctx.fillStyle = lf.charge >= 1 ? C.cyan : C.sky;
    const off = Math.floor(fract(game.time * 0.8) * 12);
    for (let x = x0 + off; x < x1 - 2; x += 12) ctx.fillRect(x, y + 1, 3, 1);
  },
  front(ctx, lf, game, view) {
    const lx = lf.x * TILE;
    const ly = lf.y * TILE - snap(lf.rise);
    const w = lf.w * TILE;
    const base = (lf.y + 1) * TILE;
    if (!seen(view, lx - 2, ly - 2, w + 4, base - ly + 4)) return;
    const reach = base - ly - TILE;
    if (reach > 0) {
      const mid = lx + w / 2;
      const stages = [
        [8, C.slate],
        [6, C.steel],
        [4, C.silver],
      ];
      const each = Math.ceil(reach / 3);
      stages.forEach(([sw, colour], i) => {
        const y1 = base - each * i;
        const y0 = Math.max(ly + TILE, y1 - each - 2);
        if (y1 <= y0) return;
        ctx.fillStyle = colour;
        ctx.fillRect(mid - sw / 2, y0, sw, y1 - y0);
        ctx.fillStyle = C.white;
        ctx.fillRect(mid - sw / 2 + 1, y0, 1, y1 - y0);
        ctx.fillStyle = C.deep;
        ctx.fillRect(mid - sw / 2, y1 - 1, sw, 1);
      });
    }
    ctx.fillStyle = C.silver;
    ctx.fillRect(lx, ly, w, 1);
    ctx.fillStyle = C.steel;
    ctx.fillRect(lx, ly + 1, w, 1);
    ctx.fillStyle = C.yellow;
    ctx.fillRect(lx, ly + 2, w, 4);
    ctx.fillStyle = C.night;
    for (let i = 0; i < w + 4; i += 6) {
      for (let r = 0; r < 4; r++) {
        const sx = lx + i + r - 4;
        const a = Math.max(lx, sx);
        const b = Math.min(lx + w, sx + 3);
        if (b > a) ctx.fillRect(a, ly + 2 + r, b - a, 1);
      }
    }
    ctx.fillStyle = C.steel;
    ctx.fillRect(lx, ly + 6, w, 1);
    ctx.fillStyle = C.slate;
    ctx.fillRect(lx, ly + 7, w, 1);
    // Shoes on the rails.
    for (const sx of [lx, lx + w - 5]) {
      ctx.fillStyle = C.slate;
      ctx.fillRect(sx, ly - 2, 5, 11);
      ctx.fillStyle = C.silver;
      ctx.fillRect(sx + 1, ly - 2, 3, 1);
      ctx.fillRect(sx + 2, ly + 3, 1, 1);
    }
    // The lamp, which blinks while the lift waits for water.
    const lit = lf.charge >= 1 || Math.floor(game.time * 2) % 2 === 0;
    ctx.fillStyle = C.slate;
    ctx.fillRect(lx + w / 2 - 3, ly + 1, 6, 6);
    ctx.fillStyle = lf.charge >= 1 ? C.lime : lf.charge > 0 ? C.yellow : lit ? C.red : C.plum;
    ctx.fillRect(lx + w / 2 - 2, ly + 2, 4, 4);
    ctx.fillStyle = C.white;
    ctx.fillRect(lx + w / 2 - 1, ly + 3, 1, 1);
  },
  // The lamp on the deck, in the colour the drawing gives it: red, then yellow, then green.
  lights(lf, game, put) {
    const L = LIGHTS.lift;
    put(lf.x * TILE + lf.w * 4, lf.y * TILE - lf.rise + 4, L, 1, lf.charge >= 1 ? L.full : lf.charge > 0 ? L.some : L.empty);
  },
  keep: (lf, size) => ({ chains: [inTiles(lf.x - 2, 0, lf.w + 4, size.h)], mushrooms: [inTiles(lf.x - 1, 0, lf.w + 2, lf.y + 1)] }),
};
