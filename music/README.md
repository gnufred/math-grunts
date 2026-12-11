# MATH GRUNTS MIDI score

The game draws a soundtrack on page load, when you return to the launch menu, and when the crew goes back to the lobby for a rematch. The browser skips the previous draw and keeps the selected suite through the run. Both campaign levels use the same five suites. Multiplayer listeners have their own draws.

Open **Music Garage** beside **Junk Yard** to audition a suite. The dropdown lets you compare the same cue in any of the five and download its editable MIDI.

## Soundtracks

| Suite | Tempo | Notes |
| --- | ---: | --- |
| [Black Box Funk](soundtracks/black-box-funk/) | 132 BPM | Clavinet and an electro-funk breakbeat. |
| [Horizon Driver](soundtracks/horizon-driver/) | 168 BPM | A liquid drum-and-bass pulse under longer synth and piano lines. |
| [Cold Boot Duplex](soundtracks/cold-boot-duplex/) | 138 BPM | Square leads, stepped arpeggios, and arcade percussion. |
| [Blue Hour Debris](soundtracks/blue-hour-debris/) | 122 BPM | Trip-hop keys and half-time flight with a faster-feeling race groove. |
| [Orbital Collection](soundtracks/orbital-collection/) | 144 BPM | The remastered orbital score built around the D–F–E–A crew theme. |

Each suite contains `flight.mid`, `shooter.mid`, `race.mid`, `boss.mid`, `victory.mid`, and `debrief.mid`. The launch menu and crew lobby preview the debrief cue. Fast Math uses the suite’s race cue. The victory fanfare plays once during the Earth flyout.

## Editing and testing

- Make edits from the MIDI exports in [soundtracks/](soundtracks/). Save the approved MIDI in its suite’s folder. Keep one tempo and meter within the suite so the flight cues hand off on matching downbeats.
- The MIDI reader uses notes, tempo, time signatures, programs, channel volume (CC7), and pan (CC10). Keep parts on separate channels and percussion on General MIDI channel 10. Place `LOOP_START` on bar one and `LOOP_END` on the downbeat after the final bar. The victory arrangement must finish during the 3.75-second flyout.
- The remaster kept the original themes and grooves, shortened bass tails at kick attacks, and separated lead and backing timbres. When revising, check the drum-and-bass part first, then compare the same passage with the full arrangement at a matched volume. [Composition workflow](../.agents/skills/compose-game-midi/SKILL.md)
- Use Music Garage to audition the actual game synth, including openings and loop seams. Check the in-game transition from flight to other modes and back. The player eases off the outgoing cue just before the bar line, then starts the new cue on the downbeat.

## Earlier score

The earlier Salvage Run and orbital arrangements remain in [tracks/](tracks/). `npm run music:compose -- orbit-gallery` regenerates a legacy cue from [arrangements.mjs](arrangements.mjs), [orbit-score.mjs](orbit-score.mjs), and [grooves.mjs](grooves.mjs). `npm run music:compose -- --rhythm orbit-gallery` exports the drums and bass to `music/rhythm-drafts/`. These tools use sixteenth-note positions and retain the original sources for future arrangements.

The original Orbital Collection drew on the range of Kenichiro Fukui’s *Einhänder* score, from driving techno and layered breaks to piano over electronics. Its revised cues retain the original compositions. [Square Enix soundtrack notes](https://www.jp.square-enix.com/music/en/lineup/item/SQEX-10099.html)

## Free MIDI candidates

| Source | Where it might fit | License and files |
| --- | --- | --- |
| HydroGene’s original chiptune pack | Action stages or a boss cue | CC0. The author provides 18 looping tracks and a MIDI archive. [HydroGene](https://hydrogene.itch.io/high-quality-8-bit-musics) |
| Bitcade Free Music Pack Vol. 1 | Battle or boss music with brighter FM textures | CC BY 4.0 with credit. The pack provides WAV and MIDI, including 160 BPM Battle and 170 BPM Boss loops. [Bitcade Audio](https://schniersky.itch.io/bitcade-free-music-pack) |

If a candidate fits an individual scene, check its first bar, loop, and gameplay handoff with the game’s synth. Keep the creator’s license and credit with the files.

The shipped cues are original project assets under the repository’s [GPL-3.0-only license](../LICENSE). The MIDI reader and writer use [midi-file](https://github.com/carter-thaxton/midi-file), which is MIT-licensed.
