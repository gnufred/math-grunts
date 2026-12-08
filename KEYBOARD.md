# MATH GRUNTS keyboard controls

## In the cockpit

| Key | Action |
| --- | --- |
| **↑ ↓ ← →** | Steer a living ship up, down, left, and right. The arrows work during crew dialogue, while typing an answer, and between problems. Hold two directions to steer diagonally. |
| **Space** | Continue the current crew portrait. In co-op it readies your pilot for that line. One press readies one line. |
| **Enter** | Fire the current weapon or detonate an armed Math Bomb when the required fields are filled. Enter also works as a secondary shortcut for Continue during crew dialogue. |
| **Number keys** | Type an integer answer in the focused field. Standard text editing keys work inside the field. |
| **Tab / Shift+Tab** | Cycle forward or backward through the answer fields while a problem is open. A regular weapon has one field and the Math Bomb has three. |
| **B** | Arm a collected Math Bomb during live flight. In combat it immediately opens the bomb prompt. During travel B toggles the armed state until the prompt opens. |

Steering moves your ship within the tunnel cross-section. During crew dialogue the rail, race clock, attacks, damage checks, and pickups hold. The ship still respects the walls. Math runs on the live race clock. Each pilot can steer while the crew waits for the remaining pilots to press Space.

## Menus and Shipyard

| Where | Key | Action |
| --- | --- | --- |
| Launch bay | **← →** | Select Solo run, Create crew, or Join crew. |
| Launch bay | **Enter** | Confirm the highlighted mode from the bay. Focused controls use their normal activation. |
| Join form | **Letters and numbers**, then **Enter** | Enter and submit the six-character room code. |
| Join form | **Esc** | Close the form and return to the launch options. |
| Crew bay | **Tab / Shift+Tab**, then **Enter** or **Space** | Move focus and activate a pilot, Ready up, Launch crew, or another button. |
| Results | **Enter** | Run again in solo or return the crew to the bay as host. |
| Menus and Shipyard | **Tab / Shift+Tab** | Move focus between controls. Enter opens a focused link. Enter or Space activates a focused button. |
| Shipyard | **Arrow keys** on a focused slider, **Space** on a focused checkbox | Adjust ship proportions or toggle Grid, Wireframe, and Turntable. Use focused camera buttons to change views. |

## When changing controls

The cockpit key handlers are in `src/client/main.ts`. Labels, answer focus, and the Tab cycle are in `src/client/ui.ts`. Solo and co-op apply steering in `src/game/session.ts`, so the room shares each pilot's position during dialogue as well as live flight. Update this guide and the visible key labels together.
