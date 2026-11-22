// Level fourteen's last room with the pan up and nobody on it: from the hall's ledge or from the pit's floor, do the real controls (the pilot's) reach the terrace,
// by the hatch, the pit's corridor and its lift? On the GPU, a start in a page of its own, the state set as a run that got here would have it (the valve open,
// the green wheel wound, so the fountain's door is open). Exits 1 unless every start reached it.
//   node tools/hoist-trap.mjs <starts> [hall|pit]
import './steady.mjs';
import { open } from './browser.mjs';
import { pilotFor } from './plays/pilot.js';
import { R, TOP, F } from '../src/levels/fourteen.js';
const starts = Number(process.argv[2] ?? 1);
const from = process.argv[3] ?? 'hall';
const TILE = 8;
const px = (t) => t * TILE;
let ok = 0;
for (let i = 0; i < starts; i++) {
  const t = await open({ mode: 'gpu', level: 'fourteen', speed: 4 });
  const { read, teleport, waitGame } = t;
  const steer = pilotFor({ read });
  await read(() => {
    const v = sluice.game.byId.valve5;
    v.open = true;
    v.out = 1;
    sluice.game.byId.wheel4.progress = 1;
  });
  await teleport(px(44), F[4] * TILE - 14);
  const up = await steer.wait('g.byId.scales5.tilt <= 0.001', 90);
  if (from === 'hall') await teleport(px(49) + 1, R * TILE - 14);
  if (from === 'pit') await teleport(px(52), (R + 22 + 5) * TILE - 14);
  const log = [];
  // In by the hatch (or already in the pit), then east along the pit's floor to the way out, and up.
  if (from === 'hall') await steer.holdUntil({ right: true }, `g.player.x + 5 > ${px(52)}`, 6);
  await waitGame(3);
  const w = await steer.walkTo(px(61), 12);
  log.push(`walked east ${w.met}`);
  const r = await steer.wait(`g.player.y + 14 <= ${TOP * TILE + 3}`, 40);
  log.push(`up ${r.met}`);
  const e = await read(() => ({ x: sluice.game.player.x + 5, feet: sluice.game.player.y + 14 }));
  const good = up.met && r.met && e.feet <= TOP * TILE + 3;
  if (good) ok++;
  console.log(`start ${i + 1}: ${good ? 'TERRACE' : 'STUCK'} pan up ${up.met} ${log.join(', ')} at ${JSON.stringify(e)}`);
  await t.close();
}
console.log(`${from}: ${ok} of ${starts} reached the terrace`);
process.exit(ok === starts ? 0 : 1);
