import { PROBLEMS } from '../sound/engine.js'

// What the radio opens: the lo-fi tape that's in it, and its buttons.
// The reels only turn when sound is really playing.
export default function RadioControls({ radio, problem }) {
  const { on, playing, title, number, volume, toggle, next, setVolume } = radio
  const audible = playing && !problem
  const noSound = problem === 'unsupported'
  return (
    <>
      {problem && <p className="problem" role="status">{PROBLEMS[problem]}</p>}
      <div className="deck">
        <div className={`tape${audible ? ' spinning' : ''}`} aria-hidden="true">
          <span className="reel" />
          <span className="window" />
          <span className="reel" />
        </div>
        <div className="tape-info" aria-live="polite">
          <b>{title || 'Lo-fi tape'}</b>
          <small>{number ? `Track ${number}` : 'Made up as it plays'}</small>
        </div>
      </div>
      <div className="tape-buttons">
        <button type="button" onClick={toggle} disabled={noSound}>
          {on && !noSound ? 'Pause' : 'Play'}
        </button>
        <button type="button" className="ghost" onClick={next} disabled={noSound}>
          Next track
        </button>
      </div>
      <label className="slider" htmlFor="radio-volume">
        Volume
        <input
          id="radio-volume"
          type="range"
          min="0"
          max="100"
          value={volume}
          aria-valuetext={volume === 0 ? 'off' : String(volume)}
          onChange={e => setVolume(+e.target.value)}
        />
        <span>{volume === 0 ? 'off' : volume}</span>
      </label>
      <p className="soon">The radio makes up its own lo-fi as it plays, so no two tracks are the same.</p>
    </>
  )
}
