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
  if (!chapter || !sec) return {};
  return {
    title: `${sec.number} ${sec.title} · ${chapter.title}`,
    description: `${chapterKindLabel(chapter)}: ${chapter.tagline}`,
  };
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
    <article>
      <header className="border-hairline border-b pb-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/chapters/${chapter.slug}`}
            transitionTypes={["nav-back"]}
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-xs font-medium transition-colors"
          >
            <ArrowLeftIcon className="size-3.5" />
            <span>
              {chapterKindLabel(chapter)} · {chapter.title}
            </span>
          </Link>
          <span className="num text-muted-foreground text-xs">
            p.{chapter.pages[0]}–{chapter.pages[1]}
          </span>
        </div>

        <h1 className="mt-4 font-serif text-3xl font-medium tracking-tight sm:text-4xl">
          <span className="num text-signal mr-2.5 text-lg font-normal">
            {sec.number}
          </span>
          <span>{sec.title}</span>
        </h1>

        {sec.subsections && sec.subsections.length > 0 ? (
          <nav aria-label="On this page" className="mt-5 flex flex-wrap gap-2">
            {sec.subsections.map((sub) => (
              <a
                key={sub.id}
                href={`#${sub.id}`}
                className="border-hairline bg-surface/60 text-muted-foreground hover:text-foreground hover:border-foreground/25 inline-flex items-baseline gap-1.5 rounded-md border px-2.5 py-1 text-xs transition-colors"
              >
                <span className="num text-[0.7rem] opacity-70">
                  {sub.number}
                </span>
                <span>{sub.title}</span>
              </a>
            ))}
          </nav>
        ) : null}
      </header>

      <div className="prose-book mt-8">{renderBody()}</div>

      <nav
        aria-label="Section navigation"
        className="border-hairline mt-16 grid gap-3 border-t pt-8 sm:grid-cols-2"
      >
        {prev ? (
          <Link
            href={prev.href}
            transitionTypes={[getTransitionType(slug, prev.slug)]}
            className="border-hairline hover:bg-surface group flex items-center gap-3 rounded-lg border px-4 py-3 transition-colors"
          >
            <ArrowLeftIcon className="text-muted-foreground size-4 shrink-0 transition-transform group-hover:-translate-x-0.5" />
            <div className="min-w-0">
              <div className="label-mono">Previous</div>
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
            className="border-hairline hover:bg-surface group flex items-center gap-3 rounded-lg border px-4 py-3 transition-colors"
          >
            <ArrowLeftIcon className="text-muted-foreground size-4 shrink-0 transition-transform group-hover:-translate-x-0.5" />
            <div className="min-w-0">
              <div className="label-mono">Chapter overview</div>
              <div className="truncate text-sm font-medium">{chapter.title}</div>
            </div>
          </Link>
        )}

        {next ? (
          <Link
            href={next.href}
            transitionTypes={[getTransitionType(slug, next.slug)]}
            className="border-hairline hover:bg-surface group flex items-center justify-end gap-3 rounded-lg border px-4 py-3 text-right transition-colors"
          >
            <div className="min-w-0">
              <div className="label-mono">Next</div>
              <div className="truncate text-sm font-medium">
                <span className="num text-muted-foreground mr-1.5 text-xs">
                  {next.number}
                </span>
                {next.label}
              </div>
            </div>
            <ArrowRightIcon className="text-muted-foreground size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
          </Link>
        ) : (
          <Link
            href="/chapters/reading"
            transitionTypes={["nav-forward"]}
            className="border-hairline hover:bg-surface group flex items-center justify-end gap-3 rounded-lg border px-4 py-3 text-right transition-colors"
          >
            <div className="min-w-0">
              <div className="label-mono">Appendix</div>
              <div className="truncate text-sm font-medium">
                Further reading
              </div>
            </div>
            <ArrowRightIcon className="text-muted-foreground size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}
      </nav>
    </article>
  );
}
