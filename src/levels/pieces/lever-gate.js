// A piece (src/levels/pieces/index.js): a gutter whose gap is a gate of `bars` wired from a lever, the lever high on the room's wall (a hop of five rows over the floor, so
// a walk does not throw it). The lever starts on and the gate open, since a gate in a floor can only open: a gate across a tunnel holds the water back and leaves it to
// spill where it will (Sluicegate). So the player throws it off. A lever's `put` for the pour tool is `{ on, out, swing }`: its picture reads `swing`.
import * as gutter from './gutter.js';


export const CARD = {
  says: 'the lever thrown off, the gate is a floor and the stream goes on down the hole; left on, the gate is a hole and the stream falling on it is lost',
  takes: { width: [1, 2], over: 'the gate (under part of a wider stream it loses that part: Sluicegate\'s gate under half its shaft lost 0.51)' },
  gives: { shut: [0.95, 1.0], open: [0, 0.02] },
  measured: '2026-12-02, the GPU, speed 4, tools/pieces/pour.mjs: thrown off 0.974 x3 into the funnel and jar under its hole, left on 0.000 x3, of what left the tank, the gate under the whole stream',
  from: 'Sluicegate, Waterworks',
};

// As a gutter's, with `lever: { x, y }` in tiles (its top left), `id` the lever's and `gateId` the gate's.
export function draw(s, { lever, id = 'lever1', gateId = 'gate1', ...rest }) {
  const g = gutter.draw(s, { ...rest, gate: { id: gateId, from: id } });
  return { ...g, parts: [{ kind: 'lever', id, x: lever.x, y: lever.y, on: true }, ...g.parts], put: { [id]: { on: false, out: 0, swing: 0 } } };
}
