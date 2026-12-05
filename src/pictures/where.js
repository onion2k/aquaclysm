// Where a hint's marker stands over a part (plans/hints.md): `whereOf(pictures, kinds)` gives `(part) => { x, y, w, h } | null` in level pixels, a
// picture's `mark(part)` as a box of no size, else the rule's `box(part)` (where the player touches it), else null. It is no kind and names none;
// src/hints.js is handed the function it makes and imports nothing of the page.
export function whereOf(pictures, kinds) {
  return (part) => {
    const at = pictures[part.kind]?.mark?.(part);
    if (at) return { x: at.x, y: at.y, w: 0, h: 0 };
    const box = kinds[part.kind]?.box?.(part);
    return box ? { x: box.x, y: box.y, w: box.w ?? 0, h: box.h ?? 0 } : null;
  };
}
