// Holds the sparks, the camera and the lights to what they promise, with no page and no GPU:
// the particles never pass their ceiling, the shake dies away to nothing, the camera never
// shows outside the level, the lights never pass MAX_LIGHTS, the same steps draw the same
// pixels twice, and the game runs the same whether any of it is there or not. Without this
// the only proof would be a picture, and a picture cannot show a pool that grows for an hour.
//
// It plays a made-up game: the real rules stepped with invented sensor readings and inputs,
// invented gems and sprouts, and a storm of invented events on top of the real ones. And a
// made-up level with two of every kind that sprays or sparks, each far from its twin, to see
// that each part is answered where it is and not where the first of its kind is.
//
//   node tools/sparks.mjs            every check, pass or fail
//   node tools/sparks.mjs --steps N  a longer or shorter storm (the default is two minutes of game)
import './steady.mjs';
import { buildLevel, levelSize, mulberry32, TILE, EMPTY } from '../src/level.js';
import { EFFECTS } from '../src/effects/index.js';
import { createGame, step, PROBE, PROBES, listEvents } from '../src/game.js';
import { twoOfEverything, move } from './kinds/samples.js';
import * as KINDS from '../src/parts/index.js';
import { T } from '../src/tuning.js';
import { createFx } from '../src/fx.js';
import { createCamera } from '../src/camera.js';
import { createCurtain, CURTAIN } from '../src/curtain.js';
import * as lightsModule from '../src/lights.js';

const { collectLights, MAX_LIGHTS, LIGHT_FLOATS } = lightsModule;
// The size of the level the effects are checked on.
const SIZE = levelSize(buildLevel());
const VIEW_W = 480;
const VIEW_H = 270;
const dt = T.step;
const stepsArg = process.argv.indexOf('--steps');
const STEPS = stepsArg < 0 ? 7200 : Number(process.argv[stepsArg + 1]);

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

// A canvas that only counts. It has `fillRect` and nothing else, so anything dearer than a
// rectangle of pixels fails here rather than on a phone, and it keeps a running sum of every
// rectangle and its colour so two runs can be compared.
function fakeContext() {
  const ctx = {
    canvas: { width: VIEW_W, height: VIEW_H },
    fillStyle: '',
    rects: 0,
    sum: 0,
    bad: '',
    fillRect(x, y, w, h) {
      ctx.rects++;
      const whole = Number.isInteger(x) && Number.isInteger(y) && Number.isInteger(w) && Number.isInteger(h);
      const small = w >= 1 && h >= 1 && w <= 9 && h <= 9 && w * h <= 20;
      const near = x >= -8 && y >= -8 && x <= VIEW_W + 8 && y <= VIEW_H + 8;
      if (!ctx.bad && !(whole && small && near && typeof ctx.fillStyle === 'string' && ctx.fillStyle))
        ctx.bad = `fillRect(${x}, ${y}, ${w}, ${h}) in '${ctx.fillStyle}'`;
      let s = ctx.sum;
      s = Math.imul(s ^ (x & 0xffff), 16777619) ^ (y & 0xffff);
      s = Math.imul(s ^ (w * 16 + h), 16777619);
      for (let i = 0; i < ctx.fillStyle.length; i++) s = Math.imul(s ^ ctx.fillStyle.charCodeAt(i), 16777619);
      ctx.sum = s >>> 0;
    },
  };
  return ctx;
}

// The parts of a game or a level of one kind.
const all = (where, kind) => where.parts.filter((p) => p.kind === kind);
const one = (where, kind, flavour) => where.parts.find((p) => p.kind === kind && (!flavour || p.flavour === flavour));

// Puts parts of a kind into a level's list after the last of that kind, each with the next id,
// which is where and what the game would make of them.
function addParts(level, kind, defs) {
  const mine = all(level, kind);
  const at = level.parts.indexOf(mine[mine.length - 1]) + 1;
  level.parts.splice(at, 0, ...defs.map((d, i) => ({ kind, id: `${kind}${mine.length + i + 1}`, ...d })));
}

// A level with more in it than level one, for the effects to be crowded: gems all over, a crowd
// of them about the start if asked for, and more sprouts.
function madeUpLevel(crowd = 0) {
  const level = buildLevel();
  const rnd = mulberry32(99);
  const gems = [];
  for (let i = 0; i < 14; i++) gems.push({ x: 40 + rnd() * (SIZE.pxW - 80), y: 60 + rnd() * 380 });
  for (let i = 0; i < crowd; i++) gems.push({ x: level.start.x - 30 + rnd() * 200, y: level.start.y - 90 + rnd() * 90 });
  addParts(level, 'gem', gems);
  addParts(
    level,
    'sprout',
    Array.from({ length: 4 }, (_, i) => ({ x: 100 + i * 330, y: 440 })),
  );
  return level;
}

const still = (game) => {
  Object.assign(game.player, { vx: 0, vy: 0 });
  return game;
};

// Every event the kit says it can raise (`listEvents` in src/game.js: each kind's `events` and the
// game's own), with made-up particulars, and one nobody has heard of. An event of a kind names a
// part of that kind in the game, the i-th of them round, as the game's own do; one of a kind the
// game has none of is left out. Its fields are made up by name: a field the part has is the
// part's (an upgrade's gift), `index` is the part's place among its kind, `got` a count of gems,
// `speed` a fall, and anything else a number up to a hundred. Every event has an `x` and `y`.
const SAID = listEvents();
const eventsFor = (game, said = SAID) => [...said.filter((ev) => ev.from.includes('game') || game.parts.some((p) => ev.from.includes(p.kind))), null];
function madeUpEvent(i, game, rnd, list = eventsFor(game)) {
  const ev = list[i % list.length];
  if (!ev) return { type: 'neverHeardOfIt' };
  const p = game.player;
  const mine = ev.from.includes('game') ? [] : game.parts.filter((q) => ev.from.includes(q.kind));
  const part = mine.length ? mine[i % mine.length] : null;
  const e = { type: ev.name, ...(part ? { id: part.id } : {}), x: p.x + T.playerW / 2 + ((i % 5) - 2) * 10, y: p.y + T.playerH - (i % 3) * 10 };
  for (const f of ev.fields) {
    if (f in e) continue;
    if (part && part[f] !== undefined) e[f] = part[f];
    else if (f === 'index') e[f] = part ? mine.indexOf(part) : i % 4;
    else if (f === 'got') e[f] = 1 + (i % 12);
    else if (f === 'speed') e[f] = 40 + rnd() * 240;
    else e[f] = Math.round(rnd() * 100);
  }
  return e;
}

// What an event is answered with on the screen, alone, on fresh effects and a fresh camera: the
// particles it throws up (counted after a step) and the shake it gives.
function answered(e, game) {
  const sensors = new Float32Array(PROBES * 4);
  const fx = createFx();
  const camera = createCamera(VIEW_W, VIEW_H, SIZE);
  fx.update(game, sensors, dt);
  const before = fx.count;
  fx.event(e, game);
  camera.event(e, game);
  fx.update(game, sensors, dt);
  return { particles: fx.count - before, shake: camera.shake };
}
// Every event the kit lists that nothing answers on the screen and that the kit does not say wants
// nothing (`unseen` on its kind's effect, in src/effects/), each made up once in a game that has a
// part of its kind: level one and the levels with two of everything.
function unanswered(said, games, effects = EFFECTS) {
  const out = [];
  for (const ev of said) {
    if (ev.from.some((k) => effects[k]?.unseen?.[ev.name])) continue;
    const game = games.find((g) => ev.from.includes('game') || g.parts.some((p) => ev.from.includes(p.kind)));
    if (!game) {
      out.push(`${ev.name} (no game has a ${ev.from.join(' or ')})`);
      continue;
    }
    const list = eventsFor(game, said);
    const { particles, shake } = answered(madeUpEvent(list.indexOf(ev), game, mulberry32(3), list), game);
    if (!(particles > 0 || shake > 0)) out.push(ev.name);
  }
  return out;
}

// What the game is, as text, to compare a run with the picture against a run without it.
function snapshot(game) {
  let mask = 0;
  for (let i = 0; i < game.mask.length; i++) mask = (Math.imul(mask, 31) + game.mask[i]) >>> 0;
  const { level, mask: _, events, ...rest } = game;
  return JSON.stringify(rest) + mask;
}

// The storm: a scripted player in a made-up game, with the three modules attached or not.
// With `again`, every frame is drawn a second time onto a canvas nobody looks at, as a fast
// screen would, which must change nothing.
function storm(seed, attach, again = false) {
  const rnd = mulberry32(seed);
  const level = madeUpLevel();
  const game = createGame(level);
  const fx = attach ? createFx() : null;
  const camera = attach ? createCamera(VIEW_W, VIEW_H, SIZE) : null;
  const back = fakeContext();
  const front = fakeContext();
  const spare = fakeContext();
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  // One light more than there is room for, to see that it is never written.
  const out = new Float32Array((MAX_LIGHTS + 1) * LIGHT_FLOATS).fill(-777);
  const input = { left: false, right: false, jet: false };
  const full = (T.playerW / 2) * (T.playerH / 2) * T.rest;
  // The events the kit can raise in this game, and one nobody has heard of.
  const kinds = eventsFor(game);
  const r = {
    maxCount: 0,
    maxRects: 0,
    maxLights: 0,
    minLights: 99,
    maxShake: 0,
    minShake: 0,
    badView: '',
    badLight: '',
    ceiling: fx ? fx.ceiling : 0,
    events: 0,
  };

  for (let n = 0; n < STEPS; n++) {
    if (n % 37 === 0) Object.assign(input, { left: rnd() < 0.3, right: rnd() < 0.4, jet: rnd() < 0.5 });
    // Water comes and goes everywhere at once, fast enough to turn the wheel and fill everything.
    const tide = 0.5 + 0.5 * Math.sin(n / 190);
    for (let i = 0; i < PROBES; i++) {
      sensors[i * 4] = tide * 3000;
      sensors[i * 4 + 1] = Math.sin(n / 50 + i) * 20000;
      sensors[i * 4 + 2] = tide * 60000;
    }
    const under = Math.floor(n / 400) % 3 === 1 ? full : Math.floor(n / 400) % 3 === 2 ? 6 : 0;
    for (const band of [PROBE.PLAYER, PROBE.ABOVE, PROBE.BELOW]) sensors[band * 4] = under;
    seen[PROBE.PLAYER * 4 + 1] = Math.floor(game.player.y / 2);
    // The player is thrown about the level, corners included, and things are taken and grown.
    if (n % 900 === 450) {
      const spots = [
        [20, 20],
        [SIZE.pxW - 40, 20],
        [20, SIZE.pxH - 90],
        [SIZE.pxW - 40, SIZE.pxH - 90],
        [832, 150],
        [300, 300],
        [1000, 250],
      ];
      const [x, y] = spots[Math.floor(rnd() * spots.length)];
      Object.assign(game.player, { x, y, vx: 0, vy: 0 });
      // The draw is taken whether or not there is a camera, so both runs see the same chances.
      const cut = rnd() < 0.5;
      if (camera && cut) camera.reset();
    }
    if (n % 500 === 250) {
      const gems = all(game, 'gem');
      const gem = gems[Math.floor(rnd() * gems.length)];
      gem.taken = true;
      const sprouts = all(game, 'sprout');
      const sprout = sprouts[Math.floor(rnd() * sprouts.length)];
      sprout.water = rnd();
      sprout.open = rnd() < 0.5;
    }

    step(game, input, sensors, seen, dt);
    const events = [...game.events];
    if (n % 7 === 0) events.push(madeUpEvent(Math.floor(rnd() * kinds.length), game, rnd, kinds));
    if (n % 600 === 300) for (let k = 0; k < kinds.length * 6; k++) events.push(madeUpEvent(k, game, rnd, kinds));
    r.events += events.length;
    if (!attach) continue;

    for (const e of events) {
      fx.event(e, game);
      camera.event(e, game);
    }
    fx.update(game, sensors, dt);
    camera.follow(game, dt);

    const cam = camera.view();
    const inside = Number.isInteger(cam.x) && Number.isInteger(cam.y) && cam.x >= 0 && cam.y >= 0 && cam.x <= SIZE.pxW - VIEW_W && cam.y <= SIZE.pxH - VIEW_H;
    if (!inside && !r.badView) r.badView = `step ${n}: view ${cam.x}, ${cam.y}`;
    r.maxShake = Math.max(r.maxShake, camera.shake);
    r.minShake = Math.min(r.minShake, camera.shake);
    if (Number.isNaN(camera.shake)) r.badView ||= `step ${n}: shake is not a number`;

    back.rects = 0;
    front.rects = 0;
    fx.drawBack(back, cam);
    fx.drawFront(front, cam);
    if (again) {
      fx.drawBack(spare, cam);
      fx.drawFront(spare, cam);
    }
    r.maxRects = Math.max(r.maxRects, back.rects + front.rects);
    r.maxCount = Math.max(r.maxCount, fx.count);
    if (!Number.isInteger(fx.count)) r.badView ||= `step ${n}: count is ${fx.count}`;

    const count = collectLights(game, fx, out);
    r.maxLights = Math.max(r.maxLights, count);
    r.minLights = Math.min(r.minLights, count);
    for (let i = 0; i < count * LIGHT_FLOATS && !r.badLight; i++) {
      const v = out[i];
      const field = i % LIGHT_FLOATS;
      const sane = Number.isFinite(v) && (field < 2 || field === 7 || v >= 0) && (field !== 2 || v > 0);
      if (!sane) r.badLight = `step ${n}: light ${Math.floor(i / LIGHT_FLOATS)} field ${field} is ${v}`;
    }
    for (let i = MAX_LIGHTS * LIGHT_FLOATS; i < out.length; i++) if (out[i] !== -777) r.badLight ||= `step ${n}: wrote past the last light`;
  }
  r.sum = attach ? `${back.sum}/${front.sum}` : '';
  r.badDraw = back.bad || front.bad;
  r.state = snapshot(game);
  r.fx = fx;
  r.camera = camera;
  r.game = game;
  return r;
}

// Nothing here may ask the language for chance or the machine for the time: while the storm
// runs, both throw.
const real = { random: Math.random, now: Date.now, perf: performance.now };
const forbid = (what) => () => {
  throw new Error(`${what} was called: chance comes from the seeded generator and time from dt`);
};
Math.random = forbid('Math.random');
Date.now = forbid('Date.now');
performance.now = forbid('performance.now');
let first, second, bare;
try {
  first = storm(5, true);
  second = storm(5, true, true);
  bare = storm(5, false);
} finally {
  Math.random = real.random;
  Date.now = real.now;
  performance.now = real.perf;
}

console.log(`the storm: ${STEPS} steps, ${first.events} events`);
const ceiling = first.ceiling;
check('the pool names its ceiling', Number.isInteger(ceiling) && ceiling > 0 && ceiling <= 2000, `ceiling ${ceiling}`);
check('particles stay at or under the ceiling', first.maxCount <= ceiling && first.maxCount > 0, `most at once ${first.maxCount} of ${ceiling}`);
check('the storm fills the pool, so the ceiling was tried', first.maxCount >= ceiling * 0.9, `most at once ${first.maxCount}`);
check('a frame draws no more than two rectangles a particle', first.maxRects > 0 && first.maxRects <= ceiling * 2 + 64, `most in a frame ${first.maxRects}`);
check('every rectangle is whole pixels, small, coloured and on the screen', !first.badDraw, first.badDraw);
check('the view is whole pixels inside the level at every step', !first.badView, first.badView);
check(
  'the shake stays between 0 and 1',
  first.minShake >= 0 && first.maxShake <= 1 && first.maxShake > 0.5,
  `from ${first.minShake} to ${first.maxShake.toFixed(2)}`,
);
check(
  'lights stay at or under MAX_LIGHTS',
  first.maxLights <= MAX_LIGHTS && first.minLights >= 1,
  `from ${first.minLights} to ${first.maxLights} of ${MAX_LIGHTS}`,
);
check('every light written is finite, with a radius, and none is written past the last', !first.badLight, first.badLight);
check('the same steps draw the same pixels twice, however often each frame is drawn', first.sum === second.sum && first.sum !== '0/0', first.sum);
check('the game runs the same with none of it there', first.state === bare.state);

// The shake dies away to nothing once things stop happening, and the view comes to rest.
{
  const game = still(first.game);
  const camera = first.camera;
  for (let i = 0; i < 40; i++) camera.event({ type: 'gateOpen' }, game);
  const start = camera.shake;
  let rose = false;
  let last = start;
  let zeroAt = -1;
  for (let i = 0; i < 600; i++) {
    camera.follow(game, dt);
    if (camera.shake > last) rose = true;
    last = camera.shake;
    if (camera.shake === 0 && zeroAt < 0) zeroAt = i;
  }
  const a = camera.view();
  for (let i = 0; i < 60; i++) camera.follow(game, dt);
  const b = camera.view();
  check('many events at once shake no harder than 1', start > 0 && start <= 1, `shake ${start}`);
  check('the shake decays to nothing and never rises by itself', zeroAt > 0 && !rose && camera.shake === 0, `nothing after ${((zeroAt + 1) * dt).toFixed(2)}s`);
  check('with the shake gone the view is still', a.x === b.x && a.y === b.y, `${a.x},${a.y} then ${b.x},${b.y}`);
}

// Pressed into every corner at full shake, the view stays inside the level.
{
  const game = createGame(madeUpLevel());
  const camera = createCamera(VIEW_W, VIEW_H, SIZE);
  let bad = '';
  let moved = 0;
  for (const [x, y] of [
    [-50, -50],
    [SIZE.pxW + 50, -50],
    [-50, SIZE.pxH + 50],
    [SIZE.pxW + 50, SIZE.pxH + 50],
    [SIZE.pxW / 2, SIZE.pxH / 2],
  ]) {
    Object.assign(game.player, { x, y, vx: 0, vy: 0 });
    camera.reset();
    const seenAt = new Set();
    for (let i = 0; i < 240; i++) {
      if (i % 20 === 0) for (let k = 0; k < 10; k++) camera.event({ type: 'doorOpen' }, game);
      if (i % 20 === 5) camera.event({ type: 'land', speed: 280 }, game);
      camera.follow(game, dt);
      const v = camera.view();
      seenAt.add(`${v.x},${v.y}`);
      if (!(Number.isInteger(v.x) && Number.isInteger(v.y) && v.x >= 0 && v.y >= 0 && v.x <= SIZE.pxW - VIEW_W && v.y <= SIZE.pxH - VIEW_H))
        bad ||= `player ${x},${y}: view ${v.x},${v.y}`;
    }
    if (x === SIZE.pxW / 2) moved = seenAt.size;
  }
  check('the view stays inside the level in every corner at full shake', !bad, bad);
  check('a shake in the open moves the view', moved > 8, `${moved} places`);
}

// The camera, handed a corner (the ending's climb), is exactly there, in whole pixels inside the level at every
// step, with the shake still decaying over it and without one; handed none it is what it was.
{
  const game = createGame(madeUpLevel());
  const run = (corners, shake) => {
    const camera = createCamera(VIEW_W, VIEW_H, SIZE);
    Object.assign(game.player, { x: 100, y: 200, vx: 0, vy: 0 });
    camera.reset();
    camera.follow(game, dt);
    let bad = '';
    let moved = false;
    for (let i = 0; i < 400; i++) {
      if (shake && i % 50 === 0) for (let k = 0; k < 10; k++) camera.event({ type: 'doorOpen' }, game);
      const at = corners(i);
      camera.follow(game, dt, at);
      const v = camera.view();
      const maxX = SIZE.pxW - VIEW_W;
      const maxY = SIZE.pxH - VIEW_H;
      const wantX = Math.min(maxX, Math.max(0, at.x));
      const wantY = Math.min(maxY, Math.max(0, at.y));
      if (!(Number.isInteger(v.x) && Number.isInteger(v.y) && v.x >= 0 && v.y >= 0 && v.x <= maxX && v.y <= maxY)) bad ||= `step ${i}: view ${v.x},${v.y}`;
      if (!shake && (v.x !== Math.round(wantX) || v.y !== Math.round(wantY))) bad ||= `step ${i}: view ${v.x},${v.y} for corner ${at.x},${at.y}`;
      if (shake && (Math.abs(v.x - wantX) > 6 || Math.abs(v.y - wantY) > 6)) bad ||= `step ${i}: shaken view ${v.x},${v.y} further than 6 from ${wantX},${wantY}`;
      if (shake && (v.x !== Math.round(wantX) || v.y !== Math.round(wantY))) moved = true;
      if (!camera.placed) bad ||= 'not placed';
    }
    return { bad, moved };
  };
  const ride = (i) => ({ x: 20 + i * 0.37, y: SIZE.pxH - VIEW_H - i * 1.3 });
  const calm = run(ride, false);
  const shaken = run(ride, true);
  const outside = run((i) => (i < 200 ? { x: -400 + i, y: -900 } : { x: SIZE.pxW + 900, y: SIZE.pxH + 900 - i }), false);
  check('handed a corner, the view is that corner in whole pixels inside the level at every step', !calm.bad, calm.bad);
  check('handed a corner, a shake still moves the view over it, within a few pixels, whole and inside the level', !shaken.bad && shaken.moved, shaken.bad || `moved ${shaken.moved}`);
  check('a corner outside the level is cut to the level', !outside.bad, outside.bad);
  // Handed none it is what it was: a fixed script, its trace summed, as the old camera gave it.
  const trace = (explicitNull) => {
    const camera = createCamera(VIEW_W, VIEW_H, SIZE);
    const g = createGame(madeUpLevel());
    let sum = 0;
    for (let i = 0; i < 900; i++) {
      Object.assign(g.player, { x: 80 + ((i * 7) % 700), y: 120 + ((i * 3) % 300), vx: ((i % 40) - 20) * 6, vy: ((i % 30) - 10) * 30, facing: i % 90 < 45 ? 1 : -1 });
      if (i % 60 === 0) camera.event({ type: 'land', speed: 100 + (i % 180) }, g);
      if (i % 75 === 0) camera.event({ type: 'doorOpen' }, g);
      if (explicitNull) camera.follow(g, dt, null);
      else camera.follow(g, dt);
      const v = camera.view();
      sum = (sum * 31 + v.x * 7 + v.y * 13 + Math.round(camera.shake * 1000)) % 1000003;
    }
    return sum;
  };
  // The sum of this script's views and shakes from the camera as it was before it could be sent a corner (main at 922976b).
  const was = 68091;
  check('handed none, or null, the view is step for step what it was', trace(false) === trace(true) && trace(false) === was, `${trace(false)}, ${trace(true)}, was ${was}`);
}

// The curtain's line: bounded, ending at its end, never going back, the same twice, and its list a whole number
// of pixels that never goes back. It is handed seconds and reads no clock or chance (the guard above).
{
  const view = { w: VIEW_W, h: VIEW_H };
  const from = { x: 12, y: SIZE.pxH - VIEW_H };
  const to = { x: 150, y: 4 };
  const make = () => createCurtain({ from, to, size: SIZE, view, lines: 17 });
  // It asks the language for no chance and the machine for no time, as the storm does not.
  Math.random = forbid('Math.random');
  Date.now = forbid('Date.now');
  performance.now = forbid('performance.now');
  let cur, twin;
  try {
    cur = make();
    twin = make();
    for (let i = 0; i < 600; i++) (cur.at(i * dt), cur.scroll(i * dt), cur.done(i * dt));
  } finally {
    Math.random = real.random;
    Date.now = real.now;
    performance.now = real.perf;
  }
  let bad = '';
  let back = '';
  let last = null;
  let lastScroll = -1;
  let same = true;
  const maxX = SIZE.pxW - VIEW_W;
  const maxY = SIZE.pxH - VIEW_H;
  const n = Math.ceil((cur.of + 3) / dt);
  for (let i = 0; i <= n; i++) {
    const t = i * dt;
    const p = cur.at(t);
    const q = twin.at(t);
    if (p.x !== q.x || p.y !== q.y || cur.scroll(t) !== twin.scroll(t)) same = false;
    if (!(p.x >= 0 && p.x <= maxX && p.y >= 0 && p.y <= maxY && p.y >= to.y - 1e-9 && p.y <= from.y + 1e-9 && p.x >= from.x - 1e-9 && p.x <= to.x + 1e-9)) bad ||= `at ${t.toFixed(2)}: ${p.x},${p.y}`;
    if (last && (p.y > last.y + 1e-9 || p.x < last.x - 1e-9)) back ||= `at ${t.toFixed(2)}: ${p.x},${p.y} after ${last.x},${last.y}`;
    const sc = cur.scroll(t);
    if (!Number.isInteger(sc) || sc < lastScroll) back ||= `scroll ${sc} after ${lastScroll} at ${t.toFixed(2)}`;
    last = p;
    lastScroll = sc;
  }
  const start = cur.at(0);
  const end = cur.at(cur.of);
  check('the curtain begins at the corner it was given and ends at the corner it was sent to', start.x === from.x && start.y === from.y && end.x === to.x && end.y === to.y, `${start.x},${start.y} to ${end.x},${end.y}`);
  check('the curtain\'s line stays on the straight line between them, inside the level', !bad, bad);
  check('the curtain never goes back: the view, and the list, only go on', !back, back);
  check('the curtain is the same twice over the same seconds', same);
  check('the curtain is as long as its climb at its speed, eased, and then its hold', cur.of > Math.hypot(to.x - from.x, to.y - from.y) / CURTAIN.speed + CURTAIN.hold && cur.of < Math.hypot(to.x - from.x, to.y - from.y) / CURTAIN.speed + CURTAIN.ease + CURTAIN.hold + 1e-9, `${cur.of.toFixed(2)} s`);
  check('it is done at its length and not before', cur.done(cur.of) && !cur.done(cur.of - 0.01) && !cur.done(0) && cur.at(cur.of + 50).y === to.y && cur.at(-5).y === from.y);
  // The list: its first line comes in as the climb begins, its last is in the middle of the column as it ends.
  const top = (i, t) => VIEW_H - cur.scroll(t) + i * CURTAIN.pitch;
  check('the first line is at the foot of the screen as the climb begins, and the last is in its middle as it ends', top(0, 0) === VIEW_H && top(16, cur.of) === Math.round(VIEW_H / 2), `${top(0, 0)}, ${top(16, cur.of)}`);
  check('the climb eases in and out: slower in its first second than its middle, and at rest at its ends', cur.at(1).y > from.y - 36 * 1 && Math.abs(cur.at(0).y - cur.at(0.01).y) < 0.2 * Math.abs(cur.at(cur.of / 2).y - cur.at(cur.of / 2 + 0.01).y));
  const fixed = createCurtain({ from: { x: 5, y: 5 }, to: { x: -90, y: SIZE.pxH + 900 }, size: SIZE, view, lines: 0 });
  const e = fixed.at(fixed.of);
  check('a corner sent outside the level is clamped to it, and a list of no lines does not scroll', e.x === 0 && e.y === maxY && fixed.scroll(fixed.of) === 0, `${e.x},${e.y}`);
  const still = createCurtain({ from: to, to, size: SIZE, view, lines: 3 });
  check('a curtain that goes nowhere is eased over its time all the same, and is done', still.at(1).x === to.x && still.scroll(still.of) > 0 && still.done(still.of));
  let threw = false;
  try {
    createCurtain({ from, to, view, lines: 1 });
  } catch {
    threw = true;
  }
  check('a curtain with no size for the level throws, as the camera does', threw);
}

// The camera looks ahead of the player and eases there.
{
  const game = createGame(madeUpLevel());
  const camera = createCamera(VIEW_W, VIEW_H, SIZE);
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  // Far enough from the level's edge that the view is free to lead either way.
  Object.assign(game.player, { x: 345, y: game.level.start.y });
  let jump = 0;
  let prev = null;
  const run = (input, steps) => {
    for (let i = 0; i < steps; i++) {
      step(game, input, sensors, seen, dt);
      camera.follow(game, dt);
      const v = camera.view();
      if (prev) jump = Math.max(jump, Math.abs(v.x - prev.x), Math.abs(v.y - prev.y));
      prev = v;
    }
    return camera.view().x + VIEW_W / 2 - (game.player.x + T.playerW / 2);
  };
  run({}, 30);
  const left = run({ left: true }, 50);
  const right = run({ right: true }, 60);
  check('the view leads the player the way they run', left < -8 && right > 8, `${left.toFixed(0)} running left, ${right.toFixed(0)} running right`);
  check('the view eases: it never jumps while following', jump <= 4, `largest move in a step ${jump}`);
  Object.assign(game.player, { x: 1000, y: 200 });
  camera.reset();
  camera.follow(game, dt);
  const v = camera.view();
  check('after a reset the view is on the player at once', Math.abs(v.x + VIEW_W / 2 - 1005) < 80 && camera.shake === 0, `view ${v.x},${v.y}`);
}

// Every event the kit can raise makes something to see, or the kit says it wants nothing; and a
// reset clears it.
{
  const game = createGame(madeUpLevel());
  const games = [game, ...twoOfEverything().map((l) => createGame(l))];
  const quiet = unanswered(SAID, games);
  const unseen = SAID.filter((ev) => ev.from.some((k) => EFFECTS[k]?.unseen?.[ev.name])).map((ev) => ev.name);
  check(`every event the kit can raise (${SAID.length}) throws up particles or shakes the screen, but those its effect says want nothing`, quiet.length === 0 && SAID.length > 20, `${quiet.length ? 'nothing answers ' + quiet.join(', ') + '; ' : ''}wanting nothing: ${unseen.join(', ') || 'none'}`);
  // The same check, handed a kit with an event made up on a kind and nothing to answer it, finds it.
  const made = { ...KINDS, valve: { ...KINDS.valve, events: { ...KINDS.valve.events, valveHum: '{x, y} made up here, and answered by nothing' } } };
  const caught = unanswered(listEvents(made), games);
  check('an event made up on a kind, with nothing to answer it, is caught', caught.join() === 'valveHum', caught.join(', '));
  const sensors = new Float32Array(PROBES * 4);
  const fx = createFx();
  fx.update(game, sensors, dt);
  const before = fx.count;
  fx.event({ type: 'neverHeardOfIt' }, game);
  fx.event({ type: 'gem' }, game);
  fx.event({}, game);
  check('an event nobody knows, or one with nothing in it, is ignored', fx.count === before);
  for (let i = 0; i < 30; i++) fx.event({ type: 'win' }, game);
  fx.update(game, sensors, dt);
  const busy = fx.count;
  fx.reset();
  check('a reset clears the particles', busy > fx.count && fx.count <= 64, `${busy} before, ${fx.count} after`);
}

// Lights: the ones that matter win when there is no room for all, and the lists are read by shape.
{
  const lightAt = (out, n, x, y) => {
    for (let i = 0; i < n; i++) if (Math.abs(out[i * LIGHT_FLOATS] - x) < 0.5 && Math.abs(out[i * LIGHT_FLOATS + 1] - y) < 0.5) return i;
    return -1;
  };
  const out = new Float32Array(MAX_LIGHTS * LIGHT_FLOATS);
  const game = createGame(madeUpLevel(80));
  const sensors = new Float32Array(PROBES * 4);
  const fx = createFx();
  const camera = createCamera(VIEW_W, VIEW_H, SIZE);
  const ctx = fakeContext();
  camera.follow(game, dt);
  fx.update(game, sensors, dt);
  const cam = camera.view();
  fx.drawBack(ctx, cam);
  fx.drawFront(ctx, cam);
  const n = collectLights(game, fx, out);
  const p = game.player;
  let offScreen = 0;
  for (let i = 0; i < n; i++) {
    const [x, y, radius] = out.subarray(i * LIGHT_FLOATS, i * LIGHT_FLOATS + 3);
    if (x + radius < cam.x || x - radius > cam.x + VIEW_W || y + radius < cam.y || y - radius > cam.y + VIEW_H) offScreen++;
  }
  check('with eighty gems on the screen exactly MAX_LIGHTS are written', n === MAX_LIGHTS, `${n} lights`);
  check('the lights that win are ones the screen can see', offScreen === 0, `${offScreen} out of sight`);
  check("the player's own light is among them", lightAt(out, n, p.x + T.playerW / 2, p.y + T.playerH / 2) >= 0);

  // The jet's flame gives light under the feet, and the down burn's, the jet's turned over, up the
  // pack: a little dimmer and wider. Neither lights while nothing burns. The light is the pack's
  // glow and not a switch: it comes up quickly, dies away after the flame is out, and a run of
  // taps never lets it go dark. It is worked out from the game's clock and nothing else.
  {
    const F = lightsModule.LIGHTS.flame;
    const B = lightsModule.LIGHTS.burn;
    const STEP = 1 / 60;
    // Every one of the pack's lights this frame, by where each is given: under the feet or up the pack.
    const packLights = (g) => {
      const q = g.player;
      const m = collectLights(g, {}, out);
      const found = { jet: null, burn: null, floats: Array.from(out.subarray(0, m * LIGHT_FLOATS)) };
      for (let i = 0; i < m; i++) {
        const [x, y, radius, strength, , , , shadow, air] = out.subarray(i * LIGHT_FLOATS, (i + 1) * LIGHT_FLOATS);
        if (Math.abs(x - (q.x + (q.facing < 0 ? 9 : 1))) > 0.5) continue;
        if (Math.abs(y - (q.y + T.playerH + 4)) < 0.5) found.jet = { y, radius, strength, shadow, air };
        else if (Math.abs(y - (q.y + 4)) < 0.5) found.burn = { y, radius, strength, shadow, air };
      }
      return found;
    };
    // A game with its flame held as said for so many seconds, a frame at a time: what the last frame gave.
    const hold = (g, seconds, thrusting, burning = false, each = null) => {
      let last = null;
      for (let n = Math.round(seconds / STEP); n > 0; n--) {
        g.time += STEP;
        Object.assign(g.player, { thrusting, burning });
        last = packLights(g);
        each?.(last);
      }
      return last;
    };
    const fresh = () => {
      const g = createGame(madeUpLevel());
      Object.assign(g.player, { thrusting: false, burning: false, facing: 1 });
      return g;
    };

    const g = fresh();
    const none = packLights(g);
    const jet = hold(g, 1, true).jet;
    hold(g, 2, false);
    const burn = hold(g, 1, false, true).burn;
    check(
      "the down burn's flame gives light, up the pack where it is drawn, wider than the jet's and a little dimmer; with nothing burning, none",
      !none.jet && !none.burn && jet && burn && burn.y < jet.y && burn.radius > jet.radius && burn.strength < jet.strength * 1.25 && burn.strength > jet.strength * 0.5,
      jet && burn ? `jet ${jet.radius}px at ${jet.strength.toFixed(2)}, burn ${burn.radius}px at ${burn.strength.toFixed(2)}` : `jet ${!!jet}, burn ${!!burn}`,
    );
    const most = (light) => light.strength * (1 + light.flicker) + 1e-6;
    const least = (light) => light.strength * (1 - light.flicker) - 1e-6;

    // Coming up: dark the frame before, at its full strength within a tenth of a second, never over it.
    {
      const up = fresh();
      packLights(up);
      const seen = [];
      hold(up, 0.1, true, false, (f) => seen.push(f.jet?.strength ?? 0));
      const steady = [];
      hold(up, 1, true, false, (f) => steady.push(f.jet?.strength ?? 0));
      check(
        'the flame comes up over a few frames and is at its full strength within a tenth of a second, never over it',
        F.rise > 0 && F.rise <= 0.1 && seen[0] > 0 && seen[0] < least(F) && seen.at(-1) >= least(F) && steady.every((s) => s >= least(F) && s <= most(F)),
        `rise ${F.rise}s: ${seen.map((s) => s.toFixed(2)).join(' ')}, then from ${Math.min(...steady).toFixed(2)} to ${Math.max(...steady).toFixed(2)} of ${F.strength}`,
      );
    }

    // Dying away: still lit a quarter of the fade after the flame is out, dimmer and dimmer, where the
    // flame would be by the player now, and out once the fade is over.
    {
      const down = fresh();
      hold(down, 1, true);
      down.player.x += 20;
      const seen = [];
      hold(down, F.fade + 0.1, false, false, (f) => seen.push(f.jet?.strength ?? 0));
      const quarter = seen[Math.floor(F.fade / 4 / STEP)];
      const falling = seen.every((s, i) => i === 0 || s === 0 || s <= seen[i - 1] * (1 + 2 * F.flicker));
      check(
        "let go, the flame's light dies away over its fade, by the player wherever they have gone, and is then out",
        F.fade >= 0.2 && F.fade <= 0.6 && quarter > F.strength * 0.4 && seen.at(-1) === 0 && falling && seen[0] > seen[seen.length - 4],
        `fade ${F.fade}s: ${quarter.toFixed(2)} of ${F.strength} a quarter of the way, ${seen.at(-1)} at the end`,
      );
      const after = fresh();
      hold(after, 1, false, true);
      const left = [];
      hold(after, B.fade + 0.1, false, false, (f) => left.push(f.burn?.strength ?? 0));
      check("the down burn's light dies away the same", left[Math.floor(B.fade / 4 / STEP)] > B.strength * 0.4 && left.at(-1) === 0, `${left[Math.floor(B.fade / 4 / STEP)].toFixed(2)} of ${B.strength} a quarter of the way`);
    }

    // A run of taps, a tenth of a second on and a tenth off, is a glow that never goes out.
    {
      const tap = fresh();
      hold(tap, 0.1, true);
      let low = Infinity;
      for (let n = 0; n < 10; n++) {
        hold(tap, 0.1, false, false, (f) => (low = Math.min(low, f.jet?.strength ?? 0)));
        hold(tap, 0.1, true, false, (f) => (low = Math.min(low, f.jet?.strength ?? 0)));
      }
      check('tapped a tenth of a second on and a tenth off, the light never falls under a third of its strength', low > F.strength / 3, `least ${low.toFixed(2)} of ${F.strength}`);
    }

    // The game's clock and the game are all it goes by: the same play gives the same lights, a game
    // first seen with its flame lit is lit, a new game begins dark whatever the last was doing, and a
    // clock that has gone back (a kept game put back) does not leave the old glow behind.
    {
      const play = () => {
        const a = fresh();
        const all = [];
        hold(a, 0.3, true, false, (f) => all.push(...f.floats));
        hold(a, 0.3, false, false, (f) => all.push(...f.floats));
        hold(a, 0.2, false, true, (f) => all.push(...f.floats));
        return all;
      };
      const one = play();
      const two = play();
      check('the same play gives the same lights, float for float', one.length > 0 && one.length === two.length && one.every((v, i) => v === two[i]), `${one.length} floats`);

      const met = fresh();
      Object.assign(met.player, { thrusting: true });
      const atOnce = packLights(met).jet;
      check('a game first seen with its flame lit is lit at once', !!atOnce && atOnce.strength >= least(F), atOnce ? atOnce.strength.toFixed(2) : 'no light');

      const old = fresh();
      hold(old, 1, true);
      const next = fresh();
      // Its clock is put past the old game's, so that it is the game and not the clock that is told apart.
      next.time = old.time + STEP;
      const dark = packLights(next);
      check('a new game begins dark, though the last one was left burning', !dark.jet && !dark.burn);

      const back = fresh();
      hold(back, 1, false);
      hold(back, 0.5, true);
      back.time = 0.2;
      Object.assign(back.player, { thrusting: false });
      const put = packLights(back);
      hold(back, 0.5, false);
      back.time = 0.2;
      Object.assign(back.player, { thrusting: true });
      const relit = packLights(back).jet;
      check(
        'a game whose clock has gone back is taken as it stands: dark with its flame out, lit at once with it lit',
        !put.jet && !put.burn && !!relit && relit.strength >= least(F) && relit.strength <= most(F),
        relit ? relit.strength.toFixed(2) : 'no light when lit',
      );

      const before = JSON.stringify(snapshot(old));
      for (let n = 0; n < 5; n++) packLights(old);
      check('gathering the lights writes nothing of the game', JSON.stringify(snapshot(old)) === before);
    }

    // What the flame puts in the air is its own, the ninth float, and no other light has any; its
    // shadow is a soft one, so that it fills the room it is in and is not only seen past the edges.
    {
      const air = fresh();
      hold(air, 1, true);
      const m = collectLights(air, {}, out);
      let others = 0;
      let padded = 0;
      for (let i = 0; i < m; i++) {
        const o = i * LIGHT_FLOATS;
        const isFlame = Math.abs(out[o] - (air.player.x + 1)) < 0.5 && Math.abs(out[o + 1] - (air.player.y + T.playerH + 4)) < 0.5;
        if (!isFlame && out[o + 8] !== 0) others++;
        for (let f = 9; f < LIGHT_FLOATS; f++) if (out[o + f] !== 0) padded++;
      }
      const lit = packLights(air).jet;
      check(
        'a light is twelve floats, a whole number of the sixteen bytes a uniform is laid out in, and what is left over is nought',
        LIGHT_FLOATS === 12 && padded === 0,
        `${LIGHT_FLOATS} floats, ${padded} not nought`,
      );
      check(
        'the flame alone says what it puts in the air, and its shadow is soft',
        !!lit && lit.air > 0 && Math.abs(lit.air - F.air) < 1e-6 && others === 0 && lit.shadow > 0 && lit.shadow < 1 && B.air > 0 && B.shadow > 0 && B.shadow < 1,
        lit ? `air ${lit.air.toFixed(2)}, shadow ${lit.shadow.toFixed(2)}, ${others} others with air` : 'no flame',
      );
    }
  }

  // With one gem left there is room for it, and it is lit until it is taken.
  const far = createGame(madeUpLevel(80));
  const farGems = all(far, 'gem');
  const last = farGems[farGems.length - 1];
  for (const gem of farGems) gem.taken = gem !== last;
  const m1 = collectLights(far, fx, out);
  const lit = lightAt(out, m1, last.x, last.y) >= 0;
  last.taken = true;
  const m2 = collectLights(far, fx, out);
  check('taking a gem puts its light out', lit && m2 === m1 - 1 && lightAt(out, m2, last.x, last.y) < 0, `${m1} lights, then ${m2}`);

  const sprout = all(far, 'sprout')[0];
  Object.assign(far.player, { x: sprout.x, y: sprout.y - 40 });
  const dark = collectLights(far, {}, out);
  sprout.open = true;
  sprout.water = 1;
  const flowered = collectLights(far, {}, out);
  check(
    'a sprout in flower gives light, and an effects module with nothing in it is no trouble',
    flowered === dark + 1 && lightAt(out, flowered, sprout.x, sprout.y) >= 0,
    `${dark} lights, then ${flowered}`,
  );

  // A burst is a light too, where it happened, and it goes out.
  const fx2 = createFx();
  const g2 = createGame(madeUpLevel());
  const base = collectLights(g2, fx2, out);
  fx2.event({ type: 'gem', id: one(g2, 'gem').id, x: g2.player.x + 30, y: g2.player.y - 30, got: 1 }, g2);
  const flash = collectLights(g2, fx2, out);
  for (let i = 0; i < 600; i++) fx2.update(still(g2), sensors, dt);
  const after = collectLights(g2, fx2, out);
  check('a burst flashes a light and the light goes out', flash > base && after === base, `${base} lights, ${flash} at the burst, ${after} ten seconds on`);

  // The wall lamps are the level's own parts, as every other light is.
  const lamps = all(buildLevel(), 'lamp');
  const tiles = g2.level.tiles;
  const buried = lamps.filter((l) => !(l.x > 0 && l.y > 0 && l.x < SIZE.pxW && l.y < SIZE.pxH) || tiles[Math.floor(l.y / TILE) * SIZE.w + Math.floor(l.x / TILE)] !== EMPTY);
  check(
    'there are lamps, each in open air inside the level',
    lamps.length >= 3 && buried.length === 0 && SIZE.h > 0,
    `${lamps.length} lamps, ${buried.length} in rock`,
  );
}

// Two of everything: made-up levels with two of every kind there is, one in each half, each in a
// room of its own, built from what each kind says a made-up one of it looks like
// (tools/kinds/samples.js), so that an effect that answered every part where the first of its
// kind is would be seen to, for a kind this file has never been told of as for the rest.
// How many sprays and sparks were tried, over every one of those levels: the kit's rooms are
// spread over as many levels as their sensors need, so the count that matters is the whole of it.
let triedInAll = 0;
for (const level of twoOfEverything()) {
  // A canvas the size of the level, seen from its corner, so each rectangle drawn is at the level
  // pixel its particle is at; drawn once first, so the effects take the whole level to be on screen.
  const look = (fx) => {
    const ctx = { canvas: { width: SIZE.pxW, height: SIZE.pxH }, fillStyle: '', at: [], fillRect: (x, y) => ctx.at.push([x, y]) };
    fx.drawFront(ctx, { x: 0, y: 0 });
    return ctx.at;
  };
  // What is thrown up about a part is what lands in its room, or near it: a splash flies a little.
  const near = 48;
  const around = (dots, p) => {
    const r = level.roomOf[p.id];
    return dots.filter(([x, y]) => x > r.x0 - near && x < r.x1 + near && y > r.y0 - near && y < r.y1 + near).length;
  };
  const sampleOf = (p) => level.roomOf[p.id].sample;
  // The slots each part's sensors are given, as a game of the level hands them out.
  const probe = createGame(level);
  const sensors = new Float32Array(PROBES * 4);
  // Every part quieted, as its sample says: what stands there all the time (a gem's glint, a
  // sprout in flower, a gift on its plinth, the way out) is not counted for anything else.
  const fresh = (keep = () => false) => {
    const game = createGame(level);
    for (const p of game.parts) if (level.roomOf[p.id]?.id === p.id && !keep(p)) sampleOf(p).quiet?.(p);
    const fx = createFx();
    fx.drawBack({ canvas: { width: SIZE.pxW, height: SIZE.pxH }, fillStyle: '', fillRect() {} }, { x: 0, y: 0 });
    return { game, fx };
  };
  const wrong = [];
  const tried = [];
  // Each is tried both ways round, so the twin is answered where it is too, and not where the first is.
  for (const [ida, idb] of level.pairs.flatMap(([x, y]) => [[x, y], [y, x]])) {
    const a = level.parts.find((p) => p.id === ida);
    const effect = EFFECTS[a.kind];
    if (!effect) continue;
    const say = (what, game, fx, seen = []) => {
      const dots = [...seen, ...look(fx)];
      const [here, there] = [around(dots, game.byId[ida]), around(dots, game.byId[idb])];
      tried.push(`${a.kind} ${what}`);
      if (!(here > 0 && there === 0)) wrong.push(`${a.kind} ${what}: ${here} by ${ida}, ${there} by ${idb}`);
    };
    // Each event its effect throws something up for, said by the first of the pair from its room.
    for (const type of Object.keys(effect.sparks ?? {})) {
      // The win is tried below, by itself: the rain that comes after it is the run's, and falls everywhere.
      if (type === 'win') continue;
      const { game, fx } = fresh();
      const r = level.roomOf[ida];
      fx.event({ type, id: ida, x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2, index: 0, got: 1, on: 1, to: 1, cells: 20, gift: 'twin', speed: 200, wet: 1, d: 30 }, game);
      fx.update(still(game), sensors, dt);
      say(type, game, fx);
    }
    // Water running through the first of the pair alone, and the first alone moving.
    if (effect.spray && probe.byId[ida].slot !== undefined) {
      const { game, fx } = fresh();
      const s = new Float32Array(PROBES * 4);
      // Every box the part reads, as full and as fast as a stream pouring through it.
      const boxes = KINDS[a.kind].probes(game.byId[ida]).length;
      for (let j = 0; j < boxes; j++) s.set([3000, 0, 60000], (game.byId[ida].slot + j) * 4);
      sampleOf(a).lively?.(game.byId[ida]);
      for (let i = 0; i < 20; i++) fx.update(still(game), s, dt);
      say('spray', game, fx);
    }
    if (effect.moving && typeof sampleOf(a).move === 'function') {
      const { game, fx } = fresh();
      const p = game.byId[ida];
      for (let i = 1; i <= 40; i++) {
        move(level, p, i / 40);
        fx.update(still(game), sensors, dt);
      }
      say('moving', game, fx);
    }
    // What stands there, with its twin quiet: a gem in the air, a sprout in flower.
    if (effect.ambient && sampleOf(a).quiet) {
      const { game, fx } = fresh((p) => p.id === ida);
      sampleOf(a).lively?.(game.byId[ida]);
      // What stands there comes now and then and goes, so it is looked for all along.
      const seen = [];
      for (let i = 0; i < 400; i++) {
        fx.update(still(game), sensors, dt);
        if (i % 10 === 0) seen.push(...look(fx));
      }
      say('ambient', game, fx, seen);
    }
  }
  check(`${level.id}: with two of everything, each part sparks and sprays at its own place and not at its twin`, wrong.length === 0 && tried.length > 0, wrong.join('; ') || `${tried.length} tried: ${tried.join(', ')}`);
  triedInAll += tried.length;

  // The win names the exit that was reached, and bursts there and not at the other. It is said
  // as the game says it: the second exit is reached, in a step of the game.
  const exits = level.pairs.find(([x]) => level.roomOf[x].kind === 'exit');
  if (exits) {
    const { game, fx } = fresh((p) => p.kind === 'exit');
    const [first, second] = exits.map((id) => game.byId[id]);
    Object.assign(game.player, { x: second.x + 4, y: second.y + 10, vx: 0, vy: 0 });
    step(game, {}, sensors, new Float32Array(PROBES * 4), dt);
    const win = game.events.find((e) => e.type === 'win');
    for (const e of game.events) fx.event(e, game);
    const dots = look(fx);
    const [atFirst, atSecond] = [around(dots, first), around(dots, second)];
    check(
      'a win names the exit reached, with its middle, and bursts there and not at the other',
      win?.id === second.id && win.x === second.x + second.w / 2 && win.y === second.y + second.h / 2 && atSecond > 0 && atFirst === 0,
      `${JSON.stringify(win)}; ${atSecond} by ${second.id}, ${atFirst} by ${first.id}`,
    );
  }
}
check('over the levels of every kind, sixty and more sprays and sparks were tried', triedInAll >= 60, `${triedInAll} tried`);

console.log(failed ? `${failed} failed` : 'sparks, camera and lights hold');
process.exit(failed ? 1 : 0);
