// The made-up level the vine is proved in, a registry entry `{ id, name, build() }` as
// src/levels/index.js has them: imported in Node by tools/kinds/vine.mjs, and served to the page by
// tools/kinds/lab.js for tools/kinds/vine/liquid.mjs. It is not a real level, and none is kept. The
// page loads this file, so it imports nothing a page cannot.
//
//   vine-climb  a wall of rock twenty tiles high, its top a ledge the plain pack cannot reach, and
//               at its foot, a tile clear of it, a vine twenty tiles tall over a drain. A tank to
//               the right, let out by the lamp "tap", pours onto the floor, which is the gutter its
//               water runs along to the vine's foot and down the drain, and back to the tank. A
//               second tank over the vine, let out by the lamp "rain", pours down over its leaves
//               into the same drain. A check throws either by setting the lamp's `out`.
import { sheet, maskOf, TILE, W, H, ROCK } from '../../../src/levels/grid.js';
import { T } from '../../../src/tuning.js';

// Where things are, in tiles: the vine, the wall it climbs (its inside, its top the ledge), the
// tanks' insides and the drain.
export const VINE = { x: 33, y: 55, height: 20 };
export const WALL = { x0: 20, x1: 31, top: 36 };
export const FEED = { x0: 44, y0: 38, x1: 56, y1: 50, o0: 52, o1: 53 };
export const RAIN = { x0: 29, y0: 4, x1: 37, y1: 14, o0: 32, o1: 34 };
// The drain is under the whole of the foot's sensor, the stem's tile and one either side, so the
// stream runs into the sensor's box and down, and nothing is left standing in it when it stops.
export const DRAIN = { x0: 32, x1: 34, y: 56 };
export const FLOOR = 56;

// A lamp that does nothing, for a tank to be wired from: a check sets its `out` to throw it.
const lamp = (id, x) => ({ kind: 'lamp', id, x: x * TILE, y: 30 * TILE });

export const climb = {
  id: 'vine-climb',
  name: 'Vine climb',
  build() {
    const { tiles, fill, tank, drain } = sheet();
    // A room 58 tiles wide, its floor the top of row 56, walled on every side.
    fill(0, 0, W - 1, 1, ROCK);
    fill(0, FLOOR, W - 1, H - 1, ROCK);
    fill(0, 0, 1, H - 1, ROCK);
    fill(60, 0, W - 1, H - 1, ROCK);
    fill(WALL.x0, WALL.top, WALL.x1, FLOOR - 1, ROCK);
    drain(DRAIN.x0, DRAIN.x1, DRAIN.y);
    const feed = tank(FEED.x0, FEED.y0, FEED.x1, FEED.y1, FEED.o0, FEED.o1);
    const rain = tank(RAIN.x0, RAIN.y0, RAIN.x1, RAIN.y1, RAIN.o0, RAIN.o1);
    const parts = [
      lamp('tap', 40),
      lamp('rain', 12),
      { kind: 'tank', id: 'feed', from: 'tap', ...feed },
      { kind: 'tank', id: 'raintank', from: 'rain', ...rain },
      { kind: 'vine', id: 'vine', ...VINE },
      // On the ledge, a gem: the place the climb is for, which the proof is asked to reach.
      { kind: 'gem', id: 'top', x: (WALL.x0 + 4) * TILE, y: WALL.top * TILE - 8 },
    ];
    // The player starts on the floor right of the vine, clear of where its first leaf opens.
    return { tiles, base: maskOf(tiles), start: { x: 38 * TILE, y: FLOOR * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
  },
};

// Climbs a grown vine leaf by leaf with the controls a player has (left, right and the jet), one
// call a step or a frame: from wherever they stand, the jet held until their feet are a little over
// the next leaf's top while they steer over it, then let go, to fall onto it; on it, nothing held
// until the tank is full again; and from the top leaf, a walk onto the ledge. `st` is the climb's
// own note, made by `climbing()`, and gives back the controls to hold. It says where it is in `st`:
// `landings`, one { n, feet, fuel } for each leaf landed on, with the fuel the tank had once full
// again; `done` once they stand on the ledge; `failed`, a sentence, if a leaf took too long.
export const climbing = (vine = 'vine') => ({ vine, n: 1, up: false, landings: [], since: null, done: false, failed: null });

export function climbStep(g, st) {
  const v = g.byId[st.vine];
  const p = g.player;
  const feet = p.y + T.playerH;
  st.since ??= g.time;
  if (st.done || st.failed) return {};
  if (g.time - st.since > 8) {
    st.failed = `leaf ${st.n} was not landed on in 8 seconds: the player is at ${p.x.toFixed(1)}, ${feet.toFixed(1)}`;
    return {};
  }
  // The ledge: walk left onto it until wholly on the rock.
  if (st.n > v.height) {
    if (p.onGround && Math.abs(feet - WALL.top * TILE) < 0.5 && p.x + T.playerW <= (WALL.x1 + 1) * TILE) {
      st.done = true;
      return {};
    }
    return { left: true };
  }
  const k = st.n;
  const side = v.lean === 'left' ? -1 : v.lean === 'right' ? 1 : k % 2 ? 1 : -1;
  const x0 = (v.x + side) * TILE;
  const top = (v.y + 1 - k) * TILE;
  const over = p.x < x0 + TILE && p.x + T.playerW > x0;
  if (p.onGround && Math.abs(feet - top) < 0.5 && over) {
    // Landed: nothing held until the tank is full, and then the next leaf.
    if (p.fuel < 1) return {};
    st.landings.push({ n: k, feet, fuel: p.fuel });
    st.n++;
    st.up = false;
    st.since = g.time;
    return {};
  }
  if (p.onGround) {
    st.up = false;
    if (p.fuel < 1) return {};
    if (feet > top) st.up = true;
  }
  if (st.up && feet <= top - 6) st.up = false;
  // Steered over the leaf's middle, by the speed across that would bring them there.
  const want = Math.max(-T.maxRun, Math.min(T.maxRun, (x0 + TILE / 2 - (p.x + T.playerW / 2)) * 8));
  return { jet: st.up, left: p.vx > want + 8, right: p.vx < want - 8 };
}

export const LABS = [climb];
export default LABS;
