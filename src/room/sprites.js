// Small sprites. The sleeping cat here is a placeholder for Phase 1;
// step 3 replaces it with the full pet system (cat, dog, hamster, moods).

import { makeLayer, makeSprite, rect, ellipse, disc } from './draw.js'

const CAT = {
  line: '#6b3418',
  fur: '#e8913a',
  stripe: '#c06a22',
  light: '#f5b06a',
  cream: '#fbe3c8',
  eye: '#3a2418',
  pink: '#ff8fa3',
}

// Curled-up sleeping cat facing right, 32x16. breath = 0 or 1 (back rises 1px).
function renderSleepingCat(breath) {
  const [c, g] = makeLayer(32, 16)
  const cy = 10 - breath
  // Outline pass (everything 1px bigger in the line colour).
  ellipse(g, 13, cy, 12, 6, CAT.line)
  if (breath) ellipse(g, 13, 10, 12, 6, CAT.line)
  disc(g, 24, 9, 6, CAT.line)
  rect(g, 20, 1, 1, 1, CAT.line); rect(g, 19, 2, 3, 1, CAT.line); rect(g, 19, 3, 4, 1, CAT.line)
  rect(g, 28, 1, 1, 1, CAT.line); rect(g, 27, 2, 3, 1, CAT.line); rect(g, 26, 3, 4, 1, CAT.line)
  // Fill pass.
  ellipse(g, 13, cy, 11, 5, CAT.fur)
  if (breath) ellipse(g, 13, 10, 11, 5, CAT.fur)
  disc(g, 24, 9, 5, CAT.fur)
  rect(g, 20, 2, 1, 1, CAT.fur); rect(g, 20, 3, 2, 1, CAT.fur)
  rect(g, 28, 2, 1, 1, CAT.fur); rect(g, 27, 3, 2, 1, CAT.fur)
  rect(g, 20, 3, 1, 1, CAT.pink); rect(g, 28, 3, 1, 1, CAT.pink)
  // Back highlight and stripes.
  rect(g, 6, cy - 4, 12, 1, CAT.light)
  rect(g, 21, 5, 5, 1, CAT.light)
  for (const sx of [8, 12, 16]) rect(g, sx, cy - 4, 1, 3, CAT.stripe)
  rect(g, 23, 4, 1, 2, CAT.stripe); rect(g, 25, 4, 1, 2, CAT.stripe)
  // Face: closed eyes, muzzle, nose.
  rect(g, 21, 9, 2, 1, CAT.eye); rect(g, 26, 9, 2, 1, CAT.eye)
  rect(g, 22, 11, 5, 2, CAT.cream)
  rect(g, 24, 11, 1, 1, CAT.pink)
  // Front paws tucked under the chin.
  rect(g, 19, 13, 5, 2, CAT.cream)
  rect(g, 19, 15, 5, 1, CAT.line)
  // Tail wrapped around the front.
  rect(g, 2, 12, 14, 1, CAT.line)
  rect(g, 2, 13, 14, 2, CAT.fur)
  rect(g, 1, 13, 1, 2, CAT.line)
  rect(g, 5, 13, 1, 2, CAT.stripe); rect(g, 9, 13, 1, 2, CAT.stripe)
  return c
}

export const catSleepFrames = () => [renderSleepingCat(0), renderSleepingCat(1)]

// 3x5 pixel digits for the wall clock (drawn at 2x).
const DIGITS = {
  0: ['111', '101', '101', '101', '111'],
  1: ['010', '110', '010', '010', '111'],
  2: ['111', '001', '111', '100', '111'],
  3: ['111', '001', '111', '001', '111'],
  4: ['101', '101', '111', '001', '001'],
  5: ['111', '100', '111', '001', '111'],
  6: ['111', '100', '111', '101', '111'],
  7: ['111', '001', '010', '010', '010'],
  8: ['111', '101', '111', '101', '111'],
  9: ['111', '101', '111', '001', '111'],
  ':': ['0', '1', '0', '1', '0'],
}

// Pre-rendered digit sprites in a given colour: { '0': canvas, ... }
export function digitSprites(color) {
  const out = {}
  for (const [k, rows] of Object.entries(DIGITS)) out[k] = makeSprite(rows, { 1: color })
  return out
}

export const Z_GLYPH = ['111', '010', '111']
