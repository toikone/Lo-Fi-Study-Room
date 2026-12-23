// Plays the ambient sounds at the levels you set.
//
// Loops are made the first time their slider goes above zero (see synth.js),
// then keep playing quietly underneath; their volume glides to the slider.
// Thunder isn't a loop: rolls come at random, more often the higher the
// slider, each one after a lightning flash that the room draws (`weather`).

import { audioContext, unlockAudio } from './audio.js'
import * as synth from './synth.js'

export const SOUNDS = {
  rain: { label: 'Rain' },
  thunder: { label: 'Thunder' },
  wind: { label: 'Wind' },
  fire: { label: 'Fire' },
  cafe: { label: 'Café' },
}
const LOOPS = { rain: synth.rain, wind: synth.wind, fire: synth.fire, cafe: synth.cafe }

// Read by the room every frame: when the last flash was (performance.now() ms).
export const weather = { flashAt: -Infinity, strength: 0 }

let levels = {}
let muted = false
let master = null
const loops = {} // id -> GainNode, once that loop is being made or playing
let thunderRolls = null // [near, far] buffers, once made
let nextStrike = null
let ticker = null

export const PROBLEMS = {
  unsupported: "This browser can't play sound.",
  blocked: 'Your browser is holding the sound back. Click anywhere in the room to let it play.',
  failed: "Some sounds couldn't be made in this browser.",
}

// Something keeping sound from playing, for the panels to explain:
//   'unsupported' - no Web Audio in this browser
//   'blocked'     - the browser is holding audio back (it needs another click)
//   'failed'      - a sound couldn't be made
let problem = null
const failed = new Set()
const problemListeners = new Set()
function setProblem(next) {
  if (next === problem) return
  problem = next
  for (const fn of problemListeners) fn(problem)
}
export function onSoundProblem(fn) {
  problemListeners.add(fn)
  fn(problem)
  return () => problemListeners.delete(fn)
}
function checkAudio(ctx) {
  if (ctx.state !== 'running') setProblem('blocked')
  else setProblem(failed.size ? 'failed' : null)
}

const between = (a, b) => a + Math.random() * (b - a)
const volume = v => (v / 100) ** 2 // sliders feel more even this way

function toBuffer(ctx, data) {
  const buf = ctx.createBuffer(1, data.length, synth.RATE)
  buf.copyToChannel(data, 0)
  return buf
}

// Called on the first click or key press (browsers need one before sound).
export function startAudio() {
  const ctx = unlockAudio()
  if (!ctx) {
    setProblem('unsupported')
    return
  }
  if (!master) {
    ctx.addEventListener('statechange', () => checkAudio(ctx))
    // resume() can take a moment; only call it blocked if it never starts.
    setTimeout(() => checkAudio(ctx), 1500)
    master = ctx.createGain()
    master.gain.value = muted ? 0 : 1
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -12
    limiter.ratio.value = 4
    master.connect(limiter).connect(ctx.destination)
  }
  apply()
}

// Where other sound (the radio) plugs in, so it shares the mute and limiter.
// Must be called from a click or key press the first time.
export function output() {
  startAudio()
  return master
}

export function setLevels(next, nextMuted) {
  levels = next
  muted = nextMuted
  ticker ??= setInterval(tickThunder, 250)
  apply()
}

function apply() {
  const ctx = audioContext()
  if (!ctx || !master) return
  const now = ctx.currentTime
  master.gain.setTargetAtTime(muted ? 0 : 1, now, 0.15)
  for (const id of Object.keys(LOOPS)) {
    const v = levels[id] ?? 0
    if (!loops[id]) {
      if (v <= 0) continue
      loops[id] = ctx.createGain()
      loops[id].gain.value = 0
      loops[id].connect(master)
      makeLoop(ctx, id)
    }
    loops[id].gain.setTargetAtTime(volume(v), now, 0.4)
  }
  if ((levels.thunder ?? 0) > 0 && !thunderRolls) {
    thunderRolls = []
    Promise.all([synth.thunder(true), synth.thunder(false), synth.thunder(false)])
      .then(rolls => { thunderRolls = rolls.map(r => toBuffer(ctx, r)) })
      .catch(e => {
        console.warn('Could not make thunder', e)
        failed.add('thunder')
        setProblem('failed')
      })
  }
}

async function makeLoop(ctx, id) {
  try {
    const buf = toBuffer(ctx, await LOOPS[id]())
    const src = ctx.createBufferSource()
    src.buffer = buf
    src.loop = true
    src.connect(loops[id])
    src.start(0, Math.random() * buf.duration)
  } catch (e) {
    console.warn(`Could not make the ${id} sound`, e)
    failed.add(id)
    setProblem('failed')
  }
}

// Thunder: flash first, the rumble follows a moment later (sooner = closer).
function tickThunder() {
  const v = levels.thunder ?? 0
  const now = performance.now()
  if (v <= 0) { nextStrike = null; return }
  if (nextStrike === null) { nextStrike = now + between(3000, 8000); return }
  if (now < nextStrike) return
  const mean = 50 - 38 * (v / 100) // seconds between strikes: 50 at the lowest, 12 at the top
  nextStrike = now + between(0.5, 1.5) * mean * 1000

  const near = Math.random() < 0.35
  weather.flashAt = now
  weather.strength = near ? between(0.8, 1) : between(0.35, 0.7)

  const ctx = audioContext()
  if (!ctx || !master || !thunderRolls?.length || ctx.state !== 'running') return
  const src = ctx.createBufferSource()
  src.buffer = near ? thunderRolls[0] : thunderRolls[1 + Math.floor(Math.random() * (thunderRolls.length - 1))]
  const g = ctx.createGain()
  g.gain.value = volume(v) * (near ? 1 : 0.7)
  src.connect(g).connect(master)
  src.start(ctx.currentTime + (near ? between(0.2, 0.6) : between(1.2, 3)))
}
