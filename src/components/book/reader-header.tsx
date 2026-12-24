"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useScroll, useSpring } from "motion/react";
import { CloseIcon, MenuIcon } from "@/components/icons";
import { AskAiTrigger } from "@/components/book/ask-ai";
import { useReadingPosition } from "@/components/book/reading-position";
import { SiteHeader } from "@/components/book/site-header";
import { SITE_AUTHOR, SOURCE_BOOK } from "@/lib/site";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  CURRICULUM,
  type Chapter,
  chapterKindLabel,
  getTransitionType,
  hasStandaloneSections,
  resolveChapterPath,
  sectionHref,
} from "@/lib/curriculum";
import { cn } from "@/lib/utils";

function ChapterProgressBar({
  currentSlug,
  progress,
}: {
  currentSlug: string;
  progress?: number;
}) {
  const { scrollYProgress } = useScroll();
  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
    mass: 0.3,
  });
  const activeIdx = CURRICULUM.findIndex((c) => c.slug === currentSlug);

  return (
    <div className="flex items-center gap-1" aria-hidden="true">
      {CURRICULUM.map((ch, idx) => (
        <Link
          key={ch.slug}
          href={`/chapters/${ch.slug}`}
          transitionTypes={[getTransitionType(currentSlug, ch.slug)]}
          tabIndex={-1}
          title={
            ch.kind === "appendix" ? ch.title : `${ch.number}. ${ch.title}`
          }
          className="group relative h-3 flex-1 py-[5px]"
        >
          <span
            className={cn(
              "block h-0.5 w-full rounded-full transition-colors",
              activeIdx >= 0 && idx < activeIdx
                ? "bg-foreground/35"
                : "bg-foreground/12 group-hover:bg-foreground/25"
            )}
          />
          {idx === activeIdx ? (
            progress === undefined ? (
              <motion.span
                className="bg-foreground absolute inset-x-0 top-[5px] h-0.5 origin-left rounded-full"
                style={{ scaleX: smoothScroll }}
              />
            ) : (
              <span
                className="bg-foreground absolute inset-x-0 top-[5px] h-0.5 origin-left rounded-full transition-transform duration-500 ease-out motion-reduce:transition-none"
                style={{ transform: `scaleX(${progress})` }}
              />
            )
          ) : null}
        </Link>
      ))}
    </div>
  );
}

function ContentsPopover() {
  const pathname = usePathname();
  const { chapter: currentChapter, section: currentSection } =
    resolveChapterPath(pathname);
  const [open, setOpen] = React.useState(false);
  const activeLinkRef = React.useRef<HTMLAnchorElement>(null);

  const close = () => setOpen(false);
  const centerActive = React.useCallback((container: HTMLDivElement | null) => {
    const target = activeLinkRef.current;
    if (!container || !target) return;
    const cRect = container.getBoundingClientRect();
    const tRect = target.getBoundingClientRect();
    container.scrollTop +=
      tRect.top - cRect.top - (cRect.height - tRect.height) / 2;
  }, []);

  const chapters = CURRICULUM.filter((c) => c.kind === "chapter");
  const appendices = CURRICULUM.filter((c) => c.kind === "appendix");

  const renderChapter = (ch: Chapter) => {
    const isCurrent = ch.slug === currentChapter?.slug;
    return (
      <li key={ch.slug} className="py-1">
        <Link
          href={`/chapters/${ch.slug}`}
          ref={isCurrent ? activeLinkRef : undefined}
          onClick={close}
          transitionTypes={[getTransitionType(currentChapter?.slug, ch.slug)]}
          aria-current={isCurrent && !currentSection ? "page" : undefined}
          className={cn(
            "flex items-baseline gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors",
            isCurrent
              ? "text-foreground font-medium"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
          )}
        >
          <span
            className={cn(
              "num w-3.5 shrink-0 text-xs tabular-nums",
              isCurrent ? "text-signal" : "text-muted-foreground/40"
            )}
          >
            {ch.kind === "appendix"
              ? String.fromCharCode(65 + appendices.indexOf(ch))
              : ch.number}
          </span>
          <span className="min-w-0 flex-1">
            {ch.kind === "chapter" && ch.number !== null
              ? `${ch.number}. ${ch.title}`
              : ch.title}
          </span>
          {ch.status === "planned" ? (
            <span
              title="Outline published, prose in progress"
              className="bg-muted-foreground/40 mt-1.5 size-1 shrink-0 rounded-full"
            />
          ) : null}
        </Link>
        {ch.sections.length > 0 ? (
          <ul className="border-hairline mt-0.5 ml-[1.55rem] flex flex-col border-l">
            {ch.sections.map((sec) => {
              const isActiveSec = isCurrent && sec.id === currentSection?.id;
              return (
                <li key={sec.id}>
                  <Link
                    href={
                      hasStandaloneSections(ch)
                        ? sectionHref(ch.slug, sec.id)
                        : `/chapters/${ch.slug}#${sec.id}`
                    }
                    onClick={close}
                    transitionTypes={["nav-forward"]}
                    aria-current={isActiveSec ? "page" : undefined}
                    className={cn(
                      "-ml-px flex min-h-7 items-center border-l py-1 pl-3 text-sm leading-snug transition-colors",
                      isActiveSec
                        ? "border-signal text-foreground font-medium"
                        : "hover:text-foreground border-transparent text-muted-foreground hover:border-foreground/25"
                    )}
                  >
                    <span className="num text-muted-foreground/75 mr-1.5 text-[11px]">
                      {sec.number}
                    </span>
                    <span className="truncate">{sec.title}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : null}
      </li>
    );
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            aria-label={open ? "Close contents" : "Book contents"}
            className="h-9 gap-1.5 rounded-full max-sm:w-9 max-sm:px-0"
          />
        }
      >
        {open ? (
          <CloseIcon className="size-4" />
        ) : (
          <MenuIcon className="size-4" />
        )}
        <span className="max-sm:hidden">Contents</span>
      </PopoverTrigger>
      <PopoverContent
        ref={centerActive}
        align="end"
        sideOffset={8}
        data-sound-scroll
        className="max-h-[min(34rem,calc(100vh-6rem))] w-[min(26rem,calc(100vw-2rem))] overflow-y-auto p-2"
      >
        <nav aria-label="Book contents">
          <div className="flex items-center justify-between px-2 pt-1 pb-1.5">
            <span className="label-mono">Chapters</span>
            <Link
              href="/chapters"
              onClick={close}
              className="text-muted-foreground hover:text-foreground text-[11px] font-medium transition-colors"
            >
              Full index
            </Link>
          </div>
          <ul className="flex flex-col">{chapters.map(renderChapter)}</ul>
          <div className="label-mono px-2 pt-4 pb-1.5">Reference</div>
          <ul className="flex flex-col">{appendices.map(renderChapter)}</ul>
          <p className="border-hairline text-muted-foreground mt-3 border-t px-2 pt-3 text-xs leading-relaxed">
            After <em className="font-serif">{SOURCE_BOOK.title}</em> by{" "}
            {SOURCE_BOOK.author}. Built by{" "}
            <a
              href={SITE_AUTHOR.xUrl}
              target="_blank"
              rel="noreferrer"
              className="text-foreground hover:text-signal transition-colors"
            >
              {SITE_AUTHOR.username}
            </a>
            .
          </p>
        </nav>
      </PopoverContent>
    </Popover>
  );
}

export function ReaderHeader() {
  const pathname = usePathname();
  const { chapter, section } = resolveChapterPath(pathname);
  const { anchors, active } = useReadingPosition();

  const sectionProgress = React.useMemo(() => {
    if (!chapter || !section) return undefined;
    const idx = chapter.sections.indexOf(section);
    return idx < 0 ? undefined : (idx + 1) / chapter.sections.length;
  }, [chapter, section]);

  const activeAnchorLabel = anchors.find((a) => a.id === active)?.label;

  return (
    <SiteHeader
      center={
        chapter ? (
          <>
            <div className="w-full text-center">
              <div className="truncate text-sm leading-tight font-medium">
                {chapterKindLabel(chapter)} · {chapter.title}
              </div>
              <div className="text-muted-foreground truncate text-xs leading-tight">
                {activeAnchorLabel ?? section?.title ?? chapter.tagline}
              </div>
            </div>
            <div className="w-full max-w-md">
              <ChapterProgressBar
                currentSlug={chapter.slug}
                progress={sectionProgress}
              />
            </div>
          </>
        ) : null
      }
    >
      <AskAiTrigger />
      <ContentsPopover />
    </SiteHeader>
  );
}
