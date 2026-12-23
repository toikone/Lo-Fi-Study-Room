import { useEffect, useRef, useState } from 'react'
import { W, H, rng } from './draw.js'
import { buildSky, buildRoom, DESK_TOP, HOTSPOTS } from './scene.js'
import {
  createRain, drawRain, drawLampGlow, drawClock, drawSteam, drawSleeper, drawDaylight, drawPointer,
} from './effects.js'
import { catSleepFrames } from './sprites.js'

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
//   rain       - 0..1, how hard it rains
//   sky        - 0 night, 1 pre-dawn, 2 morning (the room eases towards it)
//   spots      - [{ id, label, description }] clickable things (ids from HOTSPOTS)
//   hover      - id of the spot to point at, or null
//   busy       - a panel is open (hides the hover labels)
//   onHover(id|null), onSpot(id, buttonElement), onBackground(), onPan()
export default function Room(props) {
  const { spots, onHover, onSpot } = props
  const stageRef = useRef(null)
  const canvasRef = useRef(null)
  const layerRef = useRef(null)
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
    const cat = catSleepFrames()
    const rand = rng(42)
    const drops = createRain(rand)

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
    const up = () => {
      if (drag && !drag.moved) live.current.onBackground?.()
      drag = null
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

    // ---- Animation ----
    let raf
    let last = performance.now()
    let t = 0
    const frame = now => {
      const dt = still ? 0 : Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      t += dt
      const { clock, clockState, rain, sky, hover } = live.current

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
      drawRain(g, drops, rain, dt, rand)
      g.drawImage(roomLayer, cam.area.x, cam.area.y)
      drawDaylight(g, Math.max(0, skyShown - 1), cam.area)
      drawLampGlow(g, t)
      drawClock(g, clock, clockState, t)
      drawSteam(g, t)
      drawSleeper(g, cat, 158, DESK_TOP - 16, t)
      drawPointer(g, HOTSPOTS[hover], t)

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
      </div>
    </div>
  )
}
