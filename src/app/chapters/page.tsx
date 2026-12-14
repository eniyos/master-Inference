import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightUpIcon } from "@/components/icons";
import {
  CURRICULUM,
  hasStandaloneSections,
  sectionHref,
} from "@/lib/curriculum";

export const metadata: Metadata = {
  title: "Contents",
  description:
    "Complete table of contents for Master Inference: all chapters, sections, subsections, glossary, and primary sources.",
};

export default function ChaptersIndexPage() {
  return (
    <div>
      <header className="mb-10">
        <div className="label-mono">Book contents</div>
        <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight sm:text-4xl">
          All chapters
        </h1>
        <p className="text-muted-foreground mt-3 max-w-[62ch] text-base leading-relaxed">
          From runtime kernels to multi-cloud infrastructure—every chapter,
          section, and subsection in Master Inference.
        </p>
      </header>

      <div className="flex flex-col gap-10">
        {CURRICULUM.map((chapter) => {
          const baseHref = `/chapters/${chapter.slug}`;
          return (
            <section
              key={chapter.slug}
              className="border-hairline border-t pt-6"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <Link
                  href={baseHref}
                  transitionTypes={["nav-forward"]}
                  className="hover:text-signal inline-flex items-baseline gap-2.5 transition-colors"
                >
                  <span className="num text-signal text-sm">
                    {chapter.kind === "chapter" && chapter.number !== null
                      ? chapter.number
                      : chapter.slug === "glossary"
                        ? "A"
                        : "B"}
                  </span>
                  <h2 className="font-serif text-2xl font-medium tracking-tight">
                    {chapter.title}
                  </h2>
                </Link>
                <span className="num text-muted-foreground text-xs">
                  p.{chapter.pages[0]}–{chapter.pages[1]}
                </span>
              </div>

              <p className="text-muted-foreground mt-2 max-w-[65ch] text-sm leading-relaxed">
                {chapter.summary}
              </p>

              {chapter.sections.length > 0 ? (
                <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                  {chapter.sections.map((sec) => {
                    const href = hasStandaloneSections(chapter)
                      ? sectionHref(chapter.slug, sec.id)
                      : `${baseHref}#${sec.id}`;
                    return (
                      <li
                        key={sec.id}
                        className="border-hairline bg-surface/40 rounded-lg border p-3.5"
                      >
                        <Link
                          href={href}
                          transitionTypes={["nav-forward"]}
                          className="hover:text-signal inline-flex items-baseline gap-2 text-sm font-medium transition-colors"
                        >
                          <span className="num text-signal text-xs">
                            {sec.number}
                          </span>
                          <span>{sec.title}</span>
                          {!hasStandaloneSections(chapter) ? (
                            <ArrowRightUpIcon className="size-3 opacity-60" />
                          ) : null}
                        </Link>

                        {sec.subsections && sec.subsections.length > 0 ? (
                          <ul className="mt-2 flex flex-col gap-1 pl-8">
                            {sec.subsections.map((sub) => (
                              <li key={sub.id}>
                                <Link
                                  href={`${href}#${sub.id}`}
                                  className="text-muted-foreground hover:text-foreground inline-flex items-baseline gap-1.5 text-xs transition-colors"
                                >
                                  <span className="num opacity-70">
                                    {sub.number}
                                  </span>
                                  <span>{sub.title}</span>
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
