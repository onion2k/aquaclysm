// The mural's own check, in Node with no page: a picture on the wall that does nothing in the
// game, is painted at its own place in whole pixels of the palette with no letter in it, plays
// its moves while its lesson matters and rests once it is learnt, shows the controls as keys on a
// desk and as round buttons on a touched screen, and lights itself only while it matters. And
// level one's opening, which the murals teach: they are on the first screen, the first burn from
// the start carries the player into the first valve, and no word on the readouts says what they show.
//
//   node tools/kinds/mural.mjs
import '../steady.mjs';
import { readFileSync } from 'node:fs';
import { buildLevel, TILE } from '../../src/level.js';
import { createGame, step, snapshot, PROBES } from '../../src/game.js';
import * as KINDS from '../../src/parts/index.js';
import * as ALL from '../../src/pictures/index.js';
import { EFFECTS, effectsOf } from '../../src/effects/index.js';
import picture, { PICTURES } from '../../src/pictures/mural.js';
import { drawHud } from '../../src/hud.js';
import { C } from '../../src/palette.js';
import { T } from '../../src/tuning.js';
import { check, done, play } from './routing/kit.mjs';

const PALETTE = new Set(Object.values(C).map((s) => s.toLowerCase()));
const SHOWS = ['controls', 'fly', 'valve', 'refuel', 'melt', 'freeze', 'lever', 'fountain', 'bloom'];

// A canvas that records rectangles and refuses anything else, as tools/drawn.mjs does.
function recorder() {
  const out = { rects: [], wrong: [] };
  const ctx = {
    fillStyle: '#000000',
    fillRect(x, y, w, h) {
      if (![x, y, w, h].every(Number.isInteger) || !(w > 0 && h > 0)) out.wrong.push(`fillRect(${x}, ${y}, ${w}, ${h})`);
      if (!PALETTE.has(String(this.fillStyle).toLowerCase())) out.wrong.push(`colour ${this.fillStyle}`);
      out.rects.push([x, y, w, h, this.fillStyle]);
    },
  };
  return { out, ctx: new Proxy(ctx, { get: (t, k) => (k in t ? t[k] : out.wrong.push(`asked for ${String(k)}`) && undefined) }) };
}

// A room with a mural on its wall and a part it waits for, a valve the player can fly into.
function room(murals, start = { x: 4 * TILE, y: 56 * TILE - T.playerH }) {
  const level = buildLevel();
  return { ...level, start, parts: [{ kind: 'valve', id: 'v', x: 30 * TILE, y: 52 * TILE, w: 16, h: 16 }, ...murals] };
}
const view = (clock, own = {}) => ({ x: 0, y: 0, w: 1440, h: 512, own, clock, place: {} });
// What a mural draws each frame at this clock, as a string of its rectangles.
const drawnAt = (m, g, clock, own) => {
  const r = recorder();
  picture.back(r.ctx, m, g, view(clock, own));
  return { key: JSON.stringify(r.out.rects), ...r.out };
};
const touchy = (on, fn) => {
  const was = globalThis.matchMedia;
  globalThis.matchMedia = (q) => ({ matches: on && q === '(pointer: coarse)' });
  try {
    return fn();
  } finally {
    globalThis.matchMedia = was;
  }
};

console.log('-- the rule');
{
  check('it is a kind, listed with the others, with a picture and no effect', !!KINDS.mural && !!ALL.mural && !EFFECTS.mural);
  check('its rule does nothing: no step, no box, no solids, no sensors, no goal', ['create', 'probes', 'step', 'solids', 'field', 'box', 'touch', 'after', 'work', 'water', 'goal', 'tally', 'source', 'events'].every((k) => !(k in KINDS.mural)) && !!KINDS.mural.sample);
  const lv = room(SHOWS.map((show, i) => ({ kind: 'mural', id: `m${i}`, x: 40 + i * 50, y: 300, show, until: 'v' })));
  const s = play(lv);
  const strip = (g) => JSON.stringify(snapshot(g), (k, v) => (k === 'time' ? 0 : v));
  const before = strip(s.g);
  s.run(120, {});
  const same = strip(s.g) === strip(play(lv).run(120, {}));
  const without = play(room([]));
  without.run(120, {});
  check('a game with murals plays as one without them', same && JSON.stringify(s.g.player) === JSON.stringify(without.g.player) && s.said.length === without.said.length, `${s.said.length} events`);
  check('and a mural is plain data on the game, as its entry gave it, its out never rising', Object.keys(s.g.byId.m0).every((k) => ['kind', 'id', 'x', 'y', 'show', 'until', 'from', 'index', 'out'].includes(k)) && s.g.byId.m0.out === 0 && s.g.byId.m0.show === 'controls', JSON.stringify(s.g.byId.m0));
  check('nothing is said of it', before.length > 0 && !s.said.some((e) => String(e.id).startsWith('m')));
}

console.log('-- the pictures');
{
  check('there is a picture for every lesson, the controls drawn two ways', SHOWS.every((s) => s === 'controls' || PICTURES[s]) && !!PICTURES.keys && !!PICTURES.thumbs);
  // No letter is drawn in a mural: it has no font, and a key carries its arrow, as a key cap does.
  const source = readFileSync(new URL('../../src/pictures/mural.js', import.meta.url), 'utf8');
  check('no word is drawn in it: it reaches for no font', !/font\.js|drawText|fillText|eachCell/.test(source));
  const wrong = [];
  const outside = [];
  const still = [];
  const stuck = [];
  for (const [name, pic] of Object.entries(PICTURES)) {
    const show = name === 'keys' || name === 'thumbs' ? 'controls' : name;
    const m = { kind: 'mural', id: name, x: 100, y: 200, show, until: 'v' };
    const touch = name === 'thumbs';
    const art = recorder();
    const own = touchy(touch, () => picture.paint({ back: art.ctx, front: art.ctx }, m));
    wrong.push(...art.out.wrong.map((w) => `${name} painted ${w}`));
    // Everything it paints and draws is on its plaque, a pixel of shadow aside.
    const off = (rects) => rects.filter(([x, y, w, h]) => x < m.x || y < m.y || x + w > m.x + pic.w + 1 || y + h > m.y + pic.h + 1);
    outside.push(...off(art.out.rects).map((r) => `${name} painted ${r.join(',')}`));
    const g = createGame(room([m]));
    const moves = new Set();
    for (let k = 0; k < pic.moves; k++) {
      const d = drawnAt(g.byId[name], g, (k + 0.5) / picture.knobs.picture.muralRate, own);
      wrong.push(...d.wrong.map((w) => `${name} drew ${w}`));
      outside.push(...off(d.rects).map((r) => `${name} drew ${r.join(',')}`));
      moves.add(d.key);
    }
    if (moves.size !== pic.moves) still.push(`${name} has ${moves.size} different moves of ${pic.moves}`);
    // Learnt, it rests on one move whatever the clock.
    g.byId.v.out = 1;
    const rest = new Set([0.1, 1.3, 2.9, 7.7].map((t) => drawnAt(g.byId[name], g, t, own).key));
    if (rest.size !== 1) stuck.push(`${name} moves on after its lesson is learnt`);
    if (own?.touch !== touch) wrong.push(`${name} painted for the wrong screen`);
  }
  check('every picture paints and draws only whole pixels in the palette', !wrong.length, wrong.slice(0, 3).join('; ') || `${Object.keys(PICTURES).length} pictures`);
  check('and only on its own plaque', !outside.length, outside.slice(0, 3).join('; '));
  check('each plays as many different moves as it says while its lesson matters', !still.length, still.join('; '));
  check('and rests once it is learnt', !stuck.length, stuck.join('; '));

  // The controls, as the player will work them.
  const m = { kind: 'mural', id: 'c', x: 100, y: 200, show: 'controls' };
  const colours = (touch) => {
    const art = recorder();
    const own = touchy(touch, () => picture.paint({ back: art.ctx, front: art.ctx }, m));
    const g = createGame(room([m]));
    const d = drawnAt(g.byId.c, g, 0, own);
    return { own, size: Math.max(...[...art.out.rects, ...d.rects].map(([, y, , h]) => y + h)) - m.y, key: d.key };
  };
  const desk = colours(false);
  const phone = colours(true);
  check('the controls are keys on a desk and round buttons on a touched screen', desk.own.touch === false && phone.own.touch === true && desk.key !== phone.key && desk.size === PICTURES.keys.h + 1 && phone.size === PICTURES.thumbs.h + 1, `${desk.size} and ${phone.size} pixels tall`);
  // The pressed key, or button, is yellow while the figure flies, as the flame is.
  const fly = (touch) => {
    const g = createGame(room([{ ...m, until: 'v' }]));
    g.byId.v.out = 1;
    return drawnAt(g.byId.c, g, 0, { touch }).rects.filter(([, , , , c]) => c === C.yellow).length;
  };
  check('at rest, the controls show the key or button that flies, pressed', fly(false) > 0 && fly(true) > 0);

  // Its rim brightens while it matters, and it takes none of the post pass's lights.
  const lv = room([{ kind: 'mural', id: 'm', x: 100, y: 200, show: 'valve', until: 'v' }]);
  const g = createGame(lv);
  const rim = () => drawnAt(g.byId.m, g, 0, {}).rects.filter(([x, y, w, h, c]) => c === C.steel && (w === PICTURES.valve.w || h === PICTURES.valve.h - 2)).length;
  const bright = rim();
  g.byId.v.out = 1;
  check('its rim is brightened while its lesson matters, and not once learnt', bright === 4 && rim() === 0, `${bright} then ${rim()}`);
  check('it gives no light, so it takes none of the post pass\'s lights from what the player does', !picture.lights);
  const always = createGame(room([{ kind: 'mural', id: 'm', x: 100, y: 200, show: 'fly' }]));
  const any = new Set([0.1, 1.3, 2.9].map((t) => drawnAt(always.byId.m, always, t, {}).key));
  check('one that waits for nothing always matters', any.size > 1);
  const odd = createGame(room([{ kind: 'mural', id: 'm', x: 100, y: 200, show: 'nonesuch' }]));
  const none = recorder();
  picture.back(none.ctx, odd.byId.m, odd, view(1));
  check('one that shows no picture there is draws nothing and throws nothing', none.out.rects.length === 0 && picture.paint({ back: none.ctx }, odd.byId.m).touch === false);
  // Off the screen, nothing is drawn.
  const far = recorder();
  picture.back(far.ctx, always.byId.m, always, { ...view(1), x: 1000, w: 480 });
  check('off the screen it draws nothing', far.out.rects.length === 0);
  // It keeps the chains and the mushrooms off itself.
  const keep = picture.keep({ x: 100, y: 200, show: 'valve' });
  check('no chain hangs over it and no mushroom grows in front of it', keep.chains[0].x <= 100 && keep.chains[0].x + keep.chains[0].w >= 100 + PICTURES.valve.w && keep.mushrooms.length === 2);
}

console.log("-- level one's opening");
{
  const level = buildLevel('one');
  const murals = level.parts.filter((p) => p.kind === 'mural');
  const start = level.start;
  // The first screen is the view about the start: what is within half a screen of the player.
  const near = (m, w, h) => Math.abs(m.x + w / 2 - (start.x + T.playerW / 2)) < 240 && Math.abs(m.y + h / 2 - (start.y + T.playerH / 2)) < 135;
  const first = murals.filter((m) => {
    const pic = PICTURES[m.show === 'controls' ? 'thumbs' : m.show];
    return pic && near(m, pic.w, pic.h);
  });
  check('the controls, the valve and the refuelling are all on the first screen', ['controls', 'valve', 'refuel'].every((s) => first.some((m) => m.show === s)), first.map((m) => m.show).join(', '));
  check('the controls and the valve beckon until the first valve is open, the refuelling until the second', murals.find((m) => m.show === 'controls')?.until === 'valve1' && murals.find((m) => m.show === 'valve')?.until === 'valve1' && murals.find((m) => m.show === 'refuel')?.until === 'valve2');
  check('the murals come after every part that does something', level.parts.findIndex((p) => p.kind === 'mural') === level.parts.length - murals.length);
  // The first burn: walking right from the start and lighting the jet within a few tenths of a
  // second, or both at once, carries the player into the first valve before they land again.
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  const burn = (late, jetFirst = false) => {
    const g = createGame(level);
    let left = false;
    for (let i = 0; i < 180; i++) {
      step(g, jetFirst ? { jet: true, right: i >= late } : { right: true, jet: i >= late }, sensors, seen, T.step);
      if (g.byId.valve1.open) return { ok: true, t: i };
      if (!g.player.onGround) left = true;
      else if (left) return { ok: false, t: i };
    }
    return { ok: false, t: -1 };
  };
  const tries = [0, 5, 10, 15, 20].map((n) => burn(n));
  check('the first burn from the start, up and to the right, carries the player into the first valve', tries.every((r) => r.ok) && burn(0, true).ok, tries.map((r) => `${r.ok ? 'in' : 'missed'} at ${r.t}`).join(', '));
  // Straight up, the burn lands them back on the ledge they started from, where the fuel comes back.
  const g = createGame(level);
  for (let i = 0; i < 70; i++) step(g, { jet: true }, sensors, seen, T.step);
  let landed = false;
  for (let i = 0; i < 120 && !landed; i++) {
    step(g, {}, sensors, seen, T.step);
    landed = g.player.onGround;
  }
  const refilled = (() => {
    const was = g.player.fuel;
    for (let i = 0; i < 30; i++) step(g, {}, sensors, seen, T.step);
    return g.player.fuel > was;
  })();
  check('straight up, the burn comes back down on the ledge it began on, and the fuel comes back there', landed && Math.abs(g.player.y - start.y) < 1 && Math.abs(g.player.x - start.x) < 1 && refilled, `at ${g.player.x.toFixed(1)},${g.player.y.toFixed(1)}`);

  // No word on the readouts says what the murals show: not the controls before the player has
  // moved, not the valve, not a thirsty sprout beside the player.
  const hud = recorder();
  const ui = { state: 'playing', clock: 3, since: 3, ready: true, touch: false, muted: false, full: false, best: { time: null, gems: 0, blooms: 0, splits: [], gold: false }, medal: null, totals: { gems: 16, blooms: 4 }, reach: 'gold', split: null, splits: [], against: [], run: null };
  const foot = (g) => {
    hud.out.rects.length = 0;
    drawHud(Object.assign(hud.ctx, { canvas: { width: 480, height: 270 }, clearRect() {} }), g, ui);
    return hud.out.rects.filter(([, y]) => y >= 240).length;
  };
  const fresh = createGame(level);
  const bySprout = createGame(level);
  const sprout = bySprout.byId.sprout2;
  Object.assign(bySprout.player, { x: sprout.x - 5, y: sprout.y - 7 });
  bySprout.moved = true;
  const said = effectsOf(fresh)
    .flatMap(({ effect, parts }) => parts.map((p) => effect.hint?.(p, fresh) ?? effect.hint?.(p, bySprout)))
    .filter(Boolean);
  check('no word on the readouts at the start, nor by a thirsty sprout', foot(fresh) === 0 && foot(bySprout) === 0 && said.length === 0, `${foot(fresh)} and ${foot(bySprout)} rectangles along the foot; ${said.join(', ')}`);
  check('no effect gives a line for the readouts any more', Object.entries(EFFECTS).every(([, e]) => !e.hint), Object.keys(EFFECTS).filter((k) => EFFECTS[k].hint).join());
  const readouts = readFileSync(new URL('../../src/hud.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
  check('and the readouts ask no effect for one: no hint is looked for', !/hint|effectsOf/.test(readouts));
}

done('the mural holds');
