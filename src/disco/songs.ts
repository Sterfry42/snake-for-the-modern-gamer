import { getFactionName } from '../factions/factions.js';

export const arrows = ['←', '↓', '↑', '→'];
export interface Step {
  at: number;
  lane: number;
  hold: number;
  star: boolean;
}
export interface Song {
  id: string;
  title: string;
  artist: string;
  bpm: number;
  difficulty: number;
  // Each section is four bars. Melodies are eighth-note offsets from the chord root.
  form: string;
  chords: number[][];
  hooks: string[];
  bass: string;
  // Eight subdivisions per bar: l/d/u/r, capital for a star, dash to sustain.
  moves: string[];
}
export const songs: Song[] = [
  {
    id: 'mamba',
    title: 'Mamba Mia',
    artist: 'ABBAconda',
    bpm: 104,
    difficulty: 2,
    form: 'IAVAVBCABCVB',
    chords: [
      [50, 57, 47, 55],
      [55, 52, 57, 50],
      [47, 54, 55, 57],
    ],
    hooks: ['4.797.4.', 'c.b974.7', '079b.97.'],
    bass: '0..7.0.7',
    moves: ['l...r...', 'l.r.d.u.', 'l-r-u.d.', 'u..dl.R.'],
  },
  {
    id: 'score',
    title: 'Score for Nothing',
    artist: 'Dire Snakes',
    bpm: 128,
    difficulty: 3,
    form: 'IIAAVBBCAAVBBCCABBE',
    chords: [
      [43, 46, 48, 41],
      [46, 41, 43, 43],
      [39, 41, 48, 43],
    ],
    hooks: ['0..73.5.', '7.a.c..a', 'c.fca.7.'],
    bass: '00.7.03.',
    moves: ['l---r---', 'd--.u.D.', 'l.r.l--U', 'u--rd.L.'],
  },
  {
    id: 'dennis',
    title: 'Dennis Freak',
    artist: 'Freak Dennis',
    bpm: 132,
    difficulty: 4,
    form: 'IAVABBCAVABCBABCE',
    chords: [
      [45, 45, 50, 43],
      [53, 52, 45, 45],
      [50, 48, 47, 52],
    ],
    hooks: ['.37.a..7', 'c..a.73.', '7..3.a.c'],
    bass: '0.c.7.3c',
    moves: ['l..r.d..', 'd.lr..u.', 'l..Du.rl', 'r-l.u.Ld'],
  },
  {
    id: 'slither',
    title: "Let's Slither",
    artist: 'Earth, Wind & Fireball',
    bpm: 126,
    difficulty: 4,
    form: 'IAVVBBCAVVBBCABBBE',
    chords: [
      [40, 45, 47, 43],
      [48, 50, 47, 40],
      [45, 43, 42, 47],
    ],
    hooks: ['.7.c.7a.', '7ac.e.c7', 'e.cab.7.'],
    bass: '0.77.c.7',
    moves: ['l.r.d.u.', 'ldr.u.R.', 'u.L.rdU.', 'lrU.d-rL'],
  },
  {
    id: 'anthem',
    title: getFactionName('hearthbound-remnant') + ' National Anthem',
    artist: 'King Bellgrave',
    bpm: 84,
    difficulty: 1,
    form: 'IAB',
    chords: [
      [48, 48, 43, 48],
      [41, 48, 43, 48],
      [48, 41, 43, 48],
    ],
    hooks: ['0.0.7...', '4.5.7.4.', '7.4.0...'],
    bass: '0...7...',
    moves: ['l...r...', 'l...r...', 'l.r.l.r.', 'u---d---'],
  },
  {
    id: 'willie',
    title: 'Steamboat Willie (1928)',
    artist: '',
    bpm: 0,
    difficulty: 5,
    form: '',
    chords: [],
    hooks: [],
    bass: '',
    moves: [],
  },
];
// Original uncut 640x480 print. Cue times are seconds in this specific transfer.
export const screening =
  'https://upload.wikimedia.org/wikipedia/commons/c/cc/003_-_Steamboat_Willie.webm';
export const duration = (s: Song) => (s.bpm ? (s.form.length * 16 * 60) / s.bpm : 465.608);
const reel: [string, number[]][] = [
  ['U', [8.65]],
  ['lrlrdduU', [16.15, 16.8, 17.45, 18.1, 18.7, 19.45, 20.15, 20.75]],
  ['lrudR', [21.4, 22.05, 22.65, 23.35, 26]],
  ['udlrU', [42.5, 43.55, 47.15, 48.55, 54.65]],
  ['dlrD', [56.6, 59.65, 60.35, 61.95]],
  ['llrUdrl', [72.25, 73.25, 74.5, 78.95, 79.7, 80.35, 82.3]],
  ['urDL', [83.3, 87.35, 89.6, 92.1]],
  ['ddurL', [97.35, 105.95, 110.6, 111.55, 113.8]],
  ['udr', [114.85, 118.2, 118.95]],
  ['drlruuD', [123.8, 125.4, 126.1, 126.75, 127.8, 129, 130.2]],
  ['lurluDr', [140.25, 141.85, 142.6, 143.25, 144.95, 151.9, 154.1]],
  ['rdudl', [161.4, 165.9, 167, 168.95, 171.45]],
  ['Udrl', [175.8, 179.5, 181.65, 182.9]],
  ['lruDL', [187.4, 188.3, 188.95, 190.6, 196.4]],
  ['rldduLR', [200.8, 202.85, 204.4, 205.95, 207.85, 213.4, 214.55]],
  ['ruruD', [221.8, 222.85, 226.55, 227.8, 231]],
  ['llrrudL', [238.05, 239.1, 240.1, 240.7, 243.25, 244.25, 249.25]],
  ['udlruDL', [257.15, 258, 260.1, 260.75, 262.4, 263.35, 264.3]],
  ['dr', [267.8, 276.35]],
  ['lrlrDuR', [281, 282.05, 283.5, 284.5, 287.85, 288.5, 291.75]],
  ['rluDruL', [304.8, 305.7, 307, 309.95, 311, 311.9, 319.35]],
  ['dul', [321.55, 326.45, 328.45]],
  ['lldRru', [335.05, 336.8, 337.6, 339.2, 340.7, 341.65]],
  ['lrudL', [346.45, 347.3, 349.3, 351.75, 358.6]],
  ['rLduudR', [361.3, 362.6, 371.65, 372.55, 373.85, 375.6, 377.35]],
  ['drluDrl', [387.85, 390.5, 391.5, 393.2, 394.65, 395.45, 396.45]],
  ['uLrlduD', [401.55, 407.2, 408.15, 409.7, 410.7, 411.7, 418.15]],
  ['ddUrlUr', [421.95, 423.85, 425.65, 432.8, 433.8, 437.25, 438.85]],
  ['lrdulrU', [442.1, 442.75, 443.7, 444.65, 445.6, 448, 449.55]],
];
export function section(s: Song, bar: number) {
  const part = s.form[Math.floor(bar / 4)];
  return part === 'I'
    ? 0
    : part === 'A'
      ? 1
      : part === 'V'
        ? 2
        : part === 'C'
          ? 3
          : part === 'E'
            ? 0
            : 3;
}
export function chart(s: Song): Step[] {
  const notes: Step[] = [];
  function add(key: string, at: number, hold = 0, mirror = false) {
    let lane = 'ldur'.indexOf(key.toLowerCase());
    if (mirror && (lane === 0 || lane === 3)) lane = 3 - lane;
    notes.push({ at, lane, hold, star: key === key.toUpperCase() });
  }
  if (!s.bpm) {
    for (const [pattern, times] of reel) times.forEach((t, i) => add(pattern[i], t));
    return notes;
  }
  const tick = 30 / s.bpm;
  for (let bar = 1; bar < s.form.length * 4; bar++) {
    const part = section(s, bar);
    // A single sustained cadence over the band's final chord.
    const pattern =
      bar === s.form.length * 4 - 1
        ? s.id === 'anthem'
          ? 'u-----..'
          : 'U-----..'
        : s.moves[bar % 4 === 3 && part > 0 ? Math.min(3, part + 1) : part];
    for (let i = 0; i < 8; i++) {
      const key = pattern[i];
      if (key === '.' || key === '-') continue;
      let length = 0;
      while (pattern[i + length + 1] === '-') length++;
      add(key, (bar * 8 + i) * tick, length * tick, bar % 4 === 1 || bar % 4 === 2);
    }
  }
  return notes;
}
