# Weapon selection and repair gates

Choose a math weapon in the Crew Bay. During the run, use **−** and **+** to trade question difficulty for damage. At route forks, the squad can take on more hazards and enemy pressure for a higher score. Between stretches, fly through repair gates to refill shields and recover lost ships.

The [five-rank arithmetic plan](WEAPON-SCALING.md#five-ranks-across-all-six-weapons) supplies the six question families, number ranges, worked examples and shot clocks. The damage, controls and checkpoints below are the starting design for a flight test.

## What this solves

The live game already adds 14 damage to the whole loadout for every weapon purchase. The same choice also puts harder or unfamiliar questions into the firing rotation. A player can gain damage per correct shot and clear the fight more slowly. During the choice window, the gate holds the squad on the rail. Shield drops give players another task during combat. [Current firepower](../src/shared/weapons.ts) · [Automatic question rotation](../src/game/math-tunnel.ts) · [Flight and gate behaviour](../src/game/session.ts)

## Choose the weapon before takeoff

Use the existing pilot selection screen. Show one active weapon family per pilot, with an example and its damage. Addition at Lv. 1 is the default. Subtraction is available from the start, alongside Multiplication, Division, Compound and Priority. Any family can start at any of the five ranks by explicit choice. The default Lv. 1 keeps the arithmetic gentle in both campaigns.

Each rank has a fixed amount of damage per correct regular shot. Every family uses the same scale in both campaigns. A pilot picking a different family can compare the questions directly. Gates repair the ship and have no firepower effect.

| Weapon rank | Addition example | Full ship damage | Spacesuit damage | Addition answer clock |
| --- | --- | ---: | ---: | ---: |
| Lv. 1 | `3 + 4` | 20 | 5 | 18 s |
| Lv. 2 | `12 + 5` | 24 | 6 | 20 s |
| Lv. 3 | `18 + 7` | 28 | 7 | 24 s |
| Lv. 4 | `47 + 28` | 32 | 8 | 28 s |
| Lv. 5 | `276 + 158` | 36 | 9 | 34 s |

These are nominal hit values before capping damage at the target's remaining shield. A spacesuit still deals 25% of a ship's damage. As in the arithmetic plan, a newly practised rank shows an example and adds eight seconds until three correct shots on its new pattern. Practice carries across rank changes and repairs.

## Adjust one rank at a time

Show **Addition · Lv. 2 · 24 damage** beside the existing question HUD with clickable **−** and **+** buttons. The family stays selected for the run. Each cockpit changes its own rank independently. At Lv. 1 or Lv. 5, the control pointing past the end is disabled.

- **+** queues the harder question at the higher damage. The current question finishes at its original damage and deadline.
- **−** can trade an unanswered shot for an easier one. Spend the current shot, use the normal rearm delay, then offer a lower-rank question at its lower damage. The flight and combat clocks keep running. A subsequent increase waits until that lower-rank shot resolves. This gives a pilot a way out of a stuck question while making the easier shot carry the lower damage.
- Between shots or during other flight modes, the selector sets the rank for the next regular Math Tunnel question. Show a short **Lv. 3 next** label when a change is queued. Use the same controls on the main keyboard and number pad. Give signed puzzle inputs and the bomb their normal typing behaviour, with the on-screen rank controls available for a pending change.
- Treat the question, deadline and damage rank as one snapshot. Switching ranks preserves introduction and practice counts and the recent question history. Bosses need a valid question within the selected rank, including ordinary Addition or Subtraction at Lv. 1.

## The fork is the squad's risk

Keep the [12-room route grade rule](LEVEL-DESIGN.md#planned-grade-and-pressure). A harder fork raises the grade of the chosen passage and its immediate successor, up to grade 5. Show the grade, score multiplier, and next threat in the fork preview. In Math Tunnel combat this changes the attack cadence. In flight rooms it changes the corresponding hazards or attacks. The pilot's weapon rank affects the question and hit damage. The route grade supplies the room's risk and score multiplier.

## Fly through a gate and get the crew back

| Proposed checkpoint | What it prepares the crew for |
| --- | --- |
| After room 2 · opening patrol | The first fork and flight room. This gives the first repair a purpose after launch at full shields. |
| After room 5 · second fork merge | The second flight room and miniboss. |
| After room 7 · miniboss | The crew reforms before the next navigation stretch. |
| After room 11 · final fork merge | The final boss starts with a repaired crew. |

The checkpoint triggers for the squad at the shared crossing, on either branch where applicable. Crossing at normal flight speed refills each intact ship to 100 and returns destroyed ships to the formation at 100. Place rebuilt ships in safe formation slots. The gate can pulse through the squad and show **Crew repaired** or **2 ships rebuilt** in the HUD. Steering and the course clock continue throughout.

At least one intact ship has to reach the checkpoint. Resolve damage up to the crossing before the repair. Losing the last intact ship ends the run. Defeating the final boss with a survivor earns a shared crew victory, even if some pilots are still out of their ships. Rebuilds restore the hull and shield while preserving the player's weapon, rank, practice and run stats. A checkpoint resolves once in the shared simulation, including when a player reconnects or an autopilot is flying a seat.

In the campaigns, repair gates replace shield pickups from normal enemies, side-shooter kills and boss phases. Shorten any recovery stretch whose purpose was collecting orbs and keep enough flight distance to show a readable gate crossing. In Math Challenges, use the same repair rule at the recovery stretches after the opening patrol and minibosses. The Side Shooter and Magnetic Sprint can use it at existing between-room breaks in their standalone runs. Fast Math keeps its own board shield. For the B-button Math Bomb, try one charge issued to the squad leader at launch in a supported mode. This preserves the existing bomb puzzle as a separate resource.

## Balance the distance between repairs

Tune Math Tunnel enemies around a **20-damage Lv. 1 shot** in each campaign. Grade and squad size still shape the encounter. Keep each enemy's effective shield independent of the pilot's weapon rank and plan attack patterns around reaching the next repair.

| Target | Trial budget at Lv. 1 |
| --- | --- |
| Opening patrol | One hit for a light target, two for a heavy target. Aim for eight seconds from the first prompt before enemy damage can land. |
| Miniboss | Three to four landed hits per intact pilot against the shared boss. Count reinforcements separately. |
| Late patrol | Two to three landed hits across the targets assigned to each pilot. |
| Finale | Four to five landed hits per intact pilot against the shared boss. |

For example, at a four-ship final boss with **400 effective shield** after grade and squad scaling, the same crew needs 20 Lv. 1 hits or 12 Lv. 5 hits. A higher rank pays off when the crew solves its questions fast enough. The present Earth fights were tuned with a much stronger opening gun and mid-fight pickups, so changing the damage formula and repair rules calls for an encounter pass together.

Race and side-shooter flight allow pilots to avoid hazards or projectiles with steering. The current Math Tunnel applies enemy damage directly to the target on its attack tick. In that mode the player's defenses are clearing threats before they fire, choosing a workable rank, and reaching the next checkpoint. Give the first volley and each boss phase enough warning and room to solve a problem. The final boss is the clearest test because the crew is spending its last shield budget. [Current enemy attack resolution](../src/game/session.ts)

## Playtest in this order

1. **Check the basic route first.** Repeat the earlier six seeds in both campaigns with usual steering, Lv. 1, eight-second regular answers and no bomb use. Aim for at least five of six all-left clears with the human ship intact inside the five-minute run limit. Try a couple of misses and record the time to first damage, shield at the gate and each boss's survival margin. Check twelve-second answers as a slower stress case.
2. **Check the recovery loop.** In a two-client game, destroy one ship and have its teammate reach a gate. Check repair and rebuild while steering, then test the last-ship loss before the same crossing. Check a fully down seat, ejection in a flight room, bots, reconnects and a final win with one intact ship.
3. **Check the reward.** Compare ranks at equal accuracy, then with slower answers and misses on harder patterns. Test the right routes with the same loadout. Verify that changing rank mid-question cannot credit a higher-damage shot, duplicate a repair or affect a teammate's question clock.
