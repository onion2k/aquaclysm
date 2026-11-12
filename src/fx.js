// Everything that is only there to be seen: flame, sparks, smoke, dust, droplets, bubbles,
// spray, confetti and the dust in the air. None of it is read by the game, and the game runs
// the same with this file emptied. It is told what happens through the game's events, reads
// the game and the liquid's sensors once a step for what goes on happening, and draws onto the
// same canvases as the pixel art, a pixel or two at a time.
//
// The particles live in a pool of a fixed size, so an hour of play holds no more than a
// second does, and all chance comes from one seeded generator advanced only by `update` and
// `event`, never by drawing, so the same steps make the same picture however many frames
// were drawn between them.
import { CELL, CPT, GW, GH, TILE, SOLID_WATER, mulberry32 } from './level.js';
import { PROBE } from './game.js';
import { T } from './tuning.js';
import { LAMPS } from './lights.js';

// The Sweetie 16 colours the pixel art in draw.js is drawn with. They are said again here
// because draw.js keeps its own to itself, and a particle that is not one of them looks pasted on.
const P = {
  night: '#1a1c2c',
  plum: '#5d275d',
  red: '#b13e53',
  orange: '#ef7d57',
  yellow: '#ffcd75',
  lime: '#a7f070',
  green: '#38b764',
  teal: '#257179',
  navy: '#29366f',
  blue: '#3b5dc9',
  sky: '#41a6f6',
  cyan: '#73eff6',
  white: '#f4f4f4',
  silver: '#94b0c2',
  steel: '#566c86',
  slate: '#333c57',
  deep: '#232840',
};

const WARM = [1, 0.6, 0.25];
const COOL = [0.45, 0.95, 1];
const LIME = [0.6, 1, 0.4];
const spark = (ramp, glow) => ({ layer: 'front', gravity: 200, drag: 1.6, hit: 'bounce', tail: true, keep: true, ramp, glow, big: 0.3, fat: 0.5 });
const ring = (ramp) => ({ layer: 'front', gravity: 0, drag: 3.5, hit: 'none', keep: true, ramp, big: 0.55, fat: 1 });
const flare = (ramp) => ({ layer: 'front', gravity: 0, drag: 0, hit: 'none', keep: true, ramp, star: 4 });

// Every number of the effects. Speeds are level pixels a second, times are seconds, and a
// chance is the chance in one step.
export const FX = {
  seed: 20261112,
  // The ceiling: this many particles in the pool and this many motes, and never one more.
  particles: 720,
  motes: 64,
  // Lights lent to the post pass: flashes that fade, and the first few sparks that glow.
  flashes: 8,
  sparkLights: 6,
  sparkLight: { radius: 14, strength: 0.55 },

  // The jetpack: flame every step, embers and smoke by chance, and dust blown off any
  // ground the nozzle is within reach of.
  flame: 4,
  emberChance: 0.35,
  smokeChance: 0.75,
  washReach: 28,
  washChance: 0.7,
  // Landing dust, from the softest landing the game reports to the hardest fall.
  landFew: 5,
  landMany: 24,
  // A splash is a crown of this many droplets and one more for each this much speed.
  crown: 12,
  crownPerSpeed: 12,
  crownMost: 36,
  // Coming out of the water, the player drips for this long.
  dripSeconds: 1.6,
  dripChance: 0.5,
  // Under water the player breathes bubbles from this wetness up.
  bubbleFrom: 0.55,
  bubbleChance: 0.1,
  // Spray where a stream lands. A sensor's summed fall of this much is a full stream.
  streamFull: 40000,
  spray: 2.5,
  // The wheel flings water from its rim, fully at this turning speed.
  wheelFull: 6,
  wheelFling: 1.6,
  // A stream on the player's head, from this mean fall and this many particles.
  showerFall: 60,
  showerCount: 4,
  // Things that are there as long as the thing is: glints on gems, pollen, the exit's glow.
  gemGlint: 0.035,
  pollenChance: 0.06,
  portalChance: 0.3,
  // Machinery that grinds while it moves.
  grindDust: 0.5,
  grindSpark: 0.12,
  steamChance: 0.6,
  // Confetti falls from the top of the screen for this long after a win.
  winRain: 3,
  winRainPerStep: 3,

  // What each kind of particle is: which layer it is on (behind the liquid or in front),
  // how it falls and slows, what a wall does to it, the colours it goes through, and whether
  // it starts two pixels wide (`big` is the share of its life, `fat` the share of them),
  // trails a second pixel, sways, spins or gives light. A `star` is drawn as a cross that
  // many pixels long each way, shrinking as it ages. `keep` marks the ones that take a place
  // in a full pool rather than being dropped.
  kinds: {
    flame: { layer: 'front', gravity: 0, drag: 5, hit: 'die', ramp: [P.white, P.yellow, P.yellow, P.orange, P.orange, P.red, P.plum], big: 0.55, fat: 1 },
    ember: {
      layer: 'front',
      gravity: 240,
      drag: 1,
      hit: 'bounce',
      tail: true,
      ramp: [P.white, P.yellow, P.yellow, P.orange, P.orange, P.red, P.plum],
      glow: WARM,
    },
    smoke: {
      layer: 'back',
      gravity: -45,
      drag: 2.5,
      hit: 'none',
      ramp: [P.steel, P.steel, P.slate, P.slate, P.slate, P.deep, P.deep],
      big: 0.6,
      fat: 0.5,
      sway: 10,
      swayRate: 5,
    },
    dust: { layer: 'front', gravity: 30, drag: 4, hit: 'none', ramp: [P.white, P.silver, P.silver, P.steel, P.steel, P.slate], big: 0.3, fat: 0.3 },
    drop: { layer: 'front', gravity: 420, drag: 0.4, hit: 'die', tail: true, ramp: [P.white, P.cyan, P.cyan, P.sky, P.sky, P.blue], big: 0.5, fat: 0.3 },
    mist: { layer: 'front', gravity: 160, drag: 3, hit: 'die', ramp: [P.white, P.white, P.cyan, P.sky, P.blue] },
    bubble: { layer: 'front', gravity: -90, drag: 3.5, hit: 'die', ramp: [P.white, P.cyan, P.cyan, P.sky], big: 1, fat: 0.35, sway: 12, swayRate: 7 },
    steam: {
      layer: 'front',
      gravity: -60,
      drag: 2.5,
      hit: 'none',
      ramp: [P.white, P.white, P.silver, P.silver, P.steel],
      big: 0.6,
      fat: 0.7,
      sway: 8,
      swayRate: 4,
    },
    sparkWarm: spark([P.white, P.yellow, P.yellow, P.orange, P.red, P.plum], WARM),
    sparkCool: spark([P.white, P.white, P.cyan, P.sky, P.blue, P.navy], COOL),
    sparkLime: spark([P.white, P.lime, P.lime, P.green, P.teal, P.navy], LIME),
    ringWarm: ring([P.white, P.yellow, P.orange, P.red]),
    ringCool: ring([P.white, P.cyan, P.sky, P.blue]),
    ringLime: ring([P.white, P.lime, P.green, P.teal]),
    flareWarm: flare([P.white, P.white, P.yellow, P.orange]),
    flareCool: flare([P.white, P.white, P.cyan, P.sky]),
    flareLime: flare([P.white, P.white, P.lime, P.green]),
    glint: { layer: 'front', gravity: -20, drag: 2, hit: 'none', ramp: [P.white, P.cyan, P.white, P.yellow], cycle: 9, sway: 6, swayRate: 3 },
    pollen: { layer: 'front', gravity: -14, drag: 2, hit: 'none', ramp: [P.yellow, P.lime, P.white, P.lime], cycle: 5, sway: 10, swayRate: 2 },
    petal: {
      layer: 'front',
      gravity: 50,
      drag: 2.6,
      hit: 'settle',
      keep: true,
      pick: true,
      ramp: [P.red, P.orange, P.yellow, P.lime, P.white],
      flip: 7,
      sway: 26,
      swayRate: 4,
    },
    confetti: {
      layer: 'front',
      gravity: 110,
      drag: 2,
      hit: 'settle',
      keep: true,
      pick: true,
      ramp: [P.red, P.orange, P.yellow, P.lime, P.green, P.sky, P.cyan, P.white, P.blue],
      flip: 9,
      sway: 34,
      swayRate: 5,
    },
    portal: { layer: 'front', gravity: -30, drag: 1, hit: 'none', ramp: [P.white, P.lime, P.lime, P.green, P.teal] },
  },
};

const NAMES = Object.keys(FX.kinds);
const KINDS = NAMES.map((name) => FX.kinds[name]);
const K = Object.fromEntries(NAMES.map((name, i) => [name, i]));
const HIT = { none: 0, die: 1, bounce: 2, settle: 3 };
const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export function createFx() {
  const MAX = FX.particles;
  const x = new Float32Array(MAX);
  const y = new Float32Array(MAX);
  const vx = new Float32Array(MAX);
  const vy = new Float32Array(MAX);
  const age = new Float32Array(MAX);
  const ttl = new Float32Array(MAX);
  const kind = new Uint8Array(MAX);
  // A number from 0 to 255 each particle keeps for life, for what makes it itself: its
  // colour if it has one of its own, its width, and where it is in its sway.
  const vary = new Uint8Array(MAX);
  const resting = new Uint8Array(MAX);
  // Motes are not born and do not die: there are always the same few, wherever the screen is.
  const moteX = new Float32Array(FX.motes);
  const moteY = new Float32Array(FX.motes);
  const flashes = Array.from({ length: FX.flashes }, () => ({ x: 0, y: 0, radius: 0, strength: 0, rgb: WARM, age: 0, ttl: 0 }));

  let rnd = mulberry32(FX.seed);
  let n = 0;
  let steal = 0;
  let nextFlash = 0;
  let clock = 0;
  let mask = null;
  // What the game was doing a step ago, to see what has changed.
  let stride = 0;
  let dripping = 0;
  let raining = 0;
  let gateWas = 0;
  let doorWas = 0;
  let riseWas = 0;
  let sinkWas = 0;

  const range = (lo, hi) => lo + (hi - lo) * rnd();
  const either = () => (rnd() < 0.5 ? -1 : 1);
  // True this often. A rate above one is that many for certain and the rest by chance.
  const times = (rate) => Math.floor(rate) + (rnd() < rate - Math.floor(rate) ? 1 : 0);

  function emit(k, px, py, pvx, pvy, life) {
    let i = n;
    if (n >= MAX) {
      // A full pool drops what is only passing, and makes room for what must be seen by
      // taking the place of whichever particle is next in turn.
      if (!KINDS[k].keep) return;
      i = steal = (steal + 1) % MAX;
    } else {
      n++;
    }
    x[i] = px;
    y[i] = py;
    vx[i] = pvx;
    vy[i] = pvy;
    age[i] = 0;
    ttl[i] = life;
    kind[i] = k;
    vary[i] = rnd() * 256;
    resting[i] = 0;
  }

  function remove(i) {
    n--;
    x[i] = x[n];
    y[i] = y[n];
    vx[i] = vx[n];
    vy[i] = vy[n];
    age[i] = age[n];
    ttl[i] = ttl[n];
    kind[i] = kind[n];
    vary[i] = vary[n];
    resting[i] = resting[n];
  }

  // The same mask the player and the liquid collide with, read and never written.
  function solid(px, py) {
    const cx = Math.floor(px / CELL);
    const cy = Math.floor(py / CELL);
    if (cx < 0 || cy < 0 || cx >= GW || cy >= GH) return true;
    return mask ? (mask[cy * GW + cx] & SOLID_WATER) !== 0 : false;
  }

  function flash(px, py, radius, strength, rgb, life) {
    Object.assign(flashes[nextFlash], { x: px, y: py, radius, strength, rgb, age: 0, ttl: life });
    nextFlash = (nextFlash + 1) % FX.flashes;
  }

  // Thrown every way from a point, with a kick upward.
  function burst(k, px, py, count, slow, fast, short, long, up = 0) {
    for (let i = 0; i < count; i++) {
      const a = rnd() * TAU;
      const s = range(slow, fast);
      emit(k, px, py, Math.cos(a) * s, Math.sin(a) * s - up, range(short, long));
    }
  }

  // An even circle of pixels flying outward: the shock of something happening.
  function shock(k, px, py, count, speed, life) {
    const turn = rnd() * TAU;
    for (let i = 0; i < count; i++) {
      const a = turn + (i / count) * TAU;
      emit(k, px + Math.cos(a) * 2, py + Math.sin(a) * 2, Math.cos(a) * speed, Math.sin(a) * speed, life);
    }
  }

  // Thrown from along a line, each a little to one side or the other and mostly up or down.
  function spill(k, x0, x1, py, count, across, slow, fast, short, long) {
    for (let i = 0; i < count; i++) emit(k, range(x0, x1), py, range(-across, across), range(slow, fast), range(short, long));
  }

  const fx = {
    // The most particles there can ever be, motes included.
    ceiling: MAX + FX.motes,
    get count() {
      return n + FX.motes;
    },
    // What the screen showed when this last drew, which is how the lights and the motes know
    // where the screen is. Its width is nothing until the first frame.
    view: { x: 0, y: 0, w: 0, h: 0 },

    reset() {
      rnd = mulberry32(FX.seed);
      n = 0;
      steal = 0;
      clock = 0;
      stride = 0;
      dripping = raining = 0;
      gateWas = doorWas = riseWas = sinkWas = 0;
      for (const f of flashes) f.ttl = 0;
      // Scattered anywhere at all: `update` wraps them onto wherever the screen is.
      for (let i = 0; i < FX.motes; i++) {
        moteX[i] = rnd() * 4096;
        moteY[i] = rnd() * 4096;
      }
    },

    // Called once for every event of every step, straight after the step.
    event(e, game) {
      if (!e || !game) return;
      mask = game.mask;
      const L = game.level;
      const p = game.player;
      const feetX = p.x + T.playerW / 2;
      const feetY = p.y + T.playerH;
      const here = Number.isFinite(e.x) && Number.isFinite(e.y);

      if (e.type === 'valve') {
        const v = game.valves[e.index];
        const vx0 = here ? e.x : v ? v.x + v.w / 2 : feetX;
        const vy0 = here ? e.y : v ? v.y + v.h / 2 : feetY;
        emit(K.flareWarm, vx0, vy0, 0, 0, 0.22);
        shock(K.ringWarm, vx0, vy0, 26, 150, 0.4);
        burst(K.sparkWarm, vx0, vy0, 28, 50, 190, 0.45, 1.1, 40);
        burst(K.steam, vx0, vy0, 8, 5, 30, 0.5, 1, 20);
        flash(vx0, vy0, 80, 1.6, WARM, 0.45);
      } else if (e.type === 'gem' && here) {
        // The last gem of all is a bigger moment than the first.
        const last = game.gems && game.gems.total > 0 && e.got >= game.gems.total;
        emit(K.flareCool, e.x, e.y, 0, 0, 0.2);
        shock(K.ringCool, e.x, e.y, last ? 28 : 14, last ? 150 : 100, 0.3);
        burst(K.glint, e.x, e.y, last ? 24 : 12, 10, 60, 0.5, 1, 20);
        burst(K.sparkCool, e.x, e.y, last ? 20 : 9, 40, 130, 0.3, 0.6, 25);
        flash(e.x, e.y, last ? 90 : 60, 1.4, COOL, 0.4);
      } else if (e.type === 'bloom' && here) {
        emit(K.flareLime, e.x, e.y - 3, 0, 0, 0.22);
        shock(K.ringLime, e.x, e.y - 3, 18, 110, 0.35);
        burst(K.petal, e.x, e.y - 3, 22, 20, 85, 1, 1.8, 50);
        burst(K.pollen, e.x, e.y - 3, 8, 5, 30, 0.8, 1.5, 15);
        flash(e.x, e.y, 75, 1.3, [1, 0.85, 0.5], 0.6);
      } else if (e.type === 'gateOpen' || e.type === 'doorOpen') {
        // The bars slam home into the roof of their slot: sparks from there, and dust shaken out of the frame.
        const r = e.type === 'gateOpen' ? L.gate : L.door;
        const x0 = r.x * TILE;
        const x1 = x0 + r.w * TILE;
        const top = r.y * TILE;
        spill(K.sparkWarm, x0, x1, top + 2, 16, 70, 10, 130, 0.35, 0.8);
        for (let i = 0; i < 14; i++) emit(K.dust, range(x0 - 2, x1 + 2), top + rnd() * r.h * TILE, range(-12, 12), range(5, 40), range(0.4, 0.9));
        flash((x0 + x1) / 2, top + 4, 70, 1.3, WARM, 0.4);
      } else if (e.type === 'bucketFull') {
        // Water leaps over the rim as the bucket gives, and its mark turns green.
        const b = L.bucket;
        const x0 = b.x * TILE;
        const x1 = x0 + b.w * TILE;
        const rim = b.y * TILE + game.bucket.dy;
        spill(K.drop, x0, x1, rim - 1, 16, 40, -120, -40, 0.4, 0.8);
        burst(K.sparkLime, x0 + 4, rim + (b.h * TILE) / 2, 10, 20, 90, 0.3, 0.6, 20);
        shock(K.ringLime, (x0 + x1) / 2, rim + (b.h * TILE) / 2, 14, 90, 0.25);
        flash((x0 + x1) / 2, rim + (b.h * TILE) / 2, 60, 1, LIME, 0.4);
      } else if (e.type === 'liftTop') {
        // The platform knocks against its stops at either end.
        const lf = L.lift;
        const x0 = lf.x * TILE;
        const x1 = x0 + lf.w * TILE;
        const top = lf.y * TILE - lf.travel;
        for (const [ex, side] of [
          [x0, 1],
          [x1, -1],
        ])
          for (let i = 0; i < 7; i++) emit(K.sparkWarm, ex, top + 2, side * range(10, 90), range(-80, 20), range(0.3, 0.6));
        spill(K.dust, x0, x1, top + TILE, 8, 15, 5, 35, 0.4, 0.8);
        flash((x0 + x1) / 2, top, 55, 1, WARM, 0.3);
      } else if (e.type === 'land') {
        // Nothing is kicked up from under water.
        if (p.wet > 0.3) return;
        const hard = clamp(((e.speed || 0) - 40) / (T.maxFall - 40), 0, 1);
        const count = Math.round(FX.landFew + (FX.landMany - FX.landFew) * hard);
        for (let i = 0; i < count; i++) {
          const side = i % 2 ? 1 : -1;
          emit(K.dust, feetX + side * range(1, 5), feetY - 1, side * range(12, 50 + 130 * hard), -range(2, 12 + 45 * hard), range(0.25, 0.45 + 0.35 * hard));
        }
      } else if (e.type === 'splash') {
        // The event is said when the player is half under, so the surface is about at their middle.
        const sx = here ? e.x : feetX;
        const sy = (here ? e.y : feetY) - T.playerH * 0.45;
        const speed = e.speed || 0;
        const count = Math.min(FX.crownMost, Math.round(FX.crown + speed / FX.crownPerSpeed));
        for (let i = 0; i < count; i++) {
          // Each side fans out from near upright to well over, the outer ones lower: a crown.
          const side = i % 2 ? 1 : -1;
          const lean = range(0.15, 1.1);
          const s = range(60, 105 + speed * 0.5) * (1.15 - lean * 0.4);
          emit(K.drop, sx + side * range(3, 8), sy, side * Math.sin(lean) * s + p.vx * 0.3, -Math.cos(lean) * s, range(0.45, 0.9));
        }
        spill(K.mist, sx - 8, sx + 8, sy, 8, 35, -60, -10, 0.25, 0.5);
        spill(K.bubble, sx - 5, sx + 5, sy + 6, 7, 12, 10, 50, 0.3, 0.7);
      } else if (e.type === 'surface') {
        const sx = here ? e.x : feetX;
        const sy = (here ? e.y : feetY) - 2;
        spill(K.drop, sx - 6, sx + 6, sy, 9, 45, -85, -30, 0.35, 0.6);
        spill(K.mist, sx - 6, sx + 6, sy, 4, 25, -40, -10, 0.2, 0.4);
        dripping = FX.dripSeconds;
      } else if (e.type === 'jetOn') {
        const nx = p.x + (p.facing < 0 ? 9 : 1);
        if (p.wet > FX.bubbleFrom) return void spill(K.bubble, nx - 2, nx + 2, feetY, 6, 14, 10, 50, 0.3, 0.6);
        spill(K.ember, nx - 1, nx + 1, feetY, 6, 45, 40, 150, 0.25, 0.55);
        spill(K.smoke, nx - 2, nx + 2, feetY + 2, 2, 10, 5, 25, 0.5, 0.9);
        flash(nx, feetY + 3, 34, 0.9, WARM, 0.15);
      } else if (e.type === 'jetOff') {
        const nx = p.x + (p.facing < 0 ? 9 : 1);
        spill(p.wet > FX.bubbleFrom ? K.bubble : K.smoke, nx - 2, nx + 2, feetY + 1, 3, 8, 0, 20, 0.5, 1);
      } else if (e.type === 'fuelOut') {
        // The pack coughs: a clot of smoke and the last embers falling out of it.
        const nx = p.x + (p.facing < 0 ? 9 : 1);
        spill(K.smoke, nx - 3, nx + 3, feetY, 8, 14, -5, 25, 0.7, 1.3);
        spill(K.ember, nx - 1, nx + 1, feetY, 5, 25, 10, 70, 0.4, 0.8);
      } else if (e.type === 'win') {
        const ex = L.exit.x + L.exit.w / 2;
        const ey = L.exit.y + L.exit.h / 2;
        emit(K.flareLime, ex, ey, 0, 0, 0.3);
        shock(K.ringLime, ex, ey, 32, 190, 0.5);
        burst(K.confetti, ex, ey - 6, 110, 30, 230, 2.5, 4.5, 100);
        burst(K.sparkLime, ex, ey, 24, 40, 170, 0.4, 0.9, 40);
        flash(ex, ey, 150, 2, LIME, 0.9);
        raining = FX.winRain;
      }
    },

    // Called once a step. `sensors` are the liquid's readings, as the game sees them.
    update(game, sensors, dt) {
      mask = game.mask;
      clock += dt;
      const L = game.level;
      const p = game.player;
      const feetX = p.x + T.playerW / 2;
      const feetY = p.y + T.playerH;

      // Where the screen is. Before the first frame, and in a tool that never draws, it is
      // taken to be centred on the player.
      const v = fx.view;
      const vw = v.w || 480;
      const vh = v.h || 270;
      const vx0 = v.w ? v.x : feetX - vw / 2;
      const vy0 = v.w ? v.y : feetY - vh / 2;
      // Nothing is spent on what is too far off the screen to fly into it.
      const near = (px, py, pad = 24) => px > vx0 - pad && px < vx0 + vw + pad && py > vy0 - pad && py < vy0 + vh + pad;

      // The jetpack. Under water it blows bubbles; in air, flame that carries on from the
      // little one draw.js paints at the nozzle, embers that fall and bounce, and smoke that
      // rises behind the liquid. Over ground, its wash blows dust out sideways.
      const nx = p.x + (p.facing < 0 ? 9 : 1);
      const ny = p.y + 13;
      if (p.thrusting && p.wet > FX.bubbleFrom) {
        for (let i = 0; i < 2; i++) emit(K.bubble, nx + range(-2, 2), ny + 2, range(-25, 25), range(20, 90), range(0.35, 0.8));
      } else if (p.thrusting) {
        for (let i = 0; i < FX.flame; i++)
          emit(K.flame, nx + range(-0.5, 1.5), ny + rnd() * 2, p.vx * 0.3 + range(-22, 22), range(70, 160) + Math.max(0, p.vy * 0.4), range(0.08, 0.22));
        if (rnd() < FX.emberChance) emit(K.ember, nx + rnd(), ny + 3, p.vx * 0.5 + range(-50, 50), range(60, 170), range(0.35, 0.8));
        if (rnd() < FX.smokeChance) emit(K.smoke, nx + range(-2, 3), ny + range(6, 12), p.vx * 0.2 + range(-10, 10), range(15, 45), range(0.7, 1.4));
        for (let d = 2; d <= FX.washReach; d += CELL) {
          if (!solid(nx, ny + d)) continue;
          if (rnd() < FX.washChance * (1 - d / FX.washReach))
            emit(K.dust, nx + range(-3, 4), ny + d - 1, either() * range(25, 85), -range(4, 26), range(0.25, 0.5));
          break;
        }
      }

      // A puff from the heel at every stride.
      const now = p.onGround ? Math.floor(p.walk) : 0;
      if (now !== stride && now > 0 && p.wet < 0.3) spill(K.dust, feetX - p.facing * 4, feetX - p.facing * 2, feetY - 1, 2, 14, -18, -4, 0.25, 0.45);
      stride = now;

      // Under, the player breathes; just out, they drip.
      if (p.wet > FX.bubbleFrom && rnd() < FX.bubbleChance + Math.abs(p.vx) * 0.002)
        emit(K.bubble, feetX + range(-3, 3), p.y + 3, range(-6, 6), -8, range(0.3, 0.4 + 0.5 * p.wet));
      if (dripping > 0) {
        dripping -= dt;
        if (p.wet < 0.3 && rnd() < (FX.dripChance * dripping) / FX.dripSeconds)
          emit(K.drop, p.x + rnd() * T.playerW, feetY - rnd() * 5, p.vx * 0.3, range(0, 20), range(0.4, 0.7));
      }

      // A stream on the player's head breaks into spray.
      const on = sensors[PROBE.PLAYER * 4];
      if (on >= FX.showerCount && p.wet < 0.45 && sensors[PROBE.PLAYER * 4 + 2] / on > FX.showerFall && rnd() < on / 20) {
        emit(K.drop, p.x + rnd() * T.playerW, p.y + 1, either() * range(20, 70), -range(10, 60), range(0.3, 0.55));
      }

      // Spray where a stream lands. The sensor's summed fall says how much water is coming
      // down and its count how full the box is, which is how high the surface it lands on is.
      const stream = (probe, x0, x1, top, bottom, cells) => {
        const power = clamp(sensors[probe * 4 + 2] / FX.streamFull, 0, 1);
        if (power < 0.03) return;
        const full = clamp(sensors[probe * 4] / (cells * T.rest), 0, 1);
        const sy = bottom - full * (bottom - top);
        if (!near((x0 + x1) / 2, sy, 40)) return;
        const reach = Math.sqrt(power);
        for (let i = times(power * FX.spray); i > 0; i--)
          emit(K.mist, range(x0, x1), sy - 1, range(-1, 1) * (15 + 50 * reach), -range(15, 30 + 95 * reach), range(0.2, 0.55));
        if (rnd() < power * 0.5) emit(K.drop, range(x0, x1), sy - 1, range(-1, 1) * (25 + 60 * reach), -range(40, 70 + 80 * reach), range(0.35, 0.7));
      };
      const b = L.bucket;
      const by = b.y * TILE + game.bucket.dy;
      stream(PROBE.BUCKET, L.plugs[0].x * TILE, (L.plugs[0].x + L.plugs[0].w) * TILE, by + TILE, by + (b.h - 1) * TILE, (b.w - 2) * (b.h - 2) * CPT * CPT);
      const w = L.well;
      stream(PROBE.WELL, L.plugs[1].x * TILE, (L.plugs[1].x + L.plugs[1].w) * TILE, w.y * TILE, (w.y + w.h) * TILE, w.w * w.h * CPT * CPT);
      const pit = L.pit;
      stream(PROBE.PIT, pit.x * TILE, pit.x * TILE + 28, pit.y * TILE, (pit.y + pit.h) * TILE, pit.w * pit.h * CPT * CPT);

      // The wheel: mist where the stream strikes its top, and water flung off the rim the
      // way it turns, faster the faster it goes.
      const wh = L.wheel;
      const turning = clamp(game.wheel.omega / FX.wheelFull, 0, 1);
      if (near(wh.cx, wh.cy, 60)) {
        const power = clamp(sensors[PROBE.WHEEL * 4 + 2] / FX.streamFull, 0, 1);
        for (let i = times(power * FX.spray); i > 0; i--) emit(K.mist, wh.cx + range(-9, 9), wh.cy - wh.r - 1, range(-55, 55), -range(10, 80), range(0.2, 0.5));
        for (let i = times(turning * FX.wheelFling); i > 0; i--) {
          const a = range(-2.6, 0.9);
          const rim = game.wheel.omega * wh.r * 0.75;
          const out = range(5, 30);
          emit(
            rnd() < 0.5 ? K.drop : K.mist,
            wh.cx + Math.cos(a) * wh.r,
            wh.cy + Math.sin(a) * wh.r,
            -Math.sin(a) * rim + Math.cos(a) * out,
            Math.cos(a) * rim + Math.sin(a) * out - 15,
            range(0.25, 0.6),
          );
        }
      }

      // Machinery grinds while it moves: dust from the foot of the bars as they rise, the
      // odd spark from the slot, sparks from the lift's ends, drips from under the bucket.
      const grind = (r, open, was) => {
        if (!(open > was && open < 1)) return;
        const x0 = r.x * TILE;
        const foot = r.y * TILE + r.h * TILE * (1 - open);
        if (!near(x0, foot)) return;
        if (rnd() < FX.grindDust) emit(K.dust, x0 + rnd() * r.w * TILE, foot, range(-10, 10), range(5, 30), range(0.3, 0.6));
        if (rnd() < FX.grindSpark) emit(K.sparkWarm, x0 + rnd() * r.w * TILE, r.y * TILE + 1, range(-40, 40), range(10, 60), range(0.25, 0.5));
      };
      grind(L.gate, game.gate.open, gateWas);
      grind(L.door, game.door.open, doorWas);
      gateWas = game.gate.open;
      doorWas = game.door.open;
      const lf = L.lift;
      if (game.lift.rise > riseWas && rnd() < FX.grindSpark * 2) {
        const side = either();
        emit(
          K.sparkWarm,
          lf.x * TILE + (side > 0 ? lf.w * TILE - 1 : 0),
          lf.y * TILE - game.lift.rise + 4,
          -side * range(5, 40),
          range(10, 70),
          range(0.25, 0.5),
        );
      }
      riseWas = game.lift.rise;
      if (game.bucket.dy > sinkWas && rnd() < FX.grindDust)
        emit(K.drop, (b.x + rnd() * b.w) * TILE, by + b.h * TILE, range(-8, 8), range(0, 20), range(0.3, 0.6));
      sinkWas = game.bucket.dy;

      // A valve hisses steam for as long as its handle is still turning.
      for (const valve of game.valves) {
        if (valve.open && valve.spin < 1 && rnd() < FX.steamChance)
          emit(K.steam, valve.x + valve.w / 2 + range(-3, 3), valve.y + valve.h / 2, range(-25, 25), -range(10, 50), range(0.4, 0.9));
      }

      // What is there for as long as the thing is: a glint now and then on each gem left, pollen
      // off each flower, and light rising in the mouth of the exit. Only what is on screen.
      const gems = game.gems ? game.gems.list : [];
      for (let i = 0; i < gems.length; i++) {
        const gem = gems[i];
        if (!gem.taken && near(gem.x, gem.y, 0) && rnd() < FX.gemGlint) emit(K.glint, gem.x + range(-5, 5), gem.y + range(-5, 5), 0, -6, range(0.3, 0.7));
      }
      const sprouts = game.blooms ? game.blooms.list : [];
      for (let i = 0; i < sprouts.length; i++) {
        const s = sprouts[i];
        if (s.open && near(s.x, s.y, 0) && rnd() < FX.pollenChance)
          emit(K.pollen, s.x + range(-6, 6), s.y + range(-8, 2), range(-6, 6), -range(4, 14), range(0.8, 1.6));
      }
      const ex = L.exit;
      if (near(ex.x + ex.w / 2, ex.y + ex.h / 2, 0) && rnd() < FX.portalChance * (game.won ? 3 : 1)) {
        emit(K.portal, ex.x + range(4, ex.w - 4), ex.y + ex.h - rnd() * 8, range(-4, 4), -range(8, 30), range(0.5, 1.1));
      }

      // After a win, confetti keeps coming down across the whole screen for a while.
      if (raining > 0) {
        raining -= dt;
        for (let i = 0; i < FX.winRainPerStep; i++) emit(K.confetti, vx0 + rnd() * vw, vy0 - 2, range(-25, 25), range(20, 80), range(3, 5));
      }

      // Every particle: older, pulled, slowed, moved, and stopped by the level the way its kind is.
      for (let i = 0; i < n; i++) {
        age[i] += dt;
        if (age[i] >= ttl[i]) {
          remove(i--);
          continue;
        }
        if (resting[i]) continue;
        const k = KINDS[kind[i]];
        vy[i] += k.gravity * dt;
        const keep = 1 - Math.min(1, k.drag * dt);
        vx[i] *= keep;
        vy[i] *= keep;
        const sway = k.sway ? Math.sin(age[i] * k.swayRate + vary[i]) * k.sway : 0;
        const tx = x[i] + (vx[i] + sway) * dt;
        const ty = y[i] + vy[i] * dt;
        const hit = HIT[k.hit];
        if (hit && solid(tx, ty)) {
          if (hit === HIT.die) {
            remove(i--);
          } else if (hit === HIT.settle) {
            resting[i] = 1;
          } else if (!solid(tx, y[i])) {
            // A floor or a roof: it comes back off it with less than it had.
            x[i] = tx;
            vy[i] *= -0.45;
            vx[i] *= 0.7;
          } else {
            vx[i] *= -0.45;
          }
          continue;
        }
        x[i] = tx;
        y[i] = ty;
      }

      // The motes drift, and are wrapped round the screen so there are always as many in sight.
      const mw = vw + 32;
      const mh = vh + 32;
      for (let i = 0; i < FX.motes; i++) {
        moteX[i] += (3 + Math.sin(clock * 0.5 + i * 1.7) * 4) * dt;
        moteY[i] += (-1.5 + Math.cos(clock * 0.37 + i * 2.3) * 3) * dt;
        moteX[i] = vx0 - 16 + ((((moteX[i] - vx0 + 16) % mw) + mw) % mw);
        moteY[i] = vy0 - 16 + ((((moteY[i] - vy0 + 16) % mh) + mh) % mh);
      }

      for (const f of flashes) if (f.ttl > 0 && (f.age += dt) >= f.ttl) f.ttl = 0;
    },

    // Hands each light the effects give to `put(x, y, radius, strength, red, green, blue)`:
    // the flash of each burst while it fades, and a few of the sparks that glow.
    lights(put) {
      for (const f of flashes) {
        if (f.ttl <= 0) continue;
        const left = 1 - f.age / f.ttl;
        put(f.x, f.y, f.radius * (0.6 + 0.4 * left), f.strength * left * left, f.rgb[0], f.rgb[1], f.rgb[2]);
      }
      let lit = 0;
      for (let i = 0; i < n && lit < FX.sparkLights; i++) {
        const glow = KINDS[kind[i]].glow;
        if (!glow) continue;
        put(x[i], y[i], FX.sparkLight.radius, FX.sparkLight.strength * (1 - age[i] / ttl[i]), glow[0], glow[1], glow[2]);
        lit++;
      }
    },

    // Drawn behind the liquid, then in front of it. `cam` is the camera's view, in level pixels.
    drawBack(ctx, cam) {
      const w = ctx.canvas.width;
      const h = ctx.canvas.height;
      fx.view.x = cam.x;
      fx.view.y = cam.y;
      fx.view.w = w;
      fx.view.h = h;

      // The motes, most of them barely there and a few catching the light as they turn.
      for (let i = 0; i < FX.motes; i++) {
        const sx = Math.floor(moteX[i]) - cam.x;
        const sy = Math.floor(moteY[i]) - cam.y;
        if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
        const turn = Math.sin(clock * 1.3 + i * 5.1);
        ctx.fillStyle = turn > 0.85 ? P.silver : turn > 0.2 ? P.steel : P.slate;
        ctx.fillRect(sx, sy, 1, 1);
      }

      // A lantern on the wall wherever lights.js hangs a lamp, so the light has something to come from.
      for (let i = 0; i < LAMPS.length; i++) {
        const lx = Math.round(LAMPS[i].x) - cam.x;
        const ly = Math.round(LAMPS[i].y) - cam.y;
        if (lx < 4 || ly < 8 || lx >= w - 4 || ly >= h - 4) continue;
        ctx.fillStyle = P.steel;
        ctx.fillRect(lx, ly - 6, 1, 2);
        ctx.fillRect(lx - 2, ly - 4, 5, 1);
        ctx.fillStyle = P.orange;
        ctx.fillRect(lx - 1, ly - 3, 3, 4);
        ctx.fillStyle = P.yellow;
        ctx.fillRect(lx - 1, ly - 3, 3, 3);
        ctx.fillStyle = P.white;
        ctx.fillRect(lx, ly - 2 + (Math.floor(clock * 7 + i * 3) % 3 === 0 ? 1 : 0), 1, 2);
        ctx.fillStyle = P.slate;
        ctx.fillRect(lx - 2, ly + 1, 5, 1);
      }
      drawLayer(ctx, cam, 'back');
    },
    drawFront(ctx, cam) {
      drawLayer(ctx, cam, 'front');
    },
  };

  function drawLayer(ctx, cam, layer) {
    const w = ctx.canvas.width;
    const h = ctx.canvas.height;
    let colour = '';
    const dot = (c, sx, sy, dw, dh) => {
      if (c !== colour) ctx.fillStyle = colour = c;
      ctx.fillRect(sx, sy, dw, dh);
    };
    for (let i = 0; i < n; i++) {
      const k = KINDS[kind[i]];
      if (k.layer !== layer) continue;
      const sx = Math.floor(x[i]) - cam.x;
      const sy = Math.floor(y[i]) - cam.y;
      if (sx < -2 || sy < -2 || sx > w || sy > h) continue;
      const ramp = k.ramp;
      const life = age[i] / ttl[i];
      const at = k.pick
        ? vary[i] % ramp.length
        : k.cycle
          ? Math.floor(age[i] * k.cycle + vary[i]) % ramp.length
          : Math.min(ramp.length - 1, Math.floor(life * ramp.length));
      if (k.flip) {
        // A flat thing turning as it falls: seen flat on, then edge on one way, then the other.
        const turn = resting[i] ? 0 : Math.floor(age[i] * k.flip + vary[i]) % 4;
        dot(ramp[at], sx, sy, turn === 1 ? 1 : 2, turn === 3 ? 1 : 2);
        continue;
      }
      if (k.star) {
        // A cross of light at the heart of a burst, long at first and drawing in.
        const arm = Math.round(k.star * (1 - life));
        dot(ramp[at], sx - arm, sy, arm * 2 + 1, 1);
        dot(ramp[at], sx, sy - arm, 1, arm * 2 + 1);
        continue;
      }
      if (k.tail) {
        // A second, dimmer pixel where it was a moment ago, so a fast one reads as a streak.
        const bx = Math.floor(x[i] - vx[i] * 0.03) - cam.x;
        const by = Math.floor(y[i] - vy[i] * 0.03) - cam.y;
        if ((bx !== sx || by !== sy) && bx >= -2 && by >= -2 && bx <= w && by <= h) dot(ramp[Math.min(ramp.length - 1, at + 2)], bx, by, 1, 1);
      }
      const size = life < (k.big || 0) && vary[i] < (k.fat || 0) * 256 ? 2 : 1;
      dot(ramp[at], sx, sy, size, size);
    }
  }

  fx.reset();
  return fx;
}
