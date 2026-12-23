import { SOUNDS, PROBLEMS } from '../sound/engine.js'
import { MIXES, mixOf, sameLevels } from '../sound/useSounds.js'

// Sliders for the sounds that belong to the object you clicked: the window
// has rain, thunder and wind (and the ready-made mixes), the stove has the
// fire, the mug has the café. Moving a slider saves "Your mix".
export default function SoundControls({ ids, withMixes, levels, custom, problem, onLevel, onMix }) {
  const current = mixOf(levels, custom)
  const customIsPreset = MIXES.some(m => sameLevels(custom, m.levels))
  return (
    <>
      {problem && <p className="problem" role="status">{PROBLEMS[problem]}</p>}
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
              aria-valuetext={levels[id] === 0 ? 'off' : String(levels[id])}
              onChange={e => onLevel(id, +e.target.value)}
            />
            <span>{levels[id] === 0 ? 'off' : levels[id]}</span>
          </label>
        ))}
      </div>
      {withMixes ? (
        <div className="mixes" role="group" aria-label="Mixes">
          <small>Mixes</small>
          {custom && !customIsPreset && (
            <button
              type="button"
              className={`chip${current?.id === 'custom' ? ' on' : ''}`}
              aria-pressed={current?.id === 'custom'}
              onClick={() => onMix(custom)}
            >
              Your mix
            </button>
          )}
          {MIXES.map(m => (
            <button
              key={m.id}
              type="button"
              className={`chip${current?.id === m.id ? ' on' : ''}`}
              aria-pressed={current?.id === m.id}
              onClick={() => onMix(m.levels)}
            >
              {m.label}
            </button>
          ))}
        </div>
      ) : (
        current && ids.some(id => levels[id] > 0) && <p className="soon">Playing as part of {current.id === 'custom' ? 'your mix' : `the ${current.label} mix`}. Mixes are in the window.</p>
      )}
    </>
  )
}
