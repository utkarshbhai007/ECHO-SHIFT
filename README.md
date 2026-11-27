<div align="center">

![ECHO SHIFT Cover](cover.png)

# ECHO SHIFT

**Tactical Time-Loop Heist** — Built for **GitHub Game Off 2026** *(Theme: `SHIFT`)*

[![Play on itch.io](https://img.shields.io/badge/Play%20in%20Browser-itch.io-FA5C5C?style=for-the-badge&logo=itch.io&logoColor=white)](https://utkarshbhai007.itch.io/echo-shift)
[![License: MIT](https://img.shields.io/badge/License-MIT-00F0FF?style=for-the-badge)](LICENSE)

</div>

---

## About the Game

You have **8–10 seconds** per timeline to infiltrate high-security vaults.

Press **`SHIFT`** (or **`E`**) to lock in your current run as a glowing hologram echo and rewind time. Coordinate up to **3 past echoes** simultaneously—hold pressure plates, bait shielded turrets, snipe power generators, ride conveyor grids, and dodge your own past EMP shots across **10 handcrafted sectors**.

### Theme Interpretation (`SHIFT`)
**ECHO SHIFT** interprets **SHIFT** both mechanically and literally: **shifting timelines** by pressing the **Shift** key. Each shift snapshots your 60Hz deterministic inputs (`{ x, y, aimAngle, fired, dashed }`) into an active hologram echo, turning solo stealth-heist rooms into synchronized self-coop puzzles.

---

## Features
- **Deterministic 60Hz Replay Engine** — Fixed-timestep simulation ensures echoes never desync across 60Hz/120Hz/144Hz monitors.
- **Tactical Self-Coop Arsenal** — Pressure plates, power generators, cyclic & linked laser gates, shielded directional turrets, one-way phase doors, and conveyor grids.
- **Temporal Paradox Hazard** — Echoes telegraph their shots with a dotted aim-laser; getting hit by your own past EMP triggers a glitch rewind.
- **Zero External Assets** — 100% procedural HTML5 Canvas vector graphics, 2D raycast shadows, chromatic aberration on `SHIFT`, and a procedural Web Audio API synth that layers harmonies with each active echo.
- **10 Handcrafted Sectors + Sector Select** — Quick undo (`Z`), instant reset (`R`), and full run timer/echo tracking.

---

## Controls

| Key / Input | Action |
| :--- | :--- |
| **`W A S D`** / **Arrows** | Move |
| **`Mouse` + `Left Click`** | Aim & Fire EMP Pulse |
| **`Space`** / **`Right Click`** | Dash |
| **`Shift`** / **`E`** | Lock Echo & Rewind Timeline |
| **`Z`** / **`Backspace`** | Undo Last Echo |
| **`R`** | Reset Current Sector |
| **`Tab`** / **`L`** | Open Sector Select (Levels 1–10) |
| **`M`** | Mute / Unmute Procedural Audio |

---

## Project Structure

```text
src/
├── main.ts       # Input handling, 60Hz fixed-timestep loop, event dispatch
├── engine.ts     # Deterministic physics, echo recording/playback, hazards
├── levels.ts     # 10 handcrafted vault sectors
├── renderer.ts   # Neon vector Canvas renderer, HUD, title & overlays
├── vfx.ts        # Additive particles, screen shake, 2D raycast visibility
├── audio.ts      # Procedural Web Audio API bassline, chimes, & SFX
└── types.ts      # Core TypeScript interfaces
```

---

## Local Development & Build

```bash
npm install
npm run dev     # Start local Vite dev server
npm run build   # Typecheck & bundle into a single self-contained dist/index.html
```

---

## License

Released under the [MIT License](LICENSE).
