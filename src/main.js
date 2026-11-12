// The one place everything is wired together: the level, the game, the liquid, the picture,
// the sound and the input. It owns the clock. The game and the liquid advance by the same
// fixed step however fast the screen is, and the picture is drawn once a frame from wherever
// they are. Nothing here decides anything about the game: it only passes things along.
import { buildLevel, seedParticles } from './level.js';
import { createGame, step, probeRects, PROBES } from './game.js';
import { createLiquid } from './liquid.js';
import { createPost } from './post.js';
import { createArt, drawBack, drawFront } from './draw.js';
import { drawHud } from './hud.js';
import { createInput } from './input.js';
import { createCamera } from './camera.js';
import { createFx } from './fx.js';
import { createSound } from './sound.js';
import { collectLights, MAX_LIGHTS, LIGHT_FLOATS } from './lights.js';
import { loadBest, saveBest } from './save.js';
import { T } from './tuning.js';

const SEED = 1;
const layers = Object.fromEntries(['back', 'water', 'front', 'hud', 'screen'].map((id) => [id, document.getElementById(id)]));
const backCtx = layers.back.getContext('2d');
const frontCtx = layers.front.getContext('2d');
const hudCtx = layers.hud.getContext('2d');

const level = buildLevel();
const art = createArt(level);
const particles = seedParticles(level, SEED);
let game = createGame(level);

// `?dry` runs the game with no liquid and no GPU at all, to look at the level and the player on their own.
// `?soft` runs the liquid on the browser's CPU adapter instead: slow, but it leaves the GPU alone.
// `?flat` keeps the liquid and leaves out the post pass, to see the layers as they are before it.
const query = new URLSearchParams(location.search);
const dry = query.has('dry');
let liquid = { sensors: new Float32Array(PROBES * 4), seen: new Float32Array(PROBES * 4), count: 0, reset() {}, step() {}, draw() {} };
try {
  if (!dry) liquid = await createLiquid(layers.water, { software: query.has('soft') });
  liquid.reset(particles);
} catch (err) {
  const msg = document.getElementById('msg');
  msg.textContent = `${err.message} This game's liquid needs WebGPU: try a current Chrome, Edge or Safari, on localhost or HTTPS.`;
  msg.hidden = false;
  throw err;
}

let post = null;
if (!dry && !query.has('flat')) {
  try {
    post = await createPost(liquid, layers);
  } catch (err) {
    // The game is whole without the post pass, so a failure here costs the look and nothing else.
    console.warn('post pass unavailable:', err.message);
  }
}

const camera = createCamera(layers.front.width, layers.front.height);
const fx = createFx();
const sound = createSound();
const lights = new Float32Array(MAX_LIGHTS * LIGHT_FLOATS);
// How much the post pass is asked to do: 2 is everything, 1 leaves out what costs most, 0 is the least that still reads.
let quality = 2;
let best = loadBest();
// The last few hundred events, kept for a test to read.
const log = [];

const restart = () => {
  game = createGame(level);
  liquid.reset(particles);
  camera.reset();
  fx.reset();
  sound.event({ type: 'restart' }, game);
};
const input = createInput({
  onRestart: restart,
  onMute: () => sound.setMuted(!sound.muted),
  onFirstTouch: () => sound.unlock(),
});

const rects = new Float32Array(PROBES * 4);
function advance() {
  step(game, input.state, liquid.sensors, liquid.seen, T.step);
  for (const e of game.events) {
    fx.event(e, game);
    sound.event(e, game);
    camera.event(e, game);
    if (e.type === 'win') best = saveBest(best, { time: game.wonAt, gems: game.gems.got, blooms: game.blooms.got });
    log.push(e);
  }
  if (log.length > 400) log.splice(0, log.length - 400);
  liquid.step({ player: game.player, rects: probeRects(game, rects), mask: game.maskDirty ? game.mask : null });
  game.maskDirty = false;
  fx.update(game, liquid.sensors, T.step);
  sound.update(game, liquid.sensors, T.step);
  camera.follow(game, T.step);
}

let last = performance.now();
let owed = 0;
function frame(now) {
  owed += Math.min(0.1, (now - last) / 1000);
  last = now;
  // A slow frame is caught up three steps at most; beyond that the game slows rather than spirals.
  let n = 0;
  while (owed >= T.step && n < 3) {
    advance();
    owed -= T.step;
    n++;
  }
  if (n === 3) owed = 0;

  const cam = camera.view();
  drawBack(backCtx, art, game, cam);
  fx.drawBack(backCtx, cam);
  drawFront(frontCtx, art, game, cam);
  fx.drawFront(frontCtx, cam);
  drawHud(hudCtx, game, { touch: input.touch, muted: sound.muted, best });
  if (post) {
    const lightCount = collectLights(game, fx, lights);
    // A player floating with their head out is mostly wet, and the lens should not be: it goes
    // under only over the last quarter, as the head does.
    const under = Math.max(0, (game.player.wet - 0.75) * 4);
    post.draw({ cam, time: game.time, lights, lightCount, shake: camera.shake, wet: under, quality });
  } else {
    liquid.draw(cam.x, cam.y, game.time);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// The test API, and the same thing for poking at the game from the console: read the state,
// move the player, hold a control, see what has happened.
window.sluice = {
  get game() {
    return game;
  },
  get sensors() {
    return liquid.sensors;
  },
  get particles() {
    return liquid.count;
  },
  get best() {
    return best;
  },
  get posted() {
    return !!post;
  },
  log,
  tuning: T,
  camera,
  fx,
  sound,
  restart,
  teleport(x, y) {
    Object.assign(game.player, { x, y, vx: 0, vy: 0 });
    camera.reset();
  },
  hold(controls) {
    Object.assign(input.state, controls);
  },
};
