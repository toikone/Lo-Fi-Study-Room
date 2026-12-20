import { useEffect, useState } from 'react'
import Room from './room/Room.jsx'
import Panel from './ui/Panel.jsx'
import TimerPanel from './ui/TimerPanel.jsx'
import { useTimer, formatTime, MODES } from './timer/useTimer.js'

const APP_NAME = 'Lo-Fi Study Room'

// The room is live (rain, lamp, steam, sleeping cat), the timer drives the
// wall clock and the sky, and the rain slider works. Sounds, pets and music
// are laid out and get wired up in later steps.
export default function App() {
  const [rain, setRain] = useState(70)
  const timer = useTimer()
  const { mode, remaining, duration, progress, toggle } = timer
  const time = formatTime(remaining)

  // Focus: night drifting to pre-dawn (0 -> 1). Breaks: pre-dawn to morning (1 -> 2).
  const sky = mode === 'focus' ? progress : 1 + progress

  // Show the time left in the browser tab while a session is under way.
  useEffect(() => {
    document.title = remaining < duration ? `${time} ${MODES[mode].label} | ${APP_NAME}` : APP_NAME
  }, [time, mode, remaining, duration])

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

  return (
    <div className="app">
      <header>
        <h1>{APP_NAME}</h1>
        <button type="button" disabled title="Arrives in step 3">Pets</button>
      </header>

      <div className="frame">
        <Room clock={time} rain={rain / 100} sky={sky} />
      </div>

      <div className="panels">
        <TimerPanel timer={timer} />

        <Panel title="Sounds">
          <label className="slider" htmlFor="rain">
            Rain
            <input id="rain" type="range" min="0" max="100" value={rain} onChange={e => setRain(+e.target.value)} />
            <span>{rain}</span>
          </label>
          <label className="slider" htmlFor="cafe">
            Café
            <input id="cafe" type="range" min="0" max="100" defaultValue="30" disabled />
            <span />
          </label>
          <label className="slider" htmlFor="fire">
            Fire
            <input id="fire" type="range" min="0" max="100" defaultValue="0" disabled />
            <span />
          </label>
          <p className="soon">The rain slider moves the rain now. Sounds arrive in step 4.</p>
        </Panel>

        <Panel title="Radio">
          <div className="radio">
            <span className="disc" />
            <div>
              <b>No tape in</b>
              <small>Paste a Spotify link into the room</small>
            </div>
          </div>
          <p className="soon">Music arrives in step 6.</p>
        </Panel>
      </div>
    </div>
  )
}
