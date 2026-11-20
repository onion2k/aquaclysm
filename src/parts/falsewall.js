// A false wall, at { x, y, w, h } in tiles: a place that is drawn as rock, with a way in that is a hatch and
// a nook behind it, until the player has been in it. It is a secret, and a secret is kept by the picture and
// by what the lights and the sparks are told (`hides`), and by nothing in the rule: it stops nothing, lets
// no water through that the level's own tiles did not, has no sensor, no source and no solid, and the
// player's way through it, and the proof's, is the way through any hatch. The level's tiles inside its box
// are what is there: a hatch two tiles tall at most for the way in, and the nook's air.
//
// It is found when the player's box first touches a cell of its box, and is found for the rest of the run.
// Its `out` is 0 until then and 1 after, and it says `wallFound` once. While it is not found `hides` is its
// box, so that nothing inside it gives light or throws sparks (`hiddenOf` in src/game.js gathers the boxes of
// every part that hides one, and src/lights.js and src/fx.js take nothing from inside any): a golden gem in the nook
// is a secret until the wall is found, and not a glow through the rock.
//
//   { kind: 'falsewall', id, x, y, w, h }
import { levelSize, TILE, CELL, CPT, EMPTY, HATCH, ROCK, DRAIN, SOLID_PLAYER } from '../levels/grid.js';
import { T } from '../tuning.js';
import { MAGNET } from './gem.js';

const near = { x: 0, y: 0, w: 0, h: 0 };

// How far inside its box a gem is to be, in pixels, on every side: the glints a gem throws up fly a few pixels from it
// (5, in src/effects/gem.js), and only what is inside the box is held back until it is found.
const INSET = 6;

const wrongWith = (def) => {
  const whole = (n) => Number.isInteger(n);
  if (![def.x, def.y, def.w, def.h].every(whole) || def.w < 1 || def.h < 1) return `the false wall "${def.id}" is a box of whole tiles, one or more across and down, from its x, y, w and h (it has ${def.x}, ${def.y}, ${def.w}, ${def.h})`;
  return null;
};

export default {
  // A made-up one, for the tools that build a level of every kind: a nook nine tiles wide and three tall in the
  // wall at the right of its room, a hatch two tall for its way in with a lintel of rock over it, and a gem in
  // it a good way from the room's air. Moved, it is found, which the drawing and the sparks follow.
  sample: {
    size: [14, 5],
    make: (r) => {
      const x = r.x + 5;
      const bottom = r.y + r.h - 1;
      r.fill(x, r.y, r.x + 13, bottom, ROCK);
      r.fill(x + 1, bottom - 1, r.x + 13, bottom, EMPTY);
      r.fill(x, bottom - 1, x, bottom, HATCH);
      return [
        { kind: 'falsewall', id: r.id('falsewall'), x, y: bottom - 2, w: 9, h: 3 },
        { kind: 'gem', id: r.id('nook'), x: (r.x + 12) * r.tile + 4, y: bottom * r.tile + 4 },
      ];
    },
    move: (w, k) => Object.assign(w, { found: k > 0, foundAt: k > 0 ? -100 : -1, out: k > 0 ? 1 : 0 }),
    quiet: (w) => Object.assign(w, { found: true, foundAt: -100, out: 1 }),
    lively: (w) => Object.assign(w, { found: false, foundAt: -1, out: 0 }),
  },
  events: {
    wallFound: '{x, y} the player first touched a false wall, at the middle of their body then',
  },
  // Refused by name: what makes no sense of one.
  create(def) {
    const bad = wrongWith(def);
    if (bad) throw new Error(bad);
    return { ...def, found: false, foundAt: -1 };
  },
  // What its builders learnt, as rules: it lies in the level; it has a way in, a hatch with open air beside it
  // outside the box; it holds no source of water and no drain; and a gem inside it is further from the open air
  // outside than the magnet reaches, or the magnet gives it away.
  lint(def, level, look) {
    const bad = wrongWith(def);
    if (bad) return [bad];
    const size = levelSize(level);
    const at = `the false wall "${def.id}" at tile ${def.x}, ${def.y}`;
    if (def.x < 0 || def.y < 0 || def.x + def.w > size.w || def.y + def.h > size.h) {
      return [`${at} (${def.w} by ${def.h} tiles) is not inside the level, which is ${size.w} by ${size.h} tiles: move it or make it smaller`];
    }
    const said = [];
    const inside = (tx, ty) => tx >= def.x && tx < def.x + def.w && ty >= def.y && ty < def.y + def.h;
    let way = false;
    for (let ty = def.y; ty < def.y + def.h && !way; ty++)
      for (let tx = def.x; tx < def.x + def.w && !way; tx++) {
        if (look.tile(tx, ty) !== HATCH) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!inside(tx + dx, ty + dy) && look.tile(tx + dx, ty + dy) === EMPTY) way = true;
      }
    if (!way) said.push(`${at} holds no way in: a hatch tile in its box with open air beside it outside the box, for a player to go in by (a hatch two tiles tall in its face, with the room's air in front of it)`);
    // No water in it: a source whose water is laid in its box, and a drain.
    const cells = [def.x * CPT, def.y * CPT, (def.x + def.w) * CPT, (def.y + def.h) * CPT];
    for (const s of look.sources()) {
      if (s.from.some(([cx, cy]) => cx >= cells[0] && cx < cells[2] && cy >= cells[1] && cy < cells[3])) said.push(`${at} holds the source "${s.id}": a false wall lets no water through, and a source in it would lay its water behind the cover; put it outside the box`);
    }
    drain: for (let cy = cells[1]; cy < cells[3]; cy++)
      for (let cx = cells[0]; cx < cells[2]; cx++)
        if (look.mask(cx, cy) & DRAIN) {
          said.push(`${at} holds a drain at tile ${Math.floor(cx / CPT)}, ${Math.floor(cy / CPT)}: water that came to it would be taken from behind the cover, and what shows of it is rock; put the drain outside the box`);
          break drain;
        }
    // A gem the magnet could draw out to a player standing outside, through the hatch, gives the wall away.
    const px = [def.x * TILE, def.y * TILE, (def.x + def.w) * TILE, (def.y + def.h) * TILE];
    for (const gem of level.parts.filter((p) => p.kind === 'gem' && Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= px[0] && p.x < px[2] && p.y >= px[1] && p.y < px[3])) {
      const reach = Math.ceil(MAGNET.reach / CELL) + 1;
      const gx = Math.floor(gem.x / CELL);
      const gy = Math.floor(gem.y / CELL);
      let least = Infinity;
      for (let cy = gy - reach; cy <= gy + reach; cy++)
        for (let cx = gx - reach; cx <= gx + reach; cx++) {
          const out = cx < cells[0] || cx >= cells[2] || cy < cells[1] || cy >= cells[3];
          if (!out || look.mask(cx, cy) & SOLID_PLAYER) continue;
          const dx = Math.max(cx * CELL - gem.x, 0, gem.x - (cx + 1) * CELL);
          const dy = Math.max(cy * CELL - gem.y, 0, gem.y - (cy + 1) * CELL);
          least = Math.min(least, Math.hypot(dx, dy));
        }
      const inset = Math.min(gem.x - px[0], px[2] - gem.x, gem.y - px[1], px[3] - gem.y);
      if (inset < INSET) said.push(`${at} holds the gem "${gem.id}", ${Math.round(inset)} pixels from the edge of its box, where a glint it throws can leave it (${INSET} is the least): sparks are held back only inside the box, so put the gem further in, or make the box bigger (the nook's floor and end wall belong in it)`);
      if (least < MAGNET.reach) said.push(`${at} holds the gem "${gem.id}", ${Math.round(least)} pixels from the open air outside it, which is within the magnet's reach (${MAGNET.reach}): with the magnet it would be drawn out through the hatch and give the wall away; put it further in`);
    }
    return said;
  },
  // Where the player touches it, in level pixels: any cell of its box.
  box(w) {
    near.x = w.x * TILE;
    near.y = w.y * TILE;
    near.w = w.w * TILE;
    near.h = w.h * TILE;
    return near;
  },
  touch(w, player, ctx) {
    if (w.found) return;
    w.found = true;
    w.foundAt = ctx.time;
    w.out = 1;
    ctx.emit({ type: 'wallFound', x: player.x + T.playerW / 2, y: player.y + T.playerH / 2, id: w.id });
  },
  // What is inside it gives no light and throws no sparks until it is found: its box, in level pixels, or null.
  hides: (w) => (w.found ? null : { x: w.x * TILE, y: w.y * TILE, w: w.w * TILE, h: w.h * TILE }),
};
