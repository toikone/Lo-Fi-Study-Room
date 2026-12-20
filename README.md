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
- The room is drawn in code on a 320×180 canvas and scaled up with crisp pixels (`image-rendering: pixelated`).
  - `src/room/scene.js` builds the static layers once: the sky behind the window, and the room in front of it (the glass is a hole).
  - `src/room/effects.js` draws everything that moves each frame: rain, lamp flicker, steam, the clock, the sleeping pet.
  - `src/room/draw.js` holds the pixel helpers (rects, lines, polygons, sprites from text grids).
  - `src/room/palette.js` holds every colour in one place.
- `src/ui/` holds the framed pixel panels under the room.

## Roadmap

- [x] **1. Room:** React + Vite set up; room drawn with animated rain, lamp, steam and a sleeping cat; rain slider
- [ ] **2. Timer:** focus/break cycles; the sky shifts as a session runs; the wall clock shows the time left
- [ ] **3. Pets:** cat, dog and hamster as swappable characters with six moods; they roam the floor, desk, sill and shelf on their own
- [ ] **4. Sounds:** ambient mixer (rain, café, fire, thunder, wind) with presets
- [ ] **5. Progress:** heart meter, unlocks (accessories and room items), streaks, daily gifts
- [ ] **6. Music:** the radio as a Spotify player; paste or drop links to make cassettes; queue; focus and break tapes
- [ ] **7. Ship it:** save to the browser, installable app, deploy
- [ ] **8. Later:** optional accounts and sync across devices
