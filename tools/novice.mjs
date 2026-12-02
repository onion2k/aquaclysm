// What a real player would find in a level, asked without its play (plans/novice.md): in Node, no liquid, a few seconds a stage.
//   node tools/novice.mjs --level <id>            a level of the registry (main run or bonus)
//   node tools/novice.mjs --from <file> [--level id]   a level's module from anywhere (an old version in a worktree): its default export `{ id, name, build() }`
//   --strict   exits 1 if anything is found that tools/novice/known.json does not list for the level;  --json   the findings as JSON;  --hands   the hold lengths read again from recordings/;
//   --trust    where the players of recordings/ really came to rest, against where the person-fine search comes
// Four questions. HANDS: is every place a block is planned a hop from somewhere to stand, and back, flown no finer than a person flies? A SLIP (a level whose
// spilled water is lost): from wherever a player may come to rest, can such a stand still be come to? EYES (a scored level): from where a block is set, are the
// water's mouth and its vessel in view, or is there a picture on a wall? FIRST CONTACT: does walking and falling from the start touch the exit, or a valve whose
// water is lost, before anywhere a block can be set from? It is a report: each finding is a sentence that names a place, and whether it matters is a person's to say.
import './steady.mjs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { buildLevel, levelSize } from '../src/level.js';
import { EVERY } from '../src/levels/index.js';
import { HUMAN, recordings, holdsOf, partOf } from './novice/human.js';
import { hands } from './novice/hands.js';
import { eyes } from './novice/eyes.js';
import { first } from './novice/first.js';
import { readFileSync } from 'node:fs';

const near = (k, keys) => {
  const [x, y] = k.split(',').map(Number);
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (keys.has(`${x + dx},${y + dy}`)) return true;
  return false;
};

// Everything the four questions find in a built level: `{ findings, notes }`, each finding `{ ask, say, ... }`.
export function novice(level) {
  const findings = [];
  const notes = [];
  const byPoint = new Map();
  const rests = [];
  const standKeys = new Set();
  let left = 0;
  const slips = [];
  // A planned place is the player's only if nothing stands in it in any stage: a gate's cells, listed so that the rules' flood takes them as shut, are free
  // once their gate is open, and are still no place a player sets a block.
  const each = level.stages.map((stage) => hands(level, stage));
  const count = new Map();
  for (const h of each) for (const o of h.points) count.set(o.point.join(','), (count.get(o.point.join(',')) ?? 0) + 1);
  const whole = level.parts.find((p) => p.kind === 'block')?.plan.flat().length ?? 0;
  left = whole - [...count.values()].filter((n) => n === each.length).length;
  level.stages.forEach((stage, i) => {
    const h = each[i];
    rests.push(...h.rests);
    for (const o of h.points) {
      if (count.get(o.point.join(',')) !== each.length) continue;
      const k = o.point.join(',');
      const was = byPoint.get(k) ?? { point: o.point, stands: [], tried: [], passing: [] };
      was.stands.push(...o.stands.map((t) => ({ ...t, stage: stage.name })));
      was.tried.push(...o.tried);
      was.passing.push(...o.passing);
      byPoint.set(k, was);
      if (i === 0) for (const t of o.stands) standKeys.add(t.from.key);
    }
    if (level.spilled === 'lost' && h.lost.length) slips.push({ stage: stage.name, lost: h.lost, places: h.places });
  });
  const points = [...byPoint.values()];
  if (!points.length) notes.push(`no block is planned anywhere a player can set one${left ? ` (${left} planned places have a part standing in them, and are left out)` : ''}: hands and a slip have nothing to ask`);
  else if (left) notes.push(`${left} planned places have a part standing in them (a gate's cells, listed for the rules' flood) and are left out`);
  for (const o of points) {
    const where = o.point.join(', ');
    if (o.stands.length) {
      const best = [...o.stands].sort((a, b) => b.good - a.good || a.steps - b.steps)[0];
      notes.push(`the block at ${where} is a hop from ${o.stands.length} resting places: the best, ${best.from.x}, ${best.from.y}, came off in ${best.good} goes of ${best.of} (${(best.steps / 60).toFixed(1)} s out and back)`);
      continue;
    }
    const best = [...o.tried].sort((a, b) => b.good - a.good || b.set - a.set)[0];
    const passing = o.passing.length ? `; it can be set in passing from ${o.passing.length} of them` : '';
    findings.push({
      ask: 'hands',
      point: o.point,
      say: best
        ? `the block at ${where} is a hop a person can count on from nowhere: of ${o.tried.length} resting places tried the best, ${best.from.x}, ${best.from.y}, came off in ${best.good} goes of ${best.of} (the place held ${best.set} times; ${HUMAN.pass} of ${HUMAN.tries} with a fifth of a tank left make a stand)${passing}`
        : `the block at ${where} has no resting place within a hop of it at all`,
    });
  }
  // A slip is said once for each block, of the first stage it is found in, with how many stages say the same.
  const slipped = new Map();
  for (const s of slips) {
    const by = new Map();
    for (const l of s.lost) for (const p of l.gone) by.set(p.join(', '), [...(by.get(p.join(', ')) ?? []), l]);
    for (const [where, at] of by) {
      if (slipped.has(where)) slipped.get(where).stages++;
      else slipped.set(where, { stage: s.stage, at, places: s.places, stages: 1 });
    }
  }
  for (const [where, s] of slipped)
    findings.push({ ask: 'a slip', point: where, say: `from ${s.at.length} of ${s.places} resting places (${s.at[0].x}, ${s.at[0].y} is one) the block at ${where} can no longer be set${s.stages > 1 ? `, in "${s.stage}" and ${s.stages - 1} more of the stages` : `, in "${s.stage}"`}: its water is lost, so a player who comes there with it unset begins again` });
  const e = eyes(level, points.map((o) => o.point), rests);
  if (!e.asked) notes.push('the level is not scored: eyes is not asked');
  else if (e.murals.length) notes.push(`pictures a player can stand before: ${e.murals.join(', ')}`);
  findings.push(...e.findings);
  const f = first(level, level.stages[0], (k) => near(k, standKeys));
  notes.push(`walking and falling from the start comes to ${f.places} resting places`);
  findings.push(...f.findings);
  return { findings, notes };
}

async function main() {
  const arg = (name) => {
    const i = process.argv.indexOf(name);
    return i < 0 ? null : process.argv[i + 1];
  };
  if (process.argv.includes('--hands')) {
    const runs = recordings().flatMap((r) => r.runs);
    if (!runs.length) return console.log('recordings/ is not here: the hold lengths stand as tools/novice/human.js says them');
    for (const c of ['jet', 'left', 'right', 'place']) {
      const all = runs.flatMap((r) => holdsOf(r, c));
      console.log(`${c.padEnd(6)} ${String(all.length).padStart(4)} holds: ${partOf(all, 0.1)} steps at the tenth part, ${partOf(all, 0.5)} at the middle`);
    }
    return;
  }
  if (process.argv.includes('--trust')) {
    const { trust } = await import('./novice/trust.js');
    const runs = recordings().flatMap((r) => r.runs);
    let squares = 0;
    let reached = 0;
    for (const id of [...new Set(runs.map((r) => r.level))].filter((l) => EVERY.some((e) => e.id === l))) {
      const t = trust(id, runs.filter((r) => r.level === id), HUMAN.chunk);
      if (!t.runs) {
        console.log(`${id}: the level has changed since its ${t.changed} runs were recorded: not asked`);
        continue;
      }
      squares += t.squares;
      reached += t.reached;
      console.log(`${id}: ${t.reached} of the ${t.squares} squares its players rested in are come to by the person-fine search (${t.runs} runs)${t.missed.length ? `; not ${t.missed.map((m) => `${m.x}, ${m.y}${m.ground ? '' : ' (afloat)'}`).join('; ')}` : ''}`);
    }
    console.log(`in all ${reached} of ${squares}: ${squares ? ((100 * reached) / squares).toFixed(1) : '-'} in a hundred`);
    process.exitCode = squares && reached / squares < 0.95 ? 1 : 0;
    return;
  }
  let level;
  if (arg('--from')) {
    const entry = (await import(pathToFileURL(resolve(arg('--from'))).href)).default;
    const built = entry.build();
    level = { id: arg('--level') ?? entry.id, name: entry.name, ...built, size: levelSize(built) };
  } else level = buildLevel(arg('--level') ?? 'one');
  const t0 = Date.now();
  const { findings, notes } = novice(level);
  if (process.argv.includes('--json')) return console.log(JSON.stringify({ id: level.id, findings, notes }));
  console.log(`== what a first-time player would find in "${level.name}" (${level.id}), ${level.stages.length} stages, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  for (const n of notes) console.log(`   ${n}`);
  // What is found and already known of this level (tools/novice/known.json) is said as known, and `--strict` fails only on what is not.
  const known = JSON.parse(readFileSync(new URL('./novice/known.json', import.meta.url), 'utf8'))[level.id] ?? [];
  const isKnown = (f) => known.some((k) => k.ask === f.ask && k.at === (Array.isArray(f.point) ? f.point.join(', ') : (f.point ?? f.what)));
  for (const f of findings) console.log(`${isKnown(f) ? 'KNOWN' : 'FOUND'} ${f.ask}: ${f.say}`);
  const fresh = findings.filter((f) => !isKnown(f));
  console.log(findings.length ? `${findings.length} found${findings.length > fresh.length ? `, ${findings.length - fresh.length} of them known` : ''}` : 'nothing found');
  if (process.argv.includes('--strict') && fresh.length) process.exitCode = 1;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
  process.exit(process.exitCode ?? 0);
}
