// The focus timer. It keeps an end time rather than counting ticks, so it
// stays correct when the tab is in the background, and it saves itself to
// the browser so a reload carries on where you left off.

import { useCallback, useEffect, useState } from 'react'
import { chime, unlockAudio } from './chime.js'

export const MODES = {
  focus: { label: 'Focus' },
  short: { label: 'Short break' },
  long: { label: 'Long break' },
}

export const DEFAULT_SETTINGS = { focus: 25, short: 5, long: 15, longEvery: 4 }
export const LIMITS = { min: 1, max: 90 }

const KEY = 'lofi-study-room:timer:v1'

function todayKey() {
  const d = new Date()
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

const durationOf = (state, mode) => state.settings[mode] * 60_000

function freshState(settings = DEFAULT_SETTINGS) {
  return {
    settings,
    mode: 'focus',
    running: false,
    endAt: null,
    left: settings.focus * 60_000,
    cycle: 0, // focus sessions finished since the last long break
    today: { date: todayKey(), count: 0 },
    total: 0,
  }
}

// Move to the next mode. completed = the session ran out (not skipped).
function advance(state, completed) {
  let { cycle, today, total } = state
  let next = 'focus'
  if (state.mode === 'focus') {
    if (completed) {
      cycle += 1
      total += 1
      today = { date: todayKey(), count: (today.date === todayKey() ? today.count : 0) + 1 }
    }
    next = completed && cycle >= state.settings.longEvery ? 'long' : 'short'
    if (next === 'long') cycle = 0
  }
  // A finished focus session rolls straight into its break; focus waits for you.
  const autoStart = completed && next !== 'focus'
  const left = durationOf(state, next)
  return { ...state, mode: next, cycle, today, total, running: autoStart, endAt: autoStart ? Date.now() + left : null, left }
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    if (!saved || !saved.settings) return freshState()
    let state = { ...freshState(), ...saved, settings: { ...DEFAULT_SETTINGS, ...saved.settings } }
    if (state.today?.date !== todayKey()) state.today = { date: todayKey(), count: 0 }
    // If a session ran out while the page was closed, move on quietly.
    if (state.running && state.endAt <= Date.now()) state = { ...advance(state, true), running: false, endAt: null }
    return state
  } catch {
    return freshState()
  }
}

export function useTimer() {
  const [state, setState] = useState(load)
  const [now, setNow] = useState(() => Date.now())

  const remaining = state.running ? Math.max(0, state.endAt - now) : state.left
  const duration = durationOf(state, state.mode)
  const progress = Math.min(1, Math.max(0, 1 - remaining / duration))

  // Tick while running; when the end time passes, chime and move on once.
  const { running, endAt, mode } = state
  useEffect(() => {
    if (!running) return
    let done = false
    const id = setInterval(() => {
      const t = Date.now()
      setNow(t)
      if (!done && t >= endAt) {
        done = true
        chime(mode === 'focus')
        setState(s => (s.running && s.endAt === endAt ? advance(s, true) : s))
      }
    }, 250)
    return () => clearInterval(id)
  }, [running, endAt, mode])

  // Save on every change.
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage unavailable */ }
  }, [state])

  const start = useCallback(() => {
    unlockAudio()
    setNow(Date.now())
    setState(s => (s.running ? s : { ...s, running: true, endAt: Date.now() + s.left }))
  }, [])

  const pause = useCallback(() => {
    setState(s => (s.running ? { ...s, running: false, left: Math.max(0, s.endAt - Date.now()), endAt: null } : s))
  }, [])

  const toggle = useCallback(() => (state.running ? pause() : start()), [state.running, pause, start])

  const skip = useCallback(() => setState(s => advance(s, false)), [])

  const reset = useCallback(() => {
    setState(s => ({ ...s, running: false, endAt: null, left: durationOf(s, s.mode) }))
  }, [])

  // Change a length (minutes). An untouched, stopped timer picks it up straight away.
  const setLength = useCallback((mode, minutes) => {
    const value = Math.min(LIMITS.max, Math.max(LIMITS.min, Math.round(minutes) || LIMITS.min))
    setState(s => {
      const untouched = !s.running && s.left === durationOf(s, s.mode)
      const next = { ...s, settings: { ...s.settings, [mode]: value } }
      if (untouched && mode === s.mode) next.left = value * 60_000
      return next
    })
  }, [])

  return {
    mode: state.mode,
    running: state.running,
    remaining,
    duration,
    progress,
    settings: state.settings,
    cycle: state.cycle,
    todayCount: state.today.date === todayKey() ? state.today.count : 0,
    total: state.total,
    start, pause, toggle, skip, reset, setLength,
  }
}

export function formatTime(ms) {
  const secs = Math.ceil(ms / 1000)
  return `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`
}
