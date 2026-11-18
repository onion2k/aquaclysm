// The shaft's rides on the real liquid, on the GPU at speed 1 (the play of record's speed): a player who does
// nothing in the shaft is carried to the ledge, ten times in ten from each of four starts:
//   A  the first lever thrown in the level's first second (walked out of the alcove at once);
//   B  after standing ten seconds in the bay first;
//   C  after the lever is thrown off and on again;
//   D  from a shaft left full with the feed off for a minute: the lever thrown off (back through its box into
//      the alcove), a minute there, and out through it again, which throws it on, as every way from the alcove
//      to the shaft's door does;
//   H  the same, but out over the lever, which is not touched, so that the feed stays off for the whole ride:
//      the shaft's water at rest, with nothing running over its cap. It does not carry (see the findings in
//      the header of src/levels/three.js, and the report), so it is not part of the forty.
// Each ride is a page of its own, a fresh game, and the times are the game's clock. Every ride that does not end
// on the ledge fails it. It is not in `npm run check` or `npm run land` (it takes a half hour: D waits a minute a
// ride), which a change to the first room's shaft, feed or lever is run behind by hand.
//
//   node tools/plays/three-rides.mjs [A|B|C|D|H ...] [--n 10]
import '../steady.mjs';
import { open } from '../browser.mjs';
import { buildLevel } from '../../src/level.js';
import { AT } from '../../src/levels/three.js';
import { setup, SHAFT_FULL } from './three.mjs';

const which = process.argv.slice(2).filter((a) => /^[ABCDH]$/.test(a));
const n = process.argv.includes('--n') ? Number(process.argv[process.argv.indexOf('--n') + 1]) : 10;
const kinds = which.length ? which : ['A', 'B', 'C', 'D'];
const f2 = (v) => (typeof v === 'number' ? v.toFixed(2) : String(v));
const level = buildLevel('three');
const byId = Object.fromEntries(level.parts.map((p) => [p.id, p]));
const results = [];

async function trial(kind, i) {
  const game = await open({ mode: 'gpu', level: 'three', speed: 1 });
  try {
    const kit = setup({ read: game.read, waitFor: game.waitFor, gameTime: game.gameTime, byId });
    const { steer, ensure, walk, thrownAt, count, ledge, tube, fly } = kit;
    await ensure();
    const lever = () => game.read(() => sluice.game.byId.lever0.on);
    const box = [AT.tube.x0, AT.tube.top, AT.tube.x1, AT.floor - 1];
    const fullAt = async (limit) => {
      const ok = await game.waitFor(new Function(`return window.__count(${box.join(',')}).then((c) => c >= ${SHAFT_FULL});`), limit);
      return ok ? await game.gameTime() : null;
    };
    const notes = {};
    // Out of the alcove: the lever is thrown.
    await walk({ left: true }, () => sluice.game.byId.lever0.on, 6);
    notes.firstThrow = await thrownAt();
    if (kind === 'B') {
      await game.waitGame(10);
    } else if (kind === 'C') {
      // Out of the lever's box to the left, a moment, back through it into the alcove (the lever goes off),
      // a moment, and out through it again (the lever goes on).
      await walk({ left: true }, () => sluice.game.player.x + 10 <= 207, 4);
      await game.waitGame(0.7);
      await walk({ right: true }, () => !sluice.game.byId.lever0.on, 4);
      notes.off = !(await lever());
      await walk({ right: true }, () => sluice.game.player.x >= 226, 4);
      await game.waitGame(1);
      await walk({ left: true }, () => sluice.game.byId.lever0.on, 4);
      notes.on = await lever();
    } else if (kind === 'D' || kind === 'H') {
      // Stand in the bay beside the lever until the shaft is full, back through the lever (off) into the
      // alcove, a minute there, and out: through the lever (D), which throws it on, or over it (H).
      await walk({ left: true }, () => sluice.game.player.x + 5 <= 196, 4);
      notes.fill = await fullAt(30);
      await walk({ right: true }, () => !sluice.game.byId.lever0.on, 6);
      await walk({ right: true }, () => sluice.game.player.x >= 232, 3);
      notes.off = !(await lever());
      const t = await game.gameTime();
      await game.waitFor(() => false, 60);
      notes.minute = (await game.gameTime()) - t;
      notes.offAfter = !(await lever());
      if (kind === 'D') {
        await walk({ left: true }, () => sluice.game.byId.lever0.on, 6);
        notes.onAgain = await lever();
      } else {
        // Up in the alcove first, to a hover 24 pixels over its floor (the lever's box tops at 16), then left
        // over the box, and down beyond it: the lever is not touched.
        notes.hop = await fly('over the lever', [{ x: 236, feet: AT.floor * 8 - 24, tol: 3 }, { x: 214, feet: AT.floor * 8 - 24, tol: 4, pass: true }, { x: 190, feet: AT.floor * 8 - 24, tol: 5, pass: true }, { x: 190, land: true, tol: 4 }], 8);
        notes.leverStillOff = !(await lever());
      }
    }
    // Into the shaft's door and no key held; the fill is timed beside it.
    const t0 = await thrownAt();
    const inside = await walk({ left: true }, new Function(`return sluice.game.player.x + 5 <= ${tube.x1 - 4};`), 8);
    const enteredAt = await game.gameTime();
    const rideP = steer.wait(`g.player.y + 14 <= ${ledge + 6}`, 45);
    const fillP = kind === 'D' || kind === 'H' ? Promise.resolve(notes.fill) : fullAt(40);
    const [up, fill] = await Promise.all([rideP, fillP]);
    const stepped = await steer.holdUntil({ right: true }, `g.player.onGround && g.player.x >= ${tube.x1 + 8} && g.player.y + 14 === ${ledge}`, 6);
    await game.waitGame(0.3);
    const p = await kit.player();
    const ok = inside && up.met && stepped.met && p.onGround && p.feet === ledge;
    const last = await thrownAt();
    return { kind, i, ok, thrown: notes.firstThrow, lever: last, enteredIn: enteredAt - (last ?? t0), topAt: up.at - (last ?? t0), onLedgeAt: stepped.at - (last ?? t0), fill: (kind === 'D' || kind === 'H' ? notes.fill : fill) === null ? null : (kind === 'D' || kind === 'H' ? notes.fill : fill) - notes.firstThrow, notes, feet: up.feet, errors: game.errors.length };
  } finally {
    await game.close();
  }
}

for (const kind of kinds) {
  for (let i = 1; i <= n; i++) {
    const r = await trial(kind, i);
    results.push(r);
    console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${kind}${i}: thrown at ${f2(r.thrown)}s; in the shaft ${f2(r.enteredIn)}s, at its top ${f2(r.topAt)}s, on the ledge ${f2(r.onLedgeAt)}s after the last throw; shaft full ${r.fill === null ? 'never' : f2(r.fill) + 's'} after the first throw; feet ${f2(r.feet)}  ${JSON.stringify(r.notes)}`);
  }
}
for (const kind of kinds) {
  const rs = results.filter((r) => r.kind === kind);
  console.log(`${kind}: ${rs.filter((r) => r.ok).length} of ${rs.length}`);
}
process.exit(results.every((r) => r.ok) ? 0 : 1);
