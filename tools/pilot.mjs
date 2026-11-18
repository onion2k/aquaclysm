// The pilot of the plays (tools/plays/pilot.js), in the real page, in dry mode (no liquid, no GPU),
// at speed 1 and at speed 4: the hook it steers by (`sluice.steer`) is called once every step of the
// game and no more, whatever the speed, though at 4 a frame is four steps; a press made on the step a
// condition first holds (the feet falling past a height) is made on that step and held for it alone;
// a flight from the same place gives the same flight to the step at 1 as at 4; and a chain of tasks
// loses no step between them. Each was seen to fail with its bug put back (the hook called once a
// frame; a press one step late). In the full check:
//
//   node tools/pilot.mjs
import './steady.mjs';
import { open } from './browser.mjs';
import { pilotFor } from './plays/pilot.js';
import { T } from '../src/tuning.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const f2 = (v) => (typeof v === 'number' ? v.toFixed(2) : String(v));
// Steps between two times of the game's clock.
const steps = (a, b) => Math.round((b - a) / T.step);

const flights = {};
for (const speed of [1, 4]) {
  const tool = await open({ mode: 'dry', level: 'one', speed });
  const { read, waitGame, waitFor } = tool;
  const pilot = pilotFor(tool);
  try {
    await waitFor(() => sluice.game.player.onGround && Math.abs(sluice.game.player.vx) < 0.01, 5);
    // Every step the hook is called, and the frames counted beside it.
    const seen = await read(async () => {
      const m = await import('/tools/plays/pilot.js');
      const rows = [];
      m.watch('check', (g) => rows.push(g.time));
      let frames = 0;
      const t0 = sluice.game.time;
      await new Promise((done) => {
        const f = () => (frames++, sluice.game.time - t0 >= 3 ? done() : requestAnimationFrame(f));
        requestAnimationFrame(f);
      });
      m.unwatch('check');
      return { rows, frames, t: sluice.game.time - t0 };
    });
    const gaps = seen.rows.slice(1).map((t, i) => steps(seen.rows[i], t));
    check(
      `at speed ${speed}, the hook is called once every step of the game, and once only`,
      gaps.length > 100 && gaps.every((n) => n === 1),
      `${seen.rows.length} calls over ${f2(seen.t)}s of the game, ${seen.frames} frames, ${f2(seen.rows.length / seen.frames)} steps a frame; steps between calls: ${[...new Set(gaps)].join(', ')}`,
    );
    if (speed > 1) check(`and at speed ${speed} a frame is several steps`, seen.rows.length / seen.frames > 2, `${f2(seen.rows.length / seen.frames)} steps a frame`);

    // A burn up, let go, and the jet pressed on the step the falling feet first reach a height.
    const start = await read(() => sluice.game.player.y + 14);
    const height = start - 20;
    await read(async () => {
      const m = await import('/tools/plays/pilot.js');
      window.__held = [];
      m.watch('held', (g) => window.__held.push([g.time, sluice.held.jet, g.player.y + 14]));
    });
    const [up, pressed] = await pilot.chain(pilot.spec.burn(`g.player.y + 14 <= ${start - 40}`, 3), pilot.spec.press('jet', `g.player.vy > 0 && g.player.y + 14 >= ${height}`, 3));
    await waitGame(0.2);
    const held = await read(() => window.__held);
    await read(async () => (await import('/tools/plays/pilot.js')).unwatch('held'));
    // Seen by the watcher on the step after the press: the jet held for the step pressed on, and not
    // for the one before it or the one after.
    const at = held.findIndex((r) => Math.abs(r[0] - pressed.at) < T.step / 2);
    const jetFor = (k) => held[k + 1]?.[1];
    check(
      `at speed ${speed}, the jet is pressed on the step the falling feet first reach a height, and held for that step alone`,
      up.met && pressed.met && pressed.before && pressed.before.feet < height && pressed.feet >= height && steps(pressed.before.at, pressed.at) === 1 && at > 0 && jetFor(at) === true && jetFor(at - 1) === false && jetFor(at + 1) === false,
      `burnt up to ${f2(up.feet)}; the feet at ${f2(pressed.before?.feet)} and then ${f2(pressed.feet)}, against ${f2(height)}, ${pressed.before ? steps(pressed.before.at, pressed.at) : '-'} step apart; the jet held ${[at - 1, at, at + 1].map(jetFor).join(', ')} for the steps before, on and after`,
    );
    // No step lost between the burn and the press: the press's first step is the burn's last.
    const burnEnd = held.find((r) => r[2] <= start - 40);
    check(`at speed ${speed}, a chain of tasks loses no step between them`, !!burnEnd && pressed.k > 0 && steps(burnEnd[0], pressed.at) === pressed.k, `the burn met at ${f2(burnEnd?.[0])}s, the press ${pressed.k} steps on at ${f2(pressed.at)}s`);

    // The placing control, a control like the others: pressed on the step a thing first holds, held for that step alone, and off the step after.
    await read(async () => {
      const m = await import('/tools/plays/pilot.js');
      window.__placed = [];
      m.watch('placed', (g) => window.__placed.push([g.time, sluice.held.place]));
    });
    const placing = await pilot.press('place', 'k >= 5', 3);
    await waitGame(0.2);
    const placed = await read(() => window.__placed);
    await read(async () => (await import('/tools/plays/pilot.js')).unwatch('placed'));
    const on = placed.findIndex((r) => Math.abs(r[0] - placing.at) < T.step / 2);
    const placeFor = (k) => placed[k + 1]?.[1];
    check(`at speed ${speed}, the placing control is pressed on the step asked for, held for that step alone, and let go the step after`, placing.met && placing.k === 5 && on > 0 && placeFor(on) === true && placeFor(on - 1) === false && placeFor(on + 1) === false, `${placing.k} steps on; held ${[on - 1, on, on + 1].map(placeFor).join(', ')} for the steps before, on and after`);

    // A flight from where the player stands, to a hover and down again.
    await waitFor(() => sluice.game.player.onGround && Math.abs(sluice.game.player.vx) < 0.01 && sluice.game.player.fuel >= 1, 6);
    const from = await read(() => ({ x: sluice.game.player.x, y: sluice.game.player.y }));
    const flown = await pilot.fly([{ x: from.x + 5 - 30, feet: from.y + 14 - 36, tol: 2 }, { x: from.x + 5 - 30, land: true, tol: 2 }], 8);
    flights[speed] = { from, flown };
    check(`at speed ${speed}, a flight to a hover and down again arrives`, flown.ok, JSON.stringify(flown));
    check(`at speed ${speed}, no errors on the console`, !tool.errors.length, tool.errors.slice(0, 3).join(' | '));
  } finally {
    await tool.close();
  }
}
const [a, b] = [flights[1], flights[4]];
check(
  'the same flight from the same place is the same to the step at speed 4 as at 1',
  !!a && !!b && JSON.stringify(a.from) === JSON.stringify(b.from) && steps(0, a.flown.t) === steps(0, b.flown.t) && a.flown.x === b.flown.x && a.flown.feet === b.flown.feet,
  a && b ? `at 1: ${f2(a.flown.t)}s to ${f2(a.flown.x)},${f2(a.flown.feet)}; at 4: ${f2(b.flown.t)}s to ${f2(b.flown.x)},${f2(b.flown.feet)}` : 'not flown',
);
console.log(failed ? `\n${failed} failed` : '\nthe pilot steers once a step at any speed');
process.exit(failed ? 1 : 0);
