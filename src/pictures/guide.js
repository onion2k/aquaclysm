// The guide: every mechanic of the game, a chapter at a time, as the help screen (`src/help-screen.js`) shows it. It is no kind of part,
// as `common.js` and `place.js` are none, and so `src/pictures/index.js` does not list it; it is here, and not in the screen, because most
// lessons are named for the kind they teach, and nothing outside the kit may name a kind (`tools/rules.mjs`).
//
// `CHAPTERS` is `[{ say, entries: [{ say, words, lesson, covers }] }]`, a chapter a page and three entries a chapter at the most.
//   say     the heading, in the font's capitals.
//   words   up to four lines of 72 characters or fewer, or `{ keys, pad, thumbs }` of such lists where the words name a key or a button
//           (the screen shows the ones of the way the player is playing).
//   lesson  the name of a picture of `PICTURES` in `src/pictures/mural.js`, or of a row of its `WAYS` (a lesson of a control is drawn three
//           ways, and is shown as the player works it), or null for an entry with no picture.
//   covers  the kinds of part the entry explains. `tools/help.mjs` holds that every kind is in some entry's `covers` or in `SILENT`, and in
//           no more than one of the two: a new kind fails the quick check until it is explained or said to be silent.
//
// The words are held to the code, a sentence at a time, by whoever builds or changes them; where the code did not bear a sentence out it
// was put right here. They are friendly and plain, and short: a player who read the walls needs a reminder, and one who did not needs more
// than the walls say, and neither wants a manual.
import { C } from '../palette.js';
import { pen, plaque, pictureOf, PICTURE } from './mural.js';

export const CHAPTERS = [
  {
    say: 'FLYING',
    entries: [
      {
        say: 'MOVING',
        words: ['WALK LEFT AND RIGHT. HOLD THE JET TO FLY.', 'HOLDING IT IS THE BEST WAY UP. TAPPING CLIMBS NO HIGHER.'],
        lesson: 'controls',
        covers: [],
      },
      {
        say: 'FUEL',
        words: ['THE JET BURNS FUEL AND THE TANK IS SMALL.', 'STAND ON SOMETHING, OR FLOAT, AND IT FILLS AGAIN.'],
        lesson: 'refuel',
        covers: [],
      },
      {
        say: 'VALVES',
        words: ['FLY INTO A RED VALVE AND ITS TANK OPENS.', 'THE WATER DOES THE REST. WATCH WHERE IT GOES.'],
        lesson: 'valve',
        covers: ['valve', 'tank'],
      },
    ],
  },
  {
    say: 'WATER AT WORK',
    entries: [
      {
        // No picture of a bucket and its gate is on any wall: the one called `weight` is ice on the scales. Part 2 draws one.
        say: 'THE BUCKET',
        words: ['FILL A BUCKET AND ITS WEIGHT HAULS A GATE OPEN.'],
        lesson: 'bucket',
        covers: ['bucket', 'bars'],
      },
      {
        // A lift rises only with a rider aboard (`src/parts/lift.js`), so the plan's "its lift rises" is said as it is.
        say: 'THE WELL',
        words: ['A LIFT RISES AS ITS WELL FILLS, BUT ONLY WITH YOU ON IT.', 'FILL THE WELL, STAND ON THE LIFT AND RIDE.'],
        lesson: 'lift',
        covers: ['well', 'lift'],
      },
      {
        say: 'THE WHEEL',
        words: ['RUN A STREAM OVER A WHEEL AND IT WINDS A DOOR OPEN.'],
        lesson: 'wheel',
        covers: ['wheel'],
      },
    ],
  },
  {
    say: 'IN THE WATER',
    entries: [
      {
        say: 'FLOATING',
        words: ['YOU FLOAT. FLOOD A PIT AND YOU CAN CROSS IT, OR RISE WITH IT.'],
        lesson: 'float',
        covers: [],
      },
      {
        say: 'THE DOWN BURN',
        words: ['HOLD DOWN AND THE PACK TURNS OVER.', 'IN THE AIR YOU FALL FASTER. ON ICE IT BURNS A WAY THROUGH.'],
        lesson: 'down',
        covers: [],
      },
      {
        say: 'DIVING',
        words: ['IN WATER THE DOWN BURN IS A DIVE.', 'LET GO AND YOU FLOAT BACK UP.'],
        lesson: 'dive',
        covers: [],
      },
    ],
  },
  {
    say: 'THINGS TO FIND',
    entries: [
      {
        // Every level has gems and exactly one golden gem (counted over all twenty-seven levels, 2026-12-04); that it is "well hidden" is not
        // so of every one, so it is said to take finding.
        say: 'GEMS',
        words: ['EVERY LEVEL HAS GEMS, AND ONE GOLDEN GEM.', 'THE GOLDEN ONE TAKES FINDING.'],
        lesson: 'gem',
        covers: ['gem'],
      },
      {
        say: 'SPROUTS',
        words: ['A SPROUT THAT IS WATERED COMES INTO FLOWER.'],
        lesson: 'bloom',
        covers: ['sprout'],
      },
      {
        // The way out is the doorway with EXIT over it (`src/pictures/exit.js`).
        say: 'THE WAY OUT',
        words: ['REACH THE DOORWAY MARKED EXIT TO CLEAR THE LEVEL.', 'A QUICK RUN EARNS A MEDAL, AND YOUR BEST RUN FLIES BESIDE YOU.'],
        lesson: 'exit',
        covers: ['exit'],
      },
    ],
  },
  {
    say: 'GIFTS',
    entries: [
      {
        say: 'ON A PLINTH',
        words: ['TOUCH A GIFT AND IT IS YOURS.', 'THE TWIN BURNER FLIES FURTHER. THE MAGNET DRAWS GEMS TO YOU.'],
        lesson: 'gift',
        covers: ['upgrade'],
      },
      {
        say: 'THE EMBER',
        words: ['YOUR FLAME MELTS ICE ALL ROUND YOU, NOT ONLY UNDER IT.', 'WALK INTO A PLUG OF ICE WITH THE JET LIT.'],
        lesson: 'ember',
        covers: [],
      },
      {
        // The keel moves a body that holds no direction, and holds no jet against it (`stepPlayer` in src/game.js); it carries along a floor
        // and down a fall and not up.
        say: 'THE KEEL',
        words: ['WITH THE KEEL, LET GO OF LEFT AND RIGHT AND A STREAM CARRIES YOU.', 'IT CARRIES YOU ALONG AND DOWN, NEVER UP.'],
        lesson: 'keel',
        covers: [],
      },
    ],
  },
  {
    say: 'ICE, BLOCKS AND LEVERS',
    entries: [
      {
        say: 'ICE',
        words: ['YOUR FLAME MELTS ICE. HOVER OVER IT AND THE WATER IN IT RUNS AGAIN.'],
        lesson: 'melt',
        covers: ['ice'],
      },
      {
        say: 'BLOCKS',
        words: ['PRESS BLOCK TO SET ONE WHERE YOU ARE. IT STOPS WATER, NOT YOU.', 'PLUG A GAP TO TURN A STREAM. TOUCH A BLOCK TO TAKE IT BACK.', 'WITH NONE LEFT, THE OLDEST COMES TO YOU.'],
        lesson: 'block',
        covers: ['block'],
      },
      {
        say: 'LEVERS',
        words: ['WALK INTO A LEVER TO THROW IT.', 'ITS LAMPS RUN TO WHAT IT WORKS. GREEN IS ON.'],
        lesson: 'lever',
        covers: ['lever'],
      },
    ],
  },
  {
    say: 'THE DYES',
    entries: [
      {
        say: 'MIXING',
        words: ['WATER AND YELLOW MAKE GREEN.', 'A LITTLE GREEN TURNS ALL IT TOUCHES, SO KEEP THEM APART.'],
        lesson: 'mix',
        covers: [],
      },
      {
        say: 'PLATES',
        words: ['A VESSEL WITH A PLATE WANTS ONE LIQUID AND COUNTS NO OTHER.', 'THE PLATE SHOWS WHICH, BY ITS SHAPE AND ITS COLOUR.'],
        lesson: 'wants',
        covers: [],
      },
    ],
  },
  {
    say: 'PIPES AND SPRAY',
    entries: [
      {
        say: 'PIPES',
        words: ["WHAT FALLS INTO A PIPE'S MOUTH COMES OUT AT ITS SPOUT.", 'SOME WAIT FOR A PUMP TO TURN.'],
        lesson: 'pump',
        covers: ['pipe'],
      },
      {
        say: 'THE FOUNTAIN',
        words: ['A FOUNTAIN THROWS A COLUMN OF WATER. STEP IN AND RIDE IT UP.'],
        lesson: 'fountain',
        covers: ['fountain'],
      },
      {
        // A flap is swung by the part it is wired to, which in every level is a lever. It is said in the plural: `tools/rules.mjs` keeps the old
        // name of the hatch tile, which was this word in capitals and the singular, out of every file.
        say: 'FLAPS',
        words: ['FLAPS SEND A FALL ONE WAY OR THE OTHER. A LEVER SWINGS EACH.'],
        lesson: 'flap',
        covers: ['flap'],
      },
    ],
  },
  {
    say: 'WEIGHING AND GROWING',
    entries: [
      {
        say: 'SCALES',
        words: ['THE HEAVIER PAN SINKS. WATER WEIGHS, AND SO DOES ICE.', 'A DOOR ON THE SCALES OPENS AS FAR AS THEY TILT.'],
        lesson: 'scales',
        covers: ['scales'],
      },
      {
        say: 'VINES',
        words: ['A VINE GROWS WHILE WATER RUNS AT ITS FOOT. CLIMB ITS LEAVES.'],
        lesson: 'vine',
        covers: ['vine'],
      },
      {
        say: 'TIDES',
        words: ['A FLOAT VALVE FILLS A SHAFT TO ITS LINE, OR EMPTIES A FULL ONE.', 'FLOAT UP ON THE RISING WATER.'],
        lesson: 'tide',
        covers: ['float'],
      },
    ],
  },
  {
    say: 'RIDES AND WEIGHTS',
    entries: [
      {
        say: 'THE RAFT',
        words: ['A RAFT RISES ON THE WATER UNDER IT. BE ON IT FIRST.'],
        lesson: 'raft',
        covers: ['raft'],
      },
      {
        say: 'THE TIPPER',
        words: ['A TIPPER FILLS, TIPS AND THROWS ITS WATER ACROSS.'],
        lesson: 'tipper',
        covers: ['tipper'],
      },
      {
        say: 'PLATES AND CRATES',
        words: ['A PLATE IN THE FLOOR WORKS WHILE SOMETHING STANDS ON IT.', 'YOU WILL DO. SO WILL A CRATE, WHICH WATER FLOATS AND YOU CAN SHOVE.'],
        lesson: 'crate',
        covers: ['crate', 'treadle'],
      },
    ],
  },
  {
    say: 'THE REST',
    entries: [
      {
        // A level that is scored has one tankful and loses what spills (`spilled: 'lost'`), and its medals are by the share the jar holds.
        say: 'BONUS LEVELS',
        words: ['ONE TANKFUL, AND WHAT SPILLS IS GONE.', 'THE SCORE IS HOW MUCH OF IT REACHES THE JAR.', 'THE SCORE, NOT THE CLOCK, EARNS THE MEDAL.'],
        lesson: 'jar',
        covers: ['pit'],
      },
      {
        // A hint is offered after `HINT.after` seconds of play in one room (src/hints.js) and is asked for by H, a pad's LB or a tap on its plate (src/shell.js).
        // R restarts in play; the pad pauses with Start and restarts from the pause with X; a phone has II to pause and RESTART on the pause
        // (`src/shell.js`, `index.html`). Water comes back to its tank in every level but a scored one (`returns`, `spilled`).
        say: 'STUCK?',
        words: {
          keys: ['R STARTS THE LEVEL AGAIN. P OR ESC PAUSES.', 'WATER THAT DRAINS AWAY COMES BACK TO ITS TANK, EXCEPT IN BONUS LEVELS.', 'IF A ROOM KEEPS YOU A WHILE, A HINT IS OFFERED: PRESS H TO SEE IT.'],
          pad: ['START PAUSES. IN THE PAUSE, X STARTS THE LEVEL AGAIN.', 'WATER THAT DRAINS AWAY COMES BACK TO ITS TANK, EXCEPT IN BONUS LEVELS.', 'IF A ROOM KEEPS YOU A WHILE, A HINT IS OFFERED: PRESS LB TO SEE IT.'],
          thumbs: ['TAP II TO PAUSE. THEN TAP RESTART TO START THE LEVEL AGAIN.', 'WATER THAT DRAINS AWAY COMES BACK TO ITS TANK, EXCEPT IN BONUS LEVELS.', 'IF A ROOM KEEPS YOU A WHILE, A HINT IS OFFERED: TAP HINT TO SEE IT.'],
        },
        lesson: null,
        covers: [],
      },
    ],
  },
];

// The kinds of part a player is told nothing of, each with why. A kind that is neither in an entry's `covers` nor here fails `tools/help.mjs`.
export const SILENT = {
  mural: 'the pictures on the walls are the lessons, and a lesson is not itself explained',
  lamp: 'a lamp only gives light, and there is nothing to do with it',
  pool: 'a pool is water lying where it was laid, and nothing is done with it but floating in it',
  falsewall: 'a secret is not explained: it is found',
};

// A lesson, as a wall shows it: its plaque, the picture on it and the move it is at by this clock, at whole pixels from x, y. `controls` is
// what `controlsShown` in `src/settings-screen.js` gives (a lesson of a control is shown as the player works them) and `touch` whether the
// screen is touched. Gives back the picture's size, `{ w, h }`, or null for a name that is no lesson.
export function drawLesson(ctx, name, x, y, clock, controls, touch) {
  const pic = pictureOf({ show: name }, touch === true, controls?.show);
  if (!pic) return null;
  const p = pen(ctx, Math.round(x), Math.round(y));
  plaque(p, pic.w, pic.h);
  pic.base(p);
  pic.move(p, Math.floor(Math.max(0, clock) * PICTURE.muralRate) % pic.moves, controls?.caps);
  // Its rim is bright while the lesson matters, and in a book it always does.
  p.rect(0, 0, pic.w, 1, C.steel);
  p.rect(0, pic.h - 1, pic.w, 1, C.steel);
  p.rect(0, 1, 1, pic.h - 2, C.steel);
  p.rect(pic.w - 1, 1, 1, pic.h - 2, C.steel);
  return { w: pic.w, h: pic.h };
}

// The words of an entry as the player is playing: the list of lines it has, or the one of this way (keys, pad or thumbs).
export const wordsOf = (entry, show) => (Array.isArray(entry.words) ? entry.words : (entry.words[show] ?? entry.words.keys));

// A kind whose hint is another entry of the guide than the one that covers it, by that entry's `say`: where a kind's own entry would mislead a
// player who is stuck in a room (a `pit` is the bonus levels' jar in the guide, and a room's pit wants FLOATING). Part 3 of plans/hints.md fills it.
// A kind mapped to `null` is never a derived step of a hint (it has no entry for one): a stage's own `hint` may still name it, with a `show`.
export const HINT_AS = {
  // A pit in the main run is water the player floats up or crosses, which FLOATING says; the bonus levels' jar is a vessel, a scored one, and its levels write
  // their steps by hand (a pit is never one of them), so BONUS LEVELS is the pit's entry in the help alone.
  pit: 'FLOATING',
  // A pipe only carries: the player works the valve that feeds it and the vessel it fills, never the pipe, and a pipe's `out` is a share of a flow that
  // some plays never bring to its bar. It is no derived step; a stage that wants one names it.
  pipe: null,
};

// The entry whose `say` is this, with its chapter's place: `{ chapter, entry }`, or null for a name that is none.
export function entryBySay(say) {
  for (const [chapter, c] of CHAPTERS.entries()) {
    const entry = c.entries.find((e) => e.say === say);
    if (entry) return { chapter, entry };
  }
  return null;
}

// The entry a hint shows for a part of this kind: the one `show` names, else the one `HINT_AS` names for the kind, else the one whose
// `covers` holds the kind. `{ chapter, entry }`, or null for a kind that is silent or in none (a hint then points and says nothing).
export function entryFor(kind, show, as = HINT_AS) {
  if (show) return entryBySay(show);
  if (Object.hasOwn(as, kind)) return as[kind] ? entryBySay(as[kind]) : null;
  for (const [chapter, c] of CHAPTERS.entries()) {
    const entry = c.entries.find((e) => (e.covers ?? []).includes(kind));
    if (entry) return { chapter, entry };
  }
  return null;
}
