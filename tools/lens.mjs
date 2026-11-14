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
//   - every number of the lens is live: changed in the tuning panel it changes the picture at the
//     next frame, and put back the picture is what it was. The game is paused for it, so nothing
//     else moves; each number is halved (a nought made a half) and reset with the panel's button.
//
//   node tools/lens.mjs                         on Chromium's CPU adapter
//   node tools/lens.mjs --gpu                   on the machine's GPU
//   node tools/lens.mjs --gpu --against <rev>   and, besides, the post pass now against the post
//                                               pass at a revision: three held moments at each tier,
//                                               the same to the pixel. Every file under src/ that
//                                               differs from <rev> is served as it was there.
//                                               --tier N and --scene start|pour|under narrow it
//                                               to those, and leave out the rest of the tool.
//
// A held clock: the page's requestAnimationFrame and performance.now are the tool's. A frame is
// run when the tool asks, a sixtieth of a second after the last, and the next waits until the GPU
// has done the last one's work and the liquid's readings have landed, so a run does not depend on
// how quickly this machine draws. The pictures are written to tmp/lens/.
import './steady.mjs';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { openLab } from './kinds/lab.js';
import { open } from './browser.mjs';
import { readPng } from './kinds/png.js';
import { seeThrough } from '../src/post.js';
import { buildLevel } from '../src/level.js';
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
const against = arg('--against');
const OUT = new URL('../tmp/lens/', import.meta.url);
mkdirSync(OUT, { recursive: true });

// Narrowed to a scene, the tool does the comparison alone.
const narrow = arg('--scene') !== null || arg('--tier') !== null;
if (!narrow) {
  console.log('-- the map of what lets light through');
  const want = { glass: seeThrough(glass.build().tiles), one: seeThrough(buildLevel('one').tiles) };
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
      await window.__liquid?.device?.queue.onSubmittedWorkDone();
      await new Promise((r) => setTimeout(r, 0));
    }
  };
  window.__held = {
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
const lend = (source) => source.replace('export async function createLiquid(', 'async function createLiquid0(') + '\nexport async function createLiquid(...a) { const l = await createLiquid0(...a); window.__liquid = l; return l; }\n';

// A page whose clock is held, on level one at a tier, with `files` (paths under the project to
// their text) served in place of the files on disk, and `init`, if given, run in the page before
// anything of it. `go()` starts a fresh game.
async function held({ tier = 2, files = {}, query = '', init = null } = {}) {
  const tool = await open({ mode, title: true });
  const { page } = tool;
  for (const [path, body] of Object.entries(files)) {
    if (path === 'src/liquid.js') continue;
    await page.route(`**/${path}`, (route) => route.fulfill({ contentType: 'text/javascript', body }));
  }
  await page.route('**/src/liquid.js', (route) => route.fulfill({ contentType: 'text/javascript', body: lend(files['src/liquid.js'] ?? real('src/liquid.js')) }));
  await page.addInitScript(HOLD);
  if (init) await page.addInitScript(init);
  const base = new URL(page.url());
  tool.go = async () => {
    const at = new URL(base.href);
    at.search = `?${[gpu ? '' : 'soft', 'play', 'level=one', `quality=${tier}`, query].filter(Boolean).join('&')}`;
    tool.errors.length = 0;
    await page.goto(at.href);
    await page.waitForFunction(() => window.sluice?.game && window.__liquid && window.__held, null, { timeout: 60000, polling: 100 });
  };
  tool.frames = (n, pin = null) => tool.read(([n, pin]) => window.__held.frames(n, pin), [n, pin]);
  // The picture as the screen shows it, with the panel, if there is one, out of the way.
  tool.picture = async (name) => {
    await tool.read(() => document.querySelector('#sluice-panel')?.style.setProperty('visibility', 'hidden'));
    const png = await page.screenshot();
    await tool.read(() => document.querySelector('#sluice-panel')?.style.removeProperty('visibility'));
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

// Level one's places, from the game itself.
const L = (() => {
  const level = buildLevel('one');
  const valve = level.parts.find((p) => p.kind === 'valve');
  const tank = level.parts.find((p) => p.kind === 'tank');
  return { start: level.start, valve: { x: valve.x + 3, y: valve.y + 1 }, tank: { x: (tank.x + tank.w / 2) * 8, y: (tank.y + tank.h - 3) * 8 } };
})();

// Three moments of level one, each from a fresh game: standing at the start; the first tank opened
// and pouring, with mist, glints and the memory of wetness; and held deep in the full tank, under.
const SCENES = {
  start: async (t) => t.frames(90),
  pour: async (t) => {
    await t.frames(30);
    await t.frames(1, L.valve);
    await t.frames(40);
    await t.frames(1, L.start);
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

if (against) {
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
    if (zeroed) await t.read(async () => Object.assign((await import('/src/post.js')).P, { wobble: 0, fringeWet: 0 }));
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

if (!narrow) {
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
  const t = await held({ tier: 2, query: 'panel' });
  await t.page.waitForSelector('#sluice-panel', { timeout: 10000 });
  await SCENES.pour(t);
  // The readout says the GPU's own time where the adapter can time itself, and says it cannot where not.
  const timing = await t.read(async () => ({
    offered: !!(await navigator.gpu.requestAdapter(location.search.includes('soft') ? { forceFallbackAdapter: true } : {}))?.features.has('timestamp-query'),
    asked: !!window.__liquid.device.features.has('timestamp-query'),
    figs: document.querySelector('#sluice-panel .sp-figs')?.textContent ?? '',
  }));
  const said = /gpu ([\d.]+) ms \(post ([\d.]+), liquid ([\d.]+)\)/.exec(timing.figs);
  if (timing.offered) check("the adapter can time itself: the device asks it to, and the readout says the GPU's milliseconds for the post pass and the liquid", timing.asked && !!said && Number(said[2]) > 0 && Number(said[3]) > 0, timing.figs.replace(/\n/g, ' | '));
  else check('the adapter cannot time itself, and the readout says so', !timing.asked && timing.figs.includes('gpu: not offered by this adapter'), timing.figs.replace(/\n/g, ' | '));
  await t.read(() => sluice.pause());
  await t.frames(2);
  const base = await t.picture('live-base');
  await t.frames(2);
  const still = compare(base, await t.picture());
  check('paused, the picture holds still from frame to frame', still.pixels === 0, `${still.pixels} pixels differ`);
  // Every number of the lens but the tiers and the three the post pass reads in its own code, which
  // were always live and change the picture only as it eases.
  const knobs = await t.read(() =>
    [...document.querySelectorAll('#sluice-panel input[type=number][data-path^="lens."]')]
      .map((el) => ({ id: el.dataset.path, value: Number(el.value), fixed: el.disabled, int: el.step === '1' }))
      .filter((k) => !/^lens\.(tiers\.|fade$|follow$|casterHold$)/.test(k.id)),
  );
  const fixed = knobs.filter((k) => k.fixed).map((k) => k.id);
  console.log(`     ${knobs.length} numbers of the lens, ${fixed.length} read-only: ${fixed.join(', ') || 'none'}`);
  const unmoved = [];
  const notBack = [];
  let changed = 0;
  // The memory of wetness and the mist are kept from frame to frame, and with the clock held each is
  // the most of what it was and what it is shown now: what a change made wetter or thinner is kept
  // when the number is put back. These are changed last, and not looked for back.
  const KEPT = ['lens.wetFrom', 'lens.wetFull', 'lens.wetSoak', 'lens.mistCap'];
  // These are seen in this scene whatever else is: a shader each, and each kind of number.
  const MUST = ['lens.ambient.2', 'lens.reach', 'lens.shadowDepth', 'lens.march', 'lens.shaftTaper', 'lens.wetFull', 'lens.mist', 'lens.shimmer', 'lens.bodyTop', 'lens.threshold', 'lens.bloomSpread', 'lens.vignette', 'lens.hold'];
  // On the GPU every number is tried. The CPU adapter takes a second and more a picture, and
  // whether a number is live is the code's doing, not the adapter's: there, one of each stage.
  const all = [...knobs.filter((k) => !k.fixed && !KEPT.includes(k.id)), ...knobs.filter((k) => KEPT.includes(k.id))];
  const order = gpu ? all : all.filter((k) => MUST.includes(k.id) || KEPT.includes(k.id));
  console.log(`     trying ${order.length} of them${gpu ? '' : ' (every one with --gpu)'}`);
  for (const k of order) {
    const base = await t.picture();
    let to = k.value === 0 ? 0.5 : k.value / 2;
    if (k.int) to = Math.round(to) === k.value ? k.value + 1 : Math.round(to);
    await t.read(([id, to]) => {
      const el = document.querySelector(`#sluice-panel input[type=number][data-path="${id}"]`);
      for (let d = el.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
    }, [k.id, to]);
    await t.page.locator(`#sluice-panel input[type=number][data-path="${k.id}"]`).fill(String(to));
    await t.frames(1);
    const moved = compare(base, await t.picture());
    if (moved.pixels > 0) changed++;
    else unmoved.push(k.id);
    // A row of numbers, a colour, is put back whole, by its one button.
    await t.page.locator(`#sluice-panel [data-reset="${k.id.replace(/\.\d+$/, '')}"]`).click();
    await t.frames(1);
    const back = compare(base, await t.picture());
    if (back.pixels > 0 && !KEPT.includes(k.id)) notBack.push(`${k.id} (${back.pixels})`);
  }
  console.log(`     ${changed} changed the picture at the next frame; ${unmoved.length} did not, in this scene: ${unmoved.join(', ') || 'none'}`);
  const missed = MUST.filter((id) => fixed.includes(id) || unmoved.includes(id));
  check('the lens is read-only only where a number sizes a texture', fixed.every((id) => ['lens.lightScale', 'lens.shadowAngles', 'lens.casters'].includes(id)), fixed.join(', '));
  check('a number of each of the lens\'s stages, changed in the panel, changes the picture at the next frame', missed.length === 0, missed.length ? `not: ${missed.join(', ')}` : `${MUST.length} of them`);
  check(`each number put back, the picture at the next frame is what it was (but ${KEPT.length} the memory and the mist keep)`, notBack.length === 0 && changed > 0, notBack.slice(0, 6).join(', '));
  check('no errors on the console', t.errors.length === 0, [...new Set(t.errors)].slice(0, 3).join(' | '));
  await t.close();
}

console.log(failed ? `\n${failed} failed` : '\nthe lens knows which level it is in, holds still, and every number of it is live');
process.exit(failed ? 1 : 0);
