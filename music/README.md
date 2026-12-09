# MATH GRUNTS MIDI score

Import the files in [`tracks/`](tracks/) into your DAW with their tempo map. They are editable Standard MIDI Format 1 files with individual tracks for lead, chords, bass, answer, and drums. In-game, open **Music Garage** beside **Junk Yard** to hear the browser mix or download individual files.

## What plays where

| File | Cue | Bars | Arrangement |
| --- | --- | ---: | --- |
| `bay.mid` | After Hours | 16 | Launch bay and crew selection. Electric keys, a walking bass, and a half-time kit. |
| `tunnel.mid` | Ledger in Motion | 16 | Math Tunnel. A sparse mallet lead, muted strings, and room around the math prompts. |
| `gallery.mid` | Seizure Shift | 16 | Side shooter. Offbeat chords, a breakbeat, and a rising saw lead. |
| `sprint.mid` | Magnet Run | 12 | Magnetic Sprint. Four-on-the-floor, octave bass, and the hook in the opening bar. |
| `fast.mid` | Carry the One | 12 | Fast Math. Marimba and keys trade short phrases over a syncopated bass. |
| `boss.mid` | Final Notice | 16 | Math bosses. Brass, low pedal notes, and staggered snare and tom accents. |
| `debrief.mid` | Off the Clock | 8 | Results. Electric keys bring back the crew phrase over a softer kit. |

## Working in a DAW

1. Import all tracks at **144 BPM, 4/4**. The pitch center is **D Dorian**. The recurring melody starts **D–F–E–A**. All cues open on D minor harmony so the next cue can come in under the current one.
2. Keep the loop at bar 1 and the end marker at the beginning of the bar after the last complete measure. Export with the `LOOP_END` MIDI marker when possible. The player falls back to the last MIDI event when a DAW omits that marker. Leave room for releases around the end of each phrase.
3. Use separate channels for simultaneous instruments and General MIDI channel 10 for percussion. The browser reads note lengths, velocities, tempo, time signatures, program changes, channel volume (CC7), and pan (CC10). Rendered patches come from the game's small synth palette. For DAW-specific automation or pedals, print the musical changes into the note data before exporting to the game.
4. Replace the matching `.mid` and audition it in Music Garage. Check the first two bars of the race cue since a quick sprint can end before the second half of the song. In a mixed run, check the handoffs into Gallery, Sprint, and the next Math Tunnel section.

The game's built-in Web Audio synth renders its own voices into a loop buffer and wraps the release tail into the start of the loop. Normal gameplay brings the next cue in on the outgoing downbeat with a short crossfade. A cue with tempo or meter changes still plays, with a timed fade when there is no fixed bar grid. The Garage switches tracks as soon as the new cue is ready. The volume slider is shared with the game, and the score ducks under comms, worked answers, and pause.

The original note arrangements live in [`arrangements.mjs`](arrangements.mjs). Run `npm run music:compose -- sprint` to regenerate the race cue, or `npm run music:compose` to recreate all seven. The command overwrites the selected files. If you replace one in a DAW, keep your DAW session and the exported MIDI as the source for that cue.

## Score references

- *Star Fox 64*. Koji Kondo and Hajime Wakai's score gave us a model for using a recurring crew theme across different stage textures. The fan sequencing notes for Corneria show how lead brass, low strings, percussion, and echo can occupy separate parts. We applied that division of roles to the boss cue and wrote a different melody and harmony. [Sound of Lylat album credits](https://squareenixmusic.com/albums/l/lylatwars.shtml) · [Koji Kondo interview](https://www.loc.gov/static/programs/national-recording-preservation-board/documents/koji-kondo-interview.pdf) · [King Meteor’s sequencing notes](https://www.vgmusic.com/file/6682de5bd3c86e276d9066e7b70c165e.html)
- *Gradius V*. Hitoshi Sakimoto's electronic approach to a shooter informed the Gallery's low, syncopated bass and tightly recurring percussion. [Sakimoto interview](https://gaming.moe/?p=21) · [Soundtrack analysis](https://www.squareenixmusic.com/reviews/dave/gradius5.shtml)

The seven arrangements are original project assets under the repository's [GPL-3.0-only license](../LICENSE). The MIDI reader and writer use [midi-file](https://github.com/carter-thaxton/midi-file), which is MIT-licensed.
