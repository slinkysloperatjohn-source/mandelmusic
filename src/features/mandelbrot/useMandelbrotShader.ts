import { useEffect, useRef, useState } from "react";
import { PALETTES } from "./palettes";
import type { FractalView, PaletteName } from "./types";

const MAX_STOPS = 6;

const VERTEX_SHADER = `
attribute vec2 a_position;
varying vec2 v_uv;

void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;

varying vec2 v_uv;

uniform vec2 u_center;
uniform float u_span;
uniform float u_aspect;
uniform float u_iterations;
uniform float u_paletteOffsets[${MAX_STOPS}];
uniform vec3 u_paletteColors[${MAX_STOPS}];
uniform float u_paletteCount;

vec3 paletteColor(float t) {
  if (t <= u_paletteOffsets[1] || u_paletteCount <= 2.0) {
    float local = (t - u_paletteOffsets[0]) / max(u_paletteOffsets[1] - u_paletteOffsets[0], 0.0001);
    return mix(u_paletteColors[0], u_paletteColors[1], clamp(local, 0.0, 1.0));
  }

  if (t <= u_paletteOffsets[2] || u_paletteCount <= 3.0) {
    float local = (t - u_paletteOffsets[1]) / max(u_paletteOffsets[2] - u_paletteOffsets[1], 0.0001);
    return mix(u_paletteColors[1], u_paletteColors[2], clamp(local, 0.0, 1.0));
  }

  if (t <= u_paletteOffsets[3] || u_paletteCount <= 4.0) {
    float local = (t - u_paletteOffsets[2]) / max(u_paletteOffsets[3] - u_paletteOffsets[2], 0.0001);
    return mix(u_paletteColors[2], u_paletteColors[3], clamp(local, 0.0, 1.0));
  }

  if (t <= u_paletteOffsets[4] || u_paletteCount <= 5.0) {
    float local = (t - u_paletteOffsets[3]) / max(u_paletteOffsets[4] - u_paletteOffsets[3], 0.0001);
    return mix(u_paletteColors[3], u_paletteColors[4], clamp(local, 0.0, 1.0));
  }

  float local = (t - u_paletteOffsets[4]) / max(u_paletteOffsets[5] - u_paletteOffsets[4], 0.0001);
  return mix(u_paletteColors[4], u_paletteColors[5], clamp(local, 0.0, 1.0));
}

void main() {
  vec2 centered = v_uv - vec2(0.5);
  vec2 c = vec2(
    u_center.x + centered.x * u_span,
    u_center.y + centered.y * (u_span / u_aspect)
  );

  vec2 z = vec2(0.0);
  float smoothIteration = 0.0;
  bool escaped = false;

  for (int i = 0; i < 1024; i++) {
    if (float(i) >= u_iterations) {
      break;
    }

    float x = (z.x * z.x - z.y * z.y) + c.x;
    float y = (2.0 * z.x * z.y) + c.y;
    z = vec2(x, y);

    if (dot(z, z) > 4.0) {
      float logZn = log(dot(z, z)) / 2.0;
      float nu = log(logZn / log(2.0)) / log(2.0);
      smoothIteration = (float(i) + 1.0 - nu) / u_iterations;
      escaped = true;
      break;
    }
  }

  if (!escaped) {
    gl_FragColor = vec4(0.016, 0.031, 0.055, 1.0);
    return;
  }

  float accented = pow(max(0.0, smoothIteration), 0.78);
  vec3 color = paletteColor(accented);
  gl_FragColor = vec4(color, 1.0);
}
`;

interface ShaderOptions {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  size: { width: number; height: number };
  view: FractalView;
  iterations: number;
  palette: PaletteName;
}

function createShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) {
    throw new Error("Failed to allocate shader.");
  }

  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader) ?? "Unknown shader compilation error.";
    gl.deleteShader(shader);
    throw new Error(message);
  }

  return shader;
}

function createProgram(gl: WebGLRenderingContext) {
  const vertexShader = createShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  const program = gl.createProgram();

  if (!program) {
    throw new Error("Failed to allocate shader program.");
  }

  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program) ?? "Unknown program link error.";
    gl.deleteProgram(program);
    throw new Error(message);
  }

  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);
  return program;
}

export function useMandelbrotShader({
  canvasRef,
  size,
  view,
  iterations,
  palette,
}: ShaderOptions) {
  const glRef = useRef<WebGLRenderingContext | null>(null);
  const programRef = useRef<WebGLProgram | null>(null);
  const bufferRef = useRef<WebGLBuffer | null>(null);
  const [isSupported, setIsSupported] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !isSupported) {
      return;
    }

    const gl =
      glRef.current ??
      canvas.getContext("webgl", {
        antialias: true,
        preserveDrawingBuffer: true,
        premultipliedAlpha: false,
      });

    if (!gl) {
      setIsSupported(false);
      return;
    }

    glRef.current = gl;

    if (!programRef.current) {
      try {
        const program = createProgram(gl);
        const quad = gl.createBuffer();
        if (!quad) {
          throw new Error("Failed to allocate geometry buffer.");
        }

        gl.bindBuffer(gl.ARRAY_BUFFER, quad);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
          gl.STATIC_DRAW,
        );

        programRef.current = program;
        bufferRef.current = quad;
      } catch (error) {
        console.error(error);
        setIsSupported(false);
        return;
      }
    }

    const program = programRef.current;
    const buffer = bufferRef.current;
    if (!program || !buffer || size.width <= 0 || size.height <= 0) {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const renderWidth = Math.max(1, Math.floor(size.width * dpr));
    const renderHeight = Math.max(1, Math.floor(size.height * dpr));

    if (canvas.width !== renderWidth || canvas.height !== renderHeight) {
      canvas.width = renderWidth;
      canvas.height = renderHeight;
    }

    gl.viewport(0, 0, renderWidth, renderHeight);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);

    const positionLocation = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

    gl.uniform2f(gl.getUniformLocation(program, "u_center"), view.centerX, view.centerY);
    gl.uniform1f(gl.getUniformLocation(program, "u_span"), view.span);
    gl.uniform1f(gl.getUniformLocation(program, "u_aspect"), renderWidth / renderHeight);
    gl.uniform1f(gl.getUniformLocation(program, "u_iterations"), Math.min(iterations, 1024));

    const stops = PALETTES[palette];
    const offsetArray = new Float32Array(MAX_STOPS);
    const colorArray = new Float32Array(MAX_STOPS * 3);

    for (let index = 0; index < MAX_STOPS; index += 1) {
      const stop = stops[Math.min(index, stops.length - 1)];
      offsetArray[index] = stop.offset;
      colorArray[index * 3] = stop.color[0] / 255;
      colorArray[index * 3 + 1] = stop.color[1] / 255;
      colorArray[index * 3 + 2] = stop.color[2] / 255;
    }

    gl.uniform1fv(gl.getUniformLocation(program, "u_paletteOffsets"), offsetArray);
    gl.uniform3fv(gl.getUniformLocation(program, "u_paletteColors"), colorArray);
    gl.uniform1f(gl.getUniformLocation(program, "u_paletteCount"), stops.length);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }, [
    canvasRef,
    isSupported,
    iterations,
    palette,
    size.height,
    size.width,
    view.centerX,
    view.centerY,
    view.span,
  ]);

  useEffect(() => {
    return () => {
      const gl = glRef.current;
      if (!gl) {
        return;
      }

      if (bufferRef.current) {
        gl.deleteBuffer(bufferRef.current);
      }

      if (programRef.current) {
        gl.deleteProgram(programRef.current);
      }
    };
  }, []);

  return { isSupported };
}
