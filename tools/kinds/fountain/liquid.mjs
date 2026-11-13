// The fountain's own check on the real liquid, in the made-up levels of tools/kinds/water.js served
// to the page for the length of the check (tools/kinds/lab.js): turned on it lifts the player a stated height and holds them there, turned off it lets them down, and none of its water is lost. The game is driven
// through the test API, and the lamp the fountain is wired from is thrown by setting its `out`, which
// nothing else sets.
//
//   node tools/kinds/fountain/liquid.mjs              on Chromium's CPU adapter
//   node tools/kinds/fountain/liquid.mjs --gpu        on the machine's GPU
//   --shots dir                                   a picture at each moment worth seeing, at 960x540,
//   --phone                                       or at 844x390 on a touch screen
//
// It is not in `npm run check`, which is Node only; `npm run full` runs it.
import '../../steady.mjs';
import { mkdirSync } from 'node:fs';
import { openLab } from '../lab.js';
import { NOZZLE, RISE, LEDGE } from '../water.js';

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
const PLAYER_H = 14;

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

async function stage(id, query = '') {
  const t = await openLab({ levels: [{ from: 'tools/kinds/water.js', name: 'LABS' }], level: id, mode, query, ...sized });
  t.shoot = async (name) => shots && (await t.shot(`${shots}/${name}-${suffix}.png`));
  t.player = () => t.read(() => ({ ...sluice.game.player }));
  t.inside = () => t.read(async () => (await import('/src/game.js')).hits(sluice.game, sluice.game.player.x, sluice.game.player.y));
  t.throw = (on) => t.read((on) => (sluice.game.byId.lever.out = on ? 1 : 0), on);
  // The particles of a source by state: alive, waiting to come back, and gone for good.
  t.water = async (source) => {
    const all = await t.census();
    const mine = all.filter((p) => Math.abs(Math.abs(p[4]) - (source + 1)) < 0.25);
    return { alive: mine.filter((p) => p[4] > 0.5).length, waiting: mine.filter((p) => p[4] < -0.5).length, gone: all.filter((p) => Math.abs(p[4]) < 0.5).length, all: all.length, laid: mine };
  };
  return t;
}

async function fountain(check) {
  console.log(`-- on the page, with the real liquid (${mode}${phone ? ', on a phone' : ''})`);
  const t = await stage('fountain-room');
  const floor = NOZZLE.y * TILE;
  const held = floor - RISE * TILE;
  const f = await t.read(() => sluice.game.byId.fountain);
  await t.waitGame(3);
  const off = await t.water(0);
  check('off, every drop of the fountain is held waiting, and none is lost', off.waiting === f.water && off.alive === 0 && off.gone === 0, `${off.waiting} waiting of ${f.water}, ${off.alive} out, ${off.gone} gone`);
  const x = NOZZLE.x * TILE + TILE / 2 - 5;
  await t.teleport(x - 16, floor - PLAYER_H);
  await t.waitGame(0.5);
  await t.shoot('fountain-off');
  await t.teleport(x, floor - PLAYER_H);
  await t.throw(true);
  // Turned on, the held water comes back up the nozzle over a few seconds and lifts the player.
  const rising = await t.waitFor(() => sluice.game.player.y + 14 < sluice.game.byId.fountain.y * 8 - 40, 12);
  await t.shoot('fountain-rising');
  const feet = [];
  let inside = 0;
  await t.waitGame(5);
  for (let i = 0; i < 16; i++) {
    await t.waitGame(0.25);
    const p = await t.player();
    feet.push(p.y + PLAYER_H);
    if (await t.inside()) inside++;
  }
  await t.shoot('fountain-carrying');
  const near = feet.filter((y) => Math.abs(y - held) <= 8).length;
  check(`turned on, it lifts the player and holds them with their feet ${RISE} tiles up, to 8 pixels`, rising && near >= 14, `feet at ${feet.map((y) => Math.round(floor - y)).join(' ')} pixels up; ${RISE * TILE} stated`);
  const on = await t.water(0);
  check('running, its water goes round: out of the nozzle, down the drain and back, none lost', on.gone === 0 && on.alive + on.waiting === f.water && on.alive > f.water * 0.2, `${on.alive} out, ${on.waiting} waiting, ${on.gone} gone`);
  // Turned off under them, it lets them down to the floor, through nothing.
  await t.throw(false);
  let downInside = 0;
  for (let i = 0; i < 16; i++) {
    await t.waitGame(0.25);
    if (await t.inside()) downInside++;
  }
  const down = await t.player();
  check('turned off, it lets the player down to the floor, through nothing', down.onGround && Math.abs(down.y + PLAYER_H - floor) < 1 && inside + downInside === 0, `feet at ${(down.y + PLAYER_H).toFixed(1)}, the floor at ${floor}; inside anything ${inside + downInside} times`);
  await t.waitFor(() => false, 3);
  const after = await t.water(0);
  check('and its water is held again, none lost', after.gone === 0 && after.waiting === f.water, `${after.waiting} waiting of ${f.water}, ${after.alive} out, ${after.gone} gone`);
  // On again, it lifts them again, and they step off its head onto the ledge at that height.
  await t.throw(true);
  const again = await t.waitFor(() => Math.abs(sluice.game.player.y + 14 - (sluice.game.byId.fountain.y - sluice.game.byId.fountain.rise) * 8) < 8, 16);
  await t.waitGame(1);
  // They step off as a player does, as the column bears them up clear of the ledge's edge, and the
  // walk begins in the frame that sees it. The column's head bobs them by a few pixels about a tile
  // over the ledge's top: in three traces on the CPU adapter the walk began with the feet from 1.5
  // pixels over the top to 6 under it, rising each time; once in two runs there, under load, they
  // ended on the floor, as they would walked into the ledge's side at the bottom of a bob.
  const clear = await t.read(
    ([top, most]) =>
      new Promise((done) => {
        const t0 = sluice.game.time;
        const look = () => {
          const p = sluice.game.player;
          if (p.y + 14 <= top - 2 && p.vy <= 0) {
            sluice.hold({ right: true });
            return done(true);
          }
          if (sluice.game.time - t0 > most) return done(false);
          requestAnimationFrame(look);
        };
        look();
      }),
    [LEDGE.y * TILE, 6],
  );
  await t.hold({ right: true });
  const ledge = await t.waitFor(() => sluice.game.tally.gems.got === 1, 4);
  await t.hold({ right: false });
  await t.waitGame(0.5);
  const top = await t.player();
  check('on again it lifts them again, and they step off its head onto the ledge at its height', again && clear && ledge && top.onGround && Math.abs(top.y + PLAYER_H - LEDGE.y * TILE) < 1, `feet at ${(top.y + PLAYER_H).toFixed(1)}, the ledge at ${LEDGE.y * TILE}`);
  check('no errors on the console', t.errors.length === 0, [...new Set(t.errors)].slice(0, 3).join(' | '));
  await t.close();

  // Walked into the wall beside its nozzle, the player is stopped over it and taken up, by the
  // controls alone: that is how a level puts a player where the thin foot of the column holds.
  const w = await stage('fountain-room', 'from=0&wall=45');
  await w.waitGame(5);
  await w.teleport(NOZZLE.x * TILE + 60, floor - PLAYER_H);
  await w.hold({ left: true });
  await w.waitGame(1.2);
  await w.hold({ left: false });
  await w.waitGame(4);
  const walked = [];
  for (let i = 0; i < 16; i++) {
    await w.waitGame(0.25);
    walked.push((await w.player()).y + PLAYER_H);
  }
  // Against a wall the head of the column is lopsided, and the player rides it up and down in a
  // slow swell of four seconds or so: in twelve runs, ten on the GPU and two on the CPU adapter,
  // the middle of the sixteen looks was 0.5 to 3.5 pixels under the height stated, and the lowest
  // look 6 to 18 under it, the highest 2 to 5 over. So the middle of them is held to the height,
  // to 6 pixels, which a column a tile short (8 pixels) is not; and every look to three tiles, which
  // a column that drops them or never takes them up is not.
  const sorted = [...walked].sort((a, b) => a - b);
  const middle = (sorted[7] + sorted[8]) / 2;
  check(
    `walked into the wall beside it, the player is taken up and held ${RISE} tiles up, to 6 pixels in the middle of the swell and 24 at its ends`,
    Math.abs(middle - held) <= 6 && walked.every((y) => Math.abs(y - held) <= 24),
    `feet at ${walked.map((y) => Math.round(floor - y)).join(' ')} pixels up, the middle of them ${Math.round(floor - middle)}`,
  );
  check('no errors on the console', w.errors.length === 0, [...new Set(w.errors)].slice(0, 3).join(' | '));
  await w.close();
}

await fountain(check);
console.log(failed ? `\n${failed} failed` : '\nthe fountain holds, on the real liquid');
process.exit(failed ? 1 : 0);
