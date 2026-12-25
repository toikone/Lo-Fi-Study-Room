// Builds the two static layers of the room:
//   sky  - what you see through the window (drawn first; rain goes on top of it)
//   room - walls, furniture, window frame (drawn over the rain; the glass is a hole)
// Anything that moves is drawn every frame in effects.js.
//
// World coordinates: the furnished scene sits at 0..W x 0..H (320x180).
// On screens that aren't 16:9 the wall and floor simply carry on past it,
// so buildRoom takes the area of the world it should cover.

import { W, H, makeLayer, rect, line, poly, disc, rng } from './draw.js'
import { C } from './palette.js'

// Positions other modules need (rain, clock, pet spots later on).
export const GLASS = { x: 28, y: 22, w: 93, h: 73 }
export const CLOCK = { x: 150, y: 34, w: 40, h: 20 }
export const DESK_TOP = 108
export const FLOOR_TOP = 136
export const MUG = { x: 196, y: 101 }
// The firebox window of the wood stove, where the flames are drawn.
export const FIREBOX = { x: 27, y: 130, w: 14, h: 10 }
export const LAMP_MOUTH = { x0: 265, x1: 279, y: 87 }

// Things in the room you can click, in world coordinates.
export const HOTSPOTS = {
  clock: { x: CLOCK.x - 4, y: CLOCK.y - 4, w: CLOCK.w + 8, h: CLOCK.h + 8 },
  window: { x: GLASS.x - 6, y: GLASS.y - 6, w: GLASS.w + 12, h: GLASS.h + 12 },
  radio: { x: 212, y: 78, w: 40, h: 32 },
  portrait: { x: 286, y: 8, w: 26, h: 33 },
  stove: { x: 15, y: 104, w: 38, h: 52 },
  mug: { x: 190, y: 89, w: 22, h: 20 },
  calendar: { x: 151, y: 61, w: 28, h: 28 },
  gift: { x: 173, y: 143, w: 24, h: 21 },
}

// The sky through the window at three times of day. buildSky(t) blends
// between them: t = 0 night, 1 pre-dawn, 2 morning.
const SKIES = [
  { bands: [C.sky1, C.sky2, C.sky3, C.sky4], far: C.cityFar, near: C.cityNear, stars: 1, lit: 0.3, moon: 1, sun: 0 },
  { bands: ['#1f2150', '#3b3473', '#7a4f86', '#d9848a'], far: '#2a2350', near: '#1a1636', stars: 0.4, lit: 0.2, moon: 0.7, sun: 0 },
  { bands: ['#6f9be0', '#8fb4ea', '#bcd0ef', '#f4d6b0'], far: '#8394c4', near: '#5f6d9e', stars: 0, lit: 0.02, moon: 0, sun: 1 },
]

const hexToRgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
const mix = (a, b, k) => {
  const [r1, g1, b1] = hexToRgb(a), [r2, g2, b2] = hexToRgb(b)
  const m = (p, q) => Math.round(p + (q - p) * k).toString(16).padStart(2, '0')
  return `#${m(r1, r2)}${m(g1, g2)}${m(b1, b2)}`
}

function skyAt(t) {
  const i = Math.min(1, Math.floor(t))
  const k = Math.min(1, Math.max(0, t - i))
  const a = SKIES[i], b = SKIES[i + 1]
  const num = key => a[key] + (b[key] - a[key]) * k
  return {
    bands: a.bands.map((col, n) => mix(col, b.bands[n], k)),
    far: mix(a.far, b.far, k),
    near: mix(a.near, b.near, k),
    stars: num('stars'), lit: num('lit'), moon: num('moon'), sun: num('sun'),
  }
}

export function buildSky(t = 0) {
  const [c, g] = makeLayer()
  const { x, y, w, h } = GLASS
  const sky = skyAt(Math.min(2, Math.max(0, t)))
  // Same seed every time, so stars and windows stay put while the light changes.
  const rand = rng(7)

  // Sky bands with a one-row checker dither between them.
  const tops = [0, 22, 38, 50]
  sky.bands.forEach((col, i) => {
    const top = tops[i], next = tops[i + 1] ?? h
    rect(g, x, y + top, w, next - top, col)
    if (i > 0) for (let px = x + ((top / 2) % 2); px < x + w; px += 2) rect(g, px, y + top, 1, 1, sky.bands[i - 1])
  })

  // Stars fade out towards morning.
  g.globalAlpha = sky.stars
  for (let i = 0; i < 22; i++) rect(g, x + Math.floor(rand() * w), y + Math.floor(rand() * 34), 1, 1, C.star)
  g.globalAlpha = 1

  // Crescent moon (the dark disc cuts the crescent out of the sky colour).
  if (sky.moon > 0.05) {
    g.globalAlpha = sky.moon
    disc(g, 104, 33, 6, C.moon)
    g.globalAlpha = 1
    disc(g, 107, 31, 5, sky.bands[0])
  }

  // The sun rises from behind the city.
  const bottom = y + h
  if (sky.sun > 0) {
    const sunY = Math.round(bottom + 4 - sky.sun * 48)
    g.globalAlpha = 0.35
    disc(g, 51, sunY, 11, '#ffe9b8')
    g.globalAlpha = 1
    disc(g, 51, sunY, 7, '#fff1c4')
  }

  // Two rows of skyline; lit windows switch off as it gets light.
  const far = [[28, 10, 24], [38, 8, 32], [46, 12, 20], [58, 9, 36], [67, 14, 26], [81, 7, 40], [88, 12, 22], [100, 8, 30], [108, 13, 18]]
  const near = [[28, 14, 12], [44, 9, 17], [55, 12, 9], [72, 11, 15], [86, 9, 11], [97, 13, 14], [112, 9, 10]]
  for (const [bx, bw, bh] of far) {
    rect(g, bx, bottom - bh, bw, bh, sky.far)
    for (let wy = bottom - bh + 3; wy < bottom - 2; wy += 3)
      for (let wx = bx + 2; wx < bx + bw - 1; wx += 2)
        if (rand() < sky.lit) rect(g, wx, wy, 1, 1, C.litWindow)
  }
  for (const [bx, bw, bh] of near) {
    rect(g, bx, bottom - bh, bw, bh, sky.near)
    const roll = rand(), spot = rand()
    if (roll < sky.lit * 2.3) rect(g, bx + 2 + Math.floor(spot * (bw - 4)), bottom - bh + 3, 1, 1, C.litWindow)
  }
  return c
}

// area = { x, y, w, h } in world coordinates; the layer is drawn back at (x, y).
export function buildRoom(area = { x: 0, y: 0, w: W, h: H }) {
  const [c, g] = makeLayer(area.w, area.h)
  g.translate(-area.x, -area.y)
  const left = area.x, right = area.x + area.w, top = area.y, bottom = area.y + area.h

  // Wall with faint vertical wallpaper stripes, and a darker band at the ceiling.
  rect(g, left, top, area.w, FLOOR_TOP - top, C.wall)
  for (let x = 6 + 18 * Math.floor((left - 6) / 18); x < right; x += 18) rect(g, x, top, 1, FLOOR_TOP - top, C.wallStripe)
  rect(g, left, top, area.w, 3, C.wallShade)

  // Baseboard.
  rect(g, left, FLOOR_TOP - 5, area.w, 5, C.trim)
  rect(g, left, FLOOR_TOP - 5, area.w, 1, C.trimLight)

  // Floorboards: rows of planks with staggered joints.
  rect(g, left, FLOOR_TOP, area.w, bottom - FLOOR_TOP, C.floor)
  for (let row = 0, y = FLOOR_TOP; y < bottom; row++, y += 11) {
    rect(g, left, y, area.w, 1, C.floorLine)
    rect(g, left, y + 1, area.w, 1, C.floorLight)
    for (let x = (row % 2) * 26 + 52 * Math.floor(left / 52) - 52; x < right; x += 52) rect(g, x, y, 1, 11, C.floorLine)
  }

  drawWindow(g)
  drawStove(g)
  drawClockBody(g)
  drawShelf(g)
  drawDesk(g)
  drawRadio(g)
  drawMug(g)
  drawLamp(g)
  drawChair(g)
  return c
}

function drawWindow(g) {
  const { x, y, w, h } = GLASS
  // Frame, with light top/left and dark bottom/right edges.
  rect(g, x - 6, y - 6, w + 12, h + 12, C.frame)
  rect(g, x - 6, y - 6, w + 12, 1, C.frameLight)
  rect(g, x - 6, y - 6, 1, h + 12, C.frameLight)
  rect(g, x - 6, y + h + 5, w + 12, 1, C.frameDark)
  rect(g, x + w + 5, y - 6, 1, h + 12, C.frameDark)
  // Inner lip shadow, then punch out the glass so the sky layer shows.
  rect(g, x - 1, y - 1, w + 2, h + 2, C.frameDark)
  g.clearRect(x, y, w, h)
  // Muntins: centre post, two thinner posts, one cross bar.
  const mid = x + Math.floor(w / 2) - 1
  rect(g, mid, y, 3, h, C.frame)
  rect(g, mid, y, 1, h, C.frameLight)
  for (const mx of [x + 22, x + 69]) rect(g, mx, y, 2, h, C.frame)
  rect(g, x, y + 35, w, 2, C.frame)
  rect(g, x, y + 35, w, 1, C.frameLight)
  // A few glints on the glass.
  for (const [gx, gy] of [[x + 3, y + 4], [x + 4, y + 3], [x + 52, y + 40], [x + 53, y + 39]]) rect(g, gx, gy, 1, 1, 'rgba(255,255,255,.35)')
  // Sill.
  rect(g, x - 10, y + h + 6, w + 20, 5, C.sill)
  rect(g, x - 10, y + h + 6, w + 20, 1, C.sillLight)
  rect(g, x - 10, y + h + 11, w + 20, 1, C.trim)
}

// A little cast-iron wood stove under the window; its pipe goes into the wall.
function drawStove(g) {
  const iron = '#2e2533', ironLight = '#463a4f', ironEdge = '#5c4e66', ironDark = '#1c151f'
  // Slate hearth on the floor.
  rect(g, 13, 151, 42, 4, '#4d3f55')
  rect(g, 13, 151, 42, 1, '#64546c')
  rect(g, 13, 155, 42, 1, C.floorLine)
  // Pipe into a collar on the wall.
  rect(g, 31, 112, 6, 10, iron)
  rect(g, 32, 112, 1, 10, ironLight)
  disc(g, 34, 111, 4, ironLight)
  disc(g, 34, 111, 2, ironDark)
  // Legs, body, top plate.
  rect(g, 24, 146, 3, 6, ironDark)
  rect(g, 41, 146, 3, 6, ironDark)
  rect(g, 21, 124, 26, 23, iron)
  rect(g, 22, 125, 1, 20, ironLight)
  rect(g, 46, 124, 1, 23, ironDark)
  rect(g, 19, 121, 30, 3, ironLight)
  rect(g, 19, 121, 30, 1, ironEdge)
  rect(g, 20, 145, 28, 2, ironLight)
  // Door with a glass window (the flames are drawn into it) and a brass handle.
  const { x, y, w, h } = FIREBOX
  rect(g, x - 1, y - 1, w + 2, h + 2, ironEdge)
  rect(g, x, y, w, h, '#140c12')
  rect(g, x + w + 2, y + 4, 2, 2, '#b08a4a')
}

function drawClockBody(g) {
  const { x, y, w, h } = CLOCK
  rect(g, x - 3, y - 3, w + 6, h + 6, C.edge)
  rect(g, x - 2, y - 2, w + 4, h + 4, C.panelDark)
  rect(g, x, y, w, h, C.panel)
  rect(g, x - 2, y - 2, w + 4, 1, C.trimLight)
}

function drawShelf(g) {
  // Books standing on the shelf: [x, width, height, colour index].
  const books = [[204, 4, 14, 0], [208, 3, 16, 1], [211, 4, 13, 2], [215, 3, 15, 3], [218, 4, 12, 4], [222, 3, 14, 0]]
  for (const [bx, bw, bh, ci] of books) {
    rect(g, bx, 50 - bh, bw, bh, C.books[ci])
    rect(g, bx, 50 - bh, 1, bh, 'rgba(255,255,255,.18)')
    rect(g, bx, 50 - bh + 3, bw, 1, 'rgba(0,0,0,.25)')
  }
  // A lying stack.
  rect(g, 228, 47, 13, 3, C.books[1])
  rect(g, 229, 44, 11, 3, C.books[2])
  rect(g, 228, 47, 13, 1, 'rgba(255,255,255,.2)')

  // Potted plant with vines hanging over the edge.
  rect(g, 251, 43, 10, 7, C.pot)
  rect(g, 250, 42, 12, 2, C.potLight)
  const leaves = [[249, 38], [252, 36], [255, 34], [258, 36], [261, 38], [254, 39], [257, 39], [263, 40]]
  for (const [lx, ly] of leaves) { rect(g, lx, ly, 3, 2, C.leaf); rect(g, lx, ly + 1, 1, 1, C.leafDark) }
  for (const [vx, len] of [[251, 14], [256, 22], [261, 10], [264, 17]]) {
    for (let i = 0; i < len; i++) {
      const sway = Math.round(Math.sin(i / 3) * 0.8)
      rect(g, vx + sway, 54 + i, 1, 1, C.leafDark)
      if (i % 4 === 2) rect(g, vx + sway + (i % 8 === 2 ? 1 : -2), 54 + i, 2, 2, C.leaf)
    }
  }

  // Shelf plank and brackets.
  rect(g, 198, 50, 72, 4, C.woodMid)
  rect(g, 198, 50, 72, 1, C.wood)
  rect(g, 198, 54, 72, 1, C.trim)
  for (const bx of [206, 260]) { rect(g, bx, 54, 2, 6, C.woodDark); rect(g, bx + 2, 54, 2, 2, C.woodDark) }
}

function drawDesk(g) {
  // Shadow on the floor, legs, then the top.
  rect(g, 148, 154, 160, 3, C.floorLine)
  for (const lx of [152, 296]) {
    rect(g, lx, 116, 6, 40, C.woodMid)
    rect(g, lx, 116, 1, 40, C.wood)
    rect(g, lx + 5, 116, 1, 40, C.woodDark)
  }
  rect(g, 146, DESK_TOP, 164, 5, C.wood)
  rect(g, 146, DESK_TOP, 164, 1, C.woodLight)
  rect(g, 146, DESK_TOP + 5, 164, 3, C.woodMid)
  rect(g, 146, DESK_TOP + 8, 164, 1, C.woodDark)
}

function drawRadio(g) {
  const x = 214, y = 94
  line(g, 240, y, 249, y - 13, C.antenna)
  rect(g, 248, y - 15, 2, 2, C.antenna)
  rect(g, x, y, 28, 14, C.radio)
  rect(g, x, y, 28, 1, C.radioLight)
  rect(g, x, y + 13, 28, 1, C.radioDark)
  rect(g, x + 27, y, 1, 14, C.radioDark)
  for (let gy = y + 3; gy < y + 12; gy += 2) rect(g, x + 3, gy, 12, 1, C.radioGrill)
  rect(g, x + 17, y + 3, 8, 4, C.screen)
  rect(g, x + 20, y + 4, 1, 2, C.pink)
  rect(g, x + 17, y + 9, 3, 3, C.knob)
  rect(g, x + 22, y + 9, 3, 3, C.knob)
  rect(g, x + 2, y + 14, 3, 1, C.edge)
  rect(g, x + 23, y + 14, 3, 1, C.edge)
}

function drawMug(g) {
  const { x, y } = MUG
  rect(g, x, y, 8, 7, C.mug)
  rect(g, x + 6, y, 2, 7, C.mugShade)
  rect(g, x, y, 8, 1, C.tea)
  rect(g, x + 8, y + 2, 2, 1, C.mug)
  rect(g, x + 9, y + 2, 1, 3, C.mug)
  rect(g, x + 8, y + 4, 2, 1, C.mug)
}

function drawLamp(g) {
  // Base, two arm segments with a joint, and the shade pointing down-left.
  rect(g, 280, 104, 14, 4, C.lampMetal)
  rect(g, 280, 104, 14, 1, C.lampMetalLight)
  line(g, 287, 104, 291, 90, C.lampMetal, 2)
  rect(g, 290, 88, 3, 3, C.lampMetalLight)
  line(g, 290, 89, 280, 80, C.lampMetal, 2)
  poly(g, [[276, 76], [284, 78], [280, 88], [262, 88]], C.lamp)
  poly(g, [[276, 76], [284, 78], [283, 80], [275, 78]], C.lampLight)
  rect(g, 262, 87, 18, 1, C.lampDark)
  rect(g, 269, 88, 5, 2, C.bulb)
}

function drawChair(g) {
  // A wooden chair in front of the desk, seen from behind.
  const wood = C.woodMid, light = C.wood, dark = C.woodDark
  for (const px of [228, 254]) { rect(g, px, 112, 3, 48, wood); rect(g, px, 112, 1, 48, light) }
  rect(g, 228, 112, 29, 4, wood)
  rect(g, 228, 112, 29, 1, C.woodLight)
  for (const sx of [236, 241, 246]) rect(g, sx, 116, 2, 12, dark)
  rect(g, 224, 128, 37, 5, wood)
  rect(g, 224, 128, 37, 1, light)
  rect(g, 224, 133, 37, 1, dark)
  for (const lx of [225, 257]) rect(g, lx, 134, 3, 30, dark)
  rect(g, 224, 163, 38, 2, C.floorLine)
}
