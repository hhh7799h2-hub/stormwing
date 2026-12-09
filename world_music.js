// Four bars per cue. Read one melody, bass and percussion slot per eighth note.
// Change the chord root at each group of eight. Bass repeats beneath all four.
const rest = null;

export const TRACKS = [
  // Seoul. Two short notes leave the platform, then a fourth vaults over them.
  {
    tempo: 132, root: 52, wave: 'triangle',
    chords: [0, -5, 2, -2],
    steps: [
      4, 7, rest, 12, rest, 9, 7, rest,
      4, 7, rest, 14, 12, rest, 7, 9,
      2, 5, rest, 12, rest, 9, 5, 2,
      7, rest, 10, 9, 5, rest, 2, rest
    ],
    bass: [0, rest, 7, rest, 0, 12, rest, 7],
    accents: [3, 0, 1, 1, 2, 0, 1, 3]
  },
  // Pyongyang. A clipped brass call and a softer triangle answer trade bars
  // over a snare flam on beat four.
  {
    tempo: 138, root: 51, wave: 'mutedBrass', replyWave: 'triangle', noteLength: .66,
    chords: [0, 0, -2, 0],
    steps: [
      7, 7, rest, 3, 6, 7, rest, rest,
      0, rest, 3, 2, rest, 0, -2, rest,
      7, 7, rest, 10, 8, 7, rest, 3,
      5, rest, 2, 0, rest, -2, 0, rest
    ],
    bass: [0, rest, 7, rest, 0, rest, 5, rest],
    accents: [3, 1, 2, 0, 3, 0, 4, 1]
  },
  // Lake Ashi. The upper line rises and falls twice like ripples in the lake.
  {
    tempo: 124, root: 55, wave: 'triangle',
    chords: [0, -3, -5, -2],
    steps: [
      rest, 7, 9, 14, rest, 12, 9, rest,
      rest, 7, 9, 16, 14, rest, 9, 7,
      rest, 4, 7, 12, rest, 9, 7, 4,
      5, rest, 9, 7, 2, rest, rest, 5
    ],
    bass: [0, rest, 12, rest, 7, rest, 4, rest],
    accents: [3, 1, 0, 1, 2, 0, 1, 0]
  },
  // Shanghai. Clipped pairs, chromatic pickups and a late backbeat after dark.
  {
    tempo: 142, root: 51, wave: 'square',
    chords: [0, 0, -5, -2],
    steps: [
      rest, 3, 7, rest, 10, rest, 9, 7,
      rest, 3, 7, 8, 7, rest, rest, 5,
      rest, 5, 7, rest, 12, 10, rest, 7,
      2, 3, rest, 9, 7, 5, rest, 1
    ],
    bass: [0, rest, rest, 7, 10, rest, 7, 1],
    accents: [3, 1, 0, 2, 3, 0, 2, 1]
  },
  // Hạ Long. Rising two-note calls rebound between the limestone stacks.
  {
    tempo: 119, root: 53, wave: 'triangle',
    chords: [0, -5, -3, -5],
    steps: [
      0, 7, rest, rest, 2, 9, rest, rest,
      4, 12, rest, 9, 7, rest, 4, rest,
      0, 7, rest, rest, 4, 12, rest, 9,
      7, rest, 4, 2, 0, rest, rest, 7
    ],
    bass: [0, rest, 7, 12, rest, rest, 7, rest],
    accents: [3, 0, 1, 0, 0, 1, 2, 0]
  },
  // Agra. A mirrored figure circles the garden and folds back to its start.
  {
    tempo: 135, root: 50, wave: 'square',
    chords: [0, 5, 2, -2],
    steps: [
      2, 5, 9, rest, 12, 9, 5, rest,
      9, 5, 2, rest, 0, 2, 5, rest,
      2, 5, 9, rest, 14, 12, 9, 5,
      10, rest, 7, 5, 2, rest, 0, rest
    ],
    bass: [0, 7, rest, 5, 0, rest, 7, rest],
    accents: [3, 0, 1, 2, 3, 1, 0, 2]
  },
  // Neva. A low bell marks the quay; the treble answers in two rising arches.
  {
    tempo: 139, root: 50, wave: 'triangle',
    chords: [0, -5, 3, -2],
    steps: [
      0, 3, 7, rest, 12, 10, 7, rest,
      2, 5, 9, rest, 14, 12, 9, 5,
      3, 7, 10, rest, 15, 14, 10, rest,
      9, 5, rest, 3, 2, rest, 0, rest
    ],
    bass: [0, rest, 7, 12, rest, 7, 3, rest],
    accents: [3, 0, 1, 2, 0, 1, 2, 0]
  },
  // Venice. A swinging three-three-two figure passes from bank to bank.
  {
    tempo: 128, root: 55, wave: 'triangle',
    chords: [0, -3, -5, 2],
    steps: [
      4, rest, 7, 9, rest, 7, 4, 2,
      4, rest, 7, 12, rest, 9, 7, rest,
      7, rest, 9, 12, 14, rest, 12, 9,
      5, rest, 7, 9, rest, 5, 2, rest
    ],
    bass: [0, rest, rest, 7, rest, rest, 4, 7],
    accents: [3, 0, 1, 3, 0, 1, 2, 0]
  },
  // Jökulsárlón. A cold upper-register answer hangs over a widely spaced pulse.
  {
    tempo: 112, root: 54, wave: 'triangle',
    chords: [0, -5, 0, -3],
    steps: [
      12, rest, rest, 14, rest, 7, rest, rest,
      16, rest, 14, rest, 9, rest, rest, 7,
      12, rest, rest, 14, rest, 19, 16, rest,
      14, rest, 9, rest, 7, 4, rest, rest
    ],
    bass: [0, rest, rest, rest, 12, rest, 7, rest],
    accents: [3, 0, 0, 1, 0, 0, 2, 0]
  },
  // New York. An offbeat brass-like jab climbs through a two-bar response.
  {
    tempo: 150, root: 48, wave: 'square',
    chords: [0, -2, 5, 7],
    steps: [
      rest, 7, 7, 10, rest, 12, 10, 7,
      rest, 7, 7, 12, 14, rest, 12, 7,
      rest, 4, 7, 9, rest, 12, 14, 16,
      12, rest, 7, 5, 4, 2, rest, 5
    ],
    bass: [0, rest, 7, 10, 0, rest, 12, 7],
    accents: [3, 1, 2, 0, 3, 1, 2, 1]
  }
];

// Eclipse. The tight minor-second pickup returns against a falling bass line.
export const BOSS_TRACK = {
  tempo: 152, root: 46, wave: 'square',
  chords: [0, -1, -3, -5],
  steps: [
    0, 1, rest, 7, 6, rest, 3, 1,
    0, 1, rest, 7, rest, 10, 7, 6,
    0, 3, rest, 7, 10, 12, rest, 7,
    6, rest, 3, 1, 0, rest, 7, rest
  ],
  bass: [0, 0, rest, 7, 0, 12, rest, 7],
  accents: [3, 0, 2, 3, 3, 1, 2, 1]
};

// Breakwater. Two low sonar knocks and a tritone answer circle in groups of 3–3–2.
export const BREAKWATER_TRACK = {
  tempo: 144, root: 49, wave: 'triangle',
  chords: [0, 0, -2, 1],
  steps: [
    0, rest, 0, 6, rest, 5, 3, rest,
    0, rest, 0, 6, rest, 10, 7, 6,
    0, rest, 0, 7, rest, 6, 3, rest,
    5, rest, 5, 4, rest, 1, 0, rest
  ],
  bass: [0, rest, 7, 0, rest, 6, 0, 12],
  accents: [3, 0, 1, 2, 0, 1, 3, 0]
};

// Umbra Crown. The high octave slips a semitone before falling through a fifth.
export const UMBRA_TRACK = {
  tempo: 158, root: 47, wave: 'square',
  chords: [0, -3, 1, -2],
  steps: [
    12, rest, 11, 7, rest, 2, 3, rest,
    12, rest, 11, 7, 5, rest, 2, 0,
    12, rest, 11, 6, rest, 2, 3, 7,
    10, 7, rest, 5, 3, rest, 1, rest
  ],
  bass: [0, rest, 0, 7, rest, 6, 0, rest],
  accents: [3, 1, 0, 2, 3, 0, 2, 1]
};

// The third core answers that descent one octave up over double kicks.
export const UMBRA_CODA = {
  tempo: 172, root: UMBRA_TRACK.root, wave: 'square',
  chords: UMBRA_TRACK.chords,
  steps: [
    12, 19, 11, 7, 14, 2, 3, 15,
    12, 19, 11, 7, 5, 17, 2, 0,
    12, 19, 11, 6, 14, 2, 3, 7,
    10, 7, 19, 5, 3, 15, 1, rest
  ],
  bass: [0, 0, 12, 7, 0, 6, 12, 7],
  accents: [3, 3, 1, 2, 3, 1, 2, 1]
};
