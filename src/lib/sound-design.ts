// Pure sound-kit specification and scheduling helpers for the UI sound system.
// Engine-agnostic on purpose: the Web Audio renderer (src/lib/sounds.ts) and the
// DOM listeners (src/components/sound-effects.tsx) both build from these values,
// and the loudness budget + tick throttling can be unit-tested without a browser.

export type ClickVariant = "button" | "link" | "soft";

export interface ToneLayer {
  kind: "tone";
  wave: "sine" | "triangle";
  startHz: number;
  endHz: number;
  sweepS: number;
  gain: number;
  attackS: number;
  decayS: number;
}

export interface NoiseLayer {
  kind: "noise";
  centerHz: number;
  q: number;
  gain: number;
  attackS: number;
  decayS: number;
}

export type VoiceLayer = ToneLayer | NoiseLayer;

// A voice is a small stack of layers triggered together; each layer's envelope
// ramps linearly up over attackS, then exponentially down over decayS.
export type SoundVoice = readonly VoiceLayer[];

export const SOUND_STORAGE_KEY = "mi-sound-enabled";
export const DEFAULT_SOUND_ENABLED = true;

// Master output gain and the soft-knee ceiling that keeps stacked transients
// (for example a click landing on the same frame as a scroll detent) from ever
// hard-clipping. Normal single voices stay well below LIMITER_THRESHOLD, so the
// curve is transparent in practice and only bends on coincident peaks.
export const MASTER_GAIN = 0.9;
export const LIMITER_THRESHOLD = 0.72;
export const LIMITER_CEILING = 0.98;

export const NOISE_BUFFER_SECONDS = 0.4;
export const SLIDER_TICK_COOLDOWN_MS = 42;

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return clamp(value, 0, 1);
}

export function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

export function parseSoundPreference(raw: string | null | undefined): boolean {
  if (raw === "false") return false;
  if (raw === "true") return true;
  return DEFAULT_SOUND_ENABLED;
}

export function pickNoiseOffset(
  rand: number,
  bufferSeconds: number = NOISE_BUFFER_SECONDS,
  tailSeconds = 0
): number {
  const usable = Math.max(0, bufferSeconds - Math.max(0, tailSeconds));
  return clamp01(rand) * usable;
}

export function voiceDurationS(voice: SoundVoice): number {
  let longest = 0;
  for (const layer of voice) {
    longest = Math.max(longest, layer.attackS + layer.decayS);
  }
  return longest;
}

// Conservative upper bound: every layer hitting its full gain at the same instant.
// Real peaks (filtered noise included) land well below this, but it keeps a
// single voice from being able to clip on its own.
export function voicePeakBound(voice: SoundVoice): number {
  let sum = 0;
  for (const layer of voice) sum += layer.gain;
  return sum;
}

interface ClickRecipe {
  noise: NoiseLayer;
  tone: ToneLayer;
  air?: NoiseLayer;
}

// Warm letterpress kit. A band-passed noise "tap" gives the tactile transient,
// a short pitched body gives the wooden/mechanical thock that laptop speakers
// can actually reproduce, and an optional high "air" layer adds ink-crisp edge.
const CLICK_RECIPES: Record<ClickVariant, ClickRecipe> = {
  button: {
    noise: {
      kind: "noise",
      centerHz: 2400,
      q: 1.15,
      gain: 0.42,
      attackS: 0.0008,
      decayS: 0.011,
    },
    tone: {
      kind: "tone",
      wave: "triangle",
      startHz: 620,
      endHz: 230,
      sweepS: 0.022,
      gain: 0.25,
      attackS: 0.001,
      decayS: 0.022,
    },
    air: {
      kind: "noise",
      centerHz: 3900,
      q: 2.2,
      gain: 0.13,
      attackS: 0.0005,
      decayS: 0.005,
    },
  },
  link: {
    noise: {
      kind: "noise",
      centerHz: 1900,
      q: 1.2,
      gain: 0.38,
      attackS: 0.0008,
      decayS: 0.012,
    },
    tone: {
      kind: "tone",
      wave: "sine",
      startHz: 500,
      endHz: 200,
      sweepS: 0.026,
      gain: 0.21,
      attackS: 0.001,
      decayS: 0.022,
    },
    air: {
      kind: "noise",
      centerHz: 3100,
      q: 2.0,
      gain: 0.09,
      attackS: 0.0005,
      decayS: 0.005,
    },
  },
  soft: {
    noise: {
      kind: "noise",
      centerHz: 1350,
      q: 1.1,
      gain: 0.24,
      attackS: 0.001,
      decayS: 0.014,
    },
    tone: {
      kind: "tone",
      wave: "sine",
      startHz: 380,
      endHz: 180,
      sweepS: 0.028,
      gain: 0.19,
      attackS: 0.0012,
      decayS: 0.028,
    },
  },
};

// variation in [-1, 1] nudges pitch and timbre per hit so repeated clicks do not
// sound stamped from a mould. Noise and tone gains move in opposite directions
// (and stay within ~5% of the nominal total) so loudness stays consistent.
export function buildClickVoice(
  variant: ClickVariant,
  variation = 0
): SoundVoice {
  const v = clamp(variation, -1, 1);
  const recipe = CLICK_RECIPES[variant];
  const layers: VoiceLayer[] = [
    {
      ...recipe.noise,
      centerHz: recipe.noise.centerHz * (1 + 0.06 * v),
      gain: recipe.noise.gain * (1 + 0.06 * v),
    },
    {
      ...recipe.tone,
      startHz: recipe.tone.startHz * (1 + 0.04 * v),
      endHz: recipe.tone.endHz * (1 + 0.03 * v),
      gain: recipe.tone.gain * (1 - 0.05 * v),
    },
  ];
  if (recipe.air) {
    layers.push({
      ...recipe.air,
      centerHz: recipe.air.centerHz * (1 + 0.08 * v),
      gain: recipe.air.gain * (1 + 0.12 * v),
    });
  }
  return layers;
}

// Paper-whisper detent: low, warm band-passed noise with a soft sine body.
// Level is constant with velocity so fast scrolls never get louder; speed only
// nudges brightness and tightness slightly. Kept roughly a third of the old
// peak so it sits under the reading experience instead of leading it.
export function buildScrollVoice(speedNorm: number, variation = 0): SoundVoice {
  const speed = clamp01(speedNorm);
  const v = clamp(variation, -1, 1);
  return [
    {
      kind: "noise",
      centerHz: lerp(900, 1040, speed) * (1 + 0.05 * v),
      q: lerp(1.25, 1.5, speed),
      gain: 0.066 * (1 + 0.06 * v),
      attackS: 0.0012,
      decayS: 0.0095,
    },
    {
      kind: "tone",
      wave: "sine",
      startHz: lerp(250, 285, speed) * (1 + 0.04 * v),
      endHz: 125,
      sweepS: 0.01,
      gain: 0.048 * (1 - 0.05 * v),
      attackS: 0.0015,
      decayS: 0.012,
    },
  ];
}

// Soft detent for sliders: pitch follows the slider ratio so dragging up feels
// like tightening a knob.
export function buildSliderVoice(ratio: number): SoundVoice {
  const r = clamp01(ratio);
  return [
    {
      kind: "noise",
      centerHz: 1500 + 500 * r,
      q: 2.4,
      gain: 0.13,
      attackS: 0.0005,
      decayS: 0.004,
    },
    {
      kind: "tone",
      wave: "triangle",
      startHz: 430 + 240 * r,
      endHz: 205,
      sweepS: 0.008,
      gain: 0.17,
      attackS: 0.0008,
      decayS: 0.01,
    },
  ];
}

// Gentle two-partial blip: rising when sound is enabled, falling when muted.
// The quiet octave partial keeps the pitch readable on small speakers.
export function buildToggleVoice(on: boolean): SoundVoice {
  if (on) {
    return [
      {
        kind: "tone",
        wave: "sine",
        startHz: 540,
        endHz: 800,
        sweepS: 0.045,
        gain: 0.17,
        attackS: 0.004,
        decayS: 0.06,
      },
      {
        kind: "tone",
        wave: "sine",
        startHz: 1080,
        endHz: 1600,
        sweepS: 0.045,
        gain: 0.04,
        attackS: 0.004,
        decayS: 0.035,
      },
    ];
  }
  return [
    {
      kind: "tone",
      wave: "sine",
      startHz: 440,
      endHz: 250,
      sweepS: 0.04,
      gain: 0.16,
      attackS: 0.004,
      decayS: 0.055,
    },
    {
      kind: "tone",
      wave: "sine",
      startHz: 880,
      endHz: 500,
      sweepS: 0.04,
      gain: 0.035,
      attackS: 0.004,
      decayS: 0.03,
    },
  ];
}

// Instantaneous soft-knee saturation: identity inside the threshold, then a
// smooth tanh shoulder that approaches `ceiling` without ever reaching it.
export function softClipSample(
  x: number,
  threshold: number = LIMITER_THRESHOLD,
  ceiling: number = LIMITER_CEILING
): number {
  const ax = Math.abs(x);
  if (ax <= threshold) return x;
  const span = ceiling - threshold;
  const y = threshold + span * Math.tanh((ax - threshold) / span);
  return Math.sign(x) * Math.min(ceiling, y);
}

export function buildLimiterCurve(
  samples = 2049,
  threshold: number = LIMITER_THRESHOLD,
  ceiling: number = LIMITER_CEILING
): Float32Array<ArrayBuffer> {
  const count = Math.max(3, Math.floor(samples));
  const curve = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    const x = (i / (count - 1)) * 2 - 1;
    curve[i] = softClipSample(x, threshold, ceiling);
  }
  return curve;
}

export interface ScrollTickOptions {
  stepPx: number;
  minCooldownMs: number;
  maxCooldownMs: number;
  maxSpeedPxPerMs: number;
  speedSmoothing: number;
  dtFloorMs: number;
  maxSpeedDtMs: number;
  pauseResetMs: number;
  maxAccumSteps: number;
}

// A soft tick roughly every 260px of travel: about 2-3.5 ticks/s at reading
// pace, with the cooldown stretching 230ms -> 290ms as velocity climbs so even
// a hard fling stays under ~4 ticks/s.
export const DEFAULT_SCROLL_TICK_OPTIONS: ScrollTickOptions = {
  stepPx: 260,
  minCooldownMs: 230,
  maxCooldownMs: 290,
  maxSpeedPxPerMs: 3,
  speedSmoothing: 0.4,
  dtFloorMs: 8,
  maxSpeedDtMs: 48,
  pauseResetMs: 240,
  maxAccumSteps: 1.5,
};

export interface ScrollTickDecision {
  speedNorm: number;
  cooldownMs: number;
}

export interface ScrollTickScheduler {
  reset(y: number, nowMs: number): void;
  push(y: number, nowMs: number): ScrollTickDecision | null;
}

export function createScrollTickScheduler(
  overrides: Partial<ScrollTickOptions> = {}
): ScrollTickScheduler {
  const opts: ScrollTickOptions = {
    ...DEFAULT_SCROLL_TICK_OPTIONS,
    ...overrides,
  };
  const maxAccum = opts.stepPx * opts.maxAccumSteps;
  let lastY: number | null = null;
  let lastEventAt: number | null = null;
  let lastFireAt = Number.NEGATIVE_INFINITY;
  let accum = 0;
  let smoothedSpeed = 0;

  const reset = (y: number, nowMs: number) => {
    lastY = y;
    lastEventAt = nowMs;
    lastFireAt = Number.NEGATIVE_INFINITY;
    accum = 0;
    smoothedSpeed = 0;
  };

  return {
    reset,
    push(y: number, nowMs: number): ScrollTickDecision | null {
      if (lastY === null || lastEventAt === null) {
        reset(y, nowMs);
        return null;
      }

      const dy = Math.abs(y - lastY);
      lastY = y;
      if (dy < 1) return null;

      const rawDt = nowMs - lastEventAt;
      const dt = Math.min(
        Math.max(opts.dtFloorMs, rawDt),
        Math.max(opts.dtFloorMs, opts.maxSpeedDtMs)
      );
      lastEventAt = nowMs;

      const instantSpeed = dy / dt;
      if (rawDt > opts.pauseResetMs) {
        smoothedSpeed = instantSpeed;
      } else {
        smoothedSpeed += (instantSpeed - smoothedSpeed) * opts.speedSmoothing;
      }
      const speedNorm = clamp01(smoothedSpeed / opts.maxSpeedPxPerMs);

      // Cap banked travel so an anchor jump or scroll restoration only ever
      // earns one tick instead of a burst when the cooldown expires.
      accum = Math.min(maxAccum, accum + Math.min(dy, maxAccum));
      if (accum < opts.stepPx) return null;

      const cooldownMs =
        opts.minCooldownMs +
        (opts.maxCooldownMs - opts.minCooldownMs) * speedNorm;
      if (nowMs - lastFireAt < cooldownMs) return null;

      accum -= opts.stepPx;
      lastFireAt = nowMs;
      return { speedNorm, cooldownMs };
    },
  };
}

export function createCooldownGate(
  cooldownMs: number
): (nowMs: number) => boolean {
  const cooldown = Math.max(0, cooldownMs);
  let lastAt = Number.NEGATIVE_INFINITY;
  return (nowMs: number) => {
    if (nowMs - lastAt < cooldown) return false;
    lastAt = nowMs;
    return true;
  };
}
