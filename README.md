# One More Bunk

> **Can you skip this one?**

A 2.5D browser strategy game about the real balancing act every college student faces: **keeping at least 75% attendance in every subject while finding time to ship your Friday project.**

Built for **LARPATHON** with Vite, TypeScript, React, Tailwind CSS, Phaser 3 (100% code-drawn art, zero external assets), WebAudio procedural sound effects, and Vitest unit tests.

## The Problem & Solution
- **Problem:** Students juggle strict 75% attendance cutoffs across multiple subjects while trying to finish projects, hackathons, and labs.
- **Solution shown:** Know your exact *bunk meter* per subject (`You can miss floor(4a/3) - t` when safe, or `Attend next 3t - 4a in a row` when below 75%), preview the exact post-choice attendance percentage before deciding, and plan the full week using the interactive Timetable Planner.

## How to Play
1. **Classroom (`1`)** — Attend the current subject (`held +1`, `attended +1`). After arriving, you get a 2-second lecture moment to **Stay (`S`)** (default) or **Sneak out (`E`)** (`+0.5` project, risky during surprise roll calls!).
2. **Library (`2`)** — Skip class to work on your project (`+1` project unit, class marked absent unless it was cancelled).
3. **In-game Phone (`P`)** — Opens the class group chat and pauses the 8-second timer. Check it for hints about surprise roll calls and cancelled classes (Thu Bell 1 DSA is cancelled!). Once read, the campus roof badge updates to show `FREE`.
4. **Week Planner (`T`)** — Opens the live Mon–Fri timetable with your current bunk buffers and discovered cancellations (pauses timer).
5. **Night Choice (Mon–Thu)** — Choose **Sleep** or pull an **All-nighter** (`+1` project unit, but you sleep through the next morning's first bell unless it is cancelled).
6. **Goal:** Finish Friday with **all 4 subjects >= 75%** and **project >= 6 units** (`SAFE + SHIPPED`).

## Controls
| Key / Input | Action |
|---|---|
| `1` or Tap Classroom | Walk to Classroom (current subject) |
| `2` or Tap Library | Walk to Library (`+1` project unit) |
| `S` / `Enter` | Stay in class during 2s lecture moment |
| `E` / `Space` | Sneak out early (`+0.5` project, risky during roll call) |
| `P` | Open / close Phone group chat (pauses timer) |
| `T` | Open / close Week Timetable planner (pauses timer) |
| `H` / `?` | Open / close How to Play & Controls guide (pauses timer) |
| `M` | Toggle WebAudio sound effects mute |
| `Esc` | Close any open modal or drawer |

### Endings
- **SAFE + SHIPPED** — All subjects >= 75% and project >= 6 units (win).
- **SAFE, NOT SHIPPED** — Attendance survived, project unfinished.
- **DETAINED** — Any subject ended below 75%.

### Check My Real Attendance
After any run, open **Check my real attendance** to enter your own attended and held counts. Data is stored strictly in your browser (`localStorage`), validates whole numbers with `attended <= held`, and calculates your exact bunk meter. *(Note: college rules can differ for labs, medical leave, or rounding.)*

## Production Polish
- **Live What-If Previews:** Both Classroom and Library buttons show the exact resulting attendance percentage before you commit.
- **Interactive Campus World:** Code-drawn 2.5D buildings with drop shadows, y-sorting, swinging brass bell, drifting leaves, twinkling night stars, rising canteen chai steam, celebratory particle bursts, and phone-synced roof cancellation badges.
- **Personal Stats & Error Boundary:** Browser-local run/win/streak tracker plus a React Error Boundary to keep the game resilient under any edge case.
- **Zero External Assets:** All graphics drawn via Phaser 3 Canvas/WebGL shapes; all sound effects synthesized via WebAudio.

## Run Locally
```bash
npm install
npm run dev       # Start local dev server on port 3000
npm test          # Run Vitest unit tests
npm run build     # Static production build into dist/
npm run lint      # TypeScript type-check
```
