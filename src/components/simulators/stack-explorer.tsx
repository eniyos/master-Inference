"use client";

import * as React from "react";
import { motion } from "motion/react";
import {
  CheckIcon,
  CloudIcon,
  CpuIcon,
  TerminalBoxIcon,
  TimeIcon,
} from "@/components/icons";
import { Adjust, Figure } from "@/components/book/figure";
import {
  IconChip,
  Stage,
  StageCard,
  TonePill,
  useStageActive,
} from "@/components/book/stage";
import { Swap } from "@/components/book/swap";
import { Badge } from "@/components/ui/badge";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { EASE_CUBIC } from "@/lib/motion";
import { cn } from "@/lib/utils";

const LAYERS = [
  {
    id: "tooling",
    name: "Tooling",
    icon: TerminalBoxIcon,
    scope: "The surface engineers work through",
    owns: [
      "How a model gets deployed and rolled back",
      "What is configurable and what is decided for you",
      "Logs, traces, and metrics reaching the people on call",
    ],
    builtFrom: ["Deployment APIs", "Config schemas", "SDKs", "Dashboards"],
    failure:
      "Every deployment becomes a bespoke ticket for the one person who understands the cluster. Nothing is reproducible, and the team's throughput is capped by that person's calendar.",
  },
  {
    id: "infrastructure",
    name: "Infrastructure",
    icon: CloudIcon,
    scope: "Across instances, regions, and clouds",
    owns: [
      "Adding and removing replicas as traffic moves",
      "Finding GPU capacity wherever it exists",
      "Routing requests to the replica that can answer fastest",
    ],
    builtFrom: [
      "Kubernetes",
      "Autoscalers",
      "Load balancers",
      "Capacity pools",
    ],
    failure:
      "The service is fast until it is popular. Traffic doubles, replicas cannot be found in time, requests queue, and a perfectly optimized runtime times out anyway.",
  },
  {
    id: "runtime",
    name: "Runtime",
    icon: CpuIcon,
    scope: "One model, one instance",
    owns: [
      "How many requests share a forward pass",
      "Which kernels run and in what precision",
      "What gets cached between requests",
    ],
    builtFrom: ["CUDA", "PyTorch", "vLLM", "SGLang", "TensorRT-LLM"],
    failure:
      "You pay for more GPUs than the traffic needs, and no alert catches it, because nothing is failing: on every dashboard you have, overspend looks identical to health.",
  },
] as const;

const SKIP_OPTIONS = [
  { id: "none", label: "None" },
  { id: "tooling", label: "Tooling" },
  { id: "infrastructure", label: "Infrastructure" },
  { id: "runtime", label: "Runtime" },
] as const;

const loopTransition = (duration: number, delay = 0) => ({
  duration,
  delay,
  repeat: Infinity,
  ease: EASE_CUBIC,
});

function PreviewColumn({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="label-mono">{title}</div>
      <div className="mt-2 flex h-[4.5rem] flex-col justify-between">
        {children}
      </div>
    </div>
  );
}

const TOOLING_OK = ["Config validated", "Rolled out", "Metrics reporting"];
const TOOLING_FAIL = [
  "Ticket filed",
  "Waiting on one engineer",
  "Not reproducible",
];

function ToolingPreview({ ok, live }: { ok: boolean; live: boolean }) {
  return (
    <PreviewColumn title="Deployment">
      {(ok ? TOOLING_OK : TOOLING_FAIL).map((line, i) => (
        <div key={line} className="flex items-center gap-2 text-xs">
          {ok ? (
            <span className="border-hairline relative size-4 shrink-0 rounded-full border">
              <motion.span
                className="bg-signal text-background absolute -inset-px flex items-center justify-center rounded-full"
                initial={false}
                animate={
                  live
                    ? { opacity: [0, 0, 1, 1, 0], scale: [0.9, 0.9, 1, 1, 0.9] }
                    : { opacity: 1, scale: 1 }
                }
                transition={
                  live
                    ? {
                        ...loopTransition(3.6),
                        times: [0, 0.1 + 0.2 * i, 0.18 + 0.2 * i, 0.92, 1],
                      }
                    : { duration: 0.2 }
                }
              >
                <CheckIcon className="size-3" />
              </motion.span>
            </span>
          ) : (
            <TimeIcon className="text-rose size-4 shrink-0" />
          )}
          <span className={cn("truncate", !ok && "text-muted-foreground")}>
            {line}
          </span>
        </div>
      ))}
    </PreviewColumn>
  );
}

const REPLICA_PATHS = [
  [0.35, 0.8, 0.5, 0.35],
  [0.6, 0.3, 0.75, 0.6],
  [0.45, 0.65, 0.25, 0.45],
];

function InfraPreview({ ok, live }: { ok: boolean; live: boolean }) {
  return (
    <PreviewColumn title="Replicas">
      {REPLICA_PATHS.map((steps, i) => {
        const missing = !ok && i > 0;
        return (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span
              className={cn(
                "num w-4 shrink-0",
                missing && "text-muted-foreground"
              )}
            >
              {i + 1}
            </span>
            <span
              className={cn(
                "h-1.5 min-w-0 flex-1 overflow-hidden rounded-full",
                missing ? "border-hairline border border-dashed" : "bg-hairline"
              )}
            >
              {missing ? null : (
                <motion.span
                  className={cn(
                    "block size-full origin-left rounded-full",
                    ok ? "bg-cool" : "bg-rose"
                  )}
                  initial={false}
                  animate={{ scaleX: ok ? (live ? steps : steps[1]) : 1 }}
                  transition={
                    ok && live ? loopTransition(3.2, 0.3 * i) : { duration: 0.3 }
                  }
                />
              )}
            </span>
            <span
              className={cn(
                "w-16 shrink-0 text-right",
                ok || missing ? "text-muted-foreground" : "text-rose"
              )}
            >
              {ok ? "serving" : missing ? "not found" : "queueing"}
            </span>
          </div>
        );
      })}
    </PreviewColumn>
  );
}

function RuntimePreview({ ok, live }: { ok: boolean; live: boolean }) {
  return (
    <PreviewColumn title="Forward pass">
      <div className="grid grid-cols-4 gap-1">
        {[0, 1, 2, 3].map((slot) => {
          const idle = !ok && slot > 0;
          return (
            <span
              key={slot}
              className={cn(
                "relative h-5 overflow-hidden rounded-[4px] border",
                idle ? "border-hairline border-dashed" : "border-cool/45"
              )}
            >
              {idle ? null : (
                <motion.span
                  className="bg-cool/25 absolute inset-0"
                  initial={false}
                  animate={{ opacity: live ? [0.3, 1, 1, 0.3] : 1 }}
                  transition={
                    live
                      ? { ...loopTransition(2.4, 0.12 * slot), times: [0, 0.2, 0.8, 1] }
                      : { duration: 0.2 }
                  }
                />
              )}
            </span>
          );
        })}
      </div>
      <span className="bg-hairline block h-1.5 overflow-hidden rounded-full">
        <motion.span
          className="bg-cool block size-full origin-left rounded-full"
          initial={false}
          animate={{ scaleX: live ? [0, 1, 1, 0] : 1 }}
          transition={
            live
              ? { ...loopTransition(2.4), times: [0, 0.7, 0.9, 1] }
              : { duration: 0.2 }
          }
        />
      </span>
      <div className={cn("text-xs", ok ? "text-muted-foreground" : "text-rose")}>
        {ok ? "Four requests, one pass" : "One request, three slots idle"}
      </div>
    </PreviewColumn>
  );
}

function LayerPreview({
  id,
  ok,
  live,
}: {
  id: string;
  ok: boolean;
  live: boolean;
}) {
  if (id === "tooling") return <ToolingPreview ok={ok} live={live} />;
  if (id === "infrastructure") return <InfraPreview ok={ok} live={live} />;
  return <RuntimePreview ok={ok} live={live} />;
}

export function StackExplorer() {
  const [skipped, setSkipped] = React.useState("none");
  const stageRef = React.useRef<HTMLDivElement>(null);
  const active = useStageActive(stageRef);

  return (
    <Figure
      id="0.1"
      label="The three layers of an inference stack"
      caption="Each layer owns a different problem, and a team can be excellent at one while another quietly fails. The layers are ordered by distance from the hardware: the runtime sits closest to the GPU, the tooling closest to the engineer."
    >
      <div className="p-4 sm:p-5">
        <Stage ref={stageRef} className="p-3 sm:p-4">
          {LAYERS.map((layer, idx) => {
            const isSkipped = skipped === layer.id;
            const Icon = layer.icon;
            return (
              <div key={layer.id}>
                {idx > 0 ? (
                  <div
                    className="bg-hairline mx-auto h-3 w-px"
                    aria-hidden="true"
                  />
                ) : null}
                <StageCard
                  className={cn(
                    "grid overflow-hidden transition-colors duration-200 sm:grid-cols-[minmax(0,1fr)_15rem]",
                    isSkipped && "border-rose/50 border-dashed"
                  )}
                >
                  <div className="p-3 sm:p-4">
                    <div className="flex items-center gap-2">
                      <IconChip tone={isSkipped ? "rose" : "ink"}>
                        <Icon />
                      </IconChip>
                      <span className="num text-muted-foreground text-xs">
                        L{LAYERS.length - idx}
                      </span>
                      <span className="text-sm font-medium">
                        {layer.name}
                      </span>
                      <TonePill
                        tone={isSkipped ? "rose" : "signal"}
                        className="ml-auto"
                      >
                        {isSkipped ? "Skipped" : "Running"}
                      </TonePill>
                    </div>
                    <div
                      className={cn(
                        "transition-opacity duration-200",
                        isSkipped && "opacity-50"
                      )}
                    >
                      <p className="text-muted-foreground mt-2 text-sm">
                        {layer.scope}
                      </p>
                      <ul className="mt-2 flex flex-col gap-1 text-sm leading-snug">
                        {layer.owns.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {layer.builtFrom.map((tech) => (
                          <Badge key={tech} variant="outline">
                            {tech}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div
                    className="border-hairline bg-surface/60 flex flex-col justify-center border-t p-3 sm:border-t-0 sm:border-l sm:p-4"
                    aria-hidden="true"
                  >
                    <Swap
                      active={isSkipped ? "skipped" : "running"}
                      variants={{
                        running: (
                          <LayerPreview
                            id={layer.id}
                            ok
                            live={active && !isSkipped}
                          />
                        ),
                        skipped: (
                          <LayerPreview
                            id={layer.id}
                            ok={false}
                            live={active && isSkipped}
                          />
                        ),
                      }}
                    />
                  </div>
                </StageCard>
              </div>
            );
          })}
        </Stage>

        <Swap
          active={skipped}
          className="mt-4 text-sm leading-relaxed"
          variants={{
            none: (
              <p className="text-muted-foreground max-w-[64ch] text-pretty">
                All three layers doing their jobs. Skip one and watch what
                breaks: the other two keep running as if nothing were wrong.
              </p>
            ),
            ...Object.fromEntries(
              LAYERS.map((l) => [
                l.id,
                <p key={l.id} className="text-foreground max-w-[64ch] text-pretty">
                  <span className="text-rose font-medium">
                    Skip {l.name.toLowerCase()} and{" "}
                  </span>
                  {l.failure.charAt(0).toLowerCase() + l.failure.slice(1)}
                </p>,
              ])
            ),
          }}
        />
      </div>

      <Adjust>
        <div className="sm:col-span-2">
          <div className="label-mono mb-1.5">Skip a layer</div>
          <ToggleGroup
            variant="outline"
            size="sm"
            className="flex-wrap"
            aria-label="Skip a layer"
            value={[skipped]}
            onValueChange={(vals) => {
              const next = SKIP_OPTIONS.find((o) => o.id === vals[0])?.id;
              if (next) setSkipped(next);
            }}
          >
            {SKIP_OPTIONS.map((o) => (
              <ToggleGroupItem key={o.id} value={o.id}>
                {o.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      </Adjust>
    </Figure>
  );
}
