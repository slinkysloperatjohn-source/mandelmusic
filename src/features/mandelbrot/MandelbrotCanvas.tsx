import { useEffect, useMemo, useRef, useState } from "react";
import { useMandelbrotRenderer } from "./useMandelbrotRenderer";
import { useMandelbrotShader } from "./useMandelbrotShader";
import type { FractalView, RenderFrame } from "./types";

interface MandelbrotCanvasProps {
  view: FractalView;
  iterations: number;
  palette: "ember" | "lagoon" | "aurora" | "monochrome";
  onChangeView: (patch: Partial<FractalView>) => void;
  onFrame: (frame: RenderFrame | null) => void;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
}

export function MandelbrotCanvas({
  view,
  iterations,
  palette,
  onChangeView,
  onFrame,
  onCanvasReady,
}: MandelbrotCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const shaderCanvasRef = useRef<HTMLCanvasElement>(null);
  const fallbackCanvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const [cursorMode, setCursorMode] = useState<"idle" | "dragging">("idle");
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const element = containerRef.current;
    if (!element) {
      return;
    }

    const observer = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect;
      if (!next) {
        return;
      }

      setSize({
        width: Math.max(1, Math.floor(next.width)),
        height: Math.max(1, Math.floor(next.height)),
      });
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const { isSupported: shaderSupported } = useMandelbrotShader({
    canvasRef: shaderCanvasRef,
    size,
    view,
    iterations,
    palette,
  });

  const analysisSize = useMemo(() => {
    if (!shaderSupported) {
      return size;
    }

    const targetWidth = Math.max(240, Math.min(720, Math.floor(size.width * 0.72)));
    const aspect = size.height > 0 ? size.width / size.height : 1.6;
    return {
      width: targetWidth,
      height: Math.max(120, Math.floor(targetWidth / Math.max(aspect, 0.5))),
    };
  }, [shaderSupported, size.height, size.width]);

  const { frame, isRendering } = useMandelbrotRenderer({
    view,
    iterations,
    palette,
    size: analysisSize,
    dpr: shaderSupported ? 1 : Math.min(window.devicePixelRatio || 1, 2),
  });

  useEffect(() => {
    onFrame(frame);
  }, [frame, onFrame]);

  useEffect(() => {
    onCanvasReady?.(fallbackCanvasRef.current);
  }, [onCanvasReady]);

  useEffect(() => {
    const canvas = fallbackCanvasRef.current;
    if (!canvas || !frame) {
      return;
    }

    const context = canvas.getContext("2d");
    if (!context) {
      return;
    }

    canvas.width = frame.width;
    canvas.height = frame.height;
    const pixels = Uint8ClampedArray.from(frame.pixels);
    context.putImageData(new ImageData(pixels, frame.width, frame.height), 0, 0);
  }, [frame]);

  const complexScale = useMemo(
    () => view.span / Math.max(size.width, 1),
    [size.width, view.span],
  );

  const translatePoint = (clientX: number, clientY: number) => {
    const container = containerRef.current;
    if (!container) {
      return null;
    }

    const rect = container.getBoundingClientRect();
    const aspect = rect.width / rect.height;
    const relativeX = (clientX - rect.left) / rect.width - 0.5;
    const relativeY = (clientY - rect.top) / rect.height - 0.5;
    return {
      x: view.centerX + relativeX * view.span,
      y: view.centerY + relativeY * (view.span / aspect),
    };
  };

  return (
    <div
      ref={containerRef}
      className={`mandelbrot ${cursorMode === "dragging" ? "is-dragging" : ""}`}
      onPointerDown={(event) => {
        dragRef.current = { x: event.clientX, y: event.clientY };
        setCursorMode("dragging");
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const drag = dragRef.current;
        if (!drag) {
          return;
        }

        const deltaX = (drag.x - event.clientX) * complexScale;
        const rect = event.currentTarget.getBoundingClientRect();
        const deltaY =
          (drag.y - event.clientY) * (view.span / Math.max(rect.height, 1)) * (rect.height / rect.width);
        dragRef.current = { x: event.clientX, y: event.clientY };
        onChangeView({
          centerX: view.centerX + deltaX,
          centerY: view.centerY + deltaY,
        });
      }}
      onPointerUp={(event) => {
        dragRef.current = null;
        setCursorMode("idle");
        event.currentTarget.releasePointerCapture(event.pointerId);
      }}
      onPointerLeave={() => {
        dragRef.current = null;
        setCursorMode("idle");
      }}
      onWheel={(event) => {
        event.preventDefault();
        const anchor = translatePoint(event.clientX, event.clientY);
        if (!anchor) {
          return;
        }

        const factor = event.deltaY < 0 ? 0.85 : 1.18;
        const nextSpan = Math.max(0.00000008, Math.min(4.2, view.span * factor));
        const ratio = nextSpan / view.span;
        onChangeView({
          centerX: anchor.x + (view.centerX - anchor.x) * ratio,
          centerY: anchor.y + (view.centerY - anchor.y) * ratio,
          span: nextSpan,
        });
      }}
    >
      <canvas
        ref={fallbackCanvasRef}
        className="mandelbrot__canvas mandelbrot__canvas--fallback"
      />
      <canvas
        ref={shaderCanvasRef}
        className={`mandelbrot__canvas mandelbrot__canvas--shader ${
          shaderSupported ? "is-visible" : "is-hidden"
        }`}
      />
      <div className="mandelbrot__overlay">
        <div className="mandelbrot__status">
          <span>{isRendering ? "Analyzing view" : "Live view"}</span>
          <span>{shaderSupported ? "WebGL overlay" : "Canvas renderer"}</span>
          <span>{Math.max(1, (3.2 / view.span) * 100).toFixed(0)}x zoom</span>
        </div>
      </div>
    </div>
  );
}
