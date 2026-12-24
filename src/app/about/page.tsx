import type { Metadata } from "next";
import Link from "next/link";
import { ChapterTransition } from "@/components/book/chapter-transition";
import { Footer } from "@/components/book/footer";
import { AuthorHeaderLink, SiteHeader } from "@/components/book/site-header";
import { pageMetadata } from "@/lib/metadata";
import { SITE_AUTHOR, SOURCE_BOOK } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "About",
  description:
    "About Master Inference, an independent interactive companion to Philip Kiely's Inference Engineering book.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <ChapterTransition>
      <div className="flex min-h-svh flex-col">
        <SiteHeader>
          <AuthorHeaderLink />
        </SiteHeader>

        <main className="mx-auto w-full max-w-3xl flex-1 px-5 pt-12 pb-20 sm:pt-16">
          <div className="label-mono">About</div>
          <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight sm:text-4xl">
            About Master Inference
          </h1>

          <div className="prose-book mt-8">
            <p>
              <strong>Master Inference</strong> is an independent interactive
              companion built by{" "}
              <a href={SITE_AUTHOR.xUrl} target="_blank" rel="noreferrer">
                {SITE_AUTHOR.name}
              </a>{" "}
              to {SOURCE_BOOK.author}’s{" "}
              <em className="font-serif">{SOURCE_BOOK.title}</em> (published with{" "}
              {SOURCE_BOOK.publisher}), designed to turn core latency,
              throughput, roofline, hardware, and scaling equations into live
              widgets you can manipulate directly in the browser.
            </p>
            <p>
              Every simulator encodes the trade-offs behind production serving:
              why autoregressive decode stalls below a GPU’s roofline ridge, how
              KV cache growth caps batch concurrency, when disaggregation beats
              colocation, and how container cold starts dominate burst capacity.
            </p>
            <p>
              Start from the{" "}
              <Link href="/chapters/inference">opening chapter</Link>, browse the{" "}
              <Link href="/chapters/glossary">213-term glossary</Link>, or read
              the{" "}
              <a href={SOURCE_BOOK.url} target="_blank" rel="noreferrer">
                original book
              </a>
              .
            </p>
          </div>
        </main>

        <Footer />
      </div>
    </ChapterTransition>
  );
}
