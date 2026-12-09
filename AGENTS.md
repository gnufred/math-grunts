# Working on MATH GRUNTS

## What we are building

MATH GRUNTS is a browser speedrun roguelike for one to four salvage pilots. Correct math answers fire weapons under live enemy fire. Defeated enemies scatter shield orbs that pilots can gather after clearing the wave. The crew flies original low-poly ships through an industrial wreck, with absurd adult workplace comedy delivered through cockpit portraits.

These are the current gameplay rules to preserve as the game evolves.

- The squad shares forward progress during regular flight. Each human pilot steers independently on two axes, including while typing an answer. Vesper picks the physical route for the whole squad, independent of who hosts.
- Render co-op ships on the shared rail at their steering coordinates. The local ship is opaque, and the other crew ships blend at 50% per hull.
- Math runs during combat. Story dialogue holds race position, enemies, attacks, and the clock. The cockpit scrolls a single visual corridor during comms. Pilots can steer within the held course section, and the whole room gets the same dialogue.
- Shield recovery is timed flight after each fight. Each pilot can gather three orbs by steering close in both axes. Orbs are available separately to each pilot, and the race clock keeps running.
- A wrong or expired shot puts only its pilot in math review. Space finishes the review. The pilot can still steer, and combat and the race clock continue for the whole room.
- Each run starts at route difficulty 1. At every fork Vesper can lower it by one on the left or raise it by one on the right, within 1–5. Keep the number private to the simulation. The HUD describes the mouth and hazards, and neutral steering chooses the easier passage.
- The Seizure Gallery is an 18-second side-view blaster run after Impound Patrol. It uses the current route grade. Pilots steer independently in the camera plane, and their pulses collide with a shared patrol. Wrecks scatter cyan orbs immediately. Each pilot can collect a drop once by flying through it. The squad returns to the shared depth plane at the next junction.
- The Magnetic Sprint follows the final junction and inherits its grade. Human pilots race independently on a cylindrical wall. Hits cost speed and the first finisher locks the results. The standings last three seconds while all pilots glide to a shared exit station. The contract clock runs through the sprint.
- The game menu is local. The current living squad leader controls shared pause, which freezes simulation ticks and gameplay commands during comms and all three flight modes. Pause authority follows the leader when a seat disconnects.
- Grade 1 leaves the center clear from the intake through the boss so a pilot can play by solving math alone. Higher grades keep earlier hazards and add new ones, narrow the walls, and make the next fight tougher. Human collision damage follows the visible walls and obstacles, with one charge per continuous wall scrape. Solo wingmates dodge and shoot as cosmetic parts of the formation.
- Resolve loose debris against every pilot in the current simulation tick before removing it for the room. One impact starts the shared shatter. Fixed pillars and beams stay solid and shed chips at the point of contact.
- The race starts fresh after a wipe. Best times are stored locally by crew size, and the five-minute cutoff counts active play.

## Where changes belong

- Keep gameplay rules in `src/game/` so solo and co-op use the same simulation. In multiplayer, `server/rooms.ts` runs the authoritative session and passes snapshots through `src/shared/protocol.ts`.
- Use `src/client/crew-bay.ts` for preflight in both modes. Solo starts in the lobby and uses the same pilot and launch commands as co-op. The crew bay's `src/client/ships/ship-previews.ts` draws the flight hulls through one shared WebGL renderer.
- Tune the five grades in `src/game/difficulty.ts`. `src/game/course.ts` defines the contract beats and builds each passage from the current grade and a seeded course stream. Keep placement variation clear of the grade 1 center line. Use `src/shared/track-layout.ts` for the wall geometry and `src/shared/obstacles.ts` for hazard bounds shared by rendering and collision.
- Keep forward speed in `src/shared/flight-path.ts`. Convert race time to world distance there so junction geometry, hazards, and the camera follow the same motion through a boost.
- Keep Math Tunnel steering and its shot cycle in `src/game/math-tunnel.ts`. Keep the blaster, timed patrols, and projectile sweeps in `src/game/side-shooter.ts`. The latter shares wall/debris damage and shield pickup handling through the session. `src/client/side-shooter-scene.ts` turns the camera and draws the same enemy hulls inside the surveyed cutaway.
- Keep independent sprint motion, swept obstacle hits, and finish order in `src/game/magnetic-race.ts`. Share obstacle arcs and turnout geometry through `src/shared/magnetic-track.ts`. Survey the cylinder before the squad reaches it, and use each racer's station for the camera and ship depth during the sprint.
- Keep shield-orb layouts and swept collection in `src/game/shield-recovery.ts`. The renderer and simulation use the same positions from `src/shared/shield-orbs.ts`. Reserve course gates for weapons and bombs.
- Read the math progression before adding a question family or changing weapon difficulty. Keep prerequisite order and problem generators in `src/game/math-curriculum.ts`. [MATH-PROGRESSION.md](MATH-PROGRESSION.md)
- Build each practice problem from an arithmetic expression. `src/game/math-solution.ts` works through it once to produce both the graded answer and the visual steps. The session sends the worked solution only to the pilot who missed the shot. The cockpit renders those steps in `src/client/math-review.ts`.
- Keep damage feedback local to the pilot who took the hit. `src/client/damage-feedback.ts` controls the hull jolt and the single, rate-limited edge tint. Honor reduced motion for both effects and keep the damage message and shield readout available.
- Play hull breakups on newly observed zero-shield transitions in `src/client/ship-breakups.ts`. Hold the results panel during the final explosion. Keep the simulation and the surviving pilots on their regular timelines, and make any pending worked answer available from the wipe screen.
- Keep the hull and tunnel visible around the combat console. `src/client/flight-guide.ts` handles the next actionable flight cue. It uses the same lane reach and entrance geometry that the session checks.
- Keep keyboard input, focus, HUD, WebGL, audio, and cosmetic motion in `src/client/`. The asset and gameplay source map is in [README.md](README.md).

## Keyboard controls

- Use [KEYBOARD.md](KEYBOARD.md) as the current control map. Update it and the cockpit key labels together when changing a binding.
- Space is the default Continue key in crew dialogue and math review. Keep both steering axes available in live flight and comms, including when a math field owns focus.
- In the Magnetic Sprint, left and right orbit the wall and W and S change speed. Keep that input separate from the regular steering command at both transitions.
- In the Seizure Gallery, arrows move in the side-view plane and Space fires the blaster. Keep individual taps and held fire responsive across room ticks. Release fire on a personal menu, pause, disconnect, or mode exit.
- Escape opens or closes the in-game menu. Release local steering when it opens, and preserve the answer field and its contents while the menu owns focus.

## Writing the crew

- Read [CREW.md](CREW.md) before adding dialogue. It records each pilot's backstory, voice, and relationships, plus what each comms beat can know.
- Keep story text in `src/game/story/`. Draw complete exchanges on the shared session's story stream so every human in the room hears the same lines.
- Keep route selection in live flight. Use the HUD guide for directions, visible hazards, and time to choose.

## How we iterate

- Use Node.js 22.18 or newer. Run `npm ci` to install dependencies and `npm run dev` to play locally. Run `npm test` for the shared rules and `npm run build` for the type check and production bundle.
- Keep the automated suite small and focused. Add tests for hard-to-reproduce behavior and for bugs we fixed that could return. Cover routine behavior with existing tests or a short playthrough, and exercise regressions through the same entry points players use.
- The GitHub Pages build uses Vite's `pages` mode for solo play and Shipyard. Use the configured base path for browser assets and links. Keep WebSocket testing on the Node build. [Pages workflow](.github/workflows/pages.yml)
- Verify the changed behavior in the browser when the cockpit or controls change. Check solo and a WebSocket room when a change touches shared gameplay or networking. Record whether multiplayer testing used one machine or separate networks.
- Write comments that explain the reason for a meaningful choice near the code. Use [EXPERIMENTS.md](EXPERIMENTS.md) to record what was tried, what failed, what changed, and how it was verified.
- Keep the code under GPL-3.0-only. Check asset terms separately when adding art or audio. [LICENSE](LICENSE)

## Versions and commits

- Agents manage package versions and local Git commits. Follow the user's versioning or commit instructions when given. Otherwise decide when to release, which version to use, and how to group commits based on the scope of the work.
- Use Semantic Versioning as a guide. Choose a major bump for a compatibility break or a release milestone, a minor bump for compatible features, and a patch bump for compatible fixes. Documentation and internal maintenance can stay on the current version when they do not warrant a release.
- For a release, update `package.json` and `package-lock.json` together and record the release and its player-facing changes in [CHANGELOG.md](CHANGELOG.md). Advance the wire revision in `src/shared/version.ts` when browser and server need to upgrade together.
- Build the installable server and browser game with `npm run build:package`. Verify the archive from `npm pack ./dist-package` before publishing. The matching `v`-prefixed tag triggers the [GitHub Packages workflow](.github/workflows/package.yml).
- Commit verified work with a descriptive message. Keep each commit focused and preserve unrelated edits and staging.

## Portrait assets

- Keep generated master images outside `public/` and use those masters for each conversion. Ship one 512-pixel-wide WebP per pilot in `public/portraits/<pilot-id>.webp`. The cockpit and crew bay share the same file.
- Install `cwebp` from the libwebp tools. Add a portrait with `npm run art:convert -- /path/to/master.png <pilot-id>`. To regenerate an existing portrait, use `npm run art:convert -- --replace /path/to/master.png <pilot-id>`.
- Review the resulting WebP at cockpit and crew-bay sizes. Include the WebP in Git when the game references it. The converter comes from DH Rebirth and carries its [MIT notice](scripts/convert-art.LICENSE).

## Ship design reviews

- Model crew ships in `src/client/ships/models.ts` and keep their names and palette references in `src/client/ships/designs.ts`. Flight and the [Shipyard](README.md#shipyard) consume the same hulls.
- Use `/shipyard/?pilot=<pilot-id>&view=quarter` to capture a consistent review angle. Use other views when they reveal a silhouette or detail the comparison misses. Preview edits to paint and proportions stay in the draft link. Apply accepted designs in the model source.
- Send the screenshot or a labeled comparison for review and record the feedback in the experiment log when it changes the design.

Update this guide when a lasting gameplay decision, code boundary, or team practice changes. Keep player instructions in the README and test history in the experiment log.
