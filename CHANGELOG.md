# Changelog

The package version uses [Semantic Versioning](https://semver.org/). The multiplayer protocol has a separate whole-number revision for changes that require both browser and room server to update.

## 41.2.0

- Play one of five remastered MIDI soundtracks in either campaign. The game draws a different suite on return to the launch menu or for a rematch.
- Browse the five suites in Music Garage, play their individual cues, and download editable MIDI files.

## 41.1.0

- Add **How to play in multiplayer** to the static launch bay, with English and French steps for running the game server, opening a Cloudflare Quick Tunnel, and inviting friends.

## 41.0.0

- Restore Number Nerd’s bilingual pop quiz in Level 2. Choose directly with the answer buttons or the number keys 1–3.
- Each pilot draws from a shuffled deck of twelve trivia questions. A miss or timeout reveals the correct choice and its explanation. Weapon rank still determines damage.
- Use room protocol 46 for the trivia prompts and reviews.

## 40.0.0

- Eject into a spacesuit with 25 shield and a quarter of ship damage. Suits use the same collisions, targeting, and controls as ships in every flight mode.
- A pilot in a suit can keep the squad alive, finish the run, and bring everyone to a repair gate. Repairs restore full ships at 100 shield.
- Use room protocol 45 and a fresh Normal time record for the shared ship and spacesuit rules.

## 39.0.0

- The Math Bomb gives its pilot two quick problems on a twelve-second fuse during live combat. Teammates keep their own math, controls, and timers.
- A miss or timeout spends the charge and shows a private worked answer. Ending the fight closes an active fuse.
- Use room protocol 44 and a fresh Normal time record for the live bomb rules.

## 38.0.2

- Press **−** to lower your weapon rank and **=** to raise it whenever the cockpit buttons are available.

## 38.0.1

- Keep the background ship in place while browsing the main menu.

## 38.0.0

- Check the math types you want to practise in the Crew Bay. Each pilot chooses a starting rank from 1 to 5 and can use **−** and **+** in flight to change the difficulty and damage of their shots.
- Fly through repair gates after campaign rooms 2, 5, 7 and 11. The squad stays in motion as shields refill and destroyed ships rejoin. One intact ship carries the crew to a repair or a shared win.
- Shield pickups give way to checkpoints. Math Tunnel enemies have new shield and attack budgets, including a longer opening before the first volley and more time between Earth finale salvos.
- Use room protocol 43 and a fresh Normal time record for the new loadout and course rules.

## 37.1.0

- Bring the salvaged cargo back into the Divorced Moon’s reveal, with a different call from each pilot.
- The crew traces the fleet’s commands to Elon after either Earth miniboss. Hear Wrench call out the ISS during the live flyby after the route decision.
- Look for short seeded asides on the intake in both campaigns. The crew reacts differently when a pilot ejects and when a Math Bomb destroys its targets.
- Share the story cards, their acknowledgement and the flyby cue across English and French cockpits.

## 37.0.0

- Both campaigns use a shared twelve-room plan with four upgrade gates, a race, a shooter room, a short Fast Math board, and two dedicated math boss rooms.
- Pressure routes raise the grade of the chosen passage and its next room. Later rooms resume the campaign’s planned grade.
- Fast Math banks squad points and returns to the campaign after six targets per pilot or twenty seconds. Flight shields and gear carry through.
- The campaign redesign uses room protocol 42 and a fresh Normal time record. See the [level design plan](docs/LEVEL-DESIGN.md).

## 36.0.0

- Fly through the Customs Serpent’s rotating opening in Level 2’s Air Sprint. Clipping the coil costs speed, and a shield orb follows the opening on the far side.
- Preview the Serpent and its gate in the Level 2 Junk Yard.
- Use room protocol 41 for the shared Sprint boss layout.

## 35.0.0

- Fight the Recall Relay in Level 2’s Orbital Crossfire. Amber lane warnings show the gaps in its slow missile spreads. Its salvos tighten below half shield.
- Preview the orbital disposal rig and its launch animation in the Level 2 Junk Yard.
- Use room protocol 40 for the new boss and shared missile paths.

## 34.0.3

- Select a pilot with Left and Right in the Crew Bay. Press Enter to start as the host or toggle Ready as a guest.

## 34.0.2

- Use Up and Down for the stacked campaign cards and Left and Right for the room buttons in the launch menu.

## 34.0.1

- Remove the Level 3 teaser from the launch menu.

## 34.0.0

- Magnetic Sprint sets the pace automatically. Steer around the tunnel and roll through narrow gaps. Earn bursts at the math gates.
- Ships and spacesuits can pass through each other. Plates, mines, and the Spider keep their own hit effects.
- Use room protocol 39 and a fresh Normal time record for the changed sprint pacing.

## 33.0.0

- Fly through shared upgrade gates and pick from all six weapon families in a five-second cockpit menu. Use the arrow keys, numbers, or a mouse. Repeat a family to raise its level, and pass or time out to keep your current gear.
- Take a Math Bomb as a gate choice. The standalone Gallery starts its leader with one charge. Shield orbs are the only combat drops.
- Use room protocol 38 and a fresh Normal time record for the changed weapon progression.

## 32.0.0

- Remove floating equation pickups and their power levels from the Seizure Gallery. Ship blaster shots deal 18 damage and spacesuit shots deal one quarter of that.
- Use room protocol 37 and a fresh Normal time record for the Gallery combat changes.

## 31.1.1

- Restore the crew portrait briefing at the start of Level 1. Remove the animated gantry opening and its character models.

## 31.1.0

- Navigate the in-flight Escape menu with Up and Down or Tab and Shift+Tab. Use Enter or Space to activate the focused option.
- Hold the Level 2 flight clock and story cards until each connected pilot presses Continue.

## 31.0.1

- Rebuild the browser client on `npm start` so it uses the same checkout as the local room server.

## 31.0.0

- Fly **Level 2 · Orbital Collection** in solo and crew rooms. Dodge satellite wreckage, collect salvage for points, race through the air corridor, and take on five bosses across thirteen rooms over Earth.
- Upgrade weapons through level 5. Take Number Nerd's quiz and solve remainders and equations against the final boss and his Grok escorts. The crew's Star Gunks flyout closes the mission.
- Start **Level 1 · Salvage Run** with the animated gantry briefing. Browse both campaigns in the Junk Yard and play the five original orbital MIDI cues in Music Garage.
- Self-hosted rooms use protocol 36. Update the server and browser together.

## 30.2.1

- Level 2's Sprint has steady eighth-note bass upbeats. The Gallery and boss bass reinforce their breakbeat kicks, the main hooks hit stronger beats, and the orbital debrief keeps its rim pulse through the turnaround.
- The MIDI composer can export drums and bass on their own for a rhythm check before the full arrangement.

## 30.2.0

- The Junk Yard uses the Music Garage's campaign picker. Browse the Salvage Run and Orbital Collection rosters, including the Relay Skimmer and Array Marshal. The level, model, and camera preset travel together in shared links.

## 30.1.0

- Level 2 gets five original MIDI cues for orbital flight, the Gallery, air races, bosses, and the debrief. The score uses techno kicks, breakbeat fills, resonant bass, and a piano-led boss theme.
- The Music Garage filters tracks by campaign level and shared cues. The current cue keeps playing while you browse.

## 30.0.0

- Level 2 matches Level 1 with 13 rooms, five bosses, and four ordinary enemy types. The Array Marshal and Relay Skimmer join the orbital fleet. Both campaigns schedule the same number of patrols and possible reinforcements for equivalent crew sizes and route choices.
- Self-hosted rooms use protocol 36 for the new enemy models. Update the server and browser together.

## 29.1.0

- Elon and Vesper trade two lines as the rocket breaks apart. The squad boosts out over Earth to the original two-bar cue **Clear of Orbit** before the debrief.
- The room shares the departure clock in solo and co-op. The last hit stops the flight timer. The Music Garage can play and download the new MIDI.

## 29.0.0

- Play **Level 2 · Orbital Collection** in solo and crew rooms. Clean up twelve rooms over Earth, sprint through a transparent air corridor, and pass the International Space Station before Number Nerd's quiz.
- Fly through gold-tagged salvage for squad points while dodging red wreckage and missiles. The three route choices raise or lower the orbital grade between 2 and 5.
- Start at Addition level 3 and upgrade to levels 4 and 5. Take on remainders and equations against the fictional Elon Musk and his Grok escorts.
- Inspect the new enemies, bosses, and ISS model in the Junk Yard. Self-hosted rooms use protocol 35. Update the server and browser together.

## 28.1.0

- Play the mixed contract as **Level 1 · Salvage Run**. The launch bay previews the two upcoming campaign levels in English and French.
- Run across the gantry with Vesper, Tali, Wrench, and General in an original low-poly opening. The crew gets one fixed briefing before the flight clock starts. Use **Space** or **Skip intro** to skip with the squad.

## 28.0.0

- Ship the room scoring, Math Bomb, and six accumulating math weapon families introduced since the 19.0.0 public release.
- Fly both minigames early in Normal, run five escalating rooms in standalone Race or Side Shooter, and fly Fast Math with the full crew.
- Browse the four pilot ships, enemies, and bosses in the Junk Yard and play the revised MIDI score in Music Garage.
- Self-hosted rooms use protocol 34. Update the server and browser together. Normal best times use course record 23.

## 27.0.2

- Rearrange Off the Clock with a steadier half-time pulse, softer chord voicings, and a quiet D-minor finish.

## 27.0.1

- Remove spacesuit exhibits from the Junk Yard and rename the category to Ships. Shared spacesuit links open the corresponding pilot’s ship.

## 27.0.0

- Start with Addition and accumulate six operation-based weapons. New types join the firing rotation, and repeated pickups raise that weapon's damage and math level up to 3.
- Add three seeded upgrade stops, each with two side offers and a marked center skip. Show each pilot their owned weapons and levels with distinct operation icons.
- Teach exact division and longer compound expressions with worked answers. Preserve the two grouped boss lessons for higher-level Priority weapons.
- Start a new Normal best-time record. Multiplayer protocol 34 carries per-pilot weapon loadouts and offers. Use matching browser and room server builds.

## 26.0.1

- Enter and Space move to the next empty Math Bomb answer and submit once all three fields are filled.

## 26.0.0

- Fly Fast Math with the full crew. Human and autopilot pilots share the tunnel, steering, roll, and visible fire while solving their own boards.
- Multiplayer protocol 33 shares Fast Math crew flight. Use matching browser and room server builds.

## 25.0.1

- Replace the tunnel cat with the Repo Clamp, a repossession drone with articulated jaws and a Junk Yard exhibit.

## 25.0.0

- Normal opens with Magnetic Sprint and Seizure Gallery after the intake, before the first Math Tunnel fight.
- Magnetic Sprint and Seizure Gallery each have six layouts. Standalone contracts draw five distinct layouts per run.
- Extend the timed Sprint by 50% to 480 flight units, with connected bends, extra plates, a third memory boost, and additional obstacles on higher grades.
- Start a new Normal best-time record. Multiplayer protocol 32 shares the longer curved tracks, so update the browser and room server together.

## 24.1.0

- Human pilots steer through Math Tunnel bends. Autopilot ships follow the rail, and the cockpit shows which way to steer into the selected opening.
- Start a new Normal best-time record for the manual route.

## 24.0.2

- Keep the Gallery camera side-on between consecutive rooms and keep consecutive Sprints connected on one round wall. The recap stays at the bottom of the cockpit.

## 24.0.1

- Give Side Shooter enemy projectiles a light-blue core and trail to distinguish them from crew fire.

## 24.0.0

- Replace the five Math Tunnel weapon rows with an early Overdraft Cannon and one rank-up or rank-down choice during Warden shield recovery.
- Bring the first gate forward and shorten the intake and easier junction exits. Normal starts a new best-time record.
- Multiplayer protocol 31 updates weapon pickups and their cockpit feedback. Update the browser and room server together.

## 23.0.0

- Standalone Side Shooter and Race run five rooms from difficulty 1 through 5. Shields and score carry forward, and clearing room 5 opens the debrief.
- Each room gets a fresh layout, with grade lighting, per-room scores, and the existing Gallery recaps or Sprint standings during the transition.
- Multiplayer protocol 30 shares the full sequence of minigame entrances and turnouts. Update both the browser and the room server.

## 22.1.1

- Closing Sound or the game menu restores flight controls, Continue, or the active math answer.
- Music Garage can retry a failed track on the next click even if a different cue started in the meantime.

## 22.1.0

- Open **Sound** in the top bar to adjust music and sound effects independently. The browser remembers both settings, and the music level carries into the Music Garage.

## 22.0.0

- Slow the Gallery’s floating equations by 25% so pilots have more time to read and choose a lane.
- Multiplayer uses protocol 29 for the moving equation pickups. Update the browser and room server together.

## 21.2.0

- Rewrite all seven MIDI cues with defined grooves, returning themes, and distinct arrangements for the bay, flight modes, bosses, and debrief.
- Revoice the browser synth and drum kit. Ease the outgoing cue out before the next downbeat so the transition has a single drum attack.
- Document the composition workflow, the DAW handoff, and two free MIDI sources worth auditioning.

## 21.1.2

- Give crew comments six seconds before rotating in Meet the Crew.

## 21.1.1

- Render every crew ship at 75% of its previous size in flight to free up space around enemies, pickups, and gates.

## 21.1.0

- Open the Junk Yard from the launch bay to inspect stock ships, spacesuits, enemies, and bosses. Each exhibit has a description and playable 3D animations in English and French.
- Retire the ship editor and redirect old Shipyard links to the corresponding stock hull and camera view.

## 21.0.0

- Give three-weapon gates a wider middle lane and the same alignment rule in the HUD and flight simulation.
- Recover a single Math Bomb from an enemy wreck. The first human pilot to reach it can deploy it in the Math Tunnel or Seizure Gallery.
- Press **B** to hold the fight and start the three-answer fuse. A hit damages every live enemy, including bosses. A backfire costs the squad shields. Both outcomes have new blast effects and bilingual crew reactions.
- Rooms use protocol 28 and Normal starts a new best-time record.

## 20.0.1

- Give the crew’s last words a full-width card above the wipe debrief, with a larger portrait and dialogue.

## 20.0.0

- Score each room for the squad. Math Tunnel and Gallery count damage dealt minus damage taken. Magnetic Sprint awards more points for a faster first finish.
- Fly a 13-room Normal run or an 11-room Math Challenges run. Standalone Gallery and Sprint each show the score of their one room.
- See the grade and its ×1.00 to ×2.00 multiplier in the cockpit, preview it at forks, and review each room’s contribution on the debrief map. Story dialogue holds the score.
- Multiplayer rooms use protocol 27. Update the browser and room server together.

## 19.0.0

- Fly longer, seeded tunnel rooms with curved passages, scrap, spinning saws, and the occasional flying cat.
- Field the same four-pilot crew in solo and online play. Autopilots fill open seats and take over a disconnected pilot's ship until they return.
- Fly straight into the next game mode while the previous section's scoreboard appears at the bottom of the cockpit.
- Play standalone Math Challenges, Gallery, Sprint, or Fast Math. Mixed runs feature memory boosts, equation pickups, a MIDI soundtrack, and the Music Garage.
- Use the seeded playtest CLI to reach a checkpoint, inspect a worked answer, or test a local room. Self-hosted rooms use protocol 26, and the current Normal course record is 18.

## 18.0.1

- Give crew reservations, course surveys, rail contacts, and math input separate owners.
- Ignore malformed room frames and wait for the seat acknowledgement before showing room state.
- Add a seeded playtest CLI with interactive cockpit commands, compact JSON, and a loopback WebSocket check.

## 18.0.0

- Fly through longer, seeded navigation rooms with curves, short constrictions, and more closely spaced obstacles. The intake has scrap and the junctions reach the forks sooner.
- Dodge swinging buzz saws from grade 2 and occasional cats that pounce across a lane. Grade 1 tunnel debris hits cost 7 shield.
- Start a fresh Normal best-time record for the new course. Rooms use protocol 26, so update the browser and room server together.

## 17.0.0

- Show section results at the bottom of the cockpit while flight, controls, and the clock continue through mode changes.
- Open the full results as soon as Fast Math and standalone contracts finish. The Magnetic Sprint presents standings through its regroup glide.
- Rooms use protocol 25. Update the browser and room server together.

## 16.0.2

- Double starting HP for the Write-Off Warden, Compounding Error, Divorced Moon, and Foreclosure Tug at every difficulty and crew size.
- Start a fresh Normal best-time record for the tougher boss fights.

## 16.0.1

- Keep the tunnel moving and steering active through the Write-Off Warden and Compounding Error reveals. Their guns and math prompts start after the reveal.
- Include the moving approaches in flight time and start a fresh Normal best-time record.

## 16.0.0

- Every launch fields the same four pilot seats with one to four humans. Autopilots get a seeded competency rating and fly, fight, solve equations, and race through the shared rules.
- A dropped or departed connection hands its cockpit to an autopilot. Reconnecting restores the same seat with the progress it made in the meantime.
- Show per-pilot performance in section recaps, Salvage debriefs, and Fast Math results. Start a common Normal best-time record for the four-pilot course.
- Rooms use protocol 24. Update the browser and room server together.

## 15.0.0

- The soundtrack release brings seven original MIDI cues and the Music Garage into the game. Audition and download the tracks from the launch bay.
- This release also includes Wrench and the refreshed crew dossiers, the pulsing Magnetic Sprint field, and shared comms that remember a pilot’s Continue across a reconnect. Rooms use protocol 23.

## 14.5.0

- Add seven original MIDI cues for the launch bay, four flight modes, boss fights, and the debrief. The score crossfades at a bar boundary as the run changes modes.
- Open the Music Garage from the launch bay to play and download the soundtrack. The jukebox and speakers react to the music, and the volume setting carries back into the game.

## 14.4.1

- Give Magnetic Sprint a pulsing field that arcs from each ship or spacesuit into the curved tunnel wall.

## 14.4.0

- Recast the salvage mechanic as Wrench the monkey and update his cockpit portrait. Give all four crew members new full-body poses.
- Move Meet the crew above the pilot cards. Rotate one comment at a time with a three-second progress bar, manual advance, and pause.
- Fit dossier borders to the artwork and add fixed-size cropping to the portrait converter.

## 14.3.1

- Remember a pilot's Continue when they reconnect to the same multiplayer dialogue card.

## 14.3.0

- Add randomized crew easter eggs in Normal and Math Challenges, with 60 English and 30 independently written French exchanges about sci-fi, games, and computing.

## 14.2.5

- Request high-performance WebGL in the Crew Bay and Shipyard, matching the flight renderer.

## 14.2.4

- Give each Math Tunnel split 50% more flight time from entrance to merge, with hazards spaced along the longer passage. Normal runs use new best-time records for the longer course.

## 14.2.3

- Slow the approach of regular Seizure Gallery patrols so pilots have more time to line up a shot or change lanes.

## 14.2.2

- Shield orbs from Math Tunnel wrecks now approach the squad and can be collected during combat. Damaged autopilots can steer toward passing drops.

## 14.2.1

- Add a Star on GitHub link to the launch bay in English and French.

## 14.2.0

- Give the intake, canteen, impound, arbitration hall, Gallery, Sprint, and finale their own palettes and light fixtures.
- Build up wall ribs and inset guide lights as the route gets harder. Colors blend along the existing rail as branches join and flight modes change.

## 14.1.0

- Simplify the launch bay and combine the five ways to play into one Crew Bay picker. Pin launch and ready actions on small screens and show room-code errors in the join dialog.
- Group the crew shields, current objective, and threat in one cockpit strip. Refocus the lower panel on solving, racing, shooting, or choosing a route.
- Keep debrief actions visible while scrolling, add a direct route-map shortcut on small screens, and shorten interface copy in English and French.

## 14.0.0

- Fill vacant crew seats on launch with autopilots that steer, solve, fire, race, and take damage through the regular gameplay rules. Solo Salvage Run starts with this option enabled.
- Both transports run the same fixed-step simulation. Autopilot crews scale encounters and use separate Normal best-time records. Protocol 23 carries seat ownership and crew settings.

## 13.0.0

- Choose Normal, Math Challenges, Race, or Side Shooter in the Salvage Run Crew Bay. The squad leader sets the format, and the host launches once the crew is ready.
- Race and Side Shooter launch directly into their shared contract sections and offer five practice difficulties. Math Challenges keeps the four junctions and all Math Tunnel bosses.
- Standalone formats end with their own section results and debrief. Room protocol 22 carries the shared selections.

## 12.0.0

- Clear the last enemy in each Fast Math wave by building an equation from number tiles. Basic uses addition, Standard uses multiplication, and Expert adds a third tile.
- Select tiles by typing their digits or tapping them. A missed shot shows one valid equation, with its steps available from the round results. Rooms use protocol 21 for tile prompts and grading.

## 11.0.0

- Fly through true equations in the Seizure Gallery to raise your blaster power. False equations lower it, and the space between the two cells lets you skip the choice. Each pilot gets two independent choices per pass.
- Shots keep their power from launch through impact. Gallery power expires at the exit, and rooms use protocol 20 so all pilots share the same pickups and damage rules. The updated course has fresh solo and crew record slots.

## 10.0.0

- Pick up two optional math boosts in the Magnetic Sprint. Remember the result from a passing sign and steer through its numbered lane to accelerate for 1.2 seconds. Missing a lane or picking the wrong number costs no shield or speed.
- The Sprint recap shows your earned boosts. The course has fresh solo and crew record slots, and all multiplayer pilots use protocol 19 for the same track and scoring rules.

## 9.0.0

- Refreshing a tab after its multiplayer seat moves leaves the other tab flying. The old tab returns to the launch bay.
- Leaving the game window releases flight inputs. A controller button held when you return waits for a new press before continuing, arming, or firing.
- The public release brings together bilingual play, spacesuits, new bosses, the route debrief, Fast Math, and the in-flight recaps. Self-hosted rooms use protocol 18.

## 8.1.0

- See a two-second recap when a mode ends. Math Tunnel and Seizure Gallery show crew stats for the section just flown while the ships coast and can still steer. Magnetic Sprint standings appear during the existing regroup glide, and Fast Math previews the settled scores before the full results.

## 8.0.0

- Choose **Fast Math** in the Crew Bay for a short solo drill or a competitive room. Clear 18 targets in 60 seconds, earn more points on harder equations, and keep an eye on the shield cost of missed or expired answers.
- Match results show scores and ties, with an optional worked answer after the round. Multiplayer uses protocol 18 for the new mode and difficulty selection.

## 7.2.0

- Enable inverted vertical steering in **Controls** for the Math Tunnel, Seizure Gallery, or both. Each mode saves its own preference. The ship pitches down as it dives and up as it climbs.

## 7.1.1

- Keep English and French UI copy in matching catalogs with named placeholders. Tests reject missing or blank translations and mismatched parameters, and check authored dialogue in both languages.

## 7.1.0

- See the route you actually flew after every clear, wipe, or cutoff. The debrief plots difficulty grades, junction choices, mode changes, and named boss encounters against flight time.
- Review crew totals for math shots, enemies destroyed, shield recovered, and ships lost. Open any pending worked answer from the debrief.

## 7.0.0

- Fight Write-Off Warden and Compounding Error in the Math Tunnel, then finish the contract against a rebuilt Divorced Moon. The bosses reveal themselves in short shared cinematics and vent shield cells as their armor cracks.
- Practice the distributive property and difference of squares with the top weapon after the earlier lessons. Misses still show the worked answer.
- Take on the Foreclosure Tug in the Seizure Gallery and fly past the Lien Spider's moving claws in the Magnetic Sprint. The claws slow riders, and a shield cell lands beyond the spider.
- Hear shared English and French crew calls selected from seeded variants. The new course has fresh solo and crew record slots, and multiplayer uses protocol 17.

## 6.2.0

- Open **Controls** from the launch bay or in-flight menu to see the keyboard guide in English or French. In flight, the guide starts on the current mode.
- The cockpit hints, shortcut labels, and input handling use the same keyboard bindings.

## 6.1.0

- Boosting in the Magnetic Sprint fires a burst from each ship nozzle or spacesuit backpack outlet. Braking dims the exhaust and sends air streaks around the craft. The local view widens slightly under boost and tightens under braking.
- Reduced motion keeps the lens steady and shows a steady plume and brake cue.

## 6.0.0

- Ship lasers fire from both mounts with wider beams, local muzzle flashes, impact sparks, and visible recoil. Spacesuits fire a thinner single beam.
- Enemy weapons charge before firing, and Gallery bolts have distinct profiles for ships, spacesuits, and patrols.
- Use spacesuit naming throughout the game. Multiplayer clients and room servers use protocol revision 16.

## 5.0.0

- Eject into a crew-colored spacesuit when your ship is destroyed in co-op. Fly and use the controls for your current mode while the squad has a ship in flight.
- Fly invincible in the Math Tunnel with quarter-strength math weapons. Use a quarter-strength laser in the Seizure Gallery, and keep racing on the cylinder in the Magnetic Sprint. A damaging hit can disable the suit in either minigame.
- Co-op has fresh local best-time slots. Multiplayer clients and room servers use protocol revision 15.

## 4.0.0

- Dodge red pulsating mines on the hardest route in the Math Tunnel, Seizure Gallery, and Magnetic Sprint. Contact destroys the ship at any shield level.
- Fly the Seizure Gallery after the final junction, then enter the Magnetic Sprint. Both use the grade set by the final route choice.
- Read one of ten crew reactions to ship losses. Each cockpit gets the same reaction in its chosen language while surviving pilots keep flying.
- The new course has fresh local best-time slots. Multiplayer clients and room servers use protocol revision 14.

## 3.1.1

- The launch bay and crew invitation form display an **18+** notice in English and French for strong language and mature themes.

## 3.1.0

- Choose **English** or **Français** in the launch bay. The French translation covers cockpit dialogue, crew dossiers, math explanations, the HUD, and Shipyard. Crew members can use different languages in the same room.

## 3.0.3

- Press **Space** or **Enter** in an answer field to fire a math shot or detonate a Math Bomb.

## 3.0.2

- Update the self-hosted multiplayer server to `ws` 8.23.1 to fix a memory exhaustion vulnerability.
- Split the shared Three.js code into smaller browser bundles for the game and Shipyard.
- Run strict lint, dependency, test, and build checks for changes on GitHub.

## 3.0.1

- Returning to the launch bay frees your pilot slot as soon as the crew is in its lobby. A refresh or dropped connection still lets you reclaim the same seat.

## 3.0.0

- Fly through the Math Tunnel, the side-view Seizure Gallery, and the Magnetic Sprint. Each mode draws from three layouts with different hazards, patrols, or gear placement. Everyone in a crew shares the generated course.
- Hold **A** or **D** to roll through the narrow cyan gates. In the sprint, bumping another pilot slows both ships and opens a chance for the rest of the pack to pass.
- Visit the crew dossiers to see each pilot's full-body portrait, backstory, and ship. Select a crewmate to hear what they have to say about the pilot.
- Math retries draw fresh problems within the same lesson, and the updated contract has fresh best-time slots.

## 2.4.1

- Math Tunnel junctions rotate through three layouts with different hazard orders and gear rows. Later fights mix up the lead patrol and the formation, and math retries draw fresh problems within the same lesson.
- Seizure Gallery rotates through three patrol schedules with climbs, dives, and different debris placements. Magnetic Sprint draws from three mirrored layouts with varied plate spacing.
- The room shares its seeded course. Math draws and shield drops use separate streams, and the updated contract has fresh best-time slots.

## 2.4.0

- Bump other pilots in Magnetic Sprint to slow both ships. The impact pushes them apart and shows who was involved in both cockpits.
- Crew runs with sprint contact have their own best-time records.

## 2.3.0

- Hold **A** or **D** to roll the ship onto its side in the Math Tunnel and Magnetic Sprint. Controller bumpers and touch Roll buttons do the same.
- Thread cyan roll gates on the two hardest routes. In the sprint, clearing the gap lets you keep boosting through the plate.
- The new course has its own local best times. Room clients and hosts use protocol revision 13.

## 2.2.2

- Connect Fine Print's rear wing roots to the fuselage and seat both exhaust nozzles clear of the wing bevel.

## 2.2.1

- List General as a Cyborg and Vesper as a Skunk. Vesper's crew selection card carries a separate **Squad leader** badge.

## 2.2.0

- Open **Meet the crew** from the solo or multiplayer crew bay. Every pilot has a full-body illustration, a short backstory, and a live preview of their ship.
- Select another pilot's portrait in the dossier for randomized crew commentary. Each speaker has ten lines about each of their three crewmates, with all ten playing before a repeat.

## 2.1.1

- Defer pilot portraits until they appear. Keep a still tunnel frame during pilot selection and shared pause, and batch repeated fixtures during flight.
- Animate shield changes on the existing meters and steady the race clock between room updates. Gallery flight cues account for each ship's position along the rail.
- Restore keyboard activation for focused controls in the gallery and for links in the launch bay. Show a consistent spectator status across all three modes and hide touch steering after a pilot goes down.
- Give the course with Seizure Gallery a separate local best-time slot. Room clients and hosts continue to use protocol revision 12.

## 2.1.0

- Fly through the **Seizure Gallery** between Impound Patrol and Maintenance Junction. Steer against enemy fire in a side view and hold Space, the controller's south button, or the touch Fire button to shoot.
- Blaster kills drop shield orbs during flight. Each pilot can fly through a drop to repair their own ship. Co-op adds patrols, and harder routes add debris and tougher enemies.
- Room clients and hosts use wire revision 12 for the gallery and blaster controls.

## 2.0.0

- The public solo campaign opens in the crew bay. Choose one of four pilots, inspect their ship below the portrait, and launch the contract.
- Race the Magnetic Sprint before the boss. The chosen route sets the obstacles, and the first finisher locks the standings for the crew.
- Press Esc for the game menu. The squad leader can pause the entire run. The last ship breaks apart before the crew wipe results appear.

## 1.3.0

- Choose any of the four pilots and their ship before launching solo. Solo, solo replays, and crew rooms share the crew bay.
- Each pilot card shows a live 3D preview of the flight hull below its portrait.

## 1.2.0

- Press Esc during a run to open the game menu and return to the main menu.
- The squad leader can pause and resume the whole room. Pause holds the tunnel, flight, combat, and all gameplay timers. Multiplayer rooms use protocol revision 11.

## 1.1.1

- Ships break apart at zero shield, with a fireball, shockwave, and tumbling hull pieces. The last blast plays before Crew wiped. Any pending worked answer is available from the results.

## 1.1.0

- Added the Magnetic Sprint before the boss. Orbit the circular wall with the left and right arrows, boost with W, and brake with S. The active route grade controls the obstacle plates, and collisions cost speed.
- In multiplayer the first finisher locks the standings. The rankings stay up for three seconds while the squad flies out together and returns to regular controls.
- The updated course has its own best times. Multiplayer rooms use protocol revision 10.

## 1.0.0

- First stable release of the complete solo and co-op contract, with generated tunnel routes, math weapons, worked answers, and the Shipyard.
- The prebuilt `@gnufred/math-grunts` package includes the WebGL game and the WebSocket server. The `math-grunts` command starts a local launch bay for one to four pilots.

## 0.11.1

- Fire becomes available again if the room reconnects with the same question after an interrupted submission. The typed answer stays in the field.
- Rooms publish state changes, the flight simulation reuses surveyed track geometry, and the cockpit updates labels when their values change.

## 0.11.0

- The shorter combat console sits below the ship. The equation, answer field, and Fire button share a row, with the timer and worked example close at hand. The three Math Bomb problems sit side by side on wider screens.
- Junctions confirm the locked route and flag when your ship needs room at the mouth. The gate guide counts down the next pickup row and highlights the lane your ship can collect from. Approaching hazards get specific flight cues.
- Clearly mark when the clock is held during comms, when a target is cleared, and when the shield gauge is full during recovery.

## 0.10.2

- Taking damage briefly shakes your ship and brings up a soft red tint around the edges of the screen. The tint fades in and out at most once every 1.2 seconds. Reduced motion disables these effects and keeps the shield readout and damage message.

## 0.10.1

- Loose debris shatters into low-poly fragments on contact. Pillars and barriers scatter chips, and the pilot who hits them gets a short camera jolt and a sharper impact sound.

## 0.10.0

- Four live route choices raise or lower the challenge carried to the next section. The easiest course has a clear center line through the boss.
- Harder passages have progressively narrower collision-enabled entrances, debris, pillars, and high and low barriers. Junction cards preview the hazards. Enemies in the next fight scale with the chosen passage.
- The new course has its own local best times. Multiplayer protocol revision 9 synchronizes the generated junctions for the whole crew.

## 0.9.0 · 9 December 2026

- Enemy wrecks scatter shield orbs. Fly close to them in the short recovery stretch after each fight for up to 10 shield per orb and three orbs per pilot.
- The race clock includes recovery stretches. Times on the longer course have their own local records.
- Multiplayer protocol revision 8 shares orb movement and logs each pilot's collection separately.

## 0.8.1 · 9 December 2026

- Published the full solo contract and Shipyard on GitHub Pages. The public build loads assets under the project path and links to the source for the deployed version.

## 0.8.0 · 9 December 2026

- Wrong answers and timeouts open a worked-answer popup with number lines, equal groups, and highlighted steps. Space continues to the next shot while the race and combat run in real time.
- A failed Math Bomb shows all three worked answers to its pilot. Other players keep their own prompts and see backblast damage beside the crew shields.
- Multiplayer protocol revision 7 keeps reviews with their pilot through a reconnect and resumes firing when that pilot continues.

## 0.7.0 · 9 December 2026

- Shield recovery comes from cyan Shield Charge gates, which restore up to 30 shield per pilot who flies through. The cockpit shows the next pickup and confirms how much shield was restored.
- Correct answers fire weapons without restoring shield. Quicker answers give enemies less time to attack.
- Multiplayer protocol revision 6 carries shield pickups and identifies a failed Math Bomb by its backblast details.

## 0.6.1 · 9 December 2026

- Tunnel walls and lights scroll during crew dialogue while the race holds. The actual course and upcoming routes return when flight resumes, with the nearby tunnel lights keeping their positions.

## 0.6.0 · 9 December 2026

- Math now progresses from two numbers to three, then multiplication, multiplication before addition or subtraction, and parentheses. Correct shots advance the pilot as far as their weapon allows.
- Weapon gates and the cockpit show damage and skills. New steps have worked examples and extra answer time, and missed shots show the worked answer.
- Correct regular shots give a base amount of shield plus a speed bonus. The Math Bomb uses three review problems and gives the pilot 18 seconds to solve them.
- Multiplayer protocol revision 5 carries each pilot's lesson and worked corrections.

## 0.5.0 · 9 December 2026

- The squad accelerates through full-length approaches at the tunnel split and merge, then eases back to cruise. The junction stays at 4.5 seconds and the branch walls line up with the mouths.
- Multiplayer protocol revision 4 shares the boosted travel curve and fixed debris positions.

- Expanded cockpit comms from 30 to 120 conversation batches and from six to 18 salvage contracts. Each job keeps its own reveal and closing line.
- Documented the four pilots' backstories, speech, and relationships in [CREW.md](CREW.md).
- Fixed floating ship trim, armor clipping through Patchwork's exhaust, and the Shipyard grid intersecting hulls.
- The weapon console explains wrong answers and expired shots, and reports Math Bomb backblast with each pilot's actual shield loss. Bomb controls show the risk before arming, and the results screen identifies a backblast that wipes the crew.
- Space now continues crew dialogue. Pilots can steer during comms while the course and stopwatch hold. [Keyboard controls](KEYBOARD.md)
- Co-op pilots appear at their steering positions at a shared depth. The local ship is opaque and other crew hulls are 50% opaque.
- Overflow Junction flows straight out of combat. The route cards show a lock countdown and the crew reaches the split in 4.5 seconds.
- Weapon gates burst on contact and new gear locks into the collecting ship. The loadout confirms new gear and gear you already have. Lane eligibility is checked at the gate crossing.

## 0.4.0 · 8 December 2026

- Added the WebGL Shipyard with orbit controls, camera presets, paint and proportion previews, shareable draft links, and PNG export.
- Replaced the shared skiff silhouette with four original crew hulls and distinct palettes.
- The cockpit always shows the four pilot slots. NPC, empty, offline, and downed seats use grey shield tracks.

## 0.3.1 · 8 December 2026

- Re-encoded all four crew portraits from their master images with the imported DH Rebirth converter. The 512 × 512 WebPs are 25% smaller in total.

## 0.3.0 · 8 December 2026

- The launch bay, intake, and first encounter are clear. Authored debris appears farther down both routes and around the salvage yard.
- Human pilots lose shield on wall and debris contact. A sustained scrape charges once until the pilot pulls away.
- Solo wingmates climb over debris in their lane and return to formation.
- The Staple Gun, Overdraft Cannon, Compound Interest, and Math Bomb each have a distinct icon on the cockpit and in WebGL pickup gates.
- Multiplayer protocol revision 3 synchronizes debris and reports the cause of shield impacts.

## 0.2.0 · 8 December 2026

- The Overflow Junction physically splits into two flyable tunnels and rejoins before Impound Patrol.
- Arrow keys steer horizontally and vertically during live math. The active answer keeps focus after a click elsewhere.
- The race, enemies, and attacks hold during dialogue while ships, dust, and cockpit effects keep moving.
- World cells keep their scenery through scrolling. Enemies fly in when they spawn, and hits, ship destruction, and bombs have stronger effects.
- Solo runs show all four crew ships, with three cosmetic wingmates in formation.
- The launch bay and server show the package version. Multiplayer protocol revision 2 adds two-axis controls and shared channel landmarks.

## 0.1.0 · 8 December 2026

- First playable Sewage Intake contract and Divorced Moon boss.
- Solo and private WebSocket rooms for up to four pilots, with live math combat, weapon tiers, Math Bombs, and randomized crew dialogue.
