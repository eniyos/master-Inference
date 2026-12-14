"use client";

import * as React from "react";
import { ArrowRightIcon } from "@/components/icons";
import { BodyLink } from "@/components/book/body-link";
import { Adjust, Figure } from "@/components/book/figure";
import { Stage, StageBar, StageCard, ToneBadge } from "@/components/book/stage";
import { Swap } from "@/components/book/swap";
import { Field, FieldLabel, Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

const CURRENCIES = [
  { id: "complexity", label: "Complexity" },
  { id: "latency", label: "Latency" },
  { id: "memory", label: "Memory" },
  { id: "quality", label: "Quality" },
  { id: "compute", label: "Compute" },
] as const;

type CurrencyId = (typeof CURRENCIES)[number]["id"];

const TECHNIQUES: Array<{
  id: string;
  name: string;
  short: string;
  buys: string;
  costs: Partial<Record<CurrencyId, string>>;
  href: string;
}> = [
  {
    id: "batching",
    name: "Batching",
    short: "buys throughput",
    buys: "Throughput, and a lot of it. A GPU running one request at a time is mostly idle silicon waiting on memory.",
    costs: {
      latency:
        "The individual request waits. Batch too aggressively and every user's tokens arrive slower, because more requests share every forward pass.",
    },
    href: "/chapters/production/autoscaling",
  },
  {
    id: "caching",
    name: "Caching",
    short: "buys time to first token",
    buys: "Time to first token, dramatically, whenever requests repeat a prefix: system prompts, long documents, chat history.",
    costs: {
      memory:
        "The KV cache holds memory that batching would otherwise use, so a bigger cache means a smaller batch.",
      complexity:
        "A routing problem: the cache mostly helps if the request lands on the replica already holding it.",
    },
    href: "/chapters/techniques/caching",
  },
  {
    id: "quantization",
    name: "Quantization",
    short: "buys a smaller, faster model",
    buys: "Two things at once: less memory to move, and access to faster low-precision paths on the tensor cores.",
    costs: {
      quality:
        "Anywhere from unmeasurable to severe depending on what you quantize, which is why it should never ship without evaluation against a baseline.",
    },
    href: "/chapters/techniques/quantization",
  },
  {
    id: "speculation",
    name: "Speculation",
    short: "buys faster decode",
    buys: "More than one token per forward pass during decode, which is the one place inference is stubbornly serial.",
    costs: {
      compute:
        "Every rejected draft is work you paid for and threw away. Acceptance rate decides whether it was worth it.",
      complexity:
        "A second model, or an extra set of heads, to train and keep in step with the target.",
    },
    href: "/chapters/techniques/speculative-decoding",
  },
  {
    id: "parallelism",
    name: "Parallelism",
    short: "buys models bigger than one card",
    buys: "The ability to run models too large for one card, and lower latency when you split the right dimension.",
    costs: {
      latency:
        "Communication. Every split adds synchronization between GPUs, and past a point the interconnect is the new bottleneck.",
      complexity:
        "Which dimension to split is a per-model decision, and the wrong one is slower than not splitting at all.",
    },
    href: "/chapters/techniques/parallelism",
  },
  {
    id: "disaggregation",
    name: "Disaggregation",
    short: "buys independent scaling",
    buys: "Independent scaling for two phases with genuinely different appetites. Prefill is compute-hungry; decode is bandwidth-hungry.",
    costs: {
      complexity:
        "Two pools to operate and a KV cache transfer between them. It solves a problem you only have at scale, and creates new ones below it.",
    },
    href: "/chapters/techniques/disaggregation",
  },
];

export function TechniqueBill() {
  const [selected, setSelected] = React.useState<string[]>(["batching"]);

  const activeTechs = selected
    .map((id) => TECHNIQUES.find((t) => t.id === id))
    .filter((t): t is (typeof TECHNIQUES)[number] => Boolean(t));
  const latest = activeTechs[activeTechs.length - 1];
  const lineItems = activeTechs.reduce(
    (acc, t) => acc + Object.keys(t.costs).length,
    0
  );

  return (
    <Figure
      label="Every technique is a purchase"
      caption="Toggle techniques on the way you would configure a deployment, and the bill fills in: one line per cost, filed under the currency it spends. Turn everything on and count the rows: complexity is billed by four of the six techniques, and quality exactly once, by quantization. No combination of switches leaves the bill empty."
    >
      <div className="p-4 sm:p-5">
        <Stage className="p-3 sm:p-4">
          <StageCard
            role="img"
            aria-label={`${lineItems} costs filed across five currencies. ${CURRENCIES.map(
              (c) =>
                `${c.label}: ${activeTechs.filter((t) => c.id in t.costs).length}`
            ).join(", ")}.`}
          >
            <StageBar>
              <span className="font-medium">The bill</span>
              <span className="text-muted-foreground">
                <span className="num text-foreground">{selected.length}</span>{" "}
                of <span className="num">6</span> techniques on
              </span>
            </StageBar>
            <div aria-hidden="true">
              {CURRENCIES.map((cur, idx) => {
                const relevant = TECHNIQUES.filter((t) => cur.id in t.costs);
                const count = relevant.filter((t) =>
                  selected.includes(t.id)
                ).length;
                return (
                  <div
                    key={cur.id}
                    className={cn(
                      "border-hairline grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-3 py-2.5 sm:grid-cols-[7rem_1fr_auto]",
                      idx > 0 && "border-t"
                    )}
                  >
                    <span
                      className={cn(
                        "text-sm transition-colors duration-200",
                        count === 0 && "text-muted-foreground"
                      )}
                    >
                      {cur.label}
                    </span>
                    <span
                      className={cn(
                        "num text-sm transition-colors duration-200 sm:order-3",
                        count > 0 ? "text-warn" : "text-muted-foreground"
                      )}
                    >
                      {count}
                    </span>
                    <div className="col-span-2 flex flex-wrap gap-1.5 sm:order-2 sm:col-span-1">
                      {relevant.map((t) => {
                        const on = selected.includes(t.id);
                        return (
                          <ToneBadge
                            key={t.id}
                            tone={on ? "warn" : "ink"}
                            className={cn(
                              "transition-colors duration-200",
                              !on &&
                                "text-muted-foreground/60 border-dashed bg-transparent font-normal"
                            )}
                          >
                            {t.name}
                          </ToneBadge>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
              <div className="border-hairline bg-surface/60 flex items-center justify-between rounded-b-lg border-t px-3 py-2.5 text-sm font-medium">
                <span>Line items</span>
                <span className="num">{lineItems}</span>
              </div>
            </div>
          </StageCard>
        </Stage>

        <Swap
          active={latest?.id ?? "none"}
          className="border-hairline mt-4 border-t pt-4"
          variants={{
            none: (
              <p className="text-muted-foreground max-w-[62ch] text-sm leading-relaxed">
                Everything off. One request runs at a time, at full precision,
                on one pool of identical workers. The bill is empty because the
                cost has moved into idle GPU time, which this figure does not
                price.
              </p>
            ),
            ...Object.fromEntries(
              TECHNIQUES.map((t) => [
                t.id,
                <div key={t.id}>
                  <BodyLink
                    href={t.href}
                    className="hover:text-signal group flex items-baseline gap-1.5 font-medium transition-colors"
                  >
                    {t.name}
                    <ArrowRightIcon className="size-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                  </BodyLink>
                  <p className="mt-2 -indent-4 pl-4 text-sm leading-relaxed text-pretty">
                    <span className="label-mono text-signal mr-2">Buys</span>
                    {t.buys}
                  </p>
                  {CURRENCIES.filter((c) => c.id in t.costs).map((c) => (
                    <p
                      key={c.id}
                      className="mt-1.5 -indent-4 pl-4 text-sm leading-relaxed text-pretty"
                    >
                      <span className="label-mono text-warn mr-2">
                        {c.label}
                      </span>
                      {t.costs[c.id]}
                    </p>
                  ))}
                </div>,
              ])
            ),
          }}
        />
      </div>

      <Adjust>
        {TECHNIQUES.map((t) => (
          <Field key={t.id} orientation="horizontal">
            <FieldLabel htmlFor={t.id} className="text-sm">
              {t.name}
              <span className="text-muted-foreground block text-xs font-normal">
                {t.short}
              </span>
            </FieldLabel>
            <Switch
              id={t.id}
              checked={selected.includes(t.id)}
              onCheckedChange={() =>
                setSelected((prev) =>
                  prev.includes(t.id)
                    ? prev.filter((id) => id !== t.id)
                    : [...prev, t.id]
                )
              }
            />
          </Field>
        ))}
      </Adjust>
    </Figure>
  );
}
