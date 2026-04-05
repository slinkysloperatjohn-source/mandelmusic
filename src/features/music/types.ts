import type { RenderFrame } from "../mandelbrot/types";

export type MusicMode =
  | "melody"
  | "chord"
  | "ambient"
  | "arpeggio"
  | "experimental";

export type ScaleName =
  | "major"
  | "minor"
  | "dorian"
  | "phrygian"
  | "lydian"
  | "mixolydian"
  | "pentatonic"
  | "chromatic";

export type RootNote =
  | "C"
  | "C#"
  | "D"
  | "D#"
  | "E"
  | "F"
  | "F#"
  | "G"
  | "G#"
  | "A"
  | "A#"
  | "B";

export type InstrumentPreset =
  | "glass-synth"
  | "grand-piano"
  | "violin-ensemble"
  | "warm-pad"
  | "mallet-fm";

export interface MusicSettings {
  mode: MusicMode;
  instrument: InstrumentPreset;
  root: RootNote;
  scale: ScaleName;
  bpm: number;
  quantization: number;
  noteLength: number;
  density: number;
  minOctave: number;
  maxOctave: number;
  loop: boolean;
}

export interface ColumnAnalysis {
  mean: number;
  variance: number;
  energy: number;
  density: number;
}

export interface RowAnalysis {
  mean: number;
  variance: number;
  energy: number;
}

export interface FrameAnalysis {
  frame: RenderFrame;
  brightness: number;
  contrast: number;
  complexity: number;
  symmetry: number;
  density: number;
  columns: ColumnAnalysis[];
  rows: RowAnalysis[];
}

export interface SequenceEvent {
  timeBeats: number;
  durationBeats: number;
  notes: string[];
  velocity: number;
  emphasis: number;
}

export interface MusicSequence {
  mode: MusicMode;
  bpm: number;
  totalBeats: number;
  events: SequenceEvent[];
  sourceMetrics: Pick<
    FrameAnalysis,
    "brightness" | "contrast" | "complexity" | "symmetry" | "density"
  >;
}
