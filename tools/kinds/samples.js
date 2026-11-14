// Levels with two of every kind there is, each built from what the kind says a made-up one of it
// looks like (`sample` on its rule, in src/parts/): the one in each half of the level, the second
// the first moved half the level's width to the right, each in a room of its own with a floor under
// it, so that nothing of one is drawn over another and a twin is far from its first. A kind that
// may have one part in a level (`one`) has one, in the first half. As many levels as the rooms take
// are made. tools/drawn.mjs and tools/sparks.mjs draw and storm these, and so take in a new kind as
// soon as it says what it looks like, without being told of it. Not a check, which is why it is not
// an .mjs.
//
// Each level is a level as `createGame` takes it, with besides, not enumerable:
//
//   rooms     each { kind, id, half, x0, y0, x1, y1, sample }: the kind's room in level pixels, the
//             id of the part it is for, and the sample it was made from
//   roomOf    the room each part is in, by the part's id
//   pairs     for each kind with a twin, [the first, its twin], by id
import * as KINDS from '../../src/parts/index.js';
import { sheet, maskOf, TILE, W, H, ROCK } from '../../src/level.js';
import { T } from '../../src/tuning.js';
import { createGame } from '../../src/game.js';

const HALF = W / 2;
// Where a room may be, in tiles, in each half: inside the walls, with a tile between rooms.
const LEFT = 3;
const RIGHT = HALF - 2;
const TOP = 3;
const BOTTOM = H - 3;

// The rooms laid out in rows from the top, left to right, each row as tall as its tallest room
// and a floor; a room that does not fit starts another level.
function layout(samples) {
  const pages = [[]];
  let x = LEFT;
  let y = TOP;
  let tall = 0;
  for (const s of samples) {
    const [w, h] = s.sample.size;
    if (x + w > RIGHT) {
      x = LEFT;
      y += tall + 2;
      tall = 0;
    }
    if (y + h + 1 > BOTTOM) {
      pages.push([]);
      x = LEFT;
      y = TOP;
      tall = 0;
    }
    pages.at(-1).push({ ...s, x, y, w, h });
    x += w + 1;
    tall = Math.max(tall, h);
  }
  return pages;
}

export function twoOfEverything(kinds = KINDS) {
  const samples = Object.entries(kinds)
    .filter(([, k]) => k.sample)
    .map(([kind, k]) => ({ kind, sample: k.sample }));
  // A level holds only so many sensors and sources of water, and two of every kind there is want
  // more than one level has once the kit is large: a set of rooms that makes a level the game
  // refuses for that is split in two, and each half laid out again, until every level is one the
  // game will make. Anything else the game refuses is the kit's own fault, and is thrown as it is.
  const full = (lv) => {
    try {
      createGame(lv, kinds);
      return false;
    } catch (e) {
      if (/asks for more sensors than there are|the mask can name only the first/.test(e.message)) return true;
      throw e;
    }
  };
  const fit = (some) => {
    const made = pagesOf(some, kinds);
    if (some.length < 2 || !made.some(full)) return made;
    const half = Math.ceil(some.length / 2);
    return [...fit(some.slice(0, half)), ...fit(some.slice(half))];
  };
  return fit(samples).map((lv, n) => Object.defineProperty(lv, 'id', { value: `every kind ${n + 1}`, enumerable: true, writable: true }));
}

function pagesOf(samples, kinds) {
  return layout(samples).map((page, n) => {
    const { tiles, fill, tank, trough, drain } = sheet();
    fill(0, 0, W - 1, H - 1, ROCK);
    const parts = [];
    const rooms = [];
    const roomOf = {};
    const pairs = [];
    for (const r of page) {
      const ids = [];
      for (const half of r.sample.one ? [0] : [0, 1]) {
        const x = r.x + half * HALF;
        // The room's air, and its floor under it.
        fill(x, r.y, x + r.w - 1, r.y + r.h - 1, 0);
        const room = {
          x,
          y: r.y,
          w: r.w,
          h: r.h,
          tile: TILE,
          X: x * TILE,
          Y: r.y * TILE,
          floor: (r.y + r.h) * TILE,
          id: (name) => `${r.kind}-${name}${half ? 'B' : 'A'}`,
          fill,
          tank,
          trough,
          drain,
        };
        const made = r.sample.make(room);
        const own = made.find((d) => d.kind === r.kind);
        const box = { kind: r.kind, id: own.id, half, x0: room.X, y0: room.Y, x1: (x + r.w) * TILE, y1: room.floor, sample: r.sample };
        rooms.push(box);
        for (const d of made) roomOf[d.id] = box;
        parts.push(...made);
        ids.push(own.id);
      }
      if (ids.length === 2) pairs.push(ids);
    }
    // The player starts on the floor of the first room, at its left.
    const first = page[0];
    const level = { id: `every kind ${n + 1}`, tiles, base: maskOf(tiles), start: { x: first.x * TILE + 2, y: (first.y + first.h) * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
    // What is said of the rooms is beside the level and not in it, so the level is still plain
    // data that a tool can copy (the samples hold functions).
    return Object.defineProperties(level, { rooms: { value: rooms }, roomOf: { value: roomOf }, pairs: { value: pairs } });
  });
}

// A part of a level of every kind moved k of the way from how it starts to what it does, as its
// kind's sample says (`move(part, k)`), or as `work` puts it for tools/reach.mjs if the sample says
// `move: 'work'`. Gives back whether it could be moved at all.
export function move(lv, part, k = 1, kinds = KINDS) {
  const s = kinds[part.kind]?.sample;
  if (!s || lv.roomOf[part.id]?.kind !== part.kind) return false;
  if (typeof s.move === 'function') s.move(part, k);
  else if (s.move === 'work' && k > 0) kinds[part.kind].work(part);
  else return false;
  return true;
}
