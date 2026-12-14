export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 pt-12 pb-20 sm:pt-16">
      <div className="h-3 w-24 animate-pulse rounded-full bg-muted" />
      <div className="mt-4 h-9 w-3/4 animate-pulse rounded-lg bg-muted" />
      <div className="mt-8 space-y-3">
        <div className="h-4 w-full animate-pulse rounded bg-muted" />
        <div className="h-4 w-11/12 animate-pulse rounded bg-muted" />
        <div className="h-4 w-10/12 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}
