import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightUpIcon } from "@/components/icons";
import { ChapterTransition } from "@/components/book/chapter-transition";
import { Footer } from "@/components/book/footer";
import { AuthorHeaderLink, SiteHeader } from "@/components/book/site-header";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Developers",
  description:
    "OpenAPI specification, MCP server endpoint, and llms.txt index for integrating Master Inference into agent workflows.",
  path: "/developers",
});

const ENDPOINTS = [
  {
    label: "OpenAPI 3.1",
    href: "/openapi.json",
    description:
      "Machine-readable schema describing the Ask API, MCP endpoint, and text index.",
  },
  {
    label: "MCP server",
    href: "/api/mcp",
    description:
      "Streamable JSON-RPC Model Context Protocol endpoint exposing chapter outline and 213 glossary definitions.",
  },
  {
    label: "llms.txt",
    href: "/llms.txt",
    description:
      "Compact Markdown table of contents formatted for coding agents and context retrieval.",
  },
];

export default function DevelopersPage() {
  return (
    <ChapterTransition>
      <div className="flex min-h-svh flex-col">
        <SiteHeader>
          <AuthorHeaderLink />
        </SiteHeader>

        <main className="mx-auto w-full max-w-3xl flex-1 px-5 pt-12 pb-20 sm:pt-16">
          <div className="label-mono">Developers</div>
          <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight sm:text-4xl">
            Programmatic access
          </h1>
          <p className="text-muted-foreground mt-3 max-w-[60ch] text-base leading-relaxed">
            Master Inference exposes structured curriculum routes, a 213-term
            inference glossary, and lightweight agent endpoints.
          </p>

          <ul className="border-hairline divide-hairline mt-10 divide-y overflow-hidden rounded-lg border">
            {ENDPOINTS.map((ep) => (
              <li key={ep.href}>
                <Link
                  href={ep.href}
                  className="hover:bg-surface group flex items-start justify-between gap-4 px-5 py-4 transition-colors"
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-medium">{ep.label}</span>
                      <code className="text-muted-foreground bg-surface border-hairline rounded border px-1.5 py-0.5 font-mono text-xs">
                        {ep.href}
                      </code>
                    </div>
                    <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed">
                      {ep.description}
                    </p>
                  </div>
                  <ArrowRightUpIcon className="text-muted-foreground group-hover:text-foreground mt-0.5 size-4 shrink-0 transition-colors" />
                </Link>
              </li>
            ))}
          </ul>
        </main>

        <Footer />
      </div>
    </ChapterTransition>
  );
}
