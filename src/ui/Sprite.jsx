import { useEffect, useRef } from 'react'

// A canvas sprite from the room, shown crisp at a whole-number scale.
export default function Sprite({ sprite, scale = 4, className = 'sprite' }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current
    c.width = sprite.width
    c.height = sprite.height
    c.style.width = `${sprite.width * scale}px`
    c.style.height = `${sprite.height * scale}px`
    const g = c.getContext('2d')
    g.clearRect(0, 0, c.width, c.height)
    g.drawImage(sprite, 0, 0)
  }, [sprite, scale])
  return <canvas ref={ref} className={className} aria-hidden="true" />
}
