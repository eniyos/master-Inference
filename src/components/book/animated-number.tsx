"use client";

import * as React from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { SPRING_SMOOTH } from "@/lib/motion";
import { useReducedMotion } from "@/components/book/stage";
import { cn } from "@/lib/utils";

export function AnimatedNumber({
  value,
  decimals = 0,
  format,
  className,
}: {
  value: number;
  decimals?: number;
  format?: (value: number) => string;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const motionVal = useMotionValue(value);
  const display = useTransform(motionVal, (v) =>
    format ? format(v) : v.toFixed(decimals)
  );

  React.useEffect(() => {
    if (reduced) {
      motionVal.jump(value);
      return;
    }
    const ctrl = animate(motionVal, value, {
      ...SPRING_SMOOTH,
      restDelta: 10 ** -decimals / 2,
    });
    return () => ctrl.stop();
  }, [value, decimals, motionVal, reduced]);

  return (
    <motion.span className={cn("num tabular-nums", className)}>
      {display}
    </motion.span>
  );
}
