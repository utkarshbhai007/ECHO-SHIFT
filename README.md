# ECHO SHIFT

> **GitHub Game Off 2026** entry — Theme: **SHIFT**

A top-down tactical time-loop heist game built with **TypeScript**, **HTML5 Canvas**, and the **Web Audio API** (zero external image or audio assets).

## Concept
You have **8–10 seconds** per timeline to infiltrate high-security vaults. Press **`SHIFT`** (or **`E`**) to lock in your current run as a glowing hologram echo and rewind time—then cooperate with up to **3 past echoes** to hold pressure plates, bait shielded turrets, snipe power generators, and breach the core.

## Controls
- **`WASD` / Arrow Keys** — Move
- **`Mouse` + `Left Click`** — Aim & Fire EMP Pulse
- **`Space` / `Right Click`** — Dash
- **`Shift` / `E`** — Lock Echo & Rewind Timeline
- **`Z` / `Backspace`** — Undo Last Echo
- **`R`** — Reset Current Sector
- **`Tab` / `L`** — Sector Select (Levels 1–10)
- **`M`** — Mute / Unmute Procedural Synth

## Development & itch.io Build
```bash
npm install
npm run dev     # Start local dev server
npm run build   # Typecheck and output static HTML5 bundle to dist/
```

Zip the contents of `dist/` to upload directly as an HTML5 playable game on itch.io.

## License
MIT
