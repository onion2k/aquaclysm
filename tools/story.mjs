// Holds the story's rules (plans/story.md, part 1), in Node, with no page and no GPU: that the table of pages is sound (ids, the level each
// plays before or after, its painting on disk at the size it says, 500,000 bytes or less and 16:9, its panels inside it and in order), that a
// seen record read back as if anyone wrote it is always well formed and costs nothing when storage is refused, which page plays when, that the
// staging (`stage`) puts the camera inside the page, lands every panel on its beat, finishes on the whole page, is still with motion still
// and moves half as much with half the motion, that the painting never shows beyond its frame while it moves, that `drawComic` draws once
// for each panel landed and throws nothing at any moment, any motion or any screen, and what each key, pad button and touch means.
//
// and, in the shell (`tell` and `untell`, plans/story.md part 2), that a page is told over the title and the cleared screen and nowhere else, never over the
// settings, the help or another page, and that while it is up every key, pad button and touch is its own.
//
//   node tools/story.mjs               the checks, a few seconds, Node alone
//
// It exits non-zero when anything fails, and a check that found nothing to check fails.
import './steady.mjs';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PAGES, STORY, cleanStory, galleryOf, loadStory, noteSeen, pageFor, pageOnward } from '../src/story.js';
import { COMIC, HOWS, boxOf, comicKey, comicPad, comicTouch, drawComic, finished, openComic, skipToWhole, stage, stepComic, whole, wholeAt } from '../src/comic.js';
import { EVERY } from '../src/levels/index.js';
import { createShell } from '../src/shell.js';

const root = fileURLToPath(new URL('..', import.meta.url));
let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const finite = (v) => (typeof v === 'number' ? Number.isFinite(v) : v && typeof v === 'object' ? Object.values(v).every(finite) : true);
const fixed = (v) => Number(v.toFixed(3));
const MOTIONS = [1, 0.5, 0];

// The size of a WebP from its header, whichever of its three kinds it is: `{ w, h }`, or null where it is none of them.
export function webpSize(bytes) {
  if (bytes.length < 30 || bytes.toString('latin1', 0, 4) !== 'RIFF' || bytes.toString('latin1', 8, 12) !== 'WEBP') return null;
  const kind = bytes.toString('latin1', 12, 16);
  if (kind === 'VP8X') return { w: 1 + bytes.readUIntLE(24, 3), h: 1 + bytes.readUIntLE(27, 3) };
  if (kind === 'VP8L' && bytes[20] === 0x2f) {
    const bits = bytes.readUInt32LE(21);
    return { w: 1 + (bits & 0x3fff), h: 1 + ((bits >>> 14) & 0x3fff) };
  }
  if (kind === 'VP8 ' && bytes[23] === 0x9d && bytes[24] === 0x01 && bytes[25] === 0x2a) return { w: bytes.readUInt16LE(26) & 0x3fff, h: bytes.readUInt16LE(28) & 0x3fff };
  return null;
}

// A 2D context that writes nothing: it counts the calls, and notes any number it was handed that is not finite.
function recorder() {
  const calls = {};
  const bad = [];
  const props = {};
  const ctx = new Proxy(props, {
    get(target, name) {
      if (name in target) return target[name];
      return (...args) => {
        calls[name] = (calls[name] ?? 0) + 1;
        for (const a of args) if (typeof a === 'number' && !Number.isFinite(a)) bad.push(`${String(name)}(${args.join(', ')})`);
      };
    },
    set(target, name, v) {
      target[name] = v;
      return true;
    },
  });
  return { ctx, calls, bad };
}

// A store that keeps what it is given, or one that throws.
const madeStore = (initial = null) => ({
  data: initial,
  getItem(k) {
    return k === STORY.key ? this.data : null;
  },
  setItem(k, v) {
    if (k === STORY.key) this.data = v;
  },
});
const refusingStore = { getItem: () => { throw new Error('refused'); }, setItem: () => { throw new Error('refused'); } };

const times = (to, step) => Array.from({ length: Math.round(to / step) + 1 }, (_, i) => i * step);
const lengthOf = (page) => page.length + 1;
const clean = (r) => r && r.v === 1 && Array.isArray(r.seen) && r.seen.length <= STORY.most && new Set(r.seen).size === r.seen.length && r.seen.every((id) => STORY.name.test(id));

console.log('-- the table of pages');
{
  const ids = PAGES.map((p) => p.id);
  const levels = new Set(EVERY.map((l) => l.id));
  check('there are pages to hold', PAGES.length >= 1, `${PAGES.length} pages`);
  check('every id is well formed and none is used twice', ids.every((id) => STORY.name.test(id)) && new Set(ids).size === ids.length, ids.join(', '));
  const bad = PAGES.filter((p) => (typeof p.before === 'string') === (typeof p.after === 'string'));
  check('each page says exactly one of before and after', bad.length === 0, bad.map((p) => p.id).join(', ') || 'one each');
  const missing = PAGES.filter((p) => !levels.has(p.before ?? p.after));
  check('the level each names is in the registry', missing.length === 0, PAGES.map((p) => `${p.id} ${p.before ? 'before' : 'after'} ${p.before ?? p.after}`).join(', '));
}

{
  const want = [['arrival', 'before', 'one'], ['coldstore', 'before', 'two'], ['undertow', 'before', 'four'], ['spillway', 'before', 'six'], ['greenhouse', 'before', 'nine'], ['glacier', 'before', 'eleven'], ['hoist', 'before', 'fourteen'], ['summit', 'before', 'seventeen'], ['ending', 'after', 'seventeen']];
  const got = PAGES.map((p) => [p.id, p.before ? 'before' : 'after', p.before ?? p.after]);
  check('the nine pages of the plan are in the table, in its order, each at its moment', same(got, want), got.map((g) => g.join(' ')).join(', '));
  check('each has four panels, beats 0.3, 3.6, 6.9 and 10.2, and pulls back at 13.3 and ends at 17.2', PAGES.every((p) => p.panels.length === 4 && same(p.panels.map((q) => q.at), [0.3, 3.6, 6.9, 10.2]) && p.back === 13.3 && p.length === 17.2));
}

console.log('-- the paintings');
for (const page of PAGES) {
  const file = root + page.art;
  const there = existsSync(file);
  check(`${page.id}: its painting is on disk`, there, page.art);
  if (!there) continue;
  const bytes = readFileSync(file);
  const size = webpSize(bytes);
  check(`${page.id}: no more than 500,000 bytes`, statSync(file).size <= 500000, `${statSync(file).size} bytes`);
  check(`${page.id}: the size its entry says`, !!size && size.w === page.size.w && size.h === page.size.h, `file ${size ? `${size.w} by ${size.h}` : 'not a WebP'}, entry ${page.size.w} by ${page.size.h}`);
  const ratio = page.size.w / page.size.h;
  check(`${page.id}: 16:9 within one per cent`, Math.abs(ratio / (16 / 9) - 1) <= 0.01, ratio.toFixed(4));
}

console.log('-- the panels');
for (const page of PAGES) {
  const { w, h } = page.size;
  const boxes = page.panels.map((p) => boxOf(p.poly));
  const ats = page.panels.map((p) => p.at);
  check(`${page.id}: there are panels`, page.panels.length >= 1, `${page.panels.length}`);
  const outside = page.panels.filter((p) => p.poly.length < 3 || !p.poly.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y) && x >= 0 && y >= 0 && x <= w && y <= h));
  check(`${page.id}: every polygon has three points or more and lies inside the page`, outside.length === 0, `${page.panels.map((p) => p.poly.length).join(', ')} points`);
  // Whether a point is inside a polygon (even-odd). The gutters may slant, so two panels' boxes may overlap where the panels do not.
  const inside = (poly, x, y) => poly.reduce((acc, [x1, y1], n) => {
    const [x2, y2] = poly[(n + 1) % poly.length];
    return y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !acc : acc;
  }, false);
  const overlap = [];
  for (let x = 0; x < w; x += 8) for (let y = 0; y < h; y += 8) {
    const in_ = page.panels.map((p, i) => (inside(p.poly, x, y) ? i : -1)).filter((i) => i >= 0);
    if (in_.length > 1) overlap.push(`${in_.join(' and ')} at ${x}, ${y}`);
  }
  check(`${page.id}: no two panels overlap (a point of the page in two)`, overlap.length === 0, overlap.slice(0, 3).join(', ') || `${boxes.length} panels, sampled every 8 pixels`);
  check(`${page.id}: the beats ascend`, ats.every((a, i) => Number.isFinite(a) && a >= 0 && (i === 0 || a > ats[i - 1])), ats.join(', '));
  const landed = Math.max(...ats) + COMIC.pop.time;
  check(`${page.id}: the pull back is after the last panel has landed`, page.back >= landed, `back ${page.back}, last lands by ${fixed(landed)}`);
  check(`${page.id}: the length is after the pull back`, page.length > page.back + COMIC.pull, `length ${page.length}, whole at ${fixed(page.back + COMIC.pull)}`);
  const bad = page.panels.filter((p, i) => !HOWS.includes(p.inside?.how) || !(p.inside.focus?.[0] > boxes[i][0] && p.inside.focus[0] < boxes[i][2] && p.inside.focus[1] > boxes[i][1] && p.inside.focus[1] < boxes[i][3]));
  check(`${page.id}: each panel has one of the four motions and a focus inside its box`, bad.length === 0, page.panels.map((p) => p.inside?.how).join(', '));
}

console.log('-- the record of pages seen');
{
  const rubbish = [null, undefined, 'seen', 7, ['arrival'], {}, { v: 1 }, { v: 2, seen: ['arrival'] }, { v: 1, seen: 'arrival' }, { v: 1, seen: { 0: 'arrival' } }, { v: 1, seen: [1, 2, null, {}] }, { v: 1, seen: ['Bad Id', '', 'x'.repeat(25), 'a b'] }];
  const gave = rubbish.map(cleanStory);
  check('rubbish gives a well-formed record and no page seen', gave.every(clean) && gave.every((r) => r.seen.length === 0), `${rubbish.length} kinds of rubbish`);
  const dup = cleanStory({ v: 1, seen: ['arrival', 'arrival', 'ending', 7, 'arrival'] });
  check('a list keeps its well-formed ids once each, in order', same(dup.seen, ['arrival', 'ending']), dup.seen.join(', '));
  const many = cleanStory({ v: 1, seen: Array.from({ length: 1000 }, (_, i) => `page-${i}`) });
  check('a thousand ids are held to the most there may be', clean(many) && many.seen.length === STORY.most, `${many.seen.length} of 1000`);
  const store = madeStore();
  const after = noteSeen([], 'arrival', store);
  check('a seen id is kept through a store and read back', same(after, ['arrival']) && same(loadStory(store).seen, ['arrival']), store.data);
  check('seen twice is seen once, and writes nothing', same(noteSeen(after, 'arrival', store), ['arrival']) && store.data === JSON.stringify({ v: 1, seen: ['arrival'] }));
  check('a second id is added after the first', same(noteSeen(after, 'ending', store), ['arrival', 'ending']) && same(loadStory(store).seen, ['arrival', 'ending']));
  check('an id that is none is not noted', same(noteSeen(['arrival'], 'Not An Id', madeStore()), ['arrival']) && same(noteSeen(['arrival'], 7, madeStore()), ['arrival']));
  check('a null store costs nothing: the list is given back and the load is empty', same(noteSeen([], 'arrival', null), ['arrival']) && same(loadStory(null).seen, []) && same(loadStory(undefined).seen, []));
  let threw = null;
  let got;
  try {
    got = [noteSeen(['x'], 'arrival', refusingStore), loadStory(refusingStore)];
  } catch (e) {
    threw = e;
  }
  check('a store that throws costs the write alone', !threw && same(got?.[0], ['x', 'arrival']) && same(got?.[1].seen, []), threw?.message);
  check('text that is not JSON, or too long, reads as none seen', same(loadStory(madeStore('{nope')).seen, []) && same(loadStory(madeStore(JSON.stringify({ v: 1, seen: ['arrival'], pad: 'x'.repeat(STORY.longest) }))).seen, []));
  const src = ['src/story.js', 'src/comic.js'].map((f) => [f, readFileSync(root + f, 'utf8').split('\n').filter((l) => !/^\s*\/\//.test(l)).map((l) => l.replace(/\s\/\/.*$/, '')).join('\n')]);
  const globals = src.flatMap(([f, text]) => (text.match(/\b(?:document|window|localStorage|globalThis|requestAnimationFrame|performance|Date\.now|Math\.random|new Image)\b/g) ?? []).map((g) => `${f}: ${g}`));
  check('neither module reads a browser global, a clock or chance', globals.length === 0, globals.join(', ') || 'story.js, comic.js');
}

console.log('-- which page plays when');
{
  check('arrival plays before level one', pageFor('before', 'one', [])?.id === 'arrival');
  check('and not after it, nor before another level; the others are each at their level', pageFor('after', 'one', []) === null && pageFor('after', 'two', []) === null && pageFor('before', 'two', [])?.id === 'coldstore' && pageFor('before', 'eleven', [])?.id === 'glacier' && pageFor('after', 'eleven', []) === null && pageFor('before', 'seventeen', [])?.id === 'summit' && pageFor('after', 'one', []) === null);
  check('and not once it is seen', pageFor('before', 'one', ['arrival']) === null && pageFor('before', 'one', ['ending', 'arrival']) === null);
  check('a moment that is none, and a record that is none, are read as nothing seen', pageFor('during', 'one', []) === null && pageFor('before', 'one', null)?.id === 'arrival');
  const made = [{ id: 'a', before: 'one' }, { id: 'b', after: 'one' }, { id: 'c', after: 'two' }];
  check('a made-up table: the one for the moment and the level, and the next once it is seen', pageFor('after', 'one', [], made)?.id === 'b' && pageFor('after', 'two', [], made)?.id === 'c' && pageFor('after', 'two', ['c'], made) === null && pageFor('before', 'one', ['b'], made)?.id === 'a');
}

{
  // The order when a level is left by NEXT: its own after page first, then the next level's before page.
  const made = [{ id: 'a', before: 'one' }, { id: 'b', after: 'one' }, { id: 'c', before: 'two' }, { id: 'd', after: 'two' }, { id: 'e', before: 'four' }];
  check('onward: the level\'s after page comes first, and then the next level\'s before page', pageOnward('one', 'two', [], made)?.id === 'b' && pageOnward('one', 'two', ['b'], made)?.id === 'c' && pageOnward('one', 'two', ['b', 'c'], made) === null);
  check('onward: with no after page the next level\'s before page plays at once, as it would from the title', pageOnward('three', 'four', [], made)?.id === 'e' && pageOnward('three', 'four', ['e'], made) === null);
  check('onward: nothing where there is none, no next level, or all are seen', pageOnward('three', 'five', [], made) === null && pageOnward('three', null, [], made) === null && pageOnward('two', null, [], made)?.id === 'd' && pageOnward('two', undefined, ['d'], made) === null);
  check('onward, with the real table: sixteen to seventeen plays summit, one to two plays coldstore, five to six spillway, and seventeen has none to go on to', pageOnward('sixteen', 'seventeen', [])?.id === 'summit' && pageOnward('one', 'two', ['arrival'])?.id === 'coldstore' && pageOnward('two', 'three', []) === null && pageOnward('five', 'six', [])?.id === 'spillway' && pageOnward('six', 'seven', []) === null && pageOnward('seventeen', null, [])?.id === 'ending' && pageOnward('sixteen', 'seventeen', ['summit']) === null);
  check('and the three pages of the gaps: three to four plays undertow, eight to nine greenhouse, thirteen to fourteen hoist, each once', pageOnward('three', 'four', [])?.id === 'undertow' && pageOnward('eight', 'nine', [])?.id === 'greenhouse' && pageOnward('thirteen', 'fourteen', [])?.id === 'hoist' && pageOnward('three', 'four', ['undertow']) === null && pageFor('before', 'nine', ['greenhouse']) === null && pageFor('before', 'fourteen', [])?.id === 'hoist');
  check('and the three pages of the gaps: three to four plays undertow, eight to nine greenhouse, thirteen to fourteen hoist, each once', pageOnward('three', 'four', [])?.id === 'undertow' && pageOnward('eight', 'nine', [])?.id === 'greenhouse' && pageOnward('thirteen', 'fourteen', [])?.id === 'hoist' && pageOnward('three', 'four', ['undertow']) === null && pageFor('before', 'nine', ['greenhouse']) === null && pageFor('before', 'fourteen', [])?.id === 'hoist');
  check('menu: only the level\'s after page (the ending after seventeen), never a before page', pageFor('after', 'seventeen', [])?.id === 'ending' && pageFor('after', 'two', []) === null && pageFor('after', 'sixteen', []) === null && pageFor('after', 'six', []) === null && pageFor('after', 'eleven', []) === null);
  const seen = ['ending', 'arrival', 'junk', 'glacier'];
  check('the gallery is the pages seen in the table\'s order, with an id that is no page left out', same(galleryOf(seen), ['arrival', 'glacier', 'ending']) && same(galleryOf([]), []) && same(galleryOf(null), []) && same(galleryOf(['summit', 'coldstore'], made), []) );
}

console.log('-- the staging');
for (const page of PAGES) {
  const { w: PW, h: PH } = page.size;
  const ts = times(lengthOf(page), 0.05);
  const slack = PW * 0.05;
  const bounds = [];
  let moved = false;
  for (const aspect of [16 / 9, 3 / 2, 844 / 390, 1]) {
    const wholeW = stage(page, 0, 0, aspect).view.w;
    for (const t of ts) {
      const v = stage(page, t, 1, aspect).view;
      if (v.cx < -slack || v.cx > PW + slack || v.cy < -slack || v.cy > PH + slack || !(v.w > 0) || v.w > wholeW * 1.02) bounds.push(`${aspect.toFixed(2)} at ${fixed(t)}: ${fixed(v.cx)}, ${fixed(v.cy)}, ${fixed(v.w)}`);
      if (Math.abs(v.cx - PW / 2) > 5) moved = true;
    }
  }
  check(`${page.id}: with motion the view is inside the page and a margin at every sampled time, at four screens' shapes`, bounds.length === 0 && moved, bounds.slice(0, 3).join('; ') || `${ts.length} times, the camera went from panel to panel`);
  {
    const ends = [16 / 9, 3 / 2, 844 / 390, 1].map((aspect) => {
      const s = stage(page, page.length, 1, aspect);
      const half = s.view.w / 2;
      const halfH = half / aspect;
      return s.panels.every((p) => p.landed) && s.view.cx - half <= 0 && s.view.cx + half >= PW && s.view.cy - halfH <= 0 && s.view.cy + halfH >= PH;
    });
    check(`${page.id}: at its length every panel has landed and the whole page is in view, at four screens' shapes`, ends.every(Boolean), ends.join(', '));
  }
  const early = [];
  const late = [];
  for (const t of ts) {
    const s = stage(page, t, 1);
    s.panels.forEach((p, i) => {
      const at = page.panels[i].at;
      if (t < at && p.landed) early.push(`panel ${i} at ${fixed(t)}`);
      if (t >= at && !p.landed) late.push(`panel ${i} at ${fixed(t)}`);
    });
  }
  check(`${page.id}: no panel has landed before its beat and each has by it`, early.length === 0 && late.length === 0, early.concat(late).slice(0, 3).join('; ') || `${page.panels.length} panels, ${ts.length} times`);
  const wa = wholeAt(page, 1);
  check(`${page.id}: the page is whole from the pull back's end and not before`, whole(page, wa, 1) && !whole(page, wa - 0.05, 1) && whole(page, page.length, 1) && !whole(page, 0, 1) && wa === page.back + COMIC.pull && stage(page, wa, 1).whole && !stage(page, 0, 1).whole);
  {
    const bad = [];
    for (const t of [0, 0.1, 5, page.length, 99]) {
      const s = stage(page, t, 0);
      const w0 = stage(page, 0, 0).view;
      s.panels.forEach((p, i) => {
        if (!p.landed || p.flash !== 0 || p.scale !== 1 || p.turn !== 0 || p.inner.s !== 1 || p.inner.dx !== 0 || p.inner.dy !== 0) bad.push(`panel ${i} at ${t}`);
      });
      if (!same(s.view, w0) || !s.whole || s.view.cx !== PW / 2 || s.view.cy !== PH / 2) bad.push(`view at ${t}`);
    }
    const w = stage(page, 0, 0).view;
    const covers = w.cx - w.w / 2 <= 0 && w.cx + w.w / 2 >= PW && w.cy - (w.w / COMIC.aspect) / 2 <= 0 && w.cy + (w.w / COMIC.aspect) / 2 >= PH;
    check(`${page.id}: with motion still every panel is present at 0 with no pop, flash or slide, and the view is the whole page`, bad.length === 0 && covers && whole(page, 0, 0), bad.slice(0, 3).join('; ') || `${page.panels.length} panels, whole page in view`);
  }
  {
    // What a half of the motion may move: every pop, turn, flash, shake, push and slide is no more than half of what the whole of it moves.
    const dev = (s) => s.panels.map((p) => [Math.abs(p.scale - 1), Math.abs(p.turn), p.flash, Math.abs(p.inner.s - 1), Math.abs(p.inner.dx), Math.abs(p.inner.dy)]);
    const worst = { pop: 0, turn: 0, flash: 0, s: 0, dx: 0, dy: 0 };
    const bad = [];
    for (const t of times(lengthOf(page), 0.02)) {
      const a = dev(stage(page, t, 1));
      const b = dev(stage(page, t, 0.5));
      a.forEach((row, i) =>
        row.forEach((v, k) => {
          const name = Object.keys(worst)[k];
          worst[name] = Math.max(worst[name], v);
          if (b[i][k] > v / 2 + 1e-9) bad.push(`${name} of panel ${i} at ${fixed(t)}: ${fixed(b[i][k])} against ${fixed(v)}`);
        })
      );
    }
    check(`${page.id}: with half the motion every pop, turn, flash and shake is no more than half of the whole motion's, at 0.02 s`, bad.length === 0 && Object.values(worst).every((v) => v > 0), bad.slice(0, 2).join('; ') || Object.entries(worst).map(([k, v]) => `${k} ${fixed(v)}`).join(', '));
  }
  {
    const bad = [];
    let n = 0;
    for (const m of [1, 0.5, 0, 0.25, 1.5, -1]) for (const aspect of [16 / 9, 0.5, 3]) for (const t of times(lengthOf(page), 0.1).concat([-1, 1e6])) {
      n++;
      if (!finite(stage(page, t, m, aspect))) bad.push(`motion ${m}, aspect ${aspect}, t ${t}`);
    }
    check(`${page.id}: every number the staging gives is finite, from 0 to a second past the length`, bad.length === 0, bad.slice(0, 3).join('; ') || `${n} stages`);
  }
  {
    // The painting must cover the frame as it moves: the part of the page that is in view in a panel's frame never reaches past the panel.
    const bad = [];
    let worst = 0;
    let n = 0;
    for (const m of [1, 0.5]) {
      for (const t of times(lengthOf(page), 0.01)) {
        const s = stage(page, t, m);
        page.panels.forEach((panel, i) => {
          const { fx, fy, s: k, dx, dy } = s.panels[i].inner;
          const [x0, y0, x1, y1] = boxOf(panel.poly);
          const src = (X, F, d) => F + (X - F) / k - d;
          const over = Math.max(x0 - src(x0, fx, dx), src(x1, fx, dx) - x1, y0 - src(y0, fy, dy), src(y1, fy, dy) - y1);
          n++;
          worst = Math.max(worst, over);
          if (over > 0) bad.push(`panel ${i} at ${fixed(t)} (motion ${m}) shows ${fixed(over)} px beyond its frame`);
        });
      }
    }
    check(`${page.id}: the painting never shows beyond its frame while it moves, at motion 1 and 0.5`, bad.length === 0 && n > 0, bad.slice(0, 2).join('; ') || `${n} looks, the most over ${fixed(worst)} px`);
  }
}

console.log('-- the drawing');
{
  const image = { stand: 'in' };
  for (const page of PAGES) {
    const bad = [];
    let n = 0;
    for (const screen of [{ w: 1920, h: 1080 }, { w: 844, h: 390 }, { w: 300, h: 600 }]) {
      for (const m of MOTIONS) {
        for (const t of [0, 0.1, 0.35, 5, page.length / 2, wholeAt(page, m), page.length, page.length + 3]) {
          const rec = recorder();
          let threw = null;
          try {
            drawComic(rec.ctx, image, page, t, m, screen);
          } catch (e) {
            threw = e;
          }
          const landed = stage(page, t, m, screen.w / screen.h).panels.filter((p) => p.landed).length;
          n++;
          if (threw) bad.push(`threw at ${fixed(t)}, motion ${m}: ${threw.message}`);
          else if ((rec.calls.drawImage ?? 0) !== landed) bad.push(`${rec.calls.drawImage ?? 0} images for ${landed} panels at ${fixed(t)}, motion ${m}`);
          else if (rec.bad.length) bad.push(`not finite at ${fixed(t)}, motion ${m}: ${rec.bad[0]}`);
          else if (!rec.calls.fillRect || (rec.calls.clip ?? 0) !== landed) bad.push(`no table, or ${rec.calls.clip ?? 0} clips for ${landed} panels at ${fixed(t)}`);
        }
      }
    }
    check(`${page.id}: it draws the painting once for each panel landed, finitely, and throws nothing, at three screens, three motions and eight moments`, bad.length === 0 && n > 0, bad.slice(0, 2).join('; ') || `${n} draws`);
    const rec = recorder();
    const noImage = (() => {
      try {
        drawComic(rec.ctx, null, page, 5, 1, { w: 960, h: 540 });
        return true;
      } catch {
        return false;
      }
    })();
    check(`${page.id}: with no image it draws the table and no painting`, noImage && !rec.calls.drawImage && rec.calls.fillRect > 0);
    const full = recorder();
    drawComic(full.ctx, image, page, 0, 0, { w: 960, h: 540 });
    check(`${page.id}: with motion still all of its panels are drawn at 0`, full.calls.drawImage === page.panels.length, `${full.calls.drawImage} of ${page.panels.length}`);
  }
}

console.log('-- what a press means');
{
  const page = PAGES[0];
  const at = (t, extra = {}) => ({ id: page.id, t, then: 'start', list: null, index: 0, whole: false, ...extra });
  const early = at(0.1);
  const mid = at(1);
  const done = at(page.length, { whole: true });
  const list = ['arrival', 'coldstore', 'ending'];
  const keys = ['Enter', 'NumpadEnter', 'Space', 'Escape', 'KeyM', 'KeyF', 'ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD', 'KeyR', 'KeyP', 'KeyQ', 'KeyO', 'KeyX', 'ShiftLeft', 'ArrowUp', 'ArrowDown', 'KeyH', 'KeyB'];
  const pads = ['a', 'b', 'x', 'y', 'start', 'select', 'lb', 'rb', 'left', 'right', 'up', 'down'];
  const touches = [{ comic: 'page' }, { comic: 'skip' }, 'mute', 'full', null, {}, { comic: 'nothing' }, { help: 'on' }, 'page'];
  const nothing = (c) => keys.every((k) => comicKey(c, k) === null) && pads.every((b) => comicPad(c, b) === null) && touches.every((o) => comicTouch(c, o) === null);
  check('nothing answers in the first 0.4 s: no key, no pad button, no touch', nothing(early) && nothing(at(COMIC.guard - 0.01)) && COMIC.guard === 0.4, `${keys.length} keys, ${pads.length} buttons, ${touches.length} touches at 0.1 s`);
  check('the gallery has no guard: a press answers at once, turned or left', same(comicKey(at(0, { list, index: 1 }), 'ArrowRight'), { comic: { id: 'ending', index: 2 } }) && comicKey(at(0, { list, index: 0 }), 'Escape') === 'leave' && comicPad(at(0.1, { list, index: 1 }), 'b') === 'leave' && comicTouch(at(0, { list, index: 1 }), { comic: { turn: -1 } }) !== null && comicKey(at(0.1, { list: null }), 'Escape') === null);
  check('and from 0.4 s they do', comicKey(at(COMIC.guard), 'Enter') === 'whole' && comicPad(at(COMIC.guard), 'a') === 'whole' && comicTouch(at(COMIC.guard), { comic: 'page' }) === 'whole');
  check('Enter, NumpadEnter and Space show the whole page while panels are to come', ['Enter', 'NumpadEnter', 'Space'].every((k) => comicKey(mid, k) === 'whole'));
  check('and leave once it is whole', ['Enter', 'NumpadEnter', 'Space'].every((k) => comicKey(done, k) === 'leave'));
  check('Escape leaves at once, whole or not', comicKey(mid, 'Escape') === 'leave' && comicKey(done, 'Escape') === 'leave');
  check('M and F are the shell\'s, as in the help', comicKey(mid, 'KeyM') === 'mute' && comicKey(mid, 'KeyF') === 'fullscreen');
  check('R, P, Q, O, the controls of play and H are nothing', ['KeyR', 'KeyP', 'KeyQ', 'KeyO', 'KeyX', 'ShiftLeft', 'ArrowUp', 'ArrowDown', 'KeyH', 'KeyB'].every((k) => comicKey(mid, k) === null && comicKey(done, k) === null));
  check("a pad's A goes on as Enter does, B leaves, and the rest are nothing", comicPad(mid, 'a') === 'whole' && comicPad(done, 'a') === 'leave' && comicPad(mid, 'b') === 'leave' && comicPad(done, 'b') === 'leave' && ['x', 'y', 'start', 'select', 'lb', 'rb', 'up', 'down'].every((b) => comicPad(mid, b) === null));
  check('a tap on the page is a press of Enter, the SKIP plate leaves, and a touch on nothing is nothing', comicTouch(mid, { comic: 'page' }) === 'whole' && comicTouch(done, { comic: 'page' }) === 'leave' && comicTouch(mid, { comic: 'skip' }) === 'leave' && comicTouch(done, { comic: 'skip' }) === 'leave' && comicTouch(mid, null) === null && comicTouch(mid, {}) === null && comicTouch(mid, { help: 'on' }) === null && comicTouch(mid, 'page') === null);
  check('the sound and the fullscreen button are the shell\'s', comicTouch(mid, 'mute') === 'mute' && comicTouch(mid, 'full') === 'fullscreen');
  const g1 = at(1, { list, index: 1 });
  const first = at(1, { list, index: 0 });
  const last = at(1, { list, index: 2 });
  check('in the gallery left and right step between pages, by key and pad', same(comicKey(g1, 'ArrowLeft'), { comic: { id: 'arrival', index: 0 } }) && same(comicKey(g1, 'KeyD'), { comic: { id: 'ending', index: 2 } }) && same(comicKey(g1, 'ArrowRight'), { comic: { id: 'ending', index: 2 } }) && same(comicKey(g1, 'KeyA'), { comic: { id: 'arrival', index: 0 } }) && same(comicPad(g1, 'left'), { comic: { id: 'arrival', index: 0 } }) && same(comicPad(g1, 'right'), { comic: { id: 'ending', index: 2 } }));
  check('and stop at each end', comicKey(first, 'ArrowLeft') === null && comicPad(first, 'left') === null && comicKey(last, 'ArrowRight') === null && comicPad(last, 'right') === null && comicKey(first, 'ArrowRight') !== null);
  check('in the gallery a touch on an arrow turns it, as the key does, and stops at each end', same(comicTouch(g1, { comic: { turn: -1 } }), { comic: { id: 'arrival', index: 0 } }) && same(comicTouch(g1, { comic: { turn: 1 } }), { comic: { id: 'ending', index: 2 } }) && comicTouch(first, { comic: { turn: -1 } }) === null && comicTouch(last, { comic: { turn: 1 } }) === null && comicTouch(mid, { comic: { turn: 1 } }) === null && comicTouch(g1, { comic: { turn: 0 } }) === null && comicTouch(g1, { comic: { turn: 'x' } }) === null);
  check('and with no gallery left and right are nothing', ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].every((k) => comicKey(mid, k) === null) && comicPad(mid, 'left') === null && comicPad(mid, 'right') === null);
  check('a comic that is none is guarded, not thrown at', comicKey({}, 'Enter') === null && comicPad({}, 'a') === null && comicTouch({}, { comic: 'page' }) === null);
}

console.log('-- the comic as data');
{
  const page = PAGES[0];
  const o = openComic(page, { then: 'start' });
  check('it opens at 0, not whole, with what brought it up', o.id === page.id && o.t === 0 && o.whole === false && o.then === 'start' && o.list === null && o.index === 0);
  check('with motion still it opens whole', openComic(page, { motion: 0 }).whole === true);
  check('the gallery opens at its page', openComic(page, { list: ['x', page.id, 'y'] }).index === 1 && same(openComic(page, { list: ['x', page.id] }).list, ['x', page.id]));
  const half = stepComic(o, page, 1, 1);
  check('stepping moves the clock and the page is whole once the pull back has ended', half.t === 1 && !half.whole && stepComic(half, page, wholeAt(page, 1), 1).whole && o.t === 0);
  check('the clock stops where the page ends, and a negative step is none', stepComic(o, page, 999, 1).t === page.length && stepComic(half, page, -5, 1).t === 1);
  const skipped = skipToWhole(half, page, 1);
  check('showing it whole moves the clock to when it is whole, and never back', skipped.whole && skipped.t === wholeAt(page, 1) && skipToWhole(stepComic(o, page, 15, 1), page, 1).t === 15 && comicKey({ ...skipped, t: 1 }, 'Enter') === 'leave');
  check('it ends by itself at its length with motion, and waits for a press without', finished(page, page.length, 1) && !finished(page, page.length - 0.1, 1) && !finished(page, 1e6, 0) && finished(page, page.length, 0.5));
}

console.log('-- the shell tells a page');
{
  const at = {
    title: () => createShell('title', 3, 0),
    cleared: () => {
      const s = createShell('title', 3, 0);
      s.start();
      s.clear();
      return s;
    },
    playing: () => {
      const s = createShell('title', 3, 0);
      s.start();
      return s;
    },
    paused: () => {
      const s = createShell('title', 3, 0);
      s.start();
      s.pause();
      return s;
    },
    curtain: () => {
      const s = createShell('title', 3, 0);
      s.start();
      s.curtain();
      return s;
    },
  };
  const told = Object.fromEntries(Object.entries(at).map(([name, make]) => [name, make().tell('arrival', 'start')]));
  check('a page is told on the title and on the cleared screen', told.title === true && told.cleared === true, JSON.stringify(told));
  check('and not in play, on the pause or in the curtain', told.playing === false && told.paused === false && told.curtain === false, JSON.stringify(told));
  const s = at.title();
  check('it is no state of the shell: the state stays what it was, and the page is plain data with what brought it up', s.tell('arrival', 'start') && s.state === 'title' && s.comic.id === 'arrival' && s.comic.then === 'start' && s.comic.t === 0 && s.comic.whole === false);
  check('a second page is not told over the first', s.tell('arrival', 'start') === false);
  check('a page that is not in the table is not told, and nothing is opened', createShell().tell('nope') === false && createShell().tell(undefined) === false && createShell().comic === null);
  check('a made-up table is the caller\'s to hand in', createShell().tell('x', null, { pages: [{ ...PAGES[0], id: 'x' }] }) === true);
  check('with motion still it opens whole', (() => { const t = createShell(); t.tell('arrival', null, { motion: 0 }); return t.comic.whole === true; })());
  const o = at.title();
  o.screen();
  check('it is not told over the settings', o.tell('arrival') === false && o.comic === null);
  const h = at.title();
  h.guide();
  check('nor over the help', h.tell('arrival') === false && h.comic === null);
  const c = at.title();
  c.tell('arrival', 'start');
  check('over a page the settings and the help do not open', c.screen() === false && c.guide() === false && c.settings === null && c.help === null);
  // While it is up the keys, pad and touches are its own.
  c.comic.t = 1;
  check('every key is its own: Enter goes on, Escape leaves, and the title’s and the pause’s keys are nothing', c.key('Enter') === 'whole' && c.key('Escape') === 'leave' && c.key('KeyO') === null && c.key('KeyH') === null && c.key('KeyR') === null && c.key('KeyP') === null && c.key('ArrowDown') === null && c.key('KeyM') === 'mute');
  check('and so is a pad’s: A goes on, B leaves, start and select and LB are nothing', c.pad('a') === 'whole' && c.pad('b') === 'leave' && c.pad('start') === null && c.pad('select') === null && c.pad('lb') === null);
  check('and a touch: SKIP leaves, the page goes on, a level’s button is nothing', c.touch({ comic: 'skip' }) === 'leave' && c.touch({ comic: 'page' }) === 'whole' && c.touch({ level: 0 }) === null && c.touch('screen') === null && c.touch({ settings: 'open' }) === null);
  check('and nothing answers in its first moments', (() => { const g = at.title(); g.tell('arrival'); return g.key('Enter') === null && g.pad('a') === null && g.touch({ comic: 'skip' }) === null; })());
  check('leaving it is `untell`, which says whether there was one, and the title is as it was', c.untell() === true && c.comic === null && c.untell() === false && c.state === 'title' && c.key('KeyO') === 'settings' && c.key('Enter') === 'start');
  const d = at.cleared();
  d.tell('arrival', 'onward');
  check('on the cleared screen it holds the cleared screen’s keys too', d.state === 'cleared' && d.comic.then === 'onward' && (d.comic.t = 1) && d.key('KeyR') === null && d.key('KeyN') === null && d.touch('next') === null && d.touch('menu') === null);
  const e = at.title();
  e.tell('arrival', 'start');
  e.start();
  check('a change of state clears it (`to`)', e.state === 'playing' && e.comic === null);
}

console.log('-- the story on the title');
{
  const title = (gallery = ['arrival', 'coldstore']) => {
    const s = createShell('title', 3, 0);
    s.gallery = gallery;
    return s;
  };
  const none = title([]);
  check('with no page seen T, RB and a touch on the plate are nothing on the title', none.key('KeyT') === null && none.pad('rb') === null && none.touch({ story: 'open' }) === null);
  const s = title();
  check('with one seen, T and RB ask for the story, and so does a touch on the plate', s.key('KeyT') === 'story' && s.pad('rb') === 'story' && s.touch({ story: 'open' }) === 'story');
  check('and nowhere else: not in play, on the pause, on the cleared screen or in the curtain', ['start', 'pause', 'curtain', 'clear'].every((how) => {
    const t = title();
    t.start();
    if (how === 'pause') t.pause();
    if (how === 'curtain') t.curtain();
    if (how === 'clear') t.clear();
    return t.key('KeyT') !== 'story' && t.pad('rb') !== 'story' && t.touch({ story: 'open' }) === null;
  }));
  const o = title();
  o.screen();
  const h = title();
  h.guide();
  check('not over the settings or the help', o.key('KeyT') === null && o.pad('rb') === null && o.touch({ story: 'open' }) === null && h.key('KeyT') === null && h.pad('rb') === null && h.touch({ story: 'open' }) === null);
  const g = title(['arrival', 'coldstore', 'ending']);
  check('the gallery opens at the first page with the list, over the title, which is as it was', g.tell(g.gallery[0], null, { list: g.gallery }) && g.state === 'title' && g.comic.id === 'arrival' && same(g.comic.list, g.gallery) && g.comic.index === 0 && g.comic.then === null);
  g.comic.t = 1;
  check('while it is open T and RB are nothing, left and right step, and Escape leaves', g.key('KeyT') === null && g.pad('rb') === null && g.touch({ story: 'open' }) === null && same(g.key('ArrowRight'), { comic: { id: 'coldstore', index: 1 } }) && same(g.pad('right'), { comic: { id: 'coldstore', index: 1 } }) && g.key('Escape') === 'leave' && g.pad('b') === 'leave');
  check('and leaving it is the title as it was, with T asking again', g.untell() && g.key('KeyT') === 'story' && g.key('Enter') === 'start');
  check('the shell keeps the list it is handed as a copy it may be shown', Array.isArray(createShell().gallery) && createShell().gallery.length === 0);
}

if (!failed) console.log('\nthe story holds');
else console.log(`\n${failed} FAILED`);
process.exit(failed ? 1 : 0);
