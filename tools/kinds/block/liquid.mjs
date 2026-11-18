// The block's own check on the real liquid, in the made-up level of tools/kinds/block/level.js served
// to the page for the length of the check (tools/kinds/lab.js): a stream falls through a gap in a
// shelf to a drain, and a bucket stands at the shelf's end. With no block in the gap the stream is
// drunk by the drain and the bucket reads nothing; with blocks set in the gap it stands on them and
// runs along the shelf into the bucket, whether they were set before the stream or into it; taken
// back, the stream falls through again and the bucket is fed no more. And no particle is lost. The
// game is driven through the test API, and the lamp the tank is wired from is thrown by setting its
// `out`, which nothing else sets. The blocks are set by holding the placing control with the player
// put in the gap, as a player would.
//
//   node tools/kinds/block/liquid.mjs              on Chromium's CPU adapter
//   node tools/kinds/block/liquid.mjs --gpu        on the machine's GPU
//   --shots dir                                   a picture at each moment worth seeing, at 960x540,
//   --phone                                       or at 844x390 on a touch screen
//
// It is not in `npm run check`, which is Node only; `npm run full` runs it.
import '../../steady.mjs';
import { mkdirSync } from 'node:fs';
import { openLab } from '../lab.js';
import { GAP, BUCKET, FLOOR } from './level.js';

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
  // The player put in each tile in turn, the middle of their body in it, and the placing control pressed for a frame and let go, as a
  // press from a hover is, one tile after the next within a few frames: the body is ten pixels across to the tile's eight, so the
  // block just set is touched still, and not taken, when the body is put in the next.
  t.press = (...tiles) =>
    t.read(async (tiles) => {
      const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      for (const [tx, ty] of tiles) {
        sluice.teleport(tx * 8 + 4 - 5, ty * 8 + 4 - 7);
        sluice.hold({ place: true });
        await frame();
        sluice.hold({ place: false });
        await frame();
      }
    }, tiles);
  // The player flown through a tile, which takes back a block armed there.
  t.touch = async (tx, ty) => {
    await t.teleport(tx * TILE + TILE / 2 - 5, ty * TILE + TILE / 2 - 7);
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
    await t.press([GAP.x, GAP.y], [GAP.x + 1, GAP.y]);
    await t.touch(away, FLOOR - 1);
    const set = await t.set();
    check('a press from a hover in each half of the gap, with the stream running, sets a block in each', set === `${GAP.x},${GAP.y} ${GAP.x + 1},${GAP.y}` && (await t.left()) === 0, `set: ${set}`);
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
    check('set into the running stream, the blocks stand it on them and the bucket fills', fill > 0.9 && b.full && during > 3, `the bucket read ${fill.toFixed(2)}, full ${b.full}; ${mid.inBucket} then ${filling.inBucket} particles in it, ${during.toFixed(1)} a second`);
    // Taken back: flown through, the stream falls through the gap again, and what is on the shelf runs out, and then the bucket is fed no more.
    await t.touch(GAP.x, GAP.y);
    await t.touch(GAP.x + 1, GAP.y);
    await t.touch(away, FLOOR - 1);
    check('the blocks are taken back by flying through them, and both are in hand again', (await t.set()) === '' && (await t.left()) === 2, `set: ${await t.set()}`);
    await t.waitGame(15);
    const settled = await t.census2();
    await t.shoot('block-stream-taken');
    await t.waitGame(5);
    const later = await t.census2();
    const after = (later.inBucket - settled.inBucket) / 5;
    check('taken back, the stream falls through the gap again and the bucket is fed no more: a quarter of what it was fed, or less', after <= during / 4, `${settled.inBucket} particles in the bucket, then ${later.inBucket} five seconds on: ${after.toFixed(1)} a second against ${during.toFixed(1)}`);
    check('no particle is lost: every one is where it began, none gone for good', later.all === total && later.gone === 0, `${later.all} of ${total}, ${later.gone} gone for good`);
    check('no errors on the console', t.errors.length === 0, [...new Set(t.errors)].slice(0, 3).join(' | '));
    await t.close();
  }
  {
    // The blocks set first, and the stream let out after: the same.
    const t = await stage();
    await t.waitGame(1);
    await t.press([GAP.x, GAP.y], [GAP.x + 1, GAP.y]);
    await t.touch(away, FLOOR - 1);
    await t.throw(true);
    await t.record((g) => g.byId.bucket.fill);
    await t.waitGame(14);
    await t.shoot('block-set-first');
    const rows = await t.stop();
    const fill = rows.at(-1)[1];
    check('with the blocks set before the stream is let out, it stands on them and the bucket fills', fill > 0.9 && (await t.bucket()).full, `the bucket read ${fill.toFixed(2)}`);
    const seen = await t.census2();
    check('and no particle is lost', seen.gone === 0, `${seen.all} particles, ${seen.gone} gone for good`);
    check('no errors on the console', t.errors.length === 0, [...new Set(t.errors)].slice(0, 3).join(' | '));
    await t.close();
  }
}

await blocks();
console.log(failed ? `\n${failed} failed` : '\nthe block holds, on the real liquid');
process.exit(failed ? 1 : 0);
