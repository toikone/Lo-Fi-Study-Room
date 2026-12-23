import { useCallback, useEffect, useState } from 'react'
import { setLevels, startAudio, onSoundProblem, SOUNDS } from './engine.js'

const KEY = 'lofi-study-room:sounds:v1'
const OLD_RAIN_KEY = 'lofi-study-room:rain' // before step 4 only the rain was saved

export const DEFAULT_LEVELS = { rain: 70, thunder: 0, wind: 0, fire: 0, cafe: 0 }

// Ready-made mixes, picked from any of the sound panels.
export const MIXES = [
  { id: 'rainy', label: 'Rainy night', levels: { rain: 70, thunder: 15, wind: 10, fire: 0, cafe: 0 } },
  { id: 'storm', label: 'Storm', levels: { rain: 100, thunder: 75, wind: 55, fire: 0, cafe: 0 } },
  { id: 'cabin', label: 'Cabin', levels: { rain: 30, thunder: 0, wind: 40, fire: 70, cafe: 0 } },
  { id: 'cafe', label: 'Café', levels: { rain: 25, thunder: 0, wind: 0, fire: 0, cafe: 65 } },
  { id: 'clear', label: 'Clear night', levels: { rain: 0, thunder: 0, wind: 0, fire: 0, cafe: 0 } },
]

export const sameLevels = (a, b) => Boolean(a && b) && Object.keys(SOUNDS).every(id => (a[id] ?? 0) === (b[id] ?? 0))

// The mix the levels match, if any: a ready-made one, or your own.
export function mixOf(levels, custom) {
  return MIXES.find(m => sameLevels(levels, m.levels)) ?? (sameLevels(levels, custom) ? { id: 'custom', label: 'Your mix' } : null)
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    if (saved?.levels) {
      return {
        levels: { ...DEFAULT_LEVELS, ...saved.levels },
        custom: saved.custom ? { ...DEFAULT_LEVELS, ...saved.custom } : null,
        muted: Boolean(saved.muted),
      }
    }
    const oldRain = localStorage.getItem(OLD_RAIN_KEY)
    if (oldRain !== null) return { levels: { ...DEFAULT_LEVELS, rain: Number(oldRain) || 0 }, custom: null, muted: false }
  } catch { /* storage unavailable or corrupt */ }
  return { levels: DEFAULT_LEVELS, custom: null, muted: false }
}

// The ambient sound levels (0..100 each), saved in the browser. Moving a
// slider also saves the result as "Your mix", so picking a ready-made mix
// never loses the levels you tuned by hand.
export function useSounds() {
  const [state, setState] = useState(load)
  const [problem, setProblem] = useState(null)

  useEffect(() => onSoundProblem(setProblem), [])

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

  const setLevel = useCallback((id, value) => setState(s => {
    const levels = { ...s.levels, [id]: value }
    return { ...s, levels, custom: levels }
  }), [])
  const setMix = useCallback(levels => setState(s => ({ ...s, levels: { ...levels }, muted: false })), [])
  const toggleMute = useCallback(() => setState(s => ({ ...s, muted: !s.muted })), [])

  return { levels: state.levels, custom: state.custom, muted: state.muted, problem, setLevel, setMix, toggleMute }
}
