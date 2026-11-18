// What a player was stuck on, found in a run read back (tools/watch/read.js): each finding a plain
// object, `{ kind, stage, x, y, at, ... }`, `at` the seconds into the run it began and `x`, `y` level
// pixels of the player's recorded place (the top left of their box) unless said. Said in words by
// tools/watch/say.js. Every threshold is one number below, with the reason. It is not a check,
// which is why it is not an .mjs.
import { createGame } from '../../src/game.js';
import * as KINDS from '../../src/parts/index.js';
import { T } from '../../src/tuning.js';
import { askable } from '../wander/along.js';

export const WATCH = {
  // How near, in level pixels, the player must be to where a stage begins (its `from`) for it to be
  // taken as come to: four tiles, a little more than the player's own width, since the proof sets
  // the player down at `from` and a run only passes nearby.
  fromNear: 32,
  // How near is "came near a part": five tiles, as far as a player flies in a second at a walk.
  near: 40,
  // A stay: samples all within this of the first of them (three tiles, a hop and a drift)...
  stay: 24,
  // ... for this many seconds or more: long enough that the player was not just pausing to look.
  stayFor: 8,
  // Circled: within this of where it began (ten tiles) ...
  roam: 80,
  // ... for this many seconds ...
  roamFor: 12,
  // ... while travelling this far (forty tiles): going round, not standing.
  roamFar: 320,
  // The same thing this many times is "again and again": four is a habit and three is a retry.
  again: 4,
  // The controls a player walks with, which are never said as a press made again and again.
  walks: ['left', 'right'],
  // The jet is pressed all the time as a way of flying, so it takes more.
  againJet: 8,
  // Presses of one control are the same press within this of the first (two tiles).
  pressNear: 16,
  // A fuel running out is the same one within this of the first (four tiles).
  dryNear: 32,
  // Seconds: the tank said dry again this soon after the last time is the same dry tank.
  dryGap: 1,
  // A fall is a drop of this many pixels or more (four tiles): a step down is not one.
  fallDrop: 32,
  // Two falls are the same when they begin within this of each other, and end within it (three tiles).
  fallNear: 24,
  // Seconds between first passing a part and working it before the gap is worth saying.
  passGap: 20,
  // A stage is long at this many times an even share of bronze.
  long: 2,
  // A gap between two samples wider than this (six tiles, over what the fastest fall covers in a tenth
  // of a second) is a tool's doing (a teleport, a game put back), and is counted in nothing.
  jump: 48,
};

const W = T.playerW;
const H = T.playerH;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const round = (v) => Math.round(v);

// The game's parts as made, once for each level, and the box of each that the player touches.
const parts = new WeakMap();
function partsOf(level) {
  if (!parts.has(level)) parts.set(level, createGame(level).parts);
  return parts.get(level);
}
// Every part the player may be asked to work or go to (`askable`), with its box in level pixels.
const boxes = new WeakMap();
export function boxesOf(level) {
  if (boxes.has(level)) return boxes.get(level);
  const list = [];
  for (const p of partsOf(level)) {
    const k = KINDS[p.kind];
    if (!k?.box || !askable(level, p.id)) continue;
    const b = k.box(p);
    if (b && [b.x, b.y, b.w, b.h].every(Number.isFinite)) list.push({ id: p.id, kind: p.kind, box: { x: b.x, y: b.y, w: b.w, h: b.h } });
  }
  boxes.set(level, list);
  return list;
}
// How far a point is from a box, 0 inside it.
const away = (px, py, b) => Math.hypot(Math.max(b.x - px, 0, px - (b.x + b.w)), Math.max(b.y - py, 0, py - (b.y + b.h)));
const overlaps = (s, b) => s.x < b.x + b.w && s.x + W > b.x && s.y < b.y + b.h && s.y + H > b.y;
// A `rest` box as the proof reads it: the middle of the feet inside, exclusive on every side but the bottom.
const resting = ([x0, y0, x1, y1], s) => s.ground && s.x + W / 2 > x0 && s.x + W / 2 < x1 && s.y + H > y0 && s.y + H <= y1;

// The named places of a level: each stage's `rest` boxes that say what they are.
function placesOf(level) {
  const seen = new Map();
  for (const s of level.stages ?? []) for (const t of [...s.reach, ...s.not]) if (typeof t !== 'string' && t.rest && t.say && !seen.has(t.say)) seen.set(t.say, t.rest);
  return [...seen].map(([say, rest]) => ({ say, rest }));
}

// The name of where a player's place is (the top left of their box): a named `rest` place if their
// feet are in one, else `by <id>` for the nearest part they could work within `near` (a part you
// work before a gem), else null. The words always add the pixels.
export function placeOf(level, x, y) {
  const s = { x, y, ground: true };
  for (const p of placesOf(level)) if (resting(p.rest, s)) return p.say;
  const cx = x + W / 2;
  const cy = y + H / 2;
  let best = null;
  for (const b of boxesOf(level)) {
    const d = away(cx, cy, b.box);
    if (d <= WATCH.near && (!best || d < best.d)) best = { id: b.id, d };
  }
  if (best) return `by ${best.id}`;
  for (const p of partsOf(level)) {
    if (!KINDS[p.kind]?.tally || !Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
    const d = Math.hypot(cx - p.x, cy - p.y);
    if (d <= WATCH.near && (!best || d < best.d)) best = { id: p.id, d };
  }
  return best ? `by ${best.id}` : null;
}

// Groups of things in one stage that are the same: each joins the first group whose first member it
// is `same` as, or begins one. Gives the groups, each a list in order.
function grouped(items, same) {
  const groups = [];
  for (const item of items) {
    const g = groups.find((list) => same(list[0], item));
    if (g) g.push(item);
    else groups.push([item]);
  }
  return groups;
}

export function findings(read, stages, level, line) {
  const dt = read.dt;
  const S = read.samples;
  const every = S.length > 1 ? S[1].step - S[0].step : 6;
  const stageOf = (step) => stages.stageAt(step);
  const out = [];
  const jumpAfter = (i) => i + 1 < S.length && dist(S[i], S[i + 1]) > WATCH.jump;
  const cleared = read.end?.by === 'win';

  // Where each stage began and ended in this run, the main line's, those with a time of their own.
  const ranges = stages.filter((e) => !e.aside && e.from !== null && !e.guessed && !e.passed).map((e) => ({ name: e.name, from: e.from, to: e.to ?? read.steps }));
  const rangeOf = (name) => ranges.find((r) => r.name === name);
  const defOf = (name) => line.find((l) => l.name === name)?.def;

  // --- stood: a stretch within `stay` of where it began, `stayFor` seconds or more ---
  const stays = [];
  for (let i = 0; i < S.length; ) {
    let j = i;
    const stage = stageOf(S[i].step);
    while (j + 1 < S.length && !jumpAfter(j) && stageOf(S[j + 1].step) === stage && dist(S[j + 1], S[i]) <= WATCH.stay) j++;
    const seconds = (j - i + 1) * every * dt;
    if (seconds >= WATCH.stayFor) stays.push({ stage, x: S[i].x, y: S[i].y, seconds, at: S[i].t });
    i = j + 1;
  }
  for (const g of grouped(stays, (a, b) => a.stage === b.stage && dist(a, b) <= WATCH.stay)) {
    out.push({ kind: 'stood', stage: g[0].stage, x: g[0].x, y: g[0].y, at: g[0].at, seconds: g.reduce((n, s) => n + s.seconds, 0), visits: g.length });
  }

  // --- circled: within `roam` of where it began for `roamFor` seconds, travelling `roamFar`, not a stay ---
  for (let i = 0; i < S.length; ) {
    let j = i;
    let far = 0;
    let travelled = 0;
    while (j + 1 < S.length && !jumpAfter(j) && dist(S[j + 1], S[i]) <= WATCH.roam) {
      travelled += dist(S[j], S[j + 1]);
      far = Math.max(far, dist(S[j + 1], S[i]));
      j++;
    }
    const seconds = (j - i + 1) * every * dt;
    if (seconds >= WATCH.roamFor && travelled >= WATCH.roamFar && far > WATCH.stay) {
      const run = S.slice(i, j + 1);
      out.push({
        kind: 'circled',
        stage: stageOf(S[i].step),
        x: round(run.reduce((n, s) => n + s.x, 0) / run.length),
        y: round(run.reduce((n, s) => n + s.y, 0) / run.length),
        at: S[i].t,
        seconds,
        travelled: round(travelled),
      });
    }
    i = j + 1;
  }

  // --- pressed: one control, within `pressNear` of the first press, `again` or more times in a stage ---
  // Left and right are how a player walks: pressed again and again in one place they are a player
  // pacing, which is said as standing or circling, and never as a press.
  const pressed = read.presses.filter((p) => !WATCH.walks.includes(p.control)).map((p) => ({ ...p, stage: stageOf(p.step) }));
  for (const stage of new Set(pressed.map((p) => p.stage))) {
    for (const control of new Set(pressed.map((p) => p.control))) {
      const here = pressed.filter((p) => p.stage === stage && p.control === control);
      for (const g of grouped(here, (a, b) => dist(a, b) <= WATCH.pressNear)) {
        if (g.length >= (control === 'jet' ? WATCH.againJet : WATCH.again)) out.push({ kind: 'pressed', stage, control, x: g[0].x, y: g[0].y, at: g[0].t, count: g.length });
      }
    }
  }

  // --- dry: the tank ran dry, within `dryNear` of the first, `again` or more times in a stage ---
  // The game says the tank is dry again for as long as the button is held on it (a real session
  // said it three times for each burn), so those within `dryGap` of the one before are the same tank.
  const dry = read.events
    .filter((e) => e.type === 'fuelOut')
    .filter((e, i, all) => i === 0 || e.t - all[i - 1].t > WATCH.dryGap)
    .map((e) => ({ ...e, stage: stageOf(e.step) }));
  for (const stage of new Set(dry.map((e) => e.stage))) {
    for (const g of grouped(dry.filter((e) => e.stage === stage), (a, b) => dist(a, b) <= WATCH.dryNear)) {
      if (g.length >= WATCH.again) out.push({ kind: 'dry', stage, x: g[0].x, y: g[0].y, at: g[0].t, count: g.length });
    }
  }

  // --- fell: off the ground, the jet not lit, and down by `fallDrop` or more before the ground, the water or the jet ---
  const falls = [];
  for (let i = 0, from = -1; i < S.length; i++) {
    const s = S[i];
    const off = !s.ground && !s.jet && !s.swim;
    if (from >= 0 && (i === 0 || jumpAfter(i - 1))) from = -1;
    if (off) {
      if (from < 0) from = i;
      continue;
    }
    if (from >= 0) {
      // Where the fall ended: on the ground or in the water, or, where the jet was lit again in the
      // air, the last place it was falling. A button still held lights the jet on the dregs of the
      // tank a pixel over the ground, and that is the same fall as one that lands.
      const end = s.ground || s.swim ? s : S[i - 1];
      let top = from;
      for (let k = from; k < i; k++) if (S[k].y < S[top].y) top = k;
      if (end.y - S[top].y >= WATCH.fallDrop) falls.push({ stage: stageOf(S[top].step), x: S[top].x, y: S[top].y, toX: end.x, toY: end.y, at: S[top].t });
    }
    from = -1;
  }
  for (const stage of new Set(falls.map((f) => f.stage))) {
    for (const g of grouped(falls.filter((f) => f.stage === stage), (a, b) => dist(a, b) <= WATCH.fallNear && Math.hypot(a.toX - b.toX, a.toY - b.toY) <= WATCH.fallNear)) {
      if (g.length >= WATCH.again) out.push({ kind: 'fell', stage, x: g[0].x, y: g[0].y, toX: g[0].toX, toY: g[0].toY, at: g[0].at, count: g.length });
    }
  }

  // --- visited: the player's box came to a part's box again and again, and the part did not work ---
  const second = Math.round(1 / dt);
  const changed = (id, step) => read.outs.some((o) => o.id === id && Math.abs(o.step - step) <= second);
  for (const b of boxesOf(level)) {
    const visits = [];
    for (let i = 1; i < S.length; i++) {
      if (jumpAfter(i - 1) || !overlaps(S[i], b.box) || overlaps(S[i - 1], b.box)) continue;
      if (!changed(b.id, S[i].step)) visits.push({ stage: stageOf(S[i].step), at: S[i].t, x: S[i].x, y: S[i].y });
    }
    for (const stage of new Set(visits.map((v) => v.stage))) {
      const here = visits.filter((v) => v.stage === stage);
      if (here.length >= WATCH.again) out.push({ kind: 'visited', stage, id: b.id, x: here[0].x, y: here[0].y, at: here[0].at, count: here.length });
    }
  }

  // --- thrown: the same event from the same part again and again (a lever thrown back and forth) ---
  const ask = new Set(boxesOf(level).map((b) => b.id));
  const said = read.events.filter((e) => typeof e.id === 'string' && ask.has(e.id)).map((e) => ({ ...e, stage: stageOf(e.step) }));
  for (const g of grouped(said, (a, b) => a.id === b.id && a.type === b.type && a.stage === b.stage)) {
    if (g.length >= WATCH.again) out.push({ kind: 'thrown', stage: g[0].stage, id: g[0].id, type: g[0].type, x: g[0].x, y: g[0].y, at: g[0].t, count: g.length });
  }

  // --- passed: within `near` of a part the stage reaches again and again, or long, before working it ---
  const worked = stages.workedAt;
  for (const e of ranges) {
    const def = defOf(e.name);
    for (const id of new Set((def?.reach ?? []).filter((t) => typeof t === 'string'))) {
      const b = boxesOf(level).find((x) => x.id === id);
      if (!b || !worked.has(id)) continue;
      const when = worked.get(id);
      if (when !== null && when <= e.from) continue;
      const stretches = [];
      let open = null;
      const close = () => {
        if (open) stretches.push(open);
        open = null;
      };
      for (let i = 0; i < S.length; i++) {
        const s = S[i];
        if (i > 0 && jumpAfter(i - 1)) close();
        const inside = s.step >= e.from && s.step < e.to && away(s.x + W / 2, s.y + H / 2, b.box) <= WATCH.near;
        if (!inside) close();
        else if (open) open.end = s;
        else open = { start: s, end: s };
      }
      close();
      const counted = stretches.filter((r) => when === null || when > r.end.step + second);
      if (!counted.length) continue;
      const gap = when === null ? null : when * dt - counted[0].end.t;
      if (counted.length >= 2 || when === null || gap >= WATCH.passGap) {
        out.push({ kind: 'passed', stage: e.name, id, x: counted[0].start.x, y: counted[0].start.y, at: counted[0].start.t, passes: counted.length, first: counted[0].start.t, worked: when === null ? null : when * dt });
      }
    }
  }

  // --- long: a stage that took more than `long` times an even share of bronze ---
  const bronze = (level.medals ?? []).find((m) => m.name === 'bronze')?.time ?? level.medals?.at(-1)?.time ?? null;
  const mains = line.filter((l) => !l.aside).length;
  const longs = new Set();
  if (bronze && mains) {
    for (const e of stages) {
      if (e.aside || e.from === null || e.guessed || e.passed || e.seconds <= WATCH.long * (bronze / mains)) continue;
      longs.add(e.name);
      out.push({ kind: 'long', stage: e.name, x: null, y: null, at: e.from * dt, seconds: e.seconds, share: e.seconds / bronze });
    }
  }

  // --- unseen: what the stage the run ended in (or a long one) reaches, never worked or come near ---
  const lastSample = S.at(-1);
  const endStage = stageOf(read.steps);
  const asked = new Set(longs);
  if (!cleared) asked.add(endStage);
  for (const name of asked) {
    const e = rangeOf(name);
    const def = defOf(name);
    if (!e || !def) continue;
    const here = S.filter((s) => s.step >= e.from && s.step <= e.to);
    const seen = (test) => here.some(test);
    for (const t of def.reach) {
      if (typeof t === 'string') {
        const b = boxesOf(level).find((x) => x.id === t);
        if (!b) continue;
        const when = worked.get(t);
        if (when !== null && when !== undefined && when <= e.to) continue;
        if (seen((s) => away(s.x + W / 2, s.y + H / 2, b.box) <= WATCH.near)) continue;
        out.push({ kind: 'unseen', stage: name, what: t, x: round(b.box.x + b.box.w / 2), y: round(b.box.y + b.box.h / 2), at: e.from * dt });
      } else if (t.rest) {
        const [x0, y0, x1, y1] = t.rest;
        const box = { x: x0, y: Number.isFinite(y0) ? y0 : y1 - 1e5, w: x1 - x0, h: (Number.isFinite(y1) ? y1 : y0 + 1e5) - (Number.isFinite(y0) ? y0 : y1 - 1e5) };
        if (seen((s) => resting(t.rest, s) || away(s.x + W / 2, s.y + H / 2, box) <= WATCH.near)) continue;
        out.push({ kind: 'unseen', stage: name, what: t.say ?? 'a place', x: round(x0 + (x1 - x0) / 2), y: round(Number.isFinite(y0) && Number.isFinite(y1) ? (y0 + y1) / 2 : Number.isFinite(y1) ? y1 : y0), at: e.from * dt });
      } else if (t.past !== undefined) {
        if (seen((s) => s.x + W / 2 >= t.past - WATCH.near)) continue;
        out.push({ kind: 'unseen', stage: name, what: t.say ?? 'a place', x: round(t.past), y: null, at: e.from * dt });
      }
    }
  }

  // --- ended: how every run ended, and where ---
  out.push({ kind: 'ended', stage: endStage, by: read.end?.by ?? 'left', x: lastSample?.x ?? 0, y: lastSample?.y ?? 0, at: read.seconds });

  return out.sort((a, b) => a.at - b.at);
}

// Where a level's runs ended, as `{ read, stages, found }` each: the place most of them ended in (ends
// within `near` of each other), how far they got, whether it was cleared, and the best time.
export function across(runs) {
  const ends = runs.map((r) => r.found.find((f) => f.kind === 'ended')).filter(Boolean);
  let best = null;
  for (const a of ends) {
    const near = ends.filter((b) => dist(a, b) <= WATCH.near);
    if (!best || near.length > best.length) best = near;
  }
  const places = best ? { count: best.length, x: best[0].x, y: best[0].y, stage: best[0].stage, bys: best.map((f) => f.by), stages: [...new Set(best.map((f) => f.stage))] } : null;
  let furthest = null;
  for (const r of runs) {
    r.stages.forEach((e, i) => {
      if (!e.aside && e.from !== null && !e.guessed && (!furthest || i > furthest.index)) furthest = { index: i, name: e.name };
    });
  }
  const wins = runs.filter((r) => r.read.end?.by === 'win');
  return { runs: runs.length, ended: places, furthest, cleared: wins.length, best: wins.length ? Math.min(...wins.map((r) => r.read.seconds)) : null };
}
