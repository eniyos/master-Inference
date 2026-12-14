"use client";

import * as React from "react";
import { motion, type MotionValue, useTransform } from "motion/react";
import {
  ChatIcon,
  GlobalIcon,
  MicIcon,
  TextIcon,
  VolumeUpIcon,
} from "@/components/icons";
import { AnimatedNumber } from "@/components/book/animated-number";
import { ElasticSlider } from "@/components/book/elastic-slider";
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
import { cn } from "@/lib/utils";

const STAGES = [
  {
    id: "vad",
    label: "VAD endpoint",
    short: "VAD",
    icon: MicIcon,
    min: 50,
    max: 400,
    note: "Waiting to be sure the user actually stopped talking. Pure latency, and the easiest place to spend too much.",
  },
  {
    id: "asr",
    label: "ASR",
    short: "ASR",
    icon: TextIcon,
    min: 40,
    max: 400,
    note: "Transcribing the final chunk. Whisper on a fractional GPU is fast; the model is only 1.5B parameters.",
  },
  {
    id: "llm",
    label: "LLM first token",
    short: "LLM",
    icon: ChatIcon,
    min: 80,
    max: 900,
    note: "Time to first token, not the whole response: you can start speaking before the sentence is finished.",
  },
  {
    id: "tts",
    label: "TTS first audio",
    short: "TTS",
    icon: VolumeUpIcon,
    min: 150,
    max: 500,
    note: "Time to first audio chunk. Streaming TTS starts speaking on the first clause rather than the full response; around 150 milliseconds is the realistic floor.",
  },
  {
    id: "network",
    label: "Network",
    short: "Network",
    icon: GlobalIcon,
    min: 20,
    max: 400,
    note: "Round trips to and from the user. Geography, not engineering: the fix is running closer to them.",
  },
] as const;

type StageId = (typeof STAGES)[number]["id"];

const THRESHOLDS = [
  { ms: 500, label: "natural" },
  { ms: 800, label: "noticeable" },
];

const wrapTime = (t: number, cycle: number) =>
  (((t % cycle) + cycle) % cycle) * (1000 / 3);

const STATUS_META: Record<
  "natural" | "noticeable" | "broken",
  { tone: Tone; text: string; label: string }
> = {
  natural: {
    tone: "signal",
    text: "text-signal",
    label: "Feels like conversation",
  },
  noticeable: {
    tone: "warn",
    text: "text-warn",
    label: "The pause is audible",
  },
  broken: { tone: "rose", text: "text-rose", label: "Sounds broken" },
};

function StageBarRow({
  sim,
  out,
  start,
  end,
  scale,
}: {
  sim: MotionValue<number>;
  out: MotionValue<number>;
  start: number;
  end: number;
  scale: number;
}) {
  const scaleX = useTransform(sim, [start, end], [0, 1]);
  return (
    <div
      className="bg-warn/20 absolute top-1/2 h-3 -translate-y-1/2 overflow-hidden rounded-[3px]"
      style={{
        left: `${(start / scale) * 100}%`,
        width: `${((end - start) / scale) * 100}%`,
      }}
    >
      <motion.div
        className="bg-warn size-full origin-left"
        style={{ scaleX, opacity: out }}
      />
    </div>
  );
}

export function VoicePipeline() {
  const [values, setValues] = React.useState<Record<StageId, number>>({
    vad: 180,
    asr: 90,
    llm: 220,
    tts: 180,
    network: 60,
  });

  const stageRef = React.useRef<HTMLDivElement>(null);
  const active = useStageActive(stageRef);
  const clock = useStageClock(active);

  const totalMs = React.useMemo(
    () => STAGES.reduce((acc, s) => acc + values[s.id], 0),
    [values]
  );

  const cycleSecs = (3 * totalMs) / 1000 + 1.6;
  const endWindow = totalMs + 1600 / 3;
  const [timing, setTiming] = React.useState({ origin: 0, cycle: cycleSecs });

  if (timing.cycle !== cycleSecs) {
    const now = clock.get();
    const cur = wrapTime(now - timing.origin, timing.cycle);
    setTiming({
      origin: now - (3 * Math.min(cur, totalMs)) / 1000,
      cycle: cycleSecs,
    });
  }

  const verdict =
    totalMs <= 500 ? "natural" : totalMs <= 800 ? "noticeable" : "broken";
  const meta = STATUS_META[verdict];
  const scaleMax = Math.max(totalMs, 1200);

  const segments = STAGES.reduce<
    Array<(typeof STAGES)[number] & { start: number; end: number }>
  >((acc, s) => {
    const start = acc.length ? acc[acc.length - 1].end : 0;
    acc.push({ ...s, start, end: start + values[s.id] });
    return acc;
  }, []);

  const simMs = useTransform(clock, (sec) =>
    active ? wrapTime(sec - timing.origin, cycleSecs) : totalMs + 100
  );
  const fadeOut = useTransform(simMs, [endWindow - 160, endWindow], [1, 0]);
  const counterText = useTransform(
    simMs,
    (ms) => `${Math.round(Math.min(ms, totalMs))}`
  );
  const lineLeft = useTransform(
    simMs,
    (ms) => `${(Math.min(ms, totalMs) / scaleMax) * 100}%`
  );
  const lineOpacity = useTransform(
    simMs,
    [0, 40, totalMs, totalMs + 60],
    [0, 1, 1, 0]
  );

  return (
    <Figure
      label="The voice agent latency budget"
      provenance="illustrative"
      caption="Three models in series plus network, and the whole chain has to fit inside a conversational turn. No single stage is slow. The sum is the problem, which is why a voice pipeline is budgeted end to end rather than model by model. The marks are rules of thumb for when the pause becomes audible, not hard limits."
    >
      <div className="p-4 sm:p-5">
        <Stage ref={stageRef} className="p-3 sm:p-4">
          <StageCard
            role="img"
            aria-label={`A voice turn takes ${totalMs} milliseconds end to end: ${segments
              .map((s) => `${s.short} ${values[s.id]}`)
              .join(", ")}.`}
          >
            <StageBar>
              <div className="flex items-center gap-2">
                <span className="font-medium">Voice turn</span>
                <TonePill tone={meta.tone}>{meta.label}</TonePill>
              </div>
              <div className="num text-muted-foreground">
                <motion.span className="text-foreground">
                  {counterText}
                </motion.span>{" "}
                / {totalMs}ms
              </div>
            </StageBar>
            <div className="flex" aria-hidden="true">
              <div className="border-hairline w-[7.25rem] shrink-0 border-r whitespace-nowrap sm:w-40">
                <div className="h-7" />
                {segments.map((seg) => {
                  const Icon = seg.icon;
                  return (
                    <div
                      key={seg.id}
                      className="border-hairline flex h-10 items-center gap-2 border-t px-3"
                    >
                      <IconChip tone="warn">
                        <Icon />
                      </IconChip>
                      <span className="min-w-0 flex-1 truncate text-xs font-medium">
                        {seg.short}
                      </span>
                      <span className="num text-muted-foreground text-[11px]">
                        {values[seg.id]}ms
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="relative min-w-0 flex-1 overflow-hidden">
                <div className="absolute inset-x-3 inset-y-0">
                  {THRESHOLDS.map((t) => (
                    <div
                      key={t.ms}
                      className="border-foreground/35 absolute inset-y-0 border-l border-dashed"
                      style={{ left: `${(t.ms / scaleMax) * 100}%` }}
                    >
                      <span className="num text-muted-foreground absolute top-1.5 left-1.5 text-[10px] whitespace-nowrap">
                        {t.ms}ms
                        <span className="font-sans max-sm:hidden">
                          {" "}
                          {t.label}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
                <div className="h-7" />
                {segments.map((seg) => (
                  <div
                    key={seg.id}
                    className="border-hairline h-10 border-t px-3"
                  >
                    <div className="relative h-full">
                      <StageBarRow
                        sim={simMs}
                        out={fadeOut}
                        start={seg.start}
                        end={seg.end}
                        scale={scaleMax}
                      />
                    </div>
                  </div>
                ))}
                <motion.div
                  className="pointer-events-none absolute inset-x-3 top-7 bottom-0"
                  style={{ opacity: lineOpacity }}
                >
                  <motion.div className="h-full" style={{ x: lineLeft }}>
                    <div className="bg-foreground h-full w-px" />
                  </motion.div>
                </motion.div>
              </div>
            </div>
          </StageCard>
        </Stage>

        <div className="border-hairline bg-background mt-3 flex flex-wrap items-end justify-between gap-4 rounded-lg border px-3 py-2.5">
          <div>
            <div className="label-mono">End to end</div>
            <div className="num mt-1.5 text-2xl leading-none">
              <AnimatedNumber value={totalMs} className={meta.text} />
              <span className="text-muted-foreground text-xs">ms</span>
            </div>
          </div>
          <span className={cn("text-sm font-medium", meta.text)}>
            {meta.label}
          </span>
        </div>

        <Swap
          active={verdict}
          className="mt-3"
          variants={{
            natural: (
              <p className="text-foreground max-w-[68ch] text-sm leading-relaxed text-pretty">
                Inside the window where a reply reads as a person thinking. Note
                how little slack there is: any one stage doubling pushes you
                out.
              </p>
            ),
            noticeable: (
              <p className="text-foreground max-w-[68ch] text-sm leading-relaxed text-pretty">
                Users will feel this without being able to name it. Look at the
                largest bar first: the fix is rarely the model you expected it
                to be.
              </p>
            ),
            broken: (
              <p className="text-foreground max-w-[68ch] text-sm leading-relaxed text-pretty">
                People start talking over the agent at this point. No amount of
                model optimization rescues a budget this far over; something
                structural has to change.
              </p>
            ),
          }}
        />
      </div>

      <Adjust>
        {STAGES.map((s) => (
          <div key={s.id}>
            <ElasticSlider
              label={s.label}
              value={values[s.id]}
              onValueChange={(v) =>
                setValues((prev) => ({ ...prev, [s.id]: v }))
              }
              min={s.min}
              max={s.max}
              step={10}
              formatValue={(v) => `${v}ms`}
            />
            <p className="text-muted-foreground mt-1.5 text-xs">{s.note}</p>
          </div>
        ))}
      </Adjust>
    </Figure>
  );
}
