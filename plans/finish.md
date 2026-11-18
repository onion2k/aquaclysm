# Finish: comfort, access, and a phone

State: landed on main at 271e9a2, 2026-11-14.

All five parts, but for a speed baseline to be recorded on a quiet machine (`tools/perf.json` still has none) and what only a phone in the user's hand can say. Pass 5 of `plans/great.md`, built on the branch `juice`, since brought to `main` and deleted. Read against `main` on 2026-11-18: what is said below of the freeze tool and its button is how it was, since the tool was taken out that day (`089523c`) and there are four controls; and the game is named Aquaclysm since `plans/bright.md`.

What this pass is for: anyone can play it. A player who is made ill by a shaking screen,
who cannot tell red from green, who holds a gamepad, who wants the jet on another key, or
who is on a phone, gets the same game. Nothing here changes a rule of the game: the golden
trace is identical before and after every part.

Sound is not touched (the user heard it and it is good). A real phone is not to hand: what
needs one is written down at the end for the user.

## A. Settings, and a still screen

A settings screen, reached from the title and from pause, worked with keys, a gamepad or a
thumb. It holds, in this order:

- **Motion:** full, less, or still. Less halves the shake and drops the lurch; still has no
  shake, no lurch, no jolt or fringe in the post pass, no flash, and the title's drift
  stands. It starts as still when the browser says `prefers-reduced-motion: reduce`, and
  as full otherwise; what the player then chooses is what holds.
- **Picture:** auto (the governor), or held at low, middle or high.
- **Sound:** on or off (what M does today).
- **Controls:** part C.
- **Put back as it was:** every setting to its default.

Kept under a key of its own, `sluice.settings.v1`, in `src/settings.js`: the saved runs
(`sluice.save.v2`) are not touched and their shape does not change. Everything read back is
treated as if anyone had written it: a value that is not one of the choices is the default.

How motion is done: one number from 0 to 1 that `src/main.js` hands to the camera and
multiplies into what it passes the post pass (`jolt`, `fringe`, any flash). No shader is
edited. The camera's follow (the view keeping up with the player) is not motion in this
sense and stays.

The check, in `tools/house.mjs` or a file beside it: with still chosen, the view's offset
from its follow is zero through a hard landing, a splash and the win; the post pass is
passed no jolt; with full chosen, the same run gives today's numbers exactly. A page that
reports reduced motion starts still. A damaged record gives defaults.

Edge cases: the setting changed while paused in the middle of a shake (it stops at the
next frame); the panel's camera knobs still work and are multiplied, not replaced; the
ghost and the proof never read the setting (it is the picture's, not the game's).

Files: `src/settings.js` (new), `src/settings-screen.js` (new: what the screen draws and
what a key or a tap on it means, called from the shell and the hud in a line each),
`src/shell.js`, `src/hud.js` (those lines only), `src/camera.js`, `src/main.js`.

## B. Told by shape as well as colour

Every state the player must read is told by a shape, a position or a pattern, as well as
by its colour. The list, each to be looked at and put right where it fails:

- a valve open and shut; a lever one way and the other; a flap one way and the other
- a gate or door shut, moving, open
- a bucket, well, pit and wheel: how full, how far wound
- a gem and the golden gem; a sprout dry, watered, in bloom
- an upgrade's plinth with its gift and without
- ice and water; frost standing and frost about to thaw
- the fuel gauge empty and full; the freeze tool's charges
- the three medals, and on the title the four marks earned and not earned; a level shut
  and a level open

The check, `tools/shapes.mjs`: each pair is drawn in dry mode from a made-up level
(`tools/kinds/samples.js` says what one of each looks like), turned to lightness alone,
and the two must differ over a stated count of pixels by a stated step of lightness. The
same is done through the three common colour-blind matrices (protan, deutan, tritan).
Seen to fail with one state's shape put back to colour alone.

Out of scope: a colour-blind palette. The palette stays Sweetie 16.

Files: `src/pictures/*.js`, the gauge, medal and mark drawing in `src/hud.js` (those
functions only), `tools/shapes.mjs` (new).

## C. A gamepad, and keys that can be changed

- **A gamepad,** the standard mapping: the left stick or the d-pad walks, A or the right
  trigger is the jet, X or the left trigger is the freeze tool, Start pauses, A chooses on
  the title and the cleared screen, B goes back. Read once a frame in `src/input.js` and
  merged with keys and thumbs as a third source, so letting go of one never cancels
  another. The stick has a dead middle (0.3) and no half speed: the game's walk is on or
  off. Where the pad can rumble, it rumbles for what a phone buzzes for (`buzzFor`), and
  not at all with motion still.
- **Keys that can be changed,** on the settings screen: choose a control, press a key. A
  key already given to another control swaps with it. Escape, the backtick and the keys
  the shell uses (P, R, M, F, N, Enter) are refused, and the screen says so. Each control
  keeps up to two keys. Kept in the settings record.
- The wall picture in level one that shows the controls shows the keys as they are bound,
  or a pad's buttons when a pad was the last thing touched.

The check: a page with a stand-in `navigator.getGamepads` (Playwright has no pad): each
button gives its control, the stick's dead middle holds, pad and key held together and one
let go leaves the control held, a pad taken away lets go of everything it held. Remapping:
a swap, a refusal, two keys to one control, defaults put back, a damaged record.

Files: `src/input.js`, `src/settings.js` and `src/settings-screen.js` (after part A has
landed: this part follows it, by the same builder or one who starts from its commit),
`src/pictures/mural.js` (the keys shown), `src/main.js` (a line).

## D. A phone, as far as one can be built for without one

- **Buttons:** every button at least 48 CSS pixels each way at 667 by 375 and 844 by 390,
  inside the safe area on a phone with a notch on either side, none over another or over a
  readout, the freeze button where the right thumb finds it without leaving the jet. Left,
  right, jet and freeze can all be held at once (four touches).
- **Every screen by thumb:** the title's list, settings, pause, cleared.
- **Portrait:** a card that says to turn the phone, and the game paused behind it.
- **Picture:** a phone starts the governor a tier lower, and the governor may raise it.
- **Installed:** the manifest is right for a home-screen start (icons at the sizes a phone
  asks for, drawn from the pixel icon), and the page works from a sub-path.

The check, `tools/phone.mjs`: Playwright's phone emulation with touch, at both sizes, in
dry mode. It measures every button's box, taps through every screen, holds four touches,
turns the page to portrait and back. It says in its header that it is an emulated phone:
it cannot say how the thing feels in a hand or how fast a phone's GPU runs it.

Files: `index.html`, `manifest.json`, icon files, `tools/phone.mjs` (new), `src/main.js`
(the governor's start, the portrait pause).

## E. Loose ends

- The lens's numbers that are written into its shader become uniforms, so the panel can
  change them live; a picture taken before and after is the same to the pixel.
- The frame's GPU time, measured by a timestamp query where the adapter has one, shown in
  the frame readout beside the CPU's.
- `tools/sparks.mjs` takes its list of events from the kit (`listEvents`), not from a list
  written by hand.
- The unused `hint` machinery in `src/hud.js` goes.
- The speed baseline (`tools/perf.json`) recorded again with the machine quiet.
- With motion still, going under still wobbles and fringes the picture: the post pass's `wet` carries the wobble, the fringe and the tint together, so part A passes it whole. Split them in the shader, so still has no wobble or fringe and keeps the tint.

Files: `src/post.js`, `src/panel.js` (`HINTS`), `tools/sparks.mjs`, `tools/perf.mjs`,
`src/hud.js` (the hint only). Not built beside B, which draws in `src/hud.js` too, unless
their functions are seen not to meet.

## Found while building, to be put right in a later part

- The title's level lines are about 23 CSS pixels tall on a phone, under the 48 the buttons
  keep: with ten levels the list wants taller lines on a coarse pointer and a list that
  scrolls. For whoever is next in `src/hud.js` and `src/shell.js` after part A (part C).
- On a phone the settings screen's choices are about 18 CSS pixels tall and its entry on
  the title is as small: the same fault as the title's lines, for the same part.
- The title's line of words under the name runs across the first room's wall picture
  behind it and the two are hard to read together.
- The frost-plug lesson, for every level with a leaking vessel: the frost cannot freeze a
  grate, only the three rows of cells over it, so the water must stand over the leak.

## Order

A first, then C on top of it. B and D beside A (their files do not meet A's but for a line
in `src/hud.js` and `src/main.js`). E last, or beside C.

- [x] A. Settings, and a still screen (landed 2026-11-13)
- [x] B. Told by shape as well as colour (landed 2026-11-13)
- [x] C. A gamepad, and keys that can be changed (landed 2026-11-14)
- [x] D. A phone, as far as one can be built for without one (landed 2026-11-13)
- [x] E. Loose ends (landed 2026-11-14)

## For the user, with a phone in hand

Written here so it is not lost; none of it can be checked without them.

- **Getting it onto the phone.** WebGPU runs only on a secure page: `https`, or
  `localhost`. The dev server over the house's wifi is neither, so the liquid would not
  start. The ways round it, the user's to choose: a tunnel that gives the dev server an
  `https` address (Tailscale's `serve`, or Cloudflare's tunnel); or the repository's pages
  on GitHub, which for a private repository needs a paid plan or the repository made
  public.
- **What part D could not say.** `tools/phone.mjs` holds the boxes, the touches, the screens,
  the turn, the governor's start and the sub-path on an emulated phone (667 by 375 and 844 by
  390, the notch on either side). It cannot say how any of it feels, whether a real notch
  reports the insets it emulates, or how fast the liquid runs on a phone's GPU: it runs dry.
- **A known small target.** The title's level lines are about 22 to 23 CSS pixels high on a
  phone, and the cleared screen's line to the next level about 24: under the 48 every button
  is held to. They are drawn by the readouts (`src/hud.js`), and a later part puts them
  right; `tools/phone.mjs` prints their heights and does not fail on them.
- **What to try, in order, and what each is looking for:**
  1. **It starts.** Open the address in Safari (iOS 26 or later has WebGPU) or Chrome on
     Android. Looking for: the title with the water rising in the name, not the message
     that WebGPU is missing. If it is missing, say which phone and browser.
  2. **Upright first.** Hold the phone upright as it loads. Looking for: the card that says
     to turn it, in the game's lettering, and nothing of the game showing round it.
  3. **On its side.** Looking for: the picture clear of the notch on both sides (turn it
     both ways round), the readouts along the top left all readable and not under the notch
     or a rounded corner, and the four round buttons top right clear of the corner.
  4. **The title by thumb.** Tap level one's line. Looking for: whether the line is easy to
     hit at its 23 pixels, or whether a tap lands on the wrong line.
  5. **The thumbs on the buttons.** Walk with the left thumb, jet with the right, without
     looking down. Looking for: whether either thumb drifts off its button, and whether a
     thumb resting at the bottom corner presses anything by accident (the home bar on an
     iPhone sits under the bottom edge).
  6. **Jet and freeze together.** In the room with the ice (the freeze button shows when the
     game wants it), hold the jet and roll the right thumb left onto the freeze, about 80
     pixels from the jet's middle, a little lower than it was. Looking for: reaching it
     without lifting off the jet, and the jet not let go when the freeze is pressed. Then
     all four at once: left or right, jet and freeze.
  7. **Turn it mid-run.** While playing, turn the phone upright, wait, turn it back. Looking
     for: the card, then the run going on from exactly where it was, the clock not having
     run on. Then pause by hand, turn it and back: it should still be paused.
  8. **Pause and restart by thumb.** The pause button top right, a tap to go on; pause again
     and the restart arrow. Looking for: no tap that lands on the wrong button.
  9. **Sound.** Looking for: no sound until the first touch, then sound at once; the sound
     button turns it off and on.
  10. **The buzz.** A hard landing, the fuel running out, the exit. Looking for: whether it
      is felt, and whether it is too much.
  11. **The frames.** Play level one into its wettest room, where the tank empties. Looking
      for: whether it stays smooth, and what tier the governor settles on (the backtick
      panel is not to hand on a phone: `?panel` on the address shows it). The governor
      starts a phone at tier 1 and raises it after twenty quick seconds.
  12. **Ten minutes.** Looking for: whether the phone gets hot, and whether the frames fall
      as it does.
  13. **From the home screen.** Add it to the home screen. Looking for: the pixel icon,
      sharp, named Sluice; started from there, it fills the screen with no browser bar and
      stands on its side.
