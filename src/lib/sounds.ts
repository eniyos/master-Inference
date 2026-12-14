// Lightweight Web Audio API synthesizer for crisp tactile UI click & scroll sounds.
// Uses zero external audio files and honors user mute state via localStorage.

const STORAGE_KEY = "mi-sound-enabled";

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let limiter: DynamicsCompressorNode | null = null;
let enabledState: boolean | null = null;
const listeners = new Set<() => void>();

function readStoredPreference(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === "false") return false;
    if (raw === "true") return true;
  } catch {
    // Ignore storage access errors in restricted modes
  }
  return true;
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
      window.localStorage.setItem(STORAGE_KEY, String(next));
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
      audioCtx = new Ctor();
      limiter = audioCtx.createDynamicsCompressor();
      limiter.threshold.value = -12;
      limiter.knee.value = 10;
      limiter.ratio.value = 8;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.05;
      limiter.connect(audioCtx.destination);
    } catch {
      return null;
    }
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => undefined);
  }
  return audioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.05));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

export function unlockAudio(): void {
  if (!isSoundEnabled()) return;
  getContext();
}

export function playClick(variant: "button" | "link" | "soft" = "button"): void {
  if (!isSoundEnabled()) return;
  const ctx = getContext();
  if (!ctx || !limiter) return;

  const emitClick = () => {
    if (!limiter) return;
    const now = ctx.currentTime;
    const isButton = variant === "button";
    const isSoft = variant === "soft";

    // Short filtered noise impulse for crisp mechanical transient
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(
      isButton ? 2200 : isSoft ? 1200 : 1650,
      now
    );
    filter.Q.setValueAtTime(1.6, now);

    const noiseGain = ctx.createGain();
    const nPeak = isButton ? 0.036 : isSoft ? 0.018 : 0.026;
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(nPeak, now + 0.0015);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(limiter);
    noise.start(now);
    noise.stop(now + 0.014);

    // Subtle pitched wood/switch body
    const osc = ctx.createOscillator();
    osc.type = isSoft ? "sine" : "triangle";
    const startFreq = isButton ? 620 : isSoft ? 380 : 510;
    const endFreq = isButton ? 220 : isSoft ? 170 : 195;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.014);

    const oscGain = ctx.createGain();
    const oPeak = isButton ? 0.044 : isSoft ? 0.022 : 0.032;
    oscGain.gain.setValueAtTime(0.0001, now);
    oscGain.gain.linearRampToValueAtTime(oPeak, now + 0.0015);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);

    osc.connect(oscGain);
    oscGain.connect(limiter);
    osc.start(now);
    osc.stop(now + 0.018);
  };

  if (ctx.state === "running") {
    emitClick();
  } else {
    void ctx.resume().then(emitClick).catch(() => undefined);
  }
}

export function playScrollTick(speedNorm = 0.5): void {
  if (!isSoundEnabled()) return;
  const ctx = getContext();
  if (!ctx || ctx.state !== "running" || !limiter) return;

  const now = ctx.currentTime;
  const clamped = Math.max(0, Math.min(1, speedNorm));

  // Paper/rotary detent tick: ultra-short bandpassed micro-impulse
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(1050 + clamped * 650, now);
  filter.Q.setValueAtTime(2.6, now);

  const nGain = ctx.createGain();
  const peak = 0.014 + clamped * 0.01;
  nGain.gain.setValueAtTime(0.0001, now);
  nGain.gain.linearRampToValueAtTime(peak, now + 0.0012);
  nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.009);

  noise.connect(filter);
  filter.connect(nGain);
  nGain.connect(limiter);
  noise.start(now);
  noise.stop(now + 0.011);

  // Subtle low tick body so it feels warm on laptop speakers
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(300 + clamped * 90, now);
  osc.frequency.exponentialRampToValueAtTime(140, now + 0.009);

  const oGain = ctx.createGain();
  oGain.gain.setValueAtTime(0.0001, now);
  oGain.gain.linearRampToValueAtTime(0.015 + clamped * 0.008, now + 0.001);
  oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.011);

  osc.connect(oGain);
  oGain.connect(limiter);
  osc.start(now);
  osc.stop(now + 0.013);
}

export function playSliderTick(ratio = 0.5): void {
  if (!isSoundEnabled()) return;
  const ctx = getContext();
  if (!ctx || ctx.state !== "running" || !limiter) return;

  const now = ctx.currentTime;
  const clamped = Math.max(0, Math.min(1, ratio));
  const osc = ctx.createOscillator();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(420 + clamped * 240, now);
  osc.frequency.exponentialRampToValueAtTime(210, now + 0.008);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.022, now + 0.001);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.01);

  osc.connect(gain);
  gain.connect(limiter);
  osc.start(now);
  osc.stop(now + 0.012);
}

export function playToggle(on: boolean): void {
  const ctx = getContext();
  if (!ctx || !limiter) return;

  const doPlay = () => {
    if (!limiter) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    if (on) {
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.045);
    } else {
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.038);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.032, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    osc.connect(gain);
    gain.connect(limiter);
    osc.start(now);
    osc.stop(now + 0.06);
  };

  if (ctx.state === "running") {
    doPlay();
  } else {
    void ctx.resume().then(doPlay).catch(() => undefined);
  }
}
