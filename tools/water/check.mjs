// The water count, checked in Node with made-up particles, before any page is opened (tools/water/count.js; tools/water.mjs is the tool that
// reads a real game with it): which tile a particle is in, which edge of a box is inside, which of two boxes that overlap has a particle, how
// a particle that waits to come back and one that is gone are counted and that neither lies in a room, a source with none, a source the
// level does not have, a box that is no box, and the table's words and their widths.
//
//   node tools/water/check.mjs
import '../steady.mjs';
import { TILE } from '../../src/levels/grid.js';
import { count, table } from './count.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const throws = (fn) => {
  try {
    fn();
  } catch (e) {
    return e.message;
  }
  return null;
};

// A particle as censusAt() gives it, at pixel (x, y) of source index `s` (so its tag is s + 1), alive unless `tag` says otherwise.
const p = (x, y, s = 0, tag = s + 1) => [x, y, 0, 0, tag, 0];
const sources = ['tank1', 'tank2', 'pipe3'];
const box = { name: 'box', x: 10, y: 20, w: 4, h: 3 };
const inBox = (all, rooms = [box]) => count(all, rooms, sources).rooms[0].total;

// The box is tiles 10 to 13 across and 20 to 22 down: pixels 80 up to but not including 112, and 160 up to but not including 184.
const edges = [
  ['the left edge', p(10 * TILE, 21 * TILE), 1],
  ['a pixel left of the left edge', p(10 * TILE - 0.01, 21 * TILE), 0],
  ['the right edge, which is the next tile', p(14 * TILE, 21 * TILE), 0],
  ['a pixel inside the right edge', p(14 * TILE - 0.01, 21 * TILE), 1],
  ['the top edge', p(11 * TILE, 20 * TILE), 1],
  ['a pixel over the top edge', p(11 * TILE, 20 * TILE - 0.01), 0],
  ['the bottom edge, which is the next tile', p(11 * TILE, 23 * TILE), 0],
  ['a pixel inside the bottom edge', p(11 * TILE, 23 * TILE - 0.01), 1],
  ['the top left corner', p(10 * TILE, 20 * TILE), 1],
  ['the bottom right corner tile', p(14 * TILE - 0.5, 23 * TILE - 0.5), 1],
  ['the corner just outside', p(14 * TILE, 23 * TILE), 0],
];
for (const [what, particle, want] of edges) check(`a particle on ${what} is ${want ? 'in' : 'out of'} the box`, inBox([particle]) === want, `${inBox([particle])}`);
check('a particle at a negative place is elsewhere and not an error', count([p(-3, -3)], [box], sources).elsewhere.total === 1);

// What is counted, for whom.
{
  const all = [p(85, 165, 0), p(85, 165, 0), p(90, 170, 2), p(0, 0, 1), p(0, 0, 1), p(0, 0, 1), p(85, 165, 1, -2), p(0, 0, 0, -1), p(5, 5, 0, 0), p(85, 165, 0, 0)];
  const c = count(all, [box], sources);
  check('each source is counted in the box on its own', c.rooms[0].bySource.join() === '2,0,1', c.rooms[0].bySource.join());
  check('and what lies outside every box is elsewhere, by source', c.elsewhere.bySource.join() === '0,3,0' && c.elsewhere.total === 3, c.elsewhere.bySource.join());
  check('a particle waiting to come back is counted as waiting, in no room, whatever its place', c.waiting === 2 && c.rooms[0].total === 3, `${c.waiting} waiting, ${c.rooms[0].total} in the box`);
  check('a particle that is gone is counted as gone, in no room, whatever its place', c.gone === 2, `${c.gone}`);
  check('the total is every particle given', c.total === all.length, `${c.total}`);
  check('and the live ones in the rooms and elsewhere, the waiting and the gone are the total', c.rooms[0].total + c.elsewhere.total + c.waiting + c.gone === c.total);
}
{
  const c = count([p(85, 165, 0)], [box], sources);
  check('a source with none says 0 and keeps its column', c.rooms[0].bySource.length === 3 && c.rooms[0].bySource[2] === 0 && c.elsewhere.bySource[2] === 0);
  const empty = count([], [box], sources);
  check('no particles at all is a count of nothing, not an error', empty.total === 0 && empty.elsewhere.total === 0 && empty.waiting === 0 && empty.gone === 0);
  const noBoxes = count([p(1, 1, 1)], [], sources);
  check('no boxes at all puts everything elsewhere', noBoxes.rooms.length === 0 && noBoxes.elsewhere.bySource.join() === '0,1,0');
}

// Boxes that overlap: the first named has the particle, once.
{
  const a = { name: 'lock', x: 10, y: 20, w: 4, h: 3 };
  const b = { name: 'room', x: 8, y: 18, w: 10, h: 10 };
  const at = p(11 * TILE, 21 * TILE);
  const ab = count([at], [a, b], sources);
  const ba = count([at], [b, a], sources);
  check("a particle in two boxes that overlap is the first box's, and only its", ab.rooms[0].total === 1 && ab.rooms[1].total === 0, `${ab.rooms.map((r) => r.total)}`);
  check('and the other way about when the boxes are listed the other way about', ba.rooms[0].total === 1 && ba.rooms[1].total === 0, `${ba.rooms.map((r) => r.total)}`);
  check('a particle counted once is not also elsewhere', ab.elsewhere.total === 0 && ab.total === 1);
  const outer = p(16 * TILE, 26 * TILE);
  check("a particle in the larger box and not the smaller is the larger's", count([outer], [a, b], sources).rooms[1].total === 1);
}

// Refusals, which name what is wrong.
{
  const bad = (rooms) => throws(() => count([], rooms, sources));
  check('a box of no width is refused by name', /"thin"/.test(bad([{ name: 'thin', x: 0, y: 0, w: 0, h: 3 }]) ?? ''));
  check('a box of no height is refused by name', /"flat"/.test(bad([{ name: 'flat', x: 0, y: 0, w: 3, h: 0 }]) ?? ''));
  check('a box with a number that is not one is refused by name', /"nan"/.test(bad([{ name: 'nan', x: NaN, y: 0, w: 3, h: 3 }]) ?? ''));
  check('two boxes of one name are refused, since a row is read by its name', /"box"/.test(bad([box, { ...box, x: 0 }]) ?? ''));
  check('a box with no name is refused', bad([{ x: 0, y: 0, w: 1, h: 1 }]) !== null);
  const alien = throws(() => count([p(0, 0, 5)], [box], sources));
  check('a particle of a source the level has not got is refused, saying which', /source 6/.test(alien ?? '') && /3 sources/.test(alien ?? ''), `${alien}`);
  check('the same source named twice is refused', throws(() => count([], [box], ['a', 'a'])) !== null);
}

// The table.
{
  const all = [p(85, 165, 0), p(85, 165, 0), p(90, 170, 2), p(0, 0, 1), p(0, 0, 1, -2), p(0, 0, 0, 0)];
  const wide = { name: "the fourth lock's shaft", x: 10, y: 20, w: 4, h: 3 };
  const text = table(count(all, [wide, { name: 'room', x: 50, y: 50, w: 1, h: 1 }], sources), { at: 123.456 });
  const lines = text.split('\n');
  console.log(text.replace(/^/gm, '    | '));
  check("the table says the game's clock it was read at", /123\.5 s/.test(lines[0]), lines[0]);
  const head = lines.find((l) => /tank1/.test(l));
  check('the table has a column for each source by its id, then the total', head && /tank1\s+tank2\s+pipe3\s+total/.test(head), `${head}`);
  const row = lines.find((l) => l.startsWith(wide.name));
  check("a row begins with its box's name, and its figures are those of the count", row && row.trim().split(/\s+/).slice(-4).join(' ') === '2 0 1 3', `${row}`);
  check('every row of the grid is as wide as its head, so that the columns stand', [head, row, lines.find((l) => l.startsWith('room')), lines.find((l) => l.startsWith('elsewhere'))].every((l) => l && l.length === head.length), lines.map((l) => l.length).join(','));
  check('a box that holds nothing has a row of noughts', /^room\s+0\s+0\s+0\s+0$/.test(lines.find((l) => l.startsWith('room')) ?? ''));
  check('elsewhere is a row of its own', /^elsewhere\s+0\s+1\s+0\s+1$/.test(lines.find((l) => l.startsWith('elsewhere')) ?? ''), `${lines.find((l) => l.startsWith('elsewhere'))}`);
  check('the table says what waits, what is gone and the total', /waiting to come back 1/.test(text) && /gone 1/.test(text) && /total 6/.test(text), lines.slice(-2).join(' / '));
  check('a count read without a clock is worded without one', !/NaN|undefined/.test(table(count(all, [box], sources))));
}

process.exit(failed ? 1 : 0);
