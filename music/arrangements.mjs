export const BPM = 144;
export const BEATS_PER_BAR = 4;

// All seven cues open on D minor. The D–F–E–A figure is the crew motif.
const chords = {
  dm: ['D2', 'D3', 'A3', 'C4', 'E4', 'F4'],
  f: ['F2', 'F3', 'A3', 'C4', 'D4', 'G4'],
  g: ['G2', 'G3', 'B3', 'D4', 'E4', 'A4'],
  c: ['C2', 'C3', 'G3', 'B3', 'D4', 'E4'],
  am: ['A2', 'A3', 'E4', 'G4', 'B4', 'C5'],
  em: ['E2', 'E3', 'G3', 'B3', 'D4', 'F4'],
  pedal: ['D2', 'D3', 'F3', 'C4', 'E4', 'G4'],
};

// Each phrase is a bar of pitch, beat position, gate length, and optional accent.
const ground = [
  [['D4', 0, .68, 6], ['F4', .75, .83], ['E4', 1.75, .6, -6], ['A4', 2.5, 1.15, 4]],
  [['G4', .25, 1.23], ['E4', 1.75, .48], ['F4', 2.5, .76], ['D4', 3.5, .35, -8]],
  [['C5', 0, .75], ['A4', 1, .52], ['G4', 1.75, .55], ['E4', 2.5, 1.25, -5]],
  [['F4', .5, 1.45], ['E4', 2.2, .55], ['D4', 3, .72, -8]],
];

const flight = [
  [['D5', 0, .65], ['F5', .75, .54, 6], ['E5', 1.5, .36], ['A5', 2, .75, 4], ['G5', 3, .65]],
  [['E5', .25, .6], ['G5', 1, .69], ['A5', 2, .54], ['D5', 3, .72, -5]],
  [['B4', 0, .45], ['D5', .5, .42], ['G5', 1.25, .69], ['F5', 2.25, .34], ['E5', 2.75, .95]],
  [['C5', 0, .73], ['D5', 1, .49], ['E5', 1.75, .52], ['A4', 2.75, .88]],
];

const pursuit = [
  [['A4', .25, .32], ['D5', .75, .28], ['F5', 1.25, .4, 8], ['E5', 2, .36], ['A5', 2.5, .66], ['G5', 3.5, .22]],
  [['F5', 0, .57], ['D5', .75, .44], ['C5', 1.5, .28], ['D5', 2, .25], ['E5', 2.5, .28], ['F5', 3, .63]],
  [['D5', 0, .41], ['G5', .75, .24], ['A5', 1.25, .41], ['B5', 2, .5], ['A5', 2.75, .42], ['E5', 3.5, .27]],
  [['G5', .25, .52], ['E5', 1, .51], ['D5', 1.75, .42], ['C5', 2.5, .62], ['E5', 3.5, .3]],
];

const warning = [
  [['D4', 0, 1.02, 10], ['F4', 1.25, .38], ['E4', 1.75, .57], ['A4', 2.5, 1.23, 8]],
  [['G4', .75, .68], ['F4', 1.75, .64], ['C4', 2.75, .9, 8]],
  [['E4', .25, .35], ['G4', .75, .3], ['B4', 1.5, .62], ['A4', 2.5, .43], ['F4', 3.25, .49]],
  [['D4', 0, 1.3, 10], ['D5', 1.5, .51], ['C5', 2.25, .41], ['A4', 3, .6]],
];

export const arrangements = {
  bay: {
    title: 'After Hours',
    harmony: ['dm', 'f', 'c', 'g', 'dm', 'am', 'c', 'pedal', 'dm', 'f', 'em', 'g', 'dm', 'f', 'c', 'dm'],
    melody: ground, form: [0, 1, -1, 3, 0, 2, 1, -1, 2, 1, -1, 2, 0, 3, 1, -1],
    instruments: [4, 89, 33, 11], levels: [93, 59, 88, 52, 62],
    lead: 82, bass: 'walk', chords: 'hold', drums: 'half',
  },
  tunnel: {
    title: 'Ledger in Motion',
    harmony: ['dm', 'pedal', 'g', 'c', 'dm', 'f', 'am', 'g', 'dm', 'c', 'em', 'g', 'dm', 'f', 'g', 'pedal'],
    melody: ground, form: [-1, 0, 1, -1, 3, 1, -1, 2, -1, 2, 3, -1, 0, 1, 2, -1],
    instruments: [11, 48, 38, 4], levels: [84, 55, 87, 47, 59],
    lead: 75, bass: 'steps', chords: 'hold', drums: 'half',
  },
  gallery: {
    title: 'Seizure Shift',
    harmony: ['dm', 'f', 'g', 'c', 'dm', 'c', 'g', 'am', 'dm', 'f', 'em', 'g', 'dm', 'pedal', 'c', 'dm'],
    melody: pursuit, form: [0, 1, 2, 3, 0, 3, 2, -1, 1, 0, 3, 2, 0, 1, 3, -1],
    instruments: [81, 7, 34, 62], levels: [88, 71, 95, 55, 85],
    lead: 84, bass: 'sync', chords: 'stabs', drums: 'break',
  },
  sprint: {
    title: 'Magnet Run',
    harmony: ['dm', 'f', 'g', 'c', 'dm', 'pedal', 'g', 'c', 'dm', 'f', 'em', 'dm'],
    melody: flight, form: [0, 1, 2, 3, 0, -1, 2, 1, 0, 3, 2, -1],
    instruments: [80, 51, 39, 81], levels: [87, 61, 93, 53, 89],
    lead: 88, bass: 'drive', chords: 'stabs', drums: 'four',
  },
  fast: {
    title: 'Carry the One',
    harmony: ['dm', 'g', 'f', 'c', 'dm', 'g', 'em', 'c', 'dm', 'f', 'g', 'dm'],
    melody: flight, form: [0, -1, 1, 3, -1, 1, 2, -1, 0, 1, 2, 3],
    instruments: [12, 4, 38, 11], levels: [97, 63, 83, 68, 75],
    lead: 89, bass: 'sync', chords: 'stabs', drums: 'break',
  },
  boss: {
    title: 'Final Notice',
    harmony: ['dm', 'pedal', 'em', 'g', 'dm', 'f', 'g', 'c', 'dm', 'pedal', 'g', 'am', 'dm', 'c', 'em', 'pedal'],
    melody: warning, form: [0, 1, 2, 3, 0, -1, 2, 1, 3, 1, 2, -1, 0, 3, 2, -1],
    instruments: [61, 48, 38, 62], levels: [92, 63, 96, 59, 93],
    lead: 86, bass: 'march', chords: 'hits', drums: 'march',
  },
  debrief: {
    title: 'Off the Clock',
    harmony: ['dm', 'f', 'g', 'dm', 'dm', 'c', 'f', 'dm'],
    melody: ground, form: [0, 3, -1, 1, 0, 2, 3, -1],
    instruments: [4, 89, 33, 46], levels: [92, 67, 83, 58, 45],
    lead: 73, bass: 'walk', chords: 'hold', drums: 'half',
  },
};

const basslines = {
  walk: [[0, 0, 1.19, 84], [1.5, 7, .69, 70], [2.5, 12, .43, 74], [3.25, 7, .56, 68]],
  steps: [[0, 0, .80, 82], [1.25, 0, .39, 68], [2, 7, .23, 74], [2.5, 12, .49, 77], [3.5, 7, .29, 70]],
  sync: [[0, 0, .43, 94], [.75, 12, .28, 72], [1.5, 0, .46, 85], [2.25, 7, .55, 81], [3, 0, .34, 85], [3.75, 12, .16, 73]],
  drive: [[0, 0, .33, 97], [.5, 12, .29, 73], [1, 0, .33, 85], [1.5, 7, .27, 74], [2, 0, .32, 90],
    [2.5, 12, .32, 79], [3, 0, .30, 86], [3.5, 7, .33, 78]],
  march: [[0, 0, .46, 98], [.75, 0, .39, 85], [1.5, 12, .40, 84], [2.5, 7, .48, 95], [3.25, 0, .39, 85]],
};

const voicings = {
  hold: [[.04, 3.7, 59]],
  stabs: [[0, .51, 77], [1.25, .26, 61], [2.5, .49, 73], [3.5, .23, 62]],
  hits: [[0, .59, 81], [1.5, .42, 71], [2.5, .86, 74]],
};

const kits = {
  half: [[36, 0, 83], [36, 1.55, 61], [38, 2, 64], [36, 3.18, 60], [42, .5, 47], [42, 1.43, 42], [42, 2.55, 53], [42, 3.55, 42]],
  break: [[36, 0, 102], [38, 1, 99], [36, 1.71, 80], [36, 2.44, 91], [38, 3, 104], [38, 3.75, 56]],
  four: [[36, 0, 104], [36, 1, 88], [36, 2, 98], [36, 3, 94], [39, 1, 81], [39, 3, 88], [46, 1.54, 69], [46, 3.55, 67]],
  march: [[36, 0, 106], [45, 0, 78], [38, .77, 79], [38, 1.5, 90], [36, 2.48, 92], [41, 2.5, 86], [38, 3.5, 88]],
};

export function arrange(score, parts) {
  const [lead, keys, bass, reply, drums] = parts;
  for (const [bar, chord] of score.harmony.entries()) {
    const [root, low, ...tones] = chords[chord];
    const beat = bar * BEATS_PER_BAR;
    const phrase = score.form[bar];
    const change = bar % 4 === 3;
    for (const [at, shift, length, velocity] of basslines[score.bass]) bass.note(root, beat + at, length, velocity, shift);
    for (const [at, length, velocity] of voicings[score.chords]) {
      for (const [index, pitch] of tones.entries()) keys.note(pitch, beat + at + index * .014, length, velocity - index * 3);
    }
    if (phrase >= 0) {
      for (const [pitch, at, length, accent = 0] of score.melody[phrase]) {
        lead.note(pitch, beat + at, length, score.lead + accent);
      }
    }
    if (phrase === -1 || change) {
      for (const [index, pitch] of [tones[1], tones[3], tones[2], tones[0]].entries()) {
        reply.note(pitch, beat + .38 + index * .7, .38, 68 - (index % 2) * 11, score.chords === 'hold' ? 12 : 0);
      }
    } else if (bar % 2 === 0) {
      reply.note(low, beat + 1.45, .63, 65);
      reply.note(tones[0], beat + 3.3, .41, 57);
    }
    for (const [pitch, at, velocity] of kits[score.drums]) drums.note(pitch, beat + at, .11, velocity);
    if (score.drums === 'four' || score.drums === 'break') {
      for (let step = 0; step < 8; step++) {
        const swing = step % 2 ? .045 : 0;
        drums.note(42, beat + step / 2 + swing, .08, 41 + (step % 2) * 18 + (step % 3) * 3);
      }
    }
    if (change && score.drums !== 'half') {
      drums.note(47, beat + 3.24, .12, 76);
      drums.note(43, beat + 3.70, .12, 81);
    }
  }
}
