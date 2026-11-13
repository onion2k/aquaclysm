// Holds the front of house: the shell around the game, its saved record, the ghost and the
// governor. The parts that are plain logic are driven in Node with made-up times, frames and
// stores; the rest is driven in a real page in mode `dry`, which needs no GPU at all.
//
//   node tools/house.mjs                  the checks, about a minute
//   node tools/house.mjs --shots tmp/house and pictures of each screen at both sizes
//
// The levels are checked with a made-up second level put in the registry for the length of the
// check, by serving the page another `src/levels/index.js`: nothing of it is kept.
//
// It exits non-zero when anything fails.
import { mkdirSync, readFileSync } from 'node:fs';
import * as shellModule from '../src/shell.js';
import { open } from './browser.mjs';
import { T } from '../src/tuning.js';
import { SHELL, medalFor, nextMedal, createSplits, splitDelta, buzzFor, createShell, createGovernor, GOVERNOR } from '../src/shell.js';
import { loadSave, saveRun, readRecord, SAVE } from '../src/save.js';
import { createRecorder, createGhost, cleanGhost, GHOST } from '../src/ghost.js';
import { levelById } from '../src/levels/index.js';
import { EFFECTS } from '../src/effects/index.js';

// Level one's medals and splits, which are the level's own.
const { medals: MEDALS, splits: SPLITS } = levelById('one').build();

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const shots = arg('--shots');
if (shots) mkdirSync(shots, { recursive: true });

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const near = (a, b, by = 1e-9) => Math.abs(a - b) <= by;

// A store like localStorage, kept in a Map, that can be made to refuse writes.
const fakeStore = (entries = {}) => {
  const data = new Map(Object.entries(entries));
  return {
    data,
    full: false,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem(k, v) {
      if (this.full && v.length > 400) throw new Error('QuotaExceededError');
      data.set(k, String(v));
    },
    removeItem: (k) => data.delete(k),
  };
};

console.log('-- medals and splits, from made-up times');
{
  check('the medals are the level\'s, and are no longer the shell\'s', !('medals' in SHELL) && MEDALS.map((m) => `${m.name} ${m.time}`).join() === 'gold 90,silver 130,bronze 180', MEDALS.map((m) => `${m.name} ${m.time}`).join());
  const [gold, silver, bronze] = MEDALS;
  const medal = (t) => medalFor(t, MEDALS);
  check('a clock on the gold line is gold, a hair over is silver', medal(gold.time) === 'gold' && medal(gold.time + 0.01) === 'silver');
  check('the silver and bronze lines are where they say', medal(silver.time) === 'silver' && medal(bronze.time) === 'bronze' && medal(bronze.time + 0.01) === null);
  check('no clock, a negative one or not a number earns nothing', [null, undefined, 0, -3, NaN, Infinity, '50'].every((t) => medal(t) === null));
  check('a level without medals has none to win, and rubbish for medals is none', medalFor(10, undefined) === null && medalFor(10, 'gold') === null && nextMedal(10, [{ name: 'gold', time: -1 }]) === null);
  const next = nextMedal(silver.time - 5, MEDALS);
  check('the next medal up from a slow silver is gold, the gap off', next?.name === 'gold' && near(next.off, silver.time - 5 - gold.time));
  check('the next medal up from a slow bronze is silver', nextMedal(silver.time + 5, MEDALS)?.name === 'silver');
  check('there is nothing up from gold', nextMedal(gold.time - 1, MEDALS) === null);

  const s = createSplits(SPLITS);
  const made = [
    s.note({ type: 'jetOn' }, 1),
    s.note({ type: 'valve', id: 'valve1' }, 4.5),
    s.note({ type: 'valve', id: 'valve1' }, 9),
    s.note({ type: 'valve', id: 'valve2' }, 9.5),
    s.note({ type: 'gateOpen', id: 'gate' }, 20.25),
    s.note({ type: 'doorOpen', id: 'gate' }, 21),
    s.note({ type: 'win', id: 'exit' }, 99),
  ];
  check('a split is made at the first of each event from its own part, and no other', made.join() === '-1,0,-1,-1,1,-1,4' && s.times.join() === '4.5,20.25,,,99', `${made.join()}; ${s.times.join()}`);
  // A made-up level of three splits, one of them a win at its second exit: the run has three.
  const three = createSplits([
    { event: 'gem', id: 'g2', say: 'GEM' },
    { event: 'win', id: 'east', say: 'EAST' },
    { event: 'bloom', id: 's1', say: 'BLOOM' },
  ]);
  const said = [three.note({ type: 'win', id: 'west' }, 3), three.note({ type: 'gem', id: 'g2' }, 4), three.note({ type: 'win', id: 'east' }, 7), three.note({ type: 'valve', id: 'valve1' }, 8)];
  check("a level's splits are its own, as many as it says, each from its own part", three.times.length === 3 && said.join() === '-1,0,1,-1' && three.times.join() === '4,7,', `${said.join()}; ${three.times.join()}`);
  check('a level with no splits splits nowhere', createSplits([]).times.length === 0 && createSplits([]).note({ type: 'win', id: 'exit' }, 5) === -1 && createSplits().times.length === 0);
  const best = [5, 19, 40, 60, 100];
  check('a split ahead of the best is negative, behind is positive', near(splitDelta(s.times, best, 0), -0.5) && near(splitDelta(s.times, best, 1), 1.25) && near(splitDelta(s.times, best, 4), -1));
  check('a split that is missing on either side has no delta', splitDelta(s.times, best, 2) === null && splitDelta(s.times, [null, 1, 1, 1, 1], 0) === null && splitDelta(s.times, 'rubbish', 0) === null);
  check("level one's splits are its five mechanisms in order, each from its part", SPLITS.map((x) => `${x.event}@${x.id}:${x.say}`).join() === 'valve@valve1:VALVE,gateOpen@gate:GATE,liftTop@lift:LIFT,doorOpen@door:DOOR,win@exit:EXIT');
  check('the shell keeps no splits of its own', !('SPLITS' in shellModule) && !('SPLIT_NAMES' in shellModule));
  check('a buzz for a valve and a win, a hard landing, and none for a soft one or a jet', buzzFor({ type: 'valve' }) && buzzFor({ type: 'win' }) && buzzFor({ type: 'land', speed: 400 }) && !buzzFor({ type: 'land', speed: 50 }) && !buzzFor({ type: 'jetOn' }));
  check("a part's buzz is its effect's", JSON.stringify(buzzFor({ type: 'gem' })) === JSON.stringify(EFFECTS.gem.buzz.gem) && JSON.stringify(buzzFor({ type: 'gateOpen' })) === JSON.stringify(EFFECTS.bars.buzz.gateOpen));
}

console.log('-- the shell, stepped by hand');
{
  const s = createShell();
  check('it starts on the title', s.state === 'title');
  check('on the title any key starts, and Shift or a function key does not', s.key('KeyQ') === 'start' && s.key('ShiftLeft') === null && s.key('F12') === null && s.key('Tab') === null);
  check('M is the sound and F is fullscreen in every state', s.key('KeyM') === 'mute' && s.key('KeyF') === 'fullscreen');
  check('a touch anywhere starts from the title', s.touch('screen') === 'start');
  s.start();
  check('playing: Escape and P pause, R restarts, an arrow does nothing to the shell', s.key('Escape') === 'pause' && s.key('KeyP') === 'pause' && s.key('KeyR') === 'restart' && s.key('ArrowLeft') === null);
  check('playing: a touch on the screen does nothing, on the pause button pauses', s.touch('screen') === null && s.touch('pause') === 'pause');
  s.pause();
  check('paused: any key goes on, and R restarts', s.key('Space') === 'resume' && s.key('KeyR') === 'restart' && s.touch('screen') === 'resume');
  s.resume();
  s.clear();
  check('cleared: a key is refused until the screen has stood', s.state === 'cleared' && s.key('Space') === null && s.touch('screen') === null);
  for (let i = 0; i < Math.ceil(SHELL.clearedHold / T.step) + 1; i++) s.tick(T.step);
  check('cleared: then any key or touch goes again', s.key('Space') === 'again' && s.touch('screen') === 'again');
  check('a change is said once: pausing twice changes nothing the second time', s.again() && s.pause() && !s.pause() && s.state === 'paused');
  check('the title is left only by start', !createShell().again() && !createShell().pause());

  const one = createShell('title', 1);
  check('with one level, an arrow on the title starts it, as any key does', one.key('ArrowDown') === 'start' && one.key('ArrowUp') === 'start' && !one.onward);
  const two = createShell('title', 2);
  check('with two levels, up and down on the title choose, and any other key starts', two.key('ArrowDown') === 'later' && two.key('ArrowUp') === 'earlier' && two.key('Space') === 'start' && two.chosen === 0);
  check('choosing goes round, and says when it changed anything', two.choose(1, true) && two.chosen === 1 && two.choose(1, true) && two.chosen === 0 && !two.choose(0) && two.choose(1) && two.chosen === 1);
  check('a level touched on the title starts it', two.touch({ level: 0 }) === 'start');
  two.choose(0);
  two.start();
  two.clear();
  for (let i = 0; i < Math.ceil(SHELL.clearedHold / T.step) + 1; i++) two.tick(T.step);
  check('cleared with a level after it: N goes on to it, a touch on it does, and any other key goes again', two.onward && two.key('KeyN') === 'onward' && two.key('Enter') === 'onward' && two.touch('onward') === 'onward' && two.key('Space') === 'again');
  two.choose(1);
  check('cleared on the last level: there is none to go on to, and N goes again', !two.onward && two.key('KeyN') === 'again' && two.touch('onward') === 'again');
}

console.log('-- the saved record, read as if anyone had written it');
{
  const L = 'one';
  const fresh = loadSave(L, fakeStore());
  check('an empty store is an empty record, with no splits', fresh.best.time === null && fresh.best.gems === 0 && fresh.ghost === null && Array.isArray(fresh.best.splits) && fresh.best.splits.length === 0);

  const v1 = loadSave(L, fakeStore({ [SAVE.old]: JSON.stringify({ time: 123.4, gems: 3, blooms: 2 }) }));
  check('an old v1 record loads, with no splits and no ghost', v1.best.time === 123.4 && v1.best.gems === 3 && v1.best.blooms === 2 && v1.ghost === null && v1.best.splits.length === 0);
  check('the v1 record belongs to the first level only', loadSave('two', fakeStore({ [SAVE.old]: JSON.stringify({ time: 50, gems: 1, blooms: 1 }) })).best.time === null);

  const rec = createRecorder();
  const g = { player: { x: 48, y: 434, facing: 1, thrusting: false } };
  for (let i = 0; i < 600; i++) {
    g.player.x = 48 + i * 0.5;
    rec.sample(g);
  }
  const run = { time: 10, gems: 4, blooms: 1, splits: [2, 4, null, null, 10], ghost: rec.finish() };
  const store = fakeStore();
  const saved = saveRun(L, fresh, run, store);
  const back = loadSave(L, store);
  check('a run is saved and read back whole', back.best.time === 10 && back.best.gems === 4 && back.best.splits.join() === '2,4,,,10' && back.ghost?.data === run.ghost.data, store.getItem(SAVE.key)?.slice(0, 90));
  check('the new record is under a new key, and the old one is left alone', store.data.has(SAVE.key) && !store.data.has(SAVE.old) && SAVE.key !== SAVE.old);

  const slower = saveRun(L, saved, { time: 12, gems: 7, blooms: 0, splits: [1, 1, 1, 1, 12], ghost: rec.finish() }, store);
  check('a slower run keeps the quicker clock, splits and ghost, and raises the most gems', slower.best.time === 10 && slower.best.gems === 7 && slower.best.blooms === 1 && slower.best.splits.join() === '2,4,,,10');

  saveRun('two', loadSave('two', store), { time: 30, gems: 1, blooms: 1, splits: [null, null, null, null, 30], ghost: null }, store);
  check("a second level's best sits beside the first's in the same record", loadSave('two', store).best.time === 30 && loadSave(L, store).best.time === 10 && Object.keys(readRecord(store).levels).join() === 'one,two');

  const junk = [
    'not json',
    '[]',
    'null',
    '42',
    JSON.stringify({ v: 3, levels: { one: { time: 5 } } }),
    JSON.stringify({ v: 2, levels: [] }),
    JSON.stringify({ v: 2, levels: { one: { time: -5, gems: -1, blooms: 1.5 } } }),
    JSON.stringify({ v: 2, levels: { one: { time: 'NaN', gems: '9' } } }),
    JSON.stringify({ v: 2, levels: { one: { time: 1e9 } } }),
    JSON.stringify({ v: 2, levels: { one: { time: 50, ghost: { every: 6, data: '%%%%' } } } }),
    JSON.stringify({ v: 2, levels: { one: { time: 50, ghost: { every: 6, data: 'A'.repeat(GHOST.most * 4 + 4) } } } }),
    JSON.stringify({ v: 2, levels: { one: { time: 50, splits: new Array(100000).fill(1) } } }),
    'x'.repeat(SAVE.most + 1),
    JSON.stringify({ v: 2, levels: { one: { time: 50, splits: new Array(SAVE.splits + 1).fill(1) } } }),
    JSON.stringify({ v: 2, levels: { one: { time: 50, splits: 'rubbish' } } }),
    JSON.stringify({ v: 2, levels: { one: { time: 50, splits: [1, 'two', -3, null, 1e9, { t: 1 }, 7] } } }),
  ];
  const results = junk.map((raw) => {
    try {
      const s = loadSave(L, fakeStore({ [SAVE.key]: raw }));
      return { time: s.best.time, gems: s.best.gems, blooms: s.best.blooms, ghost: s.ghost, splits: s.best.splits.length, list: s.best.splits };
    } catch (err) {
      return { threw: err.message };
    }
  });
  check('rubbish never throws', results.every((r) => !r.threw), results.filter((r) => r.threw).map((r) => r.threw).join());
  check('rubbish never gives a negative, huge or wrong-typed number', results.every((r) => (r.time === null || (r.time > 0 && r.time < SAVE.longest)) && Number.isInteger(r.gems) && r.gems >= 0 && Number.isInteger(r.blooms)));
  check('a wrong ghost or wrong splits are refused, and the sound clock beside them kept', results[9].time === 50 && results[9].ghost === null && results[10].ghost === null && results[11].splits === 0 && results[11].time === 50);
  check(`splits longer than ${SAVE.splits}, or not a list, are none at all, the clock kept`, results[13].splits === 0 && results[14].splits === 0 && results[13].time === 50 && results[14].time === 50, `${results[13].splits} and ${results[14].splits}`);
  check('each split is a clock or null, whatever was written in its place', results[15].list.join() === '1,,,,,,7' && results[15].list.length === 7, JSON.stringify(results[15].list));
  check('a negative clock, a clock of a billion seconds and a string are each no clock', results[6].time === null && results[7].time === null && results[8].time === null && results[7].gems === 0);
  check('a record too long to be ours is not even parsed', results[12].time === null);

  // The golden gem, found or not: a field added to v2 with a default, so every record written
  // before it still loads whole, and once found it stays found, as the most gems are kept.
  check('an empty store, an old v1 record and a v2 record from before the field have no golden gem', fresh.best.gold === false && v1.best.gold === false && back.best.gold === false);
  const before = loadSave(L, fakeStore({ [SAVE.key]: JSON.stringify({ v: 2, levels: { one: { time: 50, gems: 4, blooms: 1, splits: [1, 2, 3, 4, 50], ghost: null } } }) }));
  check('a record written before the field loads whole', before.best.time === 50 && before.best.gems === 4 && before.best.splits.join() === '1,2,3,4,50' && before.best.gold === false);
  // Any length from none to SAVE.splits is a level's own splits, and is kept as it was.
  const lengths = [0, 1, 3, 5, SAVE.splits].map((n) => {
    const list = Array.from({ length: n }, (_, i) => i + 1);
    const store = fakeStore({ [SAVE.key]: JSON.stringify({ v: 2, levels: { one: { time: 50, splits: list } } }) });
    const read = loadSave(L, store).best.splits;
    const kept = saveRun(L, loadSave(L, fakeStore()), { time: 40, splits: list }, store);
    return read.join() === list.join() && read.length === n && kept.best.splits.length === n && loadSave(L, store).best.splits.join() === list.join();
  });
  check(`splits of any length from none to ${SAVE.splits} are read, saved and read back whole`, lengths.every(Boolean), lengths.join());
  const goldStore = fakeStore();
  const found = saveRun(L, fresh, { ...run, gold: true }, goldStore);
  const later = saveRun(L, found, { ...run, time: 9, gold: false }, goldStore);
  check('a run that found the golden gem is saved as found, and a later run without it keeps it found', found.best.gold === true && loadSave(L, goldStore).best.gold === true && later.best.gold === true && later.best.time === 9);
  check('a run without it saves it as not found', saveRun(L, fresh, run, fakeStore()).best.gold === false);
  const goldJunk = ['"yes"', '1', '{}', '[true]', 'null'].map((v) => loadSave(L, fakeStore({ [SAVE.key]: `{"v":2,"levels":{"one":{"time":50,"gold":${v}}}}` })).best);
  check('anything but true is not found, and the clock beside it is kept', goldJunk.every((b) => b.gold === false && b.time === 50));
  check('a golden gem with no clock is not found', loadSave(L, fakeStore({ [SAVE.key]: '{"v":2,"levels":{"one":{"gold":true}}}' })).best.gold === false);

  const full = fakeStore();
  full.full = true;
  const kept = saveRun(L, fresh, run, full);
  check('a store too full for the ghost keeps the record without it', kept.best.time === 10 && loadSave(L, full).best.time === 10 && loadSave(L, full).ghost === null);
  const refused = { getItem: () => null, setItem: () => { throw new Error('SecurityError'); } };
  check('a forbidden store loses the record and nothing else', saveRun(L, fresh, run, refused).best.time === 10 && loadSave(L, null).best.time === null);
}

console.log('-- the ghost, recorded and replayed in Node');
{
  const rec = createRecorder();
  const g = { player: { x: 0, y: 0, facing: 1, thrusting: false } };
  const path = [];
  const steps = 60 / T.step;
  for (let i = 1; i <= steps; i++) {
    const t = i * T.step;
    g.player.x = 40 + 30 * t - 0.25 * t * t;
    g.player.y = 300 + 40 * Math.sin(t * 1.3);
    g.player.facing = Math.sin(t) > 0 ? 1 : -1;
    g.player.thrusting = Math.cos(t * 2) > 0;
    rec.sample(g);
    path.push({ t, x: g.player.x, y: g.player.y });
  }
  const record = rec.finish();
  const bytes = JSON.stringify(record).length;
  check('a minute of run is stored small', bytes < 2500, `${bytes} bytes for a minute, ${rec.samples} samples`);
  const ghost = createGhost(record);
  let worst = 0;
  for (const p of path) {
    const at = ghost.at(p.t);
    if (p.t <= ghost.length + 1e-9) worst = Math.max(worst, at ? Math.hypot(at.x - p.x, at.y - p.y) : Infinity);
  }
  check('the ghost replays the path it was given to within a pixel', worst <= 1, `${worst.toFixed(2)} px at worst over ${path.length} steps`);
  check('the ghost is gone once its run is over, and is where it started before it began', ghost.at(path.at(-1).t + 1) === null && Math.abs(ghost.at(0)?.x - path[0].x) <= 1);
  check("the ghost lasts to the run's very last step, after its last sample", (steps - 1) % GHOST.every !== 0 && !!ghost.at(path.at(-1).t));
  check('the same record walks the same path twice', JSON.stringify(createGhost(record).at(17.3)) === JSON.stringify(createGhost(record).at(17.3)));
  check('a record that is not one is no ghost', [null, 5, { every: 0, data: 'AAAA' }, { every: 6, data: 'AAA' }, { every: 6, data: 'AA!A' }, { every: 6, data: '////' }].every((r) => cleanGhost(r) === null && createGhost(r) === null));
}

console.log('-- the governor, handed frame times');
{
  // A machine whose frames cost this many milliseconds at each quality.
  const run = (gov, cost, seconds, every) => {
    let t = 0;
    while (t < seconds * 1000) {
      const ms = typeof cost === 'function' ? cost(gov.quality, t) : cost[gov.quality];
      gov.feed(ms);
      t += ms;
      every?.(t, gov.quality);
    }
  };
  {
    const gov = createGovernor();
    let first = null;
    run(gov, [15, 30, 45], 8, (t, q) => first === null && q < 2 && (first = t));
    check('slow frames turn the quality down, and not at once', first !== null && first > 1500 && first < 5000, `first step down after ${(first / 1000).toFixed(1)}s`);
    check('and down again to the cheapest when that is not enough', gov.quality === 0);
    let up = null;
    const at0 = gov.changes;
    run(gov, [10, 10, 10], 120, (t, q) => up === null && q > 0 && (up = t));
    check('fast frames turn it back up, slowly', up !== null && up > 15000 && up < 30000 && gov.quality === 2, `first step up after ${(up / 1000).toFixed(1)}s, ${gov.changes - at0} changes`);
  }
  {
    // Cheap enough at 0 to try 1 again now and then, and too dear at 1 to stay there.
    const gov = createGovernor();
    const when = [];
    let was = gov.quality;
    run(gov, [15, 30, 45], 300, (t, q) => q !== was && (when.push(Math.round(t / 1000)), (was = q)));
    const later = when.filter((t) => t > 60).length;
    const gaps = when.slice(2).map((t, i, a) => (i % 2 ? null : (a[i + 2] ?? Infinity) - t)).filter((g) => g !== null);
    check('a machine on the edge of a tier tries the dearer one ever more rarely', later <= 4 && gaps.every((g, i) => i === 0 || g > gaps[i - 1]), `changes at ${when.join(', ')} s`);
  }
  {
    // A screen that only shows 30 frames a second is slow at every tier: stepping down buys nothing.
    const gov = createGovernor();
    run(gov, [33.3, 33.3, 33.3], 300);
    check('a pace the quality cannot change is learnt and left at the top', gov.quality === 2 && gov.changes <= 2, `${gov.changes} changes, pace ${gov.pace.toFixed(1)}ms`);
  }
  {
    const gov = createGovernor();
    run(gov, (q, t) => (Math.floor(t / 16.7) % 40 === 0 ? 120 : 16.7), 30);
    for (let i = 0; i < 20; i++) gov.feed(5000);
    check('hitches and a hidden tab are not counted as slow', gov.quality === 2 && gov.changes === 0, `${gov.changes} changes`);
  }
  check('the governor reads no clock of its own', !/performance|Date\.now|requestAnimationFrame/.test(createGovernor.toString()), `windows of ${GOVERNOR.windowMs}ms`);
}

console.log('-- in the page, in mode dry');
const desk = await open({ mode: 'dry', title: true, governor: true });
{
  const { page, read } = desk;
  const shell = () => read(() => sluice.shell.state);
  const time = () => read(() => sluice.game.time);
  // Waits for the shell's own clock, which runs on the game's fixed steps in every state.
  const waitShell = async (seconds) => {
    const until = (await read(() => sluice.shell.clock)) + seconds;
    while ((await read(() => sluice.shell.clock)) < until) await page.waitForTimeout(100);
  };
  const lit = (x0, y0, x1, y1) =>
    read(
      ([x0, y0, x1, y1]) => {
        const d = document.getElementById('hud').getContext('2d').getImageData(x0, y0, x1 - x0, y1 - y0).data;
        let n = 0;
        for (let i = 3; i < d.length; i += 4) n += d[i] > 0 ? 1 : 0;
        return n;
      },
      [x0, y0, x1, y1],
    );

  await waitShell(1);
  check('the title shows first, its name drawn on the readouts', (await shell()) === 'title' && (await lit(140, 30, 340, 90)) > 2000, `${await lit(140, 30, 340, 90)} lit pixels where the name is`);
  check("the game's clock does not move on the title", (await time()) === 0);
  // The wall lanterns flicker on the title, where the game's clock stands still: the picture has
  // a clock of its own. The flame is a white stroke in the lantern, a row higher or lower as it
  // flickers; it is found on the screen behind the liquid, wherever the title's slow drift has
  // put it, by how far it stands above the lantern's slate foot, a row of five.
  const flame = () =>
    read(async () => {
      const { C } = await import('/src/palette.js');
      const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join();
      const cam = sluice.camera.view();
      const lamps = sluice.game.parts.filter((p) => p.kind === 'lamp').map((l) => ({ x: Math.round(l.x - cam.x), y: Math.round(l.y - cam.y) }));
      const l = lamps.find((l) => l.x > 20 && l.y > 20 && l.x < 460 && l.y < 250);
      if (!l) return null;
      const [x0, y0, w, h] = [l.x - 12, l.y - 12, 24, 24];
      const d = document.getElementById('back').getContext('2d').getImageData(x0, y0, w, h).data;
      const at = (want) => {
        const out = [];
        for (let i = 0; i < w * h; i++) if (`${d[i * 4]},${d[i * 4 + 1]},${d[i * 4 + 2]}` === want) out.push({ x: i % w, y: Math.floor(i / w) });
        return out;
      };
      const slate = new Set(at(rgb(C.slate)).map((p) => `${p.x},${p.y}`));
      const white = at(rgb(C.white));
      const above = (f) => white.filter((p) => p.x === f.x && f.y - p.y >= 1 && f.y - p.y <= 3).map((p) => f.y - p.y);
      const foot = at(rgb(C.slate)).find((f) => [-2, -1, 1, 2].every((dx) => slate.has(`${f.x + dx},${f.y}`)) && above(f).length);
      return foot ? Math.max(...above(foot)) : null;
    });
  const flames = new Set();
  for (let i = 0; i < 24; i++) {
    flames.add(await flame());
    await page.waitForTimeout(60);
  }
  check('the lanterns flicker on the title, where the game stands still', flames.size >= 2 && !flames.has(null) && (await time()) === 0 && (await shell()) === 'title', [...flames].join(' and '));
  if (shots) await desk.shot(`${shots}/title-960.png`);

  await page.keyboard.press('Space');
  check('a key starts play', (await shell()) === 'playing');
  await desk.waitGame(0.5);
  check("the game's clock moves while playing", (await time()) >= 0.5);

  await page.keyboard.press('KeyP');
  const pausedAt = await time();
  await waitShell(1);
  check("P pauses, and the game's clock does not move while paused", (await shell()) === 'paused' && (await time()) === pausedAt, `${pausedAt.toFixed(3)}s then ${(await time()).toFixed(3)}s`);
  if (shots) await desk.shot(`${shots}/pause-960.png`);
  await page.keyboard.press('ArrowLeft');
  check('any key goes on', (await shell()) === 'playing');
  await page.keyboard.press('Escape');
  check('Escape pauses too', (await shell()) === 'paused');
  await page.keyboard.press('KeyR');
  check('R on the pause screen starts the run again', (await shell()) === 'playing' && (await time()) < 0.2);

  await read(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  check('hiding the tab pauses', (await shell()) === 'paused');
  await read(() => {
    delete document.hidden;
    delete document.visibilityState;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  check('and coming back leaves it paused for the player to go on', (await shell()) === 'paused');
  await page.keyboard.press('Space');

  // A run: walk right for a while, then step into the exit. The path is read as it goes, each
  // reading the game's clock and the player's place from the same step.
  const level = await read(() => ({ exit: sluice.game.parts.find((p) => p.kind === 'exit') }));
  await page.keyboard.press('KeyR');
  await page.keyboard.down('ArrowRight');
  const path = [];
  while ((await time()) < 2) {
    path.push(await read(() => ({ t: sluice.game.time, x: sluice.game.player.x, y: sluice.game.player.y })));
    await page.waitForTimeout(60);
  }
  await page.keyboard.up('ArrowRight');
  await desk.waitGame(0.6);
  path.push(await read(() => ({ t: sluice.game.time, x: sluice.game.player.x, y: sluice.game.player.y })));
  await desk.teleport(level.exit.x + 4, level.exit.y + 10);
  await desk.waitFor(() => sluice.shell.state === 'cleared', 2);
  const won = await read(() => ({ at: sluice.game.wonAt, save: sluice.save, raw: localStorage.getItem('sluice.save.v2') }));
  check('reaching the exit clears the level', (await shell()) === 'cleared');
  check('the run is saved as the best, with its splits and its ghost', near(won.save.best.time, won.at) && won.save.best.splits[4] === won.at && won.save.ghost?.data.length > 0, `${won.at.toFixed(2)}s, ${won.save.ghost?.data.length} characters of ghost`);
  check('the record is the new shape under the new key', JSON.parse(won.raw)?.v === 2 && !!JSON.parse(won.raw).levels?.one);
  check('the best is still read at sluice.best, as the tools expect', (await read(() => sluice.best.time)) === won.at);
  await page.keyboard.press('Space');
  check('a key is refused while the cleared screen has only just come up', (await shell()) === 'cleared');
  await waitShell(SHELL.clearedHold + 0.6);
  if (shots) await desk.shot(`${shots}/cleared-960.png`);
  await page.keyboard.press('Space');
  check('then a key goes again', (await shell()) === 'playing' && (await time()) < 0.3);

  const replay = await read((path) => path.map((p) => ({ ...p, ghost: sluice.ghost?.at(p.t) && { ...sluice.ghost.at(p.t) } })), path);
  const off = replay.map((p) => (p.ghost ? Math.hypot(p.ghost.x - p.x, p.ghost.y - p.y) : Infinity));
  check("the next run has a ghost, and it replays the same path", Math.max(...off) <= 2, `${replay.length} places, ${Math.max(...off).toFixed(2)} px apart at worst; ${JSON.stringify(replay.filter((p, i) => off[i] > 2).slice(0, 3))}`);
  await desk.waitGame(1.4);
  const race = await read(() => ({ ghost: sluice.ghost.at(sluice.game.time).x, player: sluice.game.player.x, drawn: sluice.ghostDrawn }));
  check('standing still, the ghost walks on ahead and is drawn', race.ghost > race.player + 40 && race.drawn, `ghost at ${race.ghost.toFixed(0)}, player at ${race.player.toFixed(0)}`);
  if (shots) await desk.shot(`${shots}/ghost-960.png`);

  const calls = await read(async () => {
    const calls = [];
    navigator.vibrate = (p) => calls.push(p) || true;
    const gem = sluice.game.parts.find((s) => s.kind === 'gem' && !s.taken);
    sluice.teleport(gem.x - 5, gem.y - 7);
    await new Promise((r) => setTimeout(r, 400));
    return calls;
  });
  check('a gem gives a short buzz where a phone can', calls.some((p) => JSON.stringify(p) === JSON.stringify(EFFECTS.gem.buzz.gem)), JSON.stringify(calls));

  const before = await read(() => ({ time: sluice.save.best.time, data: sluice.save.ghost?.data }));
  await page.reload();
  await page.waitForFunction(() => window.sluice);
  const after = await read(() => ({ time: sluice.save.best.time, data: sluice.save.ghost?.data, state: sluice.shell.state, ghost: !!sluice.ghost }));
  check('the best run and its ghost survive a reload', after.time === before.time && after.data === before.data && after.ghost, `${after.time}`);
  check('a reload opens on the title again', after.state === 'title');

  const loadWith = async (entries) => {
    await read((entries) => {
      localStorage.clear();
      for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v);
    }, entries);
    await page.reload();
    await page.waitForFunction(() => window.sluice);
    return read(() => ({ best: sluice.save.best, ghost: sluice.ghost, state: sluice.shell.state }));
  };
  const v1 = await loadWith({ 'sluice.best.v1': JSON.stringify({ time: 123.4, gems: 3, blooms: 2 }) });
  check('an old v1 record loads into the page', v1.best.time === 123.4 && v1.best.gems === 3 && v1.best.blooms === 2 && !v1.ghost);
  const errorsBefore = desk.errors.length;
  const junk = await loadWith({ 'sluice.save.v2': '{"v":2,"levels":{"one":{"time":-1,"gems":"lots","ghost":{"every":6,"data":"!!!!"}}}}', 'sluice.best.v1': '[1,2,3' });
  check('rubbish in storage is ignored and the page still opens', junk.best.time === null && junk.best.gems === 0 && !junk.ghost && junk.state === 'title' && desk.errors.length === errorsBefore, desk.errors.slice(errorsBefore).join(' | '));

  const golden = await loadWith({ 'sluice.save.v2': '{"v":2,"levels":{"one":{"time":99,"gems":16,"blooms":4,"gold":true}}}' });
  check('a record with the golden gem found loads into the page', golden.best.gold === true && golden.best.time === 99);

  const live = await read(async () => {
    const was = sluice.quality;
    for (let i = 0; i < 300; i++) sluice.governor.feed(sluice.governor.quality === 2 ? 60 : 12);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return { was, now: sluice.quality, pinned: sluice.governor.pinned };
  });
  check('the live governor turns the quality the post pass is given down', !live.pinned && live.was === 2 && live.now < 2, `${live.was} then ${live.now}`);
  check('the page raised no errors', desk.errors.length === 0, desk.errors.join(' | '));
}
await desk.close();

console.log('-- the tools still open straight into play');
{
  const tool = await open({ mode: 'dry' });
  const r = await tool.read(() => ({ state: sluice.shell.state, quality: sluice.quality, pinned: sluice.governor.pinned, keys: Object.keys(sluice) }));
  check('open() skips the title', r.state === 'playing');
  await tool.waitGame(0.3);
  check("and the game's clock moves at once", (await tool.gameTime()) >= 0.3);
  check('the quality is pinned for a tool, so its pictures do not change with the machine', r.pinned && r.quality === 2);
  const want = ['game', 'sensors', 'particles', 'best', 'posted', 'log', 'tuning', 'camera', 'fx', 'sound', 'restart', 'teleport', 'hold', 'shell', 'start', 'pause', 'resume', 'ghost', 'quality', 'governor', 'save'];
  check('the test API loses nothing and gains the shell, the ghost and the quality', want.every((k) => r.keys.includes(k)), want.filter((k) => !r.keys.includes(k)).join() || r.keys.length + ' keys');
  const p = await tool.read(() => {
    sluice.pause();
    const a = sluice.shell.state;
    sluice.resume();
    return [a, sluice.shell.state];
  });
  check('pause and resume from a test', p.join() === 'paused,playing');
  check('no errors', tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
  // A tool asks for a level by its id, and the page is opened on it.
  const named = await open({ mode: 'dry', level: 'one' });
  const where = await named.read(() => ({ search: location.search, level: sluice.level.id }));
  check('open({ level }) puts the level in the address, and the page plays it', new URLSearchParams(where.search).get('level') === 'one' && where.level === 'one', where.search);
  await named.close();
}

console.log('-- the panel hook');
{
  // The panel is another part's: here a stand-in for its module is served in place of
  // src/panel.js, which keeps what it was handed on the page, to be checked against the modules.
  const FAKE = `export function mountPanel(arg) { window.__panel = { arg, mounts: (window.__panel?.mounts ?? 0) + 1, unmounts: window.__panel?.unmounts ?? 0 }; return { unmount() { window.__panel.unmounts++; } }; }`;
  const tool = await open({ mode: 'dry', title: true });
  const { page, read } = tool;
  const asked = [];
  page.on('request', (r) => r.url().includes('/src/panel.js') && asked.push(r.url()));
  await page.route('**/src/panel.js', (route) => route.fulfill({ contentType: 'text/javascript', body: FAKE }));
  await tool.page.waitForTimeout(600);
  check('without ?panel the panel is never fetched', asked.length === 0 && (await read(() => window.__panel)) === undefined);
  await page.keyboard.press('Backquote');
  await page.waitForFunction(() => window.__panel, null, { timeout: 10000 }).catch(() => {});
  check('the backtick mounts it, and leaves the title standing', asked.length === 1 && (await read(() => window.__panel?.mounts)) === 1 && (await read(() => sluice.shell.state)) === 'title');
  const knobs = await read(async () => {
    const k = window.__panel?.arg?.knobs ?? {};
    const [t, fx, cam, lights, sound, draw, post, game, gem] = await Promise.all(['tuning', 'fx', 'camera', 'lights', 'sound', 'draw', 'post', 'game', 'parts/gem'].map((m) => import(`/src/${m}.js`)));
    // The rules' numbers are each kind's own objects, gathered: the magnet's is the gem rule's.
    const rules = game.ruleKnobs();
    return {
      keys: Object.keys(k).sort().join(),
      same: k.game === t.T && k.sparks === fx.FX && k.camera === cam.CAM && k.lights === lights.LIGHTS && k.sound === sound.S && k.picture === draw.DRAW && k.lens === post.P && k.game === sluice.tuning,
      rules: Object.keys(k.rules ?? {}).join() === Object.keys(rules).join() && Object.keys(rules).every((n) => k.rules[n] === rules[n]) && k.rules.magnet === gem.MAGNET,
    };
  });
  check('it is handed the knobs, each the one object at the top of its module, and the rules\' own', knobs.same && knobs.rules && knobs.keys === 'camera,game,lens,lights,picture,rules,sound,sparks', knobs.keys);
  await page.keyboard.press('Space');
  await tool.waitGame(0.5);
  const a = await read(() => ({ ...window.__panel?.arg?.stats }));
  await tool.waitGame(0.5);
  const b = await read(() => ({ ...window.__panel?.arg?.stats, live: sluice.quality }));
  check('and stats that main keeps up to date every frame', a.frameMs > 0 && b.frameMs > 0 && b.stepMs >= 0 && b.stepMs <= b.frameMs + 50 && Number.isInteger(b.steps) && b.steps >= 0 && b.steps <= 3 && b.quality === b.live && b.frames > a.frames, JSON.stringify(b));
  await page.keyboard.press('Backquote');
  check('the backtick again unmounts it, and the game goes on', (await read(() => window.__panel?.unmounts)) === 1 && (await read(() => sluice.shell.state)) === 'playing');
  const url = new URL(page.url());
  url.search = '?dry&play&panel';
  await page.goto(url.href);
  await page.waitForFunction(() => window.sluice && window.__panel, null, { timeout: 20000 }).catch(() => {});
  check('?panel mounts it from the start', (await read(() => window.__panel?.mounts)) === 1 && asked.length === 2);
  check('no errors with the panel', tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

console.log('-- two levels, with a made-up second one in the registry');
{
  // Level two is level one begun further along, with medals of its own that no run of a few
  // seconds can miss telling apart from level one's: a bronze here is a gold there.
  const real = readFileSync(new URL('../src/levels/index.js', import.meta.url), 'utf8');
  const TWO = `const two = { id: 'two', name: 'Level two', build() { const b = one.build(); return { ...b, start: { x: b.start.x + 40, y: b.start.y }, medals: [{ name: 'gold', time: 0.1 }, { name: 'silver', time: 0.2 }, { name: 'bronze', time: 600 }] }; } };`;
  const served = real.replace('export const LEVELS = [one];', `${TWO}\nexport const LEVELS = [one, two];`);
  check('the registry can be given a second level for the check', served !== real);
  const tool = await open({ mode: 'dry', title: true });
  const { page, read } = tool;
  await page.route('**/src/levels/index.js', (route) => route.fulfill({ contentType: 'text/javascript', body: served }));
  const fresh = async (search) => {
    const url = new URL(page.url());
    url.search = search;
    await page.goto(url.href);
    await page.waitForFunction(() => window.sluice, null, { timeout: 20000 });
  };
  await fresh('?dry&quality=2');
  await read(() => localStorage.clear());
  await fresh('?dry&quality=2');
  const state = () => read(() => ({ shell: sluice.shell.state, level: sluice.level.id, time: sluice.game.time, start: sluice.game.player.x }));
  const lit = (y0, y1) =>
    read(
      ([y0, y1]) => {
        const d = document.getElementById('hud').getContext('2d').getImageData(150, y0, 180, y1 - y0).data;
        let n = 0;
        for (let i = 3; i < d.length; i += 4) n += d[i] > 0 ? 1 : 0;
        return n;
      },
      [y0, y1],
    );
  await page.waitForTimeout(400);
  const levels = await read(() => sluice.levels);
  const rows = [await lit(113, 124), await lit(124, 135)];
  check('the title lists both levels, one to a line, the first chosen', levels.join() === 'one,two' && (await state()).level === 'one' && rows.every((n) => n > 40), `${levels.join()}; ${rows.join(' and ')} lit pixels on the two lines`);
  if (shots) await tool.shot(`${shots}/title-levels-960.png`);

  await page.keyboard.press('ArrowDown');
  const down = await state();
  await page.keyboard.press('ArrowUp');
  const up = await state();
  check('down chooses the second and up the first, and the title stays', down.level === 'two' && down.shell === 'title' && up.level === 'one' && up.shell === 'title', `${down.level} then ${up.level}`);

  // A touch on the second level's line chooses it and starts it.
  const at = await read(() => {
    const box = document.getElementById('hud').getBoundingClientRect();
    return { x: box.left + (240 / 480) * box.width, y: box.top + (128 / 270) * box.height };
  });
  await page.mouse.click(at.x, at.y);
  const tapped = await state();
  check('a touch on a level on the title chooses it and starts it', tapped.level === 'two' && tapped.shell === 'playing', JSON.stringify(tapped));
  check('and it is that level that is played: it begins where it begins', tapped.start === (await read(async () => (await import('/src/levels/index.js')).LEVELS[1].build().start.x)));

  // Cleared, the last level offers no other: N goes again on the same level.
  // Each level's run is kept a different length, so that whose record is whose can be told.
  const clear = async (wait) => {
    await tool.waitGame(wait);
    const exit = await read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
    await tool.teleport(exit.x + 4, exit.y + 10);
    await tool.waitFor(() => sluice.shell.state === 'cleared', 2);
    const won = await read(() => ({ run: sluice.run, save: sluice.save, level: sluice.level.id }));
    const until = (await read(() => sluice.shell.clock)) + SHELL.clearedHold + 0.3;
    while ((await read(() => sluice.shell.clock)) < until) await page.waitForTimeout(100);
    return won;
  };
  const twoWon = await clear(1.2);
  await page.keyboard.press('KeyN');
  const stayed = await state();
  check('clearing the last level offers no other: N goes again on it', stayed.level === 'two' && stayed.shell === 'playing' && stayed.time < 0.3, JSON.stringify(stayed));
  check("a level's medals are its own: a run of seconds is bronze on level two", twoWon.run.medal === 'bronze' && twoWon.level === 'two', `${twoWon.run.medal} in ${twoWon.run.time.toFixed(2)}s`);

  // Level one, chosen from the title after a reload, cleared, offers level two.
  await fresh('?dry&quality=2');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowUp');
  const fromTitle = await read(() => ({ level: sluice.level.id, best: sluice.save.best.time }));
  await page.keyboard.press('Space');
  const oneWon = await clear(0.3);
  check('a run of seconds on level one is gold, by its own medals', oneWon.run.medal === 'gold' && oneWon.level === 'one', `${oneWon.run.medal} in ${oneWon.run.time.toFixed(2)}s`);
  check('level one has no record of its own until it is cleared', fromTitle.level === 'one' && fromTitle.best === null);
  if (shots) await tool.shot(`${shots}/cleared-onward-960.png`);
  await page.keyboard.press('KeyN');
  const onward = await state();
  const ghostTwo = await read(() => ({ length: sluice.ghost?.length ?? null, best: sluice.save.best.time }));
  check('clearing level one offers level two, and N goes on to it', onward.level === 'two' && onward.shell === 'playing' && onward.time < 0.3, JSON.stringify(onward));
  const record = await read(() => JSON.parse(localStorage.getItem('sluice.save.v2')));
  check(
    'each level has its own record, side by side',
    Object.keys(record.levels).sort().join() === 'one,two' && near(record.levels.one.time, oneWon.run.time) && near(record.levels.two.time, twoWon.run.time) && record.levels.one.time !== record.levels.two.time,
    `one ${record.levels.one?.time}, two ${record.levels.two?.time}`,
  );
  check("and its own ghost: the one raced on level two is level two's run", ghostTwo.best === record.levels.two.time && ghostTwo.length !== null && Math.abs(ghostTwo.length - twoWon.run.time) < 0.2, `ghost ${ghostTwo.length?.toFixed(2)}s, run ${twoWon.run.time.toFixed(2)}s`);

  // The address names a level, and one that is not there is refused by name.
  await fresh('?dry&quality=2&play&level=two');
  const addressed = await state();
  const ghostOne = await read(() => sluice.ghost?.length ?? null);
  check('?level=two opens straight into level two, with its record', addressed.level === 'two' && addressed.shell === 'playing' && Math.abs(ghostOne - twoWon.run.time) < 0.2);
  const errorsBefore = tool.errors.length;
  const url = new URL(page.url());
  url.search = '?dry&level=nowhere';
  await page.goto(url.href);
  await page.waitForTimeout(800);
  const refused = await read(() => ({ msg: document.getElementById('msg')?.textContent ?? '', shown: !document.getElementById('msg')?.hidden, api: !!window.sluice }));
  check('a level that is not in the registry is refused by name, on the page', refused.shown && refused.msg.includes('"nowhere"') && !refused.api, refused.msg);
  const unexpected = tool.errors.slice(errorsBefore).filter((e) => !e.includes('no level "nowhere"'));
  check('no errors with two levels but the one refused', tool.errors.slice(0, errorsBefore).length === 0 && unexpected.length === 0, [...tool.errors].join(' | '));
  await tool.close();
}

console.log('-- what has been found, kept and shown on the title');
{
  // A made-up second level that is level one with a magnet on a plinth where the player stands at
  // the start, assuming the twin burner. Picking up the magnet is finding it; the twin is
  // assumed, and is not.
  const real = readFileSync(new URL('../src/levels/index.js', import.meta.url), 'utf8');
  const GIFTS = `const gifts = { id: 'gifts', name: 'Gifts', build() { const b = one.build(); return { ...b, assumes: ['twin'], parts: [{ kind: 'upgrade', id: 'magnet', gift: 'magnet', x: b.start.x + 5, y: b.start.y + 7 }, ...b.parts] }; } };`;
  const served = real.replace('export const LEVELS = [one];', `${GIFTS}\nexport const LEVELS = [one, gifts];`);
  check('the registry can be given a level with a gift in it for the check', served !== real);
  const tool = await open({ mode: 'dry', title: true });
  const { page, read } = tool;
  await page.route('**/src/levels/index.js', (route) => route.fulfill({ contentType: 'text/javascript', body: served }));
  const fresh = async (search) => {
    const url = new URL(page.url());
    url.search = search;
    await page.goto(url.href);
    await page.waitForFunction(() => window.sluice, null, { timeout: 20000 });
    await page.waitForTimeout(400);
  };
  // How many bright pixels the title has in its bottom left corner, where what was found is shown.
  const corner = () =>
    read(() => {
      const c = document.getElementById('hud');
      const d = c.getContext('2d').getImageData(0, c.height - 18, 140, 18).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) n += d[i + 3] > 200 && d[i] + d[i + 1] + d[i + 2] > 300 ? 1 : 0;
      return n;
    });
  await fresh('?dry&quality=2');
  await read(() => localStorage.clear());
  await fresh('?dry&quality=2');
  const none = await corner();
  check('with nothing found, the title shows nothing found', none === 0 && (await read(() => sluice.found.length)) === 0, `${none} bright pixels in the corner`);

  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Space');
  await tool.waitGame(0.5);
  const played = await read(() => ({ level: sluice.level.id, kit: [...sluice.game.kit], found: sluice.found, raw: JSON.parse(localStorage.getItem('sluice.save.v2') ?? 'null'), said: sluice.log.filter((e) => e.type === 'upgrade').length }));
  check('a gift picked up in a level is held, and said', played.level === 'gifts' && played.kit.join() === 'twin,magnet' && played.said === 1, JSON.stringify(played.kit));
  check('and kept as found in the record at once, the gift the level assumed not among it', played.found.join() === 'magnet' && played.raw?.found?.join() === 'magnet' && played.raw.v === 2, JSON.stringify(played.raw));

  await fresh('?dry&quality=2');
  const shown = await corner();
  check('the title shows what has been found, after a reload', shown > 40 && (await read(() => sluice.found.join())) === 'magnet', `${shown} bright pixels in the corner`);
  if (shots) await tool.shot(`${shots}/title-found-960.png`);
  await page.keyboard.press('Space');
  await tool.waitGame(0.2);
  const first = await read(() => ({ level: sluice.level.id, kit: [...sluice.game.kit], pack: sluice.game.pack }));
  check('level one, entered from the title, starts with nothing held, whatever the record has found', first.level === 'one' && first.kit.length === 0 && first.pack.fuelSeconds === 1, JSON.stringify(first));

  await read(() => localStorage.setItem('sluice.save.v2', JSON.stringify({ v: 2, levels: {}, found: ['frost', 'magnet', 'twin'] })));
  await fresh('?dry&quality=2');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Space');
  const second = await read(() => ({ level: sluice.level.id, kit: [...sluice.game.kit], fuel: sluice.game.pack.fuelSeconds, time: sluice.game.time }));
  check('the level with a gift in it, entered from the title, starts with what it assumes, whatever the record has found', second.level === 'gifts' && second.kit[0] === 'twin' && !second.kit.includes('frost') && second.fuel === 1.6, JSON.stringify(second));
  if (shots) {
    await fresh('?dry&quality=2');
    await tool.shot(`${shots}/title-found-all-960.png`);
  }
  check('no errors with gifts found', tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

console.log('-- the fourth control');
{
  const tool = await open({ mode: 'dry' });
  const { page, read } = tool;
  const held = () => read(() => sluice.held.freeze === true);
  await page.waitForTimeout(300);
  const said = [];
  for (const key of ['KeyX', 'ShiftLeft', 'ShiftRight']) {
    await page.keyboard.down(key);
    const down = await held();
    await page.keyboard.up(key);
    said.push(`${key} ${down ? 'held' : 'not held'} then ${(await held()) ? 'held' : 'let go'}`);
  }
  check('X and either Shift hold freeze, and letting go lets go of it', said.every((s) => s.endsWith('held then let go') && !s.includes('not')), said.join('; '));
  await tool.hold({ freeze: true });
  const byHold = await held();
  await tool.hold({ freeze: false });
  check('sluice.hold({ freeze }) holds it and lets it go', byHold && !(await held()));
  check('a key for freeze does nothing to the shell while playing', (await read(() => sluice.shell.state)) === 'playing');
  const unwanted = !(await page.locator('[data-hold="freeze"]').isVisible());
  await read(() => (sluice.game.wants.freeze = true));
  await page.waitForTimeout(300);
  check('on a desk the freeze button is not shown, wanted or not', unwanted && !(await page.locator('[data-hold="freeze"]').isVisible()));
  check('no errors with the fourth control', tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

console.log('-- on a phone');
{
  const phone = await open({ mode: 'dry', title: true, viewport: { width: 844, height: 390 }, context: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } });
  const { page, read } = phone;
  const shell = () => read(() => sluice.shell.state);
  await page.waitForTimeout(800);
  check('the title shows on a phone', (await shell()) === 'title');
  if (shots) await phone.shot(`${shots}/title-phone.png`);
  await page.touchscreen.tap(422, 150);
  check('a touch starts play', (await shell()) === 'playing');
  const box = await page.locator('[data-tap="pause"]').boundingBox();
  check('the pause button sits in the top right', box && box.x > 844 / 2 && box.y < 390 / 3, JSON.stringify(box));
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  check('the pause button pauses', (await shell()) === 'paused');
  if (shots) await phone.shot(`${shots}/pause-phone.png`);
  await page.touchscreen.tap(422, 150);
  check('a touch goes on', (await shell()) === 'playing');
  const full = await page.locator('[data-tap="full"]').count();
  check('there is a fullscreen button', full === 1);
  // The fourth control's button: hidden until the game wants it, in the space kept for it beside
  // the jet, held like the others, and let go of if it is hidden under a thumb.
  const freeze = page.locator('[data-hold="freeze"]');
  const hidden = !(await freeze.isVisible());
  await read(() => (sluice.game.wants.freeze = true));
  await page.waitForTimeout(300);
  const fbox = await freeze.boundingBox();
  const jbox = await page.locator('[data-hold="jet"]').boundingBox();
  const middle = (b) => [b.x + b.width / 2, b.y + b.height / 2];
  const apart = fbox && jbox && Math.hypot(middle(fbox)[0] - middle(jbox)[0], middle(fbox)[1] - middle(jbox)[1]) > (fbox.width + jbox.width) / 2;
  check('the freeze button is hidden until the game wants it, then shown above and to the left of the jet, clear of it', hidden && (await freeze.isVisible()) && apart && middle(fbox)[0] < middle(jbox)[0] && middle(fbox)[1] < middle(jbox)[1], JSON.stringify({ fbox, jbox }));
  await page.mouse.move(...middle(fbox));
  await page.mouse.down();
  const pressed = await read(() => sluice.held.freeze === true);
  await page.mouse.up();
  const lifted = await read(() => sluice.held.freeze !== true);
  await page.mouse.down();
  await read(() => (sluice.game.wants.freeze = false));
  await page.waitForTimeout(300);
  const gone = !(await freeze.isVisible()) && (await read(() => sluice.held.freeze !== true));
  await page.mouse.up();
  check('held, it holds freeze; lifted, it lets go; hidden under the thumb, it lets go', pressed && lifted && gone, `${pressed} ${lifted} ${gone}`);
  check('a restart is a game that wants nothing', await read(() => (sluice.game.wants.freeze = true, sluice.restart(), sluice.game.wants.freeze === false)));
  const manifest = await read(async () => {
    const link = document.querySelector('link[rel=manifest]');
    const m = link && (await (await fetch(link.href)).json());
    return m && { name: m.name, display: m.display, orientation: m.orientation, icons: m.icons?.length };
  });
  check('a web manifest says how to stand on a home screen', manifest?.display === 'fullscreen' && manifest.orientation === 'landscape' && manifest.icons > 0, JSON.stringify(manifest));

  if (shots) {
    // A best run to race, made by walking and stepping into the exit, then a picture of each screen.
    const exit = await read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
    await phone.hold({ right: true });
    await phone.waitGame(2);
    await phone.hold({ right: false });
    await phone.teleport(exit.x + 4, exit.y + 10);
    await phone.waitFor(() => sluice.shell.state === 'cleared', 2);
    await page.waitForTimeout(2200);
    await phone.shot(`${shots}/cleared-phone.png`);
    await page.touchscreen.tap(422, 150);
    await phone.waitGame(1.4);
    await phone.shot(`${shots}/ghost-phone.png`);
  }
  check('no errors on the phone', phone.errors.length === 0, phone.errors.join(' | '));
  await phone.close();
}

console.log(failed ? `\n${failed} FAILED` : '\nall held');
process.exit(failed ? 1 : 0);
