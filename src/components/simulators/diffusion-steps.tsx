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
  useStageActive,
  useStageInterval,
} from "@/components/book/stage";
import { Swap } from "@/components/book/swap";
import { cn } from "@/lib/utils";

const MASK_ROWS = [
  "............",
  ".#........#.",
  ".##......##.",
  ".###....###.",
  ".##########.",
  "############",
  "###..##..###",
  "############",
  "#####..#####",
  ".####..####.",
  "..########..",
  "....####....",
];
const GRID_DIM = MASK_ROWS.length;
const MASK = MASK_ROWS.flatMap((row) =>
  [...row].map((ch) => (ch === "#" ? 1 : 0))
);
const BLURRED = MASK.map((_, idx) => {
  const row = Math.floor(idx / GRID_DIM);
  const col = idx % GRID_DIM;
  let sum = 0;
  let count = 0;
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      const r = row + dr;
      const c = col + dc;
      if (r >= 0 && c >= 0 && r < GRID_DIM && c < GRID_DIM) {
        sum += MASK[r * GRID_DIM + c];
        count += 1;
      }
    }
  }
  return sum / count;
});

function dotOpacity(idx: number, step: number, totalSteps: number) {
  const t = totalSteps ? step / totalSteps : 1;
  const settle = Math.min(1, t / 0.25);
  const sharpen = Math.max(0, (t - 0.2) / 0.8);
  const shape = BLURRED[idx] * (1 - sharpen) + MASK[idx] * sharpen;
  const h = 43758.5453 * Math.sin(12.9898 * idx + 78.233 * step);
  const noise = h - Math.floor(h);
  return 0.08 + 0.92 * (shape * settle + noise * (1 - settle));
}

export function DiffusionSteps() {
  const [steps, setSteps] = React.useState(50);
  const [guidanceUntil, setGuidanceUntil] = React.useState(50);

  const stageRef = React.useRef<HTMLDivElement>(null);
  const active = useStageActive(stageRef);
  const [cursor, setCursor] = React.useState(0);

  const key = `${steps}-${guidanceUntil}`;
  const [prevKey, setPrevKey] = React.useState(key);
  if (prevKey !== key) {
    setPrevKey(key);
    setCursor(0);
  }

  useStageInterval(active, 120, () =>
    setCursor((prev) => (prev >= steps + 14 ? 0 : prev + 1))
  );

  const { passes, baseline, saved, savedPct } = React.useMemo(() => {
    const guided = Math.min(guidanceUntil, steps);
    const totalPasses = 2 * guided + (steps - guided);
    const base = 2 * steps;
    return {
      passes: totalPasses,
      baseline: base,
      saved: base - totalPasses,
      savedPct: ((base - totalPasses) / base) * 100,
    };
  }, [steps, guidanceUntil]);

  const guidedSteps = Math.min(guidanceUntil, steps);
  const shownStep = active ? Math.min(cursor, steps) : steps;
  const passesSoFar = Math.min(shownStep, guidedSteps) + shownStep;
  const running = active && cursor > 0 && cursor < steps;
  const twoPassNow = Math.max(shownStep - 1, 0) < guidedSteps;
  const clearing = active && cursor >= steps + 14 - 2;
  const colsStyle: React.CSSProperties = {
    gridTemplateColumns: `repeat(${steps}, minmax(0, 1fr))`,
  };

  return (
    <Figure
      id="6.9"
      label="Turning guidance off partway through"
      provenance="book"
      caption="Each step normally runs the denoiser twice, guided and unguided. Composition is settled early, so the guided pass stops paying for itself: drop it for the last 20 of 50 steps and you save a fifth of the work at the same step count."
    >
      <div className="p-4 sm:p-5">
        <Stage
          ref={stageRef}
          className="grid gap-3 p-3 sm:grid-cols-[13rem_minmax(0,1fr)] sm:p-4"
          role="img"
          aria-label={`An image denoises over ${steps} steps. The first ${guidedSteps} steps run two denoiser passes, the rest run one.`}
        >
          <StageCard aria-hidden="true">
            <StageBar>
              <span className="font-medium">Image</span>
              <span className="text-muted-foreground">
                step{" "}
                <span className="num text-foreground">
                  {shownStep}/{steps}
                </span>
              </span>
            </StageBar>
            <div
              className={cn(
                "mx-auto grid w-full max-w-[13rem] grid-cols-12 gap-1 p-3 transition-opacity duration-200",
                clearing && "opacity-0"
              )}
            >
              {MASK.map((_, idx) => (
                <span
                  key={idx}
                  className="bg-signal aspect-square rounded-full transition-opacity duration-100"
                  style={{ opacity: dotOpacity(idx, shownStep, steps) }}
                />
              ))}
            </div>
          </StageCard>

          <StageCard className="flex flex-col" aria-hidden="true">
            <StageBar>
              <div className="flex items-center gap-2">
                <span className="font-medium">Denoiser</span>
                <TonePill tone={running ? "warn" : "signal"}>
                  {running ? (twoPassNow ? "Two passes" : "One pass") : "Done"}
                </TonePill>
              </div>
              <span className="text-muted-foreground">
                passes <span className="num text-foreground">{passesSoFar}</span>
              </span>
            </StageBar>
            <div className="flex flex-1 flex-col justify-center gap-3 p-3 text-xs">
              <div>
                <div className="mb-1.5 font-medium">Unguided pass</div>
                <div className="grid gap-px" style={colsStyle}>
                  {Array.from({ length: steps }, (_, i) => (
                    <span
                      key={i}
                      className={cn(
                        "h-4 rounded-[2px]",
                        i < shownStep ? "bg-warn/55" : "bg-hairline"
                      )}
                    />
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-1.5 font-medium">Guided pass</div>
                <div className="grid gap-px" style={colsStyle}>
                  {Array.from({ length: steps }, (_, i) => (
                    <span
                      key={i}
                      className={cn(
                        "h-4 rounded-[2px]",
                        i >= guidedSteps
                          ? "border-hairline border border-dashed"
                          : i < shownStep
                            ? "bg-warn"
                            : "bg-hairline"
                      )}
                    />
                  ))}
                </div>
              </div>
              <div className="text-muted-foreground flex justify-between">
                <span>composition settles early</span>
                <span>detail fills in</span>
              </div>
            </div>
          </StageCard>
        </Stage>

        <div className="text-muted-foreground mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="bg-warn/55 size-2 rounded-[2px]" />
            unguided pass
          </span>
          <span className="flex items-center gap-1.5">
            <span className="bg-warn size-2 rounded-[2px]" />
            guided pass
          </span>
          <span className="flex items-center gap-1.5">
            <span className="border-hairline size-2 rounded-[2px] border border-dashed" />
            guided pass skipped
          </span>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <StatTile label="Passes now" tone="signal">
            <AnimatedNumber value={passes} className="text-signal" />
          </StatTile>
          <StatTile label="Always guided">
            <AnimatedNumber
              value={baseline}
              className="text-muted-foreground"
            />
          </StatTile>
          <StatTile label="Saved">
            <AnimatedNumber
              value={savedPct}
              className={saved > 0 ? "text-signal" : "text-muted-foreground"}
            />
            <span className="text-muted-foreground text-xs">%</span>
          </StatTile>
        </div>

        <Swap
          active={saved > 0 ? "saving" : "baseline"}
          className="mt-4 text-sm leading-relaxed"
          variants={{
            saving: (
              <p>
                <span className="text-signal font-medium">
                  <span className="num">{saved}</span> passes saved.{" "}
                </span>
                Guidance runs for the first {guidedSteps} steps and stops, so
                the remaining {steps - guidedSteps} steps cost one pass instead
                of two. Step count is unchanged, so the detail work still
                happens. You have only stopped re-asking the model what it is
                drawing.
              </p>
            ),
            baseline: (
              <p>
                <span className="font-medium">No saving yet. </span>
                Guidance is on for every step, which is the default and the most
                expensive option. Pull the cutoff back and watch the second row
                disappear.
              </p>
            ),
          }}
        />
      </div>

      <Adjust>
        <ElasticSlider
          label="Total steps"
          value={steps}
          onValueChange={setSteps}
          min={4}
          max={50}
          step={1}
          formatValue={(v) => `${v} steps`}
        />
        <ElasticSlider
          label="Guidance until step"
          value={guidanceUntil}
          onValueChange={setGuidanceUntil}
          min={0}
          max={50}
          step={1}
          formatValue={(v) => `${Math.min(v, steps)} of ${steps} guided`}
        />
      </Adjust>
    </Figure>
  );
}
