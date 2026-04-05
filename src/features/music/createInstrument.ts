import type {
  FMSynth,
  Filter,
  MonoSynth,
  PolySynth,
  Reverb,
  Sampler,
  Synth,
} from "tone";
import type { InstrumentPreset } from "./types";

export type PlayableInstrument =
  | Sampler
  | PolySynth<Synth>
  | PolySynth<MonoSynth>
  | PolySynth<FMSynth>;

type ToneModule = typeof import("tone");

const PIANO_URLS = {
  A0: "A0.mp3",
  C1: "C1.mp3",
  "D#1": "Ds1.mp3",
  "F#1": "Fs1.mp3",
  A1: "A1.mp3",
  C2: "C2.mp3",
  "D#2": "Ds2.mp3",
  "F#2": "Fs2.mp3",
  A2: "A2.mp3",
  C3: "C3.mp3",
  "D#3": "Ds3.mp3",
  "F#3": "Fs3.mp3",
  A3: "A3.mp3",
  C4: "C4.mp3",
  "D#4": "Ds4.mp3",
  "F#4": "Fs4.mp3",
  A4: "A4.mp3",
  C5: "C5.mp3",
  "D#5": "Ds5.mp3",
  "F#5": "Fs5.mp3",
  A5: "A5.mp3",
  C6: "C6.mp3",
  "D#6": "Ds6.mp3",
  "F#6": "Fs6.mp3",
  A6: "A6.mp3",
  C7: "C7.mp3",
  "D#7": "Ds7.mp3",
  "F#7": "Fs7.mp3",
  A7: "A7.mp3",
  C8: "C8.mp3",
};

export async function createInstrument(
  tone: ToneModule,
  preset: InstrumentPreset,
  reverb: Reverb,
  filter: Filter,
) {
  let instrument: PlayableInstrument;

  switch (preset) {
    case "grand-piano":
      instrument = new tone.Sampler({
        baseUrl: "https://tonejs.github.io/audio/salamander/",
        urls: PIANO_URLS,
        release: 1.8,
        curve: "exponential",
      }).connect(reverb);
      await tone.loaded();
      break;
    case "violin-ensemble":
      instrument = new tone.PolySynth(tone.MonoSynth, {
        oscillator: { type: "sawtooth6" },
        envelope: {
          attack: 0.12,
          decay: 0.26,
          sustain: 0.72,
          release: 1.9,
        },
        filter: {
          Q: 2,
          type: "lowpass",
          rolloff: -24,
        },
        filterEnvelope: {
          attack: 0.08,
          decay: 0.4,
          sustain: 0.45,
          release: 1.5,
          baseFrequency: 420,
          octaves: 2.4,
        },
        volume: -10,
      }).connect(reverb);
      break;
    case "warm-pad":
      instrument = new tone.PolySynth(tone.Synth, {
        oscillator: { type: "fatsawtooth" },
        envelope: {
          attack: 0.18,
          decay: 0.6,
          sustain: 0.68,
          release: 2.8,
        },
        volume: -12,
      }).connect(reverb);
      break;
    case "mallet-fm":
      instrument = new tone.PolySynth(tone.FMSynth, {
        harmonicity: 5,
        modulationIndex: 10,
        oscillator: { type: "sine" },
        envelope: {
          attack: 0.002,
          decay: 0.24,
          sustain: 0.02,
          release: 0.9,
        },
        modulation: { type: "square" },
        modulationEnvelope: {
          attack: 0.001,
          decay: 0.18,
          sustain: 0.02,
          release: 0.5,
        },
        volume: -8,
      }).connect(filter);
      break;
    case "glass-synth":
    default:
      instrument = new tone.PolySynth(tone.Synth, {
        oscillator: { type: "triangle4" },
        envelope: {
          attack: 0.01,
          decay: 0.18,
          sustain: 0.26,
          release: 1.8,
        },
        volume: -8,
      }).connect(reverb);
      break;
  }

  return instrument;
}
