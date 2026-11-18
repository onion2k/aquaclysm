// The block's own check on the real liquid, in the made-up level of tools/kinds/block/level.js served
// to the page for the length of the check (tools/kinds/lab.js): a stream falls through a gap in a
// shelf to a drain, and a bucket stands at the shelf's end. With no block in the gap the stream is
// drunk by the drain and the bucket reads nothing; with one block set in the gap it stands on it and
// runs along the shelf into the bucket, whether it was set before the stream or into it; taken
// back, the stream falls through again and the bucket is fed no more. And in a second room a stream runs
// along a platform into one basin, and a block standing on the platform in its way turns it into the
// other, which the first is fed no more from. A block is two tiles square and so is every gap here. No particle is lost. The
// game is driven through the test API, and the lamp the tank is wired from is thrown by setting its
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

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

async function stage(query = '') {
  const t = await openLab({ levels: [{ from: 'tools/kinds/block/level.js', name: 'LABS' }], level: 'block-gap', mode, query, ...sized });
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
    const set = await t.set();
    check('a press from a hover in the gap, with the stream running, sets one block that fills it', set === `${GAP.x},${GAP.y}` && (await t.left()) === 0, `set: ${set}`);
    await t.shoot('block-stream-set');
    await t.record((g) => g.byId.bucket.fill);
    await t.waitGame(6);
    const mid = await t.census2();
    await t.waitGame(6);
    const filling = await t.census2();
    const during = (filling.inBucket - mid.inBucket) / 6;
    await t.shoot('block-stream-standing');
    const rows2 = await t.stop();
    const fill = rows2.at(-1)[1];
    const b = await t.bucket();
    check('set into the running stream, the one block stands it on it and the bucket fills', fill > 0.9 && b.full, `the bucket read ${fill.toFixed(2)}, full ${b.full}; ${mid.inBucket} then ${filling.inBucket} particles in it, ${during.toFixed(1)} a second`);
    // Taken back: flown through, the stream falls through the gap again, and what is on the shelf runs out, and then the bucket is fed no more.
    await t.touch(GAP.x, GAP.y);
    await t.touch(away, FLOOR - 2);
    check('the block is taken back by flying through it, and is in hand again', (await t.set()) === '' && (await t.left()) === 1, `set: ${await t.set()}`);
    await t.waitGame(15);
    const settled = await t.census2();
    await t.shoot('block-stream-taken');
    await t.waitGame(5);
    const later = await t.census2();
    const after = (later.inBucket - settled.inBucket) / 5;
    check('taken back, the stream falls through the gap again and the bucket is fed no more: under two particles a second (the sway of water at rest in the bucket is a few in five seconds), where the bucket read nothing before the block', after <= 2, `${settled.inBucket} particles in the bucket, then ${later.inBucket} five seconds on: ${after.toFixed(1)} a second against ${during.toFixed(1)}`);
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
  console.log('-- a stream turned by a block standing in its way');
  const t = await openLab({ levels: [{ from: 'tools/kinds/block/level.js', name: 'LABS' }], level: 'block-fork', mode, ...sized });
  const inBasin = async (b) => {
    const all = await t.census();
    const n = all.filter((p) => p[4] > 0.5 && p[0] > b.x0 * 8 && p[0] < (b.x1 + 1) * 8 && p[1] > b.y0 * 8 && p[1] < FLOOR * 8).length;
    return { n, all: all.length, gone: all.filter((p) => Math.abs(p[4]) < 0.5).length };
  };
  const shoot = async (name) => shots && (await t.shot(`${shots}/${name}-${suffix}.png`));
  await t.waitGame(1);
  const total = (await inBasin(FORK.right)).all;
  await t.read(() => (sluice.game.byId.tap.out = 1));
  await t.waitGame(10);
  const a0 = await inBasin(FORK.left);
  const b0 = await inBasin(FORK.right);
  await shoot('block-fork-open');
  check('with no block the stream runs along the platform into the right basin, three to one over the left', b0.n > 60 && b0.n >= 3 * a0.n, `right ${b0.n} particles, left ${a0.n}`);
  // The block stood on the platform in the stream's way, by a press from a hover over it.
  await t.read(
    async ([x, y]) => {
      const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      sluice.teleport((x + 1) * 8 - 5, (y + 1) * 8 - 7);
      sluice.hold({ place: true });
      await frame();
      sluice.hold({ place: false });
      await frame();
      sluice.teleport(4 * 8, 400);
    },
    [FORK.dam.x, FORK.dam.y],
  );
  const set = await t.read(() => sluice.game.byId.blocks.set.map((s) => `${s.tx},${s.ty}`).join());
  check('a press from a hover on the platform sets the block standing on it, two tiles high', set === `${FORK.dam.x},${FORK.dam.y}`, `set: ${set}`);
  await t.waitGame(12);
  const a1 = await inBasin(FORK.left);
  const b1 = await inBasin(FORK.right);
  await shoot('block-fork-turned');
  await t.waitGame(6);
  const a2 = await inBasin(FORK.left);
  const b2 = await inBasin(FORK.right);
  check('with the block standing in its way the water goes to the left basin, which gains a hundred particles and more than doubles', a1.n >= a0.n + 60 && a1.n >= 2 * a0.n, `left ${a0.n} then ${a1.n} then ${a2.n}`);
  check('and the right basin is fed no more: it never again holds what it did, and less than the left does', b1.n < b0.n && b2.n < b0.n && b2.n < a2.n, `right ${b0.n} then ${b1.n} then ${b2.n}`);
  check('no particle is lost', a2.gone === 0 && a2.all === total, `${a2.all} of ${total}, ${a2.gone} gone for good`);
  check('no errors on the console', t.errors.length === 0, [...new Set(t.errors)].slice(0, 3).join(' | '));
  await t.close();
}

if (arg('--only') !== 'fork') await blocks();
await fork();
console.log(failed ? `\n${failed} failed` : '\nthe block holds, on the real liquid');
process.exit(failed ? 1 : 0);
