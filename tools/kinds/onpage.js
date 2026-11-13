// The water toys played on the page with the real liquid, in the made-up levels of
// tools/kinds/water.js served for the length of the check (tools/kinds/stage.js): on Chromium's
// CPU adapter, or on the GPU with `--gpu`; with `--shots dir`, a picture at each moment worth
// seeing, at 960x540, or with `--phone` at 844x390 on a touch screen. The game is driven through
// the test API, and the lamp each toy is wired from is thrown by setting its `out`, which nothing
// else sets. It is not a check by itself, which is why it is not an .mjs: tools/kinds/fountain.mjs
// and tools/kinds/crate.mjs call it with `--liquid`.
import { mkdirSync } from 'node:fs';
import { openStage } from './stage.js';
import { NOZZLE, RISE, LEDGE, BASIN } from './water.js';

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

async function stage(id, query = '') {
  const t = await openStage({ mode, id, query, shots, ...sized });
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

export async function fountain(check) {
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
  await t.hold({ right: true });
  const ledge = await t.waitFor(() => sluice.game.tally.gems.got === 1, 4);
  await t.hold({ right: false });
  await t.waitGame(0.5);
  const top = await t.player();
  check('on again it lifts them again, and they step off its head onto the ledge at its height', again && ledge && top.onGround && Math.abs(top.y + PLAYER_H - LEDGE.y * TILE) < 1, `feet at ${(top.y + PLAYER_H).toFixed(1)}, the ledge at ${LEDGE.y * TILE}`);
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
  // Against a wall the head of the column is lopsided, and the player bobs by twice as much there.
  check(`walked into the wall beside it, the player is taken up and held ${RISE} tiles up, to 16 pixels`, walked.every((y) => Math.abs(y - held) <= 16), `feet at ${walked.map((y) => Math.round(floor - y)).join(' ')} pixels up`);
  check('no errors on the console', w.errors.length === 0, [...new Set(w.errors)].slice(0, 3).join(' | '));
  await w.close();
}

export async function crate(check) {
  console.log(`-- on the page, with the real liquid (${mode}${phone ? ', on a phone' : ''})`);
  const floor = BASIN.floor * TILE;
  {
    const t = await stage('crate-basin');
    await t.waitGame(1);
    const c0 = await t.read(() => ({ ...sluice.game.byId.crate, base: null }));
    const bottom = Math.round(c0.y / 2) * 2 + c0.h;
    const p0 = await t.player();
    check('dry, it rests on the basin\'s floor with the player on its lid', bottom === floor && !c0.afloat && p0.y + PLAYER_H === bottom - c0.h, `its bottom at ${bottom}, the floor at ${floor}`);
    await t.throw(true);
    // Every frame: where the crate is, whether the player is on its lid, and whether they are in anything.
    await t.record((g, hits) => {
      const c = g.byId.crate;
      const p = g.player;
      const top = Math.round(c.y / 2) * 2;
      // Aboard is standing on its lid, or just over it, borne up off it by a splash, by a tile at most, and coming back.
      return [c.y, top, p.y + 14 <= top + 0.01 && p.y + 14 >= top - 8 && p.x + 10 > c.x && p.x < c.x + 12, hits(g, p.x, p.y), c.afloat, p.x, p.y, c.x];
    });
    await t.waitGame(8);
    await t.shoot('crate-rising');
    await t.waitGame(8);
    await t.shoot('crate-afloat');
    const rows = await t.stop();
    const [, [cy, , , , afloat]] = rows.at(-1);
    const rose = floor - 8 - cy;
    // No faster than its pace between one frame and the next, whatever the time between them.
    const jumps = rows.slice(1).filter(([time, [y]], i) => Math.abs(y - rows[i][1][0]) > 40 * (time - rows[i][0]) + 1e-3).length;
    const aboard = rows.filter(([, r]) => r[2]).length;
    const inside = rows.filter(([, r]) => r[3]).length;
    check('it rides the flooding basin up', rose > 40 && afloat, `risen ${rose.toFixed(1)}px in 16 seconds`);
    check('with the player aboard all the way, never off it and never inside anything', aboard === rows.length && inside === 0, `aboard ${aboard} of ${rows.length} frames, inside anything in ${inside}`);
    // Once the flood has settled, it sits still: every frame for three seconds, after four more.
    await t.waitGame(4);
    await t.record((g) => Math.round(g.byId.crate.y / 2) * 2);
    await t.waitGame(3);
    const late = (await t.stop()).map(([, y]) => y);
    const turns = late.slice(1).filter((y, i) => y !== late[i]).length;
    check('never jumping, and still once the water is', jumps === 0 && turns === 0, `${jumps} jumps in ${rows.length} frames; it moved ${turns} times in ${late.length} settled frames, at ${[...new Set(late)].join(', ')}`);
    const c = await t.read(() => ({ x: sluice.game.byId.crate.x }));
    // It sits in the water, half under: its waterline, half way down it, at the surface the
    // particles themselves stand at, counted across the middle of the basin, clear of its walls
    // (where the water stands a few pixels higher) and of the stream that filled it.
    const w = await t.water(0);
    // The surface is the top of the highest row of cells there that is at least half full.
    const rowsOf = {};
    for (const p of w.laid) if (p[4] > 0.5 && p[1] > BASIN.top * TILE && p[0] > (BASIN.x0 + 2) * TILE && p[0] < (BASIN.x0 + 8) * TILE) rowsOf[Math.floor(p[1] / 2)] = (rowsOf[Math.floor(p[1] / 2)] ?? 0) + 1;
    const half = (6 * TILE) / 2 / 2;
    const surface = Math.min(...Object.entries(rowsOf).filter(([, n]) => n >= half).map(([r]) => Number(r) * 2));
    const now = await t.read(() => Math.round(sluice.game.byId.crate.y / 2) * 2);
    check('it sits in the water, its waterline half way down it at the surface', Math.abs(now + 4 - surface) <= 3, `its top at ${now}, the surface at ${surface?.toFixed(1)}`);
    check('none of the water is lost', w.gone === 0, `${w.gone} gone`);
    // The rider walks off the crate into the water: it is free of them, and floats on, unridden.
    await t.hold({ left: true });
    await t.waitGame(1.5);
    await t.hold({ left: false });
    const p = await t.player();
    check('the rider walks off into the water, free', p.x + 10 < c.x && !(await t.inside()), `at ${p.x.toFixed(0)}, the crate at ${c.x.toFixed(0)}`);
    check('no errors on the console', t.errors.length === 0, [...new Set(t.errors)].slice(0, 3).join(' | '));
    await t.close();
  }
  {
    const t = await stage('crate-channel');
    const x0 = (await t.read(() => sluice.game.byId.crate.x));
    let afloat = 0;
    let walled = 0;
    const xs = [];
    for (let i = 0; i < 48; i++) {
      await t.waitGame(0.25);
      const c = await t.read(() => {
        const c = sluice.game.byId.crate;
        const g = sluice.game;
        let n = 0;
        for (let y = Math.round(c.y / 2); y < Math.round(c.y / 2) + 4; y++) for (let x = Math.round(c.x / 2); x < Math.round(c.x / 2) + 6; x++) if (g.level.base[y * 720 + x] & 3) n++;
        return { x: c.x, y: c.y, afloat: c.afloat, walled: n };
      });
      xs.push(c.x);
      if (c.afloat) afloat++;
      if (c.walled) walled++;
      if (i === 24) await t.teleport(c.x + 20, 300);
      if (i === 28) await t.shoot('crate-drifting');
    }
    check('in a channel with a current it floats and drifts downstream', afloat > 24 && xs.at(-1) - x0 > 40, `from ${x0} to ${xs.at(-1).toFixed(0)}, afloat ${afloat} of 48 looks`);
    check('and stays in the level, in no wall', walled === 0 && xs.at(-1) < 41 * TILE);
    check('no errors on the console', t.errors.length === 0, [...new Set(t.errors)].slice(0, 3).join(' | '));
    await t.close();
  }
}
