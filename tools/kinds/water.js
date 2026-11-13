// The made-up levels the water toys are proved in, each a registry entry `{ id, name, build() }`
// as src/levels/index.js has them: imported in Node by the checks, and served to the page for
// the length of a check by tools/kinds/stage.js. None is a real level, and none is kept. A level
// may be changed by the page's address, which Node has none of: `rise`, `water`, `shaft`, `top`,
// `pocket`, `wall` and `from` for the fountain's room.
import { sheet, maskOf, TILE, W, H, ROCK, GRATE } from '../../src/levels/grid.js';
import { T } from '../../src/tuning.js';

// What the page's address says, in the browser; the fallback in Node.
const asked = (name, fallback) => {
  const v = globalThis.location ? new URLSearchParams(globalThis.location.search).get(name) : null;
  return v === null ? fallback : Number(v);
};

// A room 58 tiles wide, its floor the top of row 56, walled on every side.
const shell = () => {
  const s = sheet();
  s.fill(0, 0, W - 1, 1, ROCK);
  s.fill(0, 56, W - 1, H - 1, ROCK);
  s.fill(0, 0, 1, H - 1, ROCK);
  s.fill(60, 0, W - 1, H - 1, ROCK);
  return s;
};
const plain = { stages: [], medals: [], splits: [] };
// A lamp that does nothing, for a part to be wired from: a check sets its `out` to throw the part.
const lever = { kind: 'lamp', id: 'lever', x: 6 * TILE, y: 50 * TILE };

// The nozzle's place, and the height the fountain is to hold the player at, in tiles.
export const NOZZLE = { x: 30, y: 55 };
export const RISE = 13;
// The ledge beside the column, which the jetpack alone cannot reach from the floor: its top a tile
// under where the column holds the player's feet, since they bob by a few pixels there and must
// clear its edge to step off onto it. It is a grate, so the spray from the column's head falls
// through it to the drain below and none of the fountain's water is left standing on it.
export const LEDGE = { x0: 32, x1: 40, y: NOZZLE.y - RISE + 1 };

// A fountain in a room whose floor is a drain from wall to wall, so that all its water comes back,
// with a ledge beside it at the height it rises to and a gem on the ledge. Wired to the lamp with
// `from=1`, so a check can turn it on and off; otherwise always on.
export const room = {
  id: 'fountain-room',
  name: 'Fountain room',
  build() {
    const { tiles, fill, drain } = shell();
    drain(2, 59, 55);
    fill(LEDGE.x0, LEDGE.y, LEDGE.x1, LEDGE.y, GRATE);
    // A shaft about the nozzle, this many tiles wide inside, from the floor up to row `top`.
    const shaft = asked('shaft', 0);
    if (shaft) {
      const a = NOZZLE.x - Math.floor((shaft - 1) / 2) - 1;
      fill(a, asked('top', 10), a, 54, ROCK);
      fill(a + shaft + 1, asked('top', 10), a + shaft + 1, 54, ROCK);
    }
    // A pocket two tiles wide sunk a tile into the floor, the nozzle in the middle of it.
    const pocket = asked('pocket', 0);
    if (pocket) {
      fill(NOZZLE.x - 1, 54, NOZZLE.x - 1, 54, ROCK);
      fill(NOZZLE.x + 2, 54, NOZZLE.x + 2, 54, ROCK);
    }
    // A wall this many tiles high against the nozzle's left: a player walking left into it stops
    // flush with it, which is over the middle of the nozzle, where the column takes them up.
    const wall = asked('wall', 0);
    if (wall) fill(NOZZLE.x - 1, 55 - wall, NOZZLE.x - 1, 54, ROCK);
    const wired = asked('from', 1) ? { from: 'lever' } : {};
    const water = asked('water', 0);
    const fountain = { kind: 'fountain', id: 'fountain', ...wired, x: NOZZLE.x + (pocket ? 0.5 : 0), y: NOZZLE.y, rise: asked('rise', RISE), ...(water ? { water } : {}) };
    const gem = { kind: 'gem', id: 'gem', x: (LEDGE.x0 + 4) * TILE, y: LEDGE.y * TILE - 6 };
    return { tiles, base: maskOf(tiles), start: { x: 8 * TILE, y: 55 * TILE - T.playerH }, parts: [lever, fountain, gem], ...plain };
  },
};

// The basin a crate rides: twelve tiles across and nine deep, with no drain, under a tank that
// floods it once the lamp says so. The crate rests on its floor, a little left of the middle, and
// the player stands on the crate; the tank's stream falls by the basin's right wall, clear of both.
export const BASIN = { x0: 21, x1: 32, floor: 56, top: 47 };
export const basin = {
  id: 'crate-basin',
  name: 'Crate basin',
  build() {
    const { tiles, fill, tank } = shell();
    fill(BASIN.x0 - 1, BASIN.top, BASIN.x0 - 1, BASIN.floor - 1, ROCK);
    fill(BASIN.x1 + 1, BASIN.top, BASIN.x1 + 1, BASIN.floor - 1, ROCK);
    const held = { kind: 'tank', id: 'tank', from: 'lever', ...tank(24, 12, 35, 22, 30, 31) };
    const crate = { kind: 'crate', id: 'crate', x: 25 * TILE, y: BASIN.floor * TILE - 8 };
    return { tiles, base: maskOf(tiles), start: { x: 25 * TILE + 1, y: BASIN.floor * TILE - 8 - T.playerH }, parts: [lever, held, crate], ...plain };
  },
};

// A channel with a current along it: a hopper with a hole in its floor pours in at its left end,
// and its water runs right along the channel to a drain at the far end and comes back into the
// hopper, so the current never stops. A crate sits in the channel a little way from where the
// water lands.
export const CHANNEL = { x0: 2, x1: 40, floor: 56, drain: [36, 40] };
export const channel = {
  id: 'crate-channel',
  name: 'Crate channel',
  build() {
    const { tiles, fill, tank, drain } = shell();
    fill(CHANNEL.x1 + 1, 40, 59, 55, ROCK);
    drain(CHANNEL.drain[0], CHANNEL.drain[1], 56);
    const { plug, ...hopper } = tank(3, 30, 12, 40, 5, 6);
    const pool = { kind: 'pool', id: 'hopper', ...hopper };
    const crate = { kind: 'crate', id: 'crate', x: 14 * TILE, y: CHANNEL.floor * TILE - 8 };
    return { tiles, base: maskOf(tiles), start: { x: 30 * TILE, y: 56 * TILE - T.playerH }, parts: [pool, crate], ...plain };
  },
};

export const LABS = [room, basin, channel];
