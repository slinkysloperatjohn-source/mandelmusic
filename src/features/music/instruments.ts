import type { InstrumentPreset } from "./types";

export const INSTRUMENT_LABELS: Record<InstrumentPreset, string> = {
  "glass-synth": "Glass Synth",
  "grand-piano": "Grand Piano",
  "violin-ensemble": "Violin Ensemble",
  "warm-pad": "Warm Pad",
  "mallet-fm": "Mallet FM",
};

export const INSTRUMENT_DESCRIPTIONS: Record<InstrumentPreset, string> = {
  "glass-synth": "The original clear, slightly glassy synth voice.",
  "grand-piano": "A sampled piano with a more natural attack and decay.",
  "violin-ensemble": "A bowed ensemble-style string sound with a soft onset.",
  "warm-pad": "Wide, immersive layers for more ambient fractal passages.",
  "mallet-fm": "A percussive metallic tone for more pointed rhythmic patterns.",
};

export const INSTRUMENT_PRESETS = Object.keys(
  INSTRUMENT_LABELS,
) as InstrumentPreset[];
