# Math progression

The [arithmetic reference](docs/WEAPON-SCALING.md#five-ranks-across-all-six-weapons) lists the question bounds and clocks for all five ranks. The [weapon and repair rules](docs/WEAPON-AND-REPAIR-PLAN.md) show how these ranks fit the campaign.

## What we took from school math

The Common Core starts with adding and subtracting small whole numbers, including a three-addend task in Grade 1. Grade 2 calls for fluency within 20 and uses equal groups as a foundation for multiplication. Grade 3 builds fluency with multiplication facts and introduces conventional operation order. Grade 5 explicitly evaluates expressions with grouping symbols. England's curriculum also builds table fluency before exploring how brackets change the order of operations. The game starts with small sums and uses these prerequisites to set the first level of each operation. [Common Core mathematics standards, 1.OA.A.2, 2.OA, 3.OA and 5.OA.A.1](https://learning.ccsso.org/wp-content/uploads/2022/11/ADA-Compliant-Math-Standards.pdf) · [England's mathematics programmes of study](https://www.gov.uk/government/publications/national-curriculum-in-england-mathematics-programmes-of-study/national-curriculum-in-england-mathematics-programmes-of-study)

The What Works Clearinghouse recommends systematic practice, clear math language, and returning to familiar work as new ideas are introduced. It discusses timed activities as one tool for building fluency. The cockpit shows a separate worked example and gives extra reading time on new skills. Correct shots build practice at that weapon level, and quicker shots give enemies less time to attack. [What Works Clearinghouse elementary math practice guide](https://ies.ed.gov/ncee/wwc/PracticeGuide/26)

## Math loadout and ranks

Check one or more families in the Crew Bay. The default is Addition at Lv. 1. Subtraction, Multiplication, Division, Compound and Priority are also available. The cockpit cycles through the checked families at the selected rank.

| Rank | Addition example | Damage per correct ship shot |
| --- | --- | ---: |
| 1 | `3 + 4` | 20 |
| 2 | `12 + 5` | 24 |
| 3 | `18 + 7` | 28 |
| 4 | `47 + 28` | 32 |
| 5 | `276 + 158` | 36 |

Use **−** to lower the rank or **=** to raise it in flight. A shot's damage and deadline follow the rank shown when its question opens. Lowering the rank can spend an open shot and rearm with an easier problem from the same family. Repairs preserve your loadout and practice.

The first two prompts in each family and rank use simpler examples. From Lv. 2, every fourth prompt after the introductory pair reviews the preceding rank while keeping the equipped damage. The worked example gives eight extra seconds until you land three correct shots on the new pattern.

In Priority, Compounding Error can demonstrate distribution with small brackets. The Divorced Moon can show the difference of squares with the two groups at Lv. 4. Number Nerd draws from a separate deck of number facts and geek trivia. Each pilot has 17 seconds to pick a choice. Weapon rank sets the shot damage and the quiz leaves arithmetic practice and family rotation in place. The Earth finale uses your checked families and keeps its missile volleys and escorts.

The Math Bomb asks two basic problems from your checked families. Its twelve-second fuse runs on the course clock while everyone keeps fighting. A successful bomb deals 70 damage to each live enemy from a ship. A wrong answer or expired fuse spends the charge and opens a private worked answer. A fight ending cancels the fuse.

## Reviewing a missed shot

A wrong answer or timeout replaces the firing form with the exact problem and its answer. A number line shows addition and subtraction. Small products and quotients use dots in groups. Larger products split a factor into tens and ones, and larger quotients show the multiplication that checks the answer. Multi-step problems highlight the next operation and show what to write after replacing it with its result.

Press **Space** or choose **Continue** to return to the weapon cycle. A regular miss spends the shot and keeps the pilot's previous practice record. A failed bomb shows both worked problems to its pilot, starting with the first missed one. The world keeps moving during review, and teammates keep their own math consoles. [Controls](KEYBOARD.md)

## Fast Math number targets

The last enemy of each six-target Fast Math wave asks for a target total. Basic builds a sum from two tiles, Standard builds a product, and Expert combines a product with one more addend. Tiles are distinct digits with a single use per equation. Make the goal from any valid arrangement and the enemy goes down. A wrong arrangement shows its total and one worked example. [Fast Math rules](README.md#fast-math)

## Where to tune it

- Set operand ranges and practice clocks in the family curriculum. The shared weapon table owns the family order, gate-independent hit damage and preview examples. [Curriculum](src/game/weapon-curriculum.ts) · [Weapon data](src/shared/weapons.ts)
- Build the hint, clock and solved shot from the same question snapshot. The session sends each pilot their own live question and worked answer. [Firing cycle](src/game/math-tunnel.ts) · [Arithmetic review](src/game/math-solution.ts)
- Use the base Lv. 1 shot for enemy shield budgets. Tune attack pacing against the time between repair checkpoints. [Encounter tuning](src/game/encounter.ts) · [Repair and playtest plan](docs/WEAPON-AND-REPAIR-PLAN.md)
