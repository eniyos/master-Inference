"use client";

import * as React from "react";
import { motion } from "motion/react";
import { DURATION, EASE_OUT } from "@/lib/motion";
import { useReducedMotion } from "@/components/book/stage";
import { cn } from "@/lib/utils";

export function Swap({
  active,
  variants,
  className,
}: {
  active: string;
  variants: Record<string, React.ReactNode>;
  className?: string;
}) {
  const reduced = useReducedMotion();

  return (
    <div className={cn("grid", className)}>
      {Object.entries(variants).map(([key, content]) => {
        const isActive = key === active;
        return (
          <motion.div
            key={key}
            aria-hidden={!isActive}
            inert={!isActive}
            className={cn("[grid-area:1/1]", !isActive && "pointer-events-none")}
            initial={false}
            animate={{
              opacity: isActive ? 1 : 0,
              y: isActive || reduced ? 0 : 4,
              filter: isActive || reduced ? "blur(0px)" : "blur(2px)",
            }}
            transition={{
              duration: isActive ? DURATION.swap : 0.1,
              ease: EASE_OUT,
            }}
          >
            {content}
          </motion.div>
        );
      })}
    </div>
  );
}
