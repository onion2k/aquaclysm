// Shows what is in a take, so that a moment can be chosen from it without watching it through: what
// the game said and when, by the film's clock, and sheets of small pictures with their times on them.
// It is the second of the three film tools (shoot, sheet, cut).
//
//   node tools/film/sheet.mjs seven               the take's beats and events, and a sheet every two seconds
//   node tools/film/sheet.mjs seven --every 1     a picture every second
//   node tools/film/sheet.mjs seven --at 41 --for 4   a close look: twenty pictures over those four seconds
//   node tools/film/sheet.mjs --list              what takes there are
//   --dir tmp/film      where takes are kept, and sheets written (sheets/<take>-<n>.png under it)
//   --quiet             the sheets alone, without the list of what was said
//
// A sheet is twenty pictures, five across, each 384 by 216 with its time in seconds of the film in
// its corner: the time a cut's `at` is written in.
import '../steady.mjs';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const dir = arg('--dir') ?? join('tmp', 'film');
const takes = join(dir, 'takes');
if (process.argv.includes('--list')) {
  for (const f of existsSync(takes) ? readdirSync(takes).filter((f) => f.endsWith('.json')).sort() : []) {
    const t = JSON.parse(readFileSync(join(takes, f), 'utf8'));
    console.log(`${t.name.padEnd(12)} level ${t.level.padEnd(9)} ${t.length.toFixed(0).padStart(4)}s  ${String(t.events.length).padStart(4)} events  ${t.jumps.length} jumps  ${t.ended}${t.won ? ', won' : ''}`);
  }
  process.exit(0);
}
const name = process.argv.slice(2).find((a, i, all) => !a.startsWith('--') && !['--dir', '--every', '--at', '--for'].includes(all[i - 1]));
if (!name || !existsSync(join(takes, `${name}.json`))) {
  console.log(`FAIL ${name ? `there is no take "${name}" in ${takes}` : 'say which take'}: node tools/film/sheet.mjs --list says what there is`);
  process.exit(1);
}
const take = JSON.parse(readFileSync(join(takes, `${name}.json`), 'utf8'));
const close = arg('--at') !== null;
const from = close ? Number(arg('--at')) : 0;
const span = close ? Number(arg('--for') ?? 4) : take.length;
const every = close ? span / 20 : Number(arg('--every') ?? 2);

if (!process.argv.includes('--quiet')) {
  console.log(`take "${take.name}": level ${take.level}, ${take.length.toFixed(1)}s, ${take.ended}${take.won ? ', won' : ''}; ${take.late} frames late`);
  // What was said, a line for each second in which anything was, between the beats they fell in. The
  // jet and the player's own footfalls are left out: they are said all the time and choose nothing.
  const DULL = new Set(['jetOn', 'jetOff', 'land', 'fuelOut', 'surface', 'splash', 'step', 'pipeGurgle', 'drift']);
  const within = (t) => t >= from && t <= from + span;
  const lines = new Map();
  for (const e of take.events.filter((e) => within(e.t) && !DULL.has(e.type))) {
    const s = Math.floor(e.t);
    lines.set(s, [...(lines.get(s) ?? []), e.type]);
  }
  const beats = take.beats.filter((b) => within(b.t));
  const said = [...lines.entries()].map(([s, types]) => ({ t: s, say: `  ${String(s).padStart(4)}s  ${[...new Set(types)].map((t) => (types.filter((x) => x === t).length > 1 ? `${t} x${types.filter((x) => x === t).length}` : t)).join(', ')}` }));
  for (const row of [...beats.map((b) => ({ t: b.t - 0.001, say: `-- ${b.t.toFixed(1)}s  "${b.stage}"` })), ...said].sort((a, b) => a.t - b.t)) console.log(row.say);
  const jumps = take.jumps.filter(within);
  if (jumps.length) console.log(`the player was moved by hand at ${jumps.map((t) => t.toFixed(1)).join(', ')}: a cut wants to begin after one or end before it`);
}

// The sheets: one ffmpeg run a sheet, begun at the sheet's first picture, so a long take is not read
// through for each. The time burnt on a picture is the take's own.
const out = join(dir, 'sheets');
mkdirSync(out, { recursive: true });
// The sheets of the whole take are made afresh, so that none is left from a longer take of the same name; a close look is kept until it is made again.
if (!close) for (const f of readdirSync(out).filter((f) => new RegExp(`^${name}-\\d+\\.png$`).test(f))) rmSync(join(out, f));
const sheets = Math.ceil(span / every / 20);
const written = [];
for (let n = 0; n < sheets; n++) {
  const begin = from + n * 20 * every;
  const file = join(out, `${name}-${close ? `at${from}` : String(n + 1).padStart(2, '0')}.png`);
  // As many rows as the pictures left need, so a last sheet is not mostly black.
  const rows = Math.ceil(Math.min(20, Math.ceil((from + span - begin) / every)) / 5);
  const stamp = `drawtext=font=Menlo:text='%{eif\\:trunc(t+${begin})\\:d}.%{eif\\:mod(trunc((t+${begin})*10)\\,10)\\:d}':fontcolor=white:fontsize=h/10:x=h/36:y=h/36:box=1:boxcolor=black@0.7:boxborderw=8`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(begin), '-t', String(Math.min(20 * every, from + span - begin)), '-i', join(takes, take.film), '-vf', `${stamp},fps=${1 / every},scale=384:216,tile=5x${rows}`, '-frames:v', '1', file]);
  written.push(file);
}
console.log(`${written.length} sheet${written.length === 1 ? '' : 's'}, a picture every ${every.toFixed(2)}s from ${from.toFixed(1)}s: ${written[0]}${written.length > 1 ? ` to ${written[written.length - 1]}` : ''}`);
