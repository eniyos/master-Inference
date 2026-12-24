import type { Metadata } from "next";
import { ChapterTransition } from "@/components/book/chapter-transition";
import { Footer } from "@/components/book/footer";
import { AuthorHeaderLink, SiteHeader } from "@/components/book/site-header";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Privacy",
  description: "Privacy practices and local browser storage for Master Inference.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <ChapterTransition>
      <div className="flex min-h-svh flex-col">
        <SiteHeader>
          <AuthorHeaderLink />
        </SiteHeader>

        <main className="mx-auto w-full max-w-3xl flex-1 px-5 pt-12 pb-20 sm:pt-16">
          <div className="label-mono">Privacy</div>
          <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight sm:text-4xl">
            Privacy notice
          </h1>

          <div className="prose-book mt-8">
            <p>
              Master Inference runs client-side interactive simulations without
              third-party ad trackers, behavioral cookies, or account walls.
            </p>
            <p>
              Reading progress is persisted strictly inside your browser’s{" "}
              <code>localStorage</code> under the key <code>li:last-read</code>{" "}
              so the home page can resume your last section, alongside your light
              or dark theme preference and your UI sound preference (under{" "}
              <code>mi-sound-enabled</code>).
            </p>
            <p>
              Questions submitted in the Ask AI drawer call <code>/api/ask</code>,
              which runs built-in retrieval over the guide or forwards your
              prompt to your configured open-source OpenAI-compatible AI API
              (saved locally under <code>mi:ask-config</code>). If the site
              operator has configured a server-side AI provider, prompts may also
              be forwarded to that provider.
            </p>
          </div>
        </main>

        <Footer />
      </div>
    </ChapterTransition>
  );
}
