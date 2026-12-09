import { accents, basslines, BEATS_PER_BAR, comping, drums, STEPS_PER_BEAT } from './grooves.mjs';

export { BEATS_PER_BAR };
export const BPM = 144;

const harmony = {
  Dm: ['D2', 'A3', 'D4', 'F4'],
  Dm7: ['D2', 'A3', 'C4', 'F4'],
  Dm9: ['D2', 'F3', 'C4', 'E4', 'A4'],
  Bb: ['Bb1', 'F3', 'Bb3', 'D4'],
  Bbmaj7: ['Bb1', 'F3', 'A3', 'D4'],
  F: ['F2', 'A3', 'C4', 'F4'],
  Fmaj7: ['F2', 'A3', 'C4', 'E4'],
  Gm7: ['G1', 'F3', 'Bb3', 'D4'],
  C: ['C2', 'G3', 'C4', 'E4'],
  Cadd9: ['C2', 'G3', 'D4', 'E4'],
  A7: ['A1', 'G3', 'C#4', 'E4'],
};

// Each bar pairs its harmony and melody. Melodic notes specify the starting
// sixteenth (0–15), pitch, length in sixteenths, and velocity.
function bar(chord, melody = [], parts = {}) { return { chord, melody, ...parts }; }

const crewTheme = [[0, 'D4', 3, 96], [4, 'F4', 2, 86], [6, 'E4', 2, 76], [8, 'A4', 5, 94]];
const sprintTheme = [[0, 'D5', 2, 111], [2, 'F5', 2, 93], [4, 'E5', 3, 88], [8, 'A5', 5, 110], [14, 'G5', 2, 82]];
const galleryRiff = [[0, 'D4', 3, 107], [4, 'F4', 2, 94], [6, 'A4', 3, 101], [10, 'G4', 2, 88], [12, 'F4', 3, 93]];
const mathCall = [[0, 'D5', 2, 104], [4, 'F5', 2, 89], [6, 'E5', 2, 84], [8, 'A5', 3, 101]];
const bossCall = [[0, 'D4', 5, 115], [6, 'F4', 2, 97], [8, 'E4', 2, 89], [10, 'A4', 5, 111]];
const debriefTheme = [[0, 'D4', 4, 92], [4, 'F4', 2, 81], [6, 'E4', 2, 73], [8, 'A4', 6, 88]];

export const arrangements = {
  bay: {
    title: 'After Hours',
    instruments: [4, 89, 33, 10], levels: [106, 72, 96, 59, 76],
    bass: 'lounge', chords: 'lounge', drums: 'lounge',
    bars: [
      bar('Dm9', crewTheme),
      bar('Bbmaj7', [[0, 'A4', 3, 91], [4, 'F4', 3, 79], [8, 'D4', 5, 87]]),
      bar('Fmaj7', [[0, 'C5', 5, 94], [6, 'A4', 3, 83], [10, 'G4', 2, 76], [12, 'A4', 3, 80]]),
      bar('Cadd9', [[0, 'G4', 6, 85], [8, 'E4', 4, 79]], { response: [[14, 'C5', 2, 72]], fill: 'stick' }),

      bar('Dm9', crewTheme),
      bar('Bbmaj7', [[0, 'Bb4', 4, 96], [6, 'A4', 2, 80], [8, 'F4', 5, 90]]),
      bar('Gm7', [[0, 'G4', 5, 90], [6, 'Bb4', 2, 84], [8, 'D5', 5, 93]]),
      bar('A7', [[0, 'C#5', 5, 97], [8, 'A4', 4, 83]], { bass: 'turn', fill: 'stick' }),

      bar('Fmaj7', [[0, 'A4', 4, 92], [6, 'C5', 3, 90], [10, 'E5', 5, 89]], { chords: 'sustain' }),
      bar('Cadd9', [[0, 'D5', 6, 93], [8, 'G4', 4, 82]], { response: [[13, 'E5', 2, 74]], chords: 'sustain' }),
      bar('Bbmaj7', [[0, 'F4', 4, 88], [4, 'D4', 3, 82], [10, 'A4', 5, 92]]),
      bar('A7', [[0, 'G4', 5, 83], [8, 'E4', 3, 82], [12, 'C#4', 3, 89]], { bass: 'turn' }),

      bar('Dm9', crewTheme),
      bar('Gm7', [[0, 'Bb4', 5, 97], [6, 'A4', 2, 81], [8, 'G4', 5, 88]]),
      bar('A7', [[0, 'E4', 4, 89], [6, 'G4', 2, 80], [8, 'C#5', 7, 95]]),
      bar('Dm9', [[0, 'D5', 8, 88], [10, 'A4', 3, 73]], { bass: 'pedal', chords: 'release', drums: 'breath' }),
    ],
  },
  tunnel: {
    title: 'Ledger in Motion',
    instruments: [11, 89, 38, 4], levels: [92, 63, 90, 62, 68],
    bass: 'pulse', chords: 'sustain', drums: 'tunnel',
    bars: [
      bar('Dm7', [[0, 'D4', 4, 90], [8, 'F4', 3, 82], [12, 'E4', 3, 73]]),
      bar('Dm9', [[0, 'A4', 7, 89]], { response: [[10, 'E5', 2, 59], [14, 'D5', 2, 63]] }),
      bar('Bbmaj7', [[0, 'F4', 5, 90], [8, 'D4', 4, 78]]),
      bar('Cadd9', [], { response: [[4, 'E4', 4, 74], [10, 'G4', 3, 69]] }),

      bar('Dm7', [[0, 'D4', 4, 91], [8, 'F4', 3, 84], [12, 'E4', 3, 76]]),
      bar('Dm9', [[0, 'A4', 7, 93]], { response: [[12, 'C5', 3, 63]] }),
      bar('Gm7', [[0, 'Bb4', 6, 87], [10, 'G4', 4, 81]]),
      bar('A7', [[0, 'E4', 5, 83], [8, 'C#4', 4, 84]], { bass: 'turn' }),

      bar('Dm9', [], { response: [[0, 'D4', 5, 73], [8, 'A4', 3, 63]], bass: 'pedal' }),
      bar('Fmaj7', [[0, 'C5', 8, 88]]),
      bar('Bbmaj7', [], { response: [[0, 'F4', 5, 73], [8, 'D5', 5, 70]] }),
      bar('Cadd9', [[0, 'G4', 6, 87]], { drums: 'breath' }),

      bar('Dm7', [[0, 'D4', 4, 91], [8, 'F4', 3, 83], [12, 'E4', 3, 77]]),
      bar('Gm7', [[0, 'Bb4', 7, 89], [10, 'G4', 4, 80]]),
      bar('A7', [[0, 'E4', 5, 86], [8, 'C#4', 5, 82]], { bass: 'turn' }),
      bar('Dm9', [[0, 'D4', 10, 82]], { bass: 'pedal', chords: 'release', drums: 'breath' }),
    ],
  },
  gallery: {
    title: 'Seizure Shift',
    instruments: [81, 7, 34, 62], levels: [105, 78, 105, 67, 96],
    bass: 'breakbeat', chords: 'stabs', drums: 'breakbeat',
    bars: [
      bar('Dm7', galleryRiff, { fill: 'opening' }),
      bar('Dm7', [[0, 'D4', 3, 104], [4, 'F4', 2, 94], [6, 'A4', 3, 104]], { response: [[10, 'C5', 2, 90], [12, 'A4', 3, 97]] }),
      bar('Bb', [[0, 'Bb4', 3, 104], [4, 'D5', 2, 95], [6, 'F5', 3, 102], [10, 'D5', 2, 89], [12, 'Bb4', 3, 94]]),
      bar('C', [[0, 'C5', 4, 105], [6, 'G4', 2, 92], [8, 'E4', 4, 94]], { bass: 'turn', fill: 'pickup' }),

      bar('Dm7', galleryRiff),
      bar('Dm7', [[0, 'D4', 3, 106], [4, 'F4', 2, 93], [6, 'A4', 3, 104]], { response: [[10, 'C5', 2, 91], [12, 'D5', 3, 98]] }),
      bar('Gm7', [[0, 'G4', 3, 100], [4, 'Bb4', 2, 95], [6, 'D5', 4, 104], [12, 'F5', 3, 96]]),
      bar('A7', [[0, 'E5', 4, 106], [6, 'C#5', 2, 95], [8, 'A4', 4, 100]], { bass: 'turn', fill: 'toms' }),

      bar('F', [[0, 'F5', 6, 109], [8, 'C5', 3, 98], [12, 'A4', 3, 95]], { chords: 'racing', fill: 'opening' }),
      bar('C', [[0, 'E5', 4, 100], [6, 'G5', 3, 106], [10, 'E5', 2, 91], [12, 'C5', 3, 96]], { chords: 'racing' }),
      bar('Bb', [[0, 'D5', 4, 104], [6, 'F5', 4, 109], [12, 'Bb4', 3, 96]]),
      bar('A7', [[0, 'C#5', 6, 109], [8, 'A4', 4, 98]], { bass: 'turn', fill: 'pickup' }),

      bar('Dm7', galleryRiff),
      bar('Bb', [[0, 'F4', 3, 100], [4, 'Bb4', 2, 95], [6, 'D5', 3, 107], [12, 'F5', 3, 102]]),
      bar('A7', [[0, 'E5', 4, 106], [6, 'C#5', 2, 93], [8, 'A4', 4, 104]], { fill: 'toms' }),
      bar('Dm', [[0, 'D5', 8, 112]], { response: [[10, 'A4', 2, 87], [12, 'F4', 2, 89]], chords: 'release', bass: 'turn' }),
    ],
  },
  sprint: {
    title: 'Magnet Run',
    instruments: [80, 90, 39, 81], levels: [111, 84, 106, 62, 100],
    bass: 'offbeat', chords: 'racing', drums: 'house',
    bars: [
      bar('Dm', sprintTheme, { fill: 'opening' }),
      bar('Bb', [[0, 'F5', 3, 103], [4, 'D5', 3, 96], [8, 'Bb4', 4, 100], [14, 'D5', 2, 85]]),
      bar('F', [[0, 'F5', 4, 105], [6, 'A5', 2, 97], [8, 'C6', 5, 108], [14, 'A5', 2, 84]]),
      bar('C', [[0, 'G5', 4, 105], [6, 'E5', 2, 90], [8, 'G5', 4, 102], [14, 'C5', 2, 89]], { fill: 'pickup' }),

      bar('Dm', sprintTheme),
      bar('Bb', [[0, 'F5', 3, 105], [4, 'D5', 3, 95], [8, 'Bb4', 5, 101]], { response: [[14, 'F4', 2, 89]] }),
      bar('Gm7', [[0, 'G5', 4, 106], [6, 'Bb5', 2, 99], [8, 'D6', 5, 110], [14, 'Bb5', 2, 90]]),
      bar('A7', [[0, 'A5', 4, 108], [6, 'G5', 2, 90], [8, 'E5', 4, 98], [14, 'C#5', 2, 96]], { fill: 'pickup' }),

      bar('Dm', sprintTheme, { fill: 'opening' }),
      bar('Bb', [[0, 'F5', 4, 106], [6, 'D5', 2, 96], [8, 'Bb4', 4, 99]], { response: [[14, 'F4', 2, 88]] }),
      bar('A7', [[0, 'E5', 4, 106], [6, 'G5', 2, 90], [8, 'C#6', 5, 107]]),
      bar('Dm', [[0, 'D6', 8, 110], [10, 'A5', 2, 96], [12, 'F5', 2, 87]], { fill: 'toms', chords: 'release' }),
    ],
  },
  fast: {
    title: 'Carry the One',
    instruments: [12, 4, 38, 11], levels: [102, 74, 98, 84, 85],
    bass: 'arcade', chords: 'arcade', drums: 'arcade',
    bars: [
      bar('Dm7', mathCall, { response: [[12, 'F4', 2, 90], [14, 'A4', 2, 95]] }),
      bar('F', [[0, 'C6', 2, 97], [4, 'A5', 2, 92], [8, 'F5', 3, 100]], { response: [[12, 'C5', 2, 87], [14, 'A4', 2, 83]] }),
      bar('Gm7', [[0, 'G5', 2, 99], [4, 'Bb5', 2, 96], [8, 'D6', 3, 105]], { response: [[12, 'D5', 2, 91], [14, 'Bb4', 2, 84]] }),
      bar('C', [[0, 'E5', 3, 97], [8, 'G5', 4, 102]], { response: [[14, 'G4', 2, 85]], fill: 'pickup' }),

      bar('Dm7', mathCall, { response: [[12, 'C5', 2, 93], [14, 'A4', 2, 89]] }),
      bar('F', [], { response: [[0, 'A4', 2, 97], [4, 'C5', 2, 90], [8, 'F5', 4, 104]] }),
      bar('Gm7', [[0, 'D6', 2, 106], [4, 'Bb5', 2, 96], [8, 'G5', 3, 103]], { response: [[12, 'Bb4', 2, 89], [14, 'G4', 2, 88]] }),
      bar('A7', [[0, 'E5', 3, 101], [8, 'C#5', 4, 100]], { bass: 'turn', fill: 'stick' }),

      bar('Dm7', mathCall, { response: [[12, 'D5', 2, 96], [14, 'F5', 2, 90]] }),
      bar('Bbmaj7', [[0, 'Bb5', 2, 102], [4, 'A5', 2, 89], [8, 'F5', 3, 98]], { response: [[12, 'D5', 2, 89]] }),
      bar('A7', [[0, 'A5', 3, 105], [6, 'G5', 2, 92], [8, 'E5', 2, 95], [12, 'C#5', 3, 97]], { fill: 'pickup' }),
      bar('Dm', [[0, 'D5', 8, 103]], { response: [[10, 'A4', 2, 93], [12, 'D5', 2, 95]], bass: 'turn', chords: 'release' }),
    ],
  },
  boss: {
    title: 'Final Notice',
    instruments: [61, 51, 38, 62], levels: [111, 80, 106, 70, 102],
    bass: 'march', chords: 'heavy', drums: 'march',
    bars: [
      bar('Dm', bossCall, { fill: 'opening' }),
      bar('Dm', [[0, 'F4', 5, 102], [8, 'D4', 6, 108]], { response: [[12, 'A3', 2, 86]] }),
      bar('Bb', [[0, 'Bb3', 6, 108], [8, 'D4', 3, 98], [12, 'F4', 4, 107]]),
      bar('A7', [[0, 'E4', 6, 105], [8, 'C#4', 5, 111]], { bass: 'turn', fill: 'toms' }),

      bar('Dm', bossCall),
      bar('Dm', [[0, 'A4', 6, 111], [8, 'F4', 6, 105]]),
      bar('Gm7', [[0, 'G4', 5, 106], [8, 'Bb4', 6, 115]]),
      bar('A7', [[0, 'G4', 5, 101], [6, 'E4', 2, 92], [8, 'C#4', 6, 111]], { bass: 'turn', fill: 'pickup' }),

      bar('Bb', [[0, 'D5', 6, 113], [8, 'F5', 6, 115]], { fill: 'opening' }),
      bar('C', [[0, 'E5', 5, 106], [6, 'G4', 2, 95], [8, 'C5', 6, 103]]),
      bar('Gm7', [[0, 'Bb4', 6, 110], [8, 'G4', 5, 107]], { response: [[14, 'D4', 2, 96]] }),
      bar('A7', [[0, 'A4', 8, 116]], { response: [[10, 'C#5', 4, 103]], fill: 'toms' }),

      bar('Dm', bossCall),
      bar('Bb', [[0, 'F4', 5, 109], [8, 'Bb4', 6, 110]]),
      bar('A7', [[0, 'E5', 5, 114], [8, 'C#5', 6, 111]], { fill: 'toms' }),
      bar('Dm', [[0, 'D5', 9, 114]], { bass: 'turn', chords: 'release' }),
    ],
  },
  victory: {
    title: 'Clear of Orbit',
    instruments: [61, 48, 33, 11], levels: [105, 78, 89, 61, 83],
    bass: 'victory', chords: 'victory', drums: 'victory',
    voicings: { Dm: ['D2', 'F3', 'A3', 'D4'], F: ['F2', 'A3', 'C4', 'F4'] },
    bars: [
      bar('Dm', [[0, 'D5', 3, 108], [4, 'F5', 2, 97], [6, 'E5', 2, 85], [8, 'A5', 4, 109]],
        { response: [[12, 'E5', 2, 81], [14, 'G5', 2, 87]] }),
      bar('F', [[0, 'C6', 5, 112], [6, 'A5', 2, 95], [8, 'F5', 6, 108]],
        { response: [[6, 'C5', 2, 74], [8, 'A4', 6, 82]], bass: 'victoryEnd', chords: 'victoryEnd', drums: 'victoryEnd' }),
    ],
  },
  debrief: {
    title: 'Off the Clock',
    instruments: [4, 89, 33, 11], levels: [101, 57, 91, 63, 59],
    bass: 'debrief', chords: 'debrief', drums: 'debrief',
    voicings: {
      Dm7: ['D2', 'F3', 'A3', 'C4'],
      Fmaj7: ['F2', 'E3', 'A3', 'C4'],
      Gm7: ['G2', 'F3', 'Bb3', 'D4'],
      A7: ['A2', 'E3', 'G3', 'C#4'],
      Dm: ['D2', 'A2', 'F3', 'A3'],
    },
    bars: [
      bar('Dm7', debriefTheme),
      bar('Bbmaj7', [[0, 'F4', 6, 85], [8, 'D4', 4, 77]], { response: [[12, 'A4', 3, 66]] }),
      bar('Fmaj7', [[0, 'C5', 7, 91], [8, 'A4', 5, 83]]),
      bar('Cadd9', [[0, 'G4', 6, 84], [8, 'E4', 5, 78]]),

      bar('Dm7', debriefTheme),
      bar('Gm7', [[0, 'Bb4', 6, 87], [8, 'G4', 4, 80]], { response: [[12, 'D5', 3, 64]] }),
      bar('A7', [[0, 'E4', 6, 82], [8, 'C#4', 6, 76]]),
      bar('Dm', [[0, 'D4', 12, 88]], { bass: 'pedal', chords: 'release', drums: 'debriefEnd' }),
    ],
  },
};

export function arrange(score, parts) {
  const [lead, keys, bass, reply, kit] = parts;
  for (const [index, measure] of score.bars.entries()) {
    const barStart = index * BEATS_PER_BAR;
    const at = step => barStart + step / STEPS_PER_BEAT;
    const [root, ...voicing] = score.voicings?.[measure.chord] ?? harmony[measure.chord];

    for (const [step, pitch, length, velocity] of measure.melody) lead.note(pitch, at(step), length / STEPS_PER_BEAT, velocity);
    for (const [step, pitch, length, velocity] of measure.response ?? []) reply.note(pitch, at(step), length / STEPS_PER_BEAT, velocity);
    for (const [step, interval, length, velocity] of basslines[measure.bass ?? score.bass]) {
      bass.note(root, at(step), length / STEPS_PER_BEAT, velocity, interval);
    }
    for (const [step, length, velocity] of comping[measure.chords ?? score.chords]) {
      voicing.forEach((pitch, voice) => keys.note(pitch, at(step), length / STEPS_PER_BEAT, velocity - (voicing.length - voice - 1) * 4));
    }
    for (const [step, pitch, velocity] of drums[measure.drums ?? score.drums]) kit.note(pitch, at(step), 0.125, velocity);
    if (measure.fill) {
      for (const [step, pitch, velocity] of accents[measure.fill]) kit.note(pitch, at(step), 0.125, velocity);
    }
  }
}
