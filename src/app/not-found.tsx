import type { Metadata } from "next";
import { Footer } from "@/components/book/footer";
import { NotFoundBody } from "@/components/book/not-found-body";
import { AuthorHeaderLink, SiteHeader } from "@/components/book/site-header";
import { NOT_FOUND_METADATA } from "@/lib/metadata";

export const metadata: Metadata = NOT_FOUND_METADATA;

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader>
        <AuthorHeaderLink />
      </SiteHeader>

      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pt-12 pb-20 sm:pt-16">
        <NotFoundBody />
      </main>

      <Footer />
    </div>
  );
}
