// The mural's own check, in Node with no page: a picture on the wall that does nothing in the
// game, is painted at its own place in whole pixels of the palette with no letter in it, plays
// its moves while its lesson matters and rests once it is learnt, shows the controls as keys on a
// desk and as round buttons on a touched screen, or as it is handed them (the keys as bound, a pad's
// buttons, the round ones) and naming no key itself, and lights itself only while it matters. And
// level one's opening, which the murals teach: they are on the first screen, the first burn from
// the start carries the player into the first valve, and no word on the readouts says what they show.
//
//   node tools/kinds/mural.mjs
import '../steady.mjs';
import { readFileSync } from 'node:fs';
import { buildLevel, TILE, W, EMPTY } from '../../src/level.js';
import { createGame, step, snapshot, PROBES } from '../../src/game.js';
import * as KINDS from '../../src/parts/index.js';
import * as ALL from '../../src/pictures/index.js';
import { EFFECTS, effectsOf } from '../../src/effects/index.js';
import picture, { PICTURES } from '../../src/pictures/mural.js';
import { drawHud } from '../../src/hud.js';
import { controlsShown, keyCap } from '../../src/settings-screen.js';
import { KEYS } from '../../src/settings.js';
import { C, LIQUID } from '../../src/palette.js';
import { T } from '../../src/tuning.js';
import { check, done, play } from './routing/kit.mjs';

// The palette, and the tones the liquids are drawn in (`LIQUID`), which the plate a vessel wears and a picture of the dyes are drawn in, as tools/drawn.mjs holds the pictures of the level to.
const PALETTE = new Set([...Object.values(C), ...Object.values(LIQUID).flatMap((tones) => Object.values(tones))].map((s) => s.toLowerCase()));
const SHOWS = ['controls', 'fly', 'valve', 'refuel', 'melt', 'ember', 'keel', 'lever', 'fountain', 'bloom', 'splash', 'down', 'dive', 'pump'];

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
const view = (clock, own = {}, controls = null) => ({ x: 0, y: 0, w: 1440, h: 512, own, clock, place: {}, controls });
// What a mural draws each frame at this clock, as a string of its rectangles.
const drawnAt = (m, g, clock, own, controls = null) => {
  const r = recorder();
  picture.back(r.ctx, m, g, view(clock, own, controls));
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

  // As the drawing hands them: the keys as bound, a pad's buttons, or the round ones. At rest the
  // jet's key or button is pressed, its face yellow and what it carries drawn in night over it.
  const handed = (controls, touch = false) => {
    const g = createGame(room([{ ...m, until: 'v' }]));
    g.byId.v.out = 1;
    return drawnAt(g.byId.c, g, 0, { touch }, controls);
  };
  // The pixels drawn in a colour, as a set of "x,y" from the plaque's corner.
  const lit = (d, colour) => {
    const out = new Set();
    for (const [x, y, w, h, c] of d.rects) if (c === colour) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) out.add(`${x - m.x + i},${y - m.y + j}`);
    return out;
  };
  const glyph = (rows, ox, oy) => new Set(rows.flatMap((r, j) => [...r].flatMap((c, i) => (c === 'X' ? [`${ox + i},${oy + j}`] : []))));
  const sameSet = (a, b) => a.size === b.size && [...a].every((k) => b.has(k));
  const bound = { ...KEYS, jet: ['KeyK', 'Space'], left: ['KeyJ', 'KeyA'] };
  const keysNow = controlsShown('keys', bound);
  const asBound = handed(keysNow);
  // The jet's cap is at 10,6 and carries its face from 12,7, a three-wide letter one further in.
  check('handed the keys as bound, the picture is the keys, the jet\'s cap carrying its key (K here)', sameSet(lit(asBound, C.night), glyph(keyCap('KeyK'), 13, 7)) && asBound.key !== handed(controlsShown('keys', KEYS)).key, `${lit(asBound, C.night).size} pixels of night on the pressed cap`);
  const padNow = controlsShown('pad', bound);
  const asPad = handed(padNow);
  check("handed a pad, the picture is a pad's buttons, its A pressed and carrying what it was handed", padNow.show === 'pad' && sameSet(lit(asPad, C.night).size ? new Set([...lit(asPad, C.night)].filter((k) => +k.split(',')[1] >= 15 && +k.split(',')[1] < 20 && +k.split(',')[0] >= 18 && +k.split(',')[0] < 23)) : new Set(), glyph(keyCap('KeyA'), 19, 15)) && asPad.key !== asBound.key && asPad.wrong.length === 0, asPad.wrong.join('; '));
  const thumbsNow = controlsShown('touch', bound);
  check('handed the touch, the picture is the round buttons, whatever the pointer', thumbsNow.show === 'thumbs' && handed(thumbsNow, false).key === handed(null, true).key);
  check('the three pictures of the controls are one size, so one plaque holds whichever is shown', ['keys', 'pad', 'thumbs'].every((k) => PICTURES[k].w === PICTURES.keys.w && PICTURES[k].h === PICTURES.keys.h));
  check('the labels follow the keys: the first of each control, and nothing for a key not bound', controlsShown('keys', KEYS).caps.jet === keyCap('ArrowUp') && keysNow.caps.left.join() === keyCap('KeyJ').join() && JSON.stringify(controlsShown('keys', bound)) === JSON.stringify(keysNow) && controlsShown('keys', bound) === controlsShown('keys', bound));
  check('handed a cap that is not a picture, the key carries its arrow', handed({ show: 'keys', caps: { jet: 'nonsense', left: [[1]], right: null } }).key === handed(null).key);
  check('the picture names no key: it is handed what the keys carry', !/\b(?:Key[A-Z]|Digit\d|Arrow(?:Up|Down|Left|Right)|Space|Shift(?:Left|Right))\b/.test(source));

  // The down burn, drawn as the controls are: as the drawing hands them, the keys as bound, a pad's
  // d-pad, or the round button. At rest the control is pressed, its face yellow and what it carries
  // drawn over it, and the figure is down in the ice it has burnt.
  const d = { kind: 'mural', id: 'd', x: 100, y: 200, show: 'down', until: 'v' };
  const downDrawn = (controls, touch = false) => {
    const g = createGame(room([d]));
    g.byId.v.out = 1;
    return drawnAt(g.byId.d, g, 0, { touch }, controls);
  };
  const leftOf = (set, x1) => new Set([...set].filter((k) => +k.split(',')[0] < x1));
  const litD = (dd, colour) => {
    const out = new Set();
    for (const [x, y, w, h, c] of dd.rects) if (c === colour) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) out.add(`${x - d.x + i},${y - d.y + j}`);
    return out;
  };
  check('the down burn is drawn three ways, one size with the controls, so one plaque holds whichever is shown', ['down', 'downPad', 'downThumbs'].every((k) => PICTURES[k].w === PICTURES.keys.w && PICTURES[k].h === PICTURES.keys.h));
  const downBound = { ...KEYS, down: ['KeyN', 'ArrowDown'] };
  const downKeys = downDrawn(controlsShown('keys', downBound));
  // The cap is at 6,14 and carries its face from 8,15, a three-wide letter one further in.
  check("handed the keys as bound, the down burn's cap carries the first key bound to down (N here), pressed", sameSet(leftOf(litD(downKeys, C.night), 20), glyph(keyCap('KeyN'), 9, 15)) && downKeys.key !== downDrawn(controlsShown('keys', KEYS)).key, `${leftOf(litD(downKeys, C.night), 20).size} pixels of night on the pressed cap`);
  check('handed nothing, its cap carries the arrow down', sameSet(leftOf(litD(downDrawn(null), C.night), 20), glyph([...['..X..', '.XXX.', 'XXXXX', '..X..', '..X..']].reverse(), 8, 15)));
  const downPad = downDrawn(controlsShown('pad', downBound));
  check("handed a pad, its d-pad's down arm is lit and carries the pad's arrow down", [...litD(downPad, C.yellow)].filter((k) => +k.split(',')[0] < 20).length >= 12 && downPad.key !== downKeys.key && downPad.wrong.length === 0, downPad.wrong.join('; '));
  check('handed the touch, it is the round button with its triangle down, whatever the pointer', downDrawn(controlsShown('touch', downBound)).key === downDrawn(null, true).key && downDrawn(null, true).key !== downKeys.key);
  // The dive, drawn as the down burn is: the same three ways and size, the control pressed at rest.
  check('the dive is drawn three ways, one size with the controls, so one plaque holds whichever is shown', ['dive', 'divePad', 'diveThumbs'].every((k) => PICTURES[k] && PICTURES[k].w === PICTURES.keys.w && PICTURES[k].h === PICTURES.keys.h));
  const dv = { ...d, id: 'dv', show: 'dive' };
  const diveDrawn = (controls, touch = false) => {
    const g = createGame(room([dv]));
    g.byId.v.out = 1;
    return drawnAt(g.byId.dv, g, 0, { touch }, controls);
  };
  const diveKeys = diveDrawn(controlsShown('keys', downBound));
  check("handed the keys as bound, the dive's cap carries the first key bound to down (N here), pressed", sameSet(leftOf(litD(diveKeys, C.night), 20), glyph(keyCap('KeyN'), 9, 15)) && diveKeys.key !== downKeys.key, `${leftOf(litD(diveKeys, C.night), 20).size} pixels of night on the pressed cap`);
  check("handed a pad or the touch, the dive is the pad's d-pad or the round button, as the down burn's", diveDrawn(controlsShown('pad', downBound)).key !== diveKeys.key && diveDrawn(controlsShown('touch', downBound)).key === diveDrawn(null, true).key && diveDrawn(null, true).key !== diveKeys.key);
  check('the labels follow the keys for down too: the first bound to it', controlsShown('keys', KEYS).caps.down.join() === keyCap('ArrowDown').join() && controlsShown('keys', downBound).caps.down.join() === keyCap('KeyN').join());

  // The block, drawn as the down burn is: the control for placing it on the left as it is worked, and on the right a shelf with a
  // gap in it and the block set there. At rest the control is pressed, and the stream is held on the block and runs into a bucket.
  const bl = { kind: 'mural', id: 'bl', x: 100, y: 200, show: 'block', until: 'v' };
  const blockDrawn = (controls, touch = false) => {
    const g = createGame(room([bl]));
    g.byId.v.out = 1;
    return drawnAt(g.byId.bl, g, 0, { touch }, controls);
  };
  check('the block is drawn three ways, one size with the controls, so one plaque holds whichever is shown', ['block', 'blockPad', 'blockThumbs'].every((k) => PICTURES[k] && PICTURES[k].w === PICTURES.keys.w && PICTURES[k].h === PICTURES.keys.h));
  const placeBound = { ...KEYS, place: ['KeyB', 'KeyX'] };
  const blockKeys = blockDrawn(controlsShown('keys', placeBound));
  check("handed the keys as bound, the block's cap carries the first key bound to place (B here), pressed", sameSet(leftOf(litD(blockKeys, C.night), 20), glyph(keyCap('KeyB'), 9, 15)) && blockKeys.key !== blockDrawn(controlsShown('keys', KEYS)).key, `${leftOf(litD(blockKeys, C.night), 20).size} pixels of night on the pressed cap`);
  check('handed nothing, its cap carries a square, the outline of a block', sameSet(leftOf(litD(blockDrawn(null), C.night), 20), glyph(['XXXXX', 'X...X', 'X...X', 'X...X', 'XXXXX'], 8, 15)));
  const blockPad = blockDrawn(controlsShown('pad', placeBound));
  check("handed a pad, its X is lit and carries the pad's own label, and the touch is the round button, whatever the pointer", blockPad.key !== blockKeys.key && blockPad.wrong.length === 0 && blockDrawn(controlsShown('touch', placeBound)).key === blockDrawn(null, true).key && blockDrawn(null, true).key !== blockKeys.key, blockPad.wrong.join('; '));
  check('the labels follow the keys for place too: the first bound to it', controlsShown('keys', KEYS).caps.place.join() === keyCap('KeyX').join() && controlsShown('keys', placeBound).caps.place.join() === keyCap('KeyB').join());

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

console.log("-- level four's step down");
{
  const level = buildLevel('four');
  const m = level.parts.find((p) => p.kind === 'mural' && p.show === 'down');
  const slab = level.parts.find((p) => p.id === m?.until);
  const pic = PICTURES.down;
  const over = m && slab && m.x <= (slab.x + slab.w / 2) * TILE && m.x + pic.w >= (slab.x + slab.w / 2) * TILE && m.y + pic.h <= slab.y * TILE;
  const near = m && Math.abs(m.x + pic.w / 2 - (level.start.x + T.playerW / 2)) < 240 && Math.abs(m.y + pic.h / 2 - (level.start.y + T.playerH / 2)) < 135;
  check('the down burn is on the wall over the slab of ice it teaches, on the first screen, beckoning until the slab is burnt into', !!over && !!near && slab.kind === 'ice', m ? `at ${m.x},${m.y}` : 'none');
}

console.log("-- level four's first dive");
{
  // On the cistern's wall, where the player floats after the drop through the slab: within half a
  // screen of where the step down lands, on open wall over the water's line, beckoning until the
  // bait in the sump is taken, which only a dive gets.
  const level = buildLevel('four');
  const m = level.parts.find((p) => p.kind === 'mural' && p.show === 'dive');
  const afloat = level.stages.find((s) => s.name === 'the first dive')?.from;
  const pit = level.parts.find((p) => p.id === 'cistern');
  const bait = level.parts.find((p) => p.id === m?.until);
  const pic = PICTURES.dive;
  const near = m && afloat && Math.abs(m.x + pic.w / 2 - (afloat.x + T.playerW / 2)) < 240 && Math.abs(m.y + pic.h / 2 - (afloat.y + T.playerH / 2)) < 135;
  let open = !!m;
  for (let ty = Math.floor(m?.y / TILE); m && ty < Math.ceil((m.y + pic.h) / TILE); ty++) for (let tx = Math.floor(m.x / TILE); tx < Math.ceil((m.x + pic.w) / TILE); tx++) open &&= level.tiles[ty * W + tx] === EMPTY;
  const dry = m && pit && m.y + pic.h <= pit.y * TILE;
  const inSump = bait && bait.kind === 'gem' && bait.y > (pit.y + pit.h) * TILE;
  check('the dive is on the wall of the cistern, seen afloat after the drop, over the water, beckoning until the bait in the sump is taken', !!near && open && !!dry && !!inSump, m ? `at ${m.x},${m.y}, until ${m.until}` : 'none');
}

console.log("-- level six's first chamber");
{
  // On the wall by the gap the stream falls through, within half a screen of where the player stands to set the block, over the
  // floor of the chamber and not in rock, beckoning until the first bucket is full.
  const level = buildLevel('six');
  const m = level.parts.find((p) => p.kind === 'mural' && p.show === 'block');
  const gap = level.parts.find((p) => p.kind === 'block').plan[0][0];
  const pic = PICTURES.block;
  const near = m && Math.abs(m.x + pic.w / 2 - (gap[0] + 1) * TILE) < 240 && Math.abs(m.y + pic.h / 2 - (gap[1] + 1) * TILE) < 135;
  let open = !!m;
  const { w: size } = level.size;
  for (let ty = Math.floor(m?.y / TILE); m && ty < Math.ceil((m.y + pic.h) / TILE); ty++) for (let tx = Math.floor(m.x / TILE); tx < Math.ceil((m.x + pic.w) / TILE); tx++) open &&= level.tiles[ty * size + tx] === EMPTY;
  check('the block is on the wall of the first chamber, beside the gap, in open air, beckoning until the first bucket is full', !!near && open && m.until === 'bucket1', m ? `at ${m.x},${m.y}, until ${m.until}` : 'none');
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
  check('and the readouts ask no effect for one: no effect\'s `hint(` is called (the readouts have a hint of their own since plans/hints.md, which is the rule\'s)', !/\.hint\??\(|effectsOf/.test(readouts));
}

done('the mural holds');
