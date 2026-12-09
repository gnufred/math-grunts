# MATH GRUNTS keyboard controls

## In the cockpit

| Key | Action |
| --- | --- |
| **↑ ↓ ← →** | Steer a living ship up, down, left, and right in regular flight, including through shield orbs after fights. The arrows work during crew dialogue, while typing an answer, and while reviewing a miss. Hold two directions to steer diagonally. |
| **Space** | Continue from a worked answer or the current crew portrait. In co-op a portrait waits for the crew, and a worked answer waits for its pilot. |
| **Enter** | Fire the current weapon or detonate an armed Math Bomb when the required fields are filled. Enter also works as a secondary shortcut for Continue. |
| **Number keys** | Type an integer answer in the focused field. Standard text editing keys work inside the field. |
| **Tab / Shift+Tab** | Cycle forward or backward through the answer fields while a problem is open. A regular weapon has one field and the Math Bomb has three. |
| **B** | Arm a collected Math Bomb during live flight. In combat it immediately opens the bomb prompt. During travel B toggles the armed state until the prompt opens. Finish any worked answer before arming. |
| **Esc** | Open or close the game menu during any flight mode or crew dialogue. |

Steering moves your ship within the tunnel cross-section. During crew dialogue the rail, race clock, attacks, damage checks, and pickups hold. The ship still respects the walls. The race clock and combat continue during math review. Use Tab to reach the individual problems in a Math Bomb review and Enter to open one.

At a junction, Vesper steers **←** for an easier passage or **→** for a harder one. The highlighted passage locks for the whole squad when the countdown ends. A centered Vesper takes the easier passage.

The game menu offers **Return to main menu**. The squad leader can also choose **Pause game** or **Resume game** for the room. When the run is paused, Esc closes your menu and the leader's **Resume game** button restarts play.

## Seizure Gallery

| Key | Action |
| --- | --- |
| **← →** | Fall back or move ahead within the side-view screen. |
| **↑ ↓** | Climb or descend. Line up with the patrols and fly through cyan shield orbs. |
| **Space** | Tap to fire one blaster pulse or hold for continuous fire. |

With a controller, steer with the stick or D-pad and fire with the south button. On touch screens, use the arrows and hold **Fire**. The normal controls return when the squad leaves the gallery.

## Magnetic Sprint

| Key | Action |
| --- | --- |
| **← →** | Orbit the wall in either direction. Your ship stays attached to the circular tunnel. |
| **W** | Hold to boost. |
| **S** | Hold to brake for tighter turns. Release to return to cruise speed. |

With a controller, move the stick or D-pad horizontally to orbit and vertically to boost or brake. On touch screens, use the orbit arrows and the Boost and Brake buttons. The squad automatically returns to regular steering after the standings.

## Menus and Shipyard

| Where | Key | Action |
| --- | --- | --- |
| Launch bay | **← →** | Select Solo run, Create crew, or Join crew. |
| Launch bay | **Enter** | Confirm the highlighted mode from the bay. Focused controls use their normal activation. |
| Join form | **Letters and numbers**, then **Enter** | Enter and submit the six-character room code. |
| Join form | **Esc** | Close the form and return to the launch options. |
| Crew bay | **Tab / Shift+Tab**, then **Enter** or **Space** | Move focus and select a pilot, ready up, or launch. |
| Solo crew bay | **Esc** | Return to the main menu. |
| Results | **Enter** | Return to pilot selection in solo or return the crew to the bay as host. |
| Menus and Shipyard | **Tab / Shift+Tab** | Move focus between controls. Enter opens a focused link. Enter or Space activates a focused button. |
| Shipyard | **Arrow keys** on a focused slider, **Space** on a focused checkbox | Adjust ship proportions or toggle Grid, Wireframe, and Turntable. Use focused camera buttons to change views. |

## When changing controls

The cockpit key handlers are in `src/client/main.ts`. Labels, answer focus, and the Tab cycle are in `src/client/ui.ts`. Math review controls are in `src/client/math-review.ts`. Solo and co-op apply steering in `src/game/session.ts`, so the room shares each pilot's position during dialogue as well as live flight. Update this guide and the visible key labels together.
