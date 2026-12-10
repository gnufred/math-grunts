# MATH GRUNTS MIDI score

Open **Music Garage** beside **Junk Yard** and choose a level from **Soundtrack** to audition its flight mix. The shared tracks cover the launch bay and Fast Math. Download the MIDI in the Garage or import the files in [tracks/](tracks/) into a DAW. Each Standard MIDI Format 1 file has separate lead, chords, bass, answer, and percussion tracks.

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

## Level 2 · Orbital Collection

Kenichiro Fukui's *Einhänder* score moves from the running techno pulse of “Street” to layered breaks in “Factory” and piano over electronics in “Thermosphere.” The orbital score follows that range with original phrases and a common D-minor center. The kick leads the short Gallery and Sprint cues from beat one. The orbital flight and debrief use a wider spacing between notes. [Square Enix soundtrack notes](https://www.jp.square-enix.com/music/en/lineup/item/SQEX-10099.html) · [Soundtrack analysis](https://squareenixmusic.com/reviews/chris/einhander.shtml)

| File | Cue | Bars | Arrangement |
| --- | --- | ---: | --- |
| `orbit-tunnel.mid` | Blackout Relay | 16 | Half-time break, low bass pulses, suspended pads, and the crew theme on electric piano. |
| `orbit-gallery.mid` | Junk Belt Static | 16 | Hard kicks and metallic percussion with a clipped synth hook. The beat switches to broken kicks in the second phrase. |
| `orbit-sprint.mid` | Slipstream Burn | 12 | Four-on-the-floor kick, syncopated resonant bass, and a rising trance hook for the air corridor. |
| `orbit-boss.mid` | Kessler Lock | 16 | Piano leads above driving electronics and a D pedal. The bridge opens to F major before the darker riff returns. |
| `orbit-debrief.mid` | Downlink at Dawn | 8 | Warm electric piano, rim click, and vibraphone share a half-time return to the opening theme. |

**Clear of Orbit** belongs to this soundtrack and marks the victory departure. Its brass phrase resolves into **Downlink at Dawn**.

## Editing the score

- The cues share **144 BPM, 4/4** and open on D minor. The recurring figure is **D–F–E–A**. Quiet cues feel half as fast because the main backbeat lands on beat 3. Busier cues use beats 2 and 4.
- The [Salvage Run arrangements](arrangements.mjs) and [orbital arrangements](orbit-score.mjs) give each bar its harmony, melody, and any reply or fill. A cue can supply its own chord voicings. The [grooves](grooves.mjs) hold the bass, chord, and drum patterns. Position and length are in sixteenths, with step 0 at the downbeat.
- Keep the bass and kick clear first. Set the snare or clap accents, then write a short melody over that groove. Repeat the idea before changing its ending. Give an answer part the space left by the main phrase. [Ableton’s backbeat lesson](https://learningmusic.ableton.com/make-beats/backbeats.html) · [Open Music Theory on phrase forms](https://viva.pressbooks.pub/openmusictheory/chapter/hybrid-phrase-level-forms/)
- Export with separate instrument channels and General MIDI channel 10 for percussion. Mark the start at bar 1 and place `LOOP_END` on the next downbeat after the final complete bar. Without that marker, the player uses the last MIDI event. The browser reads note lengths, velocities, tempo, time signatures, programs, channel volume (CC7), and pan (CC10). Print sustain-pedal or other DAW-specific automation into the notes for the browser.
- Run `npm run music:compose -- orbit-gallery` to recreate one cue or `npm run music:compose` to recreate the whole score. This overwrites the selected files. If you replace a cue by hand, keep the DAW session and use its exported MIDI as that cue’s source.
- The orbital bass uses General MIDI program 88 (Bass + Lead), with a resonant low-pass patch in the game. Junk Belt Static uses program 85 (Charang) for the gritty lead and GM note 56 for a short metallic hit. Use a resonant bass and short decay when choosing DAW patches for these parts.

## Auditioning

Use two passes when writing or revising a groove. Run `npm run music:compose -- --rhythm orbit-gallery` first and open `music/rhythm-drafts/orbit-gallery.mid` in the DAW. The draft keeps the cue's tempo, loop markers, bass, and drums. Check the first two bars, the change to broken kicks, and the return to bar one. In the Sprint, check the eighth-note bass between quarter-note kicks.

Once the pulse is clear, run `npm run music:compose -- orbit-gallery` to export the full cue. Compare the same bars with the lead and chords restored. The Garage plays the complete mix. The draft directory is ignored by Git.

Play the first four bars in the Music Garage, then check the loop at your cockpit level. Test both campaign handoffs into their Gallery, Sprint, and math encounters. The player fades the outgoing cue just before the bar line and brings in the next cue on the downbeat. Garage track selections crossfade as soon as the cue is ready. **Clear of Orbit** starts on the departure beat and plays once in flight. The Garage repeats the two-bar phrase for auditioning. The built-in synth can sound different from a DAW.

A preview rendered by the game can separate a writing issue from a playback issue. If the beat feels muddy, compare the drum and bass parts alone. Check that the melody and reply leave each other space. A full mix should leave room for shield, hit, and math feedback.

## Free MIDI candidates

| Source | Where it might fit | License and files |
| --- | --- | --- |
| HydroGene’s original chiptune pack | Action stages or a boss cue | CC0. The author provides 18 looping tracks and a MIDI archive. [HydroGene](https://hydrogene.itch.io/high-quality-8-bit-musics) |
| Bitcade Free Music Pack Vol. 1 | Battle or boss music with brighter FM textures | CC BY 4.0 with credit. The pack provides WAV and MIDI, including 160 BPM Battle and 170 BPM Boss loops. [Bitcade Audio](https://schniersky.itch.io/bitcade-free-music-pack) |

If a candidate fits an individual scene, check its first bar, loop, and gameplay handoff with the game’s synth. Keep the creator’s license and credit with the files.

The shipped cues are original project assets under the repository’s [GPL-3.0-only license](../LICENSE). The MIDI reader and writer use [midi-file](https://github.com/carter-thaxton/midi-file), which is MIT-licensed.
