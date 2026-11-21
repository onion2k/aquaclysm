// The made-up levels the treadle's lessons are broken in, for tools/lint.mjs, as tools/lint/levels.js
// has the rest: for each rule, a level built to break it and the same level put right. Each is cut
// out of solid rock, x 2 to 60 and rows 2 to 55, its floor the top of row 56, with a plate three
// tiles wide in a notch in the floor at tile 30. Not a check, which is why it is not an .mjs.
import { sheet, maskOf, TILE, W, H, ROCK, EMPTY, GRATE } from '../../src/levels/grid.js';
import { T } from '../../src/tuning.js';

function level(id, paint) {
  const s = sheet();
  s.fill(0, 0, W - 1, H - 1, ROCK);
  s.fill(2, 2, 60, 55, EMPTY);
  const parts = paint(s) ?? [];
  return { id, tiles: s.tiles, base: maskOf(s.tiles), start: { x: 3 * TILE, y: 56 * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
}

const board = { kind: 'bars', id: 'board', flavour: 'door', from: 'plate', x: 46, y: 53, w: 2, h: 2 };
// A crate on the floor, in the open, which can be shoved to the plate.
const crate = { kind: 'crate', id: 'crate', x: 20 * TILE, y: 56 * TILE - 8 };

// `wrong` breaks one lesson: 'idle' wires nothing from the plate; 'solid' leaves its notch in rock;
// 'hollow' cuts the floor under the notch away too; 'alone' lays no crate for it; 'walled' lays one
// behind a wall from the ceiling to the floor, where put right the wall has a gap in it; 'drifts' drains the
// level with the plate in open floor, where put right ('held') a grate wall stands at the plate's end.
const plateRoom = (id, wrong = '') =>
  level(id, ({ fill, drain, tank }) => {
    if (wrong !== 'solid') fill(30, 56, 32, 56, EMPTY);
    if (wrong === 'hollow') fill(30, 57, 32, 57, EMPTY);
    if (wrong === 'walled') fill(24, 2, 24, 55, ROCK);
    // The level drains at its far end, and the plate has open floor round it, where put right a grate wall stands at its end.
    if (wrong !== '' && !['idle', 'solid', 'hollow', 'alone', 'walled'].includes(wrong)) {
      drain(40, 42, 56);
      if (wrong !== 'drifts') fill(33, 50, 33, 55, GRATE);
    }
    // A tank over the plate, its mouth two tiles wide or, put right, one.
    const stream = wrong === 'wide' || wrong === 'narrow';
    const held = stream ? tank(25, 40, 36, 46, 31, wrong === 'wide' ? 32 : 31) : null;
    return [...(stream ? [{ kind: 'lamp', id: 'tap', x: 5 * TILE, y: 50 * TILE }, { kind: 'tank', id: 'tank', from: 'tap', ...held }] : []), { kind: 'treadle', id: 'plate', x: 30, y: 56, w: 3 }, ...(wrong === 'idle' ? [] : [wrong === 'near' ? { ...board, x: 35 } : board]), ...(wrong === 'alone' ? [] : [wrong === 'walled' ? { ...crate, x: 16 * TILE } : crate])];
  });

export const TREADLE_CASES = [
  { rule: 'a door a plate holds is further from it than a player walks before it shuts', holder: 'treadle', broke: 'a door two tiles from the plate\'s end', says: /the door "board" is wired from the treadle "plate" and lies 16 pixels from the plate's end/, make: (b) => plateRoom('treadle-near', b ? 'near' : '') },
  { rule: 'a treadle drives something', holder: 'treadle', broke: 'a plate with nothing wired from it', says: /the treadle "plate" at tile 30, 56 drives nothing/, make: (b) => plateRoom('treadle-idle', b ? 'idle' : '') },
  { rule: 'its plate lies in a notch cut open in the floor', holder: 'treadle', broke: 'a plate whose tile row is rock', says: /the treadle "plate" at tile 30, 56 has something solid in the tile row it lies in/, make: (b) => plateRoom('treadle-solid', b ? 'solid' : '') },
  { rule: 'its notch has a floor under it', holder: 'treadle', broke: 'a notch with the floor cut away under it', says: /the treadle "plate" at tile 30, 56 has no floor under its notch/, make: (b) => plateRoom('treadle-hollow', b ? 'hollow' : '') },
  { rule: 'something can press it', holder: 'treadle', broke: 'a plate with no crate in the level and nothing over it', says: /the treadle "plate" at tile 30, 56 has nothing to press it but the player/, make: (b) => plateRoom('treadle-alone', b ? 'alone' : '') },
  { rule: 'a crate can come to it', holder: 'treadle', broke: 'a crate behind a wall from the ceiling to the floor', says: /the treadle "plate" at tile 30, 56 has nothing to press it but the player/, make: (b) => (b ? plateRoom('treadle-walled', 'walled') : plateRoom('treadle-walled', '')) },
  { rule: 'a crate that water carries is stopped just past the plate it is to be left on', holder: 'crate', broke: 'a drained level with open floor round the plate', says: /the crate "crate" can come to the treadle "plate" at tile 30, 56, and the level has a drain, but nothing stops a crate within 10 pixels/, make: (b) => plateRoom('treadle-drifts', b ? 'drifts' : 'held') },
  { rule: 'a stream over a plate a crate is left on comes from a mouth one tile wide', holder: 'crate', broke: 'a tank over the plate with a mouth two tiles wide', says: /the stream of "tank" \(a mouth 2 tiles wide\) runs over the plate/, make: (b) => plateRoom('treadle-stream', b ? 'wide' : 'narrow') },
];
