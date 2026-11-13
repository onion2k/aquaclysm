// The readouts: fuel, gems, blooms, the clock, the splits, the hints, and the screens around
// the game (the title, the pause and the cleared screen). They are fixed to the screen and
// drawn on a layer of their own, so whatever is done to the picture of the world (light,
// glow, shake) is not done to them. Nothing here decides anything: what a medal is, which
// split was made and how far ahead it is all arrive worked out, and are only shown. It knows no
// kind of part: it counts the game's tallies, a hint is whatever a part's effect says is the
// thing to do, and a readout beyond the gems and blooms is whatever a part's picture gives.
import { effectsOf } from './effects/index.js';
import * as PICTURES from './pictures/index.js';
import { C } from './palette.js';
import { drawText, textWidth, centred, eachCell } from './font.js';
import { sprite, GEM, GEM_KEY, GOLD, GOLD_SMALL, GOLD_KEY, FLOWER, PLANT_KEY } from './draw.js';
import { SHELL } from './shell.js';
import { drawScreen, drawEntry } from './settings-screen.js';

// Every number of the screens' look, in canvas pixels and seconds of the shell's clock.
export const HUD = {
  // The name on the title: the size of one cell of the 3x5 font, where it sits, how long the
  // water takes to rise in its letters and how high it comes.
  nameCell: 8,
  nameY: 30,
  fillTime: 2.4,
  fillTo: 0.58,
  // The cleared screen's panel slides up this far as it comes in, over this long, and its
  // clock counts up to the run's over this long.
  slide: 18,
  slideTime: 0.45,
  countTime: 0.9,
  // A prompt is lit for this share of each blink of this length.
  blink: 1.1,
  blinkOn: 0.7,
  // The list of levels on the title: the band it is centred in, how far apart its lines are, how
  // tall each line's plate is, and where the list sits across the screen. How many lines are
  // shown at once is the shell's (`SHELL.rows`), since it keeps the chosen one among them.
  levelsY: 103,
  levelsGap: 16,
  levelsLine: 14,
  levelsX: 88,
  levelsW: 300,
  // On a coarse pointer each line is as tall as a thumb's target (48 CSS pixels is 35 of these at
  // 667 by 375, and 37 with a notch at the side), and the list begins a little lower, clear of the
  // words under the name. Its arrows are as large.
  levelsYTouch: 104,
  levelsGapTouch: 38,
  levelsLineTouch: 32,
  // The best run and the medals' ladder under the list: lower on a coarse pointer, under its taller lines.
  recordY: 186,
  recordYTouch: 192,
  // How tall a thing to be touched is drawn on a coarse pointer, and how far its target reaches
  // beyond that each way: 38 in all.
  plateTouch: 30,
  reachTouch: 4,
  // How long the title says what opens a shut level after a start was asked of it, in seconds.
  shutShown: 1.6,
  // The readouts that parts give run along the top after the gems and the blooms, and onto a
  // second row under them when the first is full: on a phone they keep left of this, clear of
  // the buttons along the top right, and on a desk left of this.
  rowTouch: 320,
  rowDesk: 470,
  rowTwoX: 73,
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
  ctx.fillStyle = `rgba(26,28,44,${alpha})`;
  ctx.fillRect(x, y, w, h);
}

// A band that darkens towards one edge of the screen, so lettering reads over the live level.
function shade(ctx, y0, y1, dark, light) {
  const step = 2;
  for (let y = y0; y < y1; y += step) {
    const k = (y - y0) / (y1 - y0);
    const a = dark + (light - dark) * k;
    ctx.fillStyle = `rgba(11,12,20,${a.toFixed(3)})`;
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
}

// The two counts the readouts show, as so many of so many: none of none for a level without them.
const NONE = { got: 0, total: 0, at: null };
const tallies = (g) => ({ gems: g.tally?.gems ?? NONE, blooms: g.tally?.blooms ?? NONE });

// The first hint any part's effect gives, kind by kind in the effects' order and the parts of
// a kind in the level's, or null.
function partHint(g) {
  for (const { effect, parts } of effectsOf(g)) {
    if (!effect.hint) continue;
    for (const part of parts) {
      const said = effect.hint(part, g);
      if (said) return said;
    }
  }
  return null;
}

// How to move, fly and work a valve is shown by the pictures on the first level's walls, and is
// not said here; a part's effect may still give a line, and none does today.
function hints(ctx, g) {
  const y = ctx.canvas.height - 14;
  if (g.won) return;
  const said = partHint(g);
  if (said) centred(ctx, said, y, C.white);
}

// The name, in the font's cells drawn as riveted metal, with water rising inside the letters
// and settling to a slow swell, read from the shell's clock.
function drawName(ctx, ui) {
  const s = HUD.nameCell;
  const word = 'SLUICE';
  const w = textWidth(word) * s;
  const x0 = Math.round((ctx.canvas.width - w) / 2);
  const y0 = HUD.nameY;
  const h = 5 * s;
  // With motion still (`ui.motion` 0) the water stands full in the letters and nothing drips.
  const t = ui.motion === 0 ? HUD.fillTime : ui.clock;
  const fill = HUD.fillTo * ease(t / HUD.fillTime) + 0.03 * Math.sin(t * 1.7) * ease(t / HUD.fillTime);
  const cells = [];
  eachCell(word, (c, r) => cells.push([x0 + c * s, y0 + r * s]));

  // The name hangs on a sign: a dark riveted plate over a pipe that runs off both sides, with
  // a drip falling from the pipe's seam now and then, so the name belongs to the place.
  const sx = x0 - 14;
  const sw = w + 28;
  const sy = y0 - 10;
  const sh = h + 20;
  ctx.fillStyle = 'rgba(11,12,20,0.78)';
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
  ctx.fillStyle = 'rgba(11,12,20,0.55)';
  for (const [x, y] of cells) ctx.fillRect(x + 3, y + 5, s, s);
  ctx.fillStyle = C.pitch;
  for (const [x, y] of cells) ctx.fillRect(x - 1, y - 1, s + 2, s + 2);

  for (const [x, y] of cells) {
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
        ctx.fillStyle = C.blue;
        ctx.fillRect(gx, dry, 1, bottom - dry);
        if (surface >= top && surface < bottom) {
          ctx.fillStyle = C.cyan;
          ctx.fillRect(gx, surface, 1, 1);
          if (surface + 1 < bottom) {
            ctx.fillStyle = C.sky;
            ctx.fillRect(gx, surface + 1, 1, 1);
          }
        }
      }
    }
    // A bevel: a lit edge on top and a dark one at the foot of every cell that ends there.
    ctx.fillStyle = 'rgba(244,244,244,0.35)';
    ctx.fillRect(x, y, s, 1);
    ctx.fillStyle = 'rgba(11,12,20,0.35)';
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

// A prompt blinks, but is lit steadily with motion still.
function blinkOn(ui) {
  return ui.motion === 0 || ui.clock % HUD.blink < HUD.blink * HUD.blinkOn;
}

// A padlock, for a level that is shut, and the arrows that turn the title's list. K is the
// shackle, B the body and H the keyhole.
const LOCK = ['..KKK..', '.K...K.', '.K...K.', 'BBBBBBB', 'BBBHBBB', 'BBBHBBB', 'BBBBBBB'];
const ARROW = ['...X...', '..XXX..', '.XXXXX.', 'XXXXXXX'];
const POINTER = ['X..', 'XX.', 'XXX', 'XX.', 'X..'];

// One of the four marks in a slot 11 pixels wide whose top left is x, y: got, in its own colours;
// not yet, as a slate shadow of itself; or not there to get, as a dot.
const MARK_SHAPE = { gems: [GEM, GEM_KEY], blooms: [FLOWER, PLANT_KEY], gold: [GOLD_SMALL, GOLD_KEY] };
export const MARKS = ['gems', 'blooms', 'gold', 'medal'];
function mark(ctx, which, state, x, y) {
  if (state !== true && state !== false) {
    ctx.fillStyle = C.slate;
    ctx.fillRect(x + 5, y + 4, 1, 1);
    return;
  }
  if (which === 'medal') return drawMedal(ctx, state ? 'gold' : null, x + 2, y - 1, 1, C.steel);
  const [rows, key] = MARK_SHAPE[which];
  sprite(ctx, rows, x + Math.floor((11 - rows[0].length) / 2), y + Math.floor((8 - rows.length) / 2), false, state ? key : C.steel);
}

// The states on the readouts and the screens that a player must tell apart, for tools/shapes.mjs,
// as a picture's `pairs` are (src/pictures/index.js): each { name, a(game), b(game) }, `a` and `b`
// each putting a fresh game in one state if it needs to and giving back the `ui` to draw it with.
// The medals and the marks are drawn where they are smallest, on a line of the title's list.
const titled = (line) => ({ state: 'title', clock: 0, since: 0, touch: false, best: { time: null }, totals: { gems: 0, blooms: 0 }, medals: [], chosen: -1, list: [{ name: 'one', time: 61.2, medal: null, marks: {}, open: true, ...line }] });
const playing = (g, fuel) => ((g.player.fuel = fuel), { state: 'playing' });
const MEDALS = ['gold', 'silver', 'bronze'];
export const PAIRS = [
  { name: 'fuel empty and full', a: (g) => playing(g, 0), b: (g) => playing(g, 1) },
  ...MEDALS.flatMap((m, i) => MEDALS.slice(i + 1).map((n) => ({ name: `a ${m} medal and a ${n}`, a: () => titled({ medal: m }), b: () => titled({ medal: n }) }))),
  { name: 'no medal and a bronze', a: () => titled({ medal: null }), b: () => titled({ medal: 'bronze' }) },
  ...MARKS.map((k) => ({ name: `the ${k} mark earned and not`, a: () => titled({ marks: { [k]: false } }), b: () => titled({ marks: { [k]: true } }) })),
  { name: 'a level shut and open', a: () => titled({ open: false }), b: () => titled({ open: true }) },
];

// A riveted plate, as the name hangs on, for the list of levels to sit on.
function riveted(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(11,12,20,0.8)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = C.slate;
  ctx.fillRect(x, y, w, 1);
  ctx.fillRect(x, y + h - 1, w, 1);
  ctx.fillRect(x, y, 1, h);
  ctx.fillRect(x + w - 1, y, 1, h);
  ctx.fillStyle = C.steel;
  for (const [rx, ry] of [[x + 2, y + 2], [x + w - 3, y + 2], [x + 2, y + h - 3], [x + w - 3, y + h - 3]]) ctx.fillRect(rx, ry, 1, 1);
}

// The levels there are, one to a line under the name, the chosen one lit, each with its medal,
// its best clock and its four marks, or a padlock if it is shut. When there are more than the
// shell lists at once, arrows beside the first and last lines turn the list a page. Gives back
// where each line and arrow was drawn, for a touch to choose it by.
function drawLevels(ctx, ui, targets) {
  const list = ui.list ?? (ui.levels ?? []).map((name) => ({ name, time: null, medal: null, marks: {}, open: true }));
  if (!list.length) return;
  // On a coarse pointer the lines are taller and fewer are listed at once.
  const touch = !!ui.touch;
  const most = touch ? SHELL.rowsTouch : SHELL.rows;
  const gap = touch ? HUD.levelsGapTouch : HUD.levelsGap;
  const rows = Math.min(list.length, most);
  const first = Math.max(0, Math.min(list.length - rows, ui.top ?? 0));
  const x0 = HUD.levelsX;
  const w = HUD.levelsW;
  const h = touch ? HUD.levelsLineTouch : HUD.levelsLine;
  // A short list is centred in the band a full one fills.
  const top = (touch ? HUD.levelsYTouch : HUD.levelsY) + Math.round(((most - rows) * gap) / 2);
  const paged = list.length > rows;
  // The plate under the list, wider on the right when there are arrows on it.
  riveted(ctx, x0 - 10, top - 3, w + (paged ? (touch ? 52 : 30) : 20), rows * gap + 4);
  const pad = Math.floor((h - 10) / 2);
  for (let r = 0; r < rows; r++) {
    const i = first + r;
    const l = list[i];
    const chosen = i === ui.chosen;
    // A line's plate sits in the middle of its target.
    const y = top + r * gap + (touch ? Math.floor((gap - h) / 2) : 0);
    if (chosen) {
      ctx.fillStyle = C.deep;
      ctx.fillRect(x0, y, w, h);
      ctx.fillStyle = l.open ? C.yellow : C.steel;
      ctx.fillRect(x0, y, 1, h);
      sprite(ctx, POINTER, x0 - 6, y + pad + 3, false, l.open ? C.yellow : C.steel);
    } else if (r > 0) {
      // A seam between lines, so each reads as a thing to touch.
      ctx.fillStyle = C.brick;
      ctx.fillRect(x0 + 4, y - 1, w - 8, 1);
    }
    const label = l.name.toUpperCase();
    if (!l.open) {
      sprite(ctx, LOCK, x0 + 5, y + pad + 2, false, { K: C.steel, B: chosen ? C.silver : C.steel, H: C.night });
      drawText(ctx, label, x0 + 17, y + pad + 3, chosen ? C.silver : C.steel);
    } else {
      drawMedal(ctx, l.medal, x0 + 5, y + pad, 1, C.steel);
      drawText(ctx, label, x0 + 17, y + pad + 3, chosen ? C.yellow : C.white);
      const best = l.time === null ? '-:--.-' : clock(l.time, true);
      drawText(ctx, best, x0 + w - 52 - textWidth(best), y + pad + 3, l.time === null ? C.steel : C.silver);
      MARKS.forEach((k, j) => mark(ctx, k, l.marks?.[k], x0 + w - 46 + j * 11, y + pad + 1));
    }
    targets.push({ on: { level: i }, x: x0 - 8, y: top + r * gap, w: w + 8, h: gap });
  }
  // The arrows that turn the list, beside its first and last lines, where there is more to see:
  // on a coarse pointer each a target as large as a line is tall.
  if (touch) {
    const ax = x0 + w + 2;
    const tw = HUD.plateTouch + 2 * HUD.reachTouch;
    const sx = ax + Math.floor((tw - ARROW[0].length) / 2);
    const sy = (r) => top + r * gap + Math.floor((gap - ARROW.length) / 2);
    if (first > 0) {
      sprite(ctx, ARROW, sx, sy(0), false, C.silver);
      targets.push({ on: { page: -1 }, x: ax, y: top, w: tw, h: gap });
    }
    if (first + rows < list.length) {
      sprite(ctx, [...ARROW].reverse(), sx, sy(rows - 1), false, C.silver);
      targets.push({ on: { page: 1 }, x: ax, y: top + (rows - 1) * gap, w: tw, h: gap });
    }
    return;
  }
  const ax = x0 + w + 6;
  if (first > 0) {
    sprite(ctx, ARROW, ax, top + pad + 3, false, C.silver);
    targets.push({ on: { page: -1 }, x: ax - 4, y: top - 3, w: 18, h: HUD.levelsGap * 2 });
  }
  if (first + rows < list.length) {
    const y = top + (rows - 1) * HUD.levelsGap;
    sprite(ctx, [...ARROW].reverse(), ax, y + pad + 3, false, C.silver);
    targets.push({ on: { page: 1 }, x: ax - 4, y: y - HUD.levelsGap + 3, w: 18, h: HUD.levelsGap * 2 });
  }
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

function drawTitle(ctx, ui, targets, pictures) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  shade(ctx, 0, 118, 0.7, 0);
  shade(ctx, 150, 180, 0, 0.55);
  shade(ctx, 180, H, 0.55, 0.92);
  drawName(ctx, ui);
  centred(ctx, 'OPEN THE VALVES - LET THE WATER WORK', 93, C.sky);
  drawLevels(ctx, ui, targets);

  // The best run, and the three medals, the ones won lit; or, for a level that is shut, what
  // opens it, shaken for a moment when a start was asked of it.
  const best = ui.best;
  const y = ui.touch ? HUD.recordYTouch : HUD.recordY;
  // A plate under the record, since the drifting view can put anything behind it.
  plate(ctx, Math.round(W / 2) - 112, y - 9, 224, 46, 0.55);
  const chosen = ui.list?.[ui.chosen];
  if (chosen && !chosen.open) {
    const before = ui.list[ui.chosen - 1]?.name.toUpperCase() ?? '';
    const asked = ui.shutAt !== null && ui.shutAt !== undefined && ui.clock - ui.shutAt < HUD.shutShown;
    const shake = asked && ui.motion !== 0 && ui.clock - ui.shutAt < 0.3 ? (Math.floor((ui.clock - ui.shutAt) * 30) % 2 ? 2 : -2) : 0;
    const line = `CLEAR ${before} TO OPEN IT`;
    const lw = 16 + textWidth(line);
    const lx = Math.round((W - lw) / 2) + shake;
    sprite(ctx, LOCK, lx, y + 3, false, { K: C.steel, B: asked ? C.yellow : C.silver, H: C.night });
    say(ctx, line, lx + 16, y + 4, asked ? C.yellow : C.white);
    centred(ctx, 'SHUT', y - 5, C.steel);
  } else if (best.time !== null) {
    const line = `BEST ${clock(best.time, true)}`;
    const extra = `GEMS ${best.gems}/${ui.totals.gems}  BLOOMS ${best.blooms}/${ui.totals.blooms}`;
    // A golden gem found in any run stands beside the best clock, for good.
    const gold = best.gold === true;
    const w = 20 + textWidth(line, 2) + (gold ? GOLD[0].length + 6 : 0);
    const x = Math.round((W - w) / 2);
    if (ui.medal) drawMedal(ctx, ui.medal, x, y - 5, 2);
    else drawMedal(ctx, null, x, y - 5, 2);
    say(ctx, line, x + 20, y, C.white, 2);
    if (gold) sprite(ctx, GOLD, x + w - GOLD[0].length, y, false, GOLD_KEY);
    centred(ctx, extra, y + 16, C.silver);
  } else {
    centred(ctx, 'NO BEST RUN YET - SET ONE', y + 4, C.silver);
  }
  // The ladder: each medal with the clock it asks for.
  const rungs = (ui.medals ?? []).map((m) => ({ ...m, label: `${m.name.toUpperCase()} ${clock(m.time, false)}` }));
  const widths = rungs.map((r) => 12 + textWidth(r.label));
  const total = widths.reduce((a, b) => a + b, 0) + 14 * (rungs.length - 1);
  let x = Math.round((W - total) / 2);
  if (!chosen || chosen.open)
    rungs.forEach((r, i) => {
      const won = best.time !== null && best.time <= r.time;
      drawMedal(ctx, won ? r.name : null, x, y + 25, 1);
      say(ctx, r.label, x + 11, y + 28, won ? C.white : C.steel);
      x += widths[i] + 14;
    });

  // How the game is played is shown on the walls of the first level, not said here: with more
  // than one level, this line says how one is chosen instead.
  // On a phone a level is chosen and started by one tap on it.
  const many = (ui.list ?? ui.levels ?? []).length > 1;
  const call = ui.touch ? (many ? 'TAP A LEVEL' : 'TAP TO START') : 'PRESS ANY KEY';
  if (many && !ui.touch) centred(ctx, 'UP OR DOWN TO CHOOSE', 230, C.silver);
  if (!chosen || chosen.open || ui.touch) centred(ctx, call, 243, blinkOn(ui) ? C.yellow : C.orange, 2);
  if (!ui.touch) {
    const keys = ui.full ? 'M SOUND  F FULLSCREEN' : 'M SOUND';
    say(ctx, keys, W - textWidth(keys) - 6, H - 9, ui.muted ? C.steel : C.slate);
  }
  drawFound(ctx, ui, pictures);
  drawEntry(ctx, 6, 6, ui.touch, targets);
}

// What the readouts call a split: the level's name for it, as its `splits` give it.
const splitName = (g, i) => g.level?.splits?.[i]?.say ?? '';

// A table of splits: this run's clock at each, and how far off the best run's it was.
function splitTable(ctx, g, x, y, times, against, upTo = times.length) {
  for (let i = 0; i < upTo; i++) {
    const t = times[i];
    const b = against?.[i] ?? null;
    const row = y + i * 9;
    drawText(ctx, splitName(g, i), x, row, C.steel);
    drawText(ctx, t === null ? '-' : clock(t, true), x + 30, row, t === null ? C.slate : C.white);
    if (t !== null && b !== null) drawText(ctx, delta(t - b), x + 62, row, t - b <= 0 ? C.lime : C.orange);
  }
}

function drawPause(ctx, g, ui, targets) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = 'rgba(11,12,20,0.62)';
  ctx.fillRect(0, 0, W, H);
  centred(ctx, 'PAUSED', 64, C.white, 4);
  const now = clock(g.time, true);
  centred(ctx, now, 96, C.silver, 2);
  const reach = ui.reach ? `${ui.reach.toUpperCase()} STILL IN REACH` : 'NO MEDAL IN REACH - FINISH IT ANYWAY';
  centred(ctx, reach, 114, ui.reach ? C.yellow : C.steel);
  if (ui.splits.some((t) => t !== null)) {
    // As tall as the level has splits, nine pixels a row.
    plate(ctx, 186, 128, 108, ui.splits.length * 9 + 5, 0.7);
    splitTable(ctx, g, 192, 133, ui.splits, ui.against);
  }
  centred(ctx, ui.touch ? 'TAP TO GO ON' : 'ANY KEY TO GO ON', 196, C.yellow, 2);
  centred(ctx, ui.touch ? 'OR THE ARROW TOP RIGHT TO START AGAIN' : 'R TO START AGAIN - M SOUND', 216, C.silver);
  drawEntry(ctx, 0, ui.touch ? 230 : 232, ui.touch, targets, true);
}

// The cleared screen: the medal, the clock against the best, the splits, what was found, and
// the next thing to beat. It comes in over the live level and stays until a key or a tap.
function drawCleared(ctx, g, ui, targets) {
  const run = ui.run;
  if (!run) return;
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const k = ease(ui.since / HUD.slideTime);
  ctx.fillStyle = `rgba(11,12,20,${(0.45 * k).toFixed(3)})`;
  ctx.fillRect(0, 0, W, H);
  const pw = 312;
  const ph = 196;
  const px = Math.round((W - pw) / 2);
  const py = Math.round(26 + (1 - k) * HUD.slide);
  ctx.fillStyle = 'rgba(26,28,44,0.94)';
  ctx.fillRect(px, py, pw, ph);
  ctx.fillStyle = C.slate;
  ctx.fillRect(px, py, pw, 1);
  ctx.fillRect(px, py + ph - 1, pw, 1);
  ctx.fillRect(px, py, 1, ph);
  ctx.fillRect(px + pw - 1, py, 1, ph);
  ctx.fillStyle = C.deep;
  ctx.fillRect(px + 1, py + 1, pw - 2, 22);
  say(ctx, 'LEVEL CLEAR', Math.round((W - textWidth('LEVEL CLEAR', 3)) / 2), py + 5, C.lime, 3);

  // The medal, large, and the clock counting up to the run's.
  const my = py + 32;
  drawMedal(ctx, run.medal, px + 18, my, 4);
  const medalName = run.medal ? run.medal.toUpperCase() : 'NO MEDAL';
  drawText(ctx, medalName, px + 32 - Math.round(textWidth(medalName) / 2), my + 44, run.medal ? C.white : C.steel);
  const shown = run.time * ease(ui.since / HUD.countTime);
  say(ctx, clock(shown, true), px + 62, my + 2, C.white, 4);
  let line;
  let color;
  if (run.quicker && run.prev.time !== null) [line, color] = [`NEW BEST - ${delta(run.time - run.prev.time)}`, C.yellow];
  else if (run.quicker) [line, color] = ['FIRST CLEAR - YOUR TIME TO BEAT', C.yellow];
  else [line, color] = [`${delta(run.time - run.prev.time)} ON YOUR BEST ${clock(run.prev.time, true)}`, C.sky];
  drawText(ctx, line, px + 62, my + 26, run.quicker && (ui.motion === 0 || (ui.since % 0.5 < 0.25 && ui.since < 3)) ? C.white : color);
  if (run.next) drawText(ctx, `${run.next.name.toUpperCase()} AT ${clock(run.next.time, false)} - ${run.next.off.toFixed(1)}S OFF`, px + 62, my + 36, C.silver);
  else drawText(ctx, 'THE BEST MEDAL THERE IS', px + 62, my + 36, C.silver);

  // The splits on the left, what was found on the right.
  const ty = py + 98;
  drawText(ctx, 'SPLITS', px + 18, ty, C.silver);
  drawText(ctx, 'VS BEST', px + 80, ty, C.steel);
  splitTable(ctx, g, px + 18, ty + 11, run.splits, run.prev.splits);
  const fx = px + 196;
  drawText(ctx, 'FOUND', fx, ty, C.silver);
  sprite(ctx, GEM, fx, ty + 12, false, GEM_KEY);
  const count = `${run.gems}/${run.totals.gems}`;
  drawText(ctx, count, fx + 14, ty + 13, run.gems >= run.totals.gems ? C.yellow : C.white, 2);
  if (run.gold) {
    const gx = fx + 20 + textWidth(count, 2);
    sprite(ctx, GOLD, gx, ty + 12, false, GOLD_KEY);
    drawText(ctx, 'GOLD', gx + 12, ty + 15, C.yellow);
  }
  sprite(ctx, FLOWER, fx, ty + 30, false, PLANT_KEY);
  drawText(ctx, `${run.blooms}/${run.totals.blooms}`, fx + 14, ty + 31, run.blooms >= run.totals.blooms ? C.yellow : C.white, 2);
  // The four marks this run made, as the title shows them, and under each one it added to the
  // record for the first time, a word that it is new.
  const marks = run.marks ?? {};
  MARKS.forEach((k, j) => {
    const mx = fx + j * 11;
    mark(ctx, k, marks[k], mx, ty + 46);
    if (run.added?.[k]) drawText(ctx, 'NEW', mx, ty + 57, blinkOn(ui) ? C.yellow : C.orange);
  });
  const all = run.gems >= run.totals.gems && run.blooms >= run.totals.blooms;
  const left = run.totals.gems - run.gems + run.totals.blooms - run.blooms;
  drawText(ctx, all ? 'EVERY ONE!' : `${left} LEFT TO FIND`, fx + 50, ty + 49, all ? C.yellow : C.sky);

  if (ui.ready) centred(ctx, ui.touch ? 'TAP TO GO AGAIN' : 'PRESS ANY KEY TO GO AGAIN', py + ph - 22, blinkOn(ui) ? C.yellow : C.orange, 2);
  else if (!ui.ready) centred(ctx, run.ghost ? 'YOUR GHOST WILL RACE YOU' : '', py + ph - 18, C.steel);

  // The next level, where there is one: a line of its own at the foot of the panel, to be touched.
  if (ui.ready && ui.onward) {
    // A level this run opened is said to be newly open, which is the clear's other reward.
    const line = `${ui.touch ? 'TAP HERE' : 'N'} - ON TO ${ui.onward.toUpperCase()}${run.opened ? ', NOW OPEN' : ''}`;
    const w = textWidth(line) + 8;
    const x = Math.round((W - w) / 2);
    if (ui.touch) {
      // On a coarse pointer, a plate a thumb can find, under the panel.
      const ty = py + ph + 4;
      const r = HUD.reachTouch;
      plate(ctx, x, ty, w, HUD.plateTouch, 0.9);
      ctx.fillStyle = C.green;
      ctx.fillRect(x, ty, w, 1);
      ctx.fillRect(x, ty + HUD.plateTouch - 1, w, 1);
      drawText(ctx, line, x + 4, ty + Math.floor((HUD.plateTouch - 5) / 2), C.lime);
      targets.push({ on: 'onward', x: x - r, y: ty - r, w: w + 2 * r, h: HUD.plateTouch + 2 * r });
      return;
    }
    const y = py + ph - 9;
    plate(ctx, x, y - 2, w, 9, 0.9);
    drawText(ctx, line, x + 4, y, C.lime);
    targets.push({ on: 'onward', x: x - 4, y: y - 6, w: w + 8, h: 17 });
  }
}

// Everything on the readouts' layer for one frame. `ui` is what the shell knows: { state,
// clock, since, ready, touch, muted, full, best, medal, medals, totals, reach, split, splits,
// against, run, levels, chosen, onward, found }, where `found` is the names of the gifts ever
// found, and `best.gold` and `run.gold` say whether the golden gem was ever found and found in
// this run, `medals` are the level's, `levels` the names of the
// levels there are, `chosen` the place of the one chosen, and `onward` the next one's name or null.
// Gives back what was drawn to be touched, each `{ on, x, y, w, h }` in the layer's pixels.
// `pictures` is every kind's picture, unless a tool hands it others besides.
export function drawHud(ctx, g, ui, pictures = PICTURES) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const targets = [];
  const state = ui.state ?? 'playing';
  if (ui.settings) return (drawScreen(ctx, ui, targets), targets);
  if (state === 'title') {
    drawTitle(ctx, ui, targets, pictures);
    return targets;
  }
  readouts(ctx, g, ui, pictures);
  if (state === 'playing') hints(ctx, g);
  else if (state === 'paused') drawPause(ctx, g, ui, targets);
  else if (state === 'cleared') drawCleared(ctx, g, ui, targets);
  return targets;
}
