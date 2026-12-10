import { bar } from './grooves.mjs';

const voicings = {
  Dm: ['D2', 'A3', 'D4', 'F4'],
  Dm9: ['D2', 'A3', 'C4', 'E4', 'F4'],
  EbOverD: ['D2', 'G3', 'Bb3', 'Eb4', 'D5'],
  Bbmaj7: ['Bb1', 'A3', 'D4', 'F4'],
  Fmaj7: ['F2', 'A3', 'C4', 'E4'],
  Gm9: ['G2', 'Bb3', 'D4', 'F4', 'A4'],
  Cadd9: ['C2', 'G3', 'D4', 'E4'],
  A7: ['A1', 'G3', 'C#4', 'E4'],
  A7b9: ['A1', 'G3', 'C#4', 'E4', 'Bb4'],
};

const relayCall = [[0, 'D4', 3, 92], [6, 'F4', 2, 78], [8, 'E4', 3, 82], [12, 'A4', 3, 90]];
const galleryCall = [[0, 'D4', 2, 112], [3, 'F4', 1, 82], [4, 'E4', 2, 100], [8, 'A4', 2, 111],
  [10, 'G4', 2, 96], [12, 'F4', 1, 91], [14, 'D4', 1, 104]];
const sprintCall = [[0, 'A4', 3, 108], [4, 'D5', 5, 116], [10, 'F5', 2, 96], [12, 'E5', 3, 103]];
const lockCall = [[0, 'D5', 2, 105], [4, 'F5', 2, 94], [6, 'E5', 2, 93], [8, 'A5', 4, 110]];
const orbitBreak = { bass: 'orbitBreak', drums: 'orbitBreak' };
const orbitBreakTurn = { bass: 'orbitTurn', drums: 'orbitBreak' };

export const orbitalScore = {
  'orbit-tunnel': {
    title: 'Blackout Relay', voicings,
    instruments: [4, 95, 87, 11], levels: [100, 79, 94, 72, 81],
    bass: 'relay', chords: 'orbitGlass', drums: 'orbitRelay',
    bars: [
      bar('Dm9', relayCall),
      bar('EbOverD', [], { response: [[4, 'Bb4', 3, 79], [8, 'G4', 6, 74]], fill: 'metal' }),
      bar('Gm9', [[0, 'D5', 6, 88], [8, 'Bb4', 4, 83]], { response: [[13, 'A4', 2, 70]] }),
      bar('A7', [[4, 'E4', 4, 82], [10, 'C#4', 4, 89]], { bass: 'turn' }),

      bar('Dm9', relayCall),
      bar('EbOverD', [[2, 'D5', 8, 87]], { response: [[11, 'G4', 3, 76]] }),
      bar('Bbmaj7', [[0, 'A4', 6, 90], [8, 'F4', 5, 80]], { fill: 'metal' }),
      bar('A7b9', [], { response: [[0, 'G4', 5, 82], [8, 'E4', 4, 74], [14, 'C#4', 2, 81]], bass: 'turn' }),

      bar('Fmaj7', [[0, 'C5', 8, 91], [10, 'A4', 4, 79]], { bass: 'downlink', chords: 'sustain' }),
      bar('Cadd9', [[0, 'G4', 8, 86]], { response: [[10, 'E5', 4, 71]], bass: 'downlink' }),
      bar('Bbmaj7', [[0, 'F4', 6, 84], [8, 'A4', 7, 89]], { chords: 'sustain' }),
      bar('A7', [[4, 'G4', 3, 81], [8, 'E4', 3, 80], [12, 'C#4', 3, 88]]),

      bar('Dm9', relayCall),
      bar('Gm9', [[0, 'Bb4', 5, 91], [8, 'D5', 5, 92]], { response: [[14, 'A4', 2, 74]] }),
      bar('A7b9', [[0, 'E5', 6, 98], [8, 'C#5', 5, 91]], { bass: 'turn' }),
      bar('Dm9', [[0, 'D5', 7, 91]], { response: [[10, 'A4', 3, 69]], chords: 'release' }),
    ],
  },
  'orbit-gallery': {
    title: 'Junk Belt Static', voicings,
    instruments: [84, 7, 87, 62], levels: [101, 80, 106, 65, 103],
    bass: 'chop', chords: 'syncStabs', drums: 'orbitDrive',
    bars: [
      bar('Dm', galleryCall, { fill: 'opening' }),
      bar('EbOverD', [[0, 'D4', 2, 111], [3, 'Eb4', 1, 94], [4, 'G4', 3, 105], [8, 'Bb4', 2, 110]],
        { response: [[11, 'G4', 2, 94], [14, 'Eb4', 1, 83]], fill: 'metal' }),
      bar('Bbmaj7', [[0, 'F4', 2, 109], [3, 'A4', 1, 91], [4, 'Bb4', 3, 108], [8, 'D5', 3, 111], [14, 'A4', 1, 93]]),
      bar('A7b9', [[0, 'G4', 3, 102], [4, 'E4', 2, 98], [8, 'C#4', 4, 110]], { fill: 'orbitRoll', bass: 'orbitTurn' }),

      bar('Dm', galleryCall, orbitBreak),
      bar('EbOverD', [[0, 'D4', 2, 108], [4, 'G4', 3, 104], [8, 'Eb5', 3, 113]],
        { ...orbitBreak, response: [[12, 'Bb4', 1, 94], [14, 'G4', 1, 86]] }),
      bar('Gm9', [[0, 'G4', 3, 101], [4, 'Bb4', 2, 103], [7, 'A4', 2, 96], [10, 'D5', 5, 111]],
        { ...orbitBreak, fill: 'metal' }),
      bar('A7', [[0, 'E5', 4, 112], [6, 'G5', 3, 109], [10, 'C#5', 4, 102]], { fill: 'orbitRoll', bass: 'orbitTurn' }),

      bar('Fmaj7', [[0, 'A5', 4, 110], [6, 'G5', 2, 93], [8, 'E5', 6, 103]], { chords: 'gated', fill: 'opening' }),
      bar('Cadd9', [[0, 'G5', 3, 105], [4, 'E5', 3, 102], [8, 'D5', 6, 97]], { chords: 'gated' }),
      bar('Bbmaj7', [[0, 'F5', 4, 110], [6, 'D5', 2, 93], [8, 'A4', 4, 101]], { response: [[14, 'Bb4', 2, 84]] }),
      bar('A7b9', [[0, 'G5', 3, 111], [4, 'E5', 3, 103], [8, 'C#5', 4, 111]], orbitBreakTurn),

      bar('Dm', galleryCall, { fill: 'metal' }),
      bar('EbOverD', [[0, 'D4', 2, 111], [4, 'Eb4', 2, 94], [7, 'Bb4', 3, 111], [12, 'G4', 3, 103]]),
      bar('A7', [[0, 'E5', 4, 110], [6, 'C#5', 2, 98], [8, 'A4', 4, 106]], orbitBreakTurn),
      bar('Dm', [[0, 'D5', 7, 114], [8, 'A4', 3, 99]], { fill: 'orbitRoll' }),
    ],
  },
  'orbit-sprint': {
    title: 'Slipstream Burn', voicings,
    instruments: [81, 95, 87, 80], levels: [103, 78, 111, 63, 101],
    bass: 'acid', chords: 'gated', drums: 'orbitDrive',
    bars: [
      bar('Dm9', sprintCall, { fill: 'opening' }),
      bar('Bbmaj7', [[0, 'D5', 4, 109], [6, 'A4', 2, 91], [8, 'Bb4', 5, 102]], { response: [[14, 'F5', 2, 82]] }),
      bar('Fmaj7', [[0, 'F5', 4, 108], [6, 'G5', 2, 97], [8, 'A5', 6, 113]]),
      bar('Cadd9', [[0, 'G5', 5, 104], [6, 'E5', 2, 94], [8, 'D5', 6, 106]], { fill: 'orbitRoll' }),

      bar('Dm9', sprintCall),
      bar('Bbmaj7', [[0, 'A5', 5, 112], [6, 'F5', 2, 101], [8, 'D5', 5, 105]], { chords: 'orbitGlass' }),
      bar('Gm9', [[0, 'Bb5', 4, 110], [6, 'A5', 2, 98], [8, 'G5', 6, 107]], { response: [[15, 'D5', 1, 81]] }),
      bar('A7', [[0, 'E5', 4, 106], [6, 'G5', 2, 97], [8, 'C#6', 5, 113]], { bass: 'acidTurn', fill: 'pickup' }),

      bar('Dm9', [[0, 'D6', 5, 114], [6, 'A5', 2, 98], [8, 'F5', 4, 107]], { fill: 'opening' }),
      bar('Gm9', [[0, 'G5', 4, 110], [6, 'F5', 2, 97], [8, 'D5', 4, 104]], { response: [[14, 'Bb4', 2, 84]] }),
      bar('A7b9', [[0, 'E5', 3, 104], [4, 'G5', 3, 108], [8, 'C#6', 5, 114]], { bass: 'acidTurn', fill: 'metal' }),
      bar('Dm', [[0, 'A5', 7, 111], [8, 'F5', 4, 102]], { response: [[14, 'D5', 2, 82]], fill: 'orbitRoll' }),
    ],
  },
  'orbit-boss': {
    title: 'Kessler Lock', voicings,
    instruments: [0, 95, 87, 84], levels: [106, 87, 104, 72, 99],
    bass: 'lock', chords: 'lowBeams', drums: 'orbitLock',
    bars: [
      bar('Dm', lockCall, { response: [[13, 'A3', 2, 93]], fill: 'opening' }),
      bar('EbOverD', [[0, 'Bb5', 3, 106], [4, 'G5', 3, 100], [8, 'Eb5', 5, 100]], { fill: 'metal' }),
      bar('Gm9', [[0, 'D5', 3, 104], [4, 'F5', 3, 96], [8, 'G5', 6, 110]], { response: [[14, 'Bb3', 2, 88]] }),
      bar('A7b9', [[0, 'E5', 4, 103], [8, 'C#5', 5, 110]], { fill: 'orbitRoll', bass: 'orbitTurn' }),

      bar('Dm', lockCall, orbitBreak),
      bar('EbOverD', [[0, 'D5', 3, 103], [4, 'Eb5', 3, 98], [8, 'Bb5', 5, 111]], { response: [[14, 'G4', 2, 89]] }),
      bar('Bbmaj7', [[0, 'A5', 4, 106], [6, 'F5', 2, 93], [8, 'D5', 6, 103]], { fill: 'metal' }),
      bar('A7b9', [[0, 'G5', 4, 108], [6, 'E5', 2, 100], [8, 'C#5', 4, 105]], { fill: 'orbitRoll', bass: 'orbitTurn' }),

      bar('Fmaj7', [[0, 'E5', 6, 107], [8, 'A5', 6, 111]], { chords: 'orbitGlass', response: [[14, 'C5', 2, 84]] }),
      bar('Cadd9', [[0, 'G5', 4, 106], [6, 'E5', 2, 95], [8, 'D5', 6, 102]], { chords: 'orbitGlass', bass: 'acid' }),
      bar('Bbmaj7', [[0, 'F5', 4, 107], [6, 'G5', 2, 97], [8, 'A5', 7, 110]], { chords: 'orbitGlass', bass: 'acid' }),
      bar('A7b9', [[0, 'Bb5', 3, 113], [4, 'G5', 3, 102], [8, 'C#6', 5, 113]], orbitBreakTurn),

      bar('Dm', lockCall, { fill: 'opening' }),
      bar('EbOverD', [[0, 'G5', 4, 110], [6, 'Eb5', 2, 97], [8, 'D5', 6, 105]], { fill: 'metal' }),
      bar('A7b9', [[0, 'E5', 4, 105], [6, 'G5', 2, 99], [8, 'C#5', 6, 110]], { bass: 'orbitTurn' }),
      bar('Dm', [[0, 'D5', 8, 113], [10, 'A4', 4, 98]], { chords: 'release', fill: 'orbitRoll' }),
    ],
  },
  'orbit-debrief': {
    title: 'Downlink at Dawn', voicings,
    instruments: [4, 95, 33, 11], levels: [84, 63, 76, 62, 54],
    bass: 'downlink', chords: 'orbitGlass', drums: 'orbitCoast',
    bars: [
      bar('Dm9', [[0, 'D4', 4, 91], [6, 'F4', 2, 82], [8, 'E4', 3, 79], [12, 'A4', 3, 87]]),
      bar('Bbmaj7', [[0, 'A4', 7, 90], [8, 'F4', 5, 80]], { response: [[14, 'D5', 2, 71]] }),
      bar('Fmaj7', [[0, 'C5', 5, 91], [6, 'E5', 2, 83], [8, 'A4', 6, 89]], { chords: 'sustain' }),
      bar('Cadd9', [[0, 'G4', 6, 85], [8, 'D4', 4, 77]], { response: [[12, 'E5', 3, 71]] }),

      bar('Dm9', [[0, 'D4', 4, 90], [6, 'F4', 2, 81], [8, 'E4', 3, 78], [12, 'A4', 3, 88]]),
      bar('Gm9', [[0, 'Bb4', 7, 89], [8, 'A4', 5, 81]], { response: [[14, 'D5', 2, 71]] }),
      bar('A7', [[0, 'E4', 5, 83], [8, 'C#4', 6, 85]], { chords: 'sustain' }),
      bar('Dm9', [[0, 'D4', 10, 87]], { response: [[10, 'A4', 3, 68]], bass: 'pedal', drums: 'orbitCoastEnd', chords: 'release' }),
    ],
  },
};
