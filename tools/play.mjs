// Plays the level through in a real browser with the real liquid, and says whether every
// mechanism still works: the bucket and gate, the well and lift, the wheel and door, and the
// flooded pit, ending at the exit. It moves the player to each valve rather than flying
// there (tools/reach.mjs is what shows the flights are possible), then lets the liquid do
// the rest and holds the real controls to swim, jet out and walk to the exit.
//
//   node tools/play.mjs                on the CPU adapter, about four minutes
//   node tools/play.mjs --shots dir    and a picture at each stage
//   node tools/play.mjs --gpu          on the machine's GPU, in real time
import { mkdirSync } from 'node:fs';
import { open } from './browser.mjs';
import { TILE } from '../src/level.js';
import { T } from '../src/tuning.js';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const shots = arg('--shots');
if (shots) mkdirSync(shots, { recursive: true });
const game = await open({ mode: process.argv.includes('--gpu') ? 'gpu' : 'soft' });
const { read, teleport, hold, waitGame, waitFor } = game;

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const shot = async (name) => shots && game.shot(`${shots}/${name}.png`);
const level = await read(() => {
  const L = sluice.game.level;
  return { valves: L.valves, lift: L.lift, pit: L.pit, exit: L.exit };
});
const intoValve = (i) => teleport(level.valves[i].x + 3, level.valves[i].y + 1);

console.log(`particles: ${await read(() => sluice.particles)}, post pass: ${await read(() => sluice.posted)}`);
await waitGame(1);
await shot('0-start');

await intoValve(0);
const gate = await waitFor(() => sluice.game.gate.open >= 1, 12);
check('valve 1 fills the bucket and the gate opens', gate, `bucket ${Math.round(await read(() => sluice.sensors[4]))} of ${T.bucketNeed}`);
await shot('1-gate');

await intoValve(1);
const charged = await waitFor(() => sluice.game.lift.charge >= 1, 12);
check('valve 2 fills the well', charged, `well ${Math.round(await read(() => sluice.sensors[8]))} of ${T.wellFull}`);
await shot('2-well');
await teleport((level.lift.x + level.lift.w / 2) * TILE - T.playerW / 2, level.lift.y * TILE - T.playerH);
const top = await waitFor(() => sluice.game.lift.rise >= sluice.game.level.lift.travel, 8);
const rode = await read(() => sluice.game.player.y + sluice.tuning.playerH);
check('the lift carries the player to the top', top && Math.abs(rode - (level.lift.y * TILE - level.lift.travel)) <= 3, `feet at ${Math.round(rode)}`);
await shot('3-lift');

await intoValve(2);
const door = await waitFor(() => sluice.game.door.open >= 1, 12);
check('valve 3 turns the wheel and the door opens', door, `wheel ${(await read(() => sluice.game.wheel.progress)).toFixed(2)}`);
await shot('4-wheel');
await waitGame(10);
const pit = await read(() => sluice.sensors[16]);
check('the pit floods', pit > 4200, `${Math.round(pit)} particles`);

await teleport((level.pit.x + 10) * TILE, level.pit.y * TILE - 24);
await waitGame(4);
const floating = await read(() => ({ y: sluice.game.player.y, wet: sluice.game.player.wet }));
const surface = level.pit.y * TILE;
check('the player floats at the surface', floating.wet > 0.2 && Math.abs(floating.y + T.playerH - surface) < 20, `feet at ${Math.round(floating.y + T.playerH)}, surface near ${surface}`);
await shot('5-float');

await hold({ right: true });
await waitGame(2);
await hold({ right: true, jet: true });
await waitGame(1.2);
await hold({ right: true, jet: false });
const won = await waitFor(() => sluice.game.won, 6);
await hold({ right: false });
check('swimming across and jetting out reaches the exit', won);
await shot('6-exit');

check('no errors on the console', game.errors.length === 0, [...new Set(game.errors)].slice(0, 5).join(' | '));
await game.close();
process.exit(failed ? 1 : 0);
