// The waterwheel's own check, in Node, with made-up readings: a wheel winds by as many particles
// falling the height of its zone as it needs, `T.wheelNeed` unless its entry says `need`; a `need`
// that is not a positive number is refused by name as the game is made; and a wheel that says
// nothing (level one's) winds as it always did.
//
//   node tools/kinds/wheel.mjs
import '../steady.mjs';
import { createGame, step, PROBES } from '../../src/game.js';
import { buildLevel, sheet, maskOf, TILE, W, H, ROCK, EMPTY } from '../../src/level.js';
import { T } from '../../src/tuning.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

// A room with a wheel in it, and whatever the wheel's entry says beside its place.
const ZONE = { x: 20, y: 10, w: 6, h: 8 };
function room(extra = {}) {
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, H - 1, ROCK);
  fill(2, 2, W - 3, 40, EMPTY);
  const wheel = { kind: 'wheel', id: 'wheel', cx: 23 * TILE, cy: 14 * TILE, r: 22, zone: ZONE, ...extra };
  return { id: 'wheelroom', tiles, base: maskOf(tiles), start: { x: 60 * TILE, y: 41 * TILE - T.playerH }, parts: [wheel], stages: [], medals: [], splits: [] };
}

// Steps the game with the wheel's box reading `n` particles falling at `vy`, until it is wound or
// `most` steps have gone; gives back the particles that went through, as the rule counts them.
function wind(level, n, vy, most = 100000) {
  const g = createGame(level);
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  const w = g.byId.wheel;
  sensors.set([n, 0, n * vy], w.slot * 4);
  let steps = 0;
  while (w.progress < 1 && steps < most) {
    step(g, {}, sensors, seen, T.step);
    steps++;
  }
  // Each step, n particles fall vy * dt; one particle through is the zone's height of that.
  return { through: (steps * n * vy * T.step) / (ZONE.h * TILE), progress: w.progress, steps };
}

{
  const plain = wind(room(), 20, 200);
  check('a wheel that says nothing winds by T.wheelNeed particles through it', plain.progress >= 1 && Math.abs(plain.through - T.wheelNeed) <= 20 * 200 * T.step, `${plain.through.toFixed(0)} through, T.wheelNeed ${T.wheelNeed}`);
  const own = wind(room({ need: 1200 }), 20, 200);
  check('a wheel whose entry says `need` winds by that many instead', own.progress >= 1 && Math.abs(own.through - 1200) <= 20 * 200 * T.step, `${own.through.toFixed(0)} through for a need of 1200`);
  for (const bad of [0, -5, 'lots', NaN, null]) {
    let said = '';
    try {
      createGame(room({ need: bad }));
    } catch (e) {
      said = e.message;
    }
    check(`a need of ${typeof bad === 'string' ? `"${bad}"` : String(bad)} is refused, by the wheel's name`, said.includes('wheel') && said.includes('"wheel"'), said || 'not refused');
  }
}
{
  // Level one's wheel says nothing, and winds as it always did: the golden trace holds the rest.
  const one = buildLevel('one');
  const wheel = one.parts.find((p) => p.kind === 'wheel');
  check("level one's wheel says no need of its own", wheel && wheel.need === undefined);
}

console.log(failed ? `\n${failed} failed` : '\nthe wheel holds');
process.exit(failed ? 1 : 0);
