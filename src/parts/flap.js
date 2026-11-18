// A flap: a plate on a hinge with two places to rest, swung from one to the other by the part it
// is wired to (`from`): at `a` while that says less than a half, at `b` from a half up. At a fork
// in a channel it shuts one mouth or the other, and water falling on it runs off its slant into
// the mouth left open. The hinge is the corner of tile (x, y), the plate is `len` tiles long, and
// `a` and `b` are the angles it points at, in degrees: 0 is to the right, 90 down, 180 left and
// 270 up. It swings straight from `a` to `b`, so a plate that swings over the top says 225 and
// 315, and one that swings under says 135 and 45.
//
//   { kind: 'flap', id, from, x, y, len, a, b }
//
// The plate is in the mask as a field of cells, one shape for each of the few places it passes
// on its swing, so a swing is a few restamps and no more. It never swings into the player: a
// step that would put the plate where the player is, is not taken until they have moved. Water
// it swings into is the liquid's to move, as it moves any a solid lands on (the embedded branch
// of UPDATE in src/liquid.js puts it in the nearest free cell, looking up first).
import { TILE, CELL, levelSize, SOLID_WATER, SOLID_PLAYER } from '../levels/grid.js';
import { T } from '../tuning.js';

// How it swings: in `steps` restamps, a step every `swing / steps` seconds. The plate is
// `thick` pixels through, which is more than a cell and a half, so no drop can slip between two
// of its cells that touch only at a corner.
const SWING = { steps: 6, swing: 0.4, thick: 5 };

const FLAGS = SOLID_WATER | SOLID_PLAYER;
const RAD = Math.PI / 180;
// A list of shapes, and each shape in it, frozen. The cells are not, as a typed array cannot be,
// and are never written.
const frozen = (list) => Object.freeze(list.map((s) => Object.freeze(s)));

// The angle of the plate at each of its places, from `a` to `b`.
const angles = (f) => Array.from({ length: SWING.steps + 1 }, (_, i) => f.a + ((f.b - f.a) * i) / SWING.steps);

// The cells of the plate at an angle, in a box of cells about the hinge. A cell is the plate's
// if its middle is on it: from just behind the hinge, so the plate and the pin are one piece, out
// to its tip.
function plate(hx, hy, len, deg, box) {
  const c = Math.cos(deg * RAD);
  const s = Math.sin(deg * RAD);
  const half = SWING.thick / 2;
  const cells = new Uint8Array(box.w * box.h);
  for (let y = 0; y < box.h; y++)
    for (let x = 0; x < box.w; x++) {
      const dx = (box.x + x + 0.5) * CELL - hx;
      const dy = (box.y + y + 0.5) * CELL - hy;
      const u = dx * c + dy * s;
      const v = -dx * s + dy * c;
      if (u >= -half && u <= len && Math.abs(v) <= half) cells[y * box.w + x] = FLAGS;
    }
  return cells;
}

// Every shape the plate takes, in one box of cells that holds them all, each its own field with
// its place for a stamp: the stamp says which shape is in the mask, so the game restamps exactly
// when the plate has moved to another. The box is cut down to the cells some shape uses.
function shapes(f, size) {
  const hx = f.x * TILE;
  const hy = f.y * TILE;
  const len = f.len * TILE;
  const reach = Math.ceil((len + SWING.thick) / CELL) + 1;
  const wide = { x: f.x * (TILE / CELL) - reach, y: f.y * (TILE / CELL) - reach, w: reach * 2, h: reach * 2 };
  const all = angles(f).map((deg) => plate(hx, hy, len, deg, wide));
  let x0 = wide.w;
  let y0 = wide.h;
  let x1 = 0;
  let y1 = 0;
  for (const cells of all)
    for (let i = 0; i < cells.length; i++)
      if (cells[i]) {
        const x = i % wide.w;
        const y = Math.floor(i / wide.w);
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x + 1);
        y1 = Math.max(y1, y + 1);
      }
  // The box is kept inside the grid: what of the plate would be off it is not stamped.
  const bx0 = Math.max(0, wide.x + x0);
  const by0 = Math.max(0, wide.y + y0);
  const box = { x: bx0, y: by0, w: Math.min(size.gw, wide.x + x1) - bx0, h: Math.min(size.gh, wide.y + y1) - by0 };
  return all.map((cells, i) => {
    const out = new Uint8Array(box.w * box.h);
    for (let y = 0; y < box.h; y++) for (let x = 0; x < box.w; x++) out[y * box.w + x] = cells[(box.y - wide.y + y) * wide.w + (box.x - wide.x + x)];
    return { ...box, cells: out, stamp: i };
  });
}

// Whether a shape has any cell where the player's box is.
function onPlayer(shape, p) {
  const x0 = Math.max(shape.x, Math.floor(p.x / CELL));
  const x1 = Math.min(shape.x + shape.w - 1, Math.floor((p.x + T.playerW - 0.001) / CELL));
  const y0 = Math.max(shape.y, Math.floor(p.y / CELL));
  const y1 = Math.min(shape.y + shape.h - 1, Math.floor((p.y + T.playerH - 0.001) / CELL));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (shape.cells[(y - shape.y) * shape.w + (x - shape.x)]) return true;
  return false;
}

// Where it is said from: the middle of the plate as it rests at the place it is going to.
const middle = (f, at) => {
  const deg = angles(f)[at];
  return { x: f.x * TILE + Math.cos(deg * RAD) * f.len * TILE * 0.5, y: f.y * TILE + Math.sin(deg * RAD) * f.len * TILE * 0.5 };
};

export default {
  // A made-up one, for the tools that build a level of every kind: hung on a hinge in the air,
  // wired from a lamp that a tool sets. Moved, it is over, as `work` puts it.
  sample: {
    size: [8, 8],
    make: (r) => [
      { kind: 'lamp', id: r.id('key'), x: r.X + 4, y: r.Y + 4 },
      { kind: 'flap', id: r.id('flap'), from: r.id('key'), x: r.x + 4, y: r.y + 2, len: 3, a: 90, b: 0 },
    ],
    move: 'work',
  },
  // What it carries, for the look's flood, which knows only the level's own walls and so lets water
  // fall past a flap as if it were not there: what comes about its hinge, within its length, runs
  // off the low end of the plate at either of its places, and is let go a tile beyond that end the
  // way it runs, just over it. Pointing up, the low end is the hinge and the water runs off away from
  // the tip; pointing down, it runs off the tip. Either place may be the one it rests at, so both.
  carries(def) {
    if (![def.x, def.y, def.len, def.a, def.b].every(Number.isFinite) || !(def.len > 0)) return [];
    const cpt = TILE / CELL;
    const hx = def.x * TILE;
    const hy = def.y * TILE;
    const r = Math.ceil(def.len * cpt);
    const lets = [];
    for (const deg of [def.a, def.b]) {
      const c = Math.cos(deg * RAD);
      const s = Math.sin(deg * RAD);
      const tip = { x: hx + c * def.len * TILE, y: hy + s * def.len * TILE };
      const low = s > 0 ? tip : { x: hx, y: hy };
      for (const way of Math.abs(c) < 1e-6 ? [-1, 1] : [s > 0 ? Math.sign(c) : -Math.sign(c)]) lets.push([Math.floor(low.x / CELL) + way * cpt, Math.floor(low.y / CELL) - 1]);
    }
    return [{ takes: [def.x * cpt - r, def.y * cpt - r, def.x * cpt + r, def.y * cpt + r], lets }];
  },
  // How it swings, lent to the tuning panel at `rules.swing`.
  knobs: { swing: SWING },
  events: {
    flapSwing: '{x, y, to} a flap began to swing, to its first place (0) or its second (1)',
    flapShut: '{x, y, to} a flap came to rest at its first place (0) or its second (1)',
  },
  // `at` is which of its shapes is in the mask, from 0 (at `a`) to SWING.steps (at `b`), and `wait`
  // the seconds until it may take the next. `out` is how far over it is, so it can drive a part too.
  // `going` is the place it last set off for, so that a swing is said once.
  // Its shapes and angles are worked out once and never change, so they are frozen: a copy of the
  // game (`snapshot` in src/game.js) shares them rather than copying every shape.
  create: (def, level) => ({ ...def, shapes: frozen(shapes(def, levelSize(level))), at: 0, wait: 0, going: 0, angles: Object.freeze(angles(def)), held: false }),
  // It starts where its driver says, without a swing, so a level that begins with its lever on
  // begins with its flap over and says nothing about it.
  begin(game) {
    for (const f of game.parts) {
      if (f.kind !== 'flap') continue;
      f.at = f.going = (f.from === null ? 0 : game.byId[f.from].out) >= 0.5 ? SWING.steps : 0;
      f.out = f.at / SWING.steps;
    }
  },
  field: (f) => f.shapes[f.at],
  // The hinge pin, a cell either side of the hinge, which the plate turns on: a box that does not move.
  solids: (f, put) => put(f.x * (TILE / CELL) - 1, f.y * (TILE / CELL) - 1, 2, 2, FLAGS),
  step(f, ctx) {
    const to = ctx.signal(f.from) >= 0.5 ? SWING.steps : 0;
    f.held = false;
    if (f.at === to) {
      f.wait = 0;
      return;
    }
    // A swing starts at once and goes a shape at a time, each held for its share of the swing.
    if (f.wait > 0) {
      f.wait -= ctx.dt;
      if (f.wait > 0) return;
    }
    const next = f.at + Math.sign(to - f.at);
    if (onPlayer(f.shapes[next], ctx.player)) {
      f.held = true;
      return;
    }
    // A swing is said as it begins, and again if it turns back part-way: each is a swing heard.
    if (f.going !== to) ctx.emit({ type: 'flapSwing', ...middle(f, to), to: to ? 1 : 0, id: f.id });
    f.going = to;
    f.at = next;
    f.out = f.at / SWING.steps;
    f.wait += SWING.swing / SWING.steps;
    if (f.at === to) ctx.emit({ type: 'flapShut', ...middle(f, to), to: to ? 1 : 0, id: f.id });
  },
  // Worked without the liquid, as tools/reach.mjs needs: over at `b`, as if its driver were on. It
  // follows its driver from the first step, so a stage that works the flap and not its lever
  // sees it swing back.
  work(f) {
    f.at = f.going = SWING.steps;
    f.out = 1;
  },
};
