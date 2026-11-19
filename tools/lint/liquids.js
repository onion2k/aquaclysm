// The made-up levels the liquids' lessons are broken in, for tools/lint.mjs, as tools/lint/levels.js
// has the rest: for each rule, a level built to break it and the same level put right. A vessel that
// wants a liquid must be fed it: green by a green source, or by a yellow one and a water one that meet
// over it; yellow by a yellow one; water by a water one. Each is cut out of solid rock, x 2 to 60 and rows 2 to 55, its floor
// the top of row 56. Not a check, which is why it is not an .mjs.
import { sheet, maskOf, TILE, W, H, ROCK, EMPTY } from '../../src/levels/grid.js';
import { T } from '../../src/tuning.js';

function level(id, paint) {
  const s = sheet();
  s.fill(0, 0, W - 1, H - 1, ROCK);
  s.fill(2, 2, 60, 55, EMPTY);
  const parts = paint(s) ?? [];
  return { id, tiles: s.tiles, base: maskOf(s.tiles), start: { x: 3 * TILE, y: 56 * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
}
const tap = { kind: 'lever', id: 'tap', x: 4, y: 54, on: true };

// A vessel, and what feeds it: one tank over its left half and one over its right, each pouring the
// liquid it is told (`water` if a name is left out, and no tank at all for `null`). The bucket hauls a
// gate, as level one's does; the well drives a lift; the wheel is a wheel with a zone to fall through.
const VESSEL = {
  bucket: (extra) => [
    { kind: 'bucket', id: 'vessel', x: 30, y: 44, w: 14, h: 8, drop: 24, need: 100, ...extra },
    { kind: 'bars', id: 'gate', flavour: 'gate', from: 'vessel', x: 48, y: 48, w: 2, h: 8 },
  ],
  well: (extra) => [
    { kind: 'well', id: 'vessel', x: 30, y: 40, w: 14, h: 16, ...extra },
    { kind: 'lift', id: 'lift', from: 'vessel', x: 50, y: 56, w: 6, travel: 120 },
  ],
  wheel: (extra) => [{ kind: 'wheel', id: 'vessel', cx: 37 * TILE, cy: 46 * TILE, r: 22, zone: { x: 30, y: 40, w: 14, h: 12 }, need: 100, ...extra }],
};
const room = (id, kind, wants, [left, right]) =>
  level(id, ({ fill, tank, drain }) => {
    // The drain stops short of the lift's seat, which has to be open air over its floor.
    drain(2, 46, 55);
    fill(48, 2, 49, 47, ROCK);
    // The lift's seat is sunk into the floor and runs on two tiles past it, as level one's does.
    if (kind === 'well') fill(48, 56, 55, 56, EMPTY);
    const out = [tap];
    if (left !== null) out.push({ kind: 'tank', id: 'left', from: 'tap', ...(left ? { liquid: left } : {}), ...tank(29, 25, 35, 36, 31, 33) });
    if (right !== null) out.push({ kind: 'tank', id: 'right', from: 'tap', ...(right ? { liquid: right } : {}), ...tank(38, 25, 44, 36, 40, 42) });
    return [...out, ...VESSEL[kind]({ wants })];
  });

// For each kind of vessel, four rules: what wants green is fed yellow with water or green, and not
// yellow alone, nor water alone; what wants yellow is fed some; and what wants water is fed some.
const cases = (kind) => [
  {
    rule: `a ${kind} that wants green is fed green, or yellow and water together`,
    holder: kind,
    broke: 'two yellow tanks over it, and no water to meet them',
    says: new RegExp(`the ${kind} "vessel" at tile \\d+, \\d+ wants green, and what feeds it \\("left" and "right"\\) does not bring both yellow and water, or green`),
    make: (b) => room(`${kind}-green`, kind, 'green', b ? ['yellow', 'yellow'] : ['yellow', 'water']),
  },
  {
    rule: `a ${kind} that wants green is fed green, or yellow and water together (a water tank alone)`,
    holder: kind,
    broke: 'water alone over it',
    says: new RegExp(`the ${kind} "vessel" at tile \\d+, \\d+ wants green`),
    make: (b) => room(`${kind}-green-water`, kind, 'green', b ? ['water', null] : ['green', null]),
  },
  {
    rule: `a ${kind} that wants yellow is fed yellow`,
    holder: kind,
    broke: 'a water tank and a green one over it',
    says: new RegExp(`the ${kind} "vessel" at tile \\d+, \\d+ wants yellow, and what feeds it \\("left" and "right"\\) pours none`),
    make: (b) => room(`${kind}-yellow`, kind, 'yellow', b ? ['water', 'green'] : ['water', 'yellow']),
  },
  {
    rule: `a ${kind} that wants water is fed water`,
    holder: kind,
    broke: 'a yellow tank and a green one over it, and no water',
    says: new RegExp(`the ${kind} "vessel" at tile \\d+, \\d+ wants water, and what feeds it \\("left" and "right"\\) pours none`),
    make: (b) => room(`${kind}-water`, kind, 'water', b ? ['yellow', 'green'] : ['yellow', 'water']),
  },
];

export const LIQUID_CASES = ['bucket', 'well', 'wheel'].flatMap(cases);
