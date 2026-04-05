/// <reference lib="webworker" />

import { PALETTES } from "./palettes";
import type { MandelbrotRequest, MandelbrotResponse } from "./types";

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function colorAt(offset: number, paletteName: MandelbrotRequest["palette"]) {
  const palette = PALETTES[paletteName];
  const clamped = Math.max(0, Math.min(1, offset));

  for (let index = 0; index < palette.length - 1; index += 1) {
    const current = palette[index];
    const next = palette[index + 1];

    if (clamped >= current.offset && clamped <= next.offset) {
      const local = (clamped - current.offset) / (next.offset - current.offset || 1);
      return [
        lerp(current.color[0], next.color[0], local),
        lerp(current.color[1], next.color[1], local),
        lerp(current.color[2], next.color[2], local),
      ];
    }
  }

  return palette[palette.length - 1].color;
}

function smoothMandelbrot(x0: number, y0: number, maxIterations: number) {
  let x = 0;
  let y = 0;
  let xx = 0;
  let yy = 0;
  let xy = 0;
  let iteration = 0;

  while (xx + yy <= 4 && iteration < maxIterations) {
    y = xy + xy + y0;
    x = xx - yy + x0;
    xx = x * x;
    yy = y * y;
    xy = x * y;
    iteration += 1;
  }

  if (iteration >= maxIterations) {
    return { inside: true, value: 0 };
  }

  const logZn = Math.log(xx + yy) / 2;
  const nu = Math.log(logZn / Math.log(2)) / Math.log(2);
  const smooth = iteration + 1 - nu;
  return { inside: false, value: smooth / maxIterations };
}

const workerScope = self as DedicatedWorkerGlobalScope;

workerScope.onmessage = (event: MessageEvent<MandelbrotRequest>) => {
  const { id, width, height, view, iterations, palette, dpr } = event.data;
  const renderWidth = Math.max(1, Math.floor(width * dpr));
  const renderHeight = Math.max(1, Math.floor(height * dpr));
  const aspect = renderWidth / renderHeight;
  const pixels = new Uint8ClampedArray(renderWidth * renderHeight * 4);
  const values = new Float32Array(renderWidth * renderHeight);

  for (let y = 0; y < renderHeight; y += 1) {
    for (let x = 0; x < renderWidth; x += 1) {
      const x0 = view.centerX + (x / renderWidth - 0.5) * view.span;
      const y0 = view.centerY + (y / renderHeight - 0.5) * (view.span / aspect);
      const index = y * renderWidth + x;
      const pixelIndex = index * 4;
      const sample = smoothMandelbrot(x0, y0, iterations);
      values[index] = sample.value;

      if (sample.inside) {
        pixels[pixelIndex] = 4;
        pixels[pixelIndex + 1] = 8;
        pixels[pixelIndex + 2] = 14;
        pixels[pixelIndex + 3] = 255;
        continue;
      }

      const accented = Math.pow(Math.max(0, sample.value), 0.78);
      const [r, g, b] = colorAt(accented, palette);
      pixels[pixelIndex] = Math.round(r);
      pixels[pixelIndex + 1] = Math.round(g);
      pixels[pixelIndex + 2] = Math.round(b);
      pixels[pixelIndex + 3] = 255;
    }
  }

  const response: MandelbrotResponse = {
    id,
    width: renderWidth,
    height: renderHeight,
    pixels: pixels.buffer,
    values: values.buffer,
  };

  workerScope.postMessage(response, [response.pixels, response.values]);
};
