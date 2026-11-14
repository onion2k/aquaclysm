// The lift's own check, in Node with no liquid: a lift does not come down onto a player under it.
// A player set in its seat under a lift that is coming down is never inside it and is never held
// there (they walk out, and jet up beside it), and the lift comes all the way down within a second
// of their leaving; a player riding on top is carried exactly as before (the ride's trace, recorded
// before the lift was taught to wait); and the proof still stands it in by playing, with no `work`.
//
//   node tools/kinds/lift.mjs
import '../steady.mjs';
import { createHash } from 'node:crypto';
import { sheet, maskOf, TILE, W, H, ROCK, EMPTY } from '../../src/level.js';
import * as KINDS from '../../src/parts/index.js';
import { T } from '../../src/tuning.js';
import { check, done, play } from './routing/kit.mjs';

// The ride's trace, recorded with the lift as it was before it waited for a player under it.
const RIDE = '5f38ce5ab3e03e96';

// A room with a floor at row 56 and a lift in a seat cut a tile deep into it, as level one's is:
// at rest its platform is the floor, and with it raised the seat is a tile-deep hole. It is wired
// from a lamp whose `out` the check sets, which is how far it may rise with a rider.
const LIFT = { x: 30, y: 56, w: 6, travel: 12 * TILE };
function room() {
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, H - 1, ROCK);
  fill(2, 30, 70, 55, EMPTY);
  fill(LIFT.x, LIFT.y, LIFT.x + LIFT.w - 1, LIFT.y, EMPTY);
  const parts = [
    { kind: 'lamp', id: 'key', x: 4 * TILE, y: 40 * TILE },
    { kind: 'lift', id: 'lift', from: 'key', ...LIFT },
  ];
  return { id: 'liftroom', tiles, base: maskOf(tiles), start: { x: 10 * TILE, y: 56 * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
}

// The platform and the column under it, in level pixels.
const platform = (l) => ({ x: l.x * TILE, y: l.y * TILE - l.rise, w: l.w * TILE, h: TILE });
const inside = (p, r) => p.x < r.x + r.w && p.x + T.playerW > r.x && p.y < r.y + r.h && p.y + T.playerH > r.y;
const under = (p, l) => p.x < (l.x + l.w) * TILE && p.x + T.playerW > l.x * TILE;

// A game of the room, the lamp giving the lift `charge`, and the player put at a place.
function game(charge, x, feet, rise = 0) {
  const s = play(room());
  s.g.byId.key.out = charge;
  Object.assign(s.g.byId.lift, { rise });
  Object.assign(s.g.player, { x, y: feet - T.playerH, vx: 0, vy: 0, onGround: false });
  return s;
}

console.log('-- a player under a lift that is coming down');
{
  // Put in the seat's middle under the lift at the top of its travel, with nothing to keep it up.
  const mid = (LIFT.x + LIFT.w / 2) * TILE - T.playerW / 2;
  const s = game(0, mid, (LIFT.y + 1) * TILE, LIFT.travel);
  const l = s.g.byId.lift;
  let into = 0;
  s.run(240, {}, () => (into += inside(s.g.player, platform(l)) ? 1 : 0));
  const waited = l.rise;
  check('a player set in the seat under a lift coming down is never inside it, and it waits over them', into === 0 && waited > 0 && waited < LIFT.travel, `inside it on ${into} steps, it waits at ${waited.toFixed(1)}px`);
  // Walked out to the right, then the jet held beside it: they rise clear of the floor.
  const walk = game(0, mid, (LIFT.y + 1) * TILE, LIFT.travel);
  walk.run(240);
  let left = -1;
  for (let i = 0; i < 120 && left < 0; i++) {
    walk.step({ right: true, jet: walk.g.player.y + T.playerH > LIFT.y * TILE });
    into += inside(walk.g.player, platform(walk.g.byId.lift)) ? 1 : 0;
    if (!under(walk.g.player, walk.g.byId.lift)) left = i;
  }
  check('they can walk out from under it', left >= 0 && into === 0, left >= 0 ? `out in ${left} steps` : `still under it at x ${walk.g.player.x.toFixed(1)}`);
  const beside = walk.g.player.y;
  walk.run(30, { jet: true });
  check('and jet up beside it', beside - walk.g.player.y > 2 * TILE, `${(beside - walk.g.player.y).toFixed(1)}px up`);
  // Once they have left it, it comes all the way down within a second.
  const gone = game(0, mid, (LIFT.y + 1) * TILE, LIFT.travel);
  gone.run(240);
  for (let i = 0; i < 120 && under(gone.g.player, gone.g.byId.lift); i++) gone.step({ right: true, jet: gone.g.player.y + T.playerH > LIFT.y * TILE });
  let down = -1;
  for (let i = 0; i < 120 && down < 0; i++) {
    gone.step({ right: true });
    if (gone.g.byId.lift.rise === 0) down = i + 1;
  }
  check('once they have left it, it comes all the way down within a second', down > 0 && down <= 60, down > 0 ? `${(down * T.step).toFixed(2)}s` : `still at ${gone.g.byId.lift.rise.toFixed(1)}px`);
  // Walked out to the left too, from a lift that caught them standing at the seat's edge.
  const edge = game(0, LIFT.x * TILE + 1, (LIFT.y + 1) * TILE, LIFT.travel);
  edge.run(240);
  let out = false;
  for (let i = 0; i < 120 && !out; i++) {
    edge.step({ left: true, jet: edge.g.player.y + T.playerH > LIFT.y * TILE });
    out = !under(edge.g.player, edge.g.byId.lift);
  }
  check('and out to the other side as well', out, `x ${edge.g.player.x.toFixed(1)}`);
}

console.log('-- a player riding on top');
{
  // Stood on the lift at rest, it rises with them to the top; then the charge goes and it brings
  // them down. Every step's player and platform, to the last digit, as the lift did before it
  // was taught to wait.
  const mid = (LIFT.x + LIFT.w / 2) * TILE - T.playerW / 2;
  const s = game(1, mid, LIFT.y * TILE);
  s.g.player.onGround = true;
  const trace = [];
  const note = () => trace.push([s.g.player.x, s.g.player.y, s.g.player.vy, s.g.byId.lift.rise].map((v) => v.toFixed(4)).join(','));
  s.run(240, {}, note);
  const top = s.g.byId.lift.rise;
  s.g.byId.key.out = 0;
  s.run(150, {}, note);
  s.g.byId.key.out = 1;
  s.run(60, { right: true }, note);
  const sum = createHash('sha256').update(trace.join('\n')).digest('hex').slice(0, 16);
  check('a player riding on top is carried up and down exactly as before', top === LIFT.travel && sum === RIDE, `top ${top}, trace ${sum}`);
}

console.log('-- the proof');
check('the proof stands it in by playing, as before: it has no `work`', KINDS.lift.work === undefined);


done('the lift waits');
