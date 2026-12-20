import { useEffect, useRef } from 'react'
import { W, H, rng } from './draw.js'
import { buildSky, buildRoom, DESK_TOP } from './scene.js'
import { createRain, drawRain, drawLampGlow, drawClock, drawSteam, drawSleeper } from './effects.js'
import { catSleepFrames } from './sprites.js'

// The pixel room. Static layers are built once; moving things are drawn on
// every animation frame. Props are read through refs so changing them never
// restarts the animation loop.
export default function Room({ clock = '25:00', rain = 0.7 }) {
  const canvasRef = useRef(null)
  const props = useRef({ clock, rain })
  props.current = { clock, rain }

  useEffect(() => {
    const g = canvasRef.current.getContext('2d')
    g.imageSmoothingEnabled = false
    const sky = buildSky()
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
      const { clock, rain } = props.current

      g.drawImage(sky, 0, 0)
      drawRain(g, drops, rain, dt, rand)
      g.drawImage(room, 0, 0)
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
