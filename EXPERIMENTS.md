# MATH GRUNTS experiment log

Each entry records the build and behavior at the time of the experiment. Use the player guide for the current rules and the control map for current bindings. [Player guide](README.md) · [Controls](KEYBOARD.md)

## Soundtrack rotation in 41.2.0

The cockpit now draws one of five remastered suites when the page loads, when a player leaves for the launch menu, or when the crew returns to its lobby for a rematch. Each client remembers its last pick in the browser tab and skips it on the next draw. The scene selects a cue within that suite. The launch menu previews its debrief, and Fast Math uses its race cue. Changing the suite in Music Garage previews that score and leaves the queued run selection in place.

Chromium played the Pages build at its project subpath, launched both campaigns, and checked a Fast Math rematch after advancing the local simulation clock. The French Music Garage fit at 320 pixels and loaded and downloaded a cue from every suite. The Pages build contains all 30 edited MIDI files. Strict lint, 153 tests, and the two-client loopback room check passed. [Score notes](music/README.md)

## Multiplayer hosting guide in 41.1.0

The static launch bay uses the existing build setting for room availability. Its hosting guide links to the latest release so the instructions still work when Pages builds and tagged archives publish on different schedules. The dialog focuses the launch button before opening so the browser restores focus immediately on close.

Chromium verified the full-width button, arrow navigation, Escape, command copying and the French guide at 320 pixels. The documented npm command launched the packaged game. Two browsers shared a room using an HTTPS invite and WebSockets through a loopback proxy that preserved the public host header. The Quick Tunnel command follows Cloudflare’s documented syntax. [Cloudflare Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/)

## Number Nerd’s trivia in 41.0.0

The manual weapon-rank rewrite in 38.0.0 removed the Earth trivia deck and gave Number Nerd regular arithmetic with numbered choices. The cockpit still showed the arithmetic example and a separate field for the choice number. Number Nerd now deals a twelve-card deck with its own seed stream per pilot. The shot uses the equipped rank’s damage and gives 17 seconds to read and choose. The quiz leaves the pilot’s arithmetic practice and family rotation in place.

Two Chromium clients played the encounter in English and French over loopback WebSockets after a seeded flight to room 7. A click and a number key each sent one answer. The pilots could steer, queue a rank change, or use Tab and Enter to choose. The French cockpit fit at 320 pixels and showed the decimal comma on a question and its timeout review. One pilot received a worked fact while the other fired. Both campaigns cleared all 24 scripted runs across six seeds and both sets of forks with eight-second answers and three autopilots.

## Shared spaceship and spacesuit rules in 40.0.0

The old suit ignored Math Tunnel hazards and had special hit rules in the flight minigames. Ejection now gives the pilot 25 shield, with ship steering, collisions, and enemy targeting. Attacks deal one quarter of their normal damage. A race mine counts once per crossing, so the impact that destroys the ship leaves a fresh suit. The next mine can destroy the suit. A crew of four suits cleared a patrol and rebuilt all four ships at the next repair gate.

Two Chromium clients played on one machine over WebSockets with a seeded low-shield start. The ejected pilot kept the open question, steered, fired a five-point shot, and took a later enemy hit. Both seats saw the repair restore the ship and 100 shield. The French suit badge fit at 320 pixels. Scripted crews using eight-second answers and three autopilots cleared 24 runs across both campaigns, six seeds, and both sets of forks.

## Live Math Bomb in 39.0.0

The old bomb took over the course clock and interrupted the crew’s shots. The fuse now lives in the bomber’s question slot and uses the course clock. Two Rank 1 problems share twelve seconds, keeping the previous six seconds per problem. A miss or timeout gives the bomber a worked answer. Clearing a wave or ending a Gallery fight retires its outstanding questions before the next fight can accept a late answer.

Two Chromium players in English and French shared a WebSocket room on one machine. The guest submitted their existing answer and saw the same detonation as the bomber. Reconnecting restored the bomber’s remaining fuse. A miss opened the bomber’s worked answer, and clearing the fight with an open fuse canceled it. The guest’s blaster also kept firing during the Gallery bomb. Simulation tests cover timeout, shield totals, repeated submissions, and a late submission after entering the next room.

## Weapon rank shortcuts in 38.0.2

Plain Equals now raises weapon rank. The shortcuts activate the cockpit buttons, so disabled ranks and hidden controls use the same rules as clicks. Chromium verified Minus and Equals with regular and bomb answer fields focused, both keypad aliases, the two rank limits, the Escape menu, and the French keycap at 320 pixels.

## Main-menu ship in 38.0.1

The selected card used to shift the background ship sideways. The ship now uses the opening position for the current viewport and hovers independently of selection. Chromium confirmed a stable position while changing cards with the keyboard, mouse, and simulated controller. The English desktop and 320-pixel French menus could still launch their chosen campaigns, and the arrow keys steered during the briefing.

## Manual weapon ranks and repair gates in 38.0.0

The crew now chooses math types and a starting rank in the Crew Bay. Each regular shot locks its math type, clock, and damage when it opens. The first prototype let the captain target the boss before the assigned escort. That left a drone firing while the captain worked on the boss and made Earth's finale consistently wipe a crew using eight-second answers. The finale now lets pilots clear their own escorts first and uses longer intervals between missile volleys. Math Tunnel armor breaks give the crew a short gap to answer. Repairs refill all four seats and rebuild grounded pilots at the crossing. They carry score, practice, and ammo through the gate.

Seeded solo checks used seeds 1, 3, 4, 5, 28 and 517 with three autopilots, no bomb, and the Addition Lv. 1 loadout. At eight seconds per correct regular answer, both campaigns cleared every seed on both sets of forks with the human ship intact. The slowest run took about 270 seconds. At twelve seconds on the left route, Salvage cleared five of six seeds and Earth cleared six. On the right route, Salvage cleared five and Earth cleared four. One wrong answer in the finale at eight-second pace still let all twelve crews clear the left route, with the human pilot ejected in one Earth run. These checks use scripted steering and answer times.

Chromium exercised the checkbox rotation, printed examples, keyboard and number-pad rank changes, continuous flight through a repair, and a 320-pixel French Crew Bay. Two loopback WebSocket clients kept separate math types, ranks, and question clocks and shared the repair through a seat reconnect. The maintained room check also covered Fast Math. Seed 517 cleared both campaigns and each standalone flight contract with one and four scripted human seats.

## Campaign chatter in 37.1.0

Seed 28 played a food court joke after Compounding Error in arbitration. The midpoint now draws a cargo fraud exchange that works after either Level 1 miniboss. The Moon’s existing reveal names the cargo from the briefing. Earth’s two miniboss variants find different evidence of the same command source, Elon’s ship. His challenge works for both remainders and equations.

The ISS portrait card used to hold flight before the room had surveyed the landmark. The live call now uses the same rail window as the station model, after the fork locks. It disappears when the squad passes the station. A short approach aside can play after the first gate, giving the midpoint its own space. Crew reactions distinguish ejections from losses and hits from a bomb that finishes all its targets.

The seeded playtest cleared 32 runs across both campaigns, the four room orders, both minibosses, and the all-left and all-right routes. Two Chromium seats finished each campaign over loopback WebSockets with scripted piloting. The English and French portraits delivered the same cards, waited for both players to press Space, and reached the same debrief. Both seats saw Wrench’s call while the flight clock advanced. The French flyby card fit at 320 pixels. The standalone room check also passed its seat-resume check.

## Shared campaign rooms in 37.0.0

Both full campaigns build twelve scored rooms from the same itinerary. The seed can swap the flight rooms and the late math rooms independently. Four shared gates sit in the intake and after merges B, C, and D. Right grades now expire after the next encounter, so a difficult passage cannot raise the rest of the run. The two campaign midpoints use the existing story cards before the next fork.

The old Gallery tap check carried a different altitude into its new entrance. Lining up the opening patrol before firing reproduced the one-tap kill and verified that two pilots could collect the same shield drop independently. The campaign Fast Math board now shows the same per-target points in the answer prompt and the board. The course banks those base points with the room's grade multiplier.

Scripted crews cleared all 128 combinations across both campaigns, the four seeded orders, and all sixteen ways through the forks. Another 68 runs skipped all upgrades and took every left branch. Salvage Run took about 185–209 seconds with one scripted seat and 141–147 seconds with four. Orbital Collection took about 164–179 seconds with one and 117–121 seconds with four. The one-seat orbital run can end with an autopilot ship carrying the crew after the human pilot ejects. Those times are active flight time with scripted answers and steering.

Two Chromium clients on a loopback WebSocket server cleared each campaign in English and French. Both saw the same twelve-room report, took distinct upgrade choices at four shared gates, and had private Fast Math prompts on a shared clock. The board closed at its time limit and showed its recap over live flight. The interactive design page worked from the built client and from standalone HTML at 840 and 320 pixels. The standalone boards and seat-resume path passed the loopback transport check.

## Customs Serpent in 36.0.0

The Serpent stays at one station and rotates its opening on the shared race clock. Its starting angle leaves enough steering time after the first math boost. The long approach stays clear of plates, and the next math cue starts after the repair orb. The collision sweep checks both ends of the hull's passage, including a wing that fits on entry and clips the edge on exit.

The first close-up showed flicker where two armor faces met on the same plane. Replacing the two outer edge plates with the shoulder castings gave each part its own surface. The gate outline marks the actual opening and stays visible against Earth.

Scripted keyboard input took the boost and cleared the gate in 576 seeded attempts across the six layouts, both route grades, and all three answer lanes. In a Chromium room over loopback WebSockets, one pilot used the arrow keys to take the math boost, clear the gate, and pick up the shield orb. The other hit the coil once and continued at reduced speed. Both clients shared the rotation and standings and continued to Orbital Crossfire. English and French Junk Yard previews rendered with the shield orb and rotating gate clips.

## Orbital Crossfire in 35.0.0

The Recall Relay replaced the Foreclosure Tug in Level 2. Its missiles close on a cruising ship at about 40% of a patrol bolt's speed. Four missiles leave two adjacent lanes open. Below half shield, the next warning promises a five-missile spread with one open lane. The simulation saves the firing lanes when the warning begins so a shield break cannot change a spread the crew has already lined up to dodge.

Seeded runs defeated the Relay with one human seat on the lower route and with four on the upper route. Level 1 and the standalone Gallery still field the Tug. Chromium rendered the new rig and its launch animation in the Junk Yard, including the French view at 320 pixels. Two browser clients in a loopback WebSocket room saw the same warnings and missile paths in English and French. The first spread hit the pilot in a marked lane for nine shield while the other flew through the gap. Both clients registered the boss's defeat and continued to the ISS flyby.

## Crew Bay keyboard launch in 34.0.3

Left and Right select available pilot cards in order. Enter uses the focused pilot and the existing Start or Ready action. On a narrow viewport the sticky footer can cover a focused card. The Crew Bay scrolls that card above the footer so its preview and selection remain visible.

Chromium reached the Level 1 intake entirely by keyboard, started Level 2 from a Tab-focused pilot at 320 pixels, and launched solo in the Pages build. In a two-client loopback room, both pilots skipped occupied seats and the host could start after the guest marked ready.

## Launch navigation in 34.0.2

The arrows follow the campaign column and the room row. Down from the last level selects Host, and Up from either room button returns to the last level. Focus can scroll a card into view. Using pointer movement for mouse selection keeps a stationary pointer from changing the highlight during that scroll.

Chromium exercised both room actions and native code-field editing in a loopback build. The French menu fit the focused shortcut at 320 pixels, and a simulated gamepad followed the same directions. The standalone Pages build opened Level 2 with the vertical controls.

## Launch menu in 34.0.1

The launch menu uses the playable campaign list. Chromium showed two cards in English on desktop and in French at 320 pixels. Enter opened the Salvage Run Crew Bay and selecting the second card opened the Orbital Collection Crew Bay.

## Automatic Magnetic Sprint in 34.0.0

The Sprint uses its original neutral cruise speed for humans and autopilots. Math gates award the temporary burst. Plates and Spider claws slow the pilot they hit, and mines retain their lethal contact. Removing the crew collision sweep lets pilots share a lane without changing each other’s speed or heading.

Two Chromium pilots in a loopback WebSocket room crossed at the same station, shared standings, and entered the next sprint together. W, S, and a simulated vertical gamepad axis produced no race commands. The French touch layout showed two steering and two roll controls at 320 pixels. Seeded runs with one and four human seats cleared all five standalone races and both campaigns.

## Shared upgrade gates in 33.0.0

The two steering offers and center lane became one gate and a five-second selection hold. The flight clock stops at the surveyed gate, each pilot locks their own choice, and the session grants those choices together. Math Bomb charges moved into the gate menu. Combat wrecks now provide shield orbs and debris.

Chromium verified a solo selection with arrows and Enter, a five-second idle timeout, and independent number-key and mouse selections in a two-pilot WebSocket room. The first French layout clipped its last choice at 320 pixels. Letting each description span the level column kept every choice visible at 320 × 568. Seeded playtests cleared both campaigns and all five standalone Gallery rooms. The suite covers repeated upgrades, timeout, and reconnect during selection.

## Gallery blaster in 32.0.0

The floating equation cells supplied the Gallery's five blaster power levels. The Gallery now uses its original starting damage of 18 for ships and 4.5 for spacesuits. Autopilots steer toward patrols and nearby repairs. Protocol 37 sends the same Gallery patrol and projectile data to every pilot. Normal uses a fresh best-time record for the changed combat.

Chromium verified a solo patrol kill and a two-pilot WebSocket room through its first room change. Both clients shared shots, shield drops, and damage scoring. The room rejected a protocol 36 join. Seeded runs cleared all five standalone rooms and both 13-room campaign routes.

## Level 1 portrait launch in 31.1.1

The gantry change first added the runner meshes, gait, renderer, and a special dialogue clock. It also introduced the campaign picker. Earth later reused the geometry module for its orbital models. The launch now uses the original portrait exchange and its regular flight hold.

Chromium reached the Sprint in solo and opened the intake from shared English and French portraits in a local WebSocket room. Eight seeded run pairs matched the route plans and outcomes. The largest timed difference was 0.40 seconds in solo. The Pages bundle has no gantry assets or selectors.

## In-flight overlays in 31.1.0

### Escape menu

Chromium verified focus wrapping, both activation keys, and focus returning from Controls and to an unfinished equation. In a loopback room, the French pilot could pause and resume as squad leader while the English host skipped the hidden Pause option. The focus ring and shortcut hints fit at 320 pixels.

### Level 2 story

The orbital briefing used to move on after 4.25 seconds per card. The briefing, station, board meeting, and victory exchanges now wait for Continue. Automated tests held these exchanges for 25 seconds at a time. Two Chromium pilots stayed on the same first card past the old timeout and opened Earth Arrival together after acknowledging all four cards.

## Local production startup in 31.0.1

The checkout's existing `dist/` let Chromium load v0.11.1 while `npm start` reported a v31.0.0 server. Starting from that same directory of browser assets, the updated command rebuilt the client before opening the server. Chromium displayed v31.0.1 and opened the Earth solo lobby.

## Level 2 rhythm audit in 30.2.1

The original MIDI events followed a 144 BPM grid across all 70 bars. The rhythm drafts exposed a busy Sprint bass pattern and a mismatch between the extra breakbeat kicks and the bass accents in the Gallery and boss themes. Steady eighth-note upbeats clarify the Sprint. The breakbeat bass now follows the added kicks, and a quiet rim hit carries the debrief through its last bar. The full mix puts the main Gallery and boss hook accents on stronger beats.

The six full MIDI files matched the bass and drum tracks in their rhythm drafts. Chromium rendered both passes with loop lengths within half a sample of the bar grid and sample jumps below 0.002 at the seams. Six regular in-game cue changes landed on outgoing downbeats. The victory fanfare played once at departure. Strict lint and 152 tests passed.

## Junk Yard level picker in 30.2.0

Choosing a level from Ships opens that level's Enemies tab. The boss roster includes the two encounters shared by both campaigns. A model that matches the new filter keeps its current pose and animation. The level is saved alongside the current model and camera preset so the same view opens from a shared link.

Chromium verified both rosters, the orbital landmark, the Relay Skimmer and Array Marshal models, and the French model and level pickers at 320 pixels. Older ship links still opened their saved camera. The same campaign picker styles and labels worked in the Music Garage, where the Level 2 Gallery cue played through the jukebox. Strict lint, 151 tests, the package archive, and the Pages build passed.

## Orbital MIDI score in 30.1.0

The first render put the debrief at about the same loudness as the boss track. Lower MIDI channel levels gave **Downlink at Dawn** more room to settle. The final Gallery mix measured −18.9 LUFS with a −3.3 dB true peak. The debrief measured −19.7 LUFS with a −6.0 dB true peak. All five loops held the 144 BPM grid, with a boundary jump below 0.002 in the browser's normalized samples.

Chromium tested the Garage collections, keyboard selection, ongoing playback while browsing, MIDI download, and the French layout at 320 pixels. Six in-flight changes landed on outgoing downbeats. The victory cue played once and handed off to the orbital debrief. The original eight MIDI files matched their previous checksums. Strict lint, 149 tests, the package archive, and the Pages build passed.

## Matching the campaign encounters in 30.0.0

Both levels now schedule five bosses in thirteen rooms. Earth shifts one Gallery patrol per intact ship to the Grok escort in the finale. The same counts hold across all six Gallery layouts and all eight combinations of the first three route choices. With four intact ships the bypass schedules 20 ordinary enemies. The full pressure route schedules 28 and can bring up to four more in as reinforcements. The Relay Skimmer fills the fourth ordinary enemy slot on Earth.

Putting the new boss on the final grade 5 stretch cut the four-seat pressure clear rate from eight of eight to four of eight at a 3.5-second answer pace. Moving the Array Marshal ahead of the last fork, reducing its shields, and giving its first missile more warning restored all eight clears. No clear or wipe outcomes changed across the final paired Earth runs at 3.5 and 5.5 seconds. The 64 paired Level 1 summaries matched in full.

Chromium rendered both models and their animations in the Junk Yard and verified their French names at 320 pixels. Two localhost WebSocket pilots saw the same new enemies, completed all 13 rooms, and received the same debrief and victory flyout. Strict lint, 148 tests, the package archive, and the Pages build passed.

## Earth victory flyout in 29.1.0

Wrench's ship overlapped the captions in the first framing. Lifting it in the formation keeps its silhouette above the panel. Each pilot banks out on a different path using their own thrusters, with a pale slipstream that builds as they accelerate. Reduced motion keeps the crew in formation and uses a localized burst for the rocket.

The final hit stops the run clock. The room's shared story clock runs both captions and the departure, while each cockpit starts the two-bar MIDI at its current position in the scene. The solo Chromium checks covered both languages, the 320-pixel layout, Space, reduced motion, and a single playback of the fanfare. Two Chromium pilots in a localhost WebSocket room ran all twelve rooms, saw the same caption and departure timing in English and French, and received the same debrief and run time. Strict lint, all 147 tests, the package archive, and the Pages build passed.

## Earth orbit in 29.0.0

Earth uses the shared flight rules and scores gold scrap at 24 base points. The ship that reaches a tag first consumes it for the squad. The first Earth tests ended too quickly with Addition starting at level 3. The second pass raised the orbital patrol and boss shields and kept the short missile warning and boss recovery drops.

With 3.5-second scripted answers, sixteen Clear Orbit runs cleared across one and four human seats. All eight four-seat crews on the pressure route reached grade 5 and cleared. The eight solo pressure runs wiped. With 5.5-second answers, the sixteen Clear Orbit runs still cleared and the pressure crews wiped. Forty paired runs across the existing five modes matched their 28.1.0 results.

The first Earth render stretched the map at the visible pole. Tilting the globe and turning the map brought a coastline into the chase and Gallery views. The French quiz fit above the flight controls after its three choices moved onto one row. The rocket's forebody uses one main shell with a separate belly plate, so the two skins no longer intersect along the nose. All five new enemies and bosses and the ISS model were inspected in the Junk Yard.

Two Chromium seats on localhost cleared all twelve rooms, shared twelve salvage receipts and the debrief, and kept their quiz and reviews private. The French seat resumed during the ISS flyby. The static Pages build loaded the Earth WebP under `/math-grunts/` and launched Level 2. Strict lint, 146 tests, and the package build passed.

## Level 1 crew opening in 28.1.0

All four pilots run along a salvage gantry before the intake. The first portrait-width framing put the outer runners against the edges. Moving the camera back on narrow screens keeps their silhouettes clear above the mission card. The run cycle plants feet in deck space during contact. A reduced-motion setting holds the camera and crew in one pose.

The on-foot briefing uses the room's dialogue clock. It holds the ships in launch formation and starts the intake with the flight clock at zero. Sixteen paired runs against 28.0.0 matched the room plans and clear or wipe outcomes. Some solo times shifted by up to one second and scores by up to 32 points with the new launch formation. The four-pilot comparisons matched their earlier times and scores.

Chromium verified the English desktop and French 320-pixel launch screens, automatic finish, Space skip, reduced motion, and steering at the intake. Two Chromium seats on a localhost WebSocket room saw the same briefing age. Both had to vote before the intro skipped, and both received the same first intake frame. Strict lint, 142 tests, the package archive, and the Pages build passed.

## Off the Clock in 27.0.2

The debrief cue used a second kick an eighth note after the rim click and held a pad close to the piano’s register. The revision pairs the downbeat kick and beat-three rim click with bass accents. Lower chord voicings give the piano space, and two short vibraphone replies sit in the rests. The dominant leads into a held D minor triad before the loop repeats.

The game synth rendered both versions at 13.333 seconds, with matching measured loop endpoints and integrated levels within 0.1 LUFS. Chromium played and downloaded the new MIDI from Music Garage. A seeded Math Challenges clear started the debrief on the next downbeat, with the tunnel cue fading 55 ms before it. Strict lint, the test suite, and the Pages build passed.

## Junk Yard ship list in 27.0.1

The Ships category now shows the four pilot ships. Previously shared spacesuit links open the corresponding pilot’s ship at the saved camera angle. Chromium verified the English desktop list, the French picker at 320 pixels, and the saved links. Strict lint, the test suite, and the Pages build passed.

## Accumulating Math Tunnel weapons in 27.0.0

Rotating through individually ranked weapons initially made a new level 1 type dilute stronger shots. Several scripted crews reached the last boss with too little shield. The verified build grants 14 damage to the whole loadout per pickup, plus the firing weapon's own damage. A duplicate raises the level for just its own operation. The three stops share a seeded offer order, with the center always available to keep the current loadout.

All 32 scripted bypass runs cleared across Normal and Math Challenges with one or four human seats. Solo pressure clears rose from 7 to 10 out of 16 paired runs. The 48 paired standalone Fast Math, Gallery, and Race results matched 26.0.1.

Chromium verified a keyboard pickup and receipt at each stop, Division levels 1 through 3, a worked division miss, and the center skip. The French 320 × 568 cockpit uses two columns for multiple owned weapons and keeps the answer panel clear for four types and the longest Compound prompt. Math Bomb entry and backfire passed in both supported combat modes. Strict lint, 141 tests, the package archive, and the Pages build passed.

Two Chromium cockpits and two scripted seats used the production WebSocket server on localhost. All four crossed the three stops with independent choices. The host received Division level 2 from the same recovery gate that gave the guest Division level 1, and both browsers matched the server's final loadouts. The room smoke test also passed reconnect and private-prompt checks on protocol 34.

## Math Bomb answer navigation in 26.0.1

Enter and Space used to trigger native form validation while the fuse still had empty answers. The math console now advances to the next blank and wraps to skipped fields. A complete answer set submits as one action.

Chromium verified both shortcuts in the Math Tunnel and in the French Gallery at 320 pixels. The checks covered out-of-order answers, held keys, the active fuse, and a deliberate wrong-answer backfire after all fields were filled. An ordinary math shot used the usual validation and submission flow. Strict lint and all 139 tests passed.

## Fast Math crew flight in 26.0.0

Fast Math scored all four pilots while its renderer hid the wingmates and its input path held their positions at the center. The mode now uses the regular launch formation, tunnel steering, and wingmate rendering. Each board owns its shield penalties. The room shares ship poses and forward shot cues, and the cockpit keeps its own targets, answers, and impacts. The portrait camera frames the crew above the answer console.

Chromium verified autopilot fire and touch steering on a 320 × 568 French solo cockpit. Two Chromium cockpits and two more localhost WebSocket seats saw the same moving squad, including a keyboard roll with an answer focused. After a ship loss, both cockpits drew three ships and kept all four score rows. Finish times and results matched 25.0.1 in 40 paired seeded runs across all five contracts. Strict lint, 139 tests, the package archive, and the Pages build passed.

## Repo Clamp in 25.0.1

The Repo Clamp replaces the pouncing cat with a First & Final repossession drone. Four jaws open during the lunge. The Junk Yard now fits the deployed pose so the jaws stay in frame through the preview.

The room payload and seed streams carry the same values. Intake and branch plans matched 25.0.0 across 64 seeds, and all 14 scripted contacts matched the earlier shield loss and impact. Chromium verified the warning, seven-shield intake hit, and Junk Yard model in English and checked the cockpit and legacy exhibit link in French at 320 pixels. Strict lint and the test suite passed.

## Opening minigames and longer Sprints in 25.0.0

The Gallery and Sprint used to follow the fourth fork. Three seeded comparisons on the bypass and pressure routes reached the Gallery at 1:45–2:05 and the Sprint at 2:03–2:23 of active flight. Normal now puts both grade 1 rooms after the intake, ahead of the first Math Tunnel fight. The contract still has 13 rooms.

The timed Sprint grew from 320 to 480 units. The extra stretch adds curved track, three grade 1 plates, one more memory boost, and further plates and a mine at higher grades. Both minigames draw from six authored layouts. The standalone contracts choose five distinct layouts while climbing through the grades.

In 128 seeded checks with one or four human seats, the Sprint opened at about five seconds and the Gallery by twenty seconds of active flight. Four idle seats reached both rooms with shields intact across 32 seeds. A four-seat Chromium and localhost WebSocket run of Chicane into Crossfire reached the Gallery at 17.45 seconds. The wall, ships, camera, and obstacles followed the same bends, and the Gallery cutaway joined the Sprint turnout without a jump. Both standalone modes cleared all five grades in four-seat localhost rooms.

All 48 scripted Normal runs reached both rooms. Six solo pressure runs wiped later in the contract. Strict lint, 138 tests, the package archive, and the Pages build passed.

## Manual tunnel turns in 24.1.0

The cockpit stored every ship as an offset from the rail, so a held offset carried a human ship around each bend. Manual steering now holds a world-space heading. The collision sweep projects that heading into the entrance at the moment the ship crosses it. The cockpit points out which way to steer toward the opening, and autopilot ships use the rail to follow the squad.

Chromium verified a keyboard turn through the pressure mouth and an idle scrape with the French approach cue at 320 pixels. Two localhost WebSocket pilots agreed on positions and damage. Autopilot guided the disconnected seat, and the pilot resumed manual steering with their existing position. All 64 paired Normal and Math Challenges runs matched their prior clear or failure result when the scripted pilots steered through the bends. The 12 standalone Gallery and Race result comparisons matched in full.

## Connected Race and Side Shooter rooms in 24.0.2

Each Gallery room used to turn the camera forward during its firing break. Each Sprint also flattened the cylinder while the crew regrouped. Adjacent rooms now share the side camera or magnetic wall through that interval. The next Sprint's fixtures are visible ahead of the join, and the renderer keeps those meshes when the new race starts. The recap timing and room rules stay the same.

All 48 paired seeded debriefs matched 24.0.1 across Gallery, Race, Normal, and Math Challenges. In Chromium, each of two four-seat localhost rooms cleared all five grades. The Gallery held the side view across all four firing breaks with the French recap visible at 320 pixels. The Sprints stayed on the round wall through all four handoffs, and a pilot reconnected during room 3. A custom mixed schedule joined consecutive Gallery and Sprint rooms at the same grade.

## Side Shooter projectile colors in 24.0.1

Patrol bolts use a light-blue core and trail. The same palette carries through the shot's muzzle flash and impact. A Chromium gameplay capture showed the blue bolt crossing the Gallery alongside lime crew fire. The spacesuit laser uses cyan.

## Two weapon choices in 24.0.0

The contract used to open with a duplicate Staple Gun and repeat a weapon row after every junction. Two choices now cover the whole Math Tunnel. The first Overdraft Cannon arrives at 2.1 seconds of flight, down from 5.5. The second row sits inside the Warden's existing shield recovery and allows each pilot to move one rank in either direction or keep their gun. Junctions whose two passages lack late barriers merge 1.8 seconds sooner.

In the first pass, an autopilot chasing a shield orb could cross the downgrade lane. When the human kept the Staple Gun, the accidental downgrades left the seeded squad short of damage for the final boss. The outer gates give the recovery orbs more room, and wingmates use the upgrade lane through the crossing. Seed 1 cleared in 246.75 seconds with the revised crew and a human pilot still on the Staple Gun.

Across 64 paired Normal and Math Challenges runs, 57 cleared on this build and 50 cleared on the previous build. The 50 shared clears were a median 12.95 seconds faster. All 12 standalone Gallery and Race result comparisons matched. Chromium checked keyboard pickups and the French cockpit at 320 pixels. Only the local pickup bursts the visible gate. Wingmates still show a weapon transfer. Four localhost WebSocket pilots took different gates in the same row, and a reconnect preserved the pilot's new weapon.

## Five-room Side Shooter and Race in 23.0.0

The standalone schedules open at grade 1 and advance through grade 5 using the existing Gallery and Sprint simulations. Room transitions bank the score and keep pilot shields. Gallery power starts at level 3 in each new room. The track keeps every minigame entrance and completed Sprint turnout so each room follows the previous one along the same rail.

All 48 seeded runs across the two formats and one, two, or four scripted human seats cleared five rooms. Another 32 seeded Normal and Math Challenges runs matched their previous results. In Chromium, two localhost rooms with four WebSocket seats each reached the shared debrief. The four camera handoffs kept forward motion in each mode. The Gallery took 90 seconds of flight time, and the tested Sprint contract took 57.82 seconds. A Sprint seat dropped and resumed during room 3. The Crew Bay and cockpit were checked in English and in French at 320 pixels.

## Cockpit focus and MIDI retries in 22.1.1

Chromium reproduced Space reopening Sound or the game menu after close. The dialog had returned focus to its button during Gallery flight or crew dialogue. Closing either overlay now passes focus back to the current cockpit control. Keyboard, controller, and answer handling share the same check for open modal dialogs.

A delayed MIDI failure stayed cached if the player switched tracks before the request failed. The cache now evicts the failed request as soon as it settles. A regression test reproduces the reversed completion order, and Chromium retried the track with one click after playing a different cue.

The seeded matrix checked all five modes in 176 scenarios with one and four human seats. It produced 148 completed contracts, 16 Fast Math standings, and 12 solo pressure-route wipes, with valid rosters and scores in every case. Localhost WebSocket checks covered seat resumption, shared Sprint scores, four-seat Gallery pickups, and four-seat Fast Math standings. Chromium also verified live answer restoration, a round ending while Sound was open, and the two sliders in both languages at 320 pixels.

## Independent sound levels in 22.1.0

The cockpit uses separate music and effects gains. A music change in the Garage updates the same saved level. Chromium restored the previous range input position after returning from the Garage with Back, so both pages reapply their saved levels on the next animation frame.

Chromium verified both mute directions, the Web Audio gain levels, and the values after reload and Back. The two sliders fit the English and French touch layouts at 320 pixels. In a live Math Tunnel question, adjusting Sound left the run clock active. Escape restored the typed answer and the next press fired it.

## Gallery equation speed in 22.0.0

A cruising pilot now closes on equation rows at 8.25 flight units per second, down from 11. The row’s planned crossing station anchors the motion. The renderer, HUD, autopilot, and collision sweep use the same drifting position. Rows near debris are timed to keep their clearance at both ends of a pilot’s lead range.

Chromium measured 75% of the previous approach speed and verified correct and incorrect pickups with keyboard and French touch controls. Four localhost WebSocket seats saw the same moving rows and collected them independently. The seeded standalone Gallery and mixed Normal run both completed. The bomb test now disconnects a pilot just before contact, so it checks whether autopilot can take the pod without depending on the bot’s approach to a math row.

## MIDI score rewrite in 21.2.0

The first score placed bass, drums, and replies on several different subdivisions. A fixed 124 ms echo also repeated every pitched attack, including the bass. The new score pairs each bar’s melody with its harmony, gives the kick and snare clear accents, and repeats short motifs before varying their endings. The browser voices use their own attacks and releases with room for the lead and percussion.

Chromium rendered all seven loops with peaks at or below 0.68 and a maximum loop seam step below 0.002. A seeded mixed run selected the tunnel, boss, Gallery, Sprint, final boss, and debrief cues on bar lines. The previous cue began fading 55 ms before each measured handoff. Fast Math launched on its own downbeat, and Music Garage played all seven cues and downloaded the new race MIDI. The before-and-after race preview is level-matched so the groove is easier to compare.

## Crew comment timing in 21.1.2

Six seconds gives players three more seconds to read each Meet the Crew comment. The progress bar also drives the rotation. Chromium verified automatic advance, hover pause, a fresh countdown after a click, and French touch playback with reduced motion.

## Smaller crew hulls in 21.1.1

The flight renderer uses 75% of the authored ship size at each pilot’s rail position. Measuring the exhaust mounts before scaling lets the flames and braking ribbons follow the hull. The Sprint wall glow narrows with the ship and keeps its contact on the tunnel wall.

In the same seeded Chromium frame at 1180 pixels wide, Vesper’s projected hull width went from 251 to 182 pixels in the Math Tunnel. In the 390-pixel Gallery it went from 58 to 43 pixels. Fast Math and the Sprint also had more room around the crew. Boost and brake effects tracked the scaled hull, and both browsers in a localhost WebSocket room rendered the same scale for all four pilots.

## Junk Yard in 21.1.0

The old hull editor is now a catalog of 18 exhibits. It opens the ship, spacesuit, patrol, and boss meshes from flight and drives their original effects with short repeatable sequences. The Spider’s feet normally stretch along the race corridor. The exhibit brings them into view together and keeps their sweep motion and shield drop.

The first framing pass left the ship hulls small inside the desktop viewport. The camera now scales each whole model uniformly, with extra space on narrow screens for moving parts. Reduced-motion browsers open on a still frame and can start playback on demand.

Chromium opened all 18 exhibits and checked playback, orbit while paused, French and English layouts at 320 pixels, and descriptions without WebGL. A legacy link retained the pilot, camera preset, and language as it opened the new page.

## Weapon gates and the Math Bomb in 21.0.0

The old center slot was 2.56 flight units wide. It now takes a 4-unit lane and wins any overlap with its neighbors. The HUD uses the same selector as the gate crossing. A seeded wreck drops the bomb as a separate pod, and the pod goes to the first human sweep that enters its pickup bounds. A seeded solo Gallery verified that General could pass through the pod on autopilot while it stayed available.

The bomb uses a separate fuse so the Gallery and Math Tunnel can hold at their current station. The pilot can still steer, and co-op teammates keep their unanswered problems. Applying damage through the normal combat owners gives each actual hit one score entry and each wreck one destruction event. A successful blast sends its target positions to every client.

The first phone layout put the worked answer over the backfire and most of the radio line. The final version gives the impact a brief beat before showing the worked answer, then docks the crew line in that panel. Chromium verified a Warden kill, a Gallery patrol blast beside the Foreclosure Tug, and a French backfire at 320 pixels. Two localhost WebSocket clients agreed on the pickup and blast, and the owner resumed the same private fuse after disconnecting.

## Wipe dialogue in 20.0.1

The crew reaction leads the scrollable wipe debrief with a larger portrait and dialogue. Keeping it inside the debrief leaves the return buttons in view when the text wraps. The first phone check still picked up the overlay’s width limit, so that rule now applies only to reactions outside the debrief.

Chromium verified the English desktop and French 320-pixel layouts after a full crew wipe. The final line remained on screen, and returning to the Crew Bay cleared it.

## Shared room scores in 20.0.0

The schedule gives Normal 13 rooms and Math Challenges 11. The fork, branch, and merge share a score at the chosen grade. Combat and recovery share a room, with shield repair recorded separately from damage. Story cards hold the clock and the score. Wipes and cutoffs preserve the interrupted room’s points.

The first debrief layout let the expanded route map overlap the pilot table on desktop. Grouping the run summary in one grid cell lets the pilot table start below the map. The phone layout puts the table and map in sequence and leaves space for four-digit room scores.

Seeded CLI runs cleared all three standalone flight modes and Normal. The pressure-route script with seed 517 wiped at the Divorced Moon at 174.95 seconds on both 19.0.0 and 20.0.0. The maintained hard-route test cleared all 13 rooms with both one and four human seats. A scripted Sprint at grade 1 earned 400 points in 8.42 seconds at cruise and 612 in 5.50 seconds with boost. Chromium checked the Normal score and route map on desktop, the French Gallery at 320 pixels, and matching Sprint scores and finish times in two localhost WebSocket clients.

## Runtime boundaries and playtesting in 18.0.1

The session delegates seat lifecycle to the crew roster, track survey to the course route, and swept contacts to rail flight. One reset path clears run state before launch and after debrief. The math console keeps answer focus and acknowledgement state across the UI's menu and flight updates. The room client checks frame envelopes and waits for the seat acknowledgement before passing a snapshot to the cockpit.

The seeded CLI advances the real session loop and uses ordinary inputs for steering, comms, and shots. It can stop at a checkpoint and continue interactively, including a deliberate miss or a timeout. The loopback check starts the actual room listener and verifies a seat can resume with its score. Both checks use the existing Node dependencies and can return compact JSON. [Playtest guide](docs/PLAYTEST.md)

The first parity run used an invalid Fast Math tier in the scratch driver. Using the protocol's expert tier let the same scripted run finish on both versions. Comparing against 18.0.0 matched 2,993 snapshots across six runs after normalizing the per-run UUID, including a pressure route, a wrong answer, shared pause, reconnects, and relaunch.

Chromium verified desktop answer focus, steering while typing, pause and resume, and Space for a worked answer. It also checked the French 320-pixel tile puzzle and a live two-client reconnect with an interrupted shot. The loopback CLI, strict lint, 127 tests on Node 24, both production builds, and the package archive check passed.

## Navigation rooms in 18.0.0

The old 8.475-second branches used one shape and stretched a sparse set of placements over it. The new 11.4-second branches carry four to twelve hazards, depending on grade. Six seeded recipes shape staggered debris lanes, bends, and short constrictions. The intake starts obstacle practice, and the shorter fork approach and exit cut waiting around the branches. Grade 1 contact now costs 7 shield after full-strength scrap hits left centered pilots short of shields for the last fight.

The first cat pass placed its face behind the wingmates in the cockpit view. Cats now pounce from higher in the tube and the autopilots dip under them. Cat and saw sweeps finish before the collision plane. The threat display calls each hazard by name, and a collision sends the same event to the crew while the hazard stays in the room.

A geometry sweep checked 800 seeded branches, 160 per grade, for joined rails and a reachable line through the obstacles at normal steering speeds. Chromium verified all four paws, 7 shield lost on cat contact, a live keyboard dodge past a saw, and the warning at 320 pixels in French with reduced motion. Two localhost WebSocket seats agreed on three rooms and both hazards' collisions. Strict lint, 126 tests on Node 24, both production builds, and the package archive check passed.

## Live mode handoffs in 17.0.0

The section recap used to hold the outgoing stage for two seconds. That hold picked the radio corridor in WebGL and blocked the incoming mode's controls. The session now records the finished section and starts the next mode at the same time and rail station. A bottom HUD shows those frozen totals for two seconds of flight. The Sprint uses its regroup glide for standings, and finished contracts go straight to the debrief.

The first bottom layout pushed the active panels too high on a narrow phone. Putting all four pilots across one table lets each metric use a single label. The dock measures its height to clear the live panels and touch buttons in both languages.

Chromium verified the three mixed-mode handoffs and direct debriefs for a mixed run and Fast Math. A French check at 320 pixels verified the dock's position in the Gallery and Sprint. A four-seat WebSocket room on one machine finished the full mixed route and saw the same recaps. The browser seat fired and boosted with the previous section's recap visible. Strict lint, 125 tests on Node 22 and 24, the installable package build and archive check, and the Pages build passed.

## Doubled boss HP in 16.0.2

The Math Tunnel and Seizure Gallery use one starting shield calculation. Applying the boss multiplier after rounding doubles the exact previous pool at every grade and crew size. The armor phases and shield drops use the resulting pool as before.

The scaling check compared every grade with one to four ships against 16.0.1. Solo and four-pilot crews both cleared the grade-five course using the existing shield pickups. All 16 seeded grade-one Normal runs cleared with a scripted pilot answering after two seconds. At a four-second pace, 14 cleared and two reached the five-minute cutoff. These timings use three autopilots and a centered human pilot.

Chromium verified all four boss pools in solo play and the Warden's shared shield value in a localhost WebSocket room. Strict lint, 125 tests on Node 22 and 24, and both production builds passed.

## Moving mid-boss reveals in 16.0.1

The Warden and Compounding Error now spend their reveal time on the shared rail. Their first attack and prompt still use the same delay measured from the end of the reveal. The browser samples the cinematic pose and tunnel station on the same interpolated clock, so the reveal can hand off to combat without a jump. The Divorced Moon still opens on a held rail. Normal's best-time record starts fresh because its two moving approaches add 4.9 seconds to the timed course.

Chromium verified continuous tunnel movement through both solo reveals, including Compounding Error with reduced motion, and the Warden reveal stayed synchronized across two localhost WebSocket seats. All 16 seeded grade-one Normal runs completed with a scripted human and three autopilots. Strict lint, 125 tests on Node 22 and 24, and both production builds passed.

## Shared four-pilot crew in 16.0.0

The browser and room server already ran the same fixed-step simulation. Optional crew fill changed encounter size, and a connection drop could suspend a cockpit or trigger a wipe. Launch now creates the same four seats for every transport and mode. A seat preserves its position, loadout, math prompt, and scores across controller changes. The controller reads the public cockpit view at 150 ms intervals and uses the ordinary steering and weapon commands. A seeded competency rating changes its reaction time, accuracy, hazard lookahead, and handling.

The journal credits kills, answers, repairs, and ship losses to each seat. It records Sprint progress when the race finishes or the run ends. Crew and section totals come from those entries. Fast Math keeps per-seat attempts, clears, and points on each private board. Tests check the four-seat baseline, the seeded layouts, and controller handoffs in the middle of combat and racing.

Sixteen seeded grade-one Normal runs finished with three autopilots and a scripted human answering after four seconds. The same seeds produced 11 automated ship losses in grade-five Sprint and 8 in grade-five Gallery. In Gallery, one of those crews wiped while the scripted human stayed on the center line. This gives future autopilot tuning a baseline for both easy routes and hard hazards.

Chromium verified the French Pages build at 320 pixels and the installed package on localhost. Two browser clients shared a Sprint and Fast Math. A disconnected racer covered more than ten track units before resuming the same seat. Four human clients launched a second race, then one deliberately left and the remaining three received matching four-pilot results. Strict lint, 125 tests on Node 22 and 24, and both production builds passed.

## MIDI score and Music Garage in 14.5.0

The score uses one D Dorian motif and a shared 144 BPM grid. The Math Tunnel leaves space between phrases, the Gallery runs on syncopation, the Sprint presents its lead in the first bar, and the boss cue moves the motif into brass. Seven editable Standard MIDI files and the DAW handoff live in [music/](music/README.md).

The player renders each cue into a stereo Web Audio buffer on demand. It wraps release tails across the loop boundary and schedules mode changes on the audio clock with a short crossfade. The first render of After Hours was too quiet at the default mix. The revised gain makes the quiet cues audible and leaves headroom for the cockpit's effects. Chrome measured peak levels between 0.39 and 0.72 across the rendered cues, with a left-channel step of less than 0.006 at each loop seam. [Web Audio loop endpoints](https://developer.mozilla.org/en-US/docs/Web/API/AudioBufferSourceNode/loopEnd)

The Music Garage uses the same player and stored volume as the cockpit. Its record and speakers move with playback. Visual review found the clock wrapping on both desktop and narrow French screens, so the control now reserves width for the clock and lets the progress bar shrink.

Chrome checked the cue handoffs from launch through the Math Tunnel, mid-boss, Gallery, Sprint, final boss, and debrief. It also checked Fast Math, a two-client WebSocket race on one machine, master mute, and MIDI downloads in the packaged game and the French Pages build. Strict lint, type checking, 124 tests on Node 22 and 24, and both builds passed. The package archive contains all seven MIDI files.

## Magnetic Sprint field in 14.4.1

The old cyan bars ended at a ring that floated above the wall. The new arcs start inside the hull, carry a pulse into the cylinder, and spread it across the wall as a ripple. The hull ends follow the rolling model, while the wall ends follow the orbit. Strength blends in before the start and out through the turnout. Spacesuits use a smaller footprint, and reduced motion holds the pulse steady.

The first pass pooled too much light when the crew bunched up. Shorter arcs, a tighter footprint, and dimmer wingmate fields made the ships easier to read. The field draws against world depth in a separate pass from translucent hulls, so wall ribs and hazards can occlude the light.

Chrome verified the entry and turnout fades, roll and ceiling contact, pause, and reduced motion. A two-client WebSocket race on one machine verified the guest's field through a grade 5 mine ejection, including the compact field on both clients. All 121 tests passed on Node 22 and 24, as did strict lint, the package and archive check, and the Pages build.

## Wrench and crew portraits in 14.4.0

Wrench keeps the mechanic's rescue history, dry delivery, and salvage tug. The new cockpit portrait established the monkey's face and uniform before the full-body art was generated. Vesper holds a slate, Tali carries her racing helmet, Wrench leans into a maintenance step, and General folds his arms. Each image was checked against its cockpit reference, including close inspection of the visible fingers and grips.

The old frame fitted the layout cell, which left bands of empty space when the image scaled down. The border now follows the rendered image, and the converter writes exact 512 × 512 avatars and 768 × 1152 full-body WebPs. An out-of-bounds crop and an attempt to overwrite without `--replace` both preserved the original asset.

Meet the crew now sits above the pilot cards. The progress bar and comment switch share a three-second timer. Hover and Pause give readers more time, and reduced-motion mode starts with automatic rotation paused. The next comment also works by click, tap, Space, and Enter. [WAI carousel guidance](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/examples/carousel-1-prev-next/)

Chrome verified each portrait's dimensions and fitted border in English desktop solo play and verified the French banter on a 320-pixel touch viewport. In a two-client local WebSocket room, the guest kept their Wrench seat while browsing another pilot, the dossier closed at launch, and both clients saw Wrench's new cockpit art with their own language in the briefing. All 121 tests passed on Node 22 and 24, along with strict lint, type checking, ShellCheck, the package and archive check, and the Pages build.

## Multiplayer dialogue reconnects in 14.3.1

Disconnecting used to clear a pilot's accepted Continue. The acknowledgement now lasts until the room advances the card. The room counts only connected flying pilots toward readiness, so a returning pilot sees the current portrait and can catch up if the crew advanced while they were away.

A regression checked both reconnect cases, a delayed Continue for an earlier card, and the room timeout. In Chromium, an English desktop pilot and a French touch pilot on one local WebSocket server shared the briefing and easter egg portrait order through two socket drops and the 18-second timeout. Solo dialogue waited for Space. All 121 tests passed on Node 22.18 and 24, along with strict lint, the package and archive check, and the Pages build.

## Crew easter eggs in 14.3.0

Fan discussions supplied premises such as a docking waltz, an autopilot that aims through a star, and a toaster looking for customers. Programmer boards supplied familiar puzzles and office frustrations, from mismatched counts and debugging ducks to Minitel service bills and the méthode R.A.C.H.E. The crew exchanges use original dialogue. [Elite Dangerous docking discussion](https://www.reddit.com/r/EliteDangerous/comments/kl8ene/) · [Outer Wilds player discussion](https://www.reddit.com/r/outerwilds/comments/1m2wc9o/) · [Red Dwarf fan discussion](https://www.reddit.com/r/RedDwarf/comments/1dpnbcq/) · [AskProgramming jokes](https://www.reddit.com/r/AskProgramming/comments/1nwvzcf/) · [ProgrammerHumor debugging duck](https://www.reddit.com/r/ProgrammerHumor/comments/t6omgv/) · [Minitel recollections](https://www.reddit.com/r/FranceDetendue/comments/19etn05/) · [LinuxFr on the méthode R.A.C.H.E.](https://linuxfr.org/news/le-retour-de-la-methode-r-a-c-h-e) · [Developpez.net developer humor](https://www.developpez.net/forums/i984823/club-professionnels-informatique/actualites/vos-blagues-developpeur-favorites/)

Normal and Math Challenges each schedule one three-card aside, after Intake or before the Impound. The room chooses the speaker order and draws from 60 English and 30 French entries on a stream keyed to the moment. The English and French versions can use different references within that cast, and both advance on the same readiness and clock. [Easter egg catalogue](src/game/story/easter-eggs.ts)

Across 2,048 seeds, every entry appeared and every contract scheduled one aside. The initial test run stopped two clock checks at the new comms pause. Those checks now advance the dialogue before measuring active combat time. Chromium reached the later aside in French solo play and verified the earlier one in an English and French WebSocket room on one machine. Both languages advanced together and the French portrait cards fit at 320 pixels. All 120 tests passed on Node 22.18 and 24, along with strict lint, the package and archive check, and the Pages build.

## WebGL GPU preference in 14.2.5

The Crew Bay and Shipyard now request high-performance WebGL alongside the flight renderer. The preference guides the browser's GPU selection. [WebGL context options](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/getContext#webgl_context_attributes)

Chrome used SwiftShader in its default headless configuration. With headless GPU support enabled, Chrome reported the Radeon 780M for all three canvases. Both renderers drew the previews and exported a Shipyard PNG. With WebGL disabled in Chrome, the launch bay and the Shipyard controls loaded with their existing availability messages. All 118 tests passed on Node 22.18 and 24, along with strict lint, the package and archive check, and the Pages build. [Chromium headless GPU documentation](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/gpu/using-gpu-hardware-in-headless-chrome.md)

## Longer Math Tunnel splits in 14.2.4

Flight from the physical split to the merge grew from 5.65 to 8.475 seconds. That adds just over 31 rail units at cruise speed. Hazards and gear inside the branch use the longer schedule. The tightest grades place gear after the merge. Normal best times use new course record versions.

A check of 1,000 seeded passages across both routes and all five grades verified hazard stations, gate timing, and continuous rails at both seams. Chromium flew Flood Bypass solo in Math Challenges and Pressure Line in a two-client Normal room on one machine. Both routes held their geometry through the longer split and eased through the merge into the next fight. All 118 tests passed on Node 22.18 and 24, along with strict lint, the package and archive check, and the Pages build.

## Gallery patrol pacing in 14.2.3

The opening patrol used to pass a centered ship 2.66 seconds after spawning. The Gallery now defines patrol speed from a closing rate of 4.2 units per second, giving the pilot 4.05 seconds to line up before that flyby. The simulation and the renderer share the speed. A delayed-shot regression failed with the earlier pacing and passed after the change.

Chromium measured both builds and verified that a late Space tap destroyed the opening patrol in solo. The solo debrief recorded the 18-second pass. In a grade-five WebSocket room on one machine, both clients drew the same slower approach and the host reached the Repo Tug. All 118 tests passed on Node 22.18 and 24, along with strict lint, the package and archive check, and the Pages build.

## Live wreck pickups in 14.2.2

Regular Math Tunnel drops used to match the squad's forward speed until recovery. Each wreck now scatters its orbs from a fixed rail station, so the squad can fly through them as the fight continues. Collision and WebGL use the same position calculation. The regression test checks a live repair, independent collection per pilot, and the shared pickup allowance across combat and recovery.

In local Chromium, a solo pilot with three autopilots collected an orb while three enemies were active and saw the full-shield message. In a two-client room on the same machine, the host recovered five shield during combat and the orb stayed available to the guest. All 117 tests passed on Node 22.18 and 24, along with strict lint, the package and archive check, and the Pages build.

## README gameplay preview

The preview uses two shots from the WebGL build. A correct answer destroys the Write-Off Warden, followed by Vesper boosting around the Magnetic Sprint tunnel. The first 800 × 500 GIF took 10.1 MiB. The animated WebP keeps all 108 frames in 1.91 MiB and uses a relative image path in the README. Chromium played the 6.75-second animation at desktop and mobile widths, and the public Play link returned the game. [GitHub README image guidance](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax#images)

## GitHub star link in 14.2.1

The launch bay opens the repository in a new tab, where signed-in players can use GitHub’s Star button. Chromium checked keyboard activation in English at 1200 × 800 and touch activation in French at 320 × 568 on both the packaged server and Pages builds. [GitHub’s starring guide](https://docs.github.com/en/get-started/exploring-projects-on-github/saving-repositories-with-stars#starring-a-repository)

## Sector lighting in 14.2.0

Most of the shared corridor reused one palette. The new pass follows the run from the warm intake through the green canteen, steel-blue impound, violet arbitration hall, amber Gallery, blue Sprint, and the final chamber and exit. Each sector sets its floor, walls, fog, and fixture placement. The five route grades vary the wall shade, rib spacing, and density of inset guide lights within that palette.

The renderer blends colors between rail stations and bakes the wash around each lamp into the tunnel surface. The lights are steady, batched fixtures. Sprint lamps follow the wall through the turnout. A fork lock can change the fade several meters before the merge, so the renderer refreshes cached cells from the start of that fade. The seam test checks both candidate lanes, the locked grade, and the survey a reconnecting pilot receives.

Chromium reached the exit on both an all-bypass run and an all-pressure run reaching grade five. Desktop captures covered each sector, and French touch captures compared grades one and five in the standalone Gallery and Sprint under reduced motion. The denser Sprint sample drew about 18,600 triangles in its main pass. Two clients on one local WebSocket server saw the same grade-five Gallery colors, and a guest reload recovered the same seat and palette. All 117 tests passed on Node 22.18 and 24. Strict lint, the package and archive check, and the Pages build also passed.

## Interface review in 14.1.0

The launch bay gives solo and room play clear entry points. One Crew Bay picker names the five ways to play and reveals difficulty for Race and Side Shooter or scoring tiers for Fast Math. In flight, the crew shields stay together, and the active panel carries the task, timer, and relevant feedback. These changes apply clear-language, objective, and disclosure guidance to each screen. [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/use-simple-clear-language/) · [Xbox objective clarity](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/109) · [Nielsen Norman Group on progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/)

The first Chromium comparison used English at 1200 × 800 and French at 320 × 568. The old Crew Bay hid Start below the fold on desktop and crowded the narrow layout. Compact cards and a sticky footer put Start and Ready within reach. The first debrief revision buried the route map under the stats on mobile. A shortcut now focuses the map while the exit and replay actions stay visible. The cockpit also keeps Flight reports and crew reactions side by side when both arrive together. Main controls use 44-pixel targets where space permits. [W3C guidance on target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)

Local Chromium playthroughs covered launch, crew setup, radio, worked answers, route prompts, Gallery, Sprint, and debrief. An English host and a French touch client shared one packaged WebSocket server on a single machine to check code entry, separate host and route permissions, readiness resets, shared pause, race results, and Fast Math. The static preview opened the Gallery at `/math-grunts/` without a WebSocket. All 116 tests passed on Node 22.18 and 24, along with strict lint, the package and archive check, and the Pages build.

## Autopilot crews in 14.0.0

Solo used to render the other hulls as cosmetic escorts. The same hull renderer now reads four actual seats when fill is enabled. Each autopilot reads its own snapshot and sends the existing commands for flight, weapons, and comms. Its first policies keep a formation, react to nearby hazards, aim the blaster, and submit paced answers with occasional misses. The engine scales waves, runs contacts, and awards damage and shield repairs for those seats through the normal systems.

The old ejection gate checked for a room code. It now checks crew size and the remaining piloted ships, so a local pilot can eject when the autopilots are still flying. The radio timeout uses the starting human count, and route authority stays with a human pilot. Reserved seats keep their pilot through reconnects. The browser and the server use the same fixed-step loop and publish only changed snapshots. Assisted Normal records include the autopilot count in their key.

A fixed-seed test matched positions, shields, and events from a local session and a session with a room code. Sixteen seeded grade-one contracts finished with three autopilots and one scripted human. Chromium completed the mixed contract and verified local ejection, an assisted record, and a one-ship run with fill off. Two Chromium clients shared a race with two autopilots on one WebSocket server. A refresh reclaimed the human seat and the following race accepted four humans. The static Pages preview showed four ships and an autopilot Gallery kill without opening a WebSocket. All 114 tests passed on Node 22.18 and 24, as did strict lint, the package and archive check, and the Pages build.

## Standalone contract formats in 13.0.0

Race and Side Shooter start on the same scheduled sections used by Normal. They take the grade from the Crew Bay and use the existing course planner and random streams. Math Challenges keeps the four forks and the original math encounters. The journal starts with the mode actually being flown, and the same recap and debrief paths close each format. Normal still owns its existing best-time record.

In a four-seat WebSocket room, a guest flying Vesper changed the format and grade while the host retained launch control. The change cleared guests’ ready states. Two Chromium cockpits on one machine verified a grade-five sprint through regroup and a grade-one Gallery through the turn out and debrief. The French ready button overflowed the Crew Bay column at 320 pixels. Wrapping the status above the buttons restored the column width. Solo Chromium completed both Normal and Math Challenges and opened Fast Math from the same bay.

Simulated solo pilots finished 160 standalone runs across 16 seeds and all five grades in both formats. The grade-five Gallery regression compares its layouts and equation choices with the corresponding mixed section. All 110 tests passed on Node 22.18 and 24, as did strict lint, the package and archive check, and the Pages build.

## Fast Math number targets in 12.0.0

Topmarks drills number bonds by asking for the number needed to make a total. The 24 Game turns that around and asks players to build a fixed total from their available numbers. KenKen adds a grid of row and column constraints. We adapted target building to one equation on the last enemy of each wave. Basic uses two addends, Standard uses two factors, and Expert adds a third tile after the product. [Topmarks](https://www.topmarks.co.uk/maths-games/hit-the-button) · [Challenge 24](https://www.sbu.edu/academics/mathematics/student-activities/challenge-24-competition) · [KenKen](https://www.kenkenpuzzle.com/nydaily)

Typing the number printed on a tile keeps the same digits on the keys and the screen. A pointer selection puts focus back on the puzzle so Space fires. Tab lets a keyboard player focus and activate individual tiles. The first desktop layout put the Fire button below the row on a wide console. Moving it beside the tiles gives more of the view back to the tunnel, and the 320-pixel layout keeps a full-width tile row.

The room accepts every legal tile arrangement that makes the goal. The private live correction shows the submitted total and one valid expression. The results preserve its worked steps. Across 2,048 seeds per tier, every board produced a legal example and accepted its reversed pair. A solo Chromium run verified mixed keyboard and pointer input. A four-seat WebSocket room on one machine used two Chromium cockpits, including French touch controls at 320 pixels. All four pilots cleared the board and saw the same scores, with shield loss and worked review confined to the pilot who missed. All 106 tests passed on Node 22.18 and 24, as did strict lint, the package and archive check, and the Pages build.

## Seizure Gallery equation pickups in 11.0.0

Each pair uses one small expression with two results so a pilot can make one calculation while aiming and dodging. The rows appear before the tug, between the authored hazards, and leave the middle open for a flyby. The blaster starts at level three so either choice changes its damage immediately. Each projectile carries the power and the body that fired it through impact.

A patrol could cover a world sign as the cells drifted across the screen. The cockpit now repeats the upper and lower equations during the approach, including at 320 pixels. Chromium solo runs used keyboard and touch steering to take a true equation, fire a stronger pulse, take a false equation, and return to the tunnel. A four-seat WebSocket room verified that two pilots could collect the same correct cell, a pilot who missed twice dropped to level one, and a pilot who skipped both stayed at level three. All 105 tests passed on Node 22.18 and 24, as did strict lint, the package and archive check, and the Pages build.

## Magnetic Sprint math boosts in 10.0.0

Each sprint gives pilots two chances to remember a result and fly through its number. The first equation appears during magnetic lock, and the second appears near the last spider claws. Both disappear before the answer lanes light up. The private read window gives the sprint the delayed recall of Devilish Calculations while leaving time to steer and brake. The course and the server use the same lane angles. [Nintendo’s description](https://www.nintendo.com/en-gb/News/2013/January/Hone-your-powers-of-concentration-with-Dr-Kawashima-s-Devilish-Brain-Training-Can-you-stay-focused-717543.html)

The boss radio covered the answer lanes on a 320-pixel viewport during the first browser check. Moving it up and adding a row of numbered turn cues made the choices readable in French at that width. English and French Chromium runs verified the signs, both read windows, steering into a correct and an incorrect lane, a burst above normal boost, braking, and the boost count on the recap.

All four starting slots reached the first answer at full throttle across 512 seeds in clear-track simulations. A separate spacing check kept both rows clear of hazards across every grade and seed. Two Chromium cockpits and two automated pilots on one WebSocket server used a grade-five sprint fixture. They saw shared choices, and the server awarded the burst and missed-answer feedback independently. All 104 tests passed on Node 22.18 and 24, as did strict lint, the package and archive check, and the Pages build.

## Maintenance for 9.0.0

Two Chromium tabs reproduced a seat moving back when the old tab refreshed. The room already closed the old socket, but that tab kept saving the token as its own. The old tab now clears its saved seat and returns to the launch bay. Refreshing it leaves the new cockpit in the room. The reconnect regression still verifies that an ordinary interruption preserves a pending answer.

A simulated controller and window blur in Chromium showed a held stick continuing to steer and a button press advancing dialogue on return. The cockpit now releases device input on blur, then waits for a new controller action press. Launch bay selection now updates only the launch cards, keeping it independent of the mode recap.

The salvage simulation cleared 432 runs across 144 course seeds and crews of one, two, and four at varied tick intervals. The section totals matched the full debrief. All 102 tests passed on Node 22.18 and 24. Strict lint, workflow and shell checks, the npm audit, and the package and Pages builds passed.

## In-flight recaps in 8.1.0

The cockpit’s combat feed rolls over before a section ends. The session now records kills, math attempts, actual shield repairs, and ship losses in the same journal as the debrief. Each mode entry marks the baseline for the next recap. The Math Tunnel and Gallery coast on the held corridor used by comms, with steering active and combat and contract time held. The Sprint card fits into the first two seconds of the existing regroup glide. Fast Math holds the settled score board for two seconds before opening its results and worked-answer review.

A solo Chromium flight verified arrow steering and tunnel movement with the clock held. Two Chromium cockpits and two automated pilots on one WebSocket server saw both Math Tunnel splits, the Gallery recap, the Sprint standings, and the final debrief on a complete grade-five run. The Sprint card closed while the regroup glide was still moving. A second four-seat room verified Fast Math’s scores in both languages before the full results, and the French cards fit at 320 pixels. All 101 tests passed on Node 22.18 and 24. Strict lint, package and archive verification, and the Pages build passed.

## Fast Math in 8.0.0

The room owns the round clock and each pilot’s question, targets, shield, and score. Same-tier pilots get identical seeded question sequences. A miss shows the answer beside the live score board, and the full worked answer is available after the round. The first 3D formation read as a single cluster, so the final layout gives each wave two heights and draws a ring around the current target.

Two Chromium cockpits and two automated pilots on one WebSocket server received separate targets and identical standings. The Basic pilot cleared all 18 targets for 18 points. The Expert pilot won with 24 points from eight targets. Chromium also cleared Expert solo practice in French at 320 pixels and returned to the Salvage Run lobby. The suite covers the deadline, shield loss, duplicate answers, ties, and forfeits. All 101 tests passed on Node 22.18 and 24. Strict lint, package and archive verification, and the Pages build passed.

## Vertical steering in 7.2.0

The Math Tunnel and Seizure Gallery have independent inversion settings. Keyboard, controller, and touch input go through the same vertical mapping before the cockpit sends steering to the session. The rendered pitch now follows the ship's vertical movement. The previous pitch calculation tilted the nose down during a climb because the ship faces negative Z.

Chromium verified both directions and the 3D nose tilt in both modes, persistence after reload, and steering while a math answer retained focus. A simulated controller stick and French touch controls both steered in the configured direction. W and S still sent boost and brake commands in the Magnetic Sprint. Two Chromium pilots on one local WebSocket server used opposite preferences and saw both ships move accordingly. All 97 tests passed on Node 22.18 and 24. Strict lint, the package and archive check, and the Pages build passed.

## Translation coverage in 7.1.1

The old check compared placeholders only for messages already in the French dictionary. English and French now use the same 450 message IDs. The type checker verifies IDs and arguments at each call site, and the tests compare both catalogs and the paired narrative. The sound toggle had its own English markup for the on and off states. Both states now use the catalog.

Separate test runs rejected a removed entry, a blank translation, a renamed placeholder, an undeclared UI key, and a blank French radio line. Chromium verified both languages in the launch bay, controls, dossiers, Shipyard, questions, minigames, and the debrief. Two Chromium pilots on one machine shared the same dialogue and received localized room errors on both the 7.1.1 and 7.1.0 servers. All 96 tests passed on Node 22.18 and 24. Strict lint, the package and archive check, and the Pages build passed.

## Route debrief in 7.1.0

The bounded combat feed rolls past early events before a long run ends. The session now keeps the route from the zero mark through each locked choice, mode change, and boss encounter. The sprint records the Lien Spider when a racer reaches its first row of claws and marks it passed beyond the last row. Shield recovery counts points the ships actually receive. On a narrow viewport the map follows flight time, with the crew totals below the route so the player sees several waypoints on opening the board.

Chromium verified the clear, wipe, and cutoff screens, a mixed route with grades 2 → 1 → 2 → 1, and returning from a pending worked answer by keyboard. A four-pilot playthrough used two Chromium cockpits and two automated pilots on one WebSocket server. Every pilot received the same route and totals, and both the English desktop and French 320-pixel cockpit showed the grade-five finish. A legacy result payload kept the basic totals visible. All 93 tests passed on Node 22.18 and 24. Strict lint, the package and archive check, and the Pages build passed.

## Boss encounters in 7.0.0

The Math Tunnel bosses now reveal their hulls while the squad fans out on a held rail. The reveal clock advances independently, then the contract resumes at the same station. The Warden's first model hid its lit ring behind the front cap, so the backing plate moved aft. The tug's barrels now extend beyond its hull, and the spider's claws have lit fingers at the same angles and depths the racer collision checks use.

The first balance pass wore down pilots who stayed centered and took six seconds per answer. The easiest route now brings the first vented cell into the center lane and places the tug's volley higher in the Gallery. Forty-eight seeded solo simulations cleared that route at that pace without steering. The smallest remaining shield was 8. Faster and higher-ranked play can still collect armor vents in the other lanes.

Chromium verified a complete solo route, the squad's visual movement with the contract clock held, a worked distributive-property miss, a successful difference-of-squares shot, and the steady reduced-motion view. Two Chromium cockpits and two automated pilots on one WebSocket server cleared the hardest route in 2:03.87. The crew shared the bilingual reveals, held one with the leader's pause, collected a live Math Tunnel cell, defeated the tug, triggered a claw slowdown, and collected the spider's cell before agreeing on the standings. All 93 tests passed on Node 22.18 and 24. Strict lint, the package and archive check, and the Pages build passed.

## Shared keyboard guide in 6.2.0

The cockpit used separate listeners for flight keys and answer focus, and each HUD spelled out its own keycaps. The keyboard catalog now supplies actions and flight axes to the event handler and the shared guide. The top dialog gets keyboard priority, so Tab navigates Controls while a draft waits in the cockpit. Closing the guide returns focus to its menu, and returning to flight restores the answer field.

Chromium verified a single comms advance per press, steering while typing, both math-submit keys, both directions through a Math Bomb, and native Space activation on the Gallery sound button. The live HUD hints matched the guide in each mode. A French touch viewport kept the guide, language picker, and 18+ notice usable at 320 × 568. Two Chromium cockpits on one WebSocket server shared English and French comms while the guest opened Controls, released held steering, and returned to the same portrait. All 90 tests passed on Node 22.18 and 24, and both production builds passed. A local preview of the Pages build opened both guide entry points under `/math-grunts/`.

## Sprint throttle feedback in 6.1.0

The sprint used to widen the view as speed rose, while ship engines showed the same lit aperture during boost and braking. The new plumes begin inside those apertures and use the rolling hull's own transform. The spacesuit has a shorter jet at each backpack outlet. Under braking, the plume retracts and short gusts split around the nose. The local view eases up to 3.4 degrees wider or 2.8 degrees tighter through its projection.

The 390-pixel Chromium run used the touch controls to boost, brake, release to cruise, and return to the Math Tunnel. A local WebSocket race with two Chromium cockpits and two automated pilots verified keyboard boost and braking after an ejection, the reacting engines of another ship, and a shared pause holding the current view. With reduced motion, the cockpit kept a steady field of view and showed one steady brake cue. The new mount check passed for all four hulls and the spacesuit. All 89 tests passed on Node 22.18 and 24, and both production builds passed.

## Weapon effects in 6.0.0

In flight, the math lasers read as thin lines and the Gallery bolts as small bars. Comparing the weapons at the same scale made the launch point and silhouette the clearest cues. Ship fire now leaves two mounts with bright cores, thicker beams, and a short kick. Each spacesuit fires one narrow beam from its handheld laser. Patrols charge visibly before firing. The Gallery keeps those shapes even if the pilot ejects while a bolt is in flight.

The renderer checks covered recoil with reduced motion, charge and impact cues anchored to the tunnel, and the cleanup of expired muzzle effects. Two Chromium cockpits and two WebSocket clients on one machine cleared a full crew contract and observed enemy fire in both the Math Tunnel and the Gallery. A 320-pixel French solo run confirmed that a ship loss still leads to the wipe screen. All 88 tests passed on Node 22.18 and 24.

## Crew ejection in 5.0.0

The room now tracks an active suit separately from ship shield. The client starts the old hull's breakup and puts the spacesuit into the same flight group so steering, camera tracking, math input, and the race clock continue. Mine contact is latched per pilot, and a short grace period gives the suit room to leave the wreck. The last connected ship still determines a wipe.

The Gallery browser run exposed a shield-full notice that could linger from an orb collected just before ejection. The cockpit now clears that receipt on ejection and shows the suit's damage and vulnerability below the clock. The same low-poly helmet, pack, and laser use each pilot's palette. The suit uses its own dimensions for tunnel walls, bolt sweeps, and the magnetic cylinder.

Two Chromium cockpits and two automated WebSocket pilots on one machine cleared a full difficulty-five crew contract. Vesper ejected in the Math Tunnel, Tali in the Gallery, and Molt in the Sprint. The test flew the ejected Vesper with the arrow keys and fired a 13.5-point shot with Space. Simulation tests cover an open math question surviving ejection and reconnect, a Gallery bolt retaining its launch strength, a suit taking a later fatal Gallery hit, and a Sprint racer continuing past the mine that destroyed their ship. A 320-pixel French solo run confirmed that a ship loss goes straight from breakup to the wipe screen. All 88 tests passed on Node 22.18 and 24.

## Lethal mines and ship-loss comms in 4.0.0

The original Seizure Gallery opened after two route decisions, when the route could only reach grade 3. It now follows the fourth junction and hands off to the Magnetic Sprint. The Gallery cutaway continues through shared tunnel cells until the cylinder starts to round out. The spiked mine uses the same radius in all three modes. Its core light pulses once a second and holds steady with reduced motion. A hit removes all of that pilot's remaining shield and the mine stays live for the other pilots.

The first browser pass showed the mine warning overlapping the obstacle cue at narrow widths. Both now use the same alert below the clock. The mobile radio card sits beside the shield roster in flight and above the debrief after a wipe. Each loss selects one of ten English and French lines on the room's own reaction stream. Crewmates can continue flying and answering questions through the reaction.

All 86 tests passed on Node 22.18 and 24. Chromium verified a solo Gallery mine strike, ship breakup, the crew wipe, and a clean return to the bay. Two Chromium clients on one machine flew the hardest route in two live WebSocket runs. They verified a full-shield loss in each mode, a survivor continuing after a teammate's loss, and matching reactions in English and French. The sprint regression test also covers two pilots striking the same mine in a single large simulation tick. Strict lint, the package and Pages builds, and the npm archive check passed.

## Bilingual content warning in 3.1.1

The launch bay and direct crew invitations show the same **18+** notice with language tags for both lines. The first layout pushed the language selector below the fold on a short phone, so compact screens use tighter launch spacing. Chromium verified that the warning and selector fit at 320 × 568, that both lines stay visible after switching languages, and that the notice appears on direct invitations. All 84 tests and both production builds passed.

## French localization in 3.1.0

French cockpit dialogue sits beside its English counterpart. A second read checked each exchange and dossier remark for meaning, voice, and continuity. That pass restored cargo names where an early translation had used a generic reference, kept route reactions tied to the route actually flown, and checked that each payoff still answers its contract's fraud. All 96 exchange variants, 18 contracts, and 120 dossier remarks have French text.

The host still picks a single conversation. Both languages ride on the same dialogue snapshot, with English available when an older host sends only the original line. The preference belongs to each browser and can be changed from the launch bay. The localization tests check the contract facts and payoff in both languages and cover the simulation labels that reach the HUD. All 84 tests, lint, and the package and Pages builds passed on the supported Node.js lines.

Chromium verified both choices at 320 pixels and kept French across a reload and the trip to Shipyard. The French Pages build completed a solo contract in 1:55.19, including a worked answer, a Math Bomb, the Gallery, and the sprint standings. Two Chromium pilots on one machine read the same opening conversation in English and French and shared the same combat outcome.

## Space submits math answers in 3.0.3

Space requests normal form submission from any focused answer field. The handler consumes the press before the same key can advance a worked answer that opens immediately in solo. Chromium verified one submission per press, validation of incomplete Math Bomb answers, and one shared hit from a second pilot in a local WebSocket room. Lint, all 82 tests, and both production builds passed.

## Strict lint and CI in 3.0.2

The first typed ESLint run reported 355 errors. The recurring problems were unchecked element lookups, loosely typed Three.js geometry access, and assumptions that the compiler could only verify once the code carried the narrowed value forward. The tests now assert that expected objects exist before reading them, and the room sends an explicit public projection of each pilot. ShellCheck caught the package workflow's nested shell and JavaScript interpolation. The workflow now reads the package version in Node and compares the tag in Bash.

A clean install reported a high-severity advisory in `ws` 8.21.0. Updating to `ws` 8.23.1 cleared the audit. The build had also been reporting a roughly 589 kB shared JavaScript chunk. Separating Three.js core from the renderer brought the largest chunk down to about 368 kB under Vite's existing size limit.

Clean installs on Node.js 22.18.0 and 24.23.0 passed ESLint, TypeScript, all 82 tests, the package build and archive check, and the Pages build at `/math-grunts/`. actionlint and ShellCheck passed for all workflows and the artwork converter. The package installed from its archive with `ws` 8.23.1.

Chromium used both production builds. It loaded the Pages version under `/math-grunts/` and landed a solo shot. The installed package passed the Shipyard preset and PNG checks, crew dossier selection, and a two-pilot reconnect that preserved a typed answer. Four WebSocket pilots on one machine cleared the full contract in 110.59 seconds and all saw the same sprint standings and boss result. The crew then replaced a departed pilot and relaunched.

## Room exits and reconnects in 3.0.1

On the installed 3.0.0 build, leaving a full crew in Chromium cleared the local seat token. The room still reserved the seat for a reconnect, so a replacement was rejected. The patched client uses a dedicated WebSocket close code for a menu exit. The room revokes that seat and releases it in the lobby. A pilot who leaves mid-run remains in the current run's records through the debrief.

Four separate WebSocket clients on one machine cleared the installed 3.0.0 contract in 110.64 seconds. They held the first portrait for the last pilot, kept a worked answer private, transferred shared pause when the leader disconnected, and restored that pilot's review and shields on reconnect. A Gallery pilot stopped firing during a real socket drop and fired again on reconnect. The crew shared the grade 5 sprint layout, recorded a collision between pilots, and agreed on the standings and final results.

On the patched build, a fresh pilot joined immediately after a Chromium player left a full lobby. Two Chromium tabs also followed an invite link, readied up, transferred pause, and restored the same seat and worked answer after navigation. A separate socket drop kept the typed retry in its field and sent one correct shot to the room on reconnect.

The patched four-client run finished in 110.62 seconds with matching results. It rejected a fifth pilot and a new join attempt after launch. A departing pilot remained in the debrief, then a replacement joined the returning lobby and launched a fresh four-pilot run. All 82 automated tests and both production builds passed.

## Seeded course variety in 2.4.1

The gallery used one spawn schedule and Magnetic Sprint only mirrored a single set of plates. The tunnel changed obstacle coordinates within one layout. Each mode now has three layouts with different timing and placement. The gallery patrols climb and dive along the same paths used by projectile collision. Math waves vary their formations and later leads. Junction previews exclude the last flown pattern and offer two distinct alternatives.

Separate draws come from the run seed and the junction, stage, or seat they belong to. A missed-shot test confirms that new questions do not shift any later layout. Shield drops previously used event IDs to decide where to land. Sector draws now handle scatter, and the first gallery drop stays within reach on the center line. The first and last math encounters keep their authored enemy roles.

An 80-seed sweep finished every centered solo run at grade 1 with a correct shot every six seconds. Another 80 solo or two-pilot runs cleared the harder routes and took both Math Tunnel roll gates without hitting them. A separate set of 160 grade 4 and 5 sprint runs took every cyan slot at full boost without impact.

Two seeded solo Chromium runs showed different tunnel hazards, gallery patrols, and sprint plates. The first parallel browser run closed after those captures. Repeating the room check with two Chromium clients on one machine confirmed matching passages, combat formations, gallery patrols and debris, and grade 5 sprint geometry. Both pilots rejoined the boss tunnel at 98.55 seconds. All 81 automated tests and both production builds passed.

## Crew contact in Magnetic Sprint in 2.4.0

The room sweeps active racers against each other in wrapped angle and forward distance. When two ships touch, both lose speed and drift apart. The pair has to clear a small margin before a second hit. For nearby simultaneous contacts, each involved ship takes one speed cut at that instant. The room publishes one event for each pair, so both cockpits can name the rival and draw the same burst.

The regression checks keep two ships pressed together through a slowdown and then separate them for a second hit. A separate check brings ships together across the angle seam and verifies that a collision just short of the finish can delay their crossing.

Three Chromium pilots in a local WebSocket room verified a sideswipe. The two involved pilots dropped to 26.7 while the outside pilot stayed at 40.4 and passed to win. Both involved cockpits named the rival, and all three clients drew the shared burst and agreed on the standings. All pilots kept their shields through the sprint and rejoined the boss tunnel. The solo run displayed all four ships and registered a plate impact with zero crew collisions.

All 77 automated tests and both production builds passed. A separate simulation completed 150 four-pilot sprints across the five route grades, with 890 crew contacts and 899 plate impacts.

## Quarter-roll gates in 2.3.0

A and D move the hull toward a quarter turn in 0.18 seconds. The arrows still control its path. The simulation owns the roll and uses the projected hull for clearance. In the sprint, the magnetic pad stays on the wall as the rolled hull lifts enough to give the outside wing room. A slotted plate checks the entire crossing from nose to tail.

The first tunnel-gate placement passed a straight-line collision test and failed in Chromium. The passage was still curving at the plate, moving the hull sideways across the slot during its sweep. The grade 4 and 5 gates now sit in the straight between bends. The regression test builds that actual passage, then checks a level hit, both roll directions, and the line above the gate.

Chromium verified both roll keys during a focused math answer and checked that Escape released the roll. A grade 4 solo pilot braked, orbited, cleared the sprint gate at full boost, and returned to the boss tunnel. A 390 px touch viewport and an emulated controller verified hold and release. A separate simulation completed both mirrored sprint layouts at grades 4 and 5 with left and right input sampled at 20 and 30 Hz.

Two Chromium clients in a local WebSocket room took the same grade 4 and 5 tunnel passages. The level pilot lost 14 shield at each gate. The rolled pilot cleared both gates, then took both grade 5 sprint slots above 57 while the level pilot dropped to 24.6 at the first one. Both clients agreed on the standings and rejoined the boss tunnel. The production builds and all 75 automated tests passed.

## Fine Print's rear geometry in 2.2.2

Fine Print's rear view showed two separate seams. The fuselage tapered inward faster than the wing roots, leaving an opening on each side. The trailing wing bevel also reached into the nozzle rims. Tapered graphite fairings bridge the wing roots to the fuselage, and the engine assemblies sit farther aft so their rims clear the bevel.

Two mesh checks reproduce the old defects by tracing across the wing roots and into the nozzles. Chromium verified the repair from the rear, above, below, and at an angle, including a 120% wingspan preview. Shipyard PNG export and the Crew Bay dossier also rendered the repaired hull.

## Crew dossiers in 2.2.0

The crew bay opens a dossier for the selected pilot and lets any player browse all four. It reuses the crew bay's WebGL canvas and cached flight hulls. The full-body WebP loads when its dossier opens. When switching pilots, the view replaces the image element so a slow request can't display an earlier pilot beside the new biography.

The built-in image generator used the cockpit portraits as references for the face, palette, and outfit. The first Molt and General poses hid parts of their hands, so both illustrations were generated again. Enlarged crops of the final WebP files show four fingers and a thumb on both hands for every pilot. The head-to-toe illustrations are 768 × 1152 and total about 254 kB.

All 120 lines are written by speaker and subject. Each speaker's ten lines play in random order before repeating, with the previous closing line held back for the first draw of the next cycle. These draws are local to the dossier, and the game session keeps its own story randomness.

Chromium verified the four full-body images and live ship models, keyboard activation and closing, and a touch viewport with the full figure in view. Two local WebSocket players verified that a guest can inspect an occupied pilot and that a host launch dismisses the guest's dossier while keeping their chosen seat. The Pages preview loaded all four images under its project path and played commentary from all twelve speaker and subject pairs.

## Cockpit and rendering pass in 2.1.1

The world kept redrawing while the separate ship previews were active and while shared pause held the animation clock. The renderer now retains one frame in those states and repaints on state or viewport changes. The course batches the repeated fixtures in each streaming tunnel cell. The existing comms transition test checks the position of each lamp inside the batches.

The launch page fetched all four portraits before anyone chose a pilot. Deferring the images avoids that transfer until the crew cards are visible. The same cockpit measurements found the shield meter being replaced by every damage update. Stable rows now let the meter animate from its previous value and retain its accessible label.

| Local Chromium measurement at 1088 × 680 | 2.1.0 | 2.1.1 |
|---|---:|---:|
| Cold launch resource transfer | 937 kB | 797 kB |
| World draw calls in one second of pilot selection | 2,964 | 0 |
| World draw calls in one second of shared pause | 2,904 | 0 |
| Average world draw calls per frame during the intake | 132 | 120 |

These are loopback measurements with software WebGL. Cold-load paint timing varied across runs, and the traced runs recorded zero layout shift. The before-and-after checks confirmed that previews still draw and that the same shield meter survives a hit.

The gallery took an extra 18 seconds and initially shared a best-time slot with the previous course. Course records now use a version next to the contract definition, with a fresh slot for the gallery course. Repeated snapshots with the same race time preserve the running display between ticks. Space in the gallery respects focus on the menu and sound buttons, and Enter activates a focused launch-bay link.

Chromium verified a full solo clear through both minigames and the boss, including a new gallery-course record. Two WebSocket pilots on one machine saw the same wreck, repaired separately, and paused together. A local crew-wipe check verified menu access for the downed spectator, continued steering for the survivor, and immediate results on reconnect. The touch run used the Fire button and collected a drop. The Pages preview loaded the four portraits at its project subpath, opened Shipyard with Enter, and let a pilot review a wrong answer before firing the next shot. The clock advanced monotonically over 29 readings during steering.

## Seizure Gallery

The second minigame follows Impound Patrol. The fixed 18-second exit keeps the contract moving when patrols survive. The first two junctions can bring the gallery into grades 1–3. The simulation also defines cumulative hazards for grades 4 and 5 if a later course places it farther along. Grade 1 leaves the center clear of debris so a pilot can still finish by focusing on the math encounters.

The camera swings outside the tunnel, so the gallery removes the camera-facing panels while keeping the collision planes, floor, and ceiling. The camera follows the same rail through both turns. Patrol wrecks and their shield orbs share a fixed station so the orange burst and the cyan drop travel through the view together. Ordinary math drops keep their existing post-wave collection stretch.

Running the first shared rules pass with Node's native TypeScript loader caught constructor parameter properties in the new mode. Explicit fields work in both the room server and the browser build. The regression checks cover a press and release between ticks, discarding a queued shot on pause, a shared wreck with separate shield pickups, a hostile bolt hit, and a higher-grade debris shatter.

The desktop Chromium run repaired a ship with a blaster drop, paused and resumed, and cleared the boss after both minigames. Frame samples at the gallery entry and exit advanced about 0.36 world units over 33 ms. A reduced-motion touch run held Fire and picked up the drop with the ship and controls in view. Two local Chromium clients received the same wreck, repaired separately from its drop, and returned to the next junction after a leader-controlled pause. Four local WebSocket clients exercised the installable package's server, and all four picked up the same drop independently before the gallery returned them to the shared tunnel.

## Shared crew bay

Solo previously sent the launch command when its local session opened. It now waits in the same crew bay as a room, with the selected pilot carried in the existing session state. Returning for a solo replay keeps the last pilot selected.

The four portrait cards each reserve a half-height box for the original flight hull. One WebGL renderer clips its four views to those boxes, reusing the cards across selection and readiness updates. It repaints when the crew bay reopens so reduced-motion previews can stay still during selection.

Chromium measured each ship box at half its portrait height on desktop and a touch viewport, with all four models drawn. The solo run launched General in Hard Reset and retained the selection after a wipe. Two local WebSocket pilots kept the existing occupied-seat and ready-up flow and launched in Fine Print and Patchwork. A local preview of the static Pages build also opened the crew bay and launched the selected pilot under `/math-grunts/`.

## Escape menu and shared pause

The Escape menu uses a native dialog so keyboard focus stays inside it. Opening the menu releases the local ship's held controls. The answer form keeps its draft while the dialog is open, and returns to the focused field when play resumes.

The room holds its current phase during a pause, so comms, combat, and the Magnetic Sprint can resume from the same state. The animation clock holds the tunnel, ships, and effects alongside the simulation. Pause follows the route leader. When that seat leaves, the remaining leader can resume the same run.

A solo Chromium run verified the comms hold, a paused equation with a preserved draft, and returning to the main menu. In a two-pilot WebSocket room on one machine, a host who was flying Molt could open the menu but could not pause. The player flying Vesper paused both cockpits, then left and handed pause control to Molt. A touch viewport also passed the menu, pause, and exit checks.

## Crew wipe

The zero-shield snapshot used to remove the hull and dim the tunnel in the same frame. The renderer now transfers the existing hull parts to the breakup effect at their last drawn positions. The pieces tumble through a localized fireball and shockwave. The client gives the final blast 1.65 seconds before showing the results and makes pending worked answers available through **Review last answer**.

The loss animation is keyed to a newly observed shield drop to zero. A cockpit reconnecting to a finished room can show the results immediately. A two-pilot WebSocket run on one machine verified that the surviving pilot could steer through the first explosion and that both cockpits held the results until the final breakup.

Chromium verified the solo wipe, the worked answer on the results screen, and a fresh run after the blast. A reduced-motion mobile run kept the wreck in frame, with a shorter breakup, gentler fragments, and no screen tint.

## Magnetic Sprint

The final route choice supplies the sprint grade, so all five layouts are reachable in the contract. The easiest layout leaves the starting arc clear. Tougher layouts add plates and widen the existing ones. Impacts briefly limit speed while leaving the shield budget for combat. Co-op ranks the pilots at the first finish crossing. An automatic turnout then covers each pilot's remaining distance during the three-second standings.

The tunnel is surveyed during the final branch and rounds out on the same rail. The camera rolls with the ship while it's attached, and the reduced-motion camera stays upright. The first Chromium pass showed the lower HUD covering part of the magnetic contact. A lower camera aim exposed the contact ring and the wide layout moved the standings to the right.

A solo Chromium run hit an obstacle, took a speed penalty, and finished the sprint in 10.29 seconds before clearing the boss. The camera advanced 0.75 and 0.63 world units across the entry and exit seams in the recorded 50 ms frames. Two Chromium clients on one machine saw the same standings after a 5.50-second winning sprint, then both returned to the boss. The touch boost button and contact-ring clearance also passed in a reduced-motion mobile viewport. Regression tests cover the route layouts, wrapping collision angles, close finishes, and the return to a shared station.

## Packaging 1.0.0

Node's TypeScript support excludes installed dependencies, so the package ships a compiled JavaScript server alongside the Vite build. The `math-grunts` command serves both the game and room endpoint from a clean installation with `ws` as its sole runtime dependency.

All 61 tests passed. The installed archive served the launch bay, Shipyard, and portraits. Two Chromium sessions on one machine joined a WebSocket room and saw the same launch dialogue. An interrupted shot kept its typed answer and could be fired after reconnecting.

## Simulation and transport review

An interrupted submission could leave Fire disabled after reconnecting to the same seat. Chromium reproduced it by dropping the answer during a local connection close. The cockpit now waits for the transport to accept a send before disabling the button. A room acknowledgment clears that pending state while keeping the typed answer. Saved seats are checked against the room code and token formats before opening a connection.

Idle room ticks used to update the revision and send the full snapshot. Each seat now receives the current revision when it changes, and a reconnect always receives a fresh snapshot. In the local WebSocket benchmark, a stationary lobby went from 20 updates and 11,793 payload bytes per second after joining to zero.

The simulation now reuses surveyed stations while the junction list is unchanged, and the renderer refreshes its landmarks when a fork opens or locks. Straight wall checks share the inset octagon and its vertices. In a local Node microbenchmark with 160,000 calls per sample, median wall-check time dropped from 103.06 to 34.42 milliseconds. Repeated lookups of one four-junction track dropped from 106.05 to 1.79 milliseconds. A separate comparison matched 57,102 wall and mouth collision results exactly against 0.11.0.

Three regression tests cover retrying a shot after a room acknowledgment, refreshing the rail when a fork locks, and keeping lobby and results revisions stable. All 61 tests and both production builds passed. Chromium confirmed that Fire accepted the original typed answer after reconnecting. The solo run finished in 83.60 seconds. A two-pilot WebSocket run on one machine cleared all four harder passages and finished in 79.88 seconds.

## Flight and cockpit polish

The baseline Chromium runs cleared the boss in 83.55 seconds solo and 79.93 seconds in a local two-pilot WebSocket room. Two things got in the way during those runs. The weapon prompt covered most of the hull, and the gate guide asked pilots to line up while a pillar was still ahead. At 1088 by 680, the regular prompt started at y=375. The shorter console starts at about y=510, below the hull, with its input and Fire in one row. On wider screens, the Math Bomb groups its three answers side by side to keep the panel lower as well.

The gate preview now opens within 2.6 seconds of the next row. It names the aligned gate using the session's actual collection reach and shows when an obstacle comes first. The route cards hand off to a short lock confirmation. Each pilot receives an entrance warning based on their ship's own coordinates and the same mouth profile as the collision check. The recovery guide tells pilots when their shield is full, and the clock identifies the comms hold.

The revised solo run finished in 83.54 seconds. Two Chromium pilots on one machine took all four harder routes and finished in 79.92 seconds. Vesper entered cleanly while the offset pilot saw the centering cue and took 8 shield damage. At the final pillar the tunnel view stayed clear of the gate cards. A directed keyboard run equipped the Overdraft Cannon, reviewed a miss with enemy fire active, picked up an orb, corrected its approach to the tight mouth, and fired the Math Bomb. At 390 pixels the console and touch steering stayed separated, and tapping through a worked answer restored focus to the next problem.

## Local damage feedback

Debris used to jolt the camera, while other damage played a burst over the ship. All shield impacts now use the same local cue. A separate hull transform shifts and rolls around the flight position. The damage message reports the cause and shield loss.

The muted red edge tint rises over 85 milliseconds and fades over 360 milliseconds. It can start at most once every 1.2 seconds, even if several impacts arrive in the same snapshot. The effect respects system reduced motion, which leaves both numerical and text feedback available. [W3C guidance on flashing](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html) · [W3C guidance on reduced motion](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)

In Chromium, an enemy hit lowered the solo pilot to 95 shield while the equation kept focus. With reduced motion enabled, the impact showed in the wall-scrape message and shield meter. In a WebSocket room with two Chromium clients on one machine, three wall scrapes shook only the damaged ship and produced two tints 1.55 seconds apart. Reloading that seat restored 76 shield with a clear screen. A separate solo debris hit still drew all seven shards.

## Debris impact and shatter

The old burst came from the ship, so the object looked intact after a hit. The session now records the swept contact and removes loose debris after checking every pilot in the tick. Both clients get the same break. Pillars and beams stay solid and throw chips from the point of contact.

The first fragments stayed close to the hull and were hard to read. A wider, upward kick moves them into view. Seven four-triangle shards share a single instanced draw, and the same pool renders three chips on fixed obstacles. The local camera jolt respects the reduced-motion preference.

In Chromium, the solo pilot went from 100 to 86 shield and the scrap broke into seven visible pieces. In a two-client WebSocket room on one machine, both clients drew the same seven fragments but only the pilot who hit the debris lost shield. A subsequent pillar hit sent three chips across both screens and the pillar stayed solid. The shared collision tests also check simultaneous pilot hits and the effect position on a swept pillar impact.

## Adaptive tunnel routes

One static fork gave the crew a single chance to adjust the challenge. The contract now has four junctions so a crew that starts at 1 can reach 5 by the boss or back off mid-run. Each fork generates two adjacent difficulty options. Mouth and passage widths narrow at each step. The hazards build from loose scrap to pillars and canisters, then to barriers that require altitude changes. The seed varies the obstacle placement within those patterns. Players see the opening and the hazard names, and the next fight scales from the same internal grade.

The previous approach tucked a ship inside a clearance band before the mouth. The new rail continuously guides the squad into the correct branch while leaving each pilot's steering offset intact. The swept collision check samples the actual mouth at crossing so a fast ship can scrape it even if the next tick lands in the wider passage. The renderer and collision checks share the same octagonal wall profile and obstacle dimensions.

A seeded solo run with no steering and a correct shot every six seconds finished in 173.8 seconds with 21 shield. It collected no orbs and hit no flight hazards. A scripted run that chose the harder route four times met 1, 3, 4, and 5 obstacles, and cleared the boss when the pilot dodged them. Holding the center of those passages while answering quickly ended in a wipe. Two harder choices followed by two easier ones produced 1, 3, 1, and 0 obstacles, so dropping back actually removes hazards from upcoming sections.

Both production builds and all 54 tests passed. The Chromium solo run took all four easier passages and finished in 83.28 seconds with 100 shield. The harness submitted answers and advanced dialogue without sending steering input. Two Chromium pilots in a WebSocket room on one machine cleared the harder route through all four junctions in 79.98 seconds. Vesper led from the guest seat. At the first bulkhead, the host crossed off-center and lost 8 shield while Vesper crossed cleanly. Both saw the same passage choices and obstacle layouts.

## 9 December 2026 · Gathering shield orbs from wrecks

Each wreck scatters its orbs from the rendered enemy position. While the wave is active, the drops stay ahead of the squad. As the wave ends they settle in space so pilots have 3.25 seconds to fly past the high and low drops. Contact checks both steering axes and the full distance covered in a tick. The route guide starts after that stretch, so the leader has the full decision window. Each crew member can gather their own three orbs for up to 30 shield.

On a scripted Pressure Line run with weapon upgrades and a correct shot every six seconds, steering toward the drops restored 104 shield across the four fights and left 42 at the finish. Skipping the drops ended the run at Impound Patrol. The longer course has a fresh set of best times by crew size, and the previous times remain in browser storage.

Both production builds and all 48 tests passed. In a local Chromium preview of the Pages build, the first solo wreck scattered three orbs. Steering upward and sideways gathered the first and raised shield from 88 to 98. The route guide then opened on schedule. In a two-pilot WebSocket room on one machine, both clients received the same collection event. Only the ship that flew close gained shield, and the other pilot could still gather that orb.

## 9 December 2026 · Publishing the game on GitHub Pages

The cockpit and Shipyard used root-relative paths for portraits and navigation. The public build now uses the project base path that Pages reports. The Pages workflow builds only the browser game and Shipyard, runs the shared tests, and uploads the static files with a link to the source commit. The Node build continues to serve the frontend and WebSocket rooms together.

All 45 tests passed. A static Chromium preview under `/math-grunts/` loaded the full Shipyard fleet, returned to the launch bay, showed a crew portrait in dialogue, and fired the first solo math shot. A separate local two-pilot WebSocket room still launched and shared the opening dialogue.

## 9 December 2026 · Worked answers after a missed shot

Previously the solution appeared in a short strip, sometimes under a fresh problem with its own deadline. A miss now holds that pilot's next shot until they continue from a dedicated review. In the new panel, a number line makes the direction of addition or subtraction visible, equal groups show multiplication, and each step of a longer problem highlights the part it replaces. The graded answer and the steps come from the same arithmetic expression.

The pilot can keep steering and take as long as they choose to read while the race and enemies remain active. A teammate can finish the wave or enter the next fight during that time. The review stays with the pilot through comms, a reconnect, or the end of the run. Failed bombs retain all three problems and open the first missed one. Other pilots see their shield loss and keep their own math input.

The production build and all 45 tests passed. An independent expression evaluator checked the worked steps across the five skills. In Chromium, a wrong shot and a timeout both showed the correct result, and continuing returned focus to the next problem. A pending review also stayed on screen through a wipe and continued to the results. A full solo run verified the advanced visuals through the boss. In a two-player WebSocket room on one machine, the review survived reloading, the reviewing pilot could climb, and a failed bomb left the teammate's prompt focused while reporting the 25 shield lost.

## 9 December 2026 · Shield recovery through flight

Correct shots now deal damage, and firing sooner gives enemies fewer chances to attack. Each route has three Shield Charge gates between fights. Each restores up to 30 shield to a pilot who lines up, and the gauge shows the actual amount restored. Both pilots in a room can use the same gate if they both fly through it. The cockpit guide lists the closest row so the pilot can distinguish an imminent repair from the weapon choices farther ahead.

In a scripted solo Pressure Line run with weapon upgrades and a correct shot every six seconds, taking all three charges left 22 shield at the finish. Skipping them ended the run at Impound Patrol. A starter-only run cleared Flood Bypass at 2.5 seconds per correct answer with all three charges and 9 shield left. At four seconds per answer it wiped even with the charges. Those runs isolate answer pace and pickup choices for tuning.

The production build and all 42 tests passed. In a solo Chromium run, an enemy hit lowered the gauge to 88, a correct answer left it there, and the gate restored the 12 missing points. In a two-pilot WebSocket room on one machine, both clients saw the same pickup result. The pilot who entered the lane reached 100, and the other stayed at 88.

## 9 December 2026 · Tunnel motion under crew dialogue

The glints had their own animation clock while the tunnel used the held race position. The result looked like particles passing a parked ship. The comms view now scrolls a single visual corridor matched to the palette and cross-section the crew is in. Ribs, ceiling lamps, and glints pass at the same slower pace. The upcoming mouths, pickups, and debris stay outside this view.

The live tunnel inherits the cosmetic distance travelled during comms. It places its ribs and lamps at that same offset, so resuming at the held race station preserves the nearby details. Race position, attacks, damage, and dialogue readiness still come from the shared session.

The production build and all 38 tests passed. Chromium measured 10.6 units of visible tunnel motion in opening comms and 23.6 in salvage comms with the stopwatch held. Both junction meshes stayed out of the salvage view, and the same ceiling lamps carried through the transition. A local two-player room kept the shared portrait and race position while the guest steered and both corridors scrolled.

## 9 December 2026 · Ordered math practice

The old generators jumped from multiplication to remainders or from parentheses to percentages and equations at the same rank. The Moon could add least common multiples mid-fight. The new lesson table takes one step at a time through two-number arithmetic, three numbers, multiplication facts, operation order, and parentheses. The first Auditor gives two chances to fire, so requiring two correct shots lets a pilot see addition and subtraction before the next subject. An early upgrade changes the damage and leaves the pilot on their current skill. The research and the full sequence are in the design notes. [Math progression](MATH-PROGRESSION.md)

With the initial timers and recovery curve, a scripted solo pilot using the Staple Gun at six seconds per correct answer lost all shield at the boss. I gave correct regular shots 8 shield before the speed bonus and let routine starter questions run for 12 seconds. In the revised run the same pilot cleared Flood Bypass in 170.6 seconds with 32 shield. The upgraded Pressure Line run cleared in 95.5 seconds at the same answer pace. At eight seconds per correct answer the starter run still wiped during Impound Patrol.

The first narrow-screen check showed the rearmed prompt and its worked correction taking eight pixels more than the panel's allotted height. The console now rises when it shows the two together. An opening worked example also appeared beside the same addition in reverse, so the example now uses a pair outside the opening generator's range.

The production build and all 37 tests passed. A solo Chromium run took early upgrades, worked through all five skills, and cleared the boss. At 390 pixels the console kept the worked correction and next input in view. Two local WebSocket pilots advanced independently, and reloading restored the active lesson. A separate solo run verified the 70-damage bomb display and detonated it with three review answers.

## 9 December 2026 · Boost through the tunnel split and merge

The shortened junction left 13.75 world units to turn after the route locked. The widened walls also began only 6.5 units beyond the ship when the fork was first announced, so the chamber appeared in view all at once. The new fork is laid out beyond the visible tunnel. The squad travels 52.5 units after the lock and still reaches the mouth 4.5 seconds after the choice opens. The merge uses a longer approach for the same reason.

A shared curve converts the race clock to forward distance. The squad ramps up from 11 to 42 units per second at the fork and to 29 at the merge, then eases back to cruise over 0.8 seconds after each mouth. The floor, roof, and outer bevels meet the branch geometry at both mouths. The first lane-guidance test delivered a ship precisely on the edge of the narrowing Pressure Line, where the next step caused a scrape. I added a small clearance as the squad approaches the selected mouth. Wall contacts still use the visible cross-section. Debris now carries a fixed station for both WebGL and swept collision.

The production build and all 33 tests passed. Chromium tracked 46 continuous frames around the split and 75 around the merge in a solo Flood Bypass run. Both portals were built outside the view and retained their positions through the crossing. In a local two-player WebSocket room, Vesper chose Pressure Line while the host steered left. Both views crossed the same physical station and retained independent steering. The collision tests verify that a salvage obstacle still hits at its world station during the merge boost.

## 9 December 2026 · Weapon gate feedback

The opening left lane offered the Staple Gun, which the pilot already carried. That gate produced no feedback. A new weapon only changed the small loadout label and briefly shared the line used for damage warnings. I also reproduced a timing error near the lane edge. In a 50 ms tick a ship could enter or leave a lane after crossing the gate and still be judged by its final position. The session now samples the pilot at the gate plane and reports the gate location, gear, and result. The lane still works at any flyable altitude.

A color-matched burst marks the crossing. In the first browser capture, a rear wingmate overlapped the weapon icon as it rose from the gate. A higher arc and a short trail made the icon easier to follow. It tracks the collecting hull for about half a second and finishes with a tightening ring. The loadout keeps its own confirmation, including when a pilot already has the gear. One gate can still serve several members of the crew during the same pass.

The production build and all 31 tests passed. Chromium confirmed the Overdraft Cannon upgrade, the Math Bomb stow message, and a clean pass between gates with the starter weapon still equipped. Two WebSocket pilots on one machine received the same gate events while their own loadout panels reported different outcomes. The lane-edge regression checks both directions of steering across the threshold during the crossing tick.

## 8 December 2026 · Route selection in live flight

The fork used to pause for a route briefing, then gave the pilot seven seconds to choose and took another 1.65 seconds to reach the mouth. The route cards already had the names and difficulty. I removed the paused beat and gave those cards the lock countdown. The retired junction exchanges are no longer part of the live story draw.

The choice takes 3.25 seconds, with a 1.25-second approach after locking. The stage publishes the split landmark on entry, so the route guide and the geometry use the same timeline. The crew reaches the physical mouth in 4.5 seconds from the start of the fork.

The production build and all 29 tests passed. In Chromium, the solo run moved directly from Entry Inspection through the route cards and into Flood Bypass with the clock running. In a local two-player room, Vesper steered right while a different pilot hosted and steered left. Both screens showed the live countdown and entered the same Pressure Line mouth.

## 8 December 2026 · Shared co-op depth and translucent crew

The cockpit previously spaced co-op hulls along Z to avoid solid overlap. That also drew teammates ahead of the track position used for steering and collisions. All human pilots now use their room coordinates in the same tunnel cross-section. The solo escorts keep their cosmetic formation and use the same fade as remote pilots.

Painting each component at half opacity would stack transparent layers across one ship. The renderer resolves one visible surface per wingmate, then blends that hull at 50%. Its saved depth lets the local ship and tunnel geometry occlude it where they are closer. The target is reused for each wingmate.

The production build and all 29 tests passed. A Chromium pixel check measured a single half-opacity blend across overlapping parts of one hull, two distinct hulls blending in order, and foreground occlusion. In a local four-player room, the rendered horizontal and vertical positions matched the room snapshots after steering, with every pilot at the same depth in comms and live flight. Each screen kept its own ship opaque. Closing one guest removed that hull, and solo escorts rendered through the translucent pass.

## 8 December 2026 · Space and steering through comms

The client used to release steering on every dialogue transition, and the simulation also tied steering to race time. Moving the same cross-section controls with elapsed time during comms lets each pilot steer without moving the rail or advancing hazards. Wall bounds still apply. The normal damage checks resume along with the course.

Space is the primary Continue key. Its key-down handler takes over on the dialogue button so a held key or its release cannot ready the next portrait a second time. The key map now lives in [KEYBOARD.md](KEYBOARD.md) with the focus rules for math and menus.

The production build and all 29 tests passed. A solo Chromium run verified visible right and up steering at time zero, one portrait advance with Space held and released, and Enter firing from a focused answer field. Two WebSocket clients on one machine saw each other steer while the same portrait stayed open. The first Space press readied one pilot, and the second pilot advanced the card. The wall test checked that movement stayed inside the tunnel during comms and that scrapes cost shield again when travel resumed.

## 8 December 2026 · Failed shot feedback

The cockpit put wrong answers, timeouts, and incoming damage into one line under the math panel. The panel could cover the line, and a later event in the same room snapshot could overwrite it. A missed regular shot spends the chance to deal damage and recharge shield. Enemies stay live, so a separate hit can still take shield during the gap. A wrong or expired Math Bomb spends the pickup and hits each active pilot for up to 25 shield.

A failure now appears in the weapon console. It stays beneath the next equation long enough to read while the fresh input takes focus. Impact messages sit with the crew gauges and name the cause. The room reports whether the bomb was wrong or late, displays the actual local shield loss, and records the reason when a backblast wipes the crew. The available bomb and the armed problem both show the risk before submitting.

The first 390-pixel browser pass showed the enemy-hit notice partly covered by the next equation. On narrow screens the notice now sits directly below the crew rows, and the duplicate weapon label is hidden while its equation is open.

The production build and all 28 tests passed. In solo Chromium, a wrong answer and a timeout left the target intact. Enemy fire was labeled separately, and the next input took focus and could fire and recharge shield. In a local two-player room, the keyboard and button both armed a bomb. The first wrong bomb showed both pilots their 25-shield loss while the guest kept their own input. The second bomb timed out and wiped the crew. Both results screens reported the backblast and its expired timer.

## 8 December 2026 · Ship model fit and flight overlap

The quarter-angle screenshots hid some of the gaps. Viewed from the side, the ivory and cream markings on Fine Print and Exit Fee hovered over the tapered fuselages. The new paint meshes follow every roof bend with a depth bias in the renderer. The original fuselage triangles faced inward and relied on two-sided materials, so I corrected their winding and checked the roof, belly, and end caps. I also fitted the small trim pieces and bedded Hard Reset's fin roots and outriggers into the hull.

Patchwork's rear view showed a turquoise slit across each engine. A ray through the slit hit the aft pod bevel at about 1.850 units on Z before it could hit the light at 1.841. I moved the engines aft enough to clear the bevel and added a check across the rear faces of all the engines.

Orbiting under the ships left the two-sided grid in front of their undersides. The stand now hides from below and adjusts its height to clear taller drafts. The 130% Hard Reset draft was the one that extended into the original floor. In co-op, two ships with the same steering position overlapped at launch because their model depth was larger than the display offset. Remote models now use staggered positions along the same rail in the renderer.

The production build and all 24 tests passed. The new tests check exterior faces, paint placement at the hull bends, and occlusion across each exhaust. In Chromium I inspected all four hulls in the five presets plus an underside orbit, checked the 130% Hard Reset draft, and captured solo and two- and four-player rooms on one machine. The four-player room showed distinct hulls at the starting position and while steering. Presets and PNG export also passed.

## 8 December 2026 · More cockpit comms

Six exchanges per beat made the repeated lines easy to recognize. Some exit scenes also skipped the contract's punch line. I wrote [CREW.md](CREW.md) first to give each pilot a clear voice and a different reason to stay on the job. The dialogue pass adds 90 exchanges and 12 contracts across the existing five pauses. New route reactions at salvage and exit acknowledge which branch the squad flew.

An exchange stays together when the session draws it. The launch names the object, the salvage beat always discloses the same fraud, and the exit gives the job-specific response to the pilot who would say it. The writing lives in separate files by beat so more drafts can go in without expanding the session code or lengthening the route.

The production build and all 21 tests passed. The new story test checks all 3,456 applicable combinations of batch, contract, and route. In Chromium, the solo run brought the spare moon through the Flood Bypass in **51.77 seconds**. The four-player room took the grief chair through the Pressure Line in **49.17 seconds**. Both runs matched the cargo and evidence to the exit payoff. All four WebSocket clients saw the same 15 cards, and a reconnect during the briefing restored the current card. The browser runs used one machine.

## 8 December 2026 · Shipyard and crew silhouettes (0.4.0)

The original ships shared a hull shape with color and scale tweaks. This pass gives each pilot a distinct silhouette. Vesper gets an armored cutter with an ivory skunk stripe. Tali gets a vermilion racer with a single big drive. Molt gets a turquoise recovery tug with a grabber. The General gets a violet split-prow corvette with high sensor fins.

The preview loads the same geometry as flight. That keeps review screenshots representative of the game while allowing temporary paint and proportion changes in the sandbox. Named camera presets make comparisons repeatable, and PNG export keeps the exact current orbit angle.

The old HUD built its peer list from connected crew, which hid the other three seats in solo. The roster now starts with the four known pilots and overlays room state. Missing and cosmetic pilots have no shield number. A disconnected pilot keeps a slot with an offline label and a grey track.

All 20 automated tests passed. The local Chromium check rendered and captured all four hulls in WebGL, reopened a paint and proportions draft by URL, reset it, and downloaded a PNG. A narrow solo viewport kept all four crew rows visible. A two-player WebSocket room showed two live shields and two empty seats, then greyed the disconnected pilot's shield. These were local browser sessions.

## 8 December 2026 · Portrait WebP optimization (0.3.1)

The shipped portraits were already WebP. I used the original generated PNGs to avoid a second lossy encode and adapted the DH Rebirth converter to produce one 512-pixel-wide portrait for the HUD and crew bay. Quality 82 with cwebp's slower picture encoding retained the same 512 × 512 dimensions and reduced the four portraits from 187,946 to 140,946 bytes. The old and new contact sheets looked comparable at crew-bay size.

The converter refuses to overwrite by default. Explicit replacement encodes to a temporary file before publishing, so a failed encode leaves the current portrait in place.

## 8 December 2026 · Collisions and weapon silhouettes (0.3.0)

The old flight limits were an invisible rectangle inside the rendered tube. Using them for damage would punish pilots before reaching a visible wall. The hull now clips against the same inset octagonal profile that WebGL draws, including the bevels and split. There is one 8-shield charge per scrape until the pilot creates space again. A debris impact costs 14 shield once per obstacle per pilot.

The old tunnel tiles also generated decorative scrap at random positions. That would make it hard to tell which shapes were dangerous. The course now places the physical objects, leaves the whole opening clear, and sends the same obstacle list to every pilot. A swept contact check catches an object crossed between updates. The wingmates use that list for a simple look-ahead climb in the renderer.

In the previous build every gate had the same diamond and center marker. The four new silhouettes are drawn once and reused in the gates, the pickup guide, the shield HUD, and the math header. The first type check caught a test that still referenced the old invisible altitude limit. The replacement tests verify contact at the visible bevel or ceiling, one charge per scrape, swept debris, separate shield loss for each pilot, and a clear overflight.

All 16 game-rule tests passed. The full Chromium runs cleared the Flood Bypass solo in **51.58 seconds** and the Pressure Line with four clients in **50.48 seconds**. The solo browser saw no opening debris, held the wall for a single 8-shield hit, saw a wingmate dodge, recorded the 14-shield debris hit, and found four distinct icon images. In co-op one human pilot hit a pressure-line obstacle and a second human pilot flew over the same object. The room still passed rejoin and bomb backblast checks. These runs used one machine. The build remains about 170 kB compressed and prints Vite's bundle-size advisory.

## 8 December 2026 · Flyable channels and cockpit motion (0.2.0)

| What we were changing | What changed and why |
|---|---|
| The junction looked like route doors in one straight corridor. | The room now publishes the fork and merge landmarks. The renderer builds a flared common tube, two open channels with different shapes and colors, then the common tube again. The selected rail bends into the chosen mouth after Vesper commits to it. |
| Tunnel scenery popped when a tile or prop wrapped. | Each tile and prop now has a fixed course coordinate. New cells load beyond the fog, old cells retire behind the camera, and the rendered clock eases across snapshot timing jitter. |
| Changing focus to solve math meant the arrow keys fell back to cursor movement. | Both axes are gameplay input even while an answer field is active. The cockpit restores the same field on outside click, and Tab stays among the three Math Bomb fields. |
| Dialogue made everything look frozen. | The world and race clocks still hold, which keeps the shared run fair. Ship drift, glints, and resolved blast effects use a presentation clock so the cockpit stays visibly alive. |
| Solo felt like the rest of the crew disappeared. | The three missing pilots fly in formation and fire cosmetic tracers. They live in the scene layer and leave shields, targets, pickups, and scoring to the human pilot. |
| Impacts and kills were easy to miss. | Hits now throw sparks and expanding rings. The boss breaks into a sequence of bursts. Bombs show effects at the source and on the affected ships or targets. |
| An old client would send only one axis. | The release version is read from the package, and the room handshake checks a separate wire revision before seating a pilot. |

The first type check caught the original test helper still sending the single-axis input. Updating the helper to send both coordinates let the suite check vertical bounds during a live problem. The restricted environment also refused the native esbuild check during an offline reinstall, so the first verification used the already installed, unchanged dependencies.

The staging build passed **11 game-rule and route tests**. Chromium runs cleared the Flood Bypass solo in **53.57 seconds** and the Pressure Line with four clients in **47.74 seconds**. The browser check showed four ships with visible motion during a conversation at race time zero. It also checked that clicking the cockpit kept the answer field active, that up and left reached the room together while the same question was open, and that replay, room refresh, and bomb backblast still worked. I inspected both the split and branch interior and captured the boss blast. The multiplayer test used four browser contexts on one machine.

The installed repository build passed the same 11 tests and repeated the browser checks. The final automated runs took **53.36 seconds solo** and **47.78 seconds in co-op**. The room rejected an old, unversioned handshake, restored the same seat after refresh, and returned all four clients to the bay after the boss. The production build still prints Vite's bundle-size advisory. The client script is about 166 kB compressed in this version.

## 8 December 2026 · First playable contract

### Combat has to stay live

The original pause-for-math concept removed the immediate reason to solve. The prototype keeps the world clock, enemy windups, damage, and weapon deadlines running under the math overlay. Story conversations happen between fights and freeze the world clock. In co-op the server advances a single shared exchange, so people can actually react to the same joke. Freezing the stopwatch during those scenes also keeps reading speed out of the race.

With one forward speed and a fixed distance, weapon skill would barely affect a run's time. Combat stretches now continue scrolling until their enemy pack is cleared. Travel between those stretches still takes a predictable amount of time. The Pressure Line saves five seconds of travel but adds an enemy group and offers an earlier level-three weapon.

### Scaling the squad

An enemy wave spawns one copy of each authored enemy per active pilot at entry. The copies start with different assignments and slightly staggered windups. The boss stays one shared target with more shield and can shoot at every living ship. That keeps individual hits in the same range as solo while the room handles more attacks and more targets. The Meat Printer adds another contact if it survives damage, which makes the type of weapon matter beyond its damage number.

The first answer format used generated integers because the tester can check the same UI prompts that players see. Higher weapon levels combine arithmetic families but retain a single numeric answer. Math Bomb uses three fields and a single submission, so partial progress has clear consequences. Wrong answers and deadlines consume the bomb once. An answer ID prevents a retried packet from applying its damage again.

### Story that survives a replay

Each run picks one of six salvage contracts and one of six exchanges for each of five beats. A contract sets up an object at launch, reveals the fraud in the middle, and brings it back for the boss and finish. The lines include a few route-specific responses. The story and math use independent random streams. Extra attempts at a problem can't change which comms scene the crew receives.

The pacing reference was the alternation of intensity and relief described in Valve's *Left 4 Dead* talk. Here those beats are authored gaps between short engagements. The writing structure also takes the general idea of reacting to known game events from Valve's dialogue talk. [Pacing talk](https://cdn.cloudflare.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf) · [Dialogue talk](https://www.gdcvault.com/play/1015528/Do-Say-The-Right-Thing)

### First browser pass

| What we tried | What happened | What changed |
|---|---|---|
| Install from the existing npm cache in offline mode | Some dependency metadata was missing even though package archives were present. | Installed from the public registry into the prototype with a lockfile. |
| Bind the development server from the default execution sandbox | It rejected the localhost listener. | Ran the local-only browser checks with loopback access. |
| Keep the equation card in the center of the cockpit | A WebGL screenshot showed it covering the Piss Auditor at the vanishing point. | Moved the card below the enemy sightline. The weapon form stays in the same place across prompts. |
| Let the outer pickups use the center pickup's narrow radius | The track edge was outside the outer radius. A pilot holding one steering key could miss a clearly selected lane. | Widened the outer gates and kept the center Math Bomb distinct. Added matching colored gates at the physical fork. |
| Share the simulation and render it through Vite | The first type check caught an unexported story data type. The live browser then loaded, entered solo, opened the portrait overlay, and reached the first live equation. | Exported the story type and kept the renderer, shared rules, transport, and story data in separate modules. |

### What the full browser runs established

- The first automated solo browser run took a hit while its math panel was open, solved a Math Bomb, took the Pressure Line, and beat the Divorced Moon in **47.50 seconds of active time**. The first restart reset the clock and dealt the stage again.
- Four independent Chromium browser contexts joined the production build over real WebSockets. The run used both the invite link and room codes. One pilot refreshed and kept their seat. Vesper chose the Pressure Line while the host steered the other way. Everyone saw the same story, took exactly one 25-shield hit from a failed bomb, and finished against the same boss clock in **46.05 seconds**.
- The final build in the game repository type-checked and passed **eight game-rule tests**. Those include both routes, upgrading and downgrading, flight under fire, shared dialogue, boss scaling, and the five-minute cutoff. Repeating the browser runs from that build cleared solo in **47.79 seconds** and co-op in **45.64 seconds**, with seat recovery in the lobby and during active play. A separate keyboard check steered across the launch options, advanced the portrait dialogue, typed an answer, and fired with Enter. The 390-pixel launch view also passed a horizontal overflow check.
- These are scripted input runs on one machine. They cover actual rendering, controls, and network messages. Human timing and readability under home-internet latency still need a separate playtest.
- The production build reported a size warning for the bundled Three.js client. The first working build was about 154 kB compressed. I kept one small rendering setup so iteration stays simple while we measure the prototype.

### Portrait asset prompts

The four original portraits were generated with the built-in image tool and exported as 512 × 512 WebP. The shared direction was a centered head-and-shoulders cockpit transmission, hand-painted retro sci-fi editorial comic rendering, matte planar shading, expressive ink, broadcast grain, and a simple dark background. Each subject was framed to read at HUD size. The prompts excluded text, marks, frames, other characters, and existing franchise assets.

| File in `public/portraits/` | Subject direction |
|---|---|
| `vesper.webp` | Adult skunk woman captain, strong white forelock, sharp cool eyes, navy work jacket with muted amber collar, wry sideways smirk, teal cockpit and orange practical light. |
| `tali.webp` | Adult spotted hyena woman and former racer, ochre spotted fur, rounded ears and orange mane, old racing jacket with abstract sponsor shapes, amused grin, violet cockpit with coral light. |
| `molt.webp` | Adult hawk moth mechanic, wide dark compound eyes, feathered rust antennae, ash-brown throat fur, folded wings, worn green coveralls and headset, exhausted wry expression in a moss and brass cockpit. |
| `general.webp` | Middle-aged Black human woman fused with a logistics AI, close-cropped hair, battered charcoal jacket, one synthetic violet eye, understated temple and jaw plates, grave expression in cold violet-gray light. |
