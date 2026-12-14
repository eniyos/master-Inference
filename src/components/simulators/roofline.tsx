"use client";

import * as React from "react";
import { motion } from "motion/react";
import { AnimatedNumber } from "@/components/book/animated-number";
import { ElasticSlider } from "@/components/book/elastic-slider";
import { Adjust, Figure } from "@/components/book/figure";
import {
  MeterBar,
  Stage,
  StageBar,
  StageCard,
  StatTile,
  TonePill,
  useReducedMotion,
} from "@/components/book/stage";
import { Swap } from "@/components/book/swap";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EASE_OUT, SPRING_SMOOTH } from "@/lib/motion";

const GPUS = [
  { id: "a100", name: "A100 80GB", tflops: 312, bandwidth: 2.04 },
  { id: "l40s", name: "L40S", tflops: 181, bandwidth: 0.864 },
  { id: "h100", name: "H100 SXM", tflops: 989, bandwidth: 3.35 },
  { id: "b200", name: "B200", tflops: 2250, bandwidth: 8 },
] as const;

const X_TICKS = [1, 10, 100, 1000, 10000];

export function Roofline() {
  const reduced = useReducedMotion();
  const [gpuId, setGpuId] = React.useState("h100");
  const [batchSize, setBatchSize] = React.useState(1);
  const [promptLen, setPromptLen] = React.useState(2048);

  const gpu = GPUS.find((g) => g.id === gpuId) ?? GPUS[2];
  const { ridge, decodeAI, prefillAI, decodePerf, prefillPerf } =
    React.useMemo(() => {
      const r = gpu.tflops / gpu.bandwidth;
      return {
        ridge: r,
        decodeAI: batchSize,
        prefillAI: promptLen,
        decodePerf: Math.min(gpu.tflops, batchSize * gpu.bandwidth),
        prefillPerf: Math.min(gpu.tflops, promptLen * gpu.bandwidth),
      };
    }, [gpu, batchSize, promptLen]);

  const memoryBound = decodeAI < ridge;
  const ridgeBatch = Math.ceil(ridge);
  const computeUtil = decodePerf / gpu.tflops;
  const bwUtil = memoryBound ? 1 : ridge / decodeAI;
  const yMax = 1.6 * gpu.tflops;

  const xAt = (ai: number) =>
    40 +
    ((Math.log10(ai) - Math.log10(0.5)) /
      (Math.log10(20000) - Math.log10(0.5))) *
      262;
  const yAt = (tf: number) => 198 - (Math.log10(tf) / Math.log10(yMax)) * 184;
  const yClamped = (tf: number) => yAt(Math.max(tf, 1));

  const rooflinePath = `M ${xAt(0.5)} ${yAt(0.5 * gpu.bandwidth)} L ${xAt(
    ridge
  )} ${yAt(gpu.tflops)} L ${xAt(20000)} ${yAt(gpu.tflops)}`;

  const clipId = `roof-${React.useId().replace(/\W/g, "")}`;
  const springTransition = reduced ? { duration: 0 } : SPRING_SMOOTH;
  const gridTransition = {
    ...springTransition,
    opacity: { duration: 0.2, ease: EASE_OUT },
  };

  return (
    <Figure
      id="2.13"
      label="The roofline: where your bottleneck actually is"
      provenance="specs"
      math={{ anchor: "inference-4", topic: "memory-bound decoding" }}
      caption="The diagonal is what memory bandwidth allows; the flat top is what the tensor cores allow. Their intersection is the ridge. Decode at batch size 1 sits far to the left of it on every GPU you can buy, which is why batching exists. Intensities here are first-order approximations for FP16 weights."
    >
      <div className="p-4 sm:p-5">
        <Tabs value={gpuId} onValueChange={setGpuId}>
          <TabsList className="mb-4 w-full group-data-horizontal/tabs:h-9">
            {GPUS.map((g) => (
              <TabsTrigger key={g.id} value={g.id} className="text-xs">
                {g.name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <Stage className="grid gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_15rem] sm:p-4">
          <StageCard>
            <StageBar>
              <span className="font-medium">Roofline</span>
              <span className="text-muted-foreground flex items-center gap-3">
                <span className="flex items-center gap-1.5">
                  <span className="bg-cool size-1.5 rounded-full" />
                  Decode
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="bg-warn size-1.5 rounded-full" />
                  Prefill
                </span>
              </span>
            </StageBar>
            <svg
              viewBox="0 0 312 236"
              className="mx-auto block h-auto w-full max-w-[440px] p-2"
              role="img"
              aria-label={`Roofline for the ${gpu.name}. Ridge at ${Math.round(
                ridge
              )} FLOP per byte. Decode at batch ${batchSize} sits at ${decodeAI} FLOP per byte, ${
                memoryBound ? "memory bound" : "compute bound"
              }.`}
            >
              <defs>
                <clipPath id={clipId}>
                  <rect x={40} y={14} width={262} height={184} />
                </clipPath>
              </defs>
              {X_TICKS.map((tick) => (
                <g key={tick}>
                  <line
                    x1={xAt(tick)}
                    x2={xAt(tick)}
                    y1={14}
                    y2={198}
                    className="stroke-hairline"
                    strokeWidth={1}
                  />
                  <text
                    x={xAt(tick)}
                    y={211}
                    textAnchor="middle"
                    className="num fill-muted-foreground text-[10px]"
                  >
                    {tick >= 1000 ? `${tick / 1000}k` : tick}
                  </text>
                </g>
              ))}
              {[1, 10, 100, 1000].map((tick) => (
                <g key={tick}>
                  <motion.line
                    x1={40}
                    x2={302}
                    initial={false}
                    animate={{
                      y1: yAt(tick),
                      y2: yAt(tick),
                      opacity: tick < yMax ? 1 : 0,
                    }}
                    transition={gridTransition}
                    className="stroke-hairline"
                    strokeWidth={1}
                  />
                  <motion.g
                    initial={false}
                    animate={{
                      y: yAt(tick) + 3,
                      opacity: tick < yMax ? 1 : 0,
                    }}
                    transition={gridTransition}
                  >
                    <text
                      x={34}
                      textAnchor="end"
                      className="num fill-muted-foreground text-[10px]"
                    >
                      {tick}
                    </text>
                  </motion.g>
                </g>
              ))}
              <g clipPath={`url(#${clipId})`}>
                <motion.path
                  initial={false}
                  animate={{ d: rooflinePath }}
                  transition={springTransition}
                  fill="none"
                  className="stroke-signal"
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
              </g>
              <motion.line
                initial={false}
                animate={{ x1: xAt(ridge), x2: xAt(ridge) }}
                transition={springTransition}
                y1={14}
                y2={198}
                className="stroke-muted-foreground/70"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              <motion.g
                initial={false}
                animate={{ x: xAt(ridge) + 4 }}
                transition={springTransition}
              >
                <text y={58} className="fill-muted-foreground text-[10px]">
                  ridge
                </text>
              </motion.g>
              <text x={46} y={192} className="fill-muted-foreground text-[10px]">
                memory bound
              </text>
              <text
                x={296}
                y={192}
                textAnchor="end"
                className="fill-muted-foreground text-[10px]"
              >
                compute bound
              </text>
              <motion.g
                initial={false}
                animate={{ x: xAt(prefillAI), y: yClamped(prefillPerf) }}
                transition={springTransition}
              >
                <circle
                  r={5}
                  className="fill-warn stroke-background"
                  strokeWidth={2}
                />
                <text
                  y={18}
                  textAnchor="middle"
                  className="fill-warn text-[10px] font-medium"
                >
                  prefill
                </text>
              </motion.g>
              <motion.g
                initial={false}
                animate={{ x: xAt(decodeAI), y: yClamped(decodePerf) }}
                transition={springTransition}
              >
                <circle
                  r={5.5}
                  className="fill-cool stroke-background"
                  strokeWidth={2}
                />
                <text
                  x={8}
                  y={-8}
                  className="fill-cool text-[10px] font-medium"
                >
                  decode
                </text>
              </motion.g>
              <text
                x={171}
                y={230}
                textAnchor="middle"
                className="fill-muted-foreground text-[10px]"
              >
                FLOP per byte
              </text>
              <text
                x={12}
                y={106}
                textAnchor="middle"
                transform="rotate(-90 12 106)"
                className="fill-muted-foreground text-[10px]"
              >
                TFLOP/s
              </text>
            </svg>
          </StageCard>

          <StageCard className="flex flex-col">
            <StageBar>
              <span className="font-medium">Decode</span>
              <TonePill tone={memoryBound ? "cool" : "warn"}>
                {memoryBound ? "Memory bound" : "Compute bound"}
              </TonePill>
            </StageBar>
            <div className="flex flex-1 flex-col justify-center gap-4 p-3 text-xs">
              <div>
                <div className="flex items-baseline justify-between">
                  <span>Tensor cores busy</span>
                  <span className="num text-warn">
                    {100 * computeUtil < 1
                      ? (100 * computeUtil).toFixed(1)
                      : Math.round(100 * computeUtil)}
                    %
                  </span>
                </div>
                <MeterBar value={computeUtil} tone="warn" className="mt-1.5 h-2" />
              </div>
              <div>
                <div className="flex items-baseline justify-between">
                  <span>Memory bandwidth in use</span>
                  <span className="num text-cool">
                    {Math.round(100 * bwUtil)}%
                  </span>
                </div>
                <MeterBar value={bwUtil} tone="cool" className="mt-1.5 h-2" />
              </div>
              <p className="text-muted-foreground leading-snug">
                <span className="num">{gpu.tflops}</span> TFLOP/s of math fed by{" "}
                <span className="num">{gpu.bandwidth}</span> TB/s of memory
              </p>
            </div>
          </StageCard>
        </Stage>

        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <StatTile
            label="This GPU is balanced at"
            tone="signal"
            note={
              <>
                FLOP per byte, <span className="num">{gpu.tflops}</span> TFLOP/s
                ÷ <span className="num">{gpu.bandwidth}</span> TB/s
              </>
            }
          >
            <AnimatedNumber value={ridge} />
          </StatTile>
          <StatTile
            label="Decode intensity"
            tone="cool"
            note={
              memoryBound ? (
                <>
                  <span className="num">{Math.round(ridge / decodeAI)}×</span>{" "}
                  short of the ridge
                </>
              ) : (
                "past the ridge: now compute bound"
              )
            }
          >
            <AnimatedNumber value={decodeAI} className="text-cool" />
          </StatTile>
          <StatTile
            label="Prefill intensity"
            tone="warn"
            note={
              prefillAI >= ridge
                ? "comfortably compute bound"
                : "unusually short: very short prompt"
            }
          >
            <AnimatedNumber
              value={prefillAI}
              format={(v) => Math.round(v).toLocaleString()}
              className="text-warn"
            />
          </StatTile>
        </div>

        <Swap
          active={memoryBound ? "memory" : "compute"}
          className="text-muted-foreground mt-4 text-sm leading-relaxed"
          variants={{
            memory: (
              <p>
                <span className="text-foreground font-medium">
                  Memory bound.
                </span>{" "}
                At batch <span className="num">{batchSize}</span>, decode is
                reading the whole model out of memory to produce{" "}
                {batchSize === 1 ? (
                  "a single token"
                ) : (
                  <>
                    <span className="num">{batchSize}</span> tokens
                  </>
                )}
                . The tensor cores are idle most of that time. Faster math buys
                you nothing here: you would need a batch of about{" "}
                <span className="num">{ridgeBatch}</span> to saturate this card.
              </p>
            ),
            compute: (
              <p>
                <span className="text-signal font-medium">Compute bound.</span>{" "}
                At batch <span className="num">{batchSize}</span>, decode has
                crossed the ridge and the tensor cores are now the limit. Past
                this point more batching costs latency without buying
                throughput, and the next win comes from quantization or better
                kernels.
              </p>
            ),
          }}
        />
      </div>

      <Adjust>
        <ElasticSlider
          label="Batch size"
          value={batchSize}
          onValueChange={setBatchSize}
          min={1}
          max={512}
          step={1}
          formatValue={(v) =>
            `${v} ${v === 1 ? "sequence" : "sequences"}`
          }
        />
        <ElasticSlider
          label="Prompt length"
          value={promptLen}
          onValueChange={setPromptLen}
          min={128}
          max={8192}
          step={128}
          formatValue={(v) => `${v.toLocaleString()} tokens`}
        />
      </Adjust>
    </Figure>
  );
}
