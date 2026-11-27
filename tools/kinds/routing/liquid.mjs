// The routing kinds with the real liquid, on the made-up routing level (level.js beside this)
// served to the page for the length of the check. A tank that never runs dry pours onto a flap at
// a fork: with the lever off it fills the right basin, thrown on it fills the left and the right
// one empties, and thrown off again it is the right once more. Meanwhile a second tank pours into
// a tipper, which fills, throws across the gap beyond its ledge onto a row of gauges, and fills
// again, and the throw is measured: where across the gauges each throw lands.
//
//   node tools/kinds/routing/liquid.mjs                on Chromium's CPU adapter (some five minutes)
//   node tools/kinds/routing/liquid.mjs --gpu          on the machine's GPU (about a minute)
//   node tools/kinds/routing/liquid.mjs --shots dir    and pictures of each kind in each state
//   --size 844x390 --phone                             the window, and a touch device, for the pictures
//
// It is not in `npm run check`, which is Node only: it opens a browser and runs the liquid.
import '../../steady.mjs';
import { mkdirSync } from 'node:fs';
import { openLab } from '../lab.js';
import { AT } from './level.js';

const arg = (name, fallback = null) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? fallback : (process.argv[i + 1] ?? '');
};
const gpu = process.argv.includes('--gpu');
const shots = arg('--shots');
// How many throws of the tipper are counted (five; --throws 10 for the count of ten, by hand).
const THROWS = Number(arg('--throws', '5'));
const [width, height] = arg('--size', '960x540').split('x').map(Number);
const phone = process.argv.includes('--phone');
if (shots) mkdirSync(shots, { recursive: true });

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

const tool = await openLab({ levels: [{ from: 'tools/kinds/routing/level.js' }], level: 'routing', mode: gpu ? 'gpu' : 'soft', viewport: { width, height }, context: phone ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {} });
const { read, teleport, hold, waitGame, waitFor } = tool;
const shot = async (name) => shots && tool.shot(`${shots}/${name}.png`);
console.log(`-- on the ${gpu ? 'GPU' : 'CPU adapter'}, ${await read(() => sluice.particles)} particles`);

// Every step of the game, what the basins, the tipper and the gauges read, kept in the page.
await read(() => {
  window.__routing = [];
  let last = -1;
  const keep = () => {
    const g = sluice.game;
    if (g.time !== last) {
      last = g.time;
      const s = sluice.sensors;
      const at = (id) => s[g.byId[id].slot * 4];
      const t = g.byId.tipper;
      window.__routing.push({ t: g.time, L: at('basinL'), R: at('basinR'), at: t.at, state: t.state, fill: at('tipper'), g: g.parts.filter((p) => p.id.startsWith('gauge')).map((p) => s[p.slot * 4]) });
    }
    requestAnimationFrame(keep);
  };
  keep();
});
// The basins' readings over the last second of the game's clock.
const lately = () =>
  read(() => {
    const r = window.__routing;
    const t = r.at(-1)?.t ?? 0;
    const last = r.filter((s) => s.t > t - 1);
    const mean = (k) => last.reduce((n, s) => n + s[k], 0) / Math.max(1, last.length);
    return { L: mean('L'), R: mean('R') };
  });
// Where the player waits out of the way: on the floor between the fork and the tipper's ledge.
const aside = () => teleport(60 * 8, 56 * 8 - 14);
// Throws the lever as a player does: put beside it, and walked into it with the controls.
async function throwLever() {
  const was = await read(() => (window.__was = sluice.game.byId.route.on));
  await teleport(AT.route.x * 8 - 14, 56 * 8 - 14);
  await hold({ right: true });
  const thrown = await waitFor(() => sluice.game.byId.route.on !== window.__was, 3);
  await hold({ right: false });
  await aside();
  return { thrown, now: await read(() => sluice.game.byId.route.on), was };
}
await aside();

// The basin a stream is sent to is full and the other all but empty: the open one reads more than
// OPEN particles over a second, and the shut one fewer than SHUT.
const OPEN = 100;
const SHUT = 40;
await read(([o, s]) => ((window.__open = o), (window.__shut = s)), [OPEN, SHUT]);
async function sentTo(side, seconds) {
  const other = side === 'L' ? 'R' : 'L';
  await read(([a, b]) => ((window.__side = a), (window.__other = b)), [side, other]);
  const ok = await waitFor(() => {
    const r = window.__routing;
    const t = r.at(-1)?.t ?? 0;
    const last = r.filter((s) => s.t > t - 1);
    const mean = (k) => last.reduce((n, s) => n + s[k], 0) / Math.max(1, last.length);
    // A second's worth of the game's clock recorded, however many frames that was: the CPU adapter
    // draws as few as twenty a second of the game (three steps a frame), the GPU sixty.
    return last.length > 1 && t - last[0].t >= 0.9 && mean(window.__side) > window.__open && mean(window.__other) < window.__shut;
  }, seconds);
  return { ok, ...(await lately()), side, other };
}

console.log('-- the flap at the fork');
const first = await sentTo('R', 30);
const say = (r) => `left ${Math.round(r.L)}, right ${Math.round(r.R)} over the last second`;
check('the lever off, the flap shuts the left mouth and the stream fills the right basin', first.ok, say(first));
if (shots) {
  await teleport(30 * 8 + 4, 19 * 8 - 14);
  await waitGame(0.6);
  await shot('flap-off');
}
const one = await throwLever();
check('walked into, the lever is thrown on', one.thrown && one.now === true);
if (shots) {
  await teleport(30 * 8 + 4, 19 * 8 - 14);
  await read(() => {
    sluice.game.byId.route.out = 0;
    sluice.game.byId.route.on = false;
  });
  await waitGame(0.5);
  await read(() => {
    sluice.game.byId.route.out = 1;
    sluice.game.byId.route.on = true;
  });
  for (let i = 0; i < 4; i++) {
    await shot(`flap-swing-${i}`);
    await waitGame(0.1);
  }
  await waitGame(1);
  await shot('flap-on');
  await aside();
}
const second = await sentTo('L', 30);
check('thrown on, the flap shuts the right mouth: the left basin fills and the right one empties', second.ok, say(second));
const two = await throwLever();
check('walked into again, it is thrown off', two.thrown && two.now === false);
const third = await sentTo('R', 30);
check('and the same returning stream is sent back to the right basin', third.ok, say(third));
const flap = await read(() => ({ at: sluice.game.byId.flap.at, held: sluice.game.byId.flap.held }));
check('the flap is home and was never kept from its swing', flap.at === 0 && !flap.held);

console.log('-- the tipper');
// Five throws, each with the three seconds after it in which it lands.
// A string, not a function: waitFor runs it in the page, where THROWS is not.
await waitFor(`sluice.log.filter((e) => e.type === 'tip' && e.id === 'tipper').length >= ${THROWS}`, 12 * THROWS);
await waitGame(3.5);
const rec = await read(() => window.__routing.map((s) => ({ t: s.t, at: s.at, state: s.state, fill: s.fill, g: s.g })));
const need = await read(() => sluice.game.byId.tipper.need);
const log = await read(() => sluice.log.filter((e) => e.id === 'tipper').map((e) => ({ type: e.type, x: e.x })));
// When each throw began: the step it went past its leans.
const tips = [];
for (let i = 1; i < rec.length; i++) if (rec[i].at > 2 && rec[i - 1].at <= 2) tips.push(i);
const backs = [];
for (let i = 1; i < rec.length; i++) if (rec[i].state === 'settle' && rec[i - 1].state === 'back') backs.push(i);
const span = (rec.at(-1).t - rec[0].t).toFixed(0);
check('it fills, throws and fills again, over and over', tips.length >= 3 && backs.length >= tips.length - 1, `${tips.length} throws in ${span}s, every ${tips.slice(1).map((i, k) => (rec[i].t - rec[tips[k]].t).toFixed(1)).join(', ')}s`);
const alternate = log.filter((e) => e.type === 'tip' || e.type === 'tipBack').every((e, i) => e.type === (i % 2 ? 'tipBack' : 'tip'));
check('each throw is one tip and one return, never two on a fill', alternate && log.filter((e) => e.type === 'tip').length >= tips.length);
// Where each throw lands: what each gauge counted over the three seconds from the throw, as a
// share of all of them. Gauge i is tiles 2i to 2i + 2 out from the pivot, five below it.
const G = AT.gauges;
// Each frame's reading is weighed by the game's time it stood for, so that what a throw held is
// particle-seconds and not a count of frames: the same throw read 413 to 588 on the CPU adapter,
// which draws a third of the GPU's frames, and 1255 to 1739 on the GPU, summed frame by frame.
const shares = tips.map((i) => {
  const sum = Array(G.n).fill(0);
  for (let j = 1; j < rec.length; j++) {
    const s = rec[j];
    if (s.t >= rec[i].t && s.t < rec[i].t + 3) s.g.forEach((v, k) => (sum[k] += v * (s.t - rec[j - 1].t)));
  }
  const all = sum.reduce((a, b) => a + b, 0);
  return { all, share: sum.map((v) => v / Math.max(1, all)) };
});
const out = (lo, hi) => (s) => s.share.slice(lo / G.gauge, hi / G.gauge).reduce((a, b) => a + b, 0);
const landed = shares.filter((s, k) => rec.at(-1).t - rec[tips[k]].t >= 3);
// K_BUG=pivot (by hand, for seeing the bar fail): the last throw is read as if it had dropped half its water at the pivot.
if (process.env.K_BUG === 'pivot' && landed.length) {
  const last = landed.at(-1).share;
  const half = last.map((v) => v / 2);
  half[0] += 0.5;
  landed[landed.length - 1] = { ...landed.at(-1), share: half };
}
const gap = landed.map(out(0, 4));
const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const bulk = landed.map(out(6, 12));
const peak = landed.map((s) => s.share.indexOf(Math.max(...s.share)) * G.gauge);
for (const [k, s] of landed.entries()) console.log(`     throw ${k + 1}: ${s.share.map((v) => String(Math.round(v * 100)).padStart(3)).join('')}  (% at 0-2, 2-4 ... 26-28 tiles out)`);
// A throw that carries anything held about 20 particle-seconds on the gauges or more, on both
// adapters (the readings above, at sixty and twenty frames a second).
// How much of a throw falls in the first four tiles past the pivot is the liquid's to say, and it is a spread, not a number: counted alone on the GPU
// on 2026-11-27, 20 runs of five throws read 12 for the first throw, 6 to 9 the second, 11 to 17 the third, 11 to 12 the fourth and 8 to 17 the fifth (and one run of ten throws
// 12, 6, 17, 11, 9, 8, 16, 11, 10, 6), so the fifth is the tail of the same spread and not another thing (the third read 17 in 17 of the 20). The bar was each throw under a fifth, which
// the fifth stood over in two landing runs (21); it is now
// the median of the throws under 15 per cent, with no throw over 30: a throw that drops half its water at the pivot reads 50 or more, and fails the worst case alone.
const GAP = { median: 0.15, worst: 0.3 };
check(
  `every throw carries, and the first four tiles past the pivot take under ${GAP.median * 100} per cent of it by the median of the throws, and ${GAP.worst * 100} per cent of none`,
  landed.length >= 4 && landed.every((s) => s.all > 5) && median(gap) < GAP.median && gap.every((v) => v < GAP.worst),
  `median ${Math.round(median(gap) * 100)}%; each ${gap.map((v) => `${Math.round(v * 100)}%`).join(' ')}`
);
// Where a throw lands is the liquid's to say, and one throw in a dozen runs has landed a little
// short (36% six to twelve tiles out, once): the throws are held to it by their median, which one
// throw out of the way does not move.
check('the most of a throw lands six to twelve tiles out, and two fifths or more of it there, by the median of the throws', median(peak) >= 6 && median(peak) < 12 && median(bulk) >= 0.4, `median ${Math.round(median(bulk) * 100)}% at ${median(peak)} tiles out; each ${bulk.map((v) => `${Math.round(v * 100)}%`).join(' ')}, the most at ${peak.join(', ')} tiles out`);
if (shots) {
  await teleport(101 * 8, AT.ledge * 8 - 14);
  await waitFor(() => sluice.game.byId.tipper.state === 'settle', 12);
  await waitFor(() => sluice.game.byId.tipper.at === 1, 12);
  await shot('tipper-lean-1');
  await waitFor(() => sluice.game.byId.tipper.at === 2, 12);
  await shot('tipper-lean-2');
  await waitFor(() => sluice.game.byId.tipper.at >= 3, 12);
  for (let i = 0; i < 6; i++) {
    await shot(`tipper-over-${i}`);
    await waitGame(0.08);
  }
  await waitFor(() => sluice.game.byId.tipper.state === 'back', 4);
  for (let i = 0; i < 3; i++) {
    await shot(`tipper-back-${i}`);
    await waitGame(0.2);
  }
  await teleport(AT.route.x * 8 - 30, 56 * 8 - 14);
  await waitGame(0.5);
  await shot(`lever-${(await read(() => sluice.game.byId.route.on)) ? 'on' : 'off'}`);
}
check('no errors on the console', tool.errors.length === 0, [...new Set(tool.errors)].slice(0, 4).join(' | '));
console.log(`     the tipper tips at ${need} particles; its throws held ${landed.map((s) => s.all.toFixed(1)).join(', ')} particle-seconds on the gauges`);
await tool.close();
console.log(failed ? `\n${failed} failed` : '\nthe routing kinds hold with the real liquid');
process.exit(failed ? 1 : 0);
