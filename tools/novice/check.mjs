// The checks of tools/novice.mjs, in Node: a made-up level drawn right is silent on all four questions, and each thing drawn wrong is found, by the question it
// belongs to and no other. And the parts they stand on: the hold lengths read off a made-up run, and the view a player has from a place against the live camera.
import '../steady.mjs';
import { novice } from '../novice.mjs';
import { madeUp, POINT } from './levels.js';
import { holdsOf, partOf, HUMAN } from './human.js';
import { bench } from '../reach.mjs';
import { createCamera } from '../../src/camera.js';
import { viewAt } from './eyes.js';
import { BIT } from '../../src/record.js';
import { T } from '../../src/tuning.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `   (${detail})` : ''}`);
};
const asks = (r) => [...new Set(r.findings.map((f) => f.ask))].sort().join(', ') || 'nothing';

console.log('-- a level drawn right, and the same with one thing wrong');
const right = novice(madeUp());
check('a made-up level drawn right is silent: a plinth under the place, a picture on the wall, the exit and the valve out of a walk', right.findings.length === 0, `${asks(right)}; ${right.notes[0] ?? ''}`);
check('and its block is said to be a hop from somewhere to stand', right.notes.some((n) => n.includes(`the block at ${POINT.join(', ')} is a hop from`)), right.notes.join(' | ').slice(0, 160));
const cases = [
  ['stand', 'hands', 'with no plinth the place is 24 rows over the floor, and hands says no resting place is within a hop of it'],
  ['climb', 'a slip', 'with no step up to the plinth, a player who steps off it cannot come back, and a slip says so'],
  ['far', 'hands', 'with the place six tiles out past the plinth and the plinth under a lintel, hands says the hop is none a person can count on (as of Downpour\'s west block, which a player found the hardest)'],
  ['picture', 'eyes', 'with nothing on the wall, eyes says the mouth and the vessel are out of view and no picture is in sight'],
  ['exit', 'first contact', 'with the exit a walk from the start, first contact says the run is over before anything is done'],
  ['valve', 'first contact', 'with the valve on the floor by the start, first contact says the tankful is poured'],
];
for (const [wrong, ask, name] of cases) {
  const r = novice(madeUp(wrong));
  check(name, asks(r) === ask, `${asks(r)}: ${r.findings[0]?.say.slice(0, 150) ?? ''}`);
}

console.log('-- what they stand on');
const run = { held: [[0, 1 << BIT.jet], [10, 0], [20, (1 << BIT.jet) | (1 << BIT.left)], [26, 1 << BIT.left], [40, 0]] };
check('a hold is from the step a control goes down to the step it comes up', holdsOf(run, 'jet').join() === '10,6' && holdsOf(run, 'left').join() === '20' && holdsOf(run, 'place').length === 0, `${holdsOf(run, 'jet')} and ${holdsOf(run, 'left')}`);
check('the tenth part and the middle of a list', partOf([5, 1, 9, 3, 7, 2, 8, 4, 6, 10], 0.1) === 1 && partOf([5, 1, 9, 3, 7], 0.5) === 5);
check("a person-fine flight changes its mind no oftener than a person's shortest holds of the jet", HUMAN.chunk >= 12 && HUMAN.dwell >= 4);
for (const [name, level, at] of [
  ['a wide level', madeUp(), { x: 480, y: 290 }],
  ['a wide level, by its edge', madeUp(), { x: 40, y: 430 }],
]) {
  const b = bench(level, level.stages[0]);
  const camera = createCamera(480, 270, level.size);
  Object.assign(b.g.player, at, { vx: 0, vy: 0, facing: 1 });
  for (let i = 0; i < 600; i++) camera.follow(b.g, T.step);
  const v = camera.view();
  const want = viewAt(at, level.size, { facing: 1 });
  check(`the view said for a place is where the live camera comes to rest on a player standing there: ${name}`, Math.abs(v.x - want.x) < 1 && Math.abs(v.y - want.y) < 1, `${v.x.toFixed(1)}, ${v.y.toFixed(1)} and ${want.x.toFixed(1)}, ${want.y.toFixed(1)}`);
}
console.log(failed ? `${failed} FAILED` : 'all held');
process.exit(failed ? 1 : 0);
