// A level's play as tools/play.mjs and tools/wander.mjs run it: a list of beats, each beginning at a
// stage of the level. It is not a check itself, which is why it is not an .mjs.
//
// A play, tools/plays/<id>.mjs, exports
//
//   setup(kit)   pure: it reads the level's parts (`kit.parts`, `kit.byId`) and makes the helpers its
//                beats share, and gives them back as an object. It touches nothing in the page: a
//                helper may drive the page when a beat calls it, never while it is made.
//   opening      optional, `async (kit) => {}`: what comes before the first stage, run only when the
//                play is run from its start.
//   beats        in order, each `{ stage, run(kit) }`: `stage` the name of the stage of the level (in
//                its `stages`) the beat begins at, and `run` the beat, which uses only the kit, the
//                set-up's helpers (handed in the kit beside it), and what it reads from the page.
//
// The kit is what tools/browser.mjs gives (`read`, `teleport`, `hold`, `waitGame`, `waitFor`,
// `gameTime`, `page`, `speed`), `check(name, ok, detail)`, `shot(name)`, and the level's `parts` and
// `byId` as the game was built from them. A beat leans on nothing an earlier beat left in a variable:
// it may be begun from what was kept at its stage (`node tools/play.mjs --from "<stage>"`), and the
// page and the game are all that is kept.
import { existsSync } from 'node:fs';

// The play of level `id`, checked for its shape: a refusal says what is wrong, by name.
export async function loadPlay(id, stages = null) {
  const file = new URL(`./plays/${id}.mjs`, import.meta.url);
  if (!existsSync(file)) return { refused: `level "${id}" has no play script: tools/plays/${id}.mjs is not there` };
  const m = await import(file.href);
  const where = `tools/plays/${id}.mjs`;
  if (typeof m.default === 'function' && !m.beats) return { refused: `${where} is a play of the old shape, one function: it now exports \`setup\`, \`beats\` and, if it wants one, \`opening\` (see tools/beats.js)` };
  if (typeof m.setup !== 'function') return { refused: `${where} exports no \`setup(kit)\`` };
  if (!Array.isArray(m.beats) || !m.beats.length) return { refused: `${where} exports no \`beats\`, or none in it` };
  if (m.opening !== undefined && typeof m.opening !== 'function') return { refused: `${where} exports an \`opening\` that is not a function` };
  for (const [i, b] of m.beats.entries()) {
    if (!b || typeof b.stage !== 'string' || typeof b.run !== 'function') return { refused: `${where}: beat ${i + 1} is not \`{ stage, run(kit) }\`` };
    if (stages && !stages.includes(b.stage)) return { refused: `${where}: beat ${i + 1} begins at "${b.stage}", which is not a stage of level "${id}" (its stages are ${stages.map((s) => `"${s}"`).join(', ')})` };
  }
  const named = m.beats.map((b) => b.stage);
  const twice = named.find((s, i) => named.indexOf(s) !== i);
  if (twice) return { refused: `${where}: two beats begin at "${twice}"` };
  return { setup: m.setup, opening: m.opening ?? null, beats: m.beats, stages: named };
}

// The kit a beat is handed: `base` with the set-up's helpers beside it. A helper may not take the
// name of anything in the kit.
export function kitFor(play, base) {
  const helpers = play.setup(base) ?? {};
  const clash = Object.keys(helpers).find((k) => Object.hasOwn(base, k));
  if (clash) throw new Error(`the play's set-up makes a helper called "${clash}", which is the kit's own`);
  return { ...base, ...helpers };
}

// Runs the beats from the one at `from` (its index; 0 and the opening when the play is run from its
// start), calling `before(i, beat)` and then `hook(stage)` before each, as a play called
// `await stage(name)` where it came to one, and `after(i, beat)` once it is done.
export async function runBeats(play, kit, { from = 0, before = async () => {}, hook = async () => {}, after = async () => {} } = {}) {
  if (from === 0 && play.opening) await play.opening(kit);
  for (let i = from; i < play.beats.length; i++) {
    const beat = play.beats[i];
    await before(i, beat);
    await hook(beat.stage);
    await beat.run(kit);
    await after(i, beat);
  }
}
