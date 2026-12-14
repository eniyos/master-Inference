"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRightUpIcon, BrandLogo } from "@/components/icons";
import { SoundToggle } from "@/components/sound-effects";
import { SITE_AUTHOR, SOURCE_BOOK } from "@/lib/site";
import { cn } from "@/lib/utils";

export function AuthorHeaderLink() {
  return (
    <div className="flex items-center gap-3 sm:gap-4">
      <a
        href={SITE_AUTHOR.xUrl}
        target="_blank"
        rel="noreferrer"
        className="text-muted-foreground hover:text-foreground flex items-center gap-1.5 text-[0.8125rem] font-medium transition-colors sm:text-sm"
      >
        {SITE_AUTHOR.handle}
        <ArrowRightUpIcon className="size-3.5" />
      </a>
      <a
        href={SOURCE_BOOK.url}
        target="_blank"
        rel="noreferrer"
        className="text-muted-foreground hover:text-foreground flex items-center gap-1.5 text-[0.8125rem] font-medium transition-colors sm:text-sm"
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
  return (
    <header
      className={cn(
        "border-hairline bg-background/85 sticky top-0 z-40 border-b backdrop-blur-md",
        className
      )}
    >
      <div className="mx-auto flex h-16 max-w-[110rem] items-center gap-3 px-4 sm:gap-4 sm:px-6">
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
            className="hover:text-signal -mx-1 rounded-md px-1 py-1 transition-colors"
          >
            <BrandLogo compact={!!center} />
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
          <SoundToggle />
        </div>
      </div>
    </header>
  );
}
