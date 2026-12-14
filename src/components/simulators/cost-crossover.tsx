"use client";

import * as React from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useTransform,
} from "motion/react";
import { AnimatedNumber } from "@/components/book/animated-number";
import { ElasticSlider } from "@/components/book/elastic-slider";
import { Adjust, Figure } from "@/components/book/figure";
import {
  MeterBar,
  Stage,
  StageBar,
  StageCard,
  StatTile,
  useReducedMotion,
  useStageActive,
  useStageClock,
} from "@/components/book/stage";
import { Swap } from "@/components/book/swap";
import { EASE_OUT } from "@/lib/motion";
import { cn } from "@/lib/utils";

function CellStat({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-background px-3 py-2.5">
      <div className="label-mono">{label}</div>
      <div className={cn("num mt-1 text-sm", className)}>{children}</div>
    </div>
  );
}

const formatDollars = (n: number) =>
  n >= 1000 ? `$${Math.round(n / 1000)}k` : `$${Math.round(n)}`;

interface CostRow {
  billions: number;
  shared: number;
  dedicated: number;
  gpus: number;
}

function CostChart({
  rows,
  crossoverB,
  at,
  utilization,
}: {
  rows: CostRow[];
  crossoverB?: number;
  at: (b: number) => { shared: number; dedicated: number; gpus: number };
  utilization: number;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const active = useStageActive(ref);
  const reduced = useReducedMotion();
  const clock = useStageClock(active);
  const clipId = React.useId();

  const maxB = rows[rows.length - 1].billions;
  const maxCost =
    1.05 * Math.max(...rows.map((r) => Math.max(r.shared, r.dedicated)));
  const xAt = (b: number) => 58 + (b / maxB) * 408;
  const yAt = (cost: number) => 148 - (cost / maxCost) * 126;
  const progressFn = (sec: number) => (reduced ? 1 : Math.min(1, (sec % 6.8) / 5));

  const [, setStateKey] = React.useState("");
  useMotionValueEvent(clock, "change", (sec) => {
    const b = progressFn(sec) * maxB;
    setStateKey(`${at(b).gpus}:${crossoverB !== undefined && b >= crossoverB}`);
  });

  const prog = useTransform(clock, progressFn);
  const currentB = useTransform(prog, (p) => p * maxB);
  const cx = useTransform(currentB, xAt);
  const clipScaleX = useTransform(cx, (x) => x / 466);
  const sharedY = useTransform(currentB, (b) => yAt(at(b).shared));
  const dedicatedY = useTransform(currentB, (b) => yAt(at(b).dedicated));
  const bText = useTransform(currentB, (b) => `${b.toFixed(1)}B`);
  const sharedText = useTransform(currentB, (b) => formatDollars(at(b).shared));
  const dedicatedText = useTransform(currentB, (b) =>
    formatDollars(at(b).dedicated)
  );
  const loopOpacity = useTransform(clock, (sec) => {
    if (reduced) return 1;
    const m = sec % 6.8;
    return Math.max(
      0,
      Math.min(1, sec < 6.8 ? 1 : m / 0.25, (6.8 - m) / 0.4)
    );
  });
  const cursorOpacity = useTransform(
    [prog, loopOpacity],
    ([p, o]: number[]) => (p < 1 ? o : 0)
  );

  const curB = progressFn(clock.get()) * maxB;
  const curAt = at(curB);
  const hitCrossover = crossoverB !== undefined && curB >= crossoverB;

  const sharedPath = `M ${xAt(0)} ${yAt(0)} L ${xAt(maxB)} ${yAt(
    rows[rows.length - 1].shared
  )}`;
  const dedicatedPath = rows
    .map((r, i) =>
      i === 0
        ? `M ${xAt(r.billions)} ${yAt(r.dedicated)}`
        : `H ${xAt(r.billions)} V ${yAt(r.dedicated)}`
    )
    .join(" ");

  return (
    <Stage ref={ref} className="p-3 sm:p-4">
      <StageCard>
        <StageBar>
          <span className="font-medium">Monthly cost by volume</span>
          <span className="text-muted-foreground flex items-center gap-3">
            <span className="flex items-center gap-1.5">
              <span className="bg-cool size-1.5 rounded-full" />
              Shared API
            </span>
            <span className="flex items-center gap-1.5">
              <span className="bg-warn size-1.5 rounded-full" />
              Dedicated GPUs
            </span>
          </span>
        </StageBar>
        <svg
          viewBox="0 0 480 170"
          className="mx-auto block h-auto w-full max-w-[640px] p-2"
          role="img"
          aria-label={
            crossoverB
              ? `Shared cost rises linearly with volume while dedicated cost steps up one GPU at a time. They cross near ${crossoverB.toFixed(
                  1
                )} billion tokens a month.`
              : "Shared cost rises linearly with volume while dedicated cost steps up one GPU at a time. They do not cross in the range shown."
          }
        >
          <defs>
            <clipPath id={clipId}>
              <motion.rect
                x={0}
                y={0}
                width={466}
                height={152}
                style={{ scaleX: clipScaleX, originX: 0 }}
              />
            </clipPath>
          </defs>
          {[1 / 3, 2 / 3, 1].map((t) => (
            <g key={t}>
              <line
                x1={58}
                x2={466}
                y1={yAt(maxCost * t * 0.95)}
                y2={yAt(maxCost * t * 0.95)}
                className="stroke-hairline"
                strokeWidth={1}
              />
              <text
                x={50}
                y={yAt(maxCost * t * 0.95) + 3.5}
                textAnchor="end"
                className="num fill-muted-foreground text-[10px]"
              >
                {formatDollars(maxCost * t * 0.95)}
              </text>
            </g>
          ))}
          <line
            x1={58}
            x2={466}
            y1={148}
            y2={148}
            className="stroke-hairline"
            strokeWidth={1}
          />
          {[0, 0.5, 1].map((t) => (
            <text
              key={t}
              x={xAt(maxB * t)}
              y={163}
              textAnchor={t === 0 ? "start" : t === 1 ? "end" : "middle"}
              className="num fill-muted-foreground text-[10px]"
            >
              {Number((maxB * t).toFixed(1))}B
            </text>
          ))}
          <path
            d={sharedPath}
            className="stroke-cool"
            strokeWidth={2}
            fill="none"
            opacity={0.25}
          />
          <path
            d={dedicatedPath}
            className="stroke-warn"
            strokeWidth={2}
            fill="none"
            opacity={0.25}
          />
          <motion.g
            clipPath={`url(#${clipId})`}
            style={{ opacity: loopOpacity }}
          >
            <path
              d={sharedPath}
              className="stroke-cool"
              strokeWidth={2}
              fill="none"
            />
            <path
              d={dedicatedPath}
              className="stroke-warn"
              strokeWidth={2}
              fill="none"
            />
          </motion.g>
          {crossoverB !== undefined ? (
            <g>
              <line
                x1={xAt(crossoverB)}
                x2={xAt(crossoverB)}
                y1={22}
                y2={148}
                className="stroke-foreground"
                strokeWidth={1}
                strokeDasharray="3 3"
                opacity={hitCrossover ? 0.7 : 0.25}
              />
              <AnimatePresence>
                {hitCrossover ? (
                  <motion.g
                    key="crossover"
                    initial={reduced ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3, ease: EASE_OUT }}
                  >
                    <motion.g
                      style={{
                        transformBox: "fill-box",
                        originX: "50%",
                        originY: "50%",
                      }}
                      initial={reduced ? false : { scale: 14 / 6 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.45, ease: EASE_OUT }}
                    >
                      <circle
                        cx={xAt(crossoverB)}
                        cy={yAt(at(crossoverB).dedicated)}
                        r={6}
                        className="fill-surface stroke-signal"
                        strokeWidth={2}
                        vectorEffect="non-scaling-stroke"
                      />
                    </motion.g>
                    <text
                      x={Math.min(436, xAt(crossoverB) + 8)}
                      y={16}
                      className="fill-signal text-[11px] font-medium"
                    >
                      crossover
                    </text>
                  </motion.g>
                ) : null}
              </AnimatePresence>
            </g>
          ) : null}
          <motion.line
            x1={0}
            x2={0}
            y1={22}
            y2={148}
            className="stroke-foreground/40"
            strokeWidth={1}
            style={{ x: cx, opacity: cursorOpacity }}
          />
          <motion.circle
            r={3.5}
            className="fill-cool"
            style={{ x: cx, y: sharedY, opacity: loopOpacity }}
          />
          <motion.circle
            r={3.5}
            className="fill-warn"
            style={{ x: cx, y: dedicatedY, opacity: loopOpacity }}
          />
        </svg>
        <div className="border-hairline bg-hairline grid grid-cols-2 gap-px overflow-hidden rounded-b-lg border-t text-xs sm:grid-cols-4">
          <CellStat label="Tokens a month">
            <motion.span>{bText}</motion.span>
          </CellStat>
          <CellStat label="Shared" className="text-cool">
            <motion.span>{sharedText}</motion.span>
          </CellStat>
          <CellStat label="Dedicated" className="text-warn">
            <motion.span>{dedicatedText}</motion.span>
          </CellStat>
          <CellStat label="GPUs billed in full">
            {curAt.gpus}
            <MeterBar
              value={utilization}
              tone="warn"
              className="ml-2 inline-block w-10 align-middle"
            />
          </CellStat>
        </div>
      </StageCard>
    </Stage>
  );
}

export function CostCrossover() {
  const [apiPrice, setApiPrice] = React.useState(0.6);
  const [gpuRate, setGpuRate] = React.useState(2.4);
  const [tpsPerGpu, setTpsPerGpu] = React.useState(2200);
  const [utilization, setUtilization] = React.useState(0.35);

  const { data, crossoverB, gpuMonthly, capacityB, at } = React.useMemo(() => {
    const capB = (3600 * tpsPerGpu * 730 * utilization) / 1e9;
    const gpuMo = 730 * gpuRate;
    const rangeB = Math.max(6 * capB, 20);
    const calc = (b: number) => {
      const gpus = Math.max(1, Math.ceil(b / capB));
      return { shared: 1000 * b * apiPrice, dedicated: gpus * gpuMo, gpus };
    };
    const rows: CostRow[] = Array.from({ length: 61 }, (_, idx) => {
      const billions = (rangeB / 60) * idx;
      const { shared, dedicated, gpus } = calc(billions);
      return {
        billions: Number(billions.toFixed(2)),
        shared,
        dedicated,
        gpus,
      };
    });
    const cross = rows.find((r) => r.shared >= r.dedicated && r.billions > 0);
    return {
      data: rows,
      crossoverB: cross?.billions,
      gpuMonthly: gpuMo,
      capacityB: capB,
      at: calc,
    };
  }, [apiPrice, gpuRate, tpsPerGpu, utilization]);

  return (
    <Figure
      label="When per-token billing stops being the cheap option"
      provenance="illustrative"
      caption="Shared endpoints cost nothing at zero and scale linearly. Dedicated GPUs are a step function: flat until you saturate a card, then another card. Drop utilization to what your traffic really looks like overnight and the crossover moves a long way right."
    >
      <div className="p-4 sm:p-5">
        <CostChart
          rows={data}
          crossoverB={crossoverB}
          at={at}
          utilization={utilization}
        />
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <StatTile
            label="Crossover"
            tone="signal"
            note={
              <Swap
                active={crossoverB ? "hit" : "none"}
                variants={{
                  hit: "tokens per month",
                  none: "at this utilization the API stays cheaper at every volume shown",
                }}
              />
            }
          >
            {crossoverB ? (
              <span className="text-signal">
                <AnimatedNumber value={crossoverB} decimals={1} />B
              </span>
            ) : (
              <span className="text-muted-foreground">none</span>
            )}
          </StatTile>
          <StatTile
            label="One GPU serves"
            note={
              <>
                tokens per month at{" "}
                <span className="num">{Math.round(100 * utilization)}%</span>{" "}
                utilization
              </>
            }
          >
            <AnimatedNumber value={capacityB} decimals={1} />B
          </StatTile>
          <StatTile
            label="Cost floor"
            tone="warn"
            note="per month, per GPU, used or not"
          >
            $
            <AnimatedNumber
              value={gpuMonthly}
              format={(v) => Math.round(v).toLocaleString()}
            />
          </StatTile>
        </div>
      </div>

      <Adjust>
        <ElasticSlider
          label="Shared API price"
          value={apiPrice}
          onValueChange={setApiPrice}
          min={0.1}
          max={5}
          step={0.1}
          formatValue={(v) => `$${v.toFixed(2)} / M`}
        />
        <ElasticSlider
          label="GPU hourly rate"
          value={gpuRate}
          onValueChange={setGpuRate}
          min={0.5}
          max={12}
          step={0.1}
          formatValue={(v) => `$${v.toFixed(2)} / hour`}
        />
        <ElasticSlider
          label="Throughput per GPU"
          value={tpsPerGpu}
          onValueChange={setTpsPerGpu}
          min={200}
          max={8000}
          step={100}
          formatValue={(v) => `${v.toLocaleString()} tok/s`}
        />
        <div>
          <ElasticSlider
            label="Utilization"
            value={utilization}
            onValueChange={setUtilization}
            min={0.05}
            max={1}
            step={0.05}
            formatValue={(v) => `${Math.round(100 * v)}%`}
          />
          <p className="text-muted-foreground mt-1.5 text-xs">
            of the month with work queued
          </p>
        </div>
      </Adjust>
    </Figure>
  );
}
