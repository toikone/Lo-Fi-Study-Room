// Small sprites for the room (pets live in src/pets/).

import { makeSprite } from './draw.js'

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
