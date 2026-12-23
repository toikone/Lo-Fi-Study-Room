// One Web Audio context for the whole app (chime and ambient sounds).
// Browsers only allow sound after the person has clicked or pressed a key,
// so unlockAudio() is called from those events.

let ctx = null

export function audioContext() {
  return ctx
}

export function unlockAudio() {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') ctx.resume()
  } catch {
    // No audio available; everything else still works silently.
  }
  return ctx
}
