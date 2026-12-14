"use client";

import * as React from "react";
import { motion } from "motion/react";
import { AnimatedNumber } from "@/components/book/animated-number";
import { Figure } from "@/components/book/figure";
import {
  MeterBar,
  Stage,
  StageBar,
  StageCard,
  StatTile,
  useReducedMotion,
  type Tone,
} from "@/components/book/stage";
import { Swap } from "@/components/book/swap";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SPRING_SNAPPY } from "@/lib/motion";
import { cn } from "@/lib/utils";

const GPUS = [
  {
    id: "l4",
    name: "L4",
    arch: "Ada Lovelace",
    year: 2023,
    fp8: 242,
    vramGb: 24,
    bandwidth: 0.3,
    nvlink: false,
    note: "Cheap and genuinely useful for small models: embeddings, vision, classifiers. No NVLink, so it works alone.",
  },
  {
    id: "l40",
    name: "L40",
    arch: "Ada Lovelace",
    year: 2022,
    fp8: 362,
    vramGb: 48,
    bandwidth: 0.864,
    nvlink: false,
    note: "Rarely the right call for LLM serving. A fractional H100 gives you similar memory with far more compute and bandwidth.",
  },
  {
    id: "h100",
    name: "H100 SXM",
    arch: "Hopper",
    year: 2022,
    fp8: 1979,
    vramGb: 80,
    bandwidth: 3.35,
    nvlink: true,
    note: "The industry default. New enough to be fast, old enough that every kernel and engine is tuned for it.",
  },
  {
    id: "h200",
    name: "H200",
    arch: "Hopper",
    year: 2024,
    fp8: 1979,
    vramGb: 141,
    bandwidth: 4.8,
    nvlink: true,
    note: "Same compute as an H100 with far more memory and bandwidth. Identical prefill, materially faster decode.",
  },
  {
    id: "b200",
    name: "B200",
    arch: "Blackwell",
    year: 2024,
    fp8: 5000,
    vramGb: 192,
    bandwidth: 8,
    nvlink: true,
    note: "The high end of this lineup, and the first with FP4. Best available for large models and video generation.",
  },
] as const;

type MetricKey = "bandwidth" | "fp8" | "vramGb";

const WORKLOADS: Array<{
  id: string;
  label: string;
  metric: MetricKey;
  spec: string;
  tone: Tone;
  why: string;
}> = [
  {
    id: "decode",
    label: "LLM decode",
    metric: "bandwidth",
    spec: "Memory bandwidth",
    tone: "cool",
    why: "Reads every weight per token. Ranked by memory bandwidth.",
  },
  {
    id: "prefill",
    label: "LLM prefill",
    metric: "fp8",
    spec: "FP8 compute",
    tone: "warn",
    why: "Large matrix multiplies over the whole prompt. Ranked by FLOPS.",
  },
  {
    id: "capacity",
    label: "Will it even load",
    metric: "vramGb",
    spec: "VRAM",
    tone: "ink",
    why: "Weights plus KV cache have to fit. Ranked by VRAM.",
  },
];

function formatMetric(metric: MetricKey, val: number) {
  if (metric === "fp8") return `${val.toLocaleString()} TF`;
  if (metric === "vramGb") return `${val} GB`;
  return `${val} TB/s`;
}

export function GpuComparator() {
  const reduced = useReducedMotion();
  const [workloadId, setWorkloadId] = React.useState("decode");
  const workload =
    WORKLOADS.find((w) => w.id === workloadId) ?? WORKLOADS[0];
  const maxVal = Math.max(...GPUS.map((g) => g[workload.metric]));
  const ranked = [...GPUS].sort(
    (a, b) => b[workload.metric] - a[workload.metric]
  );
  const leader = ranked[0];

  return (
    <Figure
      label="The same spec sheet, ranked three different ways"
      provenance="book"
      caption="The current flagship leads on every axis, which is unsurprising. Watch second and third place instead: the H100 and H200 have identical FP8 compute, so they tie on prefill and the H200 pulls clearly ahead on decode. Same spec sheet, different answer, depending on what you are running."
    >
      <div className="p-4 sm:p-5">
        <Tabs value={workloadId} onValueChange={setWorkloadId}>
          <TabsList className="mb-4 w-full group-data-horizontal/tabs:h-9">
            {WORKLOADS.map((w) => (
              <TabsTrigger key={w.id} value={w.id} className="text-xs">
                {w.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <Stage className="p-3 sm:p-4">
          <StageCard className="overflow-hidden">
            <StageBar>
              <span className="font-medium">Leaderboard</span>
              <span className="text-muted-foreground">
                Ranked by {workload.spec.toLowerCase()}
              </span>
            </StageBar>
            <ol
              aria-label={`GPUs ranked by ${workload.spec.toLowerCase()}`}
              className="relative"
            >
              {ranked.map((gpu, idx) => (
                <motion.li
                  key={gpu.id}
                  layout={!reduced && "position"}
                  transition={SPRING_SNAPPY}
                  className={cn(
                    "border-hairline grid h-12 grid-cols-[1rem_5.75rem_minmax(0,1fr)_4.75rem] items-center gap-3 px-3 text-xs transition-colors duration-200 sm:grid-cols-[1rem_8rem_minmax(0,1fr)_5rem]",
                    idx > 0 && "border-t",
                    idx === 0 && "bg-signal/10"
                  )}
                >
                  <span className="num text-muted-foreground">{idx + 1}</span>
                  <span className="min-w-0">
                    <span
                      className={cn(
                        "block truncate text-sm font-medium",
                        idx === 0 && "text-signal"
                      )}
                    >
                      {gpu.name}
                    </span>
                    <span className="text-muted-foreground block truncate">
                      {gpu.arch}, <span className="num">{gpu.year}</span>
                    </span>
                  </span>
                  <MeterBar
                    value={gpu[workload.metric] / maxVal}
                    tone={idx === 0 ? "signal" : workload.tone}
                    className="h-2"
                  />
                  <span className="num text-right">
                    {formatMetric(workload.metric, gpu[workload.metric])}
                  </span>
                </motion.li>
              ))}
            </ol>
          </StageCard>
        </Stage>

        <Swap
          active={workload.id}
          className="mt-4"
          variants={Object.fromEntries(
            WORKLOADS.map((w) => {
              const best = [...GPUS].sort(
                (a, b) => b[w.metric] - a[w.metric]
              )[0];
              return [
                w.id,
                <div key={w.id} className="text-sm leading-relaxed text-pretty">
                  <p className="text-muted-foreground mb-1">{w.why}</p>
                  <p className="text-foreground">
                    <span className="font-medium">{best.name}</span> wins here.{" "}
                    {best.note}
                  </p>
                </div>,
              ];
            })
          )}
        />

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <StatTile
            label="Ops:byte at FP8"
            note={`FLOP per byte on the ${leader.name}`}
          >
            <AnimatedNumber
              value={(1e12 * leader.fp8) / (1e12 * leader.bandwidth)}
            />
          </StatTile>
          <StatTile
            label="Fits in FP8"
            note="B params, leaving half the VRAM for KV cache"
          >
            <AnimatedNumber value={0.5 * leader.vramGb} />
          </StatTile>
          <StatTile
            label="Interconnect"
            note={
              leader.nvlink
                ? "can be ganged into a node of eight"
                : "single-GPU only, no efficient parallelism"
            }
          >
            <span className="font-sans">
              {leader.nvlink ? "NVLink" : "None"}
            </span>
          </StatTile>
        </div>
      </div>
    </Figure>
  );
}
