"use client";

import * as React from "react";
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
  useStageInterval,
} from "@/components/book/stage";
import { Swap } from "@/components/book/swap";
import { Field, FieldLabel, Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

interface CacheEvent {
  id: number;
  target: number;
  hit: boolean;
}

export function PrefixCache() {
  const [prefixTokens, setPrefixTokens] = React.useState(1800);
  const [uniqueTokens, setUniqueTokens] = React.useState(120);
  const [replicas, setReplicas] = React.useState(8);
  const [cacheAware, setCacheAware] = React.useState(true);

  const stageRef = React.useRef<HTMLDivElement>(null);
  const active = useStageActive(stageRef);
  const [events, setEvents] = React.useState<CacheEvent[]>([]);

  const key = `${replicas}-${cacheAware}`;
  const [prevKey, setPrevKey] = React.useState(key);
  if (prevKey !== key) {
    setPrevKey(key);
    setEvents([]);
  }

  useStageInterval(active, 620, () => {
    const target = Math.floor(Math.random() * replicas);
    const hit = cacheAware ? Math.random() < 0.94 : target === 0;
    setEvents((prev) => [...prev, { id: prev.length, target, hit }]);
  });

  const { hitRate, ttftCold, ttftWarm, effectiveTtft } = React.useMemo(() => {
    const cold = 0.09 * (prefixTokens + uniqueTokens) + 20;
    const warm = 0.09 * uniqueTokens + 20;
    const rate = cacheAware ? 0.94 : 1 / replicas;
    return {
      hitRate: rate,
      ttftCold: cold,
      ttftWarm: warm,
      effectiveTtft: warm * rate + cold * (1 - rate),
    };
  }, [prefixTokens, uniqueTokens, replicas, cacheAware]);

  const prefixRatio = prefixTokens / (prefixTokens + uniqueTokens);
  const latest = events[events.length - 1];
  const hitCount = events.filter((e) => e.hit).length;
  const slots = Array.from({ length: 6 }, (_, row) => {
    const batch = Math.floor((events.length - 1 - row) / 6);
    const idx = row + 6 * batch;
    return idx >= 0 && events.length > 0 ? events[idx] : null;
  });

  return (
    <Figure
      id="5.7"
      label="Prefix caching, and the routing problem underneath it"
      provenance="illustrative"
      caption="A shared prefix only has to be processed once. But the cache lives on one replica, so without cache-aware routing an eight-replica fleet finds it one time in eight, which is where most of the theoretical win quietly goes."
    >
      <div className="p-4 sm:p-5">
        <Stage
          ref={stageRef}
          className="grid gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_15rem] sm:p-4"
        >
          <StageCard
            role="img"
            aria-label={`${replicas} replicas behind a ${
              cacheAware ? "cache-aware" : "round-robin"
            } router. ${
              cacheAware ? "Every replica" : "Only the first replica"
            } holds the shared prefix.`}
          >
            <StageBar>
              <div className="flex items-center gap-2">
                <span className="font-medium">Replicas</span>
                <TonePill tone={cacheAware ? "signal" : "warn"}>
                  {cacheAware ? "Follows the cache" : "Round robin"}
                </TonePill>
              </div>
              <span
                className={cn(
                  "text-muted-foreground transition-opacity duration-200",
                  events.length > 0 ? "opacity-100" : "opacity-0"
                )}
              >
                Hits{" "}
                <span className="num text-foreground">
                  {hitCount}/{events.length}
                </span>
              </span>
            </StageBar>
            <div className="p-3" aria-hidden="true">
              <div className="flex items-center gap-3 text-xs">
                <span className="shrink-0 font-medium">Request</span>
                <span className="bg-cool flex h-2.5 min-w-0 flex-1 overflow-hidden rounded-[3px]">
                  <span
                    className="bg-signal ease-out h-full w-full origin-left transition-transform duration-300"
                    style={{ transform: `scaleX(${prefixRatio})` }}
                  />
                </span>
              </div>
              <div className="text-muted-foreground mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                <span className="flex items-center gap-1.5">
                  <span className="bg-signal size-2 rounded-[2px]" />
                  shared prefix,{" "}
                  <span className="num">{prefixTokens.toLocaleString()}</span>{" "}
                  tokens
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="bg-cool size-2 rounded-[2px]" />
                  unique, <span className="num">{uniqueTokens}</span> tokens
                </span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                {Array.from({ length: 12 }, (_, idx) => {
                  const activeRep = idx < replicas;
                  const warm = activeRep && (cacheAware || idx === 0);
                  const hitHere =
                    activeRep && latest?.target === idx ? latest : null;
                  return (
                    <div
                      key={idx}
                      className={cn(
                        "flex h-12 flex-col justify-between rounded-md border px-2 py-1.5 text-xs transition-colors duration-300",
                        activeRep
                          ? hitHere
                            ? hitHere.hit
                              ? "border-signal bg-signal/10"
                              : "border-rose bg-rose/10"
                            : "border-hairline"
                          : "border-hairline border-dashed opacity-50"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={cn(
                            "num font-medium",
                            !activeRep && "text-muted-foreground"
                          )}
                        >
                          R{idx + 1}
                        </span>
                        <span className="text-muted-foreground text-[11px]">
                          {activeRep ? (warm ? "warm" : "cold") : ""}
                        </span>
                      </div>
                      <span
                        className={cn(
                          "h-1 rounded-full transition-colors duration-300",
                          warm ? "bg-signal" : "bg-hairline"
                        )}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </StageCard>

          <StageCard className="flex flex-col">
            <StageBar>
              <span className="font-medium">Request log</span>
              <span className="num text-muted-foreground">{events.length}</span>
            </StageBar>
            <div className="flex-1" aria-hidden="true">
              {slots.map((ev, idx) => (
                <div
                  key={idx}
                  className={cn(
                    "border-hairline flex h-9 items-center justify-between px-3 text-xs transition-colors duration-300",
                    idx > 0 && "border-t",
                    ev && ev === latest && "bg-surface"
                  )}
                >
                  {ev ? (
                    <>
                      <span className="num">R{ev.target + 1}</span>
                      <span className={ev.hit ? "text-signal" : "text-rose"}>
                        {ev.hit ? "hit" : "miss"}{" "}
                        <span className="num">
                          {Math.round(ev.hit ? ttftWarm : ttftCold)}ms
                        </span>
                      </span>
                    </>
                  ) : (
                    <span className="bg-hairline h-1.5 w-12 rounded-full" />
                  )}
                </div>
              ))}
            </div>
          </StageCard>
        </Stage>

        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatTile label="Cold TTFT" tone="rose">
            <AnimatedNumber value={ttftCold} />
            <span className="text-muted-foreground text-xs">ms</span>
          </StatTile>
          <StatTile label="Warm TTFT" tone="signal">
            <AnimatedNumber value={ttftWarm} className="text-signal" />
            <span className="text-muted-foreground text-xs">ms</span>
          </StatTile>
          <StatTile label="Expected hit rate">
            <AnimatedNumber value={100 * hitRate} />
            <span className="text-muted-foreground text-xs">%</span>
          </StatTile>
          <StatTile label="Effective TTFT">
            <AnimatedNumber
              value={effectiveTtft}
              className={hitRate > 0.5 ? "text-signal" : "text-warn"}
            />
            <span className="text-muted-foreground text-xs">ms</span>
          </StatTile>
        </div>

        <Swap
          active={cacheAware ? "aware" : "blind"}
          className="text-muted-foreground mt-4 text-sm leading-relaxed"
          variants={{
            aware: (
              <p>
                Requests land on a replica that already holds the prefix most of
                the time, so the warm number is the one users see. This is what
                cache-aware routing buys, and why it is the companion
                optimization rather than an optional extra.
              </p>
            ),
            blind: (
              <p>
                With {replicas} replicas and no cache awareness, a request finds
                the warm one roughly one time in {replicas}. The cache is doing
                almost nothing, and a benchmark run against a single replica
                would have told you it was doing everything.
              </p>
            ),
          }}
        />
      </div>

      <Adjust>
        <ElasticSlider
          label="Shared prefix"
          value={prefixTokens}
          onValueChange={setPrefixTokens}
          min={100}
          max={8000}
          step={100}
          formatValue={(v) => `${v.toLocaleString()} tokens`}
        />
        <ElasticSlider
          label="Unique portion"
          value={uniqueTokens}
          onValueChange={setUniqueTokens}
          min={20}
          max={2000}
          step={20}
          formatValue={(v) => `${v} tokens`}
        />
        <ElasticSlider
          label="Replicas"
          value={replicas}
          onValueChange={setReplicas}
          min={1}
          max={12}
          step={1}
        />
        <Field orientation="horizontal">
          <FieldLabel htmlFor="cache-aware" className="label-mono">
            Cache-aware routing
          </FieldLabel>
          <Switch
            id="cache-aware"
            checked={cacheAware}
            onCheckedChange={setCacheAware}
          />
        </Field>
      </Adjust>
    </Figure>
  );
}
