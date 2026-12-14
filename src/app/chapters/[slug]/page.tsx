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
  if (!chapter) return {};
  return {
    title: chapter.title,
    description: chapter.summary,
  };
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
    <div>
      <header>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="label-mono">{chapterKindLabel(chapter)}</span>
          <span className="text-muted-foreground/40">·</span>
          <span className="num text-muted-foreground text-xs">
            Pages {chapter.pages[0]}–{chapter.pages[1]}
          </span>
        </div>
        <h1 className="mt-2.5 font-serif text-3xl font-medium tracking-tight sm:text-4xl">
          {chapter.title}
        </h1>
        <p className="text-muted-foreground mt-2.5 text-lg leading-snug">
          {chapter.tagline}
        </p>
        <p className="text-muted-foreground mt-4 max-w-[64ch] text-base leading-relaxed">
          {chapter.summary}
        </p>
        {firstSection ? (
          <div className="mt-6">
            <Link
              href={sectionHref(chapter.slug, firstSection.id)}
              transitionTypes={["nav-forward"]}
              className="bg-foreground text-background hover:bg-foreground/85 inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors"
            >
              <PlayCircleFillIcon className="size-4" />
              Start section {firstSection.number}
            </Link>
          </div>
        ) : null}
      </header>

      <ChapterScene slug={chapter.slug} />

      <section className="mt-12" aria-labelledby="sections-heading">
        <div className="border-hairline mb-4 flex items-baseline justify-between border-b pb-2.5">
          <h2 id="sections-heading" className="label-mono">
            Sections in this chapter
          </h2>
          <span className="num text-muted-foreground text-xs">
            {chapter.sections.length} sections
          </span>
        </div>

        <ol className="border-hairline divide-hairline divide-y overflow-hidden rounded-lg border">
          {chapter.sections.map((section) => (
            <li key={section.id} className="group">
              <div className="hover:bg-surface px-4 py-4 transition-colors sm:px-5">
                <Link
                  href={sectionHref(chapter.slug, section.id)}
                  transitionTypes={["nav-forward"]}
                  className="flex items-baseline justify-between gap-4"
                >
                  <div className="flex min-w-0 items-baseline gap-3">
                    <span className="num text-signal w-10 shrink-0 text-xs">
                      {section.number}
                    </span>
                    <span className="font-serif text-lg font-medium tracking-tight group-hover:underline">
                      {section.title}
                    </span>
                  </div>
                  <ArrowRightIcon className="text-muted-foreground group-hover:text-foreground size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
                </Link>

                {section.subsections && section.subsections.length > 0 ? (
                  <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 pl-13">
                    {section.subsections.map((sub) => (
                      <li key={sub.id}>
                        <Link
                          href={`${sectionHref(chapter.slug, section.id)}#${sub.id}`}
                          className="text-muted-foreground hover:text-foreground inline-flex items-baseline gap-1.5 text-xs transition-colors"
                        >
                          <span className="num opacity-70">{sub.number}</span>
                          <span>{sub.title}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <nav
        aria-label="Chapter navigation"
        className="border-hairline mt-14 grid gap-3 border-t pt-8 sm:grid-cols-2"
      >
        {prevChapter ? (
          <Link
            href={`/chapters/${prevChapter.slug}`}
            transitionTypes={[getTransitionType(chapter.slug, prevChapter.slug)]}
            className="border-hairline hover:bg-surface group flex items-center gap-3 rounded-lg border px-4 py-3 transition-colors"
          >
            <ArrowLeftIcon className="text-muted-foreground size-4 shrink-0 transition-transform group-hover:-translate-x-0.5" />
            <div className="min-w-0">
              <div className="label-mono">Previous</div>
              <div className="truncate text-sm font-medium">
                {prevChapter.number}. {prevChapter.title}
              </div>
            </div>
          </Link>
        ) : (
          <Link
            href="/"
            transitionTypes={["nav-back"]}
            className="border-hairline hover:bg-surface group flex items-center gap-3 rounded-lg border px-4 py-3 transition-colors"
          >
            <ArrowLeftIcon className="text-muted-foreground size-4 shrink-0 transition-transform group-hover:-translate-x-0.5" />
            <div className="min-w-0">
              <div className="label-mono">Back</div>
              <div className="truncate text-sm font-medium">Home</div>
            </div>
          </Link>
        )}

        {nextChapter ? (
          <Link
            href={`/chapters/${nextChapter.slug}`}
            transitionTypes={[getTransitionType(chapter.slug, nextChapter.slug)]}
            className="border-hairline hover:bg-surface group flex items-center justify-end gap-3 rounded-lg border px-4 py-3 text-right transition-colors"
          >
            <div className="min-w-0">
              <div className="label-mono">Next</div>
              <div className="truncate text-sm font-medium">
                {nextChapter.number}. {nextChapter.title}
              </div>
            </div>
            <ArrowRightIcon className="text-muted-foreground size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
          </Link>
        ) : (
          <Link
            href="/chapters/glossary"
            transitionTypes={["nav-forward"]}
            className="border-hairline hover:bg-surface group flex items-center justify-end gap-3 rounded-lg border px-4 py-3 text-right transition-colors"
          >
            <div className="min-w-0">
              <div className="label-mono">Appendix</div>
              <div className="truncate text-sm font-medium">Glossary</div>
            </div>
            <ArrowRightIcon className="text-muted-foreground size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}
      </nav>
    </div>
  );
}
