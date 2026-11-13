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
import { buildLevel, mulberry32, PX_W, PX_H, TILE, W, H, EMPTY } from '../src/level.js';
import { EFFECTS } from '../src/effects/index.js';
import { createGame, step, PROBE, PROBES } from '../src/game.js';
import { T } from '../src/tuning.js';
import { createFx } from '../src/fx.js';
import { createCamera } from '../src/camera.js';
import * as lightsModule from '../src/lights.js';

const { collectLights, MAX_LIGHTS, LIGHT_FLOATS } = lightsModule;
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
  for (let i = 0; i < 14; i++) gems.push({ x: 40 + rnd() * (PX_W - 80), y: 60 + rnd() * 380 });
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

// Every event the game had when this list was written (`listEvents` in src/game.js has them all), with made-up particulars, and one nobody has heard of.
function madeUpEvent(i, game, rnd) {
  const p = game.player;
  const x = p.x + T.playerW / 2;
  const y = p.y + T.playerH;
  const valves = all(game, 'valve');
  const v = valves[i % valves.length];
  const gems = all(game, 'gem');
  const sprouts = all(game, 'sprout');
  // A part's event names its part, as the game's own do.
  const id = (p) => ({ id: p.id });
  const every = [
    { type: 'valve', ...id(v), index: i % valves.length, x: v.x + v.w / 2, y: v.y + v.h / 2 },
    { type: 'bucketFull', ...id(one(game, 'bucket')) },
    { type: 'gateOpen', ...id(one(game, 'bars', 'gate')) },
    { type: 'doorOpen', ...id(one(game, 'bars', 'door')) },
    { type: 'liftTop', ...id(one(game, 'lift')) },
    { type: 'jetOn' },
    { type: 'jetOff' },
    { type: 'fuelOut' },
    { type: 'land', speed: 40 + rnd() * 240 },
    { type: 'splash', speed: rnd() * 280, x, y },
    { type: 'surface', x, y },
    { type: 'win' },
    { type: 'gem', ...id(gems[i % gems.length]), x: x + 20, y: y - 20, got: 1 + (i % 12) },
    { type: 'bloom', ...id(sprouts[i % 4]), x: x - 20, y, index: i % 4 },
    { type: 'neverHeardOfIt' },
  ];
  return every[i % every.length];
}
const EVENT_KINDS = 15;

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
  const camera = attach ? createCamera(VIEW_W, VIEW_H) : null;
  const back = fakeContext();
  const front = fakeContext();
  const spare = fakeContext();
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  // One light more than there is room for, to see that it is never written.
  const out = new Float32Array((MAX_LIGHTS + 1) * LIGHT_FLOATS).fill(-777);
  const input = { left: false, right: false, jet: false };
  const full = (T.playerW / 2) * (T.playerH / 2) * T.rest;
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
        [PX_W - 40, 20],
        [20, PX_H - 90],
        [PX_W - 40, PX_H - 90],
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
    if (n % 7 === 0) events.push(madeUpEvent(Math.floor(rnd() * EVENT_KINDS), game, rnd));
    if (n % 600 === 300) for (let k = 0; k < EVENT_KINDS * 6; k++) events.push(madeUpEvent(k, game, rnd));
    r.events += events.length;
    if (!attach) continue;

    for (const e of events) {
      fx.event(e, game);
      camera.event(e, game);
    }
    fx.update(game, sensors, dt);
    camera.follow(game, dt);

    const cam = camera.view();
    const inside = Number.isInteger(cam.x) && Number.isInteger(cam.y) && cam.x >= 0 && cam.y >= 0 && cam.x <= PX_W - VIEW_W && cam.y <= PX_H - VIEW_H;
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
  const camera = createCamera(VIEW_W, VIEW_H);
  let bad = '';
  let moved = 0;
  for (const [x, y] of [
    [-50, -50],
    [PX_W + 50, -50],
    [-50, PX_H + 50],
    [PX_W + 50, PX_H + 50],
    [PX_W / 2, PX_H / 2],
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
      if (!(Number.isInteger(v.x) && Number.isInteger(v.y) && v.x >= 0 && v.y >= 0 && v.x <= PX_W - VIEW_W && v.y <= PX_H - VIEW_H))
        bad ||= `player ${x},${y}: view ${v.x},${v.y}`;
    }
    if (x === PX_W / 2) moved = seenAt.size;
  }
  check('the view stays inside the level in every corner at full shake', !bad, bad);
  check('a shake in the open moves the view', moved > 8, `${moved} places`);
}

// The camera looks ahead of the player and eases there.
{
  const game = createGame(madeUpLevel());
  const camera = createCamera(VIEW_W, VIEW_H);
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

// Every event the game can say makes something to see, and a reset clears it.
{
  const game = createGame(madeUpLevel());
  const sensors = new Float32Array(PROBES * 4);
  const rnd = mulberry32(3);
  const quiet = [];
  let fx = createFx();
  for (let i = 0; i < EVENT_KINDS - 1; i++) {
    fx = createFx();
    fx.update(game, sensors, dt);
    const before = fx.count;
    const e = madeUpEvent(i, game, rnd);
    fx.event(e, game);
    fx.update(game, sensors, dt);
    if (!(fx.count > before)) quiet.push(e.type);
  }
  check('every event in the game makes particles', quiet.length === 0, quiet.join(', '));
  const before = fx.count;
  fx.event({ type: 'neverHeardOfIt' }, game);
  fx.event({ type: 'gem' }, game);
  fx.event({}, game);
  check('an event nobody knows, or one with nothing in it, is ignored', fx.count === before);
  for (let i = 0; i < 30; i++) fx.event({ type: 'win' }, game);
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
  const camera = createCamera(VIEW_W, VIEW_H);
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
  const buried = lamps.filter((l) => !(l.x > 0 && l.y > 0 && l.x < PX_W && l.y < PX_H) || tiles[Math.floor(l.y / TILE) * W + Math.floor(l.x / TILE)] !== EMPTY);
  check(
    'there are lamps, each in open air inside the level',
    lamps.length >= 3 && buried.length === 0 && H > 0,
    `${lamps.length} lamps, ${buried.length} in rock`,
  );
}

// Two of everything: a made-up level that is level one with a twin of each part that sprays or
// sparks, far from the first, so that an effect that answered every part where the first of its
// kind is would be seen to. The buckets and the well are each given a tank over them, as level
// one's are, since where their stream lands is under the mouth of what pours into them.
function twinLevel() {
  const level = buildLevel();
  const twin = (def, move) => {
    const copy = structuredClone(def);
    copy.id = `${def.id}Twin`;
    move(copy);
    level.parts.splice(level.parts.indexOf(def) + 1, 0, copy);
    return copy;
  };
  // Each twin is moved so that it stands in open air, as its first does, far from the first.
  const tiles = (dx, dy = 0) => (p) => {
    p.x += dx;
    p.y += dy;
    if (p.plug) Object.assign(p.plug, { x: p.plug.x + dx, y: p.plug.y + dy });
  };
  twin(one(level, 'tank'), tiles(117, -30));
  twin(one(level, 'bucket'), tiles(117, -30));
  twin(all(level, 'tank')[2], tiles(-50, -30));
  twin(one(level, 'well'), tiles(-50, -30));
  twin(one(level, 'bars', 'gate'), tiles(-30, -20));
  twin(one(level, 'lift'), tiles(-60));
  twin(one(level, 'pit'), tiles(-60));
  twin(one(level, 'wheel'), (w) => ((w.cx -= 60 * TILE), (w.zone.x -= 60)));
  twin(one(level, 'exit'), (e) => (e.x -= 60 * TILE));
  return level;
}

// Where a part is, in level pixels, to look for what was thrown up about it.
function middle(p) {
  if (p.cx !== undefined) return [p.cx, p.cy];
  if (p.kind === 'gem' || p.kind === 'sprout') return [p.x, p.y];
  if (p.kind === 'exit' || p.kind === 'valve') return [p.x + p.w / 2, p.y + p.h / 2];
  // A lift is all of its shaft, from its floor to the top of its travel.
  if (p.kind === 'lift') return [(p.x + p.w / 2) * TILE, p.y * TILE - p.travel / 2];
  return [(p.x + p.w / 2) * TILE, (p.y + (p.h ?? 1) / 2) * TILE];
}

{
  const level = twinLevel();
  const reach = 110;
  // A canvas the size of the level, seen from its corner, so each rectangle drawn is at the level
  // pixel its particle is at; drawn once first, so the effects take the whole level to be on screen.
  const look = (fx) => {
    const ctx = { canvas: { width: PX_W, height: PX_H }, fillStyle: '', at: [], fillRect: (x, y) => ctx.at.push([x, y]) };
    fx.drawFront(ctx, { x: 0, y: 0 });
    return ctx.at;
  };
  const around = (dots, p) => {
    const [x, y] = middle(p);
    return dots.filter(([dx, dy]) => Math.abs(dx - x) < reach && Math.abs(dy - y) < reach).length;
  };
  const sensors = new Float32Array(PROBES * 4);
  // Each pair is the first of a kind and another far from it.
  const pairs = (game) =>
    ['bucket', 'well', 'pit', 'wheel', 'lift', 'exit'].map((k) => all(game, k)).concat([
      all(game, 'bars').filter((b) => b.flavour === 'gate'),
      [all(game, 'valve')[0], all(game, 'valve')[1]],
      [all(game, 'gem')[0], all(game, 'gem')[6]],
      [all(game, 'sprout')[0], all(game, 'sprout')[1]],
    ]);
  // Every gem taken and every exit put out of sight, unless asked for, so that their glints and
  // their light, which are there all the time, are not counted for anything else.
  const fresh = (exits = false) => {
    const game = createGame(level);
    for (const gem of all(game, 'gem')) gem.taken = true;
    if (!exits) for (const e of all(game, 'exit')) e.x = -10000;
    const fx = createFx();
    fx.drawBack({ canvas: { width: PX_W, height: PX_H }, fillStyle: '', fillRect() {} }, { x: 0, y: 0 });
    return { game, fx };
  };
  const wrong = [];
  const tried = [];
  // Each is tried both ways round, so the twin is answered where it is too, and not where the first is.
  for (const [a, b] of pairs(createGame(level)).flatMap(([x, y]) => [[x, y], [y, x]])) {
    const effect = EFFECTS[a.kind];
    const say = (what, game, fx, seen = []) => {
      const dots = [...seen, ...look(fx)];
      const [here, there] = [around(dots, game.byId[a.id]), around(dots, game.byId[b.id])];
      tried.push(`${a.kind} ${what}`);
      if (!(here > 0 && there === 0)) wrong.push(`${a.kind} ${what}: ${here} by ${a.id}, ${there} by ${b.id}`);
    };
    // Each event its effect throws something up for, said by the first of the pair.
    for (const type of Object.keys(effect.sparks ?? {})) {
      // The win is tried below, by itself: the rain that comes after it is the run's, and falls everywhere.
      if (type === 'win') continue;
      const { game, fx } = fresh();
      const [x, y] = middle(game.byId[a.id]);
      fx.event({ type, id: a.id, x, y, index: 0, got: 1 }, game);
      fx.update(still(game), sensors, dt);
      say(type, game, fx);
    }
    // Water running through the first of the pair alone, and the first alone moving.
    if (effect.spray) {
      const { game, fx } = fresh();
      const s = new Float32Array(PROBES * 4);
      s.set([3000, 0, 60000], a.slot * 4);
      if (a.kind === 'wheel') game.byId[a.id].omega = 6;
      for (let i = 0; i < 20; i++) fx.update(still(game), s, dt);
      say('spray', game, fx);
    }
    if (effect.moving) {
      const { game, fx } = fresh();
      const p = game.byId[a.id];
      for (let i = 1; i <= 40; i++) {
        if (p.kind === 'bars') p.open = i / 80;
        if (p.kind === 'lift') p.rise = i;
        if (p.kind === 'bucket') p.dy = i / 4;
        if (p.kind === 'valve') Object.assign(p, { open: true, spin: 0 });
        fx.update(still(game), sensors, dt);
      }
      say('moving', game, fx);
    }
    // What stands there, with its twin not there to give any: a gem taken, a sprout not in flower.
    if (effect.ambient && a.kind !== 'exit') {
      const { game, fx } = fresh();
      Object.assign(game.byId[b.id], { taken: true, open: false });
      Object.assign(game.byId[a.id], { taken: false, open: true });
      // What stands there comes now and then and goes, so it is looked for all along.
      const seen = [];
      for (let i = 0; i < 400; i++) {
        fx.update(still(game), sensors, dt);
        if (i % 10 === 0) seen.push(...look(fx));
      }
      say('ambient', game, fx, seen);
    }
  }
  check('with two of everything, each part sparks and sprays at its own place and not at its twin', wrong.length === 0 && tried.length >= 34, wrong.join('; ') || `${tried.length} tried: ${tried.join(', ')}`);

  // The win names the exit that was reached, and bursts there and not at the other. It is said
  // as the game says it: the second exit is reached, in a step of the game.
  const { game, fx } = fresh(true);
  const [first, second] = all(game, 'exit');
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

console.log(failed ? `${failed} failed` : 'sparks, camera and lights hold');
process.exit(failed ? 1 : 0);
