import { useEffect, useLayoutEffect, useRef, useState } from 'react'

const MARGIN = 12

// A small pixel panel that opens next to the thing you clicked in the room
// (anchor = that button). It sits below the object if there's room, above
// it otherwise, and closes with Esc or the × button. `actions` go in the
// header beside the close button (e.g. the mute switch).
export default function Popover({ anchor, title, onClose, actions, children }) {
  const ref = useRef(null)
  const [pos, setPos] = useState(null)

  useLayoutEffect(() => {
    const place = () => {
      const r = anchor.getBoundingClientRect()
      const box = ref.current
      const pw = box.offsetWidth, ph = box.offsetHeight
      const vw = window.innerWidth, vh = window.innerHeight
      const left = Math.max(MARGIN, Math.min(vw - pw - MARGIN, r.left + r.width / 2 - pw / 2))
      let top = r.bottom + 14
      let above = false
      if (top + ph > vh - MARGIN) {
        top = r.top - 14 - ph
        above = true
      }
      if (top < MARGIN) {
        top = Math.max(MARGIN, vh - ph - MARGIN)
        above = null // no room either side: float without an arrow
      }
      const arrow = Math.max(18, Math.min(pw - 18, r.left + r.width / 2 - left))
      setPos({ left, top, above, arrow })
    }
    place()
    const ro = new ResizeObserver(place)
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [anchor])

  useEffect(() => {
    ref.current.focus({ preventScroll: true })
    const onKey = e => e.key === 'Escape' && onClose(true)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const side = pos?.above === true ? ' above' : pos?.above === null ? ' floating' : ''
  return (
    <div
      ref={ref}
      className={`popover${side}`}
      role="dialog"
      aria-label={title}
      tabIndex={-1}
      style={pos ? { left: pos.left, top: pos.top, '--arrow': `${pos.arrow}px` } : { visibility: 'hidden' }}
    >
      <div className="pop-head">
        <h2>{title}</h2>
        {actions}
        <button type="button" className="icon-button" aria-label="Close" onClick={() => onClose(true)}>
          <svg viewBox="0 0 7 7" width="14" height="14" shapeRendering="crispEdges" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5, 6].flatMap(i => [
              <rect key={`a${i}`} x={i} y={i} width="1" height="1" fill="currentColor" />,
              <rect key={`b${i}`} x={6 - i} y={i} width="1" height="1" fill="currentColor" />,
            ])}
          </svg>
        </button>
      </div>
      {children}
    </div>
  )
}
