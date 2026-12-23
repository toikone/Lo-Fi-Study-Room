import { MODES, LIMITS } from '../timer/useTimer.js'

const LENGTHS = [
  ['focus', 'Focus'],
  ['short', 'Short break'],
  ['long', 'Long break'],
]

// What opens when you click the wall clock.
export default function TimerControls({ timer }) {
  const { mode, running, remaining, duration, settings, cycle, todayCount, toggle, skip, reset, setLength } = timer
  const started = remaining < duration
  const label = MODES[mode].label + (started && !running ? ' (paused)' : '')

  return (
    <>
      <div className="timer">
        {/* The wall clock shows the time; this just says what it's counting. */}
        <span className="mode">{label}</span>
        <div className="row">
          <button type="button" onClick={toggle}>
            {running ? 'Pause' : started ? 'Resume' : 'Start'}
          </button>
          <button type="button" className="ghost" onClick={skip}>
            {mode === 'focus' ? 'Skip to break' : 'Skip to focus'}
          </button>
        </div>
      </div>

      <div className="sessions">
        <span className="dots" role="img" aria-label={`${cycle} of ${settings.longEvery} focus sessions done before the long break`}>
          {Array.from({ length: settings.longEvery }, (_, i) => (
            <i key={i} className={i < cycle ? 'on' : ''} />
          ))}
        </span>
        <span>Today: {todayCount} {todayCount === 1 ? 'session' : 'sessions'}</span>
      </div>

      <details className="lengths">
        <summary>Session lengths</summary>
        <div className="fields">
          {LENGTHS.map(([key, name]) => (
            <label key={key} htmlFor={`len-${key}`}>
              {name}
              <span className="minutes">
                <input
                  id={`len-${key}`}
                  type="number"
                  inputMode="numeric"
                  min={LIMITS.min}
                  max={LIMITS.max}
                  defaultValue={settings[key]}
                  onChange={e => e.target.value !== '' && setLength(key, +e.target.value)}
                  onBlur={e => { e.target.value = Math.min(LIMITS.max, Math.max(LIMITS.min, +e.target.value || settings[key])) }}
                />
                min
              </span>
            </label>
          ))}
        </div>
        <button type="button" className="ghost" onClick={reset} disabled={!started}>
          Restart this session
        </button>
      </details>
    </>
  )
}
