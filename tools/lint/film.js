// The made-up level the film's lesson is broken in, for tools/lint.mjs, as tools/lint/float.js has the float's: a hole in a floor within a
// run of where a tank's stream lands takes the room's water. Not a check, which is why it is not an .mjs.
import { sheet, maskOf, TILE, W, H, ROCK, EMPTY } from '../../src/levels/grid.js';
import { T } from '../../src/tuning.js';

// A room, x 2 to 60 and rows 2 to 55, its floor the top of row 56, a tank over its middle whose stream lands in a pit a tile deep (tiles 27 to 32,
// with a drain in its floor at its far end, as level twelve's stream lands in the pit of a pipe's mouth: the rules' flood stays in the pit and comes
// home, and it is the film that crosses the pit's wall), and a hole in the floor at tiles 40 to 43, six deep over rock. `wrong` is 'hole' (a hole and nothing between), '' (put right: a drain in the floor between, as level twelve's
// fifth room has) or 'far' (a hole past a run's reach: it is not the rule's).
const room = (id, wrong) => {
  const s = sheet();
  s.fill(0, 0, W - 1, H - 1, ROCK);
  s.fill(2, 2, 60, 55, EMPTY);
  s.fill(27, 56, 32, 56, EMPTY);
  s.drain(27, 28, 57);
  const at = wrong === 'far' ? 54 : 40;
  s.fill(at, 56, at + 3, 61, EMPTY);
  if (wrong === '') s.drain(33, 35, 56);
  const parts = [{ kind: 'lever', id: 'tap', x: 4, y: 54, on: true }, { kind: 'tank', id: 'feed', from: 'tap', ...s.tank(24, 20, 36, 30, 29, 30) }];
  return { id, tiles: s.tiles, base: maskOf(s.tiles), start: { x: 3 * TILE, y: 56 * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
};

export const FILM_CASES = [
  {
    rule: "a tank's stream does not land within a run of a hole in the floor with no drain between",
    holder: 'the level',
    broke: 'a hole six tiles deep in the floor ten tiles along from where the stream lands, and no drain',
    says: /the tank "feed" lets its stream down at tile 30, 56, and 10 tiles along the floor, at tile 40, 56, there is a hole in it 6 tiles deep with no drain between or at its foot/,
    make: (b) => room('film-hole', b ? 'hole' : ''),
  },
];
// The same hole past a run's reach, which the rule leaves alone.
export const farRoom = () => room('film-far', 'far');
