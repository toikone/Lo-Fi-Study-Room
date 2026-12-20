// A soft two-note chime made with Web Audio, so there's no sound file to load.
// Browsers only allow audio after the person has clicked something, so
// unlockAudio() is called from the Start button.

let ctx

export function unlockAudio() {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') ctx.resume()
  } catch {
    // No audio available; the timer still works silently.
  }
}

// rising = true for "break time" (going up), false for "back to focus".
export function chime(rising = true) {
  if (!ctx) return
  const notes = rising ? [659.25, 987.77] : [987.77, 659.25]
  notes.forEach((freq, i) => {
    const t = ctx.currentTime + i * 0.22
    for (const [type, level] of [['sine', 0.16], ['triangle', 0.04]]) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = type
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(level, t + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.4)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 1.5)
    }
  })
}
