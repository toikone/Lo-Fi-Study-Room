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
  - `src/room/effects.js` draws everything that moves each frame: rain (slanted by the wind), lightning, the stove fire, lamp flicker, steam, the clock, the hover arrow.
  - `src/room/draw.js` holds the pixel helpers (rects, lines, polygons, sprites from text grids).
  - `src/room/palette.js` holds every colour in one place.
- `src/pets/` is the pet system:
  - `art.js` draws every animal and pose in code, adds the dark outline automatically, and caches each sprite.
  - `world.js` lists the surfaces pets can stand on (floor, chair, desk, window sill, shelf) and the spots where they can jump between them.
  - `species.js` says what makes each animal different: where it may go, where it sleeps, its favourite spots and how fast it walks.
  - `brain.js` decides what the pet does: it finds a route over the surfaces, walks and jumps along it, and reacts to the timer and to you.
  - `draw.js` draws the pet, its props (dog bed, teacup, hamster wheel), hearts, sparkles, z's and the portrait on the wall.
- `src/sound/` is the ambient sound, all made in code with Web Audio (no audio files):
  - `synth.js` renders each sound once, offline, when it's first needed: filtered noise and oscillators that drift over time, with drops, crackles and cup clinks added sample by sample. The end of each loop is crossfaded into its start so it repeats without a click.
  - `engine.js` plays the loops at your levels, rolls thunder at random (with a lightning flash for the room to draw), and mutes.
  - `useSounds.js` keeps the levels in React and in the browser, and has the ready-made mixes. `audio.js` is the one audio context the chime shares.
- `src/music/lofi.js` is the radio's built-in tape: lo-fi hip hop composed as it plays. Each track picks a key, tempo, swing and jazzy chord progression, then plays an FM electric piano, bass, dusty swung drums and a sometimes-melody over vinyl crackle, with tape wobble and a muffled top end. Notes are scheduled slightly ahead with Web Audio so the timing stays tight. `src/music/spotify.js` handles Spotify cassettes: it finds Spotify links in pasted text and plays them through Spotify's embedded player (its iFrame API), one player for the whole app that the radio panel shows while it's open. `src/music/useRadio.js` is the radio itself: which cassette is in it, on or off, volume, your cassettes and your focus and break tapes, saved in the browser.
- `src/progress/` is progress, saved in the browser:
  - `progress.js` holds the rules as plain functions: streaks from the days you studied, the heart meter and bond levels, what unlocks when, and what's in each day's present.
  - `useProgress.js` keeps it in React, counts sessions as the timer finishes them (including any that finished while the page was closed), and lines up announcements.
  - `draw.js` draws it into the room: the wall calendar, the hearts under the portrait, the unlocked things, the trinkets on the sill and the present.
- `src/timer/useTimer.js` is the focus timer. It stores an end time instead of counting ticks, so it stays accurate in a background tab, and saves itself to the browser so a reload carries on. `src/timer/chime.js` makes the end-of-session chime with Web Audio.
- `src/ui/Popover.jsx` is the small pixel panel that opens beside a thing you click; `src/ui/TimerControls.jsx` is what the clock opens, `src/ui/SoundControls.jsx` what the window, stove and mug open, `src/ui/RadioControls.jsx` what the radio opens, `src/ui/PetControls.jsx` what the portrait opens, `src/ui/ProgressControls.jsx` what the calendar opens, and `src/ui/GiftControls.jsx` what the present opens.

## Design skills

`.claude/skills/` holds the Claude Code skills used for design work on this project (Impeccable, Anthropic's frontend-design, 21st, and Motion's animate and css-spring), with their sources, versions and licenses listed in [its README](.claude/skills/README.md).

## Using the room

| Thing in the room | What it does |
|---|---|
| Wall clock | The timer. Shows the time left, pink for focus and mint for breaks, with lights for sessions done; blinks while paused. Click it to start, skip or change session lengths. |
| Window | The weather: rain, thunder (with lightning) and wind (which slants the rain). |
| Wood stove | A crackling fire. The flames grow as you turn it up. |
| Mug | Café murmur, with cups clinking. |
| Radio | Plays a cassette: the built-in lo-fi tape, or Spotify links you've added. Pick cassettes, add links and set focus and break tapes in its panel. While it plays, notes float up and your pet bops along. Your cassettes stack up beside it. |
| Portrait | Your pet's picture, with its heart meter underneath. Click it to switch between the cat, dog and hamster, or rename them. |
| Calendar | Your streak, in red once you've studied today, with a dot for each of the last seven days. Click it for your week, totals, what you've unlocked and your trinkets. |
| Present | Waits on the floor once a day. Click it to open it. |
| The pet | Click it to pet it. Click anywhere else in the room and it comes over. |

The window also has ready-made mixes (Rainy night, Storm, Cabin, Café, Clear night). Moving any slider saves **Your mix**, so trying a ready-made one never loses the levels you tuned. The speaker in each sound panel's header mutes everything, and <kbd>M</kbd> does the same from anywhere; while muted, a crossed-out speaker shows above the radio. Sound starts after your first click or key press, because browsers don't allow it sooner; if the browser can't play sound at all, the panels say so.

Hover (or tab to) anything clickable to see its name. Panels close with Esc, the × button, or a click on the room. A one-time tip points first-time visitors at the clock.

## The timer

- Focus 25 min, short break 5 min, and a long 15-min break after every 4 focus sessions. All three lengths can be changed.
- A finished focus session rolls straight into its break; the next focus waits for you.
- The sky tells the time: focus drifts from deep night to pink pre-dawn, breaks bring the sunrise and morning, and the next focus brings the night back.
- The wall clock and the browser tab show the time left. <kbd>Space</kbd> starts and pauses.

## The pets

Pick a cat (Mochi), a dog (Biscuit) or a hamster (Peanut) from the portrait on the wall, and give them any name. Your choice is saved in the browser.

- **While you focus** the pet goes to bed and naps: the cat curls up on the desk, the dog in its floor bed, the hamster in a teacup.
- **On breaks** it wakes with a stretch, wanders to its favourite spots, follows your cursor around and turns to look at it.
- **When the timer isn't running** it's awake but lazy, and sometimes takes a short nap.
- **When you finish a session** it jumps for joy.
- Each animal gets around differently. The cat goes everywhere: floor, chair, desk, window sill, even the bookshelf. The dog sticks to the floor and the chair. The hamster stays on the desk and runs in its wheel.

## Cassettes

Any Spotify song, album, playlist or podcast link can become a cassette for the radio:

- **Paste** a link anywhere in the room (<kbd>Ctrl</kbd>/<kbd>Cmd</kbd>+<kbd>V</kbd>), **drop** one on it (dragging a song out of the Spotify app works), or type it into the field in the radio's panel. Use Spotify's Share, then Copy link; short `spotify.link` links need opening first.
- Cassettes get their real names from Spotify, show up on your shelf in the radio panel and stack up on the desk. You can keep 12.
- Spotify plays through its own small player, shown in the radio panel while it's open and tucked away when it's closed, so the music keeps going. Signed in to Spotify in that browser you hear whole songs; otherwise 30-second previews. Its volume is Spotify's own; <kbd>M</kbd> pauses it along with the room.
- **Focus and break tapes:** pick a cassette for focus and one for breaks, and the radio swaps them when the timer changes over.
- The built-in lo-fi tape is always there and needs nothing.

Spotify only loads on a real website, so it can't play in a preview page that blocks other sites; cassettes stay saved until it can.

## Progress

- **Streak:** days in a row with at least one finished focus session. Until you finish one today, yesterday's streak is still alive.
- **Hearts:** a finished focus session gives your pet 2 hearts, a daily present 1, and petting 1 (up to 3 times a day). Ten fill the meter and raise your bond: Just met, Friends, Good friends, Best friends, Inseparable. Your pets share the meter.
- **Unlocks for the room,** kept for good once earned:

  | Unlock | How |
  |---|---|
  | Cozy rug | Finish your first focus session |
  | String lights | Finish 3 focus sessions |
  | Moon poster | Study 2 days in a row |
  | Floor cushion | Fill the heart meter once |
  | Desk flower | Finish 10 focus sessions |
  | Glow stars | Study 5 days in a row |

- **Daily present:** one a day on the floor by the desk. Each holds one of 12 trinkets for the windowsill; once you have them all, a short note and extra hearts.

## Roadmap

- [x] **1. Room:** React + Vite set up; room drawn with animated rain, lamp, steam and a placeholder cat; rain slider
- [x] **2. Timer:** focus/break cycles; the sky shifts as a session runs; the wall clock shows the time left
- [x] **Full-screen room:** the room fills the screen and its objects are the controls (clock = timer, window = rain, radio = music)
- [x] **3. Pets:** cat, dog and hamster you can swap and name; they nap while you focus, play on breaks, roam and jump between surfaces, follow you, and celebrate finished sessions
- [x] **4. Sounds:** rain, thunder, wind, fire and café, made in code and played through the window, stove and mug; mixes and mute
- [x] **Lo-fi tape:** the radio composes endless lo-fi as it plays, so there's always music without needing an account
- [x] **5. Progress:** streaks on a wall calendar, a heart meter and bond levels, six room unlocks, daily presents with trinkets for the windowsill
- [x] **6. Music:** paste or drop Spotify links to make cassettes; they play through Spotify's player in the radio; focus and break tapes
- [ ] **Beans and the shop:** see the plan below
- [ ] **7. Ship it:** save to the browser, installable app, deploy; a room postcard to share, and "visit my room" links
- [ ] **8. Later:** optional accounts and sync across devices; trading, friends and leaderboards

### Plan: beans and the shop

Studying earns **beans** to spend on things for your room, and rare things are worth showing off.

- **Earning:** only finished focus sessions pay (about 1 bean per minute focused), with bonuses for streaks and the daily present and a daily cap, so leaving the timer running doesn't pay. Beans are never sold for real money.
- **Shop:** furniture, plants (some that grow as you study), new pets and pet accessories, posters, rugs, wallpaper and window views.
- **Rarity:** common items in the shop; rare ones only from presents and streak milestones; seasonal ones that leave when the season does.
- **Free placement:** drag what you own anywhere in the room. Pets need to know about placed things: what they can stand on, and what they walk around.
- **What you already have:** step 5's unlocks and trinkets become items you own.
- **Trading** waits for accounts (step 8): until a server keeps track of who owns what, items in the browser could be copied or made up.

### Polish later

Things that work but need another pass once the skeleton is done:

- **Pixel art:** tidy the sprites, e.g. pet poses and outlines, the stove.
- **Lo-fi tape variety:** tracks sound too alike, mostly the same beat with a different rhythm. Ideas:
  - more drum kits and patterns (rimshots, shakers, brushes, half-time)
  - more instruments (guitar, muted trumpet, pads, plucks)
  - song sections that change more
  - varied tempo ranges and moods
  - real sampled loops
- **Ambient sounds:** tune them by ear, e.g. the café murmur. Swap in free recorded loops if any don't feel cozy enough.
