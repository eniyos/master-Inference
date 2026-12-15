"use client";

import * as React from "react";
import {
  BAYER_8X8,
  PAPER_FALLBACK,
  WAVE_INK,
  parseCssColor,
  type FooterWavePalette,
  type Rgb,
} from "@/lib/footer-wave";

export type AuraMode = "footer" | "header";

/** Dither cell in CSS px: one cell is `PIXEL_SIZE * dpr` device pixels. */
const PIXEL_SIZE = 2;
const DPR_CLAMP = 1.5;
/** Palette steps the field quantises into before the threshold. */
const COLOR_NUM = 4.3;
const STEP_SIZE = 1 / (COLOR_NUM - 1);

const VERT_SRC = `
  attribute vec2 aPos;
  void main() {
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`;

/**
 * Ambient dithered FBM aura, faded by amplitude rather than by a veil: the wave
 * field itself thins to nothing across the canvas, so the dither dots stop one
 * at a time and no edge survives at the canvas boundary.
 */
const FRAG_SRC = `
  precision highp float;

  uniform vec2 uResolution;
  uniform float uPixelSize;
  uniform float uTime;
  uniform float uIsFooter;
  uniform float uIsDark;
  uniform vec3 uBgColor;
  uniform vec3 uWaveColor;
  uniform vec2 uMousePos;
  uniform float uMouseStrength;
  uniform sampler2D uBayerTex;

  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  // Classic 2D Perlin noise (Ashima Arts).
  float cnoise(vec2 P) {
    vec4 Pi = floor(P.xyxy) + vec4(0.0, 0.0, 1.0, 1.0);
    vec4 Pf = fract(P.xyxy) - vec4(0.0, 0.0, 1.0, 1.0);
    Pi = mod289(Pi);
    vec4 ix = Pi.xzxz;
    vec4 iy = Pi.yyww;
    vec4 fx = Pf.xzxz;
    vec4 fy = Pf.yyww;
    vec4 i = permute(permute(ix) + iy);
    vec4 gx = fract(i * (1.0 / 41.0)) * 2.0 - 1.0;
    vec4 gy = abs(gx) - 0.5;
    vec4 tx = floor(gx + 0.5);
    gx = gx - tx;
    vec2 g00 = vec2(gx.x, gy.x);
    vec2 g10 = vec2(gx.y, gy.y);
    vec2 g01 = vec2(gx.z, gy.z);
    vec2 g11 = vec2(gx.w, gy.w);
    vec4 norm = taylorInvSqrt(vec4(dot(g00, g00), dot(g01, g01), dot(g10, g10), dot(g11, g11)));
    g00 *= norm.x;
    g01 *= norm.y;
    g10 *= norm.z;
    g11 *= norm.w;
    float n00 = dot(g00, vec2(fx.x, fy.x));
    float n10 = dot(g10, vec2(fx.y, fy.y));
    float n01 = dot(g01, vec2(fx.z, fy.z));
    float n11 = dot(g11, vec2(fx.w, fy.w));
    vec2 fadeXY = Pf.xy * Pf.xy * Pf.xy * (Pf.xy * (Pf.xy * 6.0 - 15.0) + 10.0);
    vec2 nX = mix(vec2(n00, n01), vec2(n10, n11), fadeXY.x);
    return 2.3 * mix(nX.x, nX.y, fadeXY.y);
  }

  // Domain-warped 4-octave ridged FBM.
  float fbm(vec2 p) {
    float amp = 0.5;
    float sum = 0.0;
    for (int i = 0; i < 4; i++) {
      sum += amp * abs(cnoise(p));
      p *= 2.3;
      amp *= 0.44;
    }
    return sum;
  }

  float pattern(vec2 p) {
    return fbm(p + fbm(p - uTime * 0.03));
  }

  void main() {
    vec2 rawUV = gl_FragCoord.xy / uResolution.xy;
    vec2 pixelCoord = floor(gl_FragCoord.xy / uPixelSize) * uPixelSize;
    vec2 uv = (pixelCoord / uResolution.xy) - 0.5;
    uv.x *= uResolution.x / uResolution.y;

    float fRaw = pattern(uv * 2.3);

    vec2 mouseNDC = (uMousePos / uResolution.xy - 0.5) * vec2(1.0, -1.0);
    mouseNDC.x *= uResolution.x / uResolution.y;
    float cursorDist = distance(uv, mouseNDC);
    fRaw -= 0.28 * uMouseStrength * (1.0 - smoothstep(0.0, 0.34, cursorDist));

    float bayer = texture2D(uBayerTex, (pixelCoord / uPixelSize) / 8.0).r;
    float fadeAxis = mix(rawUV.y, 1.0 - rawUV.y, step(0.5, uIsFooter));
    float yEnv = uIsDark > 0.5
      ? pow(smoothstep(0.05, 0.98, fadeAxis), 1.65)
      : pow(smoothstep(0.06, 0.98, fadeAxis), 1.65);
    float f = fRaw * yEnv;
    float q;
    float a;
    vec3 col;

    if (uIsDark > 0.5) {
      q = clamp(f * 0.92 + (bayer - 0.36) * ${STEP_SIZE.toFixed(8)} - 0.16, 0.0, 1.0);
      q = floor(q * (${COLOR_NUM.toFixed(2)} - 1.0) + 0.5) / (${COLOR_NUM.toFixed(2)} - 1.0);
      vec3 mutedWave = mix(uBgColor, uWaveColor, 0.42);
      col = mix(uBgColor, mutedWave, q);
      a = smoothstep(0.02, 0.36, q) * smoothstep(0.02, 0.25, yEnv);
    } else {
      q = clamp((f - 0.14) * 0.94 + (bayer - 0.36) * ${STEP_SIZE.toFixed(8)}, 0.0, 1.0);
      q = floor(q * (${COLOR_NUM.toFixed(2)} - 1.0) + 0.5) / (${COLOR_NUM.toFixed(2)} - 1.0);
      vec3 softTint = mix(uBgColor, uWaveColor * vec3(0.82, 0.68, 0.62), 0.36);
      vec3 deepTint = mix(uBgColor, uWaveColor * vec3(0.70, 0.52, 0.46), 0.46);
      col = q < 0.72
        ? mix(uBgColor, softTint, clamp(q * 1.10, 0.0, 1.0))
        : mix(softTint, deepTint, (q - 0.72) / 0.28);
      a = step(0.18, q) * smoothstep(0.02, 0.25, yEnv) * 0.42;
    }

    gl_FragColor = vec4(col * a, a);
  }
`;

interface Frame {
  elapsed: number;
  dpr: number;
  palette: FooterWavePalette;
  mouseX: number;
  mouseY: number;
  mouseStrength: number;
}

interface AuraRenderer {
  mode: AuraMode;
  resize(width: number, height: number, dpr: number): void;
  draw(frame: Frame): void;
  dispose(): void;
  rebuild?(): boolean;
}

const clampDpr = () => Math.min(window.devicePixelRatio || 1, DPR_CLAMP);

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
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

function createWebglRenderer(
  canvas: HTMLCanvasElement,
  gl: WebGLRenderingContext,
  mode: AuraMode
): AuraRenderer | null {
  const buffer = gl.createBuffer();
  const bayerTexture = gl.createTexture();
  let program: WebGLProgram | null = null;
  let uniformLocations: Record<string, WebGLUniformLocation | null> = {};

  const prepare = () => {
    const vertex = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fragment = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    const linked = gl.createProgram();
    if (!vertex || !fragment || !linked) return false;
    gl.attachShader(linked, vertex);
    gl.attachShader(linked, fragment);
    gl.linkProgram(linked);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(linked, gl.LINK_STATUS)) {
      gl.deleteProgram(linked);
      return false;
    }
    program = linked;
    gl.useProgram(linked);

    const aPos = gl.getAttribLocation(linked, "aPos");
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );
    if (aPos >= 0) {
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    }

    gl.bindTexture(gl.TEXTURE_2D, bayerTexture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.LUMINANCE,
      8,
      8,
      0,
      gl.LUMINANCE,
      gl.UNSIGNED_BYTE,
      new Uint8Array(BAYER_8X8)
    );

    uniformLocations = {
      resolution: gl.getUniformLocation(linked, "uResolution"),
      pixelSize: gl.getUniformLocation(linked, "uPixelSize"),
      time: gl.getUniformLocation(linked, "uTime"),
      isFooter: gl.getUniformLocation(linked, "uIsFooter"),
      isDark: gl.getUniformLocation(linked, "uIsDark"),
      bgColor: gl.getUniformLocation(linked, "uBgColor"),
      waveColor: gl.getUniformLocation(linked, "uWaveColor"),
      mousePos: gl.getUniformLocation(linked, "uMousePos"),
      mouseStrength: gl.getUniformLocation(linked, "uMouseStrength"),
      bayer: gl.getUniformLocation(linked, "uBayerTex"),
    };
    gl.uniform1f(uniformLocations.isFooter, mode === "footer" ? 1 : 0);
    return true;
  };

  if (!prepare()) return null;

  return {
    mode,
    resize(width, height, dpr) {
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    rebuild: prepare,
    draw(frame) {
      if (!program) return;
      const at = uniformLocations;
      gl.useProgram(program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, bayerTexture);
      gl.uniform1i(at.bayer, 0);
      gl.uniform2f(at.resolution, canvas.width, canvas.height);
      gl.uniform1f(at.pixelSize, PIXEL_SIZE * frame.dpr);
      gl.uniform1f(at.time, frame.elapsed);
      gl.uniform1f(at.isDark, frame.palette.isDark ? 1 : 0);
      gl.uniform3f(at.bgColor, frame.palette.paper[0], frame.palette.paper[1], frame.palette.paper[2]);
      gl.uniform3f(at.waveColor, frame.palette.wave[0], frame.palette.wave[1], frame.palette.wave[2]);
      gl.uniform2f(at.mousePos, frame.mouseX * frame.dpr, frame.mouseY * frame.dpr);
      gl.uniform1f(at.mouseStrength, frame.mouseStrength);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() {
      gl.deleteTexture(bayerTexture);
      gl.deleteBuffer(buffer);
      if (program) gl.deleteProgram(program);
      program = null;
    },
  };
}

/** Canvas 2D fallback: the same muted palette and ramp, dithered on the CPU. */
function createCanvasRenderer(
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
  mode: AuraMode
): AuraRenderer {
  const scale = 3;
  let width = 1;
  let height = 1;
  let image: ImageData | null = null;

  const ramp = (v: number, isDark: boolean) => {
    const env = Math.pow(smoothstep(isDark ? 0.05 : 0.06, 0.98, v), 1.65);
    return env;
  };

  return {
    mode,
    resize(nextWidth, nextHeight) {
      width = Math.max(1, Math.floor(nextWidth / scale));
      height = Math.max(1, Math.floor(nextHeight / scale));
      canvas.width = width;
      canvas.height = height;
      image = context.createImageData(width, height);
    },
    draw(frame) {
      if (!image) return;
      const data = image.data;
      const paper = frame.palette.paper;
      const wave = frame.palette.wave;
      const stepSize = STEP_SIZE;
      const t = frame.elapsed;
      const tint = (weights: readonly number[], amount: number): Rgb => [
        paper[0] + (wave[0] * weights[0] - paper[0]) * amount,
        paper[1] + (wave[1] * weights[1] - paper[1]) * amount,
        paper[2] + (wave[2] * weights[2] - paper[2]) * amount,
      ];
      const mix = (from: Rgb, to: Rgb, k: number): Rgb => [
        from[0] + (to[0] - from[0]) * k,
        from[1] + (to[1] - from[1]) * k,
        from[2] + (to[2] - from[2]) * k,
      ];
      const softTint = tint([0.82, 0.68, 0.62], 0.36);
      const deepTint = tint([0.7, 0.52, 0.46], 0.46);

      for (let y = 0; y < height; y += 1) {
        const rawV = 1 - y / Math.max(1, height - 1);
        const axis = mode === "footer" ? rawV : 1 - rawV;
        const yEnv = ramp(axis, frame.palette.isDark);
        for (let x = 0; x < width; x += 1) {
          const u = x / Math.max(1, width - 1) - 0.5;
          const v = y / Math.max(1, height - 1) - 0.5;
          const field =
            Math.abs(Math.sin(u * 3.1 + t * 0.21) * Math.cos(v * 4.3 - t * 0.14)) * 0.55 +
            Math.abs(Math.sin((u + v) * 2.7 - t * 0.09)) * 0.34;
          const f = field * yEnv;
          const bayer = BAYER_8X8[(y % 8) * 8 + (x % 8)] / 255;
          let r: number, g: number, b: number, a: number;
          if (frame.palette.isDark) {
            let q = clamp01(f * 0.92 + (bayer - 0.36) * stepSize - 0.16);
            q = Math.floor(q * (COLOR_NUM - 1) + 0.5) / (COLOR_NUM - 1);
            // mix(bg, mix(bg, wave, 0.42), q), per channel
            r = paper[0] + (wave[0] - paper[0]) * 0.42 * q;
            g = paper[1] + (wave[1] - paper[1]) * 0.42 * q;
            b = paper[2] + (wave[2] - paper[2]) * 0.42 * q;
            a = smoothstep(0.02, 0.36, q) * smoothstep(0.02, 0.25, yEnv);
          } else {
            let q = clamp01((f - 0.14) * 0.94 + (bayer - 0.36) * stepSize);
            q = Math.floor(q * (COLOR_NUM - 1) + 0.5) / (COLOR_NUM - 1);
            const col =
              q < 0.72
                ? mix(paper, softTint, clamp01(q * 1.1))
                : mix(softTint, deepTint, (q - 0.72) / 0.28);
            r = col[0];
            g = col[1];
            b = col[2];
            a = (q >= 0.18 ? 1 : 0) * smoothstep(0.02, 0.25, yEnv) * 0.42;
          }
          const index = (y * width + x) * 4;
          data[index] = Math.round(clamp01(r) * a * 255);
          data[index + 1] = Math.round(clamp01(g) * a * 255);
          data[index + 2] = Math.round(clamp01(b) * a * 255);
          data[index + 3] = Math.round(clamp01(a) * 255);
        }
      }
      context.putImageData(image, 0, 0);
    },
    dispose() {},
  };
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

function smoothstep(edge0: number, edge1: number, value: number) {
  const t = clamp01((value - edge0) / Math.max(1e-6, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** Resolve one CSS custom property to sRGB channels through the browser's parser. */
function resolveToken(token: string, fallback: Rgb): Rgb {
  const probe = document.createElement("span");
  probe.style.color = `var(${token})`;
  probe.style.position = "absolute";
  probe.style.visibility = "hidden";
  probe.style.pointerEvents = "none";
  document.body.appendChild(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return parseCssColor(value) ?? fallback;
}

const readTheme = () => document.documentElement.classList.contains("dark");

function readPalette(): FooterWavePalette {
  const isDark = readTheme();
  return {
    isDark,
    paper: resolveToken("--background", isDark ? PAPER_FALLBACK.dark : PAPER_FALLBACK.light),
    wave: WAVE_INK,
  };
}

export function FooterWaveBanner({ mode = "footer" }: { mode?: AuraMode }) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      powerPreference: "low-power",
    }) as WebGLRenderingContext | null;
    const context2d = gl ? null : canvas.getContext("2d");
    if (!gl && !context2d) return;

    let renderer: AuraRenderer | null = gl
      ? createWebglRenderer(canvas, gl, mode)
      : context2d
        ? createCanvasRenderer(canvas, context2d, mode)
        : null;
    if (!renderer) return;

    let palette = readPalette();
    let dpr = clampDpr();
    let elapsed = 0;
    let startedAt = 0;
    let lastFrame = 0;
    let raf = 0;
    let ready = false;
    const pointer = { x: 0, y: 0, strength: 0, targetX: 0, targetY: 0, targetStrength: 0 };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const size = () => {
      const rect = container.getBoundingClientRect();
      dpr = clampDpr();
      renderer?.resize(rect.width, rect.height, dpr);
      return rect;
    };

    const draw = () => {
      renderer?.draw({
        elapsed,
        dpr,
        palette,
        mouseX: pointer.x,
        mouseY: pointer.y,
        mouseStrength: pointer.strength,
      });
      if (!ready) {
        ready = true;
        canvas.classList.add("is-ready");
      }
    };

    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    let visible = true;
    let pageVisible = !document.hidden;

    const tick = (now: number) => {
      raf = 0;
      if (!visible || !pageVisible) return;
      if (!startedAt) startedAt = now;
      elapsed = (now - startedAt) / 1000;
      const dt = lastFrame ? Math.min(0.05, (now - lastFrame) / 1000) : 1 / 60;
      lastFrame = now;
      pointer.x += (pointer.targetX - pointer.x) * Math.min(1, 0.12 * (dt * 60));
      pointer.y += (pointer.targetY - pointer.y) * Math.min(1, 0.12 * (dt * 60));
      pointer.strength += (pointer.targetStrength - pointer.strength) * Math.min(1, 0.08 * (dt * 60));
      draw();
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (reduced.matches || raf) return;
      lastFrame = 0;
      raf = requestAnimationFrame(tick);
    };

    const renderStill = () => {
      elapsed = 0;
      draw();
    };

    const sync = () => {
      palette = readPalette();
      size();
      if (reduced.matches) {
        stop();
        renderStill();
      } else {
        start();
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointer.targetX = event.clientX - rect.left;
      pointer.targetY = event.clientY - rect.top;
      pointer.targetStrength =
        event.clientY >= rect.top && event.clientY <= rect.bottom ? 1 : 0;
    };

    const onPointerLeave = () => {
      pointer.targetStrength = 0;
    };

    const onVisibility = () => {
      pageVisible = !document.hidden;
      if (pageVisible) start();
      else stop();
    };

    const onContextLost = (event: Event) => {
      event.preventDefault();
      stop();
    };

    const onContextRestored = () => {
      renderer?.rebuild?.();
      size();
      start();
      if (reduced.matches) renderStill();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible) start();
        else stop();
      },
      { rootMargin: "120px" }
    );
    const resizeObserver = new ResizeObserver(() => sync());
    const themeObserver = new MutationObserver(() => sync());
    const motionListener = () => sync();

    observer.observe(container);
    resizeObserver.observe(container);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("webglcontextlost", onContextLost, false);
    canvas.addEventListener("webglcontextrestored", onContextRestored, false);
    reduced.addEventListener("change", motionListener);

    sync();

    return () => {
      stop();
      observer.disconnect();
      resizeObserver.disconnect();
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      reduced.removeEventListener("change", motionListener);
      renderer?.dispose();
      renderer = null;
    };
  }, [mode]);

  return (
    <div
      className="aura-backdrop"
      data-mode={mode}
      data-footer-wave={mode === "footer" ? "" : undefined}
      ref={containerRef}
      aria-hidden="true"
    >
      <canvas className="footer-wave-canvas" data-footer-wave-canvas ref={canvasRef} />
      <div className="aura-feather" data-footer-wave-feather />
    </div>
  );
}
