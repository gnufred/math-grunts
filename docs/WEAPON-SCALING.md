# Weapon scaling proposal

**Decision for review.** Start both current campaigns on Addition Lv. 1. Offer a small, optional step to Lv. 2 and a **Firepower +14 · Same questions** choice at every gate. Reserve Lv. 3 as an opt-in challenge for a future third campaign. Use the campaign’s route grade to set combat pressure and the pilot’s weapon level to set the arithmetic.

[Interactive comparison and firepower table](weapon-scaling.html) · [Twelve-room campaign plan](LEVEL-DESIGN.md)

## Why the first upgrade feels steep

Addition currently goes from two single digits with a maximum answer of 18 to two double digits with answers from 22 to 168. At Lv. 2, **2,513 of 5,460 operand pairs carry out of the ones column**, and **2,415 pairs reach 100 or more**. The regular timer goes from 12 to 14 seconds, with a five-second example allowance until two correct shots. The starter gun goes from 18 to 37 damage when upgraded. Orbital Collection begins at Addition Lv. 3 before the first gate, and newly learned Earth weapons start at Lv. 2. Compound Lv. 2 simultaneously increases the numbers and the number of terms. Priority Lv. 2 can introduce a second group at the Moon. [Current generator](../src/game/weapon-curriculum.ts) · [Shot timer](../src/game/math.ts) · [Current damage](../src/shared/weapons.ts) · [Gate rules](../src/game/upgrade-gates.ts)

I ran six seeds in each campaign using one scripted human seat with three autopilots, all left turns, and the playtest’s default upgrades. The delayed runs attempted correct regular shots once the prompt had been open for the specified time. Steering, autopilots, and the Fast Math board used the same rules in both runs.

| Current campaign | Immediate answers · crew cleared | Eight seconds · crew cleared | Eight seconds · human still had a ship at a clear |
| --- | ---: | ---: | ---: |
| Salvage Run | 6 of 6 | 4 of 6 | 3 of 6 |
| Orbital Collection | 6 of 6 | 0 of 6 | 0 of 6 |

The clock tells the player when a shot expires. Enemies fire underneath that clock. This makes combat pacing part of the accessibility target, especially on Earth. [Encounter timing](../src/game/encounter.ts) · [Seeded playtest](PLAYTEST.md)

## The six weapons in the current campaigns

Each next level adds one operation rule, one set of related facts, or one place-value step. Both campaign levels use this same question bank. Each weapon card shows one example before the player chooses it.

| Weapon | Lv. 1 · First skill | Lv. 2 · Small next step | Regular timer · Lv. 1 / Lv. 2 |
| --- | --- | --- | --- |
| Addition | **3 + 4**, also **8 + 7**. Two numbers from 1–9, totals through 18. | **12 + 5**. One number in the teens or twenties and one digit. The ones stay within the same ten. | 18 s / 20 s |
| Subtraction | **9 − 3**. Start within 10 and use the matching addition facts. Results stay at or above zero. | **17 − 4**. Start in the teens or twenties. Take away ones without borrowing. | 18 s / 20 s |
| Multiplication | **2 × 4**. Practise the 2, 5, and 10 tables with multipliers from 2–9. | **3 × 4**. Mix in the 3 and 4 tables with multipliers from 2–6. Keep familiar facts in rotation. | 20 s / 22 s |
| Division | **20 ÷ 5**. Ask the inverse of the Lv. 1 multiplication facts. | **24 ÷ 4**. Add the inverse of the new Lv. 2 facts. Answers are whole numbers. | 20 s / 22 s |
| Compound | **3 + 4 + 2**. Three small addends, total at most 15. | **9 + 4 − 2**. Keep three terms and change the last operation to subtraction. Intermediate values stay within 0–20. | 22 s / 24 s |
| Priority | **(2 + 3) × 2**. Do one small bracket first, then double the result. | **(7 − 3) × 2**. Add subtraction inside the same bracket shape. Keep doubling at the end. | 22 s / 24 s |

For a new family or level, show one worked example and add eight seconds until the pilot lands three correct shots at that level. In Lv. 2, the first two practice shots use the simplest examples of the new pattern. Then mix in familiar questions that still earn the equipped weapon’s damage. Keep the existing visual review for wrong answers and timeouts.

France’s mental-math guidance builds facts, place value, and strategies for managing intermediate results. England’s curriculum pairs multiplication tables with their division facts and introduces the 2, 5, and 10 tables early. The What Works Clearinghouse recommends systematic practice, clear language, and visual representations, with timed work as one way to build fluency. These inform the sequence and worked examples. The proposed deadlines are settings for a flight test. [Éduscol mental-math examples](https://eduscol.education.gouv.fr/sites/default/files/document/calcul-mentalv2pdf-111834.pdf) · [England mathematics curriculum](https://www.gov.uk/government/publications/national-curriculum-in-england-mathematics-programmes-of-study/national-curriculum-in-england-mathematics-programmes-of-study#key-stage-1---year-2) · [What Works Clearinghouse practice guide](https://ies.ed.gov/ncee/wwc/PracticeGuide/26)

## One gate choice per pilot

| Gate | Where | Recommended offer |
| --- | --- | --- |
| 1 | Room 1 · intake | Highlight **Firepower +14 · Same questions**. Any new family opens at Lv. 1. |
| 2 | After room 5’s merge | Add the optional Lv. 2 choice for any family the pilot already owns. Show a sample beside the damage preview. |
| 3 | After room 8’s merge | Repeat the same choice. A pilot can stay with familiar arithmetic and still gain power. |
| 4 | After room 11’s merge | Offer the same options before the finale, including a pure firepower pick when the equipped weapon is at its math cap. |

A confirmed firepower, unlock, or weapon-level choice adds **14 damage per correct shot to the pilot’s loadout**. A shot with a Lv. 2 weapon adds a small **4-damage bonus**. Use a common base across families. The pilot can choose a math pattern they enjoy and the game can tune upgrade power separately. Skip, timeout, and choosing a Math Bomb spend the opportunity without adding firepower. Keep a single shared gate clock and private player choices.

| Addition Lv. 1 throughout | Launch | After 1 power pick | After 2 | After 3 | After 4 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Level 1 · Salvage Run | 18 | 32 | 46 | 60 | 74 |
| Level 2 · Orbital Collection | 56 | 70 | 84 | 98 | 112 |

These are damage values before suit scaling and enemy shield caps. The Earth chassis gets enough starting power to match today’s 56-damage starter shot with the new Lv. 1 question bank. In Salvage Run, after two picks, the gate can show **Addition Lv. 1 · 3 + 4 · 46 damage** next to **Addition Lv. 2 · 12 + 5 · 50 damage**. The extra benefit of harder math is small enough to test against the loss of answer speed.

Give each cockpit a **Use basic Addition** action. It changes that pilot’s practice choice from the current prompt onward until the next gate, keeps earned firepower, and releases only the optional math bonus. Retire the old prompt once and give the replacement a normal deadline. Combat and the course clock continue. In multiplayer, each pilot may change their own questions independently.

## Combat, bosses, and the third campaign

Test an eight-second opening before the first patrol can hit a new pilot in room 2. As a second tuning knob, begin trials with **35% more time between enemy attacks** in regular Math Tunnel fights and retest minibosses and finales with the same paced script. Apply each route’s existing grade effect to that tuned baseline. Timers, hit timing, and answer accuracy should be tested together. A right fork still earns its room multiplier and raises flight or combat pressure. Weapon arithmetic follows the pilot’s choice. [Route grade plan](LEVEL-DESIGN.md)

- **Divorced Moon and Compounding Error** can demonstrate their special techniques in examples and reviews. Default Priority shots use the bracket shapes in the table. Introduce harder identities as optional challenges once the pilot has seen the prerequisite.
- **Number Nerd** can provide enough information in the prompt to reason out a choice. For example, “Which divides evenly by 2? 11, 13, 14.” The trivia can still flavour the delivery.
- **Elon** can alternate plain-language remainders and missing-number sums on the default route. Examples are “Split 14 into groups of 4. How many are left?” and **? + 3 = 8**. An opted-in Lv. 3 pilot can work toward symbols such as *mod* and short equations. Keep the crew’s combat progression viable with basic arithmetic.
- **Math Bomb** uses three familiar short facts under its separate fuse. In the **campaign Fast Math** room, choose small facts from the same default pool and keep the mode’s own scoring and short clock. **Sprint boosts** stay simple enough to remember while steering. **Side Shooter** keeps its own blaster. The standalone Fast Math tiers can keep their existing progression.

Future **Campaign Level 3** still starts at route grade 3 and ends at grade 5. Offer **weapon Lv. 3** late enough for pilots to choose it deliberately, with a preview and the same route through basic Addition. Try the four existing gate positions first. If the third campaign needs extra damage, add a firepower opportunity during an existing recovery stretch and measure its effect on combat. Levels 4 and 5 are possible later questions for an extra challenge.

| Weapon | Lv. 3 · Future optional | Lv. 4 · Later | Lv. 5 · Later |
| --- | --- | --- | --- |
| Addition | **18 + 7** · cross one ten | **47 + 28** · two double digits, one carry, below 100 | **276 + 158** · three digits, more than one carry |
| Subtraction | **23 − 6** · borrow once with a single digit | **52 − 18** · two double digits, one borrow | **431 − 168** · more than one borrow |
| Multiplication | **6 × 7** · extend the tables | **14 × 3** · split into tens and ones | **23 × 14** · two double digits |
| Division | **42 ÷ 6** · inverse of the extended tables | **72 ÷ 6** · build a two-digit quotient | **252 ÷ 12** · use a two-digit divisor |
| Compound | **6 + 4 − 3 + 2** · four terms | **12 + 5 − 3 + 4** · introduce one double digit | **14 + 5 − 3 + 8 − 2** · five terms |
| Priority | **2 + 3 × 4** · multiply first when brackets are absent | **(2 + 4) × (6 − 3)** · two small groups | **3 × (2 + (4 − 1))** · one nested group |

## What to validate before adopting it

1. **Check the generators.** Sample every family and level. Verify the carry and borrow rules, exact quotients, safe intermediate totals, and that menu examples, answers, and review graphics agree.
2. **Check the flight.** Use the same six seeds and fixed answer delays of eight and twelve seconds. At eight seconds, a first target is to clear at least five of six all-left runs in each campaign with the human ship intact, before the five-minute limit. Repeat with a couple of scripted misses and inspect where the shield and time budgets fail. Check the right forks with faster pilots.
3. **Check actual players.** Use a math-only sample for late-primary learners and adults who find mental arithmetic difficult. See whether they can answer most Lv. 2 prompts after a short example, then observe whether slower adult pilots can finish the campaign using regular play. Compare errors, timeouts, ship survival, and whether the gate preview made the choice predictable.
4. **Check independent loadouts.** Take different gate choices in a two-client room. Verify that a pilot using basic Addition can still contribute real damage while teammates opt into harder questions and keep private prompts.
