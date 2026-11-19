// The block's own check on the real liquid, in the made-up level of tools/kinds/block/level.js served
// to the page for the length of the check (tools/kinds/lab.js): a stream falls through a gap in a
// shelf to a drain, and a bucket stands at the shelf's end. With no block in the gap the stream is
// drunk by the drain and the bucket reads nothing; with one block set in the gap it stands on it and
// runs along the shelf into the bucket, whether it was set before the stream or into it; taken
// back, the stream falls through again and the bucket is fed no more. And in a second room, a fork of two
// gaps, with no block everything goes down the first and the second is fed nothing, and with one block
// plugging the first everything goes down the second (the particles under each gap, three looks, a bound
// each way). A block is two tiles square and so is every gap here. No particle is lost. The game is driven
// through the test API, and the lamp the tank is wired from is thrown by setting its
// `out`, which nothing else sets. The blocks are set by holding the placing control with the player
// put in the gap, as a player would.
//
//   node tools/kinds/block/liquid.mjs              on Chromium's CPU adapter
//   node tools/kinds/block/liquid.mjs --gpu        on the machine's GPU
//   --shots dir                                   a picture at each moment worth seeing, at 960x540,
//   --only fork                                   the second scene alone
//   --phone                                       or at 844x390 on a touch screen
//
// It is not in `npm run check`, which is Node only; `npm run full` runs it.
import '../../steady.mjs';
import { mkdirSync } from 'node:fs';
import { openLab } from '../lab.js';
import { GAP, BUCKET, FLOOR, FORK } from './level.js';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const mode = process.argv.includes('--gpu') ? 'gpu' : 'soft';
const phone = process.argv.includes('--phone');
const shots = arg('--shots');
if (shots) mkdirSync(shots, { recursive: true });
const sized = phone ? { viewport: { width: 844, height: 390 }, context: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } } : {};
const suffix = `${mode}${phone ? '-phone' : ''}`;
const TILE = 8;
// What a vessel may take in and be called unfed, in particles a second: a few in five seconds is the sway of water at rest.
const BOUND = 2;
// A chamber is fed when the box under its gap holds more than this at every look.
const FED = 15;

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

async function stage(level = 'block-gap') {
  const t = await openLab({ levels: [{ from: 'tools/kinds/block/level.js', name: 'LABS' }], level, mode, ...sized });
  t.shoot = async (name) => shots && (await t.shot(`${shots}/${name}-${suffix}.png`));
  t.throw = (on) => t.read((on) => (sluice.game.byId.tap.out = on ? 1 : 0), on);
  t.bucket = () => t.read(() => ({ fill: sluice.game.byId.bucket.fill, full: sluice.game.byId.bucket.full }));
  t.set = () => t.read(() => sluice.game.byId.blocks.set.map((s) => `${s.tx},${s.ty}`).join(' '));
  t.left = () => t.read(() => sluice.game.byId.blocks.count - sluice.game.byId.blocks.set.length);
  // The player put with the middle of their body at the middle of the block whose top-left tile is (tx, ty), and the placing control
  // pressed for a frame and let go, as a press from a hover is.
  t.press = (tx, ty) =>
    t.read(
      async ([tx, ty]) => {
        const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        sluice.teleport((tx + 1) * 8 - 5, (ty + 1) * 8 - 7);
        sluice.hold({ place: true });
        await frame();
        sluice.hold({ place: false });
        await frame();
      },
      [tx, ty],
    );
  // The player flown through a tile, which takes back a block armed there.
  t.touch = async (tx, ty) => {
    await t.teleport((tx + 1) * TILE - 5, (ty + 1) * TILE - 7);
    await t.waitGame(0.3);
  };
  // The particles, each source's by state, and where they lie: in the bucket's inside, and the ones gone for good.
  t.census2 = async () => {
    const all = await t.census();
    const inBucket = all.filter((p) => p[4] > 0.5 && p[0] > (BUCKET.x + 1) * TILE && p[0] < (BUCKET.x + BUCKET.w - 1) * TILE && p[1] > (BUCKET.y + 1) * TILE && p[1] < (BUCKET.y + BUCKET.h - 1) * TILE).length;
    return { all: all.length, gone: all.filter((p) => Math.abs(p[4]) < 0.5).length, inBucket };
  };
  return t;
}

async function blocks() {
  console.log(`-- on the page, with the real liquid (${mode}${phone ? ', on a phone' : ''})`);
  const away = 20;
  let total = null;
  {
    // No block: the stream falls through the gap to the drain, and the bucket beyond reads nothing.
    const t = await stage();
    await t.waitGame(1);
    total = (await t.census2()).all;
    await t.throw(true);
    await t.record((g) => [g.byId.bucket.fill, g.byId.blocks.set.length]);
    await t.waitGame(12);
    await t.shoot('block-stream-through');
    const rows = await t.stop();
    const most = Math.max(...rows.map(([, [f]]) => f));
    const dry = await t.census2();
    check('with no block in the gap the stream falls through it and the bucket beyond reads nothing', most < 0.15 && dry.inBucket < 15, `the bucket's most reading ${most.toFixed(3)} of its need, ${dry.inBucket} particles in it`);
    // Set into the running stream: the player hovers in each half of the gap and presses.
    await t.press(GAP.x, GAP.y);
    await t.touch(away, FLOOR - 2);
    // A block set onto the stream moves the particles it lands on to the nearest free cell: each is set at a place of its own, and not all at the
    // cell's middle, where particles at one exact place get the same forces for ever and are one drop (a drop of eight yellow, landed whole on a wheel,
    // turned the water green, in about one play in a hundred). Read a moment after the press: no two live particles share one exact place.
    const placed = await t.census();
    const groups = new Map();
    for (const p of placed) if (p[4] > 0.5) groups.set(`${p[0]},${p[1]}`, (groups.get(`${p[0]},${p[1]}`) ?? 0) + 1);
    const clumps = [...groups.values()].filter((n) => n > 1).sort((x, y) => y - x);
    check('the particles a block lands on are each left at a place of their own: no two live particles at one exact place', clumps.length === 0, `${clumps.length} groups at one exact place${clumps.length ? ', of ' + clumps.join(' ') : ''}, of ${placed.length} particles`);
    const set = await t.set();
    check('a press from a hover in the gap, with the stream running, sets one block that fills it', set === `${GAP.x},${GAP.y}` && (await t.left()) === 0, `set: ${set}`);
    await t.shoot('block-stream-set');
    await t.record((g) => g.byId.bucket.fill);
    await t.waitGame(6);
    const mid = await t.census2();
    await t.waitGame(6);
    const filling = await t.census2();
    await t.shoot('block-stream-standing');
    const rows2 = await t.stop();
    const fill = rows2.at(-1)[1];
    const b = await t.bucket();
    check('set into the running stream, the one block stands it on it and the bucket fills', fill > 0.9 && b.full, `the bucket read ${fill.toFixed(2)}, full ${b.full}; ${mid.inBucket} then ${filling.inBucket} particles in it`);
    // Taken back: flown through.
    await t.touch(GAP.x, GAP.y);
    await t.touch(away, FLOOR - 2);
    check('the block is taken back by flying through it, and is in hand again', (await t.set()) === '' && (await t.left()) === 1, `set: ${await t.set()}`);
    await t.waitGame(15);
    await t.shoot('block-stream-taken');
    // That the feed stops when the block is taken back is the fork's to show, with a drain under each gap and the particles falling in counted.
    const later = await t.census2();
    check('no particle is lost: every one is where it began, none gone for good', later.all === total && later.gone === 0, `${later.all} of ${total}, ${later.gone} gone for good`);
    check('no errors on the console', t.errors.length === 0, [...new Set(t.errors)].slice(0, 3).join(' | '));
    await t.close();
  }
  {
    // The blocks set first, and the stream let out after: the same.
    const t = await stage();
    await t.waitGame(1);
    await t.press(GAP.x, GAP.y);
    await t.touch(away, FLOOR - 2);
    await t.throw(true);
    await t.record((g) => g.byId.bucket.fill);
    await t.waitGame(14);
    await t.shoot('block-set-first');
    const rows = await t.stop();
    const fill = rows.at(-1)[1];
    check('with the block set before the stream is let out, it stands on it and the bucket fills', fill > 0.9 && (await t.bucket()).full, `the bucket read ${fill.toFixed(2)}`);
    const seen = await t.census2();
    check('and no particle is lost', seen.gone === 0, `${seen.all} particles, ${seen.gone} gone for good`);
    check('no errors on the console', t.errors.length === 0, [...new Set(t.errors)].slice(0, 3).join(' | '));
    await t.close();
  }
}

async function fork() {
  console.log('-- a fork of two gaps: plugging the first sends everything to the second');
  const t = await stage('block-fork');
  // What is falling into each chamber at a moment: the particles in the box under its gap, a few tiles deep. A chamber drains, so what is
  // there is what is coming in, and a chamber fed nothing has next to none. Three looks a second apart: the lowest and the highest of
  // them are what a bound is held to, so that no one look can be a wobble's.
  const under = (c, all) => all.filter((p) => p[4] > 0.5 && p[0] > (c.x - 1) * 8 && p[0] < (c.x + 3) * 8 && p[1] > (c.y + 2) * 8 && p[1] < (c.y + 8) * 8).length;
  const looks = async () => {
    const out = { a: [], b: [], all: 0, gone: 0 };
    for (let i = 0; i < 3; i++) {
      const all = await t.census();
      out.a.push(under(FORK.a, all));
      out.b.push(under(FORK.b, all));
      out.all = all.length;
      out.gone = all.filter((p) => Math.abs(p[4]) < 0.5).length;
      await t.waitGame(1);
    }
    return out;
  };
  const fed = (v) => Math.min(...v) > FED;
  const unfed = (v) => Math.max(...v) <= BOUND;
  const fmt = (r) => `under A ${r.a.join(', ')} and under B ${r.b.join(', ')} particles over three looks`;
  const shoot = async (name) => shots && (await t.shot(`${shots}/${name}-${suffix}.png`));
  const total = (await t.census()).length;
  await t.read(() => (sluice.game.byId.tap.out = 1));
  await t.waitGame(10);
  const open = await looks();
  await shoot('block-fork-open');
  check('with no block everything goes down A: A has more than 15 particles falling in at every look and B at most 2', fed(open.a) && unfed(open.b), fmt(open));
  await t.press(FORK.a.x, FORK.a.y);
  const set = await t.set();
  check('one block set in A, by a press from a hover in it, fills it', set === `${FORK.a.x},${FORK.a.y}`, `set: ${set}`);
  await t.touch(8, FLOOR - 2);
  await t.waitGame(6);
  const plugged = await looks();
  await shoot('block-fork-plugged');
  check('with the block in A everything goes down B: B has more than 15 falling in at every look and A at most 2', fed(plugged.b) && unfed(plugged.a), fmt(plugged));
  await t.touch(FORK.a.x, FORK.a.y);
  await t.touch(8, FLOOR - 2);
  check('the block is taken back by flying through it', (await t.set()) === '' && (await t.left()) === 1);
  // What stood on the shelf with the block in A takes a while to run out and down A.
  await t.waitGame(12);
  const back = await looks();
  await shoot('block-fork-back');
  // B is not held to a bound here: what stood on the shelf with the block in A creeps on to B for some time, a film on a ledge.
  check('taken back, A is fed again: more than 15 particles under it at every look', fed(back.a), fmt(back));
  check('no particle is lost', back.gone === 0 && back.all === total, `${back.all} of ${total}, ${back.gone} gone for good`);
  check('no errors on the console', t.errors.length === 0, [...new Set(t.errors)].slice(0, 3).join(' | '));
  await t.close();
}

if (arg('--only') !== 'fork') await blocks();
await fork();
console.log(failed ? `\n${failed} failed` : '\nthe block holds, on the real liquid');
process.exit(failed ? 1 : 0);
