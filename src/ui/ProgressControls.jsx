import { UNLOCKS, TRINKETS } from '../progress/progress.js'
import { trinketSprite } from '../progress/draw.js'
import Sprite from './Sprite.jsx'

const hoursAndMinutes = m => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60 ? `${m % 60} min` : ''}`.trim())
const weekday = (date, style) => date.toLocaleDateString(undefined, { weekday: style })

// What the wall calendar opens: your streak, the last week, and what
// you've collected for the room.
export default function ProgressControls({ progress }) {
  const { streak, best, studiedToday, week, sessions, minutes, unlocked, trinkets } = progress
  const most = Math.max(60, ...week.map(d => d.minutes))
  const status = studiedToday
    ? "Today's done. See you tomorrow."
    : streak
      ? 'Finish a focus session today to keep it going.'
      : 'Finish a focus session to start one.'
  return (
    <>
      <div className="streak">
        <b>{streak ? `${streak}-day streak` : 'No streak yet'}</b>
        <small>{status}{best > 1 ? ` Best: ${best} days.` : ''}</small>
      </div>

      <ol className="week" aria-label="The last seven days">
        {week.map((d, i) => (
          <li key={d.key} aria-label={`${weekday(d.date, 'long')}${i === 6 ? ' (today)' : ''}: ${d.minutes ? hoursAndMinutes(d.minutes) : 'no focus sessions'}`}>
            <span className="bar" style={{ '--h': d.minutes / most }} />
            <small aria-hidden="true">{weekday(d.date, 'narrow')}</small>
          </li>
        ))}
      </ol>
      <p className="totals">
        {sessions} {sessions === 1 ? 'session' : 'sessions'} · {hoursAndMinutes(minutes)} focused
      </p>

      <h3>Your room</h3>
      <ul className="unlocks">
        {UNLOCKS.map(u => {
          const on = unlocked.includes(u.id)
          const [have, need] = u.progress(progress)
          return (
            <li key={u.id} className={on ? 'on' : ''}>
              <span>{u.label}</span>
              <small>{on ? 'In your room' : `${u.goal} (${Math.min(have, need)}/${need})`}</small>
            </li>
          )
        })}
      </ul>

      <h3>Windowsill</h3>
      <ul className="sill" aria-label={`${trinkets.length} of ${TRINKETS.length} trinkets found`}>
        {TRINKETS.map(t => (
          <li key={t.id} title={trinkets.includes(t.id) ? t.label : 'Not found yet'}>
            {trinkets.includes(t.id) ? <><Sprite sprite={trinketSprite(t.id)} scale={3} /><span className="sr-only">{t.label}</span></> : <span className="empty" />}
          </li>
        ))}
      </ul>
      <p className="soon">Each day's present holds a trinket for the sill.</p>
    </>
  )
}
