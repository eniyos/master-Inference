import * as React from "react";
import { ArrowRightUpIcon, EqualizerIcon } from "@/components/icons";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

function Card({
  className,
  size = "default",
  ...props
}: React.ComponentProps<"div"> & { size?: "default" | "sm" }) {
  return (
    <div
      data-slot="card"
      data-size={size}
      className={cn(
        "group/card flex flex-col gap-(--card-spacing) overflow-hidden rounded-xl bg-card py-(--card-spacing) text-sm text-card-foreground ring-1 ring-foreground/10 [--card-spacing:--spacing(4)] has-data-[slot=card-footer]:pb-0 has-[>img:first-child]:pt-0 data-[size=sm]:[--card-spacing:--spacing(3)] data-[size=sm]:has-data-[slot=card-footer]:pb-0 *:[img:first-child]:rounded-t-xl *:[img:last-child]:rounded-b-xl",
        className
      )}
      {...props}
    />
  );
}

const PROVENANCE_LABELS = {
  book: "Constants from the book",
  specs: "Datasheet numbers",
  illustrative: "Illustrative numbers",
} as const;

export function Figure({
  id,
  label,
  caption,
  provenance,
  math,
  children,
  className,
  bodyClassName,
}: {
  id?: string;
  label?: string;
  caption?: string;
  provenance?: keyof typeof PROVENANCE_LABELS;
  math?: { anchor: string; topic: string };
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <figure className={cn("my-10", className)}>
      <Card
        className={cn(
          "bg-surface gap-0 rounded-lg py-0 font-sans ring-foreground/8",
          bodyClassName
        )}
      >
        {children}
      </Card>
      {label || caption ? (
        <figcaption className="text-muted-foreground mt-3.5 flex max-w-[68ch] gap-3 font-sans text-[0.8125rem] leading-[1.6] text-pretty max-sm:flex-col max-sm:gap-1">
          {id ? (
            <span className="num text-signal/85 shrink-0 pt-[0.15em] text-[0.625rem] tracking-[0.08em] uppercase">
              Figure {id}
            </span>
          ) : null}
          <span className="min-w-0">
            {label ? (
              <span className="text-foreground">
                {label}
                {/[.?!]$/.test(label) ? " " : ". "}
              </span>
            ) : null}
            {caption}
            {provenance ? (
              <span className="label-mono text-muted-foreground/80 mt-1.5 block">
                {PROVENANCE_LABELS[provenance]}
              </span>
            ) : null}
            {math ? (
              <a
                href={`https://avidlive.ai/llm-math#${math.anchor}`}
                target="_blank"
                rel="noreferrer"
                className="hover:text-foreground mt-1 inline transition-colors"
              >
                The math behind {math.topic}, worked in NumPy, at LLM Math
                <ArrowRightUpIcon
                  className="ml-1 inline size-3 -translate-y-px"
                  aria-hidden="true"
                />
              </a>
            ) : null}
          </span>
        </figcaption>
      ) : null}
    </figure>
  );
}

export function Adjust({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <>
      <Separator />
      <div className="bg-background/40 p-4 sm:p-5">
        <div className="label-mono text-muted-foreground/70 mb-3 flex items-center gap-1.5">
          <EqualizerIcon className="size-3.5" aria-hidden="true" />
          Adjust
        </div>
        <div className={cn("grid gap-x-6 gap-y-4 sm:grid-cols-2", className)}>
          {children}
        </div>
      </div>
    </>
  );
}
