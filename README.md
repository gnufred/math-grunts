# MATH GRUNTS

A browser speedrun roguelike for one to four salvage pilots. Work out the arithmetic while a sentient toilet shoots citations at you, steal the valuable bits, and settle a moon's divorce by destroying both sides of the marital property.

## Play in your browser

[Play MATH GRUNTS](https://gnufred.dev/math-grunts/). The public build includes the full solo run and the Shipyard. Run the server below to host or join online crew rooms.

## Run the packaged game

With Node.js 22.18 or newer, download the `.tgz` archive and run the command below from your downloads directory. Use the filename shown in the [latest GitHub release](https://github.com/gnufred/math-grunts/releases/latest).

```sh
npm exec --yes --package=./gnufred-math-grunts-1.0.0.tgz -- math-grunts
```

Open the [launch bay](http://127.0.0.1:5173) to play solo or host a crew. Set `MG_HOST` and `MG_PORT` to choose the address and port. The same package is available as `@gnufred/math-grunts` through [GitHub Packages](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry) for accounts with package access.

## Run it

Use Node.js 22.18 or newer.

```sh
npm ci
npm run dev
```

Open [the launch bay](http://127.0.0.1:5173). Choose **Solo run**, pick one of the four pilots and their ship in the crew bay, then select **Launch solo**. **Create Crew** opens the same crew bay in a private room. Friends open the game and enter the six-character code or use **Copy invite**. Each connected guest readies up before the host launches. The player flying Vesper picks the route, even when someone else hosts.

For the production build, run `npm run build` and `npm start`. The built client and WebSocket endpoint share one origin. Set `MG_PORT` to change the port and `MG_HOST` to choose a bind address. Friends on another device need a server address they can reach. Use HTTPS with WebSocket upgrades enabled and preserve the original `Host` header if using a reverse proxy.

## Fly the contract

| Input | Action |
|---|---|
| Arrow keys | Steer during Math Tunnel flight, dialogue, and the side-view blaster run. Left and right orbit the wall in the sprint and select an option in the launch bay. |
| Esc | Open or close the in-game menu. Use it to pause or return to the main menu. |
| W / S | Boost or brake in the Magnetic Sprint. Brake to turn more tightly. |
| Space | Continue crew dialogue or a worked answer. Hold to fire in the Seizure Gallery. |
| Number keys / Enter | Enter an answer and fire. Tab and Shift+Tab move between Math Bomb fields. |
| B | Arm the Math Bomb. A wrong answer or timeout costs each active pilot up to 25 shield. |
| Gamepad stick or D-pad / south button | Steer and confirm, or hold the south button to fire in the gallery. Use the keyboard to enter answers. The west button arms a bomb. |

The [keyboard guide](KEYBOARD.md) lists the controls for every screen.

Press **Esc** or select **Menu** to access **Return to main menu** during a run. In co-op, leaving returns your pilot to the launch bay while the other pilots keep their room. The squad leader can choose **Pause game** to hold flight, combat, question timers, and the stopwatch for everyone, then choose **Resume game** to continue. Pause controls follow the current leader if the original leader leaves.

The contract has four live junctions before the boss. At each one, the Flood Bypass on the left eases the route and the Pressure Line on the right makes it tougher. Vesper has 3.25 seconds to steer toward a passage before it locks for the crew. Stay centered to take the left passage. The squad reaches the selected mouth 4.5 seconds after the choice opens, with a speed boost through the split and merge.

Each choice carries forward to the next junction. Keep taking the easier route and you can stay centered and focus on math through the entire run. Harder choices tighten the entrance, add debris, pillars, and barriers to fly around, and toughen the next fight. Look at the mouth and the cockpit's hazard preview before committing.

After Impound Patrol, the camera swings to the side for the **Seizure Gallery**, an 18-second blaster run. Use the arrows to line up and hold **Space** to shoot. Dodge orange return fire and fly through the cyan shield orbs that drop as patrols explode. The route sets the hazards, and co-op adds more patrol ships. The squad flies back into the Math Tunnel when it clears the gallery.

After the final junction, the ships latch onto a round tunnel for the **Magnetic Sprint**. Orbit with **← / →**, boost with **W**, and brake with **S**. The chosen route determines how many obstacle plates jut out from the wall and how much space they leave. Hitting a plate slows your ship. The first pilot across closes the sprint and ranks the others by distance. The standings stay up for three seconds as the squad flies out together toward the boss.

The cockpit confirms the locked route and warns if your ship needs more room at the mouth. The weapon guide appears shortly before the next gate row, counts down the crossing, and highlights the lane your ship is lined up with. New gear bursts out of the gate and snaps into your ship. The loadout confirms the change or tells you that the gear is already equipped.

Defeated ships explode and scatter cyan shield orbs. Once the wave is clear, fly near the orbs as the squad passes them. Each gives up to 10 shield, with a limit of three per pilot each fight. In co-op, two pilots can each gather the same orb by flying close to it. The cockpit shows the recovery countdown and the shield restored. Flight continues automatically when the 3.25-second stretch ends.

Wall scrapes cost 8 shield and obstacle hits cost 14. Loose scrap and canisters break on impact, while pillars and barriers shed chips and stay solid. Pull away from the wall before another scrape can register. Solo wingmates steer around obstacles near their formation and fire cosmetic shots.

When you take damage, your ship jolts and a muted red tint fades around the edges of the cockpit. The tint can play once every 1.2 seconds. Enable your system's reduced-motion preference to use the shield readout and damage message without the jolt or tint.

In co-op, all pilots fly on one depth plane during regular flight. In the sprint each pilot can pull ahead or fall behind. Your ship is fully opaque. Other players and solo wingmates appear at 50% opacity.

Enemies keep attacking while the equation is open and the active answer stays focused even after clicking the cockpit. The console sits along the bottom so you can keep the ship and tunnel in view. Correct answers fire at an automatically assigned target. Clearing the wave sooner gives enemies fewer chances to hit you. The first shot asks for basic addition. Each new skill shows a worked example, and correct shots take you from two numbers to three, then multiplication, mixed operations, and parentheses as your weapon allows. Gates show the damage and skills for each weapon. [Math progression](MATH-PROGRESSION.md)

A wrong answer or timeout spends the shot and opens a worked answer. Follow the number line for addition and subtraction, count equal groups for multiplication, and look for the highlighted operation in a problem with several steps. Press **Space** or click **Continue** to return to the weapon. You can steer while reading, and enemies keep attacking. A regular miss keeps you on the same skill.

The Math Bomb is spent when its three problems open. Get all three right in 18 seconds to deal 70 damage to every enemy. A wrong or late answer costs each active pilot up to 25 shield. The pilot who armed the bomb can review all three worked answers. Each crewmate sees their own damage by the shield bars.

When a pilot runs out of shield, their ship explodes and breaks apart. After the last pilot's explosion, **Crew wiped** shows the result. If you have a pending math review, use **Review last answer** on that screen.

The active stopwatch counts up to a five-minute cutoff, including shield recovery. During crew dialogue the walls and lights keep passing the cockpit, and upcoming routes come into view after flight resumes. Race position, enemies, damage, and the stopwatch hold while pilots steer within the current section. In a room, each living pilot can ready the next line, with automatic advance after 18 seconds. Finish with one pilot alive to set a local best for that crew size and course version. A wipe starts a fresh run with fresh math and a new draw from the story exchanges.

## Shipyard

Open [Shipyard](http://127.0.0.1:5173/shipyard/) from the launch bay to inspect the four playable hulls. Drag to orbit, scroll to zoom, or use the named camera views. The draft panel adjusts paint and proportions in the preview. Use **Download PNG** to capture your current view or **Copy preset link** to reproduce a draft with its named camera angle.

Agents can open a reproducible view directly, such as `/shipyard/?pilot=molt&view=quarter`. Change the original hulls in `src/client/ships/models.ts` so reviews and gameplay use the same geometry. For a design review, capture the same camera preset across all relevant ships and send the resulting images together.

## Change it

| Area | Source |
|---|---|
| Room entry, reconnects, and authoritative snapshots | `server/rooms.ts`, `src/shared/protocol.ts` |
| Shared course state, collision handling, and run clock | `src/game/session.ts` |
| Contract beats, route difficulty, generated hazards, and pickup gates | `src/game/course.ts`, `src/game/difficulty.ts`, `src/game/pickups.ts` |
| Math Tunnel steering and weapon cycle | `src/game/math-tunnel.ts`, `src/game/math.ts` |
| Magnetic Sprint, obstacle plates, and standings | `src/game/magnetic-race.ts`, `src/shared/magnetic-track.ts`, `src/client/magnetic-scenery.ts`, `src/client/magnetic-hud.ts` |
| Seizure Gallery patrols, blaster, and side view | `src/game/side-shooter.ts`, `src/shared/side-shooter.ts`, `src/client/side-shooter-scene.ts`, `src/client/side-shooter-hud.ts` |
| Shield-orb scatter, collection, and rendering | `src/game/shield-recovery.ts`, `src/shared/shield-orbs.ts`, `src/client/shield-orb-layer.ts` |
| Forward speed and distance along the course | `src/shared/flight-path.ts` |
| Physical track profile, obstacle bounds, and collision rules | `src/shared/track-layout.ts`, `src/shared/obstacles.ts`, `src/game/collision.ts` |
| Weapon levels, damage, and question construction | `src/game/math.ts` |
| Skill order, examples, and problem generators | `src/game/math-curriculum.ts` |
| Worked arithmetic and visual math review | `src/game/math-solution.ts`, `src/client/math-review.ts` |
| Enemy strength, firing patterns, and co-op scaling | `src/game/encounter.ts` |
| Story selection and room-shared exchanges | `src/game/story.ts`, `src/game/story/` |
| WebGL scene, geometry, and effects | `src/client/scene.ts`, `src/client/tunnel.ts`, `src/client/effects.ts`, `src/client/meshes.ts` |
| Cosmetic wingmate avoidance and shared pickup icons | `src/client/escort.ts`, `src/client/pickup-icons.ts` |
| Playable hulls and standalone design preview | `src/client/ships/`, `src/shipyard/` |
| Solo and multiplayer pilot selection with live hull previews | `src/client/crew-bay.ts`, `src/client/ships/ship-previews.ts` |
| Cockpit UI, flight guidance, crew shields, controls, and local bests | `src/client/ui.ts`, `src/client/flight-guide.ts`, `src/client/crew-roster.ts`, `src/client/main.ts`, `src/client/styles.css` |

Run `npm test` to exercise the shared game rules and `npm run check` to type-check source and tests. The [experiment log](EXPERIMENTS.md) records the reasons for the changes, what broke, and how the prototype was checked.

GitHub Actions publishes the static build from `main`. To check the project path locally, run `npm run build:pages -- --base /math-grunts/` and `npx vite preview --outDir dist-pages --base /math-grunts/`. Open the `/math-grunts/` path on the printed preview address. [Pages workflow](.github/workflows/pages.yml)

The [crew bible](CREW.md) covers pilot backstories, relationships, and how to write each voice.

For a release, update the version with `npm version patch --no-git-tag-version` or the appropriate `minor` or `major` command, then record it in the [changelog](CHANGELOG.md). The launch bay and server read the package version. Advance the protocol revision in `src/shared/version.ts` when a change requires both sides of a room connection to update.

Build the installable game with `npm run build:package` and archive `dist-package` with `npm pack ./dist-package`. Push the matching `v`-prefixed tag to start the [GitHub Packages workflow](.github/workflows/package.yml). Attach the verified archive to the GitHub release.

The project code uses GPL-3.0-only. See [LICENSE](LICENSE). The browser build emits `third-party-licenses.txt` for its bundled dependencies. The four AI-generated WebP portraits are in `public/portraits/`. Use the [portrait conversion workflow](AGENTS.md#portrait-assets) to add or regenerate them. Their asset rights are a separate project decision.
