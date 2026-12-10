export const BEATS_PER_BAR = 4;
export const STEPS_PER_BEAT = 4;

// Each note gives a starting sixteenth, pitch, length in sixteenths, and velocity.
export function bar(chord, melody = [], parts = {}) { return { chord, melody, ...parts }; }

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
  relay: [[0, 0, 4, 97], [6, 0, 1, 76], [8, 12, 2, 87], [12, 0, 2, 84]],
  chop: [[0, 0, 2, 111], [2, 12, 1, 80], [6, 0, 1.5, 97], [8, 0, 2, 106], [10, 12, 1, 81], [14, 0, 1.5, 91]],
  orbitBreak: [[0, 0, 2.5, 110], [6, 0, 1.5, 96], [8, 0, 1.5, 104], [10, 12, 1.5, 94], [14, 0, 1, 86]],
  orbitTurn: [[0, 0, 2.5, 107], [6, 12, 1.5, 90], [8, 0, 1.5, 103], [10, 7, 1.5, 90], [14, 0, 1, 86], [15, 4, 1, 72]],
  // The Sprint alternates a quarter-note kick with an eighth-note bass upbeat.
  acid: [[2, 0, 1.5, 100], [6, 12, 1.5, 95], [10, 0, 1.5, 102], [14, 7, 1.5, 91]],
  acidTurn: [[2, 0, 1.5, 101], [6, 12, 1.5, 93], [10, 7, 1.5, 96], [14, 0, 1, 95], [15, 4, 1, 71]],
  lock: [[0, 0, 3, 108], [4, 0, 1.5, 90], [6, 12, 1, 79], [8, 0, 3, 104], [12, 0, 2, 96]],
  downlink: [[0, 0, 6, 86], [8, 7, 4, 71], [14, 12, 1, 65]],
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
  orbitGlass: [[0, 10, 62], [12, 3, 50]],
  syncStabs: [[2, 1.5, 87], [6, 1.5, 68], [10, 1.5, 80], [14, 1, 67]],
  gated: [[2, 1.5, 75], [6, 1.5, 65], [10, 1.5, 77], [14, 1.5, 64]],
  lowBeams: [[0, 6, 76], [8, 5, 66]],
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
const COWBELL = 56;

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
  orbitRelay: [
    [0, KICK, 103], [6, KICK, 74], [8, SNARE, 92], [12, KICK, 88],
    [2, HAT, 59], [6, HAT, 46], [10, OPEN_HAT, 51], [14, HAT, 55],
  ],
  orbitDrive: [
    [0, KICK, 117], [4, KICK, 103], [8, KICK, 112], [12, KICK, 104], [4, CLAP, 104], [12, SNARE, 106],
    [2, OPEN_HAT, 74], [6, HAT, 72], [7, HAT, 40], [10, OPEN_HAT, 70], [14, HAT, 69], [15, HAT, 47],
  ],
  orbitBreak: [
    [0, KICK, 113], [4, SNARE, 107], [6, KICK, 89], [8, KICK, 103], [10, KICK, 86], [12, SNARE, 115],
    [2, HAT, 70], [6, OPEN_HAT, 67], [10, HAT, 62], [14, OPEN_HAT, 68], [15, HAT, 43],
  ],
  orbitLock: [
    [0, KICK, 117], [4, KICK, 101], [8, KICK, 111], [12, KICK, 106], [4, SNARE, 100], [12, CLAP, 108],
    [2, HAT, 69], [6, OPEN_HAT, 66], [9, HAT, 43], [10, HAT, 63], [14, OPEN_HAT, 68],
  ],
  orbitCoast: [[0, KICK, 81], [8, STICK, 76], [2, HAT, 50], [10, HAT, 44], [14, HAT, 40]],
  orbitCoastEnd: [[0, KICK, 72], [8, STICK, 61]],
};

export const accents = {
  opening: [[0, CRASH, 81]],
  stick: [[14, STICK, 68]],
  pickup: [[15, SNARE, 76]],
  toms: [[13, MID_TOM, 82], [15, LOW_TOM, 92]],
  metal: [[6, COWBELL, 70], [14, COWBELL, 56]],
  orbitRoll: [[12, MID_TOM, 59], [14, MID_TOM, 56], [15, LOW_TOM, 79]],
};
