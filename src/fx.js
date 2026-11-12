// Everything that is only there to be seen: sparks, dust, droplets, bubbles. None of it is
// read by the game, and the game runs the same with this file emptied. It is told what
// happens through the game's events and draws onto the same canvases as the pixel art.
export function createFx() {
  return {
    reset() {},
    // Called once for every event of every step, straight after the step.
    event(e, game) {},
    // Called once a step. `sensors` are the liquid's readings, as the game sees them.
    update(game, sensors, dt) {},
    // Drawn behind the liquid, then in front of it. `cam` is the camera's view, in level pixels.
    drawBack(ctx, cam) {},
    drawFront(ctx, cam) {},
  };
}
