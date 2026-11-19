// A pipe: water that comes into its mouth is gone from there and comes out of its spout, somewhere
// else, by the means water lost down a drain comes back to its tank, so none is lost or made. It is
// how water goes uphill, and how one room's waste becomes the next room's supply.
//
//   { kind: 'pipe', id, mouth: { x, y, w, h }, spout: { x, y, to }, path?, pump?, rate? }
//
// All in tiles. The mouth is a box of open cells, a grated intake the player stands on and water
// falls through: every cell of it is a drain that names this pipe in the mask's four high bits
// (LAID_BY in src/levels/grid.js), so what it swallows is laid again by this pipe and not by the
// source it came from. The spout is one open tile, and water leaves it towards `to` ('down', 'left'
// or 'right') at about the speed it leaves a tank's mouth. `path` is the corners the pipe is drawn
// through from the mouth to the spout, for the picture alone. The water is still its own source's:
// once out of the spout, lost again it goes back to the tank it first came from, not to the pipe.
//
// It is a source that lays nothing: its inlet is its spout. `pump` is the id of a part whose `out`
// turns it (a wheel, a lever). It passes only while that is over nought, faster the higher it is,
// up to `rate` particles a second (PIPE.rate if the entry says none); while it is still, every drop
// that has come in is kept in it, waiting, and comes out when it turns. A pipe with no pump always
// passes, as fast as water comes in, or at `rate` if the entry says one. Its `out` is how fast it is
// passing, from 0 to 1 of its rate, read from a sensor over its spout.
import { TILE, CPT, levelSize, SOLID_WATER, SOLID_PLAYER, DRAIN, LAID_SHIFT, LAID_MOST } from '../levels/grid.js';
import { most } from './liquids.js';

// Its numbers, lent to the tuning panel under `rules.pipe`.
export const PIPE = {
  // Pixels a second water leaves the spout: a tank's mouth a tile wide pours about 674 particles a
  // second (POUR in src/levels/index.js) through eight pixels of water 1.15 times as dense as rest,
  // which is about this.
  speed: 150,
  // The most a pumped pipe passes, in particles a second, if its entry says no `rate`; and what a
  // pipe's `out` of 1 is.
  rate: 300,
  // How fast its `out` follows what its sensor reads, a second.
  smooth: 4,
  // Under this `out` it has stopped, and over twice it it is passing again.
  stops: 0.06,
  // Seconds between gurgles while it passes, at full flow; slower as it slows.
  gurgle: 0.5,
  // Radians a second its pump's wheel turns at full.
  spin: 9,
};

// Where each way `to` sends the water, and the words for them.
export const TO = { down: [0, 1], left: [-1, 0], right: [1, 0] };
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const whole = (v) => Number.isInteger(v);
const box = (b) => b && [b.x, b.y, b.w, b.h].every(whole) && b.w > 0 && b.h > 0;

// The most it passes, particles a second, and what its `out` of 1 is.
export const capOf = (def) => (def.rate > 0 ? def.rate : PIPE.rate);

// How far through its passing a share of the pump's turn is said to the liquid: in twentieths, so
// that a pump winding up says its rate twenty times and not every step.
const quantum = (drive) => (drive <= 0 ? 0 : Math.ceil(drive * 20) / 20);

// Its inlet, from its entry or its part: the spout's tile a pixel in from each side, thrown towards
// `to`; held while `k`, the pump's share of its turn, is nought; at its rate times `k` if it is
// pumped or says a rate, and as fast as water comes otherwise.
export function spoutInlet(def, k) {
  const [dx, dy] = TO[def.spout.to];
  const limited = (def.pump !== undefined && def.pump !== null) || def.rate > 0;
  return { x: def.spout.x * TILE + 1, y: def.spout.y * TILE + 1, w: TILE - 2, h: TILE - 2, vx: dx * PIPE.speed, vy: dy * PIPE.speed, back: true, hold: !(k > 0), ...(limited ? { rate: capOf(def) * Math.max(k, 0) } : {}) };
}

const pumped = (def) => def.pump !== undefined && def.pump !== null;

// The box its sensor counts, in cells: the spout's tile and the tile past it the way it throws.
export function spoutBox(def) {
  const { x, y, to } = def.spout;
  const [dx, dy] = TO[to];
  const x0 = Math.min(x, x + dx) * CPT;
  const y0 = Math.min(y, y + dy) * CPT;
  return [x0, y0, x0 + (dx ? 2 : 1) * CPT, y0 + (dy ? 2 : 1) * CPT];
}
// How far along `to` a particle runs through that box, in pixels: it adds that much to the sum of
// its speed along `to` over time, so that sum over this is how many have crossed. The box is two
// tiles, and water is laid all across the spout's tile, half way into it on average, so each runs a
// tile and a half of it. Two tiles read a pipe passing 150 a second as 110 on the real liquid.
export const RUN = 1.5 * TILE;

// Whether a box of tiles is all open to water in a mask, and in the level, which is `size` big.
function openIn(base, size, x, y, w, h) {
  if (x < 0 || y < 0 || x + w > size.w || y + h > size.h) return false;
  for (let cy = y * CPT; cy < (y + h) * CPT; cy++) for (let cx = x * CPT; cx < (x + w) * CPT; cx++) if (base[cy * size.gw + cx] & SOLID_WATER) return false;
  return true;
}
// The cells of its spout's tile, where what it carries is let go.
function spoutCellsOf(s) {
  const cells = [];
  for (let cy = s.y * CPT; cy < (s.y + 1) * CPT; cy++) for (let cx = s.x * CPT; cx < (s.x + 1) * CPT; cx++) cells.push([cx, cy]);
  return cells;
}
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export default {
  // A made-up one, for the tools that build a level of every kind: a tank, opened by a valve, pours
  // into its mouth on the floor, it runs round the room to a spout high on the left, and that pours
  // onto a drain, so the water goes round; a lever, on, turns its pump. Moved, it passes as fast as
  // its pump turns it; lively, it passes at full; quiet, it is still.
  sample: {
    size: [14, 12],
    make: (r) => {
      r.drain(r.x + 1, r.x + 3, r.y + r.h - 1);
      return [
        {
          kind: 'pipe',
          id: r.id('pipe'),
          mouth: { x: r.x + 9, y: r.y + r.h - 1, w: 2, h: 1 },
          spout: { x: r.x + 2, y: r.y + 1, to: 'down' },
          path: [
            { x: r.x + 13, y: r.y + r.h - 1 },
            { x: r.x + 13, y: r.y },
            { x: r.x + 2, y: r.y },
          ],
          pump: r.id('lever'),
        },
        { kind: 'lever', id: r.id('lever'), x: r.x + 4, y: r.y + r.h - 2, on: true },
        { kind: 'valve', id: r.id('valve'), x: (r.x + 6) * r.tile, y: r.floor - 16, w: 16, h: 16 },
        { kind: 'tank', id: r.id('tank'), from: r.id('valve'), ...r.tank(r.x + 6, r.y + 2, r.x + 12, r.y + 7, r.x + 9, r.x + 10) },
      ];
    },
    move: (p, k) => Object.assign(p, { drive: k, turn: 2.2 * k, flow: capOf(p) * k, out: k, running: k > 0 }),
    lively: (p) => Object.assign(p, { drive: 1, flow: capOf(p), out: 1, running: true }),
    quiet: (p) => Object.assign(p, { drive: 0, flow: 0, out: 0, running: false }),
  },
  source: true,
  knobs: { pipe: PIPE },
  events: {
    pipeGurgle: '{x, y, out} water gurgled down a pipe that is passing, at its mouth, `out` how fast it passes',
    pipeDrip: '{x, y} a pipe stopped passing, and its spout drips',
  },
  // A pipe the liquid cannot make, or that makes no sense, is refused here, by name, and not left
  // to misbehave on the page: a mouth or spout in rock or off the level, a way out that is not one,
  // a pump that is no part, a rate that is not a number, two mouths in one cell, and more pipes than
  // the mask's four bits can number. `place.source` is its place in the table of inlets.
  create(def, level, place = {}) {
    const name = `the pipe "${def.id}"`;
    if (!box(def.mouth)) throw new Error(`${name} has no mouth: its mouth is { x, y, w, h }, a box of whole tiles`);
    const m = def.mouth;
    if (!openIn(level.base, levelSize(level), m.x, m.y, m.w, m.h)) throw new Error(`${name} has its mouth in rock, or off the level, at tile ${m.x}, ${m.y}: its mouth is a box of open tiles that water can fall into`);
    const s = def.spout;
    if (!s || !whole(s.x) || !whole(s.y)) throw new Error(`${name} has no spout: its spout is { x, y, to }, a whole tile`);
    if (!Object.hasOwn(TO, s.to)) throw new Error(`${name} lets its water out towards ${JSON.stringify(s.to)}, which is not a way: a spout throws 'down', 'left' or 'right'`);
    if (!openIn(level.base, levelSize(level), s.x, s.y, 1, 1)) throw new Error(`${name} has its spout in rock, or off the level, at tile ${s.x}, ${s.y}: its spout is an open tile`);
    if (pumped(def) && (def.pump === def.id || !level.parts?.some((p) => p.id === def.pump)))
      throw new Error(`${name} is pumped by "${def.pump}", which is ${def.pump === def.id ? 'itself' : 'no part of the level'}: its pump is the id of a part whose out turns it`);
    if (def.rate !== undefined && !(typeof def.rate === 'number' && Number.isFinite(def.rate) && def.rate > 0)) throw new Error(`${name} passes ${JSON.stringify(def.rate)} particles a second, and a pipe's rate is a positive number`);
    if (def.path !== undefined && !(Array.isArray(def.path) && def.path.every((c) => Number.isFinite(c?.x) && Number.isFinite(c?.y)))) throw new Error(`${name} is drawn through a path that is not a list of corners { x, y }`);
    const other = level.parts?.find((p) => p !== def && p.kind === def.kind && box(p.mouth) && overlap(p.mouth, m));
    if (other) throw new Error(`${name} has its mouth over the mouth of "${other.id}": a cell can be laid again by one pipe only`);
    if (Number.isInteger(place.source) && place.source >= LAID_MOST)
      throw new Error(`${name} is source ${place.source + 1} of its level, and the mask can name only the first ${LAID_MOST}: put the pipes before the tanks in the level's list, or have fewer sources`);
    // The mouth's cells as the mask is to have them, with its number in them once it is known.
    const bits = DRAIN | SOLID_PLAYER | (Number.isInteger(place.source) ? (place.source + 1) << LAID_SHIFT : 0);
    const cells = new Uint8Array(m.w * CPT * m.h * CPT).fill(bits);
    const was = pumped(def) ? 0 : 1;
    return {
      mouth: { ...m },
      spout: { ...s },
      path: (def.path ?? []).map((c) => ({ x: c.x, y: c.y })),
      pump: pumped(def) ? def.pump : null,
      rate: def.rate ?? null,
      // The pump's share of its turn, from 0 to 1, and what was last said of it to the liquid.
      drive: 0,
      said: was,
      // Particles a second its sensor saw leave the spout, smoothed; whether it is passing; the
      // seconds to its next gurgle; and how far its pump's wheel has turned, for the picture.
      flow: 0,
      // Which liquid its sensor last saw leave the spout, a number from LIQUIDS, for the glass.
      liquid: 0,
      running: false,
      glug: 0,
      turn: 0,
      mask: { x: m.x * CPT, y: m.y * CPT, w: m.w * CPT, h: m.h * CPT, cells, stamp: 0 },
    };
  },
  field: (p) => p.mask,
  inlet: (def) => spoutInlet(def, pumped(def) ? 0 : 1),
  probes: (p) => [spoutBox(p)],
  // Turned by its pump, and said to the liquid when the turn has changed by a twentieth; then what
  // it is passing, read off its spout. It gurgles while it passes, and its spout drips as it stops.
  step(p, ctx) {
    p.drive = p.pump === null ? 1 : clamp(ctx.signal(p.pump), 0, 1);
    const k = quantum(p.drive);
    if (k !== p.said) ctx.inlet(spoutInlet(p, k));
    p.said = k;
    p.turn += p.drive * PIPE.spin * ctx.dt;
    const [dx, dy] = TO[p.spout.to];
    const r = ctx.readings[0];
    if (r[0] > 1) p.liquid = most(r);
    const flow = Math.max(0, dx * r[1] + dy * r[2]) / RUN;
    p.flow += (flow - p.flow) * Math.min(1, PIPE.smooth * ctx.dt);
    p.out = clamp(p.flow / capOf(p), 0, 1);
    if (p.out < PIPE.stops / 4) p.out = 0;
    const at = { x: (p.spout.x + 0.5 + dx * 0.5) * TILE, y: (p.spout.y + 0.5 + dy * 0.5) * TILE };
    if (p.running && p.out < PIPE.stops) {
      p.running = false;
      ctx.emit({ type: 'pipeDrip', x: at.x, y: at.y, id: p.id });
    } else if (!p.running && p.out >= PIPE.stops * 2) {
      p.running = true;
      p.glug = 0;
    }
    if (!p.running) return;
    p.glug -= ctx.dt * (0.4 + p.out);
    if (p.glug > 0) return;
    p.glug = PIPE.gurgle;
    ctx.emit({ type: 'pipeGurgle', x: (p.mouth.x + p.mouth.w / 2) * TILE, y: p.mouth.y * TILE, out: p.out, id: p.id });
  },
  // Worked without the liquid, as tools/reach.mjs needs: passing at its full rate, which its sensor
  // over the spout is then to read every step, so that its `out` is 1 and stays 1 for what reads it.
  // Nothing of its water is in it: the search does not move water, so what the spout fills is that
  // part's own to stand in for (a tank's, a basin's), and the pipe holds none to float a player in.
  work(p) {
    const cap = capOf(p);
    const [dx, dy] = TO[p.spout.to];
    Object.assign(p, { flow: cap, out: 1, running: true });
    return { readings: [[Math.round((cap * RUN) / PIPE.speed), dx * cap * RUN, dy * cap * RUN]] };
  },
  // What it carries: whatever comes into its mouth, let go from its spout's tile.
  carries(def) {
    const m = def.mouth;
    const s = def.spout;
    if (!box(m) || !s || !whole(s.x) || !whole(s.y)) return [];
    return [{ takes: [m.x * CPT, m.y * CPT, (m.x + m.w) * CPT, (m.y + m.h) * CPT], lets: spoutCellsOf(s) }];
  },
  // What its builders learnt, as rules: its spout must let its water go somewhere, its mouth must be
  // where water comes, and a pipe that takes every drop of a level's water must not be pumped by
  // what only that water, come through it, can turn, or it holds it all for good.
  lint(def, level, look) {
    const said = [];
    const name = `the pipe "${def.id}"`;
    const m = def.mouth;
    const s = def.spout;
    if (!box(m) || !s || !TO[s.to]) return said;
    const mouthCells = [m.x * CPT, m.y * CPT, (m.x + m.w) * CPT, (m.y + m.h) * CPT];
    const spoutCells = spoutCellsOf(s);
    // What comes into the mouth: the level's sources, followed through whatever carries their water
    // there (another pipe's spout, a tipper's throw), which `feeds` does.
    const fed = look.feeds(mouthCells);
    if (!fed.sources.length)
      said.push(`${name} at tile ${m.x}, ${m.y} is fed by nothing: no source's water, let go, comes into its mouth, of itself or through what carries it (another pipe, a tipper's throw); put its mouth under a tank's mouth, or at the foot of where water runs`);
    // Its spout: open the way it throws, and with room below for what comes in to stand under it.
    const [dx, dy] = TO[s.to];
    let ahead = 0;
    for (let k = 0; k < CPT; k++) {
      const cx = dx ? (dx > 0 ? (s.x + 1) * CPT : s.x * CPT - 1) : s.x * CPT + k;
      const cy = dy ? (s.y + 1) * CPT : s.y * CPT + k;
      if (look.open(cx, cy)) ahead++;
    }
    if (!ahead) said.push(`${name} lets its water out at tile ${s.x}, ${s.y} ${s.to === 'down' ? 'onto' : 'into'} rock: it has nowhere to go; turn the spout, or clear the tile it throws into`);
    else if (fed.holds > 0) {
      const stood = look.stands(spoutCells, fed.holds);
      if (!stood.spills && stood.surface !== null && stood.surface < (s.y + 1) * TILE)
        said.push(`${name} lets its water out at tile ${s.x}, ${s.y}, and what comes into its mouth (${fed.holds} particles) would stand over the spout where it lands: it has nowhere to go, and is laid in its own water; give it a basin big enough, or a drain`);
    }
    // The pump: if every drop of the level's water comes into the mouth, the pump must be turned by
    // something besides water that has come through it. A part whose place is a box of tiles (a
    // `zone`, or x, y, w and h) that no source's water reaches but by this pipe (`feeds` told to
    // skip it) and this spout's does is turned by nothing else, and a pipe whose pump is still
    // keeps every drop.
    if (def.pump !== undefined && def.pump !== null) {
      const holding = look.sources().filter((src) => src.holds > 0);
      const every = holding.length > 0 && holding.every((src) => fed.sources.some((f) => f.id === src.id));
      const turner = level.parts.find((p) => p.id === def.pump);
      const z = turner?.zone ?? turner;
      if (every && z && box({ x: z.x, y: z.y, w: z.w, h: z.h })) {
        const zone = [z.x * CPT, z.y * CPT, (z.x + z.w) * CPT, (z.y + z.h) * CPT];
        const reached = (f) => {
          for (let cy = zone[1]; cy < zone[3]; cy++) for (let cx = zone[0]; cx < zone[2]; cx++) if (f.seen(cx, cy)) return true;
          return false;
        };
        if (!look.feeds(zone, def.id).sources.length && reached(look.flood(spoutCells)))
          said.push(`${name} at tile ${m.x}, ${m.y} takes in every drop of the level's water, and is pumped by "${def.pump}", which only water that has come through it turns: still, the pump keeps it all for good; give the pump a turner of its own, such as a lever, or a stream that does not go through the pipe`);
      }
    }
    return said;
  },
};
