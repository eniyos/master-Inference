"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Footer } from "@/components/book/footer";
import { AuthorHeaderLink, SiteHeader } from "@/components/book/site-header";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader>
        <AuthorHeaderLink />
      </SiteHeader>

      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pt-12 pb-20 sm:pt-16">
        <div className="label-mono">Something broke</div>
        <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight sm:text-4xl">
          This page hit an error
        </h1>
        <p className="mt-6 text-muted-foreground">
          A simulation or a section failed to render. Retrying usually fixes it;
          if it keeps happening, head back to the chapters and pick up from
          there.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={reset}
            className="label-mono rounded-full border border-border px-4 py-2 transition-colors hover:bg-accent"
          >
            Try again
          </button>
          <Link
            href="/chapters"
            className="label-mono rounded-full border border-transparent px-4 py-2 text-muted-foreground transition-colors hover:text-foreground"
          >
            All chapters
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
