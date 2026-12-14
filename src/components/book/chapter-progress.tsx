"use client";

import * as React from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
} from "motion/react";
import {
  type PositionAnchor,
  useReadingPosition,
} from "@/components/book/reading-position";
import { cn } from "@/lib/utils";

const EASE_OUT_CUBIC = [0.22, 1, 0.36, 1] as const;
const EASE_PROGRESS = [0.65, 0, 0.35, 1] as const;
const SPRING_PILL = { type: "spring", bounce: 0.16, duration: 0.5 } as const;
const TRANSITION_LABEL = { duration: 0.22, ease: EASE_OUT_CUBIC } as const;
const TRANSITION_PANEL = { duration: 0.24, ease: EASE_PROGRESS } as const;

function ScrollProgressPill({
  className,
  sections,
  activeId,
  onSelectSection,
}: {
  className?: string;
  sections: PositionAnchor[];
  activeId?: string;
  onSelectSection?: (id: string) => void;
}) {
  const id = React.useId();
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
    mass: 0.3,
  });

  const [open, setOpen] = React.useState(false);
  const activeLabel = sections.find((s) => s.id === activeId)?.label;
  const [labelVersion, setLabelVersion] = React.useState(0);
  const [prevLabel, setPrevLabel] = React.useState(activeLabel);

  if (activeLabel !== prevLabel) {
    setPrevLabel(activeLabel);
    setLabelVersion((v) => v + 1);
  }

  const collapsedRef = React.useRef<HTMLDivElement>(null);
  const expandedRef = React.useRef<HTMLDivElement>(null);
  const labelRef = React.useRef<HTMLSpanElement>(null);
  const rootRef = React.useRef<HTMLDivElement>(null);

  const [collapsedSize, setCollapsedSize] = React.useState<{
    width: number;
    height: number;
  }>();
  const [expandedSize, setExpandedSize] = React.useState<{
    width: number;
    height: number;
  }>();
  const [labelWidth, setLabelWidth] = React.useState<number>();

  React.useLayoutEffect(() => {
    const measure = () => {
      if (labelRef.current) setLabelWidth(labelRef.current.offsetWidth);
      if (collapsedRef.current) {
        setCollapsedSize({
          width: collapsedRef.current.offsetWidth,
          height: collapsedRef.current.offsetHeight,
        });
      }
      if (expandedRef.current) {
        setExpandedSize({
          width: expandedRef.current.offsetWidth,
          height: expandedRef.current.offsetHeight,
        });
      }
    };
    measure();
    const obs = new ResizeObserver(measure);
    if (labelRef.current) obs.observe(labelRef.current);
    if (collapsedRef.current) obs.observe(collapsedRef.current);
    if (expandedRef.current) obs.observe(expandedRef.current);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => obs.disconnect();
  }, [sections, activeLabel]);

  React.useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const targetSize = open ? expandedSize : collapsedSize;
  const radius = open ? 26 : (collapsedSize?.height ?? 32) / 2;
  const squircle = "[corner-shape:squircle]";

  return (
    <div
      ref={rootRef}
      data-slot="scroll-progress"
      className={cn("fixed bottom-6 left-1/2 z-50 -translate-x-1/2", className)}
    >
      <div className="pointer-events-none invisible absolute" aria-hidden="true">
        <div
          ref={collapsedRef}
          className="inline-flex items-center gap-2.5 py-1.5 pr-4 pl-2"
        >
          <span className="h-5 w-5" />
          <span
            ref={labelRef}
            className="text-sm leading-none font-medium whitespace-nowrap"
          >
            {activeLabel}
          </span>
        </div>
        <div ref={expandedRef} className="w-max p-1.5">
          {sections.map((s) => (
            <div
              key={s.id}
              className="flex items-center gap-3 px-3 py-2 text-sm leading-none font-medium"
            >
              <span className="h-1.5 w-1.5" />
              <span className="whitespace-nowrap">{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      {targetSize && (
        <motion.div
          data-slot="scroll-progress-surface"
          className={cn(
            "border-border/60 bg-background/70 absolute bottom-0 left-1/2 -translate-x-1/2 overflow-hidden border shadow-lg backdrop-blur-md",
            squircle
          )}
          initial={false}
          animate={{
            width: targetSize.width,
            height: targetSize.height,
            borderRadius: radius,
          }}
          transition={reduced ? { duration: 0 } : SPRING_PILL}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {open ? (
              <motion.ul
                key="list"
                className="absolute inset-0 flex flex-col p-1.5"
                initial={{ opacity: 0, filter: reduced ? undefined : "blur(4px)" }}
                animate={{ opacity: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, filter: reduced ? undefined : "blur(4px)" }}
                transition={TRANSITION_PANEL}
              >
                {sections.map((s, idx) => {
                  const isActive = s.id === activeId;
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectSection?.(s.id);
                          setOpen(false);
                          document.getElementById(s.id)?.scrollIntoView({
                            behavior: reduced ? "auto" : "smooth",
                            block: "start",
                          });
                        }}
                        className={cn(
                          "relative flex w-full items-center gap-3 rounded-[14px] px-3 py-2 text-left text-sm leading-none font-medium transition-colors",
                          squircle,
                          isActive
                            ? "text-foreground"
                            : "text-foreground/55 hover:text-foreground/80"
                        )}
                      >
                        {isActive && (
                          <motion.span
                            layoutId={`${id}-active`}
                            className={cn(
                              "bg-foreground/10 absolute inset-0 rounded-[14px]",
                              squircle
                            )}
                            transition={reduced ? { duration: 0 } : SPRING_PILL}
                          />
                        )}
                        <motion.span
                          className={cn(
                            "relative h-1.5 w-1.5 shrink-0 rounded-full",
                            isActive ? "bg-foreground" : "bg-foreground/30"
                          )}
                          initial={
                            reduced
                              ? undefined
                              : { opacity: 0, y: 4, filter: "blur(3px)" }
                          }
                          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                          transition={{
                            duration: 0.3,
                            ease: EASE_PROGRESS,
                            delay: reduced ? 0 : 0.04 + 0.03 * idx,
                          }}
                        />
                        <motion.span
                          className="relative whitespace-nowrap"
                          initial={
                            reduced
                              ? undefined
                              : { opacity: 0, y: 4, filter: "blur(3px)" }
                          }
                          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                          transition={{
                            duration: 0.3,
                            ease: EASE_PROGRESS,
                            delay: reduced ? 0 : 0.04 + 0.03 * idx,
                          }}
                        >
                          {s.label}
                        </motion.span>
                      </button>
                    </li>
                  );
                })}
              </motion.ul>
            ) : (
              <motion.button
                key="pill"
                type="button"
                onClick={() => setOpen(true)}
                aria-label="Show sections"
                className="absolute inset-0 flex items-center gap-2.5 py-1.5 pr-4 pl-2"
                initial={{ opacity: 0, filter: reduced ? undefined : "blur(4px)" }}
                animate={{ opacity: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, filter: reduced ? undefined : "blur(4px)" }}
                transition={TRANSITION_PANEL}
              >
                <span className="shrink-0">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-5 w-5 -rotate-90"
                    aria-hidden="true"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="10"
                      fill="none"
                      strokeWidth="2.5"
                      className="stroke-foreground/15"
                    />
                    <motion.circle
                      cx="12"
                      cy="12"
                      r="10"
                      fill="none"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      className="stroke-foreground"
                      style={{ pathLength: progress }}
                    />
                  </svg>
                </span>
                <span
                  className="relative h-5 shrink-0"
                  style={{ width: labelWidth }}
                >
                  <AnimatePresence initial={false}>
                    {activeLabel && (
                      <motion.span
                        key={labelVersion}
                        data-slot="scroll-progress-label"
                        className="absolute inset-0 flex items-center text-sm leading-none font-medium whitespace-nowrap"
                        initial={
                          reduced
                            ? false
                            : { opacity: 0, y: 5, filter: "blur(4px)" }
                        }
                        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                        exit={
                          reduced
                            ? undefined
                            : { opacity: 0, y: -5, filter: "blur(4px)" }
                        }
                        transition={
                          reduced ? { duration: 0 } : TRANSITION_LABEL
                        }
                      >
                        {activeLabel}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
              </motion.button>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}

export function ChapterProgress() {
  const { anchors, active, pin } = useReadingPosition();
  if (anchors.length < 2) return null;

  return (
    <ScrollProgressPill
      sections={anchors}
      activeId={active}
      onSelectSection={pin}
      className="transition-transform duration-200 ease-[var(--ease-out)] motion-reduce:transition-none lg:translate-x-[calc(-50%-var(--ask-ai-w,0rem)/2)]"
    />
  );
}
