---
name: compose-game-midi
description: Write or revise original MATH GRUNTS MIDI cues, export playable loop files, and check how the score hands off between gameplay modes.
---

# Compose game MIDI

Read [the score notes](../../../music/README.md) for the cue map, tempo grid, and DAW handoff. Keep the four-note crew figure recognizable when the same idea moves from a quiet cue into a chase or boss cue. Use rhythm, register, and instrument changes to distinguish modes.

- Use `music/arrangements.mjs` for changes to the generated cues. Regenerate a specific file with `npm run music:compose -- sprint`, using its cue ID. Preserve a musician's edited MIDI and update the score notes before regenerating a cue they replaced by hand.
- Save independent parts and put drums on General MIDI channel 10. Place the loop markers on full bar boundaries. Keep the opening harmony compatible with another cue's outgoing downbeat.
- Play the file from the Music Garage. Listen for a clean loop and audible lead and bass. Then trigger the cue from gameplay and listen to the handoff. The in-game mix should leave room for shield, hit, and math feedback.
- Use original musical material. Use commercial scores and fan MIDI arrangements as references for pacing, arrangement, and instrumentation.
