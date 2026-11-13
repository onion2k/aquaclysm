// Holds the drawing to what it promises, with no page and no GPU: `createArt`, `drawBack` and
// `drawFront` are run against a canvas that records every call, through every pose of the
// player and every state of every mechanism, with the camera swept across the whole level.
// It holds that nothing throws, nothing is drawn at a fraction of a pixel or in a colour the
// palette does not have, nothing but rectangles and copies of canvases is drawn, the game is
// never written to, the same states draw the same rectangles, no chance and no wall clock is
// read, and no frame draws more rectangles than the ceiling `DRAW.rectsAFrame` names. And that
// the golden gem is drawn and lit as more than a gem and shown on the readouts and screens once
// found, that a flap is drawn wherever the tiles have one, and that the lights are gathered as
// far as the post pass lets them reach.
//
//   node tools/drawn.mjs            every check, pass or fail
//   node tools/drawn.mjs --verbose  the busiest frames, by what was on the screen
import { readFileSync } from 'node:fs';
import { buildLevel, TILE, W, PX_W, PX_H, FLAP, EMPTY } from '../src/level.js';
import { createGame, step, PROBES, PROBE } from '../src/game.js';
import { T } from '../src/tuning.js';
import { C } from '../src/palette.js';
import * as drawModule from '../src/draw.js';
import { drawHud } from '../src/hud.js';
import { collectLights, LIGHTS, MAX_LIGHTS, LIGHT_FLOATS } from '../src/lights.js';
import { SPLITS } from '../src/shell.js';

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
const PALETTE = new Set(Object.values(C).map((s) => hex(s.toLowerCase())));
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
const ALLOWED = new Set(['canvas', 'fillStyle', 'fillRect', 'clearRect', 'drawImage', 'save', 'restore', 'translate']);
function recordingCanvas(width = 300, height = 150) {
  const canvas = { width, height, recording: true };
  // `log`, when it is a list, is given every rectangle as [x, y, w, h, colour] on the canvas.
  const state = { tx: 0, ty: 0, stack: [], fillStyle: '#000000', rects: 0, images: 0, sum: 0, onScreen: 0, log: null };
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
  return { canvas, ctx, state };
}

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
const camOn = (x, y) => ({ x: clamp(Math.round(x - VIEW_W / 2), 0, PX_W - VIEW_W), y: clamp(Math.round(y - VIEW_H / 2), 0, PX_H - VIEW_H) });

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

// Every mechanism through its travel, with the camera on it.
const L = level;
const sweep = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
for (const f of sweep(12)) {
  states.push([`bucket ${f.toFixed(2)}`, (g) => {
    g.bucket.fill = f;
    g.bucket.full = f >= 1;
    g.bucket.dy = L.bucket.drop * f;
    g.gate.open = f;
    g.valves[0].open = f > 0;
    g.valves[0].spin = f;
    g.time = 20 + f * 3;
    at((L.bucket.x + 2) * TILE, L.bucket.y * TILE)(g);
  }]);
  states.push([`lift ${f.toFixed(2)}`, (g) => {
    g.lift.rise = L.lift.travel * f;
    g.lift.charge = f;
    g.valves[1].open = f > 0.3;
    g.time = 30 + f * 4;
    at(L.lift.x * TILE + 10, L.lift.y * TILE - g.lift.rise - T.playerH)(g);
  }]);
  states.push([`wheel ${f.toFixed(2)}`, (g) => {
    g.wheel.angle = f * 9.7;
    g.wheel.omega = f * 9;
    g.wheel.progress = f;
    g.door.open = f;
    g.valves[2].open = f > 0;
    g.time = 40 + f * 5;
    at(L.wheel.cx - 60, L.wheel.cy)(g);
  }]);
}
for (const [i, v] of L.valves.entries()) {
  for (const spin of [0, 0.3, 0.7, 1]) {
    states.push([`valve ${i} spin ${spin}`, (g) => {
      g.valves[i].open = spin > 0;
      g.valves[i].spin = spin;
      g.time = 50 + i + spin;
      at(v.x - 30, v.y)(g);
    }]);
  }
}
// Gems and sprouts in every state, and the exit won and not.
for (const n of [0, 0.3, 0.7, 1]) {
  states.push([`things ${n}`, (g) => {
    g.gems.list.forEach((gem, i) => (gem.taken = i / g.gems.list.length < n));
    g.blooms.list.forEach((s) => Object.assign(s, { water: n, open: n >= 1 }));
    g.won = n >= 1;
    g.time = 60 + n;
  }]);
}
// The golden gem close up, and the player passing through the flap both ways, and beside it.
states.push(['the golden gem', (g) => {
  const gold = g.gems.list.find((m) => m.gold);
  g.time = 65.3;
  at(gold.x + 30, gold.y - 4)(g);
}]);
for (const [dx, vx] of [[-30, 0], [-4, -60], [0, 60], [4, 0], [30, 0]]) {
  states.push([`the flap with the player at ${dx}`, (g) => {
    const i = level.tiles.indexOf(FLAP);
    Object.assign(g.player, { x: (i % W) * TILE + dx, y: (Math.floor(i / W) + 3) * TILE - T.playerH, vx, onGround: true });
    g.time = 66 + dx / 100;
  }]);
}

// Rafts, which part H will fill: made-up ones, wide and narrow, at off-pixel heights.
for (const y of [300, 301.3, 333.75]) {
  states.push([`rafts at ${y}`, (g) => {
    g.rafts.length = 0;
    g.rafts.push({ x: 950, y, w: 40, h: 8 }, { x: 1010.5, y: y - 20, w: 12, h: 6 }, { x: 260, y: 400, w: 64, h: 10 });
    g.time = 70 + y / 100;
    at(970, y - 40)(g);
  }]);
}

// The camera swept over the whole level, a screen at a time and off the grid, with a busy game.
const busy = (g) => {
  g.valves.forEach((v, i) => Object.assign(v, { open: i % 2 === 0, spin: 0.5 }));
  g.bucket.dy = L.bucket.drop / 2;
  g.lift.rise = L.lift.travel / 3;
  g.lift.charge = 0.5;
  g.wheel.angle = 2.2;
  g.rafts.push({ x: 950, y: 320, w: 40, h: 8 });
};

// Draws a list of states from a fresh art, and gives the sum of every frame in order.
function run(list, label) {
  const art = createArt(level);
  const sums = [];
  for (const [name, set] of list) {
    const g = fresh();
    set(g);
    const p = g.player;
    sums.push(frame(art, g, camOn(p.x, p.y), `${label}: ${name}`));
  }
  for (let y = 0; y <= PX_H - VIEW_H; y += 97) {
    for (let x = 0; x <= PX_W - VIEW_W; x += 113) {
      const g = fresh();
      busy(g);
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
check('nothing throws while drawing', !problems.has('throw'), problems.get('throw'));
check('every rectangle and copy is at whole pixels', !problems.has('fraction'), problems.get('fraction'));
check('nothing empty is drawn', !problems.has('empty'), problems.get('empty'));
check('every colour is the palette', !problems.has('colour'), problems.get('colour'));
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

// The golden gem and the flap, each drawn as what it is, each looked at on the front canvas with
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
  const gold = level.gems.find((m) => m.gold);
  // Every gem is taken but the one looked at, which is golden or plain; the player is out of the way.
  const look = (golden, taken = false) => {
    const g = fresh();
    g.gems.list.forEach((m) => (m.taken = m.x !== gold.x || m.y !== gold.y || taken));
    g.gems.list.forEach((m) => m.x === gold.x && m.y === gold.y && (m.gold = golden));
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
    g.gems.list.forEach((m) => (m.taken = m.x !== gold.x || m.y !== gold.y || taken));
    g.gems.list.forEach((m) => m.x === gold.x && m.y === gold.y && (m.gold = golden));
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
{
  // Each run of flap tiles, from the level's own tiles.
  const runs = (lv) => {
    const out = [];
    lv.tiles.forEach((t, i) => t === FLAP && lv.tiles[i - W] !== FLAP && out.push({ x: (i % W) * TILE, y: Math.floor(i / W) * TILE }));
    for (const r of out) for (r.h = 0; lv.tiles[(r.y / TILE + r.h / TILE) * W + r.x / TILE] === FLAP; r.h += TILE);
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
  check('a flap is drawn on every flap tile', here.length > 0 && everyTile, `${here.length} flap${here.length === 1 ? '' : 's'}, ${here.map((r) => r.h / TILE).join(',')} tiles tall`);
  // The same flap moved to an open place in the first chamber: it is drawn where its tiles are.
  const moved = { ...level, tiles: Uint8Array.from(level.tiles, (t) => (t === FLAP ? EMPTY : t)) };
  for (let ty = 44; ty < 47; ty++) moved.tiles[ty * W + 24] = FLAP;
  const [there] = runs(moved);
  check('it is drawn from the tiles, wherever they are', there && drawnAt(moved, there).length > 0 && drawnAt(moved, here[0]).length === 0);
  const r = here[0];
  // Only the flap's top is compared, over the player's head, so the player is not what differs.
  const over = r.h - T.playerH;
  const shut = drawnAt(level, r, { x: r.x + 60, y: r.y + r.h - T.playerH, vx: 0 }, over);
  const pushed = drawnAt(level, r, { x: r.x - 3, y: r.y + r.h - T.playerH, vx: -60, facing: -1 }, over);
  const key = (log) => log.map((q) => q.join()).join('|');
  check('a flap swings aside for the player going through it', key(shut) !== key(pushed));
}

// The readouts, the cleared screen and the title say when the golden gem is held and found.
{
  const hud = recordingCanvas(VIEW_W, VIEW_H);
  const best = (gold) => ({ time: 140.2, gems: 9, blooms: 3, splits: SPLITS.map(() => null), gold });
  const run = (gold) => ({ time: 140.2, gems: 9, blooms: 3, totals: { gems: 16, blooms: 4 }, splits: SPLITS.map(() => null), prev: best(false), quicker: true, medal: 'silver', next: null, ghost: false, gold });
  const ui = (state, gold) => ({ state, clock: 3, since: 3, ready: true, touch: false, muted: false, full: false, best: best(gold), medal: 'silver', totals: { gems: 16, blooms: 4 }, reach: 'gold', split: null, splits: SPLITS.map(() => null), against: SPLITS.map(() => null), run: run(gold) });
  const drawn = (state, gold) => {
    const g = fresh();
    // Held or not, the gems taken are the same nine: only the golden one is among them or not.
    g.gems.list.forEach((m, i) => (m.taken = m.gold ? gold : i < 9));
    hud.state.log = [];
    drawHud(hud.ctx, g, ui(state, gold));
    const n = hud.state.log.filter((q) => q[4] === C.yellow || q[4] === C.orange).length;
    hud.state.log = null;
    return n;
  };
  for (const state of ['playing', 'title', 'cleared']) {
    const without = drawn(state, false);
    const withGold = drawn(state, true);
    check(`the ${state === 'playing' ? 'readouts say' : state + ' screen says'} the golden gem is ${state === 'playing' ? 'held' : 'found'}`, withGold > without && !problems.has('colour'), `${without} gold rectangles without it, ${withGold} with`);
  }
}

// The post pass lets a light reach further than its radius; the lights are gathered by the same
// reach, said twice because the post pass is not to be imported here. Read from its source.
{
  const post = readFileSync(new URL('../src/post.js', import.meta.url), 'utf8');
  const said = /\n(?:export )?const P = \{[\s\S]*?\n  reach: ([\d.]+),/.exec(post);
  check("the lights' reach is the post pass's", !!said && Number(said[1]) === LIGHTS.reach, `post ${said?.[1]}, lights ${LIGHTS.reach}`);
  // A gem off the screen by a hair less than its light's reach is gathered, as it lights the screen.
  const g = fresh();
  const view = { x: 200, y: 100, w: 480, h: 270 };
  const off = LIGHTS.gem.radius * LIGHTS.reach - 2;
  g.gems.list.forEach((m) => (m.taken = true));
  g.gems.list[0] = { x: view.x + view.w + off, y: view.y + 100, taken: false };
  Object.assign(g.player, { x: view.x + 100, y: view.y + 100 });
  const out = new Float32Array(MAX_LIGHTS * LIGHT_FLOATS);
  const n = collectLights(g, { view }, out);
  let found = false;
  for (let i = 0; i < n; i++) found ||= out[i * LIGHT_FLOATS] === g.gems.list[0].x;
  check('a light whose reach touches the screen is gathered', found, `a gem ${off}px off the screen`);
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
      sensors[PROBE.BUCKET * 4] = i > 1200 ? 1200 : 0;
      sensors[PROBE.WELL * 4] = i > 1800 ? 2600 : 0;
      sensors[PROBE.WHEEL * 4 + 2] = i > 2400 ? 20000 : 0;
      step(g, input, sensors, seen, T.step);
      if (draw) frame(art, g, camOn(g.player.x, g.player.y), `play step ${i}`, true);
    }
    return snapshot(g);
  };
  check('the game plays the same drawn and undrawn', play(true) === play(false));
}

console.log(failed ? `${failed} failed` : 'the drawing holds');
process.exit(failed ? 1 : 0);
