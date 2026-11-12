// The last pass: the back layer, the liquid, the front layer and the readouts put together
// into one picture, with light, glow and whatever the lens does. Without it the four layers
// are simply stacked, which is what `createPost` returning null means.
//
// `layers` is { back, water, front, hud, screen }, the page's canvases. `draw` is given
// { cam, time, lights, lightCount, shake, wet }: the camera's view, the game's clock, the
// lights from lights.js, the camera's shake from 0 to 1, and how far under the player is.
export async function createPost(liquid, layers) {
  return null;
}
