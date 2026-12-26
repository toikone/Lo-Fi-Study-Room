import { useState } from 'react'
import { PROBLEMS } from '../sound/engine.js'
import { LOFI } from '../music/useRadio.js'
import { TYPE_LABELS } from '../music/spotify.js'
import SpotifySlot from './SpotifySlot.jsx'
import { CloseIcon } from './icons.jsx'

const LOFI_COLOR = '#d8c3a0'

// What the radio opens: the cassette that's in it and its buttons, your
// shelf of cassettes, and which tapes play for focus and for breaks.
// The reels only turn when sound is really playing.
export default function RadioControls({ radio, problem, touch, onAdd }) {
  const { on, playing, title, number, volume, cassette, cassettes, current, tapes, spotify, toggle, next, setVolume, choose, remove, setTape } = radio
  const [link, setLink] = useState('')
  const [message, setMessage] = useState(null)
  const lofi = !cassette
  const noSound = lofi && problem === 'unsupported'
  const audible = playing && (!lofi || !problem)

  const submit = e => {
    e.preventDefault()
    const result = onAdd(link, { play: true })
    setMessage(result.message)
    if (result.ok) setLink('')
  }

  const options = [{ id: LOFI, label: 'Lo-fi tape' }, ...cassettes]
  const tapeSelect = (kind, label) => (
    <label className="tape-pick" htmlFor={`tape-${kind}`}>
      {label}
      <select id={`tape-${kind}`} value={tapes[kind] ?? ''} onChange={e => setTape(kind, e.target.value || null)}>
        <option value="">Keep what's playing</option>
        {options.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
      </select>
    </label>
  )

  return (
    <>
      {lofi && problem && <p className="problem" role="status">{PROBLEMS[problem]}</p>}
      <div className="deck">
        <div className={`tape${audible ? ' spinning' : ''}`} style={{ '--shell': cassette?.color ?? LOFI_COLOR }} aria-hidden="true">
          <span className="reel" />
          <span className="window" />
          <span className="reel" />
        </div>
        <div className="tape-info" aria-live="polite">
          <b>{lofi ? title || 'Lo-fi tape' : cassette.label}</b>
          <small>{lofi ? (number ? `Track ${number}` : 'Made up as it plays') : `Spotify ${TYPE_LABELS[cassette.type].toLowerCase()}`}</small>
        </div>
      </div>

      {!lofi && (spotify.status === 'blocked'
        ? <p className="problem" role="status">Spotify can't load on this page. It will once the room is online as a website, and your cassettes stay saved till then.</p>
        : <SpotifySlot />)}

      <div className="tape-buttons">
        <button type="button" onClick={toggle} disabled={noSound}>
          {on && !noSound ? 'Pause' : 'Play'}
        </button>
        {lofi && (
          <button type="button" className="ghost" onClick={next} disabled={noSound}>
            Next track
          </button>
        )}
      </div>
      {lofi ? (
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
      ) : (
        <p className="soon">Signed in to Spotify in this browser, you hear whole songs; otherwise 30-second previews. If it doesn't start, press play on Spotify's player once.</p>
      )}

      <h3>Cassettes</h3>
      <div className="cassettes" role="radiogroup" aria-label="Cassettes">
        {options.map(c => (
          <div key={c.id} className={`cassette${c.id === current ? ' on' : ''}`}>
            <button type="button" role="radio" aria-checked={c.id === current} onClick={() => choose(c.id)}>
              <span className="shell" style={{ '--shell': c.color ?? LOFI_COLOR }} aria-hidden="true" />
              <span className="name">{c.label}</span>
              <small>{c.id === LOFI ? 'Built in' : TYPE_LABELS[c.type]}</small>
            </button>
            {c.id !== LOFI && (
              <button type="button" className="icon-button" aria-label={`Remove ${c.label}`} onClick={() => remove(c.id)}>
                <CloseIcon size={12} />
              </button>
            )}
          </div>
        ))}
      </div>

      <form className="add-cassette" onSubmit={submit}>
        <label className="sr-only" htmlFor="cassette-link">Spotify link</label>
        <input
          id="cassette-link"
          type="url"
          inputMode="url"
          autoComplete="off"
          placeholder="Paste a Spotify link"
          value={link}
          onChange={e => setLink(e.target.value)}
        />
        <button type="submit" disabled={!link.trim()}>Add</button>
      </form>
      <p className="soon" role="status">
        {message ?? `A song, album or playlist link from Spotify's Share menu.${touch ? '' : ' You can also paste or drop one anywhere in the room.'}`}
      </p>

      <h3>Focus and break tapes</h3>
      <div className="tape-picks">
        {tapeSelect('focus', 'During focus')}
        {tapeSelect('break', 'On breaks')}
      </div>
    </>
  )
}
