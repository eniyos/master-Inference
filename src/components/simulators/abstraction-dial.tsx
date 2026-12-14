"use client";

import * as React from "react";
import {
  CloudIcon,
  CpuIcon,
  LockIcon,
  NodesIcon,
  ServerIcon,
  SettingsIcon,
} from "@/components/icons";
import { ElasticSlider } from "@/components/book/elastic-slider";
import { Adjust, Figure } from "@/components/book/figure";
import { IconChip, Stage, StageBar, StageCard } from "@/components/book/stage";
import { Swap } from "@/components/book/swap";
import { cn } from "@/lib/utils";

const MODES = [
  {
    id: "api",
    name: "Model API",
    youGet:
      "A URL and a token. Somebody else picked the hardware, the engine, the batch size, and the quantization.",
    youGiveUp:
      "Nearly all of it. You cannot fix a latency problem that originates below your API call, and you cannot deploy a model nobody else is hosting.",
    suits: "Getting a product in front of users before optimizing anything.",
  },
  {
    id: "managed",
    name: "Managed deployment",
    youGet:
      "Weights in, autoscaled endpoint out. Engine choice and a handful of serving knobs are yours; the cluster underneath is not.",
    youGiveUp:
      "Kernel-level control and the ability to do anything unusual with scheduling or routing.",
    suits:
      "Teams serving open or fine-tuned models who would rather ship features than run Kubernetes.",
  },
  {
    id: "framework",
    name: "Serving framework",
    youGet:
      "vLLM or SGLang configured by you, running in your containers, on infrastructure you operate.",
    youGiveUp:
      "Operational time. Autoscaling, capacity, rollout, and observability are now yours to build and keep working.",
    suits:
      "Teams with a real inference workload and at least one engineer who wants to own it.",
  },
  {
    id: "custom",
    name: "Custom runtime",
    youGet:
      "Your own kernels, your own scheduler, your own cache. Everything is tunable because you wrote it.",
    youGiveUp:
      "Time, and a lot of it. This is a multi-engineer commitment that only pays back at scale or at the edge of what published engines support.",
    suits:
      "Frontier labs, and teams whose model or modality nothing off the shelf serves well.",
  },
] as const;

const LAYERS = [
  { name: "Your product", icon: NodesIcon },
  { name: "Engine and serving knobs", icon: SettingsIcon },
  { name: "Cluster: autoscaling, capacity, rollout", icon: CloudIcon },
  { name: "Kernels, scheduler, cache", icon: CpuIcon },
  { name: "Rented GPUs", icon: ServerIcon },
] as const;

const METER_COLORS = {
  signal: "bg-signal",
  warn: "bg-warn",
} as const;

function LevelBar({
  label,
  tone,
  level,
}: {
  label: string;
  tone: "signal" | "warn";
  level: number;
}) {
  return (
    <div>
      <div className="label-mono">{label}</div>
      <div className="mt-1.5 grid grid-cols-4 gap-1">
        {[1, 2, 3, 4].map((step) => (
          <span
            key={step}
            className={cn(
              "h-1.5 rounded-full transition-colors duration-200",
              step <= level ? METER_COLORS[tone] : "bg-hairline"
            )}
          />
        ))}
      </div>
    </div>
  );
}

export function AbstractionDial() {
  const [raw, setRaw] = React.useState(1);
  const idx = Math.min(3, Math.max(0, Math.round(raw) - 1));
  const mode = MODES[idx];

  return (
    <Figure
      label="How much of the stack do you want to own?"
      caption="Control and productivity trade against each other along one axis. Each step down buys the ability to tune deeper layers and costs the engineering time to run them. Take as much abstraction as your requirements allow, and give up productivity only where something you need demands the control."
    >
      <div className="p-4 sm:p-5">
        <Stage className="p-3 sm:p-4">
          <StageCard
            role="img"
            aria-label={`${mode.name}: you own ${idx + 1} of 4 layers above the rented GPUs. The rest is handed off, and you cannot see in or tune it.`}
          >
            <StageBar>
              <span className="font-medium">Who owns each layer</span>
              <span className="text-muted-foreground">
                <span className="num text-foreground">{idx + 1}</span> of{" "}
                <span className="num">4</span> yours
              </span>
            </StageBar>
            <div aria-hidden="true">
              {LAYERS.map((layer, i) => {
                const owned = i <= idx;
                const Icon = layer.icon;
                return (
                  <div
                    key={layer.name}
                    className={cn(
                      "border-hairline flex h-11 items-center gap-2.5 px-3 transition-colors duration-200",
                      i > 0 && "border-t",
                      !owned && "bg-surface/70"
                    )}
                  >
                    <IconChip
                      tone={owned ? "signal" : "ink"}
                      className="transition-colors duration-200"
                    >
                      <Icon />
                    </IconChip>
                    <span
                      className={cn(
                        "min-w-0 flex-1 truncate text-sm transition-colors duration-200",
                        !owned && "text-muted-foreground"
                      )}
                    >
                      {layer.name}
                    </span>
                    <span
                      className={cn(
                        "flex shrink-0 items-center gap-1 text-xs transition-colors duration-200",
                        owned
                          ? "text-signal font-medium"
                          : "text-muted-foreground"
                      )}
                    >
                      {owned ? null : <LockIcon className="size-3.5" />}
                      {owned ? "You" : "Handed off"}
                    </span>
                  </div>
                );
              })}
              <div className="border-hairline bg-surface/60 grid grid-cols-2 gap-4 rounded-b-lg border-t px-3 py-3">
                <LevelBar label="Control" tone="signal" level={idx + 1} />
                <LevelBar
                  label="Engineering time"
                  tone="warn"
                  level={idx + 1}
                />
              </div>
            </div>
          </StageCard>
        </Stage>

        <Swap
          active={mode.id}
          className="mt-4"
          variants={Object.fromEntries(
            MODES.map((m, i) => [
              m.id,
              <div key={m.id}>
                <div className="flex items-baseline gap-3">
                  <span className="num text-muted-foreground text-xs">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="font-medium">{m.name}</span>
                </div>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <div>
                    <div className="label-mono text-signal mb-1">You get</div>
                    <p className="text-foreground text-sm leading-relaxed text-pretty">
                      {m.youGet}
                    </p>
                  </div>
                  <div>
                    <div className="label-mono text-warn mb-1">
                      You give up
                    </div>
                    <p className="text-foreground text-sm leading-relaxed text-pretty">
                      {m.youGiveUp}
                    </p>
                  </div>
                </div>
                <p className="text-muted-foreground mt-3 text-sm">
                  <span className="label-mono mr-2">Suits</span>
                  {m.suits}
                </p>
              </div>,
            ])
          )}
        />
      </div>

      <Adjust>
        <div className="sm:col-span-2">
          <ElasticSlider
            label="How much you own"
            value={raw}
            onValueChange={setRaw}
            min={1}
            max={4}
            step={1}
            formatValue={(v) =>
              MODES[Math.min(3, Math.max(0, Math.round(v) - 1))].name
            }
          />
          <div className="text-muted-foreground mt-1.5 flex justify-between text-xs">
            <span>Hand it off</span>
            <span className="text-signal">Own every layer</span>
          </div>
        </div>
      </Adjust>
    </Figure>
  );
}
