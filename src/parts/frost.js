// The freeze tool: the frost coil's own kind, one part of it in a level that has the coil. While
// the player holds the coil it wants the fourth control's button, and a press of it (the step it
// goes down, not every step it is held) throws a pulse of cold about the player's feet. The pulse
// asks the liquid where its water is, and when a window of the density lands that covers it, every
// cell in the pulse that holds water becomes ice: frost, which the flame melts exactly as it melts
// any ice, since it is a field of the same helper (`src/parts/icefield.js`), once it is no longer
// newly made (`FROST.fresh`: a pulse thrown over a lit jet stands). Air does not freeze, but for
// the hole the player's own flame has made in the water it is freezing: when the jet or the down
// burn was lit at the press, or at any step in the `FROST.lit` seconds before it (a player who
// feathers a hover has usually just let go), in each row of the pulse the cells of air in the
// flame's reach that lie between frozen water on both sides in that row (some to the left, some to
// the right, however far) are frozen too (the bridge). They hold no water and thaw to nothing, so
// nothing is made or lost; a row with water on one side only, or none, is not bridged, and with no
// flame lit a pulse freezes its water alone. Known, and let be for now: a bridge is ice in the mask
// like any frost, and what weighs water weighs ice (`ctx.ice`), so a bridge inside a bucket or a pit
// reads as a little more water than there is, until it thaws. Frost does not last:
// it thaws from its edges inward, and so the player is never kept behind their own ice for long,
// nor can freeze away for good the water that something needs.
//
//   { kind: 'frost', id, proof? }
//
// `proof` is for tools/reach.mjs alone: boxes in level pixels, { x, y, w, h }, that `work` puts as
// frost standing for good, neither thawing nor melting, which is the frost a player would make
// there at its most in the way. A level proves a pillar, a dam or a held raft with it.
//
// A level that has the coil (assumes it, or has a part that gives it) and lists no part of this
// kind would show the button and do nothing, since a kind is stepped only through its parts: such
// a level is refused by name as the game is made, as is one that lists two, whether it is one of
// the game's levels or one a check makes up.
import { CELL, GW, GH, SOLID_WATER, SOLID_PLAYER, GRATE } from '../levels/grid.js';
import { T } from '../tuning.js';
import { iceField, thaw, melt, meltAll, cone, HEAT } from './icefield.js';

// The gift that is the tool, as src/parts/upgrade.js names it.
const GIFT = 'frost';

// The tool's numbers, in level pixels, cells and seconds of the game's clock.
export const FROST = {
  // The pulse is a disc this wide about the middle of the player's feet where they pressed.
  across: 26,
  // No cell this many cells or nearer the player's box, as it is when the ice forms, is frozen, so
  // the player is never frozen in. Two cells is four pixels: room to stand and to burn.
  margin: 2,
  // A cell holds water when the window has this share of the resting density in it or more.
  water: 0.5,
  // The charges, and how long each takes to come back after it is spent, each on its own clock.
  charges: 3,
  back: 8,
  // How long frost stands whole, and how long it then takes to thaw from its edges to its middle.
  lasts: 25,
  thaws: 3,
  // Frost newly made is hard: for this long the flame does not heat it at all, and after it melts
  // the frost as it melts any ice. A player presses from a hover, the jet lit over the water, and
  // without it the flame melted half of what a pulse froze in the steps after it formed.
  fresh: 0.6,
  // A flame lit this long before a press, or at it, has blown the hole the pulse bridges.
  lit: 0.3,
  // How many pulses of frost may stand at once. Three charges each back in eight seconds, and frost
  // that lasts twenty-eight, would let six stand; past four the oldest goes at once, all of it, and
  // says its thaw, so that the mask is never asked to hold more than four fields of frost.
  most: 4,
  // How long a press waits for its window. The liquid answers in two to twelve steps (a fifth of a
  // second at most, seen on the CPU adapter), and a window another part asked for can be in the
  // way of one more; past this the press is let go, spends nothing, and is said as no charge. With
  // no liquid (`?dry`, or Node with no window handed in) that is what every press comes to.
  wait: 0.5,
};

// No cells, frozen so that every copy of the game shares it.
const NONE = Object.freeze(new Uint8Array(0));

// The cells of the pulse about a point in level pixels, as a box of cells kept inside the level.
function pulseBox(x, y) {
  const r = FROST.across / 2;
  const x0 = Math.max(0, Math.floor((x - r) / CELL));
  const y0 = Math.max(0, Math.floor((y - r) / CELL));
  const x1 = Math.min(GW, Math.ceil((x + r) / CELL));
  const y1 = Math.min(GH, Math.ceil((y + r) / CELL));
  return { x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) };
}

const covers = (w, b) => w.x0 <= b.x && w.y0 <= b.y && w.x0 + w.w >= b.x + b.w && w.y0 + w.h >= b.y + b.h;

// How far each cell of ice is from the edge of its pulse, in steps across the grid: 1 for a cell
// with open air beside it, and one more for each cell further in. The thaw takes them in that
// order, edge first.
function depths(f) {
  const d = new Uint8Array(f.w * f.h);
  let ring = [];
  for (let j = 0; j < f.h; j++)
    for (let i = 0; i < f.w; i++) {
      const k = j * f.w + i;
      if (!f.cells[k]) continue;
      const open = (a, b) => a < 0 || b < 0 || a >= f.w || b >= f.h || !f.cells[b * f.w + a];
      if (open(i - 1, j) || open(i + 1, j) || open(i, j - 1) || open(i, j + 1)) {
        d[k] = 1;
        ring.push(k);
      }
    }
  let most = ring.length ? 1 : 0;
  while (ring.length) {
    const next = [];
    for (const k of ring) {
      const i = k % f.w;
      const j = (k - i) / f.w;
      for (const [a, b] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) {
        if (a < 0 || b < 0 || a >= f.w || b >= f.h) continue;
        const n = b * f.w + a;
        if (!f.cells[n] || d[n]) continue;
        d[n] = d[k] + 1;
        most = Math.max(most, d[n]);
        next.push(n);
      }
    }
    ring = next;
  }
  return { depth: d, rings: most };
}

// One pulse's frost, standing: its field, made by the helper, where it was thrown, when it formed,
// how deep it goes, how many of its rings have thawed, and how many of its cells are the bridge,
// which held no water (`dry`; the rest held water at the resting density or more).
function stand(p, f, x, y, born, stays, dry = 0) {
  const { depth, rings } = depths(f);
  return { n: ++p.made, x, y, born, f, depth, rings, gone: 0, stays, dry };
}

// The bridge over the hole the flame has blown in the water: in each row of the pulse's box, every
// cell that is not water, in the flame's reach (`c`, from `cone`) and free to freeze (`open`), with
// a cell of frozen water somewhere to its left in the row and somewhere to its right, is frozen too.
// Marks those cells 2 in `grid`, which holds 1 for each cell of water that freezes.
function bridge(grid, box, c, open) {
  for (let j = 0; j < box.h; j++) {
    const row = j * box.w;
    const cy = box.y + j;
    const dy = (cy + 0.5) * CELL - c.feet;
    if (!(dy > -HEAT.above && dy < HEAT.below)) continue;
    let first = -1;
    let last = -1;
    for (let i = 0; i < box.w; i++)
      if (grid[row + i] === 1) {
        if (first < 0) first = i;
        last = i;
      }
    for (let i = first + 1; i < last; i++) {
      const cx = box.x + i;
      if (grid[row + i] || !(Math.abs((cx + 0.5) * CELL - c.mid) < c.side) || !open(cx, cy)) continue;
      grid[row + i] = 2;
    }
  }
}

// The one field the game is handed for all the frost there is: every pulse's cells, over the box
// that holds them all. It is made again only when a pulse's cells change or a pulse comes or goes,
// and its stamp rises then and only then, so the mask is restamped only then.
function gather(p) {
  const live = p.pulses;
  const was = p.f.stamp;
  if (!live.length) {
    p.f = { x: 0, y: 0, w: 0, h: 0, cells: NONE, stamp: was + 1 };
    return;
  }
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const u of live) {
    x0 = Math.min(x0, u.f.x);
    y0 = Math.min(y0, u.f.y);
    x1 = Math.max(x1, u.f.x + u.f.w);
    y1 = Math.max(y1, u.f.y + u.f.h);
  }
  const w = x1 - x0;
  const h = y1 - y0;
  const cells = new Uint8Array(w * h);
  for (const { f } of live)
    for (let j = 0; j < f.h; j++) {
      const row = (f.y - y0 + j) * w + (f.x - x0);
      for (let i = 0; i < f.w; i++) cells[row + i] |= f.cells[j * f.w + i];
    }
  p.f = { x: x0, y: y0, w, h, cells, stamp: was + 1 };
}

// The middle of the player's feet, where a pulse is thrown from.
const feet = (pl) => ({ x: pl.x + T.playerW / 2, y: pl.y + T.playerH });

// The window has landed over the pulse: what it says holds water there becomes frost, but for the
// cells near the player as they are now, and those already solid now, since the window is a few
// steps old and the player and the machines have moved since it was read.
function form(p, ctx, w) {
  const { x, y, at, lit } = p.pending;
  p.pending = null;
  p.spent.push(ctx.time);
  const pl = ctx.player;
  const m = FROST.margin;
  const px0 = Math.floor(pl.x / CELL) - m;
  const py0 = Math.floor(pl.y / CELL) - m;
  const px1 = Math.floor((pl.x + T.playerW - 0.001) / CELL) + m;
  const py1 = Math.floor((pl.y + T.playerH - 0.001) / CELL) + m;
  const r2 = (FROST.across / 2) ** 2;
  const wet = FROST.water * T.rest;
  // Whether a cell may freeze at all: in the pulse, clear of the player, and not solid now, by the
  // game's own say (the level, every field and every solid).
  const open = (cx, cy) => {
    const dx = (cx + 0.5) * CELL - x;
    const dy = (cy + 0.5) * CELL - y;
    if (dx * dx + dy * dy >= r2) return false;
    if (cx >= px0 && cx <= px1 && cy >= py0 && cy <= py1) return false;
    return !ctx.solid(cx, cy);
  };
  const box = pulseBox(x, y);
  // 1 for a cell of water that freezes, 2 for a cell of the bridge.
  const grid = new Uint8Array(box.w * box.h);
  for (let j = 0; j < box.h; j++)
    for (let i = 0; i < box.w; i++) {
      const cx = box.x + i;
      const cy = box.y + j;
      if (open(cx, cy) && w.cells[(cy - w.y0) * w.w + (cx - w.x0)] >= wet) grid[j * box.w + i] = 1;
    }
  if (lit) bridge(grid, box, cone({ x: pl.x, y: pl.y, thrusting: lit === 'jet' }), open);
  let dry = 0;
  for (const v of grid) if (v === 2) dry++;
  const f = iceField(box, (cx, cy) => grid[(cy - box.y) * box.w + (cx - box.x)] !== 0, p.base);
  // Frost newly made is hard: the flame does not heat it until its clock is past this.
  f.fresh = FROST.fresh;
  if (f.total) {
    // At the bound, the oldest pulse gives way to the new one: all of it at once.
    while (p.pulses.length >= FROST.most) gone(p, ctx, p.pulses.shift(), true);
    p.pulses.push(stand(p, f, x, y, ctx.time, false, dry));
    gather(p);
  }
  // The ring the picture draws, and when its press was, which says how late the window came.
  p.ring = { x, y, at: ctx.time, asked: at, cells: f.total };
  ctx.emit({ type: 'freeze', x, y, id: p.id, cells: f.total });
}

// A pulse's frost has gone, by its thaw, the flame, or the bound: it is said where it was thrown.
function gone(p, ctx, u, all) {
  if (all) meltAll(u.f);
  ctx.emit({ type: 'thaw', x: u.x, y: u.y, id: p.id });
}

export default {
  // A made-up one, for the tools that build a level of every kind: the tool, with a slab of frost
  // to stand when moved, as `work` stands it. There is one in a level, so there is one sample.
  sample: {
    one: true,
    size: [8, 5],
    make: (r) => [{ kind: 'frost', id: r.id('frost'), proof: [{ x: r.X + 8, y: r.Y + 8, w: 40, h: 16 }] }],
    move: 'work',
  },
  // The tool's numbers and the melting it shares with the ice, lent to the tuning panel at
  // `rules.freeze` and `rules.heat`.
  knobs: { freeze: FROST, heat: HEAT },
  // What its builders learnt, of a leak the freeze is meant to plug: a vessel on a gate (a part with
  // a box of tiles that something is wired from) with grate in the row under it. The frost cannot
  // freeze the grate, only the three rows of cells over it, so the water must stand over the whole
  // of the leak for a press to plug it: over a grate two tiles wide it ran across as a broken sheet
  // and a press plugged it by chance (tools/kinds/frost/scenes.mjs); over one a tile wide it stood.
  lint(def, level, look) {
    const said = [];
    for (const v of level.parts) {
      if (v === def || ![v.x, v.y, v.w, v.h].every(Number.isInteger) || !level.parts.some((p) => p.from === v.id)) continue;
      let run = 0;
      for (let tx = v.x; tx <= v.x + v.w; tx++) {
        if (tx < v.x + v.w && look.tile(tx, v.y + v.h) === GRATE) run++;
        else if (run) {
          if (run > 1) said.push(`the leak under "${v.id}" at tile ${tx - run}, ${v.y + v.h} is a grate ${run} tiles wide, and the frost plugs a grate only where water stands over it: make the leak a tile wide, so that what pours in stands over it`);
          run = 0;
        }
      }
    }
    return said;
  },
  events: {
    freeze: '{x, y, cells} a pulse of cold was thrown from here, and this many cells of its water froze',
    thaw: '{x, y} the frost of the pulse thrown from here has all gone',
    noCharge: '{x, y} the freeze was pressed and nothing came of it: no charge left, or no water to be shown',
    melt: '{x, y} frost is melting under the flame here, said a few times a second while it goes',
  },
  create(def, level) {
    if (def.proof !== undefined && (!Array.isArray(def.proof) || def.proof.length > FROST.most))
      throw new Error(`level "${level?.id ?? 'unnamed'}": the frost "${def.id}" has a proof that is not a list of at most ${FROST.most} boxes`);
    // `base` is the level's mask, under the frost, for the flame: shared with the level, never written.
    return { ...def, spent: [], held: false, pending: null, pulses: [], made: 0, ring: null, denied: null, jetAt: null, burnAt: null, base: level?.base ?? null, f: { x: 0, y: 0, w: 0, h: 0, cells: NONE, stamp: 0 } };
  },
  // The tool is stepped only through a part, so a level with the coil and none is refused here,
  // by name, whatever level it is: one of the game's or one a check makes up. The gift is found as
  // anything in the level carrying its name: what the level assumes, or a field of one of its parts
  // (the plinth that gives it), and not a part's kind or id.
  begin(game, level) {
    const mine = game.parts.filter((p) => p.kind === GIFT);
    const name = `level "${level.id ?? 'unnamed'}"`;
    const offered = (level.assumes ?? []).includes(GIFT) || (level.parts ?? []).some((d) => d.kind !== GIFT && Object.entries(d).some(([k, v]) => k !== 'kind' && k !== 'id' && v === GIFT));
    if (offered && !mine.length) throw new Error(`${name} has the frost coil and no part of kind "${GIFT}", so the freeze would do nothing there: add { kind: '${GIFT}', id } to its parts`);
    if (mine.length > 1) throw new Error(`${name} has ${mine.length} parts of kind "${GIFT}", and the freeze tool is one: ${mine.map((p) => `"${p.id}"`).join(', ')}`);
  },
  field: (p) => p.f,
  step(p, ctx) {
    const has = ctx.kit.has(GIFT);
    ctx.want('freeze', has);
    const now = ctx.time;
    while (p.spent.length && now - p.spent[0] >= FROST.back - 1e-9) p.spent.shift();
    // When each flame was last seen lit, as the player is at this step (null for never).
    if (ctx.player.thrusting) p.jetAt = now;
    if (ctx.player.burning) p.burnAt = now;
    const down = !!ctx.input.freeze;
    const press = down && !p.held;
    p.held = down;
    if (press && has && !p.pending) {
      const at = feet(ctx.player);
      if (p.spent.length >= FROST.charges) {
        p.denied = now;
        ctx.emit({ type: 'noCharge', x: at.x, y: at.y, id: p.id });
      } else {
        // The window it waits for is one that lands after this step, of a box that covers the pulse.
        // And which flame was lit as it was pressed, whose hole in the water the pulse bridges.
        const lately = (t) => t !== null && now - t <= FROST.lit + 1e-9;
        p.pending = { x: at.x, y: at.y, at: now, after: ctx.window?.stamp ?? 0, lit: lately(p.jetAt) ? 'jet' : lately(p.burnAt) ? 'burn' : null };
      }
    }
    if (p.pending) {
      const w = ctx.window;
      const { x, y, at, after } = p.pending;
      if (w && w.stamp > after && covers(w, pulseBox(x, y))) form(p, ctx, w);
      else if (now - at >= FROST.wait - 1e-9) {
        p.pending = null;
        p.denied = now;
        ctx.emit({ type: 'noCharge', x, y, id: p.id });
      } else ctx.look(x, y);
    }

    // The frost standing: melted by the flame as any ice is once it is not newly made, and thawed from its edges once it has
    // lasted. A cell melted by the flame is gone from its ring already; the thaw passes over it.
    let changed = false;
    let said = null;
    for (const u of p.pulses) {
      const stamp = u.f.stamp;
      if (!u.stays) {
        said = thaw(u.f, ctx.player, ctx.dt) ?? said;
        const due = Math.min(u.rings, Math.floor(((now - u.born - FROST.lasts) / FROST.thaws) * u.rings + 1e-9));
        for (; u.gone < due; u.gone++) for (let k = 0; k < u.depth.length; k++) if (u.depth[k] === u.gone + 1) melt(u.f, k);
      }
      if (u.f.stamp !== stamp) changed = true;
    }
    if (said) ctx.emit({ type: 'melt', x: said.x, y: said.y, id: p.id });
    if (changed) {
      for (const u of p.pulses) if (!u.f.left) gone(p, ctx, u, false);
      p.pulses = p.pulses.filter((u) => u.f.left);
      gather(p);
    }
  },
  // Worked without the liquid, as tools/reach.mjs needs: the frost of `proof` put where it says,
  // over every cell of each box that the level's rock leaves open, standing for good.
  work(p) {
    const base = p.base;
    for (const b of p.proof ?? []) {
      const box = { x: Math.floor(b.x / CELL), y: Math.floor(b.y / CELL), w: Math.ceil((b.x + b.w) / CELL) - Math.floor(b.x / CELL), h: Math.ceil((b.y + b.h) / CELL) - Math.floor(b.y / CELL) };
      const f = iceField(box, (cx, cy) => !(base && base[cy * GW + cx] & (SOLID_WATER | SOLID_PLAYER)), base);
      if (f.total) p.pulses.push(stand(p, f, b.x + b.w / 2, b.y + b.h / 2, 0, true));
    }
    gather(p);
  },
};
