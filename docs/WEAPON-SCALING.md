# Weapon scaling plan

The [weapon selection and repair-gate plan](WEAPON-AND-REPAIR-PLAN.md) uses the arithmetic and clocks below with manual rank changes. This document records the earlier gate caps and damage bonuses.

Set the five weapon ranks now so enemy tuning has a stable reference. Both current campaigns start with Addition Lv. 1 and offer Lv. 2 as a gentle next step. The future third campaign can offer the full ladder. Every gate offers **Firepower +14 · Same questions**, so a pilot can keep familiar arithmetic through the finale.

[Interactive five-rank table](weapon-scaling.html) · [Twelve-room campaign plan](LEVEL-DESIGN.md)

## Why the first upgrade feels steep

Addition currently goes from two single digits with a maximum answer of 18 to two double digits with answers from 22 to 168. At Lv. 2, **2,513 of 5,460 operand pairs carry out of the ones column**, and **2,415 pairs reach 100 or more**. The regular timer goes from 12 to 14 seconds, with a five-second example allowance until two correct shots. The starter gun goes from 18 to 37 damage when upgraded. Orbital Collection begins at Addition Lv. 3 before the first gate, and newly learned Earth weapons start at Lv. 2. Compound Lv. 2 increases the numbers and the number of terms together. Priority Lv. 2 can introduce a second group at the Moon. [Current generator](../src/game/weapon-curriculum.ts) · [Shot timer](../src/game/math.ts) · [Current damage](../src/shared/weapons.ts) · [Gate rules](../src/game/upgrade-gates.ts)

The current combat check used seeds 1, 3, 4, 5, 28 and 517 in each campaign, one scripted human seat with three autopilots, all left turns and the playtest’s default upgrades. Delayed runs attempted correct regular shots eight seconds after each prompt opened. Steering, autopilots and the Fast Math board used the same rules in both runs.

| Current campaign | Immediate answers · crew cleared | Eight-second answers · crew cleared | Eight-second answers · human ship intact at clear |
| --- | ---: | ---: | ---: |
| Salvage Run | 6 of 6 | 4 of 6 | 3 of 6 |
| Orbital Collection | 6 of 6 | 0 of 6 | 0 of 6 |

Enemies fire while the shot clock runs. Reaching the proposed accessibility target takes changes to both the questions and the fights. [Encounter timing](../src/game/encounter.ts) · [Seeded playtest](PLAYTEST.md)

## Five ranks across all six weapons

| Weapon | Lv. 1 · Basics | Lv. 2 · Small next step | Lv. 3 · New technique | Lv. 4 · Apply it | Lv. 5 · Expert practice |
| --- | --- | --- | --- | --- | --- |
| Addition | **3 + 4** | **12 + 5** | **18 + 7** | **47 + 28** | **276 + 158** |
| Subtraction | **9 − 3** | **17 − 4** | **23 − 6** | **52 − 18** | **431 − 168** |
| Multiplication | **2 × 4** | **3 × 4** | **6 × 7** | **14 × 3** | **23 × 14** |
| Division | **20 ÷ 5** | **24 ÷ 4** | **42 ÷ 6** | **72 ÷ 6** | **252 ÷ 12** |
| Compound | **3 + 4 + 2** | **9 + 4 − 2** | **6 + 4 − 3 + 2** | **12 + 5 − 3 + 4** | **14 + 5 − 3 + 8 − 2** |
| Priority | **(2 + 3) × 2** | **(7 − 3) × 2** | **2 + 3 × 4** | **(2 + 4) × (6 − 3)** | **3 × (2 + (4 − 1))** |

### Generator boundaries

These are the new patterns at each rank. All results are whole numbers at or above zero. Multiplication and Division share the same facts, so practising one builds a direct route into the other.

| Rank | Addition | Subtraction |
| --- | --- | --- |
| 1 | Two numbers from 1–9, totals through 18. | Start from 2–10 and take away 1–9 without going below zero. |
| 2 | 10–29 plus 1–9. Stay within the same ten. | 10–29 minus 1–9. Stay within the same ten. |
| 3 | 10–29 plus 1–9. Cross one ten. | 10–49 minus 1–9. Borrow once. |
| 4 | Two numbers from 12–59. Carry once. Keep the sum below 100. | 20–99 minus 11–59. Borrow once. |
| 5 | Two numbers from 100–499. Carry from ones and tens. | 200–799 minus 110–499. Borrow from tens and hundreds. |

| Rank | Multiplication | Division |
| --- | --- | --- |
| 1 | 2, 5 or 10 times 2–9. | Reverse those facts. The table number is the divisor. |
| 2 | Add 3 and 4 times 2–6. | Reverse the new 3 and 4 facts. |
| 3 | Add the remaining 6–9 times 2–9 facts. | Reverse the new single-digit facts. |
| 4 | 11–24 times 2–6. Split the larger number into tens and ones. | Divide by 2–6, with a quotient of 11–24. |
| 5 | 11–25 times 11–15. Split a factor into tens and ones. | Divide by 11–15, with a quotient of 11–25. |

| Rank | Compound | Priority |
| --- | --- | --- |
| 1 | Three positive single digits, all added. Total at most 15. | `(a + b) × 2` with single digits inside and a bracket total of at most 10. |
| 2 | Three positive single digits in the shape `a + b − c`. Running totals stay within 0–20. | `(a − b) × 2` with single digits inside and a nonnegative difference. |
| 3 | Four positive single digits in the shape `a + b − c + d`. Running totals stay within 0–20. | `a + b × c` with `a` from 1–9 and `b` and `c` from 2–5. Teach multiplying first. |
| 4 | Same four-term shape. Start at 10–29 and use single digits for the rest. Running totals stay within 0–35. | `(a + b) × (c − d)` with single digits and both bracket results from 2–8. |
| 5 | Add a final subtraction to the Lv. 4 shape. Keep the same number ranges and limit on running totals. | `a × (b + (c − d))` with `a` from 2–5 and positive single digits in the brackets. Keep the inner difference nonnegative and the outer group at most 10. |

For a new family or rank, the first two prompts use the simplest examples from that rank. At Lv. 2 and up, start mixing in the preceding rank from the third prompt. Try three questions from the current pattern for every one from the preceding rank. Both fire for the equipped rank’s damage. A worked example adds eight seconds until the pilot lands three correct shots on the new pattern. Wrong answers and timeouts show how to solve the missed problem. Each gate card previews the next pattern with one question and the resulting damage.

France’s mental-math guidance builds facts, place value and strategies for managing intermediate results. England’s curriculum pairs multiplication tables with their division facts and introduces the 2, 5 and 10 tables early. The What Works Clearinghouse recommends systematic practice, clear language and visual representations, with timed work as one way to build fluency. These inform the sequence and worked examples. [Éduscol mental-math examples](https://eduscol.education.gouv.fr/sites/default/files/document/calcul-mentalv2pdf-111834.pdf) · [England mathematics curriculum](https://www.gov.uk/government/publications/national-curriculum-in-england-mathematics-programmes-of-study#key-stage-1---year-2) · [What Works Clearinghouse practice guide](https://ies.ed.gov/ncee/wwc/PracticeGuide/26)

### Trial shot clocks and damage bonuses

The shot clock starts at the regular value below. Add eight seconds when the worked example is showing. The deadline gives the pilot time to attempt the question while the fight and five-minute course clock continue. Bonuses are cumulative totals for the equipped rank and apply equally across families.

| Weapon | Lv. 1 | Lv. 2 | Lv. 3 | Lv. 4 | Lv. 5 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Addition or Subtraction | 18 s | 20 s | 24 s | 28 s | 34 s |
| Multiplication or Division | 20 s | 22 s | 24 s | 28 s | 34 s |
| Compound or Priority | 22 s | 24 s | 26 s | 30 s | 34 s |
| Damage per correct shot from rank | +0 | +4 | +10 | +18 | +28 |

## Four gates and a choice at each one

Each pilot has one confirmed choice per gate on the shared five-second selection clock. **Firepower**, **unlock a family at Lv. 1**, and **advance a family by one rank** each add 14 damage to the pilot’s loadout for the rest of the run. Taking the Math Bomb, skipping or timing out leaves firepower at its current value.

| Gate | Where | Campaign Levels 1–2 | Future Campaign Level 3 |
| --- | --- | --- | --- |
| 1 | Room 1 · intake | Cap at Lv. 1. Start a new family or take Firepower. | Cap at Lv. 2. Advance the starting family or take another choice. |
| 2 | After room 5’s merge | Cap at Lv. 2. | Cap at Lv. 3. |
| 3 | After room 8’s merge | Cap at Lv. 2. | Cap at Lv. 4. |
| 4 | After room 11’s merge | Cap at Lv. 2. | Cap at Lv. 5 for the finale. |

Level 3 adds an optional preflight choice of one Lv. 1 starting family. Basic Addition stays available. A pilot who advances the same starting family at all four gates can reach Lv. 5 in any of the six families. Picking up another family during the run starts it at Lv. 1, so changing specialties trades a higher rank for variety. Keep the four gates as the initial plan. If Level 3 needs more firepower after testing, try an extra firepower opportunity during an existing recovery stretch.

**Use basic Addition** substitutes the Lv. 1 prompt and its damage for that pilot until the next gate, including at a boss. It keeps purchased ranks and earned firepower. Retire the existing prompt once, use the normal basic prompt deadline, and let the course clock and everyone else’s fight continue. At the next gate, the pilot can continue with basic Addition or return to their loadout.

### Base firepower for balancing

Use the campaign’s base damage plus 14 per qualifying gate choice plus the equipped rank’s bonus. For planning enemy shields, use **Lv. 1 damage with every gate so far spent on firepower** as the reference. These are full-ship shot values before overkill caps and the spacesuit’s damage reduction.

| Campaign | Launch | After gate 1 · opening patrol | After gate 2 · miniboss | After gate 3 · late patrol | After gate 4 · final boss |
| --- | ---: | ---: | ---: | ---: | ---: |
| Level 1 · Salvage Run | 18 | 32 | 46 | 60 | 74 |
| Level 2 · Orbital Collection | 56 | 70 | 84 | 98 | 112 |
| Level 3 · future | 64 | 78 | 92 | 106 | 120 |

Orbital Collection’s base of 56 preserves today’s starting damage while moving its questions to Lv. 1. The future campaign’s starting value of 64 is a trial baseline for its grade 3–5 route. After four qualifying choices in Level 3, a Lv. 5 hit deals **148** damage and a Lv. 1 hit deals **120**. A harder question gives a stronger hit when answered. Time and accuracy still determine whether it clears the fight faster.

## Balance adversaries against basic firepower

Use the reference shot for the room even if every pilot chose advanced math. Planned campaign grade continues to set enemy shields, hit damage and escort budget. A right fork applies the existing two-room pressure and score rule. In Math Tunnel combat its pressure changes attack timing. Keep the shield budget independent of what each pilot equipped. [Route grade plan](LEVEL-DESIGN.md) · [Encounter tuning](../src/game/encounter.ts)

| Math Tunnel encounter | Initial target with a basic full-ship loadout |
| --- | --- |
| Opening patrol · room 2 | One correct hit for light craft, two for heavy craft. Give the pilot at least eight seconds from the first prompt before enemy damage can land. |
| Miniboss · room 7 | Three to four hits per intact pilot against the shared boss. Count reinforcements separately. |
| Late patrol · room 9 or 10 | Two to three hits in total for the targets assigned to one pilot, including reinforcements. |
| Finale · room 12 | Four to five hits per intact pilot against the shared boss. Give each phase a readable attack warning. |

For individual enemies, count the hits for each target separately by rounding up **effective shield ÷ reference damage**. For a shared boss, round up once on its full shield, then divide the hit count by the intact crew size used at spawn. Use shield values after the existing grade and squad scaling. For example, a future Grade 5 boss with **1,920 effective shield** takes 16 hits at the basic 120 damage, or 13 at Lv. 5’s 148. With four intact ships that gives a four-hit-per-pilot baseline. This is a worked target for shield tuning.

Tune survival separately from shield size. Start by trying **35% more time between enemy attacks** in regular Math Tunnel fights. Apply the route’s existing timing modifier to that baseline. Include attack warning, simultaneous threats and recovery pickups in the test. Boss phase cadence gets its own pass using paced answers and occasional misses. Use the same settings for one human with autopilots and four human pilots, then compare how well each crew holds up.

### Boss questions and other modes

- **Divorced Moon and Compounding Error** can demonstrate special techniques in worked examples. Keep default Priority prompts within the chosen rank. Offer identities after their prerequisite on the advanced route.
- **Number Nerd** can give the pilot enough information to reason out a choice. For example, “Which divides evenly by 2? 11, 13, 14.” The trivia can still flavour the delivery.
- **Elon** can alternate plain-language remainders and missing-number sums on the default route. Examples are “Split 14 into groups of 4. How many are left?” and **? + 3 = 8**. An opted-in Lv. 3 or higher pilot in a future boss can work toward symbols such as *mod* and short equations. Basic Addition remains a valid way to fire in any phase.
- **Math Bomb** uses three familiar short facts under its separate fuse. **Campaign Fast Math** uses small facts and its own scoring and short clock. **Sprint boosts** stay simple enough to remember while steering. **Side Shooter** keeps its own blaster. The standalone Fast Math tiers can keep their existing progression.

## Tuning checks before adoption

1. **Check the generators.** Sample every family and rank. Verify carry and borrow rules, exact quotients, safe intermediate totals, and that menu examples, answers and review graphics agree. Check the first examples and previous-rank mix separately.
2. **Check gate paths.** Walk the cap and four-gate path for all six starting families in the future campaign. Verify that unlocking, advancing and choosing Firepower give the same permanent +14, and that two clients can choose different ranks and keep private prompts. Check basic Addition at the final boss after the pilot has advanced its owned Addition to Lv. 5.
3. **Check the flight.** Use the same six seeds and fixed answer delays of eight and twelve seconds. At eight seconds, a first target is to clear at least five of six all-left runs in each current campaign with the human ship intact before the five-minute limit. Repeat with one skipped gate and a couple of scripted misses. Record time to first hit, hits landed, shield lost and the time budget for each fight. Check the pressure forks and pace of advanced math separately.
4. **Check actual players.** Use a math-only sample for late-primary learners and adults who find mental arithmetic difficult. See how often they can answer Lv. 2 prompts after a short example. Observe whether slower adult pilots can finish using regular play. Compare errors, timeouts, ship survival and whether the gate preview made the choice predictable.
