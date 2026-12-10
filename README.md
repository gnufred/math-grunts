# MATH GRUNTS

A sentient toilet is shooting at your salvage ship. Your cannon needs the answer to `4 + 3`.

**MATH GRUNTS** is a low-poly browser roguelike for one to four pilots working for First & Final Bank. Pick a ship, risk a tighter tunnel for a higher score, and see how fast you can get the crew out.

**[▶ Play now](https://gnufred.dev/math-grunts/)** · [Fly with friends](#play-or-host-a-crew) · [Controls](KEYBOARD.md)

**18+** for strong language and mature themes. Play in English or French.

[![A correct answer breaks apart the Write-Off Warden, then the crew boosts around the Magnetic Sprint tunnel](docs/media/math-grunts-gameplay.webp)](https://gnufred.dev/math-grunts/)

## Your first run

1. Choose **Level 1 · Salvage Run**. In the Crew Bay, use **Left** and **Right** to select a pilot, then press **Enter** to start. Press **Space** to advance the crew briefing. Fly through the intake and fight the opening patrol. You’ll fly Magnetic Sprint and Seizure Gallery by room 6.
2. Steer with the arrow keys. In the Sprint, use **Left** and **Right** to orbit and **A** or **D** to roll. In the Gallery, hold **Space** to fire.
3. In the Math Tunnel, type your answer and press **Space** to fire. **Space** also advances crew dialogue. Steer left at a junction for an easier passage or right for a tougher one.
4. Fly through the green upgrade gate. The crew gets five seconds to pick a weapon from the cockpit menu. Use the number shown, the arrow keys and **Space**, or click. Collect cyan orbs to repair your shield.

Every run launches all four pilots. Play solo with three autopilots, or bring friends to take up to three of those seats. Open **Meet the crew** above the pilot cards to see their full portraits and ships. Click the current comment for the next one, or pause the three-second rotation to read at your own pace.

## Fly the contract

The launch bay offers **Level 1 · Salvage Run** and **Level 2 · Orbital Collection**. Use **Mode** in the Crew Bay to choose a standalone mode. The host can switch to or from Fast Math. The squad leader can choose which salvage route to fly. A human flying Vesper leads when available, and the host leads the bay otherwise.

| Mode | What you fly |
|---|---|
| **Level 1 · Salvage Run** | Twelve rooms, with a Sprint, Gallery, Fast Math board, and two Math Tunnel bosses. |
| **Level 2 · Orbital Collection** | Twelve rooms above Earth, with the same mix of modes. Dodge red wreckage, collect gold scrap, and fight two orbital math bosses. |
| **Math Challenges** | 11 rooms with four junctions, weapon upgrade gates, and math bosses, through the Divorced Moon and the salvage exit. |
| **Race** | Run five Magnetic Sprints through a continuous cylinder. The first finisher locks each room’s standings as the crew glides to the next start. |
| **Side Shooter** | Survive five 18-second blaster rooms with fresh patrols and escalating hazards. The camera stays side-on during the firing break between rooms. |
| **Fast Math** | Clear a personal board of 18 targets for points in a 60-second round. |

Both campaigns have four upgrade gates and four forks. Left keeps the room’s planned grade. Right raises the grade of the passage and the next room by one, to a maximum of five. The higher grade gives that part of the run a higher multiplier and tighter hazards or timing. [Campaign design](docs/LEVEL-DESIGN.md) · [Interactive map](https://gnufred.dev/math-grunts/docs/level-design.html)

Magnetic Sprint and Seizure Gallery each have six layouts. The Sprint runs 480 timed flight units through bends, plates, and three memory boosts. The Gallery mixes diving patrols, crossfire, and low sweeps.

Standalone Race and Side Shooter start at grade 1 and raise the difficulty by one after each room. Each picks five distinct layouts for the run. Your shields and squad score carry forward. The debrief opens after room 5, and the Crew Bay remembers your selected format for the next run.

### Level 2 over Earth

First & Final wants a cut of a runaway satellite fleet. Start at grade 2 with Addition at level 3. Choose **Clear Orbit** or the **Junk Belt** at four junctions. The upper grade adds denser wreckage and mines. Fly close to gold tags for 24 base points per piece. The first ship there claims the piece for the squad. Blue orbs still repair shields.

Watch for the Customs Serpent’s lit opening in the Air Sprint and steer with it as the coil rotates. In Orbital Crossfire, slip through the Recall Relay’s slow missile spreads while firing your blaster. Number Nerd asks number facts, and the Array Marshal fights with rotating solar panels and missiles. You’ll face one of them as the midpoint boss, then pass the ISS. Elon and his Grok drones bring remainders and one-variable equations into the last fight. The last hit stops the timer and starts a short crew flyout before the debrief.

The runaway fleet and the boss fight are fictional satire. The premise draws on the plan for up to a million orbital data centers and ESA's tracking of real debris. [Starmind plan](https://spaceflightnow.com/2026/11/26/fcc-green-lights-spacexs-plan-to-launch-1-million-starmind-data-center-satellites/) · [ESA space environment report](https://www.esa.int/articles/esa-space-environment-report-2026)

### Squad scoring

The cockpit shows your room, the squad's running score, and the current grade. Each fork shows the grade you would enter on either branch. Damage from all four pilots, including autopilots, counts toward the squad.

| Room | Base points |
|---|---|
| **Math Tunnel and Seizure Gallery** | Enemy shield removed minus crew shield lost, plus any orbital salvage. Flight hazards and bomb backblast count as shield lost. Repairs restore shields without changing the score. |
| **Magnetic Sprint** | The first pilot across the line sets the squad's score. A cruise-speed time earns about 400 base points and a faster finish earns more. |
| **Campaign Fast Math** | Each target cleared in the twenty-second round gives the squad 12 base points. Each active pilot gets six targets and keeps their ship shield and gear. |

Grades 1 through 5 multiply the room’s points by **×1.00, ×1.25, ×1.50, ×1.75, and ×2.00**. Each room adds its rounded result to the total, including any penalty. A fork and its chosen passage count as one room. Recovery belongs to its fight, and the score holds while the crew talks.

## Play or host a crew

For online crews, run the game server with Node.js 22.18 or newer. Download the release's `.tgz` archive. From the directory containing the download, replace `VERSION` with the version in the filename and run the following command. [GitHub releases](https://github.com/gnufred/math-grunts/releases)

```sh
npm exec --yes --package='./gnufred-math-grunts-VERSION.tgz' -- math-grunts
```

Choose **Host a room** from the launch bay. Share a link with **Copy invite**, or tell your crew the six-character code for **Join a room**. The squad leader can select **Level 2 · Orbital Collection** in the Crew Bay. Each guest selects **Ready up** before the host selects **Start run**. [Local launch bay](http://127.0.0.1:5173)

The server binds to `127.0.0.1:5173` by default. Set `MG_HOST` and `MG_PORT` to choose another address or port. Friends need a server address they can reach. The browser build and WebSocket endpoint share one origin. For an HTTPS reverse proxy, enable WebSocket upgrades and preserve the original `Host` header. The package is also available as `@gnufred/math-grunts` to accounts with access. [GitHub Packages npm registry guide](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry)

Each pilot can choose **English** or **Français** from **Language** in the launch bay. The game remembers your choice. Everyone advances through the same portraits together, and easter eggs can use different jokes in each language.

## Flight reference

<details>
<summary>Route choices, weapons, boss encounters, and repairs</summary>

Autopilots steer, answer, shoot, and race alongside you. Each draws a competency rating from 1 to 5 per run, affecting reaction time, accuracy, and handling. Look for the rating by the pilot’s name. The human squad leader controls routes and shared pause. Level 1 tracks one best time per browser across solo and room runs.

In Level 1 and Math Challenges, defeat the Divorced Moon with at least one intact ship. The stopwatch runs during active flight, with a five-minute cutoff for the contract. Story conversations hold the clock, enemies, and pickups while you can still steer. The shared line advances when each connected human selects **Continue** or after 18 seconds. If you reconnect, you see the current line, and the room remembers any **Continue** it accepted for that line. When a ship is lost, a crewmate reacts over the radio.

| Flight mode | How to play |
|---|---|
| **Math Tunnel** | Steer and roll through the tunnel. Submit a correct answer to fire at the selected enemy. At four junctions, the leader can steer left for an easier passage or right for a harder one. |
| **Seizure Gallery** | The camera swings to the side for an 18-second blaster fight. Steer and hold fire to clear the patrol. Dodge light-blue shots and collect cyan shield orbs from wrecks. |
| **Magnetic Sprint** | Cruise is automatic. Orbit the wall and roll past obstacles. Pilots can pass through each other. The first finisher locks the standings, then the crew regroups. |

The Magnetic Sprint has three optional math boosts. Read the passing equation and remember its result after it disappears. Fly through the matching numbered lane to trigger a 1.2-second boost, or fly between lanes to skip the checkpoint. Each pilot earns their own boosts, and the recap counts them.

Open **Controls** from the launch bay or in-flight menu to see the shortcuts and set **Invert vertical controls** separately for the Math Tunnel and Seizure Gallery. The in-flight menu can return you to the launch bay. The current squad leader can pause or resume for everyone. In co-op, a pilot can leave while the others keep flying. [Keyboard, controller, and touch behavior](KEYBOARD.md)

If you lose your connection, your autopilot takes over while the others keep flying. Reconnecting restores you to the same seat, with its current position, gear, and scores. The room holds when everyone disconnects. If you leave from the menu, your autopilot finishes the run and the seat opens for a new player in the bay.

### Boss encounters

| Boss | Encounter |
|---|---|
| **Write-Off Warden** | Crack the vault's sliding armor with math shots when it appears as the miniboss. Collect the shield cells it vents while you fight. |
| **Compounding Error** | Fight a spinning calculator in the Math Tunnel. Priority level 2 or 3 introduces the distributive property here. |
| **Foreclosure Tug** | Aim the regular blaster at the tug in the Seizure Gallery. It fires volleys across several heights, vents a shield cell at half health, and can be destroyed before the 18-second pass ends. |
| **Recall Relay** | This disposal station in Level 2 marks its firing lanes in amber before launching slow missiles. Fly through the open gap. Its next barrages get tighter and more frequent below half shield, and its casing vents a shield orb. |
| **Lien Spider** | Orbit past eight moving claws in the Magnetic Sprint. A claw strike costs speed. A blue cell lands on the wall past the spider, and the first finisher still sets the standings. |
| **Customs Serpent** | A stationary coil blocks the wall in Level 2’s Air Sprint. Find the lit opening from a distance and stay with it through the gate. Hitting the coil slows your ship. A shield orb follows the opening on the far side. |
| **The Divorced Moon** | Break the last boss's split hull in the Math Tunnel. Priority level 2 or 3 introduces the difference of squares here. |

Keep flying while the Write-Off Warden and Compounding Error enter. Their guns and math prompts go live after the reveal. The Divorced Moon gets a held reveal, and the Gallery and Sprint calls play over live flight. The crew draws a bilingual line for each encounter.

### Flying in a spacesuit

A destroyed ship ejects its pilot while a human or automated teammate still has a ship. Fly your color-coded spacesuit with the normal controls for the current mode. You keep your gear and open math question, and your cockpit shows **Suit** beside your portrait. Shield orbs repair ships.

- **Math Tunnel.** Your suit is invincible. Correct answers, Math Bombs, and bomb backblast deal 25% of normal damage. Enemies fire at the crew's remaining ships.
- **Seizure Gallery.** The suit's laser deals 25% damage. A brief grace period lets you clear the wreck, then a single damaging hit disables the suit.
- **Magnetic Sprint.** Orbit, roll, and take math boosts in the suit. Plates and boss collisions cost speed, and mines can disable the suit.

The crew wipes when its last piloted ship is lost. With one ship, its breakup leads straight to the debrief.

### Routes and repairs

- At each junction, the route leader has 2.8 seconds to choose for the crew. A human flying Vesper leads when available, even if another pilot hosts. A centered leader takes the left passage. The selected mouth arrives 3.75 seconds after the choice opens. Harder passages tighten the entrance, add obstacles, and toughen the next encounter.
- Steer toward the highlighted opening and follow the tunnel as it bends. Human ships hold their heading when you release the controls. Wingmates on autopilot follow the rail.
- Dodge floating scrap from the intake. Junctions lead through curved passages, short constrictions, and staggered hazards. A harder route adds spinning saws and canisters before pillars, roll gaps, and barriers appear. A Repo Clamp can lunge across a lane in any navigation room.
- Grade 5 introduces red spiky mines. In Orbital Collection the right passage at the last fork reaches grade 5. They destroy any ship that touches them, even at full shield. The rest of the crew can keep flying, and each mine stays armed for the next pilot.
- Each run changes the tunnel layouts, enemy formations, Gallery patrols, and Sprint plates. The room shares one layout for each section, and the next junction offers two layouts different from the one you just flew.
- Start with **Addition Lv. 1** in Salvage Run and **Addition Lv. 3** in Orbital Collection. The intake and the shared stretches after forks B, C, and D have upgrade gates. The squad pauses at the gate while each pilot picks one of the six weapon families, takes a Math Bomb, or passes. The run resumes when everyone is ready or when five seconds are up. A pilot who times out keeps their current gear.
- Wrecks and broken boss armor scatter cyan shield orbs into your flight path during combat. Fly through one to repair up to 10 shield. The three-orb allowance per pilot covers the fight and recovery together. The Gallery has its own three-orb allowance, and the spider releases one cell per pilot. Every pilot can use the same orb once.
- A wall scrape costs 8 shield. Debris hits cost 7 on the easiest tunnel grade and 14 on harder grades. A continuous wall scrape registers once until you pull away. Loose debris shatters when struck. Your ship jolts on impact and the screen edges tint briefly. System reduced motion disables the jolt and edge tint.
- On the hardest routes, hold a roll to take a cyan gap edge-on, then release to level out. You can climb over the math tunnel gate or orbit around the sprint plates if you miss the line for the gap.

### Math, damage, and the finish

Enemies keep attacking while you type, and their muzzles glow before a shot. The cockpit lists the weapons you own and highlights the one firing. Shots cycle through Addition, Subtraction, Multiplication, Division, Compound, and Priority as you unlock them. On the first contract, your first choice of a family unlocks level 1. Choose it again to raise it by one level, up to level 3, for tougher questions of the same kind. Every weapon upgrade adds damage to your full loadout.

A wrong answer or timeout spends the shot and opens a worked answer. Select **Continue** to return to the weapon. [Math progression](MATH-PROGRESSION.md)

Select **Math Bomb** at an upgrade gate to carry one charge. The leader starts with a charge in the standalone Seizure Gallery. Press **B** in the Math Tunnel or Seizure Gallery to hold the fight and start the three-answer fuse. **Enter** or **Space** moves to the next empty field and submits once all three are filled. The course resumes after you submit or the 18-second fuse expires. From a ship, a correct answer set deals 70 damage to every live enemy, including bosses. A miss or timeout costs each ship up to 25 shield.

A two-second scoreboard at the bottom of the cockpit shows each pilot’s stats as the next mode or Gallery room begins. Flight, controls, and the clock keep running through the handoff. Magnetic Sprint shows standings during each regroup glide. A campaign Fast Math room shows its recap as flight continues. Standalone Fast Math and completed contracts open their results screens.

The debrief shows the squad score, flight time, and each pilot’s damage, repairs, and other stats for the modes flown. The route map shows what each room contributed, alongside its grade, mode, bosses, and elapsed course time. It marks the room where a wipe or cutoff ended the run. Select **Route map** on a small screen to jump to it. Flight time follows the contract clock, which holds during upgrade selections, shared pauses, comms, and the Divorced Moon reveal.

Use **Review last answer** to open a pending worked solution from the debrief. Cleared Level 1 runs record a local best for the current course version.

</details>

### Fast Math

<details>
<summary>Scoring, tiers, and number tiles</summary>

Choose **Fast Math** in the Crew Bay for a four-pilot, 60-second match. The host selects the mode and each human chooses their math difficulty. Each pilot starts with 100 shield and sees their own 18 targets in waves of six.

Fly with the whole squad and steer or roll while solving. You can see your wingmates fire when they answer correctly. Each cockpit has its own questions, targets, and score. Only missed or expired answers cost shield.

| Difficulty | Problems | Points per target |
| --- | --- | --- |
| **Basic** | Addition and subtraction with two numbers, plus addition tiles | 1 |
| **Standard** | Three numbers, multiplication, and operation order, plus multiplication tiles | 2 |
| **Expert** | Parentheses, distributive property, and difference of squares, plus multiplication and addition tiles | 3 |

Build an equation to clear the last target in every wave. For example, with `? + ? = 10`, pick two tiles that add to ten. Tap a tile or press the digit printed on it to fill the slots from left to right. Select it again to take it out. Each tile can be used once.

Press **Enter**, **Space**, or **Fire** to submit a typed answer or a complete tile equation. Each correct answer destroys one target. A wrong answer or the 12-second question timer costs 25 shield, then the next question opens. Your board closes when you clear all 18 targets or run out of shield. You keep the points you earned. The match finishes when all boards close or the common clock reaches 60 seconds. Highest score wins. On equal points, the pilot who reached that score first wins, with a shared place for equal times.

</details>

## Junk Yard

Open **Junk Yard** from the launch bay and choose a campaign level to browse its enemies, bosses, and landmarks. Each model has a description and animations from the game. Drag to orbit, scroll or pinch to zoom, or choose a camera view. You can share the level, model, and camera together with `/junk-yard/?model=recall-relay&view=side&level=2`.

## Music Garage

Open **Sound** in the top bar to adjust **Music** and **Sound effects**. Set either to 0% to mute it. Both levels are saved in your browser.

Open **Music Garage** beside **Junk Yard** to browse the soundtrack by level, play a track, or download its editable MIDI. Level 2 has its own techno score, from resonant bass in the orbital Gallery to piano over a driving beat in boss fights. The action cues switch on a downbeat. [MIDI files and score notes](music/README.md)

## Develop and verify

Use Node.js 24 or Node.js 22.18 and newer in the 22.x line.

```sh
npm ci
npm run dev
```

In another terminal, run the linter and the shared-rule suite. The test command runs the type checker first.

```sh
npm run lint
npm test
```

GitHub Actions runs these checks and verifies the npm and Pages builds on pull requests and pushes to `main`. It also checks the workflows and Bash scripts with actionlint and ShellCheck. [CI workflow](.github/workflows/ci.yml)

To add UI copy, put the same message key in the English and French catalogs. Call it with `t('section.message')` and pass named arguments for any placeholders. `npm test` type-checks usages, compares both catalogs, and checks the bilingual story content. [English catalog](src/shared/i18n/en.ts) · [French catalog](src/shared/i18n/fr.ts)

For a local production server, run `npm start`. It builds the browser client from your checkout and then serves it at [127.0.0.1:5173](http://127.0.0.1:5173).

To preview the static Pages build at its project path, run `npm run build:pages -- --base /math-grunts/` followed by `npx vite preview --outDir dist-pages --base /math-grunts/`. Open `/math-grunts/` at the printed address. The Pages workflow publishes the solo build from `main`. [Pages workflow](.github/workflows/pages.yml)

- Find the modules that own gameplay, networking, controls, and assets. [Architecture](docs/ARCHITECTURE.md) · [Contributor guide](AGENTS.md)
- Use the seeded CLI to jump to a fight, inspect a worked answer, or check a local WebSocket room. [Playtest guide](docs/PLAYTEST.md)
- Pilot backstories, speech, and recurring story beats are in the crew bible. [Crew bible](CREW.md)
- Changes by release and the results of past playtests live in the changelog and experiment log. [Changelog](CHANGELOG.md) · [Experiment log](EXPERIMENTS.md)

If you had a good run, a GitHub star helps other pilots find the game. [Star Math Grunts](https://github.com/gnufred/math-grunts)

## License

The project code uses GPL-3.0-only. The browser build emits `third-party-licenses.txt` for bundled dependencies. The generated WebP close-ups and full-body art live in `public/portraits/` and `public/dossiers/`. Check asset rights separately when adding art or audio. [GPLv3 license](LICENSE) · [Artwork workflow](docs/ARCHITECTURE.md#art-and-audio)
