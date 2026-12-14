"use client";

import * as React from "react";
import { ElasticSlider } from "@/components/book/elastic-slider";
import { Adjust, Figure } from "@/components/book/figure";
import { Stage, StageBar, StageCard } from "@/components/book/stage";
import { Swap } from "@/components/book/swap";
import { cn } from "@/lib/utils";

const FORMATS = [
  {
    id: "fp32",
    name: "FP32",
    bits: 32,
    sign: 1,
    exponent: 8,
    mantissa: 23,
    arch: "Kepler, 2012",
    distinctValues: "~4.3 billion",
    note: "Sometimes used for training, almost never for serving: it is twice the memory of BF16 for quality nobody can measure.",
  },
  {
    id: "fp16",
    name: "FP16",
    bits: 16,
    sign: 1,
    exponent: 5,
    mantissa: 10,
    arch: "Pascal, 2016",
    distinctValues: "65,536",
    note: "The long-standing default. Ten mantissa bits give good precision; five exponent bits give a range that can overflow on activations.",
  },
  {
    id: "bf16",
    name: "BF16",
    bits: 16,
    sign: 1,
    exponent: 8,
    mantissa: 7,
    arch: "Ampere, 2020",
    distinctValues: "65,536",
    note: "Same width as FP16, three more exponent bits, three fewer mantissa bits. Trades precision for FP32's dynamic range, which turns out to be the better trade for neural networks.",
  },
  {
    id: "fp8",
    name: "FP8 (E4M3)",
    bits: 8,
    sign: 1,
    exponent: 4,
    mantissa: 3,
    arch: "Hopper, 2022",
    distinctValues: "256",
    note: "Halves memory traffic and doubles tensor core throughput. The workhorse of production quantization, and usually safe for weights and activations.",
  },
  {
    id: "fp4",
    name: "FP4",
    bits: 4,
    sign: 1,
    exponent: 2,
    mantissa: 1,
    arch: "Blackwell, 2024",
    distinctValues: "16",
    note: "Sixteen representable values. On its own this is far too coarse for most tensors, which is exactly why microscaling formats exist.",
  },
  {
    id: "nvfp4",
    name: "NVFP4",
    bits: 4,
    sign: 1,
    exponent: 2,
    mantissa: 1,
    arch: "Blackwell, 2024",
    distinctValues: "16 per block",
    note: "The same four bits, rescued by granularity: a scale factor per small block rather than per tensor. Sixteen values is plenty when the block they cover is narrow.",
  },
] as const;

const GRANULARITIES = [
  {
    id: "tensor",
    label: "Per tensor",
    scales: 1,
    detail:
      "One scale factor for the whole tensor. Cheapest to store and apply, and the most likely to smooth a genuine outlier into nothing.",
  },
  {
    id: "channel",
    label: "Per channel",
    scales: 8,
    detail:
      "A scale factor per feature vector. Materially better at preserving structure, at modest overhead.",
  },
  {
    id: "block",
    label: "Per block of 32",
    scales: 32,
    detail:
      "A scale factor every 32 values, which is what MXFP8 and MXFP4 do; NVFP4 goes finer still, with blocks of 16. Outliers stay local, so they survive. More scale factors to store and apply.",
  },
] as const;

const VALUES = Array.from({ length: 32 }, (_, idx) => {
  if (idx === 21) return 1;
  const h = 43758.5453 * Math.sin(12.9898 * idx + 234.699);
  return 0.12 + 0.3 * (h - Math.floor(h));
});

const BIT_FIELDS = [
  { id: "sign", fill: "bg-muted-foreground", note: "" },
  { id: "exponent", fill: "bg-cool", note: ", range" },
  { id: "mantissa", fill: "bg-foreground", note: ", precision" },
] as const;

export function NumberFormats() {
  const [fmtIdx, setFmtIdx] = React.useState(3);
  const [granIdx, setGranIdx] = React.useState(0);
  const fmt = FORMATS[fmtIdx];
  const gran = GRANULARITIES[granIdx];
  const blockSize = 32 / gran.scales;
  const outlierBlock = Math.floor(21 / blockSize);

  return (
    <Figure
      id="5.1"
      label="Bit layout, dynamic range, and granularity"
      provenance="book"
      math={{ anchor: "quant", topic: "quantization and block-wise scales" }}
      caption="The exponent bits buy dynamic range, which is why floating-point beats integer for inference: outliers carry real signal. Granularity decides whether those outliers survive being quantized at all."
    >
      <div className="p-4 sm:p-5">
        <Stage className="grid gap-3 p-3 sm:p-4">
          <StageCard
            role="img"
            aria-label={`${fmt.name}: ${fmt.bits} bits, ${fmt.sign} sign, ${fmt.exponent} exponent, ${fmt.mantissa} mantissa.`}
          >
            <StageBar>
              <span className="font-medium">{fmt.name}</span>
              <span className="text-muted-foreground">
                <span className="num text-foreground">{fmt.bits}</span> bits,{" "}
                <span className="num">{fmt.distinctValues}</span> values
              </span>
            </StageBar>
            <div className="p-3" aria-hidden="true">
              <div className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-[3px] sm:grid-cols-[repeat(32,minmax(0,1fr))]">
                {Array.from({ length: 32 }, (_, idx) => {
                  const field =
                    idx >= fmt.bits
                      ? null
                      : idx < fmt.sign
                        ? BIT_FIELDS[0]
                        : idx < fmt.sign + fmt.exponent
                          ? BIT_FIELDS[1]
                          : BIT_FIELDS[2];
                  return (
                    <span
                      key={idx}
                      className={cn(
                        "h-6 rounded-[3px] transition-colors duration-200",
                        field
                          ? field.fill
                          : "border-hairline border border-dashed"
                      )}
                    />
                  );
                })}
              </div>
              <div className="text-muted-foreground mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                {BIT_FIELDS.map((f) => (
                  <span key={f.id} className="flex items-center gap-1.5">
                    <span className={cn("size-2 rounded-[2px]", f.fill)} />
                    {f.id}{" "}
                    <span className="num text-foreground">{fmt[f.id]}</span>
                    {f.note}
                  </span>
                ))}
              </div>
            </div>
          </StageCard>

          <StageCard
            role="img"
            aria-label={`${gran.label}: ${gran.scales} scale ${
              gran.scales === 1 ? "factor" : "factors"
            }. ${blockSize} of 32 bars share the outlier's scale factor.`}
          >
            <StageBar>
              <span className="font-medium">Scale factors</span>
              <span className="text-muted-foreground">
                <span className="num text-foreground">{gran.scales}</span>{" "}
                across <span className="num">1,024</span> values
              </span>
            </StageBar>
            <div className="p-3" aria-hidden="true">
              <div className="flex h-20 items-end gap-[3px]">
                {VALUES.map((v, idx) => {
                  const inOutlierBlock =
                    Math.floor(idx / blockSize) === outlierBlock;
                  return (
                    <span
                      key={idx}
                      className={cn(
                        "min-w-0 flex-1 rounded-t-[3px] transition-colors duration-300",
                        idx === 21
                          ? "bg-cool"
                          : inOutlierBlock
                            ? "bg-cool/45"
                            : "bg-hairline"
                      )}
                      style={{ height: `${100 * v}%` }}
                    />
                  );
                })}
              </div>
              <div
                className="mt-1.5 grid gap-[3px]"
                style={{
                  gridTemplateColumns: `repeat(${gran.scales}, minmax(0, 1fr))`,
                }}
              >
                {Array.from({ length: gran.scales }, (_, idx) => (
                  <span
                    key={idx}
                    className={cn(
                      "h-1 rounded-full transition-colors duration-300",
                      idx === outlierBlock ? "bg-cool" : "bg-hairline"
                    )}
                  />
                ))}
              </div>
              <div className="text-muted-foreground mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                <span className="flex items-center gap-1.5">
                  <span className="bg-cool size-2 rounded-[2px]" />
                  the outlier
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="bg-cool/45 size-2 rounded-[2px]" />
                  blocks sharing the outlier’s scale factor
                </span>
                <span>one bar per 32 values</span>
              </div>
            </div>
          </StageCard>
        </Stage>

        <Swap
          active={fmt.id}
          className="mt-4"
          variants={Object.fromEntries(
            FORMATS.map((f) => [
              f.id,
              <div key={f.id}>
                <div className="label-mono mb-1">{f.arch}</div>
                <p className="text-foreground max-w-[68ch] text-sm leading-relaxed text-pretty">
                  {f.note}
                </p>
              </div>,
            ])
          )}
        />

        <Swap
          active={gran.id}
          className="border-hairline mt-4 border-t pt-4"
          variants={Object.fromEntries(
            GRANULARITIES.map((g) => [
              g.id,
              <p
                key={g.id}
                className="text-foreground max-w-[68ch] text-sm leading-relaxed text-pretty"
              >
                <span className="mr-2 font-medium">
                  <span className="num">{g.scales}</span> scale{" "}
                  {g.scales === 1 ? "factor" : "factors"}
                </span>
                {g.detail}
              </p>,
            ])
          )}
        />
      </div>

      <Adjust>
        <ElasticSlider
          label="Number format"
          value={fmtIdx}
          onValueChange={setFmtIdx}
          min={0}
          max={FORMATS.length - 1}
          step={1}
          formatValue={(v) => FORMATS[v].name}
        />
        <ElasticSlider
          label="Granularity"
          value={granIdx}
          onValueChange={setGranIdx}
          min={0}
          max={GRANULARITIES.length - 1}
          step={1}
          formatValue={(v) => GRANULARITIES[v].label}
        />
      </Adjust>
    </Figure>
  );
}
