// The vine's own check, in Node with made-up readings at its foot, in the made-up level of
// tools/kinds/vine/level.js: it grows by what it drinks, a tile for each `need`, slowly on a trickle
// and quickly on a stream, no more than a gulp at once; it stops where it is when the water stops,
// and never grows back down; its leaves stand out to the right and the left in turn, or to one side
// as it leans; a leaf waits for the player in its way and for anything solid, and opens once the
// way is clear; a leaf is solid to the player alone, and only from above, so a player jets up
// through it and lands on it; its `out` is how much of it has grown; the plain pack's held burn
// falls short of the ledge beside it, and grown, the controls climb it leaf by leaf, landing and
// refuelling on each, and step off onto the ledge; the proof, standing it in as grown, finds the
// ledge, and without it does not; a game kept and put back half grown is the same game; what makes
// no sense of a vine is refused by name; and its sample is what the tools draw. The same level on
// the page with the real liquid is tools/kinds/vine/liquid.mjs.
//
//   node tools/kinds/vine.mjs
import '../steady.mjs';
import { createGame, step, snapshot, restore, hits, PROBES } from '../../src/game.js';
import { sheet, maskOf, TILE, CELL, GW, W, H, ROCK, EMPTY, SOLID_WATER, SOLID_PLAYER } from '../../src/level.js';
import * as KINDS from '../../src/parts/index.js';
import { T } from '../../src/tuning.js';
import VINE_KIND, { leafBox, sideOf } from '../../src/parts/vine.js';
import PICTURE from '../../src/pictures/vine.js';
import EFFECT from '../../src/effects/vine.js';
import { listEvents } from '../../src/game.js';
import { explore, met } from '../reach.mjs';
import { twoOfEverything, move } from './samples.js';
import { check, done, play } from './routing/kit.mjs';
import { climb as CLIMB, VINE, WALL, climbing, climbStep } from './vine/level.js';

const built = () => ({ id: CLIMB.id, ...CLIMB.build() });
// A game of the made-up level whose vine reads `n()` particles at its foot each step, two steps late.
const watered = (n, level = built()) => play(level, { read: (p) => (p.kind === 'vine' ? [[n(), 0, 0]] : null) });
const tiles = (v) => v.grown;
const NEED = T.vineNeed;

console.log('-- it grows by what it drinks');
{
  const s = watered(() => 0);
  s.run(600);
  const v = s.g.byId.vine;
  check('dry, it does not grow', v.grown === 0 && v.drunk === 0 && v.out === 0 && v.leaves.every((t) => t === null));
  let reading = T.vineSip - 1;
  const sip = watered(() => reading);
  sip.run(600);
  check('a stray drop under a sip is not drunk', sip.g.byId.vine.grown === 0, `${T.vineSip - 1} particles for ten seconds`);
  // A stream, of 40 particles at its foot: 40 / need tiles a second.
  const stream = watered(() => 40);
  stream.run(2);
  stream.run(120);
  const two = tiles(stream.g.byId.vine);
  check('a stream of 40 particles grows it 40 / need tiles a second', Math.abs(two - (2 * 40) / NEED) < 0.02, `${two.toFixed(3)} tiles in two seconds, need ${NEED}`);
  // A trickle, of 5.
  const trickle = watered(() => 5);
  trickle.run(122);
  const slow = tiles(trickle.g.byId.vine);
  check('a trickle of 5 grows it eight times slower', Math.abs(slow - (2 * 5) / NEED) < 0.01 && slow < two / 7, `${slow.toFixed(3)} tiles in two seconds`);
  // A flood is drunk a gulp at a time.
  const flood = watered(() => 900);
  flood.run(122);
  const gulped = tiles(flood.g.byId.vine);
  check('a flood is drunk no faster than a gulp a step', Math.abs(gulped - (2 * T.vineGulp) / NEED) < 0.05, `${gulped.toFixed(3)} tiles in two seconds, gulp ${T.vineGulp}`);
  // Its own need, said on the entry, in place of the tuning's.
  const own = built();
  own.parts.find((p) => p.id === 'vine').need = NEED * 2;
  const thirsty = watered(() => 40, own);
  thirsty.run(122);
  check('a vine that says its own need grows by it', Math.abs(tiles(thirsty.g.byId.vine) - two / 2) < 0.02, `${tiles(thirsty.g.byId.vine).toFixed(3)} tiles`);
  // Its out is how much of it has grown.
  check('its out is how much of it has grown, from 0 to 1', Math.abs(stream.g.byId.vine.out - two / VINE.height) < 1e-9);
}

console.log('-- it stops when the water stops, and never grows down');
{
  let n = 40;
  const s = watered(() => n);
  const v = s.g.byId.vine;
  let shrank = 0;
  let last = 0;
  const each = () => {
    if (v.grown < last) shrank++;
    last = v.grown;
  };
  s.run(60 * 6, {}, each);
  n = 0;
  s.run(30, {}, each);
  const stopped = v.grown;
  s.run(60 * 20, {}, each);
  check('the water stopped, it stops where it is and stays there for twenty seconds', v.grown === stopped && stopped > 5 && stopped < 10 && !v.full, `${stopped.toFixed(3)} tiles, then ${v.grown.toFixed(3)}`);
  n = 40;
  s.run(60 * 20, {}, each);
  check('watered again, it grows on from there to its full height, and no further', v.grown === VINE.height && v.full && v.out === 1 && v.drunk === VINE.height * NEED);
  check('on no step did it grow down', shrank === 0, `${shrank} steps`);
  const leaves = s.said.filter((e) => e.type === 'leafOpen');
  const grown = s.said.filter((e) => e.type === 'vineGrown');
  check('each tile it grew put out one leaf, in order, said once each', leaves.length === VINE.height && leaves.every((e, i) => e.n === i + 1 && e.id === 'vine'), leaves.map((e) => e.n).join(','));
  check('its full height is said once', grown.length === 1 && grown[0].x === (VINE.x + 0.5) * TILE && grown[0].y === (VINE.y + 1 - VINE.height) * TILE, JSON.stringify(grown));
  check('each event is said in its kind', [...leaves, ...grown].every((e) => Object.hasOwn(VINE_KIND.events, e.type)) && listEvents().some((e) => e.name === 'leafOpen'));
  // Its leaves to the right and the left in turn, the first to the right; each at the top of its tile.
  const sides = leaves.map((e) => e.side);
  check('its leaves stand out to the right and the left in turn, the first to the right', sides.every((d, i) => d === (i % 2 ? -1 : 1)), sides.join(','));
  check('each leaf is a tile wide at the top of its tile, beside the stem', leaves.every((e) => e.x === (VINE.x + e.side + 0.5) * TILE && e.y === (VINE.y + 1 - e.n) * TILE + T.vineLeaf / 2));
}

console.log('-- a lean puts every leaf to one side');
for (const lean of ['left', 'right']) {
  const level = built();
  Object.assign(level.parts.find((p) => p.id === 'vine'), { lean, x: 41 });
  const s = watered(() => T.vineGulp, level);
  s.run(60 * 20);
  const sides = s.said.filter((e) => e.type === 'leafOpen').map((e) => e.side);
  const want = lean === 'left' ? -1 : 1;
  check(`leaning ${lean}, every leaf is to the ${lean}`, sides.length === VINE.height && sides.every((d) => d === want), sides.join(','));
}

console.log('-- a leaf waits for the player, and for anything solid');
{
  // The player stood where its first leaf opens, at the foot of the stem on the right.
  const s = watered(() => 40);
  const v = s.g.byId.vine;
  const first = leafBox(v, 1);
  Object.assign(s.g.player, { x: first.x - 1, y: (VINE.y + 1) * TILE - T.playerH, vx: 0, vy: 0 });
  s.run(60 * 2);
  check('a leaf does not open into the player: it waits while they stand where it would be', v.grown > 1 && v.leaves[0] === null && v.leaves[1] !== null, `grown ${v.grown.toFixed(2)}, its first leaf ${v.leaves[0] === null ? 'waiting' : 'out'}`);
  Object.assign(s.g.player, { x: 40 * TILE });
  s.run(3);
  check('and opens once they are out of its way', v.leaves[0] !== null && !s.hits());
  // A door across where a leaf would be, wired from a lamp a check throws.
  const level = built();
  const bvine = level.parts.find((p) => p.id === 'vine');
  level.parts.push({ kind: 'lamp', id: 'key', x: 10 * TILE, y: 20 * TILE }, { kind: 'bars', id: 'door', flavour: 'door', from: 'key', x: VINE.x + 1, y: VINE.y - 8, w: 1, h: 4 });
  const d = watered(() => 40, level);
  const dv = d.g.byId.vine;
  d.run(60 * 18);
  // The door is on the stem's right, rows 47 to 50: leaves 6 to 9 are on those rows, and 7 and 9 to the right.
  const waits = [6, 7, 8, 9].map((k) => dv.leaves[k - 1] === null);
  check('a leaf does not open into something solid: those under the shut door wait, and those beside them do not', dv.grown === VINE.height && waits.join() === 'false,true,false,true' && [7, 9].every((k) => sideOf(bvine, k) > 0), `leaves 6 to 9: ${waits.map((w) => (w ? 'waits' : 'out')).join(', ')}`);
  d.g.byId.key.out = 1;
  d.run(5);
  check('and open once it is out of the way', dv.leaves.every((t) => t !== null), `${dv.leaves.filter((t) => t === null).length} still waiting`);
}

console.log('-- a leaf stops the player from above, and nothing else');
{
  const s = watered(() => 0);
  const v = s.g.byId.vine;
  VINE_KIND.work(v);
  const box = leafBox(v, 5);
  // Stood over leaf 5, the mask under their feet is solid to them and never to the water.
  Object.assign(s.g.player, { x: box.x - 1, y: box.y - T.playerH - 6, vx: 0, vy: 0 });
  s.run(60);
  const p = s.g.player;
  const cell = s.g.mask[(box.y / CELL) * GW + box.x / CELL];
  check('dropped onto a leaf, the player lands on it and stands', p.onGround && p.y + T.playerH === box.y, `feet at ${(p.y + T.playerH).toFixed(2)}, the leaf at ${box.y}`);
  check('a leaf is solid to the player and not to the water', (cell & SOLID_PLAYER) !== 0 && (cell & SOLID_WATER) === 0, `mask ${cell}`);
  let water = 0;
  for (let k = 1; k <= v.height; k++) {
    const b = leafBox(v, k);
    for (let cy = b.y / CELL; cy < (b.y + b.h) / CELL; cy++) for (let cx = b.x / CELL; cx < (b.x + b.w) / CELL; cx++) if (s.g.mask[cy * GW + cx] & SOLID_WATER) water++;
  }
  check('no cell of any leaf stops the water', water === 0);
  // Under a leaf, the leaf is not there for them: they jet up through it and land on it.
  const u = watered(() => 0);
  VINE_KIND.work(u.g.byId.vine);
  const b3 = leafBox(u.g.byId.vine, 3);
  Object.assign(u.g.player, { x: b3.x - 1, y: (VINE.y + 1) * TILE - T.playerH - 20, vx: 0, vy: 0 });
  u.run(60);
  const under = u.g.player.y + T.playerH;
  let inside = 0;
  let top = Infinity;
  u.run(40, (i) => ({ jet: u.g.player.y + T.playerH > b3.y - 6 && i < 30 }), () => {
    inside += u.hits() ? 1 : 0;
    top = Math.min(top, u.g.player.y + T.playerH);
  });
  u.run(60, {}, () => (inside += u.hits() ? 1 : 0));
  const q = u.g.player;
  check('stood on the leaf under it, the player jets up through a leaf and lands on it', under === leafBox(u.g.byId.vine, 1).y && top < b3.y && q.onGround && q.y + T.playerH === b3.y && inside === 0, `from ${under} up to ${top.toFixed(1)}, landed at ${(q.y + T.playerH).toFixed(1)} where the leaf is at ${b3.y}; inside anything ${inside} times`);
}

console.log('-- the climb, with the controls');
{
  // Before it grows: a held burn against the wall falls short of the ledge.
  const s = watered(() => 0);
  Object.assign(s.g.player, { x: (WALL.x1 + 1) * TILE + 1, y: (VINE.y + 1) * TILE - T.playerH });
  s.run(10);
  const floor = s.g.player.y + T.playerH;
  let high = floor;
  s.run(240, { jet: true, left: true }, () => (high = Math.min(high, s.g.player.y + T.playerH)));
  const climbed = floor - high;
  const ledge = floor - WALL.top * TILE;
  check('before it grows, a held burn of the plain pack falls short of the ledge', climbed < ledge && s.g.tally.gems.got === 0, `${climbed.toFixed(1)} pixels of ${ledge}`);
  // Grown: leaf by leaf, landing and refuelling on each, and onto the ledge.
  const g = watered(() => T.vineGulp);
  g.run(60 * 15);
  check('watered it grows to its full height', g.g.byId.vine.full);
  Object.assign(g.g.player, { x: 38 * TILE, y: (VINE.y + 1) * TILE - T.playerH });
  const st = climbing();
  let inside = 0;
  for (let i = 0; i < 60 * 120 && !st.done && !st.failed; i++) {
    g.step(climbStep(g.g, st));
    inside += g.hits() ? 1 : 0;
  }
  const ok = st.landings.length === VINE.height && st.landings.every((l, i) => l.n === i + 1 && l.fuel === 1);
  check('grown, the player climbs it with the controls, landing on each leaf in turn and refuelling there', ok && inside === 0, st.failed ?? `${st.landings.length} leaves landed on, inside anything ${inside} times`);
  const p = g.g.player;
  check('and steps off the top leaf onto the ledge', st.done && p.onGround && p.y + T.playerH === WALL.top * TILE, `feet at ${(p.y + T.playerH).toFixed(1)}, the ledge at ${WALL.top * TILE}`);
}

console.log('-- the proof');
{
  const level = built();
  const up = explore(level, { worked: ['vine'], reach: ['top'], not: [] });
  const down = explore(level, { worked: [], reach: [], not: ['top'] });
  check('the proof, standing it in as grown, reaches the ledge', met('top', up), `${up.rests} resting places`);
  check('and without it does not', !met('top', down), `${down.rests} resting places`);
  const v = createGame(built()).byId.vine;
  const said = VINE_KIND.work(v);
  check('the stand-in: grown to its full height, every leaf out', v.grown === VINE.height && v.full && v.out === 1 && v.leaves.every((t) => t !== null) && said && !said.readings);
}

console.log('-- kept and put back');
{
  // Half grown, with the player stood on a leaf: kept, played on, put back and played again.
  let n = 40;
  const s = watered(() => n);
  s.run(60 * 8);
  Object.assign(s.g.player, { x: leafBox(s.g.byId.vine, 3).x - 1, y: leafBox(s.g.byId.vine, 3).y - T.playerH - 4 });
  s.run(30);
  const kept = snapshot(s.g);
  const half = JSON.stringify(s.g.byId.vine);
  const input = (i) => ({ jet: i % 50 < 12, right: i % 200 < 60 });
  const trace = () => {
    const out = [];
    s.run(600, input, () => out.push(JSON.stringify([s.g.player, s.g.byId.vine])));
    return out.join('\n');
  };
  const a = trace();
  restore(s.g, kept);
  const back = JSON.stringify(s.g.byId.vine);
  const b = trace();
  const was = JSON.parse(half).grown;
  check('a game kept half grown and put back is the same game, step for step', a === b && back === half && was > 5 && was < VINE.height, `${a.length} and ${b.length} characters, kept at ${was.toFixed(2)} tiles grown`);
  n = 0;
}

console.log('-- what makes no sense is refused by name');
{
  const refuse = (what, change, says) => {
    const level = built();
    Object.assign(level.parts.find((p) => p.id === 'vine'), change);
    let said = '';
    try {
      createGame(level);
    } catch (e) {
      said = e.message;
    }
    check(`refused: ${what}`, says.test(said), said || 'nothing said');
  };
  refuse('a foot in rock', { x: 25 }, /vine "vine" has its foot in rock, at tile 25, 55/);
  refuse('a height that runs into the roof', { height: 60 }, /would grow 60 tiles, and runs into rock at row 1, its tile 55: make it 54 tall/);
  refuse('a lean that is not a side', { lean: 'up' }, /leans "up": a vine leans 'left' or 'right'/);
  refuse('a height that is not whole tiles', { height: 2.5 }, /has a height of 2.5/);
  refuse('a need of nothing', { need: 0 }, /needs 0: a need is particles times seconds a tile/);
}

console.log('-- its sample, its picture and its effect');
{
  const lv = twoOfEverything().find((l) => l.rooms.some((r) => r.kind === 'vine'));
  const room = lv?.rooms.find((r) => r.kind === 'vine');
  let made = false;
  try {
    const g = createGame(lv);
    const v = g.byId[room.id];
    made = move(lv, v, 0.5) && v.grown === v.height / 2 && v.leaves.filter((t) => t !== null).length === v.height / 2 && !v.full;
    made = made && move(lv, v, 1) && v.full && v.out === 1;
  } catch (e) {
    made = e.message;
  }
  check('its sample makes one in a room of every kind, which moved half way is half grown and moved all the way is grown', made === true, String(made));
  check('its picture says the states a player must tell apart', PICTURE.pairs?.length >= 3, PICTURE.pairs?.map((p) => p.name).join('; '));
  check('its effect has a sound for every event it says', Object.keys(VINE_KIND.events).every((e) => typeof EFFECT.sounds?.[e] === 'function' && typeof EFFECT.sparks?.[e] === 'function'));
}

done('the vine grows');
