export type PaletteName = "ember" | "lagoon" | "aurora" | "monochrome";

export interface FractalView {
  centerX: number;
  centerY: number;
  span: number;
}

export interface RenderFrame {
  id: number;
  width: number;
  height: number;
  view: FractalView;
  iterations: number;
  palette: PaletteName;
  pixels: Uint8ClampedArray;
  values: Float32Array;
  computedAt: number;
}

export interface MandelbrotRequest {
  id: number;
  width: number;
  height: number;
  view: FractalView;
  iterations: number;
  palette: PaletteName;
  dpr: number;
}

export interface MandelbrotResponse {
  id: number;
  width: number;
  height: number;
  pixels: ArrayBuffer;
  values: ArrayBuffer;
}
