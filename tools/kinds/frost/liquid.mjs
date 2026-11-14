// The freeze tool with the real liquid, on its made-up level (scenes.mjs beside this) served to the
// page for the length of the check, each scene after one of level three's beats. The whole path
// is the real one: the control held through `sluice.hold`, the tool asking the liquid where its
// water is (`ctx.look`, handed on by `relay` to `liquid.look`), the window landing a few steps
// later off the GPU's readback, frost stamped into the mask and the liquid holding what is in it.
//
//   the fall    a stream falling across a gap from a tank whose water drains and comes back, frozen
//               from beside it: it stands as a pillar, and the player lands and refuels on it
//   the bucket  a leaking vessel on a gate, frozen while water is in it: it holds its weight and the
//               gate stays open until the frost thaws, and then shuts
//   the pool    a shallow pool's surface, frozen: it bears the player's walk, and when it thaws
//               every particle frozen in it is water again
//
// and the charges, three, then none, then one back, on the readouts; how late each window was;
// on a phone, the freeze button shown and clear of the jet; and ten presses from a hover over the
// pool, the jet lit, each pulse standing whole under the flame while it is newly made.
//
//   node tools/kinds/frost/liquid.mjs                on Chromium's CPU adapter (some ten minutes)
//   node tools/kinds/frost/liquid.mjs --gpu          on the machine's GPU (a minute and a half)
//   node tools/kinds/frost/liquid.mjs --shots dir    and pictures of each scene before, at the
//                                                    pulse, frozen, near its thaw and after, and of
//                                                    the readouts with three, one and no charges
//   --size 844x390 --phone                           the window, and a touch device
//
// It is not in `npm run check`, which is Node only; `npm run full` runs it.
import '../../steady.mjs';
import { mkdirSync } from 'node:fs';
import { openLab } from '../lab.js';
import { readPng } from '../png.js';
import { AT } from './scenes.mjs';

const arg = (name, fallback = null) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? fallback : (process.argv[i + 1] ?? '');
};
const gpu = process.argv.includes('--gpu');
const shots = arg('--shots');
const [width, height] = arg('--size', '960x540').split('x').map(Number);
const phone = process.argv.includes('--phone');
if (shots) mkdirSync(shots, { recursive: true });
const tag = phone ? `phone-${width}` : `${width}`;

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const f2 = (v) => (typeof v === 'number' ? v.toFixed(2) : String(v));

// The made-up level, and the ice check's made-up gauges among the kinds. In the page, `__frost`
// holds the player still where it is told to (`pin`), every frame, and keeps what the scenes read
// every step of the game.
const tool = await openLab({
  levels: [{ from: 'tools/kinds/frost/scenes.mjs' }],
  kinds: { gauge: 'tools/kinds/ice/gauge.mjs' },
  level: 'frostcheck',
  mode: gpu ? 'gpu' : 'soft',
  viewport: { width, height },
  context: phone ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {},
});
tool.served = true;
await tool.read(() => {
  const f = (window.__frost = { pin: null, rec: [], last: -1 });
  const keep = () => {
    const g = sluice.game;
    if (f.pin) Object.assign(g.player, f.pin, { vx: 0, vy: 0 });
    if (g.time !== f.last) {
      f.last = g.time;
      const p = g.player;
      f.rec.push({ t: g.time, gate: g.byId.gate.open, leak: g.byId.leak.out, x: p.x, y: p.y, ground: p.onGround, fuel: p.fuel, spent: g.byId.coil.spent.length, first: g.byId.coil.spent[0] ?? null });
      if (f.rec.length > 6000) f.rec.splice(0, 1000);
    }
    requestAnimationFrame(keep);
  };
  keep();
});
// Holds the player still at a place, or lets them go (null).
tool.pin = (at) => tool.read((at) => (window.__frost.pin = at), at);
// Presses the freeze as a player does: down for a tenth of a second of the game, and let go.
tool.press = async () => {
  await tool.hold({ freeze: true });
  await tool.waitGame(0.1);
  await tool.hold({ freeze: false });
};
const { read, teleport, waitGame, waitFor, pin, press } = tool;
const shot = async (name) => shots && tool.shot(`${shots}/${name}-${tag}.png`);
console.log(`-- on the ${gpu ? 'GPU' : 'CPU adapter'}, ${await read(() => sluice.particles)} particles`);
check('the registry can be served the made-up level, the coil held and its part in it', tool.served && (await read(() => sluice.level.id === 'frostcheck' && sluice.game.kit.has('frost') && !!sluice.game.byId.coil)));

const TILE = 8;
const H = 14;
const W = 10;
// How long frost stands whole, in seconds: FROST.lasts in src/parts/frost.js, which this file does
// not import, so that it reads the page as a player would.
const LASTS = 25;
// The surface of the pool and the floor of the vessel, in level pixels.
const SURFACE = AT.basin.y * TILE;
const VESSEL_FLOOR = (AT.vessel.y + AT.vessel.h) * TILE;
// Where the player waits out of the way in each room, on its floor.
const ASIDE = { fall: { x: 34 * TILE, y: AT.floorA * TILE - H }, bucket: { x: 80 * TILE, y: AT.floorB * TILE - H }, pool: { x: 112 * TILE, y: AT.floorC * TILE - H } };

// The events the tool has said so far, and the charges it has.
const said = (type) => read((type) => sluice.log.filter((e) => e.type === type && e.id === 'coil').map((e) => ({ ...e })), type);
const charges = () => read(() => 3 - sluice.game.byId.coil.spent.length);
const now = () => read(() => sluice.game.time);
// Presses the freeze with the player held at a place, and waits for the pulse to be said. Gives
// back the event, and how many steps of the game after the press it was said, which is how late
// its window was: the tool keeps when its press was beside the ring it draws.
async function freezeAt(at) {
  await teleport(at.x, at.y);
  await pin(at);
  await waitGame(0.3);
  const before = (await said('freeze')).length;
  await read((n) => (window.__frost.before = n), before);
  await press();
  await waitFor(() => sluice.log.filter((e) => e.type === 'freeze' && e.id === 'coil').length > window.__frost.before, 2);
  const e = (await said('freeze'))[before] ?? null;
  const steps = await read(() => {
    const r = sluice.game.byId.coil.ring;
    return r ? Math.round((r.at - r.asked) / sluice.tuning.step) : null;
  });
  // The ice within two cells of the player's box, where they are held: there must be none.
  const close = await read(() => {
    const p = sluice.game.player;
    let n = 0;
    for (let cy = Math.floor(p.y / 2) - 2; cy <= Math.floor((p.y + 13.999) / 2) + 2; cy++) for (let cx = Math.floor(p.x / 2) - 2; cx <= Math.floor((p.x + 9.999) / 2) + 2; cx++) if (sluice.game.mask[cy * 720 + cx] & 8) n++;
    return n;
  });
  // What the vessel's sensor weighs now beside what is in it, water and ice, from the gauge over
  // the same box, read in the same step.
  const weighed = await read((cells) => {
    const g = sluice.game;
    const v = g.byId.vessel;
    return { out: g.byId.leak.out, count: v.count, ice: v.ice, full: cells * sluice.tuning.rest };
  }, AT.vessel.w * AT.vessel.h * (TILE / 2) ** 2);
  return { e, steps, close, weighed };
}
// The frost's cells in a box of level pixels, from the game's mask, and the topmost of them.
const frostIn = (x0, y0, x1, y1) =>
  read(
    ([x0, y0, x1, y1]) => {
      const g = sluice.game;
      let n = 0;
      let top = Infinity;
      let left = Infinity;
      let right = -Infinity;
      for (let cy = Math.floor(y0 / 2); cy < Math.ceil(y1 / 2); cy++)
        for (let cx = Math.floor(x0 / 2); cx < Math.ceil(x1 / 2); cx++)
          if (g.mask[cy * 720 + cx] & 8) {
            n++;
            if (cy * 2 < top) top = cy * 2;
            left = Math.min(left, cx * 2);
            right = Math.max(right, cx * 2 + 2);
          }
      return { n, top, left, right };
    },
    [x0, y0, x1, y1],
  );
// The water in the basin, and the ice, over a second.
const basin = () =>
  read(async () => {
    const out = [];
    const t0 = sluice.game.time;
    let last = -1;
    await new Promise((done) => {
      const tick = () => {
        const g = sluice.game.byId.basin;
        if (sluice.game.time !== last) {
          last = sluice.game.time;
          out.push({ count: g.count, ice: g.ice });
        }
        if (sluice.game.time - t0 >= 1) return done();
        requestAnimationFrame(tick);
      };
      tick();
    });
    const mean = (k) => out.reduce((a, o) => a + o[k], 0) / out.length;
    return { count: mean('count'), ice: mean('ice'), water: mean('count') + mean('ice') * sluice.tuning.rest };
  });
// The gate, from the record the page keeps every frame, between two times of the game's clock.
const gate = (from, to) =>
  read(
    ([from, to]) => {
      const r = window.__frost.rec.filter((s) => s.t >= from && s.t < to);
      // How much of the window the frames recorded reach over, by the game's clock, not how many there were.
      return { n: r.length, covers: r.length ? r.at(-1).t - r[0].t : 0, max: Math.max(...r.map((s) => s.gate)), min: Math.min(...r.map((s) => s.gate)) };
    },
    [from, to],
  );

// Where each scene's pulse is pressed: over the pool, a little above its surface, where the pulse
// takes its top and the margin under the feet takes none of it; over the vessel's grate, where its
// water runs out; and beside the stream, its near edge just past the player's margin, a little way
// under the tank, where the stream is still dense.
const hover = { x: (AT.basin.x + 8) * TILE, y: SURFACE - 6 - H };
const over = { x: (AT.grate.x + AT.grate.w / 2) * TILE - W / 2, y: VESSEL_FLOOR - 10 - H };
const stream = { x0: AT.mouth * TILE, x1: (AT.mouth + AT.mouthW) * TILE };
const beside = { x: stream.x1 + 2, y: (AT.tankA.y1 + 1) * TILE + 24 - H };

// The liquid settles, the taps run, and the vessel leaks: its gate twitches and never opens.
await teleport(ASIDE.pool.x, ASIDE.pool.y);
await waitGame(4);
const t0 = await now();
await waitGame(5);
const twitch = await gate(t0, t0 + 5);
console.log('-- before');
check('the coil starts with three charges', (await charges()) === 3);
await shot('readout-3');
check('leaking, the vessel never holds enough to open its gate: it twitches', twitch.max < 0.5, `open ${f2(twitch.min)} to ${f2(twitch.max)} over five seconds`);
const poolBefore = await basin();
for (const [name, at] of [['pool', hover], ['bucket', over], ['fall', beside]]) {
  await teleport(at.x + 24, at.y);
  await pin({ x: at.x + 24, y: at.y });
  await waitGame(0.4);
  await shot(`${name}-before`);
}

// The three pulses, one after the other, inside eight seconds, so that all three charges are spent.
console.log('-- the pulses');
const pool = await freezeAt(hover);
await shot('pool-pulse');
const bucket = await freezeAt(over);
await shot('bucket-pulse');
const flowing = await read(() => sluice.game.byId.fall.count);
const fall = await freezeAt(beside);
await shot('fall-pulse');
await pin(null);
const firstAt = await read(() => sluice.game.byId.coil.pulses[0]?.born ?? null);
const left = await charges();
check('three pulses spend the three charges', left === 0, `${left} left, ${f2((await now()) - firstAt)}s after the first`);
await teleport(ASIDE.fall.x, ASIDE.fall.y);
await waitGame(0.5);
await shot('readout-0');
await press();
await waitGame(0.6);
const none = await said('noCharge');
check('and a press with none left says so, and freezes nothing', none.length === 1 && (await read(() => sluice.game.byId.coil.pulses.length)) === 3, `${none.length} said`);
check("no ice formed within two cells of the player's box, where they were when it formed", [pool, bucket, fall].every((p) => p.close === 0), [pool, bucket, fall].map((p) => p.close).join(', '));
const steps = [pool, bucket, fall].map((p) => p.steps);
check('each window landed a few steps after its press, and the tool took it', steps.every((n) => n >= 1 && n <= 30), `${steps.join(', ')} steps`);

console.log('-- the pool');
const poolFrost = await frostIn(hover.x - 14, SURFACE - 4, hover.x + W + 14, SURFACE + 8);
check('a pulse over the pool freezes its surface', pool.e && pool.e.cells >= 15 && poolFrost.n >= 15 && poolFrost.top <= SURFACE + 2, `${pool.e?.cells} cells said, ${poolFrost.n} in the surface, its top ${poolFrost.top - SURFACE}px from the surface`);
// Put on the frost's left end and walked to its right end: the feet are kept on the frost, over
// the water, and never go down to the basin's bed.
await teleport(poolFrost.left - 2, poolFrost.top - H - 6);
await waitGame(0.6);
const walk = await read(async (to) => {
  const g = sluice.game;
  const t0 = g.time;
  const x0 = g.player.x;
  let deepest = -Infinity;
  let ground = 0;
  let steps = 0;
  let last = -1;
  sluice.hold({ right: true });
  await new Promise((done) => {
    const tick = () => {
      if (g.time !== last) {
        last = g.time;
        steps++;
        deepest = Math.max(deepest, g.player.y + 14);
        if (g.player.onGround) ground++;
      }
      if (g.player.x + 10 >= to || g.time - t0 > 2) return done();
      requestAnimationFrame(tick);
    };
    tick();
  });
  sluice.hold({ right: false });
  return { moved: g.player.x - x0, deepest, ground, steps };
}, poolFrost.right);
check(
  "it bears the player's walk across it, their feet over the water and never down at the bed",
  walk.moved >= 10 && walk.deepest <= SURFACE + 4 && walk.ground >= walk.steps * 0.8,
  `walked ${f2(walk.moved)}px, the feet at most ${f2(walk.deepest - SURFACE)}px under the surface (the bed is ${TILE}), on the ground ${walk.ground} of ${walk.steps} steps`,
);
await shot('pool-frozen');
const poolDuring = await basin();
check('the pool frozen weighs what it did: water and ice together', Math.abs(poolDuring.water - poolBefore.water) < poolBefore.water * 0.04 && poolDuring.ice > 10, `${Math.round(poolBefore.water)} before; ${Math.round(poolDuring.count)} free and ${Math.round(poolDuring.ice)} cells of ice during`);

console.log('-- the bucket');
check('a pulse over the vessel freezes the water standing in it', bucket.e && bucket.e.cells >= 10, `${bucket.e?.cells} cells`);
const w = bucket.weighed;
const weighs = Math.min(1, (w.count + w.ice * 2) / w.full);
check('and its sensor weighs the ice in it as water, which no sensor counts', w.ice >= 10 && Math.abs(w.out - weighs) < 0.01, `it reads ${f2(w.out)} for ${Math.round(w.count)} particles and ${w.ice} cells of ice, which is ${f2(weighs)}; the particles alone are ${f2(w.count / w.full)}`);
await teleport(over.x - 30, over.y - 20);
await waitGame(0.5);
await shot('bucket-frozen');

console.log('-- the fall');
const pillar = await frostIn(stream.x0 - 8, beside.y - 10, stream.x1 + 4, beside.y + H + 16);
check('a pulse beside the falling stream freezes it where it falls', flowing > 100 && fall.e && pillar.n >= 3, `${Math.round(flowing)} particles in the fall; ${fall.e?.cells} cells frozen, ${pillar.n} of them in the stream`);
// Put over the frost with an empty tank and let go: they land on it, it bears them under the water
// still pouring onto it, and their tank fills.
await teleport((pillar.left + pillar.right) / 2 - W / 2, pillar.top - H - 4);
await read(() => (sluice.game.player.fuel = 0));
await waitGame(1.2);
const landed = await read(() => ({ feet: sluice.game.player.y + 14, ground: sluice.game.player.onGround, fuel: sluice.game.player.fuel }));
await waitGame(2);
const stood = await read(() => ({ feet: sluice.game.player.y + 14, ground: sluice.game.player.onGround }));
check('it stands as a pillar: the player lands on it, and their tank fills there', landed.ground && landed.feet === pillar.top && landed.fuel === 1, `feet at ${f2(landed.feet)}, the frost's top at ${pillar.top}; fuel ${f2(landed.fuel)}`);
check('and it bears them under the stream pouring onto it', stood.ground && stood.feet === pillar.top, `feet at ${f2(stood.feet)} two seconds on`);
await shot('fall-frozen');
await teleport(ASIDE.fall.x, ASIDE.fall.y);

// Now everything thaws, each at its time: the pool first, then the vessel, then the pillar. A
// charge is back eight seconds after the first was spent, which the readouts show.
console.log('-- the thaw');
const pulses = await read(() => sluice.game.byId.coil.pulses.map((u) => ({ born: u.born, cells: u.f.total })));
check('three pulses of frost stand at once', pulses.length === 3, pulses.map((u) => u.cells).join(', '));
// When the first charge came back. When it was spent is the game's own record of it, the time it
// put in the coil's list of charges spent, which is when its pulse was born; and it is back when the
// game takes that time off the list. It is waited for by the game's clock: on the CPU adapter the
// check came here 7.98 seconds of the game after the first press, before it was due, and a record
// that looked for it then found it never came. On the GPU it comes here 9.3 seconds on, after it is
// back, and once with the machine loaded 12 seconds on, after all three were back, so it is not read
// off the list as it is now (which then held none) but from the page's record. That record, kept
// every frame, says between which two frames it went, which by the game's rule of three steps a
// frame at most are no more than three steps apart.
const spentAt = firstAt;
const looked = (await now()) - spentAt;
await read((t) => (window.__frost.spentAt = t), spentAt);
await waitFor(() => !sluice.game.byId.coil.spent.includes(window.__frost.spentAt), 10);
const backAt = await read((t) => {
  const r = window.__frost.rec;
  const back = r.findIndex((s, i) => i > 0 && r[i - 1].first === t && s.first !== t);
  return back < 0 ? null : { at: r[back].t - t, before: r[back - 1].t - t };
}, spentAt);
const step = await read(() => sluice.tuning.step);
check(
  'a charge is back eight seconds after it was spent',
  spentAt !== null && backAt && backAt.before < 8 && backAt.at >= 8 - 1e-6 && backAt.at <= 8 + 3 * step + 1e-6,
  `${backAt ? `back between ${f2(backAt.before)}s and ${f2(backAt.at)}s` : 'never'} of the game's clock after it was spent; looked for from ${f2(looked)}s`,
);
if (shots) {
  // The readouts with one charge: the three spent again, and the first of them come back.
  await read(() => {
    const c = sluice.game.byId.coil;
    c.spent = [sluice.game.time - 8.5, sluice.game.time - 1, sluice.game.time - 0.5];
  });
  await waitGame(0.2);
  await shot('readout-1');
}
await read((b) => (window.__frost.borns = b), pulses.map((u) => u.born));
// A picture of a scene a second before its frost begins to thaw.
const nearThaw = async (i, at, name) => {
  await teleport(at.x, at.y);
  await pin(at);
  await read((i) => (window.__frost.i = i), i);
  await waitFor(() => sluice.game.time - window.__frost.borns[window.__frost.i] >= 24, 30);
  await shot(`${name}-near-thaw`);
  await pin(null);
};
// Each a second before its thaw, in the order they formed, which is the order they go.
await nearThaw(0, { x: hover.x - 20, y: SURFACE - H - 10 }, 'pool');
await nearThaw(1, { x: over.x - 30, y: over.y - 20 }, 'bucket');
await nearThaw(2, { x: beside.x + 20, y: beside.y }, 'fall');
await teleport(ASIDE.pool.x, ASIDE.pool.y);
await waitFor(() => sluice.game.byId.coil.pulses.length < 3, 6);
await teleport(ASIDE.pool.x, ASIDE.pool.y);
await waitGame(3);
await shot('pool-after');
const poolAfter = await basin();
const poolIce = await frostIn(AT.basin.x * TILE, SURFACE - 8, (AT.basin.x + AT.basin.w) * TILE, SURFACE + 8);
check('thawed, the pool is all water again: nothing frozen in it is lost', poolIce.n === 0 && poolAfter.ice === 0 && Math.abs(poolAfter.count - poolBefore.count) < poolBefore.count * 0.04, `${Math.round(poolBefore.count)} particles before, ${Math.round(poolAfter.count)} after, ${poolIce.n} cells of ice left`);

await teleport(ASIDE.bucket.x, ASIDE.bucket.y);
await waitFor(() => sluice.game.byId.coil.pulses.length < 2, 6);
const thawAt = await now();
const born = pulses[1].born;
const held = await gate(born + 6, born + LASTS);
// Open is nine tenths open or more, a gap of over five tiles of the gate's six, and a quarter wider
// than it ever twitched while it leaked: the leak plugged, not slowed. Whether a pulse plugs the
// grate was never the moment of the press but whether water stood over the whole grate in the
// cells it can freeze (see the vessel in scenes.mjs): over the old grate, two tiles wide, it did
// in two windows of five, and the gate stood 0.84 to 1 open when it did and 0.46 to 0.66 when it
// did not (13 cells frozen, once in five runs on the CPU adapter). Over a grate a tile wide it
// stands in 99 windows of a hundred, and the gate stood 0.99 to 1.00 open from 6s to the thaw in
// every one of twenty runs on the GPU and ten on the CPU adapter, frozen in 22 to 27 cells. The bar
// was three fifths, which a half-plugged leak could pass: with no frost let form over a grate, the
// ice beside it and the slower leak still held the gate 0.41 to 0.59 open (five runs on the GPU),
// and with none let form against the floor, a bridge over a channel, 0.82 to 0.92.
check(
  'frozen, the vessel holds its weight and the gate stays open until the frost thaws',
  held.covers >= LASTS - 6 - 0.2 && held.min >= 0.9 && held.min > twitch.max + 0.25,
  `open ${f2(held.min)} to ${f2(held.max)} from 6s to ${LASTS}s after it froze, against ${f2(twitch.max)} at most while it leaked`,
);
await waitGame(8);
const shut = await gate(thawAt + 4, thawAt + 8);
check('and once it has thawed the vessel leaks again, and the gate shuts', shut.max < 0.5, `open ${f2(shut.min)} to ${f2(shut.max)} four to eight seconds after the thaw`);
await teleport(over.x - 30, over.y - 20);
await waitGame(0.3);
await shot('bucket-after');

await teleport(beside.x + 20, beside.y);
await pin({ x: beside.x + 20, y: beside.y });
await waitFor(() => !sluice.game.byId.coil.pulses.length, 6);
await waitGame(0.5);
await shot('fall-after');
await pin(null);
const gone = await frostIn(0, 0, 1440, 512);
const thaws = await said('thaw');
check('every pulse thaws on its time and is said gone, and no frost is left anywhere', gone.n === 0 && thaws.length === 3 && (await read(() => sluice.game.byId.coil.pulses.length)) === 0, `${thaws.length} said`);

if (phone) {
  const pads = await read(() => {
    const box = (id) => {
      const el = document.getElementById(id);
      const r = el.getBoundingClientRect();
      return { shown: !el.hidden && r.width > 0, x0: Math.round(r.left), y0: Math.round(r.top), x1: Math.round(r.right), y1: Math.round(r.bottom) };
    };
    return { freeze: box('freeze'), jet: box('jet') };
  });
  // The buttons are round, so they are clear of each other when their circles are: the distance
  // between their middles more than the two radii.
  const mid = (b) => ({ x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, r: (b.x1 - b.x0) / 2 });
  const [a, b] = [mid(pads.freeze), mid(pads.jet)];
  const gap = Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r;
  check('on a phone the freeze button is shown while the coil is held, and is clear of the jet', pads.freeze.shown && pads.jet.shown && gap > 4, `${Math.round(gap)}px between their rims; ${JSON.stringify(pads)}`);
}
check('no errors on the console', tool.errors.length === 0, [...new Set(tool.errors)].slice(0, 4).join(' | '));
await tool.close();

// A press from a hover, as a player makes one: held six pixels over the pool, a tile deep, with the
// jet lit (and the tank kept full) for most of a second before the press and all the while after it,
// ten times along the pool. Frost newly made is hard (FROST.fresh in src/parts/frost.js): what each
// pulse froze stands whole under the flame until then, and the flame melts it after. Timed by the
// game's clock, at the page's own speed (1).
{
  console.log('-- a press from a hover');
  const t = await openLab({ levels: [{ from: 'tools/kinds/frost/scenes.mjs' }], kinds: { gauge: 'tools/kinds/ice/gauge.mjs' }, level: 'frostcheck', mode: gpu ? 'gpu' : 'soft' });
  // In the page, every frame: the player held where they are told, and once a new pulse has formed,
  // its cells and those under the feet as it formed, then how many stand at each step of the game.
  const fresh = await t.read(async () => {
    const f = (window.__hover = { pin: null, n: 0, u: null, under: 0, trail: [], last: -1 });
    const keep = () => {
      const g = sluice.game;
      if (f.pin) Object.assign(g.player, f.pin, { vx: 0, vy: 0, fuel: 1 });
      const u = g.byId.coil.pulses.at(-1);
      if (u && u.n > f.n && !f.u) {
        f.u = u;
        const p = g.player;
        f.under = 0;
        for (let cx = Math.floor(p.x / 2); cx <= Math.floor((p.x + 9.999) / 2); cx++) for (let cy = 0; cy < 256; cy++) if (g.mask[cy * 720 + cx] & 8) f.under++;
      }
      if (f.u && g.time !== f.last) f.trail.push([g.time - f.u.born, f.u.f.left]);
      f.last = g.time;
      requestAnimationFrame(keep);
    };
    keep();
    return (await import('/src/parts/frost.js')).FROST.fresh;
  });
  await t.teleport(ASIDE.pool.x, ASIDE.pool.y);
  await t.waitGame(4);
  const presses = [];
  for (let i = 0; i < 10; i++) {
    const at = { x: (AT.basin.x + 3) * TILE + i * 32, y: SURFACE - 6 - H };
    await t.read(() => (sluice.game.byId.coil.spent = []));
    await t.teleport(at.x, at.y);
    await t.read((at) => (window.__hover.pin = at), at);
    await t.hold({ jet: true });
    await t.waitGame(0.8);
    await t.read(() => Object.assign(window.__hover, { n: sluice.game.byId.coil.made, u: null, trail: [] }));
    await t.hold({ jet: true, freeze: true });
    await t.waitGame(0.1);
    await t.hold({ jet: true, freeze: false });
    await t.waitFor(() => !!window.__hover.u, 2);
    await t.waitFor(() => window.__hover.trail.at(-1)?.[0] >= window.__hover.u.f.fresh + 0.5, 3);
    // The pulse's cells as it formed, under the feet among them; how many stood at each step while it
    // was hard, and half a second after, the flame on it all the while.
    const p = await t.read((fresh) => {
      const { u, under, trail } = window.__hover;
      if (!u) return { total: 0, under: 0, hard: [], after: null };
      const hard = trail.filter(([a]) => a < fresh - 1e-6).map(([, left]) => left);
      return { total: u.f.total, under, hard, last: Math.max(...trail.filter(([a]) => a < fresh - 1e-6).map(([a]) => a)), after: trail.at(-1)[1] };
    }, fresh);
    await t.read(() => (window.__hover.pin = null));
    await t.hold({ jet: false });
    await t.waitGame(0.8);
    p.feet = (await t.read(() => sluice.game.player.y + 14)) - SURFACE;
    presses.push(p);
  }
  const whole = (p) => p.total > 0 && p.hard.length && p.last >= fresh - 0.1 && p.hard.every((n) => n === p.total);
  console.log(presses.map((p, i) => `   press ${i + 1}: ${p.total} cells (${p.under} under the feet), ${whole(p) ? 'all' : Math.min(...p.hard)} standing to ${f2(p.last)}s, ${p.after} half a second after; let go, the feet came to ${p.feet}px under the surface`).join('\n'));
  check(`pressed from a hover with the jet lit, every pulse stands whole under the flame for its first ${fresh}s`, presses.every(whole), presses.map((p) => `${p.total}`).join(', ') + ' cells');
  check('and the flame melts it after, as it melts any ice', presses.filter((p) => p.after < p.total).length >= 8, `${presses.filter((p) => p.after < p.total).length} of 10 melting half a second on`);

  // The press a player makes from a hover, and lets go of the jet as the ring shows: the jet has
  // blown a hole in the water under the feet, and the pulse bridges it, so they land on the frost
  // and stand, over the water and not down on the pool's bed (a tile, 8 pixels, under the surface).
  // Ten times held still six pixels up; then ten times from a real hover, the jet feathered as a
  // player does (lit while the feet are under six pixels up, let go while over) for a second before
  // the press and until the pulse forms. In the page, every frame: the player held or feathered,
  // which flame was lit as the press was taken, and the jet let go as the pulse forms.
  await t.read(() => {
    const f = (window.__let = { bob: null, pin: null, n: 0, lit: undefined });
    const keep = () => {
      const g = sluice.game;
      const c = g.byId.coil;
      if (f.pin) Object.assign(g.player, f.pin, { vx: 0, vy: 0, fuel: 1 });
      if (f.bob !== null) sluice.hold({ jet: g.player.y + 14 > f.bob });
      if (c.pending && f.lit === undefined) f.lit = c.pending.lit;
      if ((f.pin || f.bob !== null) && c.pulses.at(-1)?.n > f.n) {
        f.pin = null;
        f.bob = null;
        sluice.hold({ jet: false });
      }
      requestAnimationFrame(keep);
    };
    keep();
  });
  // Stood: on the ground as they came to rest and a second later, and never down near the bed,
  // which is a tile under the surface: the feet no more than half a tile under it.
  const stands = (p) => p.formed && p.ground && Math.max(p.landed, p.stood) <= 4;
  const letGo = async (bob) => {
    const out = [];
    for (let i = 0; i < 10; i++) {
      const at = { x: (AT.basin.x + 3) * TILE + i * 32, y: SURFACE - 6 - H };
      await t.read(() => (sluice.game.byId.coil.spent = []));
      await t.teleport(at.x, at.y);
      await t.read(([at, bob, surface]) => Object.assign(window.__let, { n: sluice.game.byId.coil.made, lit: undefined, pin: bob ? null : at, bob: bob ? surface - 6 : null }), [at, bob, SURFACE]);
      if (!bob) await t.hold({ jet: true });
      await t.waitGame(1);
      await t.hold({ freeze: true });
      await t.waitGame(0.1);
      await t.hold({ freeze: false });
      const formed = await t.waitFor(() => sluice.game.byId.coil.made > window.__let.n, 2);
      await t.read(() => Object.assign(window.__let, { pin: null, bob: null }));
      await t.hold({ jet: false });
      await t.waitGame(1.2);
      const landed = await t.read(() => ({ feet: sluice.game.player.y + 14, ground: sluice.game.player.onGround }));
      await t.waitGame(1);
      const stood = await t.read(() => ({ feet: sluice.game.player.y + 14, ground: sluice.game.player.onGround }));
      const u = await t.read(() => {
        const u = sluice.game.byId.coil.pulses.at(-1);
        return { total: u?.f.total ?? 0, dry: u?.dry ?? 0, lit: window.__let.lit };
      });
      out.push({ ...u, formed, landed: landed.feet - SURFACE, stood: stood.feet - SURFACE, ground: landed.ground && stood.ground });
    }
    console.log(out.map((p, i) => `   press ${i + 1}: ${p.formed ? `${p.total} cells (${p.dry} of them the bridge), the ${p.lit ?? 'flame off'} at the press` : 'nothing formed'}; the feet came to rest ${p.landed}px under the surface and were ${p.stood}px a second on: ${stands(p) ? 'stood' : 'did not stand'}`).join('\n'));
    return out;
  };
  const held = await letGo(false);
  check('pressed from a hover six pixels up with the jet lit, each press freezes 12 cells or more, bridging the hole, and the player lands on it and stands: ten in ten', held.every((p) => p.total >= 12 && p.dry > 0 && stands(p)), held.map((p) => `${p.total}`).join(', ') + ' cells');
  const bobbed = await letGo(true);
  console.log(`   from a feathered hover: ${bobbed.filter((p) => p.total >= 12).length} of 10 froze 12 cells or more, ${bobbed.filter(stands).length} of 10 stood on it, the jet lit at ${bobbed.filter((p) => p.lit === 'jet').length} of the presses`);
  check('no errors on the console, from a hover', t.errors.length === 0, [...new Set(t.errors)].slice(0, 4).join(' | '));
  await t.close();
}

// Frost reads as frost with the lens on, over the dark wall and over bright water alike: two
// slabs of it are stood for good (the frost part's `proof`, as tools/reach.mjs stands it), one in
// the air before the wall and one on the pool's surface beside the player, and every pixel of each
// is drawn within a little of what it is with the lens off (`?flat`), channel by channel: not lit
// as a wall is, lavender in the dark, nor washed out by the glow of the water beside it.
{
  console.log('-- seen through the lens');
  const x0 = AT.basin.x * TILE;
  const slabs = { air: { x: x0 + 40, y: SURFACE - 90, w: 60, h: 24 }, pool: { x: x0 + 16, y: SURFACE - 6, w: 120, h: 10 } };
  // One picture of each, taken at two different moments, kept 64 to 100% of the slab in the dark
  // and 39 to 91% of the one on the water from run to run, on either adapter. Most of that was the
  // camera, below; the rest is the water behind the frost and the lamps' shafts, which move from
  // frame to frame. So there are several pictures of each, a third of a second of the game's clock
  // apart, and each pixel is taken as the middle of what it was across them.
  const FRAMES = 5;
  const looks = {};
  for (const flat of [false, true]) {
    const t = await openLab({ levels: [{ from: 'tools/kinds/frost/scenes.mjs' }], kinds: { gauge: 'tools/kinds/ice/gauge.mjs' }, level: 'frostcheck', mode: gpu ? 'gpu' : 'soft', query: flat ? 'flat' : '' });
    await t.waitGame(4);
    // The gate in the vessel's room twitches as the vessel leaks, and a gate being hauled open
    // trembles the screen, by a pixel this way or that from one frame to the next. The camera is
    // read beside each picture and not in it, so a picture a pixel off the camera read with it
    // compares each pixel of the frost with its neighbour's (89% of one slab and 64% of it, in two
    // pictures of the same moment a frame apart, on the GPU). The tremble is the camera's knob, as
    // the tuning panel has it, and is held at nothing here, which nothing in the frost depends on.
    await t.read(async () => ((await import('/src/camera.js')).CAM.shakePixels = 0));
    await t.read(async (slabs) => {
      const coil = sluice.game.byId.coil;
      coil.proof = Object.values(slabs);
      (await import('/src/parts/index.js')).frost.work(coil);
    }, slabs);
    await t.teleport(x0 + 4, SURFACE - 40);
    await t.waitGame(1.5);
    // The camera still easing onto the player moves the picture too: it is waited for to stand
    // still for half a second of the game, and a picture is kept only if the camera is where it
    // was read on both sides of it.
    await t.read(() => (window.__view = { at: JSON.stringify(sluice.camera.view()), since: sluice.game.time }));
    const still = await t.waitFor(() => {
      const v = JSON.stringify(sluice.camera.view());
      if (v !== window.__view.at) window.__view = { at: v, since: sluice.game.time };
      return sluice.game.time - window.__view.since >= 0.5;
    }, 6);
    const frames = [];
    for (let i = 0; frames.length < FRAMES && i < FRAMES * 3; i++) {
      const cam = await t.read(() => sluice.camera.view());
      const png = readPng(await t.page.screenshot());
      const after = await t.read(() => sluice.camera.view());
      if (cam.x === after.x && cam.y === after.y) frames.push({ cam, png });
      await t.waitGame(0.33);
    }
    looks[flat ? 'off' : 'on'] = frames;
    if (shots) await t.shot(`${shots}/lens-${flat ? 'off' : 'on'}-${tag}.png`);
    check(`the lens ${flat ? 'off' : 'on'}, the camera stood still for ${FRAMES} pictures of the frost`, still && frames.length === FRAMES, `${frames.length} pictures with the camera still`);
    check(`no errors on the console, the lens ${flat ? 'off' : 'on'}`, t.errors.length === 0, [...new Set(t.errors)].slice(0, 4).join(' | '));
    await t.close();
  }
  const one = ({ cam, png }, x, y) => {
    const k = png.width / 480;
    const o = (Math.floor((y - cam.y) * k + k / 2) * png.width + Math.floor((x - cam.x) * k + k / 2)) * 4;
    return [png.rgba[o], png.rgba[o + 1], png.rgba[o + 2]];
  };
  // A pixel of the level as the middle of what it was in each picture, channel by channel.
  const pixel = (frames, x, y) => {
    const seen = frames.map((f) => one(f, x, y));
    return [0, 1, 2].map((c) => seen.map((p) => p[c]).sort((a, b) => a - b)[Math.floor(seen.length / 2)]);
  };
  const kept = (b) => {
    let n = 0;
    let near = 0;
    for (let y = b.y + 1; y < b.y + b.h - 1; y++)
      for (let x = b.x + 1; x < b.x + b.w - 1; x++) {
        const on = pixel(looks.on, x, y);
        const off = pixel(looks.off, x, y);
        const ratios = [0, 1, 2].filter((c) => off[c] > 40).map((c) => on[c] / off[c]);
        if (!ratios.length) continue;
        n++;
        if (ratios.every((r) => r >= 0.6 && r <= 1.2)) near++;
      }
    return near / n;
  };
  // Not every pixel: a lamp's shaft is lit air in front of the frost, and its dust makes a scatter
  // of pixels brighter than the frost is drawn, which stays from frame to frame; and the water
  // behind the slab on the pool shows through it. Measured so, the five pictures each and the
  // tremble held still, the slab in the dark kept 89 to 100% in 12 runs on the GPU and 100% in 3 on
  // the CPU adapter, and the slab on the water 77 to 84% and 79 to 80%. The old lens, which lit ice
  // as a wall and let the water's glow over it, kept 67% and 27 to 28%, on both. The bars sit
  // between: 80% (it was 85%, four points from the lowest good run) and 65%.
  const air = kept(slabs.air);
  const pool = kept(slabs.pool);
  check('with the lens on, frost in the dark is drawn as it is with the lens off, pixel by pixel', air >= 0.8, `${Math.round(air * 100)}% of its pixels within a little of the lens off`);
  check('and frost on bright water is not washed out by its glow', pool >= 0.65, `${Math.round(pool * 100)}% of its pixels within a little of the lens off`);
}
console.log(failed ? `\n${failed} failed` : '\nthe freeze tool holds with the real liquid');
process.exit(failed ? 1 : 0);
