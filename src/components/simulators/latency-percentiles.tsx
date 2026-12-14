"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { AnimatedNumber } from "@/components/book/animated-number";
import { ElasticSlider } from "@/components/book/elastic-slider";
import { Adjust, Figure } from "@/components/book/figure";
import {
  Stage,
  StageBar,
  StageCard,
  StatTile,
  useStageActive,
  useStageInterval,
  type Tone,
} from "@/components/book/stage";
import { EASE_OUT } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface Drop {
  id: number;
  bin: number;
  slow: boolean;
  tail: boolean;
}

export function LatencyPercentiles() {
  const [median, setMedian] = React.useState(240);
  const [tailWeight, setTailWeight] = React.useState(0.35);

  const dist = React.useMemo(() => {
    const maxMs = median * (2 + 12 * tailWeight);
    const binWidth = maxMs / 44;
    const sigma = 0.28 + 1.15 * tailWeight;
    const mu = Math.log(median);
    const bins = Array.from({ length: 44 }, (_, idx) => {
      const left = idx * binWidth;
      const x = (left + (left + binWidth)) / 2 || 1e-6;
      const pdf =
        (1 / (x * sigma * Math.sqrt(2 * Math.PI))) *
        Math.exp(-((Math.log(x) - mu) ** 2) / (2 * sigma ** 2));
      return { ms: Math.round(x), count: 10000 * pdf * binWidth };
    });
    const total = bins.reduce((acc, b) => acc + b.count, 0);
    const quantile = (q: number) => {
      let acc = 0;
      for (const b of bins) {
        acc += b.count;
        if (acc / total >= q) return b.ms;
      }
      return bins[bins.length - 1].ms;
    };
    const mean =
      bins.reduce((acc, b) => acc + b.ms * b.count, 0) / (total || 1);
    return {
      bins,
      maxMs,
      total,
      mean: Math.round(mean),
      p50: quantile(0.5),
      p90: quantile(0.9),
      p95: quantile(0.95),
      p99: quantile(0.99),
    };
  }, [median, tailWeight]);

  const stageRef = React.useRef<HTMLDivElement>(null);
  const active = useStageActive(stageRef);
  const [drops, setDrops] = React.useState<Drop[]>([]);
  const [flashes, setFlashes] = React.useState<
    Record<number, { id: number; slow: boolean }>
  >({});
  const [counts, setCounts] = React.useState({ p90: 0, p99: 0, total: 0 });
  const seqRef = React.useRef(0);
  const seenRef = React.useRef(new Set<number>());

  const resetDistribution = React.useCallback(() => {
    for (const d of drops) seenRef.current.add(d.id);
    setCounts({ p90: 0, p99: 0, total: 0 });
    setDrops([]);
    setFlashes({});
  }, [drops]);

  useStageInterval(active, 110, () => {
    let r = Math.random() * dist.total;
    let bin = dist.bins.length - 1;
    for (let i = 0; i < dist.bins.length; i++) {
      r -= dist.bins[i].count;
      if (r <= 0) {
        bin = i;
        break;
      }
    }
    const ms = dist.bins[bin].ms;
    seqRef.current += 1;
    const id = seqRef.current;
    setDrops((prev) => [
      ...prev.slice(-14),
      { id, bin, slow: ms > dist.p99, tail: ms > dist.p90 },
    ]);
  });

  const maxCount = Math.max(...dist.bins.map((b) => b.count));
  const barHeight = (c: number) => Math.max(1, (c / maxCount) * 118);
  const xForMs = (ms: number) =>
    20 + (ms / dist.maxMs) * dist.bins.length * 10;

  const markers = [
    {
      key: "p50",
      label: "P50",
      x: xForMs(dist.p50),
      y: 40,
      line: "stroke-signal",
      text: "fill-signal",
      dash: undefined as string | undefined,
    },
    {
      key: "mean",
      label: "mean",
      x: xForMs(dist.mean),
      y: 54,
      line: "stroke-muted-foreground",
      text: "fill-muted-foreground",
      dash: "3 3",
    },
    {
      key: "p99",
      label: "P99",
      x: xForMs(dist.p99),
      y: 40,
      line: "stroke-rose",
      text: "fill-rose",
      dash: undefined as string | undefined,
    },
  ];

  const stats: Array<{
    label: string;
    value: number;
    note: string;
    tone?: Tone;
  }> = [
    { label: "Mean", value: dist.mean, note: "Describes nobody", tone: "ink" },
    {
      label: "P50",
      value: dist.p50,
      note: "1 in 2 is slower",
      tone: "signal",
    },
    { label: "P90", value: dist.p90, note: "1 in 10 is slower" },
    { label: "P95", value: dist.p95, note: "1 in 20 is slower" },
    { label: "P99", value: dist.p99, note: "1 in 100 is slower", tone: "rose" },
  ];

  return (
    <Figure
      id="1.5"
      label="Why the mean hides your worst requests"
      provenance="book"
      caption="Response times cluster and then trail off to the right. Push the tail weight up and watch the mean barely move while P99 runs away. That gap is the one in a hundred users who thinks your product is broken."
    >
      <div className="p-4 sm:p-5">
        <Stage ref={stageRef} className="p-3 sm:p-4">
          <StageCard>
            <StageBar>
              <span className="font-medium">Response times</span>
              <span
                className={cn(
                  "text-muted-foreground flex items-center gap-3 transition-opacity duration-200",
                  active || counts.total > 0 ? "opacity-100" : "opacity-0"
                )}
              >
                <span>
                  <span className="max-sm:hidden">Slower than </span>P90{" "}
                  <span className="num text-foreground">
                    {counts.p90}/{counts.total}
                  </span>
                </span>
                <span>
                  <span className="max-sm:hidden">Slower than </span>P99{" "}
                  <span className="num text-rose">
                    {counts.p99}/{counts.total}
                  </span>
                </span>
              </span>
            </StageBar>
            <svg
              viewBox="0 0 480 216"
              className="mx-auto block h-auto w-full max-w-[640px] p-2"
              role="img"
              aria-label={`Requests land in a right-skewed latency histogram. Median ${dist.p50} milliseconds, mean ${dist.mean}, P99 ${dist.p99}.`}
            >
              {dist.bins.map((b, i) => {
                const h = barHeight(b.count);
                const flash = flashes[i];
                return (
                  <g key={i}>
                    <rect
                      x={20 + 10 * i + 1}
                      y={192 - h}
                      width={8}
                      height={h}
                      rx={1.5}
                      className={
                        b.ms > dist.p99
                          ? "fill-rose/45"
                          : "fill-muted-foreground/25"
                      }
                    />
                    <AnimatePresence>
                      {flash ? (
                        <motion.rect
                          key={flash.id}
                          x={20 + 10 * i + 1}
                          y={192 - h}
                          width={8}
                          height={h}
                          rx={1.5}
                          className={flash.slow ? "fill-rose" : "fill-cool"}
                          initial={{ opacity: 0.9 }}
                          animate={{ opacity: 0 }}
                          transition={{ duration: 0.6, ease: EASE_OUT }}
                        />
                      ) : null}
                    </AnimatePresence>
                  </g>
                );
              })}
              <line
                x1={20}
                x2={460}
                y1={192.5}
                y2={192.5}
                className="stroke-hairline"
                strokeWidth={1}
              />
              {markers.map((m) => (
                <g key={m.key}>
                  <line
                    x1={m.x}
                    x2={m.x}
                    y1={m.y + 6}
                    y2={192}
                    className={m.line}
                    strokeWidth={1.5}
                    strokeDasharray={m.dash}
                  />
                  <text
                    x={Math.min(454, Math.max(26, m.x))}
                    y={m.y}
                    textAnchor="middle"
                    className={cn("text-[10px] font-medium", m.text)}
                  >
                    {m.label}
                  </text>
                </g>
              ))}
              <AnimatePresence>
                {drops.map((d) => {
                  const h = barHeight(dist.bins[d.bin].count);
                  return (
                    <motion.rect
                      key={d.id}
                      x={20 + 10 * d.bin + 1.5}
                      width={7}
                      height={7}
                      rx={2}
                      className={d.slow ? "fill-rose" : "fill-cool"}
                      initial={{ y: 62, opacity: 0 }}
                      animate={{ y: 192 - h - 7, opacity: 1 }}
                      exit={{
                        opacity: 0,
                        transition: { duration: 0.15, ease: EASE_OUT },
                      }}
                      transition={{
                        y: { duration: 0.55, ease: [0.55, 0, 1, 0.45] },
                        opacity: { duration: 0.1, ease: EASE_OUT },
                      }}
                      onAnimationComplete={() => {
                        if (seenRef.current.has(d.id)) return;
                        seenRef.current.add(d.id);
                        setDrops((prev) => prev.filter((item) => item.id !== d.id));
                        setFlashes((prev) => ({
                          ...prev,
                          [d.bin]: { id: d.id, slow: d.slow },
                        }));
                        setCounts((prev) => ({
                          p90: prev.p90 + (d.tail ? 1 : 0),
                          p99: prev.p99 + (d.slow ? 1 : 0),
                          total: prev.total + 1,
                        }));
                      }}
                    />
                  );
                })}
              </AnimatePresence>
              {[0, 11, 22, 33].map((idx) => (
                <text
                  key={idx}
                  x={20 + 10 * idx + 5}
                  y={208}
                  textAnchor="middle"
                  className="num fill-muted-foreground text-[10px]"
                >
                  {dist.bins[idx].ms}ms
                </text>
              ))}
            </svg>
          </StageCard>
        </Stage>

        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {stats.map((s) => (
            <StatTile key={s.label} label={s.label} tone={s.tone} note={s.note}>
              <AnimatedNumber value={s.value} />
              <span className="text-muted-foreground text-xs">ms</span>
            </StatTile>
          ))}
        </div>
      </div>

      <Adjust>
        <ElasticSlider
          label="Typical response"
          value={median}
          onValueChange={(next) => {
            if (next !== median) {
              setMedian(next);
              resetDistribution();
            }
          }}
          min={80}
          max={800}
          step={10}
          formatValue={(v) => `${v}ms median`}
        />
        <div>
          <ElasticSlider
            label="Tail weight"
            value={tailWeight}
            onValueChange={(next) => {
              if (next !== tailWeight) {
                setTailWeight(next);
                resetDistribution();
              }
            }}
            min={0.05}
            max={0.85}
            step={0.05}
            formatValue={(v) => v.toFixed(2)}
          />
          <p className="text-muted-foreground mt-1.5 text-xs">
            P99 is{" "}
            <span className="num text-rose">
              {(dist.p99 / dist.p50).toFixed(1)}×
            </span>{" "}
            the median
          </p>
        </div>
      </Adjust>
    </Figure>
  );
}
