// What a change must pass before it lands: from the files it touches to the checks that hold
// them. tools/land.mjs asks this, runs the quick check and then what is named here, and that is
// the whole of what a change waits for. The full check (`npm run full`, on the CPU adapter) is run
// only when the user asks for it.
//
// The map errs one way only. A file no rule knows is held by every check, so a new file costs
// time until it is given a line here, and never slips through. A rule is added to make a kind of
// change quicker, with the reason beside it.
//
// The checks named here are the ones the quick check does not already run: the tools that open a
// page. The ones with the real liquid run on the machine's GPU, where they take seconds, but for
// any in SOFT, which are not steady there and run on the CPU adapter as the full check runs
// them. There are none now.
import { readdirSync, readFileSync } from 'node:fs';
import { EVERY } from '../src/levels/index.js';
import { buildLevel } from '../src/level.js';

// The liquid checks that are not steady on the GPU, by their kinds: none. Two were here, and each
// was unsteady by a fault of its own that was found and mended, not by the GPU. The ice's failed four
// runs in five: a reading under its bar was said to two places and the bar asked again of what was
// said. The pipe's failed one run in five (one in ten when counted on 2026-11-20): its made-up basin's
// walls were lower than its spout, so a splash went over them and lay on the room's floor, and was
// counted as missing from the basin. A check that fails on the GPU and holds on the CPU adapter is
// looked into before it is put here.
export const SOFT = [];

// A kind whose check on the real liquid is another's: the flap and the tipper are worked
// together at a fork, a field of ice is the ice's, and where a crate can go (the lints of the crate and the treadle) is the crate's.
const LIQUID_OF = { flap: 'routing', tipper: 'routing', icefield: 'ice', crateways: 'crate' };

// The tools that open a page with no liquid in it. They hold the menus, the settings, a phone, a
// pad, the sound, the tuning panel, the plays' pilot, a game kept and put back, a session recorded and posted, the help screen read in a page, and a fault seen (its device
// lost on the CPU adapter, the one half of it that has a liquid: `node tools/fault.mjs --gpu` is run by hand with the landing run). Each is a file
// under tools/, named from there: a path written whole after a key is how tools/steady.mjs knows a
// file handed to the page, which these are not.
const PAGE = {
  house: 'house.mjs',
  settings: 'settings.mjs',
  phone: 'phone.mjs',
  pad: 'pad.mjs',
  kept: 'kept/dry.mjs',
  watch: 'watch/dry.mjs',
  offline: 'offline/dry.mjs',
  pilot: 'pilot.mjs',
  panel: 'panel.mjs',
  hear: 'hear.mjs',
  fault: 'fault.mjs',
  help: 'help/dry.mjs',
  hints: 'hints/dry.mjs',
  story: 'story/dry.mjs',
};
const tool = (file, ...args) => ({ file: `tools/${file}`, args });
// A check run with the liquid on WebGL2 (plans/webgl.md): the same tool, with `SLUICE_GL` in its environment, which `open()` reads.
// tools/land.mjs hands every other check an empty one, so a landing run begun with it set does not put the rest on WebGL2.
const onGL = (gl, file, ...args) => ({ ...tool(file, ...args), env: { SLUICE_GL: gl } });
// The levels played on WebGL2 in every landing run that asks for it: the first, the dyes, the rated pipes of the locks, and the raft,
// the tipper and the lift. Every level was played on it once by hand (the plan's part 4).
export const GL_PLAYS = ['one', 'seven', 'twelve', 'fourteen'];

// Every check a change can be asked for, by name: the file it runs and what it is told. `kinds`
// is the folders of tools/kinds that hold a check on the real liquid, and `levels` the ids of the
// levels; both are read from what is there, so a new kind or a new level is in the list unasked.
export function catalogue({ kinds = liquidKinds(), levels = EVERY.map((l) => l.id) } = {}) {
  const all = {};
  for (const [name, file] of Object.entries(PAGE)) all[name] = tool(file);
  all.liquid = tool('liquid.mjs', '--gpu');
  all.lens = tool('lens.mjs', '--gpu');
  all.tall = tool('tall/liquid.mjs', '--gpu');
  all.mixing = tool('mixing.mjs', '--gpu');
  for (const k of kinds) all[`kind:${k}`] = tool(`kinds/${k}/liquid.mjs`, ...(SOFT.includes(k) ? [] : ['--gpu']));
  for (const id of levels) all[`play:${id}`] = tool('play.mjs', '--gpu', '--level', id);
  // The liquid on WebGL2 (plans/webgl.md): its bench with each way of keeping counts, held to WebGPU's water, lost, and four plays.
  all['gl:liquid'] = tool('liquid.mjs', '--gpu', '--gl');
  all['gl:liquid:half'] = tool('liquid.mjs', '--gpu', '--gl=half');
  all['gl:same'] = tool('same.mjs', '--gpu');
  all['gl:fault'] = onGL('1', 'fault.mjs', '--gpu', '--only', 'liquid');
  // The post pass on WebGL2 (plans/webgl.md, part 6): the lens check of the picture, with its liquid.
  all['gl:lens'] = onGL('1', 'lens.mjs', '--gpu');
  // And its picture held to WebGPU's (part 7): the tool opens a page on each liquid itself, so it names no environment.
  all['gl:pictures'] = tool('lens.mjs', '--gpu', '--same');
  for (const id of GL_PLAYS.filter((id) => levels.includes(id))) all[`gl:play:${id}`] = onGL('1', 'play.mjs', '--gpu', '--level', id);
  // What a first-time player would find in a level (tools/novice.mjs, in Node): asked for by the level's own file alone, never by `all`, since the nineteen of
  // them together take half an hour and a change that is not to a level cannot change what they say.
  for (const id of levels) all[`novice:${id}`] = tool('novice.mjs', '--level', id, '--strict');
  // Each piece poured in its made-up level on the GPU and held to its card (tools/pieces/pour.mjs, plans/pieces.md).
  for (const p of pieceNames().filter((n) => !DRY.includes(n))) all[`piece:${p}`] = tool('pieces/pour.mjs', '--piece', p);
  return all;
}

export function liquidKinds(dir = new URL('./kinds/', import.meta.url)) {
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && readdirSync(new URL(`${d.name}/`, dir)).includes('liquid.mjs'))
    .map((d) => d.name)
    .sort();
}

// The pieces there are, by the names src/levels/pieces/index.js gives them (a file `funnel-jar.js` is the piece `funnelJar`), read from the folder so a new one is
// in the list unasked; and the levels whose files import a piece, read from their text.
// The pieces that hold no water, and so have no pour: their check is tools/pieces/check.mjs's (the proof and the first-time player's tool) alone.
const DRY = ['stairBack', 'standing'];
export function pieceNames(dir = new URL('../src/levels/pieces/', import.meta.url)) {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.js') && f !== 'index.js')
    .map((f) => f.slice(0, -3).replace(/-(\w)/g, (_, c) => c.toUpperCase()))
    .sort();
}
export function levelsWithPieces(dir = new URL('../src/levels/', import.meta.url)) {
  return EVERY.map((l) => l.id).filter((id) => {
    try {
      return /from '\.\/pieces\//.test(readFileSync(new URL(`${id}.js`, dir), 'utf8'));
    } catch {
      return false;
    }
  });
}

// Which levels have a part of each kind, from the levels themselves.
export function levelsWith() {
  const has = {};
  for (const { id } of EVERY) for (const p of buildLevel(id).parts ?? []) (has[p.kind] ??= new Set()).add(id);
  return has;
}

// The rules, tried in order; the first that knows a file answers for it. Each gives the names it
// asks for, and may use: `all` (every check), `plays` (every level's play), `kinds` (every kind's
// liquid check), `page` (every page tool), `gl` (every check of the liquid on WebGL2), or a name from the catalogue. A function is handed the
// match and what is known of the levels.
const WORDS = /\.md$|^plans\/|^shots\/|^tmp\/|^\.gitignore$|^\.claude\//;
const RULES = [
  // Words and pictures kept for reading: nothing runs them.
  [WORDS, () => [], 'words'],

  // A level and its play. The page tools that walk a level are asked for too, as they open the
  // levels by name; the lighting check stands on level five, the liquid's on level one and the page's check of another size on level six, the first tall one.
  [/^src\/levels\/(index|grid)\.js$/, () => ['plays', 'page', 'liquid', 'lens', 'tall'], 'every level'],
  [/^src\/levels\/(\w+)\.js$/, (m) => [`play:${m[1]}`, `novice:${m[1]}`, 'house', 'phone', 'pad', 'pilot', 'kept', ...(m[1] === 'five' ? ['lens'] : []), ...(m[1] === 'one' ? ['liquid'] : []), ...(m[1] === 'six' ? ['tall'] : [])], 'a level'],
  [/^tools\/plays\/pilot\.js$|^tools\/beats\.js$/, () => ['plays', 'pilot'], 'what every play is built on'],
  [/^tools\/plays\/(\w+)\.mjs$/, (m) => [`play:${m[1]}`], 'a play'],
  // The walking rule of level seventeen's ride: its play drives by it, and tools/ride.mjs --level runs it by hand (a tool no check runs).
  [/^tools\/plays\/walking\.js$/, () => ['play:seventeen'], "level seventeen's ride rule"],

  // A kind of part: its rules, its picture and its sound. Its own check on the real liquid, and
  // the play of every level that has one.
  [/^src\/(?:parts|pictures|effects)\/(?:index|common|place)\.js$/, () => ['kinds', 'plays', 'lens'], 'the kit every kind is built on'],
  // What the vessels that want a liquid share: it is no kind, and every kind that uses it is asked for, with the colours' own check.
  [/^src\/parts\/liquids\.js$/, () => ['kinds', 'plays', 'mixing'], 'what the vessels that want a liquid share'],
  // The guide the help screen reads (plans/help.md): it is no kind and no picture of one, and what it holds is words and the names of lessons, which the page draws.
  // `tools/help.mjs`, in the quick check, holds it in Node; what is left is the page that draws it.
  [/^src\/pictures\/guide\.js$/, () => ['page', 'hints'], 'the guide the help screen reads'],
  // Which room a game has come to and what it wants next (plans/hints.md): a rule with no page; `tools/hints.mjs` holds it in the quick check, the page that shows it is part 2's.
  [/^src\/hints\.js$/, () => ['page', 'hints'], 'the hints, which the page ticks'],
  // Where a hint's marker stands: the rule reads it through the page's wiring.
  [/^src\/pictures\/where\.js$/, () => ['kinds', 'plays', 'lens', 'hints'], 'where a hint\'s marker stands, which the kit every kind is built on holds too'],
  // The wall pictures are the help screen's lessons (`drawLesson` in the guide draws them): the mural asks for what it asked for as a kind, and for the help in a page.
  [/^src\/pictures\/mural\.js$/, (m, { has, kinds }) => [...forKind('mural', has, kinds), 'help'], 'the wall pictures, which the help screen draws as its lessons'],
  [/^src\/(?:parts|pictures|effects)\/(\w+)\.js$/, (m, { has, kinds }) => forKind(m[1], has, kinds), 'a kind of part'],
  [/^tools\/kinds\/(\w+)\/[^/]+$/, (m) => [`kind:${m[1]}`], "a kind's check on the liquid"],
  [/^tools\/kinds\/\w+\.mjs$|^tools\/lint\/\w+\.js$/, () => [], "a kind's check in Node, which the quick check runs"],
  [/^tools\/kinds\/\w+\.js$/, () => ['kinds', 'lens'], 'what the checks on the liquid are built on'],

  // How it looks: the drawing, the colours, the outline, the light and the two places. The
  // drawing's own checks are in the quick check; the lighting check and the pages are asked for.
  // The post pass on WebGPU is the picture WebGL2's is held to: a change to its shaders not made in the other's fails the two pictures held alike.
  [/^src\/post\.js$/, () => ['lens', 'house', 'phone', 'panel', 'tall', 'mixing', 'gl:pictures'], 'how it looks, and the picture WebGL2 is held to'],
  [/^src\/(?:places|lights|palette|draw|ink|fx|camera|gputime|font)\.js$/, () => ['lens', 'house', 'phone', 'panel', 'tall', 'mixing'], 'how it looks'],
  // The post pass on WebGL2 says the same picture a second time, and what both of them read (src/postlook.js) is said once: each asks for what the
  // pass on WebGPU asks for, and for the lens check on WebGL2 besides (the same check, with SLUICE_GL).
  [/^src\/(?:postlook|postgl)\.js$/, () => ['lens', 'house', 'phone', 'panel', 'tall', 'mixing', 'gl:lens', 'gl:pictures'], 'how it looks, on either liquid'],

  // The colours of the liquids, seen on the real liquid in a made-up level of their own.
  [/^tools\/mixing\.mjs$|^tools\/mixing\/\w+\.js$/, () => ['mixing'], 'a check, which is run'],

  // A level of another size: the made-up level and its check on the real liquid are its own; the check in Node is the quick check's.
  [/^tools\/tall\/(?:liquid\.mjs|level\.js)$/, () => ['tall'], 'a level of another size, on the liquid'],
  [/^tools\/tall\.mjs$/, () => [], 'a check in Node, which the quick check runs'],

  // The page round the game: menus, settings, the loading picture, touch and pad, the panel.
  [/^index\.html$|^manifest\.json$|^icons\/|^art\/|^src\/(?:hud|shell|settings-screen|help-screen|comic-screen|settings|loading|panel|story|comic)\.js$/, () => ['page'], 'the page round the game'],
  // The ending's climb (plans/ending.md): the curtain's line is held in Node by `tools/sparks.mjs`, which the quick check runs and which
  // so has no name here; what it asks for beside that is the page round it, and the play of the last level, whose end it is.
  [/^src\/curtain\.js$/, () => ['page', 'play:seventeen'], "the ending's curtain"],
  [/^src\/sound\.js$/, () => ['hear', 'house', 'settings', 'pad'], 'the sound'],

  // The tools that are checks answer for themselves; the ones the quick check runs, and the ones
  // no check runs, ask for nothing more.
  // The liquid on WebGL2 (plans/webgl.md) asks for every check of it; the tool that holds it to WebGPU's water for itself. The bench and the
  // fault check run on it as well as on WebGPU, so they ask for their own and the WebGL2 ones.
  [/^src\/liquidgl\.js$/, () => ['gl'], 'the liquid on WebGL2'],
  // Which liquid a page runs on (plans/webgl.md part 8): held in Node by tools/liquids.mjs, which the quick check runs; the fallback and the
  // message for neither by the page checks (house and phone), WebGPU chosen by the liquid's own check and a play, and `?gl` by the WebGL2 ones.
  [/^src\/liquids\.js$/, () => ['page', 'liquid', 'gl', 'play:one'], 'which liquid a page runs on'],
  [/^tools\/liquids\.mjs$/, () => [], 'a check in Node, which the quick check runs'],
  [/^tools\/same\.mjs$/, () => ['gl:same'], 'a check, which is run'],
  [/^tools\/(liquid|fault)\.mjs$/, (m) => [m[1], ...(m[1] === 'liquid' ? ['gl:liquid', 'gl:liquid:half'] : ['gl:fault'])], 'a check, which is run, on either liquid'],
  [/^tools\/lens\.mjs$/, () => ['lens', 'gl:lens', 'gl:pictures'], 'a check, which is run, on either liquid, and the two pictures held alike'],
  [/^tools\/(house|settings|phone|pad|pilot|panel|hear|liquid|lens|fault)\.mjs$/, (m) => [m[1]], 'a check, which is run'],
  [/^tools\/help\/dry\.mjs$/, () => ['help'], 'a check, which is run'],
  [/^tools\/hints\/dry\.mjs$/, () => ['hints'], 'a check, which is run'],
  // The story's page (plans/story.md part 2): its check in a page, dry, with no GPU. The pages, the staging and the shell it is told by are the page round the game, which asks for every page tool, this one among them.
  [/^tools\/story\/dry\.mjs$/, () => ['story'], 'a check, which is run'],
  // What a hint draws on the readouts' canvas (plans/hints.md): the page round the game, and its own check in a page.
  [/^src\/hint-screen\.js$/, () => ['page', 'hints'], 'what a hint draws'],
  [/^tools\/hints\.mjs$/, () => [], 'a check in Node, which the quick check runs'],
  // What the page does with a thing that went wrong (plans/harden.md, part 4): the rule is held in Node by tools/fault.mjs, which is the page check as well, and the message
  // is index.html's and src/main.js's; the shell's frame and the phone are what it is shown on.
  [/^src\/fault\.js$/, () => ['fault', 'house', 'phone'], 'what the page does with a fault'],
  [/^tools\/kept\/dry\.mjs$/, () => ['kept'], 'a check, which is run'],
  [/^tools\/watch\/dry\.mjs$/, () => ['watch'], 'a check, which is run'],
  [/^tools\/kept\/(?:keep|page)\.js$/, () => ['kept', 'plays'], 'keeping a game, which the plays do'],
  [/^tools\/play\.mjs$/, () => ['plays', ...GL_PLAYS.map((id) => `gl:play:${id}`)], 'the tool every play runs in, on either liquid'],
  [/^tools\/(?:steady|bound|loading|rules|lint|golden|jet|down|slots|sparks|drawn|shapes|help|story|levels|reach|touched|land)\.m?js$|^tools\/golden\.json$|^tools\/kept\/check\.mjs$|^tools\/wander\/|^tools\/watch\.mjs$|^tools\/watch\//, () => [], 'a check in Node, which the quick check runs'],
  // The release (plans/installed.md): the worker, the tool that ships it and the page's side of it are held in Node by tools/offline.mjs, in
  // the quick check, and in a real browser, served gzipped from a sub-path, by tools/offline/dry.mjs (`offline`); netlify.toml is read by Netlify alone.
  [/^src\/(?:worker|offline)\.js$|^tools\/ship\.mjs$|^tools\/offline\/dry\.mjs$/, () => ['offline'], 'the release, its worker and the page that keeps itself, in a page'],
  [/^tools\/offline\.mjs$/, () => [], 'a check in Node, which the quick check runs'],
  [/^netlify\.toml$/, () => [], "Netlify's own file, which no check runs"],
  [/^tools\/(?:look|perf|pour|wander|water|ride|scored)\.mjs$|^tools\/perf\.json$/, () => [], 'a tool no check runs'],
  // The ride (plans/finale.md, M): a body carried down a made-up channel by a stream, measured by hand on the GPU. No check runs it or parses its level.
  [/^tools\/ride\//, () => [], 'the ride\'s made-up channel, which no check runs'],
  // The water count (tools/water/count.js) is read by the tool of that name and held in Node by tools/water/check.mjs, which the quick check runs.
  [/^tools\/water\//, () => [], 'a check in Node, which the quick check runs'],
  // What a first-time player would find (tools/novice.mjs, plans/novice.md): a report in Node that no check runs; its working parts are held by tools/novice/check.mjs, which the quick check runs.
  [/^tools\/novice(?:\.mjs$|\/)/, () => [], 'a tool in Node, held by its own check, which the quick check runs'],
  // The pieces (plans/pieces.md): a piece's file asks for its own pour and the play and first-time player's check of every level drawn from pieces; the index, the rig and
  // the pour tool ask for every piece's pour; their check in Node is the quick check's.
  [/^src\/levels\/pieces\/index\.js$/, () => [...pieceNames().filter((n) => !DRY.includes(n)).map((p) => `piece:${p}`), ...levelsWithPieces().flatMap((id) => [`play:${id}`, `novice:${id}`])], 'the list of pieces'],
  [/^src\/levels\/pieces\/([\w-]+)\.js$/, (m) => [...((n) => (DRY.includes(n) ? [] : [`piece:${n}`]))(m[1].replace(/-(\w)/g, (_, c) => c.toUpperCase())), ...levelsWithPieces().flatMap((id) => [`play:${id}`, `novice:${id}`])], 'a piece a level is drawn from'],
  [/^tools\/pieces\/(?:rig\.js|pour\.mjs)$/, () => pieceNames().filter((n) => !DRY.includes(n)).map((p) => `piece:${p}`), 'the made-up levels the pieces are poured in, and the pour'],
  [/^tools\/pieces\/check\.mjs$/, () => [], 'a check in Node, which the quick check runs'],
  // The film tools (shoot, sheet, cut) read the game through a play and write only under tmp/film/; their own check, in Node and with
  // ffmpeg, is tools/film/check.mjs, run by hand.
  // The story's measuring tool (plans/story.md, part 4) reads a painted page with ffmpeg and writes under tmp/story/; run by hand, in no check.
  [/^tools\/story\/measure\.mjs$/, () => [], 'the story page measuring tool, which needs ffmpeg and no check runs'],
  [/^tools\/film\//, () => [], 'the film tools, which no check runs but their own'],

  // The recorder (plans/watch.md) is told what the game did on every live step and writes nothing
  // of it, which the quick check holds in Node; what is left to see is the page with it in: every
  // page tool, and one play on the real liquid. It knows no kind, no level and nothing of the liquid.
  [/^src\/record\.js$/, () => ['page', 'play:one'], 'the recorder'],

  // Everything else that is known is the heart of it: the game's rules, the level's shape, the
  // liquid, the frame, the input, the save, and what every tool opens a page with.
  [/^src\/(?:game|level|liquid|returns|tuning|main|input|ghost|save)\.js$/, () => ['all'], 'the heart of the game'],
  [/^tools\/browser\.mjs$|^serve\.mjs$|^package\.json$/, () => ['all'], 'what every check is run with'],
];

function forKind(kind, has, kinds) {
  const liquid = LIQUID_OF[kind] ?? kind;
  return [...(kinds.includes(liquid) ? [`kind:${liquid}`] : []), ...[...(has[kind] ?? [])].map((id) => `play:${id}`)];
}

// What a list of changed files asks for. Gives `runs`, the names in the catalogue's order;
// `why`, for each name the files that asked for it; `rule`, for each file the rule that knew it;
// and `unknown`, the files no rule knew, each of which has asked for everything.
export function needs(files, { kinds = liquidKinds(), has = levelsWith(), levels = EVERY.map((l) => l.id) } = {}) {
  const all = Object.keys(catalogue({ kinds, levels }));
  const groups = {
    all: all.filter((n) => !n.startsWith('novice:')),
    plays: levels.map((id) => `play:${id}`),
    kinds: kinds.map((k) => `kind:${k}`),
    page: Object.keys(PAGE),
    gl: all.filter((n) => n.startsWith('gl:')),
  };
  const why = new Map();
  const rule = new Map();
  const unknown = [];
  for (const f of files) {
    const found = RULES.find(([re]) => re.test(f));
    let names;
    if (found) {
      names = found[1](f.match(found[0]), { has, kinds });
      rule.set(f, found[2]);
    } else {
      names = ['all'];
      unknown.push(f);
      rule.set(f, 'not known to the map');
    }
    for (const n of names.flatMap((n) => groups[n] ?? [n])) {
      if (!all.includes(n)) continue; // A play of a level that has gone, or a kind with no check of its own.
      if (!why.has(n)) why.set(n, []);
      why.get(n).push(f);
    }
  }
  return { runs: all.filter((n) => why.has(n)), why, rule, unknown };
}
