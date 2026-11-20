// Everything that is only there to be seen: flame, sparks, smoke, dust, droplets, bubbles,
// spray, confetti and the dust in the air. None of it is read by the game, and the game runs
// the same with this file emptied. It is told what happens through the game's events, reads
// the game and the liquid's sensors once a step for what goes on happening, and draws onto the
// same canvases as the pixel art, a pixel or two at a time.
//
// It knows no kind of part. What a part's events throw up and what it sprays, throws off as it
// moves or gives off as it stands is said by its kind's effect, in `src/effects/`; this file is
// the machinery they throw with: the pool and its ceiling, the seeded chance, the flashes, how
// each kind of particle moves and is drawn, and what is nobody's part: the jetpack, the
// player's landings, splashes and drips, the confetti after a win, and the motes in the air.
//
// The particles live in a pool of a fixed size, so an hour of play holds no more than a
// second does, and all chance comes from one seeded generator advanced only by `update` and
// `event`, never by drawing, so the same steps make the same picture however many frames
// were drawn between them.
import { CELL, sizeOf, SOLID_WATER, mulberry32 } from './level.js';
import { PROBE, PROBES, TINT, hiddenOf } from './game.js';
import { T } from './tuning.js';
import { gather, effectsOf, partOf, answer } from './effects/index.js';
import { LIQUID } from './palette.js';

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

// The ramp of each particle water throws up (a drop, mist, a bubble) in a liquid's tones (`LIQUID` in src/palette.js): white, the pale band, the
// body and the deep, as `drop`, `mist` and `bubble` have always gone in water's. They are said here once, for all three liquids.
const wet = (t) => ({
  drop: [P.white, t.band, t.band, t.body, t.body, t.deep],
  mist: [P.white, P.white, t.band, t.body, t.deep],
  bubble: [P.white, t.band, t.band, t.body],
});
const WET = { water: wet(LIQUID.water), yellow: wet(LIQUID.yellow), green: wet(LIQUID.green) };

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
  // The down burn: bubbles a step driven down from the feet in a dive, across this far either side
  // of the middle of the player (the burn's width), and the chance a step of a spark from under the
  // feet where it plays on what they stand on.
  burnBubbles: 2,
  burnRing: 12,
  burnSparks: 0.6,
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
  // A stream on the player's head, from this mean fall and this many particles.
  showerFall: 60,
  showerCount: 4,
  // Machinery that grinds while it moves: the chance of dust, and of a spark, in a step.
  grindDust: 0.5,
  grindSpark: 0.12,
  // Every kind's own numbers, said in its effect in `src/effects/`, and gathered here for the panel.
  ...gather('sparks'),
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
    drop: { layer: 'front', gravity: 420, drag: 0.4, hit: 'die', tail: true, ramp: WET.water.drop, big: 0.5, fat: 0.3 },
    mist: { layer: 'front', gravity: 160, drag: 3, hit: 'die', ramp: WET.water.mist },
    bubble: { layer: 'front', gravity: -90, drag: 3.5, hit: 'die', ramp: WET.water.bubble, big: 1, fat: 0.35, sway: 12, swayRate: 7 },
    // The same three in yellow and in green, thrown where that is what the water is (`as` below).
    dropYellow: { layer: 'front', gravity: 420, drag: 0.4, hit: 'die', tail: true, ramp: WET.yellow.drop, big: 0.5, fat: 0.3 },
    mistYellow: { layer: 'front', gravity: 160, drag: 3, hit: 'die', ramp: WET.yellow.mist },
    bubbleYellow: { layer: 'front', gravity: -90, drag: 3.5, hit: 'die', ramp: WET.yellow.bubble, big: 1, fat: 0.35, sway: 12, swayRate: 7 },
    dropGreen: { layer: 'front', gravity: 420, drag: 0.4, hit: 'die', tail: true, ramp: WET.green.drop, big: 0.5, fat: 0.3 },
    mistGreen: { layer: 'front', gravity: 160, drag: 3, hit: 'die', ramp: WET.green.mist },
    bubbleGreen: { layer: 'front', gravity: -90, drag: 3.5, hit: 'die', ramp: WET.green.bubble, big: 1, fat: 0.35, sway: 12, swayRate: 7 },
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
// A drop, a bit of mist or a bubble in the liquid it is thrown of: `as(K.drop, 1)` is a yellow one. Water's is the kind itself.
const OF = { [K.drop]: [K.drop, K.dropYellow, K.dropGreen], [K.mist]: [K.mist, K.mistYellow, K.mistGreen], [K.bubble]: [K.bubble, K.bubbleYellow, K.bubbleGreen] };
// Which liquid is the most of what a sensor counts, 0 water, 1 yellow or 2 green (`LIQUIDS` in src/levels/grid.js): water when the reading says no
// colour, as a level with only water in it does not, and wherever it is the most of them or ties for it.
function mostIn(sensors, slot) {
  if (!sensors || sensors.length < TINT + PROBES * 2) return 0;
  const yellow = sensors[TINT + slot * 2];
  const green = sensors[TINT + slot * 2 + 1];
  const water = sensors[slot * 4] - yellow - green;
  if (yellow > water && yellow >= green) return 1;
  return green > water && green > yellow ? 2 : 0;
}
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
  // The places parts keep a secret in, from the game's parts (`hiddenOf` in src/game.js), as they are when an event is answered or a step is taken: nothing is thrown up from inside one.
  const hidden = [];
  // The size of the level whose mask that is: the game's, taken with it. Until a game is seen, a level that says nothing.
  let size = sizeOf();
  // What the game was doing a step ago, to see what has changed.
  let stride = 0;
  let dripping = 0;
  let raining = 0;
  // The effects' own notes of each part, by its id, kept from one step to the next: how far open
  // a part was a step ago, say. They are the effects', and never the game's.
  let memos = new Map();
  const memo = (part) => {
    let m = memos.get(part.id);
    if (!m) memos.set(part.id, (m = {}));
    return m;
  };

  const range = (lo, hi) => lo + (hi - lo) * rnd();
  const either = () => (rnd() < 0.5 ? -1 : 1);
  // True this often. A rate above one is that many for certain and the rest by chance.
  const times = (rate) => Math.floor(rate) + (rnd() < rate - Math.floor(rate) ? 1 : 0);

  function emit(k, px, py, pvx, pvy, life) {
    for (let h = 0; h < hidden.length; h++) {
      const b = hidden[h];
      if (px >= b.x && px < b.x + b.w && py >= b.y && py < b.y + b.h) return;
    }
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
    if (cx < 0 || cy < 0 || cx >= size.gw || cy >= size.gh) return true;
    return mask ? (mask[cy * size.gw + cx] & SOLID_WATER) !== 0 : false;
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

  // Spray where a stream lands in a box whose water is counted in sensor `slot`. The sensor's
  // summed fall says how much water is coming down and its count how full the box is, which is
  // how high the surface it lands on is. `cells` is how many cells the box holds.
  function stream(slot, x0, x1, top, bottom, cells) {
    const sensors = kit.sensors;
    const as = (k) => OF[k][mostIn(sensors, slot)];
    const power = clamp(sensors[slot * 4 + 2] / FX.streamFull, 0, 1);
    if (power < 0.03) return;
    const full = clamp(sensors[slot * 4] / (cells * T.rest), 0, 1);
    const sy = bottom - full * (bottom - top);
    if (!kit.near((x0 + x1) / 2, sy, 40)) return;
    const reach = Math.sqrt(power);
    for (let i = times(power * FX.spray); i > 0; i--) emit(as(K.mist), range(x0, x1), sy - 1, range(-1, 1) * (15 + 50 * reach), -range(15, 30 + 95 * reach), range(0.2, 0.55));
    if (rnd() < power * 0.5) emit(as(K.drop), range(x0, x1), sy - 1, range(-1, 1) * (25 + 60 * reach), -range(40, 70 + 80 * reach), range(0.35, 0.7));
  }

  // What a part's effect is handed to throw things with (see `src/effects/index.js`). `near` and
  // `sensors` are those of the step being taken.
  const kit = {
    emit,
    burst,
    shock,
    spill,
    flash,
    stream,
    range,
    either,
    times,
    chance: () => rnd(),
    near: () => false,
    sensors: new Float32Array(0),
    K,
    FX,
    WARM,
    COOL,
    LIME,
  };

  // What the player and the run throw up: dust, a crown of water, bubbles, smoke and embers, and
  // the confetti that rains after a win.
  function nobodys(e, game) {
    const p = game.player;
    const feetX = p.x + T.playerW / 2;
    const feetY = p.y + T.playerH;
    const here = Number.isFinite(e.x) && Number.isFinite(e.y);
    // What the player throws up is the liquid they are in, or have just left.
    const own = mostIn(kit.sensors, PROBE.PLAYER);
    const as = (k) => OF[k][own];
    if (e.type === 'land') {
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
        emit(as(K.drop), sx + side * range(3, 8), sy, side * Math.sin(lean) * s + p.vx * 0.3, -Math.cos(lean) * s, range(0.45, 0.9));
      }
      spill(as(K.mist), sx - 8, sx + 8, sy, 8, 35, -60, -10, 0.25, 0.5);
      spill(as(K.bubble), sx - 5, sx + 5, sy + 6, 7, 12, 10, 50, 0.3, 0.7);
    } else if (e.type === 'surface') {
      const sx = here ? e.x : feetX;
      const sy = (here ? e.y : feetY) - 2;
      spill(as(K.drop), sx - 6, sx + 6, sy, 9, 45, -85, -30, 0.35, 0.6);
      spill(as(K.mist), sx - 6, sx + 6, sy, 4, 25, -40, -10, 0.2, 0.4);
      dripping = FX.dripSeconds;
    } else if (e.type === 'jetOn') {
      const nx = p.x + (p.facing < 0 ? 9 : 1);
      if (p.wet > FX.bubbleFrom) return void spill(as(K.bubble), nx - 2, nx + 2, feetY, 6, 14, 10, 50, 0.3, 0.6);
      spill(K.ember, nx - 1, nx + 1, feetY, 6, 45, 40, 150, 0.25, 0.55);
      spill(K.smoke, nx - 2, nx + 2, feetY + 2, 2, 10, 5, 25, 0.5, 0.9);
      flash(nx, feetY + 3, 34, 0.9, WARM, 0.15);
    } else if (e.type === 'jetOff') {
      const nx = p.x + (p.facing < 0 ? 9 : 1);
      spill(p.wet > FX.bubbleFrom ? as(K.bubble) : K.smoke, nx - 2, nx + 2, feetY + 1, 3, 8, 0, 20, 0.5, 1);
    } else if (e.type === 'burnOn') {
      // The pack lit turned over: under water a ring of bubbles driven down from the feet; in the
      // air embers thrown up from the top of the pack, a puff of smoke, and a flash there.
      const nx = p.x + (p.facing < 0 ? 9 : 1);
      if (p.wet > FX.bubbleFrom) return void spill(as(K.bubble), feetX - FX.burnRing, feetX + FX.burnRing, feetY, 8, 20, 60, 140, 0.3, 0.6);
      spill(K.ember, nx - 1, nx + 1, p.y + 4, 6, 45, -150, -40, 0.25, 0.55);
      spill(K.smoke, nx - 2, nx + 2, p.y + 2, 2, 10, -25, -5, 0.5, 0.9);
      flash(nx, p.y + 3, 34, 0.9, WARM, 0.15);
    } else if (e.type === 'burnOff') {
      const nx = p.x + (p.facing < 0 ? 9 : 1);
      spill(p.wet > FX.bubbleFrom ? as(K.bubble) : K.smoke, nx - 2, nx + 2, p.y + 3, 3, 8, -20, 0, 0.5, 1);
    } else if (e.type === 'fuelOut') {
      // The pack coughs: a clot of smoke and the last embers falling out of it.
      const nx = p.x + (p.facing < 0 ? 9 : 1);
      spill(K.smoke, nx - 3, nx + 3, feetY, 8, 14, -5, 25, 0.7, 1.3);
      spill(K.ember, nx - 1, nx + 1, feetY, 5, 25, 10, 70, 0.4, 0.8);
    } else if (e.type === 'win') {
      // The burst is at the way out, and its effect throws it; the rain after it is the run's.
      raining = FX.winRain;
    }
  }

  // Each step every part's effect is asked, in three rounds and kind by kind in the order of
  // `src/effects/index.js`, which is the order the chance is drawn in.
  const ROUNDS = ['spray', 'moving', 'ambient'];
  function rounds(game) {
    const list = effectsOf(game);
    for (const round of ROUNDS) {
      for (const { effect, parts } of list) {
        const ask = effect[round];
        if (!ask) continue;
        for (let i = 0; i < parts.length; i++) ask(parts[i], game, kit, round === 'moving' ? memo(parts[i]) : undefined);
      }
    }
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
      memos = new Map();
      hidden.length = 0;
      for (const f of flashes) f.ttl = 0;
      // Scattered anywhere at all: `update` wraps them onto wherever the screen is.
      for (let i = 0; i < FX.motes; i++) {
        moteX[i] = rnd() * 4096;
        moteY[i] = rnd() * 4096;
      }
    },

    // Called once for every event of every step, straight after the step. A part's event is its
    // effect's to answer. What the player and the run throw up is answered here whoever said it:
    // the win is said by the exit that was reached, and the rain after it is the run's. An event
    // naming a part that is not in the game is nobody's to answer.
    event(e, game) {
      if (!e || !game) return;
      mask = game.mask;
      hiddenOf(game, hidden);
      size = game.size;
      if (partOf(e, game) || e.id === undefined || e.id === null) nobodys(e, game);
      answer(e, game, 'sparks', (sparks, part) => sparks(kit, e, part, game));
    },

    // Called once a step. `sensors` are the liquid's readings, as the game sees them.
    update(game, sensors, dt) {
      mask = game.mask;
      hiddenOf(game, hidden);
      size = game.size;
      clock += dt;
      const p = game.player;
      const feetX = p.x + T.playerW / 2;
      const feetY = p.y + T.playerH;
      const own = mostIn(sensors, PROBE.PLAYER);
      const as = (k) => OF[k][own];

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
        for (let i = 0; i < 2; i++) emit(as(K.bubble), nx + range(-2, 2), ny + 2, range(-25, 25), range(20, 90), range(0.35, 0.8));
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

      // The down burn: the jet turned over. Under water a trail of bubbles driven down from the
      // feet across the burn's width, which the water then lifts; in the air flame rising from the
      // top of the pack, embers and smoke, and where the feet are on something, sparks thrown out
      // along it from under them, where the burn plays.
      if (p.burning && p.wet > FX.bubbleFrom) {
        for (let i = 0; i < FX.burnBubbles; i++) emit(as(K.bubble), feetX + range(-FX.burnRing, FX.burnRing), feetY + range(0, 2), range(-20, 20), range(60, 150), range(0.3, 0.7));
      } else if (p.burning) {
        const ty = p.y + 4;
        for (let i = 0; i < FX.flame; i++) emit(K.flame, nx + range(-0.5, 1.5), ty - rnd() * 2, p.vx * 0.3 + range(-22, 22), -range(70, 160) + Math.min(0, -p.vy * 0.4), range(0.08, 0.22));
        if (rnd() < FX.emberChance) emit(K.ember, nx + rnd(), ty - 3, p.vx * 0.5 + range(-50, 50), -range(60, 170), range(0.35, 0.8));
        if (rnd() < FX.smokeChance) emit(K.smoke, nx + range(-2, 3), ty - range(4, 10), p.vx * 0.2 + range(-10, 10), -range(5, 25), range(0.7, 1.4));
        if (p.onGround && rnd() < FX.burnSparks) emit(K.ember, feetX + range(-FX.burnRing, FX.burnRing), feetY - 1, either() * range(30, 90), -range(10, 50), range(0.2, 0.45));
      }

      // A puff from the heel at every stride.
      const now = p.onGround ? Math.floor(p.walk) : 0;
      if (now !== stride && now > 0 && p.wet < 0.3) spill(K.dust, feetX - p.facing * 4, feetX - p.facing * 2, feetY - 1, 2, 14, -18, -4, 0.25, 0.45);
      stride = now;

      // Under, the player breathes; just out, they drip.
      if (p.wet > FX.bubbleFrom && rnd() < FX.bubbleChance + Math.abs(p.vx) * 0.002)
        emit(as(K.bubble), feetX + range(-3, 3), p.y + 3, range(-6, 6), -8, range(0.3, 0.4 + 0.5 * p.wet));
      if (dripping > 0) {
        dripping -= dt;
        if (p.wet < 0.3 && rnd() < (FX.dripChance * dripping) / FX.dripSeconds)
          emit(as(K.drop), p.x + rnd() * T.playerW, feetY - rnd() * 5, p.vx * 0.3, range(0, 20), range(0.4, 0.7));
      }

      // A stream on the player's head breaks into spray.
      const on = sensors[PROBE.PLAYER * 4];
      if (on >= FX.showerCount && p.wet < 0.45 && sensors[PROBE.PLAYER * 4 + 2] / on > FX.showerFall && rnd() < on / 20) {
        emit(as(K.drop), p.x + rnd() * T.playerW, p.y + 1, either() * range(20, 70), -range(10, 60), range(0.3, 0.55));
      }

      // What every part sprays, throws off as it moves, and gives off as it stands.
      kit.near = near;
      kit.sensors = sensors;
      rounds(game);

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
    // the flash of each burst while it fades, and a few of the sparks that glow. The flashes are
    // `flash` as strong (the player's motion setting, from src/main.js): none at 0.
    lights(put, flash = 1) {
      for (const f of flashes) {
        if (f.ttl <= 0) continue;
        const left = 1 - f.age / f.ttl;
        put(f.x, f.y, f.radius * (0.6 + 0.4 * left), f.strength * left * left * flash, f.rgb[0], f.rgb[1], f.rgb[2]);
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
