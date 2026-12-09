# MATH GRUNTS MIDI score

Open **Music Garage** beside **Junk Yard** to audition the same synth mix used in flight. Download the MIDI there or import the files in [tracks/](tracks/) into a DAW. Each Standard MIDI Format 1 file has separate lead, chords, bass, answer, and percussion tracks.

## Cue map

| File | Cue | Bars | Arrangement |
| --- | --- | ---: | --- |
| `bay.mid` | After Hours | 16 | Electric piano plays the crew theme over a half-time kit and a rounded bass. A brighter bridge returns to D minor. |
| `tunnel.mid` | Ledger in Motion | 16 | A low pulse and a vibraphone line with space between phrases for the math console and comms. |
| `gallery.mid` | Seizure Shift | 16 | A short synth riff over a breakbeat, with brass answers and a higher bridge before the riff returns. |
| `sprint.mid` | Magnet Run | 12 | Quarter-note kick, offbeat octave bass, and a square lead that states the theme in the first bar. |
| `fast.mid` | Carry the One | 12 | Mallet calls and replies over a light arcade beat. |
| `boss.mid` | Final Notice | 16 | Low brass and floor toms, with a higher brass reply before the return to D minor. |
| `victory.mid` | Clear of Orbit | 2 | Brass restates the crew figure over bass and drums, then lands on F major as the ships peel away. |
| `debrief.mid` | Off the Clock | 8 | Electric piano over a steady half-time bass and rim pulse, with short vibraphone replies and a quiet D-minor landing. |

## Editing the score

- The cues share **144 BPM, 4/4** and open on D minor. The recurring figure is **D–F–E–A**. Quiet cues feel half as fast because the main backbeat lands on beat 3. Busier cues use beats 2 and 4.
- The [arrangements](arrangements.mjs) give each bar its harmony, melody, and any reply or fill. A cue can supply its own chord voicings. Motifs recur with a deliberate change at the end of the phrase. The [grooves](grooves.mjs) hold the bass, chord, and drum patterns. Position and length are in sixteenths, with step 0 at the downbeat.
- Keep the bass and kick clear first. Set the snare or clap accents, then write a short melody over that groove. Repeat the idea before changing its ending. Give an answer part the space left by the main phrase. [Ableton’s backbeat lesson](https://learningmusic.ableton.com/make-beats/backbeats.html) · [Open Music Theory on phrase forms](https://viva.pressbooks.pub/openmusictheory/chapter/hybrid-phrase-level-forms/)
- Export with separate instrument channels and General MIDI channel 10 for percussion. Mark the start at bar 1 and place `LOOP_END` on the next downbeat after the final complete bar. Without that marker, the player uses the last MIDI event. The browser reads note lengths, velocities, tempo, time signatures, programs, channel volume (CC7), and pan (CC10). Print sustain-pedal or other DAW-specific automation into the notes for the browser.
- Run `npm run music:compose -- sprint` to recreate one cue or `npm run music:compose` for all eight. This overwrites the selected files. If you replace a cue by hand, keep the DAW session and use its exported MIDI as that cue’s source.

## Auditioning

Play the first four bars in the Music Garage, then check the loop with the volume set to your cockpit level. For the Sprint, check that the hook matters in the first few seconds. Play the handoffs into Gallery, Sprint, and the next Math Tunnel in a mixed run. The player eases out the outgoing cue just before the bar line and brings in the next cue on the downbeat. Garage selections crossfade as soon as the cue is ready. **Clear of Orbit** starts on the departure beat and plays once in flight. Its 3.33 seconds of music leave space for the release before **Off the Clock**. The Garage repeats the two-bar phrase for easy auditioning. Both use the built-in synth, so the exact timbre can differ in a DAW.

A preview rendered by the game can separate a writing issue from a playback issue. If the beat feels muddy, compare the drum and bass parts alone. Check that the melody and reply leave each other space. A full mix should leave room for shield, hit, and math feedback.

## Free MIDI candidates

| Source | Where it might fit | License and files |
| --- | --- | --- |
| HydroGene’s original chiptune pack | Action stages or a boss cue | CC0. The author provides 18 looping tracks and a MIDI archive. [HydroGene](https://hydrogene.itch.io/high-quality-8-bit-musics) |
| Bitcade Free Music Pack Vol. 1 | Battle or boss music with brighter FM textures | CC BY 4.0 with credit. The pack provides WAV and MIDI, including 160 BPM Battle and 170 BPM Boss loops. [Bitcade Audio](https://schniersky.itch.io/bitcade-free-music-pack) |

If a candidate fits an individual scene, check its first bar, loop, and gameplay handoff with the game’s synth. Keep the creator’s license and credit with the files.

The eight shipped cues are original project assets under the repository’s [GPL-3.0-only license](../LICENSE). The MIDI reader and writer use [midi-file](https://github.com/carter-thaxton/midi-file), which is MIT-licensed.
