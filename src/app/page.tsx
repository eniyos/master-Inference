import Link from "next/link";
import {
  ArrowRightUpIcon,
  BookOpenIcon,
  FileTextIcon,
  ListUnorderedIcon,
} from "@/components/icons";
import { ChapterTransition } from "@/components/book/chapter-transition";
import {
  ContinueReading,
  HeroActionButton,
} from "@/components/book/continue-reading";
import { Cover } from "@/components/book/cover";
import { Footer } from "@/components/book/footer";
import { AuthorHeaderLink, SiteHeader } from "@/components/book/site-header";
import { TokenStream } from "@/components/simulators/token-stream";
import {
  CURRICULUM,
  chapterKindLabel,
  hasStandaloneSections,
  sectionHref,
} from "@/lib/curriculum";
import { SITE_AUTHOR, SOURCE_BOOK } from "@/lib/site";

const CHAPTERS = CURRICULUM.filter((chapter) => chapter.kind === "chapter");

const PAGE_COUNT = CHAPTERS.reduce(
  (total, chapter) => total + chapter.pages[1] - chapter.pages[0] + 1,
  0
);

const EYEBROW =
  "font-mono text-[0.6875rem] leading-[1.6] tracking-[0.16em] uppercase";

export default function HomePage() {
  return (
    <ChapterTransition>
      <div className="min-h-svh">
        <SiteHeader>
          <AuthorHeaderLink />
        </SiteHeader>

        <main className="mx-auto max-w-5xl px-5 pt-12 pb-10 sm:pt-16">
          <header>
            <p className={`${EYEBROW} text-muted-foreground`}>
              An interactive guide to inference engineering
            </p>
            <h1 className="mt-4 font-serif text-[2.375rem] leading-[1.04] font-medium tracking-[-0.025em] text-balance sm:text-[3.25rem]">
              Everything after training
            </h1>
            <p className="mt-6 max-w-[34rem] font-serif text-[1.1875rem] leading-[1.6] text-foreground/85">
              Training teaches a model what it knows. Inference is everything
              that happens afterward, every time somebody uses it, and it is
              where the bill actually lands. Serving a generative model well
              means working across a strange range of the stack: attention
              kernels at one end, GPU procurement across three clouds at the
              other.
            </p>
            <p className="text-muted-foreground mt-5 max-w-[36rem] text-base leading-relaxed">
              This is an interactive companion to{" "}
              <em className="font-serif text-foreground/80">
                {SOURCE_BOOK.title}
              </em>{" "}
              by {SOURCE_BOOK.author}. It follows the book’s structure and
              covers the same ground. I’m{" "}
              <a
                href={SITE_AUTHOR.xUrl}
                target="_blank"
                rel="noreferrer"
                className="text-foreground decoration-signal/40 underline underline-offset-4 transition-colors hover:text-signal"
              >
                {SITE_AUTHOR.name}
              </a>
              , and I built <em className="font-serif">Master Inference</em>: I
              rewrote the explanations and built simulators for the parts you
              grasp faster by turning a dial than by reading a paragraph.
            </p>
          </header>

          <div className="mt-12 grid gap-10 md:grid-cols-[15rem_1fr] md:gap-12">
            <div className="md:sticky md:top-[5.5rem] md:self-start">
              <Cover />
              <div className="mt-6 flex flex-col gap-2">
                <ContinueReading />
                <HeroActionButton
                  href="/chapters/glossary"
                  icon={<ListUnorderedIcon className="size-4" />}
                  label="Glossary"
                />
                <HeroActionButton
                  href="/chapters/reading"
                  icon={<FileTextIcon className="size-4" />}
                  label="Further reading"
                />
                <HeroActionButton
                  href={SOURCE_BOOK.url}
                  icon={<BookOpenIcon className="size-4" />}
                  label="The source book"
                  external
                />
              </div>
            </div>

            <div className="min-w-0">
              <section>
                <h2 className="font-serif text-[1.625rem] font-medium tracking-[-0.015em]">
                  Try one
                </h2>
                <p className="text-muted-foreground mt-2.5 max-w-[36rem] text-base leading-relaxed">
                  This one is from chapter 1. Press run, then drag the sliders
                  to feel the difference between starting fast and finishing
                  fast.
                </p>
                <TokenStream />
              </section>

              <section className="border-hairline mt-16 border-t pt-8">
                <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h2 className="font-serif text-[1.625rem] font-medium tracking-[-0.015em]">
                    Contents
                  </h2>
                  <span className="num text-muted-foreground text-xs">
                    {CHAPTERS.length} chapters · {PAGE_COUNT} pages
                  </span>
                </div>

                <div className="border-hairline divide-hairline divide-y">
                  {CURRICULUM.map((chapter) => {
                    const chapterHref = `/chapters/${chapter.slug}`;
                    return (
                      <article
                        key={chapter.slug}
                        className="py-7 first:pt-0 last:pb-0"
                      >
                        <p className={`${EYEBROW} text-signal`}>
                          {chapterKindLabel(chapter)}
                        </p>
                        <h3 className="mt-2 flex items-center gap-2 font-serif text-[1.3125rem] font-medium tracking-[-0.01em]">
                          <Link
                            href={chapterHref}
                            transitionTypes={["nav-forward"]}
                            className="hover:text-signal decoration-signal/40 underline-offset-4 transition-colors hover:underline"
                          >
                            {chapter.title}
                          </Link>
                          <Link
                            href={chapterHref}
                            aria-label={`Open ${chapter.title}`}
                            transitionTypes={["nav-forward"]}
                            className="border-hairline text-muted-foreground hover:border-signal/50 hover:text-signal inline-flex size-5 items-center justify-center rounded-full border transition-colors"
                          >
                            <ArrowRightUpIcon className="size-3" />
                          </Link>
                        </h3>
                        <p className="text-muted-foreground mt-1.5 text-sm leading-snug">
                          {chapter.tagline}
                        </p>

                        {chapter.sections.length > 0 ? (
                          <ul className="border-hairline divide-hairline mt-4 divide-y overflow-hidden rounded-lg border">
                            {chapter.sections.map((section) => {
                              const href = hasStandaloneSections(chapter)
                                ? sectionHref(chapter.slug, section.id)
                                : `${chapterHref}#${section.id}`;
                              return (
                                <li key={section.id}>
                                  <Link
                                    href={href}
                                    transitionTypes={["nav-forward"]}
                                    className="hover:bg-surface flex items-center gap-3 px-3 py-2.5 text-sm transition-colors"
                                  >
                                    <span className="border-hairline text-muted-foreground flex size-[1.375rem] shrink-0 items-center justify-center rounded-md border">
                                      <ArrowRightUpIcon className="size-3" />
                                    </span>
                                    <span className="num text-muted-foreground shrink-0 text-[0.6875rem]">
                                      {section.number}
                                    </span>
                                    <span className="min-w-0">
                                      {section.title}
                                    </span>
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        ) : (
                          <Link
                            href={chapterHref}
                            transitionTypes={["nav-forward"]}
                            className="border-hairline hover:bg-surface mt-4 flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors"
                          >
                            <span className="text-muted-foreground">
                              Browse every entry
                            </span>
                            <ArrowRightUpIcon className="text-muted-foreground size-3" />
                          </Link>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>
        </main>

        <Footer />
      </div>
    </ChapterTransition>
  );
}
