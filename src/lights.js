// What gives light this frame, for the post pass to light the picture with. A light is twelve
// floats: x, y, radius, strength, red, green, blue, how much shadow it casts, from 0 (it shines
// through the level) to 1 (the level blocks it), and how much of it is seen in the air about it,
// whatever it falls on; the last three are nought, and make a light the whole number of sixteen
// bytes a uniform is laid out in (`Light` in src/post.js). Positions are level pixels.
// There is room for MAX_LIGHTS and the level holds more than that, so every light that could
// reach the screen is gathered first and the ones that matter most are the ones written.
// It knows no kind of part: each part's light is its picture's (`src/pictures/`), and what is
// gathered here besides is the player's own, the stage's mushrooms and the effects'.
// It only reads the game and the effects: without it the cave is lit by nothing, and still plays.
// One thing is kept from frame to frame, how far the pack's two flames are lit, and it goes by the
// game's clock alone, so the same play gives the same lights.
import { T } from './tuning.js';
import * as PICTURES from './pictures/index.js';
import { placeOf } from './pictures/place.js';
import { lend } from './pictures/common.js';
import { hiddenOf } from './game.js';

export const MAX_LIGHTS = 24;
export const LIGHT_FLOATS = 12;

// Every light's size, strength and colour. A radius is level pixels, a strength is about 1
// for something bright, and a colour is red, green and blue from 0 to 1. What is here is the
// stage's and the player's; a part's light is its picture's, said there and lent to this object
// below, so the tuning panel finds it here as it always did and a change made there is the
// picture's own.
export const LIGHTS = {
  // The player carries a soft light of their own, so they are never lost in the dark.
  player: { radius: 40, strength: 0.3, rgb: [1, 0.95, 0.85] },
  // The jetpack's flame, which flutters by `flicker` either way, many times a second. It is the
  // pack's glow and not a switch: it comes up over `rise` seconds once the flame is lit and dies
  // away over `fade` once it is out, so a run of taps is one warm light and not a blinking one.
  // Its shadow is a soft one and `air` of it is seen in the air about it (as a casting light's cone
  // is, `P.shaftAir`, and at the tiers that is), so that it warms the room it is in: as a hard
  // caster it lit little but the nearest face of a platform and the streaks past its corners.
  flame: { radius: 100, strength: 1.3, flicker: 0.2, shadow: 0.35, air: 0.4, rise: 0.06, fade: 0.35, rgb: [1, 0.6, 0.25] },
  // The down burn's flame, the jet's turned over and rising from the pack: the same light, a little
  // lower in strength and wider, since it plays on the ice or the water about the feet.
  burn: { radius: 110, strength: 1.1, flicker: 0.2, shadow: 0.35, air: 0.4, rise: 0.06, fade: 0.35, rgb: [1, 0.6, 0.25] },
  // Glowing mushrooms on the cave floor, each breathing slowly to its own time.
  mushroom: { radius: 20, strength: 0.8, pulse: 0.3, rgb: [0.35, 1, 0.9] },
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
lend(LIGHTS, PICTURES, 'lights');

// The screen the game is drawn at, used to guess the view where the effects cannot say what it is.
const VIEW_W = 480;
const VIEW_H = 270;

// Everything gathered this frame, and how much each matters. Kept between frames so that
// gathering makes no garbage.
const pool = new Float32Array(LIGHTS.gathered * LIGHT_FLOATS);
const worth = new Float32Array(LIGHTS.gathered);
const view = { x: 0, y: 0, w: VIEW_W, h: VIEW_H };
let gathered = 0;
// The places parts keep a secret in this frame (`hiddenOf`, from a rule's `hides`): no light is taken from inside one,
// whoever gives it, so that what is behind a cover is not lit through it. Empty for a game with none.
const hidden = [];

// Takes a light in if any of it can reach the screen, and scores it: brighter and larger is
// worth more, and a light that only leans in from outside is worth less the further out it is.
function gather(x, y, radius, strength, r, g, b, boost = 1, shadow = 0, air = 0) {
  if (gathered >= LIGHTS.gathered || !(strength > 0) || !(radius > 0)) return;
  for (let i = 0; i < hidden.length; i++) {
    const b = hidden[i];
    if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return;
  }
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
  pool[at + 8] = air;
  worth[gathered++] = strength * Math.sqrt(radius) * Math.max(0.05, 1 - out / reach) * boost;
}

const steady = (x, y, kind, scale = 1, boost = 1) => gather(x, y, kind.radius, kind.strength * scale, kind.rgb[0], kind.rgb[1], kind.rgb[2], boost, kind.shadow ?? 0, kind.air ?? 0);
// What a part's picture is handed to give its light with: one of LIGHTS, at a strength scaled by
// `scale`, in its own colour unless another is given.
const put = (x, y, light, scale = 1, rgb = light.rgb) => gather(x, y, light.radius, light.strength * scale, rgb[0], rgb[1], rgb[2], 1, light.shadow ?? 0, light.air ?? 0);

// How far each of the pack's flames is lit, from 0 to 1, in the game it was last asked of and at
// that game's clock. A game not seen before, or one whose clock has gone back (a kept game put
// back), is taken as it stands: lit if its flame is, dark if not, with nothing of the old glow.
const pack = { game: null, at: 0, flame: 0, burn: 0 };
const eased = (level, lit, dt, light) => (lit ? Math.min(1, level + dt / light.rise) : Math.max(0, level - dt / light.fade));
function glow(game) {
  const p = game.player;
  const jet = !!p.thrusting;
  const burn = !jet && !!p.burning;
  if (pack.game !== game || !(game.time >= pack.at)) {
    pack.game = game;
    pack.flame = jet ? 1 : 0;
    pack.burn = burn ? 1 : 0;
  } else {
    const dt = game.time - pack.at;
    pack.flame = eased(pack.flame, jet, dt, LIGHTS.flame);
    pack.burn = eased(pack.burn, burn, dt, LIGHTS.burn);
  }
  pack.at = game.time;
  return pack;
}
// One of the pack's flames, at a place by the player: as strong as it is lit, eased at both ends,
// and fluttering. It is worth more than its size says, so that the lamps do not crowd it out.
function flameLight(x, y, f, level, t) {
  if (!(level > 0)) return;
  const flutter = 1 + (f.flicker * (Math.sin(t * 50) + Math.sin(t * 131 + 1))) / 2;
  gather(x, y, f.radius, f.strength * flutter * level * level * (3 - 2 * level), f.rgb[0], f.rgb[1], f.rgb[2], 10, f.shadow ?? 0, f.air ?? 0);
}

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
  hiddenOf(game, hidden);

  // The player's own light is worth more than its size says: it is the one that must not go out.
  steady(px, py, LIGHTS.player, 1, 100);
  // The pack's glow, under the feet for the jet and, for the down burn, where the turned-over flame
  // is drawn, up the pack from its root (`drawBurn` in src/draw.js): each where its flame would be
  // by the player now, for as long as it is dying away.
  const lit = glow(game);
  const packX = p.x + (p.facing < 0 ? 9 : 1);
  flameLight(packX, p.y + T.playerH + 4, LIGHTS.flame, lit.flame, t);
  flameLight(packX, p.y + 4, LIGHTS.burn, lit.burn, t);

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
