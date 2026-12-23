# Lo-Fi Study Room

A cozy pixel-art study room in the browser: a focus timer, ambient sounds, music from Spotify, and a pet that keeps you company while you work.

## Run it

```bash
npm install
npm run dev      # local dev server
npm run build    # production build in dist/
```

## How it's built

- **React + Vite**, plain JavaScript, no backend.
- The room fills the whole screen and *is* the interface: there are no panels or toolbars.
- It's drawn in code (the furnished scene is 320×180 room pixels) and scaled up with crisp pixels (`image-rendering: pixelated`).
  - `src/room/Room.jsx` fits the room to any screen: the full height always shows, wide screens see more wall and floor at the sides, and narrow screens get a slice they can drag across. It also lays real, keyboard-focusable buttons over the things you can click.
  - `src/room/scene.js` builds the static layers: the sky behind the window, and the room in front of it (the glass is a hole). It also lists where the clickable things are (`HOTSPOTS`).
  - `src/room/effects.js` draws everything that moves each frame: rain, lamp flicker, steam, the clock, the sleeping pet, the hover arrow.
  - `src/room/draw.js` holds the pixel helpers (rects, lines, polygons, sprites from text grids).
  - `src/room/palette.js` holds every colour in one place.
- `src/timer/useTimer.js` is the focus timer. It stores an end time instead of counting ticks, so it stays accurate in a background tab, and saves itself to the browser so a reload carries on. `src/timer/chime.js` makes the end-of-session chime with Web Audio.
- `src/ui/Popover.jsx` is the small pixel panel that opens beside a thing you click; `src/ui/TimerControls.jsx` is what the clock opens.

## Using the room

| Thing in the room | What it does |
|---|---|
| Wall clock | The timer. Shows the time left, pink for focus and mint for breaks, with lights for sessions done; blinks while paused. Click it to start, skip or change session lengths. |
| Window | Click it to set how hard it rains. Ambient sounds come in step 4. |
| Radio | Music, coming in step 6. |

Hover (or tab to) anything clickable to see its name. Panels close with Esc, the × button, or a click on the room. A one-time tip points first-time visitors at the clock.

## The timer

- Focus 25 min, short break 5 min, and a long 15-min break after every 4 focus sessions. All three lengths can be changed.
- A finished focus session rolls straight into its break; the next focus waits for you.
- The sky tells the time: focus drifts from deep night to pink pre-dawn, breaks bring the sunrise and morning, and the next focus brings the night back.
- The wall clock and the browser tab show the time left. <kbd>Space</kbd> starts and pauses.

## Roadmap

- [x] **1. Room:** React + Vite set up; room drawn with animated rain, lamp, steam and a sleeping cat; rain slider
- [x] **2. Timer:** focus/break cycles; the sky shifts as a session runs; the wall clock shows the time left
- [x] **Full-screen room:** the room fills the screen and its objects are the controls (clock = timer, window = rain, radio = music)
- [ ] **3. Pets:** cat, dog and hamster as swappable characters with six moods; they roam the floor, desk, sill and shelf on their own
- [ ] **4. Sounds:** ambient mixer (rain, café, fire, thunder, wind) with presets
- [ ] **5. Progress:** heart meter, unlocks (accessories and room items), streaks, daily gifts
- [ ] **6. Music:** the radio as a Spotify player; paste or drop links to make cassettes; queue; focus and break tapes
- [ ] **7. Ship it:** save to the browser, installable app, deploy
- [ ] **8. Later:** optional accounts and sync across devices
