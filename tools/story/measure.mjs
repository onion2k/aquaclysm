// Measures a painted comic page (plans/story.md, part 4, "Adding a page"): finds its white gutters and prints the four `panels` polygons in the
// painting's pixels, in reading order, as text to paste into `PAGES` (src/story.js). Read by hand, since a person paints the page and a person
// pastes the numbers; `--check` holds the tool to the pages already in the table.
//
//   node tools/story/measure.mjs art/story/<id>.webp   one painted page, by its path
//   node tools/story/measure.mjs --page <id>           one page of PAGES, by its id
//   node tools/story/measure.mjs --all                 every page of PAGES
//   node tools/story/measure.mjs --check               every page of PAGES, and exit 1 unless each measured corner is within BAR (2) pixels of the table's
//   node tools/story/measure.mjs ... --offset <n>      moves every vertical gutter edge n pixels (a bug put back, to see --check fail)
//
// The page is read as a two-by-two: a white border round it, one white gutter across it (which may slope) and one down each half (which may slant,
// differently in the top and the bottom). Each gutter's two edges are lines found by a RANSAC-style fit over the white runs of the right width, so
// foam or a highlight that is white beside a gutter does not move them. A gutter that is bent (coldstore's) is not fitted by one line: the tool says
// so, names the segments it did find, and prints only the corners that do not depend on the bend; a polygon it cannot make is left out, never guessed.
// Writes the polygons drawn over the page to tmp/story/<id>-measured.png, to be looked at. Needs ffmpeg and ffprobe on the path (Homebrew's 7.0.1
// here), which the game and every other tool but the film's do not. No GPU, no page; about a second a page.
import '../steady.mjs';
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAGES } from '../../src/story.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const BAR = 2; // pixels: the plan's bar, a measured corner against the table's
const WHITE = 200; // a pixel is paper when every channel is over this: a gutter's edge pixel is part paper and part ink (236, 244, 231 is paper)
const TOL = 1.5; // pixels: how far a point may lie from a line and be on it
const GUTTER = { min: 7, max: 30 }; // pixels: how wide a white run may be and be a gutter
const MATCH = 20; // pixels: a table corner is matched to a measured one no further off than this when the polygon has more than four corners

// --- Reading the picture. ---
export const decode = (file) => {
  const probe = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file], {
    encoding: 'utf8',
  });
  if (probe.status !== 0) throw new Error(`ffprobe could not read ${file}: ${probe.stderr}`);
  const [w, h] = probe.stdout.trim().split(',').map(Number);
  const out = spawnSync('ffmpeg', ['-loglevel', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 28 });
  if (out.status !== 0 || out.stdout.length !== w * h * 3) throw new Error(`ffmpeg could not decode ${file}`);
  return { w, h, raw: out.stdout };
};

// --- Lines. `v = a * u + b`. ---
const lsq = (ps) => {
  const n = ps.length;
  const mu = ps.reduce((s, p) => s + p[0], 0) / n;
  const mv = ps.reduce((s, p) => s + p[1], 0) / n;
  const d = ps.reduce((s, p) => s + (p[0] - mu) ** 2, 0) || 1;
  const a = ps.reduce((s, p) => s + (p[0] - mu) * (p[1] - mv), 0) / d;
  return { a, b: mv - a * mu };
};
const at = (l, u) => l.a * u + l.b;

// The line most points lie on: every pair of points at least `apart` apart in u proposes one, the one with most points within TOL wins, and it is then
// refitted by least squares over its points, trimmed twice. `points` are [u, v]. null where there are fewer than `least` points on any line.
export const ransac = (points, apart, least) => {
  const pts = points.length > 400 ? points.filter((_, i) => i % Math.ceil(points.length / 400) === 0) : points;
  let best = null;
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      if (Math.abs(pts[i][0] - pts[j][0]) < apart) continue;
      const a = (pts[j][1] - pts[i][1]) / (pts[j][0] - pts[i][0]);
      const l = { a, b: pts[i][1] - a * pts[i][0] };
      let n = 0;
      for (const p of pts) if (Math.abs(p[1] - at(l, p[0])) < TOL) n++;
      if (!best || n > best.n) best = { l, n };
    }
  }
  if (!best) return null;
  let on = points.filter((p) => Math.abs(p[1] - at(best.l, p[0])) < TOL);
  let l = lsq(on);
  for (let k = 0; k < 3 && on.length > 8; k++) {
    on = points.filter((p) => Math.abs(p[1] - at(l, p[0])) < TOL);
    l = lsq(on);
  }
  // A line that is straight to within a pixel and a half over its points is taken as square to the page, at the middle of where it was seen:
  // a slope of 0.002 a pixel is the paint's wobble, and it moved a corner two pixels at the far end of a gutter.
  const uses = on.map((p) => p[0]);
  if (Math.abs(l.a) * (Math.max(...uses) - Math.min(...uses)) < 1.5) l = { a: 0, b: on.map((p) => p[1]).sort((x, y) => x - y)[on.length >> 1] };
  return on.length < least ? null : { line: l, on, n: on.length, from: Math.min(...uses), to: Math.max(...uses) };
};

// The white runs along one line of pixels.
const runs = (get, from, to) => {
  const out = [];
  let s = null;
  for (let i = from; i <= to; i++) {
    const v = i < to && get(i);
    if (v && s === null) s = i;
    if (!v && s !== null) {
      if (i - s >= GUTTER.min && i - s <= GUTTER.max) out.push([s, i]);
      s = null;
    }
  }
  return out;
};

// --- Measuring a page. ---
// Returns { w, h, border: { L, T, R, B }, across: {...}, down: { upper, lower }, notes: [what could not be fitted], polys: [poly | null x4], corners }.
export const measure = (img, { offset = 0 } = {}) => {
  const { w, h, raw } = img;
  const white = (x, y) =>
    x >= 0 && y >= 0 && x < w && y < h && raw[(y * w + x) * 3] > WHITE && raw[(y * w + x) * 3 + 1] > WHITE && raw[(y * w + x) * 3 + 2] > WHITE;
  const notes = [];
  const median = (v) => v.sort((a, b) => a - b)[v.length >> 1];
  const edge = (get, along) => {
    const v = [];
    for (let k = Math.round(along * 0.1); k < along * 0.9; k += 37) {
      let c = 0;
      while (c < 60 && get(c, k)) c++;
      v.push(c);
    }
    return median(v);
  };
  const border = {
    L: edge((c, k) => white(c, k), h),
    T: edge((c, k) => white(k, c), w),
    R: w - edge((c, k) => white(w - 1 - c, k), h),
    B: h - edge((c, k) => white(k, h - 1 - c), w),
  };
  if (!(border.L > 0 && border.T > 0 && border.R < w && border.B < h)) notes.push('no white border was found on every side');

  // The gutter across: in each column, the one white run of gutter width in the middle half of the page's height.
  const topPts = [];
  const botPts = [];
  for (let x = border.L + 6; x < border.R - 6; x += 3) {
    const rs = runs((y) => white(x, y), Math.round(h * 0.25), Math.round(h * 0.75));
    if (rs.length === 1) {
      topPts.push([x, rs[0][0]]);
      botPts.push([x, rs[0][1]]);
    }
  }
  const span = border.R - border.L;
  let across = null;
  const top = ransac(topPts, span * 0.25, 20);
  if (!top) notes.push('no gutter across the page was found');
  else if (top.n < 0.85 * topPts.length || top.to - top.from < 0.85 * span) {
    // Bent: name the segment found, and the rest it could not fit.
    const rest = topPts.filter((p) => Math.abs(p[1] - at(top.line, p[0])) >= TOL);
    const second = ransac(rest, Math.min(span * 0.1, 60), 12);
    notes.push(
      `the gutter across is bent: one line fits x ${top.from} to ${top.to} (y = ${top.line.a.toFixed(4)} x + ${top.line.b.toFixed(1)}, ${top.n} of ${topPts.length} columns)` +
        (second
          ? `, another x ${second.from} to ${second.to} (y = ${second.line.a.toFixed(4)} x + ${second.line.b.toFixed(1)}, ${second.n} columns)`
          : ', and nothing else fits a line') +
        '; the corners where the gutters meet are not guessed',
    );
    across = { bent: true, top, second };
  } else {
    const bot = ransac(
      botPts.filter((p) => Math.abs(topPts.find((q) => q[0] === p[0])[1] - at(top.line, p[0])) < TOL),
      span * 0.25,
      20,
    );
    across = { bent: false, top: top.line, bot: bot.line, n: top.n, of: topPts.length };
  }

  // The gutter down each half: in each row, the white runs of gutter width over the middle 70% of the width.
  const down = {};
  const ys =
    across && !across.bent
      ? [at(across.top, border.L), at(across.top, border.R)]
      : across
        ? [Math.min(...topPts.map((p) => p[1])), Math.max(...topPts.map((p) => p[1]))]
        : [h / 2, h / 2];
  for (const [name, y0, y1] of [
    ['upper', border.T + 8, Math.min(...ys) - 40],
    ['lower', Math.max(...ys) + 50, border.B - 8],
  ]) {
    const ss = [];
    const ee = [];
    for (let y = Math.ceil(y0); y < y1; y += 3) {
      for (const r of runs((x) => white(x, y), Math.round(w * 0.15), Math.round(w * 0.85))) {
        ss.push([y, r[0]]);
        ee.push([y, r[1]]);
      }
    }
    const s = ransac(ss, (y1 - y0) * 0.3, 15);
    if (!s) {
      notes.push(`no gutter down the ${name} half was found`);
      continue;
    }
    // The right edge of the same gutter: ends of the rows whose start was on the line.
    const onRows = new Set(s.on.map((p) => p[0]));
    const e = ransac(
      ee.filter((p) => onRows.has(p[0])),
      (y1 - y0) * 0.3,
      15,
    );
    if (!e) notes.push(`the ${name} gutter's right edge could not be fitted`);
    else down[name] = { left: s.line, right: e.line, n: s.n, rows: Math.ceil((y1 - y0) / 3), width: median(e.on.map((p) => p[1] - at(s.line, p[0]))) };
    if (down[name] && offset) {
      down[name].left = { ...down[name].left, b: down[name].left.b + offset };
      down[name].right = { ...down[name].right, b: down[name].right.b + offset };
    }
  }

  // Corners. A vertical line x = va * y + vb meets a horizontal one y = ha * x + hb at y = (ha * vb + hb) / (1 - ha * va).
  const R = Math.round;
  const { L, T, R: Rt, B } = border;
  const vx = (v, y) => v.a * y + v.b;
  const meet = (v, hl) => {
    const y = (hl.a * v.b + hl.b) / (1 - hl.a * v.a);
    return [R(vx(v, y)), R(y)];
  };
  const polys = [null, null, null, null];
  if (across && !across.bent && down.upper && down.lower) {
    const ht = across.top;
    const hb = across.bot;
    const { upper: u, lower: l } = down;
    polys[0] = [[L, T], [R(vx(u.left, T)), T], meet(u.left, ht), [L, R(at(ht, L))]];
    polys[1] = [[R(vx(u.right, T)), T], [Rt, T], [Rt, R(at(ht, Rt))], meet(u.right, ht)];
    polys[2] = [[L, R(at(hb, L))], meet(l.left, hb), [R(vx(l.left, B)), B], [L, B]];
    polys[3] = [meet(l.right, hb), [Rt, R(at(hb, Rt))], [Rt, B], [R(vx(l.right, B)), B]];
  } else if (across && across.bent) {
    // What does not depend on the bend: the border's corners and where each gutter meets the border.
    const u = down.upper;
    const l = down.lower;
    const part = (cs) => cs; // a partial polygon is a list of corners, in order, which are only some of the polygon's
    if (u) {
      polys[0] = part([
        [L, T],
        [R(vx(u.left, T)), T],
      ]);
      polys[1] = part([
        [R(vx(u.right, T)), T],
        [Rt, T],
      ]);
    }
    if (l) {
      polys[2] = part([
        [R(vx(l.left, B)), B],
        [L, B],
      ]);
      polys[3] = part([
        [Rt, B],
        [R(vx(l.right, B)), B],
      ]);
    }
    polys.partial = true;
  }
  return { w, h, border, across, down, notes, polys };
};

// --- The picture: the polygons over the page. ---
const overlay = (img, polys, file) => {
  const { w, h } = img;
  const raw = Buffer.from(img.raw);
  const dot = (x, y) => {
    for (const dx of [0, 1])
      for (const dy of [0, 1]) if (x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h) raw.set([255, 0, 255], ((y + dy) * w + x + dx) * 3);
  };
  for (const p of polys) {
    if (!p) continue;
    const closed = p.length >= 4 ? p.concat([p[0]]) : p;
    for (let i = 0; i + 1 < closed.length; i++) {
      const [x0, y0] = closed[i];
      const [x1, y1] = closed[i + 1];
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) + 1;
      for (let k = 0; k <= n; k++) dot(Math.trunc(x0 + ((x1 - x0) * k) / n), Math.trunc(y0 + ((y1 - y0) * k) / n));
    }
    for (const [x, y] of p) for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) dot(x + a, y + b);
  }
  mkdirSync(dirname(file), { recursive: true });
  const out = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${w}x${h}`, '-i', '-', file], {
    input: raw,
    maxBuffer: 1 << 26,
  });
  if (out.status !== 0) throw new Error(`ffmpeg could not write ${file}: ${out.stderr}`);
};

// --- Text to paste. ---
const pasted = (m) =>
  m.polys
    .map((p, i) =>
      p && !m.polys.partial
        ? `      { poly: ${JSON.stringify(p)
            .replace(/,/g, ', ')
            .replace(/\], \[/g, '], [')} }, // panel ${i + 1}`
        : `      // panel ${i + 1}: not measured whole${p ? ` (corners found: ${JSON.stringify(p)})` : ''}`,
    )
    .join('\n');

// A table polygon against a measured one: [{ from, to, d }] for the corners compared, and the corners of the table's left out.
export const compare = (table, got) => {
  if (!got) return { pairs: [], left: table.length };
  if (table.length === 4 && got.length === 4)
    return { pairs: table.map((t, i) => ({ t, g: got[i], d: Math.hypot(t[0] - got[i][0], t[1] - got[i][1]) })), left: 0 };
  const pairs = [];
  for (const t of table) {
    let best = null;
    for (const g of got) {
      const d = Math.hypot(t[0] - g[0], t[1] - g[1]);
      if (d <= MATCH && (!best || d < best.d)) best = { t, g, d };
    }
    if (best) pairs.push(best);
  }
  return { pairs, left: table.length - pairs.length };
};

// --- Running. ---
const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const value = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null);
const offset = Number(value('--offset') || 0);
const valueArgs = new Set([value('--page'), value('--offset')].filter(Boolean));
const paths = args.filter((a) => !a.startsWith('--') && !valueArgs.has(a));
const check = flag('--check');

let jobs = [];
if (check || flag('--all')) jobs = PAGES.map((p) => ({ id: p.id, file: join(ROOT, p.art), page: p }));
else if (value('--page')) {
  const p = PAGES.find((q) => q.id === value('--page'));
  if (!p) {
    console.log(`FAIL no page ${value('--page')} in PAGES (${PAGES.map((q) => q.id).join(', ')})`);
    process.exit(1);
  }
  jobs = [{ id: p.id, file: join(ROOT, p.art), page: p }];
} else
  jobs = paths.map((f) => ({
    id: basename(f).replace(/\.[^.]+$/, ''),
    file: f,
    page: PAGES.find((q) => q.id === basename(f).replace(/\.[^.]+$/, '')) || null,
  }));
if (!jobs.length) {
  console.log('FAIL nothing to measure: say a path, --page <id>, --all or --check');
  process.exit(1);
}

let failed = 0;
const ok = (good, name, detail = '') => {
  if (!good) failed++;
  console.log(`${good ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

for (const job of jobs) {
  let img;
  let m;
  try {
    img = decode(job.file);
    m = measure(img, { offset });
  } catch (e) {
    ok(false, `${job.id}: read`, e.message);
    continue;
  }
  console.log(`\n${job.id}  ${img.w} by ${img.h}   border ${m.border.L}, ${m.border.T}, ${m.border.R}, ${m.border.B}`);
  if (m.across && !m.across.bent)
    console.log(
      `  across  top y = ${m.across.top.a.toFixed(4)} x + ${m.across.top.b.toFixed(1)}   bottom y = ${m.across.bot.a.toFixed(4)} x + ${m.across.bot.b.toFixed(1)}   (${m.across.n} of ${m.across.of} columns)`,
    );
  for (const [name, d] of Object.entries(m.down))
    console.log(
      `  ${name}  left x = ${d.left.a.toFixed(4)} y + ${d.left.b.toFixed(1)}   right x = ${d.right.a.toFixed(4)} y + ${d.right.b.toFixed(1)}   width ${d.width.toFixed(1)}   (${d.n} of ${d.rows} rows)`,
    );
  for (const n of m.notes) console.log(`  NOT FITTED: ${n}`);
  console.log(pasted(m));
  const picture = join(ROOT, 'tmp', 'story', `${job.id}-measured.png`);
  overlay(img, m.polys, picture);
  console.log(`  picture: ${picture}`);

  if (!check) continue;
  if (!job.page) {
    ok(false, `${job.id}: in PAGES`);
    continue;
  }
  ok(img.w === job.page.size.w && img.h === job.page.size.h, `${job.id}: the painting is the table's size`, `${img.w} by ${img.h}`);
  job.page.panels.forEach((panel, i) => {
    const c = compare(panel.poly, m.polys[i]);
    const worst = c.pairs.reduce((s, p) => Math.max(s, p.d), 0);
    const detail =
      `${c.pairs.length} of ${panel.poly.length} corners compared, worst ${worst.toFixed(2)} px` +
      c.pairs.map((p) => ` [${p.t}]~[${p.g}] ${p.d.toFixed(1)}`).join('');
    if (m.notes.some((n) => n.includes('bent'))) {
      // A bent gutter: only what could be matched is held, and what could not is said and does not fail.
      ok(
        c.pairs.length > 0 && worst <= BAR,
        `${job.id} panel ${i + 1}: the corners that do not depend on the bend are within ${BAR} px`,
        `${detail}; ${c.left} corner(s) of the table's left unmatched (bent gutter)`,
      );
    } else ok(c.pairs.length === panel.poly.length && worst <= BAR, `${job.id} panel ${i + 1}: every corner within ${BAR} px`, detail);
  });
}

console.log(failed ? `\n${failed} FAILED` : '\nall ok');
process.exit(failed ? 1 : 0);
