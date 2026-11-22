// What a film's edit list means: read as if anyone had written it, laid out on the film's clock to
// the frame, and turned into the ffmpeg commands that make each shot and join them. Nothing here
// runs anything or reads a file, so tools/film/check.mjs holds it in Node.
// It is not a tool itself, which is why it is not an .mjs.
//
// A film (tools/film/films/<name>.js, its default export) is
//
//   name      what its file is called when cut: <name>.mp4
//   length    seconds; the shots must come to exactly this, or the film is refused with the difference
//   bpm       beats a minute, if the film is cut to a beat: a shot's `beats` and the score's cues count in them
//   shots     in order, each one of the three kinds below
//   score     { root, wet, gain, cues: [{ at, play, for, gain, build }] }, see tools/film/score.js
//   sound     how loud the takes' own sound is under the score (0.5 if not said); a shot may say its own
//   look      { contrast, saturation, vignette, grain }: the grade over the whole film, each optional
//   out       seconds of fade to black at the very end (none if not said)
//
// A shot is one of
//
//   { take: 'seven', at: 41.2 }     a piece of a take (tools/film/shoot.mjs), from `at` seconds of it;
//                                   `speed` (1; 0.5 is slow motion, the frames repeated), `sound`
//   { picture: 'art/title.webp' }   a still, by its path from the project's root; `hard: true` for pixel
//                                   art, scaled with hard pixels
//   { card: ['OPEN', 'THE VALVES'] }  words on the dark, in the film's lettering (tools/film/letters.js);
//                                   `ink` (a palette name, or one a line; white if not said), `scale`
//                                   (pixels a cell at 480 wide, to fit if not)
//
// and any shot may say
//
//   beats or for   how long, in beats of the film's bpm or in seconds: one of them, always
//   in        how it arrives: 'cut' (the default), 'flash' (out of white, with the picture's colours
//             split for a moment) or 'black' (a fade up); `inFor` seconds
//   out       how it leaves: 'cut', 'black' or 'white'; `outFor` seconds
//   push      [from, to]: a slow move in or out over the shot, as magnifications of 1 or more
//   punch     a jolt of magnification at its first frame that settles in a quarter of a second
//   shake     pixels of shake at its first frame, dying away; it wants a push or a punch for room
//   aim       [x, y] from 0 to 1: where in the picture a magnification closes on (the middle if not said)
//   words     { say, at, y, scale, ink, plate }: lettering laid over it from `at` seconds in, centred
//             across, its middle `y` of the way down (0.82), `scale` pixels a cell at full size (8),
//             on a `plate` of a palette's colour if the picture is too busy to read words over; `ink` may be one a line
//
// What it does not do: dissolve one shot into another (a trailer cuts), or bend time within a shot.
import { VOICES, refuseScore } from './score.js';

// The film's frame. A draft is half of it each way, for looking at a cut quickly.
export const FRAME = { w: 1920, h: 1080, fps: 60 };

const SHOT = {
  common: ['beats', 'for', 'in', 'inFor', 'out', 'outFor', 'push', 'punch', 'shake', 'aim', 'words'],
  take: ['take', 'at', 'speed', 'sound'],
  picture: ['picture', 'hard'],
  card: ['card', 'ink', 'scale'],
};
const FILM = ['name', 'length', 'bpm', 'shots', 'score', 'sound', 'look', 'out'];
const INS = { cut: 0, flash: 0.14, black: 0.5 };
const OUTS = { cut: 0, black: 0.4, white: 0.12 };
const num = (v) => typeof v === 'number' && Number.isFinite(v);
const pair = (v, lo, hi) => Array.isArray(v) && v.length === 2 && v.every((x) => num(x) && x >= lo && x <= hi);

// The film laid out: `refused` (sentences; the film is not cut if there are any), `warned` (things
// a person should know and may mean), and each shot with its `kind`, where it starts and how many
// frames it is. `takes` is the logs of the takes there are, by name.
export function planFilm(film, takes = {}) {
  const refused = [];
  const warned = [];
  if (!film || typeof film !== 'object') return { refused: ['a film is an object: see the top of tools/film/plan.js'], warned, shots: [] };
  const extra = Object.keys(film).filter((k) => !FILM.includes(k));
  if (extra.length) refused.push(`the film says ${extra.map((k) => `\`${k}\``).join(', ')}, which a film does not have: it has ${FILM.join(', ')}`);
  if (typeof film.name !== 'string' || !/^[a-z0-9-]+$/.test(film.name)) refused.push('a film has a `name` of small letters, digits and dashes, which its file is called by');
  if (!(num(film.length) && film.length > 0)) refused.push('a film says its `length` in seconds');
  if (film.bpm !== undefined && !(num(film.bpm) && film.bpm > 20 && film.bpm < 400)) refused.push(`a film's \`bpm\` is beats a minute, not ${film.bpm}`);
  if (!Array.isArray(film.shots) || !film.shots.length) return { refused: [...refused, 'a film has `shots`, a list with something in it'], warned, shots: [] };
  refused.push(...refuseScore({ bpm: film.bpm, cues: film.score?.cues ?? [] }).map((s) => `the score: ${s}`));

  const beat = film.bpm ? 60 / film.bpm : null;
  let clock = 0;
  const shots = film.shots.map((shot, i) => {
    const where = `shot ${i + 1}`;
    const kinds = ['take', 'picture', 'card'].filter((k) => shot?.[k] !== undefined);
    if (kinds.length !== 1) {
      refused.push(`${where} is ${kinds.length ? `${kinds.join(' and ')} at once` : 'none of a take, a picture or a card'}`);
      return null;
    }
    const kind = kinds[0];
    const unknown = Object.keys(shot).filter((k) => !SHOT.common.includes(k) && !SHOT[kind].includes(k));
    if (unknown.length) refused.push(`${where} (a ${kind}) says ${unknown.map((k) => `\`${k}\``).join(', ')}, which a ${kind} does not have: it has ${[...SHOT[kind], ...SHOT.common].join(', ')}`);
    if ((shot.beats === undefined) === (shot.for === undefined)) refused.push(`${where} says how long it is once, as \`beats\` or as \`for\``);
    if (shot.beats !== undefined && !beat) refused.push(`${where} is counted in beats, and the film has no \`bpm\``);
    const seconds = shot.beats !== undefined ? shot.beats * (beat ?? 0) : shot.for;
    if (!(num(seconds) && seconds > 0)) refused.push(`${where} has no length`);
    if (shot.in !== undefined && !(shot.in in INS)) refused.push(`${where} comes \`in\` by "${shot.in}", which is none of ${Object.keys(INS).join(', ')}`);
    if (shot.out !== undefined && !(shot.out in OUTS)) refused.push(`${where} goes \`out\` by "${shot.out}", which is none of ${Object.keys(OUTS).join(', ')}`);
    if (shot.push !== undefined && !pair(shot.push, 1, 4)) refused.push(`${where}'s \`push\` is two magnifications from 1 to 4, [from, to]`);
    if (shot.aim !== undefined && !pair(shot.aim, 0, 1)) refused.push(`${where}'s \`aim\` is [x, y], each from 0 to 1`);
    if (shot.punch !== undefined && !(num(shot.punch) && shot.punch >= 0 && shot.punch <= 1)) refused.push(`${where}'s \`punch\` is a magnification added, from 0 to 1`);
    if (shot.shake !== undefined && !(num(shot.shake) && shot.shake >= 0 && shot.shake <= 80)) refused.push(`${where}'s \`shake\` is in pixels, from 0 to 80`);
    if (shot.words !== undefined && !(typeof shot.words?.say === 'string' || Array.isArray(shot.words?.say))) refused.push(`${where}'s \`words\` say nothing: { say: 'PLAY NOW' }`);
    const span = (num(seconds) ? seconds : 0) * (shot.speed ?? 1);
    if (kind === 'take') {
      const take = takes[shot.take];
      if (!take) refused.push(`${where} is from the take "${shot.take}", and there is none: the takes are ${Object.keys(takes).join(', ') || 'none yet (node tools/film/shoot.mjs --level <id>)'}`);
      if (!(num(shot.at) && shot.at >= 0)) refused.push(`${where} says where in its take it begins, \`at\` seconds`);
      if (shot.speed !== undefined && !(num(shot.speed) && shot.speed >= 0.25 && shot.speed <= 4)) refused.push(`${where}'s \`speed\` is from 0.25 to 4`);
      if (take && num(shot.at) && shot.at + span > take.length) refused.push(`${where} runs to ${(shot.at + span).toFixed(2)}s of the take "${shot.take}", which is ${take.length.toFixed(2)}s long`);
      const jumps = (take?.jumps ?? []).filter((t) => t > shot.at + 0.02 && t < shot.at + span);
      if (jumps.length) warned.push(`${where}: the player is moved by hand at ${jumps.map((t) => t.toFixed(2)).join(', ')}s of the take "${shot.take}", inside the shot`);
    }
    // Laid on the film's clock by where it starts and ends, each rounded to a frame, so that a
    // length that is no whole number of frames does not drift the shots after it.
    const frame0 = Math.round(clock * FRAME.fps);
    clock += num(seconds) ? seconds : 0;
    const frames = Math.round(clock * FRAME.fps) - frame0;
    return { ...shot, kind, index: i, start: frame0 / FRAME.fps, frame0, frames, seconds: frames / FRAME.fps };
  });
  const frames = Math.round(clock * FRAME.fps);
  if (num(film.length) && frames !== Math.round(film.length * FRAME.fps)) {
    const off = clock - film.length;
    refused.push(`the shots come to ${clock.toFixed(3)}s and the film is to be ${film.length}s: ${Math.abs(off).toFixed(3)}s ${off > 0 ? 'too long' : 'too short'}${beat ? ` (${(Math.abs(off) / beat).toFixed(2)} beats)` : ''}`);
  }
  return { refused, warned, shots: shots.filter(Boolean), frames, seconds: frames / FRAME.fps, beat };
}

// The magnification of a shot at output frame `on`, as ffmpeg's zoompan reads it, or null if the
// shot does not move.
const moves = (shot) => shot.push || shot.punch || shot.shake;
function zoompan(shot, size) {
  const [from, to] = shot.push ?? [1, 1];
  const [ax, ay] = shot.aim ?? [0.5, 0.5];
  const t = `on/${FRAME.fps}`;
  const z = `${from}+(${to - from})*on/${shot.frames}${shot.punch ? `+${shot.punch}*exp(-12*${t})` : ''}`;
  // The shake is in pixels of the finished frame; the picture it moves over is twice that size.
  const shake = (fn, rate) => (shot.shake ? `+${shot.shake * 2}*exp(-8*${t})*${fn}(${rate}*${t})` : '');
  return `zoompan=z='${z}':x='(iw-iw/zoom)*${ax}${shake('sin', 53)}':y='(ih-ih/zoom)*${ay}${shake('cos', 61)}':d=1:s=${size.w}x${size.h}:fps=${FRAME.fps}`;
}

// The ffmpeg arguments that make one shot as a file of its own: `size` by `size`, sixty frames a
// second, exactly `shot.frames` long, with sound of the same length (silence, for a still). `source`
// is the take's film or the still's file; `words`, if the shot has them, their lettering's file.
export function shotArgs(shot, { source, words = null, out, size = FRAME, sound = 0.5 }) {
  const sec = shot.seconds;
  const speed = shot.speed ?? 1;
  const inputs = [];
  const chain = [];
  // The picture is brought to twice the frame before it is moved over, so that a slow move goes by
  // half pixels and does not judder; a shot that holds still is brought to the frame at once.
  const over = moves(shot) ? { w: size.w * 2, h: size.h * 2 } : size;
  if (shot.kind === 'take') {
    inputs.push('-ss', String(shot.at), '-t', String(sec * speed + 0.5), '-i', source);
    chain.push(`setpts=(PTS-STARTPTS)/${speed}`, `fps=${FRAME.fps}`, `scale=${over.w}:${over.h}:flags=neighbor`);
  } else {
    inputs.push('-loop', '1', '-framerate', String(FRAME.fps), '-t', String(sec + 0.5), '-i', source);
    const hard = shot.kind === 'card' || shot.hard;
    chain.push(hard ? `scale=${over.w}:${over.h}:flags=neighbor` : `scale=${over.w}:${over.h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${over.w}:${over.h}`);
  }
  if (moves(shot)) chain.push(zoompan(shot, size));
  chain.push('setsar=1');
  let filter = `[0:v]${chain.join(',')}[pic]`;
  let last = 'pic';
  if (words) {
    const w = shot.words;
    const at = w.at ?? 0;
    const k = Math.max(1, Math.round(((w.scale ?? 8) * size.w) / FRAME.w));
    inputs.push('-loop', '1', '-framerate', String(FRAME.fps), '-t', String(sec + 0.5), '-i', words);
    filter += `;[1:v]format=rgba,scale=iw*${k}:ih*${k}:flags=neighbor,fade=t=in:st=${at}:d=0.18:alpha=1[words];[pic][words]overlay=x=(W-w)/2:y=H*${w.y ?? 0.82}-h/2:enable='gte(t,${at})'[lettered]`;
    last = 'lettered';
  }
  // How it arrives and leaves, over the words too. A flash is the picture arriving out of white with
  // its red and blue apart, and settling.
  const inFor = shot.inFor ?? INS[shot.in ?? 'cut'];
  const outFor = shot.outFor ?? OUTS[shot.out ?? 'cut'];
  const ends = [];
  if (shot.in === 'flash') ends.push(`rgbashift=rh=-${Math.round(size.w / 160)}:bh=${Math.round(size.w / 160)}:enable='lt(t,${(inFor * 0.7).toFixed(3)})'`, `fade=t=in:st=0:d=${inFor}:color=white`);
  if (shot.in === 'black') ends.push(`fade=t=in:st=0:d=${inFor}:color=black`);
  if (outFor) ends.push(`fade=t=out:st=${(sec - outFor).toFixed(4)}:d=${outFor}:color=${shot.out}`);
  filter += `;[${last}]${[...ends, 'format=yuv420p'].join(',')}[v]`;
  let audio;
  if (shot.kind === 'take') {
    const gain = shot.sound ?? sound;
    filter += `;[0:a]${speed === 1 ? '' : `atempo=${speed},`}volume=${gain},afade=t=in:d=0.03,afade=t=out:st=${Math.max(0, sec - 0.05).toFixed(4)}:d=0.05,apad,atrim=duration=${sec}[a]`;
    audio = '[a]';
  } else {
    inputs.push('-f', 'lavfi', '-t', String(sec), '-i', 'anullsrc=r=48000:cl=stereo');
    audio = `${words ? 2 : 1}:a`;
  }
  return ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', filter, '-map', '[v]', '-map', audio, '-frames:v', String(shot.frames), '-r', String(FRAME.fps), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '10', '-pix_fmt', 'yuv420p', '-c:a', 'pcm_s16le', '-ar', '48000', '-ac', '2', '-t', String(sec), out];
}

// The ffmpeg arguments that join the shots (`list`, a file of them for the concat reader), lay the
// score under the takes' own sound, grade the whole and write the film. The sound has what is under
// hearing taken off it and is held a little under full: held at 0.94, the encoder's own overshoot
// took the first cut to full scale.
export function finishArgs(film, plan, { list, score, out }) {
  const look = { contrast: 1.05, saturation: 1.1, vignette: 0.5, grain: 3, ...(film.look ?? {}) };
  const grade = [`eq=contrast=${look.contrast}:saturation=${look.saturation}`];
  if (look.vignette) grade.push(`vignette=angle=${look.vignette}`);
  if (look.grain) grade.push(`noise=alls=${look.grain}:allf=t`);
  if (film.out) grade.push(`fade=t=out:st=${(plan.seconds - film.out).toFixed(4)}:d=${film.out}`);
  const filter = `[0:v]${grade.join(',')},format=yuv420p[v];[1:a]volume=${film.score?.gain ?? 1}[score];[0:a][score]amix=inputs=2:normalize=0,highpass=f=30,alimiter=limit=0.84:level=0${film.out ? `,afade=t=out:st=${(plan.seconds - film.out).toFixed(4)}:d=${film.out}` : ''}[a]`;
  return ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-i', score, '-filter_complex', filter, '-map', '[v]', '-map', '[a]', '-frames:v', String(plan.frames), '-r', String(FRAME.fps), '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-maxrate', '20M', '-bufsize', '40M', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', '-t', String(plan.seconds), out];
}

// The plan in words, a line a shot, for a person to read before anything is cut.
export function sayPlan(film, plan) {
  const lines = plan.shots.map((s) => {
    const what = s.kind === 'take' ? `take ${s.take} from ${s.at.toFixed(2)}s${(s.speed ?? 1) !== 1 ? ` at ${s.speed}x` : ''}` : s.kind === 'card' ? `card "${[s.card].flat().join(' / ')}"` : `picture ${s.picture}`;
    const how = [s.in && s.in !== 'cut' ? `in ${s.in}` : '', s.out && s.out !== 'cut' ? `out ${s.out}` : '', s.push ? `push ${s.push.join(' to ')}` : '', s.punch ? 'punch' : '', s.shake ? 'shake' : '', s.words ? `words "${[s.words.say].flat().join(' / ')}"` : ''].filter(Boolean).join(', ');
    return `${String(s.index + 1).padStart(3)}  ${s.start.toFixed(2).padStart(6)}s  ${s.seconds.toFixed(2).padStart(5)}s${plan.beat ? `  beat ${(s.start / plan.beat).toFixed(1).padStart(5)}` : ''}  ${what}${how ? `  (${how})` : ''}`;
  });
  return [`"${film.name}": ${plan.shots.length} shots, ${plan.seconds.toFixed(2)}s${film.bpm ? `, cut to ${film.bpm} beats a minute` : ''}; the score has ${film.score?.cues?.length ?? 0} cues of ${Object.keys(VOICES).length} voices`, ...lines].join('\n');
}
