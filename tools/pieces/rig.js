// The made-up levels the pieces are measured in (tools/pieces/check.mjs in Node, tools/pieces/pour.mjs on the liquid): a terrace with a tank, the piece under test
// between it and a funnel and jar, a hall with the valve and the exit, and the player's way down. Each is a scored level whose water is lost, as a bonus level is, so a
// pour counts what the piece let through. None is in the registry; a lab page serves them (`openLab({ levels: [{ from: 'tools/pieces/rig.js' }] })`).
import { sheet, maskOf, TILE, ROCK, GRATE, EMPTY } from '../../src/levels/grid.js';
import { levelSize } from '../../src/level.js';
import { T } from '../../src/tuning.js';
import { PIECES } from '../../src/levels/pieces/index.js';

const W = 64;
const H0 = 100;
const TERRACE = 24;
const HALL0 = { x0: 8, x1: 55, y0: 60, floor: 84 };
const H = H0;
const HALL = HALL0;
const THROAT = 36;
// Where the rock under the dais begins: the hall's west end, or the rig's own dais.
const dx0 = (m) => m.dais?.x0 ?? HALL0.x0;

// A rig: `middle(s, from)` draws what stands between the tank's mouth (two tiles at column `from.x`, from row `from.y`) and the hall's ceiling, and gives back
// `{ parts, blocks, outX, rooms, drop }`, the column its water leaves at (the throat's, or one the rig carries down to it) and the player's way down from the terrace.
// `measures` says what tools/pieces/pour.mjs pours: for each number of the piece's card, the blocks set (`'all'` or a list) and the boxes whose water it is, as a share of
// what left the tank.
function rig(id, measures, middle) {
  return {
    id,
    name: id,
    ...measures,
    build() {
      const m0 = measures;
      const H = m0.H ?? H0;
      const HALL = m0.hall ?? HALL0;
      const s = sheet(W, H);
      const cut = (x0, y0, x1, y1) => s.fill(x0, y0, x1, y1, EMPTY);
      s.fill(0, 0, W - 1, H - 1, ROCK);
      cut(2, 4, 61, TERRACE - 1);
      const t = m0.tank ?? { x0: 22, y0: 12, x1: 35, y1: 23, o0: 28, o1: 29 };
      cut(t.x0 + 1, t.y0 + 1, t.x1 - 1, t.y1 - 1);
      const held = s.tank(t.x0, t.y0, t.x1, t.y1, t.o0, t.o1);
      s.fill(t.o0, t.y1, t.o1, t.y1, GRATE);
      const m = middle(s, { x: t.o0, y: TERRACE });
      cut(m.drop.x0, TERRACE, m.drop.x1, m.drop.y1);
      cut(m.outX, m.outY, m.outX + 1, HALL.y0 - 1);
      cut(HALL.x0, HALL.y0, HALL.x1, HALL.floor - 1);
      s.drain(HALL.x0, HALL.x1, HALL.floor);
      s.fill(dx0(m), HALL.floor, dx0(m) + 18, HALL.floor + 1, ROCK);
      const fj = PIECES.funnelJar.draw(s, { throat: m.throat ?? THROAT, floor: HALL.floor, ...(m.jar ?? {}) });
      m.after?.(s);
      // The jar stands on rock, not on the drain.
      s.fill(fj.jar.x - 1, HALL.floor, fj.jar.x + fj.jar.w, HALL.floor + 1, ROCK);
      // The valve and the exit on a dais a walk stops at (the `standing` piece), and pictures on the hall's wall.
      const dx = m.dais ?? { x0: HALL.x0, x1: 20, valve: 18, exit: 10 };
      const d = PIECES.standing.dais(s, { x0: dx.x0, x1: dx.x1, floor: HALL.floor });
      const parts = [
        { kind: 'valve', id: 'valve1', x: dx.valve * TILE, y: d.top * TILE - 16, w: 16, h: 16 },
        { kind: 'tank', id: 'tank1', from: 'valve1', ...held },
        ...m.parts,
        ...(m.blocks.length || m.shut?.length ? [{ kind: 'block', id: 'blocks', count: Math.max(1, m.blocks.length), plan: [m.blocks, ...(m.shut?.length ? [m.shut] : [])].filter((g) => g.length) }] : []),
        ...fj.parts,
        { kind: 'exit', id: 'exit', x: dx.exit * TILE, y: d.top * TILE - 40, w: 24, h: 40 },
        { kind: 'mural', id: 'mural-valve', x: (dx.x0 + 4) * TILE, y: (HALL.y0 + 4) * TILE, show: 'valve', until: 'valve1' },
        ...(m.mural ? [{ kind: 'mural', id: 'mural-piece', x: 44 * TILE, y: (HALL.y0 + 4) * TILE, show: m.mural, until: 'valve1' }] : []),
        ...(m.blocks.length ? [{ kind: 'mural', id: 'mural-block', x: (m.mural ? 30 : 44) * TILE, y: (HALL.y0 + 4) * TILE, show: 'block', until: 'valve1' }] : []),
      ];
      const built = {
        tiles: s.tiles,
        size: s.size,
        base: maskOf(s.tiles, W, H),
        start: { x: 8 * TILE, y: TERRACE * TILE - T.playerH },
        parts,
        assumes: ['twin'],
        spilled: 'lost',
        score: { part: 'vessel', medals: [] },
        stages: [
          { name: 'start', worked: [], reach: ['valve1', 'exit'], not: [] },
          { name: 'the water let go', worked: ['valve1', 'tank1', 'vessel'], reach: ['exit'], not: [] },
        ],
        medals: [],
        sky: [{ x: 0, y: 2, w: 64, h: TERRACE - 2 }],
        rooms: [
          { name: 'tank', x: t.x0, y: t.y0, w: t.x1 - t.x0 + 1, h: t.y1 - t.y0 + 1 },
          ...fj.rooms,
          ...m.rooms,
          { name: 'hall', x: HALL.x0, y: HALL.y0, w: HALL.x1 - HALL.x0 + 1, h: HALL.floor - HALL.y0 + 2 },
          { name: 'the rest', x: 0, y: 0, w: W, h: H },
        ],
      };
      return { ...built, size: levelSize(built), piecePut: m.put ?? {} };
    },
  };
}

// The funnel and jar alone: the tank's stream falls straight down a shaft into the throat.
const funnel = rig('rig-funnel', { piece: 'funnelJar', pours: { caught: { set: [], into: ['vessel'] } } }, (s, from) => ({ parts: [], blocks: [], throat: from.x, outX: from.x, outY: TERRACE, rooms: [], drop: { x0: 50, x1: 51, y1: HALL.y0 - 1 } }));

// One gutter: the stream onto a slab whose gap is the tank's column and whose hole is over the throat.
const gutter = rig('rig-gutter', { piece: 'gutter', pours: { through: { set: 'all', into: ['vessel', 'funnel'] }, open: { set: [], into: ['vessel', 'funnel'] } } }, (s, from) => {
  const g = PIECES.gutter.draw(s, { y: 44, gap: from.x, hole: THROAT, from: from.y, roomX0: 12, roomX1: THROAT - 2 });
  return { ...g, outX: THROAT, outY: g.room.floor + 2, drop: { x0: 14, x1: 15, y1: 45 } };
});

// A gutter whose gap is a gate a lever drives: the lever high on the room's wall.
const leverGate = rig('rig-lever', { piece: 'leverGate', pours: { shut: { set: [], put: true, into: ['vessel', 'funnel'] }, open: { set: [], into: ['vessel', 'funnel'] } } }, (s, from) => {
  const g = PIECES.leverGate.draw(s, { y: 44, gap: from.x, hole: THROAT, from: from.y, roomX0: 12, roomX1: THROAT - 2, lever: { x: 18 * TILE, y: 46 * TILE + 4 } });
  return { ...g, mural: 'lever', outX: THROAT, outY: g.room.floor + 2, drop: { x0: 14, x1: 15, y1: 45 } };
});

// A gutter whose hole (the way on) is a gate a plate drives, its gap plugged, and the crate and plate in a pen at the west of the room under it.
const cratePen = rig('rig-crate', { piece: 'cratePen', pours: { on: { set: 'all', put: true, into: ['vessel', 'funnel'] }, off: { set: 'all', into: ['vessel', 'funnel'] } } }, (s, from) => {
  const g = PIECES.gutter.draw(s, { y: 44, gap: from.x, hole: THROAT, from: from.y, roomX0: 12, roomX1: THROAT - 2, holeGate: { id: 'gate1', from: 'plate1' } });
  const p = PIECES.cratePen.draw(s, { x0: 12, floor: g.room.floor });
  return { ...g, parts: [...p.parts, ...g.parts], put: p.put, mural: 'crate', outX: THROAT, outY: g.room.floor + 2, drop: { x0: 18, x1: 19, y1: 45 } };
});

// The tipper's throw, as Catapult has it (its rows and columns), drawn from the pieces: a tank with a mouth one tile wide, a gutter, the throw, the funnel and jar at the
// landing's west end, a hall with a dais and a stair down to it from the first room.
const tipper = {
  id: 'rig-tipper',
  name: 'rig-tipper',
  piece: 'tipperThrow',
  pours: { caught: { set: 'all', into: ['vessel', 'funnel'] }, open: { set: [[28, 44]], into: ['vessel', 'funnel'] } },
  build() {
    const s = sheet(W, H);
    const cut = (x0, y0, x1, y1) => s.fill(x0, y0, x1, y1, EMPTY);
    s.fill(0, 0, W - 1, H - 1, ROCK);
    cut(2, 4, 61, TERRACE - 1);
    const t = { x0: 22, y0: 12, x1: 35, y1: 23, o0: 28, o1: 28 };
    cut(t.x0 + 1, t.y0 + 1, t.x1 - 1, t.y1 - 1);
    const held = s.tank(t.x0, t.y0, t.x1, t.y1, t.o0, t.o1);
    s.fill(t.o0, t.y1, t.o1, t.y1, GRATE);
    cut(14, TERRACE, 15, 45);
    const g = PIECES.gutter.draw(s, { y: 44, gap: 28, hole: 37, from: TERRACE, roomX0: 12, roomX1: 35, shaftOn: false });
    const hall = { x0: 2, x1: 50, y0: 86, floor: 92 };
    cut(37, 46, 38, 60);
    const th = PIECES.tipperThrow.draw(s, { cave: { x0: 12, x1: 52, y0: 60, ledge: 70 }, tipper: { x: 35, y: 65, w: 6, h: 5, side: -1, need: 360 }, land: { y: 74, gap: 24, n: 3 }, drain: { x0: 42, x1: 46 }, hall: hall.y0 });
    cut(hall.x0, hall.y0, hall.x1, hall.floor - 1);
    s.drain(24, 29, hall.floor);
    const fj = PIECES.funnelJar.draw(s, { throat: 16, floor: 85, w: 6, h: 3, west: 3, steps: 6 });
    const d = PIECES.standing.dais(s, { x0: 36, x1: 46, floor: hall.floor });
    // The stair from the first room's door down to the hall, a ledge every twelve rows.
    cut(2, g.room.floor - 6, 8, hall.floor - 1);
    cut(9, g.room.floor - 4, 11, g.room.floor - 2);
    for (let row = hall.floor - 12, k = 0; row >= g.room.floor; row -= 12, k++) s.fill(k % 2 ? 6 : 2, row, k % 2 ? 8 : 4, row, ROCK);
    s.fill(27, 79, 29, 79, ROCK);
    const blocks = [...g.blocks, ...th.blocks];
    const parts = [
      { kind: 'valve', id: 'valve1', x: 38 * TILE, y: d.top * TILE - 16, w: 16, h: 16 },
      { kind: 'tank', id: 'tank1', from: 'valve1', ...held },
      { kind: 'block', id: 'blocks', count: blocks.length, plan: [blocks] },
      ...th.parts,
      ...fj.parts,
      { kind: 'exit', id: 'exit', x: 43 * TILE, y: d.top * TILE - 40, w: 24, h: 40 },
      { kind: 'mural', id: 'mural-block', x: 13 * TILE, y: (g.room.top + 1) * TILE, show: 'block', until: 'valve1' },
      { kind: 'mural', id: 'mural-tipper', x: 12 * TILE, y: (hall.y0 + 1) * TILE, show: 'tipper', until: 'valve1' },
      { kind: 'mural', id: 'mural-valve', x: 38 * TILE, y: (hall.floor - 10) * TILE, show: 'valve', until: 'valve1' },
    ];
    const built = {
      tiles: s.tiles,
      size: s.size,
      base: maskOf(s.tiles, W, H),
      start: { x: 8 * TILE, y: TERRACE * TILE - T.playerH },
      parts,
      assumes: ['twin'],
      spilled: 'lost',
      score: { part: 'vessel', medals: [] },
      stages: [
        { name: 'start', worked: [], reach: ['valve1', 'exit'], not: [] },
        { name: 'the water let go', worked: ['valve1', 'tank1', 'tipper1', 'vessel'], reach: ['exit'], not: [] },
      ],
      medals: [],
      sky: [{ x: 0, y: 2, w: 64, h: TERRACE - 2 }],
      rooms: [{ name: 'tank', x: t.x0, y: t.y0, w: t.x1 - t.x0 + 1, h: t.y1 - t.y0 + 1 }, ...fj.rooms, ...g.rooms, ...th.rooms, { name: 'hall', x: hall.x0, y: hall.y0, w: hall.x1 - hall.x0 + 1, h: hall.floor - hall.y0 + 2 }, { name: 'the rest', x: 0, y: 0, w: W, h: H }],
    };
    return { ...built, size: levelSize(built), piecePut: {} };
  },
};

// Downpour's roof: a mouth six tiles wide at the east of a cavern, a wall flush beyond it, three blocks ten rows under it, a funnel against the cavern's west wall.
// It is as tall as Downpour's fall: the funnel's top 53 rows under the roof, where the jet has crossed the cavern (29 rows under it read 0.68).
const ROOF_HALL = { x0: 8, x1: 55, y0: 84, floor: 108 };
const roof = rig('rig-roof', { piece: 'roof', H: 124, hall: ROOF_HALL, tank: { x0: 34, y0: 12, x1: 47, y1: 23, o0: 38, o1: 43 }, pours: { through: { set: 'all', into: ['vessel', 'funnel'] }, open: { set: [], into: ['vessel', 'funnel'] } } }, (s, from) => {
  const r = PIECES.roof.draw(s, { mouth: { x0: 38, x1: 43 }, row: 36, cave: { x0: ROOF_HALL.x0, y0: TERRACE + 2, y1: ROOF_HALL.y0 - 1 } });
  s.fill(38, TERRACE, 43, TERRACE + 1, EMPTY);
  // The walkway under the roof (the `standing` piece), three rows under the blocks' row, so each block is a hop straight up.
  PIECES.standing.walkway(s, { x0: 31, x1: 43, y: 41 });
  // And a way back up to it from the hall, in the rock east of the wall: a stairwell with ledges about twelve rows apart and a door onto the walkway's end.
  s.fill(45, 38, 51, ROOF_HALL.y0 - 1, EMPTY);
  s.fill(44, 38, 44, 40, EMPTY);
  // The ledges in the hall's own height are drawn after the hall is cut.
  const after = (s2) => {
    for (const [row, x0] of [[96, 45], [85, 49], [74, 45], [62, 49], [50, 45]]) s2.fill(x0, row, x0 + 2, row, ROCK);
  };
  return { ...r, after, throat: 15, jar: { w: 13, h: 9, west: 6, steps: 8 }, dais: { x0: 46, x1: 54, valve: 48, exit: 52 }, mural: 'roof', outX: 15, outY: ROOF_HALL.y0, drop: { x0: 32, x1: 33, y1: TERRACE + 2 } };
});

export const RIGS = { funnel, gutter, leverGate, cratePen, tipper, roof };
export default [funnel, gutter, leverGate, cratePen, tipper, roof];
