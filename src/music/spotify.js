// Spotify cassettes: links you paste become things the radio can play,
// through Spotify's own embedded player (its iFrame API). No account or
// app key is needed: people signed in to Spotify in the browser hear whole
// songs, everyone else hears 30-second previews.
//
// There is one player for the whole app. It lives in a fixed box on the
// page that the radio panel lays over its own slot while it's open, and
// tucks away off-screen otherwise, so the music keeps going when the panel
// closes.

const SCRIPT = 'https://open.spotify.com/embed/iframe-api/v1'
const TYPES = ['track', 'album', 'playlist', 'episode', 'show', 'artist']
export const TYPE_LABELS = { track: 'Song', album: 'Album', playlist: 'Playlist', episode: 'Episode', show: 'Podcast', artist: 'Artist' }

// Finds a Spotify link in some text: open.spotify.com links (also with
// intl-xx/ or embed/ in them) and spotify:type:id URIs.
// Returns { type, id, uri, url }, { error: 'short' } for a short link
// we can't open from here, or null.
export function parseSpotify(text) {
  if (!text) return null
  const kinds = TYPES.join('|')
  const m = text.match(new RegExp(`open\\.spotify\\.com/(?:intl-[a-z-]+/)?(?:embed/)?(${kinds})/([A-Za-z0-9]{22})`, 'i'))
    ?? text.match(new RegExp(`spotify:(${kinds}):([A-Za-z0-9]{22})`, 'i'))
  if (m) {
    const type = m[1].toLowerCase()
    return { type, id: m[2], uri: `spotify:${type}:${m[2]}`, url: `https://open.spotify.com/${type}/${m[2]}` }
  }
  if (/(spotify\.link|spoti\.fi)\//i.test(text)) return { error: 'short' }
  return null
}

// The name Spotify gives a link (a song or playlist title), or null.
export async function spotifyTitle(url) {
  try {
    const res = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`)
    if (!res.ok) return null
    const data = await res.json()
    return typeof data.title === 'string' && data.title.trim() ? data.title.trim().slice(0, 60) : null
  } catch {
    return null
  }
}

// ---- The player --------------------------------------------------------------------
// status: 'idle' (not needed yet) | 'loading' | 'ready' | 'blocked' (Spotify can't load here)
let state = { status: 'idle', paused: true, uri: null }
const listeners = new Set()
const set = patch => {
  state = { ...state, ...patch }
  for (const fn of listeners) fn(state)
}
export const spotifyState = () => state
export function subscribeSpotify(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

let host = null
export function spotifyHost() {
  if (!host) {
    host = document.createElement('div')
    host.className = 'spotify-host'
    host.append(document.createElement('div'))
    document.body.append(host)
    parkSpotify()
  }
  return host
}

// Off-screen while no panel shows it (inert, so Tab doesn't reach it there).
export function parkSpotify() {
  if (!host) return
  host.inert = true
  Object.assign(host.style, { left: '-10000px', top: '0px', width: '300px', clipPath: '' })
}

let apiPromise = null
function loadApi() {
  if (apiPromise) return apiPromise
  apiPromise = new Promise((resolve, reject) => {
    const before = window.onSpotifyIframeApiReady
    window.onSpotifyIframeApiReady = api => {
      before?.(api)
      resolve(api)
    }
    const s = document.createElement('script')
    s.src = SCRIPT
    s.async = true
    s.onerror = () => reject(new Error('Spotify could not load'))
    document.head.append(s)
    setTimeout(() => reject(new Error('Spotify took too long')), 15000)
  })
  apiPromise.catch(() => {
    apiPromise = null // try again next time
    set({ status: 'blocked' })
  })
  return apiPromise
}

let controller = null
let loadedUri = null
let wantPlay = false

function apply() {
  if (!controller) return
  if (wantPlay) controller.play()
  else controller.pause()
}

// Put a cassette in and play it (or just load it, with play = false).
export async function spotifyPlay(uri, play = true) {
  wantPlay = play
  set({ uri })
  if (!controller) {
    set({ status: 'loading' })
    let api
    try { api = await loadApi() } catch { return }
    if (controller) return spotifyPlay(state.uri, wantPlay)
    const el = spotifyHost().firstElementChild
    api.createController(el, { uri: state.uri, width: '100%', height: 80 }, c => {
      controller = c
      loadedUri = state.uri
      c.addListener('ready', () => {
        set({ status: 'ready' })
        apply()
      })
      c.addListener('playback_update', e => set({ paused: Boolean(e.data?.isPaused) }))
    })
    return
  }
  if (loadedUri !== uri) {
    loadedUri = uri
    controller.loadUri(uri)
    setTimeout(apply, 600) // give the new cassette a moment to load
  } else apply()
}

export function spotifyPause() {
  wantPlay = false
  controller?.pause()
}
