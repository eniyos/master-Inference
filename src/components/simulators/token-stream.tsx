"use client";

import * as React from "react";
import {
  cancelFrame,
  frame,
  motion,
  useMotionValue,
  useTransform,
} from "motion/react";
import { CpuIcon, MemoryIcon, PlayFillIcon } from "@/components/icons";
import { Adjust, Figure } from "@/components/book/figure";
import { ElasticSlider } from "@/components/book/elastic-slider";
import {
  IconChip,
  Stage,
  StageBar,
  StageCard,
  StatTile,
  TonePill,
  useReducedMotion,
  useStageActive,
  type Tone,
} from "@/components/book/stage";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const RESPONSE_TEXT =
  "Prefill processes your whole prompt at once, which is compute bound. Decode then emits one token per forward pass, reading the entire model from memory each time, which is bandwidth bound.";
const TOKENS = RESPONSE_TEXT.split(" ");
const TOKEN_COUNT = TOKENS.length;
const GRID_TICKS = [25, 50, 75];

const PHASE_META: Record<
  "idle" | "prefill" | "decode" | "done",
  { tone: Tone; label: string }
> = {
  idle: { tone: "ink", label: "Ready" },
  prefill: { tone: "warn", label: "Prefill" },
  decode: { tone: "cool", label: "Streaming" },
  done: { tone: "signal", label: "Done" },
};

const formatSec = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

export function TokenStream() {
  const [ttft, setTtft] = React.useState(400);
  const [tps, setTps] = React.useState(30);
  const [run, setRun] = React.useState<{
    id: number;
    ttft: number;
    tps: number;
  } | null>(null);
  const [phase, setPhase] = React.useState<
    "idle" | "prefill" | "decode" | "done"
  >("idle");
  const [emitted, setEmitted] = React.useState(0);
  const startedOnViewRef = React.useRef(false);

  const reduced = useReducedMotion();
  const stageRef = React.useRef<HTMLDivElement>(null);
  const inView = useStageActive(stageRef);
  const elapsed = useMotionValue(0);

  const triggerRun = React.useCallback(
    () =>
      setRun((prev) => ({
        id: (prev?.id ?? 0) + 1,
        ttft,
        tps,
      })),
    [ttft, tps]
  );

  React.useEffect(() => {
    if (!inView || startedOnViewRef.current) return;
    startedOnViewRef.current = true;
    const id = requestAnimationFrame(() => triggerRun());
    return () => cancelAnimationFrame(id);
  }, [inView, triggerRun]);

  React.useEffect(() => {
    if (!run) return;
    const perTokenMs = 1000 / run.tps;
    const totalMs = run.ttft + TOKEN_COUNT * perTokenMs;
    if (reduced) {
      elapsed.jump(totalMs);
      const id = requestAnimationFrame(() => {
        setPhase("done");
        setEmitted(TOKEN_COUNT);
      });
      return () => cancelAnimationFrame(id);
    }
    elapsed.jump(0);

    const onFrame = ({ delta }: { delta: number }) => {
      const next = Math.min(totalMs, elapsed.get() + Math.min(delta, 64));
      elapsed.set(next);
      setPhase(
        next >= totalMs ? "done" : next < run.ttft ? "prefill" : "decode"
      );
      setEmitted(
        next < run.ttft
          ? 0
          : Math.min(TOKEN_COUNT, Math.floor((next - run.ttft) / perTokenMs) + 1)
      );
      if (next >= totalMs) {
        cancelFrame(onFrame);
      }
    };

    frame.update(onFrame, true);
    return () => cancelFrame(onFrame);
  }, [run, reduced, elapsed]);

  const isRunning = phase === "prefill" || phase === "decode";
  const activeRun = isRunning && run ? run : { ttft, tps };
  const perTokenMs = 1000 / activeRun.tps;
  const totalMs = activeRun.ttft + TOKEN_COUNT * perTokenMs;
  const prefillPct = (activeRun.ttft / totalMs) * 100;
  const tokenPct = (perTokenMs / totalMs) * 100;

  const prefillProgress = useTransform(elapsed, (ms) =>
    isRunning
      ? Math.min(1, ms / activeRun.ttft)
      : phase === "done"
        ? 1
        : 0
  );
  const cursorX = useTransform(
    elapsed,
    (ms) => `${Math.min(100, (ms / totalMs) * 100)}%`
  );
  const elapsedLabel = useTransform(elapsed, (ms) =>
    formatSec(isRunning ? Math.min(ms, totalMs) : totalMs)
  );
  const meta = PHASE_META[phase];

  return (
    <Figure
      id="1.4"
      label="Time to first token versus tokens per second"
      provenance="illustrative"
      caption="Two numbers, two phases, two bottlenecks. A response that starts instantly and trickles can feel faster than one that pauses and then dumps, even when the second finishes first."
    >
      <div className="p-4 sm:p-5">
        <Stage ref={stageRef} className="grid gap-3 p-3 sm:p-4">
          <StageCard
            role="img"
            aria-label={`A request trace. Prefill takes ${activeRun.ttft} milliseconds, then decode emits ${TOKEN_COUNT} tokens at ${activeRun.tps} per second, ${formatSec(totalMs)} in total.`}
          >
            <StageBar>
              <div className="flex items-center gap-2">
                <span className="font-medium">Request trace</span>
                <TonePill tone={meta.tone}>{meta.label}</TonePill>
              </div>
              <div className="num text-muted-foreground">
                <motion.span className="text-foreground">
                  {elapsedLabel}
                </motion.span>{" "}
                / {formatSec(totalMs)}
              </div>
            </StageBar>
            <div className="flex" aria-hidden="true">
              <div className="border-hairline w-[7.75rem] shrink-0 border-r whitespace-nowrap sm:w-40">
                <div className="h-7" />
                <div className="border-hairline flex h-12 items-center gap-2 border-t px-3">
                  <IconChip tone="warn">
                    <CpuIcon />
                  </IconChip>
                  <div className="min-w-0">
                    <div className="text-xs leading-tight font-medium">
                      Prefill
                    </div>
                    <div className="num text-muted-foreground text-[11px] leading-tight">
                      {activeRun.ttft}ms
                    </div>
                  </div>
                </div>
                <div className="border-hairline flex h-12 items-center gap-2 border-t px-3">
                  <IconChip tone="cool">
                    <MemoryIcon />
                  </IconChip>
                  <div className="min-w-0">
                    <div className="text-xs leading-tight font-medium">
                      Decode
                    </div>
                    <div className="num text-muted-foreground text-[11px] leading-tight">
                      {TOKEN_COUNT} tokens
                    </div>
                  </div>
                </div>
              </div>
              <div className="relative min-w-0 flex-1 overflow-hidden">
                <div className="absolute inset-x-3 inset-y-0">
                  {GRID_TICKS.map((tick) => (
                    <div
                      key={tick}
                      className="border-hairline/70 absolute inset-y-0 border-l border-dashed"
                      style={{ left: `${tick}%` }}
                    />
                  ))}
                </div>
                <div className="num text-muted-foreground relative flex h-7 items-center justify-between px-3 text-[10px]">
                  <span>0s</span>
                  <span>{formatSec(totalMs)}</span>
                </div>
                <div className="border-hairline h-12 border-t px-3">
                  <div className="relative h-full">
                    <div
                      className="bg-warn/20 absolute top-1/2 left-0 h-3 -translate-y-1/2 overflow-hidden rounded-[3px]"
                      style={{ width: `${prefillPct}%` }}
                    >
                      <motion.div
                        className="bg-warn size-full origin-left"
                        style={{ scaleX: prefillProgress }}
                      />
                    </div>
                  </div>
                </div>
                <div className="border-hairline h-12 border-t px-3">
                  <div className="relative h-full">
                    {TOKENS.map((_, idx) => (
                      <div
                        key={idx}
                        className={cn(
                          "absolute top-1/2 h-3 -translate-y-1/2 rounded-[1.5px]",
                          idx < emitted ? "bg-cool" : "bg-hairline"
                        )}
                        style={{
                          left: `${prefillPct + idx * tokenPct}%`,
                          width: `max(1px, calc(${tokenPct}% - 1.5px))`,
                        }}
                      />
                    ))}
                  </div>
                </div>
                <div
                  className={cn(
                    "pointer-events-none absolute inset-x-3 top-7 bottom-0 transition-opacity duration-200",
                    isRunning ? "opacity-100" : "opacity-0"
                  )}
                >
                  <motion.div className="h-full" style={{ x: cursorX }}>
                    <div className="bg-foreground h-full w-px" />
                  </motion.div>
                </div>
              </div>
            </div>
          </StageCard>

          <StageCard>
            <StageBar>
              <span className="font-medium">Response</span>
              <span className="num text-muted-foreground">
                <span className="text-foreground">{emitted}</span> /{" "}
                {TOKEN_COUNT} tokens
              </span>
            </StageBar>
            <div className="grid p-3">
              <p
                aria-hidden="true"
                className="invisible font-serif text-[1.0625rem] leading-relaxed [grid-area:1/1]"
              >
                {RESPONSE_TEXT}
              </p>
              <div className="[grid-area:1/1]">
                {phase === "idle" ? (
                  <p className="text-muted-foreground font-serif text-[1.0625rem] italic">
                    Press run to stream a response.
                  </p>
                ) : phase === "prefill" ? (
                  <p className="text-muted-foreground font-serif text-[1.0625rem] italic">
                    Reading the prompt, nothing emitted yet
                  </p>
                ) : (
                  <p className="font-serif text-[1.0625rem] leading-relaxed">
                    {TOKENS.slice(0, emitted).join(" ")}
                    {phase === "decode" ? (
                      <span className="bg-cool ml-0.5 inline-block h-[1.1em] w-[0.4em] translate-y-[0.15em]" />
                    ) : null}
                  </p>
                )}
              </div>
            </div>
          </StageCard>
        </Stage>

        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <StatTile
            label="TTFT"
            tone="warn"
            note="Compute bound, scales with prompt length"
          >
            {ttft}
            <span className="text-muted-foreground text-xs">ms</span>
          </StatTile>
          <StatTile
            label="TPS"
            tone="cool"
            note="Bandwidth bound: the same full model read every token"
          >
            {tps}
            <span className="text-muted-foreground text-xs">/s</span>
          </StatTile>
          <StatTile label="Total" note={`${TOKEN_COUNT} words end to end`}>
            {(totalMs / 1000).toFixed(1)}
            <span className="text-muted-foreground text-xs">s</span>
          </StatTile>
        </div>
      </div>

      <Adjust>
        <ElasticSlider
          label="Time to first token"
          value={ttft}
          onValueChange={setTtft}
          min={50}
          max={3000}
          step={50}
          formatValue={(v) => `${v}ms`}
        />
        <div>
          <ElasticSlider
            label="Tokens per second"
            value={tps}
            onValueChange={setTps}
            min={3}
            max={120}
            step={1}
            formatValue={(v) => `${v}/s`}
          />
          <p className="text-muted-foreground mt-1.5 text-xs">
            <span className="num">{Math.round(1000 / tps)}ms</span> between
            tokens
          </p>
        </div>
        <div className="sm:col-span-2">
          <Button size="sm" onClick={triggerRun}>
            <PlayFillIcon />
            {isRunning ? "Restart" : "Run"}
          </Button>
        </div>
      </Adjust>
    </Figure>
  );
}
