// The kit's lessons as rules, in Node, before any liquid runs: what the levels' builders learnt by
// experiment on the real liquid, said by each kind's `lint` and by `lintLevel` in
// src/levels/index.js, which `checkLevel` asks after what a level must give back. Each rule is broken
// on a made-up level built to break it (tools/lint/levels.js) and must say so, naming the part and the
// place; the same level put right must be silent, every rule of it. Then every level in the registry
// must pass every rule as it stands, each in about a second; the climb the rules measure is the one
// tools/jet.mjs holds; and no rule writes the level it looks at. A case fed only through a part
// that carries water (tools/lint/carry.js) is asked again with that kind's `carries` left out, and
// must then be fed by nothing.
//
//   node tools/lint.mjs
import './steady.mjs';
import { LEVELS, checkLevel, lintLevel, climb, floats, BUDGET, POUR } from '../src/levels/index.js';
import { CASES } from './lint/levels.js';
import { farRoom } from './lint/film.js';
import * as KINDS from '../src/parts/index.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

console.log('-- each rule broken on a made-up level, and silent on the same level put right');
for (const c of CASES) {
  const broken = lintLevel(c.make(true));
  const right = lintLevel(c.make(false));
  const said = broken.find((s) => c.says.test(s));
  check(
    `${c.rule} (${c.holder}): broken by ${c.broke}`,
    !!said && right.length === 0,
    said ? `says: ${said}${right.length ? `; put right it still says: ${right.join(' / ')}` : ''}` : `said nothing to match ${c.says}: ${broken.join(' / ') || 'nothing at all'}`,
  );
}
// A level fed only through what carries its water is fed only because the carrier says so: put
// right, with that kind's `carries` left out, it must say what it says broken.
for (const c of CASES.filter((c) => c.carrier)) {
  const without = { ...KINDS };
  for (const k of c.carrier) without[k] = { ...KINDS[k], carries: undefined };
  const said = lintLevel(c.make(false), without).find((s) => /is fed by nothing/.test(s));
  check(`${c.rule} (${c.holder}): only by its carries, since with ${c.carrier.join(' and ')}'s left out the level put right is fed by nothing`, !!said, said ?? 'nothing said of it');
}
check('a hole in the floor past a run of where a tank'+"'"+'s stream lands is not said', lintLevel(farRoom()).length === 0, lintLevel(farRoom()).join(' / '));
const holders = new Set(CASES.map((c) => c.holder));
const linted = Object.entries(KINDS).filter(([, k]) => k.lint).map(([name]) => name);
check('every kind with a lint has a rule broken here', linted.every((k) => holders.has(k)), `kinds that lint: ${linted.join(', ')}`);

console.log('-- the levels as they stand');
for (const entry of LEVELS) {
  const t0 = performance.now();
  const said = checkLevel(entry);
  const ms = performance.now() - t0;
  check(`level "${entry.id}" passes every rule, in about a second`, said.length === 0 && ms < 1500, `${said.join(' / ') || 'nothing said'}; ${ms.toFixed(0)} ms`);
}

console.log('-- what the rules measure');
const plain = climb([]);
const twin = climb(['twin']);
check('the held climb the rules read is the one tools/jet.mjs holds (85.1 plain, 158.4 with the twin burner)', plain.toFixed(1) === '85.1' && twin.toFixed(1) === '158.4', `${plain.toFixed(2)} and ${twin.toFixed(2)}`);
const f = floats();
check('the depth that floats a standing player is read from the game, and is under its height', f > 0 && f < 14, `${f.toFixed(2)} pixels`);
console.log(`     budgets: ${BUDGET.sources} sources, 32 sensors, ${BUDGET.particles} particles; a mouth's first second ${POUR.first.join(', ')} for one to four tiles`);

console.log('-- the rules only read');
{
  const level = CASES[0].make(false);
  const before = JSON.stringify({ ...level, tiles: [...level.tiles], base: [...level.base] });
  for (const c of CASES) lintLevel(c.make(true));
  lintLevel(level);
  const after = JSON.stringify({ ...level, tiles: [...level.tiles], base: [...level.base] });
  const two = LEVELS.find((l) => l.id === 'two');
  const built = { id: 'two', ...two.build() };
  const was = JSON.stringify(built.parts) + built.base.join();
  lintLevel(built);
  check('no rule writes the level it looks at: its tiles, its mask or its parts', before === after && was === JSON.stringify(built.parts) + built.base.join());
}

console.log(failed ? `\n${failed} failed` : '\nevery rule holds');
process.exit(failed ? 1 : 0);
