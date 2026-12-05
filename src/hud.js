// The readouts: fuel, gems, blooms, the clock, the splits, and the screens around
// the game (the title, the pause and the cleared screen). They are fixed to the screen and
// drawn on a layer of their own, so whatever is done to the picture of the world (light,
// glow, shake) is not done to them. Nothing here decides anything: what a medal is, which
// split was made and how far ahead it is all arrive worked out, and are only shown. It knows no
// kind of part: it counts the game's tallies, and a readout beyond the gems and blooms is whatever a
// part's picture gives. How the game is played is shown on the walls of the first level (the
// `mural` kind), never said here.
import * as PICTURES from './pictures/index.js';
import { C, see } from './palette.js';
import { drawText, textWidth, centred, eachCell } from './font.js';
import { sprite, GEM, GEM_KEY, GOLD, GOLD_SMALL, GOLD_KEY, FLOWER, PLANT_KEY } from './draw.js';
import { SHELL, PER_PAGE } from './shell.js';
import { CURTAIN } from './curtain.js';
import { drawScreen, drawEntry, drawSectionEntry, entryWidth } from './settings-screen.js';
import { drawHelp, drawHelpEntry } from './help-screen.js';
import { drawStoryEntry } from './comic-screen.js';
import { drawHint } from './hint-screen.js';

// Every number of the screens' look, in canvas pixels and seconds of the shell's clock.
export const HUD = {
  // The name on the title: the size of one cell of the 3x5 font, where it sits, how long the
  // water takes to rise in its letters and how high it comes.
  nameCell: 7,
  nameY: 30,
  fillTime: 2.4,
  fillTo: 0.78,
  // The cleared screen's panel slides up this far as it comes in, over this long, and its
  // clock counts up to the run's over this long.
  slide: 18,
  slideTime: 0.45,
  countTime: 0.9,
  // How far a button's target reaches beyond what is drawn of it, each way. Every button on the
  // screens is 38 of these pixels tall in its target or more: 48 CSS pixels at 667 by 375 is 35 of
  // them, and 37 with a notch at the side.
  reach: 2,
  // The title's grid of levels (`SHELL.columns` across, `SHELL.rows` down at most): the top of the
  // band a full page fills, each button's size and the room between two; the arrows that turn the
  // page; and the line at the foot.
  levelsY: 106,
  levelW: 176,
  levelH: 40,
  levelGap: 8,
  arrowW: 36,
  arrowH: 40,
  footY: 250,
  // How long the title says what opens a shut level after a start was asked of it, in seconds.
  shutShown: 1.6,
  // The pause: where its word sits, and its column of buttons.
  pausedY: 24,
  // The way into the help on the title, this far from the settings' entry beside it (twice the reach of a target, so that the two targets meet and
  // neither lies over the other: at four they overlapped by four pixels, on a desk and for a thumb); and on the pause, where its column is full and the readouts hold
  // the top left, at this place under them (the phone's band for the readouts ends at 36).
  helpGap: 8,
  pauseHelpX: 6,
  pauseHelpY: 50,
  pauseY: 58,
  pauseW: 150,
  pauseH: 34,
  pauseGap: 4,
  // The cleared screen's panel, and its row of buttons along its foot.
  panelW: 320,
  panelY: 58,
  panelH: 152,
  clearH: 36,
  clearGap: 8,
  nextW: 150,
  againW: 72,
  // The curtain, the ending's climb: the dimmed column the list goes up, on the right, and where its lines
  // sit in it; the bands that close over the top and the foot of the screen, how tall each is and how long they
  // take to slide in; the height of a line of the list; and the SKIP button in the lower band.
  curtainX: 296,
  bandTop: 24,
  bandFoot: 60,
  bandTime: 0.8,
  lineH: 19,
  skipW: 110,
  skipH: 34,
  // The last screen, the whole game's: its panel, and how long its figures take to count up to their values.
  lastW: 432,
  lastY: 30,
  lastH: 204,
  lastCount: 1.6,
  // The readouts that parts give run along the top after the gems and the blooms, and onto a
  // second row under them when the first is full: on a phone they keep left of this, clear of
  // the buttons along the top right, and on a desk left of this.
  rowTouch: 320,
  rowDesk: 470,
  rowTwoX: 73,
  // NOTED and its number, under the splits' row (the phone's band for the readouts ends at 36), for this many seconds of the shell's clock
  // from the moment the server kept the newest note.
  notedFor: 1.5,
  notedY: 38,
  // The hint (plans/hints.md, part 2b; src/hint-screen.js). Its plate stands under NOTED, at the left: a desk's is as wide as its words and
  // `hintH` tall; a thumb's is `hintTouchW` by `hintTouchH` with a target `hintTargetH` tall (38, the least a thumb is given), which starts
  // `hintTargetUp` over the plate. The card hangs `cardY` from the top, centred, with `cardPad` round its contents, its lesson (48 wide at the
  // most) `cardGap` from its words. A place is marked from over it, a chevron `hintGap` over it, when it is `hintOverX` in from either side,
  // `hintOverTop` down and `hintOverFoot` up; else an arrow at the edge of the box from (`hintEdgeX0`, `hintEdgeY0`) to (`hintEdgeX1`, `hintEdgeY1`),
  // which is 56 down so as to be under the readouts' band, `hintArrow` the most it reaches from its place: a triangle `hintArrowLen` long and `hintArrowHalf` wide each side, a good deal longer than it is wide so that it reads as the way it points. On a phone it is kept out of
  // `hintKeepOut`: the thumbs' buttons at their largest (667 by 375, the smallest a phone is), the pause button, and the walk, jet, down and place.
  hintX: 5,
  hintY: 50,
  hintH: 13,
  hintTouchW: 36,
  hintTouchH: 22,
  hintTargetH: 38,
  hintTargetUp: 2,
  cardY: 50,
  cardPad: 6,
  cardGap: 8,
  cardLesson: 48,
  hintGap: 3,
  hintOverX: 8,
  hintOverTop: 50,
  hintOverFoot: 8,
  hintEdgeX0: 12,
  hintEdgeY0: 56,
  hintEdgeX1: 468,
  hintEdgeY1: 258,
  hintArrow: 10,
  hintArrowLen: 12,
  hintArrowHalf: 4,
  hintKeepOut: [
    { x: 0, y: 184, w: 166, h: 86 },
    { x: 334, y: 128, w: 146, h: 142 },
    { x: 422, y: 0, w: 58, h: 58 },
  ],
  // NOT SAVED, said when the run could not be written to the browser's storage (`ui.run.unkept`): on the cleared panel, centred, this far
  // under the panel's top (between the gems and the buttons); and on the last screen, at this place from the panel's top left (under the figures' column).
  unkeptY: 96,
  unkeptLast: { x: 250, y: 152 },
};

const MEDAL = {
  gold: { face: C.yellow, rim: C.orange, ribbon: C.red },
  silver: { face: C.white, rim: C.silver, ribbon: C.blue, straps: 1 },
  bronze: { face: C.orange, rim: C.plum, ribbon: C.teal },
};

export const clock = (t, tenths) => {
  const s = Math.floor(t);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}${tenths ? '.' + Math.floor((t % 1) * 10) : ''}`;
};
const delta = (d) => `${d < 0 ? '-' : '+'}${Math.abs(d).toFixed(1)}`;
const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - (1 - k) ** 3);

// Text with a dark copy a pixel down and right, so it reads on anything.
function say(ctx, s, x, y, color, scale = 1) {
  drawText(ctx, s, x + scale, y + scale, C.pitch, scale);
  drawText(ctx, s, x, y, color, scale);
}

// A plate behind a line of text, as wide as the text and a pixel or two over.
function plate(ctx, x, y, w, h, alpha = 0.86) {
  ctx.fillStyle = see(C.night, alpha);
  ctx.fillRect(x, y, w, h);
}

// A band that darkens towards one edge of the screen, so lettering reads over the live level.
function shade(ctx, y0, y1, dark, light) {
  const step = 2;
  for (let y = y0; y < y1; y += step) {
    const k = (y - y0) / (y1 - y0);
    const a = dark + (light - dark) * k;
    ctx.fillStyle = see(C.pitch, a.toFixed(3));
    ctx.fillRect(0, y, ctx.canvas.width, step);
  }
}

// A medal on a ribbon, `s` pixels a cell, its top-left corner at x, y: 7 cells wide and 10
// tall. An empty one is an outline, for a medal not yet won.
export function drawMedal(ctx, name, x, y, s = 1, rim = C.slate) {
  const m = MEDAL[name];
  const r = (cx, cy, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + cx * s, y + cy * s, w * s, h * s);
  };
  if (!m) {
    r(2, 0, 1, 3, rim);
    r(4, 0, 1, 3, rim);
    r(1, 3, 5, 1, rim);
    r(0, 4, 1, 5, rim);
    r(6, 4, 1, 5, rim);
    r(1, 9, 5, 1, rim);
    return;
  }
  // A gold and a bronze hang from two ribbons, a silver from one broad one down its middle, so the
  // two brightest are told apart by more than their colour.
  if (m.straps === 1) {
    r(2, 0, 3, 3, m.ribbon);
    r(3, 0, 1, 3, C.white);
  } else {
    r(1, 0, 2, 3, m.ribbon);
    r(4, 0, 2, 3, m.ribbon);
    r(2, 0, 1, 3, C.white);
  }
  r(1, 3, 5, 1, m.rim);
  r(0, 4, 7, 5, m.rim);
  r(1, 9, 5, 1, m.rim);
  r(1, 4, 5, 5, m.face);
  r(2, 3, 3, 1, m.face);
  r(2, 5, 1, 2, C.white);
  r(3, 5, 1, 1, C.white);
  r(4, 7, 1, 1, m.rim);
}

// One readout: a dark plate, a small picture and a count. The count is lit for a moment after it
// changes. A badge, if there is one, is a smaller picture after the count, on the same plate.
// `y` is the top of its plate.
const readoutWidth = (rows, text, badge = null) => rows[0].length + 6 + textWidth(text) + (badge ? badge[0].length + 3 : 0);
function readout(ctx, x, rows, key, text, lit, badge = null, y = 5) {
  const icon = rows[0].length;
  const w = readoutWidth(rows, text, badge);
  ctx.fillStyle = C.night;
  ctx.fillRect(x, y, w, 9);
  sprite(ctx, rows, x + 2, y + 1, false, key);
  drawText(ctx, text, x + icon + 4, y + 2, lit ? C.yellow : C.silver);
  if (badge) sprite(ctx, badge, x + icon + 6 + textWidth(text), y + 2, false, GOLD_KEY);
  return x + w + 4;
}

// What the pictures give for the readouts this frame: first what each kind's picture gives for
// its kind as a whole (`kindReadout`), in the order of the pictures, whether the level has a part
// of it or not; then what every part's picture gives (`readout`), in the level's order. Each is
// { icon, key, text, lit }, `icon` rows of letters and `key` their colours as `sprite` takes
// them, `text` a few characters, and `lit` whether to light it as a count is lit when it rises.
// Which pictures and parts give one is found once for each game.
const READS = new WeakMap();
function partReadouts(g, pictures) {
  let list = READS.get(g);
  if (!list || list.pictures !== pictures) {
    list = (g.parts ?? []).filter((p) => Object.hasOwn(pictures, p.kind) && pictures[p.kind].readout);
    list.pictures = pictures;
    list.kinds = Object.values(pictures).filter((pic) => pic.kindReadout);
    READS.set(g, list);
  }
  const out = [];
  for (const pic of list.kinds) {
    const said = pic.kindReadout(g);
    if (said && said.icon?.length && typeof said.text === 'string') out.push(said);
  }
  for (const part of list) {
    const said = pictures[part.kind].readout(part, g);
    if (said && said.icon?.length && typeof said.text === 'string') out.push(said);
  }
  return out;
}

// A share from 0 to 1 as the whole percent it is said as: 100 only for all of it, and never 0 for a share that is not none.
export const percent = (v) => (!(v > 0) ? 0 : v >= 1 ? 100 : Math.max(1, Math.min(99, Math.round(v * 100))));

function readouts(ctx, g, ui, pictures) {
  const p = g.player;
  ctx.fillStyle = C.night;
  ctx.fillRect(5, 5, 64, 9);
  drawText(ctx, 'FUEL', 7, 7, C.silver);
  ctx.fillStyle = C.slate;
  ctx.fillRect(25, 7, 42, 5);
  ctx.fillStyle = p.fuel < 0.25 ? C.red : C.yellow;
  ctx.fillRect(26, 8, Math.round(40 * p.fuel), 3);

  // Gems, blooms and the clock sit beside the fuel, clear of the corner a phone's buttons take.
  const lit = (at) => at !== null && g.time - at < 0.7;
  // The golden gem, once held, rides on the gems' plate for the rest of the run.
  const gold = g.parts.some((m) => m.gold && m.taken);
  const { gems, blooms } = tallies(g);
  let x = readout(ctx, 73, GEM, GEM_KEY, `${gems.got}/${gems.total}`, lit(gems.at), gold ? GOLD_SMALL : null);
  x = readout(ctx, x, FLOWER, PLANT_KEY, `${blooms.got}/${blooms.total}`, lit(blooms.at));
  // A level that is scored says the score now, in words, since it is what the run is for: none for a level that is not.
  if (typeof ui.score === 'number') {
    const water = `WATER ${percent(ui.score)}%`;
    ctx.fillStyle = C.night;
    ctx.fillRect(x, 5, textWidth(water) + 4, 9);
    drawText(ctx, water, x + 2, 7, C.sky);
    x += textWidth(water) + 8;
  }
  const time = clock(g.won ? g.wonAt : g.time, false);
  // Then what the parts give, as many on the first row as leave room for the clock and its
  // medal, and the rest on a second row under the gems.
  const tail = textWidth(time) + 8 + (ui.reach ? 15 : 0);
  const edge = ui.touch ? HUD.rowTouch : HUD.rowDesk;
  let x2 = HUD.rowTwoX;
  for (const r of partReadouts(g, pictures)) {
    const w = readoutWidth(r.icon, r.text) + 4;
    if (x2 === HUD.rowTwoX && x + w + tail <= edge) x = readout(ctx, x, r.icon, r.key, r.text, !!r.lit);
    else if (x2 + w <= edge) x2 = readout(ctx, x2, r.icon, r.key, r.text, !!r.lit, null, 16);
  }
  ctx.fillStyle = C.night;
  ctx.fillRect(x, 5, textWidth(time) + 4, 9);
  drawText(ctx, time, x + 2, 7, g.won ? C.lime : C.silver);
  x += textWidth(time) + 8;
  // The medal still in reach, a small outline beside the clock, so the race is always in view.
  if (ui.reach) {
    ctx.fillStyle = C.night;
    ctx.fillRect(x, 5, 11, 9);
    drawMedal(ctx, ui.reach, x + 2, 4, 1);
  }

  // A split, just made: where, when, and how far ahead of the best run's (green) or behind.
  const sp = ui.split;
  // It goes under the second row of readouts, if there is one.
  const sy = x2 === HUD.rowTwoX ? 16 : 27;
  if (sp && g.time - sp.at < SHELL.splitShown) {
    const name = splitName(g, sp.i);
    const when = clock(sp.time, true);
    const d = sp.delta === null ? '' : delta(sp.delta);
    const w = textWidth(name) + textWidth(when) + (d ? textWidth(d) + 6 : 0) + 10;
    plate(ctx, 5, sy, w, 9, 0.9);
    drawText(ctx, name, 7, sy + 2, C.steel);
    drawText(ctx, when, 11 + textWidth(name), sy + 2, C.white);
    if (d) drawText(ctx, d, 17 + textWidth(name) + textWidth(when), sy + 2, sp.delta <= 0 ? C.lime : C.orange);
  }

  // A note the server has kept, said for a moment, and not blinking.
  if (ui.noted && ui.state !== 'cleared' && ui.clock - ui.noted.since < HUD.notedFor) {
    const words = `NOTED ${ui.noted.n}`;
    plate(ctx, 5, HUD.notedY, textWidth(words) + 4, 9, 0.9);
    drawText(ctx, words, 7, HUD.notedY + 2, C.lime);
  }
}

// The two counts the readouts show, as so many of so many: none of none for a level without them.
const NONE = { got: 0, total: 0, at: null };
const tallies = (g) => ({ gems: g.tally?.gems ?? NONE, blooms: g.tally?.blooms ?? NONE });

// The name, in the font's cells drawn as riveted metal, with water rising inside the letters
// and settling to a slow swell, read from the shell's clock.
function drawName(ctx, ui) {
  const s = HUD.nameCell;
  const word = 'AQUACLYSM';
  const w = textWidth(word) * s;
  const x0 = Math.round((ctx.canvas.width - w) / 2);
  const y0 = HUD.nameY;
  const h = 5 * s;
  // With motion still (`ui.motion` 0) the water stands full in the letters and nothing drips.
  const t = ui.motion === 0 ? HUD.fillTime : ui.clock;
  const fill = HUD.fillTo * ease(t / HUD.fillTime) + 0.03 * Math.sin(t * 1.7) * ease(t / HUD.fillTime);
  const cells = [];
  // The name is two words run together, as on the title picture: AQUA holds water, and CLYSM,
  // from its fifth letter (a letter is four cells across), holds it lit orange.
  eachCell(word, (c, r) => cells.push([x0 + c * s, y0 + r * s, c >= 16]));

  // The name hangs on a sign: a dark riveted plate over a pipe that runs off both sides, with
  // a drip falling from the pipe's seam now and then, so the name belongs to the place.
  const sx = x0 - 14;
  const sw = w + 28;
  const sy = y0 - 10;
  const sh = h + 20;
  ctx.fillStyle = see(C.pitch, 0.78);
  ctx.fillRect(sx, sy, sw, sh);
  ctx.fillStyle = C.slate;
  ctx.fillRect(sx, sy, sw, 1);
  ctx.fillRect(sx, sy + sh - 1, sw, 1);
  ctx.fillRect(sx, sy, 1, sh);
  ctx.fillRect(sx + sw - 1, sy, 1, sh);
  ctx.fillStyle = C.steel;
  for (const [rx, ry] of [[sx + 3, sy + 3], [sx + sw - 5, sy + 3], [sx + 3, sy + sh - 5], [sx + sw - 5, sy + sh - 5]]) ctx.fillRect(rx, ry, 2, 2);
  const py = sy + sh + 2;
  ctx.fillStyle = C.pitch;
  ctx.fillRect(0, py - 1, ctx.canvas.width, 6);
  ctx.fillStyle = C.slate;
  ctx.fillRect(0, py, ctx.canvas.width, 4);
  ctx.fillStyle = C.steel;
  ctx.fillRect(0, py, ctx.canvas.width, 1);
  for (let jx = 18; jx < ctx.canvas.width; jx += 96) {
    ctx.fillStyle = C.steel;
    ctx.fillRect(jx, py - 1, 4, 6);
    ctx.fillStyle = C.silver;
    ctx.fillRect(jx, py - 1, 4, 1);
  }
  const drip = (t * 0.7) % 1;
  const dx = sx + sw - 30;
  ctx.fillStyle = C.sky;
  if (drip < 0.35) ctx.fillRect(dx, py + 4, 1, 1 + Math.floor(drip * 6));
  else ctx.fillRect(dx, Math.round(py + 6 + (drip - 0.35) ** 2 * 220), 1, 2);

  // A long soft shadow, then a hard outline a pixel round, so the name sits off the level.
  ctx.fillStyle = see(C.pitch, 0.55);
  for (const [x, y] of cells) ctx.fillRect(x + 3, y + 5, s, s);
  ctx.fillStyle = C.pitch;
  for (const [x, y] of cells) ctx.fillRect(x - 1, y - 1, s + 2, s + 2);

  for (const [x, y, warm] of cells) {
    for (let px = 0; px < s; px++) {
      const gx = x + px;
      // The surface, as a line across the whole name, swelling by the clock.
      const surface = Math.round(y0 + h * (1 - fill) + 1.6 * Math.sin(gx * 0.09 + t * 2.2) + 0.8 * Math.sin(gx * 0.23 - t * 3.1));
      const top = y;
      const bottom = y + s;
      const dry = Math.min(bottom, Math.max(top, surface));
      if (dry > top) {
        // Metal, lit from above: the top of the name is brighter than its foot.
        const k = (top - y0) / h;
        ctx.fillStyle = k < 0.2 ? C.silver : k < 0.5 ? C.steel : C.slate;
        ctx.fillRect(gx, top, 1, dry - top);
      }
      if (bottom > dry) {
        ctx.fillStyle = warm ? C.orange : C.sky;
        ctx.fillRect(gx, dry, 1, bottom - dry);
        if (surface >= top && surface < bottom) {
          ctx.fillStyle = C.white;
          ctx.fillRect(gx, surface, 1, 1);
          if (surface + 1 < bottom) {
            ctx.fillStyle = warm ? C.yellow : C.cyan;
            ctx.fillRect(gx, surface + 1, 1, 1);
          }
        }
      }
    }
    // A bevel: a lit edge on top and a dark one at the foot of every cell that ends there.
    ctx.fillStyle = see(C.white, 0.35);
    ctx.fillRect(x, y, s, 1);
    ctx.fillStyle = see(C.pitch, 0.35);
    ctx.fillRect(x, y + s - 1, s, 1);
  }
  // A rivet on every other cell, in a fixed pattern so it does not crawl.
  ctx.fillStyle = C.white;
  cells.forEach(([x, y], i) => {
    if (i % 3 === 0) ctx.fillRect(x + 2, y + 2, 1, 1);
  });
  // Bubbles rising through the water, each on its own slow loop.
  ctx.fillStyle = C.cyan;
  for (let i = 0; i < 9; i++) {
    const [x, y] = cells[(i * 7) % cells.length];
    const k = (t * 0.6 + i * 0.37) % 1;
    const by = Math.round(y + s - 1 - k * s);
    const surface = y0 + h * (1 - fill);
    if (by > surface + 2) ctx.fillRect(x + 1 + ((i * 3) % (s - 2)), by, 1, 1);
  }
}

// A padlock, for a level that is shut, and the arrows that turn the title's grid. K is the
// shackle, B the body and H the keyhole.
const LOCK = ['..KKK..', '.K...K.', '.K...K.', 'BBBBBBB', 'BBBHBBB', 'BBBHBBB', 'BBBBBBB'];
const ARROW_BACK = ['...X', '..XX', '.XXX', 'XXXX', '.XXX', '..XX', '...X'];
const ARROW_ON = ARROW_BACK.map((r) => [...r].reverse().join(''));
// The four marks a level is played for, by name, as src/shell.js's `marksOf` gives them.
export const MARKS = ['gems', 'blooms', 'gold', 'medal'];

// The states on the readouts and the screens that a player must tell apart, for tools/shapes.mjs,
// as a picture's `pairs` are (src/pictures/index.js): each { name, a(game), b(game) }, `a` and `b`
// each putting a fresh game in one state if it needs to and giving back the `ui` to draw it with.
// The medals are drawn where they are smallest, on a level's button on the title.
const titled = (line, ui = {}) => ({ state: 'title', clock: 0, since: 0, touch: false, best: { time: null }, totals: { gems: 0, blooms: 0 }, medals: [], chosen: -1, list: [{ name: 'one', time: 61.2, medal: null, open: true, ...line }], ...ui });
const playing = (g, fuel) => ((g.player.fuel = fuel), { state: 'playing' });
const MEDALS = ['gold', 'silver', 'bronze'];
export const PAIRS = [
  { name: 'fuel empty and full', a: (g) => playing(g, 0), b: (g) => playing(g, 1) },
  ...MEDALS.flatMap((m, i) => MEDALS.slice(i + 1).map((n) => ({ name: `a ${m} medal and a ${n}`, a: () => titled({ medal: m }), b: () => titled({ medal: n }) }))),
  { name: 'no medal and a bronze', a: () => titled({ medal: null }), b: () => titled({ medal: 'bronze' }) },
  { name: 'a level shut and open', a: () => titled({ open: false }), b: () => titled({ open: true }) },
  { name: 'the section button with the key highlight on it and not', a: () => titled({}, { hasBonus: true, sectionFocus: false }), b: () => titled({}, { hasBonus: true, sectionFocus: true }) },
];

// A button the screens draw: a dark plate with a rim, lit (a yellow rim on the deep blue) when it
// is the one chosen or the one to press first, and dim (steel) when it cannot be pressed yet.
function button(ctx, x, y, w, h, { lit = false, dim = false, rim = null } = {}) {
  ctx.fillStyle = lit ? C.deep : see(C.pitch, 0.9);
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = rim ?? (dim ? C.slate : lit ? C.yellow : C.steel);
  ctx.fillRect(x, y, w, 1);
  ctx.fillRect(x, y + h - 1, w, 1);
  ctx.fillRect(x, y, 1, h);
  ctx.fillRect(x + w - 1, y, 1, h);
  // A lit edge along the top, so it reads as a thing to press.
  if (!dim) {
    ctx.fillStyle = lit ? C.orange : C.slate;
    ctx.fillRect(x + 1, y + 1, w - 2, 1);
  }
}
// A button's target, reaching `HUD.reach` beyond what is drawn each way.
const reach = (on, x, y, w, h) => ({ on, x: x - HUD.reach, y: y - HUD.reach, w: w + 2 * HUD.reach, h: h + 2 * HUD.reach });
// A key's name, small, at the top right of a button, on a desk.
function keyTag(ctx, key, x, y, w, color = C.silver) {
  drawText(ctx, key, x + w - 5 - textWidth(key), y + 4, color);
}
// A word on a button, twice the size of the font, across its middle.
function word(ctx, s, x, y, w, h, color) {
  say(ctx, s, x + Math.round((w - textWidth(s, 2)) / 2), y + Math.floor((h - 10) / 2), color, 2);
}

// The levels, as big buttons in a grid under the name, two across: each with its number and name, a
// padlock if it is shut, and its medal and best clock once it has been cleared; the chosen one lit.
// With more levels than a page holds, arrows at the sides turn the page. Records each button, and
// each arrow, to be touched.
function drawLevels(ctx, ui, targets) {
  const list = ui.list ?? (ui.levels ?? []).map((name) => ({ name, time: null, medal: null, open: true }));
  if (!list.length) return;
  const W = ctx.canvas.width;
  const first = Math.max(0, Math.min(Math.floor((list.length - 1) / PER_PAGE) * PER_PAGE, ui.top ?? 0));
  const shown = list.slice(first, first + PER_PAGE);
  const rows = Math.ceil(shown.length / SHELL.columns);
  const { levelW: w, levelH: h, levelGap: gap } = HUD;
  const x0 = Math.round((W - (SHELL.columns * w + (SHELL.columns - 1) * gap)) / 2);
  // The rows there are, in the middle of the band a full page fills.
  const band = SHELL.rows * (h + gap) - gap;
  const y0 = HUD.levelsY + Math.round((band - (rows * (h + gap) - gap)) / 2);
  shown.forEach((l, k) => {
    const i = first + k;
    const x = x0 + (k % SHELL.columns) * (w + gap);
    const y = y0 + Math.floor(k / SHELL.columns) * (h + gap);
    // With the key highlight on the section's button, no level of the grid is lit: there is one highlight at a time.
    const chosen = i === ui.chosen && !ui.sectionFocus;
    button(ctx, x, y, w, h, { lit: chosen && l.open, rim: chosen && !l.open ? C.silver : null });
    // The bonus levels are numbered B1, B2 and so on, and the main run as it always was.
    const number = ui.section === 'bonus' ? `B${i + 1}` : String(i + 1);
    const label = l.name.toUpperCase();
    const cleared = l.open && l.time !== null && l.time !== undefined;
    say(ctx, number, x + 9, y + Math.floor((h - 10) / 2), l.open ? (chosen ? C.yellow : C.white) : C.steel, 2);
    const tx = Math.max(x + 28, x + 9 + textWidth(number, 2) + 6);
    if (!l.open) {
      drawText(ctx, label, tx, y + Math.floor((h - 5) / 2), chosen ? C.silver : C.steel);
      sprite(ctx, LOCK, x + w - 17, y + Math.floor((h - 7) / 2), false, { K: C.steel, B: chosen ? C.silver : C.steel, H: C.night });
    } else if (cleared) {
      drawText(ctx, label, tx, y + 10, chosen ? C.yellow : C.white);
      if (l.medal) drawMedal(ctx, l.medal, tx, y + h - 15, 1);
      // A level ranked by a score shows its best score where the others show their best clock.
      const best = typeof l.score === 'number' ? `${percent(l.score)}%` : clock(l.time, true);
      drawText(ctx, best, tx + (l.medal ? 11 : 0), y + h - 12, C.silver);
    } else {
      drawText(ctx, label, tx, y + Math.floor((h - 5) / 2), chosen ? C.yellow : C.white);
    }
    targets.push(reach({ level: i }, x, y, w, h));
  });
  // The arrows that turn the page, where there is another page that way.
  const ay = y0 + Math.round((rows * (h + gap) - gap - HUD.arrowH) / 2);
  const arrow = (shape, x, on) => {
    button(ctx, x, ay, HUD.arrowW, HUD.arrowH);
    sprite(ctx, shape, x + Math.floor((HUD.arrowW - 4) / 2), ay + Math.floor((HUD.arrowH - 7) / 2), false, C.yellow);
    targets.push(reach({ page: on }, x, ay, HUD.arrowW, HUD.arrowH));
  };
  if (first > 0) arrow(ARROW_BACK, x0 - gap - HUD.arrowW - HUD.reach, -1);
  if (first + PER_PAGE < list.length) arrow(ARROW_ON, x0 + SHELL.columns * (w + gap) - gap + gap + HUD.reach, 1);
}

// What has ever been found, in the bottom left corner of the title: whatever each kind's picture
// makes of the names the record keeps (`found(names)`, giving { icon, key, text } or null), on a
// plate of its own. Nothing is drawn when nothing has been found.
function drawFound(ctx, ui, pictures) {
  if (!ui.found?.length) return;
  const shown = Object.values(pictures)
    .map((p) => p.found?.(ui.found))
    .filter((f) => f && f.icon?.length && typeof f.text === 'string');
  if (!shown.length) return;
  const y = ctx.canvas.height - 14;
  let x = 6;
  const label = 'FOUND';
  const w = textWidth(label) + 6 + shown.reduce((n, f) => n + f.icon[0].length + 6 + textWidth(f.text) + 4, 0);
  plate(ctx, x - 2, y - 2, w, 12, 0.7);
  drawText(ctx, label, x, y + 1, C.steel);
  x += textWidth(label) + 6;
  for (const f of shown) {
    sprite(ctx, f.icon, x, y - 1, false, f.key);
    x += f.icon[0].length + 3;
    drawText(ctx, f.text, x, y + 1, C.silver);
    x += textWidth(f.text) + 7;
  }
}

// The title: the name on its sign, the levels as buttons, the way into the settings in a corner,
// and one line at the foot: on a desk, which keys choose and play; for a shut level chosen, what
// opens it, shaken for a moment when a start was asked of it.
function drawTitle(ctx, ui, targets, pictures) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  shade(ctx, 0, 118, 0.7, 0);
  shade(ctx, 150, 180, 0, 0.55);
  shade(ctx, 180, H, 0.55, 0.92);
  drawName(ctx, ui);
  // The words under the name sit on a plate of their own: the first room's wall picture is behind
  // them as the title opens, and without it neither reads.
  const words = ui.section === 'bonus' ? 'BONUS LEVELS - OFF THE MAIN RUN' : 'OPEN THE VALVES - LET THE WATER WORK';
  const ww = textWidth(words) + 12;
  const wx = Math.round((W - ww) / 2);
  plate(ctx, wx, 89, ww, 12, 0.94);
  ctx.fillStyle = C.slate;
  ctx.fillRect(wx, 89, ww, 1);
  ctx.fillRect(wx, 100, ww, 1);
  centred(ctx, words, 93, C.sky);
  drawLevels(ctx, ui, targets);

  const y = HUD.footY;
  const chosen = ui.list?.[ui.chosen];
  if (chosen && !chosen.open) {
    const before = ui.list[ui.chosen - 1]?.name.toUpperCase() ?? '';
    const asked = ui.shutAt !== null && ui.shutAt !== undefined && ui.clock - ui.shutAt < HUD.shutShown;
    const shake = asked && ui.motion !== 0 && ui.clock - ui.shutAt < 0.3 ? (Math.floor((ui.clock - ui.shutAt) * 30) % 2 ? 2 : -2) : 0;
    const line = `CLEAR ${before} TO OPEN IT`;
    const lw = 12 + textWidth(line);
    const lx = Math.round((W - lw) / 2) + shake;
    plate(ctx, lx - 4, y - 3, lw + 8, 11, 0.8);
    sprite(ctx, LOCK, lx, y - 1, false, { K: C.steel, B: asked ? C.yellow : C.silver, H: C.night });
    say(ctx, line, lx + 12, y, asked ? C.yellow : C.white);
  } else if (!ui.touch) {
    centred(ctx, ui.sectionFocus ? (ui.section === 'bonus' ? 'ENTER FOR THE LEVELS - DOWN GOES BACK' : 'ENTER FOR THE BONUS LEVELS - DOWN GOES BACK') : 'ARROWS CHOOSE - ENTER PLAYS', y, C.silver);
  }
  drawFound(ctx, ui, pictures);
  drawEntry(ctx, 6, 6, ui.touch, targets);
  // The way into the help, beside it.
  const helpX = 6 + entryWidth(ui.touch) + HUD.helpGap;
  const helpW = drawHelpEntry(ctx, helpX, 6, ui.touch, targets);
  // The way into the gallery of the pages seen, beside that, once there is one.
  if (ui.story) drawStoryEntry(ctx, helpX + helpW + HUD.helpGap, 6, ui.touch, targets);
  // The way to the other section, at the top right, where there is one.
  if (ui.hasBonus) drawSectionEntry(ctx, ui.touch, targets, ui.section === 'bonus' ? 'LEVELS' : 'BONUS', !!ui.sectionFocus);
}

// What the readouts call a split: the level's name for it, as its `splits` give it.
const splitName = (g, i) => g.level?.splits?.[i]?.say ?? '';

// The pause: the word, and a column of buttons, RESUME first and lit; FULLSCREEN only where the
// browser can do it. On a desk each says its key. Records each, to be touched.
function drawPause(ctx, g, ui, targets) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = see(C.pitch, 0.72);
  ctx.fillRect(0, 0, W, H);
  centred(ctx, 'PAUSED', HUD.pausedY, C.white, 4);
  const items = [
    { on: 'resume', say: 'RESUME', key: 'ESC', lit: true },
    { on: 'restart', say: 'RESTART', key: 'R' },
    { on: { settings: 'open' }, say: 'SETTINGS', key: 'O' },
    { on: 'menu', say: 'MENU', key: 'Q' },
    ...(ui.full ? [{ on: 'full', say: 'FULLSCREEN', key: 'F' }] : []),
  ];
  const { pauseW: w, pauseH: h, pauseGap: gap } = HUD;
  const x = Math.round((W - w) / 2);
  items.forEach((it, i) => {
    const y = HUD.pauseY + i * (h + gap);
    button(ctx, x, y, w, h, { lit: it.lit });
    word(ctx, it.say, x, y, w, h, it.lit ? C.yellow : C.white);
    if (!ui.touch) keyTag(ctx, it.key, x, y + Math.floor((h - 13) / 2), w, C.steel);
    targets.push(reach(it.on, x, y, w, h));
  });
  drawHelpEntry(ctx, HUD.pauseHelpX, HUD.pauseHelpY, ui.touch, targets);
}

// The cleared screen: the clock, the medal earned, whether it is a new best, the gems and the blooms
// taken of how many, and under them a row of buttons: NEXT with the next level's name (none on the
// last level, and shut with its padlock if it is not open), AGAIN and MENU. It comes in over the
// live level; its buttons are dim, and do nothing, until it has stood a moment (`ui.ready`). On a
// desk each says its key. Records each, to be touched.
function drawCleared(ctx, g, ui, targets) {
  const run = ui.run;
  if (!run) return;
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const k = ease(ui.since / HUD.slideTime);
  ctx.fillStyle = see(C.pitch, (0.55 * k).toFixed(3));
  ctx.fillRect(0, 0, W, H);
  const { panelW: pw, panelH: ph } = HUD;
  const px = Math.round((W - pw) / 2);
  const py = Math.round(HUD.panelY + (1 - k) * HUD.slide);
  ctx.fillStyle = see(C.night, 0.94);
  ctx.fillRect(px, py, pw, ph);
  ctx.fillStyle = C.slate;
  ctx.fillRect(px, py, pw, 1);
  ctx.fillRect(px, py + ph - 1, pw, 1);
  ctx.fillRect(px, py, 1, ph);
  ctx.fillRect(px + pw - 1, py, 1, ph);
  ctx.fillStyle = C.deep;
  ctx.fillRect(px + 1, py + 1, pw - 2, 22);
  say(ctx, 'LEVEL CLEAR', Math.round((W - textWidth('LEVEL CLEAR', 3)) / 2), py + 5, C.lime, 3);

  // The medal, large, with its name under it; the clock counting up to the run's; and the best.
  const my = py + 32;
  const mx = px + 24;
  drawMedal(ctx, run.medal, mx, my, 4);
  const medalName = run.medal ? run.medal.toUpperCase() : 'NO MEDAL';
  drawText(ctx, medalName, mx + 14 - Math.round(textWidth(medalName) / 2), my + 44, run.medal ? C.white : C.steel);
  const tx = px + 76;
  // A level ranked by a score shows the score counting up where the others show the clock, which stands small at the panel's right; its
  // best is the best score, and a new best is a better score (or, on a tie, a quicker clock).
  const scored = typeof run.score === 'number';
  if (scored) {
    say(ctx, `${percent(run.score * ease(ui.since / HUD.countTime))}%`, tx, my + 2, C.white, 4);
    const total = clock(run.time, true);
    drawText(ctx, total, px + pw - 10 - textWidth(total), my + 4, C.silver);
  } else say(ctx, clock(run.time * ease(ui.since / HUD.countTime), true), tx, my + 2, C.white, 4);
  const fresh = scored ? run.best === true : run.quicker;
  const prev = scored ? (typeof run.prev.score === 'number' ? `${percent(run.prev.score)}%` : '-') : clock(run.prev.time, true);
  const best = fresh ? 'NEW BEST!' : `BEST ${prev}`;
  const flash = fresh && ui.motion !== 0 && ui.since % 0.5 < 0.25 && ui.since < 3;
  say(ctx, best, tx, my + 28, fresh ? (flash ? C.white : C.yellow) : C.sky, fresh ? 2 : 1);

  // What was taken, of how many.
  const fy = my + 46;
  sprite(ctx, GEM, tx, fy + 1, false, GEM_KEY);
  const gems = `${run.gems}/${run.totals.gems}`;
  say(ctx, gems, tx + 13, fy, run.gems >= run.totals.gems ? C.yellow : C.white, 2);
  let x = tx + 13 + textWidth(gems, 2) + 6;
  if (run.gold) {
    sprite(ctx, GOLD, x, fy, false, GOLD_KEY);
    x += GOLD[0].length + 4;
  }
  x += 8;
  sprite(ctx, FLOWER, x, fy + 1, false, PLANT_KEY);
  say(ctx, `${run.blooms}/${run.totals.blooms}`, x + 13, fy, run.blooms >= run.totals.blooms ? C.yellow : C.white, 2);

  if (run.unkept) say(ctx, 'NOT SAVED', Math.round((W - textWidth('NOT SAVED')) / 2), py + HUD.unkeptY, C.orange);
  clearedButtons(ctx, ui, run, py + ph - HUD.clearH - 8, targets);
}

// The cleared screen's row of buttons, its top at `by`: NEXT with the next level's name (none on the last level, and
// shut with its padlock if it is not open), AGAIN and MENU, dim and doing nothing until `ui.ready`, each saying its key
// on a desk. Shared by the panel and the last screen, so that the buttons are the shell's answers on either. Records
// each, to be touched.
function clearedButtons(ctx, ui, run, by, targets) {
  const W = ctx.canvas.width;
  const ready = !!ui.ready;
  const last = !ui.onward;
  const shut = !last && ui.nextOpen === false;
  const { clearH: h, clearGap: gap } = HUD;
  const items = [
    ...(last ? [] : [{ on: 'next', w: HUD.nextW, key: 'ENTER' }]),
    { on: 'again', w: HUD.againW, key: last ? 'ENTER' : 'R', say: 'AGAIN' },
    { on: 'menu', w: HUD.againW, key: 'ESC', say: 'MENU' },
  ];
  const total = items.reduce((n, it) => n + it.w, 0) + gap * (items.length - 1);
  let bx = Math.round((W - total) / 2);
  for (const it of items) {
    const first = it === items[0];
    const can = ready && !(it.on === 'next' && shut);
    button(ctx, bx, by, it.w, h, { lit: can && first, dim: !can });
    if (it.on === 'next') {
      // NEXT, and the next level's name under it; newly open if this run opened it.
      const color = !can ? C.steel : C.yellow;
      say(ctx, 'NEXT', bx + 8, by + 6, color, 2);
      const name = `${ui.onward.toUpperCase()}${run.opened && !shut ? ' - NOW OPEN' : ''}`;
      drawText(ctx, name, bx + 8, by + h - 11, !can ? C.steel : run.opened ? C.lime : C.white);
      if (shut) sprite(ctx, LOCK, bx + it.w - 15, by + 5, false, { K: C.steel, B: C.steel, H: C.night });
    } else word(ctx, it.say, bx, by, it.w, h, !can ? C.steel : first ? C.yellow : C.white);
    if (!ui.touch && !(it.on === 'next' && shut)) keyTag(ctx, it.key, bx, by, it.w, can ? C.silver : C.slate);
    if (can) targets.push(reach(it.on, bx, by, it.w, h));
    bx += it.w + gap;
  }
}

// A clock with hours, which `clock` has none of: 1:37:42.6, or the plain one under an hour.
const clockLong = (t) => {
  if (!(t >= 3600)) return clock(t, true);
  const m = Math.floor((t % 3600) / 60);
  return `${Math.floor(t / 3600)}:${String(m).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}.${Math.floor((t % 1) * 10)}`;
};

// The curtain, the ending's climb: the game goes on behind it, with no readouts, and a list of every level's
// result goes up a dimmed column on the right (`ui.curtain.scroll`, whole pixels: line i has its top at
// `height - scroll + i * pitch`, as src/curtain.js has it), each line its number, name, best clock and medal, and the
// line of the level just played this run's, with NEW BEST! or the best it beat. Two opaque bands close over the top
// and the foot of the screen, and SKIP stands in the lower one, dim until the shell takes it (`ui.ready`). Records
// SKIP, once it can be pressed, to be touched.
function drawCurtain(ctx, ui, targets) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const list = ui.list ?? [];
  const scroll = Math.round(ui.curtain?.scroll ?? 0);
  const pitch = CURTAIN.pitch;
  const k = ease((ui.curtain?.t ?? 0) / HUD.bandTime);
  ctx.fillStyle = see(C.pitch, 0.62);
  ctx.fillRect(HUD.curtainX, 0, W - HUD.curtainX, H);
  ctx.fillStyle = C.slate;
  ctx.fillRect(HUD.curtainX, 0, 1, H);
  const cx = HUD.curtainX + 10;
  list.forEach((l, i) => {
    const y = H - scroll + i * pitch;
    if (y + HUD.lineH <= 0 || y >= H) return;
    const mine = i === ui.chosen && ui.run;
    const time = mine ? ui.run.time : l.time;
    const done = time !== null && time !== undefined;
    const medal = mine ? ui.run.medal : l.medal;
    drawText(ctx, String(i + 1), cx, y + 1, mine ? C.yellow : C.steel);
    drawMedal(ctx, done ? medal : null, cx, y + 8, 1);
    say(ctx, l.name.toUpperCase(), cx + 22, y, mine ? C.yellow : done ? C.white : C.steel, 2);
    const clocked = done ? clock(time, true) : '-:--.-';
    drawText(ctx, clocked, cx + 22, y + 13, mine ? C.white : done ? C.sky : C.slate);
    if (mine) {
      const flash = ui.run.quicker && ui.motion !== 0 && (ui.curtain?.t ?? 0) % 0.5 < 0.25;
      const best = ui.run.quicker ? 'NEW BEST!' : `BEST ${clock(ui.run.prev.time, true)}`;
      drawText(ctx, best, cx + 22 + textWidth(clocked) + 6, y + 13, ui.run.quicker ? (flash ? C.white : C.yellow) : C.sky);
    }
  });

  // The bands slide in from the edges, opaque, with a rim along their inner edges.
  const top = Math.round(HUD.bandTop * k);
  const foot = Math.round(HUD.bandFoot * k);
  if (top > 0) {
    ctx.fillStyle = C.pitch;
    ctx.fillRect(0, 0, W, top);
    ctx.fillStyle = C.slate;
    ctx.fillRect(0, top - 1, W, 1);
  }
  if (foot > 0) {
    ctx.fillStyle = C.pitch;
    ctx.fillRect(0, H - foot, W, foot);
    ctx.fillStyle = C.slate;
    ctx.fillRect(0, H - foot, W, 1);
  }
  const ready = !!ui.ready;
  const { skipW: w, skipH: h } = HUD;
  const bx = Math.round((W - w) / 2);
  // Toward the top of the band, not its middle: a phone's foot inset (the home bar) takes the rest of the screen's bottom, and the button stays above it.
  const by = H - foot + 6;
  if (foot > 0) {
    button(ctx, bx, by, w, h, { lit: ready, dim: !ready });
    word(ctx, 'SKIP', bx, by, w, h, ready ? C.yellow : C.steel);
    if (!ui.touch) keyTag(ctx, 'ENTER', bx, by, w, ready ? C.silver : C.slate);
  }
  if (ready && foot >= HUD.bandFoot) targets.push(reach('skip', bx, by, w, h));
}

// The last screen, the whole game's, in place of the cleared panel on the last level that has an ending: the
// bests added up, every level's medal in a row (this one's number lit), this run's clock and whether it is a new
// best, what was taken of how many (yellow when whole), and the cleared panel's own row of buttons. Its figures
// count up over `HUD.lastCount` seconds, and with motion still stand at their values.
function drawLast(ctx, ui, targets) {
  const run = ui.run;
  const last = run.last;
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const list = ui.list ?? [];
  const k = ease(ui.since / HUD.slideTime);
  const up = ui.motion === 0 ? 1 : ease(ui.since / HUD.lastCount);
  ctx.fillStyle = see(C.pitch, (0.55 * k).toFixed(3));
  ctx.fillRect(0, 0, W, H);
  const { lastW: pw, lastH: ph } = HUD;
  const px = Math.round((W - pw) / 2);
  const py = Math.round(HUD.lastY + (1 - k) * HUD.slide);
  ctx.fillStyle = see(C.night, 0.94);
  ctx.fillRect(px, py, pw, ph);
  ctx.fillStyle = C.slate;
  ctx.fillRect(px, py, pw, 1);
  ctx.fillRect(px, py + ph - 1, pw, 1);
  ctx.fillRect(px, py, 1, ph);
  ctx.fillRect(px + pw - 1, py, 1, ph);
  ctx.fillStyle = C.deep;
  ctx.fillRect(px + 1, py + 1, pw - 2, 22);
  say(ctx, 'THE WORKS RUN', Math.round((W - textWidth('THE WORKS RUN', 3)) / 2), py + 5, C.lime, 3);
  const all = last.sum.cleared >= last.sum.of;
  centred(ctx, all ? `ALL ${last.sum.of} LEVELS CLEAR` : `${last.sum.cleared} OF ${last.sum.of} LEVELS CLEAR`, py + 29, all ? C.sky : C.white);

  // Every level's medal, with its number under it; this one's lit. An empty outline is a level with no medal, its number steel if it has a clock and slate if it has none.
  const n = Math.max(1, list.length);
  const gap = Math.min(24, Math.floor((pw - 16) / n));
  const mx0 = Math.round((W - gap * n) / 2);
  list.forEach((l, i) => {
    const x = mx0 + i * gap + Math.floor((gap - 14) / 2);
    const mine = i === ui.chosen;
    const medal = mine ? run.medal : l.medal;
    const done = mine || (l.time !== null && l.time !== undefined);
    drawMedal(ctx, done ? medal : null, x, py + 40, 2);
    const num = String(i + 1);
    // A level cleared with no medal and one never cleared are both an empty outline: the number is dimmer where it was never cleared.
    drawText(ctx, num, x + 7 - Math.round(textWidth(num) / 2), py + 63, mine ? C.white : done ? C.steel : C.slate);
    if (mine) {
      ctx.fillStyle = C.yellow;
      ctx.fillRect(x + 4, py + 70, 6, 1);
    }
  });

  // This run's clock and its best, and the bests added up.
  const lx = px + 24;
  drawText(ctx, 'THIS RUN', lx, py + 78, C.steel);
  say(ctx, clock(run.time * up, true), lx, py + 87, C.white, 3);
  const best = run.quicker ? 'NEW BEST!' : `BEST ${clock(run.prev.time, true)}`;
  const flash = run.quicker && ui.motion !== 0 && ui.since % 0.5 < 0.25 && ui.since < 3;
  say(ctx, best, lx, py + 106, run.quicker ? (flash ? C.white : C.yellow) : C.sky, 1);
  drawText(ctx, 'ALL LEVELS', lx, py + 120, C.steel);
  say(ctx, clockLong(last.sum.time * up), lx, py + 129, C.white, 3);
  drawText(ctx, all ? 'BEST OF EACH LEVEL, ADDED' : 'BEST OF EACH CLEARED LEVEL, ADDED', lx, py + 148, C.sky);

  // What was taken, of how many.
  const rx = px + 250;
  [
    ['GEMS', last.gems],
    ['GOLDEN', last.golden],
    ['BLOOMS', last.blooms],
    ['GOLD MEDALS', last.medals],
  ].forEach(([label, c], i) => {
    const y = py + 80 + i * 18;
    drawText(ctx, label, rx, y + 5, C.steel);
    say(ctx, `${Math.floor(c.got * up)}/${c.of}`, rx + 84, y, c.of > 0 && c.got >= c.of ? C.yellow : C.white, 2);
  });
  if (run.unkept) say(ctx, 'NOT SAVED', px + HUD.unkeptLast.x, py + HUD.unkeptLast.y, C.orange);
  clearedButtons(ctx, ui, run, py + ph - HUD.clearH - 8, targets);
}

// Everything on the readouts' layer for one frame. In the curtain `ui.curtain` is `{ t, of, scroll }` and `ui.list` the levels'
// results; a cleared `ui.run` with a `last` is the whole game's: `{ sum: { time, cleared, of }, gems: { got, of }, blooms, golden, medals }`.
// `ui` is what the shell knows: { state,
// clock, since, ready, touch, muted, full, best, medal, medals, totals, reach, split, splits,
// against, run, levels, list, top, shutAt, chosen, onward, nextOpen, found }, where `found` is the names of the gifts ever
// found, and `best.gold` and `run.gold` say whether the golden gem was ever found and found in
// this run, `medals` are the level's, `levels` the names of the
// levels there are, `chosen` the place of the one chosen, and `onward` the next one's name or null.
// Gives back what was drawn to be touched, each `{ on, x, y, w, h }` in the layer's pixels.
// `ui.noted`, when there is one, is `{ n, since }`: the note the server last kept, by its number, and the shell's clock when it did (NOTED n, in play and under the pause).
// `pictures` is every kind's picture, unless a tool hands it others besides.
export function drawHud(ctx, g, ui, pictures = PICTURES) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const targets = [];
  const state = ui.state ?? 'playing';
  // The help, when it is open, in place of everything else, as the settings screen is.
  if (ui.help) return (drawHelp(ctx, ui, targets), targets);
  if (ui.settings) return (drawScreen(ctx, ui, targets), targets);
  if (state === 'title') {
    drawTitle(ctx, ui, targets, pictures);
    return targets;
  }
  // The ending has no readouts under it: the curtain, and the last screen that follows it.
  if (state === 'curtain') return (drawCurtain(ctx, ui, targets), targets);
  if (state === 'cleared' && ui.run?.last) return (drawLast(ctx, ui, targets), targets);
  readouts(ctx, g, ui, pictures);
  if (state === 'paused') drawPause(ctx, g, ui, targets);
  else if (state === 'cleared') drawCleared(ctx, g, ui, targets);
  // The hint, in play alone (`ui.hint` is null under the pause and on the other screens).
  else if (state === 'playing' && ui.hint) drawHint(ctx, ui, HUD, targets);
  return targets;
}
