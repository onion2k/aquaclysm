// The walking rule of Sluice's ride (level seventeen), said once: the body of a function `(g, t, arg, F)` the page runs every step, which gives the controls to hold.
//
// A rider holds nothing while it moves. Once it has not moved 8 pixels in 5 seconds it holds the way the channel goes on from where it stands, until it moves again:
//   - on a shelf A (the rows a room's floor less 17 to less 12): west, to the hole at its end;
//   - in a shelf B, or afloat in the pocket or the head: east, to the pocket over the gate, and down with the burn if it is afloat (a swimmer over the open gate is not carried through it);
//   - in a cave (east of the tower): west along the floor and, under the hatch's sill, the jet, to the hatch two tiles tall in the cave's west wall, which leads into shelf B;
//   - on the foot's floor, under the last gate: east, to the door and the exit.
// Ten seconds on and still where it stood, the jet is pulsed (half a second on, half off) besides: a stream held one to the sill of a hatch for 118 seconds with only `left` held (start 11 of the second twenty).
// `arg.n` counts the steps it held something (sixtieths of a second, the game's step). `F` is the list of the cave floors' rows (the first cave's first). `arg` is the rule's own memory.
export const RULE = `
  const out = (() => {
  const p = g.player, feet = p.y + 14, cx = p.x + 5;
  arg.mv ??= { x: p.x, y: p.y, t };
  if (Math.hypot(p.x - arg.mv.x, p.y - arg.mv.y) >= 8) arg.mv = { x: p.x, y: p.y, t };
  arg.walking = false;
  if (t - arg.mv.t < 5) return {};
  const row = feet / 8, sec = F.find((f) => f >= row - 0.01);
  if (sec === undefined) { arg.walking = true; return { right: true }; }
  const d = sec - row, wet = p.wet > 0.5;
  // Still where it stood ten seconds on: the jet in pulses of half a second, to lift it off a floor a stream is holding it to.
  const pulse = t - arg.mv.t > 10 && Math.floor(t * 2) % 2 === 0;
  arg.walking = true;
  if (cx > 23 * 8) return { left: true, jet: feet > (sec - 6) * 8 + 2 || pulse };
  if (d >= 11.5) return { left: true, jet: pulse };
  if (d > 4) return { right: true, down: wet && !pulse, jet: pulse };
  arg.walking = false;
  return wet ? { down: true } : {};
  })();
  if (arg.walking) arg.n = (arg.n ?? 0) + 1;
  return out;
`;
