// Everything in the room that moves, drawn every frame.

import { rect, poly, ellipse, makeSprite } from './draw.js'
import { C } from './palette.js'
import { GLASS, CLOCK, MUG, DESK_TOP, FIREBOX } from './scene.js'
import { digitSprites } from './sprites.js'

// ---- Rain ---------------------------------------------------------------
const MAX_DROPS = 90

export function createRain(rand) {
  return Array.from({ length: MAX_DROPS }, () => newDrop(rand, true))
}

function newDrop(rand, anywhere) {
  return {
    x: GLASS.x + Math.floor(rand() * GLASS.w),
    y: anywhere ? GLASS.y + rand() * GLASS.h : GLASS.y - 4 - rand() * 20,
    speed: 70 + rand() * 50,
    len: rand() < 0.3 ? 4 : 3,
  }
}

// intensity 0..1 decides how many drops are falling; wind 0..1 slants them.
export function drawRain(g, drops, intensity, dt, rand, wind = 0) {
  const count = Math.round(MAX_DROPS * intensity)
  const slant = wind * 0.9 // pixels sideways per pixel down
  g.fillStyle = C.rain
  g.globalAlpha = 0.7
  for (let i = 0; i < count; i++) {
    const d = drops[i]
    d.y += d.speed * dt * (1 + wind * 0.4)
    d.x += d.speed * dt * slant
    if (d.x >= GLASS.x + GLASS.w) d.x -= GLASS.w
    if (d.y > GLASS.y + GLASS.h) Object.assign(d, newDrop(rand, false))
    if (slant < 0.15) g.fillRect(Math.round(d.x), Math.round(d.y), 1, d.len)
    else for (let j = 0; j < d.len; j++) g.fillRect(Math.round(d.x - j * slant), Math.round(d.y) + j, 1, 1)
  }
  g.globalAlpha = 1
}

// ---- Radio, while it plays ------------------------------------------------------------
// A little level meter in its display, and notes drifting up from the speaker.
const NOTE = ['0110', '0101', '0100', '1100', '1100']
let noteSprite
export function drawRadioPlaying(g, t) {
  noteSprite ??= makeSprite(NOTE, { 1: C.pink })
  rect(g, 231, 97, 8, 4, '#4a2f3c')
  for (let i = 0; i < 4; i++) {
    const h = 1 + Math.floor(3 * Math.abs(Math.sin(t * (3.1 + i * 0.7) + i * 1.9)))
    rect(g, 232 + i * 2, 101 - h, 1, h, C.pink)
  }
  for (let k = 0; k < 2; k++) {
    const phase = (t * 0.35 + k / 2) % 1
    g.globalAlpha = Math.sin(phase * Math.PI) * 0.9
    g.drawImage(noteSprite, Math.round(219 + phase * 4 + Math.sin(phase * 7 + k * 2) * 3), Math.round(90 - phase * 24))
  }
  g.globalAlpha = 1
}

// ---- Cassettes stacked on the desk beside the radio ------------------------------------
export function drawCassettes(g, colors) {
  colors.slice(0, 5).forEach((col, i) => {
    const y = 104 - i * 3
    rect(g, 244, y, 12, 3, C.edge)
    rect(g, 245, y, 10, 2, col)
    rect(g, 247, y, 6, 1, 'rgba(255,255,255,.35)')
  })
}

// ---- Muted: a small crossed-out speaker above the radio ---------------------------
const MUTED = ['000100000', '001100000', '111101010', '111100100', '111101010', '001100000', '000100000']
let mutedSprite
export function drawMuted(g) {
  mutedSprite ??= makeSprite(MUTED, { 1: C.pink })
  rect(g, 216, 80, 13, 11, C.edge)
  rect(g, 217, 81, 11, 9, C.panelDark)
  g.drawImage(mutedSprite, 218, 82)
}

// ---- Lightning ------------------------------------------------------------
// How bright a flash is, `age` seconds after it struck: a double flicker, then a fade.
export function flashAmount(age, strength) {
  if (age < 0 || age > 1.2) return 0
  const f = age < 0.07 ? 1 : age < 0.14 ? 0.15 : age < 0.22 ? 0.75 : 0.75 * Math.exp(-(age - 0.22) * 7)
  return f * strength
}

// The sky in the window lights up (drawn over the sky, under the room).
export function drawLightningSky(g, f) {
  if (f <= 0.01) return
  g.fillStyle = `rgba(225,232,255,${(f * 0.75).toFixed(3)})`
  g.fillRect(GLASS.x, GLASS.y, GLASS.w, GLASS.h)
}

// And a little of that light spills into the room.
export function drawLightningRoom(g, f, area) {
  if (f <= 0.01) return
  g.globalCompositeOperation = 'lighter'
  g.fillStyle = `rgba(70,72,105,${(f * 0.3).toFixed(3)})`
  g.fillRect(area.x, area.y, area.w, area.h)
  g.globalCompositeOperation = 'source-over'
}

// ---- Wood stove -----------------------------------------------------------
// level 0..1: 0 is a few dull embers, higher is bigger flames and more glow.
export function drawStoveFire(g, level, t) {
  const { x, y, w, h } = FIREBOX
  const bottom = y + h - 1
  if (level <= 0) {
    for (const [ex, k] of [[x + 3, 0], [x + 7, 1.7], [x + 10, 3.1]]) {
      const a = 0.35 + 0.25 * Math.sin(t * 1.3 + k)
      rect(g, ex, bottom, 2, 1, `rgba(170,60,40,${a.toFixed(2)})`)
    }
    return
  }
  rect(g, x + 1, bottom - 1, w - 2, 2, '#3a2418') // logs
  rect(g, x + 2, bottom - 1, 4, 1, '#55331f')
  const tall = 2 + level * (h - 3)
  for (let cx = x + 1; cx < x + w - 1; cx++) {
    const edge = 1 - Math.abs(cx - (x + w / 2)) / (w / 2) // taller in the middle
    const flicker = 0.55 + 0.25 * Math.sin(t * 9 + cx * 1.7) + 0.2 * Math.sin(t * 15.3 + cx * 0.9)
    const hgt = Math.max(1, Math.round(tall * (0.35 + 0.65 * edge) * flicker))
    for (let j = 0; j < hgt; j++) {
      const k = j / hgt
      rect(g, cx, bottom - 2 - j, 1, 1, k < 0.35 ? '#ffe2a0' : k < 0.7 ? '#ff9a3c' : '#e0503a')
    }
  }
}

export function drawStoveGlow(g, level, t) {
  if (level <= 0) return
  const a = level * (0.13 + 0.03 * Math.sin(t * 8) + 0.02 * Math.sin(t * 13.7))
  const warm = k => `rgba(150,70,20,${(a * k).toFixed(3)})`
  g.globalCompositeOperation = 'lighter'
  rect(g, FIREBOX.x - 1, FIREBOX.y - 1, FIREBOX.w + 2, FIREBOX.h + 2, warm(1.2))
  ellipse(g, 34, 158, 28, 6, warm(0.6))
  ellipse(g, 34, 160, 18, 4, warm(0.6))
  g.globalCompositeOperation = 'source-over'
}

// ---- Lamp light ---------------------------------------------------------
export function drawLampGlow(g, t) {
  // 'lighter' adds the colour on top, so it brightens and warms what is
  // underneath instead of greying it out.
  const a = 0.16 + 0.015 * Math.sin(t * 7) + 0.008 * Math.sin(t * 13.3)
  g.globalCompositeOperation = 'lighter'
  poly(g, [[263, 88], [279, 88], [300, DESK_TOP], [242, DESK_TOP]], `rgba(150,95,30,${a.toFixed(3)})`)
  poly(g, [[266, 88], [276, 88], [290, DESK_TOP], [252, DESK_TOP]], `rgba(150,95,30,${(a * 0.6).toFixed(3)})`)
  rect(g, 244, DESK_TOP, 58, 3, `rgba(170,110,40,${(a * 1.4).toFixed(3)})`)
  g.globalCompositeOperation = 'source-over'
}

// ---- Wall clock ---------------------------------------------------------
// state = { mode, running, started, cycle, longEvery }
//   digits are pink during focus and mint during breaks,
//   the colon blinks while running, the whole display pulses while paused,
//   and a row of lights under the digits counts sessions to the long break.
const CLOCK_COLORS = { focus: ['#ff8fa3', '#3e2440'], break: ['#8fe3c0', '#1f3a3a'] }
const digitCache = {}
const digitsIn = color => (digitCache[color] ??= digitSprites(color))

export function drawClock(g, text, state, t) {
  const [on, off] = CLOCK_COLORS[state.mode === 'focus' ? 'focus' : 'break']
  const lit = digitsIn(on), ghost = digitsIn(off)
  const paused = state.started && !state.running
  const glyphW = ch => (ch === ':' ? 1 : 3)
  const width = [...text].reduce((w, ch) => w + glyphW(ch) * 2 + 2, -2)
  let x = CLOCK.x + Math.floor((CLOCK.w - width) / 2)
  const y = CLOCK.y + 3

  g.globalAlpha = paused ? 0.55 + 0.45 * Math.round((Math.sin(t * 4) + 1) / 2) : 1
  for (const ch of text) {
    // Faint "8" behind each digit, like an old LCD.
    if (ch !== ':') g.drawImage(ghost['8'], x, y, 6, 10)
    const blinkOff = ch === ':' && state.running && Math.floor(t * 2) % 2 === 1
    if (lit[ch] && !blinkOff) g.drawImage(lit[ch], x, y, glyphW(ch) * 2, 10)
    x += glyphW(ch) * 2 + 2
  }
  g.globalAlpha = 1

  // Session lights.
  const n = state.longEvery
  const lx = CLOCK.x + Math.floor((CLOCK.w - (n * 5 - 3)) / 2)
  for (let i = 0; i < n; i++) rect(g, lx + i * 5, CLOCK.y + 15, 2, 2, i < state.cycle ? CLOCK_COLORS.focus[0] : CLOCK_COLORS.focus[1])
}

// ---- Hover pointer --------------------------------------------------------
// A small bobbing arrow above whatever the cursor (or keyboard focus) is on.
const ARROW = ['11111', '01110', '00100']
let arrowSprite
export function drawPointer(g, spot, t) {
  if (!spot) return
  arrowSprite ??= makeSprite(ARROW, { 1: C.pink })
  const bob = Math.round((Math.sin(t * 5) + 1) * 1.5)
  const x = Math.round(spot.x + spot.w / 2 - 2)
  const y = spot.y - 7 - bob
  rect(g, x - 1, y - 1, 7, 5, C.edge)
  rect(g, x + 1, y + 3, 3, 1, C.edge)
  g.drawImage(arrowSprite, x, y)
}

// ---- Steam from the mug -------------------------------------------------
export function drawSteam(g, t) {
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.5 + i / 3) % 1
    const x = MUG.x + 2 + i * 2 + Math.round(Math.sin(p * 6 + i * 2))
    const y = Math.round(MUG.y - 2 - p * 11)
    g.globalAlpha = (1 - p) * 0.75
    rect(g, x, y, 1, 2, C.steam)
  }
  g.globalAlpha = 1
}

// ---- Daylight -----------------------------------------------------------
// day 0..1: a soft patch of sunlight from the window across the wall and
// floor, and the whole visible room (area) lifting slightly.
export function drawDaylight(g, day, area) {
  if (day <= 0) return
  g.globalCompositeOperation = 'lighter'
  rect(g, area.x, area.y, area.w, area.h, `rgba(40,32,36,${(0.22 * day).toFixed(3)})`)
  poly(g, [[22, 106], [126, 106], [178, 180], [52, 180]], `rgba(110,90,50,${(0.16 * day).toFixed(3)})`)
  g.globalCompositeOperation = 'source-over'
}
