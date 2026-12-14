"use client";

import * as React from "react";
import { ViewTransition } from "react";

const TRANSITION_CLASSES = {
  "nav-forward": "nav-forward",
  "nav-back": "nav-back",
  default: "none",
} as const;

export function ChapterTransition({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ViewTransition enter={TRANSITION_CLASSES} default="none">
      {children}
    </ViewTransition>
  );
}
