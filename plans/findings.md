# Findings: what each level's building found

State: a record, moved here verbatim from `CLAUDE.md`'s _Edge cases_ on 2026-12-05 (`plans/meantime.md`, part 5), so that
the file every session reads stays short. Each level's own header says the same findings with their numbers; where the two
disagree, the level's header and the tools win. A new level's findings go in its header, and a line here if a later level
should learn from it.

- **Level six, Spillway, is the first tall level** (`src/levels/six.js`, 64 by 180: a terrace in the sun with the tank, and five
  rooms down, three blocks), and its file's header says what building it found, each on the GPU, for the next level with blocks or
  of that shape. One stream goes down it: every room's floor is the mouth of a pipe that lays its water at the head of the next
  room's shaft, so whichever way a block sends the stream it goes on, a wrong block costs time, and a block taken back or brought
  by a press with none in hand starves nothing below. **A stream drags the player** (the game takes half the mean speed of the
  water in their box), so a gap met under a stream that has come only a short way cannot be hovered into: a stair of gaps is
  plugged from its last gap to its first. **An open gap leaks** a fifth to a third of the stream (a wheel winds in 74 s with only the second gap of its stair plugged, a bucket
  fills in 43 s with only the first of three), and a wheel sums and a bucket keeps all that falls on them. It is cured in the drawing:
  a weir beside every gap and a second five tiles on, each hole that feeds a gap one tile wide over the half furthest from its weir, so
  that nothing opens in 180 s with a block short (level six's file has the table). **A weir is stamped by a part**, a door of `bars`
  that nothing opens: **the rules' flood cannot see water rise over a wall or fill a basin and run over**, so a weir drawn in tiles
  made every vessel below it "fed by nothing". The column the player floats up has its foot out of the block's `plan` and no gate at
  its own foot, for the same reason. **A block is taken back at a touch,** so a player who sets one from a hover and flies up into the water
  it holds lets that water go: they rise out of its square and stand beside it. **A column the player floats up is four tiles
  wide**: at two their own body displaces the water and drags them down. A play sets each block from a hover begun at a landing,
  which fills the tank, and lands on a ledge from over it, never flying to it from under it, and stands two pixels or more clear of a block it has
  set: a body that still touches one has not armed it, and one that leaves it and brushes it takes it back. **A stage's `reach` names where the level
  goes on, not the room a one-way drop has left behind** (the stuck hunt asks every place a stage names from every place of the stage,
  and a chute is not flown back up), and **a tank over a shaft is grated over its mouth**, or a player can fly up into it once it is open.
- **Level eight, Counterweight, is the first level of the scales** (`src/levels/eight.js`, its header says each finding with its numbers).
  **A door wired `from` a pair of scales is their needle:** it is as far open as the tilt, so a two-tile door passes a player at a tilt of 0.85
  (13.6 of 16 pixels; 0.8 is shut) and a level pair (0.5) leaves it shut, which is the whole of the lesson. **A pan lowered to its stop leaves
  the way past it a player wide:** beside a wall it left a one-tile slot, which `tools/reach.mjs` found as a door nobody reached, where the
  scales' own rule about a way under a pan is silent (it wants open floor on both sides). **A pan that leaks wants a plain `drain` under it,**
  not a pipe's mouth: the rule does not count a mouth as one. **A pan raised to the slab over its gap hides a block set in the gap:** the pan's
  box is sealed from below, so the block is not taken back there, and a room that wants the scales' answer to a block taken back has the gap
  where a player can reach it at every tilt (the hall's). **A ride is begun by water, so the rider is on the pan before it comes:** the block
  is set and the player walks to the pan (it rises 40 pixels a second, 22 tiles in 4.4 s, and the stream is 6 seconds from the block to the far
  pan); a stage that begins on a pan has its `from` on the rim. **A way on from a ledge up a hall must not cross the hall,** or it cuts it in
  two (the first drawing's chute did, down a pillar): it runs down rock beside the pans' columns to a room under the pits, which is why the ride is
  last. **A source's mouth over the far end of a run sends its splash the length of it:** a tank of water over the end of the yellow's tunnel turned
  the left pan green in three seconds with no block set; its mouth has a shaft of its own, and a rib hangs between the pans (the water's stream
  breaks over its pan's rim and crosses six tiles: 10 starts of 12 spoiled without the rib, none of 32 with it). A pan that keeps what it is given
  is turned green by the trickle that comes over a tunnel's weirs, 104 to 139 s after the valve: nothing a door weighs, and a vessel that wants a
  colour must not be left with it. `tools/reach.mjs`'s "one tank of fuel" is measured
  from the start under the first room's ceiling and is not the pack's, and a gem is reached by the magnet too (one 15 tiles up by a pack
  that climbs 16). **A pan raised to the roof is a box a player is sealed in** (a landing play sat in it, under its own block, one run
  in about thirty): the scales' lint now asks two tiles clear over a pan at its highest, and rooms two and three raise theirs to two and three tiles under the roof.
- **Level nine, Greenhouse, is the first level whose way is up** (`src/levels/nine.js`, 64 by 180: five rooms, each a low cave and the
  shaft of its vine, and a terrace in the sun with the exit; its header says each with its numbers). A climb is 28 tiles with nothing to
  stand on in it until its vine has grown (`need` 24, a tank 8 by 8 with a wall behind its stream, a run of 18 tiles at the most), and
  **a room is built so that nothing in it is a step**: a thing the player can stand on h tiles up leaves (28 - h) * 8 - 158.4 pixels,
  so nothing stands more than four tiles over a floor but rock, a room is nine rows tall, every tank is carved into the rock over it
  with a grate in its mouth, and anything that reaches from floor to ceiling is passed by a hatch two tiles tall at the floor. A weir
  behind a two-row door is three tiles out, or a body cannot hop it. **A leaf waits for a body in its way, and a player on leaf k holds
  k + 1 and k + 2 shut**: a play climbs a growing vine from two leaves under the top of what is grown (`climb` in
  `tools/plays/nine.mjs`), with the middle of the body seven pixels off the shaft's wall. **A wheel that wants green cannot tell a few
  drops of yellow from a stream** (a few turn all the water they meet green): the water of the fourth room is opened by the wheel that wants
  yellow, so with the block short nothing is green, where a water tank wired like the yellow's turned the wheel in 21 and 45 seconds of two
  starts. A hold of 180 seconds is `NINE_HOLD=180 NINE_HOLD_ONLY=1 node tools/play.mjs --gpu --level nine --from "<stage>"`.
- **Level ten, Confluence, goes down the left, across the foot and up the right** (`src/levels/ten.js`, 64 by 180 and built in 118 rows; its
  header says each finding with its numbers; a hold is `TEN_HOLD=180 TEN_HOLD_ONLY=1`). **The way down a room is a door in the floor where
  the player lands**, a `bars` box in a two-wide hole (bars come down from the top of their box, so shut they are a floor, and a player falls
  through only when they are 0.94 wound out): the first try put it in the pit's floor beyond the drain, and the pit's whole waterfall went down
  the chute and filled the next room's pan (so a hole in a floor takes whatever falls on it, and a room's door is where no water falls, with
  the run of its water away from it). **And the landing under a door in a floor is drained wall to wall:** the third room's lever is on the
  way back to its door, so a player going home throws it off again, the stream runs on over its drain and down the open door, and the west
  end of the foot, shut in by a hatch with no drain, held 1,274 particles two minutes on and floated the player over the hatch to the gap. **A pan under a gap fills the gap's player:** after `place` the body falls out of the gap into the pan,
  floats in its water and stops its leak, so the play leaves the gap sideways at a held height over the pan's rim (`setBlock`'s `out`), and a
  pan under a slab has `travel` 1 (at 2 a raised rim leaves 16 pixels, a body and two). **A vine fed through a pipe drinks 15 particles a
  second and not 48** (spout ten tiles off along the floor, a pipe passes what comes into its mouth), so its `need` is 14 and not 24, and a
  body standing at the mouth's side held it to 10 tiles in 65 seconds. **A pump turned by a well passes the well's fill, not its state**
  (`out` 0.41 with 1,100 of 2,500 green, 170 particles a second of a `rate` 400), the well's rim is a `bars` part for the rules' flood, and
  the wheel it pours over is wound 8 to 13 seconds on. **A fountain in half the width needs a pillar the whole way up its side**: walked into
  a one-tile wall or an eight-tile one the column took no player to its head in 8 tries of 8 (it throws them over the top of the wall), with
  a 27-tile pillar 4 of 8 stood on the ledge in 5 seconds, and placed on the nozzle it held 30 tiles to within 3 in 4 of 4. Nothing on the
  right hangs on a thing the left can undo: the pump's well keeps its green when the foot's block is taken back, the fountain is wired from
  a door a wound wheel holds open, the third room's door from a vine, which never shrinks, and the sixth room's tanks from a valve.
  **The magnet draws a gem through a false wall that covers only the way in:** the golden gem, level with its hatch and three tiles in, came
  out through the rock to a player on the vine's leaf beside it, the wall not found. Its chamber is now a shaft with the way in under its
  roof and the gem at its foot (57 pixels from a body in the hatch, where the magnet reaches 44), and the gem's `lint` refuses the first drawing.
- **Level eleven, Glacier, is the first level of ice** (`src/levels/eleven.js`, 64 by 180, five rooms down; its header says each finding with
  its numbers; a hold is `GLACIER_HOLD=180 GLACIER_ONLY=n`). **A store the player burns must melt whole:** one laid wall to wall in a rock bowl
  with a hole four tiles wide melted through it left two thirds of itself standing (strips held by rock at one end are not slivers) and a hole's worth of water, which crosses a
  flat tunnel only as a surge (a block set first filled the bucket in 5 s; set 30 s after the burn, nothing in 60 s, since the rain that comes
  back lies as a film on the ice's top). **A column four tiles wide with air a tile each side (a bowl of six) is all slivers once holed** and
  goes in about a second, and its rain falls straight down its shaft: a block set late sends the water in 4.5 to 4.9 s. **A weir wants more water
  than a finite store has** (two three-tile weirs pile 768 particles before anything passes; a store of 1,152 sent nothing late), so the
  tunnel has none and holds with the block short (fill 0.10 in 190 s). **A plug is cut from a floor or a shelf, never from a hover:** walking
  into one with the ember and the jet feathered takes 6.1 s, more than a tank's hover (a corridor twelve tiles over a floor has a shelf at its
  mouth and a pillar to refill on). **A pit more than a tank under the room it was entered by is one way** unless it has steps, and a player's
  own jet melts ice they hover over (a flight to a store's top burnt it through): a play lands beside a store and walks onto it. **Ice with
  a dye frozen in it is drawn in the dye** (`tinted` in `src/pictures/ice.js`: it was blue), and a wheel that wants green is fed by yellow
  that falls from a lip two tiles past a wall, over its zone, or the rules' flood sees it come to nothing. **Where a slab's pan rests is set in the level's first steps:** until the liquid's first readings come the other pan reads empty and the slab's sinks at the scales' speed, then holds, since a pan with that much in it is lifted only in strides; readings 2 to 48 steps late left the tilt at 0.29 to 0.46 in Node (the play alone 0.42, the stuck hunt 0.37 and 0.32), the door shut at each, so a check, or a room, that wants a pair level at the start is fragile. **A slab in a pan weighs where the
  pan is:** with the pool of the other pan within a tenth of it the door stands at 0.46 to 0.48, and burnt, the slab's water leaks and the door
  is open (0.9) in 6.7 to 8.8 s; `back: null` on it, or its water falls back as rain into the pan and weighs again. A gem beyond the exit's box is
  not taken: touching it ends the game.
- **Level twelve, Tidewater, is a climb by locks** (`src/levels/twelve.js`, 64 by 180; its header says each finding with its numbers). **A lock is a
  shaft four tiles wide that the player floats up, and its water need only stand 15 tiles, not 28:** a held burn from the surface climbs the other 19.8, so a
  lock of 2,480 particles (a float's box 21 tiles tall, `high` 0.9, a tank 9 by 10 inside) does what 5,200 would, and each lock has a tank of its own (15,288
  particles in all). **The float stops a pumped pipe, not the tank:** the tank is wired from a valve and pours into the pipe's mouth in the floor, the pipe is
  pumped by the float (`pump: 'float1'`) and lays at the lock's foot; a reading of 0.92 stood at 15.2 tiles, filled in 6 to 8 s. The pipe's lint says water
  laid over its own spout has nowhere to go: **a one-tile `DRAINPIT` in the shaft's far wall, over the float's line, is an overflow the water never reaches**
  and silences it (the kit is not changed). **A lock leaks through a gap in its floor, two tiles square over a pit and a drain, and the drain returns the
  water to the tank:** a loop at the pump's rate holds the lock at 0.06 of its box until a block is set from inside the gap, which then fills in 8 to 12 s; a
  body that brushes the block takes it back, so the play hovers over it in the shaft until the water is up, and **the spout throws `down`, not across the
  gap** (a stream across it held the player up at the floor). **A tide is a lock whose floor is two tiles of `bars` wired from a float that calls `'drain'`,
  over a drain whose grate is right under the bars:** a pit under it shuts a player in; the tank's pipe has `rate: 300`, since unlimited it fills faster than
  the door empties. Its period was 10.6 s (10.1 to 11.1 over ten turns, open 1.8 s) in a shaft four wide and 21 tall; a basin 6 by 6 under a mouth of two,
  whose floor is a door over a pipe's mouth, turned every 4.1 to 4.8 s, and each high water dumps about 1,000 particles at the last lock's foot. **The proof
  takes a player to be in the water with the lowest bed whose columns they are over,** and a `pit` has no bed: the last lock is a float that drives nothing
  (`pit` now lints a float lower down in its columns). **A falling tide drags a body to the floor, past a lever there:** the lever at the shaft's foot may be
  thrown by a descent, so a play checks its state first. A float's box is the proof's water to its top and the real water stands a third lower: the margin
  is the burn. **A tank whose lid is a terrace's floor hangs by struts that go up through the sky:** the terrace is a row higher than a sixth climb would put
  it, so the last tank has rock over it. Its fourth room asks nothing (the plan's "two locks, one water" went with the one body of water): accepted as built by the user, 2026-11-27.
  **Measured again on 2026-11-22, when its play was mended:** the tide's low water reads 0.18 to 0.20 of the float's box for two seconds after the
  floor shuts, and still stands four tiles deep, so a body afloat in it is over the door and over the lever: the lever is come to along the floor from
  the door, or by a dive. The lever's box is the shaft's left two tiles and the door's lintel is over the tile to its right, 16 pixels apart for a body
  of 10. A body crossing the tide's floor while it is open falls into it. **A tide's splash runs along the floor, and a hole in that floor keeps it:**
  the top of the fourth lock's shaft is a hole in the fifth room's floor, seventeen tiles east of the pipe's mouth, and what each tide threw over the
  floor ran to it as a film and fell into a lock that is full and gives nothing back. Every particle of the room's tank placed, the room alone
  (2026-11-22): 540 to 1,000 of its 4,056 were down that shaft after the 30 to 120 seconds a play leaves the room running with no block, 1,700 after
  five minutes and 1,900 after eight, and the last lock, its block set then, stood at 0.46 to 0.55 of its box, from which a float and one held burn fall 3
  to 12 pixels short of the terrace: a dead end, 2 starts of 2 after eight minutes and twelve. This, with what the basin keeps, was the lock that "stood
  where its tank ran out" at 0.74 to 1.08. **The floor has two drains in that run,** grates the player walks over, three tiles a tile past the mouth and
  two by the shaft, which give the film back to the tank: 0 to 39 particles lost in two minutes, 70 in five and 153 in twelve, and the lock at 1.04 to 1.09
  whenever the block is set (16 starts; 1.06 to 1.20 at the end of forty plays). One drain by the mouth lets a splash over it (4 to 236 lost). A tank a third bigger and no drain lost more
  the longer it ran (1,070 to 2,048 in two minutes, the lock at 0.88 to 1.09), and a lower line on the basin's float (0.5) made more tides and more
  splash (the lock at 0.45 to 0.82): neither is a mend. **The last lock rises to its overflow and not to a line:** nothing pumps it, so it takes the
  tank a basin at a time until it runs out of the `DRAINPIT` eighteen tiles up its far wall (it reads 1.2 at the most and settles at 1.04 to 1.09, the
  excess back in the tank: that overflow is thereby measured), and the tide stops when the basin can no longer be brought to its own line, with what the basin
  then holds left in it (0.61 to 0.90 of its box in 16 starts; 0.07 to 0.22 in four plays of forty,
  whose last tide left little behind). **Counted again on 2026-11-27:** room two's tank put 22, 177 and 553 particles into the first lock's shaft at two, five and twelve
  minutes (17 tiles from where its stream lands, no drain between), rooms three and four none (0 of 2,808 in twelve minutes); the three floors now have the fifth
  room's two drains (three tiles a tile past the pipe's mouth, two a tile short of the hole), and room two puts 0, 0 and 2. The fifth room, no block, loses 67, 162, 324
  and 535 of its 4,056 at five, fifteen, thirty and sixty minutes, and with a block set at sixty minutes the last lock still came to 0.90 to 0.91 of its box in 6 s and
  the player to the terrace (3 of 3). `lintLevel` says it now: a tank's stream landing within a run of a hole in a floor four tiles deep or more, no drain between, which keeps
  what falls down it. So **a room's water is counted, every particle placed, after it has run for minutes with one thing short,** and
  not only held to "nothing opened": the hold said the lock stayed low and could not say the tank was emptying into the room below.
- **Level thirteen, Ballast, is the first level of the treadle and the crate** (`src/levels/thirteen.js`, 64 by 180: a terrace in the sun and five rooms down
  a spine of closets at the east, each from the second with a strip at the west; its header says each finding with its numbers; a hold is `THIRTEEN_HOLD=180
  THIRTEEN_ONLY=1`). **A plate's `work` presses it once and it lets go within a second of the search's steps,** so a stage past a door a plate holds begins
  `from` the player landed beyond it (and an `aside` stage in such a room comes before the door is opened, a stage of its own, since the stuck hunt sets the
  player down on the floor trapdoor the play has opened and they fall), and such a door is nine tiles from the plate's end or more (`treadle`'s lint says so:
  a board stopped passing a walker 32 pixels on and was shut 70 pixels on). **A crate shut in with the player is a lock:** a strip whose only way out is a
  hatch at the floor is shut by a crate shoved flush against it (a body on the crate's lid is a tile too high for a hatch two tiles tall), so the wall has a
  doorway of plain air three tiles tall higher up as well, and a player at the low hatch on the closet side shoves the crate back; the plate a crate is wanted
  on is flush against a wall at one end, where it stays for good. **A block in a drain's gap does not make a trough flood:** the water is a fixed inventory (a
  lost particle is back in its tank in one to three seconds) and a whole tank comes down in a rush, which floated the crate over the sill with the gap open
  (3.5 tiles deep open and 4.0 shut from a tank twelve by eight; 1.5 and 1.9 from twelve by four with a mouth one wide; a two-wide gap swallowed about sixty a
  second). What worked is six's and eight's way: the gap is in a slab over the drain, the stream falls through it and is lost, and the block sends it along a
  tunnel to a hole over the trough (nothing in the trough with the gap open for 180 s; 2.2 tiles deep with the block set; the crate over the sill in 11 s and
  left on the plate when the block was taken back, 10 starts in 10). A mouth two tiles wide over the shaft leaked 300 to 550 particles into the trough with
  the gap open (the stream backs up over the drain and comes through its grate) and one start in nine left the crate afloat on the sill for ninety seconds:
  the mouth is one tile wide. A tank must hold what the shaft and the pools between the weirs keep (700 particles were all kept there; 2,000 gave the trough
  700, 3,000 gave it 2.2 tiles). **The rules' flood sees no board** (a `bars` is no tile): a floor hole a board shuts is listed in the block's `plan` as a
  group of its own, which the flood takes as shut and which no player reaches. **A tank pours whole at a touch, and a few drops of one dye turn all of the
  other they meet,** so a plate that opens a tank is on no walk (the player's, in the fourth room, is in the top of a platform two tiles up), and the dyes
  meet at the end of a shelf and not in a pool, which kept the green (one pass over the plate wound the wheel for good). **A flight is a leg of a tank:** a
  climb, a crossing and a hover is more than one, and each leg ends on a perch, hovered over and then landed on; and a stream's column is not hovered in from
  a floor fourteen rows under it: the block is set from the top of the grate wall, beside the column.
- **Level fourteen, Hoist, is five rides** (`src/levels/fourteen.js`, 64 by 180, floors at rows 172, 144, 110, 88 and 58 and the terrace at 36; its header
  says each finding with its numbers; a hold is `HOIST_HOLD=180 HOIST_HOLD_ONLY=1`). **A throw is 170 to 250 particles, whatever the bucket** (an 8 by 6 and a
  10 by 9 put the same into a catch), so what a tipper lifts it lifts a step at a time: a well read from its first hundred particles and kept deep and narrow
  rises a lift 2 to 2.5 tiles a throw, and a pan the far side of four tiles takes 240 a throw. **A leak does not hold a throw** (a grate in a well's floor
  lets 170 a second through, and water spread thin dries), so nothing sinks again, and a ride that is not undone must not leave a player below it: the hall of
  the last room is a cave whose only opening is the pan's column, and a player who is off the pan when it rises falls into the pit under the column (28 rows,
  one tank lifts 7), which has a corridor out of its foot and a lift (`lift5`, wired from the fountain's door) up the terrace to its top, taken in ten starts
  of ten from the hall's ledge and from the pit's floor (`node tools/hoist-trap.mjs`, and the play's last beat, `the pit's way up`; the stage has a `from` on
  the ledge, and `valve4` among its `worked`, since a goal in the rooms below cannot be gone back for from the terrace). Three sprouts, one in the first
  room's well, one in the raft room's gap pit and one on the tipper's ledge, each stands where water runs in the ordinary course, and the play ends with every
  one in flower. The tipper's `lint` wants a drain on the path of its throw, which a closed well has none of: the throws land on a tray that is the mouth of a
  pipe whose spout is in the well, with a drain at its brim. **A lift's travel is the shaft's** (the proof works a well full and a lift to all of its travel),
  and a well that stops short carries the rider part way, which is enough when a burn takes them the rest. **A raft's stream in flight lifts it:** a pipe with
  a `rate` of 160 (700 and more in flight lifted it 10 to 12 tiles with no block) holds it at a step (3.4 tiles in a shaft eight wide, 1.4 in four), and a
  late player does not catch a raft that is a burn's reach up, so the gap and the deck are at the hatch and the block is set first. **A raft that is up stays
  up, so the water must stand deep:** in a shaft eight wide it stood 10 tiles under a deck at the top and a fallen player was out of a burn's reach (the stuck
  hunt, five of five); four wide with a tank 12 by 10 it stands 29 tiles deep, and the hunt, which still reports the cave outside the shaft (a walk, a hatch,
  a float with the jet left alone and a burn, in that order, are beyond its random flights), is answered by a recovery flown by hand (4 starts of 5). A raft's
  tank must lay more than it reads full at (`T.raftFull` and a twentieth): its `lint`. **A fountain's spray falls into a pan's open bowl and sinks it** (490
  to 600 particles in five seconds): a pan beside a fountain's head has a wall that holds water between them (glass, with a hatch two tiles tall for the
  player; a grate in the wall's line passed the water on and a hatch at the nozzle's side was walked through by the rider), and the player's own weight sinks
  the near pan 2.4 tiles at a `need` of 450. **A level's sections paint in the order written, and a later `cut` wipes an earlier fill:** the shell of the top
  is cut first.
- **Level fifteen, Junction, is the first wide level since five and a hub** (`src/levels/fifteen.js`, 180 by 64: a pump hall in the middle, a gallery over it with the exit behind three
  doors in a row, three wings that may be done in any order; its header says each finding with its numbers; a hold is `FIFTEEN_HOLD=180 FIFTEEN_HOLD_ONLY=n`, begun alone with `--from`).
  **Any order is proved by stages that work one wing alone** (`the cold wing` with the hall's lift, `the weighing wing`, `the cistern`, each with the other wings' rooms in its `not`), then
  pairs and all three, and a stage past a plate's door begins `from` its landing; the plays' beats take the wings in one order and `tools/beats.js` loads one script a level by its id,
  so a second play taking them in reverse was not built (`tools/play.mjs` and `tools/wander.mjs` take no `--play`): the reverse is the proof's alone. **A lift rises to a player over its hole,
  so there is no stepping into it to go down:** a player steps out over its edge and, once under the floor, steers back out of its column (the play's drive); and a hole in a floor that
  opens on a room a dry player cannot climb out of (a lock's top) is a trap to the proof, which cannot fill it, so the cistern has a stair shaft with a shelf half way and its lock is a
  second way out. **A wall of rock is the way to keep two dyes apart in a pit a player flies about in** (a hatch two tiles tall at its foot for them), and **a stream that falls past a tunnel's mouth sprays into it** (three particles a second
  into a mouth four tiles tall, the gap open): they cover the tunnel's floor one deep (about 100, in 35 s), a sill at the mouth keeps them in and not out, and what comes after spills down the
  hole in spurts. A wheel that wants a mixed colour is turned by the water's whole fall times the share of its zone that is green, so a spurt of thirty winds it a sixth of a need of 200:
  the wheel read 0 to 0.67 thirty seconds on, and wound itself in two and a half to nine minutes. **The mouth is a slot one tile tall at the slab's top, under a lintel at the mouth itself,
  with no sill** (nothing through the wheel in ten minutes with no block, and twice the flow with one, the shaft standing one row and not two); a lintel over a sill, a longer slot and a
  lintel a tile further in were each worse (the header has the four counts). A slot that low is shut by a block set a row over the gap, so **the shaft is grated at both ends**, in the bowl's
  floor and over the gap: a body that flies up into the gap is stopped where the block belongs, and the burnt store sets the player down in its bowl. The wheel needs 450 again, wound 12 to
  15 s after the block. A drain under the hole, as before; a weir three tiles tall made the old mouth worse, since a finite store's pile overflows it. **A ledge a raft alone is to reach is 21 tiles or more over every place a body can stand, and its lever is clear of a held burn's head**: the lever
  was touched from the floor by the head until the ledge was 22 tiles up and the lever's box on it. **A deck at rest is flush with the floor and two tiles wide in a chimney four wide**
  (the proof floats up beside it), a tide fills the chimney in about five seconds and the player comes up by its water; a chimney walked through by its hatches is full of water by the time
  the player is back, so the way west from its ledge is over its open top in the two rows under the gallery's floor. **A held burn climbs 146 pixels to a corridor 18 tiles up and has 14
  left**: a plinth of three tiles under the shaft, and the pilot's hover to a point 138 pixels up never arrives (a drive with the jet held does). **The gate of a pair of scales is a
  two-tile doorway:** a level pair (0.5) left a door five tiles tall half open. **A second secret** is four plain gems in a room over the weighing closet (`secret2`, a shaft up from its ceiling; stage 'the hidden room', aside); the plan's vine from the cistern's overflow and a route for the quick are not built (accepted by the user, 2026-11-27). A play leaves a shaft's top over the room's floor before the tank is out, or falls back down it. Medals 305, 460, 610 (ten speed-4 runs won in 317.0 to 321.9 s). **The cold wing's creep, found and accepted on 2026-11-24, was mended on 2026-12-01** (the mouth, the grates and the need, above; the user asked why the wheel "doesn't get enough yellow water", and what was found was the other way about): with the block short the play's hold reads the wheel at 0.000 at 180 s and at 600 s, the player in the pit, and a count of an hour with nobody there read 0.08 of the need (the header has every figure).
- **Level sixteen, Reservoir, is the second wide level since five (fifteen the first), and its water is a chain of causes and not one body** (`src/levels/sixteen.js`, 180 by 64, the low floor
  at row 52, the mid at 30 and the terrace at 10; its header says each finding with its numbers; a hold is `SIXTEEN_HOLD=180 SIXTEEN_HOLD_ONLY=1`, and a play begun at the
  second room can be held from there). **Carried water leaves a quarter of itself behind as film on flat floor, and a pipe leaves none:** 5,082 particles let through a gate two
  tiles wide at the foot of a basin 37 wide and on along 30 tiles of flat floor to a pit put 3,675 in the pit at 63 s, 767 still lying in the basin and 439 on the floor and
  creeping on at a particle a second (a crate on the floor was floated to the pit on the stream, so what water does for a crate it does at that distance). So a room that wants
  all of what the one before it held is fed by a pipe or by a run of a dozen tiles (the sluice's shaft to its wheel's pit, 14 tiles: 3,000 to 2,850 in ten seconds), and the
  fourth room's water onward has tanks of its own: the plan's fallback when the carry loses more than a tenth, accepted as built on 2026-11-27 (`plans/finale.md`). **A drain on the
  route is a loop, not a loss, and a hole in a floor with none under it is a leak:** every drain gives its water back to its own tank, so the pit, the hall, the vine's foot
  and the gap's pit all return the great tank's water to its mouth at the far west; but the hall's floor door lets the hall's overflow down a chute once the scales have
  opened it, and with no drain where it landed 2,186 particles stood in the dye room at five minutes and the tank was left with 143, and the fountain's spray crept out of its room
  under a door (271 in the dye room at five minutes): the count of every room's water by source after five minutes (`censusAt()` and `sourceOf`, in the beat's kept start with one
  thing short) is what showed both, and a level that carries water counts it. **A raft rises from its vessel's first particles** (as level fourteen has it): its tank pours into a
  pipe with `rate: 160` and the pipe lays at the shaft's top, 14 s to the top, and the valve is on the player's way in and a flight over the deck that touches it starts the raft
  early (the shaft's gem is taken on the ride). **A vine's run is 12 tiles or more past its last weir** (at 9 the stream at the foot held the climber on the floor with the jet burning). **A stream that runs past a gap takes only part of it, and one that falls onto it takes all,** so a second gap in series is under a hole the stream drops through at once, with a wall at the hole's far side (a hole two tiles east of the shaft's opening was jumped: the vine grew four leaves in ten seconds with the second block missing), and **a weir a tile high a few tiles out stops what trickles past a gap** (0.07 to 0.17 of a tile of vine in 180 s, a wheel at 0.05 in 60 s, before it; 0 to 0.18 and 0.02 after). Blocks in series are set the downstream one first, dry, from a chute into the lower cave: a block set under a falling stream is the hard one. **A pan is a roof over the way up under it, and a pan fed by a pipe overflows:** a slab in a pan is come to from between the pans, up and over, and the floor under
  both is drain. **A pan four wide and three deep holds about 365 and a slab of its size weighs 320 or 288, by the rows of it inside the pan where one stride left the pan:** the pipe-filled right pan against the slab stands the needle at 0.54 to 0.60 (59 rests, 2026-11-29; the door is a floor until 0.94), shut for
  180 s, and the burn takes it to 1.00 and the door open 7.7 to 8.1 s on. **A valve on the way is touched by every walk,** so one to be left alone for a hold is on the wall four
  tiles up. **A fountain wired from a wheel stays on and one wired from a float runs while it drains** (1.4 s of 4.8): the tide dumps onto a wheel and the wheel runs the fountain. **A secret gated on water must be measured with the water:** the golden gem's door is a `bars` wired from a float that calls 'fill' on the sluice's pit, meant to be shut while the pit is full, but the pipe empties the pit as fast as the sluice fills it: read every step for forty seconds after the sluice let go (2026-11-24, two starts on the GPU), the pit stood at 0.19 and 0.20 of its box at the most, the float's line is 0.5, and the door never shut. So the gem is not gated in play, and the door is a door that stays open (accepted as built by the user, 2026-11-27). The proof, whose basins are dry, finds it open either way. A nook meant for a pan's ride cannot be gated by a pan that travels two tiles, since a burn from the floor reaches any hatch in a hall that tall.
- **Level seventeen, Sluice, is the last level: five rooms up, and the way down ridden** (`src/levels/seventeen.js`, 64 by 180; its header says each finding with its numbers; a hold is `SEVENTEEN_HOLD=180 SEVENTEEN_HOLD_ONLY=1`,
  begun alone with `--from`). **Two columns, which is not the old plan's serpentine, and the user accepted it (2026-11-28):** a TOWER of five sections in the west twenty tiles (a tank over a shelf A that runs west to a hole, a shelf B under it that
  runs east to a pocket whose floor is a gate of `bars`, six wide, wired from the great valve) and the CAVES in the east forty, one on each section's floor, rows 165, 137, 109, 81 and 53, the terrace at 25: a room's cave is nine rows tall and a shelf
  seven, so they do not fit one over the other in thirty rows, and a block set in a gap in the channel is taken back by the rider who passes over it. Five rooms (a gap and a block and a vine; a crate, a plate, a board and a lock; a plug of ice, a well and a
  lift; two dyes, a wheel that wants green and a fountain; scales whose needle opens a tank, and a vine to the terrace), 13 gems (one golden behind a false wall in the tower), three sprouts, the keel on the terrace; 12 sources of 16, 18 sensors of 32,
  19,518 of 20,000 laid. **The user's words, 2026-11-28:** "It's great, and I really want it to work well. I don't think the player needs to be taken to the bottom by the water alone. They can walk if the water isn't pushing them if necessary." and "Finish it now."
  **The ride is a figure and the bar is the walking rule.** Thrown, the great valve opens the great tank on the terrace and the six gates; the rider (the keel carries a body that holds nothing) falls down the tower. Twenty starts on the GPU with nothing held:
  19 reached the foot, 83.4 / 122.0 / 147.4 s (least / median / most), the one that did not stopped at the sill of the hatch from the first cave (tile 23, 159), where the stream held it (`tmp/l17-ride-free20.txt`); the walking rule (tools/plays/walking.js, said in
  its header and in tools/ride.mjs's) took 20 of 20 to the foot in 64.4 / 86.9 / 139.8 s, walking 0.0 / 0.1 / 16.1 s (least / median / most), no start more than twice. **Two stops of the rule were found by it and mended:** at the hatch's sill a rider holding only left stood
  117 s (start 11 of the second twenty), and one holding the jet into the lintel stood there too (2 of 20 in the first), so the jet is held only under the sill and pulsed once it has stood ten seconds, and afloat in a shelf B it dives. Set down in the hatch, 4 of 4 walked out
  (11.7 to 70.2 s); set down in the third cave it walked to the plug of ice at the tunnel's mouth and stood there (the rule is the tower's, and a cave has its own mechanisms). **The proof:** a stage `from` each cave and from the terrace with the great valve thrown (`put`),
  and from the vine's foot and the open great tank (full and emptied). **The flood of the rules cannot see a gate:** each gate's three blocks are in the block's `plan`, so that it sees them shut (a room's stream then goes on to its cave), and the foot's wheel has a tank of its own.
  **A fountain's spray that runs along the floor falls down any hole it meets:** the spray of the fourth room's fountain ran west over the rock to the lift's shaft and down into the third cave and its lock, which kept it (1,065 of its particles lay in the lock at three minutes,
  the column in its box fell from 265 to 91, and a player who came late was not carried: four plays failed there, two whole plays at speed 4, one at speed 1 and one from the kept state at speed 1, where the rest held); a drain over the rock between the shafts (tile 50) holds the column at 223 to 281 for three minutes and does not close it: the spray splashes over one tile of drain, and counted to an hour from "the fountain on"
  the lock held 588, 750, 855, 938, 979 and 1,014 of the fountain's particles at each ten minutes (the lock is full and gives its own water back at its overflow in exchange), and a player walked into the column was carried to the ledge 3 tries of 3 at the start, 1 of 3 at ten minutes
  and 0 of 3 at thirty and at sixty, the ledge out of a dry burn's reach by design: a dead end for whoever came late or came back. **A hole a fountain's spray can reach is roofed with hatch:** the top of the lift's shaft in the fourth cave's floor is a row of hatch, which passes the rider and holds water,
  and counted again 13 to 52 of the fountain's particles lay under that floor at every mark to an hour, the column's box held 422 to 445 and 12 tries of 12 were carried to the ledge in 2.9 to 4.3 s (the merger's, 2026-11-28; past an hour is not counted; the stuck hunt was not run again after it, the proof, the play and the landing run were). **A wait that runs out is checked in the play** (every flight, walk and drive counts, and each beat ends by failing if any ran out): room five's flight over the pans ran out of time and the beat passed;
  it walks under the pans now. **The order of two valves is not the player's where one stands on the landing:** valve4 and valve5 are opened on arrival; room four with its water valve open and the yellow shut keeps its wheel under its bar for 180 seconds, and room five with its
  stream valve open and the pan valve shut its vine's tank shut and the vine a shoot, 180 seconds each, as do rooms one to three with one thing short. With all three blocks spent on the floor, one in the air, room one is worked all the same (a press with none in hand brings the oldest).
  **The tower has a picture in each shelf** (`show: 'tower'` in `src/pictures/mural.js`: a stream down a channel, the figure carried, an arrow down, the arrow up crossed out) since the user burnt up at gate five from shelf A of the fourth section four times in a tower with none; whether it
  reads as "this is the way down" is a person's to say. **What the watch report says of it:** "the first vine grown: passed over" is the vine's `out` (its growth over its height) read at 0.98 of full by `tools/wander/ask.js` and the report, which a player who climbs on from the
  top leaf before the last tile has grown never reaches; left, since any mend takes the vine out of the stage's `worked`, and accepted by the user, 2026-11-29 ("I'll accept the two faults."). And **the watch picture of a tall level was drawn 180 by 64 for every tall level** (`tools/watch/picture.js` took its size from `grid.js`): mended, 2026-11-30, in `plans/harden.md` part 2 (the picture is the size of its level, found by the level's id).
  The play: 56 checks, won in 684.6 to 726.4 s of the game at speed 4 (three) and 686.7 s at real speed, every landing with 0.2 of the tank or more (the lock's recess 0.23 to 0.30, its top 0.62, the fountain's 0.47). Medals 670, 1000 and 1350: the play's clock, and no person's.
- **Cascade is the first bonus level, and was built in a quarter of an hour** (`src/levels/cascade.js`, 64 by 180, `assumes: ['twin']`; its header says each count, and `plans/bonus.md`'s foot
  the clock of each step: thirteen minutes from the first tile to a counted, played level, beside 68 minutes to four hours for levels two to five, and 45 minutes for the builder's section and
  score). A tank on a terrace, three gutters down a zig-zag (a shaft onto a slab with a gap over a drain, a short tunnel to the next shaft), a funnel of stepped metal over a glass jar whose
  lower eight rows are the `pit` that is the score, the valve that opens the tank at the foot with the exit, three blocks. **What made it quick, each a lesson of the hardening:** the level's
  boxes (`rooms`) were written before its first pour, so that pour was a count of every particle and not a look (3,430 of 3,744 in the vessel, the rest film in the tank and the tunnels);
  each thing short was poured at once (any one gap open: the vessel 0.000); the vessel was sized from the count; and the play was run from a lab page (`openLab` with the level's own file)
  before the level was in the page's registry. No shape had to be tried twice: every piece is one an earlier level had measured (the gutter of six and eleven, a pit, a hatch). **The
  player's way down is the water's own shafts:** a hatch at each room's floor lets into the shaft beside it, which drops a body through the next gap into the next room, so each gap is
  plugged dry from the floor under it and nothing is climbed. **A jar and funnel seventeen tiles tall are cleared by a held burn with ten pixels to spare,** so the valve and the exit are
  both west of them and only the golden gem is east. With three gaps and three blocks the score is all or nothing unless a block is set late, which the user chose for a first try. **A gap left unplugged can be gone back to**
  (2026-12-02; `tools/novice.mjs` found that it could not, from 92, 70 and 47 of 241 resting places, and the user said it was so): the third room's floor has a hole down to the
  hall, with a ledge in it and one in the hall under it, and a stair of six ledges twelve rows apart goes up the rock west of the rooms from the third room's door to the
  first's; the second room is come to again from the first by the way down, which takes back each block it passes, to be set again from the room under it. Each door to the
  stairs has a sill a tile high: drawn level with the floor, a player who dropped into the first room and walked west went down the stairs and the hole and off the hall's ledge
  onto the exit, ten seconds from the start (the tool again, of the mend itself). None of it is on the water's way.
- **Downpour is the second bonus level, and a block in open air throws a stream, it does not turn it** (`src/levels/downpour.js`, 64 by 180, `assumes: ['twin']`, scored and its
  water lost as Cascade's is; `plans/downpour.md` says how it came to be built twice, and that the level in the game is the control arm's: the user, 2026-12-01, "Replace it with
  the control version instead."). A tank on a terrace pours through a mouth six tiles wide into an open cavern, a wall of rock flush against the fall's east side; a roof of three
  blocks set side by side in the air ten rows under the mouth, dry, sends the water off its west end as one jet, which crosses the cavern to the far wall and falls into a funnel
  and a glass jar that stand against that wall, sixty rows down; the floor east of the jar is drain, and the valve and the exit are on it. **The player is shown it, in pictures**
  (the user, the same day: "the player has no idea where the water will fall the first time they play the level which feels a bit unfair", and chose pictures on the wall): the
  hole in the terrace lets into a gallery, a room in the rock east of the fall, and on its wall are the block's picture and a new one, `show: 'roof'` in
  `src/pictures/mural.js` (a mouth by a wall, the fall lost through the floor, a figure setting a plank, three planks, and the fall run off them into a jar); the valve's is at
  the foot. **The blocks are set from a stable place** (the user, the same day: "No one will be able to set three planks without falling. The player needs to be able to set
  them from flying up from a stable place."): the gallery's door is a way through the wall three tiles tall, right under the east block's place, and from its sill a walkway of
  grate runs out under all three places, three rows under the blocks' row, so a body on it is dry under a whole roof, ten pixels clear under the blocks, and each block is a hop
  straight up from under it and a drop back (a second and a twenty-fifth of a tank in the play). The walkway came second: from the sill alone the west block was 47 pixels out and
  back under a lintel, which `tools/novice.mjs` put at 7 hops of 10 and the user called the hardest; with the walkway all three are 10 of 10, and the referee's pours are what they
  were (grate lets the water through). A stair of ledges in the rock (four, fourteen rows apart) goes from the foot back up to the gallery, so a fall is not a restart and the
  blocks already set are kept; its hole is on the far side of the room from the door. **The valve and the exit are on a dais a tile high:** a player who drops into the gallery
  holding right is carried over the stairs' hole and down them (a curb before the hole did nothing: they arrive in the air), and at the foot a walk west met the valve with no
  block set; a walk stops at the dais's edge (a body walks up two cells and no more), and the tank is opened and the level left by a hop up onto it. The dais is clear of where a
  player lands who walks off the walkway's end (drawn under it at first, the play landed on its edge). **What the liquid showed:** a block in open air under a long fall is a spray, not a split (one block 40 rows up a 120-row fall put 0.18 to 0.49 of a jar thirty
  tiles off, and counted, a flat block sprays from wall to wall, 40 tiles, and a stair of blocks lands a spread 30 tiles wide at 280 pixels a second: the throw's range is the
  fall above the block, not the stair's length). What makes it land is rock: a wall flush beside the fall sends all of it one way (the same block 0.49 without and 1.00 with), a
  jar is put where the jet meets a wall (a funnel a few tiles out from it took 0.25 of a clean pour, against it 0.96 to 1.00), and where a jet is caught in the open a backstop
  ten rows over the jet's own height takes all of it (0.80 with one at its height). A stream hugs the wall it falls beside, and a block a width off it catches nothing. **The
  roof is the score:** three blocks 1.00, the west two 0.52 (the referee, three pours 0.515 to 0.525), the east two 0.83 to 0.91, the outer pair 0.11, one 0.02 to 0.09, none 0.000.
  A new level of blocks in the air is drawn round a wall, has somewhere dry to stand a hop from every place a block goes, and shows on its wall what its first-time player
  cannot see from where they stand.
- **Bonus levels B3 to B10 were built by builders in pairs, one new mechanic each, by the order of _Done, here_ 10** (`plans/bonus2.md`, 2026-12-02; the user: "Create
  another 8 bonus levels with increasing complexity and mechanics, using the new way of designing and testing level ... Don't design any new mechanics"). Each is scored by a
  `pit` with its water lost, and each header says its counts. **Twinfall** (`twinfall`): two tanks, two roofs of blocks, one funnel. **Sluicegate** (`sluicegate`): a gate of
  `bars` wired from a lever that starts on, open, so the player throws it off (a gate's floor that is open loses water; a gate across a tunnel only backs it up). **Flapper**
  (`flapper`): a flap swung by a lever forks the fall (both of its states lose water, unlike a gate). **Thaw** (`thaw`): three stores of ice over a rock bowl whose floor a
  valve opens; a store wider than three tiles stalls under one flame (a 4 by 4 at 0.375 melted, hovering over its middle), a store is about a tank of burning, and a lump of
  melt through a roof of blocks loses most of itself, so the melt is held in the bowl and let go at once. **Catapult** (`catapult`): a tipper throws across a chasm; a tank
  empties in about ten seconds even through a mouth one tile wide, so the tipper throws three times and 150 to 160 particles stay in its bucket under its need, a throw puts
  about 175 of 360 into the funnel, and a clean catch is 500 to 575 of 3,744 (the jar is sized to 384, so a slow machine reads 1.0 too). **Deadweight** (`deadweight`): a crate
  on a treadle holds a gate open; a shut gate keeps its water, so a crate put on late costs nothing and the score is graded by a block. **Balance** (`balance`): a pair of
  scales whose needle opens the gate; a pooled tunnel gives a pan about a third of the tank through any open gap, so the pan is a fixed cost and not a graded one, and the
  score is graded by two leak gaps. **Waterworks** (`waterworks`), the finale: blocks, a crate on a plate, a lever gate six tiles wide and Catapult's tipper, five blocks in all;
  **a tipper hides what is before it:** fed more than its jar wants, a part that costs half the stream costs nothing, so the lever's gate is wide enough to lose nearly all of
  it, and the jar is sized from the least catch seen (256; the catch ran 270 to 590 in best pours, the throws' spread). **What the pour tool (`tools/scored.mjs`) gained for
  them:** `placements.put` (a lever thrown, a crate on its plate; a lever's `put` wants `swing` as well as `on` and `out`), `placements.melt` and `settle` (stores of ice melted
  whole, and a wait before the valves).

- **The water of levels one to five, counted** (2026-12-06, of `7a12649`, `plans/meantime.md` part 3). The boxes are `rooms` in `tools/plays/one.mjs` to `five.mjs`, made by `boxesOf`
  in `tools/water/boxes.js`: a box a tile round each tank, bucket, well, pool and pit and each wheel's zone, then the level in bands of columns, one a room. Each play's
  stages were kept on the GPU (`node tools/play.mjs --gpu --level <id> --keep`) and `node tools/water.mjs --from "<stage>" --minutes 10 --every 120` run from every one of
  them, 6, 6, 8, 9 and 8 stages, nobody playing, so a room the play had not yet worked is counted with that thing short. **Nothing is gone, and nothing lies outside a box,
  at any mark of any stage.** Between the second minute and the tenth: level one moves 20 to 80 particles a box about its well and pit, level two's door and fall about 50,
  level three about 100 (2,300 to 3,250 of its water is always waiting to come back: its loops run all the time), and level four's two cisterns trade about 200 each way, the
  pair's sum the same. Level five's sump gathers the film of `tank1` from about 80 to about 135 in ten minutes in every stage from "the pump turned" on; held thirty minutes
  from "the last lift" it read 115, 154, 169, 163, 165 and 174 at each five, `bucket1` 866 to 893 and nothing gone: it comes to rest by about fifteen minutes. One start
  each; nothing past half an hour; a leak slower than a box's scatter in ten minutes is not seen; no thing a player might leave short was set by the tool, only the
  stages as the play reaches them.
