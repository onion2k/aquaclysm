// Hands, and a slip (plans/novice.md): is every place a block is planned a hop from somewhere to stand, and back, flown no finer than a person flies; and from
// wherever a player may come to rest, can such a stand still be come to? Nothing here knows the level's play. A hop is flown by a pilot that changes its mind only
// every `HUMAN.chunk` steps, each change made a few steps early or late (`HUMAN.jitter`), and that must hold the body in the place's cell for `HUMAN.dwell` steps on
// end to count as having pressed there; it is a person's if it comes off in `HUMAN.pass` of `HUMAN.tries` goes and never burns more than `HUMAN.fuel` of the tank.
import { TILE, CELL, mulberry32 } from '../../src/level.js';
import { SOLID_PLAYER, SOLID_WATER, DRAIN } from '../../src/levels/grid.js';
import { T } from '../../src/tuning.js';
import * as KINDS from '../../src/parts/index.js';
import { explore, bench } from '../reach.mjs';
import { HUMAN } from './human.js';

const W = T.playerW;
const H = T.playerH;
const CPT = TILE / CELL;
// The middle of a block's square: the corner its four tiles share. A press sets the block whose corner is the nearest to the middle of the body.
export const midOf = ([tx, ty]) => ({ x: (tx + 1) * TILE, y: (ty + 1) * TILE });
const mid = (p) => ({ x: p.x + W / 2, y: p.y + H / 2 });
const inCell = (p, m) => Math.abs(p.x + W / 2 - m.x) <= TILE / 2 && Math.abs(p.y + H / 2 - m.y) <= TILE / 2;
const keyAt = (p) => `${Math.round(p.x / 12)},${Math.round(p.y / 8)}`;
const resting = (p) => (p.onGround || p.wet > 0.4) && !p.burning;

// What a person may hold at once in a flight: nothing, the jet, a way, or a way and the jet.
const HOLDS = [{}, { jet: true }, { left: true }, { right: true }, { left: true, jet: true }, { right: true, jet: true }];

// The places a level plans a block that a player could set one at as the stage stands: every tile of the square free of anything solid and of a drain. A place
// a part stands in (a gate's cells, listed so that the rules' flood takes them as shut) is no action of the player's, and is left out.
export function actionPoints(level, g) {
  const block = level.parts.find((p) => p.kind === 'block');
  if (!block) return { points: [], left: 0 };
  const gw = level.size.gw;
  const free = ([tx, ty]) => {
    for (let cy = ty * CPT; cy < (ty + 2) * CPT; cy++) for (let cx = tx * CPT; cx < (tx + 2) * CPT; cx++) if (g.mask[cy * gw + cx] & (SOLID_PLAYER | SOLID_WATER | DRAIN)) return false;
    return true;
  };
  const all = block.plan.flat();
  const points = all.filter(free);
  return { points, left: all.length - points.length };
}

// One leg of a hop, from the game as it stands in `b`: towards `to` (the middle of the body is steered at it), the controls chosen every `HUMAN.chunk` steps by
// looking two holds ahead, and each hold running a few steps over or under. `done(g)` ends it. It gives back what happened: how long, the least fuel there was,
// the longest the body stayed in the cell on end and at which step that was reached, and whether it ended by `done`.
function leg(b, to, rnd, { done, cell = null, most = HUMAN.steps }) {
  const g = b.g;
  const cost = () => {
    const m = mid(g.player);
    return Math.hypot(m.x - to.x, m.y - to.y) + 0.06 * Math.hypot(g.player.vx, g.player.vy);
  };
  const run = (hold, n) => {
    let best = Infinity;
    for (let i = 0; i < n; i++) {
      b.tick(hold);
      best = Math.min(best, cost());
    }
    return best;
  };
  let steps = 0;
  let low = g.player.fuel;
  let stay = 0;
  let longest = 0;
  let pressed = null;
  while (steps < most) {
    const here = b.take();
    // The first hold by what it comes to alone, and the best two of them by what a second hold after them comes to.
    const first = HOLDS.map((hold) => {
      b.put(here);
      return { hold, cost: run(hold, HUMAN.chunk), at: b.take() };
    }).sort((x, y) => x.cost - y.cost);
    let choice = first[0];
    let least = Infinity;
    for (const f of first.slice(0, 2))
      for (const second of HOLDS) {
        b.put(f.at);
        const c = Math.min(f.cost, run(second, HUMAN.chunk));
        if (c < least) (least = c), (choice = f);
      }
    b.put(here);
    const n = Math.max(4, HUMAN.chunk + Math.round((rnd() * 2 - 1) * HUMAN.jitter));
    for (let i = 0; i < n && steps < most; i++) {
      b.tick(choice.hold);
      steps++;
      low = Math.min(low, g.player.fuel);
      if (cell) {
        stay = inCell(g.player, cell) ? stay + 1 : 0;
        longest = Math.max(longest, stay);
        if (stay >= HUMAN.dwell && pressed === null) pressed = steps;
      }
      if (done(g, { steps, pressed })) return { ok: true, steps, low, longest, pressed };
    }
  }
  return { ok: false, steps, low, longest, pressed };
}

// One hop from a kept resting place to a block's place and back to rest, with its timing off as `seed` says: `{ set, back, to, low, steps }`. `set` is whether the
// body was held in the cell long enough to press; `back` whether it then came to rest anywhere, and `to` where; `low` the least fuel there was on the way.
export function hop(b, place, point, seed) {
  const rnd = mulberry32(seed);
  b.put(place.s);
  const m = midOf(point);
  const out = leg(b, m, rnd, { cell: m, done: (g, s) => s.pressed !== null });
  if (!out.ok) return { set: false, back: false, to: null, low: out.low, steps: out.steps, longest: out.longest };
  const home = { x: place.p.x + W / 2, y: place.p.y + H / 2 };
  // Back: a moment to be clear of the place, and then until the body is at rest.
  const back = leg(b, home, rnd, { done: (g, s) => s.steps > HUMAN.chunk && resting(g.player), most: HUMAN.steps });
  return { set: true, back: back.ok, to: back.ok ? { x: b.g.player.x, y: b.g.player.y, key: keyAt(b.g.player) } : null, low: Math.min(out.low, back.low), steps: out.steps + back.steps, longest: out.longest };
}

// For one stage: every action point, with the resting places a person can set it from and come to rest again (its stands), and the places from which it can be
// set only in passing. And the slip: every resting place of the stage from which no stand of some point can be come to any more.
export function hands(level, stage, { kinds = KINDS, near = 12 } = {}) {
  const found = explore(level, stage, kinds, 7, { least: HUMAN.chunk });
  const b = bench(level, stage, kinds);
  const { points, left } = actionPoints(level, b.g);
  const places = [...found.places.entries()].map(([key, v]) => ({ key, p: v.p, s: v.s }));
  const out = [];
  for (const point of points) {
    const m = midOf(point);
    // The resting places near enough to hop from: within a tank's rise under the place, a fall's length over it, and a short flight to either side.
    const cands = places
      .map((pl) => ({ pl, dx: pl.p.x + W / 2 - m.x, dy: pl.p.y + H / 2 - m.y }))
      .filter((c) => Math.abs(c.dx) <= 160 && c.dy >= -120 && c.dy <= 150)
      .sort((x, y) => Math.hypot(x.dx, x.dy) - Math.hypot(y.dx, y.dy))
      .slice(0, near)
      .map((c) => c.pl);
    const tried = [];
    for (const pl of cands) {
      const clean = hop(b, pl, point, 1);
      const goes = [clean];
      // Only a hop that comes off cleanly is tried again with its timing off.
      if (clean.set && clean.back) for (let i = 2; i <= HUMAN.tries; i++) goes.push(hop(b, pl, point, i));
      const good = goes.filter((r) => r.set && r.back && r.low >= 1 - HUMAN.fuel);
      tried.push({ from: { x: Math.round(pl.p.x), y: Math.round(pl.p.y), key: pl.key }, set: goes.filter((r) => r.set).length, good: good.length, of: goes.length, ends: good.map((r) => r.to.key), low: Math.min(...goes.map((r) => r.low)), steps: clean.steps });
    }
    // A stand is a place the hop comes off from often enough, and comes to rest at a place that is itself one (worked out by going round until nothing changes).
    let stands = tried.filter((t) => t.of >= HUMAN.tries && t.good >= HUMAN.pass);
    for (let more = true; more; ) {
      const keys = new Set(stands.map((t) => t.from.key));
      const kept = stands.filter((t) => t.ends.filter((k) => keys.has(k) || near2(k, keys)).length >= HUMAN.pass);
      more = kept.length !== stands.length;
      stands = kept;
    }
    out.push({ point, tried, stands, passing: tried.filter((t) => t.set > 0 && !stands.includes(t)) });
  }
  // The slip: what each resting place can still come to, through the ways the person-fine search found.
  const can = new Map();
  const reachFrom = (k) => {
    if (can.has(k)) return can.get(k);
    const seen = new Set([k]);
    const queue = [k];
    while (queue.length) for (const n of found.ways.get(queue.pop()) ?? []) if (!seen.has(n)) seen.add(n), queue.push(n);
    can.set(k, seen);
    return seen;
  };
  const lost = [];
  for (const pl of places) {
    const seen = reachFrom(pl.key);
    const gone = out.filter((o) => o.stands.length && !o.stands.some((t) => seen.has(t.from.key))).map((o) => o.point);
    if (gone.length) lost.push({ x: Math.round(pl.p.x), y: Math.round(pl.p.y), gone });
  }
  return { points: out, left, lost, places: places.length, found, rests: places.map((pl) => pl.p), comes: reachFrom };
}

// Whether a key is a neighbour of one in a set: the search keeps places 12 pixels apart as one, and a hop may come to rest a key to either side of where it left.
function near2(k, keys) {
  const [x, y] = k.split(',').map(Number);
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (keys.has(`${x + dx},${y + dy}`)) return true;
  return false;
}
