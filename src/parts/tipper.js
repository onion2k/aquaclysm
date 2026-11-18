// A tipper: a bucket on a pivot at the foot of one side, the side it tips to (`side`, 1 for the
// right and -1 for the left). It fills from whatever pours into it, leaning a little towards its
// pivot as it does, and at its weight it tips over the pivot, its mouth turned out and down, and
// throws what it holds. It stays over for a second and a half and then rights itself, and with
// water coming back to the tank that feeds it, it fills and throws again and again, in time. Its
// box is its outside as it stands upright, in tiles; its walls are half a tile thick.
//
//   { kind: 'tipper', id, x, y, w, h, side, need }
//
// `need` is the particles it tips at, if the level wants other than TIP.full of it brim-full.
// `out` is how far over it is, from 0 upright to 1 over all the way.
//
// The bucket is in the mask as a field of cells, one shape for each of the few places it passes
// on its way over and back, so a throw is a bounded number of restamps (TIP's shapes, there and
// back). It never moves into the player: a step that would put a wall where the player is, is
// not taken until they have moved. Water a wall moves into is the liquid's to move, as it moves
// any a solid lands on (the embedded branch of UPDATE in src/liquid.js).
import { TILE, CELL, CPT, levelSize, SOLID_WATER, SOLID_PLAYER } from '../levels/grid.js';
import { T } from '../tuning.js';

// The angles it passes, in degrees towards its pivot side: the leans as it fills, then over.
// `full` is how full it is when it tips, of brim-full at rest; `hold` how long it has to read
// full before it does, so a splash is not a fill; `over`, `open` and `back` how long it takes to
// go over, stays over and takes to come back, in seconds; `settle` how long after it is upright
// again before its readings are believed, which is longer than a reading can be late (12 steps).
const TIP = { lean: [0, 4, 8], over: [15, 30, 45, 60, 75, 90, 105, 120], full: 0.7, hold: 0.25, tip: 0.3, open: 1.5, back: 0.8, settle: 0.4, wall: 4 };
const ANGLES = [...TIP.lean, ...TIP.over];
// Where most of what it throws comes down, in tiles out from its pivot on that side, as its builders
// saw it on the real liquid (five tiles down, with spray beyond).
const THROW = { near: 6, far: 12 };
const LEAN = TIP.lean.length - 1;
const TOP = ANGLES.length - 1;

const FLAGS = SOLID_WATER | SOLID_PLAYER;
const RAD = Math.PI / 180;
// A list of shapes, and each shape in it, frozen. The cells are not, as a typed array cannot be,
// and are never written.
const frozen = (list) => Object.freeze(list.map((s) => Object.freeze(s)));
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

// Its inside as it stands upright, in cells, where its water is counted.
const insideOf = (t) => [t.x * CPT + TIP.wall / CELL, t.y * CPT, (t.x + t.w) * CPT - TIP.wall / CELL, (t.y + t.h) * CPT - TIP.wall / CELL];

// Where it turns, in level pixels: the foot of the side it tips to.
const pivotOf = (t) => ({ x: (t.side > 0 ? t.x + t.w : t.x) * TILE, y: (t.y + t.h) * TILE });

// The row of cells over its pivot's foot, where its lint and its carry let water go, and the
// columns a tile apart where what it throws comes down (THROW), out from the pivot on its side.
const throwRow = (t) => pivotOf(t).y / CELL - 1;
const throwCols = (t) => {
  const p = pivotOf(t);
  const cols = [];
  for (let k = THROW.near; k <= THROW.far; k++) cols.push((p.x + t.side * k * TILE) / CELL);
  return cols;
};
// An entry with its side made 1 or -1, as `create` makes it.
const sided = (def) => {
  const t = { side: 1, ...def };
  t.side = t.side < 0 ? -1 : 1;
  return t;
};

// The cells of its walls and floor turned by an angle about the pivot, in a box of cells. A cell
// is the bucket's if its middle, turned back upright, is in a wall. It is worked out as if it
// tipped to the right, and mirrored for one that tips to the left.
function bucket(t, deg, box) {
  const p = pivotOf(t);
  const c = Math.cos(deg * RAD);
  const s = Math.sin(deg * RAD);
  const W = t.w * TILE;
  const H = t.h * TILE;
  const k = TIP.wall;
  const cells = new Uint8Array(box.w * box.h);
  for (let y = 0; y < box.h; y++)
    for (let x = 0; x < box.w; x++) {
      const mx = ((box.x + x + 0.5) * CELL - p.x) * t.side;
      const dy = (box.y + y + 0.5) * CELL - p.y;
      const ux = mx * c + dy * s;
      const uy = -mx * s + dy * c;
      if (ux < -W || ux > 0 || uy < -H || uy > 0) continue;
      if (ux <= -W + k || ux >= -k || uy >= -k) cells[y * box.w + x] = FLAGS;
    }
  return cells;
}

// Every shape it takes, in one box of cells that holds them all and is cut down to the cells some
// shape uses, each with its place for a stamp, so the game restamps exactly when it has moved.
function shapes(t, size) {
  const p = pivotOf(t);
  const reach = Math.ceil(Math.hypot(t.w * TILE, t.h * TILE) / CELL) + 2;
  const wide = { x: p.x / CELL - reach, y: p.y / CELL - reach, w: reach * 2, h: reach * 2 };
  const all = ANGLES.map((deg) => bucket(t, deg, wide));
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

// The middle of the bucket at the shape it is in, where its events are said from.
function middle(t) {
  const p = pivotOf(t);
  const deg = ANGLES[t.at] * RAD;
  const mx = (-t.w * TILE) / 2;
  const my = (-t.h * TILE) / 2;
  return { x: p.x + t.side * (mx * Math.cos(deg) - my * Math.sin(deg)), y: p.y + mx * Math.sin(deg) + my * Math.cos(deg) };
}

// Moves it one shape towards `to`, unless that would put it where the player is. Says whether it moved.
function move(t, to, ctx) {
  const next = t.at + Math.sign(to - t.at);
  if (onPlayer(t.shapes[next], ctx.player)) {
    t.held = true;
    return false;
  }
  t.at = next;
  t.out = Math.max(0, t.at - LEAN) / (TOP - LEAN);
  return true;
}

export default {
  // A made-up one, for the tools that build a level of every kind: upright over the floor. Moved,
  // it is over, as `work` puts it.
  sample: {
    size: [8, 10],
    make: (r) => [{ kind: 'tipper', id: r.id('tipper'), x: r.x + 1, y: r.y + 3, w: 4, h: 5, side: 1 }],
    move: 'work',
  },
  // What its builders learnt: it wants clear air to swing into, every shape it passes on its way
  // over clear of the rock; and a floor that leads water to a drain both under where it stands and
  // where it throws, which is most of it six to twelve tiles out on its pivot's side (THROW).
  lint(def, level, look) {
    const t = sided(def);
    const where = `the tipper "${def.id}" at tile ${def.x}, ${def.y}`;
    const said = [];
    hit: for (const [k, s] of shapes(t, levelSize(level)).entries())
      for (let j = 0; j < s.h; j++)
        for (let i = 0; i < s.w; i++)
          if (s.cells[j * s.w + i] && look.mask(s.x + i, s.y + j) & (SOLID_WATER | SOLID_PLAYER)) {
            said.push(`${where} has no clear air to swing into: going over, at ${ANGLES[k]} degrees, it meets the rock at tile ${Math.floor((s.x + i) / CPT)}, ${Math.floor((s.y + j) / CPT)}; stand it at a ledge's edge with the air on its ${t.side > 0 ? 'right' : 'left'} open`);
            break hit;
          }
    const row = throwRow(t);
    const from = [];
    for (let tx = t.x; tx < t.x + t.w; tx++) from.push(['where it stands', tx * CPT + CPT / 2, row]);
    for (const cx of throwCols(t)) from.push(['where it throws', cx, row]);
    for (const [what, cx, cy] of from) {
      if (!look.open(cx, cy)) continue;
      const f = look.flood([[cx, cy]]);
      if (!f.drain) {
        said.push(`${where} lets water go ${what}, about tile ${Math.floor(cx / CPT)}, ${Math.floor(cy / CPT)}, onto a floor that leads to no drain: it comes to lie still${f.rest ? ` at tile ${f.rest.x}, ${f.rest.y}` : ''} and never comes back to be thrown again; give the floor a fall to a drain`);
        break;
      }
    }
    return said;
  },
  // What it carries: whatever pours into its inside, thrown out where its throws come down, every
  // cell from THROW.near to THROW.far tiles out from the pivot on its side, over the pivot's foot.
  carries(def) {
    const t = sided(def);
    const cols = throwCols(t);
    const [a, b] = [Math.min(...cols), Math.max(...cols)];
    const row = throwRow(t);
    const lets = [];
    for (let cx = a; cx <= b; cx++) lets.push([cx, row]);
    return [{ takes: insideOf(t), lets }];
  },
  // How it leans, tips and rights itself, lent to the tuning panel at `rules.tip`.
  knobs: { tip: TIP },
  events: {
    tip: '{x, y} a tipper went over to throw what it held',
    tipBack: '{x, y} a tipper came upright again, empty',
  },
  // `state` is 'fill', 'over', 'open', 'back' or 'settle'; `at` is which of its shapes is in the
  // mask; `wait` the seconds until it may take the next; `lean` the most it has leant this fill;
  // `held` whether the player kept it from moving this step; `stays`, set only by `work`, holds it over.
  create(def, level) {
    const t = { side: 1, ...def };
    t.side = t.side < 0 ? -1 : 1;
    const inside = (t.w * TILE - TIP.wall * 2) * (t.h * TILE - TIP.wall);
    t.need ??= Math.round((TIP.full * inside * T.rest) / (CELL * CELL));
    // Its shapes, angles and pivot are worked out once and never change, so they are frozen: a copy
    // of the game (`snapshot` in src/game.js) shares them rather than copying every shape.
    return { ...t, shapes: frozen(shapes(t, levelSize(level))), angles: Object.freeze([...ANGLES]), pivot: Object.freeze(pivotOf(t)), state: 'fill', at: 0, wait: 0, lean: 0, time: 0, fill: 0, full: 0, held: false, stays: false };
  },
  // Its inside as it stands upright: it is only believed while it is upright and settled.
  probes: (t) => [insideOf(t)],
  field: (t) => t.shapes[t.at],
  step(t, ctx) {
    t.held = false;
    if (t.wait > 0) t.wait -= ctx.dt;
    const ready = t.wait <= 0;
    if (t.state === 'fill') {
      // Water frozen in it weighs what it did, though no sensor counts a frozen particle: each cell
      // of ice in its inside is a resting cell of water. Its own walls are not ice, and not counted.
      t.fill = clamp((ctx.readings[0][0] + ctx.ice(insideOf(t)) * T.rest) / t.need, 0, 1);
      // It leans as it fills, and never back until it is emptied, so a reading that dips does not rock it.
      t.lean = Math.max(t.lean, t.fill >= 2 / 3 ? 2 : t.fill >= 1 / 3 ? 1 : 0);
      if (ready && t.at < t.lean && move(t, t.lean, ctx)) t.wait += TIP.tip / TIP.over.length;
      t.full = t.fill >= 1 ? t.full + ctx.dt : 0;
      if (t.full >= TIP.hold) {
        t.state = 'over';
        t.wait = 0;
        ctx.emit({ type: 'tip', ...middle(t), id: t.id });
      }
    } else if (t.state === 'over') {
      if (ready && move(t, TOP, ctx)) t.wait += TIP.tip / TIP.over.length;
      if (t.at === TOP) {
        t.state = 'open';
        t.time = TIP.open;
      }
    } else if (t.state === 'open') {
      if (!t.stays) t.time -= ctx.dt;
      if (t.time <= 0) {
        t.state = 'back';
        t.wait = 0;
      }
    } else if (t.state === 'back') {
      if (ready && move(t, 0, ctx)) t.wait += TIP.back / TOP;
      if (t.at === 0) {
        t.state = 'settle';
        t.time = TIP.settle;
        ctx.emit({ type: 'tipBack', ...middle(t), id: t.id });
      }
    } else {
      t.time -= ctx.dt;
      if (t.time <= 0) {
        t.state = 'fill';
        t.full = 0;
        t.lean = 0;
        t.fill = 0;
      }
    }
    if (t.wait < 0) t.wait = 0;
  },
  // Worked without the liquid, as tools/reach.mjs needs: over all the way and staying there, so
  // that a stage can be searched with it out of the way it stands in and in the way it throws.
  work(t) {
    t.state = 'open';
    t.at = TOP;
    t.out = 1;
    t.stays = true;
    t.time = TIP.open;
  },
};
