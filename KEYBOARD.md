# MATH GRUNTS controls

After a co-op ejection, use the bindings for the current flight mode to fly the jetpack, fire, and interact with the cockpit.

## Math Tunnel and crew comms

| Key | Action |
| --- | --- |
| **↑ ↓ ← →** | Steer up, down, left, and right in regular flight. The arrows work during crew dialogue, while typing an answer, and while reviewing a miss. Hold two directions to steer diagonally. |
| **A / D** | Hold to roll a quarter turn left or right. Use the arrows to line up with a cyan gate while rolled. Release to level the ship. |
| **Space** | Submit the shot or Math Bomb from an answer field. Continue from a worked answer or crew portrait with a separate press. In co-op a portrait waits for the crew, and a worked answer waits for its pilot. |
| **Enter** | Submit the current shot or all three Math Bomb answers. Enter also activates a focused Continue button. |
| **Number keys** | Type an integer answer in the focused field. Standard text editing keys work inside the field. |
| **Tab / Shift+Tab** | Cycle forward or backward through the answer fields while a problem is open. A regular weapon has one field and the Math Bomb has three. |
| **B** | Arm a collected Math Bomb during live flight. In combat it immediately opens the bomb prompt. During travel B toggles the armed state until the prompt opens. Finish any worked answer before arming. |

During comms, steering moves your ship within the held tunnel section. The race clock and combat continue during math review. Use Tab to reach an individual problem in the Math Bomb review and Enter to open it.

At a junction, the route leader steers **←** for an easier passage or **→** for a harder one. A centered leader chooses the easier passage. The selection applies to the whole squad when the countdown ends.

On a controller, the stick or D-pad steers, the bumpers roll, the south button continues or submits, and the west button arms a bomb. Use the keyboard or your device's text input to type the answers. On touch screens, use the arrows and hold either **Roll** button. The equation form has its own **Fire** button.

## Seizure Gallery

| Key | Action |
| --- | --- |
| **← →** | Fall back or move ahead within the side-view screen. |
| **↑ ↓** | Climb or descend. Line up with the patrols and fly through cyan shield orbs. |
| **Space** | Tap to fire one blaster pulse or hold for continuous fire. |

Use **Space** when the cockpit has focus. A focused menu or sound button can still be activated with **Space**. With a controller, steer with the stick or D-pad and fire with the south button. On touch screens, use the arrows and hold **Fire**.

## Magnetic Sprint

| Key | Action |
| --- | --- |
| **← →** | Orbit the wall in either direction. Your ship stays attached to the circular tunnel. |
| **W** | Hold to boost. |
| **S** | Hold to brake for tighter turns. Release to return to cruise speed. |
| **A / D** | Hold to roll left or right relative to the wall. Orbit into the cyan gap and hold the roll until the ship clears it. Release to level the ship. |

With a controller, move the stick or D-pad horizontally to orbit and vertically to boost or brake. Hold a bumper to roll. On touch screens, use the orbit arrows and the Boost, Brake, and Roll buttons. The squad automatically returns to regular steering after the standings.

## Menus and Shipyard

Press **Esc** or select **Menu** during any flight mode or comms. The menu lets you return to the launch bay. The current squad leader can pause or resume for everyone. Only **Resume game** restarts a shared pause. A downed pilot can open the same menu while watching the crew.

| Where | Key | Action |
| --- | --- | --- |
| Launch bay | **← →** | Select Solo run, Create crew, or Join crew. |
| Launch bay | **Enter** | Confirm the highlighted mode from the bay. Focused controls use their normal activation. |
| Join form | **Letters and numbers**, then **Enter** | Enter and submit the six-character room code in the server build. |
| Join form | **Esc** | Close the form and return to the launch options. |
| Crew bay | **Tab / Shift+Tab**, then **Enter** or **Space** | Move focus and select a pilot, ready up, or launch. |
| Crew dossiers | **Tab / Shift+Tab**, then **Enter** or **Space** | Open **Meet the crew**, switch pilots, or select a speaker to hear another line. |
| Crew dossiers | **Esc** | Close the dossier and return to pilot selection. |
| Solo crew bay | **Esc** | Return to the main menu. |
| Results | **Enter** | Return to pilot selection in solo or return the crew to the bay as host. |
| Menus and Shipyard | **Tab / Shift+Tab** | Move focus between controls. Enter opens a focused link. Enter or Space activates a focused button. |
| Shipyard | **Arrow keys** on a focused slider, **Space** on a focused checkbox | Adjust ship proportions or toggle Grid, Wireframe, and Turntable. Use focused camera buttons to change views. |

## When changing controls

Update this guide and the visible labels together. Keyboard, controller, and touch bindings live in `src/client/main.ts`. The cockpit owns answer focus and the Tab cycle. The session applies steering to the local game and to crew rooms. [Cockpit](src/client/ui.ts) · [Math review](src/client/math-review.ts) · [Session](src/game/session.ts)
