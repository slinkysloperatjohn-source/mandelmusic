import { useEffect, useMemo, useRef, useState } from "react";
import type { MandelbrotResponse, RenderFrame } from "./types";

interface RendererOptions {
  view: {
    centerX: number;
    centerY: number;
    span: number;
  };
  iterations: number;
  palette: "ember" | "lagoon" | "aurora" | "monochrome";
  size: { width: number; height: number };
  dpr?: number;
}

interface RendererState {
  frame: RenderFrame | null;
  isRendering: boolean;
}

export function useMandelbrotRenderer(options: RendererOptions) {
  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);
  const [state, setState] = useState<RendererState>({
    frame: null,
    isRendering: true,
  });

  useEffect(() => {
    workerRef.current = new Worker(new URL("./mandelbrot.worker.ts", import.meta.url), {
      type: "module",
    });

    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const worker = workerRef.current;
    if (!worker || options.size.width === 0 || options.size.height === 0) {
      return;
    }

    const id = requestIdRef.current + 1;
    requestIdRef.current = id;
    setState((current) => ({ ...current, isRendering: true }));

    worker.onmessage = (event: MessageEvent<MandelbrotResponse>) => {
      if (event.data.id !== requestIdRef.current) {
        return;
      }

      const pixels = new Uint8ClampedArray(event.data.pixels);
      const values = new Float32Array(event.data.values);

      setState({
        isRendering: false,
        frame: {
          id: event.data.id,
          width: event.data.width,
          height: event.data.height,
          view: options.view,
          iterations: options.iterations,
          palette: options.palette,
          pixels,
          values,
          computedAt: Date.now(),
        },
      });
    };

    worker.postMessage({
      id,
      width: options.size.width,
      height: options.size.height,
      view: options.view,
      iterations: options.iterations,
      palette: options.palette,
      dpr: options.dpr ?? 1,
    });
  }, [
    options.dpr,
    options.iterations,
    options.palette,
    options.size.height,
    options.size.width,
    options.view.centerX,
    options.view.centerY,
    options.view.span,
  ]);

  return useMemo(() => state, [state]);
}
