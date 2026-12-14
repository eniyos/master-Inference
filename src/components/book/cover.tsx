"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

const VERTEX_SHADER = `
attribute vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision mediump float;
uniform vec2 u_resolution;
uniform float u_time;
uniform float u_gap;
uniform float u_dot;
uniform float u_amplitude;
uniform float u_floor;
uniform int u_stop_count;
uniform vec3 u_stops[6];

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = smoothstep(0.0, 1.0, fract(p));
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

// Piecewise-linear gradient across evenly spread stops.
vec3 gradientAt(float t) {
  vec3 color = u_stops[0];
  float span = max(float(u_stop_count - 1), 1.0);

  for (int i = 1; i < 6; i++) {
    if (i >= u_stop_count) {
      break;
    }

    float a = float(i - 1) / span;
    float b = float(i) / span;
    color = mix(color, u_stops[i], smoothstep(a, b, t));
  }

  return color;
}

void main() {
  vec2 cell = floor(gl_FragCoord.xy / u_gap);
  vec2 local = fract(gl_FragCoord.xy / u_gap) - 0.5;

  // Two octaves of drifting noise: a broad swell plus finer chop, each
  // sliding in its own direction so the field never loops visibly.
  float swell = vnoise(cell * 0.08 + vec2(u_time * 0.25, u_time * 0.1));
  float chop = vnoise(cell * 0.3 - vec2(u_time * 0.15, u_time * 0.3));
  float wave = swell * 0.7 + chop * 0.3;

  // The wave swells both radius and brightness; resting dots keep a
  // faint floor so the grid never fully disappears.
  float energy = u_floor + (1.0 - u_floor) * pow(wave, 1.6) * u_amplitude +
    (1.0 - u_amplitude) * (1.0 - u_floor) * 0.25;
  float radius = u_dot * 0.5 * (0.55 + 0.45 * wave * u_amplitude +
    0.45 * (1.0 - u_amplitude));

  float d = length(local);
  float aa = 1.0 / u_gap;
  float disc = 1.0 - smoothstep(radius - aa, radius + aa, d);

  // Each dot takes one flat tone from the gradient at its cell center.
  vec3 color = gradientAt(((cell.x + 0.5) * u_gap) / u_resolution.x);

  float alpha = disc * energy;
  gl_FragColor = vec4(color * alpha, alpha);
}
`;

function colorToRgb(cssColor: string): [number, number, number] {
  const c = document.createElement("canvas");
  c.width = 1;
  c.height = 1;
  const ctx = c.getContext("2d");
  if (!ctx) return [0, 0.9, 0.6];
  ctx.fillStyle = cssColor;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [(r ?? 0) / 255, (g ?? 0) / 255, (b ?? 0) / 255];
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function DotMatrixWave({
  amplitude = 0.8,
  className,
  colors,
  dotSize = 0.35,
  floor = 0.08,
  gap = 14,
  speed = 1,
  ...props
}: React.ComponentProps<"canvas"> & {
  amplitude?: number;
  colors?: string[];
  dotSize?: number;
  floor?: number;
  gap?: number;
  speed?: number;
}) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const timeRef = React.useRef(0);
  const lastFrameRef = React.useRef<number | null>(null);
  const stateRef = React.useRef<Record<string, number> | null>(null);
  const colorKey = React.useMemo(() => colors?.join("|") ?? "", [colors]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
    });
    if (!canvas || !gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    const program = gl.createProgram();
    if (!vs || !fs || !program) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return;
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return;
    }

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW
    );

    const aPosition = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(aPosition);
    gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0);

    const uResolution = gl.getUniformLocation(program, "u_resolution");
    const uTime = gl.getUniformLocation(program, "u_time");
    const uGap = gl.getUniformLocation(program, "u_gap");
    const uDot = gl.getUniformLocation(program, "u_dot");
    const uAmplitude = gl.getUniformLocation(program, "u_amplitude");
    const uFloor = gl.getUniformLocation(program, "u_floor");

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const stops =
      colors && colors.length > 0
        ? colors.slice(0, 6).map(colorToRgb)
        : [colorToRgb(getComputedStyle(canvas).color)];
    const stopFloats = new Float32Array(18);
    for (const [idx, [r, g, b]] of stops.entries()) {
      stopFloats[3 * idx] = r;
      stopFloats[3 * idx + 1] = g;
      stopFloats[3 * idx + 2] = b;
    }

    gl.uniform1i(gl.getUniformLocation(program, "u_stop_count"), stops.length);
    gl.uniform3fv(gl.getUniformLocation(program, "u_stops"), stopFloats);

    const target: Record<string, number> = {
      amplitude,
      dotSize,
      floor,
      gap,
      speed,
    };
    stateRef.current ??= { ...target };
    const current = stateRef.current;

    const applyUniforms = (t: number) => {
      for (const key of Object.keys(target)) {
        const cur = current[key] ?? target[key] ?? 0;
        current[key] = cur + ((target[key] ?? 0) - cur) * t;
      }
      gl.uniform1f(uGap, (current.gap ?? gap) * dpr);
      gl.uniform1f(uDot, current.dotSize ?? dotSize);
      gl.uniform1f(uAmplitude, current.amplitude ?? amplitude);
      gl.uniform1f(uFloor, current.floor ?? floor);
    };

    let rafId = 0;
    let isStatic = false;

    const drawStatic = () => {
      applyUniforms(1);
      gl.uniform1f(uTime, 3);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const resize = () => {
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(uResolution, canvas.width, canvas.height);
    };

    const ro = new ResizeObserver(() => {
      resize();
      if (isStatic) drawStatic();
    });
    ro.observe(canvas);
    resize();

    const cleanup = () => {
      ro.disconnect();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };

    const tick = (now: number) => {
      const prev = lastFrameRef.current ?? now;
      lastFrameRef.current = now;
      if (!(canvas.checkVisibility?.() ?? true)) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = (now - prev) / 1000;
      applyUniforms(1 - Math.exp(-dt / 0.12));
      timeRef.current += dt * (current.speed ?? speed);
      gl.uniform1f(uTime, timeRef.current);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      rafId = requestAnimationFrame(tick);
    };

    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      speed === 0
    ) {
      isStatic = true;
      resize();
      drawStatic();
      return cleanup;
    }

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      cleanup();
    };
  }, [amplitude, dotSize, floor, gap, speed, colorKey, colors]);

  return (
    <canvas
      aria-hidden="true"
      className={cn("size-full", className)}
      data-slot="dot-matrix-wave"
      ref={canvasRef}
      {...props}
    />
  );
}

const ORANGE_TINT = "#fdba74";

export function Cover() {
  const [animateWave, setAnimateWave] = React.useState(false);

  React.useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setAnimateWave(!mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);

  return (
    <div
      style={{ background: "#ff6900" }}
      className="relative mx-auto aspect-[2/3] w-full max-w-[15rem] overflow-hidden rounded-md shadow-lg ring-1 ring-black/15"
    >
      {animateWave ? (
        <DotMatrixWave
          className="absolute inset-0 size-full"
          speed={0.16}
          gap={10}
          dotSize={0.26}
          amplitude={0.7}
          floor={0.22}
          colors={[ORANGE_TINT, "#ffffff", ORANGE_TINT]}
        />
      ) : null}
      <div className="relative flex h-full flex-col justify-end p-5 text-white">
        <div>
          <h2 className="text-[2.1rem] leading-[0.92] font-extrabold tracking-[-0.035em] uppercase">
            Master
            <br />
            Inference
          </h2>
          <p className="mt-3 font-mono text-xs leading-snug tracking-[0.08em] text-white/75 uppercase">
            Serving generative
            <br />
            models in production
          </p>
        </div>
      </div>
    </div>
  );
}
