# Math progression

## What we took from school math

The Common Core starts with adding and subtracting small whole numbers, including a three-addend task in Grade 1. Grade 2 calls for fluency within 20 and uses equal groups as a foundation for multiplication. Grade 3 builds fluency with multiplication facts and introduces conventional operation order. Grade 5 explicitly evaluates expressions with grouping symbols. England's curriculum also builds table fluency before exploring how brackets change the order of operations. The game borrows this order for short arithmetic practice. [Common Core mathematics standards, 1.OA.A.2, 2.OA, 3.OA and 5.OA.A.1](https://learning.ccsso.org/wp-content/uploads/2022/11/ADA-Compliant-Math-Standards.pdf) · [England's mathematics programmes of study](https://www.gov.uk/government/publications/national-curriculum-in-england-mathematics-programmes-of-study/national-curriculum-in-england-mathematics-programmes-of-study)

The What Works Clearinghouse recommends systematic practice, clear math language, and returning to familiar work as new ideas are introduced. It discusses timed activities as one tool for building fluency. The cockpit shows a separate worked example and gives extra reading time on new skills. The game advances a pilot on correct answers, while quicker answers add to shield recovery. [What Works Clearinghouse elementary math practice guide](https://ies.ed.gov/ncee/wwc/PracticeGuide/26)

## The firing sequence

| Skill | First weapon that supports it | Worked example | Time with example / practice |
|---|---|---|---|
| Add or subtract two numbers | Staple Gun | `1 + 1 = 2` | 17s / 12s |
| Add or subtract three numbers | Overdraft Cannon | `4 + 1 − 2 → 5 − 2 = 3` | 17s / 12s |
| Multiply two numbers | Overdraft Cannon | `3 × 6 → 6 + 6 + 6 = 18` | 17s / 12s |
| Multiply first | Compound Interest | `2 + 3 × 4 → 2 + 12 = 14` | 19s / 14s |
| Parentheses first | Compound Interest | `(1 + 3) × 2 → 4 × 2 = 8` | 21s / 16s |

Every pilot opens the run with addition within 10, followed by subtraction. Two correct shots finish a skill for the purposes of the game. A miss or timeout keeps the next shot on the same skill and shows the worked result for the retired shot. The exact numbers vary from problem to problem. The same sequence applies in each encounter, including the boss.

The gate sets the weapon's damage immediately. Each pilot starts with the first skill and advances as far as the equipped weapon allows. If they reach its limit, that skill becomes practice. Downgrading returns to simpler arithmetic and preserves progress for a later upgrade. Each co-op pilot keeps their own progress for the run, including through a reconnect.

| Weapon | Damage | Math it opens |
|---|---|---|
| Staple Gun | 18 to one enemy | Two-number addition and subtraction |
| Overdraft Cannon | 33 to one enemy | Three-number arithmetic, then multiplication facts |
| Compound Interest | 54 to one enemy | Multiplication before adding or subtracting, then parentheses |
| Math Bomb | 70 to every enemy | Three review answers in 18 seconds, with a backblast of up to 25 shield per active pilot |

The bomb draws from skills already finished by the pilot and fills empty slots with basic addition and subtraction. It uses the skills available to the equipped weapon. Regular shots advance the sequence. Correct regular shots recover between 8 shield and the weapon's recovery cap according to time left, limited by the pilot's missing shield. Enemy fire stays live throughout.

## Where to tune it

- The ordered lesson table owns each skill's minimum weapon rank, correct-shot threshold, routine timer, and generator. Use it to tune how quickly the sequence moves. Keep factors, terms, and operator combinations easy enough to practice the current skill. [math-curriculum.ts](src/game/math-curriculum.ts)
- Weapon damage, the worked-example time bonus, the bomb timer, and shield recovery live next to question construction. The question given to the cockpit contains the worked example for a different expression. The server sends the solution to a retired shot only to the pilot who missed it. [math.ts](src/game/math.ts) · [session.ts](src/game/session.ts)
- Change the order or number ranges with the intended prerequisite in mind. The two-shot threshold, timers, and shield curve are starting points for playtesting this contract. The tests cover the full sequence with early upgrades, the lower-tier limits, retry and room behavior, and the correctness of the worked examples. [curriculum.test.ts](test/curriculum.test.ts) · [game.test.ts](test/game.test.ts)
