import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightUpIcon } from "@/components/icons";
import {
  CURRICULUM,
  hasStandaloneSections,
  sectionHref,
} from "@/lib/curriculum";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Contents",
  description:
    "Complete table of contents for Master Inference: all chapters, sections, subsections, glossary, and primary sources.",
  path: "/chapters",
});

export default function ChaptersIndexPage() {
  return (
    <div className="page-settle">
      <header className="mb-12">
        <div className="label-mono">Book contents</div>
        <h1 className="mt-3 font-serif text-[2.1rem] leading-[1.08] font-medium tracking-[-0.022em] sm:text-[2.5rem]">
          All chapters
        </h1>
        <p className="text-muted-foreground mt-4 max-w-[38rem] font-serif text-[1.0625rem] leading-[1.65] text-pretty">
          From runtime kernels to multi-cloud infrastructure—every chapter,
          section, and subsection in Master Inference.
        </p>
      </header>

      <div className="flex flex-col">
        {CURRICULUM.map((chapter) => {
          const baseHref = `/chapters/${chapter.slug}`;
          return (
            <section
              key={chapter.slug}
              className="border-hairline border-t py-7"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <Link
                  href={baseHref}
                  transitionTypes={["nav-forward"]}
                  className="group inline-flex items-baseline gap-3 transition-colors"
                >
                  <span className="num text-signal/80 text-[0.6875rem] tracking-[0.06em]">
                    {chapter.kind === "chapter" && chapter.number !== null
                      ? chapter.number
                      : chapter.slug === "glossary"
                        ? "A"
                        : "B"}
                  </span>
                  <h2 className="group-hover:text-signal font-serif text-[1.3rem] leading-tight font-medium tracking-[-0.018em] transition-colors">
                    {chapter.title}
                  </h2>
                </Link>
                <span className="num text-muted-foreground/60 text-[0.6875rem]">
                  p. {chapter.pages[0]}–{chapter.pages[1]}
                </span>
              </div>

              <p className="text-foreground/70 mt-3 max-w-[38rem] font-serif text-[0.9375rem] leading-[1.62] text-pretty">
                {chapter.summary}
              </p>

              {chapter.sections.length > 0 ? (
                <ul className="mt-5 grid gap-x-8 gap-y-1 sm:grid-cols-2">
                  {chapter.sections.map((sec) => {
                    const href = hasStandaloneSections(chapter)
                      ? sectionHref(chapter.slug, sec.id)
                      : `${baseHref}#${sec.id}`;
                    return (
                      <li key={sec.id} className="break-inside-avoid">
                        <Link
                          href={href}
                          transitionTypes={["nav-forward"]}
                          className="group flex items-baseline gap-2 py-0.5 text-[0.9375rem]"
                        >
                          <span className="num text-muted-foreground/45 w-7 shrink-0 text-[0.6875rem]">
                            {sec.number}
                          </span>
                          <span className="text-foreground/85 group-hover:text-signal transition-colors">
                            {sec.title}
                          </span>
                          {!hasStandaloneSections(chapter) ? (
                            <ArrowRightUpIcon className="text-muted-foreground/40 size-3 shrink-0" />
                          ) : null}
                        </Link>

                        {sec.subsections && sec.subsections.length > 0 ? (
                          <ul className="mt-1 flex flex-col gap-[0.15rem] pl-7">
                            {sec.subsections.map((sub) => (
                              <li key={sub.id}>
                                <Link
                                  href={`${href}#${sub.id}`}
                                  className="group flex items-baseline gap-1.5 py-0.5 text-[0.8125rem]"
                                >
                                  <span className="num text-muted-foreground/35 text-[0.625rem]">
                                    {sub.number}
                                  </span>
                                  <span className="text-muted-foreground group-hover:text-foreground transition-colors">
                                    {sub.title}
                                  </span>
                                </Link>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}
