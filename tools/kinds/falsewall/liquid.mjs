// The false wall's own check on the real liquid, in the made-up level of tools/kinds/falsewall/level.js served
// to the page for the length of the check (tools/kinds/lab.js): a tank poured against its face for twenty
// seconds leaves no particle inside its box, nor anywhere in the rock to the right of the room (every particle
// is said where it lies: in the tank, in the room, waiting to come back, or gone, and none is lost); the water
// did come to the wall, so that the check means something; and then the player, steered once every step of the
// game (`sluice.steer`), walks in over the drain and through the hatch dry, finds it once, and takes both gems.
// A restart puts it all back. The tank is let out by setting the `out` of the lamp it is wired from, which
// nothing else sets.
//
//   node tools/kinds/falsewall/liquid.mjs         on Chromium's CPU adapter, at real time
//   node tools/kinds/falsewall/liquid.mjs --gpu   on the machine's GPU, at four times speed
//   --speed N                                     the game that many times faster than real time
//   --shots dir                                   a picture at each moment worth seeing, at 960x540
//
// It is not in `npm run check`, which is Node only; `npm run full` runs it.
import '../../steady.mjs';
import { mkdirSync } from 'node:fs';
import { openLab } from '../lab.js';
import { SPEED } from '../../browser.mjs';
import { BOX, FEED, FLOOR } from './level.js';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const mode = process.argv.includes('--gpu') ? 'gpu' : 'soft';
const speed = Number(arg('--speed') ?? (mode === 'gpu' ? SPEED : 1));
const shots = arg('--shots');
if (shots) mkdirSync(shots, { recursive: true });
const TILE = 8;
const POUR_FOR = 20;

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

console.log(`-- on the page, with the real liquid (${mode}, ${speed} times real time)`);
const t = await openLab({ levels: [{ from: 'tools/kinds/falsewall/level.js', name: 'LABS' }], level: 'wall-room', mode, speed });
const shoot = async (name) => shots && (await t.shot(`${shots}/${name}-${mode}.png`));
const wall = () => t.read(() => ({ ...sluice.game.byId.secret }));
const throwIt = (on) => t.read((on) => (sluice.game.byId.tap.out = on ? 1 : 0), on);
// In the tank, its floor and the plug in it included: a film lies there before it is poured.
const inTank = (q) => q[0] >= (FEED.x0 + 1) * TILE - 1 && q[0] <= FEED.x1 * TILE + 1 && q[1] >= (FEED.y0 + 1) * TILE - 1 && q[1] < (FEED.y1 + 1) * TILE;
// The box and the rock to the right of the room, where no water may be, in level pixels.
const inBox = (q) => q[0] >= BOX.x * TILE && q[0] < (BOX.x + BOX.w) * TILE && q[1] >= BOX.y * TILE && q[1] < (BOX.y + BOX.h) * TILE;
const behind = (q) => q[0] >= BOX.x * TILE;
// Every particle, said where it is: living in the tank, living in the room, waiting to come back to its tank, gone
// for good, and living where it may not be (inside the box, or anywhere to the right of the room's wall); and how
// many of the living lie against the wall's face, where the water was poured to come.
const where = async () => {
  const { at, all } = await t.censusAt();
  const living = all.filter((q) => q[4] > 0.5);
  const c = {
    at,
    all: all.length,
    tank: living.filter(inTank).length,
    waiting: all.filter((q) => q[4] < -0.5).length,
    gone: all.filter((q) => Math.abs(q[4]) < 0.5).length,
    box: living.filter(inBox).length,
    behind: living.filter(behind).map((q) => `${Math.round(q[0])},${Math.round(q[1])}`),
    face: living.filter((q) => q[0] >= (BOX.x - 3) * TILE && q[0] < BOX.x * TILE && q[1] >= (BOX.y + 1) * TILE && q[1] < FLOOR * TILE).length,
  };
  c.room = living.length - c.tank - c.behind.length;
  return c;
};
const say = (c) => `${c.tank} in the tank, ${c.room} in the room, ${c.waiting} waiting, ${c.gone} gone, ${c.behind.length} to the right of the room's wall (${c.box} in the box) of ${c.all}; ${c.face} against the face`;
// Out of the way, on the floor at the far left, while the water runs.
const aside = () => t.teleport(6 * TILE, FLOOR * TILE - 14);

await t.waitGame(3);
await aside();
const laid = await where();
const w0 = await wall();
check('at the start every particle is in the tank, none is behind the wall, and the false wall is not found', laid.tank === laid.all && laid.behind.length === 0 && laid.all > 2000 && !w0.found, say(laid));
await shoot('falsewall-covered');

// The tank, poured against the wall for twenty seconds; looked at all along, since a splash is quick.
await throwIt(true);
const opened = await t.gameTime();
let most = { box: 0, behind: 0, face: 0 };
let last = laid;
while ((await t.gameTime()) - opened < POUR_FOR) {
  await t.waitGame(2);
  last = await where();
  most = { box: Math.max(most.box, last.box), behind: Math.max(most.behind, last.behind.length), face: Math.max(most.face, last.face) };
}
await shoot('falsewall-poured');
check('the water came to the wall: at some look in twenty seconds it lay against the face', most.face > 0, `${most.face} against the face at the most`);
check('and in twenty seconds of pouring against it no particle was inside its box, or anywhere to the right of the room', most.box === 0 && most.behind === 0 && last.behind.length === 0, `${most.box} in the box and ${most.behind} behind the wall at the most; ${say(last)}`);
check('every particle is somewhere: none is lost', last.tank + last.room + last.waiting + last.behind.length === last.all && last.gone === 0, say(last));
check('and the false wall is still not found, and the water found nothing of it', !(await wall()).found);

// Shut, and let the drain take what is in the room.
await throwIt(false);
await t.waitGame(12);
const dry = await where();
check('shut, and the drain having taken what lay in the room, the room is dry but for a film, and nothing is behind the wall', dry.behind.length === 0 && dry.room < dry.all * 0.05 && dry.gone === 0, say(dry));

// The player walks in over the drain and through the hatch, steered once every step of the game.
await aside();
await t.waitGame(0.5);
const walk = await t.read(
  ([most]) =>
    new Promise((done) => {
      const t0 = sluice.game.time;
      let wet = 0;
      let wetIn = 0;
      let swam = 0;
      let wallFound = 0;
      const seenAt = [];
      sluice.steer = (g) => {
        wet = Math.max(wet, g.player.wet);
        if (g.player.x >= 40 * 8 - 10) wetIn = Math.max(wetIn, g.player.wet);
        if (g.player.swimming) swam++;
        wallFound += g.events.filter((e) => e.type === 'wallFound').length;
        if (g.byId.secret.found && !seenAt.length) seenAt.push(g.player.x);
        return { right: true };
      };
      const look = () => {
        const g = sluice.game;
        if (g.tally.gems.got === 2 || g.time - t0 > most) {
          sluice.steer = null;
          sluice.hold({ right: false });
          return done({ got: g.tally.gems.got, wet, wetIn, swam, wallFound, x: g.player.x, foundAt: seenAt[0] ?? null, took: g.time - t0 });
        }
        requestAnimationFrame(look);
      };
      look();
    }),
  [25],
);
const inside = await wall();
// The room keeps a film of a few drops after the drain has had the rest (seven here), and a drop under the player's
// feet reads as a ninth of their box wet: that is the room's, and it is not a swim. At the hatch and inside, dry.
check('the player walks over the drain and through the hatch dry: from the hatch on not wet at all, and never swimming', walk.wetIn === 0 && walk.wet <= 0.25 && walk.swam === 0, `wet ${walk.wet.toFixed(2)} on the way, ${walk.wetIn} from the hatch on, swimming on ${walk.swam} steps`);
check('and finds the wall once, on the way in, and takes both gems', walk.wallFound === 1 && inside.found && walk.got === 2 && walk.foundAt !== null && walk.foundAt < BOX.x * TILE + 8, `${walk.wallFound} found, ${walk.got} gems in ${walk.took.toFixed(1)}s, found with the player at x ${walk.foundAt?.toFixed(1)}, the box at ${BOX.x * TILE}`);
await t.waitGame(1.2);
await shoot('falsewall-found');
const after = await where();
check('and no water came in after them', after.behind.length === 0 && after.gone === 0, say(after));

// A restart puts everything back.
await t.read(() => sluice.restart());
await t.waitGame(2);
const back = await where();
const w1 = await wall();
check('a restart puts everything back: not found, every particle in its tank', !w1.found && w1.out === 0 && back.tank === back.all && back.behind.length === 0, say(back));

await t.close();
const errors = [...new Set(t.errors)];
check('no errors on the page', errors.length === 0, errors.join(' | '));
console.log(failed ? `\n${failed} failed` : '\nthe false wall holds on the real liquid');
process.exit(failed ? 1 : 0);
