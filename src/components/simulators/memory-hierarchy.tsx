"use client";

import * as React from "react";
import { Figure } from "@/components/book/figure";
import {
  MeterBar,
  Stage,
  StageBar,
  StageCard,
} from "@/components/book/stage";
import { Swap } from "@/components/book/swap";
import { cn } from "@/lib/utils";

const LEVELS = [
  {
    id: "l1",
    name: "L1 / shared memory",
    where: "Inside each SM",
    size: "256 KB per SM",
    bytes: 262144,
    bandwidth: "Fastest tier, on-chip",
    gbps: 100000,
    detail:
      "SRAM, on-chip, private to one streaming multiprocessor. This is where a FlashAttention tile lives while it is being worked on. Small enough that fitting a tile is a real design constraint, fast enough that it is effectively free once the data is there.",
  },
  {
    id: "l2",
    name: "L2 cache",
    where: "Shared across all SMs",
    size: "50 MB on an H100",
    bytes: 0x3200000,
    bandwidth: "Faster than HBM",
    gbps: 10000,
    detail:
      "Still SRAM, still on-chip, but shared. Big enough to hold working sets that would thrash L1, and the last stop before a request goes off-chip to HBM.",
  },
  {
    id: "hbm",
    name: "VRAM (HBM)",
    where: "On-package, off-chip",
    size: "80–192 GB",
    bytes: 0x1400000000,
    bandwidth: "3.35–8 TB/s",
    gbps: 3350,
    detail:
      "DRAM. Where your model weights and KV cache actually live. Fast in absolute terms and the bottleneck for LLM decode, because generating one token means reading every weight across this bus.",
  },
  {
    id: "host",
    name: "Host RAM",
    where: "On the CPU, across PCIe",
    size: "100s of GB to TBs",
    bytes: 0x10000000000,
    bandwidth: "~64 GB/s over PCIe",
    gbps: 64,
    detail:
      "Enormous and comparatively glacial. Worth using for offloaded KV cache or LoRA weights, and a Grace CPU's 900 GB/s NVLink-C2C link makes that trade far more attractive than PCIe does.",
  },
] as const;

const logNorm = (v: number, min: number, max: number) =>
  (Math.log10(v) - Math.log10(min)) / (Math.log10(max) - Math.log10(min));

export function MemoryHierarchy() {
  const [selectedId, setSelectedId] = React.useState("hbm");
  const selected =
    LEVELS.find((l) => l.id === selectedId) ?? LEVELS[2];

  return (
    <Figure
      label="The memory hierarchy, and why the gaps matter"
      provenance="book"
      caption="Both axes are logarithmic. Every step down is bigger and slower, and the ratio between the top two levels and HBM is what every serious kernel optimization is trying to exploit."
    >
      <div className="p-4 sm:p-5">
        <Stage className="p-3 sm:p-4">
          <StageCard>
            <StageBar>
              <span className="font-medium">Memory levels</span>
              <span className="text-muted-foreground">Select a level</span>
            </StageBar>
            <div className="border-hairline text-muted-foreground label-mono hidden grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)] gap-4 border-b px-3 py-2 sm:grid">
              <span>Level</span>
              <span>Capacity</span>
              <span>Bandwidth</span>
            </div>
            {LEVELS.map((lvl, idx) => {
              const active = lvl.id === selectedId;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedId(lvl.id)}
                  className={cn(
                    "border-hairline grid w-full grid-cols-2 items-center gap-x-4 gap-y-2 px-3 py-3 text-left text-xs transition-colors duration-200 last:rounded-b-lg sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)]",
                    idx > 0 && "border-t",
                    active ? "bg-signal/10" : "hover:bg-surface"
                  )}
                >
                  <span className="col-span-2 flex items-center gap-2.5 sm:col-span-1">
                    <span
                      className={cn(
                        "size-1.5 shrink-0 rounded-full transition-colors duration-200",
                        active ? "bg-signal" : "bg-hairline"
                      )}
                    />
                    <span className="min-w-0">
                      <span
                        className={cn(
                          "block text-sm font-medium transition-colors duration-200",
                          active && "text-signal"
                        )}
                      >
                        {lvl.name}
                      </span>
                      <span className="text-muted-foreground block">
                        {lvl.where}
                      </span>
                    </span>
                  </span>
                  <span className="min-w-0">
                    <MeterBar
                      value={logNorm(lvl.bytes, 65536, 0x20000000000)}
                      tone="ink"
                      className="h-2"
                    />
                    <span className="mt-1.5 block truncate">{lvl.size}</span>
                  </span>
                  <span className="min-w-0">
                    <MeterBar
                      value={logNorm(lvl.gbps, 32, 200000)}
                      tone="cool"
                      className="h-2"
                    />
                    <span className="mt-1.5 block truncate">
                      {lvl.bandwidth}
                    </span>
                  </span>
                </button>
              );
            })}
          </StageCard>
        </Stage>

        <Swap
          active={selected.id}
          className="mt-4"
          variants={Object.fromEntries(
            LEVELS.map((lvl) => [
              lvl.id,
              <div key={lvl.id}>
                <p className="text-muted-foreground mb-2 text-sm">
                  <span className="text-foreground font-medium">
                    {lvl.size}
                  </span>
                  , {lvl.bandwidth.charAt(0).toLowerCase()}
                  {lvl.bandwidth.slice(1)}. {lvl.where}.
                </p>
                <p className="text-foreground max-w-[68ch] text-sm leading-relaxed text-pretty">
                  {lvl.detail}
                </p>
              </div>,
            ])
          )}
        />
      </div>
    </Figure>
  );
}
