// Level seventeen, Sluice: its play. (Being built: stage A has only the rooms for tools/water.mjs.)
import { F } from '../../src/levels/seventeen.js';

// The boxes tools/water.mjs bins the water into, in tiles: the great tank, then for each room its tank, its shelf A, its shelf B, its pocket and its cave, then the foot.
export const rooms = [
  { name: 'tankG', x: 21, y: 16, w: 12, h: 8 },
  ...[5, 4, 3, 2, 1].flatMap((k) => {
    const f = F[k];
    return [
      { name: `tank${k}`, x: 5, y: f - 25, w: 11, h: 7 },
      { name: `A${k}`, x: 6, y: f - 17, w: 15, h: 5 },
      { name: `B${k}`, x: 6, y: f - 10, w: 15, h: 5 },
      { name: `pocket${k}`, x: 17, y: f - 3, w: 5, h: 3 },
      { name: `cave${k}`, x: 23, y: f - 9, w: 39, h: 9 },
    ];
  }),
  { name: 'foot', x: 2, y: 167, w: 27, h: 10 },
];
