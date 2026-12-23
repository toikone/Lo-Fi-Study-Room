import { useCallback, useEffect, useState } from 'react'
import Room from './room/Room.jsx'
import Popover from './ui/Popover.jsx'
import TimerControls from './ui/TimerControls.jsx'
import { useTimer, formatTime, MODES } from './timer/useTimer.js'

const APP_NAME = 'Lo-Fi Study Room'
const HINT_KEY = 'lofi-study-room:hint-seen'
const RAIN_KEY = 'lofi-study-room:rain'

const store = {
  get: key => { try { return localStorage.getItem(key) } catch { return null } },
  set: (key, value) => { try { localStorage.setItem(key, value) } catch { /* storage unavailable */ } },
}

// The whole app is the room. Things in it are the controls: the wall clock
// is the timer, the window sets the rain, the radio will play music. Their
// controls only appear when you click them.
export default function App() {
  const [rain, setRain] = useState(() => Number(store.get(RAIN_KEY) ?? 70))
  const [hover, setHover] = useState(null)
  const [open, setOpen] = useState(null) // { id, el }
  const [hint, setHint] = useState(() => !store.get(HINT_KEY))
  const timer = useTimer()
  const { mode, running, remaining, duration, progress, cycle, settings, toggle } = timer
  const time = formatTime(remaining)
  const started = remaining < duration

  // Focus: night drifting to pre-dawn (0 -> 1). Breaks: pre-dawn to morning (1 -> 2).
  const sky = mode === 'focus' ? progress : 1 + progress

  useEffect(() => store.set(RAIN_KEY, String(rain)), [rain])

  // Show the time left in the browser tab while a session is under way.
  useEffect(() => {
    document.title = started ? `${time} ${MODES[mode].label} | ${APP_NAME}` : APP_NAME
  }, [time, mode, started])

  // Space starts and pauses the timer (unless you're typing or on a button).
  useEffect(() => {
    const onKey = e => {
      if (e.code !== 'Space' || e.repeat) return
      if (e.target.closest('input, textarea, select, button, summary, [contenteditable]')) return
      e.preventDefault()
      toggle()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggle])

  // refocus = true when closed from the keyboard or the × button, so focus
  // goes back to the thing in the room that opened it.
  const close = useCallback(refocus => {
    setOpen(current => {
      if (refocus && current) current.el.focus({ preventScroll: true })
      return null
    })
  }, [])

  const dismissHint = useCallback(() => {
    setHint(false)
    store.set(HINT_KEY, '1')
  }, [])

  const openSpot = useCallback((id, el) => {
    setOpen(current => (current?.id === id ? null : { id, el }))
    dismissHint()
  }, [dismissHint])

  // The popover is placed for the room as it is now; a resize closes it.
  useEffect(() => {
    if (!open) return
    const onResize = () => setOpen(null)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [open])

  const status = `${MODES[mode].label}, ${time} left${started && !running ? ', paused' : ''}`
  const spots = [
    { id: 'clock', label: 'Timer', description: `Wall clock: timer. ${status}` },
    { id: 'window', label: 'Rain', description: 'Window: rain' },
    { id: 'radio', label: 'Radio', description: 'Radio: music' },
  ]

  const touch = window.matchMedia('(hover: none)').matches

  return (
    <>
      <h1 className="sr-only">{APP_NAME}</h1>

      <Room
        clock={time}
        clockState={{ mode, running, started, cycle, longEvery: settings.longEvery }}
        rain={rain / 100}
        sky={sky}
        spots={spots}
        hover={open ? null : hover}
        busy={Boolean(open)}
        onHover={setHover}
        onSpot={openSpot}
        onBackground={() => close(false)}
        onPan={() => close(false)}
      />

      {open?.id === 'clock' && (
        <Popover anchor={open.el} title="Timer" onClose={close}>
          <TimerControls timer={timer} />
        </Popover>
      )}

      {open?.id === 'window' && (
        <Popover anchor={open.el} title="Rain" onClose={close}>
          <label className="slider" htmlFor="rain">
            Rain
            <input id="rain" type="range" min="0" max="100" value={rain} onChange={e => setRain(+e.target.value)} />
            <span>{rain}</span>
          </label>
          <p className="soon">Rain sounds, plus café, fire and wind, arrive in step 4.</p>
        </Popover>
      )}

      {open?.id === 'radio' && (
        <Popover anchor={open.el} title="Radio" onClose={close}>
          <div className="radio">
            <span className="disc" />
            <div>
              <b>No tape in</b>
              <small>Paste a Spotify link into the room</small>
            </div>
          </div>
          <p className="soon">Music arrives in step 6.</p>
        </Popover>
      )}

      {hint && (
        <div className="hint" role="note">
          <p>
            {touch ? 'Tap' : 'Click'} the clock to start a focus session.
            {touch ? ' Drag to look around the room.' : ' Space starts and pauses.'}
          </p>
          <button type="button" className="close" aria-label="Dismiss tip" onClick={dismissHint}>×</button>
        </div>
      )}
    </>
  )
}
