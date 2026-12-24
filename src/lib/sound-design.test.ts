import { describe, expect, it } from "vitest";
import {
  buildClickVoice,
  buildLimiterCurve,
  buildScrollVoice,
  buildSliderVoice,
  buildToggleVoice,
  createCooldownGate,
  createScrollTickScheduler,
  DEFAULT_SCROLL_TICK_OPTIONS,
  DEFAULT_SOUND_ENABLED,
  LIMITER_CEILING,
  LIMITER_THRESHOLD,
  MASTER_GAIN,
  parseSoundPreference,
  pickNoiseOffset,
  SLIDER_TICK_COOLDOWN_MS,
  softClipSample,
  voiceDurationS,
  voicePeakBound,
  type NoiseLayer,
  type SoundVoice,
  type ToneLayer,
} from "@/lib/sound-design";
import {
  isSoundEnabled,
  playClick,
  playScrollTick,
  playSliderTick,
  playToggle,
  setSoundEnabled,
  unlockAudio,
} from "@/lib/sounds";

function noiseLayers(voice: SoundVoice): NoiseLayer[] {
  return voice.filter((layer): layer is NoiseLayer => layer.kind === "noise");
}

function toneLayers(voice: SoundVoice): ToneLayer[] {
  return voice.filter((layer): layer is ToneLayer => layer.kind === "tone");
}

describe("sound preference", () => {
  it("defaults to enabled", () => {
    expect(DEFAULT_SOUND_ENABLED).toBe(true);
    expect(parseSoundPreference(null)).toBe(true);
    expect(parseSoundPreference(undefined)).toBe(true);
    expect(parseSoundPreference("true")).toBe(true);
    expect(parseSoundPreference("")).toBe(true);
    expect(parseSoundPreference("garbage")).toBe(true);
  });

  it("only a stored 'false' mutes", () => {
    expect(parseSoundPreference("false")).toBe(false);
  });

  it("stays SSR-safe and silent when Web Audio is unavailable", () => {
    expect(isSoundEnabled()).toBe(true);
    expect(() => {
      unlockAudio();
      playClick("button");
      playClick("link");
      playClick("soft");
      playScrollTick(0.5);
      playSliderTick(0.5);
      playToggle(true);
    }).not.toThrow();

    setSoundEnabled(false);
    expect(isSoundEnabled()).toBe(false);
    expect(() => playClick("button")).not.toThrow();
    setSoundEnabled(true);
    expect(isSoundEnabled()).toBe(true);
  });
});

describe("click voices", () => {
  const variants = ["button", "link", "soft"] as const;

  it("are loud enough to hear and short enough to stay tactile", () => {
    for (const variant of variants) {
      const voice = buildClickVoice(variant);
      const [noise] = noiseLayers(voice);
      const [tone] = toneLayers(voice);
      expect(noise.gain, `${variant} noise`).toBeGreaterThanOrEqual(0.24);
      expect(tone.gain, `${variant} tone`).toBeGreaterThanOrEqual(0.19);
      expect(voiceDurationS(voice), `${variant} length`).toBeLessThan(0.06);
      expect(voiceDurationS(voice), `${variant} length`).toBeGreaterThan(0.01);
    }
  });

  it("keeps every variant inside a consistent peak budget", () => {
    for (const variant of variants) {
      const bounds = [-1, -0.5, 0, 0.5, 1].map((v) =>
        voicePeakBound(buildClickVoice(variant, v))
      );
      for (const bound of bounds) {
        expect(bound, variant).toBeGreaterThanOrEqual(0.4);
        expect(bound, variant).toBeLessThanOrEqual(0.9);
      }
      const nominal = voicePeakBound(buildClickVoice(variant, 0));
      for (const bound of bounds) {
        expect(Math.abs(bound - nominal) / nominal, variant).toBeLessThan(0.1);
      }
    }
  });

  it("is more present than the original barely-audible gains", () => {
    // The first ship peaked around 0.08 summed across layers, which vanished
    // into laptop speakers. The new kit must stay well above that floor.
    expect(voicePeakBound(buildClickVoice("button"))).toBeGreaterThan(0.5);
    expect(voicePeakBound(buildClickVoice("link"))).toBeGreaterThan(0.45);
    expect(voicePeakBound(buildClickVoice("soft"))).toBeGreaterThan(0.4);
  });

  it("varies pitch and timbre subtly between hits", () => {
    const low = buildClickVoice("button", -1);
    const high = buildClickVoice("button", 1);
    const lowNoise = noiseLayers(low)[0];
    const highNoise = noiseLayers(high)[0];
    expect(highNoise.centerHz).toBeGreaterThan(lowNoise.centerHz);
    expect(highNoise.centerHz / lowNoise.centerHz).toBeCloseTo(1.06 / 0.94, 2);

    const lowTone = toneLayers(low)[0];
    const highTone = toneLayers(high)[0];
    expect(highTone.startHz).toBeGreaterThan(lowTone.startHz);
    expect(highTone.gain).toBeLessThan(lowTone.gain);

    expect(buildClickVoice("button", 5)).toEqual(buildClickVoice("button", 1));
    expect(buildClickVoice("button", -5)).toEqual(
      buildClickVoice("button", -1)
    );
  });

  it("keeps the nominal recipe intact at zero variation", () => {
    const voice = buildClickVoice("button", 0);
    const [noise] = noiseLayers(voice);
    const [tone] = toneLayers(voice);
    expect(noise.centerHz).toBe(2400);
    expect(noise.gain).toBeCloseTo(0.42, 5);
    expect(tone.startHz).toBe(620);
    expect(tone.endHz).toBe(230);
    expect(tone.gain).toBeCloseTo(0.25, 5);
    expect(noiseLayers(voice)[1]?.centerHz).toBe(3900);
  });
});

describe("scroll voices", () => {
  it("nudges brightness and tightness with velocity but never loudness", () => {
    const slow = buildScrollVoice(0);
    const mid = buildScrollVoice(0.5);
    const fast = buildScrollVoice(1);
    const slowNoise = noiseLayers(slow)[0];
    const midNoise = noiseLayers(mid)[0];
    const fastNoise = noiseLayers(fast)[0];
    expect(slowNoise.centerHz).toBeLessThan(midNoise.centerHz);
    expect(midNoise.centerHz).toBeLessThan(fastNoise.centerHz);
    expect(slowNoise.q).toBeLessThan(midNoise.q);
    expect(midNoise.q).toBeLessThan(fastNoise.q);
    expect(slowNoise.gain).toBe(midNoise.gain);
    expect(midNoise.gain).toBe(fastNoise.gain);

    const slowTone = toneLayers(slow)[0];
    const midTone = toneLayers(mid)[0];
    const fastTone = toneLayers(fast)[0];
    expect(slowTone.startHz).toBeLessThan(midTone.startHz);
    expect(midTone.startHz).toBeLessThan(fastTone.startHz);
    expect(slowTone.gain).toBe(midTone.gain);
    expect(midTone.gain).toBe(fastTone.gain);
    expect(fastTone.endHz).toBe(125);
    expect(fastNoise.centerHz).toBeLessThanOrEqual(1040);
  });

  it("is a warm, short paper whisper well below every click voice", () => {
    expect(buildScrollVoice(2)).toEqual(buildScrollVoice(1));
    expect(buildScrollVoice(-1)).toEqual(buildScrollVoice(0));
    expect(buildScrollVoice(Number.NaN)).toEqual(buildScrollVoice(0));

    for (const speed of [0, 0.5, 1]) {
      const voice = buildScrollVoice(speed);
      const [noise] = noiseLayers(voice);
      const [tone] = toneLayers(voice);
      expect(voiceDurationS(voice)).toBeLessThan(0.02);
      expect(noise.centerHz).toBeLessThanOrEqual(1040);
      expect(noise.attackS).toBeGreaterThanOrEqual(0.001);
      expect(tone.endHz).toBeLessThanOrEqual(125);
      expect(voicePeakBound(voice)).toBeGreaterThanOrEqual(0.1);
      expect(voicePeakBound(voice)).toBeLessThanOrEqual(0.15);
    }

    // Roughly a third (or less) of the previous 0.32-0.47 layer bound, and well
    // under the quietest click so it stays a whisper under the reading flow.
    const whisper = voicePeakBound(buildScrollVoice(1));
    expect(whisper).toBeLessThanOrEqual(0.12);
    for (const variant of ["button", "link", "soft"] as const) {
      expect(whisper, variant).toBeLessThanOrEqual(
        voicePeakBound(buildClickVoice(variant)) * 0.35
      );
    }
  });

  it("keeps variation within a narrow loudness band", () => {
    const low = buildScrollVoice(0.6, -1);
    const high = buildScrollVoice(0.6, 1);
    const nominal = voicePeakBound(buildScrollVoice(0.6, 0));
    expect(Math.abs(voicePeakBound(low) - nominal) / nominal).toBeLessThan(0.06);
    expect(Math.abs(voicePeakBound(high) - nominal) / nominal).toBeLessThan(
      0.06
    );
    expect(noiseLayers(high)[0].centerHz).toBeGreaterThan(
      noiseLayers(low)[0].centerHz
    );
  });
});

describe("slider and toggle voices", () => {
  it("pitches slider detents with the slider ratio", () => {
    const low = buildSliderVoice(0);
    const high = buildSliderVoice(1);
    expect(noiseLayers(high)[0].centerHz).toBeGreaterThan(
      noiseLayers(low)[0].centerHz
    );
    expect(toneLayers(high)[0].startHz).toBeGreaterThan(
      toneLayers(low)[0].startHz
    );
    expect(noiseLayers(high)[0].gain).toBe(noiseLayers(low)[0].gain);

    const clamped = buildSliderVoice(4);
    expect(clamped).toEqual(high);
    const bound = voicePeakBound(low);
    expect(bound).toBeGreaterThanOrEqual(0.25);
    expect(bound).toBeLessThanOrEqual(0.45);
    expect(voiceDurationS(low)).toBeLessThan(0.02);
  });

  it("rises when enabling sound and falls when muting", () => {
    const on = buildToggleVoice(true);
    const off = buildToggleVoice(false);
    const onTone = toneLayers(on)[0];
    const offTone = toneLayers(off)[0];
    expect(onTone.endHz).toBeGreaterThan(onTone.startHz);
    expect(offTone.endHz).toBeLessThan(offTone.startHz);
    for (const voice of [on, off]) {
      const bound = voicePeakBound(voice);
      expect(bound).toBeGreaterThanOrEqual(0.15);
      expect(bound).toBeLessThanOrEqual(0.3);
      expect(voiceDurationS(voice)).toBeLessThan(0.09);
    }
  });
});

describe("soft-knee limiter", () => {
  it("is transparent below the threshold", () => {
    expect(softClipSample(0)).toBe(0);
    expect(softClipSample(0.25)).toBe(0.25);
    expect(softClipSample(-0.5)).toBe(-0.5);
    expect(softClipSample(LIMITER_THRESHOLD)).toBe(LIMITER_THRESHOLD);
  });

  it("rounds off peaks without ever reaching the ceiling", () => {
    let previous = -Infinity;
    for (let x = -4; x <= 4; x += 0.01) {
      const y = softClipSample(x);
      expect(Math.abs(y)).toBeLessThan(LIMITER_CEILING);
      expect(y).toBeGreaterThanOrEqual(previous);
      previous = y;
      expect(softClipSample(-x)).toBeCloseTo(-y, 12);
    }
    expect(softClipSample(1)).toBeGreaterThan(LIMITER_THRESHOLD);
    expect(softClipSample(1)).toBeLessThan(LIMITER_CEILING);
  });

  it("builds a monotonic wave-shaper curve mapped to [-1, 1]", () => {
    const curve = buildLimiterCurve(2049);
    expect(curve.length).toBe(2049);
    expect(curve[0]).toBeCloseTo(-softClipSample(1), 6);
    expect(curve[1024]).toBe(0);
    expect(curve[2048]).toBeCloseTo(softClipSample(1), 6);
    for (let i = 1; i < curve.length; i += 1) {
      expect(curve[i]).toBeGreaterThanOrEqual(curve[i - 1]);
    }
    const quarter = Math.round(0.75 * (curve.length - 1));
    expect(curve[quarter]).toBeCloseTo(0.5, 5);
  });

  it("keeps master gain and ceiling in a safe range", () => {
    expect(MASTER_GAIN).toBeGreaterThan(0.6);
    expect(MASTER_GAIN).toBeLessThan(1);
    expect(LIMITER_THRESHOLD).toBeGreaterThan(0.5);
    expect(LIMITER_THRESHOLD).toBeLessThan(LIMITER_CEILING);
    expect(LIMITER_CEILING).toBeLessThan(1);
    expect(SLIDER_TICK_COOLDOWN_MS).toBeGreaterThanOrEqual(32);
    expect(SLIDER_TICK_COOLDOWN_MS).toBeLessThanOrEqual(80);
  });
});

describe("scroll tick scheduler", () => {
  it("initializes on the first push and ignores sub-pixel jitter", () => {
    const scheduler = createScrollTickScheduler();
    expect(scheduler.push(0, 0)).toBeNull();
    expect(scheduler.push(0.4, 16)).toBeNull();
    expect(scheduler.push(0.8, 32)).toBeNull();
    expect(scheduler.push(0.2, 48)).toBeNull();
  });

  it("fires about once per step of travel at reading pace", () => {
    expect(DEFAULT_SCROLL_TICK_OPTIONS.stepPx).toBeGreaterThanOrEqual(220);
    expect(DEFAULT_SCROLL_TICK_OPTIONS.stepPx).toBeLessThanOrEqual(260);
    expect(DEFAULT_SCROLL_TICK_OPTIONS.minCooldownMs).toBeGreaterThanOrEqual(
      110
    );
    expect(DEFAULT_SCROLL_TICK_OPTIONS.maxCooldownMs).toBeGreaterThanOrEqual(
      220
    );
    expect(DEFAULT_SCROLL_TICK_OPTIONS.maxCooldownMs).toBeLessThanOrEqual(300);

    const scheduler = createScrollTickScheduler();
    scheduler.reset(0, 0);
    const decisions = [];
    for (let i = 1; i <= 13; i += 1) {
      decisions.push(scheduler.push(i * 20, i * 16));
    }
    expect(decisions.slice(0, 12).every((d) => d === null)).toBe(true);
    const first = decisions[12];
    expect(first).not.toBeNull();
    expect(first!.speedNorm).toBeGreaterThan(0.25);
    expect(first!.speedNorm).toBeLessThan(0.6);
    expect(first!.cooldownMs).toBeGreaterThanOrEqual(
      DEFAULT_SCROLL_TICK_OPTIONS.minCooldownMs
    );
    expect(first!.cooldownMs).toBeLessThanOrEqual(
      DEFAULT_SCROLL_TICK_OPTIONS.maxCooldownMs
    );
  });

  it("never fires faster than the cooldown allows", () => {
    const scheduler = createScrollTickScheduler();
    scheduler.reset(0, 0);
    const first = scheduler.push(300, 16);
    expect(first).not.toBeNull();
    expect(first!.cooldownMs).toBeGreaterThanOrEqual(
      DEFAULT_SCROLL_TICK_OPTIONS.minCooldownMs
    );
    const withinCooldown = scheduler.push(600, 40);
    expect(withinCooldown).toBeNull();

    // Once the cooldown has elapsed, banked travel earns its next tick.
    const after = scheduler.push(620, 320);
    expect(after).not.toBeNull();
    const tooSoon = scheduler.push(900, 330);
    expect(tooSoon).toBeNull();
  });

  it("keeps trackpad flings sparse", () => {
    const scheduler = createScrollTickScheduler();
    scheduler.reset(0, 0);
    let ticks = 0;
    let lastCooldown = 0;
    let lastSpeed = 0;
    // 60fps fling: 180px per frame (~11 px/ms), far above the speed ceiling.
    for (let frame = 1; frame <= 60; frame += 1) {
      const decision = scheduler.push(frame * 180, frame * 16);
      if (decision) {
        ticks += 1;
        lastCooldown = decision.cooldownMs;
        lastSpeed = decision.speedNorm;
      }
    }
    expect(ticks).toBeGreaterThanOrEqual(3);
    expect(ticks).toBeLessThanOrEqual(4);
    expect(lastSpeed).toBeGreaterThan(0.9);
    expect(lastCooldown).toBeCloseTo(
      DEFAULT_SCROLL_TICK_OPTIONS.maxCooldownMs,
      0
    );
    expect(lastCooldown).toBeGreaterThan(
      DEFAULT_SCROLL_TICK_OPTIONS.minCooldownMs
    );
  });

  it("caps the tick rate at about four per second across scroll speeds", () => {
    const speeds = [0.3, 0.5, 0.7, 0.9, 1.1, 1.3, 1.6, 2, 2.5, 3, 5, 10];
    const frames = 250; // 4 seconds at 60fps
    for (const speed of speeds) {
      const scheduler = createScrollTickScheduler();
      scheduler.reset(0, 0);
      let ticks = 0;
      let y = 0;
      for (let frame = 1; frame <= frames; frame += 1) {
        y += speed * 16;
        if (scheduler.push(y, frame * 16)) ticks += 1;
      }
      const rate = ticks / (frames * 0.016);
      expect(rate, `speed ${speed} px/ms`).toBeLessThanOrEqual(4.05);
      if (speed >= 0.7 && speed <= 1.0) {
        expect(rate, `reading speed ${speed} px/ms`).toBeGreaterThanOrEqual(
          2.2
        );
      }
    }
  });

  it("turns an anchor jump into a single detent, not a burst", () => {
    const scheduler = createScrollTickScheduler();
    scheduler.reset(0, 0);
    expect(scheduler.push(5000, 16)).not.toBeNull();
    expect(scheduler.push(5040, 32)).toBeNull();
    expect(scheduler.push(5060, 48)).toBeNull();
    expect(scheduler.push(5200, 64)).toBeNull();
    expect(scheduler.push(5220, 400)).not.toBeNull();
  });

  it("forgets momentum across a pause", () => {
    const scheduler = createScrollTickScheduler();
    scheduler.reset(0, 0);
    let flingSpeed = 0;
    for (let frame = 1; frame <= 10; frame += 1) {
      const decision = scheduler.push(frame * 180, frame * 16);
      if (decision) flingSpeed = Math.max(flingSpeed, decision.speedNorm);
    }
    expect(flingSpeed).toBeGreaterThan(0.8);

    // Pause for 600ms, then resume with a gentle 12px/frame drift.
    let y = 1800;
    let now = 160;
    let slowSpeed: number | null = null;
    for (let frame = 0; frame < 30 && slowSpeed === null; frame += 1) {
      now += frame === 0 ? 600 : 16;
      y += 12;
      const decision = scheduler.push(y, now);
      if (decision) slowSpeed = decision.speedNorm;
    }
    expect(slowSpeed).not.toBeNull();
    expect(slowSpeed!).toBeLessThan(0.5);
    expect(slowSpeed!).toBeLessThan(flingSpeed);
  });

  it("resets cleanly for a new page or scroller", () => {
    const scheduler = createScrollTickScheduler();
    scheduler.reset(0, 0);
    expect(scheduler.push(300, 16)).not.toBeNull();
    scheduler.reset(500, 1000);
    expect(scheduler.push(500, 1016)).toBeNull();
    expect(scheduler.push(560, 1032)).toBeNull();
    expect(scheduler.push(700, 1048)).toBeNull();
    expect(scheduler.push(800, 1064)).not.toBeNull();
  });

  it("accepts custom options", () => {
    const scheduler = createScrollTickScheduler({
      stepPx: 50,
      minCooldownMs: 10,
      maxCooldownMs: 20,
    });
    scheduler.reset(0, 0);
    expect(scheduler.push(30, 16)).toBeNull();
    expect(scheduler.push(60, 32)).not.toBeNull();
    expect(scheduler.push(100, 38)).toBeNull();
    expect(scheduler.push(130, 56)).not.toBeNull();
  });
});

describe("cooldown gate", () => {
  it("lets the first call through and throttles the follow-ups", () => {
    const gate = createCooldownGate(40);
    expect(gate(1000)).toBe(true);
    expect(gate(1001)).toBe(false);
    expect(gate(1039)).toBe(false);
    expect(gate(1040)).toBe(true);
    expect(gate(1079)).toBe(false);
    expect(gate(1080)).toBe(true);
  });
});

describe("pickNoiseOffset", () => {
  it("keeps noise bursts inside the shared buffer", () => {
    expect(pickNoiseOffset(0, 0.4, 0.03)).toBe(0);
    expect(pickNoiseOffset(1, 0.4, 0.03)).toBeCloseTo(0.37, 6);
    expect(pickNoiseOffset(4, 0.4, 0.03)).toBeCloseTo(0.37, 6);
    expect(pickNoiseOffset(-2, 0.4, 0.03)).toBe(0);
    expect(pickNoiseOffset(0.5, 0.4, 0)).toBeCloseTo(0.2, 6);
    expect(pickNoiseOffset(0.5, 0.4, -1)).toBeCloseTo(0.2, 6);
  });
});
