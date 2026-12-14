"use client";

import * as React from "react";
import { motion, useTransform } from "motion/react";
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
  useStageClock,
  useStageInterval,
} from "@/components/book/stage";
import { Swap } from "@/components/book/swap";
import { cn } from "@/lib/utils";

function demandCurve(hour: number) {
  return (
    1 +
    6 * Math.max(0, Math.sin(((hour - 6) / 24) * Math.PI * 2)) +
    (hour > 13 && hour < 16 ? 14 * Math.exp(-(2 * (hour - 14) ** 2)) : 0)
  );
}

export function Autoscaling() {
  const [minRep, setMinRep] = React.useState(1);
  const [maxRep, setMaxRep] = React.useState(18);
  const [coldMin, setColdMin] = React.useState(2);
  const [cooldownMin, setCooldownMin] = React.useState(10);

  const stageRef = React.useRef<HTMLDivElement>(null);
  const active = useStageActive(stageRef);
  const [tickIdx, setTickIdx] = React.useState(0);

  const { data, queued, idleReplicaHours, worstGap } = React.useMemo(() => {
    const coldSteps = coldMin / 2;
    const coolSteps = Math.max(1, cooldownMin / 2);
    let cap = minRep;
    let idleSince: number | null = null;
    let booting: number[] = [];
    let qHours = 0;
    let iHours = 0;
    let maxGap = 0;
    const rows: Array<{
      hour: number;
      demand: number;
      capacity: number;
      starting: number;
    }> = [];

    for (let step = 0; step < 720; step += 1) {
      const hour = (step / 720) * 24;
      const demand = Math.min(maxRep, Math.ceil(demandCurve(hour)));
      const ready = booting.filter((t) => t <= step).length;
      if (ready > 0) {
        cap = Math.min(maxRep, cap + ready);
        booting = booting.filter((t) => t > step);
      }
      if (demand > cap + booting.length) {
        const needed = demand - cap - booting.length;
        for (let k = 0; k < needed; k += 1) {
          booting.push(step + coldSteps);
        }
        idleSince = null;
      } else if (demand < cap) {
        if (idleSince === null) idleSince = step;
        if (step - idleSince >= coolSteps) {
          cap = Math.max(minRep, cap - 1);
          idleSince = step;
        }
      } else {
        idleSince = null;
      }

      const gap = Math.max(0, demand - cap);
      qHours += (2 / 60) * gap;
      iHours += (2 / 60) * Math.max(0, cap - demand);
      maxGap = Math.max(maxGap, gap);
      rows.push({
        hour: Number(hour.toFixed(1)),
        demand,
        capacity: cap,
        starting: booting.length,
      });
    }

    return {
      data: rows,
      queued: qHours,
      idleReplicaHours: iHours,
      worstGap: maxGap,
    };
  }, [minRep, maxRep, coldMin, cooldownMin]);

  const healthy = queued < 1.5;

  const { demandPath, capacityPath, gapPath, restIndex } = React.useMemo(() => {
    const xAt = (i: number) => 14 + (i / (data.length - 1)) * 452;
    const yAt = (v: number) => 120 - (v / 24) * 94;
    let dPath = `M ${xAt(0)} ${yAt(0)}`;
    let cPath = "";
    let gPath = "";
    let bestIdx = 0;
    let bestScore = -1;

    data.forEach((pt, i) => {
      dPath += ` L ${xAt(i)} ${yAt(pt.demand)}`;
      cPath += `${i ? " L" : "M"} ${xAt(i)} ${yAt(pt.capacity)}`;
      const diff = pt.demand - pt.capacity;
      if (diff > 0) {
        gPath += ` M ${xAt(i)} ${yAt(pt.capacity)} V ${yAt(pt.demand)} H ${xAt(
          i + 1
        )} V ${yAt(pt.capacity)} Z`;
      }
      const score = 100 * Math.max(0, diff) + pt.demand;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    });
    dPath += ` L ${xAt(data.length - 1)} ${yAt(0)} Z`;

    return {
      demandPath: dPath,
      capacityPath: cPath,
      gapPath: gPath,
      restIndex: bestIdx,
    };
  }, [data]);

  const clock = useStageClock(active);
  const maxIdx = data.length - 1;
  const cursorIdx = useTransform(clock, (sec) =>
    active ? Math.min(((1000 * sec * 4) / 120) % data.length, maxIdx) : restIndex
  );
  const cursorX = useTransform(cursorIdx, (i) => 14 + (i / maxIdx) * 452);
  const labelX = useTransform(cursorX, (x) => Math.min(Math.max(x, 30), 450));

  useStageInterval(active, 120, () => setTickIdx(Math.floor(cursorIdx.get())));

  const shownIdx = active ? tickIdx : restIndex;
  const point = data[shownIdx];
  const serving = Math.min(point.capacity, point.demand);
  const queuedNow = Math.max(0, point.demand - point.capacity);
  const totalMins = 2 * shownIdx;
  const clockText = `${Math.floor(totalMins / 60)}:${String(
    totalMins % 60
  ).padStart(2, "0")}`;

  return (
    <Figure
      id="7.4"
      label="Autoscaling across a spiky day"
      provenance="illustrative"
      caption="The gap between the two lines is queued requests. Cold start time decides how wide it gets: push it up and no scaling policy can keep the fleet ahead of a spike, which is why cold starts get their own section."
    >
      <div className="p-4 sm:p-5">
        <Stage ref={stageRef} className="p-3 sm:p-4">
          <StageCard>
            <StageBar>
              <div className="flex items-center gap-2">
                <span className="font-medium">Fleet over a day</span>
                <TonePill tone={healthy ? "signal" : "rose"}>
                  {healthy ? "Keeping up" : "Falling behind"}
                </TonePill>
              </div>
              <span className="text-muted-foreground flex items-center gap-3 max-sm:hidden">
                <span className="flex items-center gap-1.5">
                  <span className="bg-cool size-1.5 rounded-full" />
                  Demand
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="bg-signal size-1.5 rounded-full" />
                  Capacity
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="bg-rose size-1.5 rounded-full" />
                  Queued
                </span>
              </span>
            </StageBar>
            <svg
              viewBox="0 0 480 146"
              className="mx-auto block h-auto w-full max-w-[640px] p-2"
              role="img"
              aria-label={`At ${clockText}, ${point.demand} replicas are needed and ${point.capacity} are running, with ${point.starting} starting and ${queuedNow} replicas of work queued.`}
            >
              <path
                d={demandPath}
                className="fill-cool/15 stroke-cool"
                strokeWidth={1.2}
              />
              <path d={gapPath} className="fill-rose/45" />
              <path
                d={capacityPath}
                fill="none"
                className="stroke-signal"
                strokeWidth={1.8}
              />
              <line
                x1={14}
                x2={466}
                y1={120}
                y2={120}
                className="stroke-hairline"
                strokeWidth={1}
              />
              <motion.line
                x1={0}
                x2={0}
                y1={20}
                y2={120}
                className="stroke-foreground/50"
                strokeWidth={1}
                style={{ x: cursorX }}
              />
              <motion.g style={{ x: labelX }}>
                <text
                  x={0}
                  y={17}
                  textAnchor="middle"
                  className="num fill-foreground text-[11px]"
                >
                  {clockText}
                </text>
              </motion.g>
              {[0, 6, 12, 18, 24].map((h) => (
                <text
                  key={h}
                  x={14 + (h / 24) * 452}
                  y={136}
                  textAnchor={h === 0 ? "start" : h === 24 ? "end" : "middle"}
                  className="num fill-muted-foreground text-[10px]"
                >
                  {h}:00
                </text>
              ))}
            </svg>
            <div
              className="border-hairline bg-hairline grid grid-cols-2 gap-px overflow-hidden rounded-b-lg border-t text-xs sm:grid-cols-4"
              aria-hidden="true"
            >
              {[
                { label: "Serving", value: serving, tone: "text-signal" },
                {
                  label: "Starting, cold start",
                  value: point.starting,
                  tone: "text-warn",
                },
                {
                  label: "Paid for and idle",
                  value: point.capacity - serving,
                  tone: "",
                },
                {
                  label: "Queued",
                  value: queuedNow,
                  tone: queuedNow > 0 ? "text-rose" : "",
                },
              ].map((cell) => (
                <div key={cell.label} className="bg-background px-3 py-2.5">
                  <div className="label-mono truncate">{cell.label}</div>
                  <div className={cn("num mt-1 text-sm", cell.tone)}>
                    {cell.value}
                  </div>
                </div>
              ))}
            </div>
          </StageCard>
        </Stage>

        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <StatTile
            label="Worst shortfall"
            tone={healthy ? "signal" : "warn"}
          >
            <AnimatedNumber
              value={worstGap}
              className={healthy ? "text-signal" : "text-warn"}
            />
            <span className="text-muted-foreground text-xs"> replicas</span>
          </StatTile>
          <StatTile label="Under-provisioned" tone="rose">
            <AnimatedNumber value={queued} decimals={1} />
            <span className="text-muted-foreground text-xs">
              {" "}
              replica-hours
            </span>
          </StatTile>
          <StatTile label="Paid for and idle">
            <AnimatedNumber value={idleReplicaHours} decimals={1} />
            <span className="text-muted-foreground text-xs">
              {" "}
              replica-hours
            </span>
          </StatTile>
        </div>

        <Swap
          active={healthy ? "healthy" : "behind"}
          className="mt-4 text-sm leading-relaxed"
          variants={{
            healthy: (
              <p>
                <span className="text-signal font-medium">Keeping up. </span>
                Capacity tracks demand closely enough that queueing stays
                negligible. The remaining cost is the idle time, which is the
                price of being ready.
              </p>
            ),
            behind: (
              <p>
                <span className="text-warn font-medium">
                  Falling behind on spikes.{" "}
                </span>
                At a {coldMin}-minute cold start the fleet cannot add replicas
                fast enough for the afternoon spike. Requests queue and p99
                latency goes with them. No scaling policy can react faster than
                the cold start allows.
              </p>
            ),
          }}
        />
      </div>

      <Adjust>
        <div>
          <ElasticSlider
            label="Cold start"
            value={coldMin}
            onValueChange={setColdMin}
            min={0.5}
            max={20}
            step={0.5}
            formatValue={(v) => `${v} min`}
          />
          <p className="text-muted-foreground mt-1.5 text-xs">
            to add a replica
          </p>
        </div>
        <div>
          <ElasticSlider
            label="Scale-down delay"
            value={cooldownMin}
            onValueChange={setCooldownMin}
            min={0}
            max={60}
            step={5}
            formatValue={(v) => `${v} min`}
          />
          <p className="text-muted-foreground mt-1.5 text-xs">
            before releasing an idle replica
          </p>
        </div>
        <ElasticSlider
          label="Min replicas"
          value={minRep}
          onValueChange={setMinRep}
          min={0}
          max={8}
          step={1}
          formatValue={(v) => (v === 0 ? "scale to zero" : `${v} always warm`)}
        />
        <ElasticSlider
          label="Max replicas"
          value={maxRep}
          onValueChange={setMaxRep}
          min={2}
          max={24}
          step={1}
          formatValue={(v) => `${v} ceiling`}
        />
      </Adjust>
    </Figure>
  );
}
