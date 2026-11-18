// What the routing kinds' checks share: a way to say a check, a game of a made-up level stepped
// with readings that come late, the mask read as the liquid reads it, and a canvas that records
// what a picture draws and holds it to what tools/drawn.mjs holds every picture to (rectangles
// and copies of canvases the drawing made, at whole pixels, in the palette).
import '../../steady.mjs';
import { createGame, step, hits, PROBES } from '../../../src/game.js';
import { GW, GH, SOLID_WATER, DRAIN } from '../../../src/levels/grid.js';
import { C } from '../../../src/palette.js';
import { T } from '../../../src/tuning.js';

let failed = 0;
export const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
export const done = (what) => {
  console.log(failed ? `\n${failed} failed` : `\n${what}`);
  process.exit(failed ? 1 : 0);
};

// A game of a level, stepped one step at a time. `read(part)` is what each of a part's boxes
// reads now, as [count, vx, vy]; what it reads reaches the game `late(i)` steps later, as a
// reading from the liquid does (2 to 12 steps, as the CPU adapter delivers them). `input` is the
// controls for the step, `before` is run before each step, and every step's events are kept.
export function play(level, { read = () => null, late = () => 2 } = {}) {
  const g = createGame(level);
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  const queue = [];
  const said = [];
  let n = 0;
  return {
    g,
    said,
    step(input = {}) {
      for (const p of g.parts) {
        const now = read(p);
        if (!now) continue;
        now.forEach((r, j) => queue.push({ at: n + late(n), slot: p.slot + j, r }));
      }
      for (let i = queue.length - 1; i >= 0; i--) {
        if (queue[i].at > n) continue;
        sensors.set([...queue[i].r, 0], queue[i].slot * 4);
        queue.splice(i, 1);
      }
      step(g, input, sensors, seen, T.step);
      n++;
      said.push(...g.events.map((e) => ({ ...e, time: g.time })));
      return g;
    },
    run(steps, input = {}, each = null) {
      for (let i = 0; i < steps; i++) {
        this.step(typeof input === 'function' ? input(i) : input);
        each?.(i);
      }
      return g;
    },
    hits: () => hits(g, g.player.x, g.player.y),
  };
}

// Whether a box of cells [x0, y0, x1, y1] can be reached from a cell through cells water is not
// stopped by, going any way: a mouth shut is one that cannot. A drop can go corner to corner
// between two cells that touch only at a corner, since the liquid asks only whether the cell it
// lands in is solid, so a step to any of the eight cells around is a step it can take.
export function wet(mask, from, box) {
  const seen = new Uint8Array(GW * GH);
  const todo = [from[1] * GW + from[0]];
  seen[todo[0]] = 1;
  while (todo.length) {
    const i = todo.pop();
    const x = i % GW;
    const y = (i - x) / GW;
    if (x >= box[0] && x < box[2] && y >= box[1] && y < box[3]) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const j = ny * GW + nx;
      if (seen[j] || mask[j] & SOLID_WATER) continue;
      seen[j] = 1;
      todo.push(j);
    }
  }
  return false;
}

// Every cell water could run from to a drain, going only down (straight or corner to corner) or
// along and never up: the cells from which water left alone is not held. Worked back from the drains.
export function drains(mask) {
  const ok = new Uint8Array(GW * GH);
  const todo = [];
  for (let i = 0; i < mask.length; i++) if (mask[i] & DRAIN) (ok[i] = 1), todo.push(i);
  while (todo.length) {
    const i = todo.pop();
    const x = i % GW;
    const y = (i - x) / GW;
    // What could run into this cell: the cells over it fall into it, the two over its corners as
    // well, since a drop goes corner to corner, and those beside it run along into it.
    for (const [dx, dy] of [[0, -1], [-1, -1], [1, -1], [-1, 0], [1, 0]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const j = ny * GW + nx;
      if (ok[j] || mask[j] & SOLID_WATER) continue;
      ok[j] = 1;
      todo.push(j);
    }
  }
  return ok;
}

// Where the liquid puts a drop that a solid has landed on, as the embedded branch of UPDATE in
// src/liquid.js does: the nearest cell water is not stopped by, up first, then left, right and
// down, as far as twenty cells. Null if there is none, and the drop would be held in the solid.
export function pushed(mask, x, y) {
  for (let r = 1; r <= 20; r++)
    for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
      const nx = x + dx * r;
      const ny = y + dy * r;
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      if (!(mask[ny * GW + nx] & SOLID_WATER)) return [nx, ny];
    }
  return null;
}

// A canvas that records, for pictures drawn in Node. It has rectangles, copies of canvases it
// made, save, restore and whole-pixel translation, and nothing else; anything else asked of it
// throws. Every rectangle is kept as [x, y, w, h, colour], and what is wrong is kept in `wrong`.
const PALETTE = new Set(Object.values(C).map((s) => s.toLowerCase()));
export function recorder() {
  const wrong = new Set();
  const make = (width = 300, height = 150) => {
    const canvas = { width, height, recording: true, rects: [] };
    let fill = '#000000';
    let tx = 0;
    let ty = 0;
    const stack = [];
    const api = {
      canvas,
      fillRect(x, y, w, h) {
        if (![x + tx, y + ty, w, h].every(Number.isInteger)) wrong.add(`fillRect(${x}, ${y}, ${w}, ${h}) is not at whole pixels`);
        if (!(w > 0 && h > 0)) wrong.add(`fillRect(${x}, ${y}, ${w}, ${h}) is empty`);
        canvas.rects.push([x + tx, y + ty, w, h, fill]);
      },
      // A whole canvas at a place, or a piece of one copied unscaled and inside it, as tools/drawn.mjs
      // lets it be: `drawImage(src, sx, sy, sw, sh, dx, dy, sw, sh)`, which keeps what of the
      // source's rectangles lies in the piece.
      drawImage(src, x, y, ...rest) {
        if (!src?.recording) wrong.add('drawImage of something that is not a canvas the drawing made');
        const cut = rest.length === 6;
        if (rest.length && !cut) wrong.add('drawImage with a number of numbers that is not a place or a piece');
        const [sw, sh, dx, dy, dw, dh] = rest;
        if (cut && (sw !== dw || sh !== dh)) wrong.add('drawImage that scales');
        if (cut && (x < 0 || y < 0 || x + sw > src.width || y + sh > src.height)) wrong.add('drawImage that reads outside its source');
        const [at, bt] = cut ? [dx, dy] : [x, y];
        if (![at + tx, bt + ty].every(Number.isInteger)) wrong.add(`drawImage at ${at}, ${bt}, not whole pixels`);
        for (const [rx, ry, rw, rh, c] of src?.rects ?? []) {
          if (!cut) {
            canvas.rects.push([rx + at + tx, ry + bt + ty, rw, rh, c]);
            continue;
          }
          const x0 = Math.max(rx, x);
          const y0 = Math.max(ry, y);
          const x1 = Math.min(rx + rw, x + sw);
          const y1 = Math.min(ry + rh, y + sh);
          if (x1 > x0 && y1 > y0) canvas.rects.push([x0 - x + at + tx, y0 - y + bt + ty, x1 - x0, y1 - y0, c]);
        }
      },
      save: () => stack.push([tx, ty, fill]),
      restore: () => ([tx, ty, fill] = stack.pop() ?? [tx, ty, fill]),
      translate(x, y) {
        if (![x, y].every(Number.isInteger)) wrong.add(`translate(${x}, ${y})`);
        tx += x;
        ty += y;
      },
    };
    const ctx = new Proxy(api, {
      get(t, k) {
        if (k === 'fillStyle') return fill;
        if (typeof k === 'string' && !(k in t)) throw new Error(`the drawing asked the canvas for ${k}, which is not a rectangle`);
        return t[k];
      },
      set(t, k, v) {
        if (k !== 'fillStyle') throw new Error(`the drawing set ${String(k)} on the canvas`);
        if (!PALETTE.has(String(v).toLowerCase())) wrong.add(`fillStyle = ${v}, which is not the palette`);
        fill = String(v);
        return true;
      },
    });
    canvas.getContext = () => ctx;
    return canvas;
  };
  // The pictures make their canvases through `document`, as they do on the page.
  globalThis.document = { createElement: (tag) => (tag === 'canvas' ? make() : {}) };
  return { make, wrong };
}

// How many particles of the effects an event throws up in a game, and whether a step of the
// effects after it wrote to the game: an event the effects answer throws something up.
export async function sparks(g, e, steps = 1) {
  const { createFx } = await import('../../../src/fx.js');
  const fx = createFx();
  const sensors = new Float32Array(PROBES * 4);
  fx.update(g, sensors, T.step);
  const before = fx.count;
  const was = JSON.stringify(g.parts.map((p) => ({ ...p, shapes: 0 })));
  fx.event(e, g);
  for (let i = 0; i < steps; i++) fx.update(g, sensors, T.step);
  return { made: fx.count - before, wrote: JSON.stringify(g.parts.map((p) => ({ ...p, shapes: 0 }))) !== was };
}

// The pixels a list of rectangles covers, as a set of 'x,y', for a picture to be compared with
// where its part is solid.
// The pixels drawn, told apart by what shows at each, the last colour drawn there: `ink`, those
// that show `C.ink`, the outline src/ink.js draws one pixel outside what it outlines; `stuff`, the
// rest; and `stray`, the ink that is not beside stuff, up, down, left or right, which the outline
// never draws (a rectangle's ink is grown by a pixel each of those ways, and no further).
export function apart(rects) {
  const shows = new Map();
  for (const [x, y, w, h, c] of rects) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) shows.set(`${i},${j}`, c);
  const stuff = new Set();
  const ink = new Set();
  for (const [k, c] of shows) (c.toLowerCase() === C.ink.toLowerCase() ? ink : stuff).add(k);
  const stray = [];
  for (const k of ink) {
    const [x, y] = k.split(',').map(Number);
    if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => stuff.has(`${x + dx},${y + dy}`))) stray.push(k);
  }
  return { stuff, ink, stray };
}

export function covered(rects) {
  const out = new Set();
  for (const [x, y, w, h] of rects) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) out.add(`${i},${j}`);
  return out;
}
