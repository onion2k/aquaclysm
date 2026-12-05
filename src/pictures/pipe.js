// What is seen of a pipe: the pipe itself on the back wall, from its mouth through its path to its
// spout, flanged and bolted as the mains on the backdrop are and a step lighter, since it is a part
// and not the hall; a grated, flared intake at its mouth and a lipped nozzle at its spout, in front
// of the water, so that what goes in is seen to go in; a short length of glass in it where water is
// seen running when it passes; and, if it is pumped, a wheel-house on it whose wheel turns with what
// turns it and whose window lights while it does. Where water runs, the glass and the spout give a
// little light. Its water is the liquid's, not this picture's.
import { TILE, LIQUIDS } from '../level.js';
import { C, LIQUID } from '../palette.js';
import { seen, fract, around } from './common.js';

// Its light, lent to `LIGHTS` in src/lights.js: the water seen in its glass, and at its spout.
const LIGHTS = {
  pipe: { radius: 28, strength: 0.25, spout: 0.6, shadow: 0, rgb: [0.45, 0.85, 1] },
};
// Its numbers of the drawing, lent to `DRAW` in src/draw.js: how long the glass is and how far apart
// the flanges, in pixels, and how fast the water is seen to run in the glass at full flow.
const DRAW = {
  pipeGlass: 14,
  pipeFlange: 26,
  pipeRun: 70,
};

// Where its passing starts to be seen, as the rule's PIPE.stops says it has stopped.
const SHOWN = 0.03;
const WAYS = { down: [0, 1], left: [-1, 0], right: [1, 0] };

// Its runs, in level pixels, from the mouth through each corner to the spout, each { a, b }, two
// points on the pipe's middle line, flat or upright; a corner said off the straight is turned
// upright first, then across. And where on them the glass and the pump are: both on its longest
// run, the pump a quarter of the way along from the mouth, where a pump lifts from, and the glass
// past it, or half way along a pipe with no pump. Worked out from its
// entry or its part alike.
function runsOf(p) {
  const at = (x, y) => ({ x: Math.round(x * TILE), y: Math.round(y * TILE) });
  const points = [at(p.mouth.x + p.mouth.w / 2, p.mouth.y + p.mouth.h / 2), ...(p.path ?? []).map((c) => at(c.x + 0.5, c.y + 0.5)), at(p.spout.x + 0.5, p.spout.y + 0.5)];
  const runs = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (a.x !== b.x && a.y !== b.y) {
      const turn = { x: a.x, y: b.y };
      runs.push({ a, b: turn }, { a: turn, b });
    } else if (a.x !== b.x || a.y !== b.y) runs.push({ a, b });
  }
  const length = (r) => Math.abs(r.b.x - r.a.x) + Math.abs(r.b.y - r.a.y);
  const longest = runs.reduce((best, r) => (!best || length(r) > length(best) ? r : best), null);
  const along = (r, k) => ({ x: Math.round(r.a.x + (r.b.x - r.a.x) * k), y: Math.round(r.a.y + (r.b.y - r.a.y) * k), flat: r.a.y === r.b.y, sign: Math.sign(r.b.x - r.a.x + r.b.y - r.a.y) || 1 });
  const pumped = p.pump !== undefined && p.pump !== null;
  return { points, runs, glass: longest ? along(longest, pumped ? 0.62 : 0.5) : null, pump: longest && pumped ? along(longest, 0.25) : null };
}

// One run of pipe, seven pixels across: the body, a light edge, a dark edge, and flanges bolted on.
function run(x, a, b) {
  const flat = a.y === b.y;
  const lo = flat ? Math.min(a.x, b.x) : Math.min(a.y, b.y);
  const len = flat ? Math.abs(b.x - a.x) : Math.abs(b.y - a.y);
  const rect = (along, across, l, w) => (flat ? x.fillRect(lo - 3 + along, a.y - 3 + across, l, w) : x.fillRect(a.x - 3 + across, lo - 3 + along, w, l));
  x.fillStyle = C.slate;
  rect(0, 0, len + 7, 7);
  x.fillStyle = C.steel;
  rect(0, 1, len + 7, 1);
  x.fillStyle = C.night;
  rect(0, 6, len + 7, 1);
  for (let d = 10; d < len - 4; d += DRAW.pipeFlange) {
    x.fillStyle = C.deep;
    rect(d, -1, 3, 9);
    x.fillStyle = C.silver;
    rect(d + 1, 0, 1, 1);
    rect(d + 1, 6, 1, 1);
  }
}

// A bend: a collar over where two runs meet, so the turn reads as a fitting.
function bend(x, c) {
  x.fillStyle = C.deep;
  x.fillRect(c.x - 4, c.y - 4, 9, 9);
  x.fillStyle = C.slate;
  x.fillRect(c.x - 3, c.y - 3, 7, 7);
  x.fillStyle = C.steel;
  x.fillRect(c.x - 3, c.y - 3, 7, 1);
  x.fillRect(c.x - 3, c.y - 3, 1, 7);
  x.fillStyle = C.silver;
  x.fillRect(c.x - 3, c.y - 3, 1, 1);
}

// The intake: a lip across its top with a grille the water falls through, and walls that flare in
// to the dark throat of the pipe below it.
function intake(x, m) {
  const X = m.x * TILE;
  const Y = m.y * TILE;
  const w = m.w * TILE;
  const h = m.h * TILE;
  const most = Math.max(0, w / 2 - 4);
  for (let j = 0; j < h; j++) {
    const inset = Math.round((j * most) / h);
    x.fillStyle = C.night;
    x.fillRect(X + inset, Y + j, w - inset * 2, 1);
    x.fillStyle = C.slate;
    x.fillRect(X + inset, Y + j, 2, 1);
    x.fillRect(X + w - inset - 2, Y + j, 2, 1);
    x.fillStyle = C.steel;
    x.fillRect(X + inset + 1, Y + j, 1, 1);
  }
  x.fillStyle = C.steel;
  x.fillRect(X, Y, w, 2);
  x.fillStyle = C.silver;
  x.fillRect(X, Y, w, 1);
  x.fillStyle = C.slate;
  for (let gx = X + 2; gx < X + w - 1; gx += 3) x.fillRect(gx, Y + 2, 1, 2);
}

// The nozzle: a lip round the end of the pipe, open the way it throws.
function nozzle(x, s) {
  const [dx, dy] = WAYS[s.to];
  const cx = s.x * TILE + TILE / 2;
  const cy = s.y * TILE + TILE / 2;
  if (dy) {
    const y = s.y * TILE + TILE - 3;
    x.fillStyle = C.slate;
    x.fillRect(cx - 4, y, 9, 3);
    x.fillStyle = C.silver;
    x.fillRect(cx - 4, y, 9, 1);
    x.fillStyle = C.night;
    x.fillRect(cx - 2, y + 2, 5, 1);
  } else {
    const lx = dx > 0 ? s.x * TILE + TILE - 3 : s.x * TILE;
    x.fillStyle = C.slate;
    x.fillRect(lx, cy - 4, 3, 9);
    x.fillStyle = C.silver;
    x.fillRect(lx, cy - 4, 3, 1);
    x.fillStyle = C.night;
    x.fillRect(dx > 0 ? lx + 2 : lx, cy - 2, 1, 5);
  }
}

const passing = (p) => (p.out ?? 0) > SHOWN;
const turning = (p) => (p.drive ?? 0) > 0;

export default {
  // The middle of the top of its mouth, where the water must come.
  mark: (p) => ({ x: (p.mouth.x + p.mouth.w / 2) * TILE, y: p.mouth.y * TILE }),
  knobs: { lights: LIGHTS, picture: DRAW },
  depth: 5,
  // The states a player must tell apart, for tools/shapes.mjs: water seen running in its glass or
  // not, and its pump turning or still.
  pairs: [
    { name: 'still and passing', a: (p) => Object.assign(p, { drive: 1, turn: 1, out: 0, running: false }), b: (p) => Object.assign(p, { drive: 1, turn: 1, out: 1, running: true }) },
    { name: 'its pump still and turning', a: (p) => Object.assign(p, { drive: 0, turn: 1, out: 0, running: false }), b: (p) => Object.assign(p, { drive: 1, turn: 1, out: 0, running: false }) },
  ],
  paint({ back, front }, p) {
    const { runs, points, glass, pump } = runsOf(p);
    for (const r of runs) run(back, r.a, r.b);
    for (const c of points.slice(1, -1)) bend(back, c);
    if (glass) glassCase(back, glass);
    if (pump) pumpHouse(back, pump);
    intake(front, p.mouth);
    nozzle(front, p.spout);
  },
  // The glass, with water running in it while it passes, and the pump's house.
  back(ctx, p, game, view) {
    const { glass, pump } = runsOf(p);
    if (glass && seen(view, glass.x - 12, glass.y - 12, 24, 24)) drawGlass(ctx, p, glass, game.time);
    if (pump && seen(view, pump.x - 8, pump.y - 8, 16, 16)) drawPump(ctx, p, pump);
  },
  lights(p, game, put) {
    if (!passing(p)) return;
    const { glass } = runsOf(p);
    if (glass) put(glass.x, glass.y, LIGHTS.pipe, p.out);
    const [dx, dy] = WAYS[p.spout.to];
    put((p.spout.x + 0.5 + dx * 0.5) * TILE, (p.spout.y + 0.5 + dy * 0.5) * TILE, LIGHTS.pipe, p.out * LIGHTS.pipe.spout);
  },
  // Water leaves the spout the way it throws.
  pours: (p) => {
    const [dx, dy] = WAYS[p.spout.to];
    return [{ x: (p.spout.x + 0.5 + dx * 0.5) * TILE, y: (p.spout.y + 0.5 + dy * 0.5) * TILE }];
  },
  // No chain hangs through it.
  // A wire from a lever ends at the spout, and a lever that pumps the pipe is wired to it.
  socket: (p) => ({ x: Math.round((p.spout.x + 0.5) * TILE), y: Math.round((p.spout.y + 0.5) * TILE) }),
  wiredFrom: (p) => (p.pump !== undefined && p.pump !== null ? [p.pump] : []),
  keep: (p) => ({ chains: runsOf(p).runs.map((r) => around((r.a.x + r.b.x) / 2, (r.a.y + r.b.y) / 2, Math.max(Math.abs(r.b.x - r.a.x), Math.abs(r.b.y - r.a.y)) / 2 + 8)) }),
};

// A rectangle along the glass and across it, wherever it lies.
const onGlass = (x, g) => {
  const h = DRAW.pipeGlass >> 1;
  return (along, across, l, w) => (g.flat ? x.fillRect(g.x - h + along, g.y - 3 + across, l, w) : x.fillRect(g.x - 3 + across, g.y - h + along, w, l));
};

// The glass's case, painted once: its walls and a collar at each end.
function glassCase(x, g) {
  const L = DRAW.pipeGlass;
  const rect = onGlass(x, g);
  x.fillStyle = C.silver;
  rect(0, 0, L, 1);
  rect(0, 6, L, 1);
  x.fillStyle = C.steel;
  rect(-2, -1, 2, 9);
  rect(L, -1, 2, 9);
}

// Inside the glass: dark when it is empty, and the liquid that is passing, as its sensor reads it
// (`p.liquid`, water unless the spout's reading says yellow or green), with broken white running through
// it the way the pipe runs while it passes.
function drawGlass(x, p, g, time) {
  const L = DRAW.pipeGlass;
  const rect = onGlass(x, g);
  const on = passing(p);
  const tones = LIQUID[Object.keys(LIQUIDS)[p.liquid ?? 0]] ?? LIQUID.water;
  x.fillStyle = on ? tones.body : C.navy;
  rect(0, 1, L, 5);
  if (on) {
    const off = Math.floor(fract((time * DRAW.pipeRun * (0.4 + 0.6 * p.out)) / 5) * 5);
    x.fillStyle = C.white;
    for (let d = 0; d < L; d += 5) {
      const k = g.sign > 0 ? (d + off) % L : (L - 1 - ((d + off) % L));
      rect(k, 2, Math.min(2, L - k), 1);
      rect((k + 2) % L, 4, 1, 1);
    }
    x.fillStyle = tones.band;
    rect(0, 1, L, 1);
  } else {
    x.fillStyle = C.steel;
    rect(2, 2, 1, 1);
  }
}

// The pump's house, painted once: a box of plate over the pipe, the rim of its wheel inside.
function pumpHouse(x, at) {
  const cx = at.x;
  const cy = at.y;
  x.fillStyle = C.deep;
  x.fillRect(cx - 6, cy - 6, 13, 13);
  x.fillStyle = C.slate;
  x.fillRect(cx - 6, cy - 6, 13, 1);
  x.fillRect(cx - 6, cy + 6, 13, 1);
  x.fillRect(cx - 6, cy - 6, 1, 13);
  x.fillRect(cx + 6, cy - 6, 1, 13);
  x.fillStyle = C.steel;
  x.fillRect(cx - 5, cy - 5, 11, 1);
  for (let k = 0; k < 8; k++) x.fillRect(cx + Math.round(Math.cos((k * Math.PI) / 4) * 4), cy + 1 + Math.round(Math.sin((k * Math.PI) / 4) * 4), 1, 1);
}

// The pump each frame: its wheel at the turn its pump has come to, the spokes bright while it
// turns, and a window over it that lights while it does.
function drawPump(x, p, at) {
  const cx = at.x;
  const cy = at.y;
  const on = turning(p);
  x.fillStyle = on ? C.yellow : C.night;
  x.fillRect(cx - 2, cy - 5, 5, 2);
  x.fillStyle = on ? C.orange : C.steel;
  for (let k = 0; k < 4; k++) {
    const a = (p.turn ?? 0) + (k * Math.PI) / 2;
    for (let d = 2; d <= 3; d++) x.fillRect(cx + Math.round(Math.cos(a) * d), cy + 1 + Math.round(Math.sin(a) * d), 1, 1);
  }
  x.fillStyle = C.silver;
  x.fillRect(cx, cy + 1, 1, 1);
}
