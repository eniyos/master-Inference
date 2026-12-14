"use client";

import * as React from "react";
import {
  isSoundEnabled,
  playClick,
  playScrollTick,
  playSliderTick,
  setSoundEnabled,
  subscribeSoundEnabled,
  unlockAudio,
} from "@/lib/sounds";

const INTERACTIVE_SELECTOR =
  'a[href], button, [role="button"], [role="tab"], [role="menuitem"], [role="option"], summary, label[for], input[type="checkbox"], input[type="radio"], select';

const SCROLL_STEP_PX = 104;
const SCROLL_COOLDOWN_MS = 64;
const SLIDER_COOLDOWN_MS = 38;

export function SoundEffects() {
  React.useEffect(() => {
    let lastY = window.scrollY;
    let accum = 0;
    let lastScrollSoundAt = 0;
    let lastSliderSoundAt = 0;
    let lastScrollTime = performance.now();

    const onPointerDown = (e: PointerEvent) => {
      unlockAudio();
      const target = e.target;
      if (!(target instanceof Element)) return;
      const hit = target.closest(INTERACTIVE_SELECTOR);
      if (!hit) return;
      if (hit.hasAttribute("data-no-sound")) return;
      if (hit instanceof HTMLButtonElement && hit.disabled) return;
      if (hit.getAttribute("aria-disabled") === "true") return;

      const tag = hit.tagName;
      if (tag === "A") {
        playClick("link");
      } else {
        playClick("button");
      }
    };

    const onWheelOrTouch = () => {
      unlockAudio();
    };

    const onScroll = () => {
      const now = performance.now();
      const currentY = window.scrollY;
      const dy = Math.abs(currentY - lastY);
      lastY = currentY;

      if (dy < 1) return;

      // Smooth anchor jumps shouldn't spam detents; clamp single-frame accumulation
      const cappedDy = Math.min(dy, SCROLL_STEP_PX * 1.5);
      accum += cappedDy;

      const dt = Math.max(8, now - lastScrollTime);
      lastScrollTime = now;

      if (
        accum >= SCROLL_STEP_PX &&
        now - lastScrollSoundAt >= SCROLL_COOLDOWN_MS
      ) {
        accum = accum % SCROLL_STEP_PX;
        lastScrollSoundAt = now;
        const speedNorm = Math.min(1, dy / (dt * 2.5));
        playScrollTick(speedNorm);
      }
    };

    const onInput = (e: Event) => {
      const target = e.target;
      if (!(target instanceof HTMLInputElement) || target.type !== "range") {
        return;
      }
      const now = performance.now();
      if (now - lastSliderSoundAt < SLIDER_COOLDOWN_MS) return;
      lastSliderSoundAt = now;

      const min = Number(target.min || 0);
      const max = Number(target.max || 100);
      const val = Number(target.value || 0);
      const ratio = max > min ? (val - min) / (max - min) : 0.5;
      playSliderTick(ratio);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      unlockAudio();
      if (e.defaultPrevented || e.repeat || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }

      const target = e.target;
      const inEditable =
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT");

      if (!inEditable && e.key.toLowerCase() === "m") {
        setSoundEnabled(!isSoundEnabled());
        return;
      }

      if (
        !inEditable &&
        (e.key === "Enter" || e.key === " ") &&
        target instanceof Element &&
        target.matches(INTERACTIVE_SELECTOR) &&
        !target.hasAttribute("data-no-sound")
      ) {
        playClick("button");
      }
    };

    window.addEventListener("pointerdown", onPointerDown, {
      capture: true,
      passive: true,
    });
    window.addEventListener("wheel", onWheelOrTouch, { passive: true });
    window.addEventListener("touchstart", onWheelOrTouch, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("input", onInput, { capture: true, passive: true });
    window.addEventListener("keydown", onKeyDown, { capture: true });

    return () => {
      window.removeEventListener("pointerdown", onPointerDown, {
        capture: true,
      });
      window.removeEventListener("wheel", onWheelOrTouch);
      window.removeEventListener("touchstart", onWheelOrTouch);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("input", onInput, { capture: true });
      window.removeEventListener("keydown", onKeyDown, { capture: true });
    };
  }, []);

  return null;
}

export function SoundToggle() {
  const enabled = React.useSyncExternalStore(
    subscribeSoundEnabled,
    isSoundEnabled,
    () => true
  );

  return (
    <button
      type="button"
      data-no-sound
      onClick={() => setSoundEnabled(!enabled)}
      aria-pressed={enabled}
      aria-label={enabled ? "Mute UI sounds" : "Enable UI sounds"}
      title={enabled ? "Sounds on (M to mute)" : "Sounds muted (M to enable)"}
      className="text-muted-foreground hover:text-foreground -m-1.5 inline-flex size-11 shrink-0 items-center justify-center rounded-md transition-colors"
    >
      {enabled ? (
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
          <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
        </svg>
      ) : (
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <line x1="22" y1="9" x2="16" y2="15" />
          <line x1="16" y1="9" x2="22" y2="15" />
        </svg>
      )}
    </button>
  );
}
