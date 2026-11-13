// The crate's own check on the real liquid, in the made-up levels of tools/kinds/water.js served
// to the page for the length of the check (tools/kinds/lab.js): it rides a flooding basin up with the player aboard, sits half under once the water is still, and drifts down a channel. The game is driven
// through the test API, and the lamp the crate is wired from is thrown by setting its `out`, which
// nothing else sets.
//
//   node tools/kinds/crate/liquid.mjs              on Chromium's CPU adapter
//   node tools/kinds/crate/liquid.mjs --gpu        on the machine's GPU
//   --shots dir                                   a picture at each moment worth seeing, at 960x540,
//   --phone                                       or at 844x390 on a touch screen
//
// It is not in `npm run check`, which is Node only; `npm run full` runs it.
import { mkdirSync } from 'node:fs';
import { openLab } from '../lab.js';
import { BASIN } from '../water.js';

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

async function crate(check) {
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
    // It drifts with the flood's current, and carries its rider as it goes. Where the flood rises
    // faster than the crate does, it floats the rider off the lid for a moment, and they come back
    // down onto it, carried along with it, not left where it was.
    const back = rows.findLastIndex(([, r]) => !r[2]);
    check('with the player aboard nearly all the way and back on it after any splash, never inside anything', aboard >= rows.length * 0.9 && back < rows.length - 60 && inside === 0, `aboard ${aboard} of ${rows.length} frames, the last frame off it ${back}, inside anything in ${inside}`);
    // Each frame it moved across with the rider aboard before and after: where they stand on its lid.
    const steps = rows.slice(1).map(([, r], i) => [rows[i][1], r]).filter(([a, b]) => a[2] && b[2] && a[7] !== b[7]);
    const moved = steps.length;
    const kept = steps.filter(([a, b]) => Math.abs(b[5] - b[7] - (a[5] - a[7])) <= 2.5).length;
    check('as it drifts with the current, its rider goes with it', moved > 0 && kept === moved, `${kept} of ${moved} frames it moved across with the rider aboard kept them where they stood on it`);
    // Once the flood has settled, it sits still: every frame for three seconds, after four more.
    await t.waitGame(4);
    await t.record((g) => Math.round(g.byId.crate.y / 2) * 2);
    await t.waitGame(3);
    const late = (await t.stop()).map(([, y]) => y);
    const turns = late.slice(1).filter((y, i) => y !== late[i]).length;
    // The flood's current carries it, rider and all, to the basin's far wall, where the water laps
    // a pixel or two against the stone after it has settled: it stays within a cell of where it
    // sits there, and does not walk about.
    const spread = Math.max(...late) - Math.min(...late);
    check('never jumping, and settled once the water is: within a cell of where it sits', jumps === 0 && spread <= 2 && turns <= 6, `${jumps} jumps in ${rows.length} frames; it moved ${turns} times in ${late.length} settled frames, at ${[...new Set(late)].join(', ')}`);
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
    // The rider walks off the crate into the water, on the side with room, away from the wall it
    // has drifted to: it is free of them, and floats on, unridden.
    const left = c.x - BASIN.x0 * TILE > (BASIN.x1 + 1) * TILE - (c.x + 12);
    await t.hold(left ? { left: true } : { right: true });
    await t.waitGame(1.5);
    await t.hold({ left: false, right: false });
    const p = await t.player();
    const off = left ? p.x + 10 < c.x : p.x > c.x + 12;
    check('the rider walks off into the water, free', off && !(await t.inside()), `at ${p.x.toFixed(0)}, the crate at ${c.x.toFixed(0)}, walked ${left ? 'left' : 'right'}`);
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

await crate(check);
console.log(failed ? `\n${failed} failed` : '\nthe crate holds, on the real liquid');
process.exit(failed ? 1 : 0);
