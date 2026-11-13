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
//
// A script is a module whose default export is an async function, handed the browser's tool
// (`read`, `teleport`, `hold`, `waitGame`, `waitFor`, `gameTime`, `page`), `check(name, ok,
// detail)` and `shot(name)`, and the level's parts as the game was built from them, `parts` and
// `byId`. It drives the game through the test API (window.sluice) and finds every part by its id.
// And `stage(name)`, awaited where the play has brought the game to one of the level's `stages`
// (by its name there): here it does nothing; tools/wander.mjs --along hands the same play one that
// stops it there and sweeps that stage.
import './steady.mjs';
import { existsSync, mkdirSync } from 'node:fs';
import { open, SPEED } from './browser.mjs';
import { LEVELS } from '../src/levels/index.js';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const id = arg('--level') ?? LEVELS[0].id;
const script = new URL(`./plays/${id}.mjs`, import.meta.url);
if (!LEVELS.some((l) => l.id === id)) {
  console.log(`FAIL there is no level "${id}": the levels are ${LEVELS.map((l) => l.id).join(', ')}`);
  process.exit(1);
}
if (!existsSync(script)) {
  console.log(`FAIL level "${id}" has no play script: tools/plays/${id}.mjs is not there`);
  process.exit(1);
}
const play = (await import(script.href)).default;
const shots = arg('--shots');
if (shots) mkdirSync(shots, { recursive: true });
const mode = process.argv.includes('--gpu') ? 'gpu' : 'soft';
const speed = arg('--speed') === null ? (mode === 'gpu' ? SPEED : 1) : Number(arg('--speed'));
if (!Number.isInteger(speed) || speed < 1) {
  console.log(`FAIL --speed is a whole number of 1 or more, not "${arg('--speed')}"`);
  process.exit(1);
}
console.log(`playing level "${id}" on the ${mode === 'gpu' ? 'GPU' : 'CPU adapter'} at speed ${speed}`);
const game = await open({ mode, level: id, speed });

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

await play({ ...game, check, shot, parts, byId, stage: async () => {} });
const clock = await game.read(() => ({ won: sluice.game.won, at: sluice.game.wonAt, time: sluice.game.time }));
console.log(`the run's clock: ${clock.won ? `won at ${clock.at.toFixed(1)}s` : `not won, ${clock.time.toFixed(1)}s`} of the game, in ${(performance.now() / 1000).toFixed(0)}s by the wall at speed ${speed}`);

check('no errors on the console', game.errors.length === 0, [...new Set(game.errors)].slice(0, 5).join(' | '));
await game.close();
process.exit(failed ? 1 : 0);
