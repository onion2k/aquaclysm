// The game's sound, made in the browser with nothing loaded. It is told what happens through
// the game's events, and once a step it reads the game and the liquid's readings for what
// goes on sounding: the jetpack, the water, the machinery. The game runs the same without it.
export function createSound() {
  const s = {
    muted: false,
    // A browser will not start sound before the first key or touch. This is called on that.
    unlock() {},
    setMuted(muted) {
      s.muted = muted;
    },
    // Called once for every event of every step, and with { type: 'restart' } when the level restarts.
    event(e, game) {},
    // Called once a step.
    update(game, sensors, dt) {},
  };
  return s;
}
