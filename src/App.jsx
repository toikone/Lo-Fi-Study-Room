import { useCallback, useEffect, useState } from 'react'
import Room from './room/Room.jsx'
import Popover from './ui/Popover.jsx'
import TimerControls from './ui/TimerControls.jsx'
import SoundControls from './ui/SoundControls.jsx'
import { useSounds } from './sound/useSounds.js'
import RadioControls from './ui/RadioControls.jsx'
import MuteButton from './ui/MuteButton.jsx'
import { useRadio } from './music/useRadio.js'
import PetControls from './ui/PetControls.jsx'
import { useTimer, formatTime, MODES } from './timer/useTimer.js'
import { SPECIES, petName } from './pets/species.js'
import { useProgress } from './progress/useProgress.js'
import { bondName } from './progress/progress.js'
import ProgressControls from './ui/ProgressControls.jsx'
import GiftControls from './ui/GiftControls.jsx'
import Toast from './ui/Toast.jsx'

const APP_NAME = 'Lo-Fi Study Room'
const HINT_KEY = 'lofi-study-room:hint-seen'
const PET_KEY = 'lofi-study-room:pet:v1'

const store = {
  get: key => { try { return localStorage.getItem(key) } catch { return null } },
  set: (key, value) => { try { localStorage.setItem(key, value) } catch { /* storage unavailable */ } },
}

function loadPet() {
  try {
    const saved = JSON.parse(store.get(PET_KEY))
    if (saved && SPECIES[saved.species]) return { species: saved.species, names: saved.names ?? {} }
  } catch { /* fall through */ }
  return { species: 'cat', names: {} }
}

// The whole app is the room. Things in it are the controls: the wall clock
// is the timer, the window is the weather (rain, thunder, wind), the stove
// is a crackling fire, the mug is café chatter, the radio plays lo-fi,
// the portrait picks your pet, the calendar keeps your streak, and a present
// waits on the floor each day. Their controls only appear when you click them.
export default function App() {
  const sounds = useSounds()
  const { levels, muted, problem, toggleMute } = sounds
  const radio = useRadio()
  const [hover, setHover] = useState(null)
  const [open, setOpen] = useState(null) // { id, el }
  const [hint, setHint] = useState(() => !store.get(HINT_KEY))
  const [pet, setPet] = useState(loadPet)
  const timer = useTimer()
  const { mode, running, remaining, duration, progress: elapsed, cycle, settings, total, toggle } = timer
  const time = formatTime(remaining)
  const progress = useProgress({ total, todayCount: timer.todayCount, focus: settings.focus })
  const started = remaining < duration

  // Focus: night drifting to pre-dawn (0 -> 1). Breaks: pre-dawn to morning (1 -> 2).
  const sky = mode === 'focus' ? elapsed : 1 + elapsed

  useEffect(() => store.set(PET_KEY, JSON.stringify(pet)), [pet])

  // What the pet should be up to: napping once a focus session has started,
  // playing on breaks, lazing about when the timer hasn't started.
  const activity = mode !== 'focus' ? 'break' : started ? 'study' : 'free'
  const name = petName(pet.names, pet.species)

  // Show the time left in the browser tab while a session is under way.
  useEffect(() => {
    document.title = started ? `${time} ${MODES[mode].label} | ${APP_NAME}` : APP_NAME
  }, [time, mode, started])

  // Space starts and pauses the timer anywhere in the room, including on
  // the things in it (Enter opens those). Inside a panel, Space keeps its
  // normal job of pressing buttons and typing.
  useEffect(() => {
    const ownSpace = t => t.closest('input, textarea, select, summary, [contenteditable]') || (t.closest('button') && !t.closest('.spot'))
    const typing = t => t.closest('input:not([type=range]), textarea, select, [contenteditable]')
    const onDown = e => {
      // M mutes and unmutes all the ambient sounds.
      if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !typing(e.target)) {
        toggleMute()
        return
      }
      if (e.code !== 'Space' || ownSpace(e.target)) return
      e.preventDefault()
      if (!e.repeat) toggle()
    }
    const onUp = e => {
      if (e.code === 'Space' && e.target.closest('.spot')) e.preventDefault()
    }
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
    }
  }, [toggle, toggleMute])

  // refocus = true when closed from the keyboard or the × button, so focus
  // goes back to the thing in the room that opened it.
  const close = useCallback(refocus => {
    setOpen(current => {
      if (refocus && current) current.el.focus({ preventScroll: true })
      return null
    })
  }, [])

  const dismissHint = useCallback(() => {
    setHint(false)
    store.set(HINT_KEY, '1')
  }, [])

  const openSpot = useCallback((id, el) => {
    setOpen(current => (current?.id === id ? null : { id, el }))
    dismissHint()
  }, [dismissHint])

  // The popover is placed for the room as it is now; a resize closes it.
  useEffect(() => {
    if (!open) return
    const onResize = () => setOpen(null)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [open])

  const status = `${MODES[mode].label}, ${time} left${started && !running ? ', paused' : ''}`
  const spots = [
    { id: 'clock', label: 'Timer', description: `Wall clock: timer. ${status}` },
    { id: 'window', label: 'Weather', description: 'Window: rain, thunder and wind' },
    { id: 'stove', label: 'Fire', description: 'Wood stove: fire sounds' },
    { id: 'mug', label: 'Café', description: 'Mug: café sounds' },
    { id: 'radio', label: 'Radio', description: `Radio: lo-fi music, ${radio.playing ? `playing ${radio.title}` : 'off'}` },
    { id: 'portrait', label: 'Pets', description: `Portrait of ${name}: choose and name your pet. ${bondName(progress.bond)}, ${progress.hearts} of 10 hearts` },
    { id: 'calendar', label: 'Progress', description: `Calendar: ${progress.streak}-day streak, your week and your collection` },
  ]
  // Today's present stays clickable while its panel is open, so the panel keeps its place.
  if (progress.giftReady || open?.id === 'gift') spots.push({ id: 'gift', label: 'Gift', description: 'A present on the floor: open it' })
  const news = progress.news[0]
  const newsText = news?.kind === 'unlock' ? `New in your room: ${news.unlock.label}`
    : news?.kind === 'bond' ? `You and ${name} are now ${bondName(news.level).toLowerCase()}` : null

  const touch = window.matchMedia('(hover: none)').matches
  const muteButton = <MuteButton muted={muted} onToggle={toggleMute} />

  return (
    <>
      <h1 className="sr-only">{APP_NAME}</h1>

      <Room
        clock={time}
        clockState={{ mode, running, started, cycle, longEvery: settings.longEvery }}
        rain={levels.rain / 100}
        wind={levels.wind / 100}
        fire={levels.fire / 100}
        music={radio.playing && !muted && !problem}
        muted={muted}
        sky={sky}
        spots={spots}
        hover={open ? null : hover}
        busy={Boolean(open)}
        onHover={setHover}
        onSpot={openSpot}
        onBackground={() => close(false)}
        onPan={() => close(false)}
        petSpecies={pet.species}
        petName={name}
        activity={activity}
        celebrateKey={total}
        progress={{
          unlocked: progress.unlocked,
          trinkets: progress.trinkets,
          streak: progress.streak,
          studiedToday: progress.studiedToday,
          week: progress.week,
          hearts: progress.hearts,
          giftShown: progress.giftReady,
        }}
        onPet={progress.pet}
      />

      {open?.id === 'clock' && (
        <Popover anchor={open.el} title="Timer" onClose={close}>
          <TimerControls timer={timer} />
          {!touch && (
            <p className="keys">
              <kbd>Space</kbd> start or pause · <kbd>M</kbd> mute · <kbd>Esc</kbd> close a panel
            </p>
          )}
        </Popover>
      )}

      {[['window', 'Weather', ['rain', 'thunder', 'wind']], ['stove', 'Fire', ['fire']], ['mug', 'Café', ['cafe']]].map(
        ([id, title, ids]) => open?.id === id && (
          <Popover key={id} anchor={open.el} title={title} onClose={close} actions={muteButton}>
            <SoundControls
              ids={ids}
              withMixes={id === 'window'}
              levels={levels}
              custom={sounds.custom}
              problem={problem}
              onLevel={sounds.setLevel}
              onMix={sounds.setMix}
            />
          </Popover>
        ),
      )}

      {open?.id === 'radio' && (
        <Popover anchor={open.el} title="Radio" onClose={close} actions={muteButton}>
          <RadioControls radio={radio} problem={problem} />
        </Popover>
      )}

      {open?.id === 'portrait' && (
        <Popover anchor={open.el} title="Your pet" onClose={close}>
          <PetControls
            species={pet.species}
            names={pet.names}
            hearts={progress.hearts}
            bond={progress.bond}
            onSpecies={species => setPet(p => ({ ...p, species }))}
            onName={(species, value) => setPet(p => ({ ...p, names: { ...p.names, [species]: value } }))}
          />
        </Popover>
      )}

      {open?.id === 'calendar' && (
        <Popover anchor={open.el} title="Your progress" onClose={close}>
          <ProgressControls progress={progress} />
        </Popover>
      )}

      {open?.id === 'gift' && (
        <Popover anchor={open.el} title="Today's present" onClose={close}>
          <GiftControls ready={progress.giftReady} onOpen={progress.openGift} petName={name} />
        </Popover>
      )}

      <Toast text={newsText} onDone={progress.dismissNews} />

      {hint && (
        <div className="hint" role="note">
          <p>
            {touch ? 'Tap' : 'Click'} the clock to start a focus session.
            {touch ? ' Drag to look around the room.' : ' Space starts and pauses.'}
          </p>
          <button type="button" className="close" aria-label="Dismiss tip" onClick={dismissHint}>×</button>
        </div>
      )}
    </>
  )
}
