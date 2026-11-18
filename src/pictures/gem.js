// What is seen of a gem until it is taken: a gem that bobs and now and then catches the light,
// or, for the one marked `gold`, a bigger one in the warm colours with sparks going round it;
// and the light each gives. A gem the magnet is drawing flies straight, with a trail behind it.
// The sprites are kept here for the readouts to show them too.
import { C } from '../palette.js';
import { T } from '../tuning.js';
import { sprite, seen, around } from './common.js';

// Its lights, kept here and lent to `LIGHTS` in src/lights.js, where the tuning panel finds them.
const LIGHTS = {
  // A gem twinkles, each to its own time, until it is taken.
  gem: { radius: 22, strength: 0.7, twinkle: 0.3, rgb: [0.45, 0.95, 1] },
  // The golden gem glows warm, wider and steadier than a gem, so its light is seen before it is.
  gold: { radius: 30, strength: 0.95, twinkle: 0.15, rgb: [1, 0.78, 0.32] },
};
// Its numbers of the drawing, lent to `DRAW` in src/draw.js likewise.
const DRAW = {
  // The golden gem's sparkles: how many go round it, how far out, and how many turns a second.
  goldSparks: 3,
  goldOrbit: 8,
  goldTurn: 0.35,
  // How many pixels long the trail behind a gem the magnet has is.
  driftTrail: 4,
};

export const GEM_KEY = { W: C.white, C: C.cyan, S: C.sky, B: C.blue };
export const GEM = ['..WCC..', '.WCCCS.', 'WCCCSSB', 'CCCSSSB', '.CSSSB.', '..SSB..', '...B...'];
// The golden gem: bigger than a gem, cut deeper, and in the warm colours, so it is seen at a
// glance to be the prize at the end of the secret. A small one marks it on the readouts.
export const GOLD_KEY = { W: C.white, Y: C.yellow, O: C.orange, R: C.red, P: C.plum };
export const GOLD = ['...WWY...', '..WYYYO..', '.WYWYYYO.', 'WYYYYYOOO', 'YYYYYOOOR', '.OYYOOOR.', '..OOORR..', '...ORP...', '....P....'];
export const GOLD_SMALL = ['.WYO.', 'WYYOO', 'YYOOR', '.OOR.', '..R..'];

export default {
  knobs: { lights: LIGHTS, picture: DRAW },
  depth: 30,
  // The states a player must tell apart, for tools/shapes.mjs: a gem, and the golden gem.
  pairs: [{ name: 'a gem and the golden gem', a: (m) => void (m.gold = false), b: (m) => void (m.gold = true) }],
  front(ctx, gem, game, view) {
    if (gem.taken) return;
    // The trail, the sparks and the glints are light, and have no ink round them.
    if (gem.drifting && !view.inking) drawTrail(ctx, gem, game.player, view);
    if (gem.gold) drawGold(ctx, gem, game.time, view);
    else drawGem(ctx, gem, game.time, view);
  },
  // A gem twinkles, each to its own time, until it is taken; the golden one glows warmer and wider.
  lights(gem, game, put) {
    if (gem.taken) return;
    const light = gem.gold ? LIGHTS.gold : LIGHTS.gem;
    put(gem.x, gem.y, light, 1 - light.twinkle * (0.5 + 0.5 * Math.sin(game.time * 5 + gem.index * 2.4)));
  },
  keep: (gem) => ({ mushrooms: [around(gem.x, gem.y, 12)] }),
};

// A gem the magnet has does not bob: it is flying. Behind it, away from the player it is flying
// to, a trail of pixels fades from white through the gem's colours.
const bob = (gem, time, rate) => (gem.drifting ? 0 : Math.round(Math.sin(time * rate + gem.x * 0.05) * 1.5));
const TRAIL = [C.white, C.cyan, C.sky, C.blue];
function drawTrail(ctx, gem, player, view) {
  const dx = gem.x - (player.x + T.playerW / 2);
  const dy = gem.y - (player.y + T.playerH / 2);
  const d = Math.hypot(dx, dy);
  if (!(d > 0) || !seen(view, gem.x - 16, gem.y - 16, 32, 32)) return;
  for (let i = 0; i < DRAW.driftTrail; i++) {
    const k = (4 + i * 3) / d;
    ctx.fillStyle = TRAIL[Math.min(TRAIL.length - 1, i)];
    ctx.fillRect(Math.round(gem.x + dx * k), Math.round(gem.y + dy * k), 1, 1);
  }
}

// A gem bobs, each a little out of step with the next, and now and then catches the light.
function drawGem(ctx, gem, time, view) {
  const x = Math.round(gem.x) - 3;
  const y = Math.round(gem.y) - 3 + bob(gem, time, 3);
  if (!seen(view, x - 2, y - 3, 11, 12)) return;
  sprite(ctx, GEM, x, y, false, GEM_KEY);
  const glint = Math.floor(time * 8 + gem.x) % 24;
  if (glint < 3 && !view.inking) {
    ctx.fillStyle = C.white;
    ctx.fillRect(x + 1 + glint, y - 2 + glint, 1, 3);
    ctx.fillRect(x + glint, y - 1 + glint, 3, 1);
  }
}

// The golden gem bobs slower than a gem, glints more often, and has sparks going round it, so
// it reads as more than a gem from across the chamber before it is reached.
function drawGold(ctx, gem, time, view) {
  const r = DRAW.goldOrbit;
  const x = Math.round(gem.x) - 4;
  const y = Math.round(gem.y) - 4 + bob(gem, time, 2);
  if (!seen(view, x - r, y - r, 9 + r * 2, 9 + r * 2)) return;
  sprite(ctx, GOLD, x, y, false, GOLD_KEY);
  if (view.inking) return;
  for (let i = 0; i < DRAW.goldSparks; i++) {
    const a = (time * DRAW.goldTurn + i / DRAW.goldSparks) * Math.PI * 2;
    ctx.fillStyle = i === 0 ? C.white : C.yellow;
    ctx.fillRect(x + 4 + Math.round(Math.cos(a) * r), y + 4 + Math.round(Math.sin(a) * r * 0.7), 1, 1);
  }
  const glint = Math.floor(time * 8 + gem.x) % 12;
  if (glint < 3) {
    ctx.fillStyle = C.white;
    ctx.fillRect(x + 2 + glint, y - 1 + glint, 1, 3);
    ctx.fillRect(x + 1 + glint, y + glint, 3, 1);
  }
}
