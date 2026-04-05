import type { RootNote, ScaleName } from "./types";

export const ROOT_NOTES: RootNote[] = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
];

export const SCALES: Record<ScaleName, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  pentatonic: [0, 2, 4, 7, 9],
  chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
};

const SEMITONES: Record<RootNote, number> = {
  C: 0,
  "C#": 1,
  D: 2,
  "D#": 3,
  E: 4,
  F: 5,
  "F#": 6,
  G: 7,
  "G#": 8,
  A: 9,
  "A#": 10,
  B: 11,
};

const NOTE_NAMES = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
];

export function clamp01(value: number) {
  return Math.max(0, Math.min(1, value));
}

export function midiToNoteName(midi: number) {
  const rounded = Math.round(midi);
  const octave = Math.floor(rounded / 12) - 1;
  return `${NOTE_NAMES[((rounded % 12) + 12) % 12]}${octave}`;
}

export function noteNameToMidi(note: string) {
  const match = note.match(/^([A-G]#?)(-?\d)$/);
  if (!match) {
    return 60;
  }

  const [, root, octave] = match;
  const index = NOTE_NAMES.indexOf(root);
  return (Number(octave) + 1) * 12 + index;
}

export function buildScalePool(
  root: RootNote,
  scale: ScaleName,
  minOctave: number,
  maxOctave: number,
) {
  const intervals = SCALES[scale];
  const rootSemitone = SEMITONES[root];
  const pool: string[] = [];

  for (let octave = minOctave; octave <= maxOctave; octave += 1) {
    for (const interval of intervals) {
      pool.push(midiToNoteName((octave + 1) * 12 + rootSemitone + interval));
    }
  }

  return pool;
}

export function sampleNote(pool: string[], value: number) {
  const index = Math.round(clamp01(value) * Math.max(pool.length - 1, 0));
  return pool[index] ?? "C4";
}

export function buildChord(
  pool: string[],
  center: number,
  width: number,
  spread = 2,
) {
  if (pool.length === 0) {
    return ["C4", "E4", "G4"];
  }

  const baseIndex = Math.round(clamp01(center) * Math.max(pool.length - 1, 0));
  const indices = [baseIndex - spread, baseIndex, baseIndex + spread + width];
  return indices.map((index) => pool[Math.max(0, Math.min(pool.length - 1, index))]);
}
