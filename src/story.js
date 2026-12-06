// The story's pages (plans/story.md): a painted comic page is an entry of `PAGES` and one image, played before a level is first
// started from the title (`before`) or after one is cleared and left (`after`), and played by itself only once. This is the table,
// the rule that says which page plays when, and the record of which have been seen, `{ v: 1, seen: [id, ...] }`, under a key of
// its own (`src/save.js` drops every field it does not know, so a record of pages cannot ride in it).
//
// Pure: no page, no clock, no browser global, and no level module. The store is handed to every function that reads or writes
// it (`store()` in `src/main.js`, which is null where the browser refuses storage), and a null store, or one that throws, costs
// the write and nothing else: every page then plays each visit.
//
// A page is `{ id, art, size: { w, h }, before | after: <level id>, panels, back, length }`, all plain data:
//   art       the painting's path, a WebP no bigger than 500,000 bytes and 16:9 or near it (tools/story.mjs holds it)
//   size      the painting's pixels
//   panels    in reading order, each `{ poly: [[x, y], ...], at, inside: { how, focus: [x, y], ...numbers } }`: `poly` is the
//             panel's inner edge in the painting's pixels, `at` the second it lands, and `inside` one of the four named motions
//             of `src/comic.js` (`slide`, `push`, `land`, `jolt`) about a focus point, with any of that motion's numbers said again
//   back      the second the camera begins to pull back to the whole page
//   length    the second the page ends by itself
// A page says `before` or `after` and never both.

export const STORY = {
  key: 'sluice.story.v1',
  // A level id as `SAVE.name` has it, which a page's id is too.
  name: /^[a-z0-9-]{1,24}$/,
  // At most this many pages are kept as seen; a list longer than this was not written by this game and is cut to its first.
  most: 32,
  // A record longer than this many characters was not written by this game, and is not even parsed.
  longest: 4096,
};

export const PAGES = [
  {
    id: 'arrival',
    art: 'art/story/arrival.webp',
    size: { w: 1672, h: 941 },
    before: 'one',
    // The hero flies in, the great valve wheel, the reach for the small one, the dark inside of the works. Beats about 3.3 s apart.
    panels: [
      {
        poly: [[9, 10], [829, 10], [829, 463], [9, 463]],
        at: 0.3,
        inside: { how: 'slide', focus: [290, 190] },
      },
      {
        poly: [[843, 10], [1663, 10], [1663, 463], [843, 463]],
        at: 3.6,
        inside: { how: 'push', focus: [1450, 230] },
      },
      {
        poly: [[9, 477], [829, 477], [829, 927], [9, 927]],
        at: 6.9,
        inside: { how: 'land', focus: [580, 690] },
      },
      {
        poly: [[843, 477], [1663, 477], [1663, 927], [843, 927]],
        at: 10.2,
        inside: { how: 'jolt', focus: [1420, 580] },
      },
    ],
    back: 13.3,
    length: 17.2,
  },
  {
    id: 'coldstore',
    art: 'art/story/coldstore.webp',
    size: { w: 1672, h: 941 },
    before: 'two',
    // the twin burner and the magnet found.
    panels: [
      {
        poly: [[10, 9], [855, 9], [701, 481], [10, 538]],
        at: 0.3,
        inside: { how: 'slide', focus: [270, 320] },
      },
      {
        poly: [[867, 9], [1661, 9], [1661, 388], [1100, 445], [713, 480]],
        at: 3.6,
        inside: { how: 'push', focus: [1330, 220] },
      },
      {
        poly: [[10, 550], [700, 493], [817, 482], [714, 928], [10, 928]],
        at: 6.9,
        inside: { how: 'land', focus: [400, 680] },
      },
      {
        poly: [[830, 481], [1100, 457], [1661, 400], [1661, 928], [726, 928]],
        at: 10.2,
        inside: { how: 'jolt', focus: [1300, 560] },
      },
    ],
    back: 13.3,
    length: 17.2,
  },
  {
    id: 'undertow',
    art: 'art/story/undertow.webp',
    size: { w: 1671, h: 941 },
    before: 'four',
    // the hero over a flooded cistern; a lid glowing on its floor; the packs turned over, alight; the plunge. Its gutter across bends at x 863, measured by hand.
    panels: [
      {
        poly: [[10, 9], [891, 9], [747, 467], [10, 496]],
        at: 0.3,
        inside: { how: 'slide', focus: [330, 270] },
      },
      {
        poly: [[906, 9], [1662, 9], [1662, 421], [863, 462], [760, 466]],
        at: 3.6,
        inside: { how: 'push', focus: [1240, 330] },
      },
      {
        poly: [[10, 508], [822, 476], [699, 928], [10, 928]],
        at: 6.9,
        inside: { how: 'jolt', focus: [400, 700] },
      },
      {
        poly: [[837, 475], [863, 474], [1662, 433], [1662, 928], [713, 928]],
        at: 10.2,
        inside: { how: 'land', focus: [1240, 690] },
      },
    ],
    back: 13.3,
    length: 17.2,
  },
  {
    id: 'spillway',
    art: 'art/story/spillway.webp',
    size: { w: 1672, h: 941 },
    before: 'six',
    // hero turns a red valve; water pours from a tank; hero pushes a block at a channel; a waterwheel and a flower.
    panels: [
      {
        poly: [[9, 9], [901, 9], [745, 463], [9, 489]],
        at: 0.3,
        inside: { how: 'push', focus: [420, 250] },
      },
      {
        poly: [[914, 9], [1663, 9], [1663, 430], [758, 462]],
        at: 3.6,
        inside: { how: 'land', focus: [1250, 230] },
      },
      {
        poly: [[9, 500], [869, 470], [738, 931], [9, 931]],
        at: 6.9,
        inside: { how: 'slide', focus: [400, 710] },
      },
      {
        poly: [[882, 470], [1663, 442], [1663, 931], [751, 931]],
        at: 10.2,
        inside: { how: 'push', focus: [1230, 700] },
      },
    ],
    back: 13.3,
    length: 17.2,
  },
  {
    id: 'greenhouse',
    art: 'art/story/greenhouse.webp',
    size: { w: 1670, h: 941 },
    before: 'nine',
    // the hero at the foot of a bare shaft; a shoot in a crack; water at its foot and its first leaf; a ladder of leaves to the sun.
    panels: [
      {
        poly: [[10, 9], [904, 9], [743, 464], [10, 491]],
        at: 0.3,
        inside: { how: 'slide', focus: [380, 240] },
      },
      {
        poly: [[918, 9], [1661, 9], [1661, 431], [757, 464]],
        at: 3.6,
        inside: { how: 'push', focus: [1370, 240] },
      },
      {
        poly: [[10, 503], [870, 472], [694, 929], [10, 929]],
        at: 6.9,
        inside: { how: 'land', focus: [560, 650] },
      },
      {
        poly: [[884, 471], [1661, 443], [1661, 929], [708, 929]],
        at: 10.2,
        inside: { how: 'push', focus: [1270, 650] },
      },
    ],
    back: 13.3,
    length: 17.2,
  },
  {
    id: 'glacier',
    art: 'art/story/glacier.webp',
    size: { w: 1672, h: 941 },
    before: 'eleven',
    // hero at an ice wall; a glowing ember on a plinth; hero walks a melted tunnel; a lamplit hall with water.
    panels: [
      {
        poly: [[10, 9], [763, 9], [924, 476], [10, 441]],
        at: 0.3,
        inside: { how: 'slide', focus: [420, 240] },
      },
      {
        poly: [[776, 9], [1662, 9], [1662, 504], [938, 476]],
        at: 3.6,
        inside: { how: 'push', focus: [1270, 250] },
      },
      {
        poly: [[10, 453], [735, 481], [862, 929], [10, 929]],
        at: 6.9,
        inside: { how: 'slide', focus: [400, 700] },
      },
      {
        poly: [[748, 481], [1662, 516], [1662, 929], [876, 929]],
        at: 10.2,
        inside: { how: 'push', focus: [1260, 720] },
      },
    ],
    back: 13.3,
    length: 17.2,
  },
  {
    id: 'hoist',
    art: 'art/story/hoist.webp',
    size: { w: 1671, h: 941 },
    before: 'fourteen',
    // the hero before a hall of machines; a bucket filling; the bucket's throw; the hero on a rising lift. Its gutter across bends at x 758, measured by hand.
    panels: [
      {
        poly: [[10, 9], [900, 9], [749, 459], [10, 475]],
        at: 0.3,
        inside: { how: 'slide', focus: [420, 250] },
      },
      {
        poly: [[914, 9], [1662, 9], [1662, 429], [763, 459]],
        at: 3.6,
        inside: { how: 'push', focus: [1230, 250] },
      },
      {
        poly: [[10, 488], [758, 472], [859, 468], [706, 928], [10, 928]],
        at: 6.9,
        inside: { how: 'land', focus: [330, 690] },
      },
      {
        poly: [[874, 468], [1662, 441], [1662, 928], [720, 928]],
        at: 10.2,
        inside: { how: 'jolt', focus: [1230, 640] },
      },
    ],
    back: 13.3,
    length: 17.2,
  },
  {
    id: 'summit',
    art: 'art/story/summit.webp',
    size: { w: 1672, h: 941 },
    before: 'seventeen',
    // hero small before the great tank; the great valve on top; hero overlooking the works; hero flying up.
    panels: [
      {
        poly: [[10, 9], [913, 9], [764, 468], [10, 503]],
        at: 0.3,
        inside: { how: 'push', focus: [430, 250] },
      },
      {
        poly: [[927, 9], [1662, 9], [1662, 426], [779, 467]],
        at: 3.6,
        inside: { how: 'jolt', focus: [1260, 220] },
      },
      {
        poly: [[10, 516], [942, 472], [790, 928], [10, 928]],
        at: 6.9,
        inside: { how: 'slide', focus: [430, 710] },
      },
      {
        poly: [[955, 472], [1662, 439], [1662, 928], [805, 928]],
        at: 10.2,
        inside: { how: 'land', focus: [1260, 690] },
      },
    ],
    back: 13.3,
    length: 17.2,
  },
  {
    id: 'ending',
    art: 'art/story/ending.webp',
    size: { w: 1672, h: 941 },
    after: 'seventeen',
    // hero heaves the great valve; water bursts out; hero rides the water cheering; the works above a green land with a river.
    panels: [
      {
        poly: [[9, 9], [897, 9], [759, 465], [9, 465]],
        at: 0.3,
        inside: { how: 'jolt', focus: [420, 240] },
      },
      {
        poly: [[911, 9], [1663, 9], [1663, 465], [773, 465]],
        at: 3.6,
        inside: { how: 'land', focus: [1250, 240] },
      },
      {
        poly: [[9, 476], [851, 476], [733, 930], [9, 930]],
        at: 6.9,
        inside: { how: 'slide', focus: [380, 700] },
      },
      {
        poly: [[864, 476], [1663, 476], [1663, 930], [746, 930]],
        at: 10.2,
        inside: { how: 'push', focus: [1230, 700] },
      },
    ],
    back: 13.3,
    length: 17.2,
  },
];

const isId = (v) => typeof v === 'string' && STORY.name.test(v);

// The list of pages seen from anything read back: each a well-formed id, once, no more than `STORY.most`. Anything else is none.
const seenList = (v) => (Array.isArray(v) ? [...new Set(v.filter(isId))].slice(0, STORY.most) : []);

// A record read back as if anyone had written it: `{ v: 1, seen }` whatever it was given.
export function cleanStory(raw) {
  const ok = raw !== null && typeof raw === 'object' && !Array.isArray(raw) && raw.v === 1;
  return { v: 1, seen: ok ? seenList(raw.seen) : [] };
}

// The record the store keeps, cleaned: empty where there is no store, nothing under the key, text that is too long or is not JSON, or a
// store that throws when asked.
export function loadStory(store) {
  try {
    const text = store?.getItem(STORY.key);
    if (typeof text !== 'string' || text.length > STORY.longest) return cleanStory(null);
    return cleanStory(JSON.parse(text));
  } catch {
    return cleanStory(null);
  }
}

// The list of pages seen with `id` added, and the record written to the store. A page already seen, or an id that is none, changes
// nothing and writes nothing. A null store, or one whose write throws, costs the write alone: the list is still given back.
export function noteSeen(seen, id, store) {
  const had = seenList(seen);
  if (!isId(id) || had.includes(id)) return had;
  const next = [...had, id].slice(-STORY.most);
  try {
    store?.setItem(STORY.key, JSON.stringify({ v: 1, seen: next }));
  } catch {
    // The page was seen all the same; it is shown again next visit.
  }
  return next;
}

// The page to play at a `moment` (`'before'` or `'after'`) of a level, or null: none is said for it, or its id is in `seen`.
// `pages` is the table, so that a check may hand in a made-up one.
export function pageFor(moment, levelId, seen, pages = PAGES) {
  if (moment !== 'before' && moment !== 'after') return null;
  const had = Array.isArray(seen) ? seen : [];
  return pages.find((p) => p[moment] === levelId && !had.includes(p.id)) ?? null;
}

// The page to tell when a level is left by NEXT: its own `after` page, if one is unseen, and once that is seen the `before` page of the level it goes
// on to, as that page would play from the title. So a level with both gives its after page first and then the next one's before page, and a level with
// neither passes straight on. `nextId` is null where there is no next level. Leaving by MENU is `pageFor('after', levelId, seen)` alone.
export function pageOnward(levelId, nextId, seen, pages = PAGES) {
  return pageFor('after', levelId, seen, pages) ?? (typeof nextId === 'string' ? pageFor('before', nextId, seen, pages) : null);
}

// The gallery behind the title's STORY plate: the ids of the pages seen that are in the table, in the table's order, whatever order they were seen in.
export function galleryOf(seen, pages = PAGES) {
  const had = Array.isArray(seen) ? seen : [];
  return pages.filter((p) => had.includes(p.id)).map((p) => p.id);
}
