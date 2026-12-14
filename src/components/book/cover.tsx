export function Cover() {
  return (
    <div className="relative mx-auto aspect-[2/3] w-full max-w-[15rem] overflow-hidden rounded-md shadow-lg ring-1 ring-foreground/15">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/cover-jacket.webp"
        alt="Master Interference jacket: an orange circuit-board cover"
        width={900}
        height={1350}
        draggable={false}
        className="absolute inset-0 size-full object-cover select-none"
      />
    </div>
  );
}
