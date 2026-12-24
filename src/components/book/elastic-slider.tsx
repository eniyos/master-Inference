"use client";

import * as React from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { createCooldownGate, SLIDER_TICK_COOLDOWN_MS } from "@/lib/sound-design";
import { playSliderTick } from "@/lib/sounds";
import { cn } from "@/lib/utils";

const useIsomorphicLayoutEffect =
  typeof document !== "undefined" ? React.useLayoutEffect : React.useEffect;

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function decimalsFor(step: number) {
  const s = step.toString();
  const idx = s.indexOf(".");
  return idx === -1 ? 0 : s.length - idx - 1;
}

function roundToStep(value: number, step: number) {
  return parseFloat((Math.round(value / step) * step).toFixed(decimalsFor(step)));
}

function useControllableState({
  prop,
  defaultProp,
  onChange = () => {},
}: {
  prop?: number;
  defaultProp: number;
  onChange?: (val: number) => void;
}): [number, (next: number | ((prev: number) => number)) => void] {
  const [uncontrolled, setUncontrolled] = React.useState(defaultProp);
  const prevRef = React.useRef(uncontrolled);
  const onChangeRef = React.useRef(onChange);

  useIsomorphicLayoutEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  React.useEffect(() => {
    if (prevRef.current !== uncontrolled) {
      onChangeRef.current?.(uncontrolled);
      prevRef.current = uncontrolled;
    }
  }, [uncontrolled]);

  const isControlled = prop !== undefined;
  const value = isControlled ? prop : uncontrolled;

  const setValue = React.useCallback(
    (next: number | ((prev: number) => number)) => {
      if (isControlled) {
        const resolved = typeof next === "function" ? next(prop) : next;
        if (resolved !== prop) onChangeRef.current?.(resolved);
      } else {
        setUncontrolled(next);
      }
    },
    [isControlled, prop]
  );

  return [value, setValue];
}

export function ElasticSlider({
  label,
  value,
  defaultValue,
  onValueChange,
  min = 0,
  max = 1,
  step = 0.01,
  formatValue,
  className,
  "aria-label": ariaLabel,
}: {
  label: React.ReactNode;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  formatValue?: (value: number) => string;
  className?: string;
  "aria-label"?: string;
}) {
  const [current, setCurrent] = useControllableState({
    prop: value,
    defaultProp: defaultValue ?? min,
    onChange: onValueChange,
  });

  const reduced = useReducedMotion();
  const containerRef = React.useRef<HTMLDivElement>(null);
  const trackRef = React.useRef<HTMLDivElement>(null);
  const labelRef = React.useRef<HTMLSpanElement>(null);
  const valueRef = React.useRef<HTMLSpanElement>(null);

  const [dragging, setDragging] = React.useState(false);
  const [moved, setMoved] = React.useState(false);
  const [hovered, setHovered] = React.useState(false);
  const [focusVisible, setFocusVisible] = React.useState(false);

  const pointerOriginRef = React.useRef<{ x: number; y: number } | null>(null);
  const pointerFocusedRef = React.useRef(false);
  const clickOnlyRef = React.useRef(true);
  const animRef = React.useRef<ReturnType<typeof animate> | null>(null);
  const rectRef = React.useRef<DOMRect | null>(null);
  const scaleRef = React.useRef(1);
  const sliderTickGateRef = React.useRef<((nowMs: number) => boolean) | null>(
    null
  );
  const lastSliderTickValueRef = React.useRef(current);

  const pct = ((current - min) / (max - min)) * 100;
  const active = dragging || hovered;
  const displayValue = formatValue
    ? formatValue(current)
    : current.toFixed(decimalsFor(step));

  const pctMotion = useMotionValue(pct);
  const fillWidth = useTransform(pctMotion, (v) => `${v}%`);
  const handleLeft = useTransform(pctMotion, (v) => `max(4px, calc(${v}% - 8px))`);
  const overshoot = useMotionValue(0);
  const trackWidth = useTransform(overshoot, (v) => `calc(100% + ${Math.abs(v)}px)`);
  const trackX = useTransform(overshoot, (v) => (v < 0 ? v : 0));

  React.useEffect(() => {
    if (!dragging && !animRef.current) {
      pctMotion.jump(pct);
    }
  }, [pct, dragging, pctMotion]);

  const valueFromClientX = React.useCallback(
    (clientX: number) => {
      const rect = rectRef.current;
      if (!rect) return min;
      const t = clamp(
        (clientX - rect.left) /
          scaleRef.current /
          (containerRef.current?.offsetWidth ?? rect.width),
        0,
        1
      );
      return clamp(min + t * (max - min), min, max);
    },
    [min, max]
  );

  const toPct = React.useCallback(
    (val: number) => ((val - min) / (max - min)) * 100,
    [min, max]
  );

  const springToPct = React.useCallback(
    (targetPct: number) => {
      animRef.current?.stop();
      if (reduced) {
        pctMotion.jump(targetPct);
        animRef.current = null;
        return;
      }
      animRef.current = animate(pctMotion, targetPct, {
        type: "spring",
        stiffness: 300,
        damping: 25,
        mass: 0.8,
        onComplete: () => {
          animRef.current = null;
        },
      });
    },
    [pctMotion, reduced]
  );

  const tickSlider = React.useCallback(
    (nextValue: number) => {
      if (nextValue === lastSliderTickValueRef.current) return;
      lastSliderTickValueRef.current = nextValue;
      if (!sliderTickGateRef.current) {
        sliderTickGateRef.current = createCooldownGate(SLIDER_TICK_COOLDOWN_MS);
      }
      if (!sliderTickGateRef.current(performance.now())) return;
      const ratio = max > min ? (nextValue - min) / (max - min) : 0.5;
      playSliderTick(ratio);
    },
    [min, max]
  );

  const computeOvershoot = React.useCallback((clientX: number, dir: number) => {
    const rect = rectRef.current;
    if (!rect) return 0;
    const dist = Math.max(0, (dir < 0 ? rect.left - clientX : clientX - rect.right) - 32);
    return 8 * dir * Math.sqrt(Math.min(dist / 200, 1));
  }, []);

  const onPointerDown = React.useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    pointerOriginRef.current = { x: e.clientX, y: e.clientY };
    lastSliderTickValueRef.current = current;
    clickOnlyRef.current = true;
    setDragging(true);
    pointerFocusedRef.current = true;
    setFocusVisible(false);
    trackRef.current?.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      pointerFocusedRef.current = false;
    });
    const el = containerRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      rectRef.current = rect;
      scaleRef.current = rect.width / el.offsetWidth;
    }
  }, [current]);

  const onPointerMove = React.useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragging || !pointerOriginRef.current) return;
      const dx = e.clientX - pointerOriginRef.current.x;
      const dy = e.clientY - pointerOriginRef.current.y;
      if (clickOnlyRef.current && Math.hypot(dx, dy) > 3) {
        clickOnlyRef.current = false;
        setMoved(true);
      }
      if (clickOnlyRef.current) return;
      const rect = rectRef.current;
      if (rect && !reduced) {
        if (e.clientX < rect.left) overshoot.jump(computeOvershoot(e.clientX, -1));
        else if (e.clientX > rect.right) overshoot.jump(computeOvershoot(e.clientX, 1));
        else overshoot.jump(0);
      }
      const next = valueFromClientX(e.clientX);
      animRef.current?.stop();
      animRef.current = null;
      pctMotion.jump(toPct(next));
      const rounded = roundToStep(next, step);
      tickSlider(rounded);
      setCurrent(rounded);
    },
    [
      dragging,
      valueFromClientX,
      toPct,
      setCurrent,
      step,
      pctMotion,
      overshoot,
      computeOvershoot,
      reduced,
      tickSlider,
    ]
  );

  const onPointerUp = React.useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragging) return;
      if (clickOnlyRef.current) {
        const raw = valueFromClientX(e.clientX);
        let snapped: number;
        if ((max - min) / step <= 10) {
          snapped = clamp(min + Math.round((raw - min) / step) * step, min, max);
        } else {
          const frac = (raw - min) / (max - min);
          const tenth = Math.round(10 * frac) / 10;
          snapped = Math.abs(frac - tenth) <= 0.03125 ? min + tenth * (max - min) : raw;
        }
        springToPct(toPct(snapped));
        const rounded = roundToStep(snapped, step);
        tickSlider(rounded);
        setCurrent(rounded);
      }
      if (!reduced && overshoot.get() !== 0) {
        animate(overshoot, 0, {
          type: "spring",
          visualDuration: 0.35,
          bounce: 0.15,
        });
      }
      setDragging(false);
      setMoved(false);
      pointerOriginRef.current = null;
    },
    [
      dragging,
      valueFromClientX,
      toPct,
      setCurrent,
      min,
      max,
      step,
      springToPct,
      overshoot,
      reduced,
      tickSlider,
    ]
  );

  const onKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      const delta = e.shiftKey ? 10 * step : step;
      let next: number | null = null;
      switch (e.key) {
        case "ArrowRight":
        case "ArrowUp":
          next = current + delta;
          break;
        case "ArrowLeft":
        case "ArrowDown":
          next = current - delta;
          break;
        case "Home":
          next = min;
          break;
        case "End":
          next = max;
          break;
        default:
          return;
      }
      e.preventDefault();
      setFocusVisible(true);
      const clamped = roundToStep(clamp(next, min, max), step);
      tickSlider(clamped);
      springToPct(toPct(clamped));
      setCurrent(clamped);
    },
    [current, min, max, step, springToPct, tickSlider, toPct, setCurrent]
  );

  const [overlapBounds, setOverlapBounds] = React.useState({
    left: 38,
    right: 72,
  });

  useIsomorphicLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const width = el.offsetWidth;
      if (width <= 0) return;
      const lbl = labelRef.current;
      const val = valueRef.current;
      const left = lbl ? ((16 + lbl.offsetWidth + 8) / width) * 100 : 38;
      const right = val ? ((width - 4 - val.offsetWidth - 8) / width) * 100 : 72;
      setOverlapBounds((prev) =>
        prev.left === left && prev.right === right ? prev : { left, right }
      );
    };
    measure();
    const obs = new ResizeObserver(measure);
    obs.observe(el);
    if (labelRef.current) obs.observe(labelRef.current);
    if (valueRef.current) obs.observe(valueRef.current);
    return () => obs.disconnect();
  }, [label, displayValue]);

  const overText = pct < overlapBounds.left || pct > overlapBounds.right;
  const stepCount = (max - min) / step;

  return (
    <div
      ref={containerRef}
      data-slot="elastic-slider"
      className={cn(
        "[--elastic-slider-height:--spacing(9)] [--elastic-slider-radius:var(--radius-lg)]",
        "[--elastic-slider-bg:var(--muted)]",
        "[--elastic-slider-fill:var(--muted-foreground)]/10",
        "[--elastic-slider-fill-active:var(--muted-foreground)]/20",
        "[--elastic-slider-hash:var(--muted-foreground)]/30",
        "[--elastic-slider-handle:var(--foreground)]",
        "[--elastic-slider-label:var(--muted-foreground)]",
        "[--elastic-slider-focus:var(--foreground)]",
        "relative h-(--elastic-slider-height)",
        className
      )}
    >
      <motion.div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        data-slot="elastic-slider-track"
        data-active={active}
        data-focus-visible={focusVisible}
        aria-label={ariaLabel ?? (typeof label === "string" ? label : undefined)}
        aria-orientation="horizontal"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={current}
        aria-valuetext={displayValue}
        className={cn(
          "group/elastic-slider absolute inset-0 cursor-pointer touch-none overflow-hidden rounded-(--elastic-slider-radius) bg-(--elastic-slider-bg) outline-none select-none",
          "data-[focus-visible=true]:ring-2 data-[focus-visible=true]:ring-ring/50 data-[focus-visible=true]:ring-offset-1 data-[focus-visible=true]:ring-offset-background"
        )}
        style={{ width: trackWidth, x: trackX }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onFocus={() => {
          if (!pointerFocusedRef.current) setFocusVisible(true);
        }}
        onBlur={() => setFocusVisible(false)}
        onKeyDown={onKeyDown}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <div
          data-slot="elastic-slider-hash-marks"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        >
          {Array.from(
            { length: stepCount <= 10 ? Math.max(0, Math.round(stepCount) - 1) : 9 },
            (_, idx) => (
              <div
                key={idx}
                className="absolute top-1/2 h-2 w-px -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors duration-200 bg-transparent group-data-[active=true]/elastic-slider:bg-(--elastic-slider-hash)"
                style={{
                  left: `${
                    stepCount <= 10
                      ? ((idx + 1) * step) / (max - min) * 100
                      : (idx + 1) * 10
                  }%`,
                }}
              />
            )
          )}
        </div>
        <motion.div
          data-slot="elastic-slider-fill"
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 transition-colors bg-(--elastic-slider-fill) group-data-[active=true]/elastic-slider:bg-(--elastic-slider-fill-active)"
          style={{ width: fillWidth }}
        />
        <motion.div
          data-slot="elastic-slider-handle"
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 h-5 w-1 rounded-full bg-(--elastic-slider-handle)"
          style={{ left: handleLeft, y: "-50%" }}
          animate={{
            opacity: active ? (overText ? 0.1 : moved ? 0.8 : 0.5) : 0,
            scaleX: active ? 1 : 0.25,
            scaleY: active && overText ? 0.75 : 1,
          }}
          transition={
            reduced
              ? { duration: 0 }
              : {
                  scaleX: { type: "spring", visualDuration: 0.25, bounce: 0.15 },
                  scaleY: { type: "spring", visualDuration: 0.2, bounce: 0.1 },
                  opacity: { duration: 0.15 },
                }
          }
        />
        <span
          ref={labelRef}
          data-slot="elastic-slider-label"
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 inline-flex -translate-y-1/2 items-center text-sm/none font-medium text-(--elastic-slider-label) transition-colors"
        >
          {label}
        </span>
        <span
          ref={valueRef}
          data-slot="elastic-slider-value"
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 font-mono text-sm/none font-medium transition-colors text-(--elastic-slider-label) group-data-[active=true]/elastic-slider:text-(--elastic-slider-focus)"
        >
          {displayValue}
        </span>
      </motion.div>
    </div>
  );
}
