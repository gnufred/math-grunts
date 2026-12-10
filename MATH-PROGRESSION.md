# Math progression

The [five-rank arithmetic plan](docs/WEAPON-SCALING.md) sets the proposed question bounds and clocks. The [weapon selection and repair-gate plan](docs/WEAPON-AND-REPAIR-PLAN.md) applies them to manual rank changes and the next combat balance pass. The rules below describe the current game.

## What we took from school math

The Common Core starts with adding and subtracting small whole numbers, including a three-addend task in Grade 1. Grade 2 calls for fluency within 20 and uses equal groups as a foundation for multiplication. Grade 3 builds fluency with multiplication facts and introduces conventional operation order. Grade 5 explicitly evaluates expressions with grouping symbols. England's curriculum also builds table fluency before exploring how brackets change the order of operations. The game starts with small sums and uses these prerequisites to set the first level of each operation. [Common Core mathematics standards, 1.OA.A.2, 2.OA, 3.OA and 5.OA.A.1](https://learning.ccsso.org/wp-content/uploads/2022/11/ADA-Compliant-Math-Standards.pdf) · [England's mathematics programmes of study](https://www.gov.uk/government/publications/national-curriculum-in-england-mathematics-programmes-of-study/national-curriculum-in-england-mathematics-programmes-of-study)

The What Works Clearinghouse recommends systematic practice, clear math language, and returning to familiar work as new ideas are introduced. It discusses timed activities as one tool for building fluency. The cockpit shows a separate worked example and gives extra reading time on new skills. Correct shots build practice at that weapon level, and quicker shots give enemies less time to attack. [What Works Clearinghouse elementary math practice guide](https://ies.ed.gov/ncee/wwc/PracticeGuide/26)

## Weapons and upgrades

| Weapon | Level 1 | Level 2 | Level 3 |
|---|---|---|---|
| Addition | `3 + 4` | `45 + 23` | `145 + 236` |
| Subtraction | `9 − 3` | `52 − 18` | `431 − 168` |
| Multiplication | `3 × 6` | `14 × 3` | `23 × 14` |
| Division | `18 ÷ 3` | `84 ÷ 4` | `252 ÷ 12` |
| Compound | `8 + 4 − 2` | `15 + 8 − 4 + 12` | `70 + 25 − 12 + 30 − 6` |
| Priority | `(2 + 3) × 4` | `5 × (11 − 4)` | `(23 + 16) × 8` |

In Level 1 and Math Challenges, every pilot starts with Addition level 1. The campaign has four squad gates, in the intake and after the shared merges at forks B, C, and D. Math Challenges uses the intake and the two miniboss recovery stretches. Each pilot has five seconds to choose one upgrade. The menu shows the next level for each family and marks any family at its cap.

Each pilot chooses their own equipment for the run. The first choice of a family unlocks it at level 1, and choosing it at a later gate raises its level by one. The cockpit lists your current arsenal in the order above. The most recent upgrade fires first, then questions cycle through all installed weapons. Reconnecting restores your loadout and practice.

A weapon's level sets its numbers, problem length, and time limit. Compound has three, four, or five terms and runs left to right. Priority asks the pilot to work out the parentheses before multiplying. Divisors are nonzero and the quotient is always a whole number. Each new family and level gets a separate worked example and five more seconds on the timer until the pilot lands two correct shots with it.

A correct answer deals more damage for higher levels and harder families. Every acquired weapon level adds 14 damage to all installed weapons, so taking another family strengthens the full rotation. Taking Addition level 2 brings Addition from 18 to 37 damage. Adding Division level 1 next raises Addition to 51 damage and gives Division 50 damage.

The Math Bomb draws three review problems from the pilot's practiced weapons, with Addition level 1 filling any extra slots. It holds the fight while its 18-second fuse runs. A correct set deals 70 damage to every live enemy, and a failure can cost each ship up to 25 shield. Enemy fire stays live during regular shots and reviews. Fly through shield orbs to repair.

## Boss lessons

Priority level 2 or 3 uses the same operation and number ranges in Compounding Error's fight, with a distributive-property example such as `6 × (10 + 4) = 60 + 24 = 84`. Calculating the parentheses first gives the same answer.

The Divorced Moon uses two parentheses with the same two numbers for Priority level 2 or 3. Its example illustrates the difference of squares, as in `(9 + 4) × (9 − 4) = 81 − 16 = 65`. The worked answer walks through the individual groups and the multiplication. Every boss is also beatable with the standard rotation of the weapons you own, including Addition alone.

## Level 2 over Earth

Level 2 starts with Addition level 3 and uses the same four gate slots. New families start at level 2. The first gate offers upgrades up to level 4, and the other three can reach level 5. Larger operands, signed subtraction, and two groups in Priority keep the existing operations in play.

Number Nerd shuffles three options and asks for a choice by number. Its bank includes the golden ratio, the only even prime, and the answer from *The Hitchhiker's Guide to the Galaxy*. A miss shows the fact behind the correct choice while the fight continues. Tap a choice to fire or type its number and press **Space**.

The final boss alternates remainders such as `17 mod 5` with equations such as `3x + 2 = 17`. For a remainder, find the largest multiple that fits and report what is left. For an equation, subtract the constant and divide by the coefficient. Both skills show a worked example. Every equipped weapon can answer either question and fires for its usual damage.

The air corridor uses larger sums and differences for its memory boosts.

## Reviewing a missed shot

A wrong answer or timeout replaces the firing form with the exact problem and its answer. A number line shows addition and subtraction. Small products and quotients use dots in groups. Larger products split a factor into tens and ones, and larger quotients show the multiplication that checks the answer. Multi-step problems highlight the next operation and show what to write after replacing it with its result.

Press **Space** or choose **Continue** to return to the weapon cycle. A regular miss spends the shot and keeps the pilot's previous practice record. A failed bomb shows all three worked problems to its pilot, starting with the first missed one. The world keeps moving during review, and teammates keep their own math consoles. [Controls](KEYBOARD.md)

## Fast Math number targets

The last enemy of each six-target Fast Math wave asks for a target total. Basic builds a sum from two tiles, Standard builds a product, and Expert combines a product with one more addend. Tiles are distinct digits with a single use per equation. Make the goal from any valid arrangement and the enemy goes down. A wrong arrangement shows its total and one worked example. [Fast Math rules](README.md#fast-math)

## Where to tune it

- Add or rebalance number ranges, example text, and timers in the family curriculum. Fast Math keeps its own three practice tiers. [Weapon curriculum](src/game/weapon-curriculum.ts) · [Fast Math lessons](src/game/math-curriculum.ts)
- The shared weapon table owns family order, display keys, and damage per level. The gate table caps Level 1 weapons at level 3. Earth enables levels 4 and 5 through its own gate caps. [Weapon data](src/shared/weapons.ts) · [Upgrade gates](src/game/upgrade-gates.ts)
- Add future operations such as remainders or equations only to the campaign pools that teach them. Grading and review use the same expression. Give each new operation a worked example and a visual model. [Arithmetic](src/game/math-solution.ts) · [Worked answers](src/client/math-review.ts)
- Keep the gate preview, gate crossing, and firing cycle in sync. The session owns pickups and sends each pilot their own live question and worked answer. [Session](src/game/session.ts) · [Firing cycle](src/game/math-tunnel.ts)
