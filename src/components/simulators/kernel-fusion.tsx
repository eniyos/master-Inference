"use client";

import * as React from "react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CpuIcon,
  PlayFillIcon,
} from "@/components/icons";
import { AnimatedNumber } from "@/components/book/animated-number";
import { Adjust, Figure } from "@/components/book/figure";
import {
  IconChip,
  MeterBar,
  Stage,
  StageBar,
  StageCard,
  TonePill,
  useReducedMotion,
  useStageActive,
  useStageInterval,
  type Tone,
} from "@/components/book/stage";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel, Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

interface StepItem {
  label: string;
  kind: "read" | "compute" | "write";
  traffic: number;
}

const UNFUSED_STEPS: StepItem[] = [
  { label: "Read [1, 2, 3]", kind: "read", traffic: 12 },
  { label: "multiply_by_2", kind: "compute", traffic: 0 },
  { label: "Write [2, 4, 6]", kind: "write", traffic: 12 },
  { label: "Read [2, 4, 6]", kind: "read", traffic: 12 },
  { label: "multiply_by_3", kind: "compute", traffic: 0 },
  { label: "Write [6, 12, 18]", kind: "write", traffic: 12 },
];

const FUSED_STEPS: StepItem[] = [
  { label: "Read [1, 2, 3]", kind: "read", traffic: 12 },
  { label: "multiply_by_6", kind: "compute", traffic: 0 },
  { label: "Write [6, 12, 18]", kind: "write", traffic: 12 },
];

const MAX_TRAFFIC = UNFUSED_STEPS.reduce((acc, s) => acc + s.traffic, 0);
const INPUT_VAL = "[1, 2, 3]";
const OUTPUT_VAL = "[6, 12, 18]";
const bracketText = (label: string) => label.slice(label.indexOf("["));
const INTERMEDIATE_VAL = bracketText(UNFUSED_STEPS[2].label);

function isWasted(step: StepItem) {
  return (
    step.kind !== "compute" &&
    bracketText(step.label) !== INPUT_VAL &&
    bracketText(step.label) !== OUTPUT_VAL
  );
}

const STEP_ICONS = {
  read: ArrowRightIcon,
  compute: CpuIcon,
  write: ArrowLeftIcon,
} as const;

const TONE_TEXT: Record<Tone, string> = {
  signal: "text-signal",
  warn: "text-warn",
  cool: "text-cool",
  rose: "text-rose",
  ink: "text-foreground",
};

export function KernelFusion() {
  const reduced = useReducedMotion();
  const stageRef = React.useRef<HTMLDivElement>(null);
  const active = useStageActive(stageRef);

  const [fused, setFused] = React.useState(false);
  const [stepIdx, setStepIdx] = React.useState(-1);
  const [runVersion, setRunVersion] = React.useState(0);
  const [reducedReveal, setReducedReveal] = React.useState(true);
  const [prevFused, setPrevFused] = React.useState(fused);

  if (prevFused !== fused) {
    setPrevFused(fused);
    setStepIdx(-1);
    setRunVersion((v) => v + 1);
  }

  const steps = fused ? FUSED_STEPS : UNFUSED_STEPS;

  useStageInterval(active, 620, () => {
    if (stepIdx >= steps.length - 1 + 4) {
      setStepIdx(-1);
      setRunVersion((v) => v + 1);
    } else {
      setStepIdx(stepIdx + 1);
    }
  });

  const shownIdx = reduced
    ? reducedReveal
      ? steps.length - 1
      : -1
    : Math.min(stepIdx, steps.length - 1);

  const trafficSoFar = steps
    .slice(0, shownIdx + 1)
    .reduce((acc, s) => acc + s.traffic, 0);
  const totalTraffic = steps.reduce((acc, s) => acc + s.traffic, 0);

  const writePositions = steps
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => s.kind === "write");

  const memorySlots: Array<{
    text: string;
    note: string;
    shown: boolean;
    tone: Tone;
  }> = [
    { text: INPUT_VAL, note: "input", shown: true, tone: "ink" },
    {
      text: INTERMEDIATE_VAL,
      note: "intermediate",
      shown: writePositions.length > 1 && shownIdx >= writePositions[0].i,
      tone: "rose",
    },
    {
      text: OUTPUT_VAL,
      note: "result",
      shown: shownIdx >= writePositions[writePositions.length - 1].i,
      tone: "signal",
    },
  ];

  return (
    <Figure
      id="4.2"
      label="Kernel fusion, counted in round trips to memory"
      provenance="book"
      caption="Two kernels back to back write an intermediate value out to HBM and immediately read it back. Fusing them deletes that round trip. Run both and compare the traffic counter: the arithmetic is identical, the memory traffic is not."
    >
      <div className="p-4 sm:p-5">
        <Stage
          ref={stageRef}
          className="grid gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_15rem] sm:p-4"
        >
          <StageCard
            role="img"
            aria-label={`${steps.length} steps moving ${totalTraffic} bytes through HBM. ${
              fused
                ? "The fused kernel reads once and writes once."
                : "The intermediate value is written out and read straight back, a wasted round trip."
            }`}
          >
            <StageBar>
              <div className="flex items-center gap-2">
                <span className="font-medium">Execution</span>
                <TonePill tone={fused ? "signal" : "warn"}>
                  {fused ? "One kernel" : "Two kernels"}
                </TonePill>
              </div>
              <span className="text-muted-foreground">
                <span className="num text-foreground">{steps.length}</span>{" "}
                steps
              </span>
            </StageBar>
            <div className="h-[15rem]" aria-hidden="true">
              {steps.map((step, i) => {
                const Icon = STEP_ICONS[step.kind];
                const wasted = isWasted(step);
                const tone: Tone =
                  step.kind === "compute"
                    ? "warn"
                    : wasted
                      ? "rose"
                      : step.kind === "write"
                        ? "signal"
                        : "cool";
                const state =
                  i < shownIdx ? "done" : i === shownIdx ? "now" : "next";
                return (
                  <div
                    key={step.label}
                    className={cn(
                      "border-hairline flex h-10 items-center gap-2.5 px-3 text-xs transition-[background-color,opacity] duration-200",
                      i > 0 && "border-t",
                      state === "now" && "bg-surface",
                      state === "next" && "opacity-40"
                    )}
                  >
                    <span className="num text-muted-foreground w-3">
                      {i + 1}
                    </span>
                    <IconChip tone={tone}>
                      <Icon />
                    </IconChip>
                    <span className="num min-w-0 flex-1 truncate">
                      {step.label}
                    </span>
                    <span className={cn("shrink-0", TONE_TEXT[tone])}>
                      {step.kind === "compute" ? (
                        "on-chip"
                      ) : (
                        <>
                          <span className="num">{step.traffic}</span> bytes
                          {wasted ? ", wasted" : ""}
                        </>
                      )}
                    </span>
                  </div>
                );
              })}
              {fused ? (
                <p className="border-hairline text-muted-foreground border-t px-3 py-3 text-xs leading-snug">
                  The intermediate never leaves the chip, so its write and read
                  are gone.
                </p>
              ) : null}
            </div>
          </StageCard>

          <StageCard className="flex flex-col">
            <StageBar>
              <span className="font-medium">HBM, off-chip</span>
              <span className="num text-muted-foreground">
                <AnimatedNumber key={runVersion} value={trafficSoFar} /> /{" "}
                {MAX_TRAFFIC} B
              </span>
            </StageBar>
            <div
              className="flex flex-1 flex-col gap-2 p-3"
              aria-hidden="true"
            >
              {memorySlots.map((slot) => (
                <div
                  key={slot.note}
                  className={cn(
                    "flex h-9 items-center justify-between rounded-md border px-2.5 text-xs transition-[opacity,border-color] duration-200",
                    slot.shown
                      ? "border-hairline opacity-100"
                      : "border-hairline border-dashed opacity-50"
                  )}
                >
                  <span
                    className={cn(
                      "num transition-opacity duration-200",
                      TONE_TEXT[slot.tone],
                      !slot.shown && "opacity-0"
                    )}
                  >
                    {slot.text}
                  </span>
                  <span className="text-muted-foreground">{slot.note}</span>
                </div>
              ))}
              <div className="mt-auto pt-2">
                <div className="label-mono">HBM traffic so far</div>
                <MeterBar
                  value={trafficSoFar / MAX_TRAFFIC}
                  tone={fused ? "signal" : "warn"}
                  className="mt-2 h-2"
                />
                <div className="text-muted-foreground mt-2 text-xs">
                  <span
                    className={cn(
                      "num",
                      fused ? "text-signal" : "text-warn"
                    )}
                  >
                    {totalTraffic}
                  </span>{" "}
                  bytes total
                </div>
              </div>
            </div>
          </StageCard>
        </Stage>

        <div className="text-muted-foreground mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="bg-cool size-1.5 rounded-full" />
            needed traffic
          </span>
          <span className="flex items-center gap-1.5">
            <span className="bg-rose size-1.5 rounded-full" />
            wasted round trip
          </span>
          <span className="flex items-center gap-1.5">
            <span className="bg-warn size-1.5 rounded-full" />
            arithmetic
          </span>
        </div>
      </div>

      <Adjust>
        <Field orientation="horizontal">
          <FieldLabel htmlFor="fuse" className="label-mono">
            Fuse the kernels
          </FieldLabel>
          <Switch id="fuse" checked={fused} onCheckedChange={setFused} />
          <FieldDescription>
            {fused
              ? "One kernel, one round trip"
              : "Two kernels, one wasted round trip"}
          </FieldDescription>
        </Field>
        <div className="flex items-end">
          <Button
            size="sm"
            onClick={() => {
              if (reduced) {
                setReducedReveal((v) => !v);
              } else {
                setStepIdx(-1);
                setRunVersion((v) => v + 1);
              }
            }}
          >
            <PlayFillIcon />
            {shownIdx >= 0 ? "Run again" : "Run"}
          </Button>
        </div>
      </Adjust>
    </Figure>
  );
}
