export const BEATS_PER_BAR = 4;
export const STEPS_PER_BEAT = 4;

// Bass patterns use sixteenths, semitones above the root, length, and velocity.
export const basslines = {
  lounge: [[0, 0, 5, 95], [6, 7, 2, 73], [8, 12, 3, 83], [13, 7, 2, 74]],
  pulse: [[0, 0, 5, 92], [6, 0, 2, 72], [10, 7, 3, 84]],
  breakbeat: [[0, 0, 3, 106], [6, 0, 2, 91], [8, 12, 3, 97], [11, 0, 2, 87], [14, 7, 2, 81]],
  offbeat: [[2, 0, 2, 107], [6, 0, 2, 97], [10, 12, 2, 101], [14, 0, 2, 94]],
  arcade: [[0, 0, 3, 100], [3, 12, 1, 76], [6, 7, 2, 85], [8, 0, 3, 97], [14, 7, 2, 81]],
  march: [[0, 0, 5, 109], [6, 0, 2, 89], [8, 0, 3, 101], [12, 7, 3, 90]],
  pedal: [[0, 0, 12, 91]],
  debrief: [[0, 0, 7, 91], [8, 7, 5, 69]],
  victory: [[0, 0, 5, 101], [6, 7, 2, 75], [8, 12, 4, 93]],
  victoryEnd: [[0, 0, 7, 99], [8, 0, 6, 91]],
  turn: [[0, 0, 6, 98], [8, 7, 2, 85], [12, 0, 2, 91]],
};

// Chords and drums share the same grid. The snare anchors beats 2 and 4,
// or beat 3 in half time. Bass and kick share their main accents.
export const comping = {
  sustain: [[0, 15, 70]],
  lounge: [[0, 6, 78], [10, 5, 64]],
  stabs: [[2, 2, 83], [8, 2, 75], [14, 2, 69]],
  racing: [[0, 7, 74], [8, 7, 65]],
  arcade: [[2, 2, 76], [6, 2, 66], [10, 2, 74]],
  heavy: [[0, 7, 83], [10, 4, 71]],
  debrief: [[0, 13, 66]],
  release: [[0, 12, 65]],
  victory: [[0, 7, 83], [8, 5, 78]],
  victoryEnd: [[0, 7, 85], [8, 6, 77]],
};

const KICK = 36;
const STICK = 37;
const SNARE = 38;
const CLAP = 39;
const HAT = 42;
const OPEN_HAT = 46;
const LOW_TOM = 41;
const MID_TOM = 45;
const CRASH = 49;

// General MIDI channel 10. Hat accents describe the beat between kicks.
export const drums = {
  lounge: [
    [0, KICK, 91], [6, KICK, 65], [8, STICK, 86], [13, KICK, 62],
    [2, HAT, 56], [4, HAT, 44], [6, HAT, 50], [10, HAT, 66], [12, HAT, 42], [14, HAT, 54],
  ],
  tunnel: [
    [0, KICK, 90], [6, KICK, 66], [8, SNARE, 76], [10, KICK, 72],
    [2, HAT, 52], [6, HAT, 46], [10, HAT, 58], [14, HAT, 47],
  ],
  breakbeat: [
    [0, KICK, 111], [4, SNARE, 107], [6, KICK, 91], [8, KICK, 105], [11, KICK, 89], [12, SNARE, 112],
    [0, HAT, 67], [2, HAT, 52], [4, HAT, 58], [6, HAT, 66], [8, HAT, 69], [10, HAT, 48], [14, OPEN_HAT, 55],
  ],
  house: [
    [0, KICK, 113], [4, KICK, 104], [8, KICK, 109], [12, KICK, 103], [4, CLAP, 98], [12, CLAP, 105],
    [2, OPEN_HAT, 66], [6, HAT, 72], [10, OPEN_HAT, 70], [14, HAT, 63],
  ],
  arcade: [
    [0, KICK, 100], [4, STICK, 96], [6, KICK, 82], [8, KICK, 96], [12, SNARE, 87],
    [2, HAT, 61], [6, HAT, 50], [10, HAT, 62], [14, HAT, 55],
  ],
  march: [
    [0, KICK, 116], [0, LOW_TOM, 87], [4, SNARE, 102], [6, KICK, 87], [8, KICK, 108], [12, SNARE, 111],
    [2, HAT, 61], [6, HAT, 56], [10, HAT, 65], [14, HAT, 54],
  ],
  debrief: [[0, KICK, 70], [4, HAT, 40], [8, STICK, 69], [12, HAT, 34]],
  debriefEnd: [[0, KICK, 64]],
  victory: [[0, KICK, 98], [0, CRASH, 63], [4, SNARE, 92], [8, KICK, 91], [12, SNARE, 86],
    [2, HAT, 51], [6, HAT, 58], [10, HAT, 52], [14, HAT, 44]],
  victoryEnd: [[0, KICK, 93], [4, SNARE, 89], [8, KICK, 95], [8, CRASH, 61],
    [2, HAT, 50], [6, HAT, 48]],
  breath: [[0, KICK, 84], [8, STICK, 71]],
};

export const accents = {
  opening: [[0, CRASH, 81]],
  stick: [[14, STICK, 68]],
  pickup: [[15, SNARE, 76]],
  toms: [[13, MID_TOM, 82], [15, LOW_TOM, 92]],
};
