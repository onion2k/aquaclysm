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
import '../../steady.mjs';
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

// The basin's water, from a census, between two columns of level pixels: the top of the highest
// row of cells there holding half a particle a cell or more.
function surfaceIn(all, a, b) {
  const rows = {};
  for (const p of all) if (p[4] > 0.5 && p[1] > BASIN.top * TILE && p[0] > a && p[0] < b) rows[Math.floor(p[1] / 2)] = (rows[Math.floor(p[1] / 2)] ?? 0) + 1;
  return Math.min(...Object.entries(rows).filter(([, n]) => n >= (b - a) / 4).map(([r]) => Number(r) * 2));
}
// And to a fraction of a pixel: rows a pixel high, the water's own a row taken from 4 to 14 pixels
// under the first of three rows running with any in them (so that a drop in the air is not the
// surface), and the surface where the rows first hold half of that, read between the two rows
// either side of it. A row of cells is two pixels, and the crate's waterline is to be told to less.
function fine(all, a, b) {
  const rows = new Map();
  for (const p of all) if (p[4] > 0.5 && p[1] > BASIN.top * TILE && p[0] > a && p[0] < b) rows.set(Math.floor(p[1]), (rows.get(Math.floor(p[1])) ?? 0) + 1);
  const ys = [...rows.keys()].sort((x, y) => x - y);
  const y0 = ys.find((y) => rows.get(y + 1) && rows.get(y + 2));
  let bulk = 0;
  for (let y = y0 + 4; y < y0 + 14; y++) bulk += rows.get(y) ?? 0;
  bulk /= 10;
  for (let y = y0 - 1; y < y0 + 14; y++) {
    const n = rows.get(y) ?? 0;
    if (n >= bulk / 2) return y - (n - bulk / 2) / Math.max(1e-9, n - (rows.get(y - 1) ?? 0));
  }
  return NaN;
}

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
    // Each frame weighed by the game's time it stood for, so that a slow adapter, which draws fewer
    // frames of the game and some of them three steps long, is held to the same.
    const span = rows.at(-1)[0] - rows[0][0];
    const aboard = rows.slice(1).reduce((a, [time, r], i) => a + (r[2] ? time - rows[i][0] : 0), 0);
    const inside = rows.filter(([, r]) => r[3]).length;
    check('it rides the flooding basin up', rose > 40 && afloat, `risen ${rose.toFixed(1)}px in 16 seconds`);
    // It drifts with the flood's current, and carries its rider as it goes. Where the flood rises
    // faster than the crate does, it floats the rider off the lid for a moment, and they come back
    // down onto it, carried along with it, not left where it was.
    const back = rows.findLastIndex(([, r]) => !r[2]);
    const backFor = back < 0 ? span : rows.at(-1)[0] - rows[back][0];
    check(
      'with the player aboard nearly all the way and back on it after any splash, never inside anything',
      aboard >= span * 0.9 && backFor >= 1 && inside === 0,
      `aboard ${aboard.toFixed(1)} of ${span.toFixed(1)} seconds, back on it for the last ${backFor.toFixed(1)}, inside anything in ${inside} frames`,
    );
    // Each frame it moved across with the rider aboard before and after: where they stand on its lid.
    const steps = rows.slice(1).map(([, r], i) => [rows[i][1], r]).filter(([a, b]) => a[2] && b[2] && a[7] !== b[7]);
    const moved = steps.length;
    const kept = steps.filter(([a, b]) => Math.abs(b[5] - b[7] - (a[5] - a[7])) <= 2.5).length;
    check('as it drifts with the current, its rider goes with it', moved > 0 && kept === moved, `${kept} of ${moved} frames it moved across with the rider aboard kept them where they stood on it`);
    // Four seconds more, and then four seconds in which where it sits is noted every frame, and the
    // water every quarter of a second of the game's clock. The basin's water does not come to rest:
    // it sloshes from wall to wall every two seconds or so, and in some runs the slosh grows rather
    // than dies away, to 16 pixels from crest to trough at the walls a minute after the flood, with
    // no player in the basin at all. The flood's current carries the crate, rider and all, towards
    // a wall, where the slosh is greatest, and there it bobs with the water by a cell or two, which
    // a check that it sits still once the water is (within a cell, six moves at most in three
    // seconds) failed one run in three. So it is held to the water it is in.
    await t.waitGame(4);
    await t.record((g) => Math.round(g.byId.crate.y / 2) * 2);
    const t0 = await t.gameTime();
    const looks = [];
    for (let k = 0; k < 16; k++) {
      while ((await t.gameTime()) < t0 + k * 0.25) await t.page.waitForTimeout(50);
      const [all, at] = await Promise.all([t.census(), t.read(() => ({ x: sluice.game.byId.crate.x, top: Math.round(sluice.game.byId.crate.y / 2) * 2 }))]);
      looks.push({ ...at, mid: fine(all, (BASIN.x0 + 2) * TILE, (BASIN.x0 + 8) * TILE), beside: surfaceIn(all, at.x - 2, at.x + 14) });
    }
    while ((await t.gameTime()) < t0 + 4) await t.page.waitForTimeout(50);
    const notes = await t.stop();
    const late = notes.map(([, y]) => y);
    // A twitch is a move of a cell back the way it came within half a second of the move before it:
    // a crate chasing its own late reading, which the water does not do. Following the slosh, it
    // turns at a crest or a trough: untouched, its quickest turn was 0.75 seconds after the move
    // before it, and it twitched in none of the 22 runs whose every move was noted, 17 on the GPU and 5 on the CPU adapter. With its reading taken raw, without its
    // slack or its smoothing, it turned 0.02 seconds after on the GPU (26 to 51 twitches in four
    // seconds) and 0.05 to 0.25 on the CPU adapter (1 to 3).
    let twitches = 0;
    let last = null;
    for (let i = 1; i < notes.length; i++) {
      if (late[i] === late[i - 1]) continue;
      const way = Math.sign(late[i] - late[i - 1]);
      if (last && way !== last.way && notes[i][0] - last.at < 0.5) twitches++;
      last = { way, at: notes[i][0] };
    }
    // And it goes up and down no further than the water beside it does, and a cell for its slack.
    const spread = Math.max(...late) - Math.min(...late);
    const beside = looks.map((l) => l.beside);
    const water = Math.max(...beside) - Math.min(...beside);
    check(
      'never jumping, and settled with the water: it bobs no further than the water beside it, and never twitches',
      jumps === 0 && twitches === 0 && spread <= water + 2 && looks.length === 16,
      `${jumps} jumps in ${rows.length} frames; over four seconds it moved between ${Math.min(...late)} and ${Math.max(...late)} as the water beside it went between ${Math.min(...beside)} and ${Math.max(...beside)}, twitching ${twitches} times in ${late.length} frames`,
    );
    const c = await t.read(() => ({ x: sluice.game.byId.crate.x }));
    // It sits in the water, half under: its waterline, half way down it, at the surface the
    // particles themselves stand at, across the middle of the basin, clear of its walls (where the
    // slosh is greatest) and of the stream that filled it. Where the crate sat every frame, and the
    // surface at each of the sixteen looks, are each taken as their mean over the four seconds,
    // since one look at a sloshing basin is a look at a crest or a trough. The count puts the
    // surface a pixel or so under where the crate takes it to be, and the crate rests anywhere
    // within its slack of where it means to be: untouched, its waterline was 2.5 over the surface to 0.1 under it in 11 runs on the GPU, and 3.2 to 0.9 over
    // it in 2 on the CPU adapter. Sunk six
    // pixels deeper than it should be, its lid two pixels under the water, it was 3.7 to 5.1 under in
    // 13 runs on both adapters. So
    // the bar is 2.5 under to 5.5 over. A crate sunk four pixels too deep, its lid at the waterline,
    // read 1.0 to 3.7 under in eight runs, about the bar: that is finer than this can tell from
    // the wobble of its slack and of the water.
    const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
    const line = mean(late) + 4 - mean(looks.map((l) => l.mid));
    check('it sits in the water, its waterline half way down it at the surface', line >= -5.5 && line <= 2.5, `its waterline ${Math.abs(line).toFixed(1)}px ${line > 0 ? 'under' : 'over'} the surface, over four seconds`);
    const w = await t.water(0);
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
