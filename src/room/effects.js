// Everything in the room that moves, drawn every frame.

import { rect, poly, makeSprite } from './draw.js'
import { C } from './palette.js'
import { GLASS, CLOCK, MUG, DESK_TOP } from './scene.js'
import { digitSprites, Z_GLYPH } from './sprites.js'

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

// intensity 0..1 decides how many drops are falling.
export function drawRain(g, drops, intensity, dt, rand) {
  const count = Math.round(MAX_DROPS * intensity)
  g.fillStyle = C.rain
  g.globalAlpha = 0.7
  for (let i = 0; i < count; i++) {
    const d = drops[i]
    d.y += d.speed * dt
    if (d.y > GLASS.y + GLASS.h) Object.assign(d, newDrop(rand, false))
    g.fillRect(d.x, Math.round(d.y), 1, d.len)
  }
  g.globalAlpha = 1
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
let lit, ghost
export function drawClock(g, text) {
  lit ??= digitSprites(C.pink)
  ghost ??= digitSprites(C.pinkGhost)
  const glyphW = ch => (ch === ':' ? 1 : 3)
  const width = [...text].reduce((w, ch) => w + glyphW(ch) * 2 + 2, -2)
  let x = CLOCK.x + Math.floor((CLOCK.w - width) / 2)
  const y = CLOCK.y + 3
  for (const ch of text) {
    // Faint "88" behind each digit, like an old LCD.
    if (ch !== ':') g.drawImage(ghost['8'], x, y, 6, 10)
    if (lit[ch]) g.drawImage(lit[ch], x, y, glyphW(ch) * 2, 10)
    x += glyphW(ch) * 2 + 2
  }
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

// ---- Sleeping pet (placeholder until the pet system) ---------------------
let zSprite
export function drawSleeper(g, frames, x, y, t) {
  g.drawImage(frames[Math.floor(t / 1.3) % 2], x, y)
  zSprite ??= makeSprite(Z_GLYPH, { 1: C.steam })
  for (let i = 0; i < 2; i++) {
    const p = (t / 2.6 + i / 2) % 1
    g.globalAlpha = p < 0.2 ? p * 5 : 1 - (p - 0.2) / 0.8
    g.drawImage(zSprite, Math.round(x + 30 + p * 5), Math.round(y - 1 - p * 11))
  }
  g.globalAlpha = 1
}

// ---- Daylight -----------------------------------------------------------
// day 0..1: a soft patch of sunlight from the window across the wall and
// floor, and the whole room lifting slightly.
export function drawDaylight(g, day) {
  if (day <= 0) return
  g.globalCompositeOperation = 'lighter'
  rect(g, 0, 0, 320, 180, `rgba(40,32,36,${(0.22 * day).toFixed(3)})`)
  poly(g, [[22, 106], [126, 106], [178, 180], [52, 180]], `rgba(110,90,50,${(0.16 * day).toFixed(3)})`)
  g.globalCompositeOperation = 'source-over'
}
