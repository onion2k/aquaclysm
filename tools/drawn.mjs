// Holds the drawing to what it promises, with no page and no GPU: `createArt`, `drawBack` and
// `drawFront` are run against a canvas that records every call, through every pose of the
// player and every state of every mechanism, with the camera swept across the whole level.
// It holds that nothing throws, nothing is drawn at a fraction of a pixel or in a colour the
// palette does not have, nothing but rectangles and copies of canvases is drawn, the game is
// never written to, the same states draw the same rectangles, no chance and no wall clock is
// read, and no frame draws more rectangles than the ceiling `DRAW.rectsAFrame` names. And that
// the golden gem is drawn and lit as more than a gem and shown on the readouts and screens once
// found, that a hatch is drawn wherever the tiles have one, and that the lights are gathered as
// far as the post pass lets them reach. And all of that again on a made-up level with two of
// every kind of part, where each is drawn at its own place and lit by its own light.
//
//   node tools/drawn.mjs            every check, pass or fail
//   node tools/drawn.mjs --verbose  the busiest frames, by what was on the screen
import './steady.mjs';
import { readFileSync } from 'node:fs';
import { buildLevel, levelSize, TILE, HATCH, EMPTY, ROCK, sheet, maskOf } from '../src/level.js';
import { createGame, step, raftTop, PROBES } from '../src/game.js';
import { twoOfEverything, move } from './kinds/samples.js';
import { placeOf } from '../src/pictures/place.js';
import { T } from '../src/tuning.js';
import { C, LIQUID } from '../src/palette.js';
import * as drawModule from '../src/draw.js';
import { drawHud, HUD } from '../src/hud.js';
import { createCurtain } from '../src/curtain.js';
import * as KINDS from '../src/parts/index.js';
import { collectLights, LIGHTS, MAX_LIGHTS, LIGHT_FLOATS } from '../src/lights.js';
import * as PICTURES from '../src/pictures/index.js';

const { createArt, drawBack, drawFront } = drawModule;
const DRAW = drawModule.DRAW ?? {};
const VIEW_W = 480;
const VIEW_H = 270;
const verbose = process.argv.includes('--verbose');

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

// The palette as numbers, so a colour is known however it is written: '#rrggbb', or rgba() of a
// palette colour with some of it let through, as glass is drawn.
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)).join(',');
const PALETTE = new Set([...Object.values(C), ...Object.values(LIQUID).flatMap((tones) => Object.values(tones))].map((s) => hex(s.toLowerCase())));
function inPalette(s) {
  if (typeof s !== 'string') return false;
  if (/^#[0-9a-f]{6}$/i.test(s)) return PALETTE.has(hex(s.toLowerCase()));
  const m = /^rgba\((\d+),\s*(\d+),\s*(\d+),\s*(0?\.\d+|1|0)\)$/.exec(s);
  return !!m && PALETTE.has(`${m[1]},${m[2]},${m[3]}`);
}

// Every problem is kept once, by its first sighting, so a broken frame does not flood the report.
const problems = new Map();
const problem = (kind, what) => problems.has(kind) || problems.set(kind, what);

// A canvas that records. Its context has rectangles, copies of other recording canvases, and
// whole-pixel translation, and nothing else: asking it for anything dearer is an error, so a
// drawing that reaches for an arc or a transparency fails here rather than on a phone.
const MARGIN = 32;
// Whether copies are logged beside the rectangles: only where a part's whole picture is compared,
// since a part drawn from sprites changes only in which sprite is copied.
let logImages = false;
const ALLOWED = new Set(['canvas', 'fillStyle', 'fillRect', 'clearRect', 'drawImage', 'save', 'restore', 'translate']);
function recordingCanvas(width = 300, height = 150) {
  const canvas = { width, height, recording: true };
  // `log`, when it is a list, is given every rectangle as [x, y, w, h, colour] on the canvas.
  const state = { tx: 0, ty: 0, stack: [], fillStyle: '#000000', rects: 0, images: 0, sum: 0, onScreen: 0, log: logAll ? [] : null };
  const mix = (...v) => {
    let s = state.sum;
    for (const n of v) s = Math.imul(s ^ (n & 0xffffffff), 16777619) >>> 0;
    state.sum = s;
  };
  const whole = (...v) => v.every((n) => Number.isInteger(n));
  const api = {
    canvas,
    fillRect(x, y, w, h) {
      state.rects++;
      const ax = x + state.tx;
      const ay = y + state.ty;
      if (!whole(ax, ay, w, h)) problem('fraction', `fillRect(${x}, ${y}, ${w}, ${h}) at offset ${state.tx},${state.ty}`);
      if (!(w > 0 && h > 0)) problem('empty', `fillRect(${x}, ${y}, ${w}, ${h})`);
      // Near the screen is anything within a margin of it: a thing cut by the edge spills that far.
      if (ax < width + MARGIN && ay < height + MARGIN && ax + w > -MARGIN && ay + h > -MARGIN) state.onScreen++;
      mix(1, ax, ay, w, h);
      if (state.log) state.log.push([ax, ay, w, h, state.fillStyle]);
      for (let i = 0; i < state.fillStyle.length; i++) mix(state.fillStyle.charCodeAt(i));
    },
    clearRect(x, y, w, h) {
      mix(2, x + state.tx, y + state.ty, w, h);
    },
    drawImage(src, ...a) {
      state.images++;
      if (!src || !src.recording) problem('image', 'drawImage of something that is not a canvas the drawing made');
      if (![2, 4, 8].includes(a.length)) problem('image', `drawImage with ${a.length} numbers`);
      const [dx, dy] = a.length === 8 ? [a[4], a[5]] : [a[0], a[1]];
      if (!whole(...a, dx + state.tx, dy + state.ty)) problem('fraction', `drawImage(${a.join(', ')}) at offset ${state.tx},${state.ty}`);
      if (a.length === 8) {
        const [sx, sy, sw, sh, , , dw, dh] = a;
        if (sw !== dw || sh !== dh) problem('image', `drawImage scaled ${sw}x${sh} to ${dw}x${dh}`);
        if (sx < 0 || sy < 0 || sx + sw > src.width || sy + sh > src.height) problem('image', `drawImage reads outside its source: ${a.join(', ')} of ${src.width}x${src.height}`);
      }
      mix(3, src ? src.width : 0, ...a.map((n) => n | 0), state.tx, state.ty);
      // A copy is logged as the box it lands in and which part of which canvas it was, so that a
      // part drawn from sprites is seen to change when it does.
      if (state.log && logImages) {
        const [w, h] = a.length === 8 ? [a[6], a[7]] : a.length === 4 ? [a[2], a[3]] : [src?.width, src?.height];
        state.log.push([dx + state.tx, dy + state.ty, w, h, `image ${src?.width}x${src?.height}#${stateOf.get(src)?.sum}:${a.length === 8 ? `${a[0]},${a[1]}` : 'all'}`]);
      }
    },
    save() {
      state.stack.push([state.tx, state.ty, state.fillStyle]);
    },
    restore() {
      const s = state.stack.pop();
      if (s) [state.tx, state.ty, state.fillStyle] = s;
    },
    translate(x, y) {
      if (!whole(x, y)) problem('fraction', `translate(${x}, ${y})`);
      state.tx += x;
      state.ty += y;
    },
  };
  const ctx = new Proxy(api, {
    get(t, k) {
      if (k === 'fillStyle') return state.fillStyle;
      if (typeof k === 'string' && !ALLOWED.has(k)) throw new Error(`the drawing asked the canvas for ${k}, which is not a rectangle`);
      return t[k];
    },
    set(t, k, v) {
      if (k !== 'fillStyle') throw new Error(`the drawing set ${String(k)} on the canvas`);
      if (!inPalette(v)) problem('colour', `fillStyle = ${JSON.stringify(v)}`);
      state.fillStyle = String(v);
      return true;
    },
  });
  canvas.getContext = () => ctx;
  stateOf.set(canvas, state);
  return { canvas, ctx, state };
}

// Every canvas's record, by the canvas, so what was painted once onto the level's art can be read
// back; and whether a canvas made now keeps a log of every rectangle from the start.
const stateOf = new WeakMap();
let logAll = false;
globalThis.document = { createElement: (tag) => (tag === 'canvas' ? recordingCanvas().canvas : {}) };

// The drawing may read neither chance nor the wall's clock: the same state must draw the same picture.
const realRandom = Math.random;
const realNow = Date.now;
const realPerf = performance.now.bind(performance);
const forbid = (on) => {
  const noted = (kind, what, real) => () => (problem(kind, what), real());
  Math.random = on ? noted('random', 'Math.random was read while drawing', realRandom) : realRandom;
  Date.now = on ? noted('clock', 'Date.now was read while drawing', realNow) : realNow;
  performance.now = on ? noted('clock', 'performance.now was read while drawing', realPerf) : realPerf;
};

// A snapshot of everything the game holds, typed arrays by a hash of their bytes, so a write
// anywhere in it is seen.
function snapshot(v, seen = new Set()) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v) ?? String(v);
  if (ArrayBuffer.isView(v)) {
    let s = 2166136261;
    for (let i = 0; i < v.length; i++) s = Math.imul(s ^ v[i], 16777619) >>> 0;
    return `[${v.constructor.name} ${v.length} ${s}]`;
  }
  if (seen.has(v)) return '<again>';
  seen.add(v);
  const keys = Object.keys(v).sort();
  return `{${keys.map((k) => `${k}:${snapshot(v[k], seen)}`).join(',')}}`;
}
// Frozen all the way down, so a write throws where it happens, even one that is put back after.
function deepFreeze(v) {
  if (v === null || typeof v !== 'object' || ArrayBuffer.isView(v) || Object.isFrozen(v)) return v;
  Object.freeze(v);
  for (const k of Object.keys(v)) deepFreeze(v[k]);
  return v;
}

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const camOn = (x, y) => ({ x: clamp(Math.round(x - VIEW_W / 2), 0, SIZE.pxW - VIEW_W), y: clamp(Math.round(y - VIEW_H / 2), 0, SIZE.pxH - VIEW_H) });

const back = recordingCanvas(VIEW_W, VIEW_H);
const front = recordingCanvas(VIEW_W, VIEW_H);
const frames = { n: 0, maxRects: 0, maxAt: '', total: 0, busiest: [], maxWaste: 0, wasteAt: '' };

// One frame: the back and the front drawn as main.js draws them, of a frozen copy of the game.
// Returns the sum of what was drawn, and counts the rectangles against the ceiling.
function frame(art, g, cam, label, live = false) {
  const frozen = live ? g : deepFreeze(structuredClone(g));
  const before = snapshot(frozen);
  back.state.rects = front.state.rects = back.state.sum = front.state.sum = 0;
  back.state.onScreen = front.state.onScreen = 0;
  forbid(true);
  try {
    drawBack(back.ctx, art, frozen, cam);
    drawFront(front.ctx, art, frozen, cam);
  } catch (err) {
    problem('throw', `${label}: ${err.stack.split('\n').slice(0, 3).join(' | ')}`);
  } finally {
    forbid(false);
  }
  if (snapshot(frozen) !== before) problem('write', `${label}: the game changed while it was drawn`);
  if (back.state.stack.length || front.state.stack.length) problem('stack', `${label}: a save without its restore`);
  const rects = back.state.rects + front.state.rects;
  const waste = rects - back.state.onScreen - front.state.onScreen;
  if (waste > frames.maxWaste) {
    frames.maxWaste = waste;
    frames.wasteAt = label;
  }
  frames.n++;
  frames.total += rects;
  if (rects > frames.maxRects) {
    frames.maxRects = rects;
    frames.maxAt = label;
  }
  if (verbose) frames.busiest.push([rects, label]);
  return (back.state.sum ^ Math.imul(front.state.sum, 31)) >>> 0;
}

// The made-up states. Each is a function of a fresh game, so a list of them can be drawn twice.
const level = buildLevel();
// The size of the level the checks are made on; the made-up rooms below are the size a level has when it says nothing.
const SIZE = levelSize(level);
const fresh = () => createGame(level);
const states = [];
const at = (x, y) => (g) => Object.assign(g.player, { x, y });

// Every pose: on the ground and in the air, still and running both ways, rising, falling,
// thrusting or not, in and out of the water, with every amount of fuel, at off-pixel places,
// and at many moments of the clock, so the blinks, breaths and run frames all come round.
const spots = [
  [48.37, 434],
  [250, 434.5],
  [600.6, 300.2],
  [1290, 218],
];
let k = 0;
for (const onGround of [true, false])
  for (const vx of [-85, -30, 0, 30, 85])
    for (const vy of onGround ? [0] : [-105, -40, 0, 60, 280])
      for (const thrusting of [false, true])
        for (const swimming of [false, true])
          for (const fuel of [0, 0.15, 0.5, 1]) {
            const [x, y] = spots[k % spots.length];
            const time = 0.37 * k;
            const walk = onGround && Math.abs(vx) > 10 ? (k * 0.61) % 12 : 0;
            const wet = swimming ? 0.6 + (k % 3) * 0.2 : k % 4 === 0 ? 0.3 : 0;
            const facing = vx < 0 || (vx === 0 && k % 2) ? -1 : 1;
            k++;
            states.push([`player ${JSON.stringify({ onGround, vx, vy, thrusting, swimming, fuel })}`, (g) => {
              Object.assign(g.player, { x, y, vx, vy, onGround, thrusting, swimming, fuel, walk, wet, facing });
              g.time = time;
            }]);
          }

// A landing, a step at a time, so a squash worked out from the drawing's own memory is drawn.
for (let i = 0; i < 40; i++) {
  states.push([`landing step ${i}`, (g) => {
    const airborne = i < 20;
    Object.assign(g.player, { x: 250, y: airborne ? 300 + i * 6 : 434, vx: 20, vy: airborne ? 40 + i * 12 : 0, onGround: !airborne, walk: 0 });
    g.time = 10 + i * T.step;
  }]);
}

// Every mechanism through its travel, with the camera on it, each set on the parts by their ids
// as the game would have them: a valve and the tank it opens, a driver and what it drives.
const byKind = (g, kind) => g.parts.filter((p) => p.kind === kind);
const valve = (g, i, spin) => {
  Object.assign(g.byId[`valve${i + 1}`], { open: spin > 0, spin, out: spin > 0 ? 1 : 0 });
  Object.assign(g.byId[`tank${i + 1}`], { open: spin > 0, out: spin > 0 ? 1 : 0 });
};
const parts = Object.fromEntries(level.parts.map((p) => [p.id, p]));
const sweep = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
for (const f of sweep(12)) {
  states.push([`bucket ${f.toFixed(2)}`, (g) => {
    Object.assign(g.byId.bucket, { fill: f, full: f >= 1, dy: parts.bucket.drop * f, out: f });
    Object.assign(g.byId.gate, { open: f, out: f });
    valve(g, 0, f);
    g.time = 20 + f * 3;
    at((parts.bucket.x + 2) * TILE, parts.bucket.y * TILE)(g);
  }]);
  states.push([`lift ${f.toFixed(2)}`, (g) => {
    Object.assign(g.byId.lift, { rise: parts.lift.travel * f, charge: f, out: f });
    g.byId.well.out = f;
    valve(g, 1, f > 0.3 ? 1 : 0);
    g.time = 30 + f * 4;
    at(parts.lift.x * TILE + 10, parts.lift.y * TILE - g.byId.lift.rise - T.playerH)(g);
  }]);
  states.push([`wheel ${f.toFixed(2)}`, (g) => {
    Object.assign(g.byId.wheel, { angle: f * 9.7, omega: f * 9, progress: f, out: f });
    Object.assign(g.byId.door, { open: f, out: f });
    valve(g, 2, f > 0 ? 1 : 0);
    g.time = 40 + f * 5;
    at(parts.wheel.cx - 60, parts.wheel.cy)(g);
  }]);
}
for (const [i, v] of level.parts.filter((p) => p.kind === 'valve').entries()) {
  for (const spin of [0, 0.3, 0.7, 1]) {
    states.push([`valve ${i} spin ${spin}`, (g) => {
      valve(g, i, spin);
      g.time = 50 + i + spin;
      at(v.x - 30, v.y)(g);
    }]);
  }
}
// Gems and sprouts in every state, and the exit won and not.
for (const n of [0, 0.3, 0.7, 1]) {
  states.push([`things ${n}`, (g) => {
    const gems = byKind(g, 'gem');
    gems.forEach((gem, i) => Object.assign(gem, { taken: i / gems.length < n, out: i / gems.length < n ? 1 : 0 }));
    byKind(g, 'sprout').forEach((s) => Object.assign(s, { water: n, open: n >= 1, out: n >= 1 ? 1 : 0 }));
    g.won = n >= 1;
    g.time = 60 + n;
  }]);
}
// The golden gem close up, and the player passing through the hatch both ways, and beside it.
states.push(['the golden gem', (g) => {
  const gold = byKind(g, 'gem').find((m) => m.gold);
  g.time = 65.3;
  at(gold.x + 30, gold.y - 4)(g);
}]);
for (const [dx, vx] of [[-30, 0], [-4, -60], [0, 60], [4, 0], [30, 0]]) {
  states.push([`the hatch with the player at ${dx}`, (g) => {
    const i = level.tiles.indexOf(HATCH);
    Object.assign(g.player, { x: (i % SIZE.w) * TILE + dx, y: (Math.floor(i / SIZE.w) + 3) * TILE - T.playerH, vx, onGround: true });
    g.time = 66 + dx / 100;
  }]);
}

// Rafts: level one's, and made-up ones, wide and narrow, at off-pixel heights, each a part of a
// level made for them.
const vessel = { x: 120, y: 30, w: 8, h: 10 };
const rafty = { ...level, parts: [...level.parts, ...[[950, 40, 8], [1010.5, 12, 6], [260, 64, 10]].map(([x, w, h], i) => ({ kind: 'raft', id: `made-up raft ${i}`, x, y: 400, w, h, travel: 40, vessel }))] };
for (const y of [300, 301.3, 333.75]) {
  states.push([`rafts at ${y}`, (g) => {
    const [a, b, c] = byKind(g, 'raft').slice(1);
    Object.assign(a, { y });
    Object.assign(b, { y: y - 20 });
    Object.assign(c, { y: 400 });
    Object.assign(g.byId.raft, { rise: g.byId.raft.rest.travel, y: raftTop(g.byId.raft.rest, g.byId.raft.rest.travel), out: 1 });
    g.time = 70 + y / 100;
    at(970, y - 40)(g);
  }, rafty]);
}

// The camera swept over the whole level, a screen at a time and off the grid, with a busy game.
const busy = (g) => {
  byKind(g, 'valve').forEach((v, i) => valve(g, i, i % 2 === 0 ? 0.5 : 0));
  Object.assign(g.byId.bucket, { dy: parts.bucket.drop / 2, out: 0.5 });
  Object.assign(g.byId.lift, { rise: parts.lift.travel / 3, charge: 0.5, out: 1 / 3 });
  g.byId.well.out = 0.5;
  g.byId.wheel.angle = 2.2;
  const r = g.byId.raft;
  Object.assign(r, { rise: r.rest.travel / 2, y: raftTop(r.rest, r.rest.travel / 2), out: 0.5 });
};

// Draws a list of states from a fresh art, and gives the sum of every frame in order. A state
// that names a level of its own is drawn from a game of it, with an art of it.
function run(list, label) {
  const arts = new Map([[level, createArt(level)]]);
  const sums = [];
  for (const [name, set, lv = level] of list) {
    if (!arts.has(lv)) arts.set(lv, createArt(lv));
    const art = arts.get(lv);
    const g = createGame(lv);
    set(g);
    const p = g.player;
    sums.push(frame(art, g, camOn(p.x, p.y), `${label}: ${name}`));
  }
  for (let y = 0; y <= SIZE.pxH - VIEW_H; y += 97) {
    for (let x = 0; x <= SIZE.pxW - VIEW_W; x += 113) {
      const g = fresh();
      busy(g);
      const art = arts.get(level);
      g.time = 80 + x / 100;
      sums.push(frame(art, g, { x, y }, `${label}: camera at ${x},${y}`));
    }
  }
  return sums;
}

let artThrew = '';
try {
  forbid(true);
  createArt(level);
} catch (err) {
  artThrew = err.stack.split('\n').slice(0, 3).join(' | ');
} finally {
  forbid(false);
}
check('createArt paints the level without throwing', !artThrew, artThrew);

const first = run(states, 'first');
const second = run(states, 'second');

// Made-up levels with two of every kind there is, one in each half, each in a room of its own,
// built from what each kind says a made-up one of it looks like (tools/kinds/samples.js): a new
// kind is drawn here as soon as it says, and this file is not told of it. A part's place is its
// room, which holds what it is wired to as well.
const levels = twoOfEverything();
const allKinds = Object.keys(KINDS);
const span = (p, lv) => {
  const r = lv.roomOf[p.id];
  return [r.x0 - TILE, r.x1 + TILE];
};
const middle = (p, lv) => {
  const r = lv.roomOf[p.id];
  return [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2];
};

// Everything drawn of a frame, back and front, in level pixels, as [x, y, w, h, colour].
function drawnOf(art, g, cam) {
  back.state.log = [];
  front.state.log = [];
  logImages = true;
  frame(art, g, cam, 'two of everything');
  logImages = false;
  const log = [...back.state.log, ...front.state.log].map(([x, y, w, h, c]) => [x + cam.x, y + cam.y, w, h, c]);
  back.state.log = front.state.log = null;
  return log;
}
const keyOf = (r) => r.join();
// The rectangles in one list that are not in the other, both ways.
function unlike(a, b) {
  const count = (list) => list.reduce((m, r) => m.set(keyOf(r), (m.get(keyOf(r)) ?? 0) + 1), new Map());
  const ca = count(a);
  const cb = count(b);
  const out = [];
  for (const r of [...a, ...b]) {
    const k = keyOf(r);
    if ((ca.get(k) ?? 0) !== (cb.get(k) ?? 0)) out.push(r);
  }
  return out;
}

// The made-up level, as it starts and with every part moved, with the camera swept over it,
// held to all the same as level one is.
for (const twos of levels) {
  const art = createArt(twos);
  for (const moved of [false, true])
    for (let y = 0; y <= SIZE.pxH - VIEW_H; y += 121)
      for (let x = 0; x <= SIZE.pxW - VIEW_W; x += 160) {
        const g = createGame(twos);
        if (moved) for (const q of g.parts) move(twos, q);
        g.time = 90 + x / 100 + y / 1000;
        frame(art, g, { x, y }, `${twos.id}${moved ? ', moved' : ''}: camera at ${x},${y}`);
      }
}
{
  const sampled = new Set(levels.flatMap((lv) => lv.rooms.map((r) => r.kind)));
  const missing = allKinds.filter((k) => !sampled.has(k));
  check('every kind there is says what a made-up one looks like, and is in the levels of every kind', !missing.length, missing.length ? `no sample: ${missing.join(', ')}` : `${sampled.size} kinds in ${levels.length} level${levels.length > 1 ? 's' : ''}`);
}
check('nothing throws while drawing', !problems.has('throw'), problems.get('throw'));
check('every rectangle and copy is at whole pixels', !problems.has('fraction'), problems.get('fraction'));
check('nothing empty is drawn', !problems.has('empty'), problems.get('empty'));
check('every colour is the palette', !problems.has('colour'), problems.get('colour'));
{
  const keysOf = new Map();
  for (const [k, v] of Object.entries(C)) keysOf.set(v.toLowerCase(), [...(keysOf.get(v.toLowerCase()) ?? []), k]);
  const doubled = [...keysOf.values()].filter((ks) => ks.length > 1).map((ks) => ks.join(' = '));
  check('no two keys of the palette are one colour', !doubled.length, doubled.length ? doubled.join('; ') : `${Object.keys(C).length} keys`);
}
check('images are copies of canvases the drawing made, unscaled and inside them', !problems.has('image'), problems.get('image'));
check('every save has its restore', !problems.has('stack'), problems.get('stack'));
check('the game is never written to', !problems.has('write'), problems.get('write'));
check('no chance and no wall clock is read', !problems.has('random') && !problems.has('clock'), problems.get('random') || problems.get('clock'));
const differ = first.findIndex((s, i) => s !== second[i]);
check('the same states draw the same rectangles', differ < 0 && first.length === second.length, differ < 0 ? `${first.length} frames` : `frame ${differ} differs`);

// The same state drawn twice running is the same picture: what the drawing remembers moves
// only when the game's clock does.
{
  const art = createArt(level);
  const g = fresh();
  Object.assign(g.player, { onGround: false, vy: 200, y: 300 });
  g.time = 5;
  frame(art, g, camOn(g.player.x, g.player.y), 'twice');
  Object.assign(g.player, { onGround: true, vy: 0, y: 434 });
  g.time = 5 + T.step;
  const a = frame(art, g, camOn(g.player.x, g.player.y), 'twice');
  const b = frame(art, g, camOn(g.player.x, g.player.y), 'twice');
  check('a state drawn twice running draws the same twice', a === b);
}

// Different states draw differently: a check that the recording sees the drawing at all, and
// that the player's poses and the mechanisms' states are not all one picture.
{
  const distinct = new Set(first.slice(0, states.length)).size;
  check('the states draw many different pictures', distinct > states.length * 0.8, `${distinct} pictures of ${states.length} states`);
}

// The golden gem and the hatch, each drawn as what it is, each looked at on the front canvas with
// the camera on it: what lands inside a box of the level is what is drawn of the thing there.
const inBox = (log, cam, x0, y0, x1, y1) => log.filter(([x, y, w, h]) => x + cam.x < x1 && x + w + cam.x > x0 && y + cam.y < y1 && y + h + cam.y > y0);
function frontLog(art, g, cam) {
  front.state.log = [];
  frame(art, g, cam, 'looked at');
  const log = front.state.log;
  front.state.log = null;
  return log;
}
{
  const art = createArt(level);
  const gold = level.parts.find((m) => m.kind === 'gem' && m.gold);
  // Every gem is taken but the one looked at, which is golden or plain; the player is out of the way.
  const look = (golden, taken = false) => {
    const g = fresh();
    byKind(g, 'gem').forEach((m) => (m.taken = m.x !== gold.x || m.y !== gold.y || taken));
    byKind(g, 'gem').forEach((m) => m.x === gold.x && m.y === gold.y && (m.gold = golden));
    g.time = 3.3;
    at(gold.x + 200, gold.y + 200)(g);
    const cam = camOn(gold.x, gold.y);
    return inBox(frontLog(art, g, cam), cam, gold.x - 10, gold.y - 12, gold.x + 10, gold.y + 12);
  };
  const plain = look(false);
  const golden = look(true);
  const colours = (log) => new Set(log.map((r) => r[4]));
  check('the golden gem is drawn in gold, where a plain gem is not', golden.length > 0 && colours(golden).has(C.yellow) && colours(golden).has(C.orange) && !colours(plain).has(C.yellow), `${golden.length} rectangles in ${[...colours(golden)].join(' ')}`);
  check('and once taken it is not drawn', look(true, true).length === 0);

  // Its light: warmer than a gem's, its own, and out once it is taken.
  const lightOf = (golden, taken) => {
    const g = fresh();
    byKind(g, 'gem').forEach((m) => (m.taken = m.x !== gold.x || m.y !== gold.y || taken));
    byKind(g, 'gem').forEach((m) => m.x === gold.x && m.y === gold.y && (m.gold = golden));
    const out = new Float32Array(MAX_LIGHTS * LIGHT_FLOATS);
    const n = collectLights(g, { view: { x: gold.x - 240, y: gold.y - 135, w: 480, h: 270 } }, out);
    for (let i = 0; i < n; i++) if (out[i * LIGHT_FLOATS] === gold.x && out[i * LIGHT_FLOATS + 1] === gold.y) return [...out.slice(i * LIGHT_FLOATS, (i + 1) * LIGHT_FLOATS)];
    return null;
  };
  const warm = lightOf(true, false);
  const cold = lightOf(false, false);
  check('the golden gem gives a warmer light of its own', !!warm && !!cold && warm[4] > warm[6] && cold[4] < cold[6] && warm[2] >= cold[2], `gold ${warm?.slice(2, 7).map((v) => v.toFixed(2))}, gem ${cold?.slice(2, 7).map((v) => v.toFixed(2))}`);
  check('and it goes out when the gem is taken', lightOf(true, true) === null);
}
// The player is the title's character, and so is the figure on the wall: brown hair, a face, goggles with a blue lens, a
// steel top and leather on the hands and feet. The white suit they wore is gone, but for the glint on the lens. What is drawn
// of the player is what a frame with them at a place has that a frame with them nowhere has not.
{
  const art = createArt(level);
  const spot = { x: 250, y: 300 };
  const cam = camOn(spot.x, spot.y);
  const drawnWith = (player) => {
    const g = fresh();
    g.time = 1;
    Object.assign(g.player, { vx: 0, vy: 0, onGround: true, thrusting: false, swimming: false, facing: 1 }, player);
    return frontLog(art, g, cam);
  };
  const without = drawnWith({ x: -1000, y: -1000 });
  const poses = { standing: {}, walking: { vx: 60, walk: 2 }, flying: { onGround: false, thrusting: true, vy: -60 }, falling: { onGround: false, vy: 200 }, swimming: { swimming: true }, 'facing left': { facing: -1 } };
  const wears = [C.hair, C.skin, C.sky, C.steel, C.leather];
  const short = [];
  let whitest = 0;
  for (const [name, pose] of Object.entries(poses)) {
    const drawn = unlike(drawnWith({ ...spot, ...pose }), without);
    const colours = new Set(drawn.map((r) => r[4]));
    const lacks = wears.filter((c) => c === undefined || !colours.has(c));
    if (lacks.length || !drawn.length) short.push(`${name} lacks ${lacks.length} of ${wears.length}`);
    // A flame has a white root, so the white of a flight is not counted.
    if (!pose.thrusting) whitest = Math.max(whitest, drawn.filter((r) => r[4] === C.white).reduce((n, r) => n + r[2] * r[3], 0));
  }
  check("the player is drawn as the title's character in every pose: hair, a face, a blue lens, a steel top, leather", !short.length, short.join('; '));
  check('and wears no white suit: a glint on the lens and no more', whitest <= 1, `${whitest} white pixels at the most`);
  // The wall's pictures show the same figure. Level one's are looked at one by one, at each of their moves.
  const murals = level.parts.filter((m) => m.kind === 'mural');
  let figures = 0;
  const suited = [];
  for (const m of murals) {
    const mcam = camOn(m.x, m.y);
    const seenIn = new Set();
    for (let k = 0; k < 12; k++) {
      const g = fresh();
      g.time = 0.2 + k * 0.31;
      Object.assign(g.player, { x: -1000, y: -1000 });
      for (const r of inBox(drawnOf(art, g, mcam), { x: 0, y: 0 }, m.x - 4, m.y - 4, m.x + 64, m.y + 48)) seenIn.add(r[4]);
    }
    if (C.hair !== undefined && seenIn.has(C.hair) && seenIn.has(C.skin)) figures++;
    if (seenIn.has(C.red) && seenIn.has(C.white) && !seenIn.has(C.hair) && m.show !== 'valve') suited.push(m.id);
  }
  check("the figure in the wall's pictures is the same character", figures >= 2, `${figures} of ${murals.length} pictures show hair and a face${suited.length ? `; still in the suit: ${suited.join(', ')}` : ''}`);
}
{
  // Each run of hatch tiles, from the level's own tiles.
  const runs = (lv) => {
    const out = [];
    lv.tiles.forEach((t, i) => t === HATCH && lv.tiles[i - SIZE.w] !== HATCH && out.push({ x: (i % SIZE.w) * TILE, y: Math.floor(i / SIZE.w) * TILE }));
    for (const r of out) for (r.h = 0; lv.tiles[(r.y / TILE + r.h / TILE) * SIZE.w + r.x / TILE] === HATCH; r.h += TILE);
    return out;
  };
  const drawnAt = (lv, r, player, top = r.h) => {
    const art = createArt(lv);
    const g = createGame(lv);
    Object.assign(g.player, player ?? { x: r.x + 200, y: r.y - 120 });
    g.time = 4.1;
    const cam = camOn(r.x, r.y);
    // In level pixels, so that one tile of it can be asked about without the camera.
    return inBox(frontLog(art, g, cam), cam, r.x, r.y, r.x + TILE, r.y + top).map(([x, y, w, h, c]) => [x + cam.x, y + cam.y, w, h, c]);
  };
  const here = runs(level);
  const everyTile = here.every((r) => {
    const log = drawnAt(level, r);
    for (let y = r.y; y < r.y + r.h; y += TILE) if (!inBox(log, { x: 0, y: 0 }, r.x, y, r.x + TILE, y + TILE).length) return false;
    return log.length > 0;
  });
  check('a hatch is drawn on every hatch tile', here.length > 0 && everyTile, `${here.length} hatch${here.length === 1 ? '' : 's'}, ${here.map((r) => r.h / TILE).join(',')} tiles tall`);
  // The same hatch moved to an open place in the first chamber: it is drawn where its tiles are.
  const moved = { ...level, tiles: Uint8Array.from(level.tiles, (t) => (t === HATCH ? EMPTY : t)) };
  for (let ty = 44; ty < 47; ty++) moved.tiles[ty * SIZE.w + 24] = HATCH;
  const [there] = runs(moved);
  check('it is drawn from the tiles, wherever they are', there && drawnAt(moved, there).length > 0 && drawnAt(moved, here[0]).length === 0);
  const r = here[0];
  // Only the hatch's top is compared, over the player's head, so the player is not what differs.
  const over = r.h - T.playerH;
  const shut = drawnAt(level, r, { x: r.x + 60, y: r.y + r.h - T.playerH, vx: 0 }, over);
  const pushed = drawnAt(level, r, { x: r.x - 3, y: r.y + r.h - T.playerH, vx: -60, facing: -1 }, over);
  const key = (log) => log.map((q) => q.join()).join('|');
  check('a hatch swings aside for the player going through it', key(shut) !== key(pushed));
}

// The wall lanterns flicker by the picture's clock, which runs on the title where the game's
// stands still; and a drawing handed no clock takes the game's, as the tools' drawings are.
{
  const lamp = level.parts.find((p) => p.kind === 'lamp');
  const cam = camOn(lamp.x, lamp.y);
  const art = createArt(level);
  const flame = (time, clock) => {
    const g = fresh();
    g.time = time;
    back.state.log = [];
    drawBack(back.ctx, art, g, clock === undefined ? cam : { ...cam, clock });
    const at = back.state.log.filter((q) => q[4] === C.white && q[0] === Math.round(lamp.x) - cam.x && q[2] === 1 && q[3] === 2).map((q) => q[1]);
    back.state.log = null;
    return at.join();
  };
  const moments = Array.from({ length: 15 }, (_, i) => i / 14);
  const byClock = new Set(moments.map((t) => flame(0, t)));
  const byGame = new Set(moments.map((t) => flame(t, 0)));
  check("a lantern flickers by the picture's clock with the game's standing still", byClock.size >= 2 && !byClock.has(''), [...byClock].join(' and '));
  check("and not by the game's with the picture's standing still", byGame.size === 1, [...byGame].join(' and '));
  check("handed no clock, the drawing takes the game's", moments.every((t) => flame(t) === flame(t, t)));
}

// The readouts and the cleared screen say when the golden gem is held and found. The title does
// not: its level buttons show a number, a name, a padlock, a medal and a best clock, and nothing else.
{
  const SPLITS = level.splits;
  const hud = recordingCanvas(VIEW_W, VIEW_H);
  const best = (gold) => ({ time: 140.2, gems: 9, blooms: 3, splits: SPLITS.map(() => null), gold });
  const run = (gold) => ({ time: 140.2, gems: 9, blooms: 3, totals: { gems: 16, blooms: 4 }, splits: SPLITS.map(() => null), prev: best(false), quicker: true, medal: 'silver', next: null, ghost: false, gold });
  const ui = (state, gold) => ({ state, clock: 3, since: 3, ready: true, touch: false, muted: false, full: false, best: best(gold), medal: 'silver', totals: { gems: 16, blooms: 4 }, reach: 'gold', split: null, splits: SPLITS.map(() => null), against: SPLITS.map(() => null), run: run(gold) });
  const drawn = (state, gold) => {
    const g = fresh();
    // Held or not, the gems taken are the same nine: only the golden one is among them or not.
    byKind(g, 'gem').forEach((m, i) => (m.taken = m.gold ? gold : i < 9));
    hud.state.log = [];
    drawHud(hud.ctx, g, ui(state, gold));
    const n = hud.state.log.filter((q) => q[4] === C.yellow || q[4] === C.orange).length;
    hud.state.log = null;
    return n;
  };
  for (const state of ['playing', 'cleared']) {
    const without = drawn(state, false);
    const withGold = drawn(state, true);
    check(`the ${state === 'playing' ? 'readouts say' : state + ' screen says'} the golden gem is ${state === 'playing' ? 'held' : 'found'}`, withGold > without && !problems.has('colour'), `${without} gold rectangles without it, ${withGold} with`);
  }
}

// NOTED, said for a moment once the server has kept a note: whole rectangles in the palette's colours, under the splits' row, for HUD.notedFor
// seconds of the shell's clock and in play and under the pause only, and a small cost to the frame.
{
  const hud = recordingCanvas(VIEW_W, VIEW_H);
  const SPLITS = level.splits;
  const ui = (state, clock, noted) => ({ state, clock, since: 3, ready: true, touch: false, muted: false, full: false, best: { time: null, gems: 0, blooms: 0, splits: [], gold: false }, medal: null, totals: { gems: 16, blooms: 4 }, reach: 'gold', split: null, splits: SPLITS.map(() => null), against: [], run: null, noted });
  const drawn = (u) => {
    const before = problems.size;
    hud.state.log = [];
    drawHud(hud.ctx, fresh(), u);
    const log = hud.state.log;
    hud.state.log = null;
    return { log, fresh: problems.size === before };
  };
  const under = (log) => log.filter(([, y]) => y >= HUD.notedY);
  const none = drawn(ui('playing', 10, null));
  const shown = drawn(ui('playing', 3 + HUD.notedFor - 0.1, { n: 3, since: 3 }));
  const late = drawn(ui('playing', 3 + HUD.notedFor + 0.1, { n: 3, since: 3 }));
  const paused = drawn(ui('paused', 3.5, { n: 3, since: 3 }));
  const cleared = drawn(ui('cleared', 3.5, { n: 3, since: 3 }));
  const one = drawn(ui('playing', 3.5, { n: 1, since: 3 }));
  check('a note kept is said under the readouts as whole rectangles in the palette: lime, from the plate down', shown.fresh && under(shown.log).length > 8 && under(shown.log).some(([, , , , c]) => c === C.lime) && under(none.log).length === 0, `${under(shown.log).length} rectangles under row ${HUD.notedY}, ${under(none.log).length} with none`);
  check('and it is said for HUD.notedFor seconds, not after', JSON.stringify(late.log) === JSON.stringify(none.log) && under(late.log).length === 0);
  check('under the pause too, and not on the cleared screen', under(paused.log).length > 8 && under(cleared.log).length === 0);
  check("and its number is the note's: NOTED 1 is not NOTED 3, and the same twice is the same", JSON.stringify(one.log) !== JSON.stringify(shown.log) && JSON.stringify(drawn(ui('playing', 3.5, { n: 3, since: 3 })).log) === JSON.stringify(drawn(ui('playing', 3.5, { n: 3, since: 3 })).log));
  check('it costs the frame 70 rectangles at the most, for a second and a half', shown.log.length - none.log.length <= 70, `${shown.log.length - none.log.length} more rectangles`);
}

// The cleared screen's NEXT: there, and to be pressed, when the next level is open; shut, with its
// padlock and nothing to press, when it is not; and not there at all on the last level.
{
  const hud = recordingCanvas(VIEW_W, VIEW_H);
  const run = { time: 40.2, gems: 3, blooms: 1, totals: { gems: 16, blooms: 4 }, splits: [], prev: { time: null, splits: [] }, quicker: true, medal: 'gold', next: null, ghost: false, gold: false, opened: null };
  const ui = (onward, nextOpen) => ({ state: 'cleared', clock: 3, since: 3, ready: true, touch: false, muted: false, full: false, best: { time: 40.2 }, medal: 'gold', totals: { gems: 16, blooms: 4 }, reach: 'gold', split: null, splits: [], against: [], run, onward, nextOpen });
  // What it gives to be pressed, and how many pixels of the padlock's keyhole (night, inside the
  // NEXT button) it drew.
  const drawn = (onward, nextOpen) => {
    hud.state.log = [];
    const on = drawHud(hud.ctx, fresh(), ui(onward, nextOpen)).map((t) => t.on);
    const x0 = Math.round((VIEW_W - (HUD.nextW + 2 * HUD.againW + 2 * HUD.clearGap)) / 2);
    const y0 = HUD.panelY + HUD.panelH - HUD.clearH - 8;
    const hole = hud.state.log.filter(([x, y, , , c]) => c === C.night && x >= x0 && x < x0 + HUD.nextW && y >= y0 && y < y0 + HUD.clearH).length;
    hud.state.log = null;
    return { on: on.join(), hole };
  };
  const open = drawn('Coldstore', true);
  const shut = drawn('Coldstore', false);
  const last = drawn(null, false);
  check('the cleared screen offers NEXT when the next level is open', open.on === 'next,again,menu' && open.hole === 0, JSON.stringify(open));
  check('and draws it shut, with its padlock and nothing to press, when it is not', shut.on === 'again,menu' && shut.hole > 0, JSON.stringify(shut));
  check('and leaves it out on the last level', last.on === 'again,menu' && last.hole === 0, JSON.stringify(last));
}

// The ending: the curtain's screen and the last screen. Each draws only rectangles of its canvas's kind, in the
// palette's colours, whole and none empty, with no readouts under it, at the start, the middle and the end of the
// scroll; SKIP is there to be pressed when the shell takes it and not before; the last screen's buttons are the
// cleared panel's own row; and the ordinary cleared panel is the drawing it was.
{
  const hud = recordingCanvas(VIEW_W, VIEW_H);
  const SPLITS = level.splits;
  const NAMES = ['Floodgate', 'Undertow', 'Coldstore', 'Dyeworks', 'Spillway', 'Counterweight', 'Greenhouse', 'Confluence', 'Glacier', 'Tidewater', 'Ballast', 'Hoist', 'Junction', 'Reservoir', 'Sluice'];
  const medals = ['gold', 'silver', 'bronze', null];
  const list = NAMES.map((name, i) => ({ name, time: i === 7 ? null : 60 + i * 13.7, medal: medals[i % 4], open: true }));
  const chosen = NAMES.length - 1;
  const run = (last) => ({ time: 612.4, gems: 11, blooms: 3, totals: { gems: 13, blooms: 3 }, splits: [], prev: { time: 700.1, splits: [] }, quicker: true, medal: 'silver', next: null, ghost: false, gold: false, opened: null, ...(last ? { last } : {}) });
  const whole = { sum: { time: 5862.6, cleared: NAMES.length, of: NAMES.length }, gems: { got: 201, of: 214 }, blooms: { got: 49, of: 49 }, golden: { got: 11, of: 15 }, medals: { got: 5, of: 15 } };
  const gap = { ...whole, sum: { ...whole.sum, cleared: NAMES.length - 1 }, golden: { got: 0, of: 0 } };
  const base = { clock: 3, touch: false, muted: false, full: false, best: { time: 612.4 }, medal: 'silver', totals: { gems: 13, blooms: 3 }, reach: 'gold', split: null, splits: [], against: [], list, chosen, onward: null, nextOpen: false };
  const curtainUi = (t, ready, touch = false) => {
    const cur = createCurtain({ from: { x: 0, y: 100 }, to: { x: 0, y: 0 }, size: SIZE, view: { w: VIEW_W, h: VIEW_H }, lines: list.length });
    return { ...base, touch, state: 'curtain', since: t, ready, curtain: { t, of: cur.of, scroll: cur.scroll(t) }, run: run(null) };
  };
  const lastUi = (extra = {}, last = whole) => ({ ...base, state: 'cleared', since: 3, ready: true, run: run(last), ...extra });
  const draw = (ui) => {
    hud.state.log = [];
    hud.state.problems = null;
    const before = problems.size;
    const on = drawHud(hud.ctx, fresh(), ui);
    const log = hud.state.log;
    hud.state.log = null;
    return { on, log, fresh: problems.size === before };
  };
  // In-play readouts are plates at the top left, a tank of fuel and a clock: what stands in the first rows.
  const readoutPlates = (log) => log.filter(([x, y, , h, c]) => y === 5 && h === 9 && c === C.night && x < 200).length;
  const one = createCurtain({ from: { x: 0, y: 100 }, to: { x: 0, y: 0 }, size: SIZE, view: { w: VIEW_W, h: VIEW_H }, lines: list.length });
  const moments = { start: 0, middle: one.of / 2, end: one.of };
  const plain = draw({ ...base, state: 'playing', since: 3, ready: true, run: null });
  check('the readouts of play have plates to look for', readoutPlates(plain.log) >= 3, `${readoutPlates(plain.log)} plates`);
  for (const [name, t] of Object.entries(moments)) {
    const d = draw(curtainUi(t, true));
    check(`the curtain at the ${name} of the scroll draws rectangles in the palette, whole and none empty, with no readouts under it`, d.log.length > (name === 'start' ? 1 : 20) && d.fresh && readoutPlates(d.log) === 0, `${d.log.length} rectangles${d.fresh ? '' : ', and a problem was recorded'}`);
    const lines = d.log.filter(([x, , , , c]) => x >= HUD.curtainX && c === C.white).length;
    check(`and the list is in it at the ${name}, once it has come in`, (name === 'start' ? true : lines > 0), `${lines} white`);
  }
  // The scroll is the list's: the last line is in the middle of the column at its end, and the first is off the screen.
  const end = draw(curtainUi(one.of, true));
  const midY = Math.round(VIEW_H / 2);
  const lastName = end.log.filter(([x, y, , , c]) => x > HUD.curtainX && c === C.yellow && y >= midY - 4 && y < midY + 14).length;
  check("at the end of the scroll the last line (this run's) is lit at the middle of the column", lastName > 0, `${lastName} lit rectangles there`);
  // The bands: opaque, sliding in, so at the very start they are out of the screen and by a second they are in.
  const first = draw(curtainUi(0, false));
  const later = draw(curtainUi(HUD.bandTime + 0.1, false));
  const band = (log, y, h) => log.some(([x, yy, w, hh, c]) => x === 0 && yy === y && w === VIEW_W && hh === h && c === C.pitch);
  check('the bands are opaque, out of the screen at the start of the curtain and across it once they have slid in', !band(first.log, VIEW_H - HUD.bandFoot, HUD.bandFoot) && band(later.log, VIEW_H - HUD.bandFoot, HUD.bandFoot) && band(later.log, 0, HUD.bandTop));
  // SKIP: dim, and not to be pressed, until the shell takes it.
  const notYet = draw(curtainUi(one.of / 2, false));
  const ready = draw(curtainUi(one.of / 2, true));
  const target = ready.on.find((t) => t.on === 'skip');
  check('SKIP is not a target before the shell takes it, and is the only one once it does', notYet.on.length === 0 && ready.on.length === 1 && !!target, JSON.stringify(ready.on));
  check('its target is 38 pixels tall or more, whole, and inside the lower band', target && target.h >= 38 && target.w >= 38 && target.y >= VIEW_H - HUD.bandFoot - HUD.reach && target.y + target.h <= VIEW_H + HUD.reach && [target.x, target.y, target.w, target.h].every(Number.isInteger), JSON.stringify(target));
  check('SKIP is dim before and lit after: the two drawings differ', JSON.stringify(notYet.log) !== JSON.stringify(ready.log));
  const touched = draw(curtainUi(one.of / 2, true, true));
  check('on a phone it says no key, and still has its target', touched.on.length === 1 && touched.log.length < ready.log.length);

  // The last screen.
  const all = draw(lastUi());
  const missing = draw(lastUi({}, gap));
  check('the last screen, all cleared and with a level missing, draws only what its canvas allows, with no readouts under it', all.fresh && missing.fresh && all.log.length > 40 && missing.log.length > 40 && readoutPlates(all.log) === 0 && readoutPlates(missing.log) === 0, `${all.log.length} and ${missing.log.length} rectangles`);
  check('and every rectangle of it is on the screen', [all, missing].every((d) => d.log.every(([x, y, w, h]) => x >= 0 && y >= 0 && x + w <= VIEW_W && y + h <= VIEW_H)));
  check('its buttons are the last level\'s: AGAIN and MENU, and it has no NEXT', all.on.map((t) => t.on).join() === 'again,menu' && missing.on.map((t) => t.on).join() === 'again,menu', all.on.map((t) => t.on).join());
  const onward = draw(lastUi({ onward: 'Coldstore', nextOpen: true }));
  check('and with a level after it they are NEXT, AGAIN and MENU, as the cleared panel has them', onward.on.map((t) => t.on).join() === 'next,again,menu', onward.on.map((t) => t.on).join());
  const waiting = draw(lastUi({ ready: false }));
  check('and are not targets until the shell takes them', waiting.on.length === 0);
  const panel = draw({ ...base, state: 'cleared', since: 3, ready: true, run: run(null) });
  check('the ordinary cleared panel still has its two buttons, and no readouts of play are taken from it', panel.on.map((t) => t.on).join() === 'again,menu');
  check('a gap in the levels is said, and the whole is said otherwise: the two drawings differ', JSON.stringify(all.log) !== JSON.stringify(missing.log));
  // A level cleared with no medal and a level never cleared are both an empty outline in the row; the numbers under them tell them apart:
  // the one never cleared is in the dimmer colour (C.slate), the one cleared in C.steel.
  const numbersIn = (d, c) => d.log.filter(([, y, w, h, col]) => col === c && y >= HUD.lastY + 63 && y < HUD.lastY + 71 && w <= 2 && h <= 2).length;
  const allDone = draw(lastUi({ list: list.map((l) => ({ ...l, time: l.time ?? 100 })) }));
  const never = draw(lastUi({ list }));
  check('in the last screen\'s row a level never cleared has its number in the dimmer slate, and a level cleared has it in steel', numbersIn(never, C.slate) > 0 && numbersIn(allDone, C.slate) === 0 && numbersIn(never, C.steel) < numbersIn(allDone, C.steel), `slate ${numbersIn(never, C.slate)} against ${numbersIn(allDone, C.slate)}; steel ${numbersIn(never, C.steel)} against ${numbersIn(allDone, C.steel)}`);
  // Counted up, and cut with motion still: a second later the figures stand, and with motion still they stand at once.
  const early = draw(lastUi({ since: 0.5, motion: 1 }));
  const still = draw(lastUi({ since: 0.5, motion: 0 }));
  const done = draw(lastUi({ since: 2, motion: 1 }));
  const stillDone = draw(lastUi({ since: 2, motion: 0 }));
  check('the last screen counts up over 1.6 seconds, and is the same drawing from then on, its flash over', JSON.stringify(early.log) !== JSON.stringify(done.log) && JSON.stringify(draw(lastUi({ since: 3.1 })).log) === JSON.stringify(draw(lastUi({ since: 5 })).log));
  check('with motion still it has counted already and does not flash', JSON.stringify(still.log) === JSON.stringify(stillDone.log) && JSON.stringify(draw(lastUi({ since: 3.1, motion: 0 })).log) === JSON.stringify(draw(lastUi({ since: 3.35, motion: 0 })).log));
  // The ordinary cleared panel is the drawing it was: its rectangles, summed, as the panel before the last screen drew them.
  const sum = (log) => log.reduce((s, r) => (Math.imul(s ^ (r.join('|').split('').reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) | 0, 7)), 16777619) >>> 0), 2166136261);
  const clearedLog = (onward) => draw({ ...base, state: 'cleared', since: 3, ready: true, run: run(null), onward, nextOpen: !!onward });
  // The sums of the drawing as it was before the last screen (main at 922976b).
  const was = { none: 2297576587, next: 2600707280 };
  const now = { none: sum(clearedLog(null).log), next: sum(clearedLog('Coldstore').log) };
  check('the ordinary cleared panel, with and without a next level, is the drawing it was', now.none === was.none && now.next === was.next, `${now.none}, ${now.next}; was ${was.none}, ${was.next}`);
}

// The readouts lay out whatever the level's parts' pictures give, after the gems and the blooms
// and before the clock, knowing nothing of what it is: a kind made up here gives a badge. With
// no part giving one the readouts are as they were, and many of them keep clear of a phone's
// buttons along the top right, on a second row when the first is full.
{
  const hud = recordingCanvas(VIEW_W, VIEW_H);
  const SPLITS = level.splits;
  const ui = (touch) => ({ state: 'playing', clock: 3, since: 3, ready: true, touch, muted: false, full: false, best: { time: null, gems: 0, blooms: 0, splits: [], gold: false }, medal: null, totals: { gems: 16, blooms: 4 }, reach: 'gold', split: null, splits: SPLITS.map(() => null), against: [], run: null });
  const ICON = ['.rrr.', 'rr.rr', 'r...r', 'rr.rr', '.rrr.'];
  const badge = {
    readout: (part) => (part.shown ? { icon: ICON, key: { r: C.navy }, text: part.text ?? 'AB', lit: part.lit } : null),
  };
  const pictures = { ...PICTURES, badge };
  const kinds = { ...KINDS, badge: {} };
  const withBadges = (defs) => createGame({ ...level, parts: [...level.parts, ...defs.map((d, i) => ({ kind: 'badge', id: `badge${i}`, ...d }))] }, kinds);
  const drawn = (g, touch = false) => {
    hud.state.log = [];
    hud.state.problems = null;
    drawHud(hud.ctx, g, ui(touch), pictures);
    const log = hud.state.log;
    hud.state.log = null;
    return log;
  };
  const top = (log) => log.filter(([, y]) => y < 30);
  const plain = drawn(fresh());
  const silent = drawn(withBadges([{ shown: false }]));
  check('a part whose picture gives no readout changes nothing on the readouts', JSON.stringify(silent) === JSON.stringify(plain) && JSON.stringify(drawn(fresh(), true)) === JSON.stringify(drawn(withBadges([{ shown: false }]), true)));
  const one = drawn(withBadges([{ shown: true }]));
  const plates = (log) => log.filter(([, y, , h, c]) => y === 5 && h === 9 && c === C.night).map(([x, , w]) => [x, w]);
  const [was, now] = [plates(plain), plates(one)];
  const badged = one.filter(([, , , , c]) => c === C.navy);
  check(
    'a readout given is drawn after the gems and blooms, and the clock moves along for it',
    now.length === was.length + 1 && now[3][0] === was[3][0] && now[4][0] > was[3][0] && badged.length > 0 && badged.every(([x, y]) => x > now[3][0] && x < now[4][0] && y >= 5 && y < 14) && !problems.has('colour'),
    `plates at ${was.map(([x]) => x).join(',')} then ${now.map(([x]) => x).join(',')}`,
  );
  // A picture may give a readout for its kind as a whole, with no part of it in the level: a
  // made-up kind's, which the readouts lay out before the parts' as they would any.
  const banner = { kindReadout: (g) => (g.kit.has('banner') ? { icon: ICON, key: { r: C.navy }, text: 'K', lit: false } : null) };
  const kindsDrawn = (g) => {
    hud.state.log = [];
    drawHud(hud.ctx, g, ui(false), { ...PICTURES, banner });
    const log = hud.state.log;
    hud.state.log = null;
    return log;
  };
  const without = kindsDrawn(createGame({ ...level, assumes: [] }));
  const withKind = kindsDrawn(createGame({ ...level, assumes: ['banner'] }));
  check('a kind may give a readout for itself with no part of it in the level', plates(without).length === plates(plain).length && plates(withKind).length === plates(plain).length + 1 && withKind.some(([, , , , c]) => c === C.navy), `plates ${plates(without).length} without, ${plates(withKind).length} with`);
  const lit = drawn(withBadges([{ shown: true, lit: true }]));
  check('a lit readout lights its text', lit.filter(([, , , , c]) => c === C.yellow).length > one.filter(([, , , , c]) => c === C.yellow).length);
  const many = Array.from({ length: 12 }, () => ({ shown: true, text: 'ABC' }));
  for (const touch of [true, false]) {
    const log = top(drawn(withBadges(many), touch));
    const edge = touch ? HUD.rowTouch : HUD.rowDesk;
    const over = log.filter(([x, , w]) => x + w > edge);
    const second = log.filter(([, y, , , c]) => y === 16 && c === C.night).length;
    check(`a dozen readouts keep left of ${edge} on a ${touch ? 'phone' : 'desk'}, on a second row when the first is full`, over.length === 0 && second > 0, `${second} on the second row; over the edge: ${over.slice(0, 2).map((r) => r.join(' ')).join('; ') || 'none'}`);
  }
}

// The post pass lets a light reach further than its radius; the lights are gathered by the same
// reach, said twice because the post pass's numbers are not to be imported here. Read from their source, src/postlook.js.
{
  const post = readFileSync(new URL('../src/postlook.js', import.meta.url), 'utf8');
  const said = /\n(?:export )?const P = \{[\s\S]*?\n  reach: ([\d.]+),/.exec(post);
  check("the lights' reach is the post pass's", !!said && Number(said[1]) === LIGHTS.reach, `post ${said?.[1]}, lights ${LIGHTS.reach}`);
  // A gem off the screen by a hair less than its light's reach is gathered, as it lights the screen.
  const g = fresh();
  const view = { x: 200, y: 100, w: 480, h: 270 };
  const off = LIGHTS.gem.radius * LIGHTS.reach - 2;
  const gems = byKind(g, 'gem');
  gems.forEach((m) => (m.taken = true));
  Object.assign(gems[0], { x: view.x + view.w + off, y: view.y + 100, taken: false });
  Object.assign(g.player, { x: view.x + 100, y: view.y + 100 });
  const out = new Float32Array(MAX_LIGHTS * LIGHT_FLOATS);
  const n = collectLights(g, { view }, out);
  let found = false;
  for (let i = 0; i < n; i++) found ||= out[i * LIGHT_FLOATS] === gems[0].x;
  check('a light whose reach touches the screen is gathered', found, `a gem ${off}px off the screen`);
}

// The made-up levels with two of everything: each part is drawn at its own place and lit by its
// own light. A part moved from how it starts changes the drawing, and changes it only across its
// own room, which holds what it is wired to; what a part paints once is painted there; each is
// drawn in its room; and with the camera on a part, its light is gathered, at its own place.
{
  const outside = (log, [x0, x1]) => log.filter(([x, , w]) => x + w <= x0 || x >= x1);
  const moved = [];
  const stray = [];
  const still = [];
  const unpainted = [];
  const astray = [];
  let looked = 0;
  const there = [];
  const unlit = [];
  let lit = 0;
  for (const twos of levels) {
    const camAt = (p) => camOn(...middle(p, twos));
    const own = twos.parts.filter((def) => twos.roomOf[def.id].id === def.id);
    for (const def of own) {
      const before = createGame(twos);
      const after = createGame(twos);
      if (!move(twos, after.byId[def.id])) continue;
      before.time = after.time = 7.3;
      for (const g of [before, after]) Object.assign(g.player, { ...twos.start });
      const cam = camAt(def);
      const changed = unlike(drawnOf(createArt(twos), before, cam), drawnOf(createArt(twos), after, cam));
      if (!changed.length) still.push(def.id);
      const away = outside(changed, span(def, twos));
      if (away.length) stray.push(`${def.id} at ${away[0].slice(0, 4).join(',')}`);
      moved.push(def.id);
    }

    // What each part paints once: the level's art with the part, against the art without it.
    const painted = (lv) => {
      logAll = true;
      try {
        const art = createArt(lv);
        return [...stateOf.get(art.backdrop).log, ...stateOf.get(art.tiles).log];
      } finally {
        logAll = false;
      }
    };
    const whole = painted(twos);
    for (const def of twos.parts) {
      if (!PICTURES[def.kind]?.paint) continue;
      looked++;
      const changed = unlike(whole, painted({ ...twos, parts: twos.parts.filter((q) => q !== def) }));
      // A part may paint canvases of its own, to be copied in front each frame (a cover over rock: `own.frames`, every one a
      // canvas the drawing made, placed by `own.x` and `own.y` in level pixels), and change nothing of the level's art.
      const own = createArt(twos).own[def.id];
      const apart = [...(Array.isArray(own?.frames) ? own.frames : []), ...Object.values(own ?? {})].some((c) => c?.recording) && Number.isFinite(own.x) && Number.isFinite(own.y);
      if (!changed.length && !apart) unpainted.push(def.id);
      const away = changed.length ? outside(changed, span(def, twos)) : apart && !(own.x < span(def, twos)[1] && own.x + own.w > span(def, twos)[0]) ? [[own.x, own.y, own.w, own.h]] : [];
      if (away.length) astray.push(`${def.id} at ${away[0].slice(0, 4).join(',')}`);
    }

    // Each part with a picture that draws every frame is drawn in its own room, moved as its
    // sample says if it draws nothing as it starts.
    for (const def of own) {
      const pic = PICTURES[def.kind];
      if (!pic || !(pic.back || pic.under || pic.front)) continue;
      const g = createGame(twos);
      g.time = 7.3;
      const r = twos.roomOf[def.id];
      const inRoom = (log) => log.filter(([x, y, w, h]) => x < r.x1 && x + w > r.x0 && y < r.y1 && y + h > r.y0).length;
      let n = inRoom(drawnOf(createArt(twos), g, camAt(def)));
      if (n < 4 && move(twos, g.byId[def.id])) n = inRoom(drawnOf(createArt(twos), g, camAt(def)));
      if (n < 4) there.push(`${def.id} has ${n}`);
    }

    // Lit by its own light: what its picture says it gives, gathered with a view the height of the
    // level over it, at its own place. A work lamp hangs well above its machine.
    for (const def of own) {
      const pic = PICTURES[def.kind];
      if (!pic?.lights) continue;
      const g = createGame(twos);
      g.time = 7.3;
      twos.roomOf[def.id].sample.lively?.(g.byId[def.id]);
      const gives = [];
      pic.lights(g.byId[def.id], g, (x, y, light) => gives.push(light.radius), placeOf(twos));
      if (!gives.length) continue;
      const cam = camAt(def);
      const out = new Float32Array(MAX_LIGHTS * LIGHT_FLOATS);
      const n = collectLights(g, { view: { x: cam.x, y: 0, w: VIEW_W, h: SIZE.pxH } }, out);
      const [x0, x1] = span(def, twos);
      let found = false;
      for (let i = 0; i < n; i++) {
        const [x, , radius] = out.subarray(i * LIGHT_FLOATS, i * LIGHT_FLOATS + 3);
        found ||= gives.includes(radius) && x >= x0 && x < x1;
      }
      if (found) lit++;
      else unlit.push(def.id);
    }
  }
  check('two of everything: moving each part changes the picture', still.length === 0 && moved.length >= 30, still.length ? `nothing changed for ${still.join(', ')}` : `${moved.length} parts moved`);
  check('and only at its own place and what it is wired to', stray.length === 0, stray.length ? stray.slice(0, 4).join('; ') : `${moved.length} parts`);
  check('two of everything: what each part paints once is painted at its own place', looked >= 14 && unpainted.length === 0 && astray.length === 0, unpainted.length ? `nothing painted for ${unpainted.join(', ')}` : astray.length ? astray.slice(0, 4).join('; ') : `${looked} parts painted`);
  check('two of everything: each part is drawn in its own room', there.length === 0, there.join('; ') || 'every one');
  check('two of everything: each part that gives light is lit by its own, at its own place', unlit.length === 0 && lit >= 16, unlit.length ? `no light of its own for ${unlit.join(', ')}` : `${lit} parts lit`);
}

// The most blocks a level may give the player, all set at once in view, cost the frame this many rectangles
// (their planks are copied from a canvas painted once, so a block is one copy and the ink round them
// a few rectangles for all), and that, added to the busiest frame there is, is still under the ceiling.
{
  const twos = levels.find((lv) => lv.rooms.some((r) => r.kind === 'block'));
  const room = twos?.rooms.find((r) => r.kind === 'block');
  if (room) {
    const art = createArt(twos);
    const cam = { x: Math.max(0, Math.min(SIZE.pxW - VIEW_W, room.x0 - 40)), y: Math.max(0, Math.min(SIZE.pxH - VIEW_H, room.y0 - 100)) };
    const rectsOf = (moved) => {
      const g = createGame(twos);
      if (moved) move(twos, g.byId[room.id]);
      g.time = 90;
      frame(art, g, cam, `${twos.id}, six blocks ${moved ? 'set' : 'in hand'}: camera at ${cam.x},${cam.y}`);
      return back.state.rects + front.state.rects;
    };
    const [none, six] = [rectsOf(false), rectsOf(true)];
    const set = createGame(twos).byId[room.id];
    check(
      'six blocks set, the most there may be, cost the frame few rectangles, and on top of the busiest frame there is the ceiling still holds',
      set.count === 6 && six - none >= 1 && six - none <= 30 && frames.maxRects + (six - none) <= DRAW.rectsAFrame,
      `${none} rectangles with none set, ${six} with six: ${six - none} more; the busiest frame ${frames.maxRects} and that is ${frames.maxRects + (six - none)} of ${DRAW.rectsAFrame}`,
    );
  }
}
// A vessel that wants a liquid wears a plate saying so (a bucket, a well, a wheel), a rectangle and a row of runs a row of its shape: each costs
// the frame this many rectangles at the most, whichever of the three liquids it wants, and the three kinds with all three wearing them on top of the
// busiest frame there is is still under the ceiling.
{
  const MOST = 24;
  let all = 0;
  const said = [];
  for (const kind of ['bucket', 'well', 'wheel']) {
    const twos = levels.find((lv) => lv.rooms.some((r) => r.kind === kind));
    const room = twos?.rooms.find((r) => r.kind === kind);
    if (!room) continue;
    const art = createArt(twos);
    const cam = { x: Math.max(0, Math.min(SIZE.pxW - VIEW_W, Math.round((room.x0 + room.x1) / 2 - VIEW_W / 2))), y: Math.max(0, Math.min(SIZE.pxH - VIEW_H, Math.round((room.y0 + room.y1) / 2 - VIEW_H / 2))) };
    const rectsOf = (wants) => {
      const g = createGame(twos);
      g.time = 90;
      g.byId[room.id].wants = wants;
      frame(art, g, cam, `${twos.id}, the ${kind} wants ${wants ?? 'nothing'}: camera at ${cam.x},${cam.y}`);
      return back.state.rects + front.state.rects;
    };
    const none = rectsOf(undefined);
    const costs = ['water', 'yellow', 'green'].map((w) => rectsOf(w) - none);
    all += Math.max(...costs);
    said.push(`${kind} ${costs.join('/')}`);
  }
  check(`a plate on each kind of vessel that wants a liquid costs the frame ${MOST} rectangles at the most, and all three on top of the busiest frame there is the ceiling still holds`, said.length === 3 && all > 0 && all <= 3 * MOST && frames.maxRects + all <= DRAW.rectsAFrame, `water/yellow/green: ${said.join(', ')}; the busiest frame ${frames.maxRects} and ${all} more is ${frames.maxRects + all} of ${DRAW.rectsAFrame}`);
}
const ceiling = DRAW.rectsAFrame;
check(
  `no frame draws more rectangles than the ceiling`,
  Number.isFinite(ceiling) && frames.maxRects <= ceiling,
  `the most was ${frames.maxRects} of ${ceiling} at "${frames.maxAt}", ${Math.round(frames.total / frames.n)} on average over ${frames.n} frames`,
);
// Whatever moves is drawn only where the screen can see it: a thing cut by the edge may spill
// over it, a big one by a few dozen rectangles, but nothing is drawn wholesale off the screen.
const WASTE = 48;
check(`no frame draws more than ${WASTE} rectangles further than ${MARGIN} pixels off the screen`, frames.maxWaste <= WASTE, `the most was ${frames.maxWaste} at "${frames.wasteAt}"`);
if (verbose) {
  frames.busiest.sort((a, b) => b[0] - a[0]);
  for (const [n, label] of frames.busiest.slice(0, 12)) console.log(`     ${n}  ${label}`);
}

// The game runs the same with the drawing as without it: the live game, not a copy, drawn
// every step of a minute of made-up play, against the same play undrawn.
{
  const play = (draw) => {
    const g = fresh();
    const art = createArt(level);
    const sensors = new Float32Array(PROBES * 4);
    const seen = new Float32Array(PROBES * 4);
    for (let i = 0; i < 3600; i++) {
      const input = { left: i % 400 > 300, right: i % 400 < 200, jet: i % 150 < 40 };
      sensors[g.byId.bucket.slot * 4] = i > 1200 ? 1200 : 0;
      sensors[g.byId.well.slot * 4] = i > 1800 ? 2600 : 0;
      sensors[g.byId.wheel.slot * 4 + 2] = i > 2400 ? 20000 : 0;
      step(g, input, sensors, seen, T.step);
      if (draw) frame(art, g, camOn(g.player.x, g.player.y), `play step ${i}`, true);
    }
    return snapshot(g);
  };
  check('the game plays the same drawn and undrawn', play(true) === play(false));
}

console.log(failed ? `${failed} failed` : 'the drawing holds');
process.exit(failed ? 1 : 0);
