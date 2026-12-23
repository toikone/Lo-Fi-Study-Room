import { useCallback, useEffect, useState } from 'react'
import { setLevels, startAudio } from './engine.js'

const KEY = 'lofi-study-room:sounds:v1'
const OLD_RAIN_KEY = 'lofi-study-room:rain' // before step 4 only the rain was saved

export const DEFAULT_LEVELS = { rain: 70, thunder: 0, wind: 0, fire: 0, cafe: 0 }

// Ready-made mixes, picked from any of the sound panels.
export const MIXES = [
  { id: 'rainy', label: 'Rainy night', levels: { rain: 70, thunder: 15, wind: 10, fire: 0, cafe: 0 } },
  { id: 'storm', label: 'Storm', levels: { rain: 100, thunder: 75, wind: 55, fire: 0, cafe: 0 } },
  { id: 'cabin', label: 'Cabin', levels: { rain: 30, thunder: 0, wind: 40, fire: 70, cafe: 0 } },
  { id: 'cafe', label: 'Café', levels: { rain: 25, thunder: 0, wind: 0, fire: 0, cafe: 65 } },
  { id: 'quiet', label: 'Quiet', levels: { rain: 0, thunder: 0, wind: 0, fire: 0, cafe: 0 } },
]

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    if (saved?.levels) return { levels: { ...DEFAULT_LEVELS, ...saved.levels }, muted: Boolean(saved.muted) }
    const oldRain = localStorage.getItem(OLD_RAIN_KEY)
    if (oldRain !== null) return { levels: { ...DEFAULT_LEVELS, rain: Number(oldRain) || 0 }, muted: false }
  } catch { /* storage unavailable or corrupt */ }
  return { levels: DEFAULT_LEVELS, muted: false }
}

// The ambient sound levels (0..100 each), saved in the browser.
export function useSounds() {
  const [state, setState] = useState(load)

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage unavailable */ }
    setLevels(state.levels, state.muted)
  }, [state])

  // Sound can only start after a click or key press.
  useEffect(() => {
    window.addEventListener('pointerdown', startAudio)
    window.addEventListener('keydown', startAudio)
    return () => {
      window.removeEventListener('pointerdown', startAudio)
      window.removeEventListener('keydown', startAudio)
    }
  }, [])

  const setLevel = useCallback((id, value) => setState(s => ({ ...s, levels: { ...s.levels, [id]: value } })), [])
  const setMix = useCallback(levels => setState(s => ({ ...s, levels: { ...levels }, muted: false })), [])
  const toggleMute = useCallback(() => setState(s => ({ ...s, muted: !s.muted })), [])

  return { levels: state.levels, muted: state.muted, setLevel, setMix, toggleMute }
}
