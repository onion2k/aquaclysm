// How fast a tank's mouth pours, on the real liquid on the GPU: the four tanks of tools/lint/pour.js,
// one shape and mouths one to four tiles wide, all opened at the first step, and each second for
// thirty seconds of the game's clock how many of each tank's particles have left its inside. The
// level runs with `?noreturn`, so that nothing poured is laid back in its tank. What it prints is
// what `POUR` in src/levels/index.js holds, which the rules of the wheel and the bucket read
// (`look.sources()`): how much a tank can give in thirty seconds through a mouth that wide.
//
//   node tools/pour.mjs            on the machine's GPU, about forty seconds
//
// It is not in `npm run check`: it is run by hand when the liquid changes, and its numbers are
// written into POUR with the day they were measured.
import './steady.mjs';
import { openLab } from './kinds/lab.js';
import { POURS } from './lint/pour.js';

const TILE = 8;
const lab = await openLab({ levels: [{ from: 'tools/lint/pour.js' }], level: 'pour', mode: 'gpu', query: 'noreturn' });
try {
  // Each tank's inside in level pixels, in the order the tanks are sources.
  const boxes = POURS.map((p) => ({ mouth: p.mouth, x0: (p.x0 + 1) * TILE, x1: p.x1 * TILE, y0: (p.y0 + 1) * TILE, y1: p.y1 * TILE }));
  const inside = (all) => boxes.map((b, s) => all.filter((q) => Math.abs(q[4] - (s + 1)) < 0.25 && q[0] >= b.x0 && q[0] < b.x1 && q[1] >= b.y0 && q[1] < b.y1).length);
  const laid = boxes.map(() => 0);
  const first = await lab.census();
  first.forEach((q) => q[4] > 0.5 && laid[Math.round(q[4]) - 1]++);
  const t0 = await lab.read(() => sluice.game.time);
  const rows = [];
  for (let k = 1; k <= 30; k++) {
    await lab.page.waitForFunction((t) => sluice.game.time >= t, t0 + k, { polling: 'raf', timeout: 60000 });
    const now = inside(await lab.census());
    rows.push(now.map((n, s) => laid[s] - n));
  }
  console.log(`laid in each tank: ${laid.join(', ')}`);
  console.log(`s   ${boxes.map((b) => `${b.mouth} wide`.padStart(8)).join('')}`);
  rows.forEach((r, i) => (i % 5 === 4 || i < 3) && console.log(`${String(i + 1).padStart(2)}  ${r.map((n) => String(n).padStart(8)).join('')}`));
  const at30 = rows.at(-1);
  console.log(`in thirty seconds: ${boxes.map((b, s) => `${b.mouth}: ${at30[s]}`).join(', ')}`);
  console.log(`errors on the page: ${lab.errors.length ? lab.errors.join('; ') : 'none'}`);
} finally {
  await lab.close();
}
process.exit(0);
