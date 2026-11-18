// The block's own check, in Node, in the made-up levels of tools/kinds/block/level.js: a press sets
// one in the tile under the middle of the player, and holding the control sets no more; a block
// stops the water and nothing of the player (their path with blocks set is, step for step, their
// path without); it is armed once the player has left it and taken back when they return, and not
// before; a press on rock, a hatch, a drain or another block is refused and nothing is spent; with
// none in hand the oldest comes to where the player is; a game kept and put back, and a game begun
// again, have the blocks they had; the cells a plan names are what `stops` gives, and the level's
// flood goes where the plan means the water to go; what makes no sense of one is refused by name;
// the game wants its control shown only where there is a block; and its picture and sample are what
// the tools draw. The same on the page with the real liquid is tools/kinds/block/liquid.mjs.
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

const built = (entry, change = (parts) => parts) => ({ id: entry.id, ...entry.build(), parts: change(entry.build().parts) });
const left = (s) => s.g.byId.blocks.count - s.g.byId.blocks.set.length;
// The player stood on the floor with the middle of their body in tile `tx`, at rest.
const stand = (g, tx, ty = FLOOR - 1) => Object.assign(g.player, { x: tx * TILE + TILE / 2 - T.playerW / 2, y: (ty + 1) * TILE - T.playerH, vx: 0, vy: 0, onGround: true });
// The cells of tile (tx, ty) in the mask, as one number per distinct value.
const maskOfTile = (g, tx, ty) => {
  const seen = new Set();
  for (let cy = ty * CPT; cy < (ty + 1) * CPT; cy++) for (let cx = tx * CPT; cx < (tx + 1) * CPT; cx++) seen.add(g.mask[cy * GW + cx]);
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

console.log('-- a press sets a block where the player stands');
{
  const s = play(built(room));
  stand(s.g, 20);
  const said = press(s);
  const b = s.g.byId.blocks;
  check('a press sets one block in the tile under the middle of the body', b.set.length === 1 && b.set[0].tx === 20 && b.set[0].ty === FLOOR - 1, JSON.stringify(b.set));
  const e = only(said, 'blockSet')[0];
  check('and says so, where, with one left in hand', !!e && e.x === 20 * TILE + 4 && e.y === (FLOOR - 1) * TILE + 4 && e.left === 1 && e.id === 'blocks', JSON.stringify(e));
  check('the tile is solid to the water and not to the player', maskOfTile(s.g, 20, FLOOR - 1).join() === String(SOLID_WATER) && !hits(s.g, s.g.player.x, s.g.player.y), maskOfTile(s.g, 20, FLOOR - 1).join());
  check('and the next tile is as it was', maskOfTile(s.g, 21, FLOOR - 1).join() === '0');
  // Held down, the control sets one, not one a step.
  const t = play(built(room));
  stand(t.g, 26);
  t.run(40, { place: true });
  check('the control held down sets one block, and not one a step', t.g.byId.blocks.set.length === 1 && t.said.filter((e) => e.type === 'blockSet').length === 1 && t.said.filter((e) => e.type === 'blockNo').length === 0, `${t.g.byId.blocks.set.length} set`);
  check('a block is set into the middle of a tile whichever way the body stands in it', (() => {
    const u = play(built(room));
    const p = u.g.player;
    Object.assign(p, { x: 20 * TILE + 2, y: FLOOR * TILE - T.playerH });
    press(u);
    return u.g.byId.blocks.set[0].tx === 20;
  })());
}

console.log('-- a block stops the water and nothing of the player');
{
  // The same walk, with a press every fourteen steps there and back, and with none: the player's
  // body is the same, step for step.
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
  check('and that walk set blocks, took them back, and was refused', sets >= 6 && taken >= 1 && no >= 1, `${sets} set, ${taken} taken, ${no} refused`);
  // Into a block, jetting and walking, never held by it.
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
  // Walk out of it: armed once the body is clear, and not before.
  let armedWhileTouching = false;
  let clear = -1;
  for (let i = 0; i < 40; i++) {
    tick(s, { right: true });
    const p = s.g.player;
    const touching = p.x < 21 * TILE && p.x + T.playerW > 20 * TILE && p.y < (FLOOR) * TILE && p.y + T.playerH > (FLOOR - 1) * TILE;
    if (b.set[0].armed && touching) armedWhileTouching = true;
    if (!touching && clear < 0) clear = i;
  }
  check('walking out of it, it is armed only when the body is clear of it', b.set.length === 1 && b.set[0].armed && !armedWhileTouching && clear > 0, `clear after ${clear} steps`);
  // Walk back into it: taken, and one more is in hand.
  let taken = null;
  for (let i = 0; i < 60 && !taken; i++) taken = only(tick(s, { left: true }), 'blockTaken')[0];
  check('walking back into it takes it back, said where, with both in hand', !!taken && b.set.length === 0 && taken.x === 20 * TILE + 4 && taken.y === (FLOOR - 1) * TILE + 4 && taken.left === 2, JSON.stringify(taken));
  tick(s);
  check('and the tile is as it was, from the next step', maskOfTile(s.g, 20, FLOOR - 1).join() === '0');
  // Through it in the air, as well as along the floor: a block is taken by any touch of the body.
  const f = play(built(room));
  stand(f.g, 20);
  press(f);
  f.run(30, { right: true });
  Object.assign(f.g.player, { x: 16 * TILE, y: FLOOR * TILE - T.playerH - 10, vx: 0, vy: 0, onGround: false });
  let over = false;
  for (let i = 0; i < 80 && !over; i++) {
    f.step({ right: true });
    over = f.g.byId.blocks.set.length === 0;
  }
  check('flying through a block they left takes it back too', over);
}

console.log('-- refused where nothing can be set, and nothing is spent');
{
  const refused = (name, put, why) => {
    const s = play(built(room));
    put(s.g);
    const before = JSON.stringify(s.g.byId.blocks.set);
    const said = press(s);
    const no = only(said, 'blockNo')[0];
    check(`${name} is refused`, !!no && only(said, 'blockSet').length === 0 && JSON.stringify(s.g.byId.blocks.set) === before && left(s) === 2, `${JSON.stringify(no)}${why ? `; ${why}` : ''}`);
  };
  refused('a press in a hatch', (g) => stand(g, REFUSE.hatch.x));
  refused('a press on a drain', (g) => stand(g, REFUSE.pit.x));
  // The body put into the rock of the ledge, as a tool's set-down can: its middle is in rock.
  refused('a press with the middle of the body in rock', (g) => Object.assign(g.player, { x: 41 * TILE, y: 50 * TILE - 3, vx: 0, vy: 0 }));
  // A tile half rock: the ledge's edge, with only the corner of the body's middle tile in it.
  refused('a press in a tile where any cell of it is solid', (g) => Object.assign(g.player, { x: 39 * TILE + 5, y: 50 * TILE - 7 }));
  // Another block: set one, and press again in the same tile.
  const s = play(built(room));
  stand(s.g, 20);
  press(s);
  const again = press(s);
  check('a press in the tile of a block already set is refused', only(again, 'blockNo').length === 1 && s.g.byId.blocks.set.length === 1 && left(s) === 1);
  // A block's neighbour tile is open: set there, then the first is still where it was.
  stand(s.g, 21);
  press(s);
  check('and the next tile along is open: two are set', s.g.byId.blocks.set.length === 2 && left(s) === 0);
  // The refusal is said where the press was, and carries what is left.
  const no = only(again, 'blockNo')[0];
  check('a refusal carries where, and how many are left in hand', no.x === 20 * TILE + 4 && no.y === (FLOOR - 1) * TILE + 4 && no.left === 1 && no.id === 'blocks', JSON.stringify(no));
}

console.log('-- with none in hand, a press brings the oldest');
{
  const s = play(built(room));
  const b = s.g.byId.blocks;
  stand(s.g, 20);
  press(s);
  stand(s.g, 22);
  press(s);
  check('two are set, none left in hand', b.set.length === 2 && left(s) === 0 && b.set[0].tx === 20 && b.set[1].tx === 22);
  stand(s.g, 24);
  const said = press(s);
  const e = only(said, 'blockSet')[0];
  check('a press with none in hand brings the first set one to where the player stands', b.set.length === 2 && b.set.map((x) => x.tx).join() === '22,24' && !!e && e.left === 0, b.set.map((x) => x.tx).join());
  check('the tile it left is as it was, and the one it came to is solid to the water', maskOfTile(s.g, 20, FLOOR - 1).join() === '0' && maskOfTile(s.g, 24, FLOOR - 1).join() === String(SOLID_WATER));
  check('and the one brought is not armed, as the player stands in it', b.set[1].armed === false);
  stand(s.g, 26);
  press(s);
  check('and the next press brings the next oldest, so they are brought in the order they were set', b.set.map((x) => x.tx).join() === '24,26', b.set.map((x) => x.tx).join());
  // A refused press brings nothing.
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
  stand(s.g, 24);
  press(s);
  const kept = snapshot(s.g);
  const maskThen = Uint8Array.from(s.g.mask);
  const blocksThen = JSON.stringify(b.set);
  stand(s.g, 24);
  s.run(10, { left: true });
  s.run(60, { right: true });
  stand(s.g, 20);
  s.run(2);
  restore(s.g, kept);
  check('a game kept and put back has its blocks as they were, armed or not', JSON.stringify(b.set) === blocksThen && b.set.length === 2, JSON.stringify(b.set));
  check('and the mask has them in the same cells', Buffer.from(s.g.mask).equals(Buffer.from(maskThen)));
  s.run(1);
  check('and the held control is as it was: pressed and let go, and a press goes on to work', b.held === false);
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
  const clash = () => createGame({ ...level, parts: [...level.parts, { ...level.parts[0], id: 'more' }] });
  check('a level with two block parts is refused, by name', (() => {
    try {
      clash();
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
  refusing('a tile that is not [tx, ty]', { plan: [[[1, 'a']]] }, /not a tile/);
  check(`a level may give the player ${BLOCK.most}`, (() => {
    try {
      createGame({ ...level, parts: [{ ...level.parts[0], count: BLOCK.most }] });
      return true;
    } catch {
      return false;
    }
  })());
  check('the knobs it lends the panel are the one object it reads', BLOCK_KIND.knobs.block === BLOCK && BLOCK.most === 6);
  const said = listEvents();
  const shape = (n) => said.find((e) => e.name === n);
  check('its three events are said, each with its shape, and each has a sound', ['blockSet', 'blockTaken', 'blockNo'].every((n) => shape(n)?.fields.join() === 'x,y,left' && shape(n).from.includes('block') && typeof EFFECT.sounds?.[n] === 'function'), said.filter((e) => e.from.includes('block')).map((e) => e.name).join());
}

console.log('-- where the level means the water to go');
{
  const def = built(gap).parts.find((p) => p.kind === 'block');
  const cells = BLOCK_KIND.stops(def);
  check('`stops` is the cells of every tile in the plan, and no others', cells.length === 2 * CPT * CPT && cells.every(([cx, cy]) => Math.floor(cx / CPT) >= GAP.x && Math.floor(cx / CPT) < GAP.x + GAP.w && Math.floor(cy / CPT) === GAP.y), `${cells.length} cells`);
  const plan3 = BLOCK_KIND.stops({ id: 'x', count: 3, plan: [[[20, 55], [21, 55]], [[21, 55], [26, 55]]] });
  check('a tile in two groups is one tile\'s cells, once over or twice, and a group\'s tiles are all there', new Set(plan3.map(([cx, cy]) => `${cx},${cy}`)).size === 3 * CPT * CPT);
  check('a def that makes no sense stops nothing', BLOCK_KIND.stops({ id: 'x', count: 0, plan: 7 }).length === 0);
  const box = [(BUCKET.x + 1) * CPT, (BUCKET.y + 1) * CPT, (BUCKET.x + BUCKET.w - 1) * CPT, (BUCKET.y + BUCKET.h - 1) * CPT];
  const planned = makeLook(built(gap)).feeds(box);
  const none = makeLook(built(gap, (parts) => parts.map((p) => (p.kind === 'block' ? { ...p, plan: [] } : p)))).feeds(box);
  const without = makeLook(built(gap), Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, k === 'block' ? { ...v, stops: undefined } : v]))).feeds(box);
  check('the stream is seen to fall through the gap to the drain when no block is planned in it', none.sources.length === 0, none.sources.map((s) => s.id).join());
  check('and is seen to stand on the plan and run to the bucket when the plan has a block in the gap', planned.sources.length === 1 && planned.sources[0].id === 'feed', planned.sources.map((s) => s.id).join());
  check('and is seen to fall through again when the kind stops nothing', without.sources.length === 0);
}

console.log('-- its picture, its sample and the readouts');
{
  const s = play(built(room));
  const part = s.g.byId.blocks;
  const r = PICTURE.readout(part, s.g);
  check('the readout is a square for each block, five tall, and says no words', !!r && r.text === '' && r.icon.length === 5, JSON.stringify(r?.icon));
  const widths = (rows) => new Set(rows.map((x) => x.length)).size === 1;
  check('and is the same width in every row', widths(r.icon));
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
