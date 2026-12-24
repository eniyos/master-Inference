// Synthesized Web Audio UI sound kit: warm letterpress micro-ticks for clicks,
// paper-detent ticks for scrolling, soft detents for sliders, and a gentle blip
// for the sound toggle. No audio files and no network: every voice is built from
// oscillators and filtered noise. Voice specs live in src/lib/sound-design.ts.

import {
  buildClickVoice,
  buildLimiterCurve,
  buildScrollVoice,
  buildSliderVoice,
  buildToggleVoice,
  clamp01,
  DEFAULT_SOUND_ENABLED,
  MASTER_GAIN,
  NOISE_BUFFER_SECONDS,
  parseSoundPreference,
  pickNoiseOffset,
  SOUND_STORAGE_KEY,
  voiceDurationS,
  type ClickVariant,
  type SoundVoice,
} from "@/lib/sound-design";

const ENVELOPE_FLOOR = 0.0001;
const RELEASE_S = 0.006;
const SCHEDULE_LEAD_S = 0.002;

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let silentBuffer: AudioBuffer | null = null;
let voicesBus: GainNode | null = null;
let enabledState: boolean | null = null;
const listeners = new Set<() => void>();

function readStoredPreference(): boolean {
  if (typeof window === "undefined") return DEFAULT_SOUND_ENABLED;
  try {
    return parseSoundPreference(window.localStorage.getItem(SOUND_STORAGE_KEY));
  } catch {
    // Ignore storage access errors in restricted modes
    return DEFAULT_SOUND_ENABLED;
  }
}

export function isSoundEnabled(): boolean {
  if (enabledState === null) {
    enabledState = readStoredPreference();
  }
  return enabledState;
}

export function subscribeSoundEnabled(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function setSoundEnabled(next: boolean): void {
  enabledState = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(SOUND_STORAGE_KEY, String(next));
    } catch {
      // Ignore storage access errors
    }
  }
  listeners.forEach((cb) => cb());
  playToggle(next);
}

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    try {
      const ctx = new Ctor();
      // Voices share one master gain and a soft-knee ceiling. The curve is
      // linear below the limiter threshold, so day-to-day ticks pass through
      // untouched while coincident peaks are rounded off instead of clipping.
      const bus = ctx.createGain();
      bus.gain.value = MASTER_GAIN;
      const ceiling = ctx.createWaveShaper();
      ceiling.curve = buildLimiterCurve(2049);
      ceiling.oversample = "2x";
      bus.connect(ceiling);
      ceiling.connect(ctx.destination);
      audioCtx = ctx;
      voicesBus = bus;
    } catch {
      return null;
    }
  }
  // Safari can park a context in "interrupted" as well as "suspended"; resuming
  // whenever it is not running covers both, and resume() is a no-op when running.
  if (audioCtx.state !== "running") {
    void audioCtx.resume().catch(() => undefined);
  }
  return audioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.max(1, Math.floor(ctx.sampleRate * NOISE_BUFFER_SECONDS));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

// Call synchronously from an activating gesture (pointerdown, keydown, touchend,
// click). Creating/resuming the context inside the gesture plus starting a
// one-sample silent buffer is what makes the very first tap sound on iOS Safari.
export function unlockAudio(): void {
  if (!isSoundEnabled()) return;
  const ctx = getContext();
  if (!ctx) return;
  try {
    if (!silentBuffer || silentBuffer.sampleRate !== ctx.sampleRate) {
      silentBuffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    }
    const primer = ctx.createBufferSource();
    primer.buffer = silentBuffer;
    primer.connect(ctx.destination);
    primer.start(0);
  } catch {
    // Context already unlocked or Web Audio partially unavailable; nothing to do.
  }
}

function emitVoice(
  ctx: AudioContext,
  bus: GainNode,
  voice: SoundVoice,
  when: number
): void {
  const tailS = voiceDurationS(voice) + RELEASE_S;
  const noiseOffset = pickNoiseOffset(
    Math.random(),
    NOISE_BUFFER_SECONDS,
    tailS
  );

  for (const layer of voice) {
    const peakAt = when + layer.attackS;
    const endAt = peakAt + layer.decayS;
    const stopAt = endAt + RELEASE_S;

    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(ENVELOPE_FLOOR, when);
    envelope.gain.linearRampToValueAtTime(layer.gain, peakAt);
    envelope.gain.exponentialRampToValueAtTime(ENVELOPE_FLOOR, endAt);
    envelope.connect(bus);

    if (layer.kind === "tone") {
      const osc = ctx.createOscillator();
      osc.type = layer.wave;
      osc.frequency.setValueAtTime(layer.startHz, when);
      osc.frequency.exponentialRampToValueAtTime(
        layer.endHz,
        when + layer.sweepS
      );
      osc.connect(envelope);
      osc.start(when);
      osc.stop(stopAt);
    } else {
      const noise = ctx.createBufferSource();
      noise.buffer = getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(layer.centerHz, when);
      filter.Q.setValueAtTime(layer.q, when);
      noise.connect(filter);
      filter.connect(envelope);
      noise.start(when, noiseOffset);
      noise.stop(stopAt);
    }
  }
}

function playVoice(voice: SoundVoice, requireRunning: boolean): void {
  if (!isSoundEnabled()) return;
  const ctx = getContext();
  if (!ctx || !voicesBus) return;
  // Scroll ticks can fire outside any gesture, so wait until the context is
  // actually running; queuing them while suspended would dump a burst of ticks
  // the moment audio unlocks. Gesture-driven voices (clicks, sliders, toggle)
  // are scheduled immediately even if resume() is still settling: Web Audio
  // freezes currentTime while suspended, so they play right as it resumes.
  if (requireRunning && ctx.state !== "running") return;
  try {
    emitVoice(ctx, voicesBus, voice, ctx.currentTime + SCHEDULE_LEAD_S);
  } catch {
    // Ignore synthesis failures in restricted or unsupported environments.
  }
}

export function playClick(variant: ClickVariant = "button"): void {
  playVoice(buildClickVoice(variant, Math.random() * 2 - 1), false);
}

export function playScrollTick(speedNorm = 0.5): void {
  playVoice(
    buildScrollVoice(clamp01(speedNorm), Math.random() * 2 - 1),
    true
  );
}

export function playSliderTick(ratio = 0.5): void {
  playVoice(buildSliderVoice(clamp01(ratio)), false);
}

// Plays even when sound is disabled, so muting gets a soft "off" blip and
// re-enabling gets the rising "on" blip.
export function playToggle(on: boolean): void {
  const ctx = getContext();
  if (!ctx || !voicesBus) return;
  try {
    emitVoice(
      ctx,
      voicesBus,
      buildToggleVoice(on),
      ctx.currentTime + SCHEDULE_LEAD_S
    );
  } catch {
    // Ignore synthesis failures in restricted or unsupported environments.
  }
}
