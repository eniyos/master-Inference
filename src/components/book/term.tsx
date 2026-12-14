"use client";

import * as React from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export function Term({
  children,
  definition,
}: {
  children: React.ReactNode;
  definition: string;
}) {
  if (!definition) {
    return <span className="font-medium">{children}</span>;
  }

  return (
    <Popover>
      <PopoverTrigger
        nativeButton={false}
        data-definition={definition}
        render={
          <span className="decoration-signal/60 focus-visible:outline-signal cursor-pointer rounded-xs font-medium underline decoration-dotted decoration-from-font underline-offset-[0.22em] focus-visible:outline-2 focus-visible:outline-offset-2" />
        }
      >
        {children}
      </PopoverTrigger>
      <PopoverContent
        side="top"
        sideOffset={8}
        className="max-w-[calc(100vw-2rem)] p-3 font-sans leading-relaxed text-pretty"
      >
        {definition}
      </PopoverContent>
    </Popover>
  );
}
