// Drawing progress into the room: the wall calendar (your streak), the
// heart meter under the portrait, the things you've unlocked, trinkets on
// the windowsill and today's present.

import { rect, ellipse, line, poly, disc, makeSprite } from '../room/draw.js'
import { C } from '../room/palette.js'
import { digitSprites } from '../room/sprites.js'
import { GLASS, DESK_TOP } from '../room/scene.js'
import { HEARTS_PER_LEVEL } from './progress.js'

export const CALENDAR = { x: 154, y: 64, w: 22, h: 22 }
export const GIFT = { x: 178, y: 150 }
const SILL_TOP = GLASS.y + GLASS.h + 6

// ---- Trinkets: tiny sprites for the windowsill ------------------------------------------------
const TRINKET_ART = {
  shell: [['.aaa.', 'ababa', 'ababa', '.bbb.'], { a: '#f2c4cf', b: '#e3a9b8' }],
  acorn: [['..s..', '.ccc.', 'ccccc', '.ddd.', '.ddd.', '..d..'], { s: '#6e4628', c: '#8a5636', d: '#c08a58' }],
  crystal: [['..a..', '.awa.', '.aab.', 'aaabb', '.abb.'], { a: '#b9a6e0', b: '#8a7ab0', w: '#efe7f4' }],
  cactus: [['..g..', 'g.g.g', 'ggggg', '..G..', 'PPPPP', '.ppp.'], { g: '#6cb35e', G: '#4a8a44', P: '#e07a4c', p: '#c9643c' }],
  duck: [['...yy.', '...yeo', 'y..yy.', 'yyyyy.', '.yyy..'], { y: '#f2d04a', e: '#1b1424', o: '#e07a4c' }],
  globe: [['.bbb.', 'bwbwb', 'bbwbb', '.bbb.', 'kkkkk'], { b: '#9ab8f0', w: '#ffffff', k: '#6e4628' }],
  crane: [['.....w', 'w...ww', '.wwpw.', '..pp..'], { w: '#efe7f4', p: '#f2c4cf' }],
  candle: [['.f.', '.F.', 'www', 'www', 'www'], { f: '#ffe9a8', F: '#e5b85a', w: '#efe0c4' }],
  pinecone: [['.bb.', 'bdbd', 'dbdb', 'bdbd', '.bd.'], { b: '#8a5636', d: '#5c3720' }],
  die: [['wwwww', 'wkwww', 'wwkww', 'wwwkw', 'eeeee'], { w: '#f3e9d8', k: '#1b1424', e: '#c9bdb8' }],
  marble: [['.bb.', 'blbb', 'bbbb', '.bb.'], { b: '#5d8fd0', l: '#bcd0ef' }],
  star: [['..y..', '.yyy.', 'yyyyy', '.yYy.', 'y...y'], { y: '#ffe9a8', Y: '#e5b85a' }],
}
const trinketCache = {}
export function trinketSprite(id) {
  const [rows, pal] = TRINKET_ART[id]
  return (trinketCache[id] ??= makeSprite(rows, pal))
}

// Slots along the sill, in the order trinkets arrive.
const SLOTS = [30, 112, 48, 94, 39, 103, 57, 85, 66, 121, 76, 22]

function drawTrinkets(g, trinkets) {
  trinkets.forEach((id, i) => {
    const spr = trinketSprite(id)
    g.drawImage(spr, SLOTS[i % SLOTS.length] - Math.floor(spr.width / 2), SILL_TOP - spr.height)
  })
}

// ---- The wall calendar ------------------------------------------------------------------------
let digits
function drawCalendar(g, streak, studiedToday, week) {
  const { x, y, w, h } = CALENDAR
  digits ??= { on: digitSprites('#c95b5b'), off: digitSprites('#8a7a96') }
  rect(g, x + 1, y + 1, w, h, 'rgba(18,12,24,.35)') // shadow on the wall
  rect(g, x, y + 4, w, h - 4, '#f3e9d8')
  rect(g, x, y + h - 1, w, 1, '#c9bdb8')
  rect(g, x, y, w, 5, '#c95b5b')
  rect(g, x, y, w, 1, '#e07a7a')
  for (const rx of [x + 5, x + w - 6]) rect(g, rx, y - 1, 1, 3, '#5a4a66')

  // The streak, big enough to read across the room.
  const text = String(Math.min(streak, 999))
  const scale = text.length > 2 ? 1 : 2
  const set = studiedToday ? digits.on : digits.off
  const tw = text.length * 4 * scale - scale
  let cx = x + Math.round((w - tw) / 2)
  for (const ch of text) {
    g.drawImage(set[ch], cx, y + 7 + (scale === 1 ? 2 : 0), 3 * scale, 5 * scale)
    cx += 4 * scale
  }
  // The last seven days: a dot for each day you studied.
  week.forEach((d, i) => rect(g, x + 1 + i * 3, y + h - 4, 2, 2, d.sessions ? '#c95b5b' : '#ddd0d6'))
}

// ---- Heart meter under the portrait --------------------------------------------------------------
const HEART_FULL = makeSpriteLazy(['101', '111', '010'], C.pink)
const HEART_EMPTY = makeSpriteLazy(['101', '111', '010'], C.pinkGhost)
const HEART_HALF = makeSpriteLazy(['10', '11', '01'], C.pink)
function makeSpriteLazy(rows, color) {
  let s
  return () => (s ??= makeSprite(rows, { 1: color }))
}

export function drawHeartMeter(g, hearts) {
  const n = HEARTS_PER_LEVEL / 2
  const x0 = 289, y = 43
  for (let i = 0; i < n; i++) {
    const x = x0 + i * 4
    g.drawImage(HEART_EMPTY(), x, y)
    const fill = hearts - i * 2
    if (fill >= 2) g.drawImage(HEART_FULL(), x, y)
    else if (fill === 1) g.drawImage(HEART_HALF(), x, y)
  }
}

// ---- Unlocked things --------------------------------------------------------------------------
function drawRug(g) {
  ellipse(g, 104, 165, 39, 6, '#5e2f4f')
  ellipse(g, 104, 165, 37, 5, '#b04d6e')
  ellipse(g, 104, 165, 31, 4, '#d9718c')
  ellipse(g, 104, 165, 25, 3, '#b04d6e')
  for (const dx of [-12, 0, 12]) {
    rect(g, 104 + dx - 1, 164, 3, 1, '#f2c4cf')
    rect(g, 104 + dx, 163, 1, 3, '#f2c4cf')
  }
  for (let fx = 68; fx <= 140; fx += 3) rect(g, fx, 171, 1, 1, '#e3a9b8') // fringe
}

const BULBS = ['#ff8fa3', '#ffd27a', '#6cc0a8', '#9ab8f0']
function drawLights(g, t) {
  const x0 = GLASS.x - 8, x1 = GLASS.x + GLASS.w + 8, top = GLASS.y - 7
  const sagAt = x => top + Math.round(3 * Math.abs(Math.sin((Math.PI * (x - x0)) / 27)))
  for (let x = x0; x <= x1; x++) rect(g, x, sagAt(x), 1, 1, '#2f2a35')
  let i = 0
  for (let x = x0 + 4; x < x1 - 2; x += 8, i++) {
    const y = sagAt(x) + 1
    const glow = 0.55 + 0.45 * Math.sin(t * 1.6 + i * 1.9)
    g.globalAlpha = 0.18 * glow
    rect(g, x - 2, y - 1, 6, 5, BULBS[i % 4])
    g.globalAlpha = 0.5 + 0.5 * glow
    rect(g, x, y, 2, 2, BULBS[i % 4])
    g.globalAlpha = 1
    rect(g, x, y - 1, 2, 1, '#2f2a35')
  }
}

function drawPoster(g) {
  const x = 184, y = 62, w = 22, h = 25
  rect(g, x + 1, y + 1, w, h, 'rgba(18,12,24,.35)')
  rect(g, x, y, w, h, '#efe0c4')
  rect(g, x + 2, y + 2, w - 4, h - 8, '#2b2f6b')
  rect(g, x + 2, y + 9, w - 4, 4, '#4b3f86')
  disc(g, x + 13, y + 7, 3, '#f6e7a6')
  for (const [sx, sy] of [[x + 4, y + 4], [x + 7, y + 8], [x + 17, y + 4]]) rect(g, sx, sy, 1, 1, '#fff6d0')
  poly(g, [[x + 2, y + h - 6], [x + 8, y + 10], [x + 13, y + h - 6]], '#c95b7a')
  poly(g, [[x + 9, y + h - 6], [x + 15, y + 12], [x + w - 2, y + h - 6]], '#7d3552')
  rect(g, x + 5, y + h - 4, 12, 1, '#a8916c')
  rect(g, x + 7, y + h - 2, 8, 1, '#c9b8a0')
  for (const tx of [x - 1, x + w - 3]) rect(g, tx, y - 1, 4, 2, 'rgba(255,240,190,.75)')
}

function drawCushion(g) {
  ellipse(g, 281, 162, 15, 4, '#3f7f71')
  ellipse(g, 281, 161, 14, 3, '#6cc0a8')
  ellipse(g, 281, 160, 10, 2, '#8fd6c0')
  rect(g, 280, 160, 3, 1, '#3f7f71')
  rect(g, 266, 160, 2, 2, '#4a9a86')
  rect(g, 294, 160, 2, 2, '#4a9a86')
}

function drawFlower(g) {
  const x = 262, base = DESK_TOP
  line(g, x + 3, base - 9, x + 3, base - 14, C.leafDark)
  line(g, x + 6, base - 9, x + 7, base - 12, C.leafDark)
  rect(g, x + 1, base - 12, 2, 1, C.leaf)
  rect(g, x + 7, base - 11, 2, 1, C.leaf)
  for (const [fx, fy, col] of [[x + 3, base - 15, '#ff8fa3'], [x + 7, base - 13, '#f2d04a']]) {
    rect(g, fx - 1, fy, 3, 1, col)
    rect(g, fx, fy - 1, 1, 3, col)
    rect(g, fx, fy, 1, 1, '#fff1c4')
  }
  rect(g, x, base - 9, 10, 2, C.potLight)
  rect(g, x + 1, base - 7, 8, 7, C.pot)
  rect(g, x + 7, base - 7, 2, 7, '#a8502e')
}

const STARS = [[8, 18], [13, 44], [134, 12], [140, 22], [200, 8], [214, 20], [229, 9], [244, 18], [258, 7], [272, 19]]
function drawStars(g, t) {
  STARS.forEach(([sx, sy], i) => {
    g.globalAlpha = 0.45 + 0.3 * Math.sin(t * 0.8 + i * 2.3)
    rect(g, sx, sy - 1, 1, 3, '#ffe9a8')
    rect(g, sx - 1, sy, 3, 1, '#ffe9a8')
  })
  g.globalAlpha = 1
}

// ---- Today's present ------------------------------------------------------------------------
function drawGift(g, t) {
  const { x, y } = GIFT
  const hop = t % 4 < 0.3 ? 1 : 0 // a little wiggle now and then
  const by = y - hop
  rect(g, x - 1, y + 11, 15, 1, 'rgba(18,12,24,.4)')
  rect(g, x, by + 3, 13, 8, '#c95b7a')
  rect(g, x + 11, by + 3, 2, 8, '#9a3f5c')
  rect(g, x - 1, by, 15, 3, '#e88aa0')
  rect(g, x - 1, by + 2, 15, 1, '#c95b7a')
  rect(g, x + 5, by, 3, 11, '#ffe9a8')
  rect(g, x + 7, by, 1, 11, '#e5b85a')
  // Bow.
  rect(g, x + 2, by - 3, 3, 3, '#ffe9a8')
  rect(g, x + 8, by - 3, 3, 3, '#ffe9a8')
  rect(g, x + 3, by - 2, 1, 1, '#c95b7a')
  rect(g, x + 9, by - 2, 1, 1, '#c95b7a')
  rect(g, x + 5, by - 1, 3, 1, '#e5b85a')
  // Sparkle.
  const k = (t * 0.7) % 3
  if (k < 0.6) {
    g.globalAlpha = Math.sin((k / 0.6) * Math.PI)
    const sx = x + 15, sy = by - 2
    rect(g, sx, sy - 1, 1, 3, '#fff6d0')
    rect(g, sx - 1, sy, 3, 1, '#fff6d0')
    g.globalAlpha = 1
  }
}

// Everything above, in the right order. Drawn over the room layer, under
// the lights and the pet. p = { unlocked, trinkets, streak, studiedToday, week, giftShown }
export function drawProgress(g, p, t) {
  const has = id => p.unlocked.includes(id)
  if (has('stars')) drawStars(g, t)
  if (has('poster')) drawPoster(g)
  drawCalendar(g, p.streak, p.studiedToday, p.week)
  if (has('rug')) drawRug(g)
  if (has('cushion')) drawCushion(g)
  if (has('flower')) drawFlower(g)
  drawTrinkets(g, p.trinkets)
  if (p.giftShown) drawGift(g, t)
}

// The string lights glow, so they go on after the room's lighting.
export function drawProgressLights(g, p, t) {
  if (p.unlocked.includes('lights')) drawLights(g, t)
}
