# Working on MATH GRUNTS

MATH GRUNTS is a WebGL speedrun roguelike for one to four salvage pilots. Every launch fields the same four cockpits, with autopilots filling open seats. The browser and WebSocket room use the same simulation. [Player guide](README.md) · [Architecture](docs/ARCHITECTURE.md)

## Fast verification

- Use Node.js 24 or 22.18+ and install dependencies with `npm ci`. Run `npm run dev` for the browser.
- Start with the narrowest seeded repro. For a live question use `npm run --silent qa -- math --until shot --json`. Use `--interactive` for wrong answers, timeouts, weapons, and manual commands. Use `npm run --silent qa -- room --json` for a real two-client loopback check. [Playtest commands](docs/PLAYTEST.md)
- Run strict `npm run lint` and `npm test` before committing. Keep regression tests focused on defects that are hard to reproduce or likely to return. Use existing tests and a short playthrough for routine coverage.
- Verify controls and visuals in the browser. Check a WebSocket room when shared rules or networking change, and record whether it ran on one machine or across networks. Use [EXPERIMENTS.md](EXPERIMENTS.md) for what changed, what failed, and what was verified.
- CI tests Node 22.18 and 24, audits dependencies, and builds the package and Pages. Use actionlint and ShellCheck when editing the workflows or shell scripts. [CI](.github/workflows/ci.yml)

## Find the owner

- **Session and rooms.** Start with [session.ts](src/game/session.ts), then follow the crew, route, or movement owner in the [runtime map](docs/ARCHITECTURE.md#runtime). Reuse the same commands and snapshots in solo and online.
- **Levels and hazards.** Edit the schedule in [course.ts](src/game/course.ts), room recipes in [navigation-rooms.ts](src/game/navigation-rooms.ts), and grade tuning in [difficulty.ts](src/game/difficulty.ts). Keep the rail and collision shapes shared. [Course and encounters](docs/ARCHITECTURE.md#course-and-encounters)
- **Campaign.** Use the [campaign design](docs/LEVEL-DESIGN.md) and [interactive map](docs/level-design.html) when moving rooms, changing grade rules, or placing repair gates. The [shared room list](src/shared/campaign-plan.ts) defines the slots. The [campaign planner](src/game/campaign-course.ts) fills them at launch. Level availability lives in [campaign.ts](src/shared/campaign.ts). Playtest room 7 for the seeded miniboss, `stage:fast-math-burst` for the campaign board, or `stage:earth-board-meeting` for the Earth finale.
- **Scoring.** Use the shared [room formulas](src/shared/course-score.ts) and record actual damage or first finish time in the simulation. Check room points in both standalone and Normal using the seeded CLI. [Room boundaries](docs/ARCHITECTURE.md#scoring-and-room-boundaries)
- **Math.** Read [MATH-PROGRESSION.md](MATH-PROGRESSION.md) before changing lessons or weapons. Grade and explain answers from the same expression. Keep worked answers and open questions private to each pilot. Use the same loadout and rank rules in validation and the menu. A shot keeps the rank it had when its question opened. The Math Bomb uses the pilot's question cycle and the shared course clock. [Course and encounters](docs/ARCHITECTURE.md#course-and-encounters)
- **Cockpit and input.** Use [KEYBOARD.md](KEYBOARD.md) and [the client map](docs/ARCHITECTURE.md#cockpit-and-controls). Keep binding definitions in [keyboard.ts](src/client/keyboard.ts). Preserve steering when an answer or cockpit dialogue owns focus. Keep both languages legible at 320 pixels.
- **Dialogue and translation.** Read [CREW.md](CREW.md) for voices and continuity. Keep bilingual UI strings in the two catalogs and use `t()` with named parameters. Share selected story cards with the room. [Story and localization](docs/ARCHITECTURE.md#story-and-localization)
- **Art and music.** The Crew Bay, Junk Yard, conversion workflow, and MIDI handoff are in [Art and audio](docs/ARCHITECTURE.md#art-and-audio). Keep GPL-3.0-only code and review asset terms separately. [License](LICENSE)

## Versions and commits

- Agents manage local commits and choose versions according to scope and user direction. Use a major version for a compatibility break or release milestone, a minor version for compatible features, and a patch for compatible fixes. Internal maintenance can stay on the current version.
- Update the manifest, lockfile, and changelog together for a release. Advance the room protocol when browser and server need to upgrade together. Advance the course record version when Normal times stop being comparable.
- For release packaging, run `npm run build:package` and verify `npm pack ./dist-package`. Build the static client with `npm run build:pages -- --base /math-grunts/`. Use the matching `v` tag and verified npm archive for a GitHub release. [Package workflow](.github/workflows/package.yml) · [Pages workflow](.github/workflows/pages.yml)
- Keep commits focused and preserve unrelated edits and staging. Comment on decisions that matter to future changes. Keep player instructions in the README and stable technical boundaries in the architecture map.
