"use client";

import * as React from "react";
import { motion, type MotionValue, useTransform } from "motion/react";
import {
  BoxIcon,
  DownloadCloudIcon,
  FlashlightIcon,
  ServerIcon,
} from "@/components/icons";
import { AnimatedNumber } from "@/components/book/animated-number";
import { Adjust, Figure } from "@/components/book/figure";
import {
  IconChip,
  Stage,
  StageBar,
  StageCard,
  TonePill,
  useStageActive,
  useStageClock,
  type Tone,
} from "@/components/book/stage";
import { Swap } from "@/components/book/swap";
import { Field, FieldLabel, Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

const STAGES = [
  {
    id: "procurement",
    label: "GPU procurement",
    icon: ServerIcon,
    base: 180,
    detail:
      "Finding and allocating a GPU. Wildly variable, occasionally unbounded when a region is out of capacity.",
  },
  {
    id: "image",
    label: "Image loading",
    icon: BoxIcon,
    base: 90,
    detail:
      "Pulling the container. CUDA and PyTorch make these images many gigabytes, so ship only what you strictly need.",
  },
  {
    id: "weights",
    label: "Model loading",
    icon: DownloadCloudIcon,
    base: 120,
    detail:
      "Reading weights into VRAM. Bounded by wherever the weights live and how fast you can stream them.",
  },
  {
    id: "engine",
    label: "Engine startup",
    icon: FlashlightIcon,
    base: 150,
    detail:
      "Starting the inference engine, including compilation. TensorRT-LLM builds can take minutes if the plan is not cached.",
  },
] as const;

const MITIGATIONS: Array<{
  id: string;
  label: string;
  cost: string;
  effect: Partial<Record<(typeof STAGES)[number]["id"], number>>;
}> = [
  {
    id: "warm-pool",
    label: "Keep a warm GPU pool",
    cost: "You pay for idle GPUs",
    effect: { procurement: 0.05 },
  },
  {
    id: "slim-image",
    label: "Slim the container image",
    cost: "More build complexity",
    effect: { image: 0.35 },
  },
  {
    id: "stream-weights",
    label: "Stream weights from local cache",
    cost: "Cache infrastructure to run",
    effect: { weights: 0.25 },
  },
  {
    id: "cache-engine",
    label: "Cache the compiled engine",
    cost: "Rebuild on every config change",
    effect: { engine: 0.12 },
  },
];

const STATUS_META: Record<"fast" | "workable" | "slow", { tone: Tone; label: string }> = {
  fast: { tone: "signal", label: "Scale reactively" },
  workable: { tone: "warn", label: "Needs headroom" },
  slow: { tone: "rose", label: "Pre-provision" },
};

function StageProgressBar({
  sim,
  out,
  start,
  seconds,
  scale,
}: {
  sim: MotionValue<number>;
  out: MotionValue<number>;
  start: number;
  seconds: number;
  scale: number;
}) {
  const scaleX = useTransform(sim, [start, start + seconds], [0, 1]);
  return (
    <div
      className="bg-warn/20 ease-out absolute top-1/2 h-3 -translate-y-1/2 overflow-hidden rounded-[3px] transition-[left,width] duration-300"
      style={{
        left: `${(start / scale) * 100}%`,
        width: `${(seconds / scale) * 100}%`,
      }}
    >
      <motion.div
        className="bg-warn size-full origin-left"
        style={{ scaleX, opacity: out }}
      />
    </div>
  );
}

export function ColdStart() {
  const [selected, setSelected] = React.useState<string[]>([]);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const active = useStageActive(stageRef);
  const clock = useStageClock(active);
  const key = selected.join();
  const [prevKey, setPrevKey] = React.useState(key);
  const [origin, setOrigin] = React.useState(0);

  if (prevKey !== key) {
    setPrevKey(key);
    setOrigin(clock.get());
  }

  const { stages, total, baseline } = React.useMemo(() => {
    const computed = STAGES.map((stage) => {
      const mult = MITIGATIONS.filter((m) => selected.includes(m.id)).reduce(
        (acc, m) => acc * (m.effect[stage.id] ?? 1),
        1
      );
      return { ...stage, seconds: stage.base * mult };
    });
    return {
      stages: computed,
      total: computed.reduce((acc, s) => acc + s.seconds, 0),
      baseline: STAGES.reduce((acc, s) => acc + s.base, 0),
    };
  }, [selected]);

  const mins = total / 60;
  const verdict = mins < 1 ? "fast" : mins < 3 ? "workable" : "slow";
  const cycleSecs = total / 90 + 1.8;

  const simTime = useTransform(clock, (sec) =>
    active ? (((sec - origin) % cycleSecs) + cycleSecs) % cycleSecs * 90 : total + 90
  );
  const cursorLeft = useTransform(
    simTime,
    (t) => `${(Math.min(t, total) / baseline) * 100}%`
  );
  const elapsedStr = useTransform(simTime, (t) => `${Math.round(Math.min(t, total))}s`);
  const fadeOut = useTransform(
    simTime,
    [0, 0.1 * 1.8 * 90, total + 145.8, total + 162],
    [0, 1, 1, 0]
  );

  const timeline = stages.reduce<
    Array<(typeof stages)[number] & { start: number; baseStart: number }>
  >((acc, s) => {
    const prev = acc[acc.length - 1];
    const start = prev ? prev.start + prev.seconds : 0;
    const baseStart = prev ? prev.baseStart + prev.base : 0;
    acc.push({ ...s, start, baseStart });
    return acc;
  }, []);

  return (
    <Figure
      id="7.9"
      label="What a cold start is actually made of"
      provenance="illustrative"
      caption="Four stages, each attacked separately (the durations here are representative, not measured). The mitigations are not equally valuable: a warm pool removes the one stage you do not otherwise control, because procurement speed is mostly a function of your cloud provider."
    >
      <div className="p-4 sm:p-5">
        <Stage ref={stageRef} className="p-3 sm:p-4">
          <StageCard
            role="img"
            aria-label={`A cold start takes ${Math.round(total)} seconds: ${timeline
              .map((s) => `${s.label} ${Math.round(s.seconds)}`)
              .join(", ")}.`}
          >
            <StageBar>
              <div className="flex items-center gap-2">
                <span className="font-medium">New replica</span>
                <TonePill tone={STATUS_META[verdict].tone}>
                  {STATUS_META[verdict].label}
                </TonePill>
              </div>
              <div className="text-muted-foreground">
                <span className="max-sm:hidden">Request waiting </span>
                <motion.span className="num text-foreground">
                  {elapsedStr}
                </motion.span>
                <span className="num"> / {Math.round(total)}s</span>
              </div>
            </StageBar>
            <div className="flex" aria-hidden="true">
              <div className="border-hairline w-[8.5rem] shrink-0 border-r whitespace-nowrap sm:w-52">
                {timeline.map((stage, i) => {
                  const Icon = stage.icon;
                  return (
                    <div
                      key={stage.id}
                      className={cn(
                        "border-hairline flex h-10 items-center gap-2 px-3",
                        i > 0 && "border-t"
                      )}
                    >
                      <IconChip tone="warn" className="max-sm:hidden">
                        <Icon />
                      </IconChip>
                      <span className="min-w-0 flex-1 truncate text-xs font-medium">
                        {stage.label}
                      </span>
                      <span className="num text-muted-foreground text-[11px]">
                        {Math.round(stage.seconds)}s
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="relative min-w-0 flex-1 overflow-hidden">
                {timeline.map((stage, i) => (
                  <div
                    key={stage.id}
                    className={cn(
                      "border-hairline h-10 px-3",
                      i > 0 && "border-t"
                    )}
                  >
                    <div className="relative h-full">
                      <div
                        className="border-hairline absolute top-1/2 h-3 -translate-y-1/2 rounded-[3px] border border-dashed"
                        style={{
                          left: `${(stage.baseStart / baseline) * 100}%`,
                          width: `${(stage.base / baseline) * 100}%`,
                        }}
                      />
                      <StageProgressBar
                        sim={simTime}
                        out={fadeOut}
                        start={stage.start}
                        seconds={stage.seconds}
                        scale={baseline}
                      />
                    </div>
                  </div>
                ))}
                <motion.div
                  className="pointer-events-none absolute inset-x-3 inset-y-0"
                  style={{ opacity: fadeOut }}
                >
                  <motion.div className="h-full" style={{ x: cursorLeft }}>
                    <div className="bg-foreground h-full w-px" />
                  </motion.div>
                </motion.div>
              </div>
            </div>
          </StageCard>
        </Stage>

        <div className="mt-4 grid gap-x-4 gap-y-2 sm:grid-cols-2">
          {stages.map((s) => (
            <div key={s.id} className="min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="text-sm font-medium">{s.label}</span>
                <span className="num text-muted-foreground text-xs">
                  {Math.round(s.seconds)}s
                </span>
              </div>
              <p className="text-muted-foreground text-xs leading-snug">
                {s.detail}
              </p>
            </div>
          ))}
        </div>

        <div className="border-hairline bg-background mt-4 flex flex-wrap items-end justify-between gap-4 rounded-lg border px-3 py-2.5">
          <div>
            <div className="label-mono">Time to a serving replica</div>
            <div className="num mt-1.5 text-2xl leading-none">
              <AnimatedNumber
                value={mins}
                decimals={1}
                className={
                  mins < 1
                    ? "text-signal"
                    : mins < 3
                      ? "text-warn"
                      : "text-rose"
                }
              />
              <span className="text-muted-foreground text-xs"> min</span>
            </div>
          </div>
          <span
            className={cn(
              "text-sm",
              total < 0.5 * baseline ? "text-signal" : "text-muted-foreground"
            )}
          >
            <span className="num">
              {Math.round((1 - total / baseline) * 100)}%
            </span>{" "}
            faster than untuned
          </span>
        </div>

        <Swap
          active={verdict}
          className="mt-3"
          variants={{
            fast: (
              <p className="text-foreground max-w-[68ch] text-sm leading-relaxed text-pretty">
                This fast, you can scale reactively: run lean and let the
                autoscaler absorb spikes as they arrive.
              </p>
            ),
            workable: (
              <p className="text-foreground max-w-[68ch] text-sm leading-relaxed text-pretty">
                Workable, but you will need headroom: the fleet has to start
                growing before it is actually short, which means paying for
                capacity you are not yet using.
              </p>
            ),
            slow: (
              <p className="text-foreground max-w-[68ch] text-sm leading-relaxed text-pretty">
                At this speed you cannot scale reactively at all. Every spike
                has to be pre-provisioned, which means permanently
                over-provisioning and paying for it around the clock.
              </p>
            ),
          }}
        />
      </div>

      <Adjust>
        {MITIGATIONS.map((m) => (
          <Field key={m.id} orientation="horizontal">
            <FieldLabel htmlFor={m.id} className="text-sm">
              {m.label}
              <span className="text-muted-foreground block text-xs font-normal">
                {m.cost}
              </span>
            </FieldLabel>
            <Switch
              id={m.id}
              checked={selected.includes(m.id)}
              onCheckedChange={() =>
                setSelected((prev) =>
                  prev.includes(m.id)
                    ? prev.filter((id) => id !== m.id)
                    : [...prev, m.id]
                )
              }
            />
          </Field>
        ))}
      </Adjust>
    </Figure>
  );
}
