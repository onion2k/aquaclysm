// The made-up levels the crate's and the treadle's check on the real liquid is made in
// (tools/kinds/crate/liquid.mjs, served by tools/kinds/lab.js), each a registry entry `{ id, name,
// build() }`. Not a check, which is why it is not an .mjs. The page's address may change a level,
// as tools/kinds/water.js's do: `sill` (the sill's height, in tiles), `deep` (the tank's inner height,
// which sets how deep the trough floods), `gate` (the width of the gate over the drain, in tiles), `drainat` (its
// first tile), `stop` (0 for no grate wall past the plate) and `stopat` (its tile), `stream` (1 to put the tank over the
// plate) and `crateon` (the crate's x in pixels, to start it somewhere else).
//
// A trough: a basin 24 tiles across, its floor the top of row 56 and its walls ten tiles high, with a
// sill across it a tile high, a plate three tiles wide in a notch in its floor on the far side of the
// sill, and over a drain at its far end a gate that a lamp lifts. A tank over its near end floods it
// when the lamp `tap` says, and the water runs to the far end and out through the gate when the lamp
// `gate` is lifted, the water coming back to the tank by the drain. A crate stands on the near
// floor.
import { sheet, maskOf, TILE, W, H, ROCK, EMPTY, GRATE } from '../../../src/levels/grid.js';
import { T } from '../../../src/tuning.js';

const asked = (name, fallback) => {
  const v = globalThis.location ? new URLSearchParams(globalThis.location.search).get(name) : null;
  return v === null ? fallback : Number(v);
};

export const TROUGH = { x0: 14, x1: 37, floor: 56, top: 46, sill: 24, plate: { x: 28, w: 3 }, drain: [32, 35], crate: 19, mouth: [16, 17] };

// The room: 58 tiles wide, walled, its floor the top of row 56, the trough cut in it by two walls.
function shell() {
  const s = sheet();
  s.fill(0, 0, W - 1, 1, ROCK);
  s.fill(0, 56, W - 1, H - 1, ROCK);
  s.fill(0, 0, 1, H - 1, ROCK);
  s.fill(60, 0, W - 1, H - 1, ROCK);
  return s;
}
const plain = { stages: [], medals: [], splits: [] };
const lamp = (id, x) => ({ kind: 'lamp', id, x: x * TILE, y: 50 * TILE });

// What a build gives for a crate and its plate, with the trough as drawn or as the page's address changes it.
export function build({ crate = true, plate = true, tank = true, drained = true } = {}) {
  const { tiles, fill, tank: make, drain } = shell();
  const sill = asked('sill', 1);
  const deep = asked('deep', 12);
  const gate = asked('gate', TROUGH.drain[1] - TROUGH.drain[0] + 1);
  const at = asked('drainat', TROUGH.drain[0]);
  fill(TROUGH.x0 - 1, TROUGH.top, TROUGH.x0 - 1, TROUGH.floor - 1, ROCK);
  fill(TROUGH.x1 + 1, TROUGH.top, TROUGH.x1 + 1, TROUGH.floor - 1, ROCK);
  fill(TROUGH.sill, TROUGH.floor - sill, TROUGH.sill, TROUGH.floor - 1, ROCK);
  if (plate) fill(TROUGH.plate.x, TROUGH.floor, TROUGH.plate.x + TROUGH.plate.w - 1, TROUGH.floor, EMPTY);
  if (asked('stop', 1)) fill(asked('stopat', TROUGH.plate.x + TROUGH.plate.w), TROUGH.top + 1, asked('stopat', TROUGH.plate.x + TROUGH.plate.w), TROUGH.floor - 1, GRATE);
  if (drained) drain(at, at + gate - 1, TROUGH.floor);
  const parts = [lamp('tap', 4), lamp('lift', 6)];
  // `stream`: the tank is over the plate instead of the near end, for a stream that runs over a crate on it.
  const mouth = asked('stream', 0) ? [TROUGH.plate.x + 1, TROUGH.plate.x + asked('mouthw', 2)] : TROUGH.mouth;
  if (tank) {
    const held = make(mouth[0] - 6, TROUGH.top - 4 - deep, mouth[0] + 5, TROUGH.top - 4, mouth[0], mouth[1]);
    parts.push({ kind: 'tank', id: 'tank', from: 'tap', ...held });
  }
  if (drained) parts.push({ kind: 'bars', id: 'gate', flavour: 'gate', from: 'lift', x: at, y: TROUGH.floor, w: gate, h: 1 });
  if (plate) parts.push({ kind: 'treadle', id: 'plate', x: TROUGH.plate.x, y: TROUGH.floor, w: TROUGH.plate.w });
  if (plate) parts.push({ kind: 'bars', id: 'board', flavour: 'door', from: 'plate', x: 46, y: 54, w: 2, h: 2 });
  // `crateon`: the crate starts on the plate, at rest, where the page's address asks.
  const on = asked('crateon', 0);
  if (crate) parts.push({ kind: 'crate', id: 'crate', x: on ? on : TROUGH.crate * TILE, y: TROUGH.floor * TILE - 8 });
  return { tiles, base: maskOf(tiles), start: { x: 50 * TILE, y: TROUGH.floor * TILE - T.playerH }, parts, ...plain };
}

export const trough = { id: 'crate-trough', name: 'Crate trough', build: () => build() };

export const LABS = [trough];
