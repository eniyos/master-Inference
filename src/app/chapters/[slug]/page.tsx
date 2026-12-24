import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChapterScene } from "@/components/book/chapter-scene";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  PlayCircleFillIcon,
} from "@/components/icons";
import {
  CURRICULUM,
  chapterKindLabel,
  getTransitionType,
  sectionHref,
} from "@/lib/curriculum";
import { NOT_FOUND_METADATA, pageMetadata } from "@/lib/metadata";

const CHAPTERS_ONLY = CURRICULUM.filter((c) => c.kind === "chapter");

export function generateStaticParams() {
  return CHAPTERS_ONLY.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const chapter = CHAPTERS_ONLY.find((c) => c.slug === slug);
  if (!chapter) return NOT_FOUND_METADATA;
  return pageMetadata({
    title: chapter.title,
    description: chapter.summary,
    path: `/chapters/${chapter.slug}`,
    type: "article",
  });
}

export default async function ChapterPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const idx = CHAPTERS_ONLY.findIndex((c) => c.slug === slug);
  if (idx === -1) notFound();

  const chapter = CHAPTERS_ONLY[idx];
  const prevChapter = idx > 0 ? CHAPTERS_ONLY[idx - 1] : null;
  const nextChapter =
    idx < CHAPTERS_ONLY.length - 1 ? CHAPTERS_ONLY[idx + 1] : null;
  const firstSection = chapter.sections[0];

  return (
    <div className="page-settle">
      <header className="relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-[2.2rem] right-0 -z-10 font-serif text-[8rem] leading-none font-medium tracking-[-0.04em] text-foreground/[0.05] select-none sm:text-[10rem]"
        >
          {chapter.number}
        </span>

        <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className="label-mono">{chapterKindLabel(chapter)}</span>
          <span className="text-muted-foreground/30">·</span>
          <span className="num text-muted-foreground/70">
            Pages {chapter.pages[0]}–{chapter.pages[1]}
          </span>
        </div>

        <h1 className="mt-3 font-serif text-[2.4rem] leading-[1.05] font-medium tracking-[-0.025em] text-balance sm:text-[2.9rem]">
          {chapter.title}
        </h1>
        <p className="text-muted-foreground mt-3 font-serif text-[1.1875rem] leading-snug text-pretty">
          {chapter.tagline}
        </p>
        <p className="text-muted-foreground mt-5 max-w-[38rem] text-[1rem] leading-relaxed text-pretty">
          {chapter.summary}
        </p>
        {firstSection ? (
          <div className="mt-7">
            <Link
              href={sectionHref(chapter.slug, firstSection.id)}
              transitionTypes={["nav-forward"]}
              className="border-foreground/80 text-foreground hover:bg-foreground hover:text-background group inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[0.8125rem] font-medium tracking-[0.01em] transition-colors duration-200"
            >
              <PlayCircleFillIcon className="size-4" />
              Start section {firstSection.number}
            </Link>
          </div>
        ) : null}
      </header>

      <ChapterScene slug={chapter.slug} />

      <section className="mt-14" aria-labelledby="sections-heading">
        <div className="border-hairline mb-1 flex items-baseline justify-between border-b pb-2.5">
          <h2 id="sections-heading" className="label-mono">
            Sections in this chapter
          </h2>
          <span className="num text-muted-foreground/60 text-xs">
            {chapter.sections.length} sections
          </span>
        </div>

        <ol>
          {chapter.sections.map((section) => (
            <li key={section.id} className="border-hairline border-b last:border-b-0">
              <Link
                href={sectionHref(chapter.slug, section.id)}
                transitionTypes={["nav-forward"]}
                className="group flex items-baseline gap-4 py-4"
              >
                <span className="num text-signal/80 group-hover:text-signal w-8 shrink-0 text-[0.6875rem] tracking-[0.06em] transition-colors">
                  {section.number}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="group-hover:text-signal font-serif text-[1.0625rem] leading-snug font-medium tracking-[-0.01em] transition-colors">
                    {section.title}
                  </span>
                  {section.subsections && section.subsections.length > 0 ? (
                    <span className="mt-1.5 flex flex-wrap gap-x-3.5 gap-y-1">
                      {section.subsections.map((sub) => (
                        <span
                          key={sub.id}
                          className="text-muted-foreground/80 inline-flex items-baseline gap-1.5 text-[0.75rem]"
                        >
                          <span className="num text-muted-foreground/45 text-[0.625rem]">
                            {sub.number}
                          </span>
                          {sub.title}
                        </span>
                      ))}
                    </span>
                  ) : null}
                </span>
                <ArrowRightIcon className="text-muted-foreground/40 group-hover:text-signal size-3.5 shrink-0 transition-all group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <nav
        aria-label="Chapter navigation"
        className="border-hairline mt-12 grid gap-3 border-t pt-7 sm:grid-cols-2"
      >
        {prevChapter ? (
          <Link
            href={`/chapters/${prevChapter.slug}`}
            transitionTypes={[getTransitionType(chapter.slug, prevChapter.slug)]}
            className="group hover:bg-surface/70 flex items-center gap-3 rounded-md px-1 py-2 transition-colors"
          >
            <ArrowLeftIcon className="text-muted-foreground group-hover:text-foreground size-4 shrink-0 transition-all group-hover:-translate-x-0.5" />
            <div className="min-w-0">
              <div className="label-mono text-[0.6875rem]">Previous</div>
              <div className="truncate text-sm font-medium">
                {prevChapter.number}. {prevChapter.title}
              </div>
            </div>
          </Link>
        ) : (
          <Link
            href="/"
            transitionTypes={["nav-back"]}
            className="group hover:bg-surface/70 flex items-center gap-3 rounded-md px-1 py-2 transition-colors"
          >
            <ArrowLeftIcon className="text-muted-foreground group-hover:text-foreground size-4 shrink-0 transition-all group-hover:-translate-x-0.5" />
            <div className="min-w-0">
              <div className="label-mono text-[0.6875rem]">Back</div>
              <div className="truncate text-sm font-medium">Home</div>
            </div>
          </Link>
        )}

        {nextChapter ? (
          <Link
            href={`/chapters/${nextChapter.slug}`}
            transitionTypes={[getTransitionType(chapter.slug, nextChapter.slug)]}
            className="group hover:bg-surface/70 flex items-center justify-end gap-3 rounded-md px-1 py-2 text-right transition-colors"
          >
            <div className="min-w-0">
              <div className="label-mono text-[0.6875rem]">Next</div>
              <div className="truncate text-sm font-medium">
                {nextChapter.number}. {nextChapter.title}
              </div>
            </div>
            <ArrowRightIcon className="text-muted-foreground group-hover:text-foreground size-4 shrink-0 transition-all group-hover:translate-x-0.5" />
          </Link>
        ) : (
          <Link
            href="/chapters/glossary"
            transitionTypes={["nav-forward"]}
            className="group hover:bg-surface/70 flex items-center justify-end gap-3 rounded-md px-1 py-2 text-right transition-colors"
          >
            <div className="min-w-0">
              <div className="label-mono text-[0.6875rem]">Appendix</div>
              <div className="truncate text-sm font-medium">Glossary</div>
            </div>
            <ArrowRightIcon className="text-muted-foreground group-hover:text-foreground size-4 shrink-0 transition-all group-hover:translate-x-0.5" />
          </Link>
        )}
      </nav>
    </div>
  );
}
