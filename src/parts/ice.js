// Ice, there from the start, that the jetpack's flame melts: a box of tiles that is ice in the
// mask, or the tiles of it that `rows` marks, one string a row and '#' for ice. It stops the
// player and the water until it melts; the flame melts it from above, so it is a floor, a lid, a
// plug or the top of a frozen fall, and is never made again once gone. With `wet` it has water
// frozen into it: the kind is a source, laid at resting density in every cell of ice, and the
// liquid holds each particle where it lies until its cell thaws. Water from it that is lost (down
// a drain, or dried) comes back as rain over the ice's top, `back` tiles above it (2 if not said),
// so a store burnt open over the wrong chute can be burnt again; `back: null` lets it go. Its
// `out` is how much of it has melted, from 0 to 1. How it melts is `src/parts/icefield.js`.
//
// Once the flame has cut into it, a sliver of it too thin to stand (a strip thinner than a tile, with
// air or water both sides, or a skin as thin over a hole) crumbles away by itself, from the ends of
// the strip inward, and lets go of its water as any melted cell does: a fall burnt off centre leaves
// nothing standing to hold the water back (`crumble` in src/parts/icefield.js). Ice the flame has
// never touched stands as its level laid it, however thin.
//
// `ember: true` says the ice is a plug meant for the ember, the gift that melts what is beside the player and
// over their head (`thaw` in icefield.js): the level must assume the ember or have a plinth that gives it, and
// the rock must lie over every column of the ice, since a flame from above melts it with no gift at all.
//
//   { kind: 'ice', id, x, y, w, h, wet?, rows?, back?, ember? }
import { TILE, CELL, CPT, levelSize, SOLID_WATER, SOLID_PLAYER } from '../levels/grid.js';
import { T } from '../tuning.js';
import { iceField, thaw, crumble, meltAll, HEAT } from './icefield.js';

// What is too thin to stand, and how fast it goes.
export const ICE = {
  // A run of ice along a row or a column fewer than this many cells long (a cell is two pixels),
  // with air or water at both ends, is a sliver. Four cells is a tile: a strip of that stands. It was three at first, and a
  // burn three pixels off the middle of a fall two tiles wide then left a strip three cells wide
  // standing one run in several, holding the whole reservoir back: thinner than a tile goes.
  sliver: 4,
  // How many cells a second a run of slivers goes by, from each of its ends: a strip of up to three
  // cells is gone a cell every two steps from its top and its foot, so a fall's strip forty cells
  // tall is gone in under half a second, crumbling, and what the flame leaves of a strip as it
  // burns down goes as it is left.
  sliverRate: 30,
};

// Whether a tile of the level, in tiles, is ice in this entry.
const tileIn = (def, tx, ty) => {
  if (tx < def.x || ty < def.y || tx >= def.x + def.w || ty >= def.y + def.h) return false;
  return !def.rows || def.rows[ty - def.y]?.[tx - def.x] === '#';
};
const cellIn = (def, cx, cy) => tileIn(def, Math.floor(cx / CPT), Math.floor(cy / CPT));

export default {
  // A made-up one, for the tools that build a level of every kind: a slab of dry ice in the air.
  // Moved, it is melted, as `work` melts it.
  sample: {
    size: [8, 4],
    make: (r) => [{ kind: 'ice', id: r.id('ice'), x: r.x + 1, y: r.y + 1, w: 6, h: 2 }],
    move: 'work',
  },
  // How fast the flame melts it, lent to the tuning panel at `rules.heat`.
  // And what of it is too thin to stand, at `rules.ice`, which is its own.
  knobs: { heat: HEAT, ice: ICE },
  // Only wet ice lays water, and so only wet ice is a source: dry ice takes none of the liquid's
  // sixteen sources, and gives nothing back.
  source: (def) => !!def.wet,
  events: { melt: '{x, y} ice is melting under the flame here, said a few times a second while it goes' },
  // What its builders learnt, of ice that water is sent through: ice some other source's water comes
  // to, let go where it is laid, with the ice standing (a store a tank pours onto, a fall that holds
  // a reservoir back). Ice that only drops its own meltwater, once, is a door, and what of that lies
  // still is lost once and is missed by nothing. Of the rest: melted, every column of it lets its
  // water go onto a floor that leads to a drain, or the water lies still and never comes back to be
  // sent again; and the water that stands on it is not so deep that a player standing there to burn
  // is floated (`look.floats()`, the game's own float).
  lint(def, level, look) {
    const ice = (cx, cy) => cellIn(def, cx, cy);
    const said = [];
    // A plug for the ember: it is held, and rock is over each column of the plug, so that only the ember reaches it.
    if (def.ember !== undefined && def.ember !== true) said.push(`the ice "${def.id}" says \`ember: ${JSON.stringify(def.ember) ?? String(def.ember)}\`, and a plug for the ember says \`ember: true\` or nothing`);
    if (def.ember === true) {
      const held = (level.assumes ?? []).includes('ember') || level.parts.some((p) => p.kind === 'upgrade' && p.gift === 'ember');
      if (!held) said.push(`the ice "${def.id}" is a plug for the ember, and the level neither assumes the ember nor has a plinth that gives it: no one can pass it`);
      const size = levelSize(level);
      const open = [];
      for (let tx = def.x; tx < def.x + def.w; tx++)
        for (let cx = tx * CPT; cx < (tx + 1) * CPT; cx++) {
          let top = def.y * CPT;
          while (top < (def.y + def.h) * CPT && !ice(cx, top)) top++;
          if (top >= (def.y + def.h) * CPT) continue;
          if (top === 0 || !(level.base[(top - 1) * size.gw + cx] & (SOLID_WATER | SOLID_PLAYER))) {
            open.push(tx);
            break;
          }
        }
      if (open.length) said.push(`the ice "${def.id}" is a plug for the ember, and the column at tile ${open[0]}, ${def.y} is open above it: a flame from above melts it with no gift at all; roof it with rock, or drop \`ember\``);
      // And it is cut from a floor: walking into it with the flame feathered takes about six seconds (a plug of three tiles by two, 6.1 s on the GPU), which is
      // more than a tank's hover, so a plug with nothing to stand on at either side of it (a corridor's mouth over a drop, twelve tiles up a wall) is cut from the air
      // and cannot be cut: a floor, or a shelf, in front of it.
      const floor = (tx) => (look.mask(tx * CPT + CPT / 2, (def.y + def.h) * CPT) & SOLID_PLAYER) !== 0;
      if (!floor(def.x - 1) && !floor(def.x + def.w))
        said.push(`the ice "${def.id}" is a plug for the ember, and nothing a player can stand on lies at either side of its foot, at tile ${def.x - 1} or ${def.x + def.w}, ${def.y + def.h}: it is cut by walking into it with the flame feathered, which takes about six seconds and more than a hover lasts; give it a floor, or a shelf, in front of it`);
    }
    const sent = look.sources().filter((s) => s.id !== def.id);
    const x0 = def.x * CPT;
    const x1 = (def.x + def.w) * CPT;
    const y0 = def.y * CPT;
    const y1 = (def.y + def.h) * CPT;
    // Whether a flood comes to a cell on top of the ice or beside it (water laid under it, as a basin
    // under a lid, is not sent through it), and whether to one on top of it.
    const meets = (f, top) => {
      for (let cy = y0 - 1; cy <= y1; cy++)
        for (let cx = x0 - 1; cx <= x1; cx++) {
          if (ice(cx, cy) || !f.seen(cx, cy)) continue;
          if (ice(cx, cy + 1) || (!top && (ice(cx - 1, cy) || ice(cx + 1, cy)))) return true;
        }
      return false;
    };
    const floods = sent.map((s) => ({ s, f: look.flood(s.from, ice) }));
    if (!floods.some(({ f }) => meets(f, false))) return said;
    // Each tile's column of it, let go from its lowest cell of ice.
    const dry = [];
    let lies = null;
    for (let tx = def.x; tx < def.x + def.w; tx++) {
      const cx = tx * CPT + CPT / 2;
      let cy = y1 - 1;
      while (cy >= y0 && !ice(cx, cy)) cy--;
      if (cy < y0) continue;
      const f = look.flood([[cx, cy]]);
      if (!f.drain) {
        dry.push(tx);
        lies ??= f.rest;
      }
    }
    if (dry.length)
      said.push(`the floor under the ice "${def.id}" leads its water to no drain from tile ${dry[0]} to ${dry.at(-1)}, ${def.y + def.h}: melted there, its water comes to lie still${lies ? ` at tile ${lies.x}, ${lies.y}` : ''} and never comes back to be sent again; lay grate over a drain under it, or steps of two tiles that fall to one`);
    // The water that comes to stand on it, all of it at once, filled up over it.
    const on = floods.filter(({ f }) => meets(f, true)).map(({ s }) => s);
    if (on.length) {
      const stood = look.stands(on.flatMap((s) => s.from), on.reduce((n, s) => n + s.holds, 0), ice);
      const floats = look.floats();
      let deep = { d: 0, tx: 0 };
      for (let tx = def.x; tx < def.x + def.w; tx++) {
        const d = stood.depth(tx * CPT + CPT / 2);
        if (d > deep.d) deep = { d, tx };
      }
      if (deep.d > floats)
        said.push(`the water of ${on.map((s) => `"${s.id}"`).join(' and ')} stands ${deep.d.toFixed(1)} pixels deep on the ice "${def.id}" at tile ${deep.tx}, ${def.y}, and a player standing in ${floats.toFixed(1)} is floated off the ice they are to burn: spread it wider, or pour less onto it`);
    }
    return said;
  },
  // Ice laid over the player's start, or in the rock, is refused by name: one would hold the
  // player inside it, and the other would put ice inside a wall.
  create(def, level) {
    const p = { ...def };
    const size = levelSize(level);
    const s = level.start;
    const x0 = Math.floor(s.x / CELL);
    const y0 = Math.floor(s.y / CELL);
    for (let cy = y0; cy < Math.ceil((s.y + T.playerH) / CELL); cy++)
      for (let cx = x0; cx < Math.ceil((s.x + T.playerW) / CELL); cx++)
        if (cellIn(def, cx, cy)) throw new Error(`level "${level.id}": the ice "${def.id}" is laid over the player's start`);
    for (let ty = def.y; ty < def.y + def.h; ty++)
      for (let tx = def.x; tx < def.x + def.w; tx++)
        if (tileIn(def, tx, ty) && level.base[ty * CPT * size.gw + tx * CPT] & (SOLID_WATER | SOLID_PLAYER)) throw new Error(`level "${level.id}": the ice "${def.id}" is laid in the rock at tile ${tx},${ty}`);
    p.f = iceField({ x: def.x * CPT, y: def.y * CPT, w: def.w * CPT, h: def.h * CPT }, (cx, cy) => cellIn(def, cx, cy), level.base, size);
    return p;
  },
  field: (p) => p.f,
  // While the flame is on it, where it is melting is said a few times a second; and where a sliver
  // of it is crumbling, as often. The slivers are found before the flame's step, while the mask
  // holds this field as it is.
  step(p, ctx) {
    const fell = crumble(p.f, ctx.solid, ctx.dt, ICE);
    const said = thaw(p.f, ctx.player, ctx.dt, ctx.kit.has('ember')) ?? fell;
    if (said) ctx.emit({ type: 'melt', x: said.x, y: said.y, id: p.id });
    p.out = p.f.total ? 1 - p.f.left / p.f.total : 1;
  },
  // Worked without the liquid, as tools/reach.mjs needs: melted, all of it.
  work(p) {
    meltAll(p.f);
    p.out = 1;
  },
  // Two particles a cell, which is resting density, each laid somewhere in its cell, so that the
  // water stands as still once it thaws as it did while it was frozen.
  lay(def, rnd, put) {
    if (!def.wet) return;
    const each = Math.max(1, Math.round(T.rest));
    for (let cy = def.y * CPT; cy < (def.y + def.h) * CPT; cy++)
      for (let cx = def.x * CPT; cx < (def.x + def.w) * CPT; cx++) {
        if (!cellIn(def, cx, cy)) continue;
        for (let n = 0; n < each; n++) put((cx + 0.15 + 0.7 * rnd()) * CELL, (cy + 0.15 + 0.7 * rnd()) * CELL);
      }
  },
  // Its water comes back as rain over its top, unless it is let go (`back: null`).
  inlet(def) {
    if (def.back === null) return null;
    const above = (def.back ?? 2) * TILE;
    return { x: def.x * TILE + 2, y: def.y * TILE - above, w: def.w * TILE - 4, h: Math.min(12, above - 2), vx: 0, vy: 0 };
  },
};
