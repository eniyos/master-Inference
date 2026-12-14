"use client";

import * as React from "react";
import { ElasticSlider } from "@/components/book/elastic-slider";
import { Adjust, Figure } from "@/components/book/figure";
import {
  Stage,
  StageBar,
  StageCard,
  useReducedMotion,
  useStageActive,
  useStageInterval,
} from "@/components/book/stage";
import { Swap } from "@/components/book/swap";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

const VOCAB = [
  { token: " memory", logit: 8.2 },
  { token: " compute", logit: 7.6 },
  { token: " bandwidth", logit: 6.9 },
  { token: " the", logit: 6.1 },
  { token: " cache", logit: 5.4 },
  { token: " latency", logit: 4.8 },
  { token: " a", logit: 4.1 },
  { token: " GPU", logit: 3.6 },
  { token: " power", logit: 2.9 },
  { token: " storage", logit: 2.2 },
  { token: " network", logit: 1.6 },
  { token: " disk", logit: 0.9 },
] as const;

function softmax(logits: number[], temp: number) {
  if (temp <= 0.01) {
    const maxIdx = logits.indexOf(Math.max(...logits));
    return logits.map((_, i) => (i === maxIdx ? 1 : 0));
  }
  const scaled = logits.map((l) => l / temp);
  const m = Math.max(...scaled);
  const exps = scaled.map((s) => Math.exp(s - m));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / sum);
}

export function SamplingExplorer() {
  const reduced = useReducedMotion();
  const [mode, setMode] = React.useState("temperature");
  const [temperature, setTemperature] = React.useState(1);
  const [topK, setTopK] = React.useState(5);
  const [topP, setTopP] = React.useState(0.9);

  const dist = React.useMemo(() => {
    const base = softmax(
      VOCAB.map((v) => v.logit),
      mode === "temperature" ? temperature : 1
    );
    let kept: boolean[];
    if (mode === "topk") {
      kept = base.map((_, idx) => idx < topK);
    } else if (mode === "topp") {
      kept = base
        .map((_, idx) => base.slice(0, idx).reduce((a, b) => a + b, 0))
        .map((cum) => cum < topP);
    } else {
      kept = base.map(() => true);
    }
    const keptMass = base.reduce((acc, p, idx) => acc + (kept[idx] ? p : 0), 0);
    return VOCAB.map((v, idx) => ({
      ...v,
      base: base[idx],
      final: kept[idx] ? base[idx] / (keptMass || 1) : 0,
      kept: kept[idx],
    }));
  }, [mode, temperature, topK, topP]);

  const reachableCount = dist.filter((d) => d.kept).length;
  const maxProb = Math.max(...dist.map((d) => d.final));

  const stageRef = React.useRef<HTMLDivElement>(null);
  const active = useStageActive(stageRef);
  const [draws, setDraws] = React.useState<number[]>([]);

  const key = `${mode}-${temperature}-${topK}-${topP}`;
  const [prevKey, setPrevKey] = React.useState(key);
  if (prevKey !== key) {
    setPrevKey(key);
    setDraws([]);
  }

  useStageInterval(active, 950, () => {
    let r = Math.random();
    let pick = dist.findIndex((d) => d.kept);
    for (let i = 0; i < dist.length; i++) {
      if (!dist[i].kept) continue;
      pick = i;
      r -= dist[i].final;
      if (r <= 0) break;
    }
    setDraws((prev) => [...prev, pick]);
  });

  const staticDraws = React.useMemo(() => {
    const kept = dist.filter((d) => d.kept);
    const total = kept.reduce((a, b) => a + b.final, 0) || 1;
    return Array.from({ length: 12 }, (_, idx) => {
      let target = ((idx + 0.5) / 12) * total;
      let chosen = dist.indexOf(kept[0]);
      for (const item of kept) {
        chosen = dist.indexOf(item);
        target -= item.final;
        if (target <= 0) break;
      }
      return chosen;
    });
  }, [dist]);

  const shownDraws = reduced ? staticDraws : draws;
  const latestPos = reduced ? -1 : draws.length - 1;
  const latestVocabIdx = latestPos >= 0 ? draws[latestPos] : -1;
  const uniqueCount = new Set(shownDraws).size;
  const slots = Array.from({ length: 12 }, (_, idx) => {
    const batch = Math.floor((shownDraws.length - 1 - idx) / 12);
    const pos = idx + 12 * batch;
    return pos >= 0 && shownDraws.length > 0 ? pos : -1;
  });

  const noteKey =
    mode === "temperature" && temperature <= 0.01
      ? "det"
      : mode === "temperature" && temperature < 0.8
        ? "sharp"
        : mode === "temperature" && temperature > 1.4
          ? "flat"
          : mode === "topk"
            ? "topk"
            : mode === "topp"
              ? "topp"
              : "plain";

  return (
    <Figure
      id="2.6"
      label="Turning logits into one token"
      provenance="illustrative"
      math={{ anchor: "sampling", topic: "temperature, top-k, and top-p" }}
      caption="The model emits one score per vocabulary entry; sampling decides which one becomes text. Temperature rescales the whole distribution, top-k truncates by rank, and top-p truncates by cumulative mass, which is why top-p adapts to the model's confidence and top-k cannot."
    >
      <div className="p-4 sm:p-5">
        <Tabs value={mode} onValueChange={setMode}>
          <TabsList className="mb-4 w-full group-data-horizontal/tabs:h-9">
            <TabsTrigger value="temperature" className="text-xs">
              Temperature
            </TabsTrigger>
            <TabsTrigger value="topk" className="text-xs">
              Top-k
            </TabsTrigger>
            <TabsTrigger value="topp" className="text-xs">
              Top-p
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <Stage
          ref={stageRef}
          className="grid gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_15rem] sm:p-4"
        >
          <StageCard
            role="img"
            aria-label={`Next-token probabilities. ${reachableCount} of ${
              VOCAB.length
            } tokens can be sampled. The most likely is${dist[0].token} at ${(
              100 * dist[0].final
            ).toFixed(1)} percent.`}
          >
            <StageBar>
              <span className="font-medium">Next-token distribution</span>
              <span className="text-muted-foreground">
                <span className="num text-foreground">{reachableCount}</span> of{" "}
                <span className="num">{VOCAB.length}</span> reachable
              </span>
            </StageBar>
            <div className="py-1.5" aria-hidden="true">
              {dist.map((item, idx) => (
                <div
                  key={item.token}
                  className={cn(
                    "grid h-6 grid-cols-[5.25rem_minmax(0,1fr)_3.25rem] items-center gap-2.5 px-3 text-xs transition-colors duration-300",
                    latestVocabIdx === idx && "bg-signal/10"
                  )}
                >
                  <span
                    className={cn(
                      "truncate text-right transition-colors duration-200",
                      !item.kept && "text-muted-foreground/60"
                    )}
                  >
                    {item.token.trim()}
                  </span>
                  <span
                    className={cn(
                      "block h-2.5 overflow-hidden rounded-[3px]",
                      item.kept
                        ? "bg-surface"
                        : "border-hairline border border-dashed"
                    )}
                  >
                    <span
                      className={cn(
                        "ease-out block size-full origin-left rounded-[3px] transition-[transform,background-color] duration-300",
                        item.kept ? "bg-cool" : "bg-hairline"
                      )}
                      style={{
                        transform: `scaleX(${Math.max(
                          0.004,
                          (item.kept ? item.final : item.base) / (maxProb || 1)
                        )})`,
                      }}
                    />
                  </span>
                  <span
                    className={cn(
                      "num text-right",
                      item.kept ? "text-foreground" : "text-muted-foreground/60"
                    )}
                  >
                    {item.kept ? `${(100 * item.final).toFixed(1)}%` : "cut"}
                  </span>
                </div>
              ))}
            </div>
          </StageCard>

          <StageCard className="flex flex-col">
            <StageBar>
              <span className="font-medium">Samples</span>
              <span className="text-muted-foreground">
                <span className="num text-foreground">{shownDraws.length}</span>{" "}
                drawn
              </span>
            </StageBar>
            <div className="grid flex-1 grid-cols-3 content-start gap-1.5 p-3 sm:grid-cols-2">
              {slots.map((pos, idx) => {
                const vocabIdx = pos >= 0 ? shownDraws[pos] : -1;
                return (
                  <span
                    key={idx}
                    className={cn(
                      "flex h-6 items-center truncate rounded-md border px-2 text-xs transition-colors duration-300",
                      vocabIdx < 0
                        ? "border-hairline border-dashed"
                        : pos === latestPos
                          ? "border-signal/45 bg-signal/15 text-signal font-medium"
                          : "border-hairline bg-surface"
                    )}
                  >
                    {vocabIdx >= 0 ? VOCAB[vocabIdx].token.trim() : null}
                  </span>
                );
              })}
            </div>
            <div className="border-hairline text-muted-foreground border-t px-3 py-2 text-xs">
              <span className="num text-signal">{uniqueCount}</span> different{" "}
              {uniqueCount === 1 ? "token" : "tokens"} so far
            </div>
          </StageCard>
        </Stage>

        <Swap
          className="mt-4"
          active={noteKey}
          variants={{
            det: (
              <span className="text-muted-foreground text-sm">
                Deterministic: the argmax wins every time.
              </span>
            ),
            sharp: (
              <span className="text-muted-foreground text-sm">
                Sharpened. The model repeats itself more and surprises you less.
              </span>
            ),
            flat: (
              <span className="text-muted-foreground text-sm">
                Flattened. Unlikely tokens become reachable, including bad ones.
              </span>
            ),
            topk: (
              <span className="text-muted-foreground text-sm">
                A fixed rank cutoff, regardless of how confident the model is.
              </span>
            ),
            topp: (
              <span className="text-muted-foreground text-sm">
                A cumulative-mass cutoff, so the set shrinks when the model is
                confident.
              </span>
            ),
            plain: (
              <span className="text-muted-foreground text-sm">
                The unmodified distribution.
              </span>
            ),
          }}
        />
      </div>

      <Adjust className="sm:grid-cols-1">
        <Swap
          active={mode}
          variants={{
            temperature: (
              <ElasticSlider
                label="Temperature"
                value={temperature}
                onValueChange={setTemperature}
                min={0}
                max={2}
                step={0.05}
                formatValue={(v) => v.toFixed(2)}
              />
            ),
            topk: (
              <div>
                <ElasticSlider
                  label="Top-k"
                  value={topK}
                  onValueChange={setTopK}
                  min={1}
                  max={VOCAB.length}
                  step={1}
                />
                <p className="text-muted-foreground mt-1.5 text-xs">
                  keep the highest-ranked
                </p>
              </div>
            ),
            topp: (
              <div>
                <ElasticSlider
                  label="Top-p"
                  value={topP}
                  onValueChange={setTopP}
                  min={0.05}
                  max={1}
                  step={0.05}
                  formatValue={(v) => v.toFixed(2)}
                />
                <p className="text-muted-foreground mt-1.5 text-xs">
                  keep the smallest set summing to this
                </p>
              </div>
            ),
          }}
        />
      </Adjust>
    </Figure>
  );
}
