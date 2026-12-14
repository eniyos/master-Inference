export function Cover() {
  return (
    <div className="mx-auto w-full max-w-[15rem]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/cover-jacket.webp"
        alt="Master Interference jacket: an orange circuit-board cover"
        width={900}
        height={1350}
        draggable={false}
        className="block w-full select-none"
      />
    </div>
  );
}
