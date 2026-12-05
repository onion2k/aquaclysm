// Every level there is, in the order they are played. A level is a module in this folder whose
// default export is `{ id, name, build() }`. A new level is a new file and one line here.
//
// `build()` gives back a new object each time it is called, and every member of it is needed:
//
//   tiles    the level's tiles, one byte each, size.w by size.h (`sheet()` in grid.js makes and fills them)
//   base     the mask the tiles make, at the liquid's grid, before any part stamps its solids
//            (`maskOf(tiles, w, h)`)
//   start    where the player stands at the start, { x, y }, the top-left of their box in pixels
//   parts    the list of parts, in the order the game steps them, stamps them and hands out their
//            sensors: each `{ kind, id, ... }`, its kind one of `src/parts/index.js`
//   stages   what tools/reach.mjs proves of the level, stage by stage: see `stages` in one.js
//            for `worked`, `from`, `reach`, `not` and `holds`. A stage may also say `aside: true`
//            (true, or left out): it proves something off the main line, a golden gem, a route for
//            the quick, a secret, which a player may leave alone and still finish. tools/reach.mjs
//            proves it as any other; the stuck hunt (tools/wander.mjs) asks at it what the main
//            line's stage before it asks, since a player who cannot get back to an aside's prize
//            is not stuck, and one who cannot go on with the level is
//   medals   [{ name, time }, ...], best first, each the clock a run has to beat for it; [] for none
//   splits   [{ event, id, say }, ...], where a run is split, in the order the level meets them:
//            the event, the id of the part it must come from, and the short name the readouts
//            show; [] for none, and no more than the saved record keeps
//
// and it may give back as well:
//
//   size     { w, h, gw, gh, pxW, pxH }: the level's size in tiles, in cells and in pixels (`sheet()` gives it, and
//            `sizeOf(w, h)` makes it). Left out, the level is 180 by 64 tiles, as the tools' made-up rooms are
//   assumes  the gifts the player holds from the first step, as names: the game starts with them
//            in `game.kit`, whatever the saved record says, and each kind's `begin` hands over
//            what holding them does. Left out, the player holds nothing. A stage in `stages` may
//            say `holds`, the gifts held while tools/reach.mjs searches it.
//   sky      where the level is open to the sky, [{ x, y, w, h, light }, ...]: boxes in tiles, each
//            inside the level, `MAX_SKY` of them at most, `light` from 0 to 1 (1 if left out). Left
//            out, the level is all cave. It is the picture's alone (src/places.js): the game, the
//            parts and the proof never read it, which tools/rules.mjs holds.
//   curtain  where the view of the level's ending comes to rest, `{ x, y }` in tiles: the climb that follows
//            its exit ends with the view centred there, and the last screen stands over it. A whole point
//            inside the level. Left out, the level has no ending and its cleared screen is the ordinary
//            one. It is the picture's alone, as `sky` is: the game, the parts and the proof never read it.
//   score    `{ part, medals: [{ name, score }, ...] }`: a level whose runs are ranked by how much, not how quick. The score is that part's
//            `out`, 0 to 1, read by the page alone; `medals` are best first, each the score a run has to reach (0 to 1). The title, the
//            readouts, the cleared panel and the save (`score` of a level's best) take it in; the game, the parts and the proof never read it
//   spilled  'lost': water that drains or dries is not laid back in its tank (the page hands the liquid no table of inlets, as `?noreturn`
//            does for every level). Left out, it comes back. Also the page's alone
//
// `checkLevel` says what is wrong with one, and tools/rules.mjs runs it over the registry: what a
// level must give back, and then what the levels' builders learnt by experiment on the real
// liquid, as rules answered in Node before any liquid runs. A rule about a kind of part is that
// kind's (`lint` on its rule, src/parts/index.js), asked of every part of the kind with the `look`
// made here; what belongs to the level and to no kind (the liquid's budgets) is checkLevel's own.
// tools/lint.mjs breaks each rule on a made-up level and puts it right again.
import one from './one.js';
import two from './two.js';
import three from './three.js';
import four from './four.js';
import five from './five.js';
import six from './six.js';
import seven from './seven.js';
import eight from './eight.js';
import nine from './nine.js';
import ten from './ten.js';
import eleven from './eleven.js';
import twelve from './twelve.js';
import thirteen from './thirteen.js';
import fourteen from './fourteen.js';
import fifteen from './fifteen.js';
import sixteen from './sixteen.js';
import seventeen from './seventeen.js';
import { BONUS } from './bonus.js';
import * as KINDS from '../parts/index.js';
import { createGame, step, PROBE, PROBES, PACK } from '../game.js';
import { isSource } from '../level.js';
import { sheet, maskOf, TILE, CELL, CPT, levelSize, LIQUIDS, ROCK, HATCH, SOLID_WATER, SOLID_PLAYER, DRAIN } from './grid.js';
import { T } from '../tuning.js';
import { MAX_SKY } from '../places.js';

export const LEVELS = [one, two, three, four, five, six, seven, eight, nine, ten, eleven, twelve, thirteen, fourteen, fifteen, sixteen, seventeen];
// The bonus levels (src/levels/bonus.js), which are no part of the main run, and every level there is: the main run and then those. `LEVELS` is the main run
// wherever it is read; a level is found by its id among all of them.
export { BONUS };
export const EVERY = [...LEVELS, ...BONUS];

// What every level's `build()` must give back.
export const LEVEL_HAS = ['tiles', 'base', 'start', 'parts', 'stages', 'medals', 'splits'];

// The size of the level with this id, built once and kept, or null for an id that is not a level of the registry: for what
// is saved or recorded of a level, which is held to the size of the level it belongs to.
const sizes = new Map();
export function sizeOfLevel(id) {
  if (sizes.has(id)) return sizes.get(id);
  const entry = EVERY.find((l) => l.id === id);
  const size = entry ? levelSize(entry.build()) : null;
  sizes.set(id, size);
  return size;
}

// The level with this id. One that is not there is refused by name, not quietly swapped for another.
export function levelById(id) {
  const level = EVERY.find((l) => l.id === id);
  if (!level) throw new Error(`there is no level "${id}": the levels are ${EVERY.map((l) => `"${l.id}"`).join(', ')}`);
  return level;
}

// What is wrong with a level, each said as a sentence naming it and what is missing or wrong;
// none for a level that is whole. `most` is the most splits the saved record keeps.
export function checkLevel(entry, most = Infinity) {
  const name = `level "${entry?.id ?? 'unnamed'}"`;
  if (!entry || typeof entry.id !== 'string' || typeof entry.name !== 'string' || typeof entry.build !== 'function') return [`${name} is not { id, name, build() }`];
  let built;
  try {
    built = entry.build();
  } catch (e) {
    return [`${name} does not build: ${e.message}`];
  }
  const wrong = LEVEL_HAS.filter((k) => built?.[k] === undefined || built[k] === null).map((k) => `${name} gives back no ${k}`);
  if (wrong.length) return wrong;
  for (const k of ['parts', 'stages', 'medals', 'splits']) if (!Array.isArray(built[k])) wrong.push(`${name} gives back ${k} that is not a list`);
  if (wrong.length) return wrong;
  // The size is the level's own: its tiles and its mask are as long as it says, each named when not.
  const size = levelSize(built);
  if (!Number.isInteger(size.w) || !Number.isInteger(size.h) || size.w < 1 || size.h < 1) return [`${name} says a size of ${size.w} by ${size.h} tiles, which is not whole tiles`];
  if (built.tiles.length !== size.w * size.h) wrong.push(`${name} has ${built.tiles.length} tiles, and its size of ${size.w} by ${size.h} says ${size.w * size.h}`);
  if (built.base.length !== size.gw * size.gh) wrong.push(`${name} has a mask of ${built.base.length} cells, and its size of ${size.w} by ${size.h} tiles says ${size.gw * size.gh}`);
  if (wrong.length) return wrong;
  const ids = new Set(built.parts.map((p) => p.id));
  if (built.splits.length > most) wrong.push(`${name} has ${built.splits.length} splits, and the saved record keeps ${most}`);
  built.splits.forEach((s, i) => {
    if (typeof s?.event !== 'string' || !s.event) wrong.push(`${name}: split ${i + 1} names no event`);
    if (!ids.has(s?.id)) wrong.push(`${name}: split ${i + 1} comes from "${s?.id}", which is not one of its parts`);
    if (typeof s?.say !== 'string' || !s.say) wrong.push(`${name}: split ${i + 1} has no name to show`);
  });
  const same = built.splits.filter((s, i) => built.splits.findIndex((t) => t.event === s.event && t.id === s.id) !== i);
  if (same.length) wrong.push(`${name}: two splits are the same event from the same part`);
  // A liquid is named from the three there are, by a part that pours one: a name not among them, or one said of a part that is no source, is refused by name.
  for (const p of built.parts) {
    if (p.liquid === undefined) continue;
    if (!Object.hasOwn(LIQUIDS, p.liquid)) wrong.push(`${name}: the ${p.kind} "${p.id}" pours "${p.liquid}", and the liquids there are ${Object.keys(LIQUIDS).join(', ')}`);
    else if (!isSource(KINDS[p.kind], p)) wrong.push(`${name}: the ${p.kind} "${p.id}" says it pours ${p.liquid}, and it is not a source`);
  }
  built.stages.forEach((s, i) => {
    if (s && s.aside !== undefined && s.aside !== true) wrong.push(`${name}: stage ${i + 1} ("${s.name}") says \`aside: ${JSON.stringify(s.aside) ?? String(s.aside)}\`, and a stage is aside with \`true\` or says nothing`);
  });
  // A stage's `hint` (src/hints.js) is a list of { id, at?, show?, share? }: each id a part of the level, `at` a whole tile inside it, `show` a name. Whether `show` is an entry is tools/hints.mjs's.
  built.stages.forEach((s, i) => {
    if (s?.hint === undefined) return;
    const where = `${name}: stage ${i + 1} ("${s.name}") says a \`hint\``;
    if (!Array.isArray(s.hint)) return wrong.push(`${where} that is not a list`);
    if (s.aside) wrong.push(`${where}, and a stage aside is never hinted`);
    s.hint.forEach((h, j) => {
      const at = `${where}, item ${j + 1}`;
      if (!h || typeof h !== 'object') return wrong.push(`${at} is not { id, at?, show? }`);
      if (typeof h.id !== 'string' || !ids.has(h.id)) wrong.push(`${at} names "${h.id}", which is not one of the level's parts`);
      if (h.at !== undefined && !(Array.isArray(h.at) && h.at.length === 2 && h.at.every(Number.isInteger) && h.at[0] >= 0 && h.at[1] >= 0 && h.at[0] < size.w && h.at[1] < size.h))
        wrong.push(`${at} says \`at: ${JSON.stringify(h.at)}\`, which is not two whole numbers inside the level's ${size.w} by ${size.h} tiles`);
      if (h.show !== undefined && !(typeof h.show === 'string' && h.show)) wrong.push(`${at} says a \`show\` that is not a name`);
      if (h.share !== undefined) {
        const part = built.parts.find((q) => q.id === h.id);
        const k = part ? KINDS[part.kind] : null;
        if (!(typeof h.share === 'number' && h.share > 0 && h.share <= 1)) wrong.push(`${at} says \`share: ${JSON.stringify(h.share)}\`, which is not a number over 0 and no more than 1`);
        else if (h.at !== undefined) wrong.push(`${at} says a \`share\` of an \`at\` place, which is done when a block stops water there`);
        else if (part && (part.gift || k?.goal || !k?.work)) wrong.push(`${at} says a \`share\` of "${h.id}", which is not read by its \`out\` (a goal, a gift or a part with no \`work\`)`);
      }
    });
  });
  if (wrong.length) return wrong;
  return lintLevel({ id: entry.id, name: entry.name, ...built });
}

// What the liquid can bear, which is the level's and no kind's: sixteen sources (the table of
// inlets, src/returns.js, and a particle's tag), thirty-two sensors (`PROBES` in src/game.js, three
// of them the player's), and particles: level one's 18,890 are the most that have been seen to hold
// a frame (every scene of it read 16.7 ms headless on the GPU, CLAUDE.md), and a level is held to
// 20,000, that and a little.
// The tallest a run of hatch up a wall may be, in tiles: the player is 14 pixels tall and a tile is 8.
export const DOOR = 2;
// The size a level may be: no more tiles than level one's 11,520 (180 by 64, or 64 by 180: what the liquid and the light pass
// cost goes with the cells, and not with the shape), and no side longer than 255 tiles, which is far more than 11,520 tiles
// can be laid out in and keeps a ghost's packing, which holds a place in 1,023 or 2,047 pixels, from ever being outrun.
export const BUDGET = { sources: 16, particles: 20000, tiles: 11520, side: 255 };
// What a vessel a pumped pipe fills holds, as the rule reckons it (see `lintLevel`): its cells at rest
// density, a deep body of water being pressed denser than that (1.45 of the shaft's 736 cells, 1.39 of
// the riser's 800, measured on the GPU, 2026-11-18), and the least that the water laid over what it
// keeps leaves a stream going round (1.26 failed to fill the riser; 1.53 filled both).
export const VESSEL = { dense: 1.45, margin: 1.4 };

// What the levels' builders learnt, asked of a built level: the liquid's budgets, then every part's
// kind's `lint`. Each sentence names the level; a kind's names its part and the place in tiles.
export function lintLevel(level, kinds = KINDS) {
  const name = `level "${level.id ?? 'unnamed'}"`;
  const size = levelSize(level);
  const look = makeLook(level, kinds);
  const wrong = [];
  if (size.w * size.h > BUDGET.tiles) wrong.push(`${name} is ${size.w} by ${size.h} tiles, which is ${size.w * size.h}, and a level is held to ${BUDGET.tiles} (180 by 64, or 64 by 180): the liquid's grid and the light pass are made for that many cells at most`);
  if (size.w > BUDGET.side || size.h > BUDGET.side) wrong.push(`${name} is ${size.w} by ${size.h} tiles, and no side may be longer than ${BUDGET.side}`);
  const sources = look.sources();
  if (sources.length > BUDGET.sources) wrong.push(`${name} has ${sources.length} sources of water, and the liquid takes ${BUDGET.sources}: let one tank feed two things, or make an ice dry`);
  const particles = sources.reduce((n, s) => n + s.holds, 0);
  if (particles > BUDGET.particles) wrong.push(`${name} lays ${particles} particles, and a level is held to ${BUDGET.particles}, about what level one has been seen to hold a frame with: make a tank smaller or shallower`);
  let sensors = 3;
  for (const def of level.parts) {
    const kind = kinds[def.kind];
    if (!kind?.probes) continue;
    try {
      sensors += kind.probes(kind.create ? kind.create(def, level) : { ...def }).length;
    } catch {
      // A part its kind refuses is refused by name when the game is made; it asks for nothing here.
    }
  }
  if (sensors > PROBES) wrong.push(`${name} asks for ${sensors} sensors, three of them the player's, and the liquid counts in ${PROBES}: take out a part that reads the water, or one of two wells`);
  // Where it is open to the sky: the light pass is handed `MAX_SKY` boxes and no more, and a box
  // that runs off the level or a light outside 0 to 1 is a slip of the hand, not a look.
  const sky = level.sky ?? [];
  if (!Array.isArray(sky)) wrong.push(`${name} gives a \`sky\` that is not a list of boxes`);
  else {
    if (sky.length > MAX_SKY) wrong.push(`${name} has ${sky.length} boxes open to the sky, and the light takes ${MAX_SKY}: join two that meet`);
    sky.forEach((b, i) => {
      const whole = [b?.x, b?.y, b?.w, b?.h].every(Number.isInteger);
      if (!whole || b.w < 1 || b.h < 1 || b.x < 0 || b.y < 0 || b.x + b.w > size.w || b.y + b.h > size.h)
        wrong.push(`${name}: sky box ${i} (${b?.x}, ${b?.y}, ${b?.w} by ${b?.h}) does not lie inside the level, which is ${size.w} tiles by ${size.h}`);
      if (b?.light !== undefined && !(b.light >= 0 && b.light <= 1)) wrong.push(`${name}: sky box ${i} has a light of ${b.light}, and it is from 0 to 1`);
    });
  }
  // Where an ending's view comes to rest: a whole point inside the level, or the camera is sent somewhere that is not on it.
  if (level.curtain !== undefined) {
    const c = level.curtain;
    if (!Number.isInteger(c?.x) || !Number.isInteger(c?.y) || c.x < 0 || c.y < 0 || c.x >= size.w || c.y >= size.h)
      wrong.push(`${name}: curtain (${c?.x}, ${c?.y}) does not lie inside the level, which is ${size.w} tiles by ${size.h}`);
  }
  // A level ranked by a score and not a clock says which of its parts measures it and the medals by score; one whose spilled water is lost says
  // `'lost'`. The game, the parts and the proof never read either (tools/rules.mjs): the page does, and a slip here would be a score that is always nought.
  if (level.score !== undefined) {
    const sc = level.score;
    if (!sc || typeof sc !== 'object') wrong.push(`${name}: score is not { part, medals }`);
    else {
      if (!level.parts.some((p) => p.id === sc.part)) wrong.push(`${name}: score is by "${sc.part}", which is not one of its parts`);
      if (!Array.isArray(sc.medals)) wrong.push(`${name}: score gives medals that are not a list`);
      else
        sc.medals.forEach((m, i) => {
          if (typeof m?.name !== 'string' || !m.name) wrong.push(`${name}: score medal ${i} has no name`);
          else if (typeof m.score !== 'number' || !(m.score >= 0 && m.score <= 1)) wrong.push(`${name}: score medal ${i} ("${m.name}") has a score of ${m.score}, and it is from 0 to 1`);
        });
    }
  }
  if (level.spilled !== undefined && level.spilled !== 'lost') wrong.push(`${name}: says \`spilled: ${JSON.stringify(level.spilled)}\`, and spilled water is lost with \`'lost'\` or comes back when it says nothing`);
  // The proof stands a pit's water by its `work`, whatever turns the pipe that brings it, so a stage that
  // works a pit whose only water comes through a pipe pumped by a part the player works (a lever, which
  // is a goal), and not that part, proves the water is there with the pump still: level three's shaft was
  // "full" at a stage where its lever was not worked, and the level passed its proof with the lever
  // unwired from the pipe.
  for (const pit of level.parts.filter((p) => p.kind === 'pit')) {
    const box = [pit.x * CPT, pit.y * CPT, (pit.x + pit.w) * CPT, (pit.y + pit.h) * CPT];
    for (const pipe of level.parts) {
      const turner = typeof pipe.pump === 'string' ? level.parts.find((p) => p.id === pipe.pump) : null;
      if (pipe.kind !== 'pipe' || !pipe.spout || !kinds[turner?.kind]?.goal) continue;
      if (look.feeds(box, pipe.id).sources.length) continue;
      // Whether water let out of the spout would stand in the pit: the cells open to water from the
      // spout's tile, falling and running but never climbing over the pit's top row (water fills up
      // from the floor), take in a cell of the pit.
      const seen = new Set();
      const queue = [];
      const put = (cx, cy) => {
        const k = cy * size.gw + cx;
        if (seen.has(k) || !look.open(cx, cy)) return;
        seen.add(k);
        queue.push([cx, cy]);
      };
      for (let cy = pipe.spout.y * CPT; cy < (pipe.spout.y + 1) * CPT; cy++) for (let cx = pipe.spout.x * CPT; cx < (pipe.spout.x + 1) * CPT; cx++) put(cx, cy);
      let reached = false;
      for (let q = 0; q < queue.length && !reached && q < 60000; q++) {
        const [cx, cy] = queue[q];
        reached = cx >= box[0] && cx < box[2] && cy >= box[1] && cy < box[3];
        put(cx - 1, cy);
        put(cx + 1, cy);
        put(cx, cy + 1);
        if (cy - 1 >= box[1]) put(cx, cy - 1);
      }
      if (!reached) continue;
      for (const stage of level.stages ?? [])
        if ((stage.worked ?? []).includes(pit.id) && !stage.worked.includes(pipe.pump))
          wrong.push(`${name}: the pit "${pit.id}" at tile ${pit.x}, ${pit.y} is filled only by the pipe "${pipe.id}", which is pumped by "${pipe.pump}", and the stage "${stage.name}" works the pit and not "${pipe.pump}": it stands water that nothing has brought; work "${pipe.pump}" in the stage too`);
    }
  }
  // A pipe pumped by a part the player works keeps every drop that comes into its mouth while it is still,
  // and what its vessel holds once it is full is out of the stream for good, so the water that feeds the
  // pipes of one source must hold what all their vessels hold, with a stream's worth over. Measured on
  // level three's GPU: a header laying 3379 and a gold tank 2032 under a shaft of 2130 and a riser of 2225
  // (1.26 times as much water as the vessels hold, as the rule reckons it) filled the riser to 1000 of its
  // 2225 and stopped; the header made taller, 1.73 times, filled both and left 2300 going round. Each
  // vessel's tank is now a circuit of its own, shut until its lever (the header 4578 for the shaft's 2350, the
  // gold tank 3302 for the riser's 2340, measured), and the rule asks of each source as it did of both.
  const vessels = new Map();
  for (const pipe of level.parts) {
    const turner = typeof pipe.pump === 'string' ? level.parts.find((p) => p.id === pipe.pump) : null;
    if (pipe.kind !== 'pipe' || !pipe.spout || !pipe.mouth || !kinds[turner?.kind]?.goal) continue;
    const m = pipe.mouth;
    const fed = look.feeds([m.x * CPT, m.y * CPT, (m.x + m.w) * CPT, (m.y + m.h) * CPT]);
    if (!fed.sources.length) continue;
    const from = [];
    for (let cy = pipe.spout.y * CPT; cy < (pipe.spout.y + 1) * CPT; cy++) for (let cx = pipe.spout.x * CPT; cx < (pipe.spout.x + 1) * CPT; cx++) from.push([cx, cy]);
    const stood = look.stands(from, 1e9);
    if (stood.surface === null) continue;
    let cells = 0;
    for (let cx = 0; cx < size.gw; cx++) cells += stood.depth(cx) / CELL;
    const key = fed.sources.map((f) => f.id).sort().join(', ');
    const group = vessels.get(key) ?? { holds: fed.holds, pipes: [], keeps: 0 };
    group.pipes.push(pipe.id);
    group.keeps += cells * T.rest * VESSEL.dense;
    vessels.set(key, group);
  }
  for (const [key, group] of vessels)
    if (group.holds < group.keeps * VESSEL.margin)
      wrong.push(`${name}: the pipes ${group.pipes.map((id) => `"${id}"`).join(' and ')} are pumped by levers, and keep for good what their vessels hold when full, about ${Math.round(group.keeps)} particles; "${key}" lay ${group.holds}, and want ${VESSEL.margin} times that (${Math.round(group.keeps * VESSEL.margin)}) for a stream to be left going round: lay more water (a taller or wider tank) or make a vessel smaller`);
  // A hatch is a door, and a player is 14 pixels tall to a tile's 8: a run of it up a wall (hatch
  // with hatch directly above it) is two tiles tall at most, and a floor of it, one tile, is none.
  if (level.tiles) {
    for (let x = 0; x < size.w; x++) {
      for (let y = 0; y < size.h; y++) {
        if (level.tiles[y * size.w + x] !== HATCH || (y > 0 && level.tiles[(y - 1) * size.w + x] === HATCH)) continue;
        let n = 1;
        while (y + n < size.h && level.tiles[(y + n) * size.w + x] === HATCH) n++;
        if (n > DOOR) wrong.push(`${name}: a door of hatch at tile ${x}, ${y} is ${n} tiles tall, and a door is ${DOOR}, the height of a player: make it glass above its lowest ${DOOR} tiles`);
      }
    }
  }
  // A hole in a floor takes the water of a room whose stream lands within a run of it: a tank's stream breaks over the floor where it lands, and what
  // is splashed or creeps along it runs on to the first hole there is, as far as RUN, and a hole that lets it down into a shaft with no drain at its
  // foot never gives it back. Level twelve's fifth room lost 540 to 1,000 of a tank's 4,056 particles down the top of the lock below in two minutes, and
  // 1,900 in eight (2026-11-22, on the GPU); the flood cannot say it, since it follows the water as it runs at its slowest and the film crosses the
  // walls of the pit the stream lands in, so this is drawn from the tiles: along the floor a tank's stream lands on, and the row over the first tile of
  // a pit, until a wall, a drain (in the floor, or at the foot of a hole) or RUN, a hole `HOLE` tiles deep or more. And only a hole that keeps what
  // falls down it: as first written (2026-11-27) the rule spoke of six other levels, four of them of a stream that lands on the lip of the shaft it is
  // meant to go down and one (eight) of a chute whose foot is a pipe's mouth; the flood is asked from the hole's foot, and those are silent.
  const taken = (f, [x0, y0, x1, y1]) => {
    for (let cy = y0; cy < y1; cy++) for (let cx = x0; cx < x1; cx++) if (f.seen(cx, cy)) return true;
    return false;
  };
  for (const s of look.sources()) {
    const plug = s.def.plug;
    if (s.kind !== 'tank' || !plug) continue;
    const cx0 = Math.floor((plug.x + plug.w / 2) * CPT);
    let land = (plug.y + 1) * CPT;
    while (look.open(cx0, land) && !(look.mask(cx0, land) & DRAIN) && land < size.gh) land++;
    if (land >= size.gh || look.mask(cx0, land) & DRAIN) continue;
    land--;
    const holes = new Map();
    for (const r of [land, land - CPT]) {
      for (const way of [-1, 1]) {
        for (let n = 1, cx = cx0 + way; n <= RUN && look.open(cx, r); n++, cx += way) {
          const under = look.mask(cx, r + 1);
          if (under & DRAIN) break;
          if (under & SOLID_WATER) continue;
          let d = 1;
          let drained = false;
          while (r + 1 + d < size.gh && look.open(cx, r + 1 + d) && !(drained = !!(look.mask(cx, r + 1 + d) & DRAIN))) d++;
          if (drained && d < HOLE * CPT) break;
          if (drained) continue;
          // A hole the source's own water is known to come down is where it is meant to go, and what falls down one and finds a drain comes home, as
          // what comes into a part that carries water is carried on (a floor that is a pipe's mouth, which is no tile): none of these is a loss. The
          // blocks the level plans stand, as they do for a source's flood (a lock with its gap plugged gives nothing back).
          const foot = r + d;
          if (look.feeds([cx, foot, cx + 1, foot + 1]).sources.some((f) => f.id === s.id)) continue;
          const fell = look.flood([[cx, foot]], look.planned);
          if (fell.drain || look.carries().some((c) => taken(fell, c.takes))) continue;
          if (d >= HOLE * CPT && !holes.has(Math.floor(cx / CPT))) holes.set(Math.floor(cx / CPT), { tx: Math.floor(cx / CPT), ty: Math.floor((r + 1) / CPT), away: Math.round(n / CPT), deep: Math.round(d / CPT) });
        }
      }
    }
    // A hole is one hole, however many tiles wide: the nearest of each run of its tiles speaks.
    const near = [];
    let prev = null;
    for (const h of [...holes.values()].sort((p, q) => p.tx - q.tx)) {
      if (prev && h.tx === prev.tx + 1 && h.ty === prev.ty) {
        if (h.away < near.at(-1).away) near[near.length - 1] = h;
      } else near.push(h);
      prev = h;
    }
    for (const h of near)
      wrong.push(`${name}: the tank "${s.id}" lets its stream down at tile ${Math.floor(cx0 / CPT)}, ${Math.floor(land / CPT)}, and ${h.away} tiles along the floor, at tile ${h.tx}, ${h.ty}, there is a hole in it ${h.deep} tiles deep with no drain between or at its foot: the water that splashes over the floor or creeps along it runs into the hole and is lost to the room (level twelve's fifth room lost a quarter of its tank in two minutes so); put a drain in the floor between, three tiles wide, and another by the hole, as the fifth room has`);
  }
  for (const def of level.parts) {
    const lint = kinds[def.kind]?.lint;
    if (!lint) continue;
    try {
      for (const said of lint(def, level, look) ?? []) wrong.push(`${name}: ${said}`);
    } catch (e) {
      wrong.push(`${name}: the ${def.kind} "${def.id}" could not be looked at: ${e.message}`);
    }
  }
  return wrong;
}

// How a tank's mouth pours, measured on the real liquid on the GPU by tools/pour.mjs on 2026-11-13,
// twice: four tanks of level one's first tank's inside (twelve tiles across, ten deep, laid as a
// tank lays its water), mouths one to four tiles wide, opened together with `?noreturn`. `first` is
// what each had poured in its first second, the lower of the two runs, with the full ten tiles of
// water over the mouth; every one of them was empty but for a film on its floor in ten seconds, and
// `keeps` is the most of a tank that film was (93 of 3744, through a mouth one tile wide). A
// shallower tank pours slower than this, so what is said of it here is generous. A mouth wider than
// four is taken to pour as four does for each tile of its width.
export const POUR = { first: [674, 1313, 1867, 2362], keeps: 0.025, seconds: 30 };
const pours = (mouth) => (mouth <= 4 ? POUR.first[mouth - 1] : (POUR.first[3] * mouth) / 4);

// Water let go runs along a flat floor this far, in cells, and no further: past it, it is taken to
// lie there as a film. Twenty tiles, past the longest run to a drain the levels have (twelve).
const RUN = 20 * CPT;
// A hole in a floor, for the rule about the water that runs into one: this many tiles deep or more (a step down is walked over).
const HOLE = 4;

// A room of floor and walls with nothing in it, the player on its floor: where the jetpack's climb
// and a float are measured, as tools/jet.mjs measures them.
let room = null;
const ROOM = () => {
  if (room) return room;
  const { tiles, fill, size } = sheet();
  fill(0, 0, size.w - 1, 1, ROCK);
  fill(0, 56, size.w - 1, size.h - 1, ROCK);
  fill(0, 0, 1, size.h - 1, ROCK);
  fill(size.w - 2, 0, size.w - 1, size.h - 1, ROCK);
  return (room = { id: 'look', tiles, size, base: maskOf(tiles, size.w, size.h), start: { x: 20 * TILE, y: 56 * TILE - T.playerH }, parts: [] });
};

// How high a held burn from standing lifts the player holding these gifts, in pixels: the game
// stepped with the jet held until they land, as tools/jet.mjs flies it, with the pack the kit's own
// rule gives for the gifts (the kind that lends `gifts` to the panel).
const climbs = new Map();
export function climb(gifts = [], kinds = KINDS) {
  const key = [...new Set(gifts)].sort().join('+');
  if (climbs.has(key)) return climbs.get(key);
  const pack = { ...PACK };
  Object.values(kinds).find((k) => k?.knobs?.gifts)?.begin?.({ kit: new Set(gifts), pack, parts: [] });
  const g = createGame(ROOM(), kinds);
  Object.assign(g.pack, pack);
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  for (let i = 0; i < 10; i++) step(g, {}, sensors, seen, T.step);
  const p = g.player;
  const y0 = p.y;
  let top = y0;
  for (let i = 0; i < 900; i++) {
    step(g, { jet: true }, sensors, seen, T.step);
    top = Math.min(top, p.y);
    if (p.onGround && i > 2) break;
  }
  climbs.set(key, y0 - top);
  return y0 - top;
}

// How deep still water must stand over a floor to lift a player standing on it, in pixels: the game
// stepped with its sensors reading still water at resting density, as tools/reach.mjs reads it to
// them, deeper and shallower until the depth is found to a twentieth of a pixel.
let floating = null;
export function floats(kinds = KINDS) {
  if (floating !== null) return floating;
  const full = (T.playerW / CELL) * (T.playerH / CELL) * T.rest;
  const lifted = (d) => {
    const g = createGame(ROOM(), kinds);
    const sensors = new Float32Array(PROBES * 4);
    const seen = new Float32Array(PROBES * 4);
    const p = g.player;
    const y0 = p.y;
    const surface = y0 + T.playerH - d;
    const under = (y) => Math.max(0, Math.min(1, (y + T.playerH - surface) / T.playerH)) * full;
    let high = y0;
    for (let i = 0; i < 120; i++) {
      const top = Math.floor(p.y / CELL) * CELL;
      seen[PROBE.PLAYER * 4 + 1] = top / CELL;
      sensors[PROBE.ABOVE * 4] = under(top - T.playerH);
      sensors[PROBE.PLAYER * 4] = under(top);
      sensors[PROBE.BELOW * 4] = under(top + T.playerH);
      step(g, {}, sensors, seen, T.step);
      high = Math.min(high, p.y);
    }
    return y0 - high > 0.25;
  };
  let lo = 0;
  let hi = T.playerH;
  while (hi - lo > 0.05) {
    const mid = (lo + hi) / 2;
    if (lifted(mid)) hi = mid;
    else lo = mid;
  }
  return (floating = hi);
}

// What a kind's `lint` is given to ask the level with, made once a level. Places are in cells
// unless said; a list of places to let water go from is a list of [cx, cy]; `solid(cx, cy)`, where
// a member takes it, is more that stops the water beside the level's own mask (the ice a part lays,
// which the mask the tiles make has none of). Nothing here writes the level.
//
//   tile(tx, ty)       the tile there, ROCK off the level
//   mask(cx, cy)       the mask bits there (src/levels/grid.js), solid off the grid
//   open(cx, cy, solid?)  whether water passes there
//   flood(from, solid?)  where water let go there runs, as the liquid runs it at its slowest: it
//                      falls; where it is held it spreads both ways along what holds it, at most
//                      RUN cells along one floor; it never climbs; a drain swallows it. Gives back
//                      { seen(cx, cy), drain, rest }: whether it came to a cell, the first drain it
//                      found as a tile { x, y } or null, and the lowest place it came to be held,
//                      as a tile, where it lies if it finds no drain
//   stands(from, particles, solid?)  that much water let go there, filled up from where it comes
//                      to rest to the line it stands at: { spills, surface, depth(cx) }, `spills`
//                      if it finds a drain first or brims over into one, `surface` the line in
//                      level pixels, and `depth(cx)` how deep it stands over the floor of a column,
//                      in pixels, 0 where it does not
//   sources()          the level's sources, in its order, each { id, kind, def, holds, mouth,
//                      gives, from }: the particles it lays, the width in tiles of the plug in its
//                      floor if it has one (`plug: { w }`), what that mouth gives in thirty seconds
//                      (POUR; null with no mouth), and the places its water is laid
//   hidden()           the places the level's parts keep a secret in, each { id, box }, `box` in level pixels as a
//                      kind's `hides` gives it, asked of each part as it is when it is made (not found): for a rule
//                      about what stands in one (a gem's), which knows no kind that hides
//   carries()          what the level's parts carry, each part's kind asked (`carries` on its rule,
//                      src/parts/index.js): a list of { id, takes, lets, of }, in the level's order
//   feeds(box, skip?)  the sources whose water, let go where it is laid, comes into a box of cells
//                      [x0, y0, x1, y1], the far edges not in it: { sources, holds, gives }, what
//                      they lay between them, and what they give in thirty seconds, or null if any
//                      of them has no mouth to say it by. Water is followed through what carries
//                      it: a flood that comes into the box a part takes water in goes on from
//                      where that part lets it go, and so on down any chain. `skip` is the id of
//                      a part whose carrying is not followed, for a rule that asks what comes
//                      without it
//   climb(gifts)       how high a held burn lifts a player holding these gifts, in pixels
//   floats()           how deep still water lifts a player standing in it, in pixels
export function makeLook(level, kinds = KINDS) {
  const base = level.base;
  const size = levelSize(level);
  const tile = (tx, ty) => (tx < 0 || ty < 0 || tx >= size.w || ty >= size.h ? ROCK : level.tiles[ty * size.w + tx]);
  const mask = (cx, cy) => (cx < 0 || cy < 0 || cx >= size.gw || cy >= size.gh ? SOLID_WATER | SOLID_PLAYER : base[cy * size.gw + cx]);
  const open = (cx, cy, solid) => !(mask(cx, cy) & SOLID_WATER) && !solid?.(cx, cy);
  // More that stops the water than the mask has yet: the cells every kind's `stops` names in the level's
  // entries (where blocks are planned to be set), which the flood of a source is run through.
  const planned = new Set();
  for (const def of level.parts) for (const [cx, cy] of kinds[def.kind]?.stops?.(def) ?? []) planned.add(cy * size.gw + cx);
  const stopsAt = planned.size ? (cx, cy) => planned.has(cy * size.gw + cx) : null;
  const at = (i) => ({ x: Math.floor((i % size.gw) / CPT), y: Math.floor(Math.floor(i / size.gw) / CPT) });

  function flood(from, solid = null) {
    const run = new Int16Array(size.gw * size.gh).fill(-1);
    const queue = [];
    const put = (cx, cy, r) => {
      if (r > RUN || !open(cx, cy, solid)) return;
      const i = cy * size.gw + cx;
      if (run[i] >= 0 && run[i] <= r) return;
      run[i] = r;
      queue.push(i);
    };
    for (const [cx, cy] of from) put(cx, cy, 0);
    let drain = null;
    let rest = -1;
    for (let q = 0; q < queue.length; q++) {
      const i = queue[q];
      const cx = i % size.gw;
      const cy = (i - cx) / size.gw;
      if (base[i] & DRAIN) {
        drain ??= i;
        continue;
      }
      if (open(cx, cy + 1, solid)) put(cx, cy + 1, 0);
      else {
        if (rest < 0 || cy > Math.floor(rest / size.gw)) rest = i;
        put(cx - 1, cy, run[i] + 1);
        put(cx + 1, cy, run[i] + 1);
      }
    }
    return { seen: (cx, cy) => cx >= 0 && cy >= 0 && cx < size.gw && cy < size.gh && run[cy * size.gw + cx] >= 0, drain: drain === null ? null : at(drain), rest: rest < 0 ? null : at(rest), restCell: rest };
  }

  function stands(from, particles, solid = null) {
    const f = flood(from, solid);
    const none = { spills: true, surface: null, depth: () => 0 };
    if (f.drain || f.restCell < 0) return none;
    const cells = particles / T.rest;
    const sx = f.restCell % size.gw;
    const sy = (f.restCell - sx) / size.gw;
    // The cells joined to where the water rests with nothing over the line, and whether a drain is
    // among them.
    const region = (line) => {
      const mark = new Uint8Array(size.gw * size.gh);
      const list = [sy * size.gw + sx];
      mark[list[0]] = 1;
      let drained = false;
      for (let q = 0; q < list.length && list.length < 40000; q++) {
        const i = list[q];
        if (base[i] & DRAIN) drained = true;
        const cx = i % size.gw;
        const cy = (i - cx) / size.gw;
        for (const [x, y] of [[cx - 1, cy], [cx + 1, cy], [cx, cy - 1], [cx, cy + 1]]) {
          if (y < line || !open(x, y, solid) || mark[y * size.gw + x]) continue;
          mark[y * size.gw + x] = 1;
          list.push(y * size.gw + x);
        }
      }
      return { mark, count: list.length, drained: drained || list.length >= 40000 };
    };
    let below = { mark: new Uint8Array(size.gw * size.gh), count: 0 };
    for (let line = sy; line >= 0; line--) {
      const r = region(line);
      if (r.drained) return { ...none, surface: (line + 1) * CELL, depth: depthIn(below.mark, line + 1) };
      if (r.count >= cells) {
        const surface = line + 1 - (cells - below.count) / Math.max(1, r.count - below.count);
        return { spills: false, surface: surface * CELL, depth: depthIn(r.mark, surface) };
      }
      below = r;
    }
    return none;
  }
  // How deep water standing to a line (in cells) is over each column of a region.
  const depthIn = (mark, line) => (cx) => {
    let cy = Math.max(0, Math.floor(line));
    while (cy < size.gh && !mark[cy * size.gw + cx]) cy++;
    if (cy >= size.gh) return 0;
    while (cy < size.gh && mark[cy * size.gw + cx]) cy++;
    return Math.max(0, (cy - line) * CELL);
  };

  let laid = null;
  function sources() {
    if (laid) return laid;
    laid = [];
    for (const def of level.parts) {
      const kind = kinds[def.kind];
      if (!isSource(kind, def)) continue;
      const cells = new Set();
      let holds = 0;
      kind.lay?.(def, () => 0.5, (x, y) => {
        holds++;
        cells.add(Math.floor(y / CELL) * size.gw + Math.floor(x / CELL));
      });
      const mouth = Number.isInteger(def.plug?.w) && def.plug.w > 0 ? def.plug.w : null;
      const gives = mouth ? Math.min(Math.round(holds * (1 - POUR.keeps)), Math.round(pours(mouth) * POUR.seconds)) : null;
      laid.push({ id: def.id, kind: def.kind, def, holds, mouth, gives, from: [...cells].map((i) => [i % size.gw, Math.floor(i / size.gw)]) });
    }
    return laid;
  }
  // What every part carries, asked of its kind once: the look is handed on, so a kind may ask the
  // level where to take and let go. A kind that says nothing carries nothing.
  let carried = null;
  function carries() {
    if (carried) return carried;
    carried = [];
    for (const def of level.parts) {
      const kind = kinds[def.kind];
      if (!kind?.carries) continue;
      for (const c of kind.carries(def, level, look) ?? []) carried.push({ id: def.id, takes: c.takes, lets: c.lets, of: c.of ?? null });
    }
    return carried;
  }
  const into = (f, [x0, y0, x1, y1]) => {
    for (let cy = y0; cy < y1; cy++) for (let cx = x0; cx < x1; cx++) if (f.seen(cx, cy)) return true;
    return false;
  };
  // Where a source's water runs, followed through every part that carries it: each flood that comes
  // into a box a part takes water in goes on from where it lets it go, once a part, until no new
  // carrier is come to. A carrier that says `of` carries only that source's water.
  const follows = new Map();
  function follow(s, skip = null) {
    const key = `${s.id}\u0000${skip ?? ''}`;
    if (follows.has(key)) return follows.get(key);
    const went = [flood(s.from, stopsAt)];
    const done = new Set();
    for (let grew = true; grew; ) {
      grew = false;
      for (const c of carries()) {
        if (done.has(c) || c.id === skip || (c.of !== null && c.of !== s.id)) continue;
        if (!went.some((f) => into(f, c.takes))) continue;
        done.add(c);
        went.push(flood(c.lets, stopsAt));
        grew = true;
      }
    }
    const f = { seen: (cx, cy) => went.some((w) => w.seen(cx, cy)), through: [...done].map((c) => c.id) };
    follows.set(key, f);
    return f;
  }
  function feeds(box, skip = null) {
    const fed = sources().filter((s) => into(follow(s, skip), box));
    return { sources: fed, holds: fed.reduce((n, s) => n + s.holds, 0), gives: fed.every((s) => s.gives !== null) ? fed.reduce((n, s) => n + s.gives, 0) : null };
  }

  // Every place a part keeps a secret in, asked of each kind that says `hides` of a part made from its entry.
  let kept = null;
  function hidden() {
    if (kept) return kept;
    kept = [];
    for (const def of level.parts) {
      const kind = kinds[def.kind];
      if (!kind?.hides) continue;
      let box = null;
      try {
        box = kind.hides(kind.create ? kind.create(def, level, { source: -1 }) : { ...def });
      } catch {
        // A part that cannot be made says its own refusal elsewhere.
      }
      if (box) kept.push({ id: def.id, box: { ...box } });
    }
    return kept;
  }

  const look = { tile, mask, open, flood, planned: stopsAt, stands, sources, carries, hidden, feeds, climb: (gifts) => climb(gifts, kinds), floats: () => floats(kinds) };
  return look;
}
