"use client";

import * as React from "react";
import { motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import {
  type PositionAnchor,
  useReadingPosition,
} from "@/components/book/reading-position";
import { cn } from "@/lib/utils";

interface Mark extends PositionAnchor {
  top: number;
}

const HEADER_OFFSET = 88;

export function ReadingRail() {
  const { anchors, active, pin } = useReadingPosition();
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 32,
    mass: 0.3,
  });
  const [marks, setMarks] = React.useState<Mark[]>([]);

  const ids = React.useMemo(() => anchors.map((a) => a.id).join("|"), [anchors]);

  React.useEffect(() => {
    if (!ids) {
      const reset = requestAnimationFrame(() => setMarks([]));
      return () => cancelAnimationFrame(reset);
    }
    const measure = () => {
      const travel = document.documentElement.scrollHeight - window.innerHeight;
      if (travel <= 40) {
        setMarks([]);
        return;
      }
      const next: Mark[] = [];
      for (const anchor of anchors) {
        const el = document.getElementById(anchor.id);
        if (!el) continue;
        const y = el.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET;
        next.push({ ...anchor, top: Math.min(1, Math.max(0, y / travel)) });
      }
      setMarks(next);
    };
    const initial = requestAnimationFrame(measure);
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(initial);
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [ids, anchors]);

  if (marks.length < 2) return null;

  return (
    <nav
      aria-label="Sections"
      style={{ right: "calc(1.5rem + var(--ask-ai-w, 0rem))" }}
      className="fixed top-1/2 z-40 hidden -translate-y-1/2 transition-[right] duration-300 ease-[var(--ease-out)] motion-reduce:transition-none lg:block"
    >
      <div className="relative h-[min(50vh,20rem)] w-4">
        <span className="bg-hairline absolute inset-y-0 left-1/2 w-px -translate-x-1/2" />
        <motion.span
          style={{ scaleY: progress }}
          className="bg-signal/70 absolute inset-y-0 left-1/2 w-px origin-top -translate-x-1/2"
        />
        {marks.map((mark) => {
          const isActive = mark.id === active;
          return (
            <button
              key={mark.id}
              type="button"
              onClick={() => {
                pin(mark.id);
                document.getElementById(mark.id)?.scrollIntoView({
                  behavior: reduced ? "auto" : "smooth",
                  block: "start",
                });
              }}
              aria-current={isActive ? "true" : undefined}
              className="group absolute left-1/2 flex h-6 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center outline-none"
              style={{ top: `${mark.top * 100}%` }}
            >
              <span
                className={cn(
                  "block rounded-full transition-[width,height,background-color] duration-300 ease-[var(--ease-out)]",
                  isActive
                    ? "bg-signal size-[7px]"
                    : "bg-foreground/25 group-hover:bg-foreground/60 size-[5px]"
                )}
              />
              <span
                role="tooltip"
                className="border-hairline bg-background/90 text-muted-foreground group-hover:text-foreground pointer-events-none absolute top-1/2 right-full mr-2 -translate-y-1/2 rounded-[4px] border px-2 py-1 font-serif text-[0.75rem] leading-none whitespace-nowrap opacity-0 backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                {mark.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
