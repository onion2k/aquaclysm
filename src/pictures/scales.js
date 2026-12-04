// What is seen of a pair of scales: a post standing up to the pivot, with a notched arc over it
// and a pointer on the beam that reads the tilt by where it points; the beam, which leans as the
// pans go; and the two pans, iron vessels riveted at their corners, each hung on a chain from a
// hanger bar. The water in them is the liquid's own, seen against a dark back plate.
//
// It is drawn sparingly: a level beam is two rectangles, a leaning one a rectangle for each pixel it
// falls (no more than 96), and a pan about twenty, so that it stays inside the drawing's ceiling of
// rectangles a frame.
import { TILE, CELL, EMPTY } from '../level.js';
import { C } from '../palette.js';
import { seen } from './common.js';
import { HANG } from '../parts/scales.js';

// How the picture is drawn: the beam's thickness, how far over the rims the hanger bar is, the
// radius of the pointer and of the notched arc, and how many pieces a leaning beam is drawn in at most.
const LOOK = { beam: 3, hanger: 6, pointer: 8, arc: 11, pieces: 96 };

// The pans' places, in level pixels: each pan's outside { x, y, w, h } where it is now (or at a
// drop `dy` of the left pan), and its middle, from which its chain hangs. Worked out from the
// entry as the rule hangs them, since `paint` and `keep` are handed the entry and not the part.
function pansOf(s, dy = s.dy ?? 0) {
  const outer = s.pan.w + 2;
  const w = outer * TILE;
  const h = (s.pan.h + 1) * TILE;
  return [-1, 1].map((side, i) => {
    const x = (s.x + side * s.arm - Math.floor(outer / 2)) * TILE;
    const y = (s.y + HANG) * TILE + (i === 0 ? dy : -dy);
    return { x, y, w, h, mid: x + w / 2, leak: s.leak === 'both' || s.leak === (i === 0 ? 'left' : 'right') };
  });
}
// The pivot, in level pixels: half way between the pans' middles, in the middle of its tile's row.
const pivotOf = (s) => {
  const [l, r] = pansOf(s, 0);
  return { x: Math.round((l.mid + r.mid) / 2), y: s.y * TILE + TILE / 2 };
};
// The beam's lean at full tilt, in radians: its ends go up and down by the travel.
const leanOf = (s) => {
  const [l, r] = pansOf(s, 0);
  return Math.atan2(2 * s.travel * TILE, r.mid - l.mid);
};

export default {
  // The middle of the rim of the pan the level means to fill (`heavy`; the left if it says none), where it hangs now.
  mark: (s) => {
    const pan = pansOf(s)[s.heavy === 'right' ? 1 : 0];
    return { x: pan.mid, y: pan.y };
  },
  knobs: { picture: { scalesLook: LOOK } },
  depth: 55,
  // The states a player must tell apart, for tools/shapes.mjs: level, and tilted each way.
  pairs: [
    { name: 'level and the left pan down', a: (s) => Object.assign(s, { tilt: 0.5, aim: 0.5, dy: 0, out: 0.5 }), b: (s) => Object.assign(s, { tilt: 0, aim: 0, dy: s.travel * TILE, out: 0 }) },
    { name: 'level and the right pan down', a: (s) => Object.assign(s, { tilt: 0.5, aim: 0.5, dy: 0, out: 0.5 }), b: (s) => Object.assign(s, { tilt: 1, aim: 1, dy: -s.travel * TILE, out: 1 }) },
    { name: 'the left pan down and the right', a: (s) => Object.assign(s, { tilt: 0, aim: 0, dy: s.travel * TILE, out: 0 }), b: (s) => Object.assign(s, { tilt: 1, aim: 1, dy: -s.travel * TILE, out: 1 }) },
  ],
  // The post, from the ground under the pivot up to it, and the notched arc over the pivot that
  // the pointer is read against: a notch at either end of its swing and one at level.
  paint({ back: x }, s, level, place) {
    const pv = pivotOf(s);
    const tx = Math.floor(pv.x / TILE);
    let ty = s.y + 1;
    while (ty < s.y + 64 && place.at(tx, ty) === EMPTY) ty++;
    const foot = ty * TILE;
    x.fillStyle = C.slate;
    x.fillRect(pv.x - 2, pv.y, 4, foot - pv.y);
    x.fillStyle = C.steel;
    x.fillRect(pv.x - 1, pv.y, 1, foot - pv.y);
    x.fillStyle = C.deep;
    x.fillRect(pv.x + 1, pv.y, 1, foot - pv.y);
    x.fillStyle = C.slate;
    x.fillRect(pv.x - 6, foot - 3, 12, 3);
    x.fillStyle = C.steel;
    x.fillRect(pv.x - 6, foot - 3, 12, 1);
    // The arc: a dot every few degrees, the notches longer and lighter.
    const lean = leanOf(s);
    const r = LOOK.arc;
    for (let a = -lean - 0.15; a <= lean + 0.151; a += 0.09) {
      x.fillStyle = C.slate;
      x.fillRect(Math.round(pv.x + Math.sin(a) * r), Math.round(pv.y - Math.cos(a) * r), 1, 1);
    }
    for (const a of [-lean, 0, lean]) {
      x.fillStyle = a === 0 ? C.silver : C.steel;
      for (const d of [r - 1, r, r + 1, r + 2]) x.fillRect(Math.round(pv.x + Math.sin(a) * d), Math.round(pv.y - Math.cos(a) * d), 1, 1);
    }
  },
  // The dark back of each pan, behind the liquid, so the water in it is seen against it.
  back(ctx, s, game, view) {
    for (const p of pansOf(s)) {
      if (!seen(view, p.x, p.y, p.w, p.h)) continue;
      ctx.fillStyle = C.brick;
      ctx.fillRect(p.x + TILE, p.y, p.w - 2 * TILE, p.h - TILE);
    }
  },
  // The beam, the pointer, the chains and the pans, in front of the liquid.
  front(ctx, s, game, view) {
    const pans = pansOf(s);
    const pv = pivotOf(s);
    const [l, r] = pans;
    const ly = pv.y + s.dy;
    const ry = pv.y - s.dy;
    const top = Math.min(ly, ry, pv.y - LOOK.arc - 3);
    const bottom = Math.max(l.y + l.h, r.y + r.h);
    if (!seen(view, l.x, top, r.x + r.w - l.x, bottom - top)) return;
    // The beam, from the middle of one pan to the middle of the other: level, a bar lit along its
    // top; leaning, a line drawn a pixel at a time along its slope, each piece a pixel lower than
    // the last and as tall as the beam is thick (two pixels at a time for a beam so steep that it
    // would take more than `pieces`), so it reads as one beam at any tilt.
    const fall = ry - ly;
    const step = Math.max(1, Math.ceil(Math.abs(fall) / LOOK.pieces));
    const n = Math.max(1, Math.round(Math.abs(fall) / step));
    const t = LOOK.beam;
    ctx.fillStyle = C.steel;
    for (let k = 0; k < n; k++) {
      const x0 = Math.round(l.mid + ((r.mid - l.mid) * k) / n);
      const x1 = Math.round(l.mid + ((r.mid - l.mid) * (k + 1)) / n);
      const y = Math.round(ly + (fall * k) / n + (fall < 0 ? -step + 1 : 0)) - 1;
      ctx.fillRect(x0, y, x1 - x0, t + (n > 1 ? step - 1 : 0));
    }
    if (n === 1) {
      ctx.fillStyle = C.silver;
      ctx.fillRect(l.mid, ly - 1, r.mid - l.mid, 1);
    }
    // A hook at each end, which the chain hangs from.
    ctx.fillStyle = C.silver;
    ctx.fillRect(l.mid - 2, ly - 2, 3, 3);
    ctx.fillRect(r.mid - 1, ry - 2, 3, 3);
    // The pointer, standing square off the beam from the pivot: it leans to the heavy side, and is
    // read against the notches of the arc behind it.
    const lean = Math.atan2(2 * s.dy, r.mid - l.mid);
    ctx.fillStyle = C.silver;
    for (const d of [3, 5, 7]) ctx.fillRect(Math.round(pv.x - Math.sin(lean) * d), Math.round(pv.y - Math.cos(lean) * d), 1, 1);
    ctx.fillStyle = C.yellow;
    ctx.fillRect(Math.round(pv.x - Math.sin(lean) * LOOK.pointer) - 1, Math.round(pv.y - Math.cos(lean) * LOOK.pointer) - 1, 2, 2);
    ctx.fillStyle = C.silver;
    ctx.fillRect(pv.x - 2, pv.y - 2, 4, 4);
    ctx.fillStyle = C.night;
    ctx.fillRect(pv.x - 1, pv.y - 1, 2, 2);
    for (const [i, p] of pans.entries()) {
      if (!seen(view, p.x - 2, (i === 0 ? ly : ry) - 2, p.w + 4, p.y + p.h - (i === 0 ? ly : ry) + 4)) continue;
      // Its chain from the beam's end to its hanger bar, a link catching the light every three
      // pixels, and the bar's two drops to its rims.
      const end = (i === 0 ? ly : ry) + 1;
      const bar = p.y - LOOK.hanger;
      ctx.fillStyle = C.slate;
      ctx.fillRect(p.mid - 1, end, 2, bar - end);
      ctx.fillStyle = C.silver;
      for (let y = end + 1; y < bar - 1; y += 3) ctx.fillRect(p.mid - 1 + (y % 2), y, 1, 1);
      ctx.fillStyle = C.steel;
      ctx.fillRect(p.x + 2, bar, p.w - 4, 2);
      ctx.fillRect(p.x + 2, bar, 1, LOOK.hanger);
      ctx.fillRect(p.x + p.w - 3, bar, 1, LOOK.hanger);
      // The pan, in riveted iron plate: its walls and floor lit along their outer edges and shaded
      // along their inner ones, a rivet at each corner, and the floor's grate where it leaks.
      const fy = p.y + p.h - TILE;
      ctx.fillStyle = C.steel;
      ctx.fillRect(p.x, p.y, TILE, p.h);
      ctx.fillRect(p.x + p.w - TILE, p.y, TILE, p.h);
      ctx.fillRect(p.x + TILE, fy, p.w - 2 * TILE, TILE);
      ctx.fillStyle = C.silver;
      ctx.fillRect(p.x, p.y, 1, p.h);
      ctx.fillRect(p.x, p.y, TILE, 1);
      ctx.fillRect(p.x + p.w - TILE, p.y, TILE, 1);
      ctx.fillStyle = C.slate;
      ctx.fillRect(p.x + TILE - 1, p.y + 1, 1, p.h - TILE);
      ctx.fillRect(p.x + p.w - TILE, p.y + 1, 1, p.h - TILE);
      ctx.fillRect(p.x + TILE, fy, p.w - 2 * TILE, 1);
      ctx.fillRect(p.x + p.w - 1, p.y + 1, 1, p.h - 1);
      ctx.fillStyle = C.deep;
      ctx.fillRect(p.x, p.y + p.h - 1, p.w, 1);
      ctx.fillStyle = C.white;
      for (const rx of [p.x + 3, p.x + p.w - 5]) {
        ctx.fillRect(rx, p.y + 3, 2, 2);
        ctx.fillRect(rx, p.y + p.h - 5, 2, 2);
      }
      if (p.leak) {
        ctx.fillStyle = C.night;
        ctx.fillRect(p.mid - 3, fy + 2, 6, TILE - 4);
        ctx.fillStyle = C.slate;
        ctx.fillRect(p.mid - 1, fy + 2, 1, TILE - 4);
        ctx.fillRect(p.mid + 1, fy + 2, 1, TILE - 4);
      }
    }
  },
  // Clear of the stage's own chains and mushrooms: the whole of its swing, and the post under it.
  keep(s) {
    const [l, r] = pansOf(s, 0);
    const top = s.y * TILE - s.travel * TILE - TILE * 2;
    const box = { x: l.x - TILE, y: top, w: r.x + r.w - l.x + 2 * TILE, h: l.y + l.h + s.travel * TILE + TILE - top };
    return { chains: [box], mushrooms: [box] };
  },
};
