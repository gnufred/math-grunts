# Weapon selection and repair gates

Check the math types you want to practise in the Crew Bay and pick a starting weapon rank. During the run, use **−** and **=** to trade question difficulty for damage. At route forks, the squad can take on more hazards and enemy pressure for a higher score. Between stretches, fly through repair gates to refill shields and recover lost ships.

The six question types use the number ranges, worked examples and answer clocks from the [five-rank arithmetic plan](WEAPON-SCALING.md#five-ranks-across-all-six-weapons).

## What this solves

The old gate tied a damage bonus to adding new or harder questions and held the squad on the rail for selections. Manual ranks put that trade-off in each cockpit. Repairs now happen on the shared rail, leaving pilots free to fly and answer during combat. [Firepower](../src/shared/weapons.ts) · [Question rotation](../src/game/math-tunnel.ts) · [Flight and repairs](../src/game/session.ts)

## Choose the weapon before takeoff

The Crew Bay shows six checkboxes with example questions. Select at least one of Addition, Subtraction, Multiplication, Division, Compound and Priority. The Math Tunnel rotates through only those selections, including during boss fights. Every checked type uses the same rank. Addition at Lv. 1 is the default in both campaigns. A pilot can choose any starting rank from 1 to 5. The separate Fast Math board and Sprint boosts keep their own rules.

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

The question HUD shows the current math type and damage beside clickable **−** and **+** buttons. The selected math types stay with the pilot for the run. Each cockpit changes its own rank independently. At Lv. 1 or Lv. 5, the control pointing past the end is disabled.

- The **=** key or **+** button queues the harder question at the higher damage. The current question finishes at its original damage and deadline.
- **−** can trade an unanswered shot for an easier one. Spend the current shot, use the normal rearm delay, then offer a lower-rank question at its lower damage. The flight and combat clocks keep running. A subsequent increase waits until that lower-rank shot resolves. This gives a pilot a way out of a stuck question while making the easier shot carry the lower damage.
- Between shots, the selector sets the rank for the next regular Math Tunnel question. A queued change shows a label such as **Lv. 3 next**. The shortcuts follow the availability of the cockpit buttons and work while an answer field has focus. The number-pad **+** and **−** also adjust the rank.
- Treat the question, deadline and damage rank as one snapshot. Switching ranks preserves introduction and practice counts and the recent question history. Bosses need a valid question within the selected rank, including ordinary Addition or Subtraction at Lv. 1.

## The fork is the squad's risk

Keep the [12-room route grade rule](LEVEL-DESIGN.md#planned-grade-and-pressure). A harder fork raises the grade of the chosen passage and its immediate successor, up to grade 5. Show the grade, score multiplier, and next threat in the fork preview. In Math Tunnel combat this changes the attack cadence. In flight rooms it changes the corresponding hazards or attacks. The pilot's weapon rank affects the question and hit damage. The route grade supplies the room's risk and score multiplier.

## Fly through a gate and get the crew back

| Checkpoint | What it prepares the crew for |
| --- | --- |
| After room 2 · opening patrol | The first fork and flight room. This gives the first repair a purpose after launch at full shields. |
| After room 5 · second fork merge | The second flight room and miniboss. |
| After room 7 · miniboss | The crew reforms before the next navigation stretch. |
| After room 11 · final fork merge | The final boss starts with a repaired crew. |

The checkpoint triggers for the squad at the shared crossing, on either branch where applicable. Crossing at normal flight speed refills each intact ship to 100 and returns destroyed ships to the formation at 100. Place rebuilt ships in safe formation slots. A pulse passes through the squad and the HUD confirms the repair or gives a count of the rebuilt ships. Steering and the course clock continue throughout.

At least one intact ship has to reach the checkpoint. Resolve damage up to the crossing before the repair. Losing the last intact ship ends the run. Defeating the final boss with a survivor earns a shared crew victory, even if some pilots are still out of their ships. Rebuilds restore the hull and shield while preserving the player's weapon, rank, practice and run stats. A checkpoint resolves once in the shared simulation, including when a player reconnects or an autopilot is flying a seat.

Repair gates are the source of ship repairs in both campaigns and in Math Challenges. Standalone Side Shooter and Magnetic Sprint apply the same repair at the existing room joins. Fast Math keeps its own board shield. The squad leader starts with one Math Bomb charge in a Math Tunnel contract or the standalone Gallery. Arming it spends that charge on two basic questions from the pilot’s selected types while everyone keeps flying and fighting. The fuse closes when the fight ends.

## Balance the distance between repairs

Tune Math Tunnel enemies around a **20-damage Lv. 1 shot** in each campaign. Grade and squad size still shape the encounter. Keep each enemy's effective shield independent of the pilot's weapon rank and plan attack patterns around reaching the next repair.

| Target | Trial budget at Lv. 1 |
| --- | --- |
| Opening patrol | One hit for a light target, two for a heavy target. Aim for eight seconds from the first prompt before enemy damage can land. |
| Miniboss | Three to four landed hits per intact pilot against the shared boss. Count reinforcements separately. |
| Late patrol | Two to three landed hits across the targets assigned to each pilot. |
| Finale | Four to five landed hits per intact pilot against the shared boss. |

For example, at a four-ship final boss with **400 effective shield** after grade and squad scaling, the same crew needs 20 Lv. 1 hits or 12 Lv. 5 hits. A higher rank pays off when the crew solves its questions fast enough. Earth’s finale uses slower and less damaging salvos under this repair budget. Boss armor breaks delay the next volley, and pilots can clear their assigned escorts before focusing the boss.

Race and side-shooter flight allow pilots to avoid hazards or projectiles with steering. The current Math Tunnel applies enemy damage directly to the target on its attack tick. In that mode the player's defenses are clearing threats before they fire, choosing a workable rank, and reaching the next checkpoint. Give the first volley and each boss phase enough warning and room to solve a problem. The final boss is the clearest test because the crew is spending its last shield budget. [Current enemy attack resolution](../src/game/session.ts)

## Playtest in this order

1. **Check the basic route first.** Repeat the earlier six seeds in both campaigns with usual steering, Lv. 1, eight-second regular answers and no bomb use. Aim for at least five of six all-left clears with the human ship intact inside the five-minute run limit. Try a couple of misses and record the time to first damage, shield at the gate and each boss's survival margin. Check twelve-second answers as a slower stress case.
2. **Check the recovery loop.** In a two-client game, destroy one ship and have its teammate reach a gate. Check repair and rebuild while steering, then test the last-ship loss before the same crossing. Check a fully down seat, ejection in a flight room, bots, reconnects and a final win with one intact ship.
3. **Check the reward.** Compare ranks at equal accuracy, then with slower answers and misses on harder patterns. Test the right routes with the same loadout. Verify that changing rank mid-question cannot credit a higher-damage shot, duplicate a repair or affect a teammate's question clock.
