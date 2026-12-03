// Holds the two liquids to the same water (plans/webgl.md, part 2). The liquid's rules are said twice, in WGSL in
// src/liquid.js and in GLSL in src/liquidgl.js, and nothing else would say that a rule changed in one had been left as it
// was in the other.
//
// One made-up scene, a block of 19,881 particles let fall in an empty level with a floor and two walls, is run for ten
// seconds of the liquid on WebGPU, on WebGL2 with its counts in 32-bit floats and on WebGL2 with them in 16-bit ones, one
// after another, each in a browser of its own. At each second it reads every particle and says where the water's middle is
// and how many particles lie in each eighth of the level's width, and it holds each WebGL2 liquid to WebGPU's by the bars
// in `BARS` below, which say what they were measured from.
//
//   node tools/same.mjs --gpu              the check: about half a minute, on the machine's GPU, with nothing else on it
//   node tools/same.mjs --gpu --runs 10    the wobble, by hand: every liquid that many times, and how far each run lies from
//                                          the first of WebGPU's. It is what the bars are set from, and it holds nothing.
//   node tools/same.mjs --gpu --frames     by hand: how many steps a frame holds on each
//   node tools/same.mjs --engine firefox   by hand: the WebGL2 liquid alone in Playwright's Firefox or WebKit, which have no
//        [--play 10] [--shot file]         WebGPU (PLAYWRIGHT_FROM at a Playwright whose builds of them are installed), and
//                                          with --play the game itself there for that many seconds
//   SAME_BUG=visc|round                    serves src/liquidgl.js with one rule changed (the viscosity's mix doubled; the
//                                          splat's shares rounded down), which the check must fail
//
// It needs the GPU: WebGL2 has no CPU adapter of the tools' to run on, so without --gpu (or --engine) it says so and stops.
// On a GPU that is not this machine's the 32-bit liquid may not lie to the pixel where WebGPU's does: the bars are this Mac's.
import './steady.mjs';
import { readFileSync } from 'node:fs';
import { open } from './browser.mjs';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const has = (name) => process.argv.includes(name);
const engine = arg('--engine');
if (!has('--gpu') && !engine) {
  console.log('FAIL tools/same.mjs holds WebGL2 to WebGPU on the GPU and has no CPU adapter to run on: say --gpu');
  process.exit(2);
}
const STEPS = 600;
const RUNS = Number(arg('--runs') ?? 0);
const BUG = process.env.SAME_BUG ?? null;

// How far a WebGL2 liquid may lie from WebGPU's at any of the ten seconds: its middle in pixels either way, and the particles
// in any one eighth of the level's width. Measured on 2026-12-03 on an M4 Pro (`--runs 10`): there is no wobble at all. Ten runs of
// each lay exactly where the first of WebGPU's did, 32-bit counts to the particle and 16-bit ones 5.1 pixels and 795 particles off at
// the worst second, the same in every run. A rule changed in the GLSL alone (SAME_BUG): the viscosity doubled moved the 32-bit water
// 27.6 pixels and 829 particles and the 16-bit 36.3 pixels (its strips 821, no further than its own 795); the splat's shares rounded
// down moved both 425 to 498 pixels and 7,484 to 7,798 particles. So for 16-bit counts the middle is what holds the viscosity.
const BARS = {
  single: { middle: 0.5, strip: 20 },
  half: { middle: 15, strip: 1200 },
};
const BUGS = {
  visc: ['vec2 v = mix(p.vel, here.yz, uVisc);', 'vec2 v = mix(p.vel, here.yz, uVisc * 2.0);'],
  round: ['float share = roundEven(w * 64.0);', 'float share = floor(w * 64.0);'],
};
if (BUG && !BUGS[BUG]) throw new Error(`SAME_BUG is visc or round, not "${BUG}".`);

const bench = (gl) => /* html */ `<!doctype html><meta charset="utf-8"><canvas id="c" width="480" height="270"></canvas>
<script type="module">
import { GW, GH, CELL, sizeOf, tagOf } from '/src/level.js';
import { PROBES } from '/src/game.js';
import { T } from '/src/tuning.js';
const gl = ${JSON.stringify(gl)};
const canvas = document.getElementById('c');
const liquid = gl ? await (await import('/src/liquidgl.js')).createLiquidGL(canvas, { size: sizeOf(), acc: gl }) : await (await import('/src/liquid.js')).createLiquid(canvas, { size: sizeOf() });
const mask = new Uint8Array(GW * GH);
for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (x < 4 || x >= GW - 4 || y >= GH - 6) mask[y * GW + x] = 3;
const rects = new Float32Array(PROBES * 4);
// Twelve sensors of a size the game uses (a tank's box, 40 by 30 cells), along the floor. One over the whole level would be
// most of a step's cost by itself: a sensor is summed by one thread, and the first cut of this scene read 49 ms a step for it.
for (let k = 0; k < 12; k++) rects.set([20 + k * 56, GH - 40, 60 + k * 56, GH - 10], k * 4);
const parts = [];
const s = Math.sqrt((CELL * CELL) / T.rest);
for (let y = 100 + s / 2; y < 300; y += s) for (let x = 100 + s / 2; x < 300; x += s) parts.push(x, y, 0, 0, 0, tagOf(0, 0));
liquid.reset(new Float32Array(parts), []);
const player = { x: -1000, y: -1000, vx: 0, vy: 0, thrusting: false };
const W = GW * CELL;
async function lie() {
  const f = await liquid.readParticles();
  const strips = new Array(8).fill(0);
  let n = 0, sx = 0, sy = 0;
  for (let i = 0; i < f.length; i += 6) {
    if (f[i + 5] < 0.5) continue;
    n++; sx += f[i]; sy += f[i + 1];
    strips[Math.max(0, Math.min(7, Math.floor((f[i] / W) * 8)))]++;
  }
  return { n, x: sx / n, y: sy / n, strips };
}
window.run = async (steps) => {
  const rows = [];
  const walls = [];
  let inside = 0;
  let dirty = true;
  for (let i = 0; i < steps; i++) {
    if (i % 10 === 0) walls.push(performance.now());
    const a = performance.now();
    liquid.step({ player, rects, mask: dirty ? mask : null });
    inside += performance.now() - a;
    dirty = false;
    if (i % 10 === 9) { await liquid.settle(); walls[walls.length - 1] = performance.now() - walls[walls.length - 1]; }
    if (i % 60 === 59) rows.push({ t: (i + 1) / 60, ...(await lie()) });
  }
  // Shown as well, so the drawing's shaders are held to compiling and running.
  liquid.draw(0, 0, 0);
  await liquid.settle();
  walls.sort((p, q) => p - q);
  return { rows, laid: parts.length / 6, step: { median: walls[walls.length >> 1] / 10, inside: inside / steps }, backend: liquid.backend, gl: liquid.gl ?? null };
};
// As the game runs: so many steps in each animation frame, the GPU's work waited for at each frame's end, and how long the
// frames then are. The most steps a frame holds at the screen's pace is what the liquid costs.
window.frames = async (per, frames = 180) => {
  const gaps = [];
  let last = null;
  for (let f = 0; f < frames; f++) {
    await new Promise((r) => requestAnimationFrame(r));
    const t = performance.now();
    if (last !== null) gaps.push(t - last);
    last = t;
    for (let k = 0; k < per; k++) liquid.step({ player, rects, mask: null });
    liquid.draw(0, 0, 0);
    await liquid.settle();
  }
  gaps.sort((p, q) => p - q);
  return { per, median: gaps[gaps.length >> 1], most: gaps[Math.floor(gaps.length * 0.95)] };
};
window.ready = true;
</script>`;

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

// A page for one liquid, in a browser of its own: the tools' Chromium on the GPU, or another engine's by Playwright.
async function pageFor(gl) {
  let game;
  let page;
  let origin;
  if (engine) {
    const { createRequire } = await import('node:module');
    const { homedir } = await import('node:os');
    const { join } = await import('node:path');
    const from = process.env.PLAYWRIGHT_FROM ?? join(homedir(), 'projects/artshape-game-template/');
    const kit = createRequire(from.endsWith('/') ? from : from + '/')('playwright');
    const { serve } = await import('../serve.mjs');
    const server = await serve(0);
    const browser = await kit[engine].launch();
    page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    origin = `http://localhost:${server.address().port}`;
    game = { close: async () => (await browser.close(), server.close()) };
    console.log(`${engine} ${browser.version()}; navigator.gpu ${await page.evaluate(() => (navigator.gpu ? 'present' : 'absent'))}`);
  } else {
    game = await open({ mode: 'gpu' });
    ({ page } = game);
    origin = new URL(page.url()).origin;
  }
  const errors = [];
  // In another engine a warning is counted too: Firefox warns of what Chromium lets pass (a draw with no array at attribute 0).
  page.on('console', (m) => (m.type() === 'error' || (engine && m.type() === 'warning')) && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  if (BUG && gl) {
    const [from, to] = BUGS[BUG];
    const text = readFileSync(new URL('../src/liquidgl.js', import.meta.url), 'utf8');
    if (!text.includes(from)) throw new Error(`SAME_BUG=${BUG} found nothing to change in src/liquidgl.js: its line has moved.`);
    await page.route(`${origin}/src/liquidgl.js`, (route) => route.fulfill({ contentType: 'text/javascript', body: text.replace(from, to) }));
  }
  await page.route(`${origin}/tools/same.html`, (route) => route.fulfill({ contentType: 'text/html', body: bench(gl) }));
  await page.goto(`${origin}/tools/same.html`);
  await page.waitForFunction(() => window.ready, null, { timeout: 120000 });
  return { game, page, origin, errors };
}

async function runOn(gl) {
  const at = await pageFor(gl);
  const out = await at.page.evaluate((steps) => window.run(steps), STEPS);
  const frames = [];
  if (has('--frames')) for (const per of [1, 4, 8, 16, 32]) frames.push(await at.page.evaluate((n) => window.frames(n), per));
  let played = null;
  if (engine && arg('--play')) {
    const seconds = Number(arg('--play'));
    await at.page.goto(`${at.origin}/?gl&play&hold=0&curtain=0&level=one`);
    const up = await at.page.waitForFunction(() => window.sluice, null, { timeout: 60000 }).then(() => true, () => false);
    if (!up) played = { said: await at.page.evaluate(() => document.getElementById('msg')?.textContent ?? '') };
    else {
      const a = await at.page.evaluate(() => ({ t: window.sluice.game.time, wall: performance.now() }));
      await at.page.waitForTimeout(seconds * 1000);
      const b = await at.page.evaluate(() => ({ t: window.sluice.game.time, wall: performance.now(), shell: window.sluice.shell.state, particles: window.sluice.particles }));
      played = { game: b.t - a.t, wall: (b.wall - a.wall) / 1000, shell: b.shell, particles: b.particles };
      if (arg('--shot')) await at.page.screenshot({ path: arg('--shot') });
    }
  }
  await at.game.close();
  return { ...out, frames, played, errors: at.errors };
}

// How far one run's water lies from another's, at the worst of the ten seconds.
function apart(a, b) {
  let middle = 0;
  let strip = 0;
  for (let i = 0; i < a.rows.length; i++) {
    middle = Math.max(middle, Math.abs(a.rows[i].x - b.rows[i].x), Math.abs(a.rows[i].y - b.rows[i].y));
    for (let k = 0; k < 8; k++) strip = Math.max(strip, Math.abs(a.rows[i].strips[k] - b.rows[i].strips[k]));
  }
  return { middle, strip };
}
const say = (name, out) => {
  const last = out.rows[out.rows.length - 1];
  console.log(`-- ${name}${out.gl ? ` (${out.gl.renderer})` : ''}: a step ${out.step.median.toFixed(2)} ms by the wall, ${out.step.inside.toFixed(3)} ms of it the page's own thread; after ten seconds ${last.n} alive, middle ${last.x.toFixed(1)}, ${last.y.toFixed(1)}, strips ${last.strips.join(' ')}`);
  for (const f of out.frames) console.log(`     ${String(f.per).padStart(2)} steps a frame: frames ${f.median.toFixed(1)} ms apart (median; 95th ${f.most.toFixed(1)})`);
};
const whole = (name, out) => {
  check(`${name}: every particle laid is alive at each of the ten seconds, and nothing was said on the console`, out.rows.length === 10 && out.rows.every((r) => r.n === out.laid) && out.errors.length === 0, `${out.laid} laid; ${out.errors.slice(0, 2).join(' | ') || 'no errors'}`);
};

if (engine) {
  const out = await runOn(arg('--gl') || 'single');
  say(`WebGL2 in ${engine}`, out);
  for (const r of out.rows) console.log(`     ${String(r.t).padStart(2)} s  middle ${r.x.toFixed(1)}, ${r.y.toFixed(1)}  strips ${r.strips.join(' ')}`);
  whole(`WebGL2 in ${engine}`, out);
  if (out.played) check('the game itself runs there on the WebGL2 liquid, at the pace of real time', out.played.game / out.played.wall > 0.9, out.played.said ?? `${out.played.game.toFixed(1)} s of the game in ${out.played.wall.toFixed(1)} s, ${out.played.shell}, ${out.played.particles} particles`);
} else if (RUNS) {
  const first = await runOn(null);
  say('WebGPU', first);
  for (const [name, gl] of [['WebGPU', null], ['single', 'single'], ['half', 'half']]) {
    const far = [];
    for (let i = 0; i < RUNS; i++) far.push(apart(first, await runOn(gl)));
    console.log(`${name}, ${RUNS} runs against WebGPU's first: the middle ${far.map((f) => f.middle.toFixed(1)).join(' ')} pixels apart at the most; a strip ${far.map((f) => f.strip).join(' ')} particles`);
  }
} else {
  const gpu = await runOn(null);
  say('WebGPU', gpu);
  whole('WebGPU', gpu);
  for (const gl of ['single', 'half']) {
    const out = await runOn(gl);
    say(`WebGL2, counts ${gl}`, out);
    whole(`WebGL2 ${gl}`, out);
    const far = apart(gpu, out);
    check(`WebGL2 ${gl} says it is WebGL2 and keeps its counts so`, out.backend === 'webgl2' && out.gl?.acc === gl, `${out.backend}, ${out.gl?.acc}`);
    check(`WebGL2 ${gl}: the water's middle is within ${BARS[gl].middle} pixels of WebGPU's at every second`, far.middle <= BARS[gl].middle, `${far.middle.toFixed(2)} at the most`);
    check(`WebGL2 ${gl}: each eighth of the level holds within ${BARS[gl].strip} particles of what WebGPU's does at every second`, far.strip <= BARS[gl].strip, `${far.strip} at the most, of ${gpu.laid}`);
  }
  if (BUG) console.log(`(src/liquidgl.js was served with SAME_BUG=${BUG}: this run is meant to fail)`);
}
console.log(failed ? `${failed} FAILED` : 'all held');
process.exit(failed ? 1 : 0);
