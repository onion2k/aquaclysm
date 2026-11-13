// Plays a fixed, scripted minute on the machine's real GPU at each tier of the post pass, and
// says for each scene how long frames took against the budget in tools/perf.json:
//
//   idle       standing at the start, nothing moving but the level's own life
//   bucket     the first tank pouring into the bucket
//   spray      flying back and forth through that stream as it lands
//   well       the second tank pouring into the well
//   wheel      the third tank pouring over the waterwheel and down to the pit
//   pit        floating in the flooded pit
//   settled    everything opened and come to rest
//
//   node tools/perf.mjs              every tier, about four minutes
//   node tools/perf.mjs --tier 2     one tier
//   node tools/perf.mjs --update     and write what was measured into tools/perf.json as the baseline
//
// The figures are the gap between frames (median, 95th percentile and worst), the wall time the
// steps took (the game and the liquid's dispatch, not the GPU's work), and game seconds per
// wall second, and the GPU's own time for the post pass and the liquid where the adapter can time
// itself (timestamp queries, read as src/gputime.js reads them; not budgeted). It exits non-zero
// when a scene is over the budget. Nothing is written without
// `--update`, and a baseline is only worth writing on a quiet machine: another program on the
// GPU moves every figure.
//
// The figures come from the `stats` main keeps for the tuning panel: a small recorder is served
// in place of src/panel.js and mounted with `?panel`, so the real panel's own drawing is not
// in what is measured.
import './steady.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { open } from './browser.mjs';
import { TILE } from '../src/level.js';
import { T } from '../src/tuning.js';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const update = process.argv.includes('--update');
const tiers = arg('--tier') !== null ? [Number(arg('--tier'))] : [0, 1, 2];
const FILE = new URL('./perf.json', import.meta.url);
// What a scene may take when tools/perf.json says nothing. The file's own budget wins.
const DEFAULT_BUDGET = { gapMedian: 17.5, gapP95: 20, gapWorst: 50, stepP95: 6, speed: 0.97 };
let kept = {};
try {
  kept = JSON.parse(readFileSync(FILE, 'utf8'));
} catch {
  kept = {};
}
const budget = { ...DEFAULT_BUDGET, ...(kept.budget ?? {}) };

// Served in place of the panel: it keeps one sample for each new frame main reports, tagged
// with the scene being played, and draws nothing.
const RECORDER = `export function mountPanel({ stats }) {
  const rec = (window.__perf = { scene: null, samples: [] });
  let last = -1;
  let raf = 0;
  const tick = () => {
    raf = requestAnimationFrame(tick);
    if (stats.frames === last) return;
    last = stats.frames;
    if (rec.scene) rec.samples.push([rec.scene, performance.now(), stats.frameMs, stats.stepMs, stats.steps, stats.quality, window.sluice ? sluice.game.time : 0, stats.gpu?.now?.post ?? null, stats.gpu?.now?.liquid ?? null]);
  };
  raf = requestAnimationFrame(tick);
  return { unmount() { cancelAnimationFrame(raf); } };
}`;

const quantile = (sorted, q) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] : NaN);
function figures(samples) {
  const gaps = samples.map((s) => s[2]).sort((a, b) => a - b);
  const steps = samples.map((s) => s[3]).sort((a, b) => a - b);
  const wall = (samples.at(-1)[1] - samples[0][1]) / 1000;
  // The GPU's own time, where the adapter can time itself: the post pass and the liquid's steps of
  // the last frame read back when each sample was taken.
  const timed = samples.filter((s) => s[7] !== null && s[8] !== null);
  const gpuOf = (pick) => timed.map(pick).sort((a, b) => a - b);
  const game = samples.at(-1)[6] - samples[0][6];
  return {
    frames: samples.length,
    gapMedian: quantile(gaps, 0.5),
    gapP95: quantile(gaps, 0.95),
    gapWorst: gaps.at(-1),
    stepMedian: quantile(steps, 0.5),
    stepP95: quantile(steps, 0.95),
    speed: wall > 0 ? game / wall : NaN,
    tiers: [...new Set(samples.map((s) => s[5]))].join('/'),
    gpuPost: timed.length ? quantile(gpuOf((s) => s[7]), 0.5) : null,
    gpuLiquid: timed.length ? quantile(gpuOf((s) => s[8]), 0.5) : null,
    gpuP95: timed.length ? quantile(gpuOf((s) => s[7] + s[8]), 0.95) : null,
  };
}
const over = (f) =>
  [
    f.gapMedian > budget.gapMedian && `median gap ${f.gapMedian.toFixed(1)} > ${budget.gapMedian}`,
    f.gapP95 > budget.gapP95 && `p95 gap ${f.gapP95.toFixed(1)} > ${budget.gapP95}`,
    f.gapWorst > budget.gapWorst && `worst gap ${f.gapWorst.toFixed(1)} > ${budget.gapWorst}`,
    f.stepP95 > budget.stepP95 && `p95 steps ${f.stepP95.toFixed(2)} > ${budget.stepP95}`,
    !(f.speed >= budget.speed) && `speed ${f.speed.toFixed(2)} < ${budget.speed}`,
  ].filter(Boolean);

async function playAt(tier) {
  const tool = await open({ mode: 'gpu', query: `quality=${tier}` });
  const { page, read, teleport, hold, waitGame, waitFor } = tool;
  await page.route('**/src/panel.js', (route) => route.fulfill({ contentType: 'text/javascript', body: RECORDER }));
  const url = new URL(page.url());
  url.search += '&panel';
  await page.goto(url.href);
  await page.waitForFunction(() => window.sluice && window.__perf, null, { timeout: 60000 });
  const offers = await read(async () => {
    const a = await navigator.gpu?.requestAdapter();
    return { timestamps: !!a?.features.has('timestamp-query'), posted: sluice.posted, particles: sluice.particles };
  });
  // The parts the minute is played through, found by kind in the game being played.
  const L = await read(() => {
    const parts = sluice.game.parts;
    const one = (kind) => parts.find((p) => p.kind === kind);
    return { valves: parts.filter((p) => p.kind === 'valve'), bucket: one('bucket'), pit: one('pit'), start: sluice.game.level.start };
  });
  const scene = async (name, seconds, play) => {
    await read((n) => (window.__perf.scene = n), name);
    await (play ? Promise.all([waitGame(seconds), play()]) : waitGame(seconds));
    await read(() => (window.__perf.scene = null));
  };
  const intoValve = (i) => teleport(L.valves[i].x + 3, L.valves[i].y + 1);

  await waitGame(2);
  await scene('idle', 8);
  await intoValve(0);
  await waitGame(1);
  await teleport(L.start.x, L.start.y);
  await scene('bucket', 8);
  // Back and forth through the stream as it lands in the bucket, burning and falling.
  const above = { x: (L.bucket.x + L.bucket.w / 2) * TILE - T.playerW / 2, y: L.bucket.y * TILE - 36 };
  await scene('spray', 8, async () => {
    for (let i = 0; i < 8; i++) {
      await teleport(above.x + (i % 2 ? -14 : 14), above.y);
      await hold({ jet: true, left: i % 2 === 0, right: i % 2 === 1 });
      await waitGame(0.6);
      await hold({ jet: false, left: false, right: false });
      await waitGame(0.4);
    }
  });
  await intoValve(1);
  await scene('well', 8);
  await intoValve(2);
  await scene('wheel', 8);
  // The pit is measured once it has flooded, with the player floating in it.
  // The pit's sensor is wherever the game handed it a slot, not at a number written here.
  await waitFor(() => sluice.sensors[sluice.game.parts.find((p) => p.kind === 'pit').slot * 4] > 4200, 20);
  await teleport((L.pit.x + 10) * TILE, L.pit.y * TILE - 24);
  await scene('pit', 8);
  for (let i = 3; i < L.valves.length; i++) {
    await intoValve(i);
    await waitGame(1.5);
  }
  await teleport(L.start.x, L.start.y);
  await waitGame(15);
  await scene('settled', 8);

  const samples = await read(() => window.__perf.samples);
  const errors = [...tool.errors];
  await tool.close();
  const scenes = {};
  for (const s of samples) (scenes[s[0]] ??= []).push(s);
  return { offers, errors, scenes: Object.fromEntries(Object.entries(scenes).map(([k, v]) => [k, figures(v)])) };
}

const pad = (v, n, d = 1) => (typeof v === 'number' ? v.toFixed(d) : String(v)).padStart(n);
const measured = {};
let failed = 0;
let offers = null;
console.log(`budget: median gap ${budget.gapMedian} ms, p95 gap ${budget.gapP95} ms, worst gap ${budget.gapWorst} ms, p95 steps ${budget.stepP95} ms, at least ${budget.speed} game s a wall s`);
for (const tier of tiers) {
  const run = await playAt(tier);
  offers = run.offers;
  measured[tier] = run.scenes;
  console.log(`\n-- tier ${tier}  (post pass ${run.offers.posted ? 'on' : 'OFF'}, ${run.offers.particles} particles)`);
  console.log('scene      frames   gap ms: median   p95  worst   steps ms: median   p95   gpu ms: post liquid  p95   game s/wall s   baseline p95 gap');
  for (const [name, f] of Object.entries(run.scenes)) {
    const bad = over(f);
    if (bad.length) failed++;
    const was = kept.baseline?.tiers?.[tier]?.[name]?.gapP95;
    console.log(
      `${name.padEnd(9)} ${pad(f.frames, 7, 0)}   ${pad(f.gapMedian, 14)} ${pad(f.gapP95, 5)} ${pad(f.gapWorst, 6)}   ${pad(f.stepMedian, 16, 2)} ${pad(f.stepP95, 5, 2)}   ${pad(f.gpuPost ?? '-', 12, 2)} ${pad(f.gpuLiquid ?? '-', 6, 2)} ${pad(f.gpuP95 ?? '-', 5, 2)}   ${pad(f.speed, 13, 2)}   ${pad(was ?? '-', 16)}   ${bad.length ? 'OVER: ' + bad.join(', ') : 'ok'}${f.tiers !== String(tier) ? `  (tier seen ${f.tiers})` : ''}`,
    );
  }
  if (run.errors.length) {
    failed++;
    console.log(`errors: ${[...new Set(run.errors)].slice(0, 5).join(' | ')}`);
  }
}

console.log(`
What these figures say, and what they do not:
- Headless Chromium is held to the screen's pace, so a gap of 16.7 ms says only that a frame
  fits in a sixtieth of a second, not how much of it is left. A frame with room to spare and
  one that only just fits look the same here.
- "steps" is the wall time main spent stepping the game and handing the liquid its work. The
  GPU does that work later. "gpu" is the GPU's own time for it and for the post pass, read with
  timestamp queries (src/gputime.js): the median of each and the 95th percentile of the two
  together. This browser's adapter ${offers?.timestamps ? 'offers them, and they were read' : 'does not offer them, and the GPU went untimed (-)'}.
  Chromium rounds each timestamp to a tenth of a millisecond, so a figure is good to about that.
- Another program using the GPU moves every figure: a baseline is for a quiet machine.`);

if (update) {
  const next = { ...kept, budget, baseline: { date: new Date().toISOString().slice(0, 10), tiers: { ...(kept.baseline?.tiers ?? {}), ...measured } } };
  writeFileSync(FILE, JSON.stringify(next, null, 2) + '\n');
  console.log(`\nwrote the baseline to ${FILE.pathname}`);
}
console.log(failed ? `\n${failed} over the budget` : '\nall within the budget');
process.exit(failed ? 1 : 0);
