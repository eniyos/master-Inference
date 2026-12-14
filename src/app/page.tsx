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

export default function HomePage() {
  return (
    <ChapterTransition>
      <div className="min-h-svh">
        <SiteHeader>
          <AuthorHeaderLink />
        </SiteHeader>

        <main className="mx-auto max-w-5xl px-5 pt-12 pb-10 sm:pt-16">
          <h1 className="sr-only">
            Master Inference: an interactive guide to serving generative models
            in production
          </h1>

          <div className="grid gap-10 md:grid-cols-[15rem_1fr] md:gap-12">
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
                <h2 className="font-serif text-xl font-medium">
                  Everything after training
                </h2>
                <div className="text-muted-foreground mt-3 flex flex-col gap-3 text-base leading-relaxed">
                  <p>
                    Training teaches a model what it knows. Inference is
                    everything that happens afterward, every time somebody uses
                    it, and it is where the bill actually lands. Serving a
                    generative model well means working across a strange range
                    of the stack: attention kernels at one end, GPU procurement
                    across three clouds at the other.
                  </p>
                  <p>
                    This is an interactive companion to{" "}
                    <em className="font-serif">{SOURCE_BOOK.title}</em> by{" "}
                    {SOURCE_BOOK.author}. It follows the book’s structure and
                    covers the same ground. I’m{" "}
                    <a
                      href={SITE_AUTHOR.xUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-foreground decoration-signal/40 underline underline-offset-4 transition-colors hover:text-signal"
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

              <section className="mt-10">
                <h2 className="font-serif text-xl font-medium">Try one</h2>
                <p className="text-muted-foreground mt-3 text-base leading-relaxed">
                  This one is from chapter 1. Press run, then drag the sliders
                  to feel the difference between starting fast and finishing
                  fast.
                </p>
                <TokenStream />
              </section>

              <section className="mt-10 flex flex-col gap-7">
                <h2 className="sr-only">Chapters</h2>
                {CURRICULUM.map((chapter) => {
                  const chapterHref = `/chapters/${chapter.slug}`;
                  const heading =
                    chapter.kind === "chapter"
                      ? `${chapter.number}. ${chapter.title}`
                      : chapter.title;
                  return (
                    <div key={chapter.slug}>
                      <h3 className="mb-2.5 flex items-center gap-2 font-serif text-lg font-medium">
                        <Link
                          href={chapterHref}
                          transitionTypes={["nav-forward"]}
                          className="hover:text-signal decoration-signal/40 underline-offset-4 transition-colors hover:underline"
                        >
                          {heading}
                        </Link>
                        <Link
                          href={chapterHref}
                          aria-label={`Open ${chapter.title}`}
                          transitionTypes={["nav-forward"]}
                          className="border-hairline text-muted-foreground hover:border-signal/50 hover:text-signal inline-flex size-[1.125rem] items-center justify-center rounded-full border transition-colors"
                        >
                          <ArrowRightUpIcon className="size-3" />
                        </Link>
                      </h3>

                      {chapter.sections.length > 0 ? (
                        <ul className="border-hairline divide-hairline divide-y overflow-hidden rounded-lg border">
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
                                  <span className="num text-muted-foreground shrink-0 text-xs">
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
                        <p className="text-muted-foreground border-hairline rounded-lg border px-3 py-2.5 text-sm">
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
