import { useCallback, useEffect, useRef, useState } from 'react'
import {
  dayKey, freshProgress, syncSessions, petHeart, openGift, giftReady, streakOf, weekOf, UNLOCKS,
} from './progress.js'

const KEY = 'lofi-study-room:progress:v1'

function load(seed) {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    if (saved?.v === 1) return { ...freshProgress(), ...saved }
  } catch { /* storage unavailable or corrupt */ }
  return freshProgress(seed)
}

// Streaks, hearts, unlocks and gifts, saved in the browser.
//   total      - the timer's count of finished focus sessions
//   todayCount - how many of those were today (only used the first time)
//   focus      - the focus length in minutes, to add up time studied
// `news` lists things to announce: { kind: 'unlock', unlock } or { kind: 'bond', level }.
export function useProgress({ total, todayCount, focus }) {
  // Sessions finished while the page was closed count straight away (and
  // anything they unlocked is announced, as `shown` starts from before them).
  const [boot] = useState(() => {
    const before = load({ total, todayCount, focus })
    return { before, after: syncSessions(before, total, focus) }
  })
  const [state, setState] = useState(boot.after)
  const [now, setNow] = useState(() => new Date())
  const [news, setNews] = useState([])
  const shown = useRef(boot.before)
  const today = dayKey(now)

  // Notice when the day changes while the room is open.
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(id)
  }, [])

  // Count sessions as the timer finishes them.
  const [seenTotal, setSeenTotal] = useState(total)
  if (total !== seenTotal) {
    setSeenTotal(total)
    setState(s => syncSessions(s, total, focus))
  }

  // Save, and line up anything new to announce.
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage unavailable */ }
    const before = shown.current
    shown.current = state
    const fresh = [
      ...UNLOCKS.filter(u => state.unlocked.includes(u.id) && !before.unlocked.includes(u.id)).map(unlock => ({ kind: 'unlock', unlock })),
      ...(state.bond > before.bond ? [{ kind: 'bond', level: state.bond }] : []),
    ]
    if (fresh.length) setNews(n => [...n, ...fresh])
  }, [state])

  const pet = useCallback(() => setState(s => petHeart(s, dayKey())), [])
  const dismissNews = useCallback(() => setNews(n => n.slice(1)), [])

  // Opens today's gift and returns what was inside.
  const open = useCallback(() => {
    const [next, inside] = openGift(shown.current, dayKey())
    if (inside) setState(next)
    return inside
  }, [])

  return {
    ...state,
    streak: streakOf(state.days, now),
    studiedToday: Boolean(state.days[today]),
    week: weekOf(state.days, now),
    giftReady: giftReady(state, today),
    news,
    pet,
    openGift: open,
    dismissNews,
  }
}
