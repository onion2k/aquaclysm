// Keeping a play and beginning it again, in the real page, in dry mode (no liquid, no GPU): a game
// taken by tools/kept/keep.js from one page and put back into another (`sluice.kept.put`) is the game
// kept, with the splits, the log of events and the controls held, and the page goes on playing from
// there. The particles are none in dry mode: that they are put back bit for bit is checked in Node by
// tools/kept/check.mjs and on the GPU by every `node tools/play.mjs --from`. In the full check:
//
//   node tools/kept/dry.mjs
import '../steady.mjs';
import { open } from '../browser.mjs';
import { buildLevel } from '../../src/level.js';
import { digestOf, keep, putBack, planFrom } from './keep.js';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

const id = 'two';
const dir = mkdtempSync(join(tmpdir(), 'sluice-kept-dry-'));
const digest = digestOf(buildLevel(id));
const a = await open({ mode: 'dry', level: id });
const b = await open({ mode: 'dry', level: id });
try {
  // Somewhere along the level, with something said in the log and a control held.
  await a.waitGame(1);
  await a.teleport(43 * 16, 30 * 16);
  await a.hold({ right: true });
  await a.waitGame(1.5);
  // Something in the log that only this page has said, as a gem taken would be.
  await a.read(() => sluice.log.push({ type: 'gem', id: 'kept-here', got: 1 }));
  const k = await keep(a, { id, stage: 'gate open', beat: 1, digest, dir, mode: 'dry', speed: 1 });
  const plan = planFrom({ id, from: 'gate open', stages: ['start', 'gate open'], dir, digest });
  check('a state kept in the page is read back as kept, and is not stale', !plan.refused && plan.say.length === 0, plan.refused ?? `${(k.bytes / 1024).toFixed(0)} KB at ${k.at.toFixed(1)}s of the game`);
  // The other page has played on from its own start before it is begun from the kept state.
  await b.waitGame(3);
  const back = await putBack(b, plan.kept);
  check('a game put back into another page is the game kept', back.game);
  check('and the particles (none, in dry mode), the inlets, the splits and the log with it', back.particles && back.rest);
  const held = await b.read(() => sluice.held);
  check('and the controls held as it was kept are held again', held.right === true && held.left === false, JSON.stringify(held));
  const t0 = plan.kept.at;
  await b.waitGame(1);
  const on = await b.read(() => ({ time: sluice.game.time, state: sluice.shell.state, x: sluice.game.player.x }));
  check('and the page plays on from there', on.state === 'playing' && on.time > t0 + 0.9 && on.time < t0 + 3, `${on.time.toFixed(1)}s of the game, from ${t0.toFixed(1)}`);
  check('no errors on the console', !a.errors.length && !b.errors.length, [...a.errors, ...b.errors].slice(0, 3).join(' | '));
} finally {
  await a.close();
  await b.close();
  rmSync(dir, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
