"use client";

import * as React from "react";
import { ArrowDownIcon, ArrowRightIcon } from "@/components/icons";
import { Figure } from "@/components/book/figure";
import {
  MeterBar,
  Stage,
  StageBar,
  StageCard,
  TonePill,
  useStageActive,
  useStageInterval,
  type Tone,
} from "@/components/book/stage";
import { cn } from "@/lib/utils";

function PoolCard({
  name,
  bound,
  tone,
  busy,
  workers,
  note,
}: {
  name: string;
  bound: string;
  tone: Tone;
  busy: string;
  workers: Array<number | null>;
  note: string;
}) {
  return (
    <StageCard className="flex flex-col" aria-hidden="true">
      <StageBar>
        <span className="font-medium">{name}</span>
        <TonePill tone={tone}>{bound}</TonePill>
      </StageBar>
      <div className="flex-1">
        {workers.map((val, idx) => (
          <div
            key={idx}
            className={cn(
              "border-hairline grid h-9 grid-cols-[1rem_minmax(0,1fr)_minmax(0,7.5rem)] items-center gap-2.5 px-3 text-xs",
              idx > 0 && "border-t"
            )}
          >
            <span className="num text-muted-foreground">{idx + 1}</span>
            <MeterBar value={val ?? 0} tone={tone} className="h-2" />
            <span
              className={cn(
                "truncate text-right transition-colors duration-300",
                val === null && "text-muted-foreground"
              )}
            >
              {val === null ? "idle" : busy}
            </span>
          </div>
        ))}
      </div>
      <div className="border-hairline text-muted-foreground border-t px-3 py-2 text-xs">
        {note}
      </div>
    </StageCard>
  );
}

export function Disaggregation() {
  const stageRef = React.useRef<HTMLDivElement>(null);
  const active = useStageActive(stageRef);
  const [tick, setTick] = React.useState(7);

  useStageInterval(active, 520, () => setTick((t) => t + 1));

  const prefillWorkers: Array<number | null> = Array(3).fill(null);
  const decodeWorkers: Array<number | null> = Array(5).fill(null);
  let transferring = false;
  const maxReq = Math.floor(tick / 2);

  for (let req = Math.max(0, maxReq - 7); req <= maxReq; req++) {
    const phase = tick - 2 * req;
    if (phase < 0 || phase >= 7) continue;
    if (phase < 2) {
      prefillWorkers[req % 3] = (phase + 1) / 2;
    } else if (phase === 2) {
      transferring = true;
    } else {
      decodeWorkers[req % 5] = (phase - 2) / 4;
    }
  }

  const handoffs = Math.max(0, Math.floor((tick - 7 - 2) / 2) + 1);

  return (
    <Figure
      label="Prefill and decode, split into their own pools"
      caption="Each pool scales on its own signal and can run its own hardware, which is the entire benefit. The cost is the arrow in the middle: the KV cache for every in-flight request has to cross the network, and it is not small. Below real scale the extra hardware costs more than the specialisation saves."
    >
      <div className="p-4 sm:p-5">
        <Stage
          ref={stageRef}
          className="grid gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_7.5rem_minmax(0,1fr)] sm:p-4"
          role="img"
          aria-label="Prompts enter a prefill pool of three workers, which build each request's KV cache and send it across the network to a decode pool of five workers that emit tokens one at a time."
        >
          <PoolCard
            name="Prefill pool"
            bound="Compute-bound"
            tone="warn"
            busy="building KV cache"
            workers={prefillWorkers}
            note="Scales on prompt volume"
          />
          <div
            className="flex items-center justify-center gap-3 sm:flex-col"
            aria-hidden="true"
          >
            <div className="text-center text-xs">
              <div className="font-medium">KV cache</div>
              <div className="text-muted-foreground">over the network</div>
            </div>
            <span
              className={cn(
                "flex size-8 items-center justify-center rounded-full border transition-colors duration-300",
                transferring
                  ? "border-cool bg-cool/15 text-cool"
                  : "border-hairline bg-background text-muted-foreground"
              )}
            >
              <ArrowRightIcon className="size-4 max-sm:hidden" />
              <ArrowDownIcon className="size-4 sm:hidden" />
            </span>
            <div className="text-muted-foreground text-xs">
              handoffs <span className="num text-foreground">{handoffs}</span>
            </div>
          </div>
          <PoolCard
            name="Decode pool"
            bound="Bandwidth-bound"
            tone="cool"
            busy="streaming tokens"
            workers={decodeWorkers}
            note="Scales on concurrent streams"
          />
        </Stage>

        <div className="text-muted-foreground mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="bg-warn size-1.5 rounded-full" />
            prompt, processed in one pass
          </span>
          <span className="flex items-center gap-1.5">
            <span className="bg-cool size-1.5 rounded-full" />
            KV cache, then output tokens one per pass
          </span>
        </div>
      </div>
    </Figure>
  );
}
