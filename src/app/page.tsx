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
  hasStandaloneSections,
  sectionHref,
} from "@/lib/curriculum";
import { SITE_AUTHOR, SOURCE_BOOK } from "@/lib/site";

const LEDE = "lede mt-4 max-w-[38rem] text-pretty";

export default function HomePage() {
  return (
    <ChapterTransition>
      <div className="min-h-svh">
        <SiteHeader>
          <AuthorHeaderLink />
        </SiteHeader>

        <main className="mx-auto max-w-5xl px-5 pt-12 pb-14 sm:pt-16">
          <div className="grid gap-12 md:grid-cols-[14.5rem_minmax(0,1fr)] md:gap-16">
            <header className="max-w-[34rem] md:col-start-2 md:row-start-1">
              <p className="eyebrow text-muted-foreground">
                An interactive guide to inference engineering
              </p>
              <h1 className="display-title mt-4">Everything after training</h1>
              <p className={LEDE}>
                Training teaches a model what it knows. Inference is everything
                that happens afterward, every time somebody uses it, and it is
                where the bill actually lands. Serving a generative model well
                means working across a strange range of the stack: attention
                kernels at one end, GPU procurement across three clouds at the
                other.
              </p>
              <p className={LEDE}>
                This is an interactive companion to{" "}
                <em className="font-serif">{SOURCE_BOOK.title}</em> by{" "}
                {SOURCE_BOOK.author}. It follows the book’s structure and covers
                the same ground. I’m{" "}
                <a
                  href={SITE_AUTHOR.xUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="decoration-signal/40 hover:text-accent-text text-foreground underline underline-offset-4 transition-colors"
                >
                  {SITE_AUTHOR.name}
                </a>
                , and I built <em className="font-serif">Master Inference</em>: I
                rewrote the explanations and built simulators for the parts you
                grasp faster by turning a dial than by reading a paragraph.
              </p>
            </header>

            <div className="md:col-start-1 md:row-span-2 md:row-start-1 md:sticky md:top-[calc(4rem+1.5rem)] md:self-start">
              <Cover />
              <div className="mt-7 flex flex-col gap-2">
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

            <div className="min-w-0 page-settle md:col-start-2 md:row-start-2">
              <section>
                <h2 className="section-title">Try one</h2>
                <p className={LEDE}>
                  This one is from chapter 1. Press run, then drag the sliders
                  to feel the difference between starting fast and finishing
                  fast.
                </p>
                <TokenStream />
              </section>

              <section
                className="mt-14 flex flex-col"
                aria-labelledby="contents-heading"
              >
                <div className="border-hairline flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b pb-2.5">
                  <h2 id="contents-heading" className="section-title">
                    Contents
                  </h2>
                  <span className="num text-muted-foreground text-xs">
                    {CURRICULUM.reduce((n, c) => n + c.sections.length, 0)} sections
                  </span>
                </div>

                {CURRICULUM.map((chapter) => {
                  const chapterHref = `/chapters/${chapter.slug}`;
                  return (
                    <div
                      key={chapter.slug}
                      className="border-hairline border-b py-6"
                    >
                      <div className="flex items-baseline gap-2 sm:gap-3">
                        <span className="num text-accent-text w-4 shrink-0 text-[0.6875rem] tracking-[0.05em]">
                          {chapter.number ?? ""}
                        </span>
                        <h3 className="entry-title flex min-w-0 flex-1 items-baseline gap-2 text-pretty">
                          <Link
                            href={chapterHref}
                            transitionTypes={["nav-forward"]}
                            className="group/entry inline-flex items-baseline gap-2 hover:text-accent-text transition-colors"
                          >
                            <span>{chapter.title}</span>
                            <span
                              aria-hidden="true"
                              className="text-muted-foreground/40 group-hover/entry:text-accent-text inline-flex size-[1.125rem] shrink-0 items-center justify-center self-center transition-colors"
                            >
                              <ArrowRightUpIcon className="size-3" />
                            </span>
                          </Link>
                        </h3>
                        <span className="toc-leader hidden -translate-y-[0.1em] sm:block" />
                        <span className="num text-muted-foreground hidden shrink-0 text-[0.6875rem] whitespace-nowrap sm:block">
                          p. {chapter.pages[0]}–{chapter.pages[1]}
                        </span>
                      </div>

                      {chapter.sections.length > 0 ? (
                        <ul className="mt-3 flex flex-col gap-[0.35rem] pl-7">
                          {chapter.sections.map((section) => {
                            const href = hasStandaloneSections(chapter)
                              ? sectionHref(chapter.slug, section.id)
                              : `${chapterHref}#${section.id}`;
                            return (
                              <li key={section.id}>
                                <Link
                                  href={href}
                                  transitionTypes={["nav-forward"]}
                                  className="group flex items-baseline gap-2 text-[0.9375rem]"
                                >
                                  <span className="num text-muted-foreground w-7 shrink-0 text-[0.6875rem]">
                                    {section.number}
                                  </span>
                                  <span className="text-foreground/80 group-hover:text-accent-text min-w-0 transition-colors">
                                    {section.title}
                                  </span>
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <p className="text-muted-foreground mt-2.5 pl-7 font-serif text-[0.9375rem] leading-relaxed">
                          {chapter.tagline}
                        </p>
                      )}
                    </div>
                  );
                })}
              </section>
            </div>
          </div>
        </main>

        <Footer />
      </div>
    </ChapterTransition>
  );
}
