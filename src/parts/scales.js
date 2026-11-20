// A pair of scales: two pans hung from a beam on a pivot. Water in a pan weighs it down and the
// other pan rises by as much. Unlike a bucket, which sinks once and stays, the scales answer the
// water in them all the time: a platform is raised by filling the far pan and brought down by
// letting that water out. Its `out` is the tilt, from 0 (the left pan fully down) to 1 (the right
// pan fully down), a half when level.
//
//   { kind: 'scales', id, x, y, arm, pan: { w, h }, travel, need?, leak?, heavy? }
//
// In tiles: the pivot at { x, y }; each pan hung `arm` tiles to either side of it, its rim
// `HANG` (three) tiles under the pivot when level; each an open-topped vessel `w` wide and `h` deep
// inside, with walls and a floor a tile thick; each moves `travel` tiles up or down from level.
// The tilt goes with the difference between the water in the pans, full when one holds `need`
// particles more than the other (`T.scalesNeed` if the entry says none). `leak` names a pan,
// 'left', 'right' or 'both', whose floor has a grate in its middle that lets its water out slowly.
// `heavy` names the pan the level means to be filled, which is how `work` puts them for the proof.
//
// A pan is solid to the player and to the water, so the player stands on its rim and its floor and
// is carried. It moves at a steady speed towards where the water says, a cell at a time as it is
// stamped, and never jumps. A pan coming down onto the player waits, as a lift does; a pan going up
// lifts what stands on it, and waits under a ceiling that would leave a rider no room.
import { TILE, CELL, CPT, levelSize, SOLID_WATER, SOLID_PLAYER } from '../levels/grid.js';
import { T } from '../tuning.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const SIDES = ['left', 'right'];
const overlaps = (p, x, y, w, h) => p.x < x + w && p.x + T.playerW > x && p.y < y + h && p.y + T.playerH > y;

// How far under the pivot a pan's rim hangs when level, in tiles: the chain from the beam's end to
// the pan's hanger. It is the shape of the thing, not its feel, so it is not in the tuning.
export const HANG = 3;

// Where the pans hang, in tiles, from the entry: each pan's outside's left column and its rim's row
// when level. Worked out once, as the part is made, and kept on it.
function hangOf(def) {
  const outer = def.pan.w + 2;
  const left = def.x - def.arm - Math.floor(outer / 2);
  const right = def.x + def.arm - Math.floor(outer / 2);
  const rim = def.y + HANG;
  return [
    { x: left, rim },
    { x: right, rim },
  ];
}

// How far a pan is down from level, in level pixels on a cell: the left pan by `dy`, the right by -dy.
const dropOf = (s, i) => (i === 0 ? s.dy : -s.dy);
// The top of a pan's outside, in cells, where it is now or `dy` from level.
const topOf = (s, i, dy = s.dy) => s.pans[i].rim * CPT + (i === 0 ? dy : -dy) / CELL;
// A pan's inside, in cells, [x0, y0, x1, y1]: where its water is counted. Not its bottom row of
// cells: water stands a film a cell deep on a floor that no leak takes and that never dries, so a
// pan emptied by its leak would weigh its film for ever and never come back to level.
const insideOf = (s, i, dy = s.dy) => {
  const x0 = (s.pans[i].x + 1) * CPT;
  const y0 = topOf(s, i, dy);
  return [x0, y0, x0 + s.pan.w * CPT, y0 + s.pan.h * CPT - 1];
};
// What a pan's water may weigh and still be lifted a cell at a time: `T.scalesDry` rows of its
// floor's cells at rest. So little water, shallow under a pan's walls, is not thrown out of it, and
// a pan its leak has all but emptied comes the last of the way to level and not a stride short.
const filmOf = (s) => s.pan.w * CPT * T.rest * T.scalesDry;
// A pan's solid boxes, in cells, { x, y, w, h, flags }: its two walls and its floor, the floor in
// three where it leaks, the middle a grate that stops the player and lets the water through.
function boxesOf(s, i, dy = s.dy) {
  const x = s.pans[i].x * CPT;
  const y = topOf(s, i, dy);
  const w = (s.pan.w + 2) * CPT;
  const h = (s.pan.h + 1) * CPT;
  const solid = SOLID_WATER | SOLID_PLAYER;
  const floor = y + h - CPT;
  const out = [
    { x, y, w: CPT, h, flags: solid },
    { x: x + w - CPT, y, w: CPT, h, flags: solid },
  ];
  if (!s.pans[i].leak) out.push({ x: x + CPT, y: floor, w: w - 2 * CPT, h: CPT, flags: solid });
  else {
    const g = Math.max(1, Math.min(s.pan.w * CPT - 2, Math.round(T.scalesGrate)));
    const g0 = x + CPT + Math.floor((s.pan.w * CPT - g) / 2);
    out.push({ x: x + CPT, y: floor, w: g0 - x - CPT, h: CPT, flags: solid });
    out.push({ x: g0, y: floor, w: g, h: CPT, flags: SOLID_PLAYER });
    out.push({ x: g0 + g, y: floor, w: x + w - CPT - g0 - g, h: CPT, flags: solid });
  }
  return out;
}

// Whether the player stands on a pan: on the ground, over it, their feet on its rim or on its floor.
function standsOn(s, i, p) {
  if (!p.onGround) return false;
  const x = s.pans[i].x * TILE;
  const w = (s.pan.w + 2) * TILE;
  if (!(p.x < x + w && p.x + T.playerW > x)) return false;
  const top = topOf(s, i) * CELL;
  const feet = p.y + T.playerH;
  return Math.abs(feet - top) < 1 || Math.abs(feet - (top + s.pan.h * TILE)) < 1;
}

// The tilt that the weights say, from 0 (the left pan fully down) to 1, a half when they are even.
export const tiltOf = (left, right, need) => clamp(0.5 - (left - right) / (2 * need), 0, 1);
// How far the left pan is down from level at a tilt, in level pixels, on a cell.
export const dropAt = (travel, tilt) => Math.round(((1 - 2 * tilt) * travel * TILE) / CELL) * CELL;

// The part, from its entry: refused by name where the entry makes no sense.
function create(def, level) {
  const name = `level "${level?.id ?? 'unnamed'}": the scales "${def.id}"`;
  for (const key of ['x', 'y']) if (!Number.isInteger(def[key])) throw new Error(`${name} have a pivot at ${key} ${said(def[key])}, and a pivot is at whole tiles`);
  if (!whole(def.arm)) throw new Error(`${name} have an arm of ${said(def.arm)}, and an arm is a whole number of tiles, one or more`);
  if (!def.pan || !whole(def.pan.w) || !whole(def.pan.h)) throw new Error(`${name} have pans of ${said(def.pan)}, and a pan is { w, h }, each a whole number of tiles, one or more`);
  if (!whole(def.travel)) throw new Error(`${name} have a travel of ${said(def.travel)}, and travel is a whole number of tiles, one or more`);
  if (def.travel >= def.arm) throw new Error(`${name} have a travel of ${def.travel} tiles on an arm of ${def.arm}: a beam cannot lift its end as far as it is long; give it a longer arm or less travel`);
  if (def.need !== undefined && !(typeof def.need === 'number' && Number.isFinite(def.need) && def.need > 0)) throw new Error(`${name} need ${said(def.need)} particles, and a need is a positive number`);
  if (def.leak !== undefined && !['left', 'right', 'both'].includes(def.leak)) throw new Error(`${name} leak from ${said(def.leak)}, which is no pan: a leak is 'left', 'right' or 'both'`);
  if (def.heavy !== undefined && !SIDES.includes(def.heavy)) throw new Error(`${name} are to be filled on ${said(def.heavy)}, which is no pan: heavy is 'left' or 'right'`);
  const pans = hangOf(def);
  const [l, r] = pans;
  const outer = def.pan.w + 2;
  if (l.x + outer - 1 >= r.x) throw new Error(`${name} have pans that overlap each other, from tile ${r.x} to ${l.x + outer - 1}: give them a longer arm or narrower pans`);
  if (l.x + outer - 1 >= def.x || r.x <= def.x) throw new Error(`${name} have a pan over the pivot at tile ${def.x}: a pan ${outer} tiles wide outside on an arm of ${def.arm} reaches it; give them a longer arm or narrower pans`);
  // Where each pan sweeps, from its highest to its lowest, must be open: a pan is never stamped
  // into the level's own rock.
  const base = level?.base;
  const size = levelSize(level);
  for (const [i, p] of pans.entries()) {
    const x0 = p.x * CPT;
    const y0 = (p.rim - def.travel) * CPT;
    const x1 = (p.x + outer) * CPT;
    const y1 = (p.rim + def.pan.h + 1 + def.travel) * CPT;
    if (x0 < 0 || y0 < 0 || x1 > size.gw || y1 > size.gh) throw new Error(`${name} swing their ${SIDES[i]} pan off the level, between tile ${p.x}, ${p.rim - def.travel} and ${p.x + outer - 1}, ${p.rim + def.pan.h + def.travel}`);
    if (!base) continue;
    for (let cy = y0; cy < y1; cy++)
      for (let cx = x0; cx < x1; cx++)
        if (base[cy * size.gw + cx] & (SOLID_WATER | SOLID_PLAYER))
          throw new Error(`${name} swing their ${SIDES[i]} pan into rock at tile ${Math.floor(cx / CPT)}, ${Math.floor(cy / CPT)}: it sweeps from row ${p.rim - def.travel} to row ${p.rim + def.pan.h + def.travel} over tiles ${p.x} to ${p.x + outer - 1}; clear that, or give it less travel`);
  }
  for (const [i, p] of pans.entries()) p.leak = def.leak === 'both' || def.leak === SIDES[i];
  return {
    ...def,
    pans,
    // The tilt it is at, the tilt the weights say (smoothed), and how far the left pan is down
    // from level on a cell, which is where both pans are stamped.
    tilt: 0.5,
    aim: 0.5,
    dy: 0,
    // Whether it has set off towards where the weights say and not yet got there; how far it has
    // gone since it last creaked; and the weights last read, left and right, in particles.
    moving: false,
    creak: 0,
    weight: [0, 0],
    out: 0.5,
  };
}

const said = (v) => (typeof v === 'string' ? `"${v}"` : JSON.stringify(v) ?? String(v));
const whole = (v) => Number.isInteger(v) && v > 0;

export default {
  // A made-up one, for the tools that build a level of every kind: a small pair in a room of its
  // own, pans of four tiles by three, two tiles of travel. Moved, the left pan is down.
  sample: {
    size: [22, 15],
    make: (r) => [{ kind: 'scales', id: r.id('scales'), x: r.x + 11, y: r.y + 3, arm: 7, pan: { w: 4, h: 3 }, travel: 2, heavy: 'left' }],
    move: (s, k) => {
      const tilt = 0.5 - k / 2;
      Object.assign(s, { tilt, aim: tilt, dy: dropAt(s.travel, tilt), out: tilt });
    },
  },
  events: {
    scalesCreak: '{x, y} the beam creaked as the scales moved, said at the pivot every few pixels of travel',
    scalesStop: '{x, y, side} a pan came down onto its stop, the left (0) or the right (1), said under that pan',
  },
  // What its builders learnt. The pan the level means to fill (`heavy`, or either if it says none)
  // is fed: some source's water, let go, comes into it. It needs no more than that water holds, nor
  // than the pan holds at rest. A pan coming down to its lowest does not shut a way that runs under
  // it, open to both sides along the floor beneath, where at level a player walks under it. And a
  // leaking pan's water, let go under its grate, finds a drain, or it lies where it falls and is
  // never weighed again.
  lint(def, level, look) {
    const out = [];
    let s;
    try {
      s = create(def, level);
    } catch {
      return out;
    }
    const at = `the scales "${s.id}" at tile ${s.x}, ${s.y}`;
    const need = s.need ?? T.scalesNeed;
    const heavy = s.heavy ? [SIDES.indexOf(s.heavy)] : [0, 1];
    const fed = heavy.map((i) => ({ i, f: look.feeds(insideOf(s, i, 0)) }));
    const some = fed.filter((x) => x.f.sources.length);
    if (!some.length) out.push(`${at} have ${s.heavy ? `their ${s.heavy} pan, the one to be filled,` : 'pans that'} fed by nothing: no source's water, let go, comes into ${s.heavy ? 'it' : 'either'}; put a tank's mouth over it, or lead water to it`);
    else {
      const best = some.reduce((a, b) => (b.f.holds > a.f.holds ? b : a));
      const holds = s.pan.w * s.pan.h * CPT * CPT * T.rest;
      const by = best.f.sources.map((x) => `"${x.id}"`).join(' and ');
      if (need > best.f.holds) out.push(`${at} need ${need} particles more in their ${SIDES[best.i]} pan than in the other, and what feeds it (${by}) holds ${best.f.holds}: give them a smaller \`need\`, or a bigger tank`);
      else if (need > holds) out.push(`${at} need ${need} particles more in their ${SIDES[best.i]} pan than in the other, and the pan holds ${holds} at rest: give them a smaller \`need\`, or a bigger pan`);
    }
    const outer = s.pan.w + 2;
    for (const [i, p] of s.pans.entries()) {
      // The floor under the pan's middle, and the space over it at level and at the pan's lowest.
      const mid = p.x + Math.floor(outer / 2);
      const under = p.rim + s.pan.h + 1;
      let floor = under + s.travel;
      while (floor < under + 64 && look.tile(mid, floor) === 0) floor++;
      const room = (floor - under) * TILE;
      const low = (floor - under - s.travel) * TILE;
      const open = (tx) => look.tile(tx, floor - 1) === 0 && look.tile(tx, floor - 2) === 0 && look.tile(tx, floor) !== 0;
      if (room >= T.playerH + CELL && low < T.playerH + CELL && open(p.x - 1) && open(p.x - 2) && open(p.x + outer) && open(p.x + outer + 1))
        out.push(`${at} bring their ${SIDES[i]} pan down to ${low} pixels over the floor at row ${floor}, and a way runs under it there, from tile ${p.x - 1} to ${p.x + outer}, that a player walks at level: at its lowest it shuts that way; give them less travel, or lower the floor under it`);
      // A pan raised to a roof is a box a player can be sealed in: one who comes down onto it as it rises sits in it, under whatever is above (a block in
      // a gap over it), and can leave only by what they can fly through. Two tiles, a player's height and more, are left clear over its walls at its highest.
      const top = p.rim - s.travel;
      const shut = [p.x, p.x + outer - 1].find((tx) => [1, 2].some((k) => look.mask(tx * CPT, (top - k) * CPT) & SOLID_PLAYER));
      if (shut !== undefined) out.push(`${at} raise their ${SIDES[i]} pan to row ${top}, and tile ${shut} over its wall is solid within two tiles of it: a player who comes down onto it as it rises is sealed in it; leave two tiles clear over the pan at its highest, or give it less travel`);
      if (!p.leak) continue;
      const g = Math.round(T.scalesGrate);
      const gx = (p.x + 1) * CPT + Math.floor((s.pan.w * CPT - g) / 2);
      const f = look.flood([[gx, under * CPT]]);
      if (!f.drain) out.push(`${at} leak from their ${SIDES[i]} pan, and what leaks from it falls about tile ${Math.floor(gx / CPT)}, ${under} to no drain: it would lie where it lands and never come back to be weighed again; put a drain under the pan`);
    }
    return out;
  },
  create,
  // Each pan's inside, which moves with it, so it is always the water in the pan that is counted.
  probes: (s) => [insideOf(s, 0), insideOf(s, 1)],
  // Water frozen in a pan weighs what it did, though no sensor counts a frozen particle: each cell
  // of ice in its inside is a resting cell of water. The player standing on a pan weighs a little.
  step(s, ctx) {
    const p = ctx.player;
    const need = s.need ?? T.scalesNeed;
    for (let i = 0; i < 2; i++) s.weight[i] = ctx.readings[i][0] + ctx.ice(insideOf(s, i)) * T.rest + (standsOn(s, i, p) ? T.scalesPlayer : 0);
    const read = tiltOf(s.weight[0], s.weight[1], need);
    s.aim += (read - s.aim) * Math.min(1, ctx.dt / T.scalesSmooth);
    // The stops are steady readings, so the last hair of the way to either is taken at once.
    const ended = read === 0 || read === 1;
    if (ended && Math.abs(read - s.aim) < 0.002) s.aim = read;
    const span = 2 * s.travel * TILE;
    const off = (s.aim - s.tilt) * span;
    // Once it has set off it goes all the way to where the weights then say; still, it stays where
    // it is while it is within `T.scalesSlack` pixels of there, so a late and flickering count does
    // not shake it. A pan with water in it is lifted only in strides of `T.scalesStride` pixels or
    // more, at full speed: each cell a floor rises into water puts that water a cell higher at once
    // (the liquid's own rule for a solid that moves onto it), and lifted slowly, a cell at a time
    // as the weights creep, the water is thrown up out of the pan (see tools/kinds/scales/liquid.mjs).
    const rising = s.weight[off > 0 ? 0 : 1] - (standsOn(s, off > 0 ? 0 : 1, p) ? T.scalesPlayer : 0);
    const slack = ended ? 0 : rising > filmOf(s) ? T.scalesStride : T.scalesSlack;
    if (!s.moving && Math.abs(off) <= slack) return;
    s.moving = true;
    const stepBy = (T.scalesSpeed * ctx.dt) / span;
    const next = off > 0 ? Math.min(s.aim, s.tilt + stepBy) : Math.max(s.aim, s.tilt - stepBy);
    const dy = dropAt(s.travel, next);
    if (dy !== s.dy) {
      // A pan coming down does not come down onto the player; a pan going up lifts them only if
      // they have room over their head. Either way it waits where it is, both pans with it, still
      // meaning to go, until they have moved.
      for (let i = 0; i < 2; i++) {
        const down = dropOf(s, i) < (i === 0 ? dy : -dy);
        for (const b of boxesOf(s, i, dy)) {
          if (!overlaps(p, b.x * CELL, b.y * CELL, b.w * CELL, b.h * CELL)) continue;
          if (down || !ctx.fits(p.x, b.y * CELL - T.playerH)) return;
        }
      }
    }
    const was = s.tilt;
    s.tilt = next;
    s.creak += Math.abs(dy - s.dy);
    s.dy = dy;
    s.moving = next !== s.aim;
    s.out = s.tilt;
    const px = s.x * TILE + TILE / 2;
    const py = s.y * TILE + TILE / 2;
    if (s.creak >= T.scalesCreak) {
      s.creak = 0;
      ctx.emit({ type: 'scalesCreak', x: px, y: py, id: s.id });
    }
    // Said under the pan that has come down onto its stop, so it is answered there.
    if ((s.tilt === 0 || s.tilt === 1) && was !== s.tilt) {
      const i = s.tilt === 0 ? 0 : 1;
      ctx.emit({ type: 'scalesStop', x: (s.pans[i].x + (s.pan.w + 2) / 2) * TILE, y: (topOf(s, i) + (s.pan.h + 1) * CPT) * CELL, side: i, id: s.id });
    }
  },
  solids(s, put) {
    for (let i = 0; i < 2; i++) for (const b of boxesOf(s, i)) put(b.x, b.y, b.w, b.h, b.flags);
  },
  // Worked without the liquid, as tools/reach.mjs needs: the pan the level means to fill is down
  // and the other up, all the way, its box reading half as much again as the need, so that the
  // player standing on the light pan does not stir it.
  work(s) {
    if (!s.heavy) return {};
    const tilt = s.heavy === 'left' ? 0 : 1;
    Object.assign(s, { tilt, aim: tilt, dy: dropAt(s.travel, tilt), moving: false, out: tilt });
    const full = [(s.need ?? T.scalesNeed) * 1.5, 0, 0];
    const none = [0, 0, 0];
    return { readings: tilt === 0 ? [full, none] : [none, full] };
  },
};
