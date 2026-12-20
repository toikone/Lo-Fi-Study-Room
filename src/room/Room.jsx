import { useEffect, useRef } from 'react'
import { W, H, rng } from './draw.js'
import { buildSky, buildRoom, DESK_TOP } from './scene.js'
import { createRain, drawRain, drawLampGlow, drawClock, drawSteam, drawSleeper, drawDaylight } from './effects.js'
import { catSleepFrames } from './sprites.js'

// The sky layer is rebuilt in steps of 1/SKY_STEPS, which keeps the light
// change looking like pixel art and avoids redrawing it every frame.
const SKY_STEPS = 24

// The pixel room. Static layers are built once; moving things are drawn on
// every animation frame. Props are read through refs so changing them never
// restarts the animation loop.
//   clock - text for the wall clock, e.g. '24:13'
//   rain  - 0..1, how hard it rains
//   sky   - 0 night, 1 pre-dawn, 2 morning (the room eases towards it)
export default function Room({ clock = '25:00', rain = 0.7, sky = 0 }) {
  const canvasRef = useRef(null)
  const props = useRef({ clock, rain, sky })
  useEffect(() => {
    props.current = { clock, rain, sky }
  })

  useEffect(() => {
    const g = canvasRef.current.getContext('2d')
    g.imageSmoothingEnabled = false
    let skyShown = props.current.sky
    let skyStep = Math.round(skyShown * SKY_STEPS)
    let skyLayer = buildSky(skyStep / SKY_STEPS)
    const room = buildRoom()
    const cat = catSleepFrames()
    const rand = rng(42)
    const drops = createRain(rand)
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let raf
    let last = performance.now()
    let t = 0
    const frame = now => {
      const dt = still ? 0 : Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      t += dt
      const { clock, rain, sky } = props.current

      // Ease towards the target sky: slow drift within a session, a quick
      // fade (a couple of seconds) when a new session starts.
      skyShown = still ? sky : skyShown + (sky - skyShown) * Math.min(1, dt * 1.2)
      const step = Math.round(skyShown * SKY_STEPS)
      if (step !== skyStep) {
        skyStep = step
        skyLayer = buildSky(step / SKY_STEPS)
      }

      g.drawImage(skyLayer, 0, 0)
      drawRain(g, drops, rain, dt, rand)
      g.drawImage(room, 0, 0)
      drawDaylight(g, Math.max(0, skyShown - 1))
      drawLampGlow(g, t)
      drawClock(g, clock)
      drawSteam(g, t)
      drawSleeper(g, cat, 158, DESK_TOP - 16, t)

      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      className="room"
      role="img"
      aria-label="Pixel-art study room at night: rain on the window, a wall clock, a desk with a radio, a mug of tea, a lamp, and a cat asleep on the desk"
    />
  )
}
