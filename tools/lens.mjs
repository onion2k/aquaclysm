// Holds the post pass, on the GPU or the CPU adapter:
//
//   - its map of what lets light through (glass and grates) is made from the tiles of the level
//     that is played, and made again when another is chosen on the title, copied back off the GPU
//     and compared cell for cell with what those tiles say. A made-up level (tools/kinds/glass.js),
//     with glass and grates where level one has rock, is put in the registry beside level one for
//     the length of the check.
//   - a moment held still is the same picture twice: two fresh games played by the same script,
//     frame by frame on a held clock, give the same pixels.
//   - going under with motion still keeps the tint and has no wobble or colour split: held deep in
//     a full tank, at two moments a second apart, the picture is the one a game at full motion
//     gives with the lens's wobble and colour split made nought, to the pixel.
//   - the frame's GPU time: where the adapter can time itself the device asks it to and the tuning
//     panel's readout says the post pass's and the liquid's milliseconds; an adapter made to say it
//     cannot gets a readout that says so, and the same picture.
//   - every number of the lens is live where it is for: the cave's in a cave (level five, which has
//     no sky), the day's (`lens.day.*`) in the sun (level five served with a sky over the whole of
//     it). Changed in the tuning panel a number changes the picture at the next frame, and put back
//     the picture is what it was; the game is paused for it, so nothing else moves; each number is
//     halved (a nought made a half) and reset with the panel's button. In the cave no day number
//     changes anything. A number that changes nothing paused is played again from a fresh game in
//     scenes that have what it is for (under water, ice, the flame in ice, a hard landing, the down
//     burn on rock and on a grate), halved and then doubled; with --gpu every number must show in one.
//   - the jet's flame puts light of its own in the air (`lights.flame.air`, the lights' number): halved in the panel it
//     changes the picture of the flame lit on rock at tier 2, and at tier 0, which has no shafts, it changes nothing.
//
//   node tools/lens.mjs                         on Chromium's CPU adapter
//   node tools/lens.mjs --gpu                   on the machine's GPU
//   SLUICE_GL=1 node tools/lens.mjs --gpu       the same, with the liquid and the post pass on WebGL2 (src/postgl.js, plans/webgl.md part 6): every
//                                               check above but the ones that are WebGPU's alone, which it says and does not run: `--against`
//                                               (a revision's WebGPU picture), and the adapter that cannot time itself. The readout of the GPU's
//                                               time is held to what WebGL2 says of it, which is that it has none.
//   node tools/lens.mjs --gpu --against <rev>   and, besides, the post pass now against the post
//                                               pass at a revision: three held moments at each tier,
//                                               the same to the pixel. Every file under src/ that
//                                               differs from <rev> is served as it was there.
//                                               --tier N and --scene start|pour|under narrow it
//                                               to those, and leave out the rest of the tool.
//   node tools/lens.mjs --gpu --same            the post pass on WebGL2 held to the one on WebGPU (plans/webgl.md part 7): the
//                                               same three held moments at each tier, and level five's start and pour (the
//                                               cave), on a page of each, and the share of pixels
//                                               off by more than four steps, and those off at all, under bars (`SHARE`, `ANY`). This alone; --tier and --scene
//                                               narrow it, and --bend <path>=<value> sets one number of P on WebGL2's side alone
//                                               (it must then fail). Not with SLUICE_GL, since it opens both itself. About 20 s.
//
// A held clock: the page's requestAnimationFrame and performance.now are the tool's, so the test
// API, which the page publishes at the end of its first frame, comes only once the tool has run
// that frame (`go` runs it). A frame is run when the tool asks, a sixtieth of a second after the last, and the next waits until the GPU
// has done the last one's work and the liquid's readings have landed, so a run does not depend on
// how quickly this machine draws. The pictures are written to tmp/lens/.
import './steady.mjs';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { openLab } from './kinds/lab.js';
import { open, glFlag } from './browser.mjs';
import { readPng } from './kinds/png.js';
import { seeThrough } from '../src/postlook.js';
import { buildLevel } from '../src/level.js';
import { GRATE, levelSize } from '../src/levels/grid.js';
import glass from './kinds/glass.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const gpu = process.argv.includes('--gpu');
const mode = gpu ? 'gpu' : 'soft';
// With the liquid on WebGL2 (SLUICE_GL in the environment, as every tool reads it) there is no device to ask and no GPU clock to read.
const onGL = glFlag(mode) !== '';
const against = arg('--against');
const OUT = new URL('../tmp/lens/', import.meta.url);
mkdirSync(OUT, { recursive: true });

// Narrowed to a scene, the tool does the comparison alone.
const same = process.argv.includes('--same');
const narrow = arg('--scene') !== null || arg('--tier') !== null || same;
if (!narrow) {
  console.log('-- the map of what lets light through');
  const one = buildLevel('one');
  const want = { glass: seeThrough(glass.build().tiles, levelSize(glass.build())), one: seeThrough(one.tiles, one.size) };
  const differ = (a, b) => a.reduce((n, v, i) => n + (v !== b[i] ? 1 : 0), 0);
  check('the made-up level lets light through where level one does not', differ(want.glass, want.one) > 1000, `${differ(want.glass, want.one)} cells differ`);

  const tool = await openLab({ levels: [{ from: 'tools/kinds/glass.js' }], level: 'glass', mode, play: false });
  const seeing = async () => Array.from(await tool.read(async () => Array.from(await sluicePost.seeing())));
  const first = await seeing();
  check('started on the made-up level, the post pass lets light through where its tiles say', differ(first, want.glass) === 0, `${differ(first, want.glass)} cells unlike its tiles, ${differ(first, want.one)} unlike level one's`);
  // On the title, the first level is chosen as a player chooses one: a press back for every level
  // the registry has before the made-up one, however many those are.
  for (let i = await tool.read(() => sluice.levels.length); i > 0 && (await tool.read(() => sluice.level.id)) !== 'one'; i--) {
    const was = await tool.read(() => sluice.level.id);
    await tool.page.keyboard.press('ArrowLeft');
    await tool.page.waitForFunction((was) => sluice.level.id !== was, was, { timeout: 20000 }).catch(() => {});
  }
  const after = await seeing();
  check('another level chosen, the map is made again from that one', (await tool.read(() => sluice.level.id)) === 'one' && differ(after, want.one) === 0, `on ${await tool.read(() => sluice.level.id)}: ${differ(after, want.one)} cells unlike level one's tiles`);
  for (let i = await tool.read(() => sluice.levels.length); i > 0 && (await tool.read(() => sluice.level.id)) !== 'glass'; i--) {
    const was = await tool.read(() => sluice.level.id);
    await tool.page.keyboard.press('ArrowRight');
    await tool.page.waitForFunction((was) => sluice.level.id !== was, was, { timeout: 20000 }).catch(() => {});
  }
  await tool.page.waitForFunction(() => sluice.level.id === 'glass', null, { timeout: 20000 }).catch(() => {});
  const back = await seeing();
  check('and chosen back, from the made-up one again', (await tool.read(() => sluice.level.id)) === 'glass' && differ(back, want.glass) === 0, `${differ(back, want.glass)} cells unlike its tiles`);
  check('no errors on the console', tool.errors.length === 0, [...new Set(tool.errors)].slice(0, 3).join(' | '));
  await tool.close();
}

// --- Held pages. ---

// Put into the page before anything of it runs: the page's frames and its clock are the tool's.
function HOLD() {
  let now = 1000;
  let queue = [];
  window.requestAnimationFrame = (cb) => queue.push(cb);
  window.cancelAnimationFrame = () => {};
  performance.now = () => now;
  // The GPU's work done and whatever it was to hand back handed back, and then again, for a reading
  // that was asked for by the work just done.
  const settle = async () => {
    for (let i = 0; i < 3; i++) {
      // A liquid served as it was before it said `settle` (`--against` a commit older than the seam) is asked through its device.
      await (window.__liquid?.settle ? window.__liquid.settle() : window.__liquid?.device?.queue.onSubmittedWorkDone());
      await new Promise((r) => setTimeout(r, 0));
    }
  };
  window.__held = {
    // How many callbacks wait for the next frame: one once the page's module has run to its end.
    waiting: () => queue.length,
    // `n` frames, with the player put back at `pin` before each, if it is given.
    async frames(n, pin) {
      for (let i = 0; i < n; i++) {
        if (pin) sluice.teleport(pin.x, pin.y);
        now += 1000 / 60;
        const run = queue;
        queue = [];
        for (const cb of run) cb(now);
        await settle();
      }
    },
  };
}

const real = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
// The liquid lent to the page as `window.__liquid`, as tools/kinds/lab.js lends it, so that a held
// frame can wait on its device.
const lend = (source, maker = 'createLiquid') => source.replace(`export async function ${maker}(`, `async function ${maker}0(`) + `\nexport async function ${maker}(...a) { const l = await ${maker}0(...a); window.__liquid = l; return l; }\n`;

// A page whose clock is held, on a level (level one if not said) at a tier, with `files` (paths
// under the project to their text) served in place of the files on disk, and `init`, if given, run
// in the page before anything of it. `go()` starts a fresh game, `go(id)` one of another level.
async function held({ tier = 2, files = {}, query = '', init = null, level = 'one', gl = undefined } = {}) {
  const tool = await open({ mode, title: true, gl });
  const { page } = tool;
  const glPage = tool.gl !== '';
  for (const [path, body] of Object.entries(files)) {
    if (path === 'src/liquid.js' || (glPage && path === 'src/liquidgl.js')) continue;
    await page.route(`**/${path}`, (route) => route.fulfill({ contentType: 'text/javascript', body }));
  }
  await page.route('**/src/liquid.js', (route) => route.fulfill({ contentType: 'text/javascript', body: lend(files['src/liquid.js'] ?? real('src/liquid.js')) }));
  // On WebGL2 the liquid the page makes is the other one's, and is lent from its file.
  if (glPage) await page.route('**/src/liquidgl.js', (route) => route.fulfill({ contentType: 'text/javascript', body: lend(files['src/liquidgl.js'] ?? real('src/liquidgl.js'), 'createLiquidGL') }));
  await page.addInitScript(HOLD);
  if (init) await page.addInitScript(init);
  const base = new URL(page.url());
  // What the address says beside the rest, which a scene may change for the games it starts (`ask`): the made-up liquid a level is served with.
  let asked = query;
  tool.ask = (q) => void (asked = [query, q].filter(Boolean).join('&'));
  tool.go = async (to = level) => {
    const at = new URL(base.href);
    at.search = `?${[gpu ? '' : 'soft', 'play', `level=${to}`, `quality=${tier}`, tool.gl, asked].filter(Boolean).join('&')}`;
    tool.errors.length = 0;
    await page.goto(at.href);
    // The test API is published at the end of the first frame, and the frames are the tool's: so
    // the page is waited on until its module has run and asked for a frame, one frame is run, and
    // then the test API is there. One frame is run whether or not the page published it sooner (a
    // revision from before), so that a held page at any revision has run as many.
    await page.waitForFunction(() => window.__held?.waiting() > 0 && window.__liquid, null, { timeout: 60000, polling: 100 });
    await tool.frames(1);
    await page.waitForFunction(() => window.sluice?.game, null, { timeout: 10000, polling: 100 });
  };
  tool.frames = (n, pin = null) => tool.read(([n, pin]) => window.__held.frames(n, pin), [n, pin]);
  // The picture as the screen shows it, with the panel, if there is one, out of the way: all of
  // it, since a changed number's reset button is made visible inside a hidden panel, and would
  // otherwise be the change a halved number is seen to make.
  tool.picture = async (name) => {
    await tool.read(() => {
      const s = document.createElement('style');
      s.id = 'lens-hide-panel';
      s.textContent = '#sluice-panel, #sluice-panel * { visibility: hidden !important; }';
      document.head.append(s);
    });
    const png = await page.screenshot();
    await tool.read(() => document.querySelector('#lens-hide-panel')?.remove());
    if (name) writeFileSync(new URL(`${name}.png`, OUT), png);
    return readPng(png);
  };
  await tool.go();
  return tool;
}

// How many pixels differ between two pictures, and the largest step in any channel.
const compare = (a, b) => {
  if (a.width !== b.width || a.height !== b.height) return { pixels: Infinity, most: Infinity };
  let pixels = 0;
  let most = 0;
  for (let i = 0; i < a.rgba.length; i += 4) {
    let d = 0;
    for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs(a.rgba[i + c] - b.rgba[i + c]));
    if (d) pixels++;
    most = Math.max(most, d);
  }
  return { pixels, most };
};

// A level's places, from the game itself: where it starts, its first valve, and deep in its first tank.
const placesOf = (id) => {
  const level = buildLevel(id);
  const valve = level.parts.find((p) => p.kind === 'valve');
  const tank = level.parts.find((p) => p.kind === 'tank');
  return { start: level.start, valve: { x: valve.x + 3, y: valve.y + 1 }, tank: { x: (tank.x + tank.w / 2) * 8, y: (tank.y + tank.h - 3) * 8 } };
};
const L = placesOf('one');

// Three moments of level one, each from a fresh game: standing at the start; the first tank opened
// and pouring, with mist, glints and the memory of wetness; and held deep in the full tank, under.
// The pour is played on another level's places when it is handed them.
const SCENES = {
  start: async (t) => t.frames(90),
  pour: async (t, at = L) => {
    await t.frames(30);
    await t.frames(1, at.valve);
    await t.frames(40);
    await t.frames(1, at.start);
    await t.frames(150);
  },
  under: async (t) => {
    await t.frames(30);
    await t.frames(90, L.tank);
  },
};

if (!narrow) {
  console.log('\n-- a moment held still');
  const a = await held({ tier: 2 });
  await SCENES.pour(a);
  const first = await a.picture('twice-a');
  await a.go();
  await SCENES.pour(a);
  const second = await a.picture('twice-b');
  const d = compare(first, second);
  check('the same moment, held, from two fresh games is the same picture', d.pixels === 0, `${d.pixels} pixels differ, by ${d.most} at most`);
  check('no errors on the console', a.errors.length === 0, [...new Set(a.errors)].slice(0, 3).join(' | '));
  await a.close();
}

if (against && onGL) {
  // A revision's picture is WebGPU's: the post pass on WebGL2 is held to it by the check of the two pictures (plans/webgl.md, part 7), not here.
  console.log(`\n-- the post pass against ${against}: not run on WebGL2, where there is no earlier picture to hold it to (run it without SLUICE_GL)`);
} else if (against) {
  console.log(`\n-- the post pass against ${against}`);
  const git = (...args) => execFileSync('git', args, { cwd: new URL('..', import.meta.url), encoding: 'utf8' });
  const changed = git('diff', '--name-only', against, '--', 'src').split('\n').filter((f) => f.endsWith('.js'));
  const files = {};
  for (const f of changed) {
    try {
      files[f] = git('show', `${against}:${f}`);
    } catch {
      // A file that is new since then is never asked for by the files as they were.
    }
  }
  console.log(`     served as at ${against}: ${Object.keys(files).join(', ') || 'nothing (no file under src/ differs)'}`);
  for (const tier of (arg('--tier') === null ? [0, 1, 2] : [Number(arg('--tier'))])) {
    const now = await held({ tier });
    const was = await held({ tier, files });
    for (const [name, play] of Object.entries(SCENES).filter(([n]) => arg('--scene') === null || n === arg('--scene'))) {
      if (name !== Object.keys(SCENES).find((n) => arg('--scene') === null || n === arg('--scene'))) await Promise.all([now.go(), was.go()]);
      await play(now);
      await play(was);
      const d = compare(await now.picture(`tier${tier}-${name}-now`), await was.picture(`tier${tier}-${name}-was`));
      const wet = await now.read(() => sluice.passed.wet);
      check(`tier ${tier}, ${name}: the same to the pixel as at ${against}`, d.pixels === 0, `${d.pixels} pixels differ, by ${d.most} at most; under water ${wet.toFixed(2)}`);
    }
    const errors = [...now.errors, ...was.errors];
    check(`tier ${tier}: no errors on the console`, errors.length === 0, [...new Set(errors)].slice(0, 3).join(' | '));
    await now.close();
    await was.close();
  }
}

// The post pass on WebGL2 held to the one on WebGPU (plans/webgl.md, part 7): the three held moments at each tier, drawn on each, and the
// share of pixels that differ by more than OVER steps of 255 in a channel held under SHARE. They do not agree to the pixel (the same shader
// with a number as a uniform and as a constant already differs by a step in one pixel in a few hundred thousand), so the bar is a share, set
// from what was measured: eleven runs of level one's three moments on an M4 Pro (2026-12-04) gave the same figures every time, at most 2
// pixels of the 518,400 off by more than four (tier 2, under water, by 30) and 17 off at all, and level five's two none at all in two runs, so the bar is 0.01%, 51 pixels, about 25 times the most; and since a number
// bent a tenth moved 70% of the picture by five steps at the most, which that bar passed in six moments of nine, the pixels off at all are
// held under ANY, 0.1%, 518 pixels, about 30 times the most. `--bend <path>=<value>` sets one number of `P` (src/postlook.js) on WebGL2's side alone,
// a path as the panel's (`grain`, `day.iceLit.0`): what the check must fail on.
const OVER = 4;
const SHARE = 0.0001;
const ANY = 0.001;
const sharing = (a, b) => {
  if (a.width !== b.width || a.height !== b.height) return { pixels: Infinity, over: Infinity, most: Infinity, share: 1, any: 1 };
  let pixels = 0;
  let over = 0;
  let most = 0;
  for (let i = 0; i < a.rgba.length; i += 4) {
    let d = 0;
    for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs(a.rgba[i + c] - b.rgba[i + c]));
    if (d) pixels++;
    if (d > OVER) over++;
    most = Math.max(most, d);
  }
  return { pixels, over, most, share: over / (a.rgba.length / 4), any: pixels / (a.rgba.length / 4) };
};
if (same && (onGL || !gpu)) {
  check('--same is run with --gpu and without SLUICE_GL: it opens a page on each liquid itself', false);
} else if (same) {
  console.log(`\n-- the post pass on WebGL2 held to the one on WebGPU: a pixel off by more than ${OVER} steps in under ${(SHARE * 100).toFixed(2)}% of the picture, and off at all in under ${(ANY * 100).toFixed(1)}%`);
  const bend = arg('--bend');
  const [bendPath, bendValue] = bend ? bend.split('=') : [];
  if (bend) console.log(`     bent on WebGL2's side alone: P.${bendPath} = ${bendValue}`);
  const bent = (t) =>
    bend &&
    t.read(
      async ([path, value]) => {
        const keys = path.split('.');
        let at = (await import('/src/postlook.js')).P;
        for (const k of keys.slice(0, -1)) at = at[k];
        if (!(keys.at(-1) in at)) throw new Error(`P has no ${path}`);
        at[keys.at(-1)] = value;
      },
      [bendPath, Number(bendValue)],
    );
  for (const tier of (arg('--tier') === null ? [0, 1, 2] : [Number(arg('--tier'))])) {
    const onGPU = await held({ tier, gl: false });
    const onGL2 = await held({ tier, gl: true });
    // Level one's three moments are in the sun; level five's start and pour are the cave's, whose numbers are most of the lens's.
    const cave = placesOf('five');
    const moments = [
      ...Object.entries(SCENES).map(([name, play]) => ({ name, level: 'one', play })),
      { name: 'cave start', level: 'five', play: SCENES.start },
      { name: 'cave pour', level: 'five', play: (t) => SCENES.pour(t, cave) },
    ].filter(({ name }) => arg('--scene') === null || name === arg('--scene'));
    for (const [i, { name, level, play }] of moments.entries()) {
      if (i || level !== 'one') await Promise.all([onGPU.go(level), onGL2.go(level)]);
      await bent(onGL2);
      await play(onGPU);
      await play(onGL2);
      const d = sharing(await onGPU.picture(`same-tier${tier}-${name.replace(' ', '-')}-gpu`), await onGL2.picture(`same-tier${tier}-${name.replace(' ', '-')}-gl`));
      check(
        `tier ${tier}, ${name}: WebGL2's picture is WebGPU's`,
        d.share < SHARE && d.any < ANY,
        `${(d.share * 100).toFixed(3)}% of pixels off by more than ${OVER} (${d.over}); ${(d.any * 100).toFixed(3)}% off at all (${d.pixels}), by ${d.most} at most`,
      );
    }
    const errors = [...onGPU.errors, ...onGL2.errors];
    check(`tier ${tier}: no errors on the console`, errors.length === 0, [...new Set(errors)].slice(0, 3).join(' | '));
    await onGPU.close();
    await onGL2.close();
  }
}

if (!narrow) {
  console.log('\n-- going under, with motion still');
  // Held deep in the full tank, at two moments a second apart, with the motion the settings say.
  // The scene under water has a life of its own (the lamps flicker, the water shimmers, the shafts'
  // dust drifts) on the same clock as the wobble, so a second apart it is not the same picture
  // whatever the motion. What the motion owns is the wobble and the colour split: so a game at full
  // motion with those two of the lens's numbers made nought in the page is what still must be, to
  // the pixel, at both moments, tint and all; and full motion as it is must not be.
  const under = async (motion, zeroed = false) => {
    const t = await held({ tier: 2 });
    await t.read((m) => localStorage.setItem('sluice.settings.v1', JSON.stringify({ v: 1, motion: m, picture: 'auto', sound: 'on' })), motion);
    await t.go();
    if (zeroed) await t.read(async () => Object.assign((await import('/src/postlook.js')).P, { wobble: 0, fringeWet: 0 }));
    await t.frames(30);
    await t.frames(60, L.tank);
    const name = `under-${motion}${zeroed ? '-zeroed' : ''}`;
    const a = await t.picture(`${name}-a`);
    const passed = await t.read(() => sluice.passed);
    await t.frames(60, L.tank);
    const b = await t.picture(`${name}-b`);
    const errors = [...t.errors];
    await t.close();
    return { a, b, passed, errors };
  };
  const still = await under('still');
  const full = await under('full');
  const none = await under('full', true);
  const mean = (p) => {
    const m = [0, 0, 0];
    for (let i = 0; i < p.rgba.length; i += 4) for (let c = 0; c < 3; c++) m[c] += p.rgba[i + c];
    return m.map((v) => v / (p.rgba.length / 4));
  };
  const [sa, sb, fa] = [compare(still.a, none.a), compare(still.b, none.b), compare(full.a, none.a)];
  check('with still, under water, the post pass is handed the tint whole and no motion', still.passed.wet === 1 && still.passed.motion === 0 && full.passed.motion === 1, `still ${JSON.stringify(still.passed)}, full ${JSON.stringify(full.passed)}`);
  check('with still, under water, the picture at two moments a second apart is the picture with no wobble and no colour split, to the pixel', sa.pixels === 0 && sb.pixels === 0, `${sa.pixels} and ${sb.pixels} pixels differ`);
  check('and at full motion it wobbles and splits', fa.pixels > 10000, `${fa.pixels} pixels differ from it`);
  const [ms, mf] = [mean(still.a), mean(full.a)];
  check('the tint is there with still: the picture is as blue against red as at full motion', Math.abs(ms[2] / ms[0] - mf[2] / mf[0]) < 0.01 * (mf[2] / mf[0]), `blue over red ${(ms[2] / ms[0]).toFixed(3)} still, ${(mf[2] / mf[0]).toFixed(3)} full`);
  const errors = [...still.errors, ...full.errors, ...none.errors];
  check('no errors going under', errors.length === 0, [...new Set(errors)].slice(0, 3).join(' | '));
}

if (!narrow && onGL) {
  // WebGL2 has no clock of the GPU's in every browser (the plan leaves it out): the readout says so, and the picture is the picture.
  console.log('\n-- the GPU clock, which WebGL2 has none of');
  const plain = await held({ tier: 2, query: 'panel' });
  await SCENES.pour(plain);
  const figs = await plain.read(() => document.querySelector('#sluice-panel .sp-figs')?.textContent ?? '');
  check('the readout says there is no GPU clock on WebGL2', figs.includes('gpu: no GPU clock on WebGL2'), figs.replace(/\n/g, ' | '));
  check('no errors on the console', plain.errors.length === 0, [...new Set(plain.errors)].slice(0, 3).join(' | '));
  await plain.close();
} else if (!narrow) {
  console.log('\n-- an adapter that cannot time itself');
  // The adapter is made to say it has no timestamps, as the CPU adapter may: the device does not ask
  // for them, the readout says so, and the picture is what it is where the GPU times itself.
  const hide = () => {
    const has = GPUSupportedFeatures.prototype.has;
    GPUSupportedFeatures.prototype.has = function (name) {
      return name === 'timestamp-query' ? false : has.call(this, name);
    };
  };
  const [plain, blind] = await Promise.all([held({ tier: 2, query: 'panel' }), held({ tier: 2, query: 'panel', init: hide })]);
  await SCENES.pour(plain);
  await SCENES.pour(blind);
  const figs = await blind.read(() => document.querySelector('#sluice-panel .sp-figs')?.textContent ?? '');
  const asked = await blind.read(() => [...window.__liquid.device.features].includes('timestamp-query'));
  check('the device does not ask for what is not offered, and the readout says it is not', !asked && figs.includes('gpu: not offered by this adapter'), figs.replace(/\n/g, ' | '));
  const d = compare(await plain.picture('timed'), await blind.picture('untimed'));
  check('timed or not, the picture is the same', d.pixels === 0, `${d.pixels} pixels differ`);
  check('no errors, timed or not', plain.errors.length === 0 && blind.errors.length === 0, [...new Set([...plain.errors, ...blind.errors])].slice(0, 3).join(' | '));
  await plain.close();
  await blind.close();
}

if (!narrow) {
  console.log('\n-- every number of the lens is live');
  // Each number is held live where it is for: the cave's in a cave, the day's (`lens.day.*`) in the
  // sun. Both on level five (Pumphouse), which has no sky and so is cave from end to end: as it is, and
  // served with one box of sky over the whole of it, the same rooms in daylight. The ice scenes are
  // on level two (Coldstore), whose store's ice is laid in the level: served as it is, with a box of
  // sky over the whole of it, and with the sky's edge across that ice. A number is first tried on the paused scene of its
  // first tank poured, changed in the panel and looked at the next frame. One that changes nothing
  // there may be one that acts over time (the mist, the drying), or where the scene has none of what
  // it is for (under water, ice): it is tried again from a fresh game, changed before the scene is
  // played, in scenes in turn: the pour, held deep in the tank, and the ice. A held
  // moment from two fresh games is the same picture (above, and checked again for each scene here),
  // so a picture that differs is the number's doing. In the cave every day number is besides held to
  // change nothing, since there is no day there to blend it by.
  const DAY = /^lens\.day\./;
  // The memory of wetness and the mist are kept from frame to frame, and with the clock held each is
  // the most of what it was and what it is shown now: what a change made wetter or thinner is kept
  // when the number is put back. These are changed last, and not looked for back.
  const KEPT = ['lens.wetFrom', 'lens.wetFull', 'lens.wetSoak', 'lens.mistCap'];
  // These are seen in the cave's paused scene whatever else is: a shader each, and each kind of number.
  const MUST = ['lens.ambient.2', 'lens.reach', 'lens.shadowDepth', 'lens.march', 'lens.shaftTaper', 'lens.wetFull', 'lens.mist', 'lens.shimmer', 'lens.bodyTop', 'lens.threshold', 'lens.bloomSpread', 'lens.vignette', 'lens.hold'];
  const P5 = placesOf('five');
  // Level two's store ice, laid in the level: where the player stands on its top, and the start.
  const P2 = (() => {
    const level = buildLevel('two');
    const ice = level.parts.find((p) => p.id === 'store');
    return { start: level.start, ice: { x: (ice.x + ice.w / 2) * 8, y: ice.y * 8 - 14 } };
  })();
  // The grate over the drain four tiles right of level five's start, at the start's height.
  P5.grate = { x: 27 * 8, y: P5.start.y };
  check("level five has a grate floor where the burn on a grate is played", (() => {
    const l = buildLevel('five');
    return [26, 27, 28].every((x) => l.tiles[56 * 180 + x] === GRATE);
  })());
  // Level five under the sky: its own module, with one box over the whole of the level.
  const SKY_TWO = /sky: \[\s*\{ x: 3, y: 9, w: 28, h: 13 \},\s*\{ x: 132, y: 4, w: 35, h: 14 \},\s*\],/;
  // Level five served so that its first tank pours the liquid the address names (`liquid=yellow`), where the address names one, and as it is
  // where it does not: the lens's numbers for yellow and green are seen where the water is yellow or green.
  const poured = (text) => text.replace("id: 'tank1', from: 'valve1',", "id: 'tank1', from: 'valve1', ...Object.fromEntries([...new URLSearchParams(location.search)].filter(([k]) => k === 'liquid')),");
  check('level five can be served with its first tank pouring a liquid the address names', poured(real('src/levels/five.js')) !== real('src/levels/five.js'));
  const sunny = {
    'src/levels/five.js': poured(real('src/levels/five.js').replace("assumes: ['twin', 'magnet'],", "assumes: ['twin', 'magnet'], sky: [{ x: 0, y: 0, w: 180, h: 64 }],")),
    'src/levels/two.js': real('src/levels/two.js').replace(SKY_TWO, 'sky: [{ x: 0, y: 0, w: 180, h: 64 }],'),
  };
  check('levels five and two can be served under the sky', sunny['src/levels/five.js'] !== real('src/levels/five.js') && sunny['src/levels/two.js'] !== real('src/levels/two.js'));
  // And with the sky's edge over the first tank, and across the store's ice, so that the ice is at
  // dusk: a number that bites only where day and cave are blended (a floor no higher than the day's
  // ambient) shows there. Only what neither the cave nor the sun showed is tried at dusk.
  const dusky = {
    'src/levels/five.js': sunny['src/levels/five.js'].replace('sky: [{ x: 0, y: 0, w: 180, h: 64 }]', 'sky: [{ x: 0, y: 0, w: 17, h: 64 }]'),
    'src/levels/two.js': sunny['src/levels/two.js'].replace('sky: [{ x: 0, y: 0, w: 180, h: 64 }]', 'sky: [{ x: 0, y: 0, w: 60, h: 64 }]'),
  };
  // A number not the day's that the cave did not show is one the cave and the day share (where a
  // glint begins to show, say): it is carried on and tried in the sun, and then at dusk.
  const WORLDS = [
    { name: 'the cave', files: { 'src/levels/five.js': poured(real('src/levels/five.js')) }, mine: (id) => !DAY.test(id), sky: (d) => d.boxes.length === 0 && d.share === 0, says: 'no sky and none of the view in daylight' },
    { name: 'the sun', files: sunny, mine: (id) => DAY.test(id), sky: (d) => d.boxes.length === 1 && d.share === 1, says: 'the sky, and all of the view in daylight' },
    { name: 'the dusk', files: dusky, carriedOnly: true, mine: () => false, sky: (d) => d.boxes.length === 1 && d.share > 0 && d.share < 1, says: 'the sky over some of the view' },
  ];
  let carry = [];
  const shownIn = {};
  // The scenes a number is played again in, each from a fresh game, and what each must show for
  // it to be the scene it is said to be.
  // A function handed to the page, so whole in itself.
  const iceCells = () => sluice.game.mask.reduce((n, m) => n + (m & 8 ? 1 : 0), 0);
  const PLAYED = {
    pour: { play: (t) => SCENES.pour(t, P5), shows: 'the first valve opened', is: () => sluice.game.byId.valve1.open },
    // Held deep in the tank: the lens under water, its tint, wobble and colour split.
    under: {
      play: async (t) => {
        await t.frames(30);
        await t.frames(120, P5.tank);
      },
      shows: 'the lens under', is: () => sluice.passed.wet === 1,
    },
    // Level two's ice, laid in the level, with the player standing on it: ice, lit by what is about.
    ice: {
      level: 'two',
      play: async (t) => {
        await t.frames(30);
        await t.frames(60, P2.ice);
      },
      shows: 'ice', is: iceCells,
    },
    // And the player gone back to the start, dry, the ice lit by the place alone: dark ice.
    'ice left': {
      level: 'two',
      play: async (t) => {
        await PLAYED.ice.play(t);
        await t.frames(60, P2.start);
      },
      shows: 'ice', is: iceCells,
    },
    // The flame lit on the ice, before it has melted: its light goes out through ice.
    'flame in ice': {
      level: 'two',
      play: async (t) => {
        await PLAYED.ice.play(t);
        await t.read(() => sluice.hold({ jet: true }));
        await t.frames(4, P2.ice);
      },
      shows: 'the flame lit, and ice', is: () => sluice.game.player.thrusting && sluice.game.mask.reduce((n, m) => n + (m & 8 ? 1 : 0), 0),
    },
    // The first tank poured yellow, and green: the wall seen through each, its light and its caustic lines, and held deep in each, the lens's
    // cool. Made-up liquids, since no real level has a yellow source (the made-up tank is level five's with a word more).
    ...Object.fromEntries(
      ['yellow', 'green'].flatMap((liquid) => [
        [`${liquid} pour`, { query: `liquid=${liquid}`, play: (t) => SCENES.pour(t, P5), shows: `the first valve opened, and its tank ${liquid}`, is: (liquid) => sluice.game.byId.valve1.open && sluice.game.byId.tank1.liquid === liquid, arg: liquid }],
        [`${liquid} under`, { query: `liquid=${liquid}`, play: async (t) => { await t.frames(30); await t.frames(120, P5.tank); }, shows: `the lens under ${liquid}`, is: (liquid) => sluice.passed.wet === 1 && sluice.game.byId.tank1.liquid === liquid, arg: liquid }],
      ]),
    ),
    // A hard landing, a frame or two after it: the shake, which jolts the picture and parts its colour.
    landing: {
      play: async (t) => {
        await t.frames(30);
        await t.frames(1, { x: P5.start.x, y: P5.start.y - 120 });
        for (let i = 0; i < 150 && !(await t.read(() => sluice.camera.shake > 0)); i++) await t.frames(1);
        await t.frames(2);
      },
      shows: 'a shake', is: () => sluice.camera.shake > 0,
    },
    // The jet lit standing, held to the floor: its flame, under the player's feet, is in the rock,
    // a light set in what stops light, and let out of it.
    'flame on rock': {
      play: async (t) => {
        await t.frames(30);
        await t.read(() => sluice.hold({ jet: true }));
        await t.frames(6, P5.start);
      },
      shows: 'the flame lit', is: () => sluice.game.player.thrusting,
    },
    // And on the grate over the drain beside the start: its light goes on through the grate.
    'flame on a grate': {
      play: async (t) => {
        await t.frames(30);
        await t.read(() => sluice.hold({ jet: true }));
        await t.frames(6, P5.grate);
      },
      shows: 'the flame lit', is: () => sluice.game.player.thrusting,
    },
  };
  // Every number of the lens but the tiers and the three the post pass reads in its own code, which
  // were always live and change the picture only as it eases.
  const knobsOf = (t) =>
    t.read(() =>
      [...document.querySelectorAll('#sluice-panel input[type=number][data-path^="lens."]')]
        .map((el) => ({ id: el.dataset.path, value: Number(el.value), fixed: el.disabled, int: el.step === '1' }))
        .filter((k) => !/^lens\.(tiers\.|fade$|follow$|casterHold$)/.test(k.id)),
    );
  // A number halved (a nought made a half), or with `by` 2 doubled (a nought made one).
  const halved = (k, by = 0.5) => {
    const to = k.value === 0 ? by : k.value * by;
    return k.int ? (Math.round(to) === k.value ? k.value + 1 : Math.round(to)) : to;
  };
  const set = async (t, k, by = 0.5) => {
    await t.read((id) => {
      const el = document.querySelector(`#sluice-panel input[type=number][data-path="${id}"]`);
      for (let d = el.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
    }, k.id);
    await t.page.locator(`#sluice-panel input[type=number][data-path="${k.id}"]`).fill(String(halved(k, by)));
  };
  // A row of numbers, a colour, is put back whole, by its one button.
  const reset = (t, k) => t.page.locator(`#sluice-panel [data-reset="${k.id.replace(/\.\d+$/, '')}"]`).click();
  // A fresh game with the panel open, nothing in it changed, and nothing kept from before.
  const fresh = async (t, level, query) => {
    await t.read(() => localStorage.removeItem('sluice.panel.v1'));
    t.ask(query);
    await t.go(level);
    await t.page.waitForSelector('#sluice-panel', { timeout: 10000 });
  };
  for (const world of WORLDS) {
    if (world.carriedOnly && !carry.length) continue;
    console.log(`   in ${world.name}: level five, its first tank poured`);
    const t = await held({ tier: 2, query: 'panel', level: 'five', files: world.files });
    await t.page.waitForSelector('#sluice-panel', { timeout: 10000 });
    await PLAYED.pour.play(t);
    if (world === WORLDS[0] && onGL) {
      // WebGL2 gives the readout no GPU time to say; that it says so is held in its own section above.
      console.log("     the GPU's time is WebGPU's alone: the readout of it is held to saying so, above");
    } else if (world === WORLDS[0]) {
      // The readout says the GPU's own time where the adapter can time itself, and says it cannot where not.
      const timing = await t.read(async () => ({
        offered: !!(await navigator.gpu.requestAdapter(location.search.includes('soft') ? { forceFallbackAdapter: true } : {}))?.features.has('timestamp-query'),
        asked: !!window.__liquid.device.features.has('timestamp-query'),
        figs: document.querySelector('#sluice-panel .sp-figs')?.textContent ?? '',
      }));
      const said = /gpu ([\d.]+) ms \(post ([\d.]+), liquid ([\d.]+)\)/.exec(timing.figs);
      if (timing.offered) check("the adapter can time itself: the device asks it to, and the readout says the GPU's milliseconds for the post pass and the liquid", timing.asked && !!said && Number(said[2]) > 0 && Number(said[3]) > 0, timing.figs.replace(/\n/g, ' | '));
      else check('the adapter cannot time itself, and the readout says so', !timing.asked && timing.figs.includes('gpu: not offered by this adapter'), timing.figs.replace(/\n/g, ' | '));
    }
    const sky = await t.read(() => sluice.daylight);
    check(`the scene is ${world.name}: the post pass is handed ${world.says}`, world.sky(sky), `${sky.boxes.length} boxes, ${(sky.share * 100).toFixed(1)}% of the view`);
    await t.read(() => sluice.pause());
    await t.frames(2);
    // What the liquid was asked for before the pause is still on its way: on the CPU adapter at dusk
    // a pixel changed five frames after it, once, and then stood (2026-11-15). So the picture is
    // let settle before it is the one each number is held against: four frames running the same,
    // and it is given twenty to come to that.
    let settled = 0;
    for (let i = 0, was = await t.picture(); i < 20 && settled < 4; i++) {
      await t.frames(1);
      const now = await t.picture();
      settled = compare(was, now).pixels === 0 ? settled + 1 : 0;
      was = now;
    }
    const base = await t.picture(`live-${world.name.slice(4)}`);
    await t.frames(2);
    const still = compare(base, await t.picture());
    await t.frames(4);
    const stillOn = compare(base, await t.picture());
    check('paused, the picture comes to rest and then holds still from frame to frame', settled >= 4 && still.pixels === 0 && stillOn.pixels === 0, `${still.pixels} pixels differ two frames on and ${stillOn.pixels} six on; ${settled} frames the same before it`);
    const knobs = await knobsOf(t);
    const fixed = knobs.filter((k) => k.fixed).map((k) => k.id);
    const carried = new Set(carry.map((k) => k.id));
    const mine = knobs.filter((k) => !k.fixed && (world.mine(k.id) || carried.has(k.id)));
    const others = knobs.filter((k) => !k.fixed && !world.mine(k.id) && !carried.has(k.id));
    if (carried.size) console.log(`     and carried from before: ${[...carried].join(', ')}`);
    if (world === WORLDS[0]) {
      console.log(`     ${knobs.length} numbers of the lens, ${others.length} of them the day's, ${fixed.length} read-only: ${fixed.join(', ') || 'none'}`);
      check('the lens is read-only only where a number sizes a texture', fixed.every((id) => ['lens.lightScale', 'lens.shadowAngles', 'lens.casters'].includes(id)), fixed.join(', '));
    }
    // On the GPU every number is tried. The CPU adapter takes a second and more a picture, and
    // whether a number is live is the code's doing, not the adapter's: there, in the cave one of
    // each stage, and none played again.
    const cave = world === WORLDS[0];
    const tried = gpu ? mine : mine.filter((k) => MUST.includes(k.id) || KEPT.includes(k.id) || !cave);
    const order = [...tried.filter((k) => !KEPT.includes(k.id)), ...(gpu && cave ? others : []), ...tried.filter((k) => KEPT.includes(k.id))];
    console.log(`     trying ${order.length} of them, paused${gpu ? '' : ' (every one with --gpu)'}`);
    const unmoved = [];
    const notBack = [];
    const moved = [];
    for (const k of order) {
      const before = await t.picture();
      await set(t, k);
      await t.frames(1);
      if (compare(before, await t.picture()).pixels > 0) moved.push(k.id);
      else unmoved.push(k);
      await reset(t, k);
      await t.frames(1);
      const back = compare(before, await t.picture());
      if (back.pixels > 0 && !KEPT.includes(k.id)) notBack.push(`${k.id} (${back.pixels})`);
    }
    for (const id of moved) if (mine.some((k) => k.id === id)) shownIn[id] = `${world.name}, paused`;
    const left = unmoved.filter((k) => mine.includes(k));
    console.log(`     ${moved.length} changed the picture at the next frame; of ${world.name}'s, ${left.length} did not: ${left.map((k) => k.id).join(', ') || 'none'}`);
    if (cave) {
      const missed = MUST.filter((id) => fixed.includes(id) || !moved.includes(id));
      check("a number of each of the lens's stages, changed in the panel, changes the picture in the cave at the next frame", missed.length === 0, missed.length ? `not: ${missed.join(', ')}` : `${MUST.length} of them`);
      if (gpu) {
        const leaked = moved.filter((id) => !world.mine(id));
        check("and none of the day's does, with no day there to blend it by", leaked.length === 0, leaked.length ? `these did: ${leaked.join(', ')}` : `${others.length} of them tried`);
      }
    }
    check(`each number put back, the picture at the next frame is what it was (but ${KEPT.length} the memory and the mist keep)`, notBack.length === 0 && (world.carriedOnly || moved.length > 0), notBack.slice(0, 6).join(', '));
    // What did not change the paused picture is played again from a fresh game in each scene in
    // turn, halved, until one shows it; and what none shows halved, doubled. A floor or a ceiling
    // (the least ice is lit, where a glint begins) shows only when it is moved the way that makes it
    // bite. Each scene is first played twice as it is: the same picture, or the scene shows nothing
    // of any number.
    const where = {};
    let still2 = left.filter(() => gpu || !cave);
    const seenAs = {};
    for (const by of [0.5, 2]) {
      for (const [name, { play, shows, is, level, query, arg }] of Object.entries(PLAYED)) {
        if (!still2.length) break;
        if (!seenAs[name]) {
          await fresh(t, level, query);
          await play(t);
          seenAs[name] = await t.picture(`live-${world.name.slice(4)}-${name.replace(/ /g, '-')}`);
          await fresh(t, level, query);
          await play(t);
          const same = compare(seenAs[name], await t.picture());
          const there = await t.read(is, arg);
          check(`${name}, played twice from fresh games as it is, is the same picture, and shows ${shows}`, same.pixels === 0 && !!there, `${same.pixels} pixels differ; ${shows}: ${there}`);
        }
        const next = [];
        for (const k of still2) {
          await fresh(t, level, query);
          await set(t, k, by);
          await play(t);
          if (compare(seenAs[name], await t.picture()).pixels > 0) where[k.id] = `${name}${by === 2 ? ', doubled' : ''}`;
          else next.push(k);
          await reset(t, k);
        }
        still2 = next;
      }
    }
    const played = Object.entries(where);
    for (const [id, n] of played) shownIn[id] = `${world.name}, ${n}`;
    if (played.length) console.log(`     played again: ${played.map(([id, n]) => `${id} (${n})`).join(', ')}`);
    console.log(`     of ${mine.length} tried here, ${mine.length - still2.length} shown${still2.length ? `; carried on: ${still2.map((k) => k.id).join(', ')}` : ''}`);
    carry = still2;
    check('no errors on the console', t.errors.length === 0, [...new Set(t.errors)].slice(0, 3).join(' | '));
    await t.close();
  }
  // Every number shown where it is for: the day's in the sun or at dusk, the rest in the cave or,
  // shared, in the sun or at dusk. On the CPU adapter the cave's are held by MUST alone.
  const days = Object.keys(shownIn).filter((id) => DAY.test(id)).length;
  const ofCave = Object.entries(shownIn).filter(([id, w]) => !DAY.test(id) && w.startsWith('the cave')).length;
  const shared = Object.entries(shownIn).filter(([id, w]) => !DAY.test(id) && !w.startsWith('the cave'));
  if (shared.length) console.log(`     shown outside the cave, shared with the day: ${shared.map(([id, w]) => `${id} (${w})`).join(', ')}`);
  check(
    gpu ? 'every number of the lens changes the picture where it is for' : "every one of the day's numbers changes the picture in the sun or at dusk",
    carry.length === 0 && days > 20 && (!gpu || ofCave + shared.length > 100),
    carry.length ? `not: ${carry.map((k) => k.id).join(', ')}` : `${days} of the day's${gpu ? `, ${ofCave} in the cave and ${shared.length} shared` : ''}`,
  );

  // What the jet's flame puts in the air about it (`lights.flame.air`) is the lights' number and not the lens's, and the
  // light pass writes it with the shafts: halved in the panel, the flame lit on rock is another picture at tier 2, and at
  // tier 0, which has no shafts, the same one to the pixel.
  {
    console.log("\n-- the flame's own light in the air");
    const scene = PLAYED['flame on rock'];
    const air = { id: 'lights.flame.air', int: false };
    const seen = {};
    for (const tier of [2, 0]) {
      const t = await held({ tier, query: 'panel', level: 'five' });
      await t.page.waitForSelector('#sluice-panel', { timeout: 10000 });
      await fresh(t, scene.level, scene.query);
      await scene.play(t);
      const as = await t.picture(`live-flame-air-${tier}`);
      const lit = await t.read(scene.is);
      await fresh(t, scene.level, scene.query);
      air.value = await t.read((id) => Number(document.querySelector(`#sluice-panel input[type=number][data-path="${id}"]`)?.value), air.id);
      await set(t, air);
      await scene.play(t);
      seen[tier] = { ...compare(as, await t.picture()), lit, was: air.value };
      await reset(t, air);
      await t.close();
    }
    check(
      "the flame's air, halved in the panel, changes the picture where there are shafts (tier 2) and not where there are none (tier 0)",
      seen[2].lit && seen[0].lit && seen[2].was > 0 && seen[2].pixels > 500 && seen[0].pixels === 0,
      `air ${seen[2].was}: ${seen[2].pixels} pixels differ at tier 2 (by ${seen[2].most} at the most), ${seen[0].pixels} at tier 0`,
    );
  }
}

console.log(failed ? `\n${failed} failed` : '\nthe lens knows which level it is in, holds still, and every number of it is live');
process.exit(failed ? 1 : 0);
