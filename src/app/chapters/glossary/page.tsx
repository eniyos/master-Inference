import type { Metadata } from "next";
import { GlossaryView } from "@/components/book/glossary-view";
import { GLOSSARY } from "@/lib/glossary";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Glossary",
  description:
    "A searchable reference for the vocabulary of inference engineering, from arithmetic intensity to voice activity detection.",
  path: "/chapters/glossary",
});

export default function GlossaryPage() {
  return (
    <div>
      <header className="mb-10">
        <div className="label-mono">
          Appendix A · {GLOSSARY.length} terms · Pages 209–230
        </div>
        <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight sm:text-4xl">
          Glossary
        </h1>
        <p className="text-muted-foreground mt-3 max-w-[62ch] text-base leading-relaxed">
          Every term, defined once. A searchable reference for the vocabulary of
          inference engineering, from arithmetic intensity to voice activity
          detection.
        </p>
      </header>
      <GlossaryView />
    </div>
  );
}
