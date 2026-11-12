// The one place everything is wired together: the level, the game, the liquid, the picture
// and the input. It owns the clock. The game and the liquid advance by the same fixed step
// however fast the screen is, and the picture is drawn once a frame from wherever they are.
import { buildLevel, seedParticles, PX_W, PX_H } from './level.js';
import { createGame, step, probeRects, PROBES } from './game.js';
import { createLiquid } from './liquid.js';
import { createArt, drawBack, drawFront } from './draw.js';
import { createInput } from './input.js';
import { T } from './tuning.js';

const SEED = 1;
const back = document.getElementById('back');
const water = document.getElementById('water');
const front = document.getElementById('front');
const backCtx = back.getContext('2d');
const frontCtx = front.getContext('2d');
const VIEW_W = front.width;
const VIEW_H = front.height;

const level = buildLevel();
const art = createArt(level);
const particles = seedParticles(level, SEED);
let game = createGame(level);

// `?dry` runs the game with no liquid and no GPU at all, to look at the level and the player on their own.
// `?soft` runs the liquid on the browser's CPU adapter instead: slow, but it leaves the GPU alone.
const query = new URLSearchParams(location.search);
const dry = query.has('dry');
let liquid = { sensors: new Float32Array(PROBES * 4), seen: new Float32Array(PROBES * 4), count: 0, reset() {}, step() {}, draw() {} };
try {
  if (!dry) liquid = await createLiquid(water, { software: query.has('soft') });
  liquid.reset(particles);
} catch (err) {
  const msg = document.getElementById('msg');
  msg.textContent = `${err.message} This prototype's liquid needs WebGPU: try a current Chrome, Edge or Safari, on localhost or HTTPS.`;
  msg.hidden = false;
  throw err;
}

const restart = () => {
  game = createGame(level);
  liquid.reset(particles);
  camera.set = false;
};
const input = createInput({ onRestart: () => restart() });

const camera = { x: 0, y: 0, set: false };
function follow(dt) {
  const p = game.player;
  const tx = Math.max(0, Math.min(PX_W - VIEW_W, p.x + T.playerW / 2 - VIEW_W / 2));
  const ty = Math.max(0, Math.min(PX_H - VIEW_H, p.y + T.playerH / 2 - VIEW_H * 0.55));
  const k = camera.set ? Math.min(1, 7 * dt) : 1;
  camera.x += (tx - camera.x) * k;
  camera.y += (ty - camera.y) * k;
  camera.set = true;
}

const rects = new Float32Array(PROBES * 4);
function advance() {
  step(game, input.state, liquid.sensors, liquid.seen, T.step);
  liquid.step({ player: game.player, rects: probeRects(game, rects), mask: game.maskDirty ? game.mask : null });
  game.maskDirty = false;
  follow(T.step);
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
  const cam = { x: Math.round(camera.x), y: Math.round(camera.y) };
  drawBack(backCtx, art, game, cam);
  liquid.draw(cam.x, cam.y, game.time);
  drawFront(frontCtx, art, game, cam, { touch: input.touch });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// For poking at the game from the console or a test: read the state, move the player, hold a control.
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
  tuning: T,
  restart,
  teleport(x, y) {
    Object.assign(game.player, { x, y, vx: 0, vy: 0 });
    camera.set = false;
  },
  hold(controls) {
    Object.assign(input.state, controls);
  },
};
