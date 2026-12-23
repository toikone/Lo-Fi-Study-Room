// How a pet behaves. A pet is a plain object that updatePet() moves along
// every frame; what it does depends on what you're doing:
//   'study' (a focus session has started) - it goes to its bed and naps
//   'break'                               - it's awake: wanders, sits, follows your cursor
//   'free'  (timer not started)           - awake but lazier, with the odd nap
// It also celebrates when you finish a session, purrs when petted, and comes
// over when you click somewhere in the room.

import { SURFACES, LINKS, surfaceAt } from './world.js'
import { SPECIES } from './species.js'

const between = (a, b) => a + Math.random() * (b - a)

function weightedPick(list) {
  const total = list.reduce((s, item) => s + item[2], 0)
  let r = Math.random() * total
  for (const item of list) if ((r -= item[2]) <= 0) return item
  return list[list.length - 1]
}

const clampX = (pet, surface, x) => {
  const s = SURFACES[surface], hw = SPECIES[pet.species].halfWidth
  return Math.max(s.x0 + hw, Math.min(s.x1 - hw, x))
}

export function createPet(species) {
  const [surface, x] = SPECIES[species].bed
  return {
    species, surface, x, y: SURFACES[surface].y, dir: 1,
    state: 'sleep', stateT: 0, until: Infinity,
    plan: [], target: 0, jump: null, walked: 0,
    activity: null, napping: false, seen: undefined,
    blinkT: 3, blinking: 0, fx: [], zT: 0, box: null,
  }
}

// Swap the animal; it appears in its own bed.
export function setSpecies(pet, species) {
  Object.assign(pet, createPet(species), { activity: null, seen: pet.seen })
}

export function atBed(pet) {
  const [surface, x] = SPECIES[pet.species].bed
  return pet.surface === surface && Math.abs(pet.x - clampX(pet, surface, x)) < 2
}

function setState(pet, state, dur = Infinity) {
  pet.state = state
  pet.stateT = 0
  pet.until = dur
}

// ---- Getting around -------------------------------------------------------------

// Surfaces to go through to get from one to another (breadth-first).
function route(pet, from, to) {
  if (from === to) return []
  const allowed = SPECIES[pet.species].surfaces
  const came = { [from]: null }
  const queue = [from]
  while (queue.length) {
    const cur = queue.shift()
    for (const [a, ax, b, bx] of LINKS) {
      for (const [p, px, n, nx] of [[a, ax, b, bx], [b, bx, a, ax]]) {
        if (p !== cur || !allowed.includes(n) || n in came) continue
        came[n] = { from: cur, link: [px, n, nx] }
        if (n === to) {
          const path = []
          for (let s = to; came[s]; s = came[s].from) path.unshift(came[s].link)
          return path
        }
        queue.push(n)
      }
    }
  }
  return null
}

// Plan a trip to (surface, x), then do the steps in `then`.
function planTo(pet, surface, x, then = []) {
  const path = route(pet, pet.surface, surface)
  if (!path) return false
  const steps = []
  for (const [fromX, next, toX] of path) {
    steps.push({ kind: 'walk', x: fromX })
    steps.push({ kind: 'jump', surface: next, x: toX })
  }
  steps.push({ kind: 'walk', x })
  pet.plan = [...steps, ...then]
  return true
}

function startStep(pet, step, env) {
  if (step.kind === 'walk') {
    pet.target = clampX(pet, pet.surface, step.x)
    if (Math.abs(pet.target - pet.x) < 1) return next(pet, env)
    setState(pet, 'walk')
  } else if (step.kind === 'jump') {
    const x1 = clampX(pet, step.surface, step.x)
    const y0 = pet.y, y1 = SURFACES[step.surface].y
    const up = Math.max(0, y0 - y1)
    pet.jump = {
      x0: pet.x, y0, x1, y1, surface: step.surface,
      dur: 0.35 + up / 160 + Math.abs(x1 - pet.x) / 300,
      height: Math.max(8, up / 2 + 10),
    }
    pet.dir = Math.sign(x1 - pet.x) || pet.dir
    setState(pet, 'jump')
  } else {
    if (step.state === 'sleep') pet.napping = Boolean(step.nap)
    setState(pet, step.state, step.dur)
  }
}

function next(pet, env) {
  if (pet.plan.length) startStep(pet, pet.plan.shift(), env)
  else decide(pet, env)
}

// ---- Choosing what to do next ---------------------------------------------------

function goToBed(pet, env, nap) {
  const [surface, x] = SPECIES[pet.species].bed
  const sleep = { kind: 'do', state: 'sleep', dur: nap ? between(12, 25) : Infinity, nap }
  if (atBed(pet)) startStep(pet, sleep, env)
  else if (planTo(pet, surface, x, [{ kind: 'do', state: 'idle', dur: 0.6 }, sleep])) next(pet, env)
  else startStep(pet, sleep, env)
}

function decide(pet, env) {
  const sp = SPECIES[pet.species]
  if (env.activity === 'study') return goToBed(pet, env, false)

  const lazy = env.activity === 'free'
  const r = Math.random()
  const pointerFresh = env.pointer && env.now - env.pointer.t < 2.5

  if (env.music && r < 0.6) return setState(pet, 'bop', between(4, 8))

  // On breaks, follow the cursor around.
  if (env.activity === 'break' && pointerFresh) {
    const surface = surfaceAt(env.pointer.x, env.pointer.y, sp.surfaces) ?? pet.surface
    const x = clampX(pet, surface, env.pointer.x)
    if (surface === pet.surface && Math.abs(x - pet.x) < 8) {
      pet.dir = Math.sign(env.pointer.x - pet.x) || pet.dir
      return setState(pet, 'idle', 0.8)
    }
    if (planTo(pet, surface, x, [{ kind: 'do', state: 'idle', dur: 0.8 }])) return next(pet, env)
  }

  if (lazy && r < 0.12) return goToBed(pet, env, true)

  if (sp.wheel && !lazy && r < 0.35) {
    const [surface, x] = sp.wheel
    if (planTo(pet, surface, x, [{ kind: 'do', state: 'wheel', dur: between(4, 8) }])) return next(pet, env)
  }

  if (r < 0.5) return setState(pet, 'idle', lazy ? between(4, 9) : between(2, 5))

  const [surface, x] = weightedPick(sp.spots)
  if (planTo(pet, surface, x + between(-6, 6), [{ kind: 'do', state: 'idle', dur: lazy ? between(4, 9) : between(2.5, 6) }])) return next(pet, env)
  setState(pet, 'idle', 3)
}

// ---- Things you can do to it ----------------------------------------------------

function burst(pet, kind, n) {
  const b = pet.box
  const cx = b ? b.x + b.w / 2 : pet.x
  const top = b ? b.y : pet.y - 12
  for (let i = 0; i < n; i++)
    pet.fx.push({ kind, x: cx + between(-6, 6), y: top + between(-2, 4), t: -i * 0.15, life: 1.2, vx: between(-4, 4) })
}

// Clicked or tapped the pet.
export function petPet(pet) {
  burst(pet, 'heart', 3)
  if (pet.state === 'sleep' || pet.state === 'jump') return // a sleepy purr
  pet.plan = []
  setState(pet, 'happy', 1.6)
}

// Clicked somewhere in the room: come over (unless it's study time).
export function callPet(pet, x, y, env) {
  if (env.activity === 'study') return false
  const sp = SPECIES[pet.species]
  const surface = surfaceAt(x, y, sp.surfaces) ?? pet.surface
  const then = [{ kind: 'do', state: 'hop', dur: 0.5 }, { kind: 'do', state: 'idle', dur: between(1.5, 3) }]
  const wake = pet.state === 'sleep' ? [{ kind: 'do', state: 'stretch', dur: 1 }] : []
  if (pet.state === 'jump') {
    // Finish the jump first; route from where it lands.
    const landing = { ...pet, surface: pet.jump.surface, x: pet.jump.x1 }
    if (planTo(landing, surface, x, then)) pet.plan = landing.plan
    return true
  }
  if (!planTo(pet, surface, x, then)) return false
  pet.plan = [...wake, ...pet.plan]
  pet.napping = false
  next(pet, env)
  return true
}

// ---- Every frame ---------------------------------------------------------------------

export function updatePet(pet, dt, env) {
  pet.stateT += dt

  // Effects drift up and fade.
  for (const f of pet.fx) { f.t += dt; f.y -= dt * 10; f.x += f.vx * dt }
  pet.fx = pet.fx.filter(f => f.t < f.life)

  // Blinking.
  pet.blinking = Math.max(0, pet.blinking - dt)
  if ((pet.blinkT -= dt) <= 0) { pet.blinking = 0.15; pet.blinkT = between(2, 5) }

  // A finished session: celebrate!
  if (pet.seen === undefined) pet.seen = env.celebrateKey
  else if (env.celebrateKey > pet.seen) {
    pet.seen = env.celebrateKey
    const party = { kind: 'do', state: 'celebrate', dur: 2.2 }
    if (pet.state === 'jump') pet.plan = [party]
    else { pet.plan = []; pet.napping = false; startStep(pet, party, env) }
    burst(pet, 'spark', 6)
  }

  // What you're doing changed: wake up, or head to bed.
  if (env.activity !== pet.activity) {
    const first = pet.activity === null
    pet.activity = env.activity
    if (pet.state !== 'jump' && pet.state !== 'celebrate') {
      if (pet.state === 'sleep' && env.activity !== 'study') {
        pet.napping = false
        pet.plan = []
        if (first) setState(pet, 'idle', 1)
        else setState(pet, 'stretch', 1.4)
      } else if (env.activity === 'study' && pet.state !== 'sleep') {
        pet.plan = []
        next(pet, env)
      }
    }
  }

  switch (pet.state) {
    case 'walk': {
      const step = SPECIES[pet.species].speed * dt
      const dx = pet.target - pet.x
      pet.dir = Math.sign(dx) || pet.dir
      if (Math.abs(dx) <= step) { pet.x = pet.target; next(pet, env) }
      else { pet.x += Math.sign(dx) * step; pet.walked += step }
      break
    }
    case 'jump': {
      const j = pet.jump
      const k = Math.min(1, pet.stateT / j.dur)
      pet.x = j.x0 + (j.x1 - j.x0) * k
      pet.y = j.y0 + (j.y1 - j.y0) * k - j.height * 4 * k * (1 - k)
      if (k >= 1) {
        pet.surface = j.surface
        pet.x = j.x1
        pet.y = j.y1
        pet.jump = null
        next(pet, env)
      }
      break
    }
    case 'sleep':
      if ((pet.zT -= dt) <= 0) {
        pet.zT = 1.6
        const b = pet.box
        if (b) pet.fx.push({ kind: 'z', x: b.x + b.w * (pet.dir > 0 ? 0.8 : 0.2), y: b.y, t: 0, life: 2.2, vx: 2 * pet.dir })
      }
      if (pet.napping && pet.stateT >= pet.until) {
        pet.napping = false
        setState(pet, 'stretch', 1.2)
      }
      break
    default:
      // Sitting still: look at the cursor on breaks.
      if (pet.state === 'idle' && env.activity === 'break' && env.pointer && env.now - env.pointer.t < 2.5)
        pet.dir = Math.sign(env.pointer.x - pet.x) || pet.dir
      if (pet.stateT >= pet.until) next(pet, env)
  }
}

// Which sprite to show right now.
export function poseOf(pet, t) {
  const look = pet.blinking > 0 ? 'blink' : 'open'
  switch (pet.state) {
    case 'walk': return { pose: 'stand', frame: Math.floor(pet.walked / 3) % 2, look }
    case 'jump': return { pose: 'stand', frame: 1, look: 'open' }
    case 'sleep': {
      const inBed = atBed(pet)
      const dy = inBed && pet.species === 'hamster' ? -4 : inBed && pet.species === 'dog' ? -2 : 0
      return { pose: 'sleep', frame: Math.floor(t / 1.3) % 2, look: 'closed', dy }
    }
    case 'stretch': return { pose: 'stretch', look: 'closed' }
    case 'happy': return { pose: 'sit', look: 'happy' }
    case 'celebrate': return { pose: 'sit', look: 'joy', dy: -Math.round(Math.abs(Math.sin(pet.stateT * 7)) * 5) }
    case 'hop': return { pose: 'stand', frame: 1, look: 'open', dy: -Math.round(Math.sin(Math.min(1, pet.stateT / 0.5) * Math.PI) * 6) }
    case 'bop': return { pose: 'sit', look: 'happy', dx: Math.sin(t * 6) > 0 ? 1 : 0 }
    case 'wheel': return { pose: 'stand', frame: Math.floor(t * 12) % 2, look: 'open', dy: -2 }
    default: return { pose: 'sit', frame: Math.floor(t / 0.9) % 2, look }
  }
}
