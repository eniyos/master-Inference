"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRightUpIcon, PlayCircleFillIcon } from "@/components/icons";
import { Swap } from "@/components/book/swap";
import { resolveChapterPath } from "@/lib/curriculum";

export function HeroActionButton({
  href,
  icon,
  label,
  external = false,
  emphasis = false,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  external?: boolean;
  emphasis?: boolean;
}) {
  const className = `flex h-10 items-center justify-center gap-2 rounded-lg border text-sm font-medium transition-colors ${
    emphasis
      ? "border-transparent bg-foreground text-background hover:bg-foreground/85"
      : "border-hairline hover:bg-surface"
  }`;

  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={className}>
        {icon}
        {label}
        <ArrowRightUpIcon className="text-muted-foreground size-3.5" />
      </a>
    );
  }

  return (
    <Link href={href} transitionTypes={["nav-forward"]} className={className}>
      {icon}
      {label}
    </Link>
  );
}

const STORAGE_KEY = "li:last-read";
const subscribeEmpty = () => () => {};

function getStoredPath() {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function ContinueReading() {
  const lastRead = React.useSyncExternalStore(
    subscribeEmpty,
    getStoredPath,
    () => null
  );
  const { chapter, section } = resolveChapterPath(lastRead ?? "");
  const target = chapter?.kind === "chapter" ? lastRead : null;

  return (
    <Swap
      active={target ? "continue" : "start"}
      variants={{
        start: (
          <HeroActionButton
            href="/chapters/inference"
            icon={<PlayCircleFillIcon className="size-4" />}
            label="Start reading"
            emphasis
          />
        ),
        continue: (
          <HeroActionButton
            href={target ?? "/chapters/inference"}
            icon={<PlayCircleFillIcon className="size-4" />}
            label={
              section ? `Continue reading · ${section.number}` : "Continue reading"
            }
            emphasis
          />
        ),
      }}
    />
  );
}

function RecordVisit({ pathname }: { pathname: string }) {
  React.useEffect(() => {
    const { chapter } = resolveChapterPath(pathname);
    if (chapter?.kind === "chapter") {
      try {
        window.localStorage.setItem(STORAGE_KEY, pathname);
      } catch {
        // ignore storage errors
      }
    }
  }, [pathname]);

  return null;
}

export function ReadingRecorder() {
  const pathname = usePathname();
  return <RecordVisit key={pathname} pathname={pathname} />;
}
