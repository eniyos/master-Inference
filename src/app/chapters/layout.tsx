import { AskAiProvider } from "@/components/book/ask-ai";
import { ChapterProgress } from "@/components/book/chapter-progress";
import { ChapterTransition } from "@/components/book/chapter-transition";
import { ReadingRecorder } from "@/components/book/continue-reading";
import { Footer } from "@/components/book/footer";
import { ReaderHeader } from "@/components/book/reader-header";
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
          <div className="flex min-h-dvh flex-col">
            <ReaderHeader />
            <main className="mx-auto w-full max-w-3xl flex-1 px-5 pt-10 pb-24 sm:pt-14">
              {children}
            </main>
            <Footer />
          </div>
          <ChapterProgress />
        </ReadingPositionProvider>
      </AskAiProvider>
    </ChapterTransition>
  );
}
