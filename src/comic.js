// The comic's staging (plans/story.md): a painted page is shown as a camera going from panel to panel. Each panel is cut from the
// painting along its edges, lands on its beat with a pop and a flash, and moves a little inside its frame, and after the last the
// camera pulls back to the whole page. Everything is a function of the comic's clock `t` alone, so a tool can hold it at any second.
//
// Pure: no page, no clock and no browser global at module level. `drawComic` is handed a 2D context and an image, and draws with
// canvas 2D calls only, so a check in Node hands it a stand-in that writes nothing.
//
// A page is an entry of `PAGES` in `src/story.js`; `src/story.js` says what its fields are. Names no kind of part.
//
// The comic is plain data, which the shell keeps and `main.js` steps:
//   { id, t, then, list, index, whole }
//   id      the page shown
//   t       its clock in seconds, from 0; `stepComic` moves it, and nothing else does
//   then    what to do when it is left: what was pressed to bring it up (`'start'`, `'onward'`, `'menu'`) or null; the shell's, said by it
//   list    null for a page told at its turn; for the gallery, the ids of the pages seen, which left and right step between (and which has no guard)
//   index   where `id` stands in `list`, or 0
//   whole   whether the page is whole: every panel landed and the camera pulled back, or motion still. `stepComic` keeps it.
// What a press asks for is a string or an object, as `helpKey` gives: `'whole'` (show the page whole at once: `skipToWhole`), `'leave'`,
// `'mute'`, `'fullscreen'`, `{ comic: { id, index } }` (the gallery turned to another page), or null. It changes nothing: the shell does.
//
// A touch is said as `{ comic: 'page' }` (a tap on the page, which is a press of Enter), `{ comic: 'skip' }` (on the SKIP plate, BACK in the gallery),
// `{ comic: { turn: -1 | 1 } }` (the gallery's arrow plates), or
// as the shell's `'mute'` and `'full'`; anything else is nothing.

export const COMIC = {
  // The picture's size on screen: the comic's frame is drawn for a screen of this shape unless it is handed another.
  aspect: 16 / 9,
  // Nothing answers a press for this long after the comic opens, so the press that began a level does not skip its page.
  guard: 0.4,
  // The camera looks at a panel with this much of the page across and round it, in panels' widths.
  margin: 1.06,
  // And at the whole page, with a little table round it.
  wholeMargin: 1.05,
  // The camera leaves for a panel this long before it lands, so that it lands in view, and takes `travel` seconds to get there.
  lead: 0.45,
  travel: 0.6,
  // The pull back to the whole page takes this long.
  pull: 1.3,
  // It breathes while it waits: a very slow drift of the view, so that nothing is ever quite still. Pixels, then a fraction of the width.
  breathe: { x: 3, y: 2, w: 0.006, fx: 0.5, fy: 0.4, fw: 0.6 },
  // A panel lands: it comes in small and turned (alternately left and right), and a white flash goes out of it.
  pop: { time: 0.34, from: 0.72, turn: 0.1, flash: 0.28 },
  // What a panel looks like drawn: its shadow's offset and colour, its white edge and its ink line, in the painting's pixels.
  edge: { shadowX: 8, shadowY: 10, shadow: 'rgba(11,12,20,0.55)', white: '#f4f4f4', whiteWidth: 16, ink: '#0b0c14', inkWidth: 5 },
  // The table the page lies on: night, with a printer's dots, drawn in screen pixels at a screen 1920 wide and as large as it is.
  table: { ground: '#1a1c2c', dot: '#29366f', pitch: 24, size: 6 },
  // The four motions inside a frame, by the panel's own clock `tl`. A panel's `inside` may say any of its motion's numbers again.
  // `s` is how large the painting is drawn (1 is as painted), `dx` and `dy` how far it has slid, and what rattles does so by `ax` and
  // `ay` pixels at the pitch `fx` and `fy`, dying away over `rattle` seconds.
  inside: {
    // The flight in: the world slides back past the hero, and the jet rattles the frame as it arrives.
    slide: { s0: 1.13, s1: 1.05, dx0: 26, dx1: -22, dy0: -8, dy1: 6, dur: 3.4, rattle: 0.9, ax: 5, ay: 4, fx: 46, fy: 39 },
    // Over the shoulder: a slow push in on what is looked at.
    push: { s0: 1, s1: 1.1, dur: 3.6 },
    // The reach: it lands large and shaking, and settles toward what is reached for.
    land: { s0: 1.2, s1: 1.04, settle: 0.5, creep: 0.02, dx0: -10, dx1: 6, dur: 3.3, rattle: 0.7, ax: 5, ay: 4, fx: 52, fy: 44 },
    // What they find: a jolt as it sinks in, then a slow pull away.
    jolt: { s0: 1.1, s1: 1.02, dur: 3.2, at: 0.55, len: 0.4, kick: 0.05, ax: 6, ay: 5, fx: 60, fy: 51 },
  },
};

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (v) => {
  const k = clamp(v);
  return k * k * (3 - 2 * k);
};
const out = (v) => 1 - Math.pow(1 - clamp(v), 3);
// Overshoots and settles: 0 at 0, a little over 1, then 1.
const back = (v) => {
  const k = clamp(v) - 1;
  return 1 + k * k * (2.7 * k + 1.7);
};
const lerp = (a, b, k) => a + (b - a) * k;
const wobble = (t, f) => Math.sin(t * f) * 0.6 + Math.sin(t * f * 1.7 + 1) * 0.4;
const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

// The smallest box that holds a polygon, as [x0, y0, x1, y1].
export function boxOf(poly) {
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

// Where the camera looks at a box: its middle, and how much of the page is across the screen, enough that the box fits whatever the
// shape of the screen (`aspect`, its width over its height).
const viewOf = (box, margin, aspect) => {
  const [x0, y0, x1, y1] = box;
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: Math.max((x1 - x0) * margin, (y1 - y0) * margin * aspect) };
};

// The second the page is whole: its last panel is down and the camera has pulled back. With motion still it is whole from the first.
export function wholeAt(page, motion) {
  return motion > 0 ? page.back + COMIC.pull : 0;
}

// Whether the page is whole at `t`.
export function whole(page, t, motion) {
  return t >= wholeAt(page, motion);
}

// Whether the page is over and ends by itself. With motion still it waits for a press.
export function finished(page, t, motion) {
  return motion > 0 && t >= page.length;
}

// The camera: a view `{ cx, cy, w }` in the painting's pixels, `w` being how much of the page lies across the screen.
function camera(page, t, motion, aspect) {
  const all = viewOf([0, 0, page.size.w, page.size.h], COMIC.wholeMargin, aspect);
  if (motion <= 0) return all;
  const views = page.panels.map((p) => viewOf(boxOf(p.poly), COMIC.margin, aspect));
  let v = views[0];
  // It leaves for the next panel a little before that panel lands, so the panel lands in view.
  for (let i = 1; i < views.length; i++) {
    const k = out((t - (page.panels[i].at - COMIC.lead)) / COMIC.travel);
    if (k > 0) v = { cx: lerp(v.cx, views[i].cx, k), cy: lerp(v.cy, views[i].cy, k), w: lerp(v.w, views[i].w, k) };
  }
  const k = ease((t - page.back) / COMIC.pull);
  if (k > 0) v = { cx: lerp(v.cx, all.cx, k), cy: lerp(v.cy, all.cy, k), w: lerp(v.w, all.w, k) };
  const b = COMIC.breathe;
  return { cx: v.cx + Math.sin(t * b.fx) * b.x * motion, cy: v.cy + Math.cos(t * b.fy) * b.y * motion, w: v.w * (1 - b.w * motion * Math.sin(t * b.fw)) };
}

// What a panel does inside its frame, by its own clock: the point it is scaled about, how large the painting is drawn and how far it
// has slid, as `{ fx, fy, s, dx, dy }`, before motion is applied. The identity is `s` 1 and no slide.
const MOTIONS = {
  slide(tl, p) {
    const k = out(tl / p.dur);
    const rattle = Math.max(0, 1 - tl / p.rattle);
    return { s: lerp(p.s0, p.s1, k), dx: lerp(p.dx0, p.dx1, k) + wobble(tl, p.fx) * p.ax * rattle, dy: lerp(p.dy0, p.dy1, k) + wobble(tl, p.fy) * p.ay * rattle };
  },
  push(tl, p) {
    return { s: lerp(p.s0, p.s1, out(tl / p.dur)), dx: 0, dy: 0 };
  },
  land(tl, p) {
    const k = out(tl / p.dur);
    const rattle = Math.max(0, 1 - tl / p.rattle);
    return { s: lerp(p.s0, p.s1, out(tl / p.settle)) + p.creep * k, dx: lerp(p.dx0, p.dx1, k) + wobble(tl, p.fx) * p.ax * rattle, dy: wobble(tl, p.fy) * p.ay * rattle };
  },
  jolt(tl, p) {
    const j = tl > p.at && tl < p.at + p.len ? Math.sin(((tl - p.at) / p.len) * Math.PI) : 0;
    return { s: lerp(p.s0, p.s1, ease(tl / p.dur)) + j * p.kick, dx: wobble(tl, p.fx) * p.ax * j, dy: wobble(tl, p.fy) * p.ay * j };
  },
};
export const HOWS = Object.keys(MOTIONS);

function inner(panel, tl, motion) {
  const how = panel.inside?.how;
  const box = boxOf(panel.poly);
  const f = panel.inside?.focus;
  const fx = Array.isArray(f) ? num(f[0], (box[0] + box[2]) / 2) : (box[0] + box[2]) / 2;
  const fy = Array.isArray(f) ? num(f[1], (box[1] + box[3]) / 2) : (box[1] + box[3]) / 2;
  const move = MOTIONS[how];
  if (!move || motion <= 0) return { fx, fy, s: 1, dx: 0, dy: 0 };
  const p = { ...COMIC.inside[how] };
  for (const k of Object.keys(p)) p[k] = num(panel.inside[k], p[k]);
  const m = move(Math.max(0, tl), p);
  // Every shake, push and slide is multiplied by the motion number, so less motion is the same picture moving less.
  return { fx, fy, s: 1 + (m.s - 1) * motion, dx: m.dx * motion, dy: m.dy * motion };
}

// The comic at `t` as plain data: the camera's `view` and, for each panel, whether it has `landed`, its landing `scale` and `turn`
// (radians) and its `flash` (0 to 1, how white it still is), and its `inner` transform. `motion` is 1, 0.5 or 0; at 0 every panel is
// present at once, the view is the whole page and nothing pops, flashes, shakes or moves. `aspect` is the screen's width over its height.
export function stage(page, t, motion, aspect = COMIC.aspect) {
  const m = clamp(num(motion, 1));
  const time = num(t, 0);
  const ratio = num(aspect, COMIC.aspect) > 0 ? aspect : COMIC.aspect;
  const panels = page.panels.map((panel, i) => {
    const tl = time - panel.at;
    const landed = m <= 0 || tl >= 0;
    if (!landed) return { landed, scale: 1, turn: 0, flash: 0, inner: inner(panel, 0, 0) };
    const k = back(tl / COMIC.pop.time);
    const flash = tl < COMIC.pop.flash ? 1 - tl / COMIC.pop.flash : 0;
    return {
      landed,
      scale: 1 + (lerp(COMIC.pop.from, 1, k) - 1) * m,
      turn: (1 - k) * COMIC.pop.turn * (i % 2 ? 1 : -1) * m,
      flash: m <= 0 ? 0 : flash * m,
      inner: inner(panel, tl, m),
    };
  });
  return { t: time, view: camera(page, time, m, ratio), panels, whole: whole(page, time, m) };
}

// The comic as it opens: at 0 and, with motion still, whole already.
export function openComic(page, { then = null, list = null, motion = 1 } = {}) {
  const index = Array.isArray(list) ? Math.max(0, list.indexOf(page.id)) : 0;
  return { id: page.id, t: 0, then, list: Array.isArray(list) ? list : null, index, whole: whole(page, 0, motion) };
}

// The comic `dt` seconds on, as a new one: its clock moved and `whole` kept. The clock is held where the page ends, since a page that is
// not left stands there.
export function stepComic(comic, page, dt, motion) {
  const t = Math.min(comic.t + Math.max(0, dt), page.length);
  return { ...comic, t, whole: whole(page, t, motion) };
}

// The comic with the page whole at once: its clock moved to the second the page is whole.
export function skipToWhole(comic, page, motion) {
  const t = Math.max(comic.t, wholeAt(page, motion));
  return { ...comic, t, whole: true };
}

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const PRESS = new Set(['Enter', 'NumpadEnter', 'Space']);

// A press that goes on: the page whole at once while panels are still to come, and leaving once it is whole.
const onward = (comic) => (comic.whole ? 'leave' : 'whole');

// The gallery turned by `by`, as what is asked for, or null at either end and where there is no gallery.
function turned(comic, by) {
  if (!Array.isArray(comic.list)) return null;
  const at = Number.isInteger(comic.index) ? comic.index : 0;
  const next = at + by;
  return next < 0 || next >= comic.list.length ? null : { comic: { id: comic.list[next], index: next } };
}

// Whether the comic is still holding its first moments, when no press answers. The gallery has none: it is opened by a press of its own (T, RB or the STORY
// plate), and turning it with arrow after arrow, or leaving it at once, is what its player means.
const guarded = (comic) => !Array.isArray(comic.list) && !(comic.t >= COMIC.guard);

// What a freshly pressed key asks for while the comic is open, or null. It changes nothing. Nothing answers in the first `COMIC.guard`
// seconds. R, P, Q and the controls of play are nothing here; M and F are as everywhere.
export function comicKey(comic, code) {
  if (guarded(comic)) return null;
  if (PRESS.has(code)) return onward(comic);
  if (code === 'Escape') return 'leave';
  if (code === 'KeyM') return 'mute';
  if (code === 'KeyF') return 'fullscreen';
  if (LEFT.has(code)) return turned(comic, -1);
  if (RIGHT.has(code)) return turned(comic, 1);
  return null;
}

// The same for a pad's button, by its name: A goes on, B leaves, the d-pad turns the gallery, and the rest are nothing.
export function comicPad(comic, button) {
  if (guarded(comic)) return null;
  if (button === 'a') return onward(comic);
  if (button === 'b') return 'leave';
  if (button === 'left') return turned(comic, -1);
  if (button === 'right') return turned(comic, 1);
  return null;
}

// What a touch asks for while the comic is open: the SKIP plate leaves, a tap on the page is a press of Enter, and anything else is nothing.
export function comicTouch(comic, on) {
  if (guarded(comic)) return null;
  const c = on && typeof on === 'object' ? on.comic : undefined;
  if (c === 'skip') return 'leave';
  if (c === 'page') return onward(comic);
  // An arrow plate of the gallery: `{ turn: -1 }` back, `{ turn: 1 }` on.
  if (c && typeof c === 'object' && (c.turn === -1 || c.turn === 1)) return turned(comic, c.turn);
  if (on === 'mute') return 'mute';
  if (on === 'full') return 'fullscreen';
  return null;
}

const trace = (ctx, pts) => {
  ctx.beginPath();
  pts.forEach(([x, y], n) => (n ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
};

// Draws the comic at `t` on a 2D context of `screen` pixels (`{ w, h }`): the table, then each landed panel, the painting `image` cut to its
// frame. The painting is drawn at the page's own size whatever the image's, once for each panel landed. A null image draws the table alone.
export function drawComic(ctx, image, page, t, motion, screen) {
  const { w: SW, h: SH } = screen;
  const st = stage(page, t, motion, SW / SH);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  const T = COMIC.table;
  const u = SW / 1920;
  ctx.fillStyle = T.ground;
  ctx.fillRect(0, 0, SW, SH);
  ctx.fillStyle = T.dot;
  const pitch = T.pitch * u;
  const size = T.size * u;
  for (let y = 0, row = 0; y < SH + pitch; y += pitch, row++) for (let x = row % 2 ? pitch / 2 : 0; x < SW + pitch; x += pitch) ctx.fillRect(x - size / 2, y - size / 2, size, size);
  const z = SW / st.view.w;
  ctx.translate(SW / 2, SH / 2);
  ctx.scale(z, z);
  ctx.translate(-st.view.cx, -st.view.cy);
  const E = COMIC.edge;
  page.panels.forEach((panel, i) => {
    const s = st.panels[i];
    if (!s.landed) return;
    const [x0, y0, x1, y1] = boxOf(panel.poly);
    const mx = (x0 + x1) / 2;
    const my = (y0 + y1) / 2;
    ctx.save();
    ctx.translate(mx, my);
    ctx.scale(s.scale, s.scale);
    ctx.rotate(s.turn);
    ctx.translate(-mx, -my);
    // Its shadow, its white edge, the picture moving inside, its flash, its ink line.
    ctx.save();
    ctx.translate(E.shadowX, E.shadowY);
    trace(ctx, panel.poly);
    ctx.fillStyle = E.shadow;
    ctx.fill();
    ctx.restore();
    trace(ctx, panel.poly);
    ctx.lineJoin = 'miter';
    ctx.lineWidth = E.whiteWidth;
    ctx.strokeStyle = E.white;
    ctx.stroke();
    ctx.save();
    trace(ctx, panel.poly);
    ctx.clip();
    const m = s.inner;
    ctx.translate(m.fx, m.fy);
    ctx.scale(m.s, m.s);
    ctx.translate(-m.fx + m.dx, -m.fy + m.dy);
    if (image) ctx.drawImage(image, 0, 0, page.size.w, page.size.h);
    ctx.restore();
    if (s.flash > 0) {
      trace(ctx, panel.poly);
      ctx.fillStyle = `rgba(244,244,244,${s.flash.toFixed(3)})`;
      ctx.fill();
    }
    trace(ctx, panel.poly);
    ctx.lineWidth = E.inkWidth;
    ctx.strokeStyle = E.ink;
    ctx.stroke();
    ctx.restore();
  });
}
