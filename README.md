# One More Bunk

> **Can you skip this one?**

A 2.5D browser strategy game about the real balancing act every college student faces: **keeping at least 75% attendance in every subject while finding time to ship your Friday project.**

Built for **LARPATHON** with Vite, TypeScript, React, Tailwind CSS, Phaser 3 (100% code-drawn art, zero external assets), WebAudio procedural sound effects, and Vitest unit tests.

## The Problem & Solution
- **Problem:** Students juggle strict 75% attendance cutoffs across multiple subjects while trying to finish projects, hackathons, and labs.
- **Solution shown:** Know your exact *bunk meter* per subject (`You can miss floor(4a/3) - t` when safe, or `Attend next 3t - 4a in a row` when below 75%) and plan the week around free or cancelled slots.

## How to Play
1. **Classroom (`1`)** — Attend the current subject (`held +1`, `attended +1`). After arriving, you get a 2-second lecture moment to **Stay** (default) or **Sneak out** (`+0.5` project, risky during surprise roll calls!).
2. **Library (`2`)** — Skip class to work on your project (`+1` project unit, class marked absent unless it was cancelled).
3. **In-game Phone (`P`)** — Opens the class group chat and pauses the 8-second timer. Check it for hints about surprise roll calls and cancelled classes (Thu Bell 1 DSA is cancelled!).
4. **Night Choice (Mon–Thu)** — Choose **Sleep** or pull an **All-nighter** (`+1` project unit, but you sleep through the next morning's first bell unless it is cancelled).
5. **Goal:** Finish Friday with **all 4 subjects >= 75%** and **project >= 6 units** (`SAFE + SHIPPED`).

### Endings
- **SAFE + SHIPPED** — All subjects >= 75% and project >= 6 units (win).
- **SAFE, NOT SHIPPED** — Attendance survived, project unfinished.
- **DETAINED** — Any subject ended below 75%.

### Check My Real Attendance
After any run, open **Check my real attendance** to enter your own attended and held counts. Data is stored strictly in your browser (`localStorage`), validates whole numbers with `attended <= held`, and calculates your exact bunk meter. *(Note: college rules can differ for labs, medical leave, or rounding.)*

## Design Choices
- **Exact integer math:** Attendance comparisons use `4 * attended >= 3 * held` to prevent floating-point drift.
- **Code-drawn 2.5D art:** Angled campus paths, extruded buildings, drop shadows, y-sorted depth, idle/walk student animations, drifting clouds, swaying trees, and rising chai steam at the scenery-only Canteen.
- **WebAudio SFX:** Synthesized brass school bell, phone buzz, footsteps, positive/negative chimes, and rubber stamp slam, with a mute toggle saved in `localStorage`.
- **Single-key accessibility:** Touch/click targets are >= 44px on mobile; shortcuts `1`, `2`, `P`, and `M` work on desktop; danger states always combine red pulsing with warning icons and explicit text.

## Run Locally
```bash
npm install
npm run dev       # Start local dev server on port 3000
npm test          # Run Vitest unit tests (src/logic/__tests__/rules.test.ts)
npm run build     # Static production build into dist/
npm run lint      # TypeScript type-check
```

## Project Structure
- `src/logic/` — Pure game rules, timetable, bunk meter, endings, mistake analysis, validator, and Vitest tests.
- `src/game/` — 2.5D Phaser 3 `CampusScene` and responsive `PhaserCanvas` wrapper.
- `src/audio/` — Procedural WebAudio synthesizer with mute toggle.
- `src/components/` — HUD, opening hook, lecture moment, phone drawer, night choice modal, result screen, and real attendance calculator.
