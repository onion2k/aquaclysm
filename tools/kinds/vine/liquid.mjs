// The vine's own check on the real liquid, in the made-up level of tools/kinds/vine/level.js served
// to the page for the length of the check (tools/kinds/lab.js): a tank let out along the floor to
// the vine's foot grows it to its full height in a stated time; shut off half way, it stops and
// stays; with the plain pack a held burn falls short of the ledge on the wall beside it before it
// grows, and once it has grown the controls climb it leaf by leaf, landing and refuelling on each,
// and step off onto the ledge; water poured down over its leaves falls through them, none held on
// them and none lost, every particle counted; and a restart puts everything back. The game is
// driven through the test API, and the tanks are let out by setting the `out` of the lamps they are
// wired from, which nothing else sets.
//
//   node tools/kinds/vine/liquid.mjs              on Chromium's CPU adapter, at real time
//   node tools/kinds/vine/liquid.mjs --gpu        on the machine's GPU, at four times speed
//   --speed N                                     the game that many times faster than real time
//   --shots dir                                   a picture at each moment worth seeing, at 960x540
//
// It is not in `npm run check`, which is Node only; `npm run full` runs it.
import '../../steady.mjs';
import { mkdirSync } from 'node:fs';
import { openLab } from '../lab.js';
import { VINE, WALL, FEED, RAIN, FLOOR, climb as LAB } from './level.js';
import { GW, SOLID_WATER } from '../../../src/levels/grid.js';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const mode = process.argv.includes('--gpu') ? 'gpu' : 'soft';
const speed = Number(arg('--speed') ?? (mode === 'gpu' ? 4 : 1));
const shots = arg('--shots');
if (shots) mkdirSync(shots, { recursive: true });
const TILE = 8;
const PLAYER_H = 14;
// How long the tank's stream, run along the floor to its foot, takes to grow the vine its full
// twenty tiles, in the game's seconds, at the most. Measured 2026-11-14: 13.7 to 13.9 on the GPU and
// 14.0 to 14.1 on the CPU adapter, the vine drinking 46 to 47 particles a second, all but a gulp
// (48) a step: the stream is more than it can drink. Twenty leaves room for a slower machine, and a
// stream that came to a gulp's half would fail it.
const GROWS_IN = 20;

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

console.log(`-- on the page, with the real liquid (${mode}, ${speed} times real time)`);
const t = await openLab({ levels: [{ from: 'tools/kinds/vine/level.js', name: 'LABS' }], level: 'vine-climb', mode, speed });
const shoot = async (name) => shots && (await t.shot(`${shots}/${name}-${mode}.png`));
const vine = () => t.read(() => ({ ...sluice.game.byId.vine }));
const player = () => t.read(() => ({ ...sluice.game.player }));
const throwIt = (id, on) => t.read(([id, on]) => (sluice.game.byId[id].out = on ? 1 : 0), [id, on]);
// Every particle by source: alive, waiting to come back, gone for good; and the lot.
const SOURCES = { feed: 0, rain: 1 };
const count = async () => {
  const all = await t.census();
  const of = (s) => all.filter((p) => Math.abs(Math.abs(p[4]) - (s + 1)) < 0.25);
  const each = Object.fromEntries(Object.entries(SOURCES).map(([name, s]) => [name, { alive: of(s).filter((p) => p[4] > 0.5).length, waiting: of(s).filter((p) => p[4] < -0.5).length }]));
  return { ...each, gone: all.filter((p) => Math.abs(p[4]) < 0.5).length, all };
};
const said = (c) => Object.entries(SOURCES).map(([n]) => `${n} ${c[n].alive} out, ${c[n].waiting} waiting`).join('; ') + `; ${c.gone} gone`;
// Inside a tank's walls, in level pixels.
const inTank = (b) => (p) => p[0] > (b.x0 + 1) * TILE && p[0] < b.x1 * TILE && p[1] > (b.y0 + 1) * TILE && p[1] < b.y1 * TILE;
// Out of the way, on the floor at the far left, while the water runs.
const aside = () => t.teleport(6 * TILE, FLOOR * TILE - PLAYER_H);

await t.waitGame(3);
const laid = await count();
const LAID = { feed: laid.feed.alive, rain: laid.rain.alive };
check('at the start every particle is in its tank, and none is lost', laid.gone === 0 && laid.all.every((p) => inTank(FEED)(p) || inTank(RAIN)(p)) && LAID.feed > 1000 && LAID.rain > 500, said(laid));
const v0 = await vine();
check('and the vine is a shoot, with no leaf out', v0.grown === 0 && v0.leaves.every((l) => l === null));
await aside();
await t.waitGame(0.5);
await shoot('vine-shoot');

// The plain pack against the wall beside it, before it grows: a held burn falls short of the ledge.
await t.teleport((WALL.x1 + 1) * TILE + 1, FLOOR * TILE - PLAYER_H);
await t.waitGame(0.5);
await t.record('(g) => g.player.y + 14');
await t.hold({ jet: true, left: true });
await t.waitGame(1.6);
await t.hold({ jet: false, left: false });
await t.waitGame(1);
const flight = await t.stop();
const best = Math.min(...flight.map(([, feet]) => feet));
const p0 = await player();
check('before it grows, a held burn of the plain pack against the wall falls short of the ledge', FLOOR * TILE - best < (FLOOR - WALL.top) * TILE && p0.onGround && p0.y + PLAYER_H === FLOOR * TILE && (await t.read(() => sluice.game.tally.gems.got)) === 0, `${(FLOOR * TILE - best).toFixed(1)} pixels up of ${(FLOOR - WALL.top) * TILE}`);

// Let out, the tank's stream runs along the floor to its foot and grows it, full in a stated time.
await aside();
await throwIt('tap', true);
const opened = await t.gameTime();
await t.record('(g) => [g.byId.vine.grown, g.byId.vine.drinking]');
let halfShot = false;
while (!(await t.read(() => sluice.game.byId.vine.full)) && (await t.gameTime()) - opened < GROWS_IN * 2) {
  await t.waitGame(0.5);
  if (!halfShot && (await vine()).grown >= VINE.height / 2) {
    halfShot = true;
    await t.teleport((VINE.x + 1) * TILE + 1, (VINE.y + 1 - VINE.height / 2 - 4) * TILE);
    await t.read(() => sluice.camera.reset());
    await shoot('vine-half');
    await aside();
  }
}
const grownAt = (await t.gameTime()) - opened;
const growth = await t.stop();
const firstDrink = growth.find(([, [, drinking]]) => drinking);
const v1 = await vine();
check(`let out, the tank's stream along the floor grows it to its full ${VINE.height} tiles in ${GROWS_IN} seconds or less`, v1.full && v1.grown === VINE.height && grownAt <= GROWS_IN, `${grownAt.toFixed(1)} seconds from the tap, the first drink at ${firstDrink ? (firstDrink[0] - opened).toFixed(1) : 'never'}s`);
const never = growth.every(([, [g]], i) => i === 0 || g >= growth[i - 1][1][0]);
check('and every leaf is out, and it never grew down', v1.leaves.every((l) => l !== null) && never);
const rate = (v1.drunk / Math.max(0.1, grownAt - (firstDrink ? firstDrink[0] - opened : 0))).toFixed(1);
console.log(`     it drank ${rate} particles a second on the average while it grew (a gulp is the most, 48)`);
await throwIt('tap', false);
const c1 = await count();
check('and none of the water is lost', c1.gone === 0 && c1.feed.alive + c1.feed.waiting === LAID.feed && c1.rain.alive === LAID.rain, said(c1));

// A restart puts everything back.
await t.read(() => sluice.restart());
await t.waitGame(2);
const back = await count();
const vb = await vine();
check('a restart puts everything back: the vine a shoot again, every particle in its tank', vb.grown === 0 && vb.drunk === 0 && vb.leaves.every((l) => l === null) && back.gone === 0 && back.feed.alive === LAID.feed && back.rain.alive === LAID.rain && back.all.every((p) => inTank(FEED)(p) || inTank(RAIN)(p)), said(back));

// Shut off half way, it stops where it is and stays.
await aside();
await throwIt('tap', true);
await t.waitFor(() => sluice.game.byId.vine.grown >= 10, GROWS_IN * 2);
await throwIt('tap', false);
const shutAt = (await vine()).grown;
await t.waitGame(12);
const after = (await vine()).grown;
await t.waitGame(10);
const later = await vine();
check('shut off half way, it grows a little with the water already out, then stops and stays', after >= shutAt && after < VINE.height - 4 && later.grown === after && !later.full && !later.drinking, `${shutAt.toFixed(2)} tiles when shut, ${after.toFixed(2)} twelve seconds on, ${later.grown.toFixed(2)} ten more`);
const c2 = await count();
check('its water back in the tank, none lost', c2.gone === 0 && c2.feed.alive + c2.feed.waiting === LAID.feed && c2.all.filter((p) => p[4] > 0.5 && Math.abs(p[4] - 1) < 0.25).filter(inTank(FEED)).length > LAID.feed * 0.9, said(c2));

// Let out again, it grows on to its full height; then it is climbed with the controls.
await throwIt('tap', true);
await t.waitFor(() => sluice.game.byId.vine.full, GROWS_IN * 2);
await throwIt('tap', false);
await t.waitGame(8);
await t.teleport(38 * TILE, FLOOR * TILE - PLAYER_H);
await t.waitGame(0.5);
const climb = await t.read(
  ([most]) =>
    new Promise(async (done) => {
      const { climbing, climbStep } = await import('/tools/kinds/vine/level.js');
      const { hits } = await import('/src/game.js');
      const st = climbing();
      const t0 = sluice.game.time;
      let inside = 0;
      let shot = null;
      // Steered once every step of the game, in the page, as the plays' pilot is (`sluice.steer`), and each
      // control said every step, as tools/kinds/vine.mjs steps it in Node. It was steered once a frame, and a
      // frame at four times speed is up to twelve steps: with the GPU shared (2026-11-20) the climb missed a
      // leaf in 9 runs of 10, a different leaf each time, and held 3 of 3 at real speed.
      sluice.steer = (g) => {
        const held = { left: false, right: false, jet: false, ...climbStep(g, st) };
        if (hits(g, g.player.x, g.player.y)) inside++;
        if (shot === null && st.landings.length === 10) shot = { ...g.player };
        return held;
      };
      const look = () => {
        const g = sluice.game;
        if (st.done || st.failed || g.time - t0 > most) {
          sluice.steer = null;
          sluice.hold({ left: false, right: false, jet: false });
          return done({ landings: st.landings, done: st.done, failed: st.failed, inside, shot, took: g.time - t0 });
        }
        requestAnimationFrame(look);
      };
      look();
    }),
  [120],
);
const landed = climb.landings.map((l) => l.n).join(',');
check('grown, the player climbs it with the controls, landing on each leaf in turn and refuelling there', climb.landings.length === VINE.height && climb.landings.every((l, i) => l.n === i + 1 && l.fuel === 1) && climb.inside === 0, climb.failed ?? `leaves ${landed} in ${climb.took.toFixed(1)}s; inside anything ${climb.inside} times`);
const top = await player();
check('and steps off the top leaf onto the ledge', climb.done && top.onGround && top.y + PLAYER_H === WALL.top * TILE && top.x + 10 <= (WALL.x1 + 1) * TILE, `feet at ${(top.y + PLAYER_H).toFixed(1)}, the ledge at ${WALL.top * TILE}`);
// A picture of the player stood on a leaf half way up: put back on the tenth.
await t.teleport((VINE.x + 1) * TILE - 1, (VINE.y + 1 - 11) * TILE - PLAYER_H - 2);
await t.waitGame(1);
const mid = await player();
check('stood on a leaf half way up, the player stands there', mid.onGround && mid.y + PLAYER_H === (VINE.y + 1 - 11) * TILE, `feet at ${(mid.y + PLAYER_H).toFixed(1)}`);
await shoot('vine-full');

// Water poured down over the leaves falls through them: none held on them, none lost. The player
// stands on the ledge at the top through it, their feet over every leaf, so that every leaf is as
// firm as it ever is: a leaf under nobody's feet is a box of no size, and would hold nothing
// whatever it was made of.
await t.teleport((WALL.x1 - 3) * TILE, WALL.top * TILE - PLAYER_H);
await t.waitGame(0.3);
await throwIt('rain', true);
const leaves = Array.from({ length: VINE.height }, (_, i) => i + 1)
  .filter((k) => k >= 2)
  .map((k) => {
    const side = k % 2 ? 1 : -1;
    return { x0: (VINE.x + side) * TILE, top: (VINE.y + 1 - k) * TILE };
  });
const base = LAB.build().base;
const onRock = (p) => [1, 2].some((dy) => [-1, 0, 1].some((dx) => base[(Math.floor(p[1] / 2) + dy) * GW + Math.floor(p[0] / 2) + dx] & SOLID_WATER));
let held = 0;
const heldAt = [];
let through = 0;
let looks = 0;
let before = [];
for (let i = 0; i < 30; i++) {
  await t.waitGame(0.5);
  const c = await count();
  looks++;
  // Held on a leaf is still, in the band from a little over its top to its foot, with nothing under
  // it that holds water, a cell or two down: a drop on the rock beside a leaf, or on the film of water
  // there (the ledge's lip, flush with the top leaf, seen twice on the CPU adapter), is the rock's.
  // And held is held: a drop at the top of its arc is slow for one look and gone by the next, half a
  // second on (seen on the CPU adapter, two drops drifting at 12 pixels a second past the second
  // leaf), so a drop counts only if one was slow at the same place on the same leaf the look before.
  const slow = [];
  for (const p of c.all) {
    if (Math.abs(p[4]) < 0.5) continue;
    for (const l of leaves)
      if (p[0] >= l.x0 && p[0] < l.x0 + TILE && p[1] >= l.top - 3 && p[1] < l.top + 4 && Math.abs(p[3]) < 15 && Math.abs(p[2]) < 15 && !onRock(p)) {
        slow.push([l.top, p[0], p[1]]);
        if (before.some((b) => b[0] === l.top && Math.abs(b[1] - p[0]) < 1.5 && Math.abs(b[2] - p[1]) < 1.5)) held++, heldAt.push([(VINE.y + 1) - l.top / TILE, ...p.slice(0, 4).map((v) => Math.round(v))].join(' '));
      }
    // Rain water under the lowest leaf it fell past, falling.
    if (Math.abs(p[4] - 2) < 0.25 && p[1] > (VINE.y - 2) * TILE && p[1] < FLOOR * TILE && p[0] > (VINE.x - 1) * TILE && p[0] < (VINE.x + 2) * TILE) through++;
  }
  before = slow;
  if (i === 6) await shoot('vine-rain');
}
const c3 = await count();
check('water poured down over the leaves falls through them, and none is held on them', held === 0 && through > 0, `${held} particles still on a leaf over ${looks} looks${held ? ` (leaf x y vx vy: ${heldAt.slice(0, 6).join('; ')})` : ''}; ${through} seen falling under them`);
check('and none of it is lost: every particle of both tanks is out or waiting to come back', c3.gone === 0 && c3.feed.alive + c3.feed.waiting === LAID.feed && c3.rain.alive + c3.rain.waiting === LAID.rain, said(c3));
await throwIt('rain', false);

// And a restart puts it all back again.
await t.read(() => sluice.restart());
await t.waitGame(2);
const end = await count();
const ve = await vine();
check('a restart puts everything back again', ve.grown === 0 && ve.leaves.every((l) => l === null) && end.gone === 0 && end.feed.alive === LAID.feed && end.rain.alive === LAID.rain && end.all.every((p) => inTank(FEED)(p) || inTank(RAIN)(p)), said(end));
check('no errors on the console', t.errors.length === 0, [...new Set(t.errors)].slice(0, 3).join(' | '));
await t.close();

console.log(failed ? `\n${failed} failed` : '\nthe vine holds, on the real liquid');
process.exit(failed ? 1 : 0);
