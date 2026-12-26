import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { audioContext } from '../sound/audio.js'
import { output } from '../sound/engine.js'
import { createLofi } from './lofi.js'
import { spotifyPlay, spotifyPause, spotifyState, subscribeSpotify, spotifyTitle, TYPE_LABELS } from './spotify.js'

const KEY = 'lofi-study-room:radio:v1'
export const LOFI = 'lofi' // the built-in tape's cassette id
export const MAX_CASSETTES = 12
const COLORS = ['#c95b7a', '#5d8fd0', '#6cc0a8', '#e0b04a', '#9a7fd0', '#e07a4c']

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
  const base = { on: false, volume: 50, current: LOFI, cassettes: [], tapes: { focus: null, break: null } }
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    if (saved) {
      const cassettes = Array.isArray(saved.cassettes) ? saved.cassettes.filter(c => c?.uri) : []
      const known = id => id === LOFI || cassettes.some(c => c.id === id)
      const tape = id => (known(id) ? id : null)
      return {
        on: Boolean(saved.on),
        volume: Number(saved.volume ?? 50),
        current: known(saved.current) ? saved.current : LOFI,
        cassettes,
        tapes: { focus: tape(saved.tapes?.focus), break: tape(saved.tapes?.break) },
      }
    }
  } catch { /* storage unavailable or corrupt */ }
  return base
}

// Runs fn now if the page has had a click or key press, else on the first one
// (browsers only let sound start after one). Returns a cleanup.
function afterGesture(fn, ready) {
  if (ready()) {
    fn()
    return () => {}
  }
  const once = () => { fn(); remove() }
  const remove = () => {
    window.removeEventListener('pointerdown', once)
    window.removeEventListener('keydown', once)
  }
  window.addEventListener('pointerdown', once)
  window.addEventListener('keydown', once)
  return remove
}
const hasGesture = () => navigator.userActivation?.hasBeenActive ?? Boolean(audioContext())

// The radio. It plays one cassette at a time: the built-in lo-fi tape, or a
// Spotify link you've added. What's in it, on/off, volume, your cassettes and
// your focus and break tapes are saved, so if you leave it playing it carries
// on next visit (after your first click). muted pauses Spotify too.
export function useRadio({ muted = false } = {}) {
  const [state, setState] = useState(load)
  const [info, setInfo] = useState(latest)
  const spotify = useSyncExternalStore(subscribeSpotify, spotifyState)
  const cassette = state.cassettes.find(c => c.id === state.current) ?? null

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage unavailable */ }
  }, [state])

  useEffect(() => {
    listeners.add(setInfo)
    return () => listeners.delete(setInfo)
  }, [])

  // The lo-fi tape plays while it's in the radio and the radio is on.
  const lofiOn = state.on && !cassette
  useEffect(() => {
    if (!lofiOn) {
      tape?.pause()
      return
    }
    return afterGesture(() => getTape()?.play(), () => Boolean(audioContext()))
  }, [lofiOn])

  // A Spotify cassette plays the same way, and pauses while muted.
  const spotifyUri = cassette?.uri ?? null
  const spotifyOn = state.on && Boolean(spotifyUri) && !muted
  useEffect(() => {
    if (!spotifyUri) {
      spotifyPause()
      return
    }
    if (!spotifyOn) {
      if (spotifyState().uri) spotifyPause()
      return
    }
    return afterGesture(() => spotifyPlay(spotifyUri), hasGesture)
  }, [spotifyUri, spotifyOn])

  useEffect(() => {
    tape?.setVolume(state.volume)
  }, [state.volume, info.playing])

  const toggle = useCallback(() => setState(s => ({ ...s, on: !s.on })), [])
  const next = useCallback(() => {
    getTape()?.next()
    setState(s => ({ ...s, on: true, current: LOFI }))
  }, [])
  const setVolume = useCallback(volume => setState(s => ({ ...s, volume })), [])

  // Put a cassette in the radio and play it.
  const choose = useCallback(id => setState(s => ({ ...s, current: id, on: true })), [])

  // Add a cassette from a parsed link (see parseSpotify).
  // Returns { cassette, added } or { full: true }.
  const add = useCallback(link => {
    const found = state.cassettes.find(c => c.uri === link.uri)
    if (found) return { cassette: found, added: false }
    if (state.cassettes.length >= MAX_CASSETTES) return { full: true }
    const sameType = state.cassettes.filter(c => c.type === link.type).length
    const cassette = {
      id: `c${Date.now().toString(36)}`,
      uri: link.uri,
      url: link.url,
      type: link.type,
      label: `${TYPE_LABELS[link.type]}${sameType ? ` ${sameType + 1}` : ''}`,
      named: false,
      color: COLORS[state.cassettes.length % COLORS.length],
    }
    setState(s => ({ ...s, cassettes: [...s.cassettes, cassette] }))
    // Ask Spotify for its real name; keep the plain one if that fails.
    spotifyTitle(link.url).then(title => {
      if (title) setState(s => ({ ...s, cassettes: s.cassettes.map(c => (c.id === cassette.id && !c.named ? { ...c, label: title, named: true } : c)) }))
    })
    return { cassette, added: true }
  }, [state.cassettes])

  const remove = useCallback(id => setState(s => ({
    ...s,
    cassettes: s.cassettes.filter(c => c.id !== id),
    current: s.current === id ? LOFI : s.current,
    tapes: { focus: s.tapes.focus === id ? null : s.tapes.focus, break: s.tapes.break === id ? null : s.tapes.break },
  })), [])

  // kind: 'focus' | 'break'; id: a cassette id, or null to leave the radio as it is.
  const setTape = useCallback((kind, id) => setState(s => ({ ...s, tapes: { ...s.tapes, [kind]: id } })), [])

  // The timer changed between focus and a break: swap in that tape, if one is set.
  const tapeFor = useCallback(kind => setState(s => {
    const id = s.tapes[kind]
    return id && id !== s.current ? { ...s, current: id } : s
  }), [])

  const playing = cassette ? state.on && !muted && spotify.status !== 'blocked' && !spotify.paused : info.playing
  return {
    on: state.on,
    volume: state.volume,
    playing,
    title: info.title,
    number: info.number,
    bpm: info.bpm,
    current: state.current,
    cassette,
    cassettes: state.cassettes,
    tapes: state.tapes,
    spotify,
    toggle, next, setVolume, choose, add, remove, setTape, tapeFor,
  }
}
