"use client";

import * as React from "react";
import { cancelFrame, frame, useMotionValue } from "motion/react";
import { cn } from "@/lib/utils";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(cb: () => void) {
  const mql = window.matchMedia(REDUCED_MOTION_QUERY);
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
}

export function useReducedMotion(): boolean {
  return React.useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false
  );
}

export type Tone = "signal" | "warn" | "cool" | "rose" | "ink";

const TONE_BOX: Record<Tone, string> = {
  signal: "border-signal/45 bg-signal/15 text-signal",
  warn: "border-warn/45 bg-warn/15 text-warn",
  cool: "border-cool/45 bg-cool/15 text-cool",
  rose: "border-rose/45 bg-rose/15 text-rose",
  ink: "border-hairline bg-surface text-foreground",
};

const TONE_DOT: Record<Tone, string> = {
  signal: "bg-signal",
  warn: "bg-warn",
  cool: "bg-cool",
  rose: "bg-rose",
  ink: "bg-muted-foreground/50",
};

export function Stage({
  className,
  children,
  ref,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      ref={ref}
      className={cn(
        "stage-dots border-hairline bg-background/60 relative overflow-hidden rounded-lg border",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function StageCard({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "border-hairline bg-background min-w-0 rounded-lg border",
        className
      )}
      {...props}
    />
  );
}

export function StageBar({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "border-hairline flex h-9 items-center justify-between gap-3 border-b px-3 text-xs",
        className
      )}
      {...props}
    />
  );
}

export function StatTile({
  label,
  tone,
  note,
  className,
  children,
}: {
  label: React.ReactNode;
  tone?: Tone;
  note?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "border-hairline bg-background rounded-lg border px-3 py-2.5",
        className
      )}
    >
      <div className="label-mono flex items-center gap-1.5">
        {tone ? (
          <span className={cn("size-1.5 rounded-full", TONE_DOT[tone])} />
        ) : null}
        {label}
      </div>
      <div className="num mt-1.5 text-xl leading-none">{children}</div>
      {note ? (
        <div className="text-muted-foreground mt-1.5 text-xs leading-snug">
          {note}
        </div>
      ) : null}
    </div>
  );
}

export function TonePill({
  tone = "ink",
  className,
  children,
  ...props
}: React.ComponentProps<"span"> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "border-hairline bg-surface text-muted-foreground inline-flex h-5 items-center gap-1.5 rounded-full border px-2 text-[11px] font-medium whitespace-nowrap",
        className
      )}
      {...props}
    >
      <span
        className={cn(
          "size-1.5 rounded-full transition-colors duration-200",
          TONE_DOT[tone]
        )}
      />
      {children}
    </span>
  );
}

export function IconChip({
  tone = "ink",
  className,
  ...props
}: React.ComponentProps<"span"> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex size-6 shrink-0 items-center justify-center rounded-md border [&_svg]:size-3.5",
        TONE_BOX[tone],
        className
      )}
      {...props}
    />
  );
}

export function ToneBadge({
  tone = "ink",
  className,
  ...props
}: React.ComponentProps<"span"> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-md border px-2 text-xs font-medium whitespace-nowrap",
        TONE_BOX[tone],
        className
      )}
      {...props}
    />
  );
}

export function MeterBar({
  value,
  tone = "cool",
  dashed = false,
  className,
}: {
  value: number;
  tone?: Tone;
  dashed?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "block h-1.5 min-w-0 overflow-hidden rounded-full",
        dashed ? "border-hairline border border-dashed" : "bg-hairline",
        className
      )}
    >
      <span
        className={cn(
          "ease-out block size-full origin-left rounded-full transition-[transform,background-color] duration-500",
          TONE_DOT[tone]
        )}
        style={{ transform: `scaleX(${Math.min(1, Math.max(0, value))})` }}
      />
    </span>
  );
}

export function useStageActive(ref: React.RefObject<HTMLElement | null>): boolean {
  const reduced = useReducedMotion();
  const [inView, setInView] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.15 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [ref]);

  return inView && !reduced;
}

export function useStageClock(active: boolean) {
  const clock = useMotionValue(0);

  React.useEffect(() => {
    if (!active) return;
    const onFrame = ({ delta }: { delta: number }) => {
      clock.set(clock.get() + Math.min(delta, 64) / 1000);
    };
    frame.update(onFrame, true);
    return () => cancelFrame(onFrame);
  }, [active, clock]);

  return clock;
}

export function useStageInterval(
  active: boolean,
  ms: number,
  callback: () => void
) {
  const ref = React.useRef(callback);
  React.useEffect(() => {
    ref.current = callback;
  });

  React.useEffect(() => {
    if (!active) return;
    const id = setInterval(() => ref.current(), ms);
    return () => clearInterval(id);
  }, [active, ms]);
}
