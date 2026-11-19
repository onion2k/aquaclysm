// The bucket's own check, in Node, with made-up readings: a bucket fills, and sinks, when it holds
// as many particles as it needs, `T.bucketNeed` unless its entry says `need`; a `need` that is not
// a positive number is refused by name as the game is made; and a bucket that says nothing (level
// one's) fills as it always did. One whose entry says `wants` counts only that liquid of its reading: water alone fills a
// bucket that wants green nothing, and as much green fills it; a `wants` that is none of the three is refused by name.
//
//   node tools/kinds/bucket.mjs
import '../steady.mjs';
import { createGame, step, PROBES, TINT } from '../../src/game.js';
import { buildLevel, sheet, maskOf, TILE, W, H, ROCK, EMPTY } from '../../src/level.js';
import { T } from '../../src/tuning.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

// A room with a bucket in it, and whatever the bucket's entry says beside its place.
function room(extra = {}) {
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, H - 1, ROCK);
  fill(2, 2, W - 3, 40, EMPTY);
  const bucket = { kind: 'bucket', id: 'bucket', x: 20, y: 20, w: 8, h: 8, drop: 3 * TILE, ...extra };
  return { id: 'bucketroom', tiles, base: maskOf(tiles), start: { x: 60 * TILE, y: 41 * TILE - T.playerH }, parts: [bucket], stages: [], medals: [], splits: [] };
}

// Steps the game for a second with the bucket's box reading `n` particles, and says whether it
// filled and began to sink.
function hold(level, n) {
  const g = createGame(level);
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  const b = g.byId.bucket;
  sensors.set([n, 0, 0], b.slot * 4);
  for (let i = 0; i < 60; i++) step(g, {}, sensors, seen, T.step);
  return b.full;
}

{
  check('a bucket that says nothing fills at T.bucketNeed particles and not one short', hold(room(), T.bucketNeed) && !hold(room(), T.bucketNeed - 1), `T.bucketNeed ${T.bucketNeed}`);
  check('a bucket whose entry says `need` fills at that many instead', hold(room({ need: 300 }), 300) && !hold(room({ need: 300 }), 299), 'a need of 300');
  check('and its fill is read against its own need', (() => {
    const g = createGame(room({ need: 400 }));
    const sensors = new Float32Array(PROBES * 4);
    sensors.set([100, 0, 0], g.byId.bucket.slot * 4);
    step(g, {}, sensors, new Float32Array(PROBES * 4), T.step);
    return g.byId.bucket.fill === 0.25;
  })());
  for (const bad of [0, -5, 'lots', NaN, null]) {
    let said = '';
    try {
      createGame(room({ need: bad }));
    } catch (e) {
      said = e.message;
    }
    check(`a need of ${typeof bad === 'string' ? `"${bad}"` : String(bad)} is refused, by the bucket's name`, said.includes('bucket') && said.includes('"bucket"'), said || 'not refused');
  }
}
// The same, with the colours of the reading too: [n, 0, 0, yellow, green] in the sensors' tail, as the liquid hands them over.
function hold5(level, n, yellow, green) {
  const g = createGame(level);
  const sensors = new Float32Array(PROBES * 6);
  const seen = new Float32Array(PROBES * 4);
  const b = g.byId.bucket;
  sensors.set([n, 0, 0], b.slot * 4);
  sensors.set([yellow, green], TINT + b.slot * 2);
  for (let i = 0; i < 60; i++) step(g, {}, sensors, seen, T.step);
  return b.full;
}
{
  const need = T.bucketNeed;
  check('a bucket that wants green is not filled by its need of water, and is by as much green', !hold5(room({ wants: 'green' }), need, 0, 0) && hold5(room({ wants: 'green' }), need, 0, need), `a need of ${need}`);
  check('nor by yellow, nor by half water and half green', !hold5(room({ wants: 'green' }), need, need, 0) && !hold5(room({ wants: 'green' }), need, 0, need / 2));
  check('one that wants yellow is filled by yellow and by no other', hold5(room({ wants: 'yellow' }), need, need, 0) && !hold5(room({ wants: 'yellow' }), need, 0, need) && !hold5(room({ wants: 'yellow' }), need, 0, 0));
  check('one that wants water is filled by water that is neither, and not by green', hold5(room({ wants: 'water' }), need, 0, 0) && !hold5(room({ wants: 'water' }), need, 0, need));
  check('one that says nothing counts every liquid alike', hold5(room(), need, 0, 0) && hold5(room(), need, need, 0) && hold5(room(), need, 0, need));
  check('a fill is read against its own need, of the colour it wants', (() => {
    const g = createGame(room({ wants: 'green', need: 400 }));
    const sensors = new Float32Array(PROBES * 6);
    sensors.set([400, 0, 0], g.byId.bucket.slot * 4);
    sensors.set([0, 100], TINT + g.byId.bucket.slot * 2);
    step(g, {}, sensors, new Float32Array(PROBES * 4), T.step);
    return g.byId.bucket.fill === 0.25;
  })());
  let said = '';
  try {
    createGame(room({ wants: 'purple' }));
  } catch (e) {
    said = e.message;
  }
  check('a bucket that wants a liquid there is not is refused, by its name', said.includes('bucket') && said.includes('"bucket"') && said.includes('purple'), said || 'not refused');
}
{
  // Level one's bucket says nothing, and fills as it always did: the golden trace holds the rest.
  const one = buildLevel('one');
  const bucket = one.parts.find((p) => p.kind === 'bucket');
  check("level one's bucket says no need of its own", bucket && bucket.need === undefined);
}

console.log(failed ? `\n${failed} failed` : '\nthe bucket holds');
process.exit(failed ? 1 : 0);
