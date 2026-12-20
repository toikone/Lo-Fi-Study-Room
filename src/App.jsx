import { useState } from 'react'
import Room from './room/Room.jsx'
import Panel from './ui/Panel.jsx'

// Phase 1: the room is live (rain, lamp, steam, sleeping cat) and the rain
// slider works. The other controls are laid out and get wired up in later steps.
export default function App() {
  const [rain, setRain] = useState(70)

  return (
    <div className="app">
      <header>
        <h1>Lo-Fi Study Room</h1>
        <button type="button" disabled title="Arrives in step 3">Pets</button>
      </header>

      <div className="frame">
        <Room clock="25:00" rain={rain / 100} />
      </div>

      <div className="panels">
        <Panel title="Timer">
          <div className="timer">
            <div>
              <span className="label">Focus</span>
              <b className="big">25:00</b>
            </div>
            <div className="row">
              <button type="button" disabled>Start</button>
              <button type="button" disabled>Skip</button>
            </div>
          </div>
          <p className="soon">The timer arrives in step 2.</p>
        </Panel>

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
