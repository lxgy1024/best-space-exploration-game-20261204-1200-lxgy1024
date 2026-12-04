# Farlight Survey

[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/lxgy1024/best-space-exploration-game-20261204-1200-lxgy1024/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/lxgy1024/best-space-exploration-game-20261204-1200-lxgy1024/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

An entry for the make.fun bounty [best-space-exploration-game-20261204-1200](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

**Farlight Survey** is a complete, original space exploration game. You pilot the survey ship *Kestrel-Dawn* through the uncharted Veyra Reach: a restless star, twelve sites worth reaching — amber deserts, an ice world hiding an Ion Sail, two fuel-giving gas giants, a silent derelict, a comet someone wrote on, and the Listening Dark — one tank of fuel, and an empty logbook. Thrust and drift with real momentum, hold a scan to chart each site, scoop fuel from the giants or dock at Farlight Anchorage, and let every discovery change your route: artifacts refit the ship, and the survey ends when the whole Reach is charted.

Played with keyboard and mouse: W/↑ thrust, A D steer, S brake, SHIFT boost, E or SPACE to scan, mouse click sets a waypoint, wheel zooms, R calls an emergency tow when the tank runs dry.

## Run

The game is static files under `game/` with no build step and no network requests. Serve that folder with any static HTTP server and open it in a desktop browser, for example:

```
cd game && python3 -m http.server 8080
# then open http://localhost:8080
```

To hand the entry in (copies `game/` and `screenshots/` to the output directory and writes `dossier.json` there with the kit's `buildDossier`):

```
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `main.ts` — the hand-in program (Node 22, standard library only)
- `game/index.html`, `game/style.css` — the page and its instruments
- `game/src/world.js` — the seeded Veyra Reach: sites, belt, starfield
- `game/src/ship.js` — thrust-and-drift flight and input
- `game/src/scan.js` — scanning, discoveries, fuel scooping, the tow
- `game/src/render.js` — canvas drawing and the minimap
- `game/src/hud.js` — fuel/data instruments and the survey log
- `game/src/audio.js` — synthesized WebAudio sounds
- `game/src/main.js` — boot, the flight loop, mission flow
- `screenshots/` — four screenshots of the game itself, taken by its maker
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

Built with an AI agent for make.fun — referral: https://make.fun/r/s7zff8f6
