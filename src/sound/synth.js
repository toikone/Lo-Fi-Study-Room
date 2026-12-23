// Ambient sounds, made in code: no audio files to download or license.
//
// Each loop is rendered once, offline, the first time it's needed:
//   1. an OfflineAudioContext runs noise and oscillators through filters
//      whose settings drift over time (so it breathes instead of droning),
//   2. the end of the recording is crossfaded into its start, so it loops
//      without a click,
//   3. short events (raindrops, crackles, cup clinks) are added straight
//      into the samples, wrapping around the end so the loop stays seamless,
//   4. it's normalised so every sound is about as loud at the same slider.

export const RATE = 22050 // plenty for ambience, and half the work of 44.1k

const between = (a, b) => a + Math.random() * (b - a)

// ---- Building blocks ---------------------------------------------------------------

function noise(ctx, seconds, kind = 'white') {
  const buf = ctx.createBuffer(1, Math.ceil(seconds * ctx.sampleRate), ctx.sampleRate)
  const d = buf.getChannelData(0)
  let b0 = 0, b1 = 0, b2 = 0, last = 0
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1
    if (kind === 'white') d[i] = w
    else if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5 }
    else { // pink (Paul Kellet's economy filter)
      b0 = 0.99765 * b0 + w * 0.099046
      b1 = 0.963 * b1 + w * 0.2965164
      b2 = 0.57 * b2 + w * 1.0526913
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2
    }
  }
  const src = ctx.createBufferSource()
  src.buffer = buf
  src.start()
  return src
}

function filter(ctx, type, frequency, Q = 0.7) {
  const f = ctx.createBiquadFilter()
  f.type = type
  f.frequency.value = frequency
  f.Q.value = Q
  return f
}

function gain(ctx, value) {
  const g = ctx.createGain()
  g.gain.value = value
  return g
}

// Let a parameter drift between min and max, a new target every few seconds.
function drift(param, seconds, min, max, step = [0.6, 2]) {
  let t = 0
  param.setValueAtTime(between(min, max), 0)
  while (t < seconds) {
    t += between(step[0], step[1])
    param.linearRampToValueAtTime(between(min, max), t)
  }
}

// Render, then crossfade the tail into the head so the loop is seamless.
async function renderLoop(seconds, build, { warm = 0.5, fade = 1.5 } = {}) {
  const total = warm + seconds + fade
  const ctx = new OfflineAudioContext(1, Math.ceil(total * RATE), RATE)
  build(ctx, total)
  const src = (await ctx.startRendering()).getChannelData(0)
  const L = Math.round(seconds * RATE), X = Math.round(fade * RATE), W = Math.round(warm * RATE)
  const out = src.slice(W, W + L)
  for (let i = 0; i < X; i++) {
    const k = i / X
    out[i] = src[W + i] * Math.sqrt(k) + src[W + L + i] * Math.sqrt(1 - k)
  }
  return out
}

// Add a short sound into a looping buffer at sample `at`, wrapping round the end.
function addAt(out, at, length, sample) {
  for (let i = 0; i < length; i++) out[(at + i) % out.length] += sample(i)
}

function scatter(out, count, add) {
  for (let n = 0; n < count; n++) add(Math.floor(Math.random() * out.length))
}

// A drop on glass, a cup on a saucer: decaying sines.
function ping(out, at, freqs, amp, decay) {
  const n = Math.round(decay * 6 * RATE)
  addAt(out, at, n, i => {
    const t = i / RATE
    let s = 0
    for (const f of freqs) s += Math.sin(2 * Math.PI * f * t)
    return (amp * s * Math.exp(-t / decay)) / freqs.length
  })
}

// A crackle: a tiny burst of noise.
function click(out, at, amp, ms) {
  const n = Math.max(2, Math.round((ms / 1000) * RATE))
  let prev = 0
  addAt(out, at, n, i => {
    prev = prev * 0.65 + (Math.random() * 2 - 1) * 0.35
    return amp * prev * Math.exp(-i / (n / 3))
  })
}

function normalise(out, rms, peak = 0.95) {
  let sum = 0, max = 0
  for (const v of out) { sum += v * v; max = Math.max(max, Math.abs(v)) }
  const scale = Math.min(rms / Math.sqrt(sum / out.length || 1), peak / (max || 1))
  for (let i = 0; i < out.length; i++) out[i] *= scale
  return out
}

// ---- The sounds --------------------------------------------------------------------

// Rain on the window: a soft hiss, a low body, and drops tapping the glass.
export async function rain() {
  const S = 16
  const out = await renderLoop(S, (ctx, T) => {
    const hiss = gain(ctx, 0.35)
    noise(ctx, T, 'pink').connect(filter(ctx, 'highpass', 600)).connect(filter(ctx, 'lowpass', 4800)).connect(hiss).connect(ctx.destination)
    drift(hiss.gain, T, 0.26, 0.42)
    const body = gain(ctx, 0.5)
    noise(ctx, T, 'brown').connect(filter(ctx, 'lowpass', 700, 0.5)).connect(body).connect(ctx.destination)
    drift(body.gain, T, 0.35, 0.6, [1, 3])
  })
  normalise(out, 0.1)
  scatter(out, S * 30, at => ping(out, at, [between(1800, 4800)], between(0.01, 0.05), between(0.004, 0.012)))
  return normalise(out, 0.12)
}

// Wind outside: low gusts sweeping up and down, and a faint whistle.
export async function wind() {
  return normalise(await renderLoop(20, (ctx, T) => {
    for (let layer = 0; layer < 2; layer++) {
      const band = filter(ctx, 'bandpass', 400, 0.9)
      const g = gain(ctx, 0.5)
      noise(ctx, T, 'brown').connect(band).connect(g).connect(ctx.destination)
      drift(band.frequency, T, 220, 760, [1.5, 4])
      drift(g.gain, T, 0.1, 1, [1, 3.5])
    }
    const whistle = filter(ctx, 'bandpass', 800, 14)
    const wg = gain(ctx, 0.1)
    noise(ctx, T, 'pink').connect(whistle).connect(wg).connect(ctx.destination)
    drift(whistle.frequency, T, 520, 1100, [2, 5])
    drift(wg.gain, T, 0, 0.35, [1.5, 4])
  }, { fade: 3 }), 0.1)
}

// A wood fire: a low roar, a little hiss, crackles and the odd pop.
export async function fire() {
  const S = 14
  const out = await renderLoop(S, (ctx, T) => {
    const roar = gain(ctx, 0.8)
    noise(ctx, T, 'brown').connect(filter(ctx, 'lowpass', 240)).connect(roar).connect(ctx.destination)
    drift(roar.gain, T, 0.5, 1, [0.4, 1.5])
    const hiss = gain(ctx, 0.02)
    noise(ctx, T).connect(filter(ctx, 'highpass', 2800)).connect(hiss).connect(ctx.destination)
    drift(hiss.gain, T, 0.005, 0.03, [0.3, 1])
  })
  normalise(out, 0.06)
  // Crackles come in little clusters.
  scatter(out, S * 9, at => {
    const n = 1 + Math.floor(Math.random() * 4)
    for (let k = 0; k < n; k++) click(out, at + Math.floor(Math.random() * RATE * 0.04), between(0.1, 0.45), between(0.5, 3))
  })
  scatter(out, Math.round(S * 0.5), at => {
    click(out, at, between(0.4, 0.7), between(6, 14))
    ping(out, at, [between(500, 1200)], 0.12, 0.01)
  })
  return normalise(out, 0.1)
}

// Café: a murmur of voices across the room, cups and saucers, room tone.
// The voices are buzzes shaped into vowel sounds that change every syllable,
// then muffled and blurred by a small room reverb.
const VOWELS = [[730, 1090], [530, 1840], [270, 2290], [570, 840], [300, 870], [660, 1720], [440, 1020], [490, 1350]]

export async function cafe() {
  const S = 24
  const out = await renderLoop(S, (ctx, T) => {
    const room = filter(ctx, 'lowpass', 2000)
    const dry = gain(ctx, 0.55)
    const verb = ctx.createConvolver()
    const ir = ctx.createBuffer(1, Math.round(RATE * 1.4), RATE)
    const d = ir.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (RATE * 0.35))
    verb.buffer = ir
    const wet = gain(ctx, 0.7)
    room.connect(dry).connect(ctx.destination)
    room.connect(verb).connect(wet).connect(ctx.destination)

    for (let v = 0; v < 9; v++) {
      const base = Math.random() < 0.5 ? between(95, 135) : between(175, 240)
      const osc = ctx.createOscillator()
      osc.type = 'sawtooth'
      const f1 = filter(ctx, 'bandpass', 500, 6)
      const f2 = filter(ctx, 'bandpass', 1500, 9)
      const f2g = gain(ctx, 0.6)
      const level = gain(ctx, 0)
      osc.connect(f1).connect(level)
      osc.connect(f2).connect(f2g).connect(level)
      level.connect(room)
      const loud = between(0.25, 1)
      let t = between(0, 3)
      while (t < T) {
        const phraseEnd = t + between(1, 4)
        while (t < phraseEnd) {
          const syl = between(0.09, 0.24)
          const [a, b] = VOWELS[Math.floor(Math.random() * VOWELS.length)]
          f1.frequency.setTargetAtTime(a * between(0.9, 1.1), t, 0.02)
          f2.frequency.setTargetAtTime(b * between(0.9, 1.1), t, 0.02)
          osc.frequency.setTargetAtTime(base * between(0.85, 1.2), t, 0.05)
          level.gain.setTargetAtTime(loud * between(0.5, 1), t, 0.02)
          level.gain.setTargetAtTime(loud * 0.08, t + syl * 0.7, 0.03)
          t += syl
        }
        level.gain.setTargetAtTime(0, t, 0.05)
        t += between(0.4, 3)
      }
      osc.start()
    }
    const tone = gain(ctx, 0.25)
    noise(ctx, T, 'pink').connect(filter(ctx, 'lowpass', 450)).connect(tone).connect(ctx.destination)
  })
  normalise(out, 0.07)
  scatter(out, Math.round(S / 3.5), at => {
    const f = between(1900, 2600)
    ping(out, at, [f, f * 2.37, f * 3.91], between(0.06, 0.14), between(0.08, 0.2))
  })
  return normalise(out, 0.08)
}

// One roll of thunder (not a loop). near = a sharp crack first, then rumble;
// far = a slow, low rumble.
export async function thunder(near) {
  const S = 9
  const ctx = new OfflineAudioContext(1, S * RATE, RATE)
  const low = filter(ctx, 'lowpass', near ? 1600 : 500, 0.5)
  low.frequency.setValueAtTime(near ? 1600 : 500, 0)
  low.frequency.exponentialRampToValueAtTime(90, near ? 2.5 : 4)
  const env = gain(ctx, 0)
  noise(ctx, S, 'brown').connect(low).connect(env).connect(ctx.destination)
  const attack = near ? 0.04 : between(0.4, 0.9)
  env.gain.setValueAtTime(0, 0)
  env.gain.linearRampToValueAtTime(1, attack)
  let t = attack, level = 1
  while (t < 4.5) {
    t += between(0.25, 0.9)
    level *= between(0.6, 1.05)
    env.gain.setTargetAtTime(Math.min(1, level), t, 0.15)
  }
  env.gain.setTargetAtTime(0, t, 1.1)
  if (near) {
    const crack = gain(ctx, 0)
    noise(ctx, 1).connect(filter(ctx, 'highpass', 900)).connect(crack).connect(ctx.destination)
    crack.gain.setValueAtTime(0, 0)
    crack.gain.linearRampToValueAtTime(0.5, 0.01)
    crack.gain.exponentialRampToValueAtTime(0.001, 0.5)
  }
  const out = (await ctx.startRendering()).getChannelData(0).slice()
  const tail = Math.round(RATE * 0.5)
  for (let i = 0; i < tail; i++) out[out.length - 1 - i] *= i / tail
  return normalise(out, 0.25, 0.9)
}
