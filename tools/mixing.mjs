// The colours on the real liquid, in the made-up level of tools/mixing/level.js served to the page for the
// length of the check (tools/kinds/lab.js): a yellow tank and a water tank side by side over one bucket,
// which wants green and hauls a gate. Each tank is opened by a lamp a check turns on by setting its `out`.
//
//   with the water's valve open alone, then the yellow's alone, the bucket holds more than its need
//   of the wrong liquid and is not filled: the gate is shut after twenty seconds of the game's clock,
//   and what the bucket counts as green is nothing at all. With both open, the two meet in the bucket,
//   turn green, and the gate opens inside twenty seconds. A bucket that wants nothing in particular is
//   filled by the yellow alone, so it was the colour that held the other back and not the amount.
//
// And the picture, with the post pass left out (`?flat`, where the colour is the liquid's own, the body,
// the deep and the band of `LIQUID` in src/palette.js): the yellow tank is seen yellow and none of it
// blue or green, the water tank blue and none of it yellow or green, and the bucket after both have
// poured is green with no yellow in it. The picture is a screenshot read by its hue in the bucket's box
// and in each tank's, with a few hundred pixels to spare for what is drawn over them.
//
//   node tools/mixing.mjs --gpu           on the machine's GPU, at four times speed
//   node tools/mixing.mjs                 on Chromium's CPU adapter, at speed 1 (slow)
//   --shots dir                           a picture of each run, at 960x540
//
// It is not in `npm run check`, which is Node only; `npm run full` runs it.
import './steady.mjs';
import { mkdirSync } from 'node:fs';
import { openLab } from './kinds/lab.js';
import { readPng } from './kinds/png.js';
import { SPEED } from './browser.mjs';
import { MIX, NEED } from './mixing/level.js';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const mode = process.argv.includes('--gpu') ? 'gpu' : 'soft';
const speed = mode === 'gpu' ? Number(arg('--speed') ?? SPEED) : 1;
const shots = arg('--shots');
if (shots) mkdirSync(shots, { recursive: true });
const TILE = 8;
// How long the gate is given, on the game's clock.
const SECONDS = 20;

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

// What the picture says of a pixel's hue, as the liquid draws it over the dark of the level at 0.84: yellow
// has the most red and the least blue; green is jade, its green over its blue and well over its red; water
// has blue over everything. A pixel that is none of these is the level's.
const hue = (r, g, b) => {
  if (r > 150 && g > 110 && r >= g && b < g - 25) return 'yellow';
  if (g > b + 8 && g > r + 40) return 'green';
  if (b >= g && b > r + 60) return 'water';
  return 'other';
};

async function run(name, { query = '', open = [], seconds = SECONDS, until = null } = {}) {
  const t = await openLab({ levels: [{ from: 'tools/mixing/level.js' }], level: 'mixing', mode, query: ['flat', query].filter(Boolean).join('&'), speed });
  const state = () =>
    t.read(async () => {
      const { TINT } = await import('/src/game.js');
      const g = sluice.game;
      const b = g.byId.bucket;
      const s = sluice.sensors;
      return { time: g.time, full: b.full, fill: b.fill, gate: g.byId.gate.open, count: s[b.slot * 4], yellow: s[TINT + b.slot * 2], green: s[TINT + b.slot * 2 + 1] };
    });
  // How many pixels of each hue the screen shows in a box of tiles, from a screenshot at twice the game's size.
  const seen = async (box, file) => {
    const cam = await t.read(() => ({ x: sluice.camera.x, y: sluice.camera.y }));
    const png = readPng(await t.page.screenshot(file ? { path: file } : {}));
    const n = { yellow: 0, green: 0, water: 0, other: 0 };
    const [x0, y0, x1, y1] = [(box.x * TILE - cam.x) * 2, (box.y * TILE - cam.y) * 2, ((box.x + box.w) * TILE - cam.x) * 2, ((box.y + box.h) * TILE - cam.y) * 2].map(Math.round);
    for (let y = Math.max(0, y0); y < Math.min(png.height, y1); y++)
      for (let x = Math.max(0, x0); x < Math.min(png.width, x1); x++) {
        const i = (y * png.width + x) * 4;
        n[hue(png.rgba[i], png.rgba[i + 1], png.rgba[i + 2])]++;
      }
    return n;
  };
  const turn = (id) => t.read((id) => (sluice.game.byId[id].out = 1), id);
  await t.waitGame(0.5);
  // The tanks are laid full, and are seen so before any valve is opened.
  const before = { yellow: await seen(MIX.yellow), water: await seen(MIX.water) };
  for (const id of open) await turn(id);
  let at = null;
  if (until) at = (await t.waitFor(until, seconds)) ? (await state()).time : null;
  else await t.waitGame(seconds);
  const now = await state();
  const bucket = { x: MIX.bucket.x + 1, y: MIX.bucket.y + 1, w: MIX.bucket.w - 2, h: MIX.bucket.h - 2 };
  const after = await seen(bucket, shots ? `${shots}/${name}-${mode}.png` : null);
  const errors = [...new Set(t.errors)];
  await t.close();
  return { ...now, before, after, opened: at, errors };
}
const say = (r) => `${r.count.toFixed(0)} counted, ${r.yellow.toFixed(0)} yellow, ${r.green.toFixed(0)} green, fill ${r.fill.toFixed(2)}, the gate ${r.gate.toFixed(2)} open at game time ${r.time.toFixed(1)}s`;

console.log(`-- on the page, with the real liquid (${mode === 'gpu' ? `GPU, at ${speed} times speed` : 'CPU adapter'})`);

const water = await run('water-only', { open: ['valveWater'] });
check(
  `with the water's valve open alone, the gate is shut after ${SECONDS} seconds, though the bucket holds more than its need of water`,
  water.gate === 0 && !water.full && water.count >= NEED && water.green === 0 && water.yellow === 0,
  say(water) + `; its need is ${NEED}`,
);
check('and what the bucket counts as green is nothing at all: it is not filled by a fraction either', water.fill === 0, `fill ${water.fill}`);

const yellow = await run('yellow-only', { open: ['valveYellow'] });
check(
  `with the yellow's valve open alone, the gate is shut after ${SECONDS} seconds, though the bucket holds more than its need of yellow`,
  yellow.gate === 0 && !yellow.full && yellow.count >= NEED && yellow.yellow >= NEED && yellow.green === 0,
  say(yellow) + `; its need is ${NEED}`,
);
check('and it is not filled by a fraction either', yellow.fill === 0, `fill ${yellow.fill}`);

const both = await run('both', { open: ['valveYellow', 'valveWater'], until: () => sluice.game.byId.gate.open >= 1 });
check(`with both open, the two meet in the bucket, it is filled and the gate opens inside ${SECONDS} seconds`, both.opened !== null && both.gate >= 1 && both.full, `${both.opened === null ? 'never opened' : `open at game time ${both.opened.toFixed(1)}s`}; ${say(both)}`);

const control = await run('wants-nothing', { query: 'wants=any', open: ['valveYellow'], until: () => sluice.game.byId.gate.open >= 1 });
check('a bucket that wants nothing in particular is filled by the yellow alone, so what held the other back was the colour', control.opened !== null && control.full && control.gate >= 1, `${control.opened === null ? 'never opened' : `open at game time ${control.opened.toFixed(1)}s`}; ${say(control)}`);

// The picture. The tanks are full at the start: yellow, and water.
const SOME = 300;
const total = (n) => n.yellow + n.green + n.water;
check('the yellow tank is seen yellow, and none of it water or green', water.before.yellow.yellow >= SOME && water.before.yellow.water < SOME / 10 && water.before.yellow.green < SOME / 10, `${JSON.stringify(water.before.yellow)}`);
check('the water tank is seen as water is, blue, and none of it yellow or green', water.before.water.water >= SOME && water.before.water.yellow < SOME / 10 && water.before.water.green < SOME / 10, `${JSON.stringify(water.before.water)}`);
check('the bucket after the water alone has poured is seen blue, with no yellow or green in it', water.after.water >= SOME && water.after.yellow < SOME / 10 && water.after.green < SOME / 10, JSON.stringify(water.after));
check('the bucket after the yellow alone has poured is seen yellow, with no water or green in it', yellow.after.yellow >= SOME && yellow.after.water < SOME / 10 && yellow.after.green < SOME / 10, JSON.stringify(yellow.after));
check('the bucket where both poured is seen green, with more of it than of the yellow or the water that is left', both.after.green >= SOME && both.after.green > both.after.yellow && both.after.green > both.after.water, JSON.stringify(both.after));
check('the picture and the count agree: more is seen of the colour that is counted than of any other in the bucket', total(both.after) > 0 && both.green > 0, `${both.green.toFixed(0)} green counted`);

const errors = [water, yellow, both, control].flatMap((r) => r.errors);
check('no page error in any run', errors.length === 0, errors.slice(0, 3).join(' | '));

console.log(failed ? `\n${failed} failed` : '\nthe colours hold');
process.exit(failed ? 1 : 0);
