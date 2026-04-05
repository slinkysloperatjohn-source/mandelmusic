import type { PaletteName } from "./types";

export interface PaletteStop {
  offset: number;
  color: [number, number, number];
}

export const PALETTES: Record<PaletteName, PaletteStop[]> = {
  ember: [
    { offset: 0, color: [8, 12, 18] },
    { offset: 0.18, color: [17, 46, 62] },
    { offset: 0.4, color: [34, 109, 120] },
    { offset: 0.66, color: [222, 145, 69] },
    { offset: 0.86, color: [239, 212, 133] },
    { offset: 1, color: [255, 248, 229] },
  ],
  lagoon: [
    { offset: 0, color: [4, 13, 18] },
    { offset: 0.2, color: [7, 56, 76] },
    { offset: 0.44, color: [41, 129, 153] },
    { offset: 0.7, color: [114, 208, 203] },
    { offset: 0.88, color: [197, 248, 225] },
    { offset: 1, color: [247, 253, 246] },
  ],
  aurora: [
    { offset: 0, color: [7, 10, 18] },
    { offset: 0.15, color: [23, 30, 61] },
    { offset: 0.38, color: [35, 99, 140] },
    { offset: 0.62, color: [66, 184, 176] },
    { offset: 0.82, color: [160, 238, 182] },
    { offset: 1, color: [255, 246, 216] },
  ],
  monochrome: [
    { offset: 0, color: [6, 9, 15] },
    { offset: 0.5, color: [87, 109, 124] },
    { offset: 0.82, color: [199, 211, 219] },
    { offset: 1, color: [255, 255, 255] },
  ],
};

export const PALETTE_LABELS: Record<PaletteName, string> = {
  ember: "Ember Flux",
  lagoon: "Lagoon",
  aurora: "Aurora",
  monochrome: "Monochrome",
};

export const DEFAULT_VIEW = {
  centerX: -0.52,
  centerY: 0,
  span: 3.2,
};
