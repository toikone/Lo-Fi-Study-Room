import { SOUNDS } from '../sound/engine.js'
import { MIXES } from '../sound/useSounds.js'

const same = (a, b) => Object.keys(SOUNDS).every(id => (a[id] ?? 0) === (b[id] ?? 0))

// Sliders for some of the ambient sounds, plus ready-made mixes and mute.
// The window opens rain, thunder and wind; the stove fire; the mug café.
export default function SoundControls({ ids, levels, muted, onLevel, onMix, onMute }) {
  return (
    <>
      <div className="sliders">
        {ids.map(id => (
          <label key={id} className="slider" htmlFor={`sound-${id}`}>
            {SOUNDS[id].label}
            <input
              id={`sound-${id}`}
              type="range"
              min="0"
              max="100"
              value={levels[id]}
              onChange={e => onLevel(id, +e.target.value)}
            />
            <span>{levels[id]}</span>
          </label>
        ))}
      </div>
      <div className="mixes" role="group" aria-label="Mixes">
        <small>Mixes</small>
        {MIXES.map(m => (
          <button
            key={m.id}
            type="button"
            className={`chip${same(levels, m.levels) ? ' on' : ''}`}
            aria-pressed={same(levels, m.levels)}
            onClick={() => onMix(m.levels)}
          >
            {m.label}
          </button>
        ))}
      </div>
      <button type="button" className="ghost mute" aria-pressed={muted} onClick={onMute}>
        {muted ? 'Sound off: turn on' : 'Mute all'} <kbd>M</kbd>
      </button>
    </>
  )
}
