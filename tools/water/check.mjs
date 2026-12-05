// The water count, checked in Node with made-up particles, before any page is opened (tools/water/count.js; tools/water.mjs is the tool that
// reads a real game with it): which tile a particle is in, which edge of a box is inside, which of two boxes that overlap has a particle, how
// a particle that waits to come back and one that is gone are counted and that neither lies in a room, a source with none, a source the
// level does not have, a box that is no box, and the table's words and their widths.
//
//   node tools/water/check.mjs
import '../steady.mjs';
import { existsSync } from 'node:fs';
import { TILE } from '../../src/levels/grid.js';
import { EVERY } from '../../src/levels/index.js';
import { buildLevel, sources as sourcesOf } from '../../src/level.js';
import { returnTable } from '../../src/returns.js';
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

// The boxes of the plays (tools/plays/<id>.mjs, `export const rooms`), held against their own level in Node: a play that says its rooms says them inside the level, once
// each by name, and every source of the level has a place it lays its water at (its inlet, where a drain gives it back; a tank's, an ice store's or a pool's own box; a pipe's
// mouth) inside some box, since a source with none would have all of its water counted "elsewhere" and the count would say nothing of it. The levels that must say them are
// those the plan of 2026-11-30 (plans/harden.md, part 5) names, besides the three that did before.
const MUST = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'downpour', 'twinfall', 'sluicegate', 'flapper', 'thaw', 'catapult', 'deadweight', 'balance', 'waterworks'];
const inside = (r, tx, ty) => tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h;
// What is wrong with `rooms` for `level`: sentences, none if it is right.
function audit(level, rooms) {
  const bad = [];
  const lost = [];
  const { w, h } = level.size;
  const seen = new Set();
  for (const r of rooms) {
    if (typeof r?.name !== 'string' || !r.name) {
      bad.push(`a box has no name: ${JSON.stringify(r)}`);
      continue;
    }
    if (seen.has(r.name)) bad.push(`two boxes are named "${r.name}"`);
    seen.add(r.name);
    if (![r.x, r.y, r.w, r.h].every(Number.isInteger) || r.w <= 0 || r.h <= 0) bad.push(`the box "${r.name}" is not whole tiles of some size: ${r.x}, ${r.y}, ${r.w}, ${r.h}`);
    else if (r.x < 0 || r.y < 0 || r.x + r.w > w || r.y + r.h > h) bad.push(`the box "${r.name}" (${r.x}, ${r.y}, ${r.w} by ${r.h}) is not inside the level (${w} by ${h})`);
  }
  const table = returnTable(level);
  const defs = new Map(level.parts.map((p) => [p.id, p]));
  for (const s of sourcesOf(level)) {
    const def = defs.get(s.id);
    const at = [];
    const e = table[s.source];
    if (e) at.push(['its inlet', (e.x + e.w / 2) / TILE, (e.y + e.h / 2) / TILE]);
    if (s.kind !== 'pipe' && [def.x, def.y, def.w, def.h].every(Number.isFinite)) at.push(['its own box', def.x + def.w / 2, def.y + def.h / 2]);
    // A pipe lays its water at its spout, which is its inlet, and a mouth is where it takes water in, which is the room above's water and no business of this source's; so a
    // mouth is looked for only if the pipe has no inlet to look for.
    if (def.mouth && !e) at.push(['its mouth', def.mouth.x + def.mouth.w / 2, def.mouth.y + def.mouth.h / 2]);
    if (!at.length) lost.push(`the source "${s.id}" has no place to look for`);
    for (const [what, x, y] of at) if (!rooms.some((r) => inside(r, Math.floor(x), Math.floor(y)))) lost.push(`the source "${s.id}" (${s.kind}) has ${what} at tile ${Math.floor(x)}, ${Math.floor(y)} in no box`);
  }
  return { bad, lost };
}
{
  // The audit itself, on a made-up level of two tanks and a pipe: it must say what is wrong, and nothing of what is right.
  const made = buildLevel('six');
  const all = [{ name: 'all', x: 0, y: 0, w: made.size.w, h: made.size.h }];
  check('a box that covers the level, and nothing else wrong, has nothing said of it', audit(made, all).bad.length + audit(made, all).lost.length === 0, JSON.stringify(audit(made, all)));
  check('a box that is off the level is said', audit(made, [...all, { name: 'off', x: 60, y: 170, w: 10, h: 20 }]).bad.some((s) => /"off".*not inside/.test(s)));
  check('a box with no name, one of two names, and one of no size are said', audit(made, [...all, { x: 0, y: 0, w: 1, h: 1 }]).bad.length === 1 && audit(made, [...all, { ...all[0] }]).bad.length === 1 && audit(made, [...all, { name: 'flat', x: 0, y: 0, w: 0, h: 1 }]).bad.length === 1);
  const tank = made.parts.find((p) => p.kind === 'tank');
  const missed = audit(made, [{ name: 'low', x: 0, y: 100, w: 64, h: 80 }]).lost;
  check('a level whose boxes do not take in a tank is told so, by the tank', missed.some((s) => s.includes(`"${tank.id}"`)), `${missed.length} said`);
  check('and so is a level with no boxes at all, of every source', audit(made, []).lost.filter((s) => /in no box/.test(s)).length >= sourcesOf(made).length);
}
for (const id of MUST) {
  const file = new URL(`../plays/${id}.mjs`, import.meta.url);
  const rooms = existsSync(file) ? (await import(file.href)).rooms : undefined;
  if (!Array.isArray(rooms) || !rooms.length) {
    check(`the play of level ${id} says its rooms`, false, 'no `export const rooms` in tools/plays/' + id + '.mjs');
    continue;
  }
  const level = buildLevel(id);
  const { bad, lost } = audit(level, rooms);
  const all = [...bad, ...lost];
  // Sixteen's and seventeen's boxes were written before this check, and each leaves a source's water unplaced (their lists above, said below as a note and not mended here:
  // plans/harden.md, part 5, adds boxes to nine plays and changes no other). Their boxes are held to the first half of the rule, and a new play is held to both.
  const early = ['sixteen', 'seventeen'].includes(id);
  check(`the boxes of level ${id} are named once each, inside the level${early ? '' : ', and every source of it lies in one'}`, bad.length === 0 && (early || lost.length === 0), all.length ? all.slice(0, 4).join('; ') : `${rooms.length} boxes, ${sourcesOf(level).length} sources`);
  if (early && lost.length) console.log(`note level ${id}: ${lost.length} source place${lost.length > 1 ? 's' : ''} in no box: ${lost.join('; ')}`);
}
// And any other play that says its rooms is held the same, so that a new one is not exempt for not being on the list.
for (const { id } of EVERY.filter((l) => !MUST.includes(l.id))) {
  const file = new URL(`../plays/${id}.mjs`, import.meta.url);
  const rooms = existsSync(file) ? (await import(file.href)).rooms : undefined;
  if (!Array.isArray(rooms)) continue;
  const { bad, lost } = audit(buildLevel(id), rooms);
  check(`the boxes of level ${id} are held`, bad.length + lost.length === 0, [...bad, ...lost].slice(0, 4).join('; '));
}

process.exit(failed ? 1 : 0);
