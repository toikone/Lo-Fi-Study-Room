// Progress: streaks, the pet's heart meter, room unlocks and daily gifts.
// Everything here is plain data in, new data out; useProgress.js keeps it
// in React and in the browser.

// ---- Days -------------------------------------------------------------------------
// Local dates as 'YYYY-MM-DD', so they sort and a "day" is the person's day.
export function dayKey(date = new Date()) {
  const p = n => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`
}

function daysBefore(date, n) {
  const d = new Date(date)
  d.setDate(d.getDate() - n)
  return d
}

// Days in a row with at least one finished focus session. Today counts
// once it has one; until then the streak from yesterday is still alive.
export function streakOf(days, today = new Date()) {
  let d = days[dayKey(today)] ? today : daysBefore(today, 1)
  let n = 0
  while (days[dayKey(d)]) {
    n += 1
    d = daysBefore(d, 1)
  }
  return n
}

// The last seven days, oldest first: { key, date, sessions, minutes }.
export function weekOf(days, today = new Date()) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = daysBefore(today, 6 - i)
    const key = dayKey(date)
    return { key, date, sessions: days[key]?.sessions ?? 0, minutes: days[key]?.minutes ?? 0 }
  })
}

// ---- Hearts -----------------------------------------------------------------------
// Ten hearts fill the meter (five on the wall, in halves); a full meter
// moves your bond with the pet up a level and starts it again.
export const HEARTS_PER_LEVEL = 10
export const HEARTS = { session: 2, pet: 1, gift: 1 }
export const PETS_PER_DAY = 3 // petting gives a heart this many times a day
export const BONDS = ['Just met', 'Friends', 'Good friends', 'Best friends', 'Inseparable']
export const bondName = level => BONDS[Math.min(level, BONDS.length - 1)]

function addHearts(state, n) {
  const hearts = state.hearts + n
  return { ...state, hearts: hearts % HEARTS_PER_LEVEL, bond: state.bond + Math.floor(hearts / HEARTS_PER_LEVEL) }
}

// ---- Things for the room ------------------------------------------------------------
// Earned once, kept for good. `progress(state)` says how close you are.
export const UNLOCKS = [
  { id: 'rug', label: 'Cozy rug', goal: 'Finish your first focus session', progress: s => [s.sessions, 1] },
  { id: 'lights', label: 'String lights', goal: 'Finish 3 focus sessions', progress: s => [s.sessions, 3] },
  { id: 'poster', label: 'Moon poster', goal: 'Study 2 days in a row', progress: s => [s.best, 2] },
  { id: 'cushion', label: 'Floor cushion', goal: 'Fill the heart meter once', progress: s => [s.bond, 1] },
  { id: 'flower', label: 'Desk flower', goal: 'Finish 10 focus sessions', progress: s => [s.sessions, 10] },
  { id: 'stars', label: 'Glow stars', goal: 'Study 5 days in a row', progress: s => [s.best, 5] },
]

function withUnlocks(state) {
  const earned = UNLOCKS.filter(u => {
    const [have, need] = u.progress(state)
    return have >= need && !state.unlocked.includes(u.id)
  })
  return earned.length ? { ...state, unlocked: [...state.unlocked, ...earned.map(u => u.id)] } : state
}

// ---- Daily gifts ------------------------------------------------------------------------
// One present a day. Each holds a trinket for the windowsill until you have
// them all; after that, a note and some extra hearts.
export const TRINKETS = [
  { id: 'shell', label: 'Seashell' },
  { id: 'acorn', label: 'Acorn' },
  { id: 'crystal', label: 'Crystal' },
  { id: 'cactus', label: 'Tiny cactus' },
  { id: 'duck', label: 'Rubber duck' },
  { id: 'globe', label: 'Snow globe' },
  { id: 'crane', label: 'Paper crane' },
  { id: 'candle', label: 'Candle' },
  { id: 'pinecone', label: 'Pinecone' },
  { id: 'die', label: 'Lucky die' },
  { id: 'marble', label: 'Marble' },
  { id: 'star', label: 'Wishing star' },
]

const NOTES = [
  'Small steps still count.',
  'Drink some water. The rain will wait.',
  'You showed up today. That is the hard part.',
  'Rest is part of the work.',
  'Proud of you for being here.',
  'One more page, then a stretch.',
]

export const giftReady = (state, today = dayKey()) => state.giftDate !== today

// Returns [state, what was inside]. rand: () => 0..1
export function openGift(state, today = dayKey(), rand = Math.random) {
  if (!giftReady(state, today)) return [state, null]
  const left = TRINKETS.filter(t => !state.trinkets.includes(t.id))
  let next = { ...state, giftDate: today }
  let inside
  if (left.length) {
    const trinket = left[Math.floor(rand() * left.length)]
    next = addHearts({ ...next, trinkets: [...next.trinkets, trinket.id] }, HEARTS.gift)
    inside = { kind: 'trinket', trinket, hearts: HEARTS.gift }
  } else {
    next = addHearts(next, HEARTS.gift * 2)
    inside = { kind: 'note', note: NOTES[Math.floor(rand() * NOTES.length)], hearts: HEARTS.gift * 2 }
  }
  return [withUnlocks(next), inside]
}

// ---- State ----------------------------------------------------------------------------------
// timerTotal: the timer's count of finished focus sessions when we last
// looked, so sessions finished while the page was closed still count.
export function freshProgress({ total = 0, todayCount = 0, focus = 25 } = {}, today = dayKey()) {
  const days = todayCount ? { [today]: { sessions: todayCount, minutes: todayCount * focus } } : {}
  return withUnlocks({
    v: 1,
    timerTotal: total,
    sessions: total, // sessions from before progress existed count too
    minutes: total * focus,
    days,
    best: todayCount ? 1 : 0,
    hearts: 0,
    bond: 0,
    pets: { date: null, count: 0 },
    giftDate: null,
    trinkets: [],
    unlocked: [],
  })
}

// The timer's total went up: record the new sessions for today.
export function syncSessions(state, total, focus, today = new Date()) {
  const added = total - state.timerTotal
  if (added <= 0) return added === 0 ? state : { ...state, timerTotal: total }
  const key = dayKey(today)
  const day = state.days[key] ?? { sessions: 0, minutes: 0 }
  const days = { ...state.days, [key]: { sessions: day.sessions + added, minutes: day.minutes + added * focus } }
  const next = {
    ...state,
    timerTotal: total,
    sessions: state.sessions + added,
    minutes: state.minutes + added * focus,
    days,
  }
  next.best = Math.max(state.best, streakOf(days, today))
  return withUnlocks(addHearts(next, added * HEARTS.session))
}

// Petted the pet: a heart, a few times a day.
export function petHeart(state, today = dayKey()) {
  const count = state.pets.date === today ? state.pets.count : 0
  if (count >= PETS_PER_DAY) return state
  return withUnlocks(addHearts({ ...state, pets: { date: today, count: count + 1 } }, HEARTS.pet))
}
