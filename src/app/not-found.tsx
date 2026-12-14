import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/book/footer";
import { AuthorHeaderLink, SiteHeader } from "@/components/book/site-header";

export const metadata: Metadata = {
  title: "Page not found",
  description: "That page is not part of Master Inference.",
};

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader>
        <AuthorHeaderLink />
      </SiteHeader>

      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pt-12 pb-20 sm:pt-16">
        <div className="label-mono">404</div>
        <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight sm:text-4xl">
          That page is not in the guide
        </h1>
        <p className="mt-6 text-muted-foreground">
          The link may be old or mistyped. The chapter list and the glossary both
          start from the home page.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/chapters"
            className="label-mono rounded-full border border-border px-4 py-2 transition-colors hover:bg-accent"
          >
            All chapters
          </Link>
          <Link
            href="/chapters/glossary"
            className="label-mono rounded-full border border-transparent px-4 py-2 text-muted-foreground transition-colors hover:text-foreground"
          >
            Glossary
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
