// Where each tank's water lies, read off a game that nobody is playing: the game is begun (from the start of a level, or from a state kept at a
// stage), left to run on its own clock, and at each mark every particle is binned into the boxes of the level by the source that laid it, and the table
// is printed. By hand, on the GPU, never in a check.
//
// Without it a level's builder works out where the water goes by tracing a made-up counter into a page and throwing it away, and says "a few lie in the
// next room" from one look: three builders did that (levels twelve, fifteen and sixteen), each with a counter of its own, and a leak that creeps (a
// particle every five seconds down a lock's shaft, 153 of 4,056 in twelve minutes) is seen only by counting the same boxes at two, five and twelve
// minutes. It reads the census the liquid hands back (`censusAt()`, tools/kinds/lab.js), with the game's clock as it was when the particles were
// copied, and tools/water/count.js bins it; tools/water/check.mjs holds that in Node.
//
//   node tools/water.mjs --level twelve --from "the lever thrown" --minutes 12 --every 60 --do "g.byId.valve5.open = true; g.byId.valve5.out = 1"
//   node tools/water.mjs --level sixteen --from "the dye room" --minutes 5 --box pit=29,52,11,9
//
//   --level <id>         the level, by its id in src/levels/index.js (the first if not said)
//   --from "<stage>"     begin from the state kept at that stage by `node tools/play.mjs --level <id> --keep --gpu`, put back as tools/play.mjs puts it back:
//                        a state kept from a level that has changed since is refused, saying what differs, and `--stale` begins from it all the same.
//                        Without --from the level is begun at its start. Nobody plays: the player stands where they were left
//   --minutes N          how long the game runs, in minutes of its own clock (5)
//   --every <seconds>    the game's seconds between tables (60); a table is also printed when the run ends
//   --speed N            how many steps of the game a frame takes (4)
//   --box name=x,y,w,h   a box in tiles, as many as wanted. The boxes are those of `export const rooms = [{ name, x, y, w, h }]` in tools/plays/<id>.mjs
//                        when the play has it, and a --box of the name of one of them takes its place there and any other name is added after them (a box
//                        that comes first has a particle that lies in two: list the small before the large, as the play's rooms do)
//   --do "<js>"          run once in the page, before the clock starts and after the kept state is put back, with `g` the game and `sluice` the test API, as
//                        tools/look.mjs has it: a valve opened (`g.byId.valve5.open = true; g.byId.valve5.out = 1`) or the player set down (`sluice.teleport(x, y)`)
//   --soft               on the browser's CPU adapter (about a fifth of the speed, and a queue for it); the GPU is the default
//
// What it is not: a check. It passes nothing and fails nothing, and nobody plays, so a part that waits for the player (a valve flown into, a lever
// thrown) stays as it was unless --do works it. The water that it counts in a box is what lies in that box at that mark, not what has passed through.
import './steady.mjs';
import { existsSync } from 'node:fs';
import { openLab } from './kinds/lab.js';
import { LEVELS } from '../src/levels/index.js';
import { buildLevel, sources } from '../src/level.js';
import { loadPlay } from './beats.js';
import { KEPT_DIR, digestOf, planFrom, putBack } from './kept/keep.js';
import { count, table } from './water/count.js';

const arg = (name, fallback = null) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? fallback : (process.argv[i + 1] ?? '');
};
const every = (name) => process.argv.flatMap((a, i) => (a === name ? [process.argv[i + 1] ?? ''] : []));
const fail = (why) => {
  console.log(`FAIL ${why}`);
  process.exit(1);
};
const number = (name, fallback, whole = false) => {
  const v = arg(name) === null ? fallback : Number(arg(name));
  if (!Number.isFinite(v) || v <= 0 || (whole && !Number.isInteger(v))) fail(`${name} is ${whole ? 'a whole number' : 'a number'} over nought, not "${arg(name)}"`);
  return v;
};

const id = arg('--level') ?? LEVELS[0].id;
if (!LEVELS.some((l) => l.id === id)) fail(`there is no level "${id}": the levels are ${LEVELS.map((l) => l.id).join(', ')}`);
const level = buildLevel(id);
const names = sources(level).map((s) => s.id);
const minutes = number('--minutes', 5);
const gap = number('--every', 60);
const speed = number('--speed', 4, true);
const mode = process.argv.includes('--soft') ? 'soft' : 'gpu';

// The boxes: the play's, then each --box named over one of them or after them.
let rooms = [];
const file = new URL(`./plays/${id}.mjs`, import.meta.url);
if (existsSync(file)) rooms = [...((await import(file.href)).rooms ?? [])];
for (const text of every('--box')) {
  const m = /^([^=]+)=(-?[\d.]+),(-?[\d.]+),(-?[\d.]+),(-?[\d.]+)$/.exec(text);
  if (!m) fail(`--box is name=x,y,w,h in tiles, not "${text}"`);
  const box = { name: m[1], x: Number(m[2]), y: Number(m[3]), w: Number(m[4]), h: Number(m[5]) };
  const at = rooms.findIndex((r) => r.name === box.name);
  if (at < 0) rooms.push(box);
  else rooms[at] = box;
}
if (!rooms.length) console.log(`note: level "${id}" has no rooms in tools/plays/${id}.mjs and no --box was given, so every particle will be "elsewhere"`);
try {
  count([], rooms, names);
} catch (e) {
  fail(e.message);
}

// Begun at a stage: refused before any browser is opened if there is no such beat or nothing kept, as tools/play.mjs does.
let from = null;
if (arg('--from') !== null) {
  const play = await loadPlay(id, (level.stages ?? []).map((s) => s.name));
  if (play.refused) fail(play.refused);
  from = planFrom({ id, from: arg('--from'), stages: play.stages, dir: arg('--kept') ?? KEPT_DIR, digest: digestOf(level), level, stale: process.argv.includes('--stale') });
  if (from.refused) fail(from.refused);
}
console.log(`counting the water of level "${id}" on the ${mode === 'gpu' ? 'GPU' : 'CPU adapter'} at speed ${speed}: ${minutes} minutes, a table every ${gap} s, in ${rooms.length} boxes (${rooms.map((r) => r.name).join(', ') || 'none'})`);
console.log(`sources, in the order they are laid: ${names.join(', ')}`);
if (from) console.log(`begun from "${arg('--from')}" as kept ${from.kept.keptAt} at ${from.kept.at.toFixed(1)}s of the game (${from.file})`);
for (const line of from?.say ?? []) console.log(line);

const lab = await openLab({ level: id, mode, speed });
let code = 0;
try {
  if (from) {
    const back = await putBack(lab, from.kept);
    if (!back.game || !back.particles) fail(`the kept state was not put back as it was (the game ${back.game ? 'was' : 'was not'}, the particles ${back.particles ? 'were' : 'were not'})`);
  }
  const run = arg('--do');
  if (run) await lab.read((js) => new Function('g', 'sluice', js)(sluice.game, sluice), run);
  const began = await lab.read(() => sluice.game.time);
  console.log(`the clock begins at ${began.toFixed(1)} s of the game; the marks are measured from there`);
  const marks = Math.floor((minutes * 60) / gap + 1e-9);
  const last = minutes * 60;
  const times = Array.from({ length: marks }, (_, k) => (k + 1) * gap);
  if (!times.length || times.at(-1) < last - 1e-9) times.push(last);
  for (const t of times) {
    await lab.page.waitForFunction((to) => sluice.game.time >= to, began + t, { polling: 'raf', timeout: Math.max(120000, (t * 1000 * 2) / speed) });
    const { at, all } = await lab.censusAt();
    console.log(`\n-- ${((at - began) / 60).toFixed(2)} minutes after the start`);
    console.log(table(count(all, rooms, names), { at }));
  }
  if (lab.errors.length) {
    console.log(`\nerrors on the page: ${[...new Set(lab.errors)].slice(0, 5).join(' | ')}`);
    code = 1;
  }
} finally {
  await lab.close();
}
process.exit(code);
