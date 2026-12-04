// What is seen of a waterwheel: its stand, a housing over the side the water does not fall on
// with a work lamp on it, the wheel itself turning, and a shaft from its axle to what it winds,
// turning as it does. The wheel is painted once in every way it can look, and drawn each frame
// from that, under the tiles so that its lower edge tucks into the grate.
import { TILE, EMPTY } from '../level.js';
import { C } from '../palette.js';
import { sprite, seen, fract, line, canvasOf, inTiles, wantsPlate, wantsPairs, LANTERN, LANTERN_KEY } from './common.js';
import { inked } from '../ink.js';

// Its light, kept here and lent to `LIGHTS` in src/lights.js, where the tuning panel finds it:
// a work lamp on the waterwheel's housing that brightens as the wheel gets going.
const LIGHTS = {
  wheel: { radius: 56, strength: 0.85, turning: 0.35, shadow: 0.6, rgb: [1, 0.8, 0.5] },
};
// Its number of the drawing, lent to `DRAW` in src/draw.js likewise: how many turns of the
// waterwheel are painted for an eighth of a turn.
const DRAW = {
  wheelFrames: 12,
};

// Where the lamp on the housing is, on the side the water is not, once a level.
function lampOf(wl, place) {
  return place.once(`lamp ${wl.id}`, () => {
    const into = place.streams.find((s) => Math.abs(s.x - wl.cx) < wl.r * 2 && s.y < wl.cy);
    const side = into && into.x > wl.cx ? -1 : 1;
    const x = wl.cx + side * (wl.r + 7);
    const y = wl.cy - wl.r + 2;
    return place.at(Math.floor(x / TILE), Math.floor(y / TILE)) === EMPTY ? { x, y } : { x: wl.cx, y: wl.cy - wl.r - 6 };
  });
}

export default {
  // The top of the wheel.
  mark: (w) => ({ x: w.cx, y: w.cy - w.r }),
  knobs: { lights: LIGHTS, picture: DRAW },
  depth: 72,
  // The states a player must tell apart, for tools/shapes.mjs: how far it has wound what it winds,
  // at the same turn of the wheel.
  pairs: [
    { name: 'unwound and half wound', a: (w) => Object.assign(w, { angle: 1, omega: 4, progress: 0, out: 0 }), b: (w) => Object.assign(w, { angle: 1, omega: 4, progress: 0.5, out: 0.5 }) },
    { name: 'half wound and wound', a: (w) => Object.assign(w, { angle: 1, omega: 4, progress: 0.5, out: 0.5 }), b: (w) => Object.assign(w, { angle: 1, omega: 4, progress: 1, out: 1 }) },
    ...wantsPairs,
  ],
  paint({ back, front }, wl, level, place) {
    // The stand: two legs from its axle down to whatever is under it.
    let ty = Math.floor(wl.cy / TILE) + 1;
    while (ty < place.size.h && place.at(Math.floor(wl.cx / TILE), ty) === EMPTY) ty++;
    const floor = ty * TILE;
    for (const side of [-1, 1]) {
      const fx = wl.cx + side * (wl.r - 6);
      line(back, wl.cx, wl.cy, fx, floor, C.slate, 2);
      line(back, wl.cx + side, wl.cy, fx + side, floor, C.steel, 1);
      back.fillStyle = C.slate;
      back.fillRect(fx - 3, floor - 2, 8, 2);
    }
    back.fillStyle = C.slate;
    back.fillRect(wl.cx - (wl.r - 9), Math.round((wl.cy + floor) / 2), (wl.r - 9) * 2, 2);

    // The housing over the side the water does not fall on, and the cap on its axle.
    const x = front;
    const into = place.streams.find((s) => Math.abs(s.x - wl.cx) < wl.r * 2);
    const side = into && into.x > wl.cx ? -1 : 1;
    const r = wl.r + 6;
    for (let i = 0; i <= 40; i++) {
      const a = -Math.PI / 2 + (i / 40) * (Math.PI * 0.42);
      const px = Math.round(wl.cx + side * Math.cos(a) * r);
      const py = Math.round(wl.cy + Math.sin(a) * r);
      x.fillStyle = C.slate;
      x.fillRect(px - (side < 0 ? 1 : 0), py, 2, 3);
      x.fillStyle = C.silver;
      x.fillRect(px, py, 1, 1);
    }
    x.fillStyle = C.slate;
    x.fillRect(wl.cx - 3, wl.cy - 3, 7, 7);
    x.fillStyle = C.steel;
    x.fillRect(wl.cx - 2, wl.cy - 2, 5, 5);
    x.fillStyle = C.silver;
    x.fillRect(wl.cx - 1, wl.cy - 1, 2, 2);
    const l = lampOf(wl, place);
    sprite(x, LANTERN, l.x - 2, l.y - 2, false, LANTERN_KEY);
    return { frames: paintFrames(wl) };
  },
  under(ctx, wl, game, view) {
    const { atlas, R, S, n } = view.own.frames;
    if (!seen(view, wl.cx - R - 1, wl.cy - R - 1, S + 2, S + 2)) return;
    // The water falls on the side away from the housing and carries it down, so the wheel is
    // drawn turning that way: the game's angle, read backwards.
    const f = Math.floor(fract(-wl.angle / (Math.PI / 4)) * n) % n;
    ctx.drawImage(atlas, f * (S + 2), 0, S + 2, S + 2, wl.cx - R - 1, wl.cy - R - 1, S + 2, S + 2);
  },
  // The cap on its axle fills from its foot as the wheel winds what it winds, a row at a time, as a
  // sight glass does: how far it has wound is read on the wheel itself, and not only far off at
  // the door it hauls.
  front(ctx, wl, game, view) {
    // What it wants, if it wants one liquid, on a plate on the wheel below its axle.
    if (wl.wants && seen(view, wl.cx - 4, wl.cy + 7, 9, 9)) wantsPlate(ctx, wl.wants, wl.cx - 4, wl.cy + 7);
    const rows = Math.round(Math.max(0, Math.min(1, wl.progress ?? 0)) * 5);
    if (!rows || !seen(view, wl.cx - 2, wl.cy - 2, 5, 5)) return;
    ctx.fillStyle = C.yellow;
    ctx.fillRect(wl.cx - 2, wl.cy + 3 - rows, 5, rows);
    ctx.fillStyle = C.orange;
    ctx.fillRect(wl.cx - 2, wl.cy + 2, 5, 1);
  },
  // The shaft from the axle to each thing it winds, turning as the wheel does.
  back(ctx, wl, game, view) {
    // Only what is placed in tiles is wound: a pipe the wheel pumps is wired from it too, and has no shaft.
    for (const id of view.place.driven(wl.id)) if (Number.isFinite(game.byId[id]?.x)) shaft(ctx, wl, game.byId[id], view);
  },
  // The lamp on its housing, brightening as the wheel gets going.
  lights(wl, game, put, place) {
    const l = lampOf(wl, place);
    const turning = Math.min(1, Math.abs(wl.omega) / 4);
    put(l.x, l.y, LIGHTS.wheel, 1 + LIGHTS.wheel.turning * turning);
  },
  keep: (wl) => ({ chains: [inTiles(Math.floor(wl.cx / TILE) - 6, Math.floor(wl.cy / TILE) - 8, 12, 16)] }),
};

// What it winds is a box in tiles; the shaft meets its near side.
function shaft(ctx, wl, door, view) {
  const x0 = wl.cx + 5;
  const x1 = door.x * TILE - 4;
  const y = wl.cy - 1;
  if (x1 <= x0 || !seen(view, x0, y - 4, x1 - x0 + 8, 8)) return;
  ctx.fillStyle = C.slate;
  ctx.fillRect(x0, y, x1 - x0, 3);
  ctx.fillStyle = C.steel;
  ctx.fillRect(x0, y, x1 - x0, 1);
  const off = Math.floor(fract(-wl.angle / (Math.PI / 2)) * 6);
  ctx.fillStyle = C.silver;
  for (let x = x0 + off; x < x1; x += 6) if (x + 2 > view.x && x < view.x + view.w) ctx.fillRect(x, y + 1, 2, 1);
  // The gearbox where it meets what it winds.
  if (!seen(view, x1 - 1, y - 4, 5, 11)) return;
  ctx.fillStyle = C.slate;
  ctx.fillRect(x1 - 1, y - 4, 5, 11);
  ctx.fillStyle = C.steel;
  ctx.fillRect(x1, y - 3, 3, 9);
  ctx.fillStyle = C.yellow;
  ctx.fillRect(x1 + 1, y + 1 + (Math.floor(fract(wl.angle / Math.PI) * 4) % 3) - 1, 1, 1);
}

// The waterwheel turned through an eighth of a turn, a frame at a time: its eight spokes and
// paddles look the same every eighth, so this is every way it can look. Each frame has a pixel of
// margin all round for its ink, which is painted first and then the wheel over it.
function paintFrames(wl) {
  const R = wl.r + 4;
  const S = R * 2 + 1;
  const n = DRAW.wheelFrames;
  const atlas = canvasOf((S + 2) * n, S + 2);
  const real = atlas.getContext('2d');
  for (const x of [inked(real), real]) for (let f = 0; f < n; f++) {
    const ox = f * (S + 2) + R + 1;
    const oy = R + 1;
    const dot = (px, py, c) => {
      x.fillStyle = c;
      x.fillRect(Math.round(ox + px), Math.round(oy + py), 1, 1);
    };
    const turn = (f / n) * (Math.PI / 4);
    for (let i = 0; i < 220; i++) {
      const a = (i / 220) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      dot(c * wl.r, s * wl.r, C.steel);
      dot(c * (wl.r - 1), s * (wl.r - 1), s < -0.3 ? C.silver : C.steel);
      dot(c * (wl.r - 5), s * (wl.r - 5), C.red);
      dot(c * 6, s * 6, C.red);
    }
    for (let k = 0; k < 8; k++) {
      const a = turn + (k * Math.PI) / 4;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      for (let d = 4; d < wl.r - 1; d++) {
        dot(ca * d, sa * d, C.orange);
        dot(ca * d - sa, sa * d + ca, C.red);
      }
      // A paddle at the spoke's end, standing proud of the rim.
      for (let d = wl.r - 5; d <= wl.r + 3; d++) {
        for (let w = -1; w <= 1; w++) dot(ca * d - sa * w, sa * d + ca * w, w === 1 ? C.red : d > wl.r ? C.yellow : C.orange);
      }
    }
    x.fillStyle = C.steel;
    x.fillRect(ox - 4, oy - 4, 9, 9);
    x.fillStyle = C.slate;
    x.fillRect(ox - 4, oy + 4, 9, 1);
    x.fillRect(ox + 4, oy - 4, 1, 9);
    if (x !== real) x.flush();
  }
  return { atlas, R, S, n };
}
