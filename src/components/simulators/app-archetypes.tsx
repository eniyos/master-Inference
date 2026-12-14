"use client";

import * as React from "react";
import { Adjust, Figure } from "@/components/book/figure";
import { Stage, StageBar, StageCard } from "@/components/book/stage";
import { Swap } from "@/components/book/swap";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

const WAITERS = [
  { id: "nobody", label: "Nobody" },
  { id: "person", label: "A person" },
  { id: "conversation", label: "A conversation" },
] as const;

const SHAPES = [
  { id: "single", label: "One model call" },
  { id: "chain", label: "A chain of calls" },
  { id: "pile", label: "A pile of items" },
] as const;

const ARCHETYPES = [
  {
    id: "agents",
    name: "Agents",
    metric: "Total tokens per task",
    modality: "LLM",
  },
  {
    id: "chat",
    name: "Chat",
    metric: "Time to first token",
    modality: "LLM",
  },
  {
    id: "voice",
    name: "Voice",
    metric: "End-to-end latency",
    modality: "ASR + LLM + TTS",
  },
  {
    id: "media",
    name: "Media",
    metric: "Quality per second",
    modality: "Image generation",
  },
  {
    id: "search",
    name: "Search",
    metric: "Throughput, then latency",
    modality: "Embeddings",
  },
  {
    id: "completion",
    name: "Completion",
    metric: "Whole response inside a keystroke",
    modality: "Small LLM",
  },
  {
    id: "moderation",
    name: "Moderation",
    metric: "Cost per item",
    modality: "Classifier or small LLM",
  },
] as const;

const CELLS: Record<
  string,
  { matches: string[]; text: string }
> = {
  "nobody-single": {
    matches: ["moderation"],
    text: "Nobody is waiting and each item is one call. That is the Moderation shape (scanning user content for safety is the canonical case), and the number is cost per item. Enormous volume with no user watching is the purest throughput problem in the list, and the place where batching pays back most.",
  },
  "nobody-chain": {
    matches: ["agents"],
    text: "The Agents shape. A prospecting agent for a sales team fans one user action out into dozens of model calls, so the cost that matters is per completed task, not per request. And because tokens are not useful individually mid-task, latency is measured as total response time rather than TTFT.",
  },
  "nobody-pile": {
    matches: ["moderation", "search"],
    text: "Two products share this shape. Moderation has enormous volume, nobody waiting, and a fixed budget per item. Search's index-building half lives here too, an offline batch job that wants throughput, while its query half is online and wants latency, which is why the two usually deserve separate deployments.",
  },
  "person-single": {
    matches: ["completion", "media", "search"],
    text: "Three products share this shape, separated by what failure means. Completion (tab completion in an editor) fails when the response arrives late: streaming is useless, and it has to land before the developer types the next character. Media (virtual try-on for clothing) fails on quality: diffusion trades steps for fidelity directly, so the decision is how much quality a user will wait for. And Search answering a query wants latency, because its throughput work already happened offline.",
  },
  "person-chain": {
    matches: ["agents"],
    text: "An agent with a spectator. The work still bills per completed task, but total response time now has a budget, because someone is watching it think.",
  },
  "person-pile": {
    matches: ["search"],
    text: "A person watching a pile finish is Search's indexing half with an audience. Throughput still determines when the job finishes; the only user-facing addition is progress reporting.",
  },
  "conversation-single": {
    matches: ["chat"],
    text: "The Chat shape: front-line support with retrieval. Chat feels fast when it starts fast: users forgive a slow trickle far more readily than a long silence, which makes time to first token the number to defend and prefix caching the first optimization to reach for.",
  },
  "conversation-chain": {
    matches: ["voice"],
    text: "The Voice shape: real-time translation between languages. Three models in a row, speech in, text through, speech out, and the whole chain has to fit inside a conversational turn, which leaves each stage only a slice of the budget. No single model is the bottleneck; the sum is.",
  },
  "conversation-pile": {
    matches: ["agents", "voice"],
    text: "A conversation where every turn fans out into a pile of work is an agent behind a chat interface. Budget each turn end to end the way Voice does, and price the fan-out the way Agents do.",
  },
};

export function AppArchetypes() {
  const [waiter, setWaiter] = React.useState<string>("conversation");
  const [shape, setShape] = React.useState<string>("single");
  const key = `${waiter}-${shape}`;
  const matched = new Set(CELLS[key].matches);

  return (
    <Figure
      label="What each kind of product optimizes for"
      caption="Describe what you are building with the two controls; the figure answers with the number to make small. The archetypes light up as they match. Search lights in more than one place because it is two workloads sharing one name, and three products share the person-and-one-call shape, separated only by what failure means."
    >
      <div className="p-4 sm:p-5">
        <Stage className="grid gap-3 p-3 sm:p-4 lg:grid-cols-2">
          <StageCard>
            <StageBar>
              <span className="font-medium">Workload shape</span>
              <span className="text-muted-foreground">Pick a cell</span>
            </StageBar>
            <div className="grid grid-cols-3 gap-1.5 p-3 text-xs sm:grid-cols-[6.5rem_repeat(3,minmax(0,1fr))]">
              <span className="max-sm:hidden" />
              {SHAPES.map((s) => (
                <span
                  key={s.id}
                  className={cn(
                    "pb-1 leading-tight transition-colors duration-200",
                    s.id === shape ? "font-medium" : "text-muted-foreground"
                  )}
                >
                  {s.label}
                </span>
              ))}
              {WAITERS.map((w) => (
                <div key={w.id} className="contents">
                  <span
                    className={cn(
                      "self-center leading-tight transition-colors duration-200 max-sm:col-span-3 max-sm:mt-1.5",
                      w.id === waiter ? "font-medium" : "text-muted-foreground"
                    )}
                  >
                    {w.label}
                  </span>
                  {SHAPES.map((s) => {
                    const active = w.id === waiter && s.id === shape;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={active}
                        aria-label={`${w.label}, ${s.label}`}
                        onClick={() => {
                          setWaiter(w.id);
                          setShape(s.id);
                        }}
                        className={cn(
                          "flex h-[3.75rem] flex-col justify-center rounded-md border px-2 text-left text-[11px] leading-[1.35] transition-colors duration-200",
                          active
                            ? "border-signal/60 bg-signal/10 text-signal font-medium"
                            : "border-hairline text-muted-foreground hover:bg-surface"
                        )}
                      >
                        {CELLS[`${w.id}-${s.id}`].matches.map((id) => (
                          <span key={id} className="truncate">
                            {ARCHETYPES.find((a) => a.id === id)?.name}
                          </span>
                        ))}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </StageCard>

          <StageCard>
            <StageBar>
              <span className="font-medium">The number to make small</span>
              <span className="text-muted-foreground">
                <span className="num text-foreground">{matched.size}</span>{" "}
                {matched.size === 1 ? "match" : "matches"}
              </span>
            </StageBar>
            <div>
              {ARCHETYPES.map((arch, idx) => {
                const isMatch = matched.has(arch.id);
                return (
                  <div
                    key={arch.id}
                    className={cn(
                      "border-hairline flex h-9 items-center gap-2.5 px-3 text-xs transition-colors duration-200",
                      idx > 0 && "border-t",
                      isMatch ? "bg-signal/10" : "text-muted-foreground"
                    )}
                  >
                    <span
                      className={cn(
                        "size-1.5 shrink-0 rounded-full transition-colors duration-200",
                        isMatch ? "bg-signal" : "bg-hairline"
                      )}
                    />
                    <span
                      className={cn(
                        "w-[4.75rem] shrink-0 font-medium transition-colors duration-200",
                        isMatch && "text-signal"
                      )}
                    >
                      {arch.name}
                    </span>
                    <span
                      className={cn(
                        "min-w-0 flex-1 truncate transition-colors duration-200",
                        isMatch && "text-foreground"
                      )}
                    >
                      {arch.metric}
                    </span>
                    <span className="hidden shrink-0 sm:block lg:hidden xl:block">
                      {arch.modality}
                    </span>
                  </div>
                );
              })}
            </div>
          </StageCard>
        </Stage>

        <Swap
          active={key}
          className="mt-4"
          variants={Object.fromEntries(
            Object.entries(CELLS).map(([k, val]) => [
              k,
              <p
                key={k}
                className="text-foreground max-w-[70ch] text-sm leading-relaxed text-pretty"
              >
                {val.text}
              </p>,
            ])
          )}
        />
      </div>

      <Adjust>
        <div className="flex flex-col gap-3 sm:col-span-2">
          <div>
            <div className="label-mono mb-1.5">Who is waiting on it?</div>
            <ToggleGroup
              variant="outline"
              size="sm"
              className="flex-wrap"
              aria-label="Who is waiting on it"
              value={[waiter]}
              onValueChange={(vals) => {
                const next = WAITERS.find((w) => w.id === vals[0])?.id;
                if (next) setWaiter(next);
              }}
            >
              {WAITERS.map((w) => (
                <ToggleGroupItem key={w.id} value={w.id}>
                  {w.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
          <div>
            <div className="label-mono mb-1.5">One user action becomes…</div>
            <ToggleGroup
              variant="outline"
              size="sm"
              className="flex-wrap"
              aria-label="One user action becomes"
              value={[shape]}
              onValueChange={(vals) => {
                const next = SHAPES.find((s) => s.id === vals[0])?.id;
                if (next) setShape(next);
              }}
            >
              {SHAPES.map((s) => (
                <ToggleGroupItem key={s.id} value={s.id}>
                  {s.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        </div>
      </Adjust>
    </Figure>
  );
}
