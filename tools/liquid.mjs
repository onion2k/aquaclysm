// Holds what the liquid has learnt, on the liquid alone: water that returns to its source, cells
// of ice that hold the water in them, and a window of the density read back. It drives the
// liquid directly, on a page of its own made up in this tool and served beside the game, so that
// each scene is a few boxes in an empty level and nothing of the game's rules gets in the way.
//
//   node tools/liquid.mjs          on Chromium's CPU adapter, about two minutes
//   node tools/liquid.mjs --gpu    on the machine's GPU
//
// Time here is steps of the liquid, each `T.step` long, stepped as fast as the adapter allows.
// A reading is taken by stepping until a new one lands, so it is right however late they come.
import './steady.mjs';
import { open } from './browser.mjs';
import { T } from '../src/tuning.js';

const gpu = process.argv.includes('--gpu');
// `--gl` and `--gl=half` hold the experiment of src/liquidgl.js to the same bars (it is on the GPU: say `--gpu` with it).
const glArg = process.argv.find((a) => a === '--gl' || a.startsWith('--gl='));
const gl = glArg ? glArg.slice(5) || 'auto' : null;
const game = await open({ mode: gpu ? 'gpu' : 'soft' });
const { page } = game;
const origin = new URL(page.url()).origin;

// The page: the liquid and nothing else, with a few helpers for laying out a scene in cells.
const BENCH = /* html */ `<!doctype html><meta charset="utf-8"><canvas id="c" width="960" height="540"></canvas>
<script type="module">
import { createLiquid } from '/src/liquid.js';
import { GW, GH, CELL, sizeOf, tagOf, sourceOf, liquidOf } from '/src/level.js';
import { PROBES, TINT } from '/src/game.js';
import { T } from '/src/tuning.js';
const gl = ${JSON.stringify(gl)};
const liquid = gl ? await (await import('/src/liquidgl.js')).createLiquidGL(document.getElementById('c'), { size: sizeOf(), acc: gl === 'auto' ? undefined : gl }) : await createLiquid(document.getElementById('c'), { software: ${!gpu}, size: sizeOf() });
const done = () => liquid.settle();
const mask = new Uint8Array(GW * GH);
const rects = new Float32Array(PROBES * 4);
// The player is kept well off the level, so it neither wades nor blows.
const player = { x: -1000, y: -1000, vx: 0, vy: 0, thrusting: false };
let dirty = true;
const b = {
  liquid, GW, GH, CELL, PROBES, TINT, mask, rects,
  // Sets every cell in [x0, x1) x [y0, y1) to v.
  fill(x0, y0, x1, y1, v) {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) mask[y * GW + x] = v;
    dirty = true;
  },
  // Particles laid at resting density over a box of cells, each with this source and velocity, and its liquid (a number from LIQUIDS).
  lay(out, x0, y0, x1, y1, source, vx = 0, vy = 0, liquid = 0) {
    const s = Math.sqrt((CELL * CELL) / T.rest);
    for (let y = y0 * CELL + s / 2; y < y1 * CELL; y += s) for (let x = x0 * CELL + s / 2; x < x1 * CELL; x += s) out.push(x, y, vx, vy, 0, tagOf(source, liquid));
    return out;
  },
  start(parts, sources) {
    mask.fill(0);
    rects.fill(0);
    dirty = true;
    if (sources === undefined) liquid.reset(new Float32Array(parts));
    else liquid.reset(new Float32Array(parts), sources);
  },
  once() {
    liquid.step({ player, rects, mask: dirty ? mask : null });
    dirty = false;
  },
  async run(n) {
    for (let i = 0; i < n; i++) {
      b.once();
      await done();
    }
  },
  // Steps until a reading taken after this call lands, and gives it.
  async reading() {
    liquid.sensors.fill(NaN);
    for (let i = 0; i < 60 && Number.isNaN(liquid.sensors[0]); i++) {
      b.once();
      await done();
      await new Promise((r) => setTimeout(r, 5));
    }
    return Array.from(liquid.sensors);
  },
  // Every particle, as { x, y, vx, vy, dry, tag, liquid }: tag is its source + 1 alive, -(source + 1) waiting and 0 gone, so
  // that every count by source reads as it always did, and liquid is a number from LIQUIDS (-1 once gone), both read from the
  // particle's last float by the helpers of src/level.js.
  async census() {
    const f = await liquid.readParticles();
    const out = [];
    for (let i = 0; i < f.length; i += 6) {
      const last = f[i + 5];
      out.push({ x: f[i], y: f[i + 1], vx: f[i + 2], vy: f[i + 3], dry: f[i + 4], tag: last === 0 ? 0 : Math.sign(last) * (sourceOf(last) + 1), liquid: liquidOf(last) });
    }
    return out;
  },
  // Steps until a window newer than stamp lands, or gives up.
  async windowAfter(stamp) {
    for (let i = 0; i < 60; i++) {
      if (liquid.window && liquid.window.stamp > stamp) return liquid.window;
      b.once();
      await done();
      await new Promise((r) => setTimeout(r, 5));
    }
    return liquid.window;
  },
};
window.bench = b;
</script>`;
await page.route(`${origin}/tools/liquid-bench.html`, (route) => route.fulfill({ contentType: 'text/html', body: BENCH }));
await page.goto(`${origin}/tools/liquid-bench.html`);
await page.waitForFunction(() => window.bench, null, { timeout: 60000 });
const read = (fn, arg) => page.evaluate(fn, arg);

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const steps = (seconds) => Math.round(seconds / T.step);
console.log(`adapter: ${gpu ? 'GPU' : 'CPU'}${gl ? `, WebGL2 (${JSON.stringify(await read(() => window.bench.liquid.gl))})` : ''}`);

// ---- Water returns ------------------------------------------------------------------------
//
// Two closed tanks on the left, empty, and over a drain on the right a block of water from each.
// Tank A (source 0) takes its water back; tank B (source 1) is marked not to. A few more of A's
// are lost the other two ways: laid past the level's right edge (which nothing can cross, since
// the edge is a wall to a moving particle), and spread thin on a floor to dry up.
// Tall, so that water laid back thrown upward stays inside.
const TANK_A = { x0: 100, y0: 20, x1: 160, y1: 200 };
const TANK_B = { x0: 200, y0: 20, x1: 240, y1: 200 };
// An inlet is a box of pixels near the top of its tank, clear of its walls.
const inlet = (t) => ({ x: t.x0 * 2 + 2, y: t.y0 * 2 + 20, w: (t.x1 - t.x0) * 2 - 4, h: 40, vx: 0, vy: 0 });
const SOURCES = [inlet(TANK_A), { ...inlet(TANK_B), back: false }];
const box = (t) => [t.x0, t.y0, t.x1, t.y1];

const returnScene = (sources) =>
  read(
    ({ TANK_A, TANK_B, sources }) => {
      const b = window.bench;
      const parts = [];
      b.lay(parts, 420, 120, 460, 160, 0);
      b.lay(parts, 470, 140, 490, 160, 1);
      for (let y = 60; y < 64; y++) parts.push(b.GW * b.CELL + 8, y * b.CELL, 0, 0, 0, 1);
      for (let x = 552; x < 648; x += 3) parts.push(x * b.CELL + 1, 229 * b.CELL + 1, 0, 0, 0, 1);
      b.start(parts, sources);
      for (const t of [TANK_A, TANK_B]) {
        b.fill(t.x0 - 2, t.y0, t.x0, t.y1 + 2, 3);
        b.fill(t.x1, t.y0, t.x1 + 2, t.y1 + 2, 3);
        b.fill(t.x0, t.y1, t.x1, t.y1 + 2, 3);
      }
      b.fill(400, 200, 500, 204, 4);
      b.fill(390, 204, 510, 208, 3);
      b.fill(550, 230, 650, 234, 3);
      b.rects.set([TANK_A.x0, TANK_A.y0, TANK_A.x1, TANK_A.y1, TANK_B.x0, TANK_B.y0, TANK_B.x1, TANK_B.y1], 0);
      const n = [0, 0];
      for (let i = 5; i < parts.length; i += 6) n[parts[i] - 1]++;
      return n;
    },
    { TANK_A, TANK_B, sources },
  );
const tally = (list) => {
  const t = { living: [0, 0], waiting: [0, 0], gone: 0 };
  for (const p of list) {
    if (p.tag >= 0.5) t.living[Math.round(p.tag) - 1]++;
    else if (p.tag <= -0.5) t.waiting[Math.round(-p.tag) - 1]++;
    else t.gone++;
  }
  return t;
};
const inside = (p, t) => p.x >= t.x0 * 2 && p.x < t.x1 * 2 && p.y >= t.y0 * 2 && p.y < t.y1 * 2;

{
  const [n0, n1] = await returnScene(SOURCES);
  // Sampled every half second for eight: what is living or waiting of A's never changes. The
  // film takes up to four seconds to dry and three more to come back.
  let kept = true;
  let waitedAtMost = 0;
  let worst = '';
  for (let i = 0; i < 16; i++) {
    await read((n) => window.bench.run(n), steps(0.5));
    const t = tally(await read(() => window.bench.census()));
    if (t.living[0] + t.waiting[0] !== n0) {
      kept = false;
      worst = `${t.living[0]} living and ${t.waiting[0]} waiting of ${n0} at ${(i + 1) / 2}s`;
    }
    waitedAtMost = Math.max(waitedAtMost, t.waiting[0]);
  }
  check("the count of a returning source's particles living or waiting never changes", kept && waitedAtMost > 0, worst || `${n0} throughout, ${waitedAtMost} waiting at most`);
  const list = await read(() => window.bench.census());
  const t = tally(list);
  const home = list.filter((p) => p.tag > 0.5 && p.tag < 1.5 && inside(p, TANK_A)).length;
  const sum = await read(() => window.bench.reading());
  check('water lost down a drain, off the edge and dried up is back in its tank within eight seconds', home === n0 && t.waiting[0] === 0 && sum[0] > 0.97 * n0, `${home} of ${n0} in tank A, ${t.waiting[0]} waiting, its sensor ${sum[0].toFixed(0)}`);
  check('a source marked not to take its water back gets none', t.living[1] + t.waiting[1] === 0 && sum[4] < 0.5 && t.gone === n1, `${t.living[1]} living, ${t.waiting[1]} waiting, ${t.gone} gone of ${n1}; tank B's sensor ${sum[4].toFixed(1)}`);
}

{
  const [n0, n1] = await returnScene(undefined);
  await read((n) => window.bench.run(n), steps(8));
  const t = tally(await read(() => window.bench.census()));
  const sum = await read(() => window.bench.reading());
  check('with no table of sources, no water returns', t.living[0] + t.waiting[0] + t.living[1] + t.waiting[1] === 0 && t.gone === n0 + n1 && sum[0] < 0.5, `${t.gone} gone of ${n0 + n1}, tank A's sensor ${sum[0].toFixed(1)}`);
}

{
  // Changed while running: a source told to hold its water keeps it waiting past its wait,
  // and lets it go, thrown at its inlet's velocity, when it is told to take it back again.
  const [n0] = await returnScene(SOURCES);
  await read((e) => window.bench.liquid.source(0, e), { ...inlet(TANK_A), hold: true });
  await read((n) => window.bench.run(n), steps(8));
  const held = tally(await read(() => window.bench.census()));
  check('a source told to hold its water keeps it all waiting', held.waiting[0] === n0 && held.living[0] === 0, `${held.waiting[0]} waiting, ${held.living[0]} living of ${n0}`);
  await read((e) => window.bench.liquid.source(0, e), { ...inlet(TANK_A), vy: -150 });
  await read(() => window.bench.run(1));
  const first = (await read(() => window.bench.census())).filter((p) => p.tag > 0.5 && p.tag < 1.5);
  const vy = first.reduce((s, p) => s + p.vy, 0) / Math.max(1, first.length);
  await read((n) => window.bench.run(n), steps(4));
  const all = tally(await read(() => window.bench.census()));
  check(
    'let go, it comes back over a few seconds, laid in its inlet at its velocity',
    first.length > 0 && first.length < n0 / 4 && first.every((p) => inside(p, TANK_A)) && vy < -100 && all.living[0] === n0,
    `${first.length} back after a step, mean vy ${vy.toFixed(0)}; ${all.living[0]} of ${n0} after four seconds`,
  );
}

{
  // An entry taken away while its water waits: what is waiting goes, and so does what is lost after.
  await returnScene(SOURCES);
  await read((n) => window.bench.run(n), steps(1));
  const mid = tally(await read(() => window.bench.census()));
  await read(() => window.bench.liquid.source(0, null));
  await read((n) => window.bench.run(n), steps(8));
  const t = tally(await read(() => window.bench.census()));
  check(
    'a source whose entry is taken away takes no more back',
    mid.waiting[0] > 0 && t.living[0] + t.waiting[0] === 0,
    `${mid.waiting[0]} waiting when it was taken away; ${t.living[0]} living, ${t.waiting[0]} waiting after`,
  );
}

// ---- Laid again by another source ------------------------------------------------------
//
// A cell whose mask holds k + 1 in its four high bits (LAID_BY in src/levels/grid.js), with the
// drain bit, takes what comes into it as a drain does, and has source k lay it again, at k's inlet,
// in place of the source it came from. The particle is still its own source's: once laid there,
// lost again it goes home. Two blocks of tank A's water over two mouths side by side, a wall
// between them, the first marked for source 1 (basin P), the second for source 2 (basin Q).
const BASIN_P = { x0: 200, y0: 20, x1: 260, y1: 120 };
const BASIN_Q = { x0: 280, y0: 20, x1: 340, y1: 120 };
const MOUTHS = [
  { x0: 404, x1: 440, by: 1 },
  { x0: 444, x1: 480, by: 2 },
];
const LAID_AT = 4;
const pipeScene = (sources) =>
  read(
    ({ TANK_A, BASIN_P, BASIN_Q, MOUTHS, LAID_AT, sources }) => {
      const b = window.bench;
      const parts = [];
      const n = MOUTHS.map((m) => {
        const before = parts.length;
        b.lay(parts, m.x0 + 2, 140, m.x1 - 2, 190, 0);
        return (parts.length - before) / 6;
      });
      b.start(parts, sources);
      for (const t of [TANK_A, BASIN_P, BASIN_Q]) {
        b.fill(t.x0 - 2, t.y0, t.x0, t.y1 + 2, 3);
        b.fill(t.x1, t.y0, t.x1 + 2, t.y1 + 2, 3);
        b.fill(t.x0, t.y1, t.x1, t.y1 + 2, 3);
      }
      b.fill(400, 130, 404, 208, 3);
      b.fill(440, 130, 444, 208, 3);
      b.fill(480, 130, 484, 208, 3);
      for (const m of MOUTHS) b.fill(m.x0, 200, m.x1, 204, 4 | ((m.by + 1) << LAID_AT));
      b.fill(400, 204, 484, 208, 3);
      return n;
    },
    { TANK_A, BASIN_P, BASIN_Q, MOUTHS, LAID_AT, sources },
  );
const PIPED = [inlet(TANK_A), inlet(BASIN_P), inlet(BASIN_Q)];
// Tank A's particles, by where they are: living in each box, waiting, gone, and living anywhere.
const where = (list) => {
  const mine = list.filter((p) => Math.abs(Math.abs(p.tag) - 1) < 0.25);
  return {
    a: mine.filter((p) => p.tag > 0 && inside(p, TANK_A)).length,
    p: mine.filter((p) => p.tag > 0 && inside(p, BASIN_P)).length,
    q: mine.filter((p) => p.tag > 0 && inside(p, BASIN_Q)).length,
    waiting: mine.filter((p) => p.tag < 0).length,
    living: mine.filter((p) => p.tag > 0).length,
    others: list.length - mine.length,
  };
};

{
  const [n1, n2] = await pipeScene(PIPED);
  await read((n) => window.bench.run(n), steps(7));
  const t = where(await read(() => window.bench.census()));
  check(
    'water that comes into cells marked for another source is laid at that source\'s inlet, each mouth its own, none lost or made, and still its own source\'s',
    t.p === n1 && t.q === n2 && t.waiting === 0 && t.living === n1 + n2 && t.others === 0,
    `${t.p} of ${n1} in basin P, ${t.q} of ${n2} in basin Q, ${t.waiting} waiting, ${t.living} living of tank A's ${n1 + n2}`,
  );
  // Basin P's floor made a plain drain: what was laid there goes home to tank A, not back to P.
  await read((B) => window.bench.fill(B.x0, B.y1 - 2, B.x1, B.y1, 4), BASIN_P);
  await read((n) => window.bench.run(n), steps(8));
  const home = where(await read(() => window.bench.census()));
  check('lost again from where it was laid, it goes back to the source it came from, not to the one that laid it', home.a === n1 && home.p === 0 && home.q === n2 && home.waiting === 0, `${home.a} of ${n1} in tank A, ${home.p} in basin P, ${home.q} in basin Q, ${home.waiting} waiting`);
}

{
  // The source that lays it again held: every drop that comes in waits. Let go with a rate, it lays
  // no more than that many particles a second.
  const RATE = 120;
  const [n1] = await pipeScene([PIPED[0], { ...PIPED[1], hold: true }, PIPED[2]]);
  await read((n) => window.bench.run(n), steps(6));
  const held = where(await read(() => window.bench.census()));
  check('held, every drop that came into its cells waits, and none is laid', held.p === 0 && held.waiting === n1, `${held.waiting} waiting of ${n1}, ${held.p} in basin P`);
  await read((e) => window.bench.liquid.source(1, e), { ...PIPED[1], rate: RATE });
  await read((n) => window.bench.run(n), steps(2));
  const early = where(await read(() => window.bench.census())).p;
  await read((n) => window.bench.run(n), steps(5));
  const late = where(await read(() => window.bench.census())).p;
  const rate = (late - early) / 5;
  check(`let go at ${RATE} a second, it lays that many a second, to a tenth`, Math.abs(rate - RATE) <= RATE / 10 && early > 0, `${rate.toFixed(1)} a second, ${early} then ${late} in basin P`);
  await read((e) => window.bench.liquid.source(1, e), PIPED[1]);
  await read((n) => window.bench.run(n), steps(6));
  const rest = where(await read(() => window.bench.census()));
  // Every drop is laid, none waits, and all are in the basin but for a splash: four of 3195 were seen out of
  // its box at the look on the CPU adapter, laid and living and on their way down into it.
  check('and with no rate, the rest comes as fast as it waited', rest.waiting === 0 && rest.p <= n1 && rest.p >= n1 - Math.ceil(n1 / 200), `${rest.p} of ${n1} in basin P, ${rest.waiting} waiting`);
}

// ---- Ice ----------------------------------------------------------------------------------
//
// A basin of still water over a tray. The water is stamped as ice and the basin's floor taken
// away under it: held, it must not fall. Then the ice is lifted and it must.
const BASIN = { x0: 302, y0: 150, x1: 340, y1: 180 };
const basinScene = () =>
  read((B) => {
    const b = window.bench;
    const parts = [];
    b.lay(parts, B.x0, B.y0, B.x1, B.y1, 0);
    b.start(parts);
    b.fill(B.x0 - 2, 100, B.x0, B.y1 + 2, 3);
    b.fill(B.x1, 100, B.x1 + 2, B.y1 + 2, 3);
    b.fill(B.x0, B.y1, B.x1, B.y1 + 2, 3);
    b.fill(250, 240, 400, 244, 3);
    b.fill(250, 200, 252, 244, 3);
    b.fill(398, 200, 400, 244, 3);
    return parts.length / 6;
  }, BASIN);
const ICE = { x0: BASIN.x0, y0: 130, x1: BASIN.x1, y1: BASIN.y1 };

{
  const n = await basinScene();
  await read((n) => window.bench.run(n), steps(2));
  await read((I) => {
    const b = window.bench;
    b.fill(I.x0, I.y0, I.x1, I.y1, 1 | 2 | 8);
    b.fill(I.x0, I.y1, I.x1, I.y1 + 2, 0);
    b.rects.set([I.x0, I.y0, I.x1, I.y1], 0);
  }, ICE);
  await read(() => window.bench.run(1));
  const before = await read(() => window.bench.census());
  const frozen = before.map((p, i) => [p, i]).filter(([p]) => p.tag > 0.5 && inside(p, ICE));
  await read((n) => window.bench.run(n), 100);
  const sum = await read(() => window.bench.reading());
  const after = await read(() => window.bench.census());
  const still = frozen.filter(([p, i]) => after[i].x === p.x && after[i].y === p.y && after[i].vx === 0 && after[i].vy === 0).length;
  check('particles in cells of ice do not move for a hundred steps, and are at rest', frozen.length > 0.95 * n && still === frozen.length, `${still} of ${frozen.length} held, ${n} laid`);
  check('a sensor over the ice counts none of them', sum[0] < 0.5, `sensor ${sum[0].toFixed(1)}`);
  await read((I) => window.bench.fill(I.x0, I.y0, I.x1, I.y1, 0), ICE);
  await read((n) => window.bench.run(n), steps(2));
  const thawed = await read(() => window.bench.census());
  const fell = frozen.filter(([p, i]) => Math.hypot(thawed[i].x - p.x, thawed[i].y - p.y) > 20).length;
  const alive = thawed.filter((p) => p.tag > 0.5).length;
  check('once the ice is lifted the water runs again, none lost', fell > 0.95 * frozen.length && alive === n, `${fell} of ${frozen.length} fell, ${alive} of ${n} alive`);
}

// ---- The window ---------------------------------------------------------------------------
{
  await basinScene();
  await read((n) => window.bench.run(n), steps(2));
  const cx = ((BASIN.x0 + BASIN.x1) / 2) * 2;
  const cy = ((BASIN.y0 + BASIN.y1) / 2) * 2;
  const first = await read(
    async ([cx, cy]) => {
      const b = window.bench;
      b.liquid.look(cx, cy);
      const w = await b.windowAfter(b.liquid.window?.stamp ?? 0);
      b.rects.set([w.x0, w.y0, w.x0 + w.w, w.y0 + w.h], 0);
      const s = await b.reading();
      let sum = 0;
      for (const v of w.cells) sum += v;
      return { x0: w.x0, y0: w.y0, w: w.w, h: w.h, n: w.cells.length, stamp: w.stamp, sum, sensor: s[0] };
    },
    [cx, cy],
  );
  const off = Math.abs(first.sum - first.sensor) / first.sensor;
  check(
    'the window is 64 by 64 cells about the point and agrees with a sensor over the same box',
    first.w === 64 && first.h === 64 && first.n === 4096 && first.x0 === cx / 2 - 32 && first.y0 === cy / 2 - 32 && off < 0.03,
    `at ${first.x0},${first.y0}, ${first.sum.toFixed(0)} against ${first.sensor.toFixed(0)}, ${(off * 100).toFixed(1)}% off`,
  );
  const second = await read(async (cx) => {
    const b = window.bench;
    const was = b.liquid.window.stamp;
    b.liquid.look(cx, 330);
    const w = await b.windowAfter(was);
    return { was, stamp: w.stamp, x0: w.x0 };
  }, cx + 40);
  check('a second look lands a second window', second.stamp === second.was + 1 && second.x0 === first.x0 + 20, `stamp ${second.was} then ${second.stamp}, at ${second.x0}`);
  const replaced = await read(async () => {
    const b = window.bench;
    const was = b.liquid.window.stamp;
    b.liquid.look(400, 300);
    b.once();
    b.liquid.look(500, 300);
    b.liquid.look(600, 300);
    const one = await b.windowAfter(was);
    const a = { stamp: one.stamp, x0: one.x0 };
    const two = await b.windowAfter(one.stamp);
    return { was, a, b: { stamp: two.stamp, x0: two.x0 } };
  });
  check('a look made while one is in flight replaces what is asked next', replaced.a.x0 === 168 && replaced.b.x0 === 268 && replaced.b.stamp === replaced.was + 2, JSON.stringify(replaced));
  const stale = await read(async () => {
    const b = window.bench;
    const was = b.liquid.window.stamp;
    b.liquid.look(400, 300);
    b.once();
    b.start([]);
    await b.run(30);
    return { was, now: b.liquid.window?.stamp ?? null };
  });
  check('a window asked for before a reset never lands', stale.now === null, JSON.stringify(stale));
}

// ---- Liquids ------------------------------------------------------------------------------
//
// A particle's last float says its liquid beside its source (`tagOf` in src/level.js): water, yellow or green. Where
// water and yellow are in reach of each other they turn green, with a chance a substep (`T.mix`); where it drains, it
// comes back as its source's own. The census's `tag` is the source alone, so every count above reads as it did, and its
// `liquid` is what is new. A sensor adds the yellow and green it holds after its four floats (`TINT` in src/game.js).
const TINT = await read(() => window.bench.TINT);
const living = (list) => list.filter((p) => p.tag > 0);
const ofSource = (list, source) => list.filter((p) => Math.abs(p.tag) === source + 1);
const liquidsOf = (list) => [0, 1, 2].map((l) => list.filter((p) => p.liquid === l).length);
// What a sensor says of the box in this slot of a whole reading: its count, its yellow and its green.
const sensed = (sum, slot) => ({ n: sum[slot * 4], yellow: sum[TINT + slot * 2], green: sum[TINT + slot * 2 + 1] });

// Three tanks, apart: water, yellow and green, each its own source, each laid full. Three sensors, one over each, and a
// fourth over all of them.
const THREE = [
  { x0: 100, y0: 100, x1: 130, y1: 140 },
  { x0: 150, y0: 100, x1: 180, y1: 140 },
  { x0: 200, y0: 100, x1: 230, y1: 140 },
];
const apartScene = () =>
  read(
    ({ THREE, entries }) => {
      const b = window.bench;
      const parts = [];
      const laid = THREE.map((t, i) => {
        const before = parts.length;
        // Laid in the lower part, so that none is thrown out of the open top.
        b.lay(parts, t.x0, t.y0 + 20, t.x1, t.y1, i, 0, 0, i);
        return (parts.length - before) / 6;
      });
      b.start(parts, entries);
      for (const t of THREE) {
        b.fill(t.x0 - 2, t.y0, t.x0, t.y1 + 2, 3);
        b.fill(t.x1, t.y0, t.x1 + 2, t.y1 + 2, 3);
        b.fill(t.x0, t.y1, t.x1, t.y1 + 2, 3);
      }
      b.rects.set([...THREE.flatMap((t) => [t.x0, t.y0, t.x1, t.y1]), 100, 100, 230, 140], 0);
      return laid;
    },
    // The sources say no liquid: what is tinted is only the particles, which is enough.
    { THREE, entries: THREE.map((t) => inlet(t)) },
  );

{
  const laid = await apartScene();
  let held = true;
  let said = '';
  for (let i = 0; i < 5; i++) {
    await read((n) => window.bench.run(n), 60);
    const list = await read(() => window.bench.census());
    const each = [0, 1, 2].map((s) => ofSource(list, s));
    // Every particle of each source is alive, in its tank, and the liquid it was laid as.
    if (!each.every((mine, s) => mine.length === laid[s] && mine.every((p) => p.tag > 0 && p.liquid === s))) {
      held = false;
      said ||= `at step ${(i + 1) * 60}: ${each.map((m) => liquidsOf(m).join('/')).join(' | ')}`;
    }
  }
  check('water, yellow and green laid apart stay as they were laid for 300 steps, each source its own count', held, said || `${laid.join(', ')} particles of water, yellow and green`);
  const list = await read(() => window.bench.census());
  const sum = await read(() => window.bench.reading());
  const inBox = (t) => list.filter((p) => p.tag > 0 && p.x >= t.x0 * 2 && p.x < t.x1 * 2 && p.y >= t.y0 * 2 && p.y < t.y1 * 2);
  const seen = [0, 1, 2, 3].map((k) => sensed(sum, k));
  const want = [0, 1, 2].map((s) => ({ n: laid[s], yellow: s === 1 ? laid[s] : 0, green: s === 2 ? laid[s] : 0 }));
  want.push({ n: laid[0] + laid[1] + laid[2], yellow: laid[1], green: laid[2] });
  const near = (a, b) => Math.abs(a - b) <= 0.02 * Math.max(1, b);
  const agree = seen.every((r, k) => near(r.n, want[k].n) && near(r.yellow, want[k].yellow) && near(r.green, want[k].green));
  const census = [...THREE.map(inBox), THREE.flatMap(inBox)].map((l) => liquidsOf(l));
  check(
    'a sensor\'s yellow and green agree with the census inside its box, to two parts in a hundred',
    agree && census.every((c, k) => c[1] === want[k].yellow && c[2] === want[k].green),
    seen.map((r) => `${r.n.toFixed(0)}:${r.yellow.toFixed(0)}:${r.green.toFixed(0)}`).join(' ') + ` against ${want.map((r) => `${r.n}:${r.yellow}:${r.green}`).join(' ')}`,
  );
  check('and never more than it counts', seen.every((r) => r.yellow + r.green <= r.n + 0.5));
}

// Water and yellow poured into one basin, side by side, each half the basin: they are all green within a few seconds, every
// particle counted once all the while, none made or lost. `trace` is the share that was green every half second.
const POOL = { x0: 300, y0: 100, x1: 360, y1: 140 };
const poolScene = (tintedSources) =>
  read(
    ({ POOL, entries }) => {
      const b = window.bench;
      const parts = [];
      const mid = (POOL.x0 + POOL.x1) / 2;
      const n = [];
      n.push(b.lay(parts, POOL.x0, POOL.y0 + 12, mid, POOL.y1, 0, 0, 0, 0).length / 6);
      n.push(b.lay(parts, mid, POOL.y0 + 12, POOL.x1, POOL.y1, 1, 0, 0, 1).length / 6 - n[0]);
      b.start(parts, entries);
      b.fill(POOL.x0 - 2, POOL.y0, POOL.x0, POOL.y1 + 2, 3);
      b.fill(POOL.x1, POOL.y0, POOL.x1 + 2, POOL.y1 + 2, 3);
      b.fill(POOL.x0, POOL.y1, POOL.x1, POOL.y1 + 2, 3);
      b.rects.set([POOL.x0, POOL.y0, POOL.x1, POOL.y1], 0);
      return n;
    },
    { POOL, entries: [{ ...inlet(TANK_A), liquid: 0 }, tintedSources ? { ...inlet(TANK_B), liquid: 1 } : inlet(TANK_B)] },
  );
let mixedAt = null;
{
  const [nw, ny] = await poolScene(false);
  const trace = [];
  let kept = true;
  let said = '';
  for (let i = 1; i <= 24 && mixedAt === null; i++) {
    await read((n) => window.bench.run(n), steps(0.5));
    const list = await read(() => window.bench.census());
    const [w, y, g] = liquidsOf(list);
    trace.push(`${(i / 2).toFixed(1)}s ${((g / list.length) * 100).toFixed(0)}%`);
    if (ofSource(living(list), 0).length !== nw || ofSource(living(list), 1).length !== ny || w + y + g !== nw + ny) {
      kept = false;
      said ||= `at ${i / 2}s: ${ofSource(living(list), 0).length} of ${nw} water's and ${ofSource(living(list), 1).length} of ${ny} yellow's living`;
    }
    if (g === nw + ny) mixedAt = i / 2;
  }
  check('water and yellow poured into one basin are all green within a few seconds', mixedAt !== null && mixedAt <= 6, `${mixedAt === null ? 'not within twelve seconds' : `all green at ${mixedAt}s`}; ${trace.join(', ')}`);
  check('and mixing makes and loses nothing: the count by source never changed', kept && nw > 100 && ny > 100, said || `${nw} of water's and ${ny} of yellow's`);
  const sum = await read(() => window.bench.reading());
  const r = sensed(sum, 0);
  check('a sensor over the basin reads it all green: its yellow none and its green all it counts', r.yellow < 0.5 && Math.abs(r.green - (nw + ny)) <= 0.02 * (nw + ny) && Math.abs(r.n - (nw + ny)) <= 0.02 * (nw + ny), `${r.n.toFixed(0)} counted, ${r.yellow.toFixed(1)} yellow, ${r.green.toFixed(0)} green, of ${nw + ny}`);
  // It stays green, of course: green is not mixed back.
  await read((n) => window.bench.run(n), steps(2));
  const later = liquidsOf(await read(() => window.bench.census()));
  check('and green stays green', later[2] === nw + ny, later.join('/'));
}

// Green that drains is laid back as its source's own colour: the basin mixed, its floor made a drain, and its water and its
// yellow come back to the two tanks (A and B, as above), water to A and yellow to B, with none green in either.
{
  const [nw, ny] = await poolScene(true);
  await read(() => {
    const b = window.bench;
    for (const t of [{ x0: 100, y0: 20, x1: 160, y1: 200 }, { x0: 200, y0: 20, x1: 240, y1: 200 }]) {
      b.fill(t.x0 - 2, t.y0, t.x0, t.y1 + 2, 3);
      b.fill(t.x1, t.y0, t.x1 + 2, t.y1 + 2, 3);
      b.fill(t.x0, t.y1, t.x1, t.y1 + 2, 3);
    }
  });
  await read((n) => window.bench.run(n), steps(12));
  const mixed = liquidsOf(await read(() => window.bench.census()));
  await read((B) => {
    const b = window.bench;
    b.fill(B.x0, B.y1, B.x1, B.y1 + 2, 4);
    b.fill(B.x0 - 2, B.y1 + 2, B.x1 + 2, B.y1 + 4, 3);
  }, POOL);
  // While it waits, each particle waits as its source's own, never green.
  let wrongWaiting = 0;
  let waitedAtMost = 0;
  for (let i = 0; i < 16; i++) {
    await read((n) => window.bench.run(n), steps(0.5));
    const list = await read(() => window.bench.census());
    const waiting = list.filter((p) => p.tag < 0);
    waitedAtMost = Math.max(waitedAtMost, waiting.length);
    wrongWaiting += waiting.filter((p) => p.liquid !== Math.abs(p.tag) - 1).length;
  }
  const list = await read(() => window.bench.census());
  const wets = ofSource(living(list), 0);
  const yellows = ofSource(living(list), 1);
  const home = [wets.filter((p) => inside(p, TANK_A)), yellows.filter((p) => inside(p, TANK_B))];
  // A few that were left lying in the pool's corners are not what is asked about, and are told.
  const strays = wets.length + yellows.length - home[0].length - home[1].length;
  check(
    'green that drains comes back as its tank\'s colour: the water\'s water, the yellow yellow, in their tanks, and none that waited was anything else',
    mixed[2] === nw + ny && waitedAtMost > 0 && wrongWaiting === 0 && home[0].length + home[1].length >= 0.995 * (nw + ny) && home[0].every((p) => p.liquid === 0) && home[1].every((p) => p.liquid === 1) && list.filter((p) => p.tag < 0).length === 0,
    `${mixed[2]} of ${nw + ny} green at the drain; at most ${waitedAtMost} waiting, ${wrongWaiting} of them not their source's; back in tank A ${liquidsOf(home[0]).join('/')}, in tank B ${liquidsOf(home[1]).join('/')} (water/yellow/green); ${strays} left in the pool`,
  );
}

// Whether the liquid is tinted follows what it is given: no tinted source and no tinted particle, it says not, and the shaders do no
// colour work; either one, it says so, and it mixes as above. It follows a reset, and a source's inlet changed while it runs.
{
  const state = (parts, entries) =>
    read(
      ({ parts, entries }) => {
        const b = window.bench;
        b.start(parts, entries);
        return b.liquid.tinted;
      },
      { parts, entries },
    );
  const pot = (liquid, source) => read(({ POOL, liquid, source }) => window.bench.lay([], POOL.x0, POOL.y0 + 12, POOL.x1, POOL.y1, source, 0, 0, liquid), { POOL, liquid, source });
  const water = await pot(0, 0);
  const yellow = await pot(1, 1);
  const plain = [{ ...inlet(TANK_A), liquid: 0 }, { ...inlet(TANK_B) }];
  const lemon = [{ ...inlet(TANK_A), liquid: 0 }, { ...inlet(TANK_B), liquid: 1 }];
  const none = await state(water, plain);
  const bySource = await state(water, lemon);
  const byParticle = await state(yellow, plain);
  const again = await state(water, plain);
  check('a liquid with no tinted source and no tinted particle says it is not tinted, and with either it says it is', !none && bySource && byParticle && !again, `water alone ${none}, a yellow source ${bySource}, yellow particles ${byParticle}, water alone again ${again}`);
  // Reset with water alone, then a source is given a yellow inlet while it runs: the colour work is on, and a reset to water alone puts it off.
  await state(water, plain);
  const before = await read(() => window.bench.liquid.tinted);
  await read((e) => window.bench.liquid.source(1, e), { ...inlet(TANK_B), liquid: 1 });
  const after = await read(() => window.bench.liquid.tinted);
  const reset = await state(water, plain);
  check('a source given a yellow inlet while it runs turns the colour work on, and a reset to water alone turns it off', !before && after && !reset, `before ${before}, after ${after}, after a reset ${reset}`);
}

// With no yellow in the level, every reading's fourth and fifth numbers are nought.
{
  await returnScene(SOURCES);
  await read((n) => window.bench.run(n), steps(4));
  const sum = await read(() => window.bench.reading());
  const tints = sum.slice(TINT);
  check('with no yellow source, every sensor\'s yellow and green are nought, whatever it counts', tints.length === 64 && tints.every((v) => v === 0) && sum[0] > 0, `${tints.filter((v) => v !== 0).length} not nought of ${tints.length}; tank A reads ${sum[0].toFixed(0)}`);
}

check('no errors on the console', game.errors.length === 0, [...new Set(game.errors)].slice(0, 5).join(' | '));
await game.close();
process.exit(failed ? 1 : 0);
