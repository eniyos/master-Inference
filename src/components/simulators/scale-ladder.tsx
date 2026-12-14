"use client";

import * as React from "react";
import { Adjust, Figure } from "@/components/book/figure";
import {
  MeterBar,
  Stage,
  StageBar,
  StageCard,
  TonePill,
  useStageActive,
  useStageInterval,
  type Tone,
} from "@/components/book/stage";
import { Swap } from "@/components/book/swap";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

const STAGES = [
  {
    scale: "1 GPU",
    label: "One box",
    problem: "Runtime performance",
    detail:
      "Everything that matters happens inside a single instance. Batch size, cache configuration, precision, kernel selection. Nobody is paging you; you are just deciding how much of the GPU you are willing to waste.",
    looksLike: "Tuning an engine config and re-running a benchmark.",
  },
  {
    scale: "~10 GPUs",
    label: "A few replicas",
    problem: "Autoscaling",
    detail:
      "Traffic now varies more than one instance can absorb. The questions become when to add a replica, how fast it can be ready, and what happens to requests arriving during the gap. Cold starts stop being a curiosity and start being the p99.",
    looksLike: "Arguing about scale-up thresholds and container image size.",
  },
  {
    scale: "~100s",
    label: "A fleet",
    problem: "Capacity",
    detail:
      "You cannot get the GPUs. Not because of budget, but because the region is out. Workloads spread across regions and cloud providers because that is where the hardware physically is, and reservations become a procurement exercise rather than an API call.",
    looksLike: "Talking to three vendors about H100 availability in Q3.",
  },
  {
    scale: "1,000+",
    label: "Multi-cloud",
    problem: "Fragmentation",
    detail:
      "Capacity exists but it is stranded. One cluster queues requests while another sits idle two regions away, and neither knows about the other. The remaining win is treating every GPU you rent, anywhere, as one pool.",
    looksLike:
      "Building the routing layer that makes four clusters behave like one.",
  },
] as const;

interface StageView {
  note: string;
  lines: Array<{ name: string; value: number; tone: Tone; status: string }>;
}

const VIEWS: StageView[][] = [
  [
    {
      note: "One instance, tuned from the inside. Idle cores are the waste.",
      lines: [
        { name: "In use", value: 0.75, tone: "warn", status: "busy" },
        { name: "Idle", value: 0.25, tone: "rose", status: "wasted" },
      ],
    },
    {
      note: "One instance, tuned from the inside. Idle cores are the waste.",
      lines: [
        { name: "In use", value: 0.9, tone: "warn", status: "busy" },
        { name: "Idle", value: 0.1, tone: "rose", status: "wasted" },
      ],
    },
  ],
  [
    {
      note: "Traffic rises. Requests arriving during the gap wait.",
      lines: [
        { name: "Replica 1", value: 1, tone: "warn", status: "full" },
        { name: "Replica 2", value: 1, tone: "warn", status: "full" },
        { name: "Replica 3", value: 0.2, tone: "ink", status: "starting" },
      ],
    },
    {
      note: "The new replica is ready and takes its share.",
      lines: [
        { name: "Replica 1", value: 0.7, tone: "signal", status: "ready" },
        { name: "Replica 2", value: 0.7, tone: "signal", status: "ready" },
        { name: "Replica 3", value: 0.6, tone: "signal", status: "ready" },
      ],
    },
  ],
  [
    {
      note: "The region you asked for is out.",
      lines: [
        { name: "Region A", value: 1, tone: "rose", status: "sold out" },
        { name: "Region B", value: 1, tone: "rose", status: "sold out" },
        { name: "Region C", value: 0.35, tone: "ink", status: "available" },
      ],
    },
    {
      note: "A reservation goes wherever the hardware is.",
      lines: [
        { name: "Region A", value: 1, tone: "rose", status: "sold out" },
        { name: "Region B", value: 1, tone: "rose", status: "sold out" },
        { name: "Region C", value: 0.8, tone: "signal", status: "reserved" },
      ],
    },
  ],
  [
    {
      note: "One cluster queues while another sits idle.",
      lines: [
        { name: "Cluster 1", value: 1, tone: "rose", status: "queueing" },
        { name: "Cluster 2", value: 0.1, tone: "ink", status: "idle" },
        { name: "Cluster 3", value: 0.85, tone: "warn", status: "busy" },
        { name: "Cluster 4", value: 0.15, tone: "ink", status: "idle" },
      ],
    },
    {
      note: "Routed as one pool, the same GPUs carry the load.",
      lines: [
        { name: "Cluster 1", value: 0.55, tone: "signal", status: "one pool" },
        { name: "Cluster 2", value: 0.5, tone: "signal", status: "one pool" },
        { name: "Cluster 3", value: 0.55, tone: "signal", status: "one pool" },
        { name: "Cluster 4", value: 0.5, tone: "signal", status: "one pool" },
      ],
    },
  ],
];

const STATUS_TEXT: Record<Tone, string> = {
  signal: "text-signal",
  warn: "text-warn",
  cool: "text-cool",
  rose: "text-rose",
  ink: "text-muted-foreground",
};

function StagePreview({ view }: { view: StageView }) {
  return (
    <div className="flex h-36 flex-col justify-between">
      <div className="flex flex-col gap-2.5">
        {view.lines.map((line) => (
          <div key={line.name} className="flex items-center gap-3 text-xs">
            <span className="w-16 shrink-0 font-medium">{line.name}</span>
            <MeterBar value={line.value} tone={line.tone} className="h-2 flex-1" />
            <span
              className={cn(
                "w-16 shrink-0 text-right transition-colors duration-300",
                STATUS_TEXT[line.tone]
              )}
            >
              {line.status}
            </span>
          </div>
        ))}
      </div>
      <p className="text-muted-foreground text-xs leading-snug">{view.note}</p>
    </div>
  );
}

export function ScaleLadder() {
  const [selected, setSelected] = React.useState(0);
  const [phase, setPhase] = React.useState(0);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const active = useStageActive(stageRef);

  useStageInterval(active, 2600, () => setPhase((p) => 1 - p));

  return (
    <Figure
      label="What breaks next, by fleet size"
      provenance="illustrative"
      caption="Each stage has a different dominant problem, and solving one does not prepare you for the next. The work at the top of the ladder barely resembles the work at the bottom."
    >
      <div className="p-4 sm:p-5">
        <Stage ref={stageRef} className="p-3 sm:p-4">
          <StageCard>
            <StageBar>
              <div className="flex items-center gap-2">
                <span className="font-medium">Fleet</span>
                <TonePill tone="rose">{STAGES[selected].problem}</TonePill>
              </div>
              <span className="num text-muted-foreground">
                {STAGES[selected].scale}
              </span>
            </StageBar>
            <Swap
              active={String(selected)}
              className="p-3"
              variants={Object.fromEntries(
                VIEWS.map((pair, idx) => [
                  String(idx),
                  <StagePreview
                    key={idx}
                    view={pair[idx === selected ? phase : 0]}
                  />,
                ])
              )}
            />
          </StageCard>
        </Stage>

        <Swap
          active={String(selected)}
          className="mt-4"
          variants={Object.fromEntries(
            STAGES.map((st, idx) => [
              String(idx),
              <div key={st.label}>
                <div className="flex items-baseline gap-3">
                  <span className="num text-signal text-sm">{st.scale}</span>
                  <span className="label-mono">{st.label}</span>
                </div>
                <h4 className="mt-1 font-serif text-2xl leading-snug">
                  {st.problem}
                </h4>
                <p className="text-foreground mt-2 max-w-[62ch] text-sm leading-relaxed text-pretty">
                  {st.detail}
                </p>
                <p className="text-muted-foreground mt-2.5 text-sm italic">
                  In practice: {st.looksLike}
                </p>
              </div>,
            ])
          )}
        />
      </div>

      <Adjust>
        <div className="sm:col-span-2">
          <div className="label-mono mb-1.5">Fleet size</div>
          <ToggleGroup
            variant="outline"
            size="sm"
            className="flex-wrap"
            aria-label="Fleet size"
            value={[String(selected)]}
            onValueChange={(vals) => {
              if (vals[0] !== undefined) setSelected(Number(vals[0]));
            }}
          >
            {STAGES.map((st, idx) => (
              <ToggleGroupItem key={st.label} value={String(idx)}>
                <span className="num">{st.scale}</span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      </Adjust>
    </Figure>
  );
}
