// The scales' own check on the real liquid, in the made-up levels of tools/kinds/scales/level.js
// served to the page for the length of the check (tools/kinds/lab.js). The game is driven through
// the test API; a tank is opened by setting the `out` of the lamp it is wired from, which nothing
// else sets. Every particle is counted before and after each pour, and every quarter of a second
// while the pans move, with how many lie in a cell the mask has solid.
//
//   the pour   a tank poured into the left pan brings it down and the right pan up by as much, and
//              they stop, all the water in the pan; a player under the left pan as it comes down
//              is never inside it and walks out from under it; restarted, all is as it was; a
//              player on the right pan rides it up to a ledge out of the jetpack's reach and steps
//              off; a second tank poured into the right pan brings them back towards level by what
//              the difference says; and swung to and fro at faster and faster speeds, what is
//              thrown out of the pans is counted
//   the leak   a pan that leaks lightens and the scales come back to level in a stated time
//
//   node tools/kinds/scales/liquid.mjs              on Chromium's CPU adapter, at real time
//   node tools/kinds/scales/liquid.mjs --gpu        on the machine's GPU, at four times speed
//   --speed N                                       the game that many times real time
//   --only pour|leak                                one of the two
//   --shots dir                                     a picture at each moment worth seeing, at 960x540
//   --debug                                         the scales and the player through the ride and
//                                                   the leak, and where water thrown out lies, by tile
//   K_BUG=near                                      the check's old fault put back: the swings driven by a need 15
//                                                   under what the scales read apart, which must fail
//
// What the pans do to their water: lowered, nothing. Raised, each cell a floor rises into water puts
// that row of water a cell higher at once (the liquid's rule for a solid that moves onto a
// particle, in src/liquid.js), and the jolt throws water up; lifted a cell at a time, slowly, much of
// it goes over the rim. So a pan holding water is lifted only in strides, at T.scalesSpeed, which is
// what threw out least here, and the swings below say how much at a quarter, a half and twice it.
//
// Each speed swings the same water: the game and every particle are kept before the first swing and put
// back before each speed (`sluice.kept`, as a play begun at a stage is). Swung one after another on what
// the one before left, as they were until 2026-12-05, the slow speeds, which throw out a tenth to a fifth,
// left the pans reading a difference near the `need` the swings are driven by, and from there the scales
// do not swing: they hunt a cell or two at a time about where the weights say, or creep the last cells to
// the stop, which is what threw out a twentieth to a sixth at the tuning's speed in one run in eight on
// the GPU and three in eleven on the CPU adapter (CLAUDE.md, _What is not held_). So the swings' need is one
// the pans read twice apart or more (`SWING`), and the check says whether each swing was one.
//
// It is not in `npm run check`, which is Node only; `npm run full` runs it.
import '../../steady.mjs';
import { mkdirSync } from 'node:fs';
import { openLab } from '../lab.js';
import { putBack } from '../../kept/keep.js';
import { SPEED } from '../../browser.mjs';
import { POUR, LEAK } from './level.js';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const mode = process.argv.includes('--gpu') ? 'gpu' : 'soft';
const speed = Number(arg('--speed') ?? (mode === 'gpu' ? SPEED : 1));
const only = arg('--only');
const shots = arg('--shots');
if (shots) mkdirSync(shots, { recursive: true });
const TILE = 8;
const PH = 14;
// The speed the pans go at, in pixels a second, as T.scalesSpeed has it (read from the page).
let SPEED_PX = 0;
let STRIDE = 0;

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const f1 = (v) => v.toFixed(1);

async function stage(id) {
  const t = await openLab({ levels: [{ from: 'tools/kinds/scales/level.js', name: 'LABS' }], level: id, mode, speed });
  t.shoot = async (name) => shots && (await t.shot(`${shots}/${name}-${mode}.png`));
  t.player = () => t.read(() => ({ ...sluice.game.player }));
  t.sc = () => t.read(() => ({ ...sluice.game.byId.scales, weight: [...sluice.game.byId.scales.weight] }));
  t.lamp = (id, on) => t.read(([id, on]) => (sluice.game.byId[id].out = on ? 1 : 0), [id, on]);
  // Every particle, counted in the page: alive, waiting to come back and gone for good; those alive
  // in each pan's inside where it is now, in each tank's inside, and in a cell the game's mask has
  // solid to water (in a wall, a floor, a shut plug).
  t.tally = (boxes) =>
    t.read(async (boxes) => {
      const f = await window.__liquid.readParticles();
      const g = sluice.game;
      const s = g.byId.scales;
      const pan = (i) => {
        const p = s.pans[i];
        const y = p.rim * 8 + (i === 0 ? s.dy : -s.dy);
        return [(p.x + 1) * 8, y, (p.x + 1 + s.pan.w) * 8, y + s.pan.h * 8];
      };
      const all = { pans: [pan(0), pan(1)], ...boxes };
      const n = { total: 0, alive: 0, waiting: 0, gone: 0, solid: 0, pansAbove: 0 };
      for (const k of Object.keys(all)) n[k] = 0;
      n.pans = [0, 0];
      for (let i = 0; i < f.length; i += 6) {
        const x = f[i];
        const y = f[i + 1];
        const tag = f[i + 5];
        n.total++;
        if (tag < -0.5) n.waiting++;
        else if (tag < 0.5) n.gone++;
        else {
          n.alive++;
          if (g.mask[Math.floor(y / 2) * 720 + Math.floor(x / 2)] & 1) n.solid++;
          const inside = (b) => x >= b[0] && x < b[2] && y >= b[1] && y < b[3];
          all.pans.forEach((b, j) => inside(b) && n.pans[j]++);
          // Just over a pan's rim, a tile high, where water slopped up is before it falls out.
          all.pans.forEach((b) => x >= b[0] - 8 && x < b[2] + 8 && y >= b[1] - 8 && y < b[1] && n.pansAbove++);
          for (const [k, b] of Object.entries(boxes)) if (inside(b)) n[k]++;
        }
      }
      n.elsewhere = n.alive - n.pans[0] - n.pans[1] - Object.keys(boxes).reduce((a, k) => a + n[k], 0);
      return n;
    }, boxes);
  // Notes every frame of the game's clock: the scales and the player, whether the player is inside
  // anything solid, and holds the player at a place while `pin` is set.
  await t.read(() => {
    const r = (window.__sc = { pin: null, rec: [], last: -1, on: true });
    const look = async () => {
      const { hits } = await import('/src/game.js');
      const each = () => {
        if (window.__sc !== r) return;
        const g = sluice.game;
        if (r.pin) Object.assign(g.player, r.pin, { vx: 0, vy: 0 });
        if (g.time !== r.last) {
          r.last = g.time;
          const p = g.player;
          const s = g.byId.scales;
          r.rec.push({ t: g.time, dy: s.dy, tilt: s.tilt, x: p.x, y: p.y, ground: p.onGround, inside: hits(g, p.x, p.y) });
          if (r.rec.length > 20000) r.rec.splice(0, 5000);
        }
        requestAnimationFrame(each);
      };
      each();
    };
    look();
  });
  // The game and every particle as they stand, as tools/kept/keep.js keeps a play's stage, for `putBack`.
  t.keep = async () => {
    await t.read(() => sluice.pause());
    try {
      return await t.read(async () => {
        const { toBase64 } = await import('/tools/kept/page.js');
        const snapshot = await sluice.snapshot(true);
        const k = await sluice.kept.take();
        return { snapshot, ...k, particles: toBase64(k.particles), sensors: [...k.sensors], seen: [...k.seen], log: JSON.parse(JSON.stringify(sluice.log)), held: sluice.held, weighed: [...sluice.game.byId.scales.weight] };
      });
    } finally {
      await t.read(() => sluice.resume());
    }
  };
  // Put back, with the recorder's notes begun again, since the game's clock has gone back.
  t.put = async (kept) => {
    const back = await putBack(t, kept);
    await t.read(() => {
      window.__sc.rec = [];
      window.__sc.last = -1;
    });
    return back;
  };
  t.restart = async () => {
    await t.read(() => {
      sluice.restart();
      window.__sc.rec = [];
      window.__sc.last = -1;
    });
  };
  // Where the particles alive outside the pans and the boxes are, by tile, for whoever must find out why.
  t.strays = (boxes) =>
    t.read((boxes) => {
      return window.__liquid.readParticles().then((f) => {
        const s = sluice.game.byId.scales;
        const pans = s.pans.map((p, i) => {
          const y = p.rim * 8 + (i === 0 ? s.dy : -s.dy);
          return [(p.x + 1) * 8, y, (p.x + 1 + s.pan.w) * 8, y + s.pan.h * 8];
        });
        const all = [...pans, ...Object.values(boxes)];
        const at = {};
        for (let i = 0; i < f.length; i += 6) {
          const x = f[i];
          const y = f[i + 1];
          if (f[i + 5] < 0.5 || all.some((b) => x >= b[0] && x < b[2] && y >= b[1] && y < b[3])) continue;
          const k = `${Math.floor(x / 8)},${Math.floor(y / 8)}`;
          at[k] = (at[k] ?? 0) + 1;
        }
        return Object.entries(at).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => `${k}:${n}`).join(' ');
      });
    }, boxes);
  t.notes = (from = 0) => t.read((from) => window.__sc.rec.filter((n) => n.t >= from), from);
  t.pin = (at) => t.read((at) => (window.__sc.pin = at), at);
  t.time = () => t.read(() => sluice.game.time);
  SPEED_PX = await t.read(() => sluice.tuning.scalesSpeed);
  STRIDE = await t.read(() => sluice.tuning.scalesStride);
  return t;
}

// Counts every quarter second of the game while `until` is not yet true in the page, or `most`
// seconds have gone, and gives back the most particles seen at once in a solid cell, and the last tally.
async function watch(t, boxes, until, most) {
  const end = (await t.time()) + most;
  let solid = 0;
  let looks = 0;
  let last = null;
  while ((await t.time()) < end) {
    last = await t.tally(boxes);
    solid = Math.max(solid, last.solid);
    looks++;
    if (await t.read(until)) break;
    await t.waitGame(0.25);
  }
  return { solid, looks, last, done: await t.read(until) };
}

// The most particles a look may find in a solid cell while a pan moves. As a floor rises a cell
// into water, the game's mask has the floor in that row before the liquid's next substep puts the
// water in it a cell higher (the liquid's own rule for a solid that moves onto a particle), and a
// look between the two finds that row's water in the floor. The liquid runs up to twelve steps
// behind the game on the CPU adapter, in which a pan at 40 pixels a second rises four cells: so
// five rows of a pan's floor's worth, each half as dense again as water at rest. It is never found
// there once the pans stop, which is held at every still look.
const rowOf = (pan) => 5 * pan.w * 4 * 2 * 1.5;

// The need the swings are driven by, and how many times it the scales must read the pans apart for a swing
// to be one. Within about 45 particles of their need the scales do not swing, they hunt (the header says
// what that did): counted on one kept fill reading 323 apart, a need of 280 or less threw out 13 of 873 at
// the most and 300 threw out 36 to 140; and a swing at a quarter of the tuning's speed takes a hundred or so
// out of the fuller pan before the swing back. The pour leaves the pans reading 254 to 310 apart at full tilt
// (20 runs on the GPU).
const SWING = { need: 80, clear: 2 };

// What a pan's tilt should be for the water counted in each pan, as the rule has it.
const tiltFor = (l, r, need) => Math.max(0, Math.min(1, 0.5 - (l - r) / (2 * need)));
const dropFor = (travel, tilt) => Math.round(((1 - 2 * tilt) * travel * TILE) / 2) * 2;

async function pour() {
  console.log(`-- the pour, on the ${mode === 'gpu' ? 'GPU' : 'CPU adapter'} at ${speed} times real time`);
  const t = await stage('scales-pour');
  const S = POUR.scales;
  const travel = S.travel * TILE;
  // A tank's inside, and two tiles over it, where water laid denser than at rest stands at first.
  const tank = (a) => [(a[0] + 1) * TILE, (a[1] - 1) * TILE, a[2] * TILE, a[3] * TILE];
  const boxes = { tankL: tank(POUR.tankL), tankR: tank(POUR.tankR) };
  await t.waitGame(2);
  const at0 = await t.tally(boxes);
  console.log(`     ${at0.total} particles: ${at0.tankL} in the left tank, ${at0.tankR} in the right, ${at0.elsewhere} elsewhere, ${at0.gone} gone`);
  check('laid, every particle is in its tank and none is in a solid', at0.tankL + at0.tankR === at0.total && at0.solid === 0 && at0.gone === 0, `${at0.tankL} + ${at0.tankR} of ${at0.total}`);
  const floor = 56 * TILE;
  // Under the left pan, on the floor of its pit: the pan at its lowest would come down to a tile
  // over the floor, through the player's head, so it must wait over them.
  await t.teleport(11 * TILE, floor - PH);
  await t.waitGame(0.5);
  await t.shoot('scales-level');
  const t0 = await t.time();
  await t.lamp('leverL', true);
  const under = await watch(t, boxes, () => sluice.game.byId.scales.dy > 60 && sluice.game.byId.scales.moving === false, 30);
  await t.waitGame(1.5);
  const held = await t.notes(t0);
  const waits = await t.sc();
  const p = await t.player();
  const bottom = POUR.rim * TILE + waits.dy + (S.pan.h + 1) * TILE;
  check('a player under the left pan coming down is never inside it, and it waits over their head', held.every((n) => !n.inside) && bottom <= p.y && p.y - bottom <= 4 && waits.dy < travel, `inside on ${held.filter((n) => n.inside).length} of ${held.length} frames; it waits ${f1(p.y - bottom)}px over their head, ${waits.dy}px down`);
  await t.shoot('scales-waiting');
  // They are not held: they walk out to the pocket at the left, and it goes on down to its stop.
  await t.hold({ left: true });
  await t.waitGame(0.8);
  await t.hold({ left: false });
  const out = await t.player();
  const down = await watch(t, boxes, () => sluice.game.byId.scales.tilt === 0, 25);
  const free = await t.notes(t0);
  check('they are not held: they walk out from under it, and it goes on down to its stop', out.x + 10 < POUR.left.x0 * TILE && down.done && free.every((n) => !n.inside), `out to x ${f1(out.x)}, the pan's outside from ${POUR.left.x0 * TILE}; ${down.done ? 'at its stop' : 'not at its stop'}`);
  // It stops; the pans are where the mask has them, the left down by as much as the right is up.
  await t.waitGame(4);
  const still = await t.notes((await t.time()) - 3);
  const tops = await t.read(([l, r, rim]) => {
    const top = (tx) => {
      const base = sluice.game.level.base;
      for (let cy = 0; cy < 256; cy++) if (sluice.game.mask[cy * 720 + tx * 4 + 1] & 2 && !(base[cy * 720 + tx * 4 + 1] & 2)) return cy * 2;
      return null;
    };
    return { l: top(l) - rim, r: rim - top(r) };
  }, [POUR.left.x0, POUR.right.x1, POUR.rim * TILE]);
  const after = await t.tally(boxes);
  const atL = after.pans[0];
  check(`a tank poured into the left pan brings it down ${travel} pixels, all its travel, and the right up by as much, to within a pixel`, tops.l === travel && Math.abs(tops.r - tops.l) <= 1, `the left pan's rim ${tops.l}px down, the right's ${tops.r}px up, by the mask`);
  check('and they stop: neither moves in three seconds', still.every((n) => n.dy === still[0].dy) && still.length > 10, `${new Set(still.map((n) => n.dy)).size} places in ${still.length} frames`);
  check(
    'the water poured is in the pan, but for a film left in the tank and what has dried to come back to it; none is lost, and none is in a solid',
    after.gone === 0 && after.total === at0.total && atL >= at0.tankL * 0.9 && after.solid === 0 && Math.max(under.solid, down.solid) <= rowOf(S.pan),
    `${at0.tankL} poured: ${atL} in the left pan, ${after.tankL} in the tank, ${after.waiting} waiting, ${after.elsewhere} elsewhere, ${after.gone} gone; ${after.total} in all; in a solid at most ${Math.max(under.solid, down.solid)} at once over ${under.looks + down.looks} looks`,
  );
  console.log(`     moving, the most over a pan's rim at once was ${Math.max(under.last.pansAbove, down.last.pansAbove)} at the last look; ${after.elsewhere} outside the pans and tanks once still`);
  await t.shoot('scales-left-down');

  // Restarted, everything is as it was.
  await t.restart();
  await t.waitGame(2);
  const again = await t.tally(boxes);
  const fresh = await t.sc();
  const me = await t.player();
  const lamps = await t.read(() => [sluice.game.byId.leverL.out, sluice.game.byId.tankL.open, sluice.game.byId.tankR.open]);
  check('a restart puts everything back: the scales level, the tanks shut and full, the player at the start', fresh.tilt === 0.5 && fresh.dy === 0 && fresh.out === 0.5 && again.tankL === at0.tankL && again.tankR === at0.tankR && again.total === at0.total && lamps.every((v) => !v) && Math.abs(me.x - 55 * TILE) < 1, `tilt ${fresh.tilt}, ${again.tankL} and ${again.tankR} in the tanks of ${again.total}, lamp ${lamps[0]}, player at ${f1(me.x)}`);

  // The ride: on the right pan's rim at level, the left pan filled under them.
  const rimX = POUR.right.x1 * TILE + TILE - 1 - 10;
  await t.teleport(rimX, POUR.rim * TILE - PH);
  await t.waitGame(1.5);
  const r0 = await t.time();
  const settled = await t.sc();
  await t.lamp('leverL', true);
  const ride = await watch(t, boxes, () => sluice.game.byId.scales.tilt === 0, 40);
  const rode = await t.notes(r0);
  const offRim = rode.filter((n) => Math.abs(n.y + PH - (POUR.rim * TILE - n.dy)) > 2.01).length;
  if (process.argv.includes('--debug')) console.log(rode.filter((n, i) => i % 25 === 0).map((n) => `${f1(n.t)}:${n.dy}/${f1(n.y + PH)}/${f1(n.x)}${n.ground ? 'g' : ''}`).join(' '));
  await t.shoot('scales-riding');
  check('stepping onto the right pan at level settles it by what the player weighs, and no more', settled.dy < 0 && settled.dy >= dropFor(S.travel, tiltFor(0, 50, S.need)) - 2, `${-settled.dy}px under level`);
  check('the player on the right pan rides it all the way up, on its rim, never inside it', ride.done && rode.every((n) => !n.inside) && offRim <= 2, `${ride.done ? 'at the top' : 'not at the top'}; off the rim on ${offRim} of ${rode.length} frames, inside on ${rode.filter((n) => n.inside).length}`);
  await t.hold({ right: true });
  await t.waitFor(() => sluice.game.tally.gems.got === 1, 3);
  await t.hold({ right: false });
  await t.waitGame(0.6);
  const top = await t.player();
  const gem = await t.read(() => sluice.game.tally.gems.got);
  check(`and steps off onto the ledge at its height, ${(POUR.shelf.y - POUR.ledge.y) * TILE} pixels over the shelf where a held burn climbs 85.1`, top.onGround && Math.abs(top.y + PH - POUR.ledge.y * TILE) < 0.5 && top.x >= POUR.ledge.x0 * TILE && gem === 1, `feet at ${f1(top.y + PH)}, the ledge at ${POUR.ledge.y * TILE}; gem ${gem}`);
  await t.shoot('scales-ledge');
  const poured = await t.tally(boxes);
  // A second tank into the right pan, which is up: they come back towards level by what the
  // difference between the pans says.
  await t.lamp('leverR', true);
  const back = await watch(t, boxes, () => false, 12);
  await t.waitGame(4);
  const both = await t.tally(boxes);
  const now = await t.sc();
  const want = dropFor(S.travel, tiltFor(both.pans[0], both.pans[1], S.need));
  check(
    'a second tank poured into the right pan brings them back towards level by what the difference says',
    now.dy < travel - STRIDE && Math.abs(now.dy - want) <= STRIDE + 2,
    `${both.pans[0]} in the left pan and ${both.pans[1]} in the right, which says the left ${want}px down; it is ${now.dy}px down, within a stride (${STRIDE}px) of it, the left pan holding water (the sensors read ${Math.round(now.weight[0])} and ${Math.round(now.weight[1])})`,
  );
  const thrown = poured.pans[0] - both.pans[0];
  check(
    'lifted in strides as the right pan fills, the left pan throws out little of its water, and none is lost or left in a solid',
    thrown <= poured.pans[0] * 0.03 && both.gone === 0 && both.total === at0.total && both.solid === 0 && back.solid <= rowOf(S.pan),
    `the left pan ${poured.pans[0]} before, ${both.pans[0]} after (${thrown} out); ${both.pans[1]} in the right pan, ${both.tankL} + ${both.tankR} in the tanks, ${both.waiting} waiting, ${both.elsewhere} elsewhere, ${both.gone} gone, of ${both.total}; in a solid at most ${back.solid} at one look`,
  );
  await t.shoot('scales-both');

  // Swung to and fro, at the tuning's speed, slower and faster: the need is changed under them, so
  // that they go from full tilt to level and back to full tilt, and what is thrown out of the pans is
  // counted once they are still. The player is off on the ledge.
  // The tanks are shut first, so that what dries anywhere and comes back to its tank stays there
  // and is not poured again, splashing out of the pan it lands in, while the swings are counted.
  console.log('     what moving does to the water in the pans:');
  await t.lamp('leverL', false);
  await t.lamp('leverR', false);
  await t.waitGame(10);
  // To full tilt first, at the tuning's speed, and left to settle; then the game and its water are kept,
  // and put back before each speed, so that each swings the same water from the same place and none what
  // the one before it left (the header says what that did).
  await t.read((need) => (sluice.game.byId.scales.need = need), SWING.need);
  // At full tilt and still; and still within a stride of level, where a pan quicker than the weights' smoothing rests.
  const atTilt = () => sluice.game.byId.scales.moving === false && sluice.game.byId.scales.tilt === 0;
  const atLevel = () => sluice.game.byId.scales.moving === false && Math.abs(sluice.game.byId.scales.dy) <= sluice.tuning.scalesStride;
  const tilted = await watch(t, boxes, atTilt, 30);
  await t.waitGame(6);
  const filled = await t.keep();
  const apart = Math.round(filled.weighed[0] - filled.weighed[1]);
  const swingNeed = process.env.K_BUG === 'near' ? apart - 15 : SWING.need;
  const swing = [];
  for (const v of [SPEED_PX / 4, SPEED_PX / 2, SPEED_PX, SPEED_PX * 2]) {
    const back = await t.put(filled);
    await t.read((v) => (sluice.tuning.scalesSpeed = v), v);
    const was = await t.tally(boxes);
    const from = await t.time();
    let solid = 0;
    const rests = [];
    const came = [];
    for (const need of [swingNeed, 100000, swingNeed]) {
      const a = await t.tally(boxes);
      await t.read((need) => (sluice.game.byId.scales.need = need), need);
      // Waited for at its stop, not for standing still: the pans set off four or five steps after their
      // need is changed (once what the weights say is a stride away), and a look made before that found them
      // still and took the swing for done, which on the GPU at four times speed was most looks. The settling
      // then began with the swing, so a swing at 10 pixels a second was cut off after 40 pixels by the next.
      const w = await watch(t, boxes, need === 100000 ? atLevel : atTilt, (2 * travel) / v + 10);
      solid = Math.max(solid, w.solid);
      came.push(w.done);
      // Left to settle before it is swung back, as a pan in play is: water still slopping from one
      // swing is thrown out by the next.
      await t.waitGame(4);
      const b = await t.tally(boxes);
      rests.push((await t.sc()).dy);
      if (process.argv.includes('--debug')) console.log(`         need ${need}: left ${a.pans[0]} -> ${b.pans[0]}, right ${a.pans[1]} -> ${b.pans[1]}, dy ${rests.at(-1)}`);
    }
    await t.waitGame(3);
    const is = await t.tally(boxes);
    const lost = was.pans[0] + was.pans[1] - is.pans[0] - is.pans[1];
    // The way the pans went, a frame at a time: how far in all, how often they turned about, and in how
    // many goes (a go ends when they have stood half a second). A swing to level and one back, each
    // straight to its stop, are twice the travel, one turn and two goes; scales that hunt about where
    // the weights say turn more and go further, and ones that creep the last cells to a stop take more goes.
    const went = await t.notes(from);
    let far = 0;
    let turns = 0;
    let way = 0;
    let goes = 0;
    let moved = -Infinity;
    for (let i = 1; i < went.length; i++) {
      const d = went[i].dy - went[i - 1].dy;
      if (!d) continue;
      far += Math.abs(d);
      if (way && Math.sign(d) !== way) turns++;
      way = Math.sign(d);
      if (went[i].t - moved > 0.5) goes++;
      moved = went[i].t;
    }
    swing.push({ v, lost, solid, gone: is.gone, held: was.pans[0] + was.pans[1], rests, came, far, turns, goes, same: back.game && back.particles && back.rest });
    if (process.argv.includes('--debug')) console.log('       strays by tile:', await t.strays(boxes));
    console.log(`       at ${v} pixels a second: ${was.pans[0] + was.pans[1]} in the pans before a swing to level and back (${far}px in ${goes} goes, ${turns} turns, at rest ${rests.join(', ')}px down${came.every(Boolean) ? '' : ', NOT at a stop in time'}), ${is.pans[0] + is.pans[1]} after (${lost} out), at most ${solid} in a solid at once, ${is.gone} gone`);
  }
  await t.read((v) => (sluice.tuning.scalesSpeed = v), SPEED_PX);
  await t.read((need) => (sluice.game.byId.scales.need = need), S.need);
  const mine = swing[2];
  check(
    `the swings are driven by a need of ${swingNeed}, and at full tilt the scales read the pans ${SWING.clear} times that apart or more; each speed swings the same water, kept and put back`,
    tilted.done && apart >= SWING.clear * swingNeed && swing.every((s) => s.same),
    `${tilted.done ? 'at full tilt' : 'not at full tilt'}, the scales read ${Math.round(filled.weighed[0])} and ${Math.round(filled.weighed[1])}, ${apart} apart; put back the same ${swing.filter((s) => s.same).length} times of ${swing.length}`,
  );
  check(
    `at the tuning's speed the swings are swings: from full tilt to level and back to full tilt, each straight to its stop in one go`,
    mine.came.every(Boolean) && mine.rests[0] === travel && mine.rests[1] === 0 && mine.rests[2] === travel && mine.turns === 1 && mine.goes === 2 && mine.far === 2 * travel,
    `${mine.came.every(Boolean) ? 'each came to its stop' : `came to its stop: ${mine.came.join(', ')}`}; at rest ${mine.rests.join(', ')}px down for ${travel}, 0, ${travel}; ${mine.far}px for ${2 * travel}, in ${mine.goes} goes for 2, ${mine.turns} turns for 1`,
  );
  // Not none: each cell a floor rises into water jolts it, and in twenty runs of these swings and of
  // single rises on the GPU, 20 to 48 pixels a second threw out least, from none to three in a hundred
  // of three swings' water, where 10 threw out four to sixty in a hundred and 80 or more fifteen or so.
  check(`at the tuning's speed, ${SPEED_PX} pixels a second, the pans swung from full tilt to level and back throw out four in a hundred of their water or less, and none is lost`, mine.lost <= mine.held * 0.04 && swing.every((s) => s.gone === 0), `${mine.lost} out of ${mine.held}; at a quarter of it ${swing[0].lost}, at a half ${swing[1].lost}, at twice ${swing[3].lost}`);
  check('no errors on the console', t.errors.length === 0, [...new Set(t.errors)].slice(0, 3).join(' | '));
  await t.close();
}

async function leak() {
  console.log(`-- the leak, on the ${mode === 'gpu' ? 'GPU' : 'CPU adapter'} at ${speed} times real time`);
  const t = await stage('scales-leak');
  const S = LEAK.scales;
  const travel = S.travel * TILE;
  // A tank's inside, and two tiles over it, where water laid denser than at rest stands at first.
  const tank = (a) => [(a[0] + 1) * TILE, (a[1] - 1) * TILE, a[2] * TILE, a[3] * TILE];
  const boxes = { tank: tank(LEAK.tank) };
  await t.waitGame(2);
  const at0 = await t.tally(boxes);
  console.log(`     ${at0.total} particles: ${at0.tank} in the tank`);
  // The tank is let run for four seconds, which empties it but for a film, and shut again, so that
  // what leaks out and comes back is held in it.
  const fill = async () => {
    await t.lamp('lever', true);
    await t.waitGame(4);
    await t.lamp('lever', false);
    return t.time();
  };
  const shut = await fill();
  const full = await watch(t, boxes, () => sluice.game.byId.scales.tilt === 0, 10);
  const most = await t.tally(boxes);
  check('the left pan, filled faster than it leaks, comes down to its stop', full.done, `${most.pans[0]} in it, ${most.tank} in the tank`);
  await t.shoot('scales-leak-full');
  // Level, to within a cell: the last of its water stands a film on its floor that its leak does not
  // take, and what of it is over the bottom row of cells weighs a pixel or so.
  const level = await watch(t, boxes, () => Math.abs(sluice.game.byId.scales.dy) <= 2 && !sluice.game.byId.scales.moving, 90);
  const took = (await t.time()) - shut;
  const notes = await t.notes(shut);
  const rose = notes.find((n) => n.dy < travel);
  if (process.argv.includes('--debug')) console.log(notes.filter((n, i) => i % 120 === 0).map((n) => `${f1(n.t - shut)}:${n.dy}`).join(' '), JSON.stringify((await t.sc()).weight), JSON.stringify(await t.tally(boxes)));
  const end = await t.tally(boxes);
  const LEVEL_IN = 60;
  check(`left to leak, it lightens by itself and the scales are level again, to within a cell, within ${LEVEL_IN} seconds of the tank shutting`, level.done && took <= LEVEL_IN, `level ${f1(took)}s after; the pan began to rise ${rose ? f1(rose.t - shut) : '-'}s after`);
  // One check asked four things, and a failure said none of them. Each is its own now, with the same figures under it.
  const where = `${end.pans[0]} in the pan, ${end.tank} in the tank, ${end.waiting} waiting, ${end.elsewhere} elsewhere, ${end.gone} gone of ${end.total}`;
  const inSolid = Math.max(level.solid, full.solid);
  check('leak: no particle has gone from the level', end.gone === 0, where);
  check('leak: every particle laid is still counted, as many at the end as at the start', end.total === at0.total, `${end.total} at the end, ${at0.total} laid`);
  check('leak: none lies in a solid at the end', end.solid === 0, `${end.solid} in a solid; ${where}`);
  check('leak: and none lay in a solid beyond the pan floor\'s own row while it filled and leaked', inSolid <= rowOf(S.pan), `in a solid at most ${inSolid}, the row holds ${rowOf(S.pan)}`);

  check('no errors on the console', t.errors.length === 0, [...new Set(t.errors)].slice(0, 3).join(' | '));
  await t.close();
}

if (!only || only === 'pour') await pour();
if (!only || only === 'leak') await leak();
console.log(failed ? `\n${failed} failed` : '\nthe scales hold, on the real liquid');
process.exit(failed ? 1 : 0);
