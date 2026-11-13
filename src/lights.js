// What gives light this frame, for the post pass to light the picture with. A light is eight
// floats: x, y, radius, strength, red, green, blue, and how much shadow it casts, from 0 (it
// shines through the level) to 1 (the level blocks it). Positions are level pixels.
// There is room for MAX_LIGHTS and the level holds more than that, so every light that could
// reach the screen is gathered first and the ones that matter most are the ones written.
// It knows no kind of part: each part's light is its picture's (`src/pictures/`), and what is
// gathered here besides is the player's own, the stage's mushrooms and the effects'.
// It only reads the game and the effects: without it the cave is lit by nothing, and still plays.
import { T } from './tuning.js';
import * as PICTURES from './pictures/index.js';
import { placeOf } from './pictures/place.js';

// Kept for src/fx.js and tools/sparks.mjs, which read the wall lamps from here until they read
// the level's parts; it goes with the game's other old names.
export { LAMPS } from './pictures/lamp.js';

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
// What a part's picture is handed to give its light with: one of LIGHTS, at a strength scaled by
// `scale`, in its own colour unless another is given.
const put = (x, y, light, scale = 1, rgb = light.rgb) => gather(x, y, light.radius, light.strength * scale, rgb[0], rgb[1], rgb[2], 1, light.shadow ?? 0);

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

  // Every part's own light, from its picture, in the level's order.
  const place = placeOf(game.level);
  const parts = game.parts;
  for (let i = 0; i < parts.length; i++) PICTURES[parts[i].kind]?.lights?.(parts[i], game, put, place);

  // The stage's glowing mushrooms, which belong to no part.
  for (let i = 0; i < place.mushrooms.length; i++) {
    const m = place.mushrooms[i];
    steady(m.x, m.y - 4, LIGHTS.mushroom, 1 - LIGHTS.mushroom.pulse * (0.5 + 0.5 * Math.sin(t * 1.3 + m.seed)));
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
