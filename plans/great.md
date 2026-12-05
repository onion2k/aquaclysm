# Great: the road from a good level to a great game

State: done, 2026-12-05 (`plans/meantime.md`, part 5): every box is ticked or handed on. The last, the phone pass, is built as far as it can be without a phone; what needs one is `plans/installed.md` part 5, the user's, and the frame times a phone gives are recorded since `plans/meantime.md` part 1.

Brought up to date on 2026-11-27 (`plans/finale.md`, part W): sixteen levels are on `main`, so the two boxes for faster levels and for levels four to ten are ticked, each with what it leaves. The phone pass is the one box open, and it waits on the user and a phone (`plans/installed.md` part 5). The paragraph below is as it was read on 2026-11-18.

Read against `main` on 2026-11-18. Passes 1 to 5 have landed: pass 4 with level three on 2026-11-14 (`2df7d35`) and pass 5 the same day (`271e9a2`). The branch `juice` is gone: `main` was brought up to it on 2026-11-14 at the user's word ("commit and push everything to main now", `27e7a05`). Comfort and access was ticked on 2026-11-18 from `plans/finish.md`, whose five parts landed (`2bcb81a` the last merge). Three boxes stay open, each partly done: faster levels (the tools landed, the rooms were set aside, and five levels of the ten exist), levels four to ten (four and five landed, with the kinds for the two after; the rest is paused by the user's word), and the phone pass (built as far as it can be without a phone, and no phone has tried it). The freeze tool, ticked below as Z, was taken out again on 2026-11-18 (`plans/playtest.md`), so the game has four controls. Landed since this was written: `plans/bright.md` but for one part, `plans/watch.md` and `plans/playtest.md`. In hand: `plans/tall.md`, which makes levels six and seven, and lays them and every level after them out tall.

The user asked for all of it: the sixteen things listed on 2026-11-12 that would take the
game from good to great, and three more of their own: improvements to collect (a better
jetpack, a magnet for gems), ice that has to be melted with the jetpack, and a tool on a
button that freezes water, with a reason for it in the levels.

This file is the map. Each pass has a plan of its own, written before the pass is built,
and this file says where each stands. Features are planned and designed on Fable 5.2 and
built by Opus 5.5 builders, each in a worktree; a feature is pushed when it is merged and
`npm run full` is green.

## What the user has decided

Still holding: valves open by flying into them; fuel refills on landing; the player can
never be stuck; nothing hurts the player; water is the only liquid; pixel art; a fixed
frame on a desk and landscape on a phone; particle liquid on the GPU.

Changed on 2026-11-12, by asking for the list below:

- **More than one level.** "Just one level to start with" is over: there are levels, and a way to choose one.
- **Water comes back.** The supply was generous and finite. Spilled and drained water now
  returns to the tank it came from, so a flow can be sent the wrong way and the player is
  still never stuck. An open tap therefore runs for as long as its water finds a drain.
- **A fourth control.** Left, right and jetpack were the only controls in play. The freeze
  tool is a button of its own, on the keyboard and on the touch screen.

Said on 2026-11-13:

- **Holding the jet is the best way up** (the rule is in `plans/levels.md`).
- **The order:** pass 5, then faster levels, then more levels. At least ten levels in the end.
- **While they are away** (said for some hours of 2026-11-13, and the nearest thing there
  is to a standing word on it): when the planned work runs out, what is complete is
  committed and pushed, and then more levels are made; new mechanics, tools and effects
  may be invented for them without asking. Merging `juice` into `main` is still asked.

- **No new levels after level five** (said 2026-11-14): level five is finished and landed,
  and then the building of levels stops until the user says to go on. Levels six to ten
  stay planned in `plans/more-levels.md` and are not started; nor are the kinds that only
  they would use (the float valve, the sluice board). The scales and the vine are built
  and stay.

- **The look is not to be tuned for now** (said 2026-11-14): the user means to change the
  graphics style, so the water's bloom in level four (very bright when water fills the
  screen) is left as it is, and so is any other polish of the picture's look, until that
  plan is made. What a picture must say (a state told by shape, a button clear of the
  player) still holds.

- **The `juice` branch is gone** (agreed and done 2026-11-14): the stuck hunt's last fix
  landed, `main` was brought up to it at the user's word, and `juice` was deleted here and
  on the remote. Each piece of work is now built on a short branch of its own and merged
  into `main` when the user approves it.

## The passes

Each is a set of parts that can be built side by side, then merged, played and pushed.
A later pass is designed while the one before it is built.

### Pass 1: depth (`plans/depth.md`)

- [x] E. Shadows and light shafts, and three tiers of quality (list item 3)
- [x] F. Front of house: title, pause, ghost, medals, splits, save, phone, a quality governor (4, part of 2)
- [x] G. A livelier picture: the player animated, a backdrop with depth, machines and pipes (5)
- [x] H. A raft and a secret (6)

### Pass 2: the ground for everything after (`plans/kit.md`, to be written)

Nothing below can be built side by side while every mechanism is one of a kind and every
rule lives in one file. This pass makes room.

- [x] K. (Landed 2026-11-13 in four parts: K1, K2a, K2b, K3.) The kit of parts: each kind of mechanism a module of its own (its rule, its
  picture, its light, its sound and spray), a level a list of parts, any number of each;
  levels in a registry, a way to move between them, a record for each. Level one rebuilt
  from the kit and proved the same as before. (ground for 7, 8, 9 and the user's three)
- [x] L. The liquid learns three things: water that returns to its tank, cells of ice
  (liquid in an ice cell is held still until the cell thaws), and a window of the density
  read back so the game can know where water is to freeze it. (ground for 7, ice, freeze)
- [x] P. A live tuning panel and a frame-time readout with a budget, for the user to find
  the feel and the frame rate on a real GPU and a real phone. (1, 2)
- [x] W. Wetter water, in the post pass: lights reflected in the surface, mist where
  streams land, surfaces that darken where water has been. (12)

### Pass 3: new things to do, each a part in the kit (`plans/toys.md`, to be written)

- [x] I. Ice, melted by the jetpack's flame. (the user's)
- [x] Z. The freeze tool, on its own button, with a charge. (the user's)
- [x] U. Improvements to collect: a better jetpack, a magnet for gems. (the user's)
- [x] R. Routing: levers and flaps that send a flow one way or the other. (7)
- [x] T. Water toys: a tipping bucket, a fountain to ride, floating crates. (8)

### Pass 4: levels and the reasons to play them (`plans/levels.md`)

- [x] A level select: the title's list, with bests, medals and marks. (Landed 2026-11-13.)
- [x] (Landed 2026-11-13 and 2026-11-14.) Levels two and three, each built around what pass 3 added: one where ice must be
  melted and an improvement is found, one where water must be frozen and sent the right
  way. (9)
- [x] Level one's first thirty seconds as a lesson without words. (13) (Landed 2026-11-13.)
- [x] Reasons to master it: medals for each level and routes for the quick. (10) (Landed with each level; the medals are a script's times.)
- [x] A check that hunts for places the player can be stuck, on every level: the sweep along each level's play. (16) (Landed 2026-11-14.)

### Faster levels (`plans/faster-levels.md`, planned)

- [x] (Ticked 2026-11-27: sixteen levels are built, with the tools at speed, the play begun at a stage, one pilot and the rules; the rooms were set aside, `plans/faster-levels.md` part B.) Asked for by the user on 2026-11-13: at least ten levels eventually, each made and
  proved far faster than the four hours levels two and three took. Tools at speed, a play
  that begins at a stage, rooms made once and used again, one pilot, the kit's lessons as
  rules. The user's order (2026-11-13): after pass 5. Levels four and five are built with it and timed.

### More levels (`plans/more-levels.md`, planned)

- [x] (Ticked 2026-11-27: levels four to ten landed by 2026-11-21, `plans/eight-to-ten.md`; the sluice board became the treadle's door, and the level Sluice is L17 of `plans/finale.md`.) Levels four to ten, each with the new thing it teaches: the down burn (the user's
  "burn in place", made one control that also dives), the pipe and pump, the scales, the
  vine, a level cut out of ice, the float valve and a tide, the sluice board. Invented
  while the user was away, with their leave, and written so each can be said no to.

### Pass 5: finish (`plans/finish.md`, landed 2026-11-14)

- [x] Comfort and access: reduced motion, states told by shape as well as colour, a
  gamepad, keys that can be changed. (14)
- [x] Sound (11): the user heard it on 2026-11-12 and said it is good as it is. Nothing is to be done to it but give new things their sounds.
- [x] (Handed on 2026-12-05: what is left needs a phone, and is `plans/installed.md` part 5, the user's.) A phone pass: buttons, buzz, performance, and how to get it onto a real phone. (15) The user will test on a phone later and is not available for it during this phase: build what can be built without one, and leave what needs one written down for them.

## For later, from the user

Both of the user's notes of 2026-11-13 on melting ice are now planned and partly built:
the burn that does not fly is the down burn in `plans/more-levels.md`, wider than the
player as they asked, and slivers of ice melt away by a rule of the ice itself.

## What only the user can do

Play it and say whether it is fun, and try it on a real phone, which comes later. They
have heard it (good as it is), and the GPU is free for the tools since 2026-11-12: the
play-through passes there in real time. Pass 2's panel and readout are for finding the
feel and the room left in a frame.
