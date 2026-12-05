// A session said in plain words: the report `node tools/watch.mjs` prints, from a clean recording
// and what tools/watch/read.js and find.js made of it (`analyse`). The game's own names, stage names
// in quotes, part ids as they are, level pixels in brackets, times as m:ss. It is not a check, which
// is why it is not an .mjs.
import { WATCH, placeOf, across } from './find.js';

const TILE = 8;
const tiles = (px) => Math.round(px / TILE);
const q = (name) => `"${name}"`;
const pad = (n) => String(n).padStart(2, '0');

// Seconds as m:ss.
export const clock = (sec) => `${Math.floor(Math.round(sec) / 60)}:${pad(Math.round(sec) % 60)}`;
// Seconds as a length of play: "11 min 40 s", "40 s".
const lasted = (sec) => {
  const s = Math.round(sec);
  return s >= 60 ? `${Math.floor(s / 60)} min ${pad(s % 60)} s` : `${s} s`;
};
const when = (ms) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const TIMES = { 1: 'once', 2: 'twice' };
const NUMBER = { 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten' };
const times = (n) => TIMES[n] ?? `${n} times`;
const list = (items) => (items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

const ENDED = { win: 'a win', restart: 'a restart', menu: 'a quit to the menu', level: 'choosing another level', full: 'the session reaching its limit', fault: 'a fault that stopped the game', left: 'nothing' };
const ON = { keys: 'keys', touch: 'touch', pad: 'a pad' };
const LIQUID = { gpu: 'liquid on the GPU', soft: 'liquid on the CPU adapter', dry: 'no liquid', gl: 'liquid on WebGL2' };
const ms = (v) => (v === Infinity ? 'over 100 ms' : `${v} ms or less`);
const pct = (share) => `${Math.round(share * 100)}%`;
// A run's frames, said: how long a frame of play took, by the bucket the middle one and the 95th fell in, and how many were slower than
// 30 a second; then the steps a frame and the tiers, where they are not the usual one step and one tier.
function sayFrames(fr) {
  const tiers = fr.tiers.map((t, i) => [i, t]).filter(([, t]) => t > 0);
  const tier = tiers.length === 1 ? `tier ${tiers[0][0]}` : `tiers ${tiers.map(([i, t]) => `${i} ${pct(t)}`).join(', ')}`;
  return `  FRAMES ${fr.n}: the middle ${ms(fr.median)}, the 95th ${ms(fr.p95)}, ${pct(fr.slow)} slower than 30 a second; ${fr.steps.toFixed(2)} steps a frame; ${tier}.`;
}

// How fast the game ran: the seconds it played over the seconds of the wall clock, less the time a
// run spent paused (a `pause` or `hidden` mark to the next `resume`, or to the end of the run). Runs
// with no end have no wall to measure.
function speedOf(runs) {
  let live = 0;
  let wall = 0;
  for (const { read } of runs) {
    if (!read.end) continue;
    let paused = 0;
    let since = null;
    for (const m of read.marks) {
      if ((m.what === 'pause' || m.what === 'hidden') && since === null) since = m.wall;
      else if (m.what === 'resume' && since !== null) {
        paused += m.wall - since;
        since = null;
      }
    }
    if (since !== null) paused += read.end.wall - since;
    const ms = read.end.wall - read.at - paused;
    if (ms <= 0) continue;
    live += read.seconds;
    wall += ms / 1000;
  }
  return wall > 0 ? live / wall : null;
}

// Where a finding's place is, in words: "by lid2 (1010, 300)", with the pixels always.
function where(level, x, y) {
  const name = placeOf(level, x, y);
  const px = `(${x}, ${y})`;
  if (!name) return px;
  return name.startsWith('by ') ? `${name} ${px}` : `in ${q(name)} ${px}`;
}
const near = (level, x, y, px) => {
  const name = placeOf(level, x, y);
  const spot = `(${x}, ${y})`;
  const by = name?.startsWith('by ') ? `, ${name}` : name ? `, in ${q(name)}` : '';
  return `within ${plural(tiles(px), 'tile')} of ${spot}${by}`;
};

// One finding of struggle as a sentence.
function sentence(f, level) {
  const nearBy = WATCH.near / TILE;
  switch (f.kind) {
    case 'stood':
      return `Stood ${near(level, f.x, f.y, WATCH.stay)}, for ${clock(f.seconds)}${f.visits > 1 ? ` in ${f.visits} visits` : ''}.`;
    case 'circled':
      return `Went round and round ${near(level, f.x, f.y, WATCH.roam)}, for ${clock(f.seconds)}, travelling ${plural(tiles(f.travelled), 'tile')}.`;
    case 'pressed':
      return `Pressed ${f.control.toUpperCase()} ${times(f.count)} ${near(level, f.x, f.y, WATCH.pressNear)}.`;
    case 'dry':
      return `Ran out of fuel ${times(f.count)} ${near(level, f.x, f.y, WATCH.dryNear)}.`;
    case 'fell':
      return `Fell from (${f.x}, ${f.y}) to (${f.toX}, ${f.toY}) ${times(f.count)}.`;
    case 'visited':
      return `Came to ${f.id} ${times(f.count)} and it did not change.`;
    case 'thrown':
      return `${f.id} said "${f.type}" ${times(f.count)}: the same thing again and again.`;
    case 'passed': {
      const after = f.worked === null ? `and never worked it` : `before working it`;
      const first = `first at ${clock(f.first)}`;
      return `Passed within ${plural(nearBy, 'tile')} of ${f.id} ${times(f.passes)} ${after}: ${first}${f.worked === null ? '' : `, worked at ${clock(f.worked)}`}.`;
    }
    case 'unseen':
      return `Never came within ${plural(nearBy, 'tile')} of ${f.what.includes(' ') ? q(f.what) : f.what}, which this stage reaches.`;
    default:
      return null;
  }
}

// A stage's findings, most seconds first.
const struggle = (found, stage) => found.filter((f) => f.stage === stage && f.kind !== 'ended' && f.kind !== 'long').sort((a, b) => (b.seconds ?? 0) - (a.seconds ?? 0) || a.at - b.at);

// A run, said: its heading, its stages, and where the time went.
function sayRun(r, entry, total, full) {
  const { level, line } = entry;
  const { read, stages, found } = r;
  const lines = [];
  const end = found.find((f) => f.kind === 'ended');
  const stageEnded = end.stage;
  const where_ = where(level, end.x, end.y);
  const how = end.by === 'left' ? `had no end recorded (the page was closed, or the session goes on); it was in ${q(stageEnded)}, ${where_}` : `ended by ${ENDED[end.by]}${end.by === 'win' ? '' : ` in ${q(stageEnded)}, ${where_}`}`;
  lines.push(`Run ${r.n} of ${total}, ${clock(read.seconds)}, ${how}.`);
  if (read.changed) lines.push(`  The level has changed since this run was recorded, so the places in it may be wrong.`);
  // Every note, whether or not this run is said in full and whether or not its stage is long; every error the page counted, said as a note is;
  // and every hint (`hint` offered, `hinted` asked for), unnumbered. Notes then errors as always; with a hint among them, all in step order.
  const said = [
    ...read.notes.map((n) => ({ step: n.step, line: `  NOTE ${n.n} at ${clock(n.step * read.dt)}, in ${q(n.stage)}, ${where(level, n.x, n.y)}` })),
    ...read.errors.map((e) => ({ step: e.step, line: `  ERROR ${e.n} at ${clock(e.step * read.dt)}, in ${q(e.stage)}, ${where(level, e.x, e.y)}` })),
  ];
  if (read.hints.length) {
    for (const h of read.hints) said.push({ step: h.step, line: `  HINT ${h.what === 'hint' ? 'offered' : 'asked'} at ${clock(h.step * read.dt)}, in ${q(h.stage)}, ${where(level, h.x, h.y)}` });
    said.sort((x, y) => x.step - y.step);
  }
  for (const s of said) lines.push(s.line);
  if (read.frames) lines.push(sayFrames(read.frames));
  if (!full) return lines;

  const mains = stages.filter((e) => !e.aside);
  const rows = [];
  const bronze = (level.medals ?? []).find((m) => m.name === 'bronze')?.time ?? level.medals?.at(-1)?.time;
  const longs = new Map(found.filter((f) => f.kind === 'long').map((f) => [f.stage, f]));
  const together = [];
  const never = [];
  for (let i = 0; i < mains.length; i++) {
    const e = mains[i];
    if (e.from === null) {
      never.push(e);
      continue;
    }
    if (e.guessed) continue;
    const names = [e.name];
    for (let k = i + 1; k < mains.length && mains[k].guessed; k++) names.push(mains[k].name);
    if (names.length > 1) together.push(names);
    if (e.passed) {
      rows.push([e.name, '0:00', '', '   passed over: the next stage was come to first']);
      continue;
    }
    const bar = '#'.repeat(Math.max(1, Math.round(e.seconds / 15)));
    const long = longs.get(e.name);
    let note = '';
    if (long) note = `   LONG: ${bronze && long.seconds > bronze ? `more than the whole of bronze (${clock(bronze)})` : `${Math.round(long.share * 100)}% of bronze, where an even share is ${clock(bronze / line.filter((l) => !l.aside).length)}`}`;
    rows.push([names.join(' and '), clock(e.seconds), bar, note]);
  }
  const width = Math.max(8, ...rows.map((r) => r[0].length));
  for (const [name, time, bar, note] of rows) lines.push(`  ${name.padEnd(width)}   ${time}   ${bar}${note}`.trimEnd());
  for (const names of together) lines.push(`  ${list(names.map(q))} are not told apart: nothing in the recording shows when the later began, so they share one time.`);
  if (never.length) lines.push(`  ${list(never.map((e) => q(e.name)))}: never come to.`);
  const asides = stages.filter((e) => e.aside);
  if (asides.length) {
    const said = asides.map((e) => (e.from !== null ? `${q(e.name)} taken at ${clock(e.from * read.dt)}, in ${q(e.during)}` : `${q(e.name)} not taken${e.guessed ? ' (nothing in the recording could tell)' : ''}`));
    lines.push(`  Detours: ${said.join('; ')}.`);
  }

  const asked = [];
  if (end.by !== 'win') asked.push(stageEnded);
  for (const e of mains) if (longs.has(e.name) && !asked.includes(e.name)) asked.push(e.name);
  // Any other stage with something found in it is said too, in the line's order: a finding that is
  // made and not said would leave the report saying neither that nor that nothing stood out.
  const rest = mains.map((e) => e.name).filter((name) => !asked.includes(name) && struggle(found, name).length);
  for (const name of [...asked, ...rest]) {
    const said = struggle(found, name).map((f) => sentence(f, level)).filter(Boolean);
    lines.push('');
    if (!said.length) lines.push(`  Where the time went in ${q(name)}: nothing in it stood out.`);
    else {
      lines.push(`  ${asked.includes(name) ? 'Where the time went' : 'Also'} in ${q(name)}:`);
      for (const s of said) lines.push(`  - ${s}`);
    }
  }
  return lines;
}

// One level's part of the report.
function sayLevel(entry, recording) {
  const { id, level, runs } = entry;
  if (!entry.known) return [`Level "${id}" is not one this game has (${plural(entry.count, 'run')}): skipped.`];
  const lines = [];
  const medals = (level.medals ?? []).map((m) => `${m.name} ${clock(m.time)}`).join(', ');
  const all = across(runs);
  const outcome = all.cleared
    ? `Cleared in ${all.cleared} of ${plural(runs.length, 'run')}, the best ${clock(all.best)}.`
    : `Not cleared in ${plural(runs.length, 'run')}${all.furthest ? `; the furthest was ${q(all.furthest.name)}` : ''}.`;
  lines.push(`${level.name.toUpperCase()}   ${medals ? `${medals}.   ` : ''}${outcome}`);
  // Every run in full, or with more than three the last and the longest and a line for the rest.
  const longest = runs.reduce((a, b) => (b.read.seconds > a.read.seconds ? b : a), runs[0]);
  const fullOf = new Set(runs.length > 3 ? [runs.at(-1), longest] : runs);
  for (const r of runs) {
    lines.push('');
    for (const l of sayRun(r, entry, runs.length, fullOf.has(r))) lines.push(l);
  }
  if (runs.length > 1) {
    lines.push('');
    const e = all.ended;
    if (e && e.count > 1) {
      const counts = e.bys.reduce((m, b) => ({ ...m, [b]: (m[b] ?? 0) + 1 }), {});
      const bys = Object.entries(counts).map(([b, n]) => `${NUMBER[n] ?? n} by ${ENDED[b]}`);
      const stages = e.stages.map(q);
      lines.push(`Across the ${runs.length} runs: ${e.count === runs.length ? 'every run' : `${e.count} of them`} ended ${near(level, e.x, e.y, WATCH.near)}, in ${list(stages)} (${list(bys)}).`);
    } else lines.push(`Across the ${runs.length} runs: no two ended in the same place.`);
  }
  return lines;
}

// The report: a session line, each level's part, and a sentence if nothing of struggle was found.
export function say(recording, perLevel) {
  const lines = [];
  const known = perLevel.filter((l) => l.known);
  const all = known.flatMap((l) => l.runs);
  const played = all.reduce((n, r) => n + r.read.seconds, 0);
  const names = known.map((l) => `${plural(l.runs.length, 'run')} of ${l.level.name}`);
  const f = recording.facts;
  lines.push(
    `Session ${when(recording.began)}, ${lasted(played)} of play, on ${ON[f.input]}, ${LIQUID[f.liquid]}${f.adapter ? ` (${f.adapter})` : ''}.${names.length ? ` ${list(names)}.` : ''}`,
  );
  const speed = speedOf(all);
  if (speed !== null && speed < 0.9) lines.push(`The game ran at ${Math.round(speed * 100)}% of full speed.`);
  const noted = recording.runs.reduce((n, r) => n + r.marks.filter(([, , what]) => what === 'note').length, 0);
  if (noted) lines.push(`The session holds ${plural(noted, 'note')}.`);
  const errored = recording.runs.reduce((n, r) => n + r.marks.filter(([, , what]) => what === 'error').length, 0);
  if (errored) lines.push(`The page counted ${plural(errored, 'error')} in the session.`);
  const marked = (what) => recording.runs.reduce((n, r) => n + r.marks.filter(([, , w]) => w === what).length, 0);
  const offered = marked('hint');
  const asked = marked('hinted');
  if (offered || asked) lines.push(`${plural(offered, 'hint')} offered, ${asked} asked for.`);
  if (recording.full) lines.push(`The session was cut short: it reached the most the recording keeps, so what came after is not here.`);
  for (const entry of perLevel) {
    lines.push('');
    for (const l of sayLevel(entry, recording)) lines.push(l);
  }
  const struggled = all.some((r) => r.found.some((x) => x.kind !== 'ended'));
  if (known.length && !struggled) {
    lines.push('');
    lines.push('Nothing stood out: no stage was long, and nothing was tried again and again.');
  }
  return lines.join('\n') + '\n';
}
