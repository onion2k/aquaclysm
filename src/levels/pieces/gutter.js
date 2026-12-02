// A piece (src/levels/pieces/index.js): Cascade's junction. A shaft two tiles wide comes down onto a slab with a gap in it two tiles wide; a block in the gap stands the
// stream in the shaft and sends it along a tunnel four rows tall on the slab's top to a hole, two wide, that lets into the next shaft. Under the gap is a room with a
// drain where the gap's water lands, and a hatch two tall at its floor into the shaft the hole lets into, which goes on down past the room.
import { HATCH, EMPTY } from '../grid.js';

export const CARD = {
  says: 'plugged, the stream that comes down the shaft goes on down the hole; open, all of it goes down the gap into the room and is lost on its drain',
  takes: { width: [1, 2], over: 'the gap, or up the tunnel from it (then the gap takes only part: it is run past, not fallen onto)' },
  gives: { through: [0.95, 1.0], open: [0, 0.02] },
  measured: '2026-12-02, the GPU, speed 4, tools/pieces/pour.mjs: plugged 0.974 x3 into the funnel and jar under its hole, open 0.000 x3, of what left the tank',
  from: 'Cascade (any one gap open: the vessel 0.000), Sluicegate, Deadweight, Waterworks',
};

// The tunnel's height in rows over the slab.
export const GUTTER = 4;

// `y` the slab's top row; `gap` and `hole` their west tiles; `from` the row the shaft over the gap begins at (its column is `inX`, the gap's unless said); the room is
// `room` rows tall, from `roomX0` to `roomX1`; `hatchX` the column of its hatch, next to the hole's shaft. With `gate: { id, from }` the gap is no place for a block but a
// floor of `bars` (flavour 'gate') wired from that part: open, a hole the stream is lost down; shut, a floor (src/levels/pieces/lever-gate.js and crate-pen.js).
// With `gap: null` there is no gap, no drain and nothing to plug: the slab is a floor the tunnel runs along to its hole. With `holeGate: { id, from }` the hole is the gate instead: open, the way on; shut, a floor the stream stands on in the tunnel and keeps (Deadweight's gate).
export function draw(s, { y, gap, hole, from, inX = gap, room = 8, roomX0, roomX1, hatchX = hole > gap ? hole - 1 : hole + 2, shaftOn = true, gate = null, holeGate = null }) {
  const cut = (x0, y0, x1, y1) => s.fill(x0, y0, x1, y1, EMPTY);
  if (from !== undefined && from < y - GUTTER) cut(inX, from, inX + 1, y - GUTTER - 1);
  const xs = gap === null ? [inX, hole] : [inX, gap, hole];
  cut(Math.min(...xs), y - GUTTER, Math.max(...xs) + 1, y - 1);
  if (gap !== null) cut(gap, y, gap + 1, y + 1);
  cut(hole, y, hole + 1, y + 1);
  const top = y + 2;
  const floor = top + room;
  cut(roomX0, top, roomX1, floor - 1);
  if (gap !== null) s.drain(gap - 2, gap + 3, floor);
  s.fill(hatchX, floor - 2, hatchX, floor - 1, HATCH);
  if (shaftOn) cut(hole, y + 2, hole + 1, floor + 1);
  const x0 = Math.min(...xs);
  return {
    parts: [...(gate ? [{ kind: 'bars', id: gate.id, flavour: 'gate', from: gate.from, x: gap, y, w: 2, h: 2 }] : []), ...(holeGate ? [{ kind: 'bars', id: holeGate.id, flavour: 'gate', from: holeGate.from, x: hole, y, w: 2, h: 2 }] : [])],
    blocks: gate || gap === null ? [] : [[gap, y]],
    // A gate's cells, for the level's block `plan` as a group of their own: the rules' flood sees no `bars` and takes a planned place as shut.
    shut: [...(gate ? [[gap, y]] : []), ...(holeGate ? [[hole, y]] : [])],
    in: { x: inX, y: from ?? y - GUTTER, w: 2 },
    out: [{ x: hole, y: y + 2, w: 2 }],
    stands: gap === null ? [] : [{ x: gap, y: floor }],
    rooms: [
      { name: `tunnel ${y}`, x: x0, y: y - GUTTER, w: Math.max(...xs) + 2 - x0, h: GUTTER + 2 },
      { name: `room ${y}`, x: roomX0, y: top, w: roomX1 - roomX0 + 1, h: room + 2 },
    ],
    room: { x0: roomX0, x1: roomX1, top, floor },
  };
}
