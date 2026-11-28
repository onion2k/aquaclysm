// The ride in a real level (tools/ride.mjs --level seventeen), by hand, on the GPU (never the CPU adapter): a body set down at the head of the tower, the great valve thrown
// and every room's valve open, and how many of `--starts` reach the foot of the tower within `--limit` seconds of the game's clock.
//
// Two ways, and they are not the same thing:
//   (none)    nothing is ever held. A FIGURE: how many reach the foot, in how long, and where one that does not stops. Nothing here is a bar.
//   --walk    the WALKING RULE (tools/plays/walking.js, its header says each place): the rider holds nothing while it moves; once it has not moved 8 pixels in 5 seconds it
//             holds the way the channel goes on from where it stands (west on a shelf A, east in a shelf B and down if it is afloat, west and the jet in a cave, east on
//             the foot's floor), until it moves again. THE BAR: every start reaches the foot this way. How long each walked, and where it began to, is said.
//   --hatch k  the rider is set down in the hatch from the k-th cave into its shelf B, on its sill (with --walk, to see that the rule takes it out of the hatch).
//   --cave k  the rider is set down on the floor of the k-th cave instead (with --walk, to see that the rule brings it back into the tower).
//   --out file   the raw output as JSON (default tmp/ride-<level>.json)    --settle 30   the seconds the streams run before the start    --limit 170
//
// Each start is a restart of the game in one page, the valves opened, the streams let run `--settle` seconds, the player taken to the keel's plinth, and then put at the
// head (or in the cave) with the game stepped as at real time (the pilot's `realTime`) while it is watched; what is noted is noted once a step, in the page.
import '../steady.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { openLab } from '../kinds/lab.js';

const TILE = 8;
const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN;
};

export async function rideLevel({ id, starts = 20, limit = 170, settle = 30, walk = false, cave = 0, hatch = 0, out, mode = 'gpu', all = true }) {
  if (id !== 'seventeen') throw new Error(`the ride is measured for level seventeen alone (the tower's channel and its foot are in this file): not "${id}"`);
  const { F, TOWER, AT } = await import('../../src/levels/seventeen.js');
  const floors = F.slice(1);
  const foot = [TOWER.head * TILE, 169 * TILE, (TOWER.head + TOWER.wide) * TILE, 177 * TILE];
  const t = await openLab({ level: id, mode, speed: 4 });
  const res = [];
  try {
    await t.read(
      async ([foot, limit, walk, floors]) => {
        const m = await import('/tools/plays/pilot.js');
        const { RULE } = await import('/tools/plays/walking.js');
        const rule = new Function('g', 't', 'arg', 'F', RULE);
        const run = (window.__ride = { on: false, notes: [], t0: 0, done: null, arg: {}, walking: [], was: false });
        m.watch('ride', (g) => {
          if (!run.on) return;
          const p = g.player;
          run.notes.push([g.time - run.t0, p.x, p.y, p.wet, p.onGround ? 1 : 0]);
          if (walk) {
            const c = rule(g, g.time - run.t0, run.arg, floors);
            sluice.hold({ left: !!c.left, right: !!c.right, jet: !!c.jet, down: !!c.down, place: false });
            if (run.arg.walking && !run.was) run.walking.push([+(g.time - run.t0).toFixed(1), Math.round(p.x + 5), Math.round(p.y + 14)]);
            run.was = !!run.arg.walking;
          }
          const cx = p.x + 5;
          const cy = p.y + 7;
          if (run.done === null && cx >= foot[0] && cx < foot[2] && cy >= foot[1] && cy < foot[3]) run.done = g.time - run.t0;
          if (run.done !== null || g.time - run.t0 >= limit) {
            run.on = false;
            if (walk) sluice.hold({ left: false, right: false, jet: false, down: false, place: false });
            return;
          }
          m.realTime();
        });
      },
      [foot, limit, walk, floors],
    );
    for (let i = 0; i < starts; i++) {
      await t.read((all) => {
        sluice.restart();
        const g = sluice.game;
        g.byId.valveG.open = true;
        g.byId.valveG.out = 1;
        if (all)
          for (let k = 1; k <= 5; k++) {
            g.byId['valve' + k].open = true;
            g.byId['valve' + k].out = 1;
          }
      }, all);
      await t.waitGame(settle);
      // The keel from its plinth, as a player would have it, and then the start.
      await t.teleport((AT.plinth.x + 0.5) * TILE - 5, F[6] * TILE - 14 - 6);
      await t.waitGame(1);
      const kit = await t.read(() => [...sluice.game.kit]);
      await t.read(
        ([cave, F, head, hatch]) => {
          const run = window.__ride;
          run.notes = [];
          run.done = null;
          run.arg = {};
          run.walking = [];
          run.was = false;
          run.t0 = sluice.game.time;
          run.on = true;
          if (hatch) sluice.teleport(23.5 * 8 - 5, (F[hatch] - 6) * 8 - 14);
          else if (cave) sluice.teleport(34 * 8, F[cave] * 8 - 14 - 2);
          else sluice.teleport((head + 1.5) * 8 - 5, F[6] * 8 - 24);
        },
        [cave, F, TOWER.head, hatch],
      );
      await t.waitFor(() => !window.__ride.on, limit + 40);
      const { notes, done, n, walking } = await t.read(() => ({ notes: window.__ride.notes, done: window.__ride.done, n: window.__ride.arg.n ?? 0, walking: window.__ride.walking }));
      const end = notes.at(-1);
      const gates = await t.read(() => [1, 2, 3, 4, 5].map((k) => sluice.game.byId['gate' + k].open));
      const sec = notes.filter((_, j) => j % 120 === 0).map((q) => [Math.round(q[0]), Math.round(q[1] + 5), Math.round(q[2] + 14)]);
      const walked = n / 60;
      res.push({ i: i + 1, kit, done, end, sec, gates, walked, walking });
      console.log(
        `start ${i + 1}: ${done !== null ? `foot in ${done.toFixed(1)} s` : `NOT reached; end t ${end[0].toFixed(0)} at tile (${((end[1] + 5) / 8).toFixed(0)}, ${((end[2] + 14) / 8).toFixed(0)}) wet ${end[3].toFixed(2)}`}${walk ? `; walked ${walked.toFixed(1)} s${walking.length ? ', from ' + walking.map((w) => `${w[0]}s at tile (${Math.round(w[1] / 8)}, ${Math.round(w[2] / 8)})`).join(', ') : ''}` : ''}`,
      );
    }
    const ok = res.filter((r) => r.done !== null).map((r) => r.done).sort((a, b) => a - b);
    console.log(`-- ${ok.length} of ${starts} reached the foot${walk ? ' under the walking rule' : ' with nothing held'}${ok.length ? `, ${ok[0].toFixed(1)} / ${median(ok).toFixed(1)} / ${ok.at(-1).toFixed(1)} s (least / median / most)` : ''}`);
    if (walk) {
      const w = res.map((r) => r.walked).sort((a, b) => a - b);
      console.log(`-- walked ${w[0].toFixed(1)} / ${median(w).toFixed(1)} / ${w.at(-1).toFixed(1)} s (least / median / most); ${res.filter((r) => r.walking.length > 2).length} starts began to walk more than twice`);
    }
    if (t.errors.length) console.log('-- the page said:', [...new Set(t.errors)].slice(0, 5).join(' | '));
  } finally {
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, JSON.stringify(res));
    console.log(`-- raw output in ${out}`);
    await t.close();
  }
  return res;
}
