// What the radio opens: the lo-fi tape that's in it, and its buttons.
export default function RadioControls({ radio }) {
  const { on, playing, title, number, bpm, volume, toggle, next, setVolume } = radio
  return (
    <>
      <div className="deck">
        <div className={`tape${playing ? ' spinning' : ''}`} aria-hidden="true">
          <span className="reel" />
          <span className="window" />
          <span className="reel" />
        </div>
        <div className="tape-info" aria-live="polite">
          <b>{title || 'Lo-fi tape'}</b>
          <small>{number ? `Track ${number} · ${bpm} bpm` : 'Made up as it plays'}</small>
        </div>
      </div>
      <div className="tape-buttons">
        <button type="button" onClick={toggle} aria-pressed={on}>
          {on ? 'Pause' : 'Play'}
        </button>
        <button type="button" className="ghost" onClick={next}>
          Next track
        </button>
      </div>
      <label className="slider" htmlFor="radio-volume">
        Volume
        <input id="radio-volume" type="range" min="0" max="100" value={volume} onChange={e => setVolume(+e.target.value)} />
        <span>{volume}</span>
      </label>
      <p className="soon">The radio makes up its own lo-fi as it plays, so no two tracks are the same. Spotify and your own cassettes arrive in step 6.</p>
    </>
  )
}
