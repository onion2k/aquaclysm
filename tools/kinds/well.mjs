// The well's own check, in Node, with made-up readings: a well is as full as the water in its box says,
// from `T.wellEmpty` to `T.wellFull`; one whose entry says `wants` counts only that liquid (a reading of
// water alone fills a well that wants green nothing, and as much green fills it), and the ice in its
// box, which no sensor counts, counts only for a well that wants nothing; a `wants` that is not one of
// the three liquids is refused by name as the game is made; and a well that says nothing (level one's)
// is as full as it always was.
//
//   node tools/kinds/well.mjs
import '../steady.mjs';
import { createGame, step, PROBES, TINT } from '../../src/game.js';
import { buildLevel, sheet, maskOf, TILE, W, H, ROCK, EMPTY } from '../../src/level.js';
import { T } from '../../src/tuning.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

// A room with a well in it, and whatever the well's entry says beside its place; `ice` lays a block of
// ice, which fills the well's box from the floor of it to half way up.
function room(extra = {}, ice = false) {
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, H - 1, ROCK);
  fill(2, 2, W - 3, 40, EMPTY);
  const parts = [{ kind: 'well', id: 'well', x: 20, y: 20, w: 6, h: 16, ...extra }];
  if (ice) parts.push({ kind: 'ice', id: 'ice', x: 20, y: 28, w: 6, h: 8 });
  return { id: 'wellroom', tiles, base: maskOf(tiles), start: { x: 60 * TILE, y: 41 * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
}

// Steps the game for a second with the well's box reading `n` particles, `yellow` of them yellow and
// `green` green, and gives back how full it says it is.
function fullness(level, n, yellow = 0, green = 0) {
  const g = createGame(level);
  const sensors = new Float32Array(PROBES * 6);
  const seen = new Float32Array(PROBES * 4);
  const w = g.byId.well;
  sensors.set([n, 0, 0], w.slot * 4);
  sensors.set([yellow, green], TINT + w.slot * 2);
  for (let i = 0; i < 60; i++) step(g, {}, sensors, seen, T.step);
  return w.out;
}

{
  check('a well that says nothing is as full as its box reads, between T.wellEmpty and T.wellFull', fullness(room(), T.wellEmpty) === 0 && fullness(room(), T.wellFull) === 1 && Math.abs(fullness(room(), (T.wellEmpty + T.wellFull) / 2) - 0.5) < 1e-6);
  check('and counts every liquid alike', fullness(room(), T.wellFull, T.wellFull, 0) === 1 && fullness(room(), T.wellFull, 0, T.wellFull) === 1);
  const n = T.wellFull;
  check('a well that wants green is not filled by water, and is by as much green', fullness(room({ wants: 'green' }), n) === 0 && fullness(room({ wants: 'green' }), n, 0, n) === 1);
  check('nor by yellow, and half of it green is half full of the span between its marks', fullness(room({ wants: 'green' }), n, n, 0) === 0 && Math.abs(fullness(room({ wants: 'green' }), n, 0, n / 2) - (n / 2 - T.wellEmpty) / (T.wellFull - T.wellEmpty)) < 1e-6);
  check('one that wants yellow is filled by yellow and by no other', fullness(room({ wants: 'yellow' }), n, n, 0) === 1 && fullness(room({ wants: 'yellow' }), n, 0, n) === 0 && fullness(room({ wants: 'yellow' }), n) === 0);
  check('one that wants water is filled by water that is neither, and not by green', fullness(room({ wants: 'water' }), n) === 1 && fullness(room({ wants: 'water' }), n, 0, n) === 0);
  // Ice in its box is as full as water would be, for a well that wants nothing; no sensor counts it.
  check('the ice in its box fills a well that wants nothing', fullness(room({}, true), 0) > 0, `${fullness(room({}, true), 0).toFixed(2)} full of ice alone`);
  check('and fills none that wants a liquid, whichever it wants', ['green', 'yellow', 'water'].every((w) => fullness(room({ wants: w }, true), 0) === 0));
  let said = '';
  try {
    createGame(room({ wants: 'purple' }));
  } catch (e) {
    said = e.message;
  }
  check('a well that wants a liquid there is not is refused, by its name', said.includes('well') && said.includes('"well"') && said.includes('purple'), said || 'not refused');
}
{
  // Level one's well says nothing, and fills as it always did: the golden trace holds the rest.
  const one = buildLevel('one');
  const well = one.parts.find((p) => p.kind === 'well');
  check("level one's well says no `wants` of its own", well && well.wants === undefined);
}

console.log(failed ? `\n${failed} failed` : '\nthe well holds');
process.exit(failed ? 1 : 0);
