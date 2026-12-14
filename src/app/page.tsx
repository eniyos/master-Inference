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

const LEDE = "mt-4 max-w-[38rem] font-serif text-[1.125rem] leading-[1.68] tracking-[-0.008em] text-foreground/85 text-pretty";

export default function HomePage() {
  return (
    <ChapterTransition>
      <div className="min-h-svh">
        <SiteHeader>
          <AuthorHeaderLink />
        </SiteHeader>

        <main className="mx-auto max-w-5xl px-5 pt-12 pb-14 sm:pt-16">
          <h1 className="sr-only">
            Master Inference: an interactive guide to serving generative models
            in production
          </h1>

          <div className="grid gap-12 md:grid-cols-[14.5rem_minmax(0,1fr)] md:gap-16">
            <div className="md:sticky md:top-[calc(4rem+1.5rem)] md:self-start">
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

            <div className="min-w-0 page-settle">
              <section>
                <h2 className="font-serif text-[1.5rem] font-medium tracking-[-0.02em]">
                  Everything after training
                </h2>
                <div className="flex flex-col gap-4">
                  <p className={LEDE}>
                    Training teaches a model what it knows. Inference is
                    everything that happens afterward, every time somebody uses
                    it, and it is where the bill actually lands. Serving a
                    generative model well means working across a strange range
                    of the stack: attention kernels at one end, GPU procurement
                    across three clouds at the other.
                  </p>
                  <p className={LEDE}>
                    This is an interactive companion to{" "}
                    <em className="font-serif">{SOURCE_BOOK.title}</em> by{" "}
                    {SOURCE_BOOK.author}. It follows the book’s structure and
                    covers the same ground. I’m{" "}
                    <a
                      href={SITE_AUTHOR.xUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="decoration-signal/40 hover:text-signal text-foreground underline underline-offset-4 transition-colors"
                    >
                      {SITE_AUTHOR.name}
                    </a>
                    , and I built <em className="font-serif">Master Inference</em>
                    : I rewrote the explanations and built simulators for the
                    parts you grasp faster by turning a dial than by reading a
                    paragraph.
                  </p>
                </div>
              </section>

              <section className="mt-12">
                <h2 className="font-serif text-[1.5rem] font-medium tracking-[-0.02em]">
                  Try one
                </h2>
                <p className={LEDE}>
                  This one is from chapter 1. Press run, then drag the sliders
                  to feel the difference between starting fast and finishing
                  fast.
                </p>
                <TokenStream />
              </section>

              <section className="mt-14 flex flex-col">
                <h2 className="sr-only">Chapters</h2>
                <div className="border-hairline text-muted-foreground/60 flex items-baseline justify-between border-b pb-2.5">
                  <span className="label-mono">Contents</span>
                  <span className="num text-[0.6875rem]">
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
                        <span className="num text-signal/80 w-4 shrink-0 text-[0.6875rem] tracking-[0.05em]">
                          {chapter.number ?? ""}
                        </span>
                        <h3 className="flex min-w-0 flex-1 items-baseline gap-2 font-serif text-[1.3rem] leading-tight font-medium tracking-[-0.018em] text-pretty">
                          <Link
                            href={chapterHref}
                            transitionTypes={["nav-forward"]}
                            className="hover:text-signal transition-colors"
                          >
                            {chapter.title}
                          </Link>
                        </h3>
                        <span className="toc-leader hidden -translate-y-[0.1em] sm:block" />
                        <span className="num text-muted-foreground/60 hidden shrink-0 text-[0.6875rem] whitespace-nowrap sm:block">
                          p. {chapter.pages[0]}–{chapter.pages[1]}
                        </span>
                        <Link
                          href={chapterHref}
                          aria-label={`Open ${chapter.title}`}
                          transitionTypes={["nav-forward"]}
                          className="text-muted-foreground/40 hover:text-signal ml-1 inline-flex size-[1.125rem] shrink-0 items-center justify-center self-center transition-colors"
                        >
                          <ArrowRightUpIcon className="size-3" />
                        </Link>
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
                                  <span className="num text-muted-foreground/45 w-7 shrink-0 text-[0.6875rem]">
                                    {section.number}
                                  </span>
                                  <span className="text-foreground/80 group-hover:text-signal min-w-0 transition-colors">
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
