# One More Bunk - Can you skip this one?

A 2.5D browser strategy game about the balancing act every college student deals with: keeping at least **75% attendance** in every subject while finding enough hours to finish a Friday project.

Built for **Larpathon** using Vite, TypeScript, React, Tailwind CSS, Phaser 3 (100% code-drawn art, no external image assets), WebAudio synthesized sound effects, and Vitest.

## Problem & Solution

- **The problem:** Most colleges enforce a strict 75% attendance cutoff per subject. When a project deadline lands in the same week, students end up guessing which classes are safe to miss and accidentally risk detention.
- **The solution shown in play:** Replace guesswork with a live **bunk meter** for every subject, preview the exact post-choice percentage before committing to a bell, and plan the whole week around real buffers and cancelled slots.

## Key Features

- **Animated Loader & Full Home Screen:** Opens with a ringing-bell loader into a full campus lobby with the **How to Play** and **Controls** panel visible right on load.
- **Code-Drawn 2.5D Campus:** Angled walkways, extruded buildings (Classroom, Library, Hostel, and scenery-only Canteen), drop shadows, depth sorting by `y`, drifting clouds, swaying trees, rising chai steam, twinkling night stars, and celebratory particle bursts.
- **Live Bunk Meter (Exact Integer Math):** Displays how many classes you can safely miss or must attend in a row without floating-point rounding drift.
- **What-If Choice Previews:** Classroom and Library buttons show the exact attendance percentage after your choice before you click.
- **Sneak Out & Surprise Roll Calls:** After entering class, a 2-second lecture moment lets you stay or sneak out for `+0.5` project. Watch for classmate hints on roll-call bells.
- **In-Game Phone Chat & Cancelled Slots:** Opening the class group chat pauses the 8-second timer. Reading the CR's Thursday cancellation notice updates the Classroom roof badge to `FREE` so you can convert that slot into a zero-penalty library session.
- **Week Timetable Planner:** Open the full Mon-Fri schedule anytime (`T`) to track completed bells and plan ahead with live subject buffers.
- **Night Choice (Mon-Thu):** Choose between sleeping or pulling an all-nighter (`+1` project now, sleep through next morning's first bell unless it is cancelled).
- **Endings & Post-Run Insights:** Three distinct endings (**SAFE + SHIPPED**, **SAFE, NOT SHIPPED**, **DETAINED**), rubber stamp reveal, full week timeline, biggest mistake breakdown, personal run/win/streak stats, and clipboard share text.
- **Check My Real Attendance:** Browser-only calculator (`localStorage`) where players enter their own attended and held counts with whole-number and `attended <= held` validation.

## Bunk Meter Formula

For `a` attended classes out of `t` held classes (checked with exact integer comparison `4 * a >= 3 * t`):

- **Safe (`a / t >= 0.75`):** You can miss `floor(4a / 3) - t` classes.
- **Below 75% (`a / t < 0.75`):** Attend the next `3t - 4a` classes in a row.

## Controls

| Key / Input | Action |
| --- | --- |
| `1` or click Classroom | Walk to Classroom (current subject) |
| `2` or click Library | Walk to Library (`+1` project unit) |
| `S` / `Enter` | Stay in class during 2s lecture moment |
| `E` / `Space` | Sneak out early (`+0.5` project, risky during roll call) |
| `P` | Open / close Phone group chat (pauses timer) |
| `T` | Open / close Week Timetable planner (pauses timer) |
| `H` / `?` | Open / close How to Play & Controls guide (pauses timer) |
| `M` | Toggle WebAudio sound effects mute |
| `Esc` | Close any open modal or drawer |

Touch targets are sized for phones (`>= 44px`), and the layout scales smoothly from `360px` mobile screens to wide desktop monitors.

## Starting State & Timetable

| Subject | Start | Percentage | Starting Buffer |
| --- | --- | --- | --- |
| Maths | 14 / 19 | 73.6% | Attend next 1 in a row |
| DBMS | 16 / 20 | 80.0% | You can miss 1 |
| OS | 15 / 20 | 75.0% | You can miss 0 |
| DSA | 18 / 21 | 85.7% | You can miss 3 |

| Day | Bell 1 (9:00 AM) | Bell 2 (11:00 AM) | Bell 3 (2:00 PM) |
| --- | --- | --- | --- |
| Mon | Maths | DSA | DBMS |
| Tue | OS | Maths (roll call) | DSA |
| Wed | DBMS | OS | Maths |
| Thu | DSA (cancelled) | DBMS | OS |
| Fri | Maths | OS (roll call) | DBMS |

## Run Locally

```bash
npm install
npm run dev      # Start dev server on port 3000
npm test         # Run Vitest unit tests
npm run lint     # TypeScript type-check (tsc --noEmit)
npm run build    # Production build into dist/
```

## Deploy to Vercel

The repository includes `vercel.json` pre-configured for a static Vite build (`dist/`):

1. Push this project to a public GitHub repository.
2. Import the repository in Vercel.
3. Keep the default Vite settings (`npm run build`, output directory `dist`) and click **Deploy**.

## Project Structure

```text
public/
  favicon.svg              Custom campus bell favicon
src/
  audio/sound.ts           WebAudio procedural sound synthesizer with mute support
  components/              HUD, HomeScreen, LoadingScreen, HelpModal, TimetableModal,
                           PhoneDrawer, LectureModal, NightChoiceModal, ResultScreen,
                           AttendanceCalculator, HookSequence, ErrorBoundary
  game/
    CampusScene.ts         Code-drawn 2.5D Phaser 3 campus world and animations
    PhaserCanvas.tsx       Responsive React wrapper for Phaser 3
  logic/
    constants.ts           Subjects, timetable, roll calls, cancellations, chat messages
    rules.ts               Pure game rules, bunk meter math, endings, mistake analysis
    stats.ts               Browser-local run/win/streak stats and run breakdown
    types.ts               Shared TypeScript types
    __tests__/rules.test.ts Vitest suite verifying bunk meter, events, and all 3 endings
```

## Notes

- All game data, mute preference, player stats, and real attendance inputs stay locally in the browser (`localStorage`). No backend or login is required.
- Attendance rules vary by college (lab weights, medical leave, rounding), which the real attendance calculator explicitly notes.
