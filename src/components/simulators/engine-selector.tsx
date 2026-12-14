"use client";

import * as React from "react";
import { CheckIcon, CloseIcon } from "@/components/icons";
import { Adjust, Figure } from "@/components/book/figure";
import { Stage, StageBar, StageCard, TonePill } from "@/components/book/stage";
import { Swap } from "@/components/book/swap";
import { Field, FieldLabel, Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

const ENGINES = [
  {
    id: "vllm",
    name: "vLLM",
    origin: "UC Berkeley, now the PyTorch Project",
    performance: 3,
    ease: 5,
    summary:
      "The broadest support of the three, and by a wide margin the most popular. Nearly every open model works on day zero. Excellent when properly configured; usually short of what a narrower engine can extract.",
    fails: [] as string[],
  },
  {
    id: "sglang",
    name: "SGLang",
    origin: "LMSYS Org",
    performance: 3,
    ease: 5,
    summary:
      "Comparable to vLLM in performance and ease, with particular strength in large MoE models and complex prompting via its flexible frontend. Runs on NVIDIA and AMD.",
    fails: ["tpu"],
  },
  {
    id: "trtllm",
    name: "TensorRT-LLM",
    origin: "NVIDIA",
    performance: 5,
    ease: 2,
    summary:
      "The best performance available if you are on NVIDIA and willing to pay for it in configuration. Backed by NVIDIA's handwritten kernels, with a steeper learning curve, narrower model support, and no image or video generation.",
    fails: ["amd", "tpu", "diffusion", "day-zero"],
  },
];

const CONSTRAINTS = [
  { id: "amd", label: "Must run on AMD" },
  { id: "tpu", label: "Must run on TPUs" },
  { id: "diffusion", label: "Image or video generation" },
  { id: "day-zero", label: "Day-zero support for new models" },
];

const MATRIX_COLS =
  "grid grid-cols-[minmax(0,1fr)_repeat(3,3.25rem)] items-center gap-2 px-3 sm:grid-cols-[minmax(0,1fr)_repeat(3,7rem)]";

function RatingPips({ label, value }: { label: string; value: number }) {
  return (
    <div className="mb-1.5 flex items-center gap-2">
      <span className="label-mono w-20 shrink-0">{label}</span>
      <div className="flex gap-0.5">
        {Array.from({ length: 5 }, (_, idx) => (
          <span
            key={idx}
            className={cn(
              "h-1.5 w-3 rounded-[1px]",
              idx < value ? "bg-signal" : "bg-muted-foreground/20"
            )}
          />
        ))}
      </div>
    </div>
  );
}

export function EngineSelector() {
  const [active, setActive] = React.useState<string[]>([]);

  const evaluated = React.useMemo(
    () =>
      ENGINES.map((eng) => ({
        ...eng,
        ruledOut: eng.fails.filter((f) => active.includes(f)),
      })),
    [active]
  );

  const shortlist = evaluated.filter((e) => e.ruledOut.length === 0);
  const verdictKey =
    shortlist.length === 0
      ? "none"
      : shortlist.length === ENGINES.length
        ? "all"
        : "some";

  return (
    <Figure
      label="Choosing an inference engine by what you actually need"
      provenance="book"
      caption="All three support the same core techniques. Turn on the constraints that apply to you and watch the field narrow. The choice is usually made by requirements rather than benchmarks."
    >
      <div className="p-4 sm:p-5">
        <Stage className="p-3 sm:p-4">
          <StageCard
            role="img"
            aria-label={
              shortlist.length === 0
                ? "Every engine is ruled out by the active requirements."
                : `${shortlist.map((e) => e.name).join(", ")} ${
                    shortlist.length === 1 ? "meets" : "meet"
                  } the active requirements.`
            }
          >
            <StageBar>
              <span className="font-medium">Requirements</span>
              <span className="text-muted-foreground">
                <span className="num text-foreground">{shortlist.length}</span>{" "}
                of <span className="num">3</span> shortlisted
              </span>
            </StageBar>
            <div aria-hidden="true">
              <div
                className={cn(
                  MATRIX_COLS,
                  "border-hairline h-10 border-b text-center text-[10px] leading-tight font-medium sm:text-xs"
                )}
              >
                <span />
                {evaluated.map((eng) => (
                  <span
                    key={eng.id}
                    className={cn(
                      "break-words transition-colors duration-200",
                      eng.ruledOut.length > 0 &&
                        "text-muted-foreground line-through"
                    )}
                  >
                    {eng.name}
                  </span>
                ))}
              </div>
              {CONSTRAINTS.map((c, idx) => {
                const enabled = active.includes(c.id);
                return (
                  <div
                    key={c.id}
                    className={cn(
                      MATRIX_COLS,
                      "border-hairline min-h-11 py-2 text-xs leading-tight transition-colors duration-200",
                      idx > 0 && "border-t",
                      enabled && "bg-surface"
                    )}
                  >
                    <span
                      className={cn(
                        "flex min-w-0 items-center gap-2 transition-colors duration-200",
                        !enabled && "text-muted-foreground"
                      )}
                    >
                      <span
                        className={cn(
                          "size-1.5 shrink-0 rounded-full transition-colors duration-200",
                          enabled ? "bg-foreground" : "bg-hairline"
                        )}
                      />
                      <span className="min-w-0">{c.label}</span>
                    </span>
                    {evaluated.map((eng) => {
                      const fails = eng.fails.includes(c.id);
                      const Icon = fails ? CloseIcon : CheckIcon;
                      return (
                        <span key={eng.id} className="flex justify-center">
                          <Icon
                            className={cn(
                              "size-4 transition-colors duration-200",
                              enabled
                                ? fails
                                  ? "text-rose"
                                  : "text-signal"
                                : "text-muted-foreground/40"
                            )}
                          />
                        </span>
                      );
                    })}
                  </div>
                );
              })}
              <div
                className={cn(
                  MATRIX_COLS,
                  "border-hairline bg-surface/60 h-11 rounded-b-lg border-t text-xs font-medium"
                )}
              >
                <span className="max-sm:text-[11px]">Shortlist</span>
                {evaluated.map((eng) => {
                  const out = eng.ruledOut.length > 0;
                  return (
                    <span key={eng.id} className="flex justify-center">
                      <TonePill tone={out ? "rose" : "signal"}>
                        {out ? "Out" : "In"}
                      </TonePill>
                    </span>
                  );
                })}
              </div>
            </div>
          </StageCard>
        </Stage>

        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {evaluated.map((eng) => {
            const out = eng.ruledOut.length > 0;
            return (
              <div
                key={eng.id}
                className={cn(
                  "border-hairline bg-background flex flex-col rounded-lg border p-3 transition-opacity duration-200",
                  out && "opacity-45"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{eng.name}</span>
                  <span
                    className={cn(
                      "text-rose text-xs font-medium transition-opacity duration-200",
                      out ? "opacity-100" : "opacity-0"
                    )}
                    aria-hidden={!out}
                  >
                    Ruled out
                  </span>
                </div>
                <div className="text-muted-foreground mt-0.5 mb-3 text-xs">
                  {eng.origin}
                </div>
                <RatingPips label="Performance" value={eng.performance} />
                <RatingPips label="Ease of use" value={eng.ease} />
                <p className="text-foreground mt-3 text-xs leading-relaxed text-pretty">
                  {eng.summary}
                </p>
              </div>
            );
          })}
        </div>

        <Swap
          active={verdictKey}
          className="mt-4"
          variants={{
            none: (
              <p className="text-foreground text-sm leading-relaxed">
                Nothing here satisfies all of those at once. Something has to
                give: relaxing a hardware requirement, or running two engines
                for two workloads.
              </p>
            ),
            all: (
              <p className="text-foreground text-sm leading-relaxed">
                No constraints, so all three are live. Reach for vLLM or SGLang
                to get running, and move to TensorRT-LLM when the last stretch
                of performance is worth the configuration effort.
              </p>
            ),
            some: (
              <p className="text-foreground text-sm leading-relaxed">
                <span className="font-medium">
                  {shortlist.map((e) => e.name).join(" and ")}
                </span>{" "}
                {shortlist.length === 1 ? "survives" : "survive"} those
                constraints. Run the benchmark on your own model before
                committing: engine rankings move with architecture.
              </p>
            ),
          }}
        />
      </div>

      <Adjust>
        {CONSTRAINTS.map((c) => (
          <Field key={c.id} orientation="horizontal">
            <FieldLabel htmlFor={c.id} className="text-sm">
              {c.label}
            </FieldLabel>
            <Switch
              id={c.id}
              checked={active.includes(c.id)}
              onCheckedChange={() =>
                setActive((prev) =>
                  prev.includes(c.id)
                    ? prev.filter((x) => x !== c.id)
                    : [...prev, c.id]
                )
              }
            />
          </Field>
        ))}
      </Adjust>
    </Figure>
  );
}
