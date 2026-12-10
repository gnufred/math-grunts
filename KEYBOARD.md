# MATH GRUNTS controls

Open **Controls** in the launch bay or in-flight menu for the current keys. The guide covers all game modes and menu navigation in English and French. The in-flight guide opens on the active mode. Keycaps in flight and in menus come from the same defaults as the keyboard input. [Keyboard catalog](src/client/keyboard.ts)

To make Up dive and Down climb, enable **Invert vertical controls** on the **Math Tunnel** or **Seizure Gallery** tab. Fast Math uses the Math Tunnel setting. These preferences apply to keyboard, controller, and touch steering.

## Keyboard behavior

- Use **Space** or **Enter** to advance the Level 1 portrait briefing into the intake.
- In the Math Tunnel, steering and roll stay available while a portrait, answer field, or worked answer is open. Enter an integer in each answer field. The forward and backward focus shortcuts stay within the fields while a problem is open.
- During Number Nerd’s quiz, press **1**, **2**, or **3** to fire with that answer. You can also click or tap an answer, or use **Tab** to focus it and **Space** or **Enter** to choose.
- Submit and Continue are separate presses. If a submission opens a worked answer, read the steps and use Continue to return to the weapon. In co-op, each pilot dismisses their own worked answer and readies the shared crew portrait.
- In **Level 2**, press **Space** or **Enter** to acknowledge each story card. The flight clock holds until all connected pilots are ready.
- Check the math problem types you want in the **Crew Bay**. Use **Tab** to focus a checkbox and **Space** to change it. Select your starting weapon rank from 1 to 5.
- When the rank controls are visible, press **−** to lower the rank or **=** to raise it. **+** and the number-pad **+** and **−** also work. The shortcuts work while an answer field has focus. An increase applies to a later shot. A decrease can spend the current shot and rearm at the lower rank.
- Press **B** or choose **Use Math Bomb** when carrying a charge in a live Math Tunnel or Seizure Gallery fight. The bomber gets two questions while the course keeps running. Enter or Space moves to the next empty field and submits when both are filled. Steer with the arrow keys while the fuse runs.
- At a junction the squad leader steers toward the easier or harder opening. A centered leader picks the easier passage. The selection applies to the whole squad.
- In the Seizure Gallery, tap fire for one pulse or hold for continuous fire. Focused buttons and links keep their native keyboard activation.
- In the Magnetic Sprint, cruise speed is automatic. Use **Left** and **Right** to orbit the wall and **A** or **D** to roll through gaps. For a math boost, remember the passing equation and steer through its numbered answer lane. The squad returns to the regular tunnel controls after the standings.
- In Fast Math, steer with the arrows and roll with A or D while you solve. Type an answer or press the numbers printed on the tiles to fill the equation from left to right. Press a tile’s number again to remove it. Enter or Space fires when the equation is filled. Use Tab to focus a tile or the Fire button and activate it with Enter or Space. The round clock keeps running through the game menu. Use **Review last answer** in the results for the full solution to your last miss.
- Press **Escape** to open or close the in-flight menu. Use **↑ / ↓** or **Tab / Shift+Tab** to move between options, and **Enter** or **Space** to choose one. The menu releases held flight inputs. Opening Controls from that menu keeps it underneath the guide. Only the current squad leader can pause or resume a crew.
- In **Sound**, use Tab to choose a slider, the arrow keys to adjust its level, and Escape to close the panel. Closing Sound or the game menu returns the keyboard to the active answer, Continue, or flight. Any current answer draft is preserved.
- In the launch bay, use **Up** and **Down** to move between levels. Move down from the last level to reach the room buttons, then use **Left** and **Right** to switch between **Host a room** and **Join a room**. **Up** returns to the levels. Use **Enter** to choose, or use **Tab** to focus any button. The crew-code form uses native text entry. **Escape** closes the join form and crew dossier, or returns from the crew bay to the launch bay. At debrief, the host can confirm to return to the bay.
- In the static launch bay, move down from the last level to reach **How to play in multiplayer**. Press **Enter** to open the setup guide. Use **Tab** to reach its links and Copy buttons. **Escape** closes it and returns focus to the launch bay button.
- In the Crew Bay, use **Left** and **Right** to cycle through available pilots and their ships. Press **Enter** from a pilot card to start with that pilot. In an online room, guests use **Enter** to toggle Ready. The host can start once everyone is ready. Use **Tab** to reach **Mode**, **Meet the crew**, and the other controls.
- In **Meet the crew**, Tab to the comment and press Space or Enter to read the next one. Focusing the comment with the keyboard pauses its rotation. The Play button resumes it.
- In the Junk Yard, use Tab to move between controls and Enter or Space to choose a model, camera view, or animation. The narrow layout uses a native model picker.

## Controller and touch

| Mode | Controller | Touch |
| --- | --- | --- |
| Math Tunnel | Stick or D-pad to steer, bumpers to roll, south button to submit or continue, west button to use a Math Bomb. | Arrows to steer, Roll buttons, and the cockpit's Fire, Math Bomb, and Continue buttons. |
| Seizure Gallery | Stick or D-pad to steer, south button to fire or submit an answer, and west button to use a Math Bomb. | Arrows to steer, Fire for single or held shots, and Math Bomb when carried. |
| Magnetic Sprint | Move the stick or D-pad left or right to orbit. Bumpers roll. | Orbit arrows and Roll buttons. |
| Fast Math | Stick or D-pad to steer, bumpers to roll, south button to submit. | Arrows to steer, Roll buttons, and the cockpit's Fire button after filling an answer. |

In the launch bay, move the stick or D-pad in the same directions as the arrow keys. Use the south button to choose.

Use the same mode controls after ejecting into a spacesuit. Type math answers using the keyboard or your device's text input. Switching away from the game releases flight inputs. Release held controller action buttons before resuming with a fresh press.

## Maintaining the controls

Edit the default bindings and mode axes in the keyboard catalog. The event handler resolves presses by context, and the guide renders the same actions for keycaps and accessible shortcut labels. Apply each pilot's vertical preference after selecting the active device and before sending steering to the session. [Keyboard handler](src/client/keyboard-input.ts) · [Control guide](src/client/control-guide.ts) · [Vertical preferences](src/client/vertical-controls.ts) · [Cockpit](src/client/ui.ts)
