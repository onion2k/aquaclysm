// What a vessel that wants a liquid is told, in Node (`src/parts/liquids.js`, which the bucket, the
// well and the wheel share): what of a reading it counts, what share of a fall, that ice counts only
// for a vessel that wants nothing, that a liquid it has never heard of is refused by name, what its
// `work` reads in place of the liquid, and what the lint says of what feeds it. With no `wants` the
// count is the reading's first number, exactly.
//
//   node tools/kinds/liquids.mjs
import '../steady.mjs';
import { amount, share, iceCounts, refuse, reads, fedBy } from '../../src/parts/liquids.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

// A reading is [count, vx, vy, yellow, green]: of 100 particles, 30 yellow, 20 green and 50 water.
const mixed = [100, 5, 60, 30, 20];
check('a vessel that says nothing counts the reading as it is', amount(mixed) === 100 && amount([37, 0, 0]) === 37 && amount([37, 0, 0, 0, 0]) === 37);
check('one that wants green counts green and no other', amount(mixed, 'green') === 20 && amount([100, 0, 0, 0, 0], 'green') === 0 && amount([100, 0, 0, 100, 0], 'green') === 0);
check('one that wants yellow counts yellow and no other', amount(mixed, 'yellow') === 30 && amount([100, 0, 0, 0, 100], 'yellow') === 0);
check('one that wants water counts what is neither', amount(mixed, 'water') === 50 && amount([100, 0, 0, 100, 0], 'water') === 0);
check('a reading with no colours in it (a hand-made one, or a level with only water) is all water', amount([80, 0, 0], 'water') === 80 && amount([80, 0, 0], 'green') === 0);
check('what is wanted never counts for less than nothing, whatever the readings were late by', amount([10, 0, 0, 30, 20], 'water') === 0);
check('the share of a fall that is wanted is the wanted count over all of them', share(mixed, 'green') === 0.2 && share(mixed, 'water') === 0.5 && share(mixed) === 1 && share([0, 0, 0, 0, 0], 'green') === 0);
check('ice counts for a vessel that wants nothing and for none that wants a liquid', iceCounts(undefined) && !iceCounts('green') && !iceCounts('yellow') && !iceCounts('water'));
check('what its `work` reads is its own liquid, and water when it wants nothing', JSON.stringify(reads(50)) === '[50,0,0,0,0]' && JSON.stringify(reads(50, 'green')) === '[50,0,0,0,50]' && JSON.stringify(reads(50, 'yellow')) === '[50,0,0,50,0]' && JSON.stringify(reads(50, 'water')) === '[50,0,0,0,0]');
for (const wants of ['green', 'yellow', 'water', undefined]) check(`and amount(reads(n, ${wants ? `'${wants}'` : ''})) is that n`, amount(reads(50, wants), wants) === 50);
for (const bad of ['purple', 'Green', '', 2, null, true]) {
  let said = '';
  try {
    refuse({ kind: 'bucket', id: 'b', wants: bad }, { id: 'room' });
  } catch (e) {
    said = e.message;
  }
  check(`wants ${JSON.stringify(bad)} is refused, by the part's name and what there is to want`, said.includes('"b"') && said.includes('bucket') && said.includes('water, yellow, green'), said || 'not refused');
}
for (const ok of ['green', 'yellow', 'water', undefined]) {
  let said = '';
  try {
    refuse({ kind: 'bucket', id: 'b', ...(ok ? { wants: ok } : {}) }, { id: 'room' });
  } catch (e) {
    said = e.message;
  }
  check(`wants ${ok ? `'${ok}'` : 'nothing'} is let by`, said === '', said);
}

// What feeds a vessel, from `look.feeds`: its sources, each with the entry it was made from.
const src = (id, liquid) => ({ id, def: { id, ...(liquid ? { liquid } : {}) } });
const fed = (...s) => ({ sources: s });
check('a vessel that wants nothing is told nothing', fedBy({ id: 'b' }, 'bucket', fed(src('t', 'yellow'))).length === 0);
check('one that wants green is satisfied by a green source, and by a yellow one with a water one', fedBy({ id: 'b', wants: 'green' }, 'bucket', fed(src('g', 'green'))).length === 0 && fedBy({ id: 'b', wants: 'green' }, 'bucket', fed(src('y', 'yellow'), src('w'))).length === 0);
check('one that wants green is told when only yellow comes, and when only water does', /wants green.*yellow and water/.test(fedBy({ id: 'b', wants: 'green' }, 'bucket', fed(src('y', 'yellow')))[0] ?? '') && /wants green/.test(fedBy({ id: 'b', wants: 'green' }, 'bucket', fed(src('w')))[0] ?? ''));
check('one that wants yellow is satisfied by a yellow source and told of none', fedBy({ id: 'b', wants: 'yellow' }, 'bucket', fed(src('y', 'yellow'))).length === 0 && /wants yellow/.test(fedBy({ id: 'b', wants: 'yellow' }, 'bucket', fed(src('w'), src('g', 'green')))[0] ?? ''));
check('one that wants water is satisfied by a water source, with or without another, and told of none', fedBy({ id: 'b', wants: 'water' }, 'bucket', fed(src('w'))).length === 0 && fedBy({ id: 'b', wants: 'water' }, 'bucket', fed(src('w'), src('y', 'yellow'))).length === 0 && /wants water.*"y" and "g".*pours none/.test(fedBy({ id: 'b', wants: 'water' }, 'bucket', fed(src('y', 'yellow'), src('g', 'green')))[0] ?? ''));
check('and the sentence names the vessel and what feeds it', /bucket "b".*"y"/.test(fedBy({ id: 'b', wants: 'green' }, 'bucket', fed(src('y', 'yellow')))[0] ?? ''));

console.log(failed ? `\n${failed} failed` : '\nthe liquids a vessel wants hold');
process.exit(failed ? 1 : 0);
