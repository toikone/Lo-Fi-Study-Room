import { useEffect, useRef } from 'react'
import { spotifyHost, parkSpotify } from '../music/spotify.js'

// A space in the radio panel that Spotify's player is laid over while the
// panel is open. The player itself never moves in the page (that would
// reload it and stop the music); its fixed box just follows this slot.
export default function SpotifySlot() {
  const ref = useRef(null)
  useEffect(() => {
    const host = spotifyHost()
    let raf
    const place = () => {
      const slot = ref.current
      const pop = slot?.closest('.popover')
      if (slot && pop && getComputedStyle(pop).visibility !== 'hidden') {
        const r = slot.getBoundingClientRect()
        const p = pop.getBoundingClientRect()
        host.inert = false
        host.style.left = `${r.left}px`
        host.style.top = `${r.top}px`
        host.style.width = `${r.width}px`
        // Clip to the panel when it scrolls.
        host.style.clipPath = `inset(${Math.max(0, p.top + 3 - r.top)}px 0 ${Math.max(0, r.bottom - (p.bottom - 3))}px 0)`
      }
      raf = requestAnimationFrame(place)
    }
    place()
    return () => {
      cancelAnimationFrame(raf)
      parkSpotify()
    }
  }, [])
  return <div ref={ref} className="spotify-slot" />
}
