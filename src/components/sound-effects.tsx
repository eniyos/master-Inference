"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import {
  isSoundEnabled,
  playClick,
  playScrollTick,
  playSliderTick,
  setSoundEnabled,
  subscribeSoundEnabled,
  unlockAudio,
} from "@/lib/sounds";
import {
  createCooldownGate,
  createScrollTickScheduler,
  SLIDER_TICK_COOLDOWN_MS,
  type ScrollTickScheduler,
} from "@/lib/sound-design";

const INTERACTIVE_SELECTOR = [
  "a[href]",
  "button",
  "[role='button']",
  "[role='link']",
  "[role='tab']",
  "[role='menuitem']",
  "[role='menuitemradio']",
  "[role='menuitemcheckbox']",
  "[role='option']",
  "[role='switch']",
  "[role='checkbox']",
  "[role='radio']",
  "summary",
  "label[for]",
  "input[type='checkbox']",
  "input[type='radio']",
  "select",
].join(", ");

// Client-side navigation resets scroll position; stay quiet briefly so that
// reset never reads as a user scroll tick.
const ROUTE_SCROLL_QUIET_MS = 260;

function findInteractiveTarget(target: EventTarget | null): Element | null {
  if (!(target instanceof Element)) return null;
  const hit = target.closest(INTERACTIVE_SELECTOR);
  if (!hit) return null;
  if (hit.closest("[data-no-sound]")) return null;
  if (hit.matches(":disabled")) return null;
  if (hit.getAttribute("aria-disabled") === "true") return null;
  return hit;
}

function clickVariantFor(hit: Element): "button" | "link" {
  return hit.tagName === "A" || hit.getAttribute("role") === "link"
    ? "link"
    : "button";
}

export function SoundEffects() {
  const pathname = usePathname();
  const windowSchedulerRef = React.useRef<ScrollTickScheduler | null>(null);
  const routeChangedAtRef = React.useRef(0);

  React.useEffect(() => {
    const scheduler = createScrollTickScheduler();
    scheduler.reset(window.scrollY, performance.now());
    windowSchedulerRef.current = scheduler;
    const elementSchedulers = new WeakMap<Element, ScrollTickScheduler>();
    const sliderGate = createCooldownGate(SLIDER_TICK_COOLDOWN_MS);

    const onPointerDown = (e: PointerEvent) => {
      unlockAudio();
      if (e.button !== 0) return;
      const hit = findInteractiveTarget(e.target);
      if (!hit) return;
      playClick(clickVariantFor(hit));
    };

    // Activating gestures only: wheel/scroll is not a user activation for Web
    // Audio in Chrome or Safari, so creating a context there only logs an
    // autoplay warning and cannot unlock. touchend and click cover iOS Safari.
    const onGestureUnlock = () => {
      unlockAudio();
    };

    const onScroll = (e: Event) => {
      const now = performance.now();
      if (now - routeChangedAtRef.current < ROUTE_SCROLL_QUIET_MS) {
        scheduler.reset(window.scrollY, now);
        return;
      }

      const target = e.target;
      if (target instanceof Element) {
        if (!target.hasAttribute("data-sound-scroll")) return;
        let elementScheduler = elementSchedulers.get(target);
        if (!elementScheduler) {
          elementScheduler = createScrollTickScheduler();
          elementScheduler.reset(target.scrollTop, now);
          elementSchedulers.set(target, elementScheduler);
          return;
        }
        const tick = elementScheduler.push(target.scrollTop, now);
        if (tick) playScrollTick(tick.speedNorm);
        return;
      }

      const tick = scheduler.push(window.scrollY, now);
      if (tick) playScrollTick(tick.speedNorm);
    };

    const onInput = (e: Event) => {
      const target = e.target;
      if (!(target instanceof HTMLInputElement) || target.type !== "range") {
        return;
      }
      if (!sliderGate(performance.now())) return;
      const min = Number(target.min || 0);
      const max = Number(target.max || 100);
      const val = Number(target.value || 0);
      playSliderTick(max > min ? (val - min) / (max - min) : 0.5);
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
      if (inEditable) {
        // The glossary command palette picks an item on Enter without firing a
        // DOM click, so give that selection the same tactile click as a tap.
        if (
          e.key === "Enter" &&
          target instanceof Element &&
          target.closest("[data-slot='command']")
        ) {
          playClick("button");
        }
        return;
      }

      if (e.key.toLowerCase() === "m") {
        setSoundEnabled(!isSoundEnabled());
        return;
      }

      if (
        (e.key === "Enter" || e.key === " ") &&
        target instanceof Element
      ) {
        const hit = findInteractiveTarget(target);
        if (hit) playClick(clickVariantFor(hit));
      }
    };

    window.addEventListener("pointerdown", onPointerDown, {
      capture: true,
      passive: true,
    });
    window.addEventListener("keydown", onKeyDown, { capture: true });
    window.addEventListener("touchend", onGestureUnlock, { passive: true });
    window.addEventListener("click", onGestureUnlock, {
      capture: true,
      passive: true,
    });
    // Capture phase so nested scrollers marked with data-sound-scroll also tick;
    // scroll events do not bubble, so a bubble-phase listener would only ever
    // see the window.
    window.addEventListener("scroll", onScroll, {
      capture: true,
      passive: true,
    });
    window.addEventListener("input", onInput, { capture: true, passive: true });

    return () => {
      window.removeEventListener("pointerdown", onPointerDown, {
        capture: true,
      });
      window.removeEventListener("keydown", onKeyDown, { capture: true });
      window.removeEventListener("touchend", onGestureUnlock);
      window.removeEventListener("click", onGestureUnlock, { capture: true });
      window.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("input", onInput, { capture: true });
      windowSchedulerRef.current = null;
    };
  }, []);

  React.useEffect(() => {
    const now = performance.now();
    routeChangedAtRef.current = now;
    windowSchedulerRef.current?.reset(window.scrollY, now);
    const raf = requestAnimationFrame(() => {
      windowSchedulerRef.current?.reset(window.scrollY, performance.now());
    });
    return () => cancelAnimationFrame(raf);
  }, [pathname]);

  return null;
}

const serverSoundEnabled = () => true;

export function SoundToggle() {
  const enabled = React.useSyncExternalStore(
    subscribeSoundEnabled,
    isSoundEnabled,
    serverSoundEnabled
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
