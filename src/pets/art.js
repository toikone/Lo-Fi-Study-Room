// Pet sprites, drawn in code. Every animal has the same poses:
//   stand   - walking (frame 0/1 swaps which legs are lifted)
//   sit     - awake (frame 0/1 swishes the tail)
//   sleep   - curled up (frame 0/1 breathes)
//   stretch - waking up
// and the same looks for the face: open, blink, closed, happy, joy.
// Shapes are drawn in fur colours facing right, then a 1px outline is added
// around the silhouette automatically, so all animals share one style.

import { makeLayer, rect, ellipse, disc } from '../room/draw.js'

export const PALETTES = {
  cat: { fur: '#e8913a', light: '#f5b06a', dark: '#c06a22', cream: '#fbe3c8', line: '#6b3418', eye: '#2a1a10', nose: '#ff8fa3', pink: '#ff8fa3' },
  dog: { fur: '#d98c4a', light: '#efb474', dark: '#ad6630', cream: '#f7e6c8', line: '#5e3216', eye: '#2a1a10', nose: '#2a1a10', pink: '#f29a9a' },
  hamster: { fur: '#e8b070', light: '#f6cf94', dark: '#c88a4a', cream: '#fff4e2', line: '#6b4422', eye: '#1e1410', nose: '#ff8fa3', pink: '#ff9aa8' },
}

const MOUTH = '#c0405a'

// ---- Shared parts ----------------------------------------------------------

// legs: [[x, lifted?], ...] from row `top` down to the ground row.
function legs(g, list, top, ground, color, paw) {
  for (const [x, lift] of list) {
    rect(g, x, top, 2, ground - top + 1 - lift, color)
    if (paw) rect(g, x, ground - lift, 2, 1, paw)
  }
}

// Two eyes at x1 and x2 (facing right, three-quarter view).
function eyes(g, x1, x2, y, h, look, P) {
  if (look === 'open') {
    rect(g, x1, y, 1, h, P.eye)
    rect(g, x2, y, 1, h, P.eye)
  } else if (look === 'happy' || look === 'joy') {
    for (const x of [x1, x2]) {
      rect(g, x - 1, y + 1, 1, 1, P.eye)
      rect(g, x, y, 1, 1, P.eye)
      rect(g, x + 1, y + 1, 1, 1, P.eye)
    }
    rect(g, x1 - 2, y + 2, 1, 1, P.pink)
    rect(g, x2 + 2, y + 2, 1, 1, P.pink)
  } else {
    // blink / closed: short lines
    rect(g, x1, y + h - 1, 2, 1, P.eye)
    rect(g, x2, y + h - 1, 2, 1, P.eye)
  }
}

function ears(g, kind, hx, top, P) {
  if (kind === 'cat') {
    rect(g, hx - 3, top - 1, 1, 1, P.fur); rect(g, hx - 3, top, 2, 1, P.fur)
    rect(g, hx + 3, top - 1, 1, 1, P.fur); rect(g, hx + 2, top, 2, 1, P.fur)
    rect(g, hx - 2, top, 1, 1, P.pink); rect(g, hx + 2, top, 1, 1, P.pink)
  } else if (kind === 'dog') {
    rect(g, hx - 4, top - 2, 1, 1, P.fur); rect(g, hx - 4, top - 1, 2, 1, P.fur); rect(g, hx - 4, top, 3, 1, P.fur)
    rect(g, hx + 4, top - 2, 1, 1, P.fur); rect(g, hx + 3, top - 1, 2, 1, P.fur); rect(g, hx + 2, top, 3, 1, P.fur)
    rect(g, hx - 3, top, 1, 1, P.cream); rect(g, hx + 3, top, 1, 1, P.cream)
  } else {
    disc(g, hx - 2, top, 1, P.light); disc(g, hx + 2, top, 1, P.light)
    rect(g, hx - 2, top, 1, 1, P.pink); rect(g, hx + 2, top, 1, 1, P.pink)
  }
}

// A head centred on (hx, hy) with radius r, face turned slightly right.
function head(g, kind, hx, hy, r, look, P) {
  disc(g, hx, hy, r, P.fur)
  ears(g, kind, hx, hy - r, P)
  if (kind === 'cat') {
    rect(g, hx - 1, hy - r + 1, 1, 2, P.dark); rect(g, hx + 1, hy - r + 1, 1, 1, P.dark)
    rect(g, hx - 1, hy + 2, 4, 2, P.cream)
    eyes(g, hx - 1, hx + 2, hy, 2, look, P)
    rect(g, hx + 1, hy + 2, 1, 1, P.nose)
    if (look === 'joy') rect(g, hx + 1, hy + 3, 1, 1, MOUTH)
  } else if (kind === 'dog') {
    rect(g, hx - 2, hy + 1, 7, 3, P.cream)
    rect(g, hx - 3, hy + 2, 1, 1, P.cream)
    eyes(g, hx - 1, hx + 2, hy - 1, 2, look, P)
    rect(g, hx + 3, hy + 1, 2, 1, P.nose)
    if (look === 'joy') rect(g, hx + 2, hy + 3, 2, 1, P.pink)
  } else {
    rect(g, hx - 3, hy + 1, 2, 1, P.cream); rect(g, hx + 2, hy + 1, 2, 1, P.cream)
    eyes(g, hx - 1, hx + 2, hy - 1, 1, look, P)
    rect(g, hx, hy + 1, 1, 1, P.nose)
    if (look === 'joy') rect(g, hx, hy + 2, 1, 1, MOUTH)
  }
}

// ---- Cat -----------------------------------------------------------------------
const cat = {
  stand: { w: 24, h: 17, draw(g, f, look, P) {
    const near = f ? 0 : 1, far = f ? 1 : 0
    legs(g, [[7, far], [16, far]], 12, 16, P.dark)
    rect(g, 2, 6, 2, 4, P.fur); rect(g, 1 + f, 2, 2, 4, P.fur); rect(g, 1 + f, 2, 2, 1, P.dark)
    ellipse(g, 11, 10, 8, 3, P.fur)
    rect(g, 6, 7, 10, 1, P.light)
    for (const x of [8, 11, 14]) rect(g, x, 7, 1, 2, P.dark)
    legs(g, [[5, near], [18, near]], 12, 16, P.fur, P.cream)
    head(g, 'cat', 19, 6, 4, look, P)
  } },
  sit: { w: 20, h: 17, draw(g, f, look, P, dx) {
    ellipse(g, 7, 13, 5, 3, P.fur)
    ellipse(g, 10, 11, 4, 4, P.fur)
    rect(g, 4, 11, 1, 2, P.dark); rect(g, 7, 10, 1, 2, P.dark)
    rect(g, 11, 10, 2, 3, P.cream)
    legs(g, [[9, 0]], 12, 15, P.dark)
    legs(g, [[12, 0]], 12, 15, P.fur, P.cream)
    rect(g, 2, 14, 2, 2, P.fur); rect(g, 3, 16, 13, 1, P.fur)
    rect(g, 16, 16 - f, 2, 1, P.dark)
    head(g, 'cat', 11 + dx, 6, 4, look, P)
  } },
  sleep: { w: 28, h: 16, draw(g, f, look, P) {
    ellipse(g, 12, 10, 10, 5, P.fur)
    if (f) ellipse(g, 12, 9, 9, 5, P.fur)
    rect(g, 6, 6 - f, 11, 1, P.light)
    for (const [x, y] of [[8, 6], [12, 5], [16, 6]]) rect(g, x, y - f, 1, 3, P.dark)
    disc(g, 22, 10, 4, P.fur)
    ears(g, 'cat', 22, 6, P)
    eyes(g, 21, 24, 10, 2, 'closed', P)
    rect(g, 21, 12, 4, 2, P.cream); rect(g, 23, 12, 1, 1, P.nose)
    rect(g, 16, 13, 4, 2, P.cream)
    rect(g, 3, 13, 12, 1, P.dark); rect(g, 2, 14, 14, 2, P.fur)
    rect(g, 6, 14, 1, 2, P.dark); rect(g, 10, 14, 1, 2, P.dark)
  } },
  stretch: { w: 24, h: 17, draw(g, f, look, P) {
    rect(g, 6, 8, 2, 9, P.dark)
    rect(g, 3, 1, 2, 5, P.fur); rect(g, 2, 0, 2, 2, P.fur)
    ellipse(g, 6, 7, 4, 3, P.fur)
    ellipse(g, 13, 11, 6, 3, P.fur)
    rect(g, 3, 8, 2, 9, P.fur)
    rect(g, 14, 15, 9, 2, P.fur); rect(g, 21, 15, 2, 2, P.cream)
    head(g, 'cat', 18, 10, 4, 'closed', P)
    rect(g, 19, 13, 1, 1, MOUTH)
  } },
}

// ---- Dog (shiba) -------------------------------------------------------------
const dog = {
  stand: { w: 26, h: 19, draw(g, f, look, P) {
    const near = f ? 0 : 1, far = f ? 1 : 0
    legs(g, [[8, far], [17, far]], 12, 18, P.dark, P.cream)
    disc(g, 5, 5, 3, P.fur); disc(g, 5, 5, 1, P.cream)
    ellipse(g, 12, 10, 9, 4, P.fur)
    rect(g, 7, 6, 10, 1, P.light)
    rect(g, 7, 13, 11, 1, P.cream)
    rect(g, 18, 9, 3, 5, P.cream)
    legs(g, [[5, near], [20, near]], 12, 18, P.fur, P.cream)
    head(g, 'dog', 20, 6, 5, look, P)
  } },
  sit: { w: 22, h: 19, draw(g, f, look, P, dx) {
    disc(g, 4 - f, 11, 3, P.fur); disc(g, 4 - f, 11, 1, P.cream)
    ellipse(g, 8, 15, 6, 3, P.fur)
    ellipse(g, 11, 12, 5, 5, P.fur)
    rect(g, 11, 9, 4, 4, P.cream)
    legs(g, [[10, 0]], 13, 18, P.dark, P.cream)
    legs(g, [[13, 0]], 13, 18, P.fur, P.cream)
    head(g, 'dog', 12 + dx, 6, 5, look, P)
  } },
  sleep: { w: 28, h: 14, draw(g, f, look, P) {
    ellipse(g, 12, 8, 10, 5, P.fur)
    if (f) ellipse(g, 12, 7, 9, 5, P.fur)
    rect(g, 6, 4 - f, 11, 1, P.light)
    disc(g, 4, 10, 3, P.fur); disc(g, 4, 10, 1, P.cream)
    disc(g, 21, 8, 5, P.fur)
    ears(g, 'dog', 21, 3, P)
    rect(g, 19, 9, 7, 3, P.cream)
    eyes(g, 20, 23, 7, 2, 'closed', P)
    rect(g, 24, 9, 2, 1, P.nose)
    rect(g, 14, 12, 6, 2, P.cream)
  } },
  stretch: { w: 26, h: 19, draw(g, f, look, P) {
    rect(g, 7, 9, 2, 10, P.dark); rect(g, 7, 17, 2, 2, P.cream)
    disc(g, 4, 3, 3, P.fur); disc(g, 4, 3, 1, P.cream)
    ellipse(g, 7, 7, 5, 3, P.fur)
    ellipse(g, 14, 12, 7, 3, P.fur)
    rect(g, 4, 9, 2, 10, P.fur); rect(g, 4, 17, 2, 2, P.cream)
    rect(g, 15, 16, 9, 3, P.fur); rect(g, 21, 16, 3, 3, P.cream)
    head(g, 'dog', 19, 11, 5, 'closed', P)
    rect(g, 21, 14, 2, 1, P.pink)
  } },
}

// ---- Hamster -------------------------------------------------------------------
const hamster = {
  stand: { w: 14, h: 11, draw(g, f, look, P) {
    ellipse(g, 6, 6, 5, 3, P.fur)
    rect(g, 3, 4, 5, 1, P.light)
    rect(g, 4, 8, 6, 1, P.cream)
    rect(g, 2 + f, 10, 1, 1, P.dark); rect(g, 9 - f, 10, 1, 1, P.dark)
    rect(g, 4 - f, 10, 1, 1, P.cream); rect(g, 11 + f - 1, 10, 1, 1, P.cream)
    head(g, 'hamster', 10, 5, 3, look, P)
  } },
  sit: { w: 11, h: 13, draw(g, f, look, P, dx) {
    ellipse(g, 5, 8, 4, 4, P.fur)
    ellipse(g, 5, 9, 2, 3, P.cream)
    rect(g, 3, 12, 2, 1, P.cream); rect(g, 6, 12, 2, 1, P.cream)
    rect(g, 4, 7, 1, 1, P.light); rect(g, 6, 7, 1, 1, P.light)
    head(g, 'hamster', 5 + dx, 4, 3, look, P)
    if (f) rect(g, 0, 10, 1, 1, P.fur)
  } },
  sleep: { w: 13, h: 8, draw(g, f, look, P) {
    ellipse(g, 6, 4 + (f ? 0 : 0), 6, 3 - (f ? 0 : 0), P.fur)
    if (f) ellipse(g, 6, 3, 5, 3, P.fur)
    rect(g, 3, 6, 7, 1, P.cream)
    rect(g, 3, 2 - f, 4, 1, P.light)
    disc(g, 8, 1, 1, P.light); rect(g, 8, 1, 1, 1, P.pink)
    rect(g, 9, 4, 2, 1, P.eye)
    rect(g, 12, 4, 1, 1, P.nose)
  } },
  stretch: { w: 15, h: 10, draw(g, f, look, P) {
    ellipse(g, 6, 6, 6, 2, P.fur)
    rect(g, 3, 5, 6, 1, P.light)
    rect(g, 1, 9, 2, 1, P.dark)
    rect(g, 12, 9, 3, 1, P.cream)
    head(g, 'hamster', 11, 5, 3, 'closed', P)
    rect(g, 11, 7, 1, 1, MOUTH)
  } },
}

export const ART = { cat, dog, hamster }

// ---- Rendering with an automatic outline, cached ------------------------------
function addOutline(canvas, color) {
  const g = canvas.getContext('2d')
  const { width: w, height: h } = canvas
  const data = g.getImageData(0, 0, w, h).data
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 0
  g.fillStyle = color
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) g.fillRect(x, y, 1, 1)
}

const cache = new Map()

// The sprite for one pose. dir = 1 faces right, -1 faces left.
// The sprite has a 1px margin for the outline; its bottom row sits on the ground.
export function petSprite(species, pose, frame = 0, look = 'open', dx = 0, dir = 1) {
  const key = `${species}|${pose}|${frame}|${look}|${dx}|${dir}`
  let c = cache.get(key)
  if (c) return c
  const part = ART[species][pose]
  const P = PALETTES[species]
  const [base, g] = makeLayer(part.w + 2, part.h + 2)
  g.translate(1, 1)
  part.draw(g, frame, look, P, dx)
  addOutline(base, P.line)
  if (dir === 1) c = base
  else {
    const [flipped, fg] = makeLayer(base.width, base.height)
    fg.scale(-1, 1)
    fg.drawImage(base, -base.width, 0)
    c = flipped
  }
  cache.set(key, c)
  return c
}
