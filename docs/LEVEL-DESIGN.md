# Campaign level design

The full campaigns use one twelve-room plan. The seed picks one of four legal room orders and the layouts within it. The Sprint and Gallery both appear by room six. Every branch merges back into the same plan. [Interactive map and grade comparison](level-design.html)

## Room order and guarantees

| Room | Encounter | Upgrade gate |
| --- | --- | --- |
| 1 | Intake or Earth approach | 1 |
| 2 | Opening math patrol | |
| 3 | Fork A and its chosen navigation passage | |
| 4 | First flight mode | |
| 5 | Fork B and its chosen navigation passage | 2, after the merge |
| 6 | Other flight mode | |
| 7 | Math miniboss and shield recovery | |
| 8 | Fork C and its chosen navigation passage | 3, after the merge |
| 9 | First of the two late math rooms | |
| 10 | Other late math room | |
| 11 | Fork D and its chosen navigation passage | 4, after the merge |
| 12 | Final math boss | |

- Each campaign has five navigation rooms, two math patrols, one Magnetic Sprint, one Side Shooter, one Fast Math board, one dedicated math miniboss and one final boss. Rooms 4 and 6 can swap race and shooter. Rooms 9 and 10 can swap Fast Math and the late patrol. Layouts and patrol variants come from separate seeded draws.
- The race and shooter have their own named encounters inside those rooms. Level 1 fields the Lien Spider and Foreclosure Tug and draws Write-Off Warden or Compounding Error for room 7. Level 2 fields the Customs Serpent and Recall Relay and draws Number Nerd or Array Marshal for room 7. The Divorced Moon and Elon stay tied to their respective finales.
- The briefing names the job. The comms after the miniboss reveal the cargo fraud in Level 1 or the fleet’s command source in Level 2. Level 1 refers to the current cargo in the Moon reveal. The closing exchange or flyout starts after the final hit banks room 12. In Level 2, Wrench calls the ISS over live flight after the third fork locks. Recovery, shared upgrade selections, comms and closing scenes fit around the twelve numbered rooms.
- Each gate opens a shared five-second selection. Seated pilots choose separately. Passing or timing out keeps their loadout. Gate numbers describe their order along the course, including either branch of each merge.

## Planned grade and pressure

| Campaign | Rooms 1–4 | Rooms 5–10 | Rooms 11–12 |
| --- | --- | --- | --- |
| Level 1 · Salvage Run | 1 | 2 | 3 |
| Level 2 · Orbital Collection | 2 | 3 | 4 |
| Future Level 3 | 3 | 4 | 5 |

Left uses the planned grade. Right adds one grade, up to 5, to the chosen navigation passage and its immediate successor. The affected room pairs are 3–4, 5–6, 8–9, and 11–12. The following room starts from its own planned grade. Grade 5 offers two distinct passages, and a capped choice adds no further grade to the next encounter.

Fork previews show the resulting grade and multiplier for both lanes. The pressure preview names the main change in the next room. Math combat uses shorter attack intervals. Shield, hit damage, and escort counts use the planned grade and crew size. The Sprint uses wider Spider sweeps or a tighter Serpent opening. The Gallery fires sooner and repeats volleys faster. Its projectiles and patrol durability use the planned grade. Fast Math shortens the answer window from ten to eight seconds. Arithmetic follows the campaign and weapon progression. Navigation grades set the widths and hazard rows.

The five grade multipliers are ×1.00, ×1.25, ×1.50, ×1.75, and ×2.00. Each room applies its own multiplier once. The historical comparison in the interactive view shows how the old left and right choices carried their grades forward. The future Level 3 curve shows a grade-3 launch and caps the planned finish at grade 5. Its theme, rooms and story are future design work.

For the planned weapon rebalance, use the [five-rank weapon and encounter targets](WEAPON-SCALING.md#balance-adversaries-against-basic-firepower). They set a basic-firepower reference at each gate so every math encounter can be balanced for the same twelve-room course.

## Fast Math in a campaign

Each active pilot has six targets and a twenty-second round. The room closes when the boards finish or the timer expires. Each cleared target contributes twelve base squad points before the room multiplier. Board mistakes use the board’s shield. Ship shields and gear carry into the next room. The crew can keep steering and the leader can pause the contract. The two-second recap reports the results over live flight.

## Implementation and verification

The shared room list owns the slot numbers, gate numbers, base curve and pressure pairs. The campaign planner fills those slots with themed encounters at launch. Flight, the fork survey and the debrief use that schedule. Each room resolves its own movement, score and exit rules with the same code used by the standalone modes. [Room list](../src/shared/campaign-plan.ts) · [Planner](../src/game/campaign-course.ts) · [Route survey](../src/game/course-route.ts)

Exercise all four orders and all sixteen fork combinations in both campaigns. Check that the entire crew shares the selected route and reaches each gate after the merge. Seeded runs with the starter loadout and every left turn establish the baseline. Verify that every pressure choice affects exactly two rooms and that Fast Math ends cleanly on success or at the deadline. [Playtest commands](PLAYTEST.md) · [Experiment log](../EXPERIMENTS.md)
