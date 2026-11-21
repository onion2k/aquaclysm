// Level thirteen's own check of what its rooms were drawn to, in Node with no liquid: that a board wired from a plate shuts before a player who stood on the plate
// can cross the second room (so that standing alone is not enough), that a crate shoved onto the plate holds the door for as long as it is wanted, and that a crate
// cannot be lost: shoved flush against the hatch wall it leaves the player in the strip a way out (the high hatch, which the proof finds), and a player at the low
// hatch shoves it back west. What the liquid is asked (the trough, the stream, the dyes, the ice) is the play's and tools/kinds/thirteen/trough.mjs's.
//
//   node tools/kinds/thirteen.mjs
import '../steady.mjs';
import { buildLevel, TILE } from '../../src/level.js';
import { createGame, step, PROBES } from '../../src/game.js';
import { TREADLE } from '../../src/parts/treadle.js';
import { T } from '../../src/tuning.js';
import { AT } from '../../src/levels/thirteen.js';
import { explore, met } from '../reach.mjs';
import { check, done } from './routing/kit.mjs';

const dt = T.step;
const level = buildLevel('thirteen');
const F2 = AT.F2 * TILE;
const sensors = new Float32Array(PROBES * 4);
const seen = new Float32Array(PROBES * 4);
const without = (id) => ({ ...level, parts: level.parts.filter((p) => p.id !== id) });
const moved = (id, x) => ({ ...level, parts: level.parts.map((p) => (p.id === id ? { ...p, x } : p)) });
const put = (g, x, feet) => Object.assign(g.player, { x, y: feet - T.playerH, vx: 0, vy: 0, onGround: true, fuel: 1 });
const run = (g, seconds, input = {}, each = () => {}) => {
  for (let i = 0, n = Math.round(seconds / dt); i < n; i++) {
    step(g, typeof input === 'function' ? input(g) : input, sensors, seen, dt);
    each(g);
  }
};

console.log('-- the walk across the second room against the board');
{
  // The plate's east end, and the door's west edge: how far a player who has stood on the plate has to go.
  const plateEnd = (AT.plate2.x + AT.plate2.w) * TILE;
  const door = AT.door2.x * TILE;
  for (const [how, input] of [['walking', { right: true }], ['flying', { right: true, jet: true }]]) {
    const g = createGame(without('crate2'));
    put(g, (AT.plate2.x + 1) * TILE, F2);
    run(g, 1);
    const stood = g.byId.plate2.out;
    let first = null;
    let passable = null;
    let shut = null;
    let t = 0;
    let at = null;
    run(g, 12, input, (g) => {
      t += dt;
      if (first === null && g.player.x > plateEnd) first = [t, g.byId.door2.open];
      if (passable === null && g.byId.door2.open < 0.875 && g.player.x > plateEnd) passable = [t, g.player.x - plateEnd];
      if (shut === null && g.byId.door2.open === 0 && g.player.x > plateEnd) shut = [t, g.player.x - plateEnd];
      if (at === null && g.player.x + 5 >= door + 8) at = [t, g.byId.door2.open, g.player.y + T.playerH];
    });
    check(
      `${how} from a plate stood on, the player is at the trapdoor with the board shut: the door is ${(door - plateEnd).toFixed(0)} pixels from the plate's end and the board shuts within ${(TREADLE.linger + TREADLE.fall).toFixed(1)} s`,
      stood === 1 && at !== null && at[1] === 0 && shut !== null && shut[1] < door - plateEnd,
      `after ${at?.[0].toFixed(1)} s the board is at ${at?.[1]}; it stopped passing a player ${passable?.[1].toFixed(0)} pixels from the plate's end and was shut ${shut?.[1].toFixed(0)} pixels from it`,
    );
  }
}

console.log('-- the crate shoved onto the plate holds the door');
{
  const g = createGame(level);
  // In the strip by the hatch, on the floor, walking west into the crate.
  put(g, 46 * TILE, F2);
  const x0 = g.byId.crate2.x;
  let n = 0;
  run(g, 20, (g) => ({ left: g.byId.plate2.out < 1 }), () => n++);
  const on = { x: g.byId.crate2.x, out: g.byId.plate2.out, down: g.byId.plate2.down };
  check('shoved west along the strip by the player walking into it, the crate comes to the plate and the plate goes down', on.out === 1 && on.down && on.x < x0 && on.x + 12 > AT.plate2.x * TILE, `from ${x0} to ${on.x.toFixed(1)} in ${(n * dt).toFixed(1)} s; the plate ${on.out}`);
  put(g, 56 * TILE, F2);
  let low = 1;
  let doorLow = 1;
  run(g, 90, {}, (g) => {
    low = Math.min(low, g.byId.plate2.out);
    doorLow = Math.min(doorLow, g.byId.door2.open);
  });
  check('left alone ninety seconds, the crate holds the plate down and the trapdoor open the whole time', low === 1 && doorLow === 1 && g.byId.crate2.x === on.x, `the plate's lowest out ${low}, the door's ${doorLow}; the crate at ${g.byId.crate2.x.toFixed(1)}`);
  // The player drops through it.
  put(g, 52.2 * TILE, F2);
  run(g, 2, { right: false });
  check('and the player standing on the trapdoor falls through it', g.player.y + T.playerH > F2 + 8, `the feet at ${(g.player.y + T.playerH).toFixed(0)}, the floor at ${F2}`);
}

console.log('-- a crate cannot be lost');
{
  // Pushed east, from the west, against the hatch wall.
  const wall = AT.hatch * TILE;
  const g = createGame(moved('crate2', 36 * TILE));
  put(g, 30 * TILE, F2);
  run(g, 20, { right: true });
  const flush = g.byId.crate2.x + 12;
  check('shoved east along the strip the crate comes to rest flush against the hatch wall', Math.abs(flush - wall) < 2.1, `its east face at ${flush.toFixed(1)}, the wall at ${wall}`);
  // A player shut in with it, west of it: the strip's other way out.
  const at = { x: 36 * TILE, y: F2 - T.playerH };
  const shut = moved('crate2', wall - 12);
  const closet = { say: 'the closet', rest: [(AT.closet.x0 + 1) * TILE, (AT.F2 - 12) * TILE, (AT.closet.x1 + 1) * TILE, F2] };
  const strip = explore({ ...shut, start: at }, { worked: [], reach: [closet], not: [], from: at });
  check('with the crate flush against the hatch wall, the player shut in the strip with it can still leave by the high doorway', met(closet, strip), `${strip.rests} resting places, ${strip.stuck.length} stuck`);
  // And from the closet, at the low hatch, shoves it back west.
  const g2 = createGame(shut);
  put(g2, wall, F2);
  run(g2, 3, { left: true });
  const back = g2.byId.crate2.x;
  check('a player at the low hatch, on the closet side, shoves the crate flush against it back west', back < wall - 12 - 10, `the crate from ${(wall - 12).toFixed(1)} to ${back.toFixed(1)} in 3 s`);
}

done('level thirteen holds, in Node');
