// Blocks the player sets down to turn the water: a handful of planks, a tile each, that stop the
// liquid and not the player. The player holds `count` of them, and a press of the placing control
// sets one in the tile under the middle of their body, where it stays: solid to the water and to
// nothing else, so they fly through their own blocks and take one back by flying over it. A level
// has at most one of this part, and says where it means blocks to be set (`plan`) so that the
// proof and the rules can see where the water goes there.
//
//   { kind: 'block', id, count, plan }
//
// `count` is how many the player has, 1 to `BLOCK.most`. `plan` is a list of groups of tiles
// [tx, ty], each group the blocks the level is built to have set at one time: a group is no bigger
// than `count`, and every tile of it is open air.
//
// A press is refused where anything is solid in any cell of the tile (rock, a hatch, a gate, ice,
// a crate, another block) and on a drain: it is said (`blockNo`) and nothing is spent. A block may
// be set in water: the liquid already moves out of the way of a solid that lands on it. With none
// in hand a press brings the oldest block that is set to the tile, so that no block left out of
// reach can make a level unfinishable.
//
// A block just set is not taken back, since the player stands in it: it is armed once their body
// has stopped touching it, and from then on a touch takes it back (`blockTaken`).
import { TILE, CPT, SOLID_WATER, SOLID_PLAYER, DRAIN } from '../levels/grid.js';
import { T } from '../tuning.js';

// Its numbers: how many blocks a level may give the player.
export const BLOCK = { most: 6 };

// The cells [cx, cy] of a tile.
function cellsOf(tx, ty) {
  const out = [];
  for (let cy = ty * CPT; cy < (ty + 1) * CPT; cy++) for (let cx = tx * CPT; cx < (tx + 1) * CPT; cx++) out.push([cx, cy]);
  return out;
}

const whole = (v) => Number.isInteger(v);

// What is wrong with an entry, said as a sentence, or null for none: asked when the game is made,
// and by `lint`, which is asked of a level that may not have been.
function wrongWith(def) {
  const name = `the block "${def.id}"`;
  if (!whole(def.count) || def.count < 1 || def.count > BLOCK.most) return `${name} has a count of ${JSON.stringify(def.count)}, and a level gives the player from 1 to ${BLOCK.most} blocks`;
  if (!Array.isArray(def.plan)) return `${name} has a plan that is not a list of groups of tiles`;
  for (const [g, group] of def.plan.entries()) {
    if (!Array.isArray(group)) return `${name} has a plan whose group ${g + 1} is not a list of tiles`;
    for (const t of group) if (!Array.isArray(t) || t.length !== 2 || !whole(t[0]) || !whole(t[1])) return `${name} has a plan whose group ${g + 1} has ${JSON.stringify(t)}, which is not a tile [tx, ty]`;
  }
  return null;
}

// The tile under the middle of the player's body.
const tileOf = (p) => [Math.floor((p.x + T.playerW / 2) / TILE), Math.floor((p.y + T.playerH / 2) / TILE)];

export default {
  // A made-up one, for the tools that build a level of every kind: a gap in the floor over a drain,
  // and beside it a row of tiles on the floor, six planned in all. The player starts with all six in
  // hand; moved, every one is set, which is the most blocks a level may have out at once.
  sample: {
    size: [10, 5],
    one: true,
    make: (r) => {
      // The floor has a gap one tile wide, three in from the left, and a drain under it.
      r.fill(r.x + 3, r.y + r.h, r.x + 3, r.y + r.h, 0);
      r.drain(r.x + 3, r.x + 3, r.y + r.h + 1);
      const plan = [[r.x + 3, r.y + r.h], ...[4, 5, 6, 7, 8].map((i) => [r.x + i, r.y + r.h - 1])];
      return [{ kind: 'block', id: r.id('block'), count: BLOCK.most, plan: [plan] }];
    },
    move: (b, k) => {
      b.set = k > 0 ? b.plan.flat().slice(0, b.count).map(([tx, ty], i) => ({ tx, ty, at: i, armed: true })) : [];
    },
  },
  events: {
    blockSet: '{x, y, left} a block was set down in the tile at x, y, or the oldest was brought there with none in hand; `left` are still in hand',
    blockTaken: '{x, y, left} the player flew through a block they had set and took it back; `left` are in hand now',
    blockNo: '{x, y, left} a press was refused where it could set no block: the tile at x, y is solid or a drain',
  },
  knobs: { block: BLOCK },
  // Refused by name before there is a game to be wrong in.
  create(def, level) {
    const wrong = wrongWith(def);
    if (wrong) throw new Error(wrong);
    return { count: def.count, plan: def.plan, set: [], held: false, base: level.base };
  },
  // A level has one: the control is the player's and there is one count of blocks in hand.
  begin(game) {
    const mine = game.parts.filter((p) => p.kind === 'block');
    if (mine.length > 1) throw new Error(`a level has one block part, and this one has ${mine.length}: ${mine.map((p) => `"${p.id}"`).join(', ')}`);
  },
  // Every cell of every tile in the plan, which is where the level means the water to be stopped.
  stops: (def) => (wrongWith(def) ? [] : def.plan.flat().flatMap(([tx, ty]) => cellsOf(tx, ty))),
  lint(def, level, look) {
    const said = [];
    const bad = wrongWith(def);
    if (bad) return [`${bad}: give it a count and a plan`];
    def.plan.forEach((group, g) => {
      if (group.length > def.count) said.push(`the block "${def.id}" plans ${group.length} blocks set at once in its group ${g + 1}, and the player has ${def.count}: plan no more than ${def.count} to a group, or give it a bigger count`);
      for (const [tx, ty] of group) {
        const shut = cellsOf(tx, ty).find(([cx, cy]) => look.mask(cx, cy) & (SOLID_WATER | SOLID_PLAYER | DRAIN));
        if (shut) said.push(`the block "${def.id}" plans a block at tile ${tx}, ${ty}, which is not open air (something solid or a drain is there): a press is refused there, so plan it in open air`);
      }
    });
    return said;
  },
  step(b, ctx) {
    // It wants its control shown for as long as it is there.
    ctx.want('place', true);
    const on = !!ctx.input.place;
    const press = on && !b.held;
    b.held = on;
    if (!press) return;
    const [tx, ty] = tileOf(ctx.player);
    const x = tx * TILE + TILE / 2;
    const y = ty * TILE + TILE / 2;
    const left = () => b.count - b.set.length;
    let shut = tx < 0 || ty < 0 || tx >= ctx.size.w || ty >= ctx.size.h;
    // Any cell of the tile solid to anything, or a drain, refuses the press. A block that is to
    // be brought is solid where it is, which is not this tile unless it is, and then it is refused.
    for (let i = 0; !shut && i < CPT * CPT; i++) {
      const cx = tx * CPT + (i % CPT);
      const cy = ty * CPT + Math.floor(i / CPT);
      if (ctx.solid(cx, cy) || b.base[cy * ctx.size.gw + cx] & DRAIN) shut = true;
    }
    if (shut || (left() <= 0 && !b.set.length)) return void ctx.emit({ type: 'blockNo', x, y, left: left(), id: b.id });
    // With none in hand, the oldest comes to here: it is lifted from where it is and set again.
    if (left() <= 0) b.set.shift();
    b.set.push({ tx, ty, at: ctx.time, armed: false });
    ctx.emit({ type: 'blockSet', x, y, left: left(), id: b.id });
  },
  // Once the player has moved: a block they have left is armed, and an armed one they touch is
  // taken back.
  after(b, ctx) {
    for (let i = 0; i < b.set.length; i++) {
      const s = b.set[i];
      const near = ctx.touching({ x: s.tx * TILE, y: s.ty * TILE, w: TILE, h: TILE });
      if (!s.armed) {
        if (!near) s.armed = true;
        continue;
      }
      if (!near) continue;
      b.set.splice(i--, 1);
      ctx.emit({ type: 'blockTaken', x: s.tx * TILE + TILE / 2, y: s.ty * TILE + TILE / 2, left: b.count - b.set.length, id: b.id });
    }
  },
  // Stops the water and not the player.
  solids(b, put) {
    for (const s of b.set) put(s.tx * CPT, s.ty * CPT, CPT, CPT, SOLID_WATER);
  },
  // A block stops no player, so the proof has nothing to work: it is left as it is.
  work: () => ({}),
};
