"use client";

import * as React from "react";
import { CURRICULUM, resolveChapterPath } from "@/lib/curriculum";

const STORAGE_KEY = "li:last-read";
const subscribeEmpty = () => () => {};

const firstChapter = CURRICULUM.find((chapter) => chapter.kind === "chapter");

export const FIRST_CHAPTER_HREF = `/chapters/${firstChapter?.slug ?? "inference"}`;

function getStoredPath() {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function useReadingTarget() {
  const lastRead = React.useSyncExternalStore(
    subscribeEmpty,
    getStoredPath,
    () => null
  );
  const { chapter, section } = resolveChapterPath(lastRead ?? "");
  const resumed = chapter?.kind === "chapter" ? lastRead : null;

  return {
    href: resumed ?? FIRST_CHAPTER_HREF,
    section,
    resumed: resumed !== null,
  };
}
