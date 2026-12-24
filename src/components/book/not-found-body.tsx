import Link from "next/link";

export function NotFoundBody() {
  return (
    <>
      <div className="label-mono">404</div>
      <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight sm:text-4xl">
        That page is not in the guide
      </h1>
      <p className="text-muted-foreground mt-6">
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
    </>
  );
}
