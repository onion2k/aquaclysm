// What gives light this frame, for the post pass to light the picture with. A light is eight
// floats: x, y, radius, strength, red, green, blue, and how much shadow it casts, from 0 (it
// shines through the level) to 1 (the level blocks it). Positions are level pixels.
// There is room for MAX_LIGHTS and the level holds more than that, so every light that could
// reach the screen is gathered first and the ones that matter most are the ones written.
// It only reads the game and the effects: without it the cave is lit by nothing, and still plays.
import { TILE, W, H, EMPTY, ROCK } from './level.js';
import { T } from './tuning.js';

export const MAX_LIGHTS = 24;
export const LIGHT_FLOATS = 8;

// Every light's size, strength and colour. A radius is level pixels, a strength is about 1
// for something bright, and a colour is red, green and blue from 0 to 1.
export const LIGHTS = {
  // The player carries a soft light of their own, so they are never lost in the dark.
  player: { radius: 40, strength: 0.3, rgb: [1, 0.95, 0.85] },
  // The jetpack's flame, which flutters by `flicker` either way, many times a second.
  flame: { radius: 60, strength: 1.2, flicker: 0.2, shadow: 1, rgb: [1, 0.6, 0.25] },
  // A shut valve beats with its blinking handle; an open one is steady.
  valveShut: { radius: 34, strength: 0.9, beat: 0.25, rgb: [1, 0.25, 0.3] },
  valveOpen: { radius: 34, strength: 0.8, rgb: [0.5, 1, 0.3] },
  // A gem twinkles, each to its own time, until it is taken.
  gem: { radius: 22, strength: 0.7, twinkle: 0.3, rgb: [0.45, 0.95, 1] },
  // The golden gem glows warm, wider and steadier than a gem, so its light is seen before it is.
  gold: { radius: 30, strength: 0.95, twinkle: 0.15, rgb: [1, 0.78, 0.32] },
  // A sprout glows faintly as it drinks, and fully in flower.
  sprout: { radius: 16, strength: 0.35, rgb: [0.4, 1, 0.5] },
  bloom: { radius: 34, strength: 0.85, rgb: [1, 0.8, 0.45] },
  // The exit breathes, and blazes once it is reached.
  exit: { radius: 70, strength: 1, breath: 0.15, won: 1.5, rgb: [0.5, 1, 0.5] },
  // The lamp on the lift, in the colour the drawing gives it: red, then yellow, then green.
  lift: { radius: 30, strength: 0.75, empty: [1, 0.3, 0.3], some: [1, 0.8, 0.45], full: [0.6, 1, 0.4] },
  // The work lamps on the machines, so each reads in the dark: one hung over the bucket from
  // its beam, one on the waterwheel's housing that brightens as the wheel gets going.
  bucket: { radius: 56, strength: 1, waver: 0.06, shadow: 0.6, rgb: [1, 0.75, 0.45] },
  wheel: { radius: 56, strength: 0.85, turning: 0.35, shadow: 0.6, rgb: [1, 0.8, 0.5] },
  // Glowing mushrooms on the cave floor, each breathing slowly to its own time.
  mushroom: { radius: 20, strength: 0.8, pulse: 0.3, rgb: [0.35, 1, 0.9] },
  // The wall lamps, which waver a little, each to its own time.
  // The lamps cast shadows: they are what gives the cave its shape. The wall behind them is kept
  // a step darker than the rock, so that the rock reads as what can be stood on, and the lamps
  // are bright enough to show that wall's masonry around them anyway.
  lamp: { radius: 70, strength: 1.3, waver: 0.08, shadow: 1, rgb: [1, 0.78, 0.45] },
  // How many times its radius a light really reaches: the post pass fades each light to nothing
  // there. It must equal `P.reach` in src/post.js, which is not imported here so that this file
  // stays whole in Node; tools/drawn.mjs holds the two equal.
  reach: 2.0,
  // A light whose reach ends this far outside the screen is still gathered, so one that a
  // shake or a step of the camera is about to bring in does not pop.
  margin: 12,
  // The most lights gathered before the best are chosen. Beyond it the rest are not considered.
  gathered: 160,
};

// Where the wall lamps hang, in level pixels: a few in each part of the cave, to give it
// shape between the things that are lit for a reason. The effects draw a lantern at each.
export const LAMPS = [
  [6, 47],
  [22, 30],
  [45, 40],
  [55, 38],
  [81, 26],
  [88, 22],
  [109, 26],
  [124, 29],
  [156, 21],
].map(([tx, ty]) => ({ x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 }));

// Where the fixtures of the level are, worked out from its tiles and things once and kept, so
// the drawing and the lights agree and both follow the level wherever it puts them.
//   beam       the row of pixels the bucket's beam hangs at, under whatever is above the bucket
//   bucketLamp where the bucket's work lamp hangs from the beam, clear of any stream into it
//   wheelLamp  where the lamp on the waterwheel's housing is, on the side the water is not
//   mushrooms  { x, y, seed }: the middle of a clump and the top of the floor it grows on
const fixed = new WeakMap();
const MUSHROOM_BAND = 12;
export function fixtures(level) {
  if (fixed.has(level)) return fixed.get(level);
  const tile = (tx, ty) => (tx < 0 || ty < 0 || tx >= W || ty >= H ? ROCK : level.tiles[ty * W + tx]);
  const open = (tx, ty) => tile(tx, ty) === EMPTY;
  const hash = (x, y) => ((Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 0) % 97;
  const f = { beam: null, bucketLamp: null, wheelLamp: null, mushrooms: [] };
  // Water falls from the middle of each plug, so a lamp beside a stream is put on the other side.
  const streams = level.plugs.map((pl) => ({ x: (pl.x + pl.w / 2) * TILE, y: pl.y * TILE }));

  const b = level.bucket;
  if (b) {
    let row = b.y - 1;
    while (row > 0 && open(b.x + 1, row)) row--;
    f.beam = (row + 1) * TILE;
    const mid = (b.x + b.w / 2) * TILE;
    const into = streams.find((s) => s.x > b.x * TILE && s.x < (b.x + b.w) * TILE && s.y < b.y * TILE);
    const left = into ? into.x > mid : false;
    f.bucketLamp = { x: left ? (b.x + 2) * TILE : (b.x + b.w - 2) * TILE, y: f.beam + 9 };
  }

  const wl = level.wheel;
  if (wl) {
    const into = streams.find((s) => Math.abs(s.x - wl.cx) < wl.r * 2 && s.y < wl.cy);
    const side = into && into.x > wl.cx ? -1 : 1;
    const x = wl.cx + side * (wl.r + 7);
    const y = wl.cy - wl.r + 2;
    f.wheelLamp = open(Math.floor(x / TILE), Math.floor(y / TILE)) ? { x, y } : { x: wl.cx, y: wl.cy - wl.r - 6 };
  }

  // A clump on a flat floor with room above it, kept clear of the things the player is there
  // for, and at most one in each band of the level, the likeliest in it, so they are spread out.
  const clear = [];
  const near = (x, y, r) => clear.push({ x: x - r, y: y - r, w: r * 2, h: r * 2 });
  for (const v of level.valves) near(v.x + v.w / 2, v.y + v.h / 2, 24);
  for (const s of level.sprouts) near(s.x, s.y, 28);
  for (const gm of level.gems) near(gm.x, gm.y, 12);
  near(level.start.x, level.start.y, 24);
  const e = level.exit;
  clear.push({ x: e.x - 16, y: e.y - 16, w: e.w + 32, h: e.h + 32 });
  if (level.bucket) clear.push({ x: (level.bucket.x - 2) * TILE, y: (level.bucket.y - 1) * TILE, w: (level.bucket.w + 4) * TILE, h: (level.bucket.h + 4) * TILE + level.bucket.drop });
  for (const m of [level.well, level.pit, level.gate, level.door]) if (m) clear.push({ x: (m.x - 1) * TILE, y: (m.y - 1) * TILE, w: (m.w + 2) * TILE, h: ((m.h ?? 1) + 2) * TILE });
  if (level.lift) clear.push({ x: (level.lift.x - 1) * TILE, y: 0, w: (level.lift.w + 2) * TILE, h: level.lift.y * TILE + TILE });
  for (const s of streams) clear.push({ x: s.x - 12, y: s.y, w: 24, h: H * TILE });
  const free = (x, y) => !clear.some((r) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h);
  for (let band = 0; band * MUSHROOM_BAND < W; band++) {
    let best = null;
    for (let tx = band * MUSHROOM_BAND; tx < Math.min(W, (band + 1) * MUSHROOM_BAND); tx++) {
      for (let ty = 2; ty < H; ty++) {
        if (tile(tx, ty) !== ROCK || tile(tx - 1, ty) !== ROCK || tile(tx + 1, ty) !== ROCK) continue;
        if (!open(tx, ty - 1) || !open(tx, ty - 2) || !open(tx - 1, ty - 1) || !open(tx + 1, ty - 1)) continue;
        const x = tx * TILE + TILE / 2;
        const y = ty * TILE;
        if (!free(x, y - 4)) continue;
        const h = hash(tx, ty);
        if (h < 48 && (!best || h < best.seed)) best = { x, y, seed: h };
      }
    }
    if (best) f.mushrooms.push(best);
  }
  fixed.set(level, f);
  return f;
}

// The screen the game is drawn at, used to guess the view where the effects cannot say what it is.
const VIEW_W = 480;
const VIEW_H = 270;

// Everything gathered this frame, and how much each matters. Kept between frames so that
// gathering makes no garbage.
const pool = new Float32Array(LIGHTS.gathered * LIGHT_FLOATS);
const worth = new Float32Array(LIGHTS.gathered);
const view = { x: 0, y: 0, w: VIEW_W, h: VIEW_H };
let gathered = 0;

// Takes a light in if any of it can reach the screen, and scores it: brighter and larger is
// worth more, and a light that only leans in from outside is worth less the further out it is.
function gather(x, y, radius, strength, r, g, b, boost = 1, shadow = 0) {
  if (gathered >= LIGHTS.gathered || !(strength > 0) || !(radius > 0)) return;
  const dx = Math.max(view.x - x, 0, x - (view.x + view.w));
  const dy = Math.max(view.y - y, 0, y - (view.y + view.h));
  const out = Math.hypot(dx, dy);
  // A light is gathered as far off the screen as it really reaches, or it would light the screen
  // before it was gathered and pop in when it was.
  const reach = radius * LIGHTS.reach + LIGHTS.margin;
  if (out > reach) return;
  const at = gathered * LIGHT_FLOATS;
  pool[at] = x;
  pool[at + 1] = y;
  pool[at + 2] = radius;
  pool[at + 3] = strength;
  pool[at + 4] = r;
  pool[at + 5] = g;
  pool[at + 6] = b;
  pool[at + 7] = shadow;
  worth[gathered++] = strength * Math.sqrt(radius) * Math.max(0.05, 1 - out / reach) * boost;
}

const steady = (x, y, kind, scale = 1, boost = 1) => gather(x, y, kind.radius, kind.strength * scale, kind.rgb[0], kind.rgb[1], kind.rgb[2], boost, kind.shadow ?? 0);

// Fills `out` (a Float32Array of MAX_LIGHTS * LIGHT_FLOATS) and returns how many lights it wrote.
export function collectLights(game, fx, out) {
  const p = game.player;
  const t = game.time;
  const px = p.x + T.playerW / 2;
  const py = p.y + T.playerH / 2;

  // The effects are handed the camera's view when they draw, and keep it. Where they have
  // not drawn yet, or are not there at all, the screen is taken to be centred on the player.
  const seen = fx && fx.view;
  if (seen && seen.w > 0) {
    view.x = seen.x;
    view.y = seen.y;
    view.w = seen.w;
    view.h = seen.h;
  } else {
    view.x = px - VIEW_W / 2;
    view.y = py - VIEW_H / 2;
    view.w = VIEW_W;
    view.h = VIEW_H;
  }
  gathered = 0;

  // The player's own light is worth more than its size says: it is the one that must not go out.
  steady(px, py, LIGHTS.player, 1, 100);
  if (p.thrusting) {
    const f = LIGHTS.flame;
    const flutter = 1 + (f.flicker * (Math.sin(t * 50) + Math.sin(t * 131 + 1))) / 2;
    gather(p.x + (p.facing < 0 ? 9 : 1), p.y + T.playerH + 4, f.radius, f.strength * flutter, f.rgb[0], f.rgb[1], f.rgb[2], 10, f.shadow ?? 0);
  }

  game.valves.forEach((v, i) => {
    if (v.open) steady(v.x + v.w / 2, v.y + v.h / 2, LIGHTS.valveOpen);
    else steady(v.x + v.w / 2, v.y + v.h / 2, LIGHTS.valveShut, 1 - LIGHTS.valveShut.beat * (Math.floor(t * 2.5 + i) % 2));
  });

  const gems = game.gems ? game.gems.list : [];
  for (let i = 0; i < gems.length; i++) {
    const gem = gems[i];
    const kind = gem.gold ? LIGHTS.gold : LIGHTS.gem;
    if (!gem.taken) steady(gem.x, gem.y, kind, 1 - kind.twinkle * (0.5 + 0.5 * Math.sin(t * 5 + i * 2.4)));
  }
  const sprouts = game.blooms ? game.blooms.list : [];
  for (let i = 0; i < sprouts.length; i++) {
    const s = sprouts[i];
    if (s.open) steady(s.x, s.y, LIGHTS.bloom, 0.9 + 0.1 * Math.sin(t * 3 + i));
    else if (s.water > 0) steady(s.x, s.y, LIGHTS.sprout, Math.min(1, s.water));
  }

  const e = game.level.exit;
  steady(e.x + e.w / 2, e.y + e.h / 2, LIGHTS.exit, (game.won ? LIGHTS.exit.won : 1) * (1 + LIGHTS.exit.breath * Math.sin(t * 2.2)));

  const lf = game.level.lift;
  const charge = game.lift.charge;
  const lamp = charge >= 1 ? LIGHTS.lift.full : charge > 0 ? LIGHTS.lift.some : LIGHTS.lift.empty;
  gather(lf.x * TILE + lf.w * 4, lf.y * TILE - game.lift.rise + 4, LIGHTS.lift.radius, LIGHTS.lift.strength, lamp[0], lamp[1], lamp[2]);

  const fix = fixtures(game.level);
  if (fix.bucketLamp) steady(fix.bucketLamp.x, fix.bucketLamp.y, LIGHTS.bucket, 1 + LIGHTS.bucket.waver * Math.sin(t * 5.3 + 0.7));
  if (fix.wheelLamp) {
    const turning = Math.min(1, Math.abs(game.wheel ? game.wheel.omega : 0) / 4);
    steady(fix.wheelLamp.x, fix.wheelLamp.y, LIGHTS.wheel, 1 + LIGHTS.wheel.turning * turning);
  }
  for (let i = 0; i < fix.mushrooms.length; i++) {
    const m = fix.mushrooms[i];
    steady(m.x, m.y - 4, LIGHTS.mushroom, 1 - LIGHTS.mushroom.pulse * (0.5 + 0.5 * Math.sin(t * 1.3 + m.seed)));
  }

  for (let i = 0; i < LAMPS.length; i++) {
    const waver = 1 + LIGHTS.lamp.waver * (Math.sin(t * 7.3 + i * 1.9) + Math.sin(t * 17.1 + i * 4.3)) * 0.5;
    steady(LAMPS[i].x, LAMPS[i].y, LIGHTS.lamp, waver);
  }

  // Flashes and sparks, which the effects know and the game does not.
  if (fx && typeof fx.lights === 'function') fx.lights(gather);

  // The best are written, best first. With room for all, that is all of them.
  const n = Math.min(gathered, MAX_LIGHTS, Math.floor(out.length / LIGHT_FLOATS));
  for (let k = 0; k < n; k++) {
    let best = 0;
    for (let i = 1; i < gathered; i++) if (worth[i] > worth[best]) best = i;
    for (let f = 0; f < LIGHT_FLOATS; f++) out[k * LIGHT_FLOATS + f] = pool[best * LIGHT_FLOATS + f];
    worth[best] = -1;
  }
  return n;
}
