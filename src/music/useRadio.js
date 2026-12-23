import { useCallback, useEffect, useState } from 'react'
import { audioContext } from '../sound/audio.js'
import { output } from '../sound/engine.js'
import { createLofi } from './lofi.js'

const KEY = 'lofi-study-room:radio:v1'

// One tape for the whole app, made the first time it's played.
let tape = null
const listeners = new Set()
let latest = { playing: false, number: 0, title: '', bpm: 0 }

function getTape() {
  const out = output()
  const ctx = audioContext()
  if (!ctx || !out) return null
  if (!tape) {
    tape = createLofi(ctx, out)
    tape.subscribe(info => {
      latest = info
      for (const fn of listeners) fn(info)
    })
  }
  return tape
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    if (saved) return { on: Boolean(saved.on), volume: Number(saved.volume ?? 50) }
  } catch { /* storage unavailable or corrupt */ }
  return { on: false, volume: 50 }
}

// The radio: on/off and volume are saved, so if you leave it playing it
// carries on next visit (after your first click, as browsers require).
export function useRadio() {
  const [state, setState] = useState(load)
  const [info, setInfo] = useState(latest)

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage unavailable */ }
  }, [state])

  useEffect(() => {
    listeners.add(setInfo)
    return () => listeners.delete(setInfo)
  }, [])

  useEffect(() => {
    if (!state.on) {
      tape?.pause()
      return
    }
    const go = () => getTape()?.play()
    if (audioContext()) {
      go()
      return
    }
    const once = () => { go(); remove() }
    const remove = () => {
      window.removeEventListener('pointerdown', once)
      window.removeEventListener('keydown', once)
    }
    window.addEventListener('pointerdown', once)
    window.addEventListener('keydown', once)
    return remove
  }, [state.on])

  useEffect(() => {
    tape?.setVolume(state.volume)
  }, [state.volume, info.playing])

  const toggle = useCallback(() => setState(s => ({ ...s, on: !s.on })), [])
  const next = useCallback(() => {
    getTape()?.next()
    setState(s => ({ ...s, on: true }))
  }, [])
  const setVolume = useCallback(volume => setState(s => ({ ...s, volume })), [])

  return { on: state.on, volume: state.volume, playing: info.playing, title: info.title, number: info.number, bpm: info.bpm, toggle, next, setVolume }
}
