// The first promotional film of Aquaclysm: twenty seconds, cut to 120 beats a minute (forty beats),
// from takes of the levels' own plays (node tools/film/shoot.mjs --level <id>, for each level named
// below). It opens on the title's picture, says what the game is in three cards with the shots that
// show it, runs faster and faster through what else is in it, and lands on the title again, with
// no words over it. It says neither where the game is played nor that it can be: the user took both
// off it on 2026-11-22 ("it shouldn't mention the aqua.ooer.com address yet", and then "It shouldn't
// say Play Now either. The game is not available to the public yet."). When it is, they go back as
// the last shot's `words`: { say: ['PLAY NOW', 'AQUA.OOER.COM'], at: 1, y: 0.8, scale: 10,
// ink: ['yellow', 'white'], plate: 'pitch' }.
//
//   node tools/film/cut.mjs promo
//
// Every `at` is a second of its take, read off a sheet (node tools/film/sheet.mjs <take> --at <s>).
// A take shot again is not the same film (the liquid is not the same twice), so its `at`s are looked
// at again when it is.
export default {
  name: 'promo',
  length: 20,
  bpm: 120,
  sound: 0.55,
  out: 0.6,
  shots: [
    // The title, up out of black and closing on its name.
    { picture: 'art/title.webp', beats: 5, in: 'black', inFor: 0.8, push: [1, 1.12], aim: [0.5, 0.25] },

    // What you do: a valve is opened and a tank comes down; two dyes are let into one bucket.
    { card: ['OPEN', 'THE VALVES'], ink: ['white', 'cyan'], beats: 1, in: 'flash', push: [1, 1.06] },
    { take: 'one', at: 1.42, beats: 3, in: 'flash', punch: 0.05, shake: 12, push: [1.02, 1.1], aim: [0.5, 0.45] },
    { take: 'seven', at: 14.45, beats: 3, in: 'flash', push: [1.3, 1.45], aim: [0.33, 0.42] },

    // What the flame is for: through a block of ice with its meltwater, and through a lid into a flooded cellar.
    { card: ['MELT', 'THE ICE'], ink: ['white', 'cyan'], beats: 1, in: 'flash', push: [1, 1.06] },
    { take: 'eleven', at: 64.55, beats: 3, in: 'flash', punch: 0.05, push: [1.15, 1.25], aim: [0.55, 0.5] },
    { take: 'four', at: 8.55, beats: 3, in: 'flash', push: [1.1, 1.25], aim: [0.3, 0.45] },

    // And what the water is for: up a fountain, then a beat a shot through what else it works.
    { card: ['RIDE', 'THE FLOOD'], ink: ['white', 'cyan'], beats: 1, in: 'flash', push: [1, 1.06] },
    { take: 'three', at: 66.5, beats: 2, in: 'flash', punch: 0.05, push: [1.05, 1.15], aim: [0.6, 0.5] },
    { take: 'one', at: 17.9, beats: 1, in: 'flash', push: [1.15, 1.2], aim: [0.55, 0.5] },
    { take: 'eight', at: 7.6, beats: 1, push: [1.25, 1.3], aim: [0.75, 0.25] },
    { take: 'nine', at: 5.0, speed: 3, beats: 1, push: [1.5, 1.55], aim: [0.2, 0.6] },
    { take: 'fourteen', at: 64.65, beats: 1, push: [1.3, 1.36], aim: [0.68, 0.4] },

    // Faster again: half a beat a shot.
    { take: 'seven', at: 4.0, beats: 0.5, in: 'flash', push: [1.3, 1.33], aim: [0.4, 0.2] },
    { take: 'two', at: 19.2, beats: 0.5, push: [1.15, 1.18], aim: [0.8, 0.5] },
    { take: 'three', at: 73.2, beats: 0.5, push: [1.15, 1.18], aim: [0.5, 0.4] },
    { take: 'one', at: 36.5, beats: 0.5, push: [1.1, 1.13] },
    { take: 'seven', at: 80.0, beats: 0.5, push: [1.15, 1.18], aim: [0.3, 0.5] },
    { take: 'six', at: 141.3, beats: 0.5, push: [1.3, 1.33], aim: [0.75, 0.3] },
    { take: 'fourteen', at: 90.0, beats: 0.5, push: [1.3, 1.33], aim: [0.5, 0.4] },
    { take: 'two', at: 64.0, beats: 0.5, push: [1.3, 1.33], aim: [0.8, 0.6] },

    // One long breath before the end, at half speed: a fountain thirty tiles tall, up into the sun.
    { take: 'ten', at: 303.75, beats: 2, speed: 0.5, in: 'flash', out: 'white', outFor: 0.25, push: [1.05, 1.2], aim: [0.6, 0.35] },

    // The title again, landing hard, and nothing said over it.
    { picture: 'art/title.webp', beats: 8, in: 'flash', punch: 0.08, shake: 24, push: [1.14, 1.0], aim: [0.5, 0.3] },
  ],
  score: {
    cues: [
      // Under the title: a horn, a held note and the floor going.
      { at: 0, play: 'braam', for: 4, gain: 0.9 },
      { at: 0, play: 'drone', for: 5 },
      { at: 0, play: 'drop', gain: 0.8 },
      // The running figure, from the first card to the breath.
      { at: 5, play: 'pulse', for: 25, build: [0.35, 1] },
      // A drum on each card, and an accent on each of the long shots.
      { at: 5, play: 'boom' },
      { at: 6, play: 'hit' },
      { at: 9, play: 'hit' },
      { at: 12, play: 'boom' },
      { at: 13, play: 'hit' },
      { at: 16, play: 'hit' },
      { at: 19, play: 'boom' },
      { at: 20, play: 'hit' },
      { at: 22, play: 'swish' },
      { at: 23, play: 'swish' },
      { at: 24, play: 'swish' },
      { at: 25, play: 'swish' },
      { at: 26, play: 'hit' },
      // The climb through the quick shots and the breath, and the landing.
      { at: 24, play: 'riser', for: 8 },
      { at: 30, play: 'drop', gain: 0.7 },
      { at: 32, play: 'boom', gain: 1.2 },
      { at: 32, play: 'braam', for: 5 },
      { at: 32, play: 'shimmer', for: 6 },
    ],
  },
};
