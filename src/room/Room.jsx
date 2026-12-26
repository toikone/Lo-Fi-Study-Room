import { useEffect, useRef, useState } from 'react'
import { W, H, rng } from './draw.js'
import { buildSky, buildRoom, HOTSPOTS } from './scene.js'
import {
  createRain, drawRain, drawLampGlow, drawClock, drawSteam, drawDaylight, drawPointer,
  flashAmount, drawLightningSky, drawLightningRoom, drawStoveFire, drawStoveGlow, drawRadioPlaying, drawMuted, drawCassettes,
} from './effects.js'
import { weather } from '../sound/engine.js'
import { createPet, setSpecies, updatePet, petPet, callPet } from '../pets/brain.js'
import { drawPet, drawPetBehind, drawPetFront, drawPetFx, drawPortrait } from '../pets/draw.js'
import { drawProgress, drawProgressLights, drawHeartMeter } from '../progress/draw.js'

// The sky layer is rebuilt in steps of 1/SKY_STEPS, which keeps the light
// change looking like pixel art and avoids redrawing it every frame.
const SKY_STEPS = 24

// Never zoom in so far that less than this much of the room shows across.
const MIN_VIEW_W = 180
// Where narrow screens look first (between the window and the desk).
const START_X = 160

// Fit the room to the screen. The full height of the scene always shows;
// wide screens see more wall and floor at the sides; narrow screens see a
// slice of the room they can drag across, and extra wall and floor above
// and below once they're narrower than MIN_VIEW_W.
function fit(vw, vh) {
  const scale = Math.min(vh / H, vw / MIN_VIEW_W)
  const viewW = Math.ceil(vw / scale)
  const viewH = Math.ceil(vh / scale)
  const pannable = viewW < W
  const minX = pannable ? 0 : -Math.floor((viewW - W) / 2)
  const maxX = pannable ? W - viewW : minX
  // Extra height on tall screens goes 40% above (wall), 60% below (floor).
  const y = -Math.floor((viewH - H) * 0.4)
  return {
    scale, viewW, viewH, pannable, minX, maxX, y,
    x: Math.min(maxX, Math.max(minX, Math.round(START_X - viewW / 2))),
    // The part of the world the room layer has to cover.
    area: { x: Math.min(0, minX), y: Math.min(0, y), w: Math.max(W, viewW), h: Math.max(H, viewH) },
  }
}

// The pixel room, filling the screen. Props are read through a ref so that
// changing them never restarts the animation loop.
//   clock      - text for the wall clock, e.g. '24:13'
//   clockState - { mode, running, started, cycle, longEvery }
//   rain       - 0..1, how hard it rains;  wind - 0..1, slants the rain
//   fire       - 0..1, how big the fire in the stove is (lightning comes from sound/engine.js)
//   music      - the radio is playing (the pet bops, notes float up)
//   cassettes  - colours of your cassettes, stacked by the radio
//   muted      - all sound is muted (a crossed-out speaker shows above the radio)
//   sky        - 0 night, 1 pre-dawn, 2 morning (the room eases towards it)
//   spots      - [{ id, label, description }] clickable things (ids from HOTSPOTS)
//   hover      - id of the spot to point at, or null
//   busy       - a panel is open (hides the hover labels)
//   petSpecies - 'cat' | 'dog' | 'hamster';  petName - shown on hover
//   activity   - 'study' | 'break' | 'free' (see pets/brain.js)
//   celebrateKey - number of finished sessions; the pet celebrates when it goes up
//   progress   - { unlocked, trinkets, streak, studiedToday, week, giftShown, hearts } (see progress/draw.js)
//   onHover(id|null), onSpot(id, buttonElement), onBackground(), onPan(), onPet()
export default function Room(props) {
  const { spots, onHover, onSpot, petName } = props
  const stageRef = useRef(null)
  const canvasRef = useRef(null)
  const layerRef = useRef(null)
  const petRef = useRef(null)
  const petButtonRef = useRef(null)
  const live = useRef(props)
  const [view, setView] = useState(null)

  useEffect(() => {
    live.current = props
  })

  useEffect(() => {
    const stage = stageRef.current
    const canvas = canvasRef.current
    const g = canvas.getContext('2d')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let cam = null
    let roomLayer = null
    let skyShown = live.current.sky
    let skyStep = Math.round(skyShown * SKY_STEPS)
    let skyLayer = buildSky(skyStep / SKY_STEPS)
    const rand = rng(42)
    const drops = createRain(rand)
    const pet = createPet(live.current.petSpecies)
    petRef.current = pet
    let pointer = null // where the mouse is in the room, for the pet to follow
    const env = () => ({
      activity: live.current.activity,
      celebrateKey: live.current.celebrateKey,
      music: live.current.music,
      pointer,
      now: performance.now() / 1000,
    })
    const toWorld = e => {
      const r = stage.getBoundingClientRect()
      return { x: cam.x + (e.clientX - r.left) / cam.scale, y: cam.y + (e.clientY - r.top) / cam.scale }
    }

    const placeLayer = () => {
      layerRef.current.style.transform = `translate(${-cam.x * cam.scale}px, ${-cam.y * cam.scale}px)`
    }

    const resize = () => {
      const keepX = cam?.pannable ? cam.x + cam.viewW / 2 : null
      cam = fit(stage.clientWidth, stage.clientHeight)
      if (keepX !== null && cam.pannable) cam.x = Math.min(cam.maxX, Math.max(cam.minX, Math.round(keepX - cam.viewW / 2)))
      canvas.width = cam.viewW
      canvas.height = cam.viewH
      canvas.style.width = `${cam.viewW * cam.scale}px`
      canvas.style.height = `${cam.viewH * cam.scale}px`
      g.imageSmoothingEnabled = false
      roomLayer = buildRoom(cam.area)
      placeLayer()
      setView({ scale: cam.scale, pannable: cam.pannable })
    }
    const ro = new ResizeObserver(resize)
    ro.observe(stage)
    resize()

    // ---- Panning on narrow screens: drag, or scroll sideways ----
    let drag = null
    const down = e => {
      drag = { x: e.clientX, y: e.clientY, cam: cam.x, moved: false }
      canvas.setPointerCapture(e.pointerId)
    }
    const move = e => {
      if (!drag) return
      const dx = e.clientX - drag.x
      if (!drag.moved && Math.hypot(dx, e.clientY - drag.y) > 6) {
        drag.moved = true
        live.current.onPan?.()
      }
      if (drag.moved && cam.pannable) {
        cam.x = Math.min(cam.maxX, Math.max(cam.minX, Math.round(drag.cam - dx / cam.scale)))
        placeLayer()
      }
    }
    // A click on the room closes an open panel, or calls the pet over.
    const up = e => {
      if (drag && !drag.moved) {
        if (live.current.busy) live.current.onBackground?.()
        else {
          const w = toWorld(e)
          callPet(pet, w.x, w.y, env())
        }
      }
      drag = null
    }
    const hoverMove = e => {
      if (e.pointerType !== 'mouse') return
      pointer = { ...toWorld(e), t: performance.now() / 1000 }
    }
    const wheel = e => {
      if (!cam.pannable) return
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      cam.x = Math.min(cam.maxX, Math.max(cam.minX, Math.round(cam.x + d / cam.scale)))
      placeLayer()
      live.current.onPan?.()
      e.preventDefault()
    }
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', up)
    stage.addEventListener('wheel', wheel, { passive: false })
    stage.addEventListener('pointermove', hoverMove)

    // ---- Animation ----
    let raf
    let last = performance.now()
    let t = 0
    const frame = now => {
      const dt = still ? 0 : Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      t += dt
      const { clock, clockState, rain, wind, fire, music, muted, sky, hover, petSpecies, progress, cassettes } = live.current
      const flash = still ? 0 : flashAmount((now - weather.flashAt) / 1000, weather.strength)
      if (petSpecies !== pet.species) setSpecies(pet, petSpecies)
      updatePet(pet, dt, env())

      // Ease towards the target sky: slow drift within a session, a quick
      // fade (a couple of seconds) when a new session starts.
      skyShown = still ? sky : skyShown + (sky - skyShown) * Math.min(1, dt * 1.2)
      const step = Math.round(skyShown * SKY_STEPS)
      if (step !== skyStep) {
        skyStep = step
        skyLayer = buildSky(step / SKY_STEPS)
      }

      g.setTransform(1, 0, 0, 1, -cam.x, -cam.y)
      g.drawImage(skyLayer, 0, 0)
      drawRain(g, drops, rain, dt, rand, wind)
      drawLightningSky(g, flash)
      g.drawImage(roomLayer, cam.area.x, cam.area.y)
      drawProgress(g, progress, t)
      drawCassettes(g, cassettes)
      drawStoveFire(g, fire, t)
      drawDaylight(g, Math.max(0, skyShown - 1), cam.area)
      drawLampGlow(g, t)
      drawStoveGlow(g, fire, t)
      drawProgressLights(g, progress, t)
      drawLightningRoom(g, flash, cam.area)
      drawClock(g, clock, clockState, t)
      drawSteam(g, t)
      if (music) drawRadioPlaying(g, t)
      if (muted) drawMuted(g)
      drawPortrait(g, pet.species)
      drawHeartMeter(g, progress.hearts)
      drawPetBehind(g, pet, t)
      drawPet(g, pet, t)
      drawPetFront(g, pet)
      drawPetFx(g, pet)
      drawPointer(g, hover === 'pet' ? pet.box : HOTSPOTS[hover], t)

      // Keep the pet's button over the pet.
      const b = pet.box, btn = petButtonRef.current
      if (b && btn) {
        const css = `left:${(b.x - 2) * cam.scale}px;top:${(b.y - 2) * cam.scale}px;width:${(b.w + 4) * cam.scale}px;height:${(b.h + 4) * cam.scale}px`
        if (btn.dataset.css !== css) {
          btn.dataset.css = css
          btn.style.cssText = css
        }
      }

      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      stage.removeEventListener('wheel', wheel)
      stage.removeEventListener('pointermove', hoverMove)
    }
  }, [])

  return (
    <div ref={stageRef} className={`stage${view?.pannable ? ' pannable' : ''}${props.busy ? ' busy' : ''}`}>
      <canvas
        ref={canvasRef}
        className="room"
        role="img"
        aria-label="Pixel-art study room: rain on a city window, a digital wall clock, a desk with a radio, a mug of tea, a lamp, and a cat asleep on the desk"
      />
      {/* Real buttons over the clickable things, so mouse, touch and keyboard all work. */}
      <div ref={layerRef} className="spots" style={view ? { '--s': view.scale } : undefined}>
        {view && spots.map(({ id, label, description }) => {
          const r = HOTSPOTS[id]
          return (
            <button
              key={id}
              type="button"
              className={`spot${r.y < 30 ? ' label-inside' : ''}`}
              data-label={label}
              aria-label={description || label}
              style={{ left: r.x * view.scale, top: r.y * view.scale, width: r.w * view.scale, height: r.h * view.scale }}
              onClick={e => onSpot(id, e.currentTarget)}
              onPointerEnter={e => e.pointerType === 'mouse' && onHover(id)}
              onPointerLeave={() => onHover(null)}
              onFocus={e => e.currentTarget.matches(':focus-visible') && onHover(id)}
              onBlur={() => onHover(null)}
            />
          )
        })}
        {view && (
          <button
            ref={petButtonRef}
            type="button"
            className="spot"
            data-label={petName}
            aria-label={`Pet ${petName}`}
            onClick={() => {
              petPet(petRef.current)
              live.current.onPet?.()
            }}
            onPointerEnter={e => e.pointerType === 'mouse' && onHover('pet')}
            onPointerLeave={() => onHover(null)}
            onFocus={e => e.currentTarget.matches(':focus-visible') && onHover('pet')}
            onBlur={() => onHover(null)}
          />
        )}
      </div>
    </div>
  )
}
