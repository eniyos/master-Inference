"use client";

import * as React from "react";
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

interface SceneStep {
  pill: string;
  tone: Tone;
  lines: Array<[number, Tone, string]>;
}

interface SceneDef {
  title: string;
  rows: string[];
  steps: SceneStep[];
}

const SCENES: Record<string, SceneDef> = {
  inference: {
    title: "One request",
    rows: ["Prefill", "Decode"],
    steps: [
      {
        pill: "Prefill",
        tone: "warn",
        lines: [
          [0.6, "warn", "reading the prompt"],
          [0, "ink", "waiting"],
        ],
      },
      {
        pill: "Decode",
        tone: "cool",
        lines: [
          [1, "warn", "done"],
          [0.5, "cool", "one token per pass"],
        ],
      },
      {
        pill: "Done",
        tone: "signal",
        lines: [
          [1, "warn", "done"],
          [1, "cool", "done"],
        ],
      },
    ],
  },
  prerequisites: {
    title: "What a user feels",
    rows: ["Time to first token", "Tokens per second"],
    steps: [
      {
        pill: "Waiting",
        tone: "warn",
        lines: [
          [0.7, "warn", "the silence"],
          [0, "ink", "not started"],
        ],
      },
      {
        pill: "Streaming",
        tone: "cool",
        lines: [
          [1, "warn", "first token out"],
          [0.75, "cool", "the trickle"],
        ],
      },
    ],
  },
  models: {
    title: "One forward pass",
    rows: ["Layers", "KV cache"],
    steps: [
      {
        pill: "Token 1",
        tone: "warn",
        lines: [
          [0.5, "warn", "attention, then MLP"],
          [0.25, "cool", "grows per token"],
        ],
      },
      {
        pill: "Token 2",
        tone: "warn",
        lines: [
          [1, "warn", "every layer, again"],
          [0.5, "cool", "grows per token"],
        ],
      },
      {
        pill: "Token 3",
        tone: "warn",
        lines: [
          [0.5, "warn", "attention, then MLP"],
          [0.75, "cool", "grows per token"],
        ],
      },
    ],
  },
  hardware: {
    title: "Where the bytes are",
    rows: ["Shared memory", "L2 cache", "VRAM (HBM)"],
    steps: [
      {
        pill: "Compute",
        tone: "warn",
        lines: [
          [0.9, "warn", "on-chip"],
          [0.6, "ink", "on-chip"],
          [0.3, "ink", "off-chip"],
        ],
      },
      {
        pill: "Memory",
        tone: "cool",
        lines: [
          [0.3, "ink", "on-chip"],
          [0.6, "ink", "on-chip"],
          [1, "cool", "read every token"],
        ],
      },
    ],
  },
  software: {
    title: "The software stack",
    rows: ["Inference engine", "PyTorch", "CUDA"],
    steps: [
      {
        pill: "Request in",
        tone: "cool",
        lines: [
          [1, "cool", "batches requests"],
          [0.15, "ink", "idle"],
          [0.15, "ink", "idle"],
        ],
      },
      {
        pill: "Graph",
        tone: "cool",
        lines: [
          [1, "cool", "batches requests"],
          [1, "cool", "runs the model"],
          [0.15, "ink", "idle"],
        ],
      },
      {
        pill: "Kernels",
        tone: "warn",
        lines: [
          [1, "cool", "batches requests"],
          [1, "cool", "runs the model"],
          [1, "warn", "kernels on the GPU"],
        ],
      },
    ],
  },
  techniques: {
    title: "The same request, less work",
    rows: ["Quantization", "Caching", "Speculation"],
    steps: [
      {
        pill: "Before",
        tone: "ink",
        lines: [
          [1, "warn", "full precision"],
          [1, "warn", "prefix recomputed"],
          [1, "warn", "one token per pass"],
        ],
      },
      {
        pill: "After",
        tone: "signal",
        lines: [
          [0.5, "signal", "fewer bytes moved"],
          [0.3, "signal", "prefix reused"],
          [0.6, "signal", "several per pass"],
        ],
      },
    ],
  },
  modalities: {
    title: "A voice turn",
    rows: ["Speech to text", "LLM", "Text to speech"],
    steps: [
      {
        pill: "Listening",
        tone: "warn",
        lines: [
          [0.7, "warn", "transcribing"],
          [0, "ink", "waiting"],
          [0, "ink", "waiting"],
        ],
      },
      {
        pill: "Thinking",
        tone: "warn",
        lines: [
          [1, "warn", "done"],
          [0.6, "warn", "first token"],
          [0, "ink", "waiting"],
        ],
      },
      {
        pill: "Speaking",
        tone: "signal",
        lines: [
          [1, "warn", "done"],
          [1, "warn", "streaming"],
          [0.7, "signal", "first audio"],
        ],
      },
    ],
  },
  production: {
    title: "A spiky day",
    rows: ["Traffic", "Replicas", "Queue"],
    steps: [
      {
        pill: "Quiet",
        tone: "signal",
        lines: [
          [0.25, "cool", "steady"],
          [0.3, "signal", "keeping up"],
          [0, "ink", "empty"],
        ],
      },
      {
        pill: "Spike",
        tone: "rose",
        lines: [
          [0.95, "cool", "spike"],
          [0.45, "warn", "cold starting"],
          [0.5, "rose", "requests waiting"],
        ],
      },
      {
        pill: "Caught up",
        tone: "signal",
        lines: [
          [0.95, "cool", "spike"],
          [1, "signal", "scaled out"],
          [0.05, "ink", "draining"],
        ],
      },
    ],
  },
};

const TEXT_COLOR: Record<Tone, string> = {
  signal: "text-signal",
  warn: "text-warn",
  cool: "text-cool",
  rose: "text-rose",
  ink: "text-muted-foreground",
};

function SceneCard({ scene }: { scene: SceneDef }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const active = useStageActive(ref);
  const last = scene.steps.length - 1;
  const [stepIdx, setStepIdx] = React.useState(last);

  useStageInterval(active, 1800, () =>
    setStepIdx((i) => (i >= last ? 0 : i + 1))
  );

  const step = scene.steps[stepIdx];

  return (
    <Stage ref={ref} className="mt-10 p-3 font-sans sm:p-4" aria-hidden="true">
      <StageCard>
        <StageBar>
          <span className="font-medium">{scene.title}</span>
          <TonePill tone={step.tone}>{step.pill}</TonePill>
        </StageBar>
        <div className="flex flex-col gap-2.5 p-3">
          {scene.rows.map((row, idx) => {
            const [val, tone, note] = step.lines[idx];
            return (
              <div
                key={row}
                className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1 text-xs sm:grid-cols-[8.5rem_minmax(0,1fr)_9rem]"
              >
                <span className="truncate font-medium">{row}</span>
                <MeterBar value={val} tone={tone} className="h-2" />
                <span
                  className={cn(
                    "truncate transition-colors duration-300 max-sm:col-start-2 sm:text-right",
                    TEXT_COLOR[tone]
                  )}
                >
                  {note}
                </span>
              </div>
            );
          })}
        </div>
      </StageCard>
    </Stage>
  );
}

export function ChapterScene({ slug }: { slug: string }) {
  const scene = SCENES[slug];
  return scene ? <SceneCard scene={scene} /> : null;
}
