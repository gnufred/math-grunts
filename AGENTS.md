# Working on MATH GRUNTS

## Game rules

MATH GRUNTS is a browser speedrun roguelike for one to four salvage pilots. The crew flies original low-poly ships through an industrial wreck, with adult workplace comedy delivered through cockpit portraits. The README is the player guide. [README.md](README.md)

- The Math Tunnel gives the squad a shared forward station and independent steering. Enemies attack while questions are open. Correct answers fire at the selected target. A miss or timeout opens a worked answer for that pilot while the room keeps flying.
- Fast Math is a separate Crew Bay choice. The host chooses the game mode and each pilot chooses a scoring tier before readying up. Keep targets and open questions private to each pilot, scoreboard data shared, and match timing authoritative in `src/game/fast-math.ts`. Preserve the same seeded question sequence for pilots who choose the same tier.
- Render co-op ships on the shared rail at their steering coordinates. The local ship is opaque, and the other crew ships blend at 50% per hull.
- In co-op, a destroyed ship ejects its pilot while at least one connected ship remains. The spacesuit uses the mode's flight inputs, keeps the loadout and open math question, and can lead a route or ready an exchange. Losing the last connected ship ends the run.
- Ejected pilots are invincible in the Math Tunnel. Enemy volleys target intact ships. Jetpack math weapons, bombs, backblast, and Gallery blaster shots deal a quarter of normal damage. After a short ejection grace period, a damaging hit in a minigame disables the suit. Sprint plates and crew bumps cost speed.
- Story dialogue holds race position, enemies, attacks, and the clock. The cockpit scrolls a single visual corridor with upcoming routes out of view. Pilots can steer inside the held section, and the whole room gets the same dialogue.
- Vesper leads route selection regardless of which pilot hosts. Each run starts at grade 1. The left choice lowers the grade and the right raises it by one, within 1–5. Neutral steering chooses the easier passage. Describe the mouth and hazards in the HUD. Show the numbered difficulty only on the debrief map.
- The Seizure Gallery is an 18-second side-view blaster run after the final junction. It inherits the selected passage's grade. Pilots steer independently in the camera plane, and their pulses collide with a shared patrol. Wrecks scatter cyan orbs immediately. Each pilot can collect a drop once by flying through it.
- The Magnetic Sprint picks up from the Gallery on the same rail and uses the same grade. Human pilots race on a cylindrical wall. A crew collision slows both pilots and nudges their ships apart, and the same pair can hit again once separated. The first living finisher locks the results. The standings last three seconds while surviving ships glide to a shared exit station. The contract clock runs through the sprint.
- Math encounters give the squad a timed recovery stretch after each fight. The gallery allows collection while the fight is live. Each ship can gather up to three orbs per stretch or pass. A pickup is tracked per pilot, and the race clock keeps running.
- The game menu is local. The current living squad leader controls shared pause, which holds the simulation and its presentation clock. Pause authority follows the leader when a seat disconnects.
- Grade 1 leaves the center clear from the intake through the boss so a pilot can play by solving math alone. Higher grades keep earlier hazards and add new ones, narrow the walls, and make the next fight tougher. Human collision damage follows the visible walls and obstacles, with one charge per continuous wall scrape. Solo wingmates dodge and shoot as cosmetic parts of the formation.
- Grades 4 and 5 add cyan roll gates to the Math Tunnel and Magnetic Sprint. Steering lines the ship up with the opening. Holding either roll turns the hull edge-on. The tunnel gate leaves room above it, and the sprint plates leave room around their outer edges. A tunnel gate hit costs shield, and a sprint gate hit costs speed.
- Grade 5 adds red spiked mines in all three contract modes. Contact removes the touching pilot's entire shield. The mine stays armed for every pilot. Keep a safe line past each mine and keep the pulse on its core light, with a steady glow under reduced motion.
- Resolve loose debris against every pilot in the current simulation tick before removing it for the room. One impact starts the shared shatter. Fixed pillars and beams stay solid and shed chips at the point of contact.
- The race starts fresh after a wipe. The five-minute cutoff counts active play. Best times are stored locally by crew size and `COURSE_RECORD_VERSION` in `src/game/course.ts`. Advance the solo or crew record version when those run times stop being comparable.

## Where changes belong

- Keep gameplay rules in `src/game/` so solo and co-op use the same simulation. In multiplayer, `server/rooms.ts` runs `src/game/session.ts` and sends authoritative snapshots. Room inputs and validation are in `src/shared/protocol.ts`. Keep camera and HUD state in the client.
- Record debrief waypoints in `src/game/run-journal.ts` when the simulation locks a junction, changes mode, or reaches or resolves a boss. Use the active contract clock. Send the full route and crew totals only with the final result. Render them in `src/client/run-debrief.ts`.
- Derive Math Tunnel and Seizure Gallery recaps from the change in journal totals since entering the mode. Let `GameSession` hold the active clock for the recap while pilots steer within corridor limits. Scroll the held corridor through the same scene path as comms. The Magnetic Sprint card uses the first two seconds of the existing regroup glide. Fast Math uses its settled standings.
- Treat the shared room-leave close code as a deliberate exit. Revoke that seat's token and make the seat available in the lobby. Keep the departed pilot in active-run snapshots through the debrief. A refresh or network drop holds a seat for reconnecting.
- Use `src/client/crew-bay.ts` for preflight in both modes. Solo starts in the lobby and uses the same pilot and launch commands as co-op. The crew bay's `src/client/ships/ship-previews.ts` draws the flight hulls through one shared WebGL renderer.
- `src/client/crew-dossier.ts` presents the biographies, full-body artwork, and local crew commentary. Reuse the crew bay's canvas and flight hulls. Dossier navigation leaves the selected seat alone, and a room launch closes the dossier.
- Tune the five grades in `src/game/difficulty.ts`. `src/game/course.ts` defines the contract, draws two distinct layouts per junction, and excludes the passage the crew just flew. Keep placement variation clear of the grade 1 center line and center the roll gates on the straight between bends. Use `src/shared/track-layout.ts` for the wall geometry and `src/shared/obstacles.ts` for hazard bounds shared by rendering and collision.
- Derive procedural streams from the run seed and stable names with `randomFor` in `src/game/random.ts`. Keep junctions, enemy formations, gallery and sprint plans, sector drops, and each pilot's questions independent of the number of draws elsewhere. In multiplayer, the room chooses a plan once and sends its placements to every client.
- Keep roll timing and hull projection in `src/shared/ship-roll.ts`. The session and sprint advance each pilot's roll for collision and publish it for both local and remote hulls. Use the shared panel dimensions for drawing the cyan slots and testing clearance. In the sprint, the magnetic pad and camera follow the orbit, and the hull rolls relative to the pad.
- Track spacesuit flight with `PlayerView.inSpacesuit`. A spacesuit has zero ship shield and can still accept flight inputs. Use `pilotCanFly` for participation and intact ships for wipe checks, shield pickups, and Math Tunnel enemy targets. Build the shared low-poly spacesuit and muzzle in `src/client/ships/spacesuits.ts` and swap it into the pilot's existing scene group after the ship breakup starts.
- Keep forward speed in `src/shared/flight-path.ts`. Convert race time to world distance there so junction geometry, hazards, and the camera follow the same motion through a boost.
- Keep Math Tunnel steering and its shot cycle in `src/game/math-tunnel.ts`. Reroll a repeated expression within the same lesson. Keep gallery plans, climb and dive paths, blaster fire, and projectile sweeps in `src/game/side-shooter.ts`. The latter shares wall/debris damage and shield pickup handling through the session. `src/client/side-shooter-scene.ts` turns the camera and draws the same enemy hulls inside the surveyed cutaway.
- Put boss hulls in `src/client/boss-meshes.ts` and their shared phase metadata in `src/shared/boss-encounters.ts`. The session owns Math Tunnel reveal time, and the regular flight clock resumes after it. Use the same armor thresholds for the model, shield drops, and gameplay. Gallery and Sprint boss cues are live radio.
- Put weapon presentation in `src/client/weapon-effects.ts`. Stamp the firing platform when a shot is launched so a bolt keeps its appearance through a later ejection. Use the published Gallery muzzle and hit stations, and anchor flashes to the rail. Reuse the faceted geometry and keep recoil out of the reduced-motion presentation.
- Keep sprint motion, swept plate and player contacts, and finish order in `src/game/magnetic-race.ts`. Only active drivers can bump. Sample both ships at the same instant, and publish one bump event per pair so both cockpits see the same collision. Share obstacle arcs and turnout geometry through `src/shared/magnetic-track.ts`. Survey the cylinder before the squad reaches it, and use each racer's station for the camera and ship depth during the sprint.
- Share the spider's leg angles and contact depth through `src/shared/sprint-spider.ts`. Its articulated model follows the race clock, and the sweep uses each pilot's station and hull. Keep a safe grade 1 line and let the existing race finish and regroup rules resolve the sprint.
- Mount sprint plumes to the actual engine apertures on flight hulls and spacesuits. In `src/client/sprint-propulsion.ts`, use local throttle for immediate feedback and the observed race pace for remote craft. Keep the zoom in the camera projection and the reduced-motion view steady.
- Keep shield-orb layouts and swept collection in `src/game/shield-recovery.ts`. The renderer and simulation use the same positions from `src/shared/shield-orbs.ts`. Reserve course gates for weapons and bombs.
- Read the math progression before adding a question family or changing weapon difficulty. Keep prerequisite order and problem generators in `src/game/math-curriculum.ts`. [MATH-PROGRESSION.md](MATH-PROGRESSION.md)
- Build each practice problem from an arithmetic expression. `src/game/math-solution.ts` works through it once to produce both the graded answer and the visual steps. The session sends the worked solution only to the pilot who missed the shot. The cockpit renders those steps in `src/client/math-review.ts`.
- Keep damage feedback local to the pilot who took the hit. `src/client/damage-feedback.ts` controls the hull jolt and the single, rate-limited edge tint. Honor reduced motion for both effects and keep the damage message and shield readout available.
- Play hull breakups on newly observed zero-shield transitions in `src/client/ship-breakups.ts`. Hold the results panel during the final explosion. Keep the simulation and the surviving pilots on their regular timelines, and make any pending worked answer available from the wipe screen.
- Keep the hull and tunnel visible around the combat console. `src/client/flight-guide.ts` uses the session's lane reach and entrance geometry to show the next cue. `src/client/crew-shields.ts` updates the roster meters in place.
- Survey the tunnel in `src/client/tunnel.ts` and composite translucent hulls in `src/client/wingmate-layer.ts`. The main scene can retain a still frame during shared pause and pilot selection. Repaint on state, viewport, or WebGL context changes.

## Keyboard controls

- Define keyboard defaults and flight-mode axes in `src/client/keyboard.ts`. Route key presses and releases through `src/client/keyboard-input.ts`. Use `src/client/control-guide.ts` to render keycaps, accessible shortcuts, and help from the same actions. [KEYBOARD.md](KEYBOARD.md) explains focus and input behavior.
- Save vertical inversion per browser and per flight mode in `src/client/vertical-controls.ts`. Apply it once after selecting keyboard, touch, or controller input. The Magnetic Sprint's vertical axis controls throttle. Keep visual pitch aligned to the ship's movement so other pilots see the same climb or dive.
- Space submits from a focused answer field through the same form as Enter. A separate Space press continues from crew dialogue or a worked answer. Keep both steering axes available in live flight and comms, including when a math field owns focus.
- In the Magnetic Sprint, left and right orbit the wall and W and S change speed. Keep that input separate from the regular steering command at both transitions.
- Hold A or D, either controller bumper, or either touch Roll button for the corresponding quarter roll in the Math Tunnel and Magnetic Sprint. Release to level out. Keep roll available while solving math or steering and clear held roll with the rest of the flight inputs on menus and pause.
- In the Seizure Gallery, arrows move in the side-view plane and Space fires the blaster. Keep individual taps and held fire responsive across room ticks. Preserve native keyboard activation on focused buttons and links. Release fire on a personal menu, pause, disconnect, or mode exit.
- Escape opens or closes the in-game menu. Release local steering when it opens, and preserve the answer field and its contents while a menu owns focus. Close Controls back to the menu that opened it.

## Writing the crew

- Read [CREW.md](CREW.md) before adding dialogue. It records each pilot's backstory, voice, and relationships, plus what each comms beat can know.
- Keep story text in `src/game/story/`. Draw complete in-flight exchanges on the shared session's story stream so every human hears the same lines. Crew bay commentary has ten authored lines for each speaker and subject pair in `crew-talk.ts`. Shuffle those lines locally through `src/client/crew-talk-deck.ts`.
- Each ship loss carries one bilingual reaction in its shared event. Choose a different crew member on a separate random stream. Display the portrait as a timed radio card while flight continues, even when the last ship has gone down.
- Author English and French story lines as pairs, including each route variant and each contract's cargo, fraud, and payoff. Review the French alongside the English for meaning, character voice, and continuity. Dialogue snapshots carry both versions of the selected line so each pilot can read it in their own language.
- Give each cockpit, Shipyard, or accessibility message a stable key in both `src/shared/i18n/en.ts` and `src/shared/i18n/fr.ts`. Call `t('section.message')` from the client and pass named arguments such as `{ count }` for placeholders. Add both language entries in the same change.
- Keep the room protocol’s English strings in `src/shared/i18n/wire-text.ts` for stage labels, route hazards, lesson hints, and room errors. Make English copy edits in the catalog and keep wire values stable. The language picker belongs to the launch bay.
- Run `npm test` after adding copy. It first type-checks message IDs and interpolation arguments, then checks catalog parity, non-blank translations, and matching parameters. The story and dossier tests cover the paired narrative.
- Keep route selection in live flight. Use the HUD guide for directions, visible hazards, and time to choose.

## How we iterate

- Develop on Node.js 24 or the 22.x line from 22.18 onwards. Run `npm ci` to install dependencies and `npm run dev` to play locally. Run `npm run lint` and `npm test` before committing.
- ESLint uses TypeScript's project information and treats every warning as a failure. Narrow optional data and validate values at input boundaries. Use `void test(...)` for top-level Node test registrations the runner owns, and await any asynchronous work or subtests inside them.
- GitHub Actions checks Node.js 22.18 and 24, audits npm dependencies, builds the npm package and Pages site, and runs actionlint and ShellCheck. For workflow changes, run `actionlint .github/workflows/*.yml` with ShellCheck on the path. For shell script changes, run `shellcheck scripts/*.sh`. [CI workflow](.github/workflows/ci.yml)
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
- For a GitHub release, attach the verified archive so players can download it from the release page. The archive and tag use the same version as the package manifest.
- Commit verified work with a descriptive message. Keep each commit focused and preserve unrelated edits and staging.

## Portrait assets

- Keep generated master images outside `public/` and use those masters for each conversion. Ship one 512-pixel-wide WebP per pilot in `public/portraits/<pilot-id>.webp`. The cockpit and crew bay share the same file.
- Install `cwebp` from the libwebp tools. Add a portrait with `npm run art:convert -- /path/to/master.png <pilot-id>`. To regenerate an existing portrait, use `npm run art:convert -- --replace /path/to/master.png <pilot-id>`.
- Use the cockpit portrait as the identity reference for a 2:3 full-body dossier illustration. Compare the face, palette, and outfit against that reference. Inspect both hands at full resolution and count four fingers and a thumb on each. Regenerate the full illustration if the likeness or anatomy fails. Convert approved masters to 768-pixel-wide WebP with `npm run art:convert -- --dossier /path/to/master.png <pilot-id>`.
- Review the resulting WebP at cockpit and crew-bay sizes. Include the WebP in Git when the game references it. The converter comes from DH Rebirth and carries its [MIT notice](scripts/convert-art.LICENSE).

## Ship design reviews

- Model crew ships in `src/client/ships/models.ts` and keep their names and palette references in `src/client/ships/designs.ts`. Flight and the [Shipyard](README.md#shipyard) consume the same hulls.
- Use `/shipyard/?pilot=<pilot-id>&view=quarter` to capture a consistent review angle. Use other views when they reveal a silhouette or detail the comparison misses. Preview edits to paint and proportions stay in the draft link. Apply accepted designs in the model source.
- Send the screenshot or a labeled comparison for review and record the feedback in the experiment log when it changes the design.

Update this guide when a lasting gameplay decision, code boundary, or team practice changes. Keep player instructions in the README and test history in the experiment log.
