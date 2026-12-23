// Drawing a pet and the things that belong to it: the dog's bed, the
// hamster's teacup and wheel, hearts, sparkles, z's, and the portrait on the wall.

import { rect, ellipse, line, makeSprite, makeLayer } from '../room/draw.js'
import { DESK_TOP } from '../room/scene.js'
import { C } from '../room/palette.js'
import { Z_GLYPH } from '../room/sprites.js'
import { SURFACES } from './world.js'
import { SPECIES } from './species.js'
import { petSprite } from './art.js'
import { poseOf } from './brain.js'

export const PORTRAIT = { x: 288, y: 16, w: 22, h: 24 }

const HEART = ['01010', '11111', '01110', '00100']
const SPARK = ['010', '111', '010']
let fxSprites
const sprites = () => (fxSprites ??= {
  heart: makeSprite(HEART, { 1: C.pink }),
  spark: makeSprite(SPARK, { 1: '#ffe9a8' }),
  z: makeSprite(Z_GLYPH, { 1: C.steam }),
})

// ---- Props ----------------------------------------------------------------------
const CUP = { x: 157, top: DESK_TOP - 8 }
const WHEEL = { cx: 184, cy: DESK_TOP - 11, r: 9 }

let wheelRim
function rim() {
  if (wheelRim) return wheelRim
  const size = WHEEL.r * 2 + 1
  const [c, g] = makeLayer(size, size)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - WHEEL.r, y - WHEEL.r)
      if (d <= WHEEL.r + 0.4 && d >= WHEEL.r - 1.2) rect(g, x, y, 1, 1, '#b9a6e0')
    }
  return (wheelRim = c)
}

// Things drawn behind the pet.
export function drawPetBehind(g, pet, t) {
  if (pet.species === 'dog') {
    const [, bx] = SPECIES.dog.bed
    const y = SURFACES.floor.y
    ellipse(g, bx, y - 1, 19, 4, '#7d3552')
    ellipse(g, bx, y - 2, 17, 3, '#c95b7a')
    ellipse(g, bx, y - 3, 13, 2, '#e88aa0')
  }
  if (pet.species === 'hamster') {
    // Wheel: stand, spinning spokes, rim.
    const { cx, cy, r } = WHEEL
    rect(g, cx - 1, cy, 3, DESK_TOP - cy, '#6e6290')
    rect(g, cx - 6, DESK_TOP - 1, 13, 1, '#4e4468')
    const spin = pet.state === 'wheel' ? t * 6 : 0.3
    for (let i = 0; i < 3; i++) {
      const a = spin + (i * Math.PI) / 3
      line(g, Math.round(cx - Math.cos(a) * (r - 1)), Math.round(cy - Math.sin(a) * (r - 1)),
        Math.round(cx + Math.cos(a) * (r - 1)), Math.round(cy + Math.sin(a) * (r - 1)), '#8a7ab0')
    }
    g.drawImage(rim(), cx - r, cy - r)
    // Inside of the teacup.
    rect(g, CUP.x + 1, CUP.top, 13, 2, '#5a4a66')
  }
}

// Things drawn in front of the pet.
export function drawPetFront(g, pet) {
  if (pet.species !== 'hamster') return
  const { x, top } = CUP
  rect(g, x, top + 1, 15, 6, '#efe7f4')
  rect(g, x + 11, top + 1, 4, 6, '#cfc4dc')
  rect(g, x, top + 1, 15, 1, '#ffffff')
  rect(g, x, top + 3, 15, 1, C.pink)
  rect(g, x + 1, top + 7, 13, 1, '#cfc4dc')
  rect(g, x - 2, DESK_TOP - 1, 19, 1, '#efe7f4')
  rect(g, x - 2, top + 2, 2, 1, '#efe7f4'); rect(g, x - 3, top + 3, 1, 2, '#efe7f4'); rect(g, x - 2, top + 5, 2, 1, '#efe7f4')
}

// ---- The pet ----------------------------------------------------------------------
export function drawPet(g, pet, t) {
  const p = poseOf(pet, t)
  const spr = petSprite(pet.species, p.pose, p.frame ?? 0, p.look ?? 'open', p.dx ?? 0, pet.dir)
  const x = Math.round(pet.x - spr.width / 2)
  const y = Math.round(pet.y + (p.dy ?? 0) - spr.height + 1)
  g.drawImage(spr, x, y)
  pet.box = { x, y, w: spr.width, h: spr.height }
}

export function drawPetFx(g, pet) {
  const s = sprites()
  for (const f of pet.fx) {
    if (f.t < 0) continue
    g.globalAlpha = f.t < 0.2 ? f.t / 0.2 : Math.max(0, 1 - (f.t - 0.2) / (f.life - 0.2))
    g.drawImage(s[f.kind], Math.round(f.x - 2), Math.round(f.y - 2))
  }
  g.globalAlpha = 1
}

// ---- Portrait on the wall --------------------------------------------------------
export function drawPortrait(g, species) {
  const { x, y, w, h } = PORTRAIT
  line(g, x + w / 2, y - 6, x + 2, y, C.trim)
  line(g, x + w / 2, y - 6, x + w - 3, y, C.trim)
  rect(g, x + w / 2 - 1, y - 7, 2, 2, '#c9b8a0')
  rect(g, x, y, w, h, C.woodMid)
  rect(g, x, y, w, 1, C.wood)
  rect(g, x, y + h - 1, w, 1, C.woodDark)
  rect(g, x + 2, y + 2, w - 4, h - 4, '#f2c4cf')
  rect(g, x + 2, y + h - 6, w - 4, 4, '#e3a9b8')
  const spr = petSprite(species, 'sit', 0, 'open')
  g.save()
  g.beginPath()
  g.rect(x + 2, y + 2, w - 4, h - 4)
  g.clip()
  g.drawImage(spr, Math.round(x + w / 2 - spr.width / 2), y + h - 2 - spr.height + 2)
  g.restore()
}
