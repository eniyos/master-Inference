"use client";

import * as React from "react";
import {
  BAYER_8X8,
  bayerAt,
  WAVE_INK,
  PAPER_FALLBACK,
  parseCssColor,
  stippleValue,
  toByteChannels,
  type FooterWavePalette,
  type Rgb,
} from "@/lib/footer-wave";

const VERT_SRC = `
  attribute vec2 aPos;
  void main() {
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`;

const FRAG_SRC = `
  precision highp float;

  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uPixelSize;
  uniform float uColorNum;
  uniform vec3 uWaveColor;
  uniform vec3 uBgColor;
  uniform float uIsDark;
  uniform vec2 uMousePos;
  uniform float uMouseStrength;
  uniform sampler2D uBayerTex;
  uniform float uFieldTop; // fraction from the top where the field may start (above it: nothing)
  uniform float uFadeRamp; // fraction of the remaining band used to dissolve in

  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
  vec2 fade(vec2 t) { return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }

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
    g00 *= norm.x; g01 *= norm.y; g10 *= norm.z; g11 *= norm.w;
    float n00 = dot(g00, vec2(fx.x, fy.x));
    float n10 = dot(g10, vec2(fx.y, fy.y));
    float n01 = dot(g01, vec2(fx.z, fy.z));
    float n11 = dot(g11, vec2(fx.w, fy.w));
    vec2 fade_xy = fade(Pf.xy);
    vec2 n_x = mix(vec2(n00, n01), vec2(n10, n11), fade_xy.x);
    return 2.3 * mix(n_x.x, n_x.y, fade_xy.y);
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amp = 1.0;
    for (int i = 0; i < 4; i++) {
      value += amp * abs(cnoise(p));
      p *= 2.3;
      amp *= 0.44;
    }
    return value;
  }

  float pattern(vec2 p) {
    return fbm(p + fbm(p - uTime * 0.03));
  }

  void main() {
    vec2 pixelCoord = floor(gl_FragCoord.xy / uPixelSize) * uPixelSize;
    vec2 uv = pixelCoord / uResolution.xy;
    uv -= 0.5;
    uv.x *= uResolution.x / uResolution.y;

    float fRaw = pattern(uv);

    if (uMouseStrength > 0.001) {
      vec2 mouseNDC = (uMousePos / uResolution - 0.5) * vec2(1.0, -1.0);
      mouseNDC.x *= uResolution.x / uResolution.y;
      float dist = length(uv - mouseNDC);
      fRaw -= 0.28 * uMouseStrength * (1.0 - smoothstep(0.0, 0.34, dist));
    }

    vec2 rawUV = pixelCoord / uResolution.xy;
    float fadeY = 1.0 - rawUV.y; // Flip Y so the top of the footer fades smoothly into the paper
    // fadeY is 0 at the band's top and 1 at its bottom. 0 until the field's start
    // line, then a monotone dissolve: above that line the band is silent, so the
    // footer text and the dither never share pixels.
    float bandPos = clamp((fadeY - uFieldTop) / max(1.0 - uFieldTop, 0.001), 0.0, 1.0);
    // Linear, not smoothstep: a constant slope has the lowest peak gradient, so no
    // row in the dissolve steps more than its neighbours.
    float band = clamp(bandPos / max(uFadeRamp, 0.001), 0.0, 1.0);
    float bayer = texture2D(uBayerTex, (pixelCoord / uPixelSize) / 8.0).r;
    float stepSize = 1.0 / (uColorNum - 1.0);

    if (uIsDark > 0.5) {
      float q = clamp(fRaw * 1.18 + (bayer - 0.25) * stepSize - 0.10, 0.0, 1.0);
      q = floor(q * (uColorNum - 1.0) + 0.5) / (uColorNum - 1.0);
      vec3 col = mix(uBgColor, uWaveColor, q);
      // The band multiplies the final alpha, so the field enters at its start line
      // proportionally instead of switching on once q clears the tone step.
      float a = smoothstep(0.01, 0.34, q) * band;
      gl_FragColor = vec4(col * a, a);
    } else {
      float q = clamp((fRaw - 0.14) * 1.15 + (bayer - 0.25) * stepSize, 0.0, 1.0);
      q = floor(q * (uColorNum - 1.0) + 0.5) / (uColorNum - 1.0);
      vec3 deepInk = uWaveColor * vec3(0.72, 0.45, 0.35);
      vec3 ink = q < 0.72
        ? mix(uBgColor, uWaveColor, clamp(q * 1.25, 0.0, 1.0))
        : mix(uWaveColor, deepInk, (q - 0.72) / 0.28);
      float a = step(0.18, q) * band * 0.92;
      gl_FragColor = vec4(ink * a, a);
    }
  }
`;

/**
 * Fraction of the band below the text over which the field dissolves in. The
 * reference used 0.34 measured from the band's top, which switched the dither on
 * over ~10px and left a visible edge against the page.
 */
export const FADE_RAMP = 0.78;

/** Clear paper between the footer's lowest text and the field's start line. */
export const FIELD_GAP = 24;

interface Frame {
  fieldTop: number;
  elapsed: number;
  dpr: number;
  mouseX: number;
  mouseY: number;
  strength: number;
}

interface WaveRenderer {
  resize(width: number, height: number, dpr: number): void;
  draw(frame: Frame, palette: FooterWavePalette): void;
  dispose(): void;
}

const clampDpr = () => Math.min(window.devicePixelRatio || 1, 1.5);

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
  gl: WebGLRenderingContext
): WaveRenderer | null {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;

  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const bayerTexture = gl.createTexture();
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

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const location = {
    resolution: uniform("uResolution"),
    time: uniform("uTime"),
    pixelSize: uniform("uPixelSize"),
    colorNum: uniform("uColorNum"),
    waveColor: uniform("uWaveColor"),
    bgColor: uniform("uBgColor"),
    isDark: uniform("uIsDark"),
    mousePos: uniform("uMousePos"),
    mouseStrength: uniform("uMouseStrength"),
    bayerTexture: uniform("uBayerTex"),
    fadeRamp: uniform("uFadeRamp"),
    fieldTop: uniform("uFieldTop"),
  };

  gl.useProgram(program);

  return {
    resize(width, height, dpr) {
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    draw(frame, palette) {
      gl.useProgram(program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, bayerTexture);
      gl.uniform1i(location.bayerTexture, 0);
      gl.uniform2f(location.resolution, canvas.width, canvas.height);
      gl.uniform1f(location.time, frame.elapsed);
      gl.uniform1f(location.pixelSize, 2 * frame.dpr);
      gl.uniform1f(location.colorNum, 4.3);
      gl.uniform3f(location.waveColor, palette.wave[0], palette.wave[1], palette.wave[2]);
      gl.uniform3f(location.bgColor, palette.paper[0], palette.paper[1], palette.paper[2]);
      gl.uniform1f(location.isDark, palette.isDark ? 1 : 0);
      gl.uniform2f(location.mousePos, frame.mouseX * frame.dpr, frame.mouseY * frame.dpr);
      gl.uniform1f(location.mouseStrength, frame.strength);
      gl.uniform1f(location.fadeRamp, FADE_RAMP);
      gl.uniform1f(location.fieldTop, frame.fieldTop);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() {
      gl.deleteTexture(bayerTexture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}

const FALLBACK_SCALE = 3;

function createCanvasRenderer(
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D
): WaveRenderer {
  let width = 1;
  let height = 1;
  let image: ImageData | null = null;

  return {
    resize(nextWidth, nextHeight) {
      width = Math.max(1, Math.floor(nextWidth / FALLBACK_SCALE));
      height = Math.max(1, Math.floor(nextHeight / FALLBACK_SCALE));
      canvas.width = width;
      canvas.height = height;
      image = context.createImageData(width, height);
    },
    draw(frame, palette) {
      if (!image) return;
      const [waveR, waveG, waveB] = toByteChannels(palette.wave);
      const data = image.data;
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const value = stippleValue(x, y, width, height, frame.elapsed);
          const threshold = bayerAt(x, y);
          const index = (y * width + x) * 4;
          if (value > threshold * 0.85) {
            data[index] = waveR;
            data[index + 1] = waveG;
            data[index + 2] = waveB;
            data[index + 3] = Math.round(
              (palette.isDark ? 175 : 110) * Math.min(1, value * 1.4)
            );
          } else {
            data[index + 3] = 0;
          }
        }
      }
      context.putImageData(image, 0, 0);
    },
    dispose() {},
  };
}

export function FooterWaveBanner() {
  const bannerRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const banner = bannerRef.current;
    const canvas = canvasRef.current;
    if (!banner || !canvas) return;

    const teardown: Array<() => void> = [];

    const probe = document.createElement("span");
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText =
      "position:absolute;left:-9999px;top:0;width:0;height:0;visibility:hidden;pointer-events:none;";
    document.body.appendChild(probe);

    const readToken = (token: string): Rgb | null => {
      probe.style.color = `var(${token})`;
      return parseCssColor(window.getComputedStyle(probe).color);
    };

    // Cached: the palette is re-resolved on theme change and resize, never per frame.
    const resolvePalette = (): FooterWavePalette => {
      const isDark = document.documentElement.classList.contains("dark");
      return {
        isDark,
        paper: readToken("--background") ?? (isDark ? PAPER_FALLBACK.dark : PAPER_FALLBACK.light),
        wave: WAVE_INK,
      };
    };

    let palette = resolvePalette();

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      powerPreference: "low-power",
    });
    let renderer: WaveRenderer | null = gl ? createWebglRenderer(canvas, gl) : null;
    if (!renderer) {
      const context2d = gl ? null : canvas.getContext("2d");
      if (context2d) renderer = createCanvasRenderer(canvas, context2d);
    }
    if (!renderer) {
      probe.remove();
      return;
    }

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = motionQuery.matches;
    let dpr = clampDpr();
    let fieldTop = 0;
    let inView = false;
    let contextLost = false;
    let disposed = false;
    let rafId = 0;
    let startTime = 0;

    const pointer = {
      x: 0,
      y: 0,
      targetX: 0,
      targetY: 0,
      strength: 0,
      targetStrength: 0,
    };

    const markReady = () => {
      if (!canvas.classList.contains("is-ready")) canvas.classList.add("is-ready");
    };

    // The field starts a fixed gap below the footer's lowest text, so text and dither
    // never share pixels at any breakpoint or clamp() height.
    const measureFieldTop = (bannerRect: DOMRect) => {
      const text = banner.parentElement?.querySelector("[data-footer-text]");
      const textBottom = text
        ? text.getBoundingClientRect().bottom
        : bannerRect.top;
      const start = textBottom + FIELD_GAP - bannerRect.top;
      return Math.min(1, Math.max(0, start / Math.max(1, bannerRect.height)));
    };

    const syncSize = () => {
      dpr = clampDpr();
      const rect = banner.getBoundingClientRect();
      fieldTop = measureFieldTop(rect);
      renderer?.resize(Math.max(1, rect.width), Math.max(1, rect.height), dpr);
    };

    const drawStill = () => {
      if (!renderer || contextLost || disposed) return;
      renderer.draw(
        { fieldTop, elapsed: 0, dpr, mouseX: 0, mouseY: 0, strength: 0 },
        palette
      );
      markReady();
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (timestamp: number) => {
      rafId = 0;
      if (disposed || contextLost || !inView || document.hidden) return;
      if (!startTime) startTime = timestamp;
      pointer.x += (pointer.targetX - pointer.x) * 0.12;
      pointer.y += (pointer.targetY - pointer.y) * 0.12;
      pointer.strength += (pointer.targetStrength - pointer.strength) * 0.08;
      renderer?.draw(
        {
          fieldTop,
          elapsed: (timestamp - startTime) * 0.001,
          dpr,
          mouseX: pointer.x,
          mouseY: pointer.y,
          strength: pointer.strength,
        },
        palette
      );
      markReady();
      if (!reducedMotion) rafId = requestAnimationFrame(tick);
    };

    const ensureRunning = () => {
      if (disposed || contextLost || rafId) return;
      if (!inView || document.hidden) return;
      if (reducedMotion) {
        drawStill();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    const onPointerMove = (event: PointerEvent) => {
      const rect = banner.getBoundingClientRect();
      if (event.clientY >= rect.top && event.clientY <= rect.bottom) {
        pointer.targetX = event.clientX - rect.left;
        pointer.targetY = event.clientY - rect.top;
        pointer.targetStrength = 1;
      } else {
        pointer.targetStrength = 0;
      }
    };

    const onResize = () => {
      syncSize();
      palette = resolvePalette();
      if (reducedMotion) drawStill();
    };

    const onVisibilityChange = () => {
      if (document.hidden) stopLoop();
      else ensureRunning();
    };

    const onMotionChange = (event: MediaQueryListEvent) => {
      reducedMotion = event.matches;
      if (reducedMotion) {
        stopLoop();
        drawStill();
      } else {
        ensureRunning();
      }
    };

    const onThemeChange = () => {
      palette = resolvePalette();
      if (reducedMotion) drawStill();
    };

    const onContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
      stopLoop();
    };

    const onContextRestored = () => {
      if (disposed || !gl) return;
      renderer?.dispose();
      renderer = createWebglRenderer(canvas, gl);
      if (!renderer) return;
      contextLost = false;
      syncSize();
      if (reducedMotion) drawStill();
      else ensureRunning();
    };

    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibilityChange);
    motionQuery.addEventListener("change", onMotionChange);

    const themeObserver = new MutationObserver(onThemeChange);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const resizeObserver =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onResize);
    resizeObserver?.observe(banner);

    syncSize();
    if (typeof IntersectionObserver === "undefined") {
      inView = true;
      ensureRunning();
    } else {
      const intersectionObserver = new IntersectionObserver(
        (entries) => {
          inView = Boolean(entries[0]?.isIntersecting);
          if (inView) ensureRunning();
          else stopLoop();
        },
        { threshold: 0 }
      );
      intersectionObserver.observe(banner);
      teardown.push(() => intersectionObserver.disconnect());
    }

    return () => {
      disposed = true;
      stopLoop();
      for (const stop of teardown) stop();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      motionQuery.removeEventListener("change", onMotionChange);
      themeObserver.disconnect();
      resizeObserver?.disconnect();
      renderer?.dispose();
      renderer = null;
      probe.remove();
    };
  }, []);

  return (
    <div ref={bannerRef} className="footer-wave-banner" aria-hidden="true" data-footer-wave>
      <canvas ref={canvasRef} className="footer-wave-canvas" data-footer-wave-canvas />
      <div className="footer-wave-fade" />
    </div>
  );
}
