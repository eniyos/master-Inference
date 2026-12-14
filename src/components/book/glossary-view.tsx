"use client";

import * as React from "react";
import { SearchIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Kbd } from "@/components/ui/input-group";
import { GLOSSARY, type GlossaryEntry, glossarySlug } from "@/lib/glossary";
import { cn } from "@/lib/utils";

function groupLetter(term: string) {
  const ch = term[0].toUpperCase();
  return /[A-Z]/.test(ch) ? ch : "#";
}

const GROUPS = (() => {
  const map = new Map<string, GlossaryEntry[]>();
  for (const entry of GLOSSARY) {
    const letter = groupLetter(entry.term);
    const list = map.get(letter);
    if (list) list.push(entry);
    else map.set(letter, [entry]);
  }
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
})();

const INDEXED = GLOSSARY.map((entry) => ({
  entry,
  term: entry.term.toLowerCase(),
  hay: `${entry.term} ${entry.definition}`.toLowerCase(),
}));

export function GlossaryView() {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [animateHeight, setAnimateHeight] = React.useState(false);
  const [highlighted, setHighlighted] = React.useState<string | null>(null);

  const barRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const prevOpenWithQueryRef = React.useRef(false);
  const highlightTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const wasOpenRef = React.useRef(false);

  React.useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    };
  }, []);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!barRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const showResults = open && query.trim().length > 0;

  React.useLayoutEffect(() => {
    const next = open && query.trim().length > 0;
    setAnimateHeight(prevOpenWithQueryRef.current !== next);
    prevOpenWithQueryRef.current = next;
  }, [open, query]);

  React.useEffect(() => {
    if (!open) return;
    const startY = window.scrollY;
    const onScroll = () => {
      if (Math.abs(window.scrollY - startY) > 32) setOpen(false);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [open]);

  React.useEffect(() => {
    if (wasOpenRef.current && !open) {
      triggerRef.current?.focus();
      setQuery("");
    }
    wasOpenRef.current = open;
  }, [open]);

  const { matches, total } = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { matches: [] as GlossaryEntry[], total: 0 };
    const starts: GlossaryEntry[] = [];
    const titleHas: GlossaryEntry[] = [];
    const bodyHas: GlossaryEntry[] = [];
    for (const item of INDEXED) {
      if (item.term.startsWith(q)) starts.push(item.entry);
      else if (item.term.includes(q)) titleHas.push(item.entry);
      else if (item.hay.includes(q)) bodyHas.push(item.entry);
    }
    const all = [...starts, ...titleHas, ...bodyHas];
    return { matches: all.slice(0, 12), total: all.length };
  }, [query]);

  return (
    <div className="pb-24">
      <div className="flex flex-col gap-14">
        {GROUPS.map(([letter, entries]) => (
          <section key={letter}>
            <h2
              id={`letter-${letter}`}
              className="border-hairline mb-6 flex scroll-mt-28 items-baseline gap-4 border-b pb-3"
            >
              <span className="text-signal font-serif text-[2.5rem] leading-[0.8]">
                {letter}
              </span>
            </h2>
            <dl className="gap-x-14 lg:columns-2">
              {entries.map((entry) => {
                const slug = glossarySlug(entry.term);
                return (
                  <div
                    key={entry.term}
                    id={slug}
                    className={cn(
                      "mb-4 -indent-5 scroll-mt-28 break-inside-avoid rounded-md pl-5",
                      slug === highlighted
                        ? "bg-signal/10"
                        : "transition-colors duration-700"
                    )}
                  >
                    <dt className="text-foreground inline font-serif text-[1.0625rem] font-semibold tracking-[-0.008em]">
                      {entry.term}
                    </dt>
                    <span aria-hidden="true" className="text-muted-foreground/40">
                      {" — "}
                    </span>
                    <dd className="text-foreground/80 ml-0 inline font-serif text-[1rem] leading-[1.62]">
                      {entry.definition}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </section>
        ))}
      </div>

      <div className="border-hairline mt-14 border-t pt-6">
        <Badge variant="outline" className="label-mono mb-2">
          On these definitions
        </Badge>
        <p className="text-muted-foreground max-w-[68ch] text-sm leading-relaxed">
          Unlike the rest of this site, the glossary quotes{" "}
          <em className="font-serif">Inference Engineering</em> directly. A
          definition of a term of art is a factual statement, and paraphrasing
          one for the sake of paraphrasing makes it worse rather than more
          original.
        </p>
      </div>

      <div
        ref={barRef}
        className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))] transition-[padding] duration-200 ease-[var(--ease-out)] motion-reduce:transition-none lg:pr-[calc(1rem+var(--ask-ai-w,0rem))]"
      >
        <Command
          shouldFilter={false}
          className="pointer-events-none w-full max-w-md overflow-visible rounded-none! bg-transparent p-0"
        >
          <div
            className={cn(
              "flex flex-col justify-end overflow-hidden [interpolate-size:allow-keywords]",
              animateHeight
                ? "transition-[height] duration-150 ease-[var(--ease-out)] motion-reduce:transition-none"
                : "transition-none"
            )}
            style={{ height: showResults ? "auto" : 0 }}
          >
            <div>
              {showResults ? (
                <div className="pb-2">
                  <CommandList className="bg-popover border-hairline pointer-events-auto max-h-[min(45vh,20rem)] rounded-xl border p-1 shadow-md dark:shadow-none">
                    <CommandEmpty className="text-muted-foreground py-3 text-sm">
                      Nothing matches.
                    </CommandEmpty>
                    {matches.length > 0 ? (
                      <CommandGroup>
                        {matches.map((entry) => (
                          <CommandItem
                            key={entry.term}
                            value={entry.term}
                            onSelect={() => {
                              setOpen(false);
                              const id = glossarySlug(entry.term);
                              document
                                .getElementById(id)
                                ?.scrollIntoView({
                                  behavior: "smooth",
                                  block: "center",
                                });
                              setHighlighted(id);
                              if (highlightTimerRef.current) {
                                clearTimeout(highlightTimerRef.current);
                              }
                              highlightTimerRef.current = setTimeout(
                                () => setHighlighted(null),
                                1800
                              );
                            }}
                            className="flex-col items-start gap-0.5"
                          >
                            <span className="text-foreground">
                              {entry.term}
                            </span>
                            <span className="text-muted-foreground line-clamp-1 text-sm">
                              {entry.definition}
                            </span>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    ) : null}
                    {total > matches.length ? (
                      <div className="text-muted-foreground border-hairline mt-1 border-t px-3 pt-1.5 pb-0.5 text-xs">
                        {matches.length} of {total} matches. Keep typing to
                        narrow.
                      </div>
                    ) : null}
                  </CommandList>
                </div>
              ) : null}
            </div>
          </div>

          <div
            className={cn(
              "bg-popover border-hairline pointer-events-auto mx-auto h-10 overflow-clip rounded-full border shadow-md dark:shadow-none",
              "[interpolate-size:allow-keywords] transition-[width] duration-200 ease-[var(--ease-out)] motion-reduce:transition-none",
              open ? "w-full" : "w-[max-content]"
            )}
          >
            {open ? (
              <div className="flex h-full items-center gap-2.5 px-4">
                <SearchIcon className="size-4 shrink-0 opacity-50" />
                <CommandInput
                  autoFocus
                  value={query}
                  onValueChange={setQuery}
                  placeholder={`Search ${GLOSSARY.length} terms and definitions…`}
                />
              </div>
            ) : (
              <button
                ref={triggerRef}
                type="button"
                onClick={() => setOpen(true)}
                aria-expanded={open}
                aria-label={`Search ${GLOSSARY.length} glossary terms`}
                className="text-muted-foreground hover:text-foreground flex h-full items-center gap-2.5 px-4 text-sm whitespace-nowrap transition-colors outline-none"
              >
                Search {GLOSSARY.length} terms
                <Kbd className="max-sm:hidden">⌘K</Kbd>
              </button>
            )}
          </div>
        </Command>
      </div>
    </div>
  );
}
