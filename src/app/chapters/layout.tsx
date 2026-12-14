import { AskAiProvider } from "@/components/book/ask-ai";
import { ChapterProgress } from "@/components/book/chapter-progress";
import { ChapterTransition } from "@/components/book/chapter-transition";
import { ReadingRecorder } from "@/components/book/continue-reading";
import { Footer } from "@/components/book/footer";
import { ProseEnhancer } from "@/components/book/prose-enhancer";
import { ReaderHeader } from "@/components/book/reader-header";
import { ReadingRail } from "@/components/book/reading-rail";
import { ReadingPositionProvider } from "@/components/book/reading-position";

export default function ChaptersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ChapterTransition>
      <AskAiProvider>
        <ReadingPositionProvider>
          <ReadingRecorder />
          <ProseEnhancer />
          <div className="flex min-h-svh flex-col">
            <ReaderHeader />
            <main className="mx-auto w-full max-w-[45rem] px-5 pt-10 pb-28 sm:pt-16 sm:pb-12">
              {children}
            </main>
            <Footer />
          </div>
          <ReadingRail />
          <ChapterProgress />
        </ReadingPositionProvider>
      </AskAiProvider>
    </ChapterTransition>
  );
}
