"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRightUpIcon, BrandLogo } from "@/components/icons";
import { SoundToggle } from "@/components/sound-effects";
import { ThemeToggle } from "@/components/theme-provider";
import { SITE_AUTHOR, SOURCE_BOOK } from "@/lib/site";
import { cn } from "@/lib/utils";

export function AuthorHeaderLink() {
  return (
    <div className="flex items-center gap-3 sm:gap-4">
      <a
        href={SITE_AUTHOR.xUrl}
        target="_blank"
        rel="noreferrer"
        className="text-muted-foreground hover:text-foreground -my-3 flex items-center gap-1.5 py-3 text-[0.8125rem] font-medium transition-colors sm:text-sm"
      >
        {SITE_AUTHOR.handle}
        <ArrowRightUpIcon className="size-3.5" />
      </a>
      <a
        href={SOURCE_BOOK.url}
        target="_blank"
        rel="noreferrer"
        className="text-muted-foreground hover:text-foreground -my-3 flex items-center gap-1.5 py-3 text-[0.8125rem] font-medium transition-colors sm:text-sm"
      >
        The book
        <ArrowRightUpIcon className="size-3.5" />
      </a>
    </div>
  );
}

export function SiteHeader({
  children,
  center,
  className,
}: {
  children?: React.ReactNode;
  center?: React.ReactNode;
  className?: string;
}) {
  const [condensed, setCondensed] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setCondensed(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      data-condensed={condensed}
      className={cn(
        "bg-background/80 supports-backdrop-filter:bg-background/70 sticky top-0 z-40 backdrop-blur-md transition-[border-color,background-color,box-shadow] duration-300 ease-[var(--ease-out)]",
        condensed
          ? "border-hairline border-b shadow-[0_1px_0_0_var(--hairline)]"
          : "border-b border-transparent",
        className
      )}
    >
      <div
        className={cn(
          "mx-auto flex max-w-[110rem] items-center gap-3 px-4 transition-[height] duration-300 ease-[var(--ease-out)] sm:gap-4 sm:px-6",
          condensed ? "h-14" : "h-16"
        )}
      >
        <div
          className={cn(
            "flex shrink-0 items-center",
            center && "w-9 md:w-60"
          )}
        >
          <Link
            href="/"
            aria-label="Master Inference home"
            transitionTypes={["nav-back"]}
            className="hover:text-signal -mx-1 -my-3 rounded-md px-1 py-3 transition-colors"
          >
            <BrandLogo compact />
          </Link>
        </div>
        {center ? (
          <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
            {center}
          </div>
        ) : (
          <div className="flex-1" />
        )}
        <div
          className={cn(
            "flex shrink-0 items-center justify-end gap-2",
            center && "md:w-60"
          )}
        >
          {children}
          <ThemeToggle />
          <SoundToggle />
        </div>
      </div>
    </header>
  );
}
