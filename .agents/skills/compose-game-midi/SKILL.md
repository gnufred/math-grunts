---
name: compose-game-midi
description: Write or revise original MATH GRUNTS MIDI cues, export playable loop files, and check how the score hands off between gameplay modes.
---

# Compose game MIDI

Read [the score notes](../../../music/README.md) for the cue map, tempo grid, and DAW handoff.

1. Write two bars of drums and bass first. Clap through the beat to check the main accents. Keep straight time until the pulse is obvious. Treat syncopation as an accent against a steady beat that the listener can follow.
2. Write an idea that can be hummed back. Keep the D–F–E–A crew figure recognizable when it moves between quiet and action cues. Let a phrase repeat, then change its ending as the harmony turns. Leave rests for the reply, cockpit sounds, and dialogue. [Backbeats](https://learningmusic.ableton.com/make-beats/backbeats.html) · [Phrase forms](https://viva.pressbooks.pub/openmusictheory/chapter/hybrid-phrase-level-forms/)
3. Edit generated cues in `music/arrangements.mjs` or `music/orbit-score.mjs` and their patterns in `music/grooves.mjs`. Export a bass-and-drums draft with `npm run music:compose -- --rhythm sprint`. After the rhythm check, export the full cue with `npm run music:compose -- sprint`. Preserve a musician’s edited MIDI and record its source in the score notes before touching that file.
4. Save separate parts with drums on General MIDI channel 10. Place loop markers on full bar boundaries. Keep the opening harmony compatible with another cue’s outgoing downbeat.
5. Audition the actual in-game Web Audio render in Music Garage. Compare the opening and loop seam at comparable volume when replacing a cue. Then trigger the cue from gameplay and check the handoff. A DAW playback can use different instruments and miss a problem in the game mix. When listening is unavailable, export a level-matched preview and check the rendered beat alignment, levels, and loop seam.
6. Write original musical material. For a third-party MIDI candidate, verify the license on the author’s page and keep any required credit with the asset. Audition it in the game before integrating it.
