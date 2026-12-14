"use client";

import * as React from "react";
import { FileEditIcon, ShieldCheckIcon } from "@/components/icons";
import { AnimatedNumber } from "@/components/book/animated-number";
import { ElasticSlider } from "@/components/book/elastic-slider";
import { Adjust, Figure } from "@/components/book/figure";
import {
  IconChip,
  Stage,
  StageBar,
  StageCard,
  StatTile,
  TonePill,
  useStageActive,
  useStageInterval,
  type Tone,
} from "@/components/book/stage";
import { Swap } from "@/components/book/swap";
import { cn } from "@/lib/utils";

function cycleTimings(draftLen: number, draftCost: number) {
  const step = Math.max(0.05, 0.8 * draftCost);
  const verify = draftLen * step + 0.2 + 0.7 * 0.8;
  const move = verify + 0.5;
  return { step, verify, move, end: move + 0.6 };
}

const STAGE_LABELS: Record<"draft" | "verify" | "done", { tone: Tone; label: string }> = {
  draft: { tone: "cool", label: "Drafting" },
  verify: { tone: "warn", label: "Verifying" },
  done: { tone: "signal", label: "Emitted" },
};

function ModelRow({
  icon,
  name,
  note,
  className,
  children,
}: {
  icon: React.ReactNode;
  name: string;
  note: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("border-hairline flex", className)}>
      <div className="border-hairline flex h-14 w-[7.75rem] shrink-0 items-center gap-2 border-r px-3 sm:w-44">
        <IconChip>{icon}</IconChip>
        <div className="min-w-0">
          <div className="truncate text-xs font-medium">{name}</div>
          <div className="text-muted-foreground truncate text-[11px]">
            {note}
          </div>
        </div>
      </div>
      <div className="grid min-w-0 flex-1 grid-cols-[repeat(11,minmax(0,1fr))] items-center gap-1 px-3">
        {children}
      </div>
    </div>
  );
}

export function Speculation() {
  const [draftLen, setDraftLen] = React.useState(4);
  const [acceptance, setAcceptance] = React.useState(0.75);
  const [draftCost, setDraftCost] = React.useState(0.15);

  const stageRef = React.useRef<HTMLDivElement>(null);
  const active = useStageActive(stageRef);

  const [cycle, setCycle] = React.useState<{ id: number; accepted: number } | null>(
    null
  );
  const [animState, setAnimState] = React.useState({ drafted: 0, stage: 0 });
  const [totals, setTotals] = React.useState({ tokens: 0, passes: 0 });
  const idRef = React.useRef(0);

  const key = `${draftLen}-${acceptance}-${draftCost}`;
  const [prevKey, setPrevKey] = React.useState(key);
  if (prevKey !== key) {
    setPrevKey(key);
    setCycle(null);
    setTotals({ tokens: 0, passes: 0 });
  }

  const { speedup, tokensPerCycle, cycleCost, verdict } = React.useMemo(() => {
    const cost = draftLen * draftCost + 1;
    const expected =
      1 +
      (acceptance === 1
        ? draftLen
        : (acceptance * (1 - acceptance ** draftLen)) / (1 - acceptance));
    const sp = 1 / (cost / expected);
    return {
      speedup: sp,
      tokensPerCycle: expected,
      cycleCost: cost,
      verdict:
        sp > 1.5
          ? "strong"
          : sp > 1.05
            ? "worth it"
            : sp > 0.98
              ? "wash"
              : "negative",
    };
  }, [draftLen, acceptance, draftCost]);

  const timings = cycleTimings(draftLen, draftCost);

  useStageInterval(active, Math.round((timings.end + 0.6) * 1000), () => {
    if (cycle) {
      const emitted = cycle.accepted + 1;
      setTotals((prev) => ({
        tokens: prev.tokens + emitted,
        passes: prev.passes + 1,
      }));
    }
    let acc = 0;
    while (acc < draftLen && Math.random() < acceptance) acc += 1;
    idRef.current += 1;
    setAnimState({ drafted: 0, stage: 0 });
    setCycle({ id: idRef.current, accepted: acc });
  });

  const cycleId = cycle?.id;
  React.useEffect(() => {
    if (cycleId === undefined) return;
    const t = cycleTimings(draftLen, draftCost);
    const timers = [
      ...Array.from({ length: draftLen }, (_, idx) =>
        setTimeout(
          () => setAnimState({ drafted: idx + 1, stage: 0 }),
          (idx + 1) * t.step * 1000
        )
      ),
      setTimeout(
        () => setAnimState({ drafted: draftLen, stage: 1 }),
        1000 * t.verify
      ),
      setTimeout(
        () => setAnimState({ drafted: draftLen, stage: 2 }),
        1000 * t.move
      ),
    ];
    return () => timers.forEach(clearTimeout);
  }, [cycleId, draftLen, draftCost]);

  const fallbackAccepted = Array.from(
    { length: draftLen },
    (_, i) => acceptance ** (i + 1) >= 0.5
  ).filter(Boolean).length;
  const isInitial = cycle === null;
  const shownAccepted = cycle?.accepted ?? fallbackAccepted;
  const shownDrafted = isInitial ? draftLen : animState.drafted;
  const shownStage = isInitial ? 2 : animState.stage;
  const pillMeta =
    STAGE_LABELS[
      shownStage === 0 ? "draft" : shownStage === 1 ? "verify" : "done"
    ];

  return (
    <Figure
      id="5.3"
      label="Speculative decoding, and where it stops paying"
      provenance="illustrative"
      math={{ anchor: "speculative", topic: "the acceptance rule" }}
      caption="Drafts are cheap but not free, and one rejection discards everything after it. Push acceptance down or draft length up and the speedup goes below 1, at which point you are paying for compute to go slower."
    >
      <div className="p-4 sm:p-5">
        <Stage ref={stageRef} className="p-3 sm:p-4">
          <StageCard
            role="img"
            aria-label={`A draft model proposes ${draftLen} tokens. The target model checks them all in one pass, keeps the matching prefix, and adds one token of its own.`}
          >
            <StageBar>
              <div className="flex items-center gap-2">
                <span className="font-medium">One cycle</span>
                <TonePill tone={pillMeta.tone}>{pillMeta.label}</TonePill>
              </div>
              <span className="text-muted-foreground">
                <span className="max-sm:hidden">Tokens per target pass </span>
                <span className="num text-foreground">
                  {totals.passes > 0
                    ? (totals.tokens / totals.passes).toFixed(2)
                    : "0.00"}
                </span>
              </span>
            </StageBar>
            <div aria-hidden="true">
              <ModelRow
                icon={<FileEditIcon />}
                name="Draft model"
                note="proposes"
              >
                {Array.from({ length: 11 }, (_, idx) => {
                  const activeSlot = idx < draftLen;
                  const shown = activeSlot && idx < shownDrafted;
                  const kept = idx < shownAccepted;
                  return (
                    <span
                      key={idx}
                      className={cn(
                        "h-6 rounded-[4px] border transition-colors duration-200",
                        activeSlot
                          ? shown
                            ? shownStage === 0
                              ? "border-cool/45 bg-cool/25"
                              : kept
                                ? "border-signal/45 bg-signal/25"
                                : "border-rose/45 bg-rose/20"
                            : "border-hairline border-dashed"
                          : "border-transparent"
                      )}
                    />
                  );
                })}
              </ModelRow>
              <ModelRow
                icon={<ShieldCheckIcon />}
                name="Target model"
                note="keeps, plus one"
                className="border-t"
              >
                {Array.from({ length: 11 }, (_, idx) => {
                  const kept = shownStage === 2 && idx < shownAccepted;
                  const bonus = shownStage === 2 && idx === shownAccepted;
                  return (
                    <span
                      key={idx}
                      className={cn(
                        "num flex h-6 items-center justify-center overflow-hidden rounded-[4px] border text-[10px] transition-colors duration-200 max-sm:text-[0px]",
                        kept
                          ? "border-signal bg-signal text-transparent"
                          : bonus
                            ? "border-signal bg-signal text-background"
                            : idx <= draftLen
                              ? "border-hairline border-dashed text-transparent"
                              : "border-transparent text-transparent"
                      )}
                    >
                      +1
                    </span>
                  );
                })}
              </ModelRow>
            </div>
          </StageCard>
        </Stage>

        <div className="text-muted-foreground mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="bg-cool size-1.5 rounded-full" />
            draft token
          </span>
          <span className="flex items-center gap-1.5">
            <span className="bg-signal size-1.5 rounded-full" />
            accepted
          </span>
          <span className="flex items-center gap-1.5">
            <span className="bg-rose size-1.5 rounded-full" />
            rejected, and everything after it
          </span>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <StatTile
            label="Speedup"
            tone={speedup >= 1.05 ? "signal" : speedup < 0.98 ? "rose" : "warn"}
          >
            <AnimatedNumber
              value={speedup}
              decimals={2}
              className={
                speedup >= 1.05
                  ? "text-signal"
                  : speedup < 0.98
                    ? "text-rose"
                    : "text-warn"
              }
            />
            <span className="text-muted-foreground text-xs">×</span>
          </StatTile>
          <StatTile label="Tokens per cycle">
            <AnimatedNumber value={tokensPerCycle} decimals={2} />
          </StatTile>
          <StatTile label="Cost per cycle">
            <AnimatedNumber value={cycleCost} decimals={2} />
            <span className="text-muted-foreground text-xs"> passes</span>
          </StatTile>
        </div>

        <Swap
          active={verdict}
          className="mt-4 text-sm leading-relaxed"
          variants={{
            strong: (
              <p>
                <span className="text-signal font-medium">Clear win. </span>
                At {Math.round(100 * acceptance)}% acceptance the drafts are
                mostly landing, so you are getting roughly{" "}
                <span className="num">{tokensPerCycle.toFixed(1)}</span> tokens
                for the cost of{" "}
                <span className="num">{cycleCost.toFixed(1)}</span> forward
                passes.
              </p>
            ),
            "worth it": (
              <p>
                <span className="text-signal font-medium">Worth it. </span>
                Positive, but not dramatic. Check that the extra compute is
                actually free: under heavy batching those draft passes compete
                with real requests.
              </p>
            ),
            wash: (
              <p>
                <span className="text-warn font-medium">A wash. </span>
                You are doing extra work for no measurable gain. Either raise
                acceptance with a better-aligned draft model or shorten the
                draft.
              </p>
            ),
            negative: (
              <p>
                <span className="text-rose font-medium">
                  Slower than not speculating.{" "}
                </span>
                This configuration is actively harmful. Rejected drafts cost
                more than the accepted ones save, which is the failure mode of a
                draft model too weak or too expensive for its target.
              </p>
            ),
          }}
        />
      </div>

      <Adjust>
        <ElasticSlider
          label="Draft length"
          value={draftLen}
          onValueChange={setDraftLen}
          min={1}
          max={10}
          step={1}
          formatValue={(v) => `${v} tokens per cycle`}
        />
        <div>
          <ElasticSlider
            label="Acceptance rate"
            value={acceptance}
            onValueChange={setAcceptance}
            min={0.3}
            max={0.98}
            step={0.01}
            formatValue={(v) => `${Math.round(100 * v)}%`}
          />
          <p className="text-muted-foreground mt-1.5 text-xs">
            of drafts match the target
          </p>
        </div>
        <div className="sm:col-span-2">
          <ElasticSlider
            label="Draft model cost"
            value={draftCost}
            onValueChange={setDraftCost}
            min={0.02}
            max={0.6}
            step={0.01}
            formatValue={(v) => `${Math.round(100 * v)}%`}
          />
          <p className="text-muted-foreground mt-1.5 text-xs">
            of one target forward pass
          </p>
        </div>
      </Adjust>
    </Figure>
  );
}
