// A piece (src/levels/pieces/index.js): a crate and the treadle it is shoved onto, in a pen at the west end of a room's floor. The plate is a notch three tiles wide in the
// floor against the west wall, where the crate stays for good once on it (a crate on a plate flush against a wall at one end stays; Ballast); a ridge two tiles tall at the
// pen's east keeps the crate from being shoved against the room's hatch (a crate shoved flush against a hatch two tiles tall is a lock: Ballast). The plate drives a gate
// (a gutter's hole, `holeGate: { id, from: <plate> }`) elsewhere: shut, that gate holds its water and does not lose it, so a crate put on late costs nothing (Deadweight).
import { ROCK, EMPTY, TILE } from '../grid.js';

export const CARD = {
  says: 'the crate on the plate, the gate it drives is open; off it, shut; a shut gate in a floor keeps the water standing on it, so the crate is a key and not a timing',
  takes: { gate: 'a gutter\'s hole made a gate (`holeGate`), wired from the plate, its gap plugged' },
  gives: { on: [0.95, 1.0], off: [0, 0.02] },
  measured: '2026-12-02, the GPU, speed 4, tools/pieces/pour.mjs: the crate on its plate 0.974 to 0.978 into the funnel and jar under the gated hole, off it 0.000 x3, of what left the tank',
  from: 'Deadweight, Waterworks',
};

// `x0` the room's west wall's first air column, `floor` its floor row; `plate` the plate's width, `crate` the crate's column, `ridge` the ridge's.
export function draw(s, { x0, floor, plate = 3, crate = x0 + 4, ridge = x0 + 12, crateId = 'crate1', id = 'plate1' }) {
  s.fill(x0, floor, x0 + plate - 1, floor, EMPTY);
  s.fill(ridge, floor - 2, ridge + 1, floor - 1, ROCK);
  return {
    parts: [
      { kind: 'crate', id: crateId, x: crate * TILE, y: (floor - 1) * TILE },
      { kind: 'treadle', id, x: x0, y: floor, w: plate },
    ],
    blocks: [],
    shut: [],
    in: null,
    out: [],
    stands: [{ x: crate, y: floor }],
    rooms: [],
    put: { [crateId]: { x: x0 * TILE, y: (floor - 1) * TILE, vx: 0, vy: 0 }, [id]: { out: 1, down: true, since: 0 } },
  };
}
