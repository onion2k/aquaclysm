# Great: the road from a good level to a great game

State: building, on branch `juice`. Passes 1, 2 and 3 landed by 2026-11-13; pass 4 is building.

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
- [ ] Levels two and three, each built around what pass 3 added: one where ice must be
  melted and an improvement is found, one where water must be frozen and sent the right
  way. (9)
- [x] Level one's first thirty seconds as a lesson without words. (13) (Landed 2026-11-13.)
- [ ] Reasons to master it: medals for each level, routes for the quick, challenges. (10)
- [ ] A random-play check that hunts for places the player can be stuck, on every level. (16)

### Faster levels (`plans/faster-levels.md`, planned)

- [ ] Asked for by the user on 2026-11-13: at least ten levels eventually, each made and
  proved far faster than the four hours levels two and three took. Tools at speed, a play
  that begins at a stage, rooms made once and used again, one pilot, the kit's lessons as
  rules. The user's order (2026-11-13): after pass 5. Levels four and five are built with it and timed.

### Pass 5: finish (`plans/finish.md`, building)

- [ ] Comfort and access: reduced motion, states told by shape as well as colour, a
  gamepad, keys that can be changed. (14)
- [x] Sound (11): the user heard it on 2026-11-12 and said it is good as it is. Nothing is to be done to it but give new things their sounds.
- [ ] A phone pass: buttons, buzz, performance, and how to get it onto a real phone. (15) The user will test on a phone later and is not available for it during this phase: build what can be built without one, and leave what needs one written down for them.

## For later, from the user

- **Melting ice is hard** (said 2026-11-13, after playing): the jet has to be feathered just
  above the ice, and under water that is harder still. Their idea: a key or button that
  fires the jetpack where the player stands, without flying. To be designed, not built yet.
  What to weigh: a burn that gives flame and no lift (so the player stands on the ice and
  melts through it); whether it wants a fourth button on a phone or can be the down key
  and a hold; what it does under water; what it costs in fuel; and that since holding
  became the best way up (the same day) a tapped hover sits lower and melts slower (level
  two's ice went from about 2 seconds to about 3), which made this worse.
- **The burn should be wider than the player, or slivers should go** (the same day): at
  the frozen fall at the end of level two, a burn that is not dead centre leaves a column
  of ice a pixel wide standing. Their two ideas: the burn in place melts wider than the
  player; or a very thin column of ice melts away quickly. Both are worth having: the
  second is a rule of the ice itself (ice too thin to stand, a cell or two wide with
  nothing beside it, goes in a moment), and would tidy every melt, flown or standing.

## What only the user can do

Play it and say whether it is fun, and try it on a real phone, which comes later. They
have heard it (good as it is), and the GPU is free for the tools since 2026-11-12: the
play-through passes there in real time. Pass 2's panel and readout are for finding the
feel and the room left in a frame.
