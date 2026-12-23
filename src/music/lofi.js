// The radio's built-in tape: lo-fi hip hop, made up as it plays.
//
// Every track picks a key, a tempo, a swing and a jazzy chord progression,
// then plays it for a few minutes with an electric piano, a bass, dusty
// drums and now and then a melody, over vinyl crackle, with the slight
// pitch wobble of an old tape. Then the next track starts, different again.
//
// Notes are scheduled a little ahead of time with Web Audio (a "lookahead
// scheduler"), so timing stays tight even when the page is busy.

const LOOKAHEAD = 0.6 // seconds of music scheduled ahead
const TICK = 100 // ms between scheduling passes

const mtof = m => 440 * 2 ** ((m - 69) / 12)
const between = (a, b) => a + Math.random() * (b - a)
const pick = list => list[Math.floor(Math.random() * list.length)]
const chance = p => Math.random() < p

const CHORDS = {
  maj9: [0, 4, 7, 11, 14],
  m9: [0, 3, 7, 10, 14],
  m11: [0, 3, 7, 10, 17],
  m7: [0, 3, 7, 10],
  d13: [0, 4, 10, 14, 21],
  d9: [0, 4, 10, 14],
}

// [semitones above the key, chord]; one chord a bar (two when there are only two).
const PROGRESSIONS = [
  [[2, 'm9'], [7, 'd13'], [0, 'maj9'], [9, 'm9']], // ii V I vi
  [[0, 'maj9'], [9, 'm9'], [2, 'm9'], [7, 'd13']], // I vi ii V
  [[5, 'maj9'], [4, 'm7'], [2, 'm9'], [0, 'maj9']], // IV iii ii I
  [[9, 'm9'], [5, 'maj9'], [0, 'maj9'], [7, 'd9']], // vi IV I V
  [[2, 'm11'], [7, 'd13'], [4, 'm7'], [9, 'm9']], // ii V iii vi
  [[5, 'maj9'], [7, 'd13'], [4, 'm7'], [9, 'm9']], // IV V iii vi
  [[0, 'maj9'], [5, 'maj9']], // I IV, slow
  [[9, 'm11'], [2, 'm9']], // vi ii, slow
]

const KICKS = [[0, 10], [0, 7, 10], [0, 3, 10], [0, 10, 11], [0, 6, 10]]
const PENTATONIC = [0, 2, 4, 7, 9]

const FIRST = ['Rainy', 'Midnight', 'Sleepy', 'Velvet', 'Paper', 'Quiet', 'Warm', 'Late', 'Soft', 'Lazy', 'Golden', 'Foggy', 'Slow', 'Dusty', 'Faded']
const SECOND = ['Window', 'Tea', 'Notes', 'Streetlights', 'Pages', 'Blanket', 'Lamp', 'Sunday', 'Pencils', 'Cassette', 'Clouds', 'Morning', 'Rooftops', 'Letters', 'Daydream']

export function createLofi(ctx, out) {
  const gain = v => { const g = ctx.createGain(); g.gain.value = v; return g }
  function biquad(type, f, Q = 0.7) {
    const b = ctx.createBiquadFilter()
    b.type = type
    b.frequency.value = f
    b.Q.value = Q
    return b
  }

  // ---- The sound of the tape -------------------------------------------------------
  const input = gain(1)
  const shaper = ctx.createWaveShaper()
  shaper.curve = Float32Array.from({ length: 1024 }, (_, i) => Math.tanh(2 * (i / 511.5 - 1)) / Math.tanh(2))
  const tone = biquad('lowpass', 4200, 0.5) // the muffled, warm top end
  const volume = gain(0)
  input.connect(shaper).connect(tone).connect(biquad('highpass', 45)).connect(volume).connect(out)

  const reverb = ctx.createConvolver()
  const ir = ctx.createBuffer(2, Math.round(ctx.sampleRate * 1.4), ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch)
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.35))
  }
  reverb.buffer = ir
  const send = gain(1)
  send.connect(reverb).connect(gain(0.25)).connect(tone)

  // Keys wobble in volume (tremolo); everything wobbles a little in pitch.
  const keys = gain(1)
  const trem = gain(0.9)
  keys.connect(trem).connect(input)
  keys.connect(send)
  const lfo = (freq, depth, target) => {
    const o = ctx.createOscillator()
    o.frequency.value = freq
    o.connect(gain(depth)).connect(target)
    o.start()
  }
  lfo(4.2, 0.1, trem.gain)
  const pitch = gain(1) // sum of wow and flutter, in cents, fed to every oscillator's detune
  lfo(0.45, 7, pitch)
  lfo(6.3, 1.5, pitch)

  const drums = gain(1)
  drums.connect(biquad('lowpass', 6000)).connect(input)

  // White noise for drums, and a vinyl loop: hiss, crackle, the odd pop.
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  noise.getChannelData(0).forEach((_, i, d) => { d[i] = Math.random() * 2 - 1 })
  const vinyl = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate)
  {
    const d = vinyl.getChannelData(0)
    let lp = 0
    for (let i = 0; i < d.length; i++) { lp = lp * 0.8 + (Math.random() * 2 - 1) * 0.2; d[i] = lp * 0.03 }
    for (let n = 0; n < 60; n++) {
      const at = Math.floor(Math.random() * d.length), len = 4 + Math.floor(Math.random() * 30)
      const amp = chance(0.1) ? between(0.3, 0.5) : between(0.04, 0.15)
      for (let i = 0; i < len; i++) d[(at + i) % d.length] += amp * (Math.random() * 2 - 1) * Math.exp(-i / (len / 4))
    }
  }
  const crackle = ctx.createBufferSource()
  crackle.buffer = vinyl
  crackle.loop = true
  crackle.connect(gain(0.6)).connect(tone)
  crackle.start()

  // ---- Instruments ---------------------------------------------------------------------
  const osc = (type, freq) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; return o }
  const wobble = (...oscs) => {
    for (const o of oscs) pitch.connect(o.detune)
    oscs[0].onended = () => { for (const o of oscs) { try { pitch.disconnect(o.detune) } catch { /* already gone */ } } }
  }

  // Electric piano: FM synthesis (a sine bending another sine) gives the bell-like attack.
  function epiano(note, t, dur, vel, { bright = 1, dest = keys } = {}) {
    const f = mtof(note)
    const car = osc('sine', f), mod = osc('sine', f), tine = osc('sine', f * 7)
    const modAmt = gain(0), tineAmt = gain(0), amp = gain(0)
    mod.connect(modAmt).connect(car.frequency)
    tine.connect(tineAmt).connect(car.frequency)
    modAmt.gain.setValueAtTime(f * 1.5 * vel * bright, t)
    modAmt.gain.exponentialRampToValueAtTime(f * 0.08 + 0.01, t + 0.9)
    tineAmt.gain.setValueAtTime(f * 0.5 * vel, t)
    tineAmt.gain.exponentialRampToValueAtTime(0.01, t + 0.06)
    amp.gain.setValueAtTime(0, t)
    amp.gain.linearRampToValueAtTime(vel * 0.15, t + 0.006)
    amp.gain.setTargetAtTime(vel * 0.06, t + 0.01, 0.6)
    amp.gain.setTargetAtTime(0, t + dur, 0.2)
    car.connect(amp).connect(dest)
    wobble(car, mod)
    const end = t + dur + 0.8
    for (const o of [car, mod]) { o.start(t); o.stop(end) }
    tine.start(t)
    tine.stop(t + 0.08)
  }

  function bass(note, t, dur, vel) {
    const f = mtof(note)
    const a = osc('triangle', f), b = osc('sine', f)
    const lp = biquad('lowpass', 420), amp = gain(0)
    a.connect(lp); b.connect(lp)
    lp.connect(amp).connect(input)
    amp.gain.setValueAtTime(0, t)
    amp.gain.linearRampToValueAtTime(vel * 0.32, t + 0.015)
    amp.gain.setTargetAtTime(vel * 0.22, t + 0.02, 0.3)
    amp.gain.setTargetAtTime(0, t + dur, 0.05)
    wobble(a, b)
    for (const o of [a, b]) { o.start(t); o.stop(t + dur + 0.4) }
  }

  function kick(t, vel) {
    const o = osc('sine', 120), amp = gain(0)
    o.frequency.setValueAtTime(120, t)
    o.frequency.exponentialRampToValueAtTime(44, t + 0.12)
    amp.gain.setValueAtTime(vel * 0.85, t)
    amp.gain.exponentialRampToValueAtTime(0.001, t + 0.45)
    o.connect(amp).connect(drums)
    o.start(t)
    o.stop(t + 0.5)
  }

  function hiss(t, vel, decay, type, f, Q, dest = drums) {
    const src = ctx.createBufferSource()
    src.buffer = noise
    const amp = gain(0)
    src.connect(biquad(type, f, Q)).connect(amp).connect(dest)
    amp.gain.setValueAtTime(vel, t)
    amp.gain.exponentialRampToValueAtTime(0.001, t + decay)
    src.start(t, Math.random() * 0.5)
    src.stop(t + decay + 0.05)
  }

  function snare(t, vel) {
    hiss(t, vel * 0.3, 0.2, 'bandpass', 1800, 0.8)
    const o = osc('triangle', 190), amp = gain(0)
    amp.gain.setValueAtTime(vel * 0.15, t)
    amp.gain.exponentialRampToValueAtTime(0.001, t + 0.08)
    o.connect(amp).connect(drums)
    o.start(t)
    o.stop(t + 0.1)
  }

  const hat = (t, vel, open) => hiss(t, vel * 0.18, open ? 0.25 : 0.045, 'highpass', 4800, 0.7)

  // ---- Tracks --------------------------------------------------------------------------
  let track = null, number = 0
  let step = 0, bar = 0, base = 0, melodyAt = 0
  let playing = false, level = 0.3, timer = null
  const listeners = new Set()

  const info = () => ({ playing, number, title: track?.title ?? '', bpm: track?.bpm ?? 0 })
  const emit = () => { for (const fn of listeners) fn(info()) }

  function newTrack() {
    number++
    const prog = pick(PROGRESSIONS)
    let title
    do title = `${pick(FIRST)} ${pick(SECOND)}`
    while (title === track?.title)
    track = {
      title, prog,
      key: 48 + Math.floor(Math.random() * 8),
      bpm: Math.round(between(70, 86)),
      swing: between(0.18, 0.32),
      kick: pick(KICKS),
      bars: pick([32, 40, 48]),
      perChord: prog.length === 2 ? 2 : 1,
    }
    step = 0
    bar = 0
    melodyAt = 2
    emit()
  }

  // Intro and outro are just keys; every 16 bars the drums drop out for two.
  function section() {
    if (bar < 2) return 'intro'
    if (bar >= track.bars - 2) return 'outro'
    if (bar % 16 >= 14) return 'break'
    return 'full'
  }

  const chordAt = b => track.prog[Math.floor(b / track.perChord) % track.prog.length]

  function voicing([root, quality]) {
    return CHORDS[quality]
      .map(i => {
        let n = track.key + 12 + root + i
        while (n > 74) n -= 12
        while (n < 52) n += 12
        return n
      })
      .sort((a, b) => a - b)
  }

  function playStep(t) {
    const s16 = 60 / track.bpm / 4
    const sec = section()
    const drumsIn = sec === 'full'
    const chord = chordAt(bar)
    const root = track.key + chord[0]

    // Chords: struck at the top of each bar, sometimes again on the "and" of 3.
    if (step === 0 || (step === 10 && sec !== 'outro' && chance(0.3))) {
      const notes = voicing(chord)
      const again = step === 10
      const dur = again ? s16 * 6 : s16 * (sec === 'outro' && bar === track.bars - 1 ? 32 : 16)
      const strum = between(0.008, 0.02)
      notes.forEach((n, i) => epiano(n, t + i * strum, dur, between(0.45, 0.7) * (again ? 0.6 : 1)))
    }

    // Bass.
    if (sec === 'full' || sec === 'break') {
      let b = root - 12
      while (b > 50) b -= 12
      while (b < 36) b += 12
      if (step === 0) bass(b, t, s16 * 6, 0.9)
      else if (step === 10 && chance(0.6)) bass(chance(0.7) ? b : b + 7, t, s16 * 3, 0.7)
      else if (step === 14 && chance(0.25)) bass(track.key + chordAt(bar + 1)[0] - 13, t, s16 * 2, 0.6)
    }

    // Drums, laid back a hair behind the beat.
    if (drumsIn) {
      if (track.kick.includes(step) || (step === 11 && chance(0.15))) kick(t, step === 0 ? 1 : 0.8)
      if (step === 4 || step === 12) snare(t + 0.012, between(0.7, 0.9))
      else if ((step === 7 || step === 15) && chance(0.15)) snare(t + 0.01, 0.2)
      if (step % 2 === 0) {
        if (step === 14 && chance(0.15)) hat(t, 0.5, true)
        else hat(t, (step % 4 === 0 ? 0.55 : 0.4) * between(0.7, 1.1), false)
      } else if (chance(0.12)) hat(t, 0.2, false)
    }

    // A melody in the second half of each 16 bars, and in the breaks.
    if ((sec === 'full' && bar % 16 >= 8) || sec === 'break') {
      if (step % 2 === 0 && chance(0.28)) {
        melodyAt = Math.max(0, Math.min(9, melodyAt + pick([-2, -1, -1, 0, 1, 1, 2])))
        const note = track.key + 24 + 12 * Math.floor(melodyAt / 5) + PENTATONIC[melodyAt % 5]
        epiano(note, t, s16 * pick([2, 3, 4, 6]), between(0.35, 0.55), { bright: 0.5, dest: send })
        epiano(note, t, s16 * 2, between(0.2, 0.3), { bright: 0.5 })
      }
    }
  }

  // Schedule everything that starts before `until` (seconds on the audio clock).
  function schedule(until) {
    while (base < until) {
      const s16 = 60 / track.bpm / 4
      playStep(base + (step % 2 ? track.swing * s16 : 0))
      base += s16
      if (++step === 16) {
        step = 0
        if (++bar >= track.bars) {
          base += 1.5 // a breath of crackle between tracks
          newTrack()
        }
      }
    }
  }

  const tick = () => schedule(ctx.currentTime + LOOKAHEAD)

  return {
    play() {
      if (playing) return
      playing = true
      if (!track) newTrack()
      base = ctx.currentTime + 0.1
      volume.gain.setTargetAtTime(level, ctx.currentTime, 0.05)
      tick()
      timer = setInterval(tick, TICK)
      emit()
    },
    pause() {
      if (!playing) return
      playing = false
      clearInterval(timer)
      volume.gain.setTargetAtTime(0, ctx.currentTime, 0.08)
      emit()
    },
    next() {
      newTrack()
      if (!playing) return
      const now = ctx.currentTime
      volume.gain.setTargetAtTime(0, now, 0.05)
      volume.gain.setTargetAtTime(level, now + 0.5, 0.1)
      base = now + 0.6
    },
    setVolume(v) {
      level = (v / 100) ** 2 * 0.9
      if (playing) volume.gain.setTargetAtTime(level, ctx.currentTime, 0.1)
    },
    subscribe(fn) {
      listeners.add(fn)
      fn(info())
      return () => listeners.delete(fn)
    },
    // For tests: start a track and schedule `seconds` of it (e.g. in an OfflineAudioContext).
    renderAhead(seconds) {
      if (!track) newTrack()
      volume.gain.value = level
      schedule(seconds)
    },
  }
}
