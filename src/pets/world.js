// Where pets can be. Each surface is a horizontal line in world coordinates:
// y is the row the pet's feet stand on, x0..x1 how far along it they can go.
// Links are the places a pet can jump between two surfaces.

import { DESK_TOP, FLOOR_TOP, GLASS } from '../room/scene.js'

export const SURFACES = {
  floor: { y: FLOOR_TOP + 26, x0: 8, x1: 312 },
  chair: { y: 128, x0: 229, x1: 257 },
  desk: { y: DESK_TOP, x0: 150, x1: 304 },
  sill: { y: GLASS.y + GLASS.h + 6, x0: 22, x1: 126 },
  shelf: { y: 50, x0: 202, x1: 266 },
}

// [surface A, x on A, surface B, x on B]; a pet can jump either way.
export const LINKS = [
  ['floor', 243, 'chair', 243],
  ['chair', 244, 'desk', 244],
  ['floor', 166, 'desk', 162],
  ['floor', 104, 'sill', 104],
  ['sill', 122, 'desk', 156],
  ['desk', 226, 'shelf', 230],
]

// Find the surface a point in the room is on, or just above: used when you
// click somewhere and the pet should go there.
export function surfaceAt(x, y, allowed) {
  let best = null
  for (const id of allowed) {
    const s = SURFACES[id]
    if (x < s.x0 - 6 || x > s.x1 + 6) continue
    const below = s.y - y // how far under the click the surface is
    if (below < -8) continue
    if (!best || below < best.below) best = { id, below }
  }
  return best?.id ?? null
}
