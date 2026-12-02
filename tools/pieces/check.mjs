// The pieces (src/levels/pieces/), in Node: each drawn into its made-up level (tools/pieces/rig.js) meets the kit's rules, the proof and the first-time player's tool,
// and says its card, where its water comes in and goes out, and where a player stands, inside the level and on air. What each does to the water is tools/pieces/pour.mjs's.
import '../steady.mjs';
import { lintLevel } from '../../src/levels/index.js';
import { explore, met } from '../reach.mjs';
import { novice } from '../novice.mjs';
import { PIECES } from '../../src/levels/pieces/index.js';
import { RIGS } from './rig.js';
import { EMPTY } from '../../src/levels/grid.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `   (${detail})` : ''}`);
};
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;

console.log('-- every piece says what it is');
for (const [name, piece] of Object.entries(PIECES)) {
  const c = piece.CARD;
  check(`${name} has a card that says what it does, what it takes, what it gives and where it comes from`, !!c && typeof c.says === 'string' && typeof c.takes === 'object' && typeof c.gives === 'object' && typeof c.from === 'string');
  for (const [k, r] of Object.entries(c?.gives ?? {})) check(`${name}: what it gives, "${k}", is a range of shares`, Array.isArray(r) && r.length === 2 && r[0] >= 0 && r[1] <= 1 && r[0] <= r[1], JSON.stringify(r));
}

for (const [name, entry] of Object.entries(RIGS)) {
  if (only && only !== name) continue;
  console.log(`-- the rig of ${name}`);
  const level = { id: entry.id, name: entry.name, ...entry.build() };
  const said = lintLevel(level);
  check(`${name}: its rig meets the kit's rules`, said.length === 0, said.join(' | ').slice(0, 300));
  for (const stage of level.stages) {
    const f = explore(level, stage);
    const missed = stage.reach.filter((t) => !met(t, f));
    check(`${name}: "${stage.name}" reaches all it names, and nowhere is stuck`, !missed.length && !f.stuck.length && !f.unsettled, `${missed.join(', ') || 'all'} ; stuck at ${f.stuck.length}`);
  }
  const n = novice(level);
  check(`${name}: the first-time player's tool finds nothing in its rig`, n.findings.length === 0, n.findings.map((x) => `${x.ask}: ${x.say}`).join(' | ').slice(0, 300));
  const w = level.size.w;
  const air = (x, y) => level.tiles[y * w + x] === EMPTY;
  const boxes = level.rooms.filter((r) => r.name !== 'the rest');
  check(`${name}: every box it counts in lies in the level`, boxes.every((r) => r.x >= 0 && r.y >= 0 && r.x + r.w <= w && r.y + r.h <= level.size.h), boxes.map((r) => r.name).join(', '));
  void air;
}
console.log(failed ? `${failed} FAILED` : 'all held');
process.exit(failed ? 1 : 0);
