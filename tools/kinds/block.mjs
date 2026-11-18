// The block's own check, in Node, in the made-up levels of tools/kinds/block/level.js: a press sets a
// block `BLOCK.tiles` tiles square centred on the middle of the player's body, so a body inside a gap of
// that size fills exactly it and one standing on a floor sets a block resting on it; holding the control
// sets no more; a block stops the water and nothing of the player (their path with blocks set is, step for
// step, their path without); it is armed once the player has left it and taken back when they return, and
// not before; a press where a cell of the square is solid, on a drain, off the level or over a block is
// refused and nothing is spent; with none in hand the oldest comes; a game kept and put back, and a game
// begun again, have the blocks they had; the cells a plan names are what `stops` gives, and the level's
// flood goes where the plan means the water to go; the size is one number; what makes no sense of one is
// refused by name; the game wants its control shown only where there is a block; and its picture and sample
// are what the tools draw. The same on the page with the real liquid is tools/kinds/block/liquid.mjs.
//
//   node tools/kinds/block.mjs
import '../steady.mjs';
import { createGame, snapshot, restore, hits, listEvents } from '../../src/game.js';
import { TILE, CPT, SOLID_WATER, GW } from '../../src/levels/grid.js';
import { makeLook } from '../../src/levels/index.js';
import * as KINDS from '../../src/parts/index.js';
import BLOCK_KIND, { BLOCK } from '../../src/parts/block.js';
import PICTURE from '../../src/pictures/block.js';
import EFFECT from '../../src/effects/block.js';
import { T } from '../../src/tuning.js';
import { twoOfEverything } from './samples.js';
import { check, done, play } from './routing/kit.mjs';
import { room, gap, GAP, BUCKET, FLOOR, REFUSE } from './block/level.js';

const N = BLOCK.tiles;
const built = (entry, change = (parts) => parts) => ({ id: entry.id, ...entry.build(), parts: change(entry.build().parts) });
const left = (s) => s.g.byId.blocks.count - s.g.byId.blocks.set.length;
// The player with the middle of their body at the corner of tiles (cx, cy): the corner a square of tiles has its centre on.
const at = (g, cx, cy, dx = 0) => Object.assign(g.player, { x: cx * TILE - T.playerW / 2 + dx, y: cy * TILE - T.playerH / 2, vx: 0, vy: 0, onGround: false });
// The player standing on the floor, the middle of their body at the corner a block with its left tile `tx` is centred on.
const stand = (g, tx) => Object.assign(g.player, { x: (tx + N / 2) * TILE - T.playerW / 2, y: FLOOR * TILE - T.playerH, vx: 0, vy: 0, onGround: true });
const rowOfBlock = FLOOR - N;
// The distinct values of the mask over the N by N tiles at (tx, ty).
const maskOfBlock = (g, tx, ty) => {
  const seen = new Set();
  for (let cy = ty * CPT; cy < (ty + N) * CPT; cy++) for (let cx = tx * CPT; cx < (tx + N) * CPT; cx++) seen.add(g.mask[cy * GW + cx]);
  return [...seen];
};
const tick = (s, input = {}) => {
  s.step(input);
  return s.g.events;
};
// A press and its release: the control down for a step, then up.
const press = (s) => {
  const said = [...tick(s, { place: true })];
  tick(s, {});
  return said;
};
const only = (list, type) => list.filter((e) => e.type === type);
const middle = (tx, ty) => [(tx + N / 2) * TILE, (ty + N / 2) * TILE];

console.log(`-- a press sets a block, ${N} tiles square, where the player is`);
{
  check('a block is two tiles square, sixteen pixels, the size of a hole the body can fly into', N === 2 && BLOCK.tiles * TILE === 16 && 16 > T.playerW && 16 > T.playerH);
  const s = play(built(room));
  stand(s.g, 20);
  const said = press(s);
  const b = s.g.byId.blocks;
  check('a press with the body standing on the floor sets a block resting on it, the middle of the body its centre', b.set.length === 1 && b.set[0].tx === 20 && b.set[0].ty === rowOfBlock, JSON.stringify(b.set));
  const e = only(said, 'blockSet')[0];
  check('and says so, where, with one left in hand', !!e && e.x === middle(20, rowOfBlock)[0] && e.y === middle(20, rowOfBlock)[1] && e.left === 1 && e.id === 'blocks', JSON.stringify(e));
  check('all of its square is solid to the water and not to the player', maskOfBlock(s.g, 20, rowOfBlock).join() === String(SOLID_WATER) && !hits(s.g, s.g.player.x, s.g.player.y), maskOfBlock(s.g, 20, rowOfBlock).join());
  check('and the tiles round it are as they were', maskOfBlock(s.g, 18, rowOfBlock).join() === '0' && maskOfBlock(s.g, 22, rowOfBlock).join() === '0' && s.g.mask[(rowOfBlock - 1) * CPT * GW + 20 * CPT] === 0);
  const t = play(built(room));
  stand(t.g, 26);
  t.run(40, { place: true });
  check('the control held down sets one block, and not one a step', t.g.byId.blocks.set.length === 1 && t.said.filter((e) => e.type === 'blockSet').length === 1 && t.said.filter((e) => e.type === 'blockNo').length === 0, `${t.g.byId.blocks.set.length} set`);
  // Wherever in a two-tile gap the body is, the block fills exactly the gap: the middle of the body within four pixels of the gap's middle.
  const spots = [-3.9, -2, 0, 2, 3.9].map((dx) => {
    const u = play(built(gap));
    at(u.g, GAP.x + N / 2, GAP.y + N / 2, dx);
    press(u);
    return u.g.byId.blocks.set.map((x) => `${x.tx},${x.ty}`).join();
  });
  check('a body anywhere in a gap of the block\'s size, its middle within four pixels of the gap\'s, fills exactly that gap', spots.every((x) => x === `${GAP.x},${GAP.y}`), spots.join(' | '));
  const air = play(built(room));
  at(air.g, 30, 40);
  press(air);
  check('a body in the air sets a block in the air', air.g.byId.blocks.set[0]?.tx === 29 && air.g.byId.blocks.set[0]?.ty === 39, JSON.stringify(air.g.byId.blocks.set));
}

console.log('-- a block stops the water and nothing of the player');
{
  const walk = (i) => ({ right: i < 220, left: i >= 220, jet: i % 90 > 70, place: i % 14 < 2 });
  const withBlocks = play(built(room));
  const without = play(built(room));
  let same = 0;
  let differ = null;
  for (let i = 0; i < 440; i++) {
    withBlocks.step(walk(i));
    without.step({ ...walk(i), place: false });
    if (JSON.stringify(withBlocks.g.player) === JSON.stringify(without.g.player)) same++;
    else differ ??= `step ${i}: ${JSON.stringify(withBlocks.g.player)} against ${JSON.stringify(without.g.player)}`;
  }
  const sets = withBlocks.said.filter((e) => e.type === 'blockSet').length;
  const taken = withBlocks.said.filter((e) => e.type === 'blockTaken').length;
  const no = withBlocks.said.filter((e) => e.type === 'blockNo').length;
  check('a walk there and back, with blocks set and taken on the way, is step for step the walk without', same === 440 && !differ, differ ?? `${same} steps alike`);
  check('and that walk set blocks, took them back, and was refused', sets >= 3 && taken >= 1 && no >= 1, `${sets} set, ${taken} taken, ${no} refused`);
  const s = play(built(room));
  stand(s.g, 20);
  press(s);
  let held = 0;
  for (let i = 0; i < 30; i++) {
    tick(s, { right: true });
    if (hits(s.g, s.g.player.x, s.g.player.y)) held++;
  }
  check('the body is never inside anything of a block', held === 0);
}

console.log('-- armed once left, taken when the player comes back');
{
  const s = play(built(room));
  stand(s.g, 20);
  press(s);
  const b = s.g.byId.blocks;
  s.run(90);
  check('standing in a block just set, it is not taken, and not armed', b.set.length === 1 && b.set[0].armed === false && s.said.every((e) => e.type !== 'blockTaken'), `${b.set.length} set`);
  let armedWhileTouching = false;
  let clear = -1;
  const box = { x: 20 * TILE, y: rowOfBlock * TILE, w: N * TILE, h: N * TILE };
  for (let i = 0; i < 60; i++) {
    tick(s, { right: true });
    const p = s.g.player;
    const touching = p.x < box.x + box.w && p.x + T.playerW > box.x && p.y < box.y + box.h && p.y + T.playerH > box.y;
    if (b.set[0].armed && touching) armedWhileTouching = true;
    if (!touching && clear < 0) clear = i;
  }
  check('walking out of it, it is armed only when the body is clear of it', b.set.length === 1 && b.set[0].armed && !armedWhileTouching && clear > 0, `clear after ${clear} steps`);
  let taken = null;
  for (let i = 0; i < 80 && !taken; i++) taken = only(tick(s, { left: true }), 'blockTaken')[0];
  check('walking back into it takes it back, said where, with both in hand', !!taken && b.set.length === 0 && taken.x === middle(20, rowOfBlock)[0] && taken.y === middle(20, rowOfBlock)[1] && taken.left === 2, JSON.stringify(taken));
  tick(s);
  check('and its square is as it was, from the next step', maskOfBlock(s.g, 20, rowOfBlock).join() === '0');
  const f = play(built(room));
  stand(f.g, 20);
  press(f);
  f.run(30, { right: true });
  Object.assign(f.g.player, { x: 14 * TILE, y: FLOOR * TILE - T.playerH - 10, vx: 0, vy: 0, onGround: false });
  let over = false;
  for (let i = 0; i < 90 && !over; i++) {
    f.step({ right: true });
    over = f.g.byId.blocks.set.length === 0;
  }
  check('flying through a block they left takes it back too', over);
}

console.log('-- refused where nothing can be set, and nothing is spent');
{
  const refused = (name, put) => {
    const s = play(built(room));
    put(s.g);
    const before = JSON.stringify(s.g.byId.blocks.set);
    const said = press(s);
    const no = only(said, 'blockNo')[0];
    check(`${name} is refused`, !!no && only(said, 'blockSet').length === 0 && JSON.stringify(s.g.byId.blocks.set) === before && left(s) === 2, JSON.stringify(no));
  };
  refused('a press whose square has a hatch in it', (g) => stand(g, REFUSE.hatch.x));
  refused('a press whose square has a drain in it', (g) => stand(g, REFUSE.pit.x));
  refused('a press with two tiles of its square in rock', (g) => at(g, 42, 51));
  refused('a press with one tile of its four in rock, the other three open air', (g) => at(g, 45, 51));
  refused('a press with the square off the level', (g) => at(g, 0, 20));
  const s = play(built(room));
  stand(s.g, 20);
  press(s);
  stand(s.g, 21);
  const over = press(s);
  check('a press that would overlap a block already set by a tile is refused', only(over, 'blockNo').length === 1 && s.g.byId.blocks.set.length === 1 && left(s) === 1);
  const v = play(built(room));
  stand(v.g, 20);
  press(v);
  at(v.g, 23, FLOOR - 1);
  const apart = press(v);
  check('and one that touches it edge to edge, overlapping none, is set', only(apart, 'blockSet').length === 1 && v.g.byId.blocks.set.length === 2 && left(v) === 0, JSON.stringify(v.g.byId.blocks.set.map((x) => [x.tx, x.ty])));
  const no = only(over, 'blockNo')[0];
  check('a refusal carries where, and how many are left in hand', no.x === middle(21, rowOfBlock)[0] && no.y === middle(21, rowOfBlock)[1] && no.left === 1 && no.id === 'blocks', JSON.stringify(no));
}

console.log('-- with none in hand, a press brings the oldest');
{
  const s = play(built(room));
  const b = s.g.byId.blocks;
  stand(s.g, 20);
  press(s);
  stand(s.g, 24);
  press(s);
  check('two are set, none left in hand', b.set.length === 2 && left(s) === 0 && b.set[0].tx === 20 && b.set[1].tx === 24);
  stand(s.g, 28);
  const said = press(s);
  const e = only(said, 'blockSet')[0];
  check('a press with none in hand brings the first set one to where the player stands', b.set.length === 2 && b.set.map((x) => x.tx).join() === '24,28' && !!e && e.left === 0, b.set.map((x) => x.tx).join());
  tick(s);
  check('the square it left is as it was, and the one it came to is solid to the water', maskOfBlock(s.g, 20, rowOfBlock).join() === '0' && maskOfBlock(s.g, 28, rowOfBlock).join() === String(SOLID_WATER));
  check('and the one brought is not armed, as the player stands in it', b.set[1].armed === false);
  stand(s.g, 32);
  press(s);
  check('and the next press brings the next oldest', b.set.map((x) => x.tx).join() === '28,32', b.set.map((x) => x.tx).join());
  stand(s.g, REFUSE.hatch.x);
  const was = b.set.map((x) => x.tx).join();
  press(s);
  check('a refused press with none in hand brings nothing', b.set.map((x) => x.tx).join() === was && b.set.length === 2);
}

console.log('-- kept and put back, begun again');
{
  const s = play(built(room));
  const b = s.g.byId.blocks;
  stand(s.g, 20);
  press(s);
  s.run(30, { right: true });
  stand(s.g, 26);
  press(s);
  const kept = snapshot(s.g);
  const maskThen = Uint8Array.from(s.g.mask);
  const blocksThen = JSON.stringify(b.set);
  stand(s.g, 26);
  s.run(10, { left: true });
  s.run(60, { right: true });
  stand(s.g, 20);
  s.run(2);
  restore(s.g, kept);
  check('a game kept and put back has its blocks as they were, armed or not', JSON.stringify(b.set) === blocksThen && b.set.length === 2, JSON.stringify(b.set));
  check('and the mask has them in the same cells', Buffer.from(s.g.mask).equals(Buffer.from(maskThen)));
  s.run(1);
  check('and the held control is as it was', b.held === false);
  const fresh = createGame(built(room));
  check('a game made again has none set, all in hand, and the mask as the level has it', fresh.byId.blocks.set.length === 0 && fresh.byId.blocks.count === 2 && Buffer.from(fresh.mask).equals(Buffer.from(fresh.level.base)));
}

console.log('-- what the game wants shown, and what it asks of the level');
{
  const s = play(built(room));
  check('the game begins by wanting the control shown for no block', s.g.wants.place === false);
  tick(s);
  check('and wants it, from the first step, in a level that has a block', s.g.wants.place === true && s.g.wants.down === false, JSON.stringify(s.g.wants));
  const level = built(room);
  check('a level with two block parts is refused, by name', (() => {
    try {
      createGame({ ...level, parts: [...level.parts, { ...level.parts[0], id: 'more' }] });
    } catch (e) {
      return /one block part/.test(e.message) && /"blocks", "more"/.test(e.message);
    }
    return false;
  })());
  const refusing = (name, change, pattern) => {
    let said = null;
    try {
      createGame({ ...level, parts: [{ ...level.parts[0], ...change }] });
    } catch (e) {
      said = e.message;
    }
    check(`${name} is refused, by name`, !!said && pattern.test(said) && said.includes('"blocks"'), said ?? 'accepted');
  };
  refusing('a count of none', { count: 0 }, /count of 0/);
  refusing(`a count over ${BLOCK.most}`, { count: BLOCK.most + 1 }, /count of 7/);
  refusing('a count that is not whole', { count: 1.5 }, /count of 1.5/);
  refusing('a plan that is not a list', { plan: 'here' }, /plan that is not a list/);
  refusing('a group that is not a list', { plan: [3] }, /group 1 is not a list/);
  refusing('a place that is not [tx, ty]', { plan: [[[1, 'a']]] }, /not a tile/);
  check(`a level may give the player ${BLOCK.most}`, (() => {
    try {
      createGame({ ...level, parts: [{ ...level.parts[0], count: BLOCK.most }] });
      return true;
    } catch {
      return false;
    }
  })());
  check('the knobs it lends the panel are the one object it reads, with the size in it', BLOCK_KIND.knobs.block === BLOCK && BLOCK.most === 6 && BLOCK.tiles === 2);
  const said = listEvents();
  const shape = (n) => said.find((e) => e.name === n);
  check('its three events are said, each with its shape, and each has a sound', ['blockSet', 'blockTaken', 'blockNo'].every((n) => shape(n)?.fields.join() === 'x,y,left' && shape(n).from.includes('block') && typeof EFFECT.sounds?.[n] === 'function'), said.filter((e) => e.from.includes('block')).map((e) => e.name).join());
}

console.log('-- the size is one number');
{
  // Changed in place and put back: the rule, its stamp and its taking back all follow it.
  const was = BLOCK.tiles;
  try {
    BLOCK.tiles = 3;
    const s = play(built(room));
    Object.assign(s.g.player, { x: 21.5 * TILE - T.playerW / 2, y: 41.5 * TILE - T.playerH / 2, vx: 0, vy: 0 });
    press(s);
    const b = s.g.byId.blocks.set[0];
    const cells = [...Array(3 * CPT * 3 * CPT).keys()].length;
    let solid = 0;
    for (let cy = 38 * CPT; cy < 46 * CPT; cy++) for (let cx = 16 * CPT; cx < 26 * CPT; cx++) if (s.g.mask[cy * GW + cx] === SOLID_WATER) solid++;
    check('with the size at three the block is three tiles square, in the mask and in what it stops', !!b && solid === cells && BLOCK_KIND.stops({ id: 'x', count: 1, plan: [[[5, 5]]] }).length === cells, `${solid} cells of ${cells}`);
  } finally {
    BLOCK.tiles = was;
  }
  check('and put back to two', BLOCK.tiles === 2);
}

console.log('-- where the level means the water to go');
{
  const def = built(gap).parts.find((p) => p.kind === 'block');
  const cells = BLOCK_KIND.stops(def);
  check('`stops` is the cells of all four tiles of a planned block, and no others', cells.length === N * N * CPT * CPT && cells.every(([cx, cy]) => Math.floor(cx / CPT) >= GAP.x && Math.floor(cx / CPT) < GAP.x + N && Math.floor(cy / CPT) >= GAP.y && Math.floor(cy / CPT) < GAP.y + N), `${cells.length} cells`);
  const two = BLOCK_KIND.stops({ id: 'x', count: 3, plan: [[[20, 54], [22, 54]], [[22, 54], [26, 54]]] });
  check('places in more than one group are each their own cells, once over', new Set(two.map(([cx, cy]) => `${cx},${cy}`)).size === 3 * N * N * CPT * CPT);
  check('a def that makes no sense stops nothing', BLOCK_KIND.stops({ id: 'x', count: 0, plan: 7 }).length === 0);
  const box = [(BUCKET.x + 1) * CPT, (BUCKET.y + 1) * CPT, (BUCKET.x + BUCKET.w - 1) * CPT, (BUCKET.y + BUCKET.h - 1) * CPT];
  const planned = makeLook(built(gap)).feeds(box);
  const none = makeLook(built(gap, (parts) => parts.map((p) => (p.kind === 'block' ? { ...p, plan: [] } : p)))).feeds(box);
  const without = makeLook(built(gap), Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, k === 'block' ? { ...v, stops: undefined } : v]))).feeds(box);
  check('the stream is seen to fall through the gap to the drain when no block is planned in it', none.sources.length === 0, none.sources.map((s) => s.id).join());
  check('and is seen to stand on the plan and run to the bucket when one block is planned in the gap', planned.sources.length === 1 && planned.sources[0].id === 'feed', planned.sources.map((s) => s.id).join());
  check('and is seen to fall through again when the kind stops nothing', without.sources.length === 0);
}

console.log('-- its picture, its sample and the readouts');
{
  const s = play(built(room));
  const part = s.g.byId.blocks;
  const r = PICTURE.readout(part, s.g);
  check('the readout is a square for each block, five tall, and says no words', !!r && r.text === '' && r.icon.length === 5, JSON.stringify(r?.icon));
  check('and is the same width in every row', new Set(r.icon.map((x) => x.length)).size === 1);
  check('blocks in hand are solid squares: the edge and a lit middle', r.icon[2][2] === 'Y' && r.icon[2][8] === 'Y' && r.icon[0][0] === 'P', r.icon.join('|'));
  stand(s.g, 20);
  press(s);
  const r2 = PICTURE.readout(part, s.g);
  check('one set is a hollow square, after the one in hand: the edge alone', r2.icon[2][2] === 'Y' && r2.icon[2][8] === '.' && r2.icon[0][6] === 'P', r2.icon.join('|'));
  check('a hollow square and a solid one are not the same drawing', r.icon.join('|') !== r2.icon.join('|'));
  check('and there are as many squares as blocks', Math.round((r2.icon[0].length + 1) / 6) === 2, `${r2.icon[0].length} wide`);
  check('it has a pair of states for the shape check', Array.isArray(PICTURE.pairs) && PICTURE.pairs.length >= 1);
  check('its sample is one of a kind, and it is in the levels of every kind', BLOCK_KIND.sample.one === true && twoOfEverything().some((lv) => lv.rooms.some((x) => x.kind === 'block')));
}

done('the block holds');
