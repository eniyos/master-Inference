import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/icons";
import { CHAPTER_SECTIONS } from "@/data/chapters";
import {
  CURRICULUM,
  chapterKindLabel,
  getAdjacentSections,
  getTransitionType,
} from "@/lib/curriculum";
import { NOT_FOUND_METADATA, pageMetadata } from "@/lib/metadata";

const CHAPTERS_ONLY = CURRICULUM.filter((c) => c.kind === "chapter");

export function generateStaticParams() {
  return CHAPTERS_ONLY.flatMap((chapter) =>
    chapter.sections.map((section) => ({
      slug: chapter.slug,
      section: section.id,
    }))
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; section: string }>;
}): Promise<Metadata> {
  const { slug, section } = await params;
  const chapter = CHAPTERS_ONLY.find((c) => c.slug === slug);
  const sec = chapter?.sections.find((s) => s.id === section);
  if (!chapter || !sec) return NOT_FOUND_METADATA;
  return pageMetadata({
    title: `${sec.number} ${sec.title} · ${chapter.title}`,
    description: `${chapterKindLabel(chapter)}: ${chapter.tagline}`,
    path: `/chapters/${chapter.slug}/${sec.id}`,
    type: "article",
  });
}

function Fleuron() {
  return (
    <div aria-hidden="true" className="mt-14 flex items-center justify-center gap-3">
      <span className="bg-hairline h-px w-10" />
      <svg viewBox="0 0 24 8" className="text-muted-foreground/55 size-6">
        <g fill="currentColor">
          <rect x="1.2" y="2.6" width="2.8" height="2.8" transform="rotate(45 2.6 4)" />
          <rect x="10.6" y="2.6" width="2.8" height="2.8" transform="rotate(45 12 4)" />
          <rect x="20" y="2.6" width="2.8" height="2.8" transform="rotate(45 21.4 4)" />
        </g>
      </svg>
      <span className="bg-hairline h-px w-10" />
    </div>
  );
}

export default async function ChapterSectionPage({
  params,
}: {
  params: Promise<{ slug: string; section: string }>;
}) {
  const { slug, section } = await params;
  const chapter = CHAPTERS_ONLY.find((c) => c.slug === slug);
  const sec = chapter?.sections.find((s) => s.id === section);
  const renderBody = CHAPTER_SECTIONS[slug]?.[section];

  if (!chapter || !sec || !renderBody) {
    notFound();
  }

  const { prev, next } = getAdjacentSections(slug, section);

  return (
    <article className="page-settle">
      <header>
        <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-3 text-xs">
          <Link
            href={`/chapters/${chapter.slug}`}
            transitionTypes={["nav-back"]}
            className="hover:text-foreground inline-flex items-center gap-1.5 font-medium transition-colors"
          >
            <ArrowLeftIcon className="size-3.5" />
            <span>
              {chapterKindLabel(chapter)} · {chapter.title}
            </span>
          </Link>
          <span className="num text-muted-foreground/60">
            p.{chapter.pages[0]}–{chapter.pages[1]}
          </span>
        </div>

        <div className="mt-8 flex items-center gap-3">
          <span className="num text-signal text-[0.6875rem] tracking-[0.14em]">
            {sec.number}
          </span>
          <span className="bg-hairline h-px flex-1" />
        </div>

        <h1 className="mt-3.5 font-serif text-[2.1rem] leading-[1.08] font-medium tracking-[-0.022em] text-balance sm:text-[2.5rem]">
          {sec.title}
        </h1>

        {sec.subsections && sec.subsections.length > 0 ? (
          <nav
            aria-label="On this page"
            className="border-hairline mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t pt-3"
          >
            <span className="label-mono mr-1 text-[0.6875rem]">On this page</span>
            {sec.subsections.map((sub) => (
              <span key={sub.id} className="flex items-baseline gap-1.5">
                <a
                  href={`#${sub.id}`}
                  className="group text-muted-foreground hover:text-foreground inline-flex items-baseline gap-1.5 font-serif text-[0.8125rem] leading-relaxed transition-colors"
                >
                  <span className="num text-muted-foreground/60 text-[0.625rem] tracking-[0.06em]">
                    {sub.number}
                  </span>
                  <span>{sub.title}</span>
                </a>
              </span>
            ))}
          </nav>
        ) : null}
      </header>

      <div className="prose-book mt-9">{renderBody()}</div>

      <Fleuron />

      <nav
        aria-label="Section navigation"
        className="border-hairline mt-10 grid gap-3 border-t pt-7 sm:grid-cols-2"
      >
        {prev ? (
          <Link
            href={prev.href}
            transitionTypes={[getTransitionType(slug, prev.slug)]}
            className="group hover:bg-surface/70 flex items-center gap-3 rounded-md px-1 py-2 transition-colors"
          >
            <ArrowLeftIcon className="text-muted-foreground group-hover:text-foreground size-4 shrink-0 transition-all group-hover:-translate-x-0.5" />
            <div className="min-w-0">
              <div className="label-mono text-[0.6875rem]">Previous</div>
              <div className="truncate text-sm font-medium">
                <span className="num text-muted-foreground mr-1.5 text-xs">
                  {prev.number}
                </span>
                {prev.label}
              </div>
            </div>
          </Link>
        ) : (
          <Link
            href={`/chapters/${chapter.slug}`}
            transitionTypes={["nav-back"]}
            className="group hover:bg-surface/70 flex items-center gap-3 rounded-md px-1 py-2 transition-colors"
          >
            <ArrowLeftIcon className="text-muted-foreground group-hover:text-foreground size-4 shrink-0 transition-all group-hover:-translate-x-0.5" />
            <div className="min-w-0">
              <div className="label-mono text-[0.6875rem]">Chapter overview</div>
              <div className="truncate text-sm font-medium">{chapter.title}</div>
            </div>
          </Link>
        )}

        {next ? (
          <Link
            href={next.href}
            transitionTypes={[getTransitionType(slug, next.slug)]}
            className="group hover:bg-surface/70 flex items-center justify-end gap-3 rounded-md px-1 py-2 text-right transition-colors"
          >
            <div className="min-w-0">
              <div className="label-mono text-[0.6875rem]">Next</div>
              <div className="truncate text-sm font-medium">
                <span className="num text-muted-foreground mr-1.5 text-xs">
                  {next.number}
                </span>
                {next.label}
              </div>
            </div>
            <ArrowRightIcon className="text-muted-foreground group-hover:text-foreground size-4 shrink-0 transition-all group-hover:translate-x-0.5" />
          </Link>
        ) : (
          <Link
            href="/chapters/reading"
            transitionTypes={["nav-forward"]}
            className="group hover:bg-surface/70 flex items-center justify-end gap-3 rounded-md px-1 py-2 text-right transition-colors"
          >
            <div className="min-w-0">
              <div className="label-mono text-[0.6875rem]">Appendix</div>
              <div className="truncate text-sm font-medium">
                Further reading
              </div>
            </div>
            <ArrowRightIcon className="text-muted-foreground group-hover:text-foreground size-4 shrink-0 transition-all group-hover:translate-x-0.5" />
          </Link>
        )}
      </nav>
    </article>
  );
}
