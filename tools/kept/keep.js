// A play kept at the start of each of its beats, and begun again from one: what `node tools/play.mjs
// --keep` writes and `--from "<stage>"` reads (see tools/play.mjs). It is not a check itself, which is
// why it is not an .mjs.
//
// A kept state is one file, tmp/kept/<level>/<stage>.json, holding everything a beat can lean on that
// a fresh page would not have:
//
//   snapshot   the whole game, as `sluice.snapshot(true)` gives it: the clock, the run, the player,
//              what they hold, every part's state, and the level it is a game of
//   particles  every particle of the liquid as it is, its six floats' bytes in base64 (not the
//              coarse map `sluice.water()` gives)
//   sources    the table of inlets the liquid has now: the level's, as a part has since changed it
//   sensors, seen   the liquid's last readings and the boxes they were read in, so that a part reads
//              on the first steps what it read the step before it was kept, not nothing
//   log        the page's last 400 events (`sluice.log`), which a beat reads to see what was said
//   splits     the run's splits so far, by the game's clock
//   held       the controls held as the beat began
//
// and, to say what it is: the level's id, the stage and the beat's place in the play, the game's
// clock, the speed and the machine it was kept at, when, and `digest`, a digest of the level as built
// (its tiles and its parts). Begun from a state whose digest is not the level's as it is now, the tool
// says so and goes on: a builder changing a later room wants exactly that, and the whole play is run
// once before the level lands.
//
// Not kept, and why: the ghost being recorded (its record is shut in a closure of src/ghost.js, which
// has no way to be handed one back), so a run begun from a stage that reaches the exit saves a ghost
// of what it played and no more; the liquid's last window of density, which the liquid alone holds and
// clears at a reset, so the first window after a put lands a few steps after it, as after a restart;
// and the count of the liquid's steps, which nothing in the rules reads.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { toPlain } from '../wander/plain.js';

export const KEPT_DIR = join('tmp', 'kept');

// A digest of the level as built: its tiles and its parts, as they would be carried out of the page.
export const digestOf = (level) => createHash('sha256').update(toPlain({ tiles: level.tiles, parts: level.parts })).digest('hex').slice(0, 16);

export const fileName = (stage) => `${stage.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.json`;

// What a beat begun at `from` is, or why it cannot be begun: a stage the play does not begin a beat
// at is refused by name, with the stages it does; one with nothing kept says how to keep it. A kept
// state whose digest is not the level's now is begun from all the same, and `say` says so plainly.
export function planFrom({ id, from, stages, dir = KEPT_DIR, digest }) {
  const at = stages.indexOf(from);
  if (at < 0) return { refused: `level "${id}" has no beat that begins at "${from}": its play begins one at ${stages.map((s) => `"${s}"`).join(', ')}` };
  const file = join(dir, id, fileName(from));
  const how = `node tools/play.mjs --level ${id} --keep${dir === KEPT_DIR ? '' : ` --kept ${dir}`} --gpu`;
  if (!existsSync(file)) return { refused: `nothing is kept for level "${id}" at "${from}" (${file} is not there): keep it with \`${how}\`, which keeps the start of every beat` };
  let kept;
  try {
    kept = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    return { refused: `what is kept at "${from}" (${file}) cannot be read (${e.message}): keep it again with \`${how}\`` };
  }
  if (kept.level !== id || kept.stage !== from) return { refused: `${file} is not level "${id}" at "${from}" but level "${kept.level}" at "${kept.stage}": keep it again with \`${how}\`` };
  const say = [];
  if (kept.digest !== digest)
    say.push(
      `STALE what is kept at "${from}" was kept from level "${id}" as it was built ${kept.keptAt} (digest ${kept.digest}), and the level is not that now (digest ${digest}): its tiles or its parts have changed since. Begun from it all the same; keep it again with \`${how}\`, and play the whole level once before it lands`,
    );
  return { at, file, kept, say, bytes: statSync(file).size };
}

// Pauses the game, so that the game, its particles and the page's own state are read as one moment,
// whatever the speed; and lets it go on as it was. A pause stops the game's clock and the liquid both.
const paused = async (tool, work) => {
  const was = await tool.read(() => sluice.shell.state);
  if (was === 'playing') await tool.read(() => sluice.pause());
  try {
    return await work();
  } finally {
    if (was === 'playing') await tool.read(() => sluice.resume());
  }
};

// Keeps the page as it stands, at the start of the beat `beat` (its index in the play) begun at
// `stage`. Gives back the file and its size.
export async function keep(tool, { id, stage, beat, digest, dir = KEPT_DIR, mode, speed }) {
  const state = await paused(tool, () =>
    tool.read(async () => {
      const { toBase64 } = await import('/tools/kept/page.js');
      const snapshot = await sluice.snapshot(true);
      const k = await sluice.kept.take();
      return { snapshot, ...k, count: k.particles.length / 6, particles: toBase64(k.particles), sensors: [...k.sensors], seen: [...k.seen], log: JSON.parse(JSON.stringify(sluice.log)), held: sluice.held };
    }),
  );
  const at = JSON.parse(state.snapshot).snapshot.time;
  const out = { level: id, stage, beat, at, digest, keptAt: new Date().toISOString(), mode, speed, count: state.count, ...state };
  mkdirSync(join(dir, id), { recursive: true });
  const file = join(dir, id, fileName(stage));
  writeFileSync(file, JSON.stringify(out));
  return { file, bytes: statSync(file).size, at, count: state.count };
}

// Clears what is kept of a level, before a whole play keeps it again, so that nothing of an older run
// is left beside the new one.
export function clearKept(id, dir = KEPT_DIR) {
  const d = join(dir, id);
  if (!existsSync(d)) return 0;
  const files = readdirSync(d).filter((f) => f.endsWith('.json'));
  for (const f of files) rmSync(join(d, f));
  return files.length;
}

// Puts a kept state back into the page, with the game paused while it is done; then reads the game
// and the particles back at once, before a step, and says whether each is what was kept: the game's
// snapshot as text, and the particles bit for bit. The controls held are held again as it lets go.
export async function putBack(tool, kept) {
  const back = await paused(tool, async () => {
    const r = await tool.read(async (k) => {
      const { readKept, toBase64 } = await import('/tools/kept/page.js');
      await sluice.kept.put(readKept(k, sluice.game.level));
      const snapshot = await sluice.snapshot();
      const now = await sluice.kept.take();
      return { snapshot, particles: toBase64(now.particles), sources: now.sources, splits: now.splits, log: JSON.stringify(sluice.log) };
    }, kept);
    await tool.hold(kept.held);
    return r;
  });
  const keptGame = JSON.stringify(JSON.parse(kept.snapshot).snapshot);
  const game = JSON.stringify(JSON.parse(back.snapshot).snapshot) === keptGame;
  const particles = back.particles === kept.particles;
  const rest = JSON.stringify(back.sources) === JSON.stringify(kept.sources) && JSON.stringify(back.splits) === JSON.stringify(kept.splits) && back.log === JSON.stringify(kept.log);
  return { game, particles, rest };
}
