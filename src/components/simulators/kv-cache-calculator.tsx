"use client";

import * as React from "react";
import { AnimatedNumber } from "@/components/book/animated-number";
import { ElasticSlider } from "@/components/book/elastic-slider";
import { Adjust, Figure } from "@/components/book/figure";
import {
  Stage,
  StageBar,
  StageCard,
  StatTile,
  TonePill,
} from "@/components/book/stage";
import { Swap } from "@/components/book/swap";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

const MODELS = [
  {
    id: "8b",
    name: "8B dense",
    paramsB: 8,
    layers: 32,
    kvHeads: 8,
    headDim: 128,
    note: "Grouped-query attention, 8 KV heads",
  },
  {
    id: "70b",
    name: "70B dense",
    paramsB: 70,
    layers: 80,
    kvHeads: 8,
    headDim: 128,
    note: "Grouped-query attention, 8 KV heads",
  },
  {
    id: "mha",
    name: "7B, no GQA",
    paramsB: 7,
    layers: 32,
    kvHeads: 32,
    headDim: 128,
    note: "Full multi-head attention: 4× the cache of an equivalent GQA model",
  },
] as const;

const HARDWARE = [
  { id: "80", label: "80 GB (H100)", gb: 80 },
  { id: "141", label: "141 GB (H200)", gb: 141 },
  { id: "192", label: "192 GB (B200)", gb: 192 },
  { id: "640", label: "640 GB (8×H100)", gb: 640 },
] as const;

export function KvCacheCalculator() {
  const [modelId, setModelId] = React.useState("70b");
  const [hwId, setHwId] = React.useState("640");
  const [contextLen, setContextLen] = React.useState(8192);
  const [batchSize, setBatchSize] = React.useState(16);
  const [bytesPerVal, setBytesPerVal] = React.useState(2);

  const model = MODELS.find((m) => m.id === modelId) ?? MODELS[1];
  const hw = HARDWARE.find((h) => h.id === hwId) ?? HARDWARE[3];

  const { weightsGb, cacheGb, perSeqMb, totalGb, fits, maxBatch } =
    React.useMemo(() => {
      const wGb = (1e9 * model.paramsB * bytesPerVal) / 0x40000000;
      const bytesPerToken = 2 * model.layers * model.kvHeads * model.headDim * bytesPerVal;
      const seqMb = (bytesPerToken * contextLen) / 1048576;
      const cGb = (bytesPerToken * contextLen * batchSize) / 0x40000000;
      const usable = 0.92 * hw.gb;
      const remaining = usable - wGb;
      const seqGb = (bytesPerToken * contextLen) / 0x40000000;
      return {
        weightsGb: wGb,
        cacheGb: cGb,
        perSeqMb: seqMb,
        totalGb: wGb + cGb,
        fits: wGb + cGb <= usable,
        maxBatch: remaining > 0 ? Math.floor(remaining / seqGb) : 0,
      };
    }, [model, hw, contextLen, batchSize, bytesPerVal]);

  const weightsRatio = Math.min(1, weightsGb / hw.gb);
  const cacheRatio = Math.min(1 - weightsRatio, cacheGb / hw.gb);
  const fitCount = Math.min(batchSize, maxBatch);
  const slotStep = Math.max(1, Math.ceil(batchSize / 32));

  return (
    <Figure
      label="Where the VRAM goes"
      provenance="illustrative"
      math={{ anchor: "inference-2", topic: "KV cache size" }}
      caption="Weights are fixed the moment you pick a model and a precision. The KV cache is not: it grows with context length and with every concurrent request, and it is what actually caps your batch size."
    >
      <div className="p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Tabs value={modelId} onValueChange={setModelId}>
            <TabsList className="w-full group-data-horizontal/tabs:h-9">
              {MODELS.map((m) => (
                <TabsTrigger key={m.id} value={m.id} className="text-xs">
                  {m.name}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <Tabs value={hwId} onValueChange={setHwId}>
            <TabsList className="w-full group-data-horizontal/tabs:h-9">
              {HARDWARE.map((h) => (
                <TabsTrigger key={h.id} value={h.id} className="text-xs">
                  {h.gb} GB
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        <Stage className="mt-4 p-3 sm:p-4">
          <StageCard
            role="img"
            aria-label={`${weightsGb.toFixed(1)} gigabytes of weights and ${cacheGb.toFixed(
              1
            )} gigabytes of KV cache against ${hw.gb} gigabytes of VRAM. ${
              fits ? "It fits." : "Out of memory."
            }`}
          >
            <StageBar>
              <div className="flex items-center gap-2">
                <span className="font-medium">GPU memory</span>
                <TonePill tone={fits ? "signal" : "rose"}>
                  {fits ? "Fits" : "Out of memory"}
                </TonePill>
              </div>
              <span className="num text-muted-foreground">
                <span className={fits ? "text-foreground" : "text-rose"}>
                  {totalGb.toFixed(1)}
                </span>{" "}
                / {hw.gb} GB
              </span>
            </StageBar>
            <div className="p-3" aria-hidden="true">
              <div className="border-hairline bg-surface relative h-8 overflow-hidden rounded-md border">
                <div
                  className="bg-muted-foreground/40 ease-out absolute inset-0 origin-left transition-transform duration-500"
                  style={{ transform: `scaleX(${weightsRatio})` }}
                />
                <div
                  className={cn(
                    "ease-out absolute inset-0 origin-left transition-[transform,background-color] duration-500",
                    fits ? "bg-cool" : "bg-rose"
                  )}
                  style={{
                    transform: `translateX(${100 * weightsRatio}%) scaleX(${cacheRatio})`,
                  }}
                />
                <div
                  className="border-foreground/50 absolute inset-y-0 border-l border-dashed"
                  style={{ left: "92%" }}
                />
              </div>
              <div className="num text-muted-foreground mt-1.5 flex justify-between text-[10px]">
                <span>0</span>
                <span>{hw.gb} GB</span>
              </div>
              <div className="text-muted-foreground mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                <span className="flex items-center gap-1.5">
                  <span className="bg-muted-foreground/40 size-2 rounded-[2px]" />
                  Weights
                </span>
                <span className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      "size-2 rounded-[2px] transition-colors duration-300",
                      fits ? "bg-cool" : "bg-rose"
                    )}
                  />
                  KV cache
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="border-foreground/50 h-3 border-l border-dashed" />
                  Usable limit
                </span>
              </div>
            </div>
            <div
              className="border-hairline flex items-center gap-3 border-t px-3 py-2.5 text-xs"
              aria-hidden="true"
            >
              <span className="shrink-0 font-medium">Requests</span>
              <div className="grid min-w-0 flex-1 grid-cols-[repeat(16,minmax(0,1fr))] gap-1 sm:grid-cols-[repeat(32,minmax(0,1fr))]">
                {Array.from({ length: 32 }, (_, idx) => {
                  const pos = idx * slotStep;
                  const activeSlot = pos < batchSize;
                  const fitsSlot = pos < fitCount;
                  return (
                    <span
                      key={idx}
                      className={cn(
                        "h-2.5 rounded-[2px] transition-colors duration-300",
                        activeSlot
                          ? fitsSlot
                            ? "bg-cool"
                            : "bg-rose"
                          : "bg-hairline"
                      )}
                    />
                  );
                })}
              </div>
              <span className="num text-muted-foreground shrink-0">
                <span className="text-foreground">{fitCount}</span> in,{" "}
                <span className={batchSize > fitCount ? "text-rose" : undefined}>
                  {batchSize - fitCount}
                </span>{" "}
                out
              </span>
            </div>
          </StageCard>
        </Stage>

        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatTile label="Weights" tone="ink">
            <AnimatedNumber value={weightsGb} decimals={1} />
            <span className="text-muted-foreground text-xs"> GB</span>
          </StatTile>
          <StatTile label="KV cache" tone={fits ? "cool" : "rose"}>
            <AnimatedNumber
              value={cacheGb}
              decimals={1}
              className={fits ? "text-cool" : "text-rose"}
            />
            <span className="text-muted-foreground text-xs"> GB</span>
          </StatTile>
          <StatTile label="Per sequence">
            <AnimatedNumber value={perSeqMb} />
            <span className="text-muted-foreground text-xs"> MB</span>
          </StatTile>
          <StatTile label="Fits at batch" tone="signal">
            <AnimatedNumber value={maxBatch} />
          </StatTile>
        </div>

        <Swap
          active={`${fits ? "fits" : "oom"}-${model.id}`}
          className="text-muted-foreground mt-4 text-sm leading-relaxed"
          variants={Object.fromEntries(
            MODELS.flatMap((m) => [
              [
                `fits-${m.id}`,
                <p key={`fits-${m.id}`}>
                  <span className="text-foreground font-medium">Fits.</span>{" "}
                  <span className="num">{totalGb.toFixed(1)}</span> GB of{" "}
                  <span className="num">{hw.gb}</span> GB used. The cache is{" "}
                  <span className="num">
                    {Math.round((cacheGb / (totalGb || 1)) * 100)}%
                  </span>{" "}
                  of that, and every additional concurrent request costs another{" "}
                  <span className="num">{perSeqMb.toFixed(0)} MB</span>.{" "}
                  {m.note}.
                </p>,
              ],
              [
                `oom-${m.id}`,
                <p key={`oom-${m.id}`}>
                  <span className="text-rose font-medium">Out of memory.</span>{" "}
                  <span className="num">{totalGb.toFixed(1)}</span> GB needed
                  against <span className="num">{hw.gb}</span> GB available.
                  Drop the batch to <span className="num">{maxBatch}</span>,
                  shorten the context, quantize the cache, or add GPUs.{" "}
                  {m.note}.
                </p>,
              ],
            ])
          )}
        />
      </div>

      <Adjust>
        <ElasticSlider
          label="Context length"
          value={contextLen}
          onValueChange={setContextLen}
          min={1024}
          max={131072}
          step={1024}
          formatValue={(v) => `${v.toLocaleString()} tokens`}
        />
        <ElasticSlider
          label="Concurrent requests"
          value={batchSize}
          onValueChange={setBatchSize}
          min={1}
          max={256}
          step={1}
        />
        <div className="sm:col-span-2">
          <ElasticSlider
            label="Precision"
            value={bytesPerVal}
            onValueChange={setBytesPerVal}
            min={1}
            max={4}
            step={1}
            formatValue={(v) => `${v} ${v === 1 ? "byte" : "bytes"}`}
          />
          <p className="text-muted-foreground mt-1.5 text-xs">
            per value,{" "}
            {bytesPerVal === 1
              ? "FP8"
              : bytesPerVal === 2
                ? "FP16"
                : bytesPerVal === 4
                  ? "FP32"
                  : "no standard format"}
          </p>
        </div>
      </Adjust>
    </Figure>
  );
}
