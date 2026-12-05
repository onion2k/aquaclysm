// Plays a level through in a real browser with the real liquid, and says whether every
// mechanism in it still works. The script for each level is its own, in tools/plays/<id>.mjs:
// this file opens the game on that level, hands the script what it needs to drive it, and
// fails on anything the script finds wrong or anything said on the console.
//
//   node tools/play.mjs                on the CPU adapter, level one, about four minutes
//   node tools/play.mjs --level one    the level to play, by its id in src/levels/index.js
//   node tools/play.mjs --shots dir    and a picture at each stage
//   node tools/play.mjs --gpu          on the machine's GPU, at the speed the tools iterate at (SPEED)
//   node tools/play.mjs --speed N      N times as fast as real time (`?speed=N`); 1 on the CPU adapter
//                                      unless asked, and `npm run plays` asks for 1, the play of record
//   node tools/play.mjs --keep         and keep, at the start of every beat, everything needed to begin
//                                      there, in tmp/kept/<level>/ (tools/kept/keep.js says what)
//   node tools/play.mjs --from "<stage>"   begin at the beat that begins at that stage, from what was
//                                      kept there, and play it and every beat after it
//   node tools/play.mjs --kept <dir>   where the kept states are, if not tmp/kept
//   node tools/play.mjs --stale        begin --from a kept state all the same when the level has changed since
//   node tools/play.mjs --record <dir> and keep the play's own session there, as a player's is kept (plans/watch.md),
//                                      for `node tools/watch.mjs <dir>/<id>.json` to read
//
// A play is a list of beats, each beginning at a stage of the level, with a small set-up before
// them: tools/beats.js says what a play exports and what its beats are handed. Before each beat the
// stage it begins at is said, as `await stage(name)` once was, where the play has brought the game to
// one of the level's `stages`: here that does nothing but keep it when asked; tools/wander.mjs
// --along hands the same play a hook that stops it there and sweeps that stage.
//
// Begun `--from` a stage, the kept state is put back (`sluice.kept.put`): the game restored, the
// liquid laid from the particles kept, camera and effects reset as a restart resets them. That the
// game and the particles are then what was kept is checked first. A kept state whose level has
// changed since is stale: the tool stops before a page is opened and says what differs (which parts,
// by id, moved, changed, gone or new; how many tiles), and begins from it only with `--stale`. At the
// end of each beat the wall time since the command began is said, and the game's clock.
import './steady.mjs';
import { mkdirSync } from 'node:fs';
import { open, SPEED } from './browser.mjs';
import { EVERY } from '../src/levels/index.js';
import { buildLevel } from '../src/level.js';
import { loadPlay, kitFor, runBeats } from './beats.js';
import { KEPT_DIR, clearKept, digestOf, keep, planFrom, putBack } from './kept/keep.js';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const id = arg('--level') ?? EVERY[0].id;
if (!EVERY.some((l) => l.id === id)) {
  console.log(`FAIL there is no level "${id}": the levels are ${EVERY.map((l) => l.id).join(', ')}`);
  process.exit(1);
}
const level = buildLevel(id);
const play = await loadPlay(id, (level.stages ?? []).map((s) => s.name));
if (play.refused) {
  console.log(`FAIL ${play.refused}`);
  process.exit(1);
}
const mode = process.argv.includes('--gpu') ? 'gpu' : 'soft';
const speed = arg('--speed') === null ? (mode === 'gpu' ? SPEED : 1) : Number(arg('--speed'));
if (!Number.isInteger(speed) || speed < 1) {
  console.log(`FAIL --speed is a whole number of 1 or more, not "${arg('--speed')}"`);
  process.exit(1);
}
const keeping = process.argv.includes('--keep');
const dir = arg('--kept') ?? KEPT_DIR;
const digest = digestOf(level);
// Begun at a stage: refused before any browser is opened if there is no such beat or nothing kept.
const from = arg('--from') === null ? null : planFrom({ id, from: arg('--from'), stages: play.stages, dir, digest, level, stale: process.argv.includes('--stale') });
if (from?.refused) {
  console.log(`FAIL ${from.refused}`);
  process.exit(1);
}
const shots = arg('--shots');
if (shots) mkdirSync(shots, { recursive: true });
console.log(`playing level "${id}" on the ${mode === 'gpu' ? 'GPU' : 'CPU adapter'} at speed ${speed}${from ? `, from "${play.stages[from.at]}" as kept ${from.kept.keptAt} at ${from.kept.at.toFixed(1)}s of the game (${from.file}, ${(from.bytes / 1024).toFixed(0)} KB)` : ''}${keeping ? `, keeping each beat's start in ${dir}/${id}` : ''}`);
for (const line of from?.say ?? []) console.log(line);
if (keeping && !from) clearKept(id, dir);
// `--record <dir>`: the play's own session is kept there by the page's server, as a player's is
// (src/record.js), for tools/watch.mjs to read.
const recordings = arg('--record');
// SLUICE_GL=1 (or half), read by `open()`, plays it on the WebGL2 liquid (plans/webgl.md).
const game = await open({ mode, level: id, speed, recordings });
if (game.gl) console.log(`the liquid on WebGL2 (?${game.gl})`);

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const shot = async (name) => shots && game.shot(`${shots}/${name}.png`);
const opened = await game.read(() => sluice.level.id);
check(`the page opened level "${id}"`, opened === id, opened);
const parts = await game.read(() => sluice.game.level.parts);
const byId = Object.fromEntries(parts.map((p) => [p.id, p]));
const kit = kitFor(play, { ...game, check, shot, parts, byId });

if (from) {
  const back = await putBack(game, from.kept);
  check(`the game put back is the game kept at "${from.kept.stage}"`, back.game, `${from.kept.at.toFixed(1)}s of the game`);
  check('the particles put back are the particles kept', back.particles, `${from.kept.count} particles`);
  check('and the inlets, the splits and the log of events with them', back.rest);
}
// The hints (plans/hints.md, criterion 9): every step the hints name is done by this play, none passed over, in the order they name them. A step
// passed is one done after a later one, or one whose reading never came; each beat is asked, and the win asks that every step but the way out was done.
// A play begun `--from` a kept state has not done the earlier steps in this run, and says so as skipped.
const stepName = (s) => `${s.room}: ${s.id}${s.at ? '@' + s.at.join(',') : ''}`;
const told = new Set();
const hintsAsked = async (when) => {
  if (from) return;
  const [h, ever] = await game.read(() => [sluice.hint, sluice.hintEver]);
  if (!h) return check(`hints: after ${when}, the room's hints are there`, false, 'sluice.hint is null');
  // Each step passed over is said once, at the beat it was first seen in.
  const out = ever.at.filter((i) => !told.has(i)).map((i) => (told.add(i), stepName(ever.steps[i])));
  check(`hints: after ${when}, no step has been passed over`, out.length === 0, out.length ? `passed over at some step of the play: ${out.join(' | ')}; room "${h.room}", step ${h.step?.id}` : `room "${h.room}", ${h.done.length} of ${h.steps.length} steps done`);
};
if (from) console.log('skipped: the hints are not asked of a play begun from a kept state (the steps before it were not done by this run)');
const wall = () => `${(performance.now() / 1000).toFixed(1)}s by the wall`;
await runBeats(play, kit, {
  from: from?.at ?? 0,
  before: async (i, beat) => {
    if (!keeping) return;
    const k = await keep(game, { id, stage: beat.stage, beat: i, digest, dir, mode, speed, level });
    console.log(`  kept "${beat.stage}" at ${k.at.toFixed(1)}s of the game: ${k.file}, ${(k.bytes / 1024).toFixed(0)} KB, ${k.count} particles`);
  },
  after: async (i, beat) => {
    console.log(`-- the beat begun at "${beat.stage}" is done: ${wall()}, ${(await game.gameTime()).toFixed(1)}s of the game`);
    await hintsAsked(`the beat begun at "${beat.stage}"`);
  },
});
const clock = await game.read(() => ({ won: sluice.game.won, at: sluice.game.wonAt, time: sluice.game.time }));
console.log(`the run's clock: ${clock.won ? `won at ${clock.at.toFixed(1)}s` : `not won, ${clock.time.toFixed(1)}s`} of the game, in ${(performance.now() / 1000).toFixed(0)}s by the wall at speed ${speed}`);

if (!from) {
  const won = await game.read(() => sluice.hintWon);
  if (!won) check('hints: the win was kept (sluice.hintWon)', false, 'null: the level was not won, or its hints did not exist');
  else {
    const doneAt = new Set(won.doneAt);
    const missed = won.steps.flatMap((s, i) => (s.how === 'end' || doneAt.has(i) ? [] : [stepName(s)]));
    check('hints: every step but the way out was done by the play', missed.length === 0, missed.length ? `not done: ${missed.join(' | ')}` : `${doneAt.size} of ${won.steps.length} steps done`);
    check('hints: and none was passed over at any step of the play', won.everAt.length === 0, won.everAt.map((i) => stepName(won.steps[i])).join(' | '));
    if (won.everAt.length || missed.length) console.log(`  the steps in the order the play did them: ${won.order.map(([i, t]) => `${stepName(won.steps[i])} ${t}s`).join(' > ')}`);
  }
}
check('no errors on the console', game.errors.length === 0, [...new Set(game.errors)].slice(0, 5).join(' | '));
if (recordings) {
  // The last post is asked for where the run ended; the page is left open until it has landed.
  await game.page.waitForFunction(() => !sluice.record.sending, null, { timeout: 20000 }).catch(() => {});
  const kept = await game.read(() => ({ id: sluice.record.recording.id, sent: sluice.record.sent, off: sluice.record.off }));
  console.log(kept.sent && !kept.off ? `recorded as ${recordings}/${kept.id}.json (${kept.sent} posts kept)` : `NOT recorded: ${kept.sent} posts kept${kept.off ? ', and the server stopped taking them' : ''}`);
}
await game.close();
process.exit(failed ? 1 : 0);
