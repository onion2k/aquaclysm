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
