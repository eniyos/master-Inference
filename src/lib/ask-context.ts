import {
  CURRICULUM,
  resolveChapterPath,
  sectionHref,
} from "@/lib/curriculum";
import { GLOSSARY } from "@/lib/glossary";

export interface ReadRef {
  tool: string;
  path: string | null;
}

const TOPIC_KNOWLEDGE: Array<{
  keywords: string[];
  path: string;
  answer: string;
}> = [
  {
    keywords: ["ttft", "first token", "prefill", "latency", "start fast"],
    path: "/chapters/prerequisites/latency-throughput",
    answer:
      "Time to first token (TTFT) is governed by **prefill** — processing the entire input prompt in one parallel forward pass before the first output token can be sampled.\n\nBecause prefill multiplies the full prompt matrix against model weights all at once, it is **compute bound** on datacenter GPUs. TTFT scales with prompt length, GPU FLOPS, prefix cache hit rate, and queuing delay. You can explore the split between prefill and decode interactively in /chapters/prerequisites/latency-throughput or tune prefix cache hit rates in /chapters/techniques/caching.",
  },
  {
    keywords: [
      "decode",
      "memory bound",
      "bandwidth",
      "tokens per second",
      "tps",
      "roofline",
    ],
    path: "/chapters/models/bottlenecks",
    answer:
      "Autoregressive decode emits one token per forward pass, and every pass must read **all model weights** (plus the active KV cache) from HBM into on-chip SRAM to produce a single token per sequence.\n\nAt batch size 1, arithmetic intensity is ~1 FLOP/byte, whereas an H100's ridge point is ~295 FLOP/byte. That leaves tensor cores mostly idle waiting on memory bandwidth. Continuous batching raises arithmetic intensity toward the ridge, and quantization cuts the bytes moved per pass. See /chapters/models/bottlenecks and /chapters/hardware/gpu-architecture.",
  },
  {
    keywords: ["dedicated", "per token", "api", "cost", "crossover", "utilization"],
    path: "/chapters/prerequisites/scale-and-specialization",
    answer:
      "Shared per-token APIs cost nothing when idle and scale linearly with volume. Dedicated GPUs are a **step function**: you pay the full hourly rate for every provisioned card whether it is saturated or idle overnight.\n\nDedicated beats per-token billing once sustained traffic keeps GPUs utilized above the crossover volume. Low overnight utilization pushes that crossover much farther right, while autoscaling and cold-start speed determine how closely your fleet can track spiky demand. See /chapters/prerequisites/scale-and-specialization and /chapters/production/autoscaling.",
  },
  {
    keywords: [
      "disaggregation",
      "disaggregate",
      "prefill pool",
      "decode pool",
      "dynamo",
    ],
    path: "/chapters/techniques/disaggregation",
    answer:
      "Disaggregation splits **prefill** (compute bound) and **decode** (memory-bandwidth bound) onto separate worker pools so prefill bursts never stall in-flight token streams for other users.\n\nEach pool scales on its own bottleneck signal and can even run different hardware or parallelism strategies. The tradeoff is network bandwidth and operational complexity: the full KV cache for each request must transfer across NVLink or RDMA between pools, which pays off only at meaningful scale. See /chapters/techniques/disaggregation.",
  },
  {
    keywords: ["kv cache", "vram", "memory", "oom", "batch size", "gqa"],
    path: "/chapters/models/llm-mechanics",
    answer:
      "Model weights occupy a fixed slice of VRAM determined by parameter count and precision. The **KV cache** grows dynamically with context length, number of layers/KV heads, and concurrent batch size — and it is usually what caps maximum batch size.\n\nGrouped-query attention (GQA), FP8 KV quantization, PagedAttention, and prefix caching all shrink or share this footprint. Try the VRAM & batch calculator in /chapters/models/llm-mechanics and /chapters/techniques/caching.",
  },
  {
    keywords: [
      "quantization",
      "fp8",
      "fp4",
      "nvfp4",
      "bf16",
      "precision",
      "outliers",
    ],
    path: "/chapters/techniques/quantization",
    answer:
      "Quantization lowers weight and/or activation precision (for example BF16 → FP8 or NVFP4) to cut memory bandwidth in decode and unlock higher tensor-core throughput in prefill.\n\nFloating-point formats preserve exponent dynamic range for outlier activations, while fine-grained block scaling (such as 16- or 32-element blocks) keeps local outliers from distorting an entire tensor. Always validate quality against task baselines. See /chapters/techniques/quantization.",
  },
  {
    keywords: ["speculative", "draft", "eagle", "medusa", "acceptance"],
    path: "/chapters/techniques/speculative-decoding",
    answer:
      "Speculative decoding breaks the one-token-per-pass serial bottleneck by using a cheap draft model (or extra heads like EAGLE/Medusa) to propose `k` tokens, then verifying all `k` in a single parallel target forward pass.\n\nRejection sampling preserves the exact target distribution, but the first rejected draft invalidates everything after it — so low acceptance rates or heavy batching can make speculation slower than standard decoding. See /chapters/techniques/speculative-decoding.",
  },
  {
    keywords: [
      "vllm",
      "sglang",
      "tensorrt",
      "engine",
      "pagedattention",
      "radix",
    ],
    path: "/chapters/software/engines",
    answer:
      "Production LLM engines trade flexibility against peak compiled speed. **vLLM** offers broad day-zero model coverage and `PagedAttention`, **SGLang** pairs `RadixAttention` prefix reuse with low CPU scheduling overhead, and **TensorRT-LLM** compiles static graphs down to hand-tuned FP8/NVFP4 Tensor Core kernels. Compare workloads in /chapters/software/engines and /chapters/software/cuda.",
  },
  {
    keywords: ["cold start", "autoscale", "autoscaling", "scale to zero"],
    path: "/chapters/production/autoscaling",
    answer:
      "Cold start time spans image pull, container startup, model weight streaming into VRAM, and CUDA graph capture. Even a fast 15-second cold start breaks latency SLOs if concurrency spikes faster than new replicas come online. Compare scaling strategies in /chapters/production/autoscaling.",
  },
];

export function retrieveBookContext(question: string, pathname?: string) {
  const qLower = question.toLowerCase();
  const words = qLower
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2);

  const matchedTopic = TOPIC_KNOWLEDGE.find((t) =>
    t.keywords.some((kw) => qLower.includes(kw))
  );

  const sectionHits: Array<{
    path: string;
    title: string;
    score: number;
    context: string;
  }> = [];

  for (const ch of CURRICULUM) {
    const chPath = `/chapters/${ch.slug}`;
    let chScore = 0;
    if (qLower.includes(ch.title.toLowerCase())) chScore += 4;
    for (const w of words) {
      if (ch.summary.toLowerCase().includes(w)) chScore += 1;
      if (ch.tagline.toLowerCase().includes(w)) chScore += 1;
    }
    if (chScore > 0) {
      sectionHits.push({
        path: chPath,
        title: ch.title,
        score: chScore,
        context: `${ch.title}: ${ch.summary}`,
      });
    }

    for (const sec of ch.sections) {
      const secPath =
        ch.kind === "chapter"
          ? sectionHref(ch.slug, sec.id)
          : `${chPath}#${sec.id}`;
      const subsText = (sec.subsections ?? []).map((s) => s.title).join("; ");
      const haystack = `${sec.title} ${subsText}`.toLowerCase();
      let secScore = 0;
      if (qLower.includes(sec.title.toLowerCase())) secScore += 5;
      for (const w of words) {
        if (haystack.includes(w)) secScore += 2;
      }
      if (secScore > 0) {
        sectionHits.push({
          path: secPath,
          title: sec.title,
          score: secScore,
          context: `${sec.number} ${sec.title} (${secPath})${
            subsText ? ` — Subsections: ${subsText}` : ""
          }`,
        });
      }
    }
  }

  sectionHits.sort((a, b) => b.score - a.score);
  const topSections = sectionHits.slice(0, 4);

  const glossaryHits = GLOSSARY.map((g) => {
    const t = g.term.toLowerCase();
    const d = g.definition.toLowerCase();
    let score = 0;
    if (qLower.includes(t)) score += 6;
    for (const w of words) {
      if (t.includes(w)) score += 3;
      else if (d.includes(w)) score += 1;
    }
    return { entry: g, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((x) => x.entry);

  const reads: ReadRef[] = [{ tool: "list_pages", path: null }];
  const seenPaths = new Set<string>();
  const addRead = (path: string) => {
    if (seenPaths.has(path)) return;
    seenPaths.add(path);
    reads.push({ tool: "read_page", path });
  };

  if (matchedTopic) addRead(matchedTopic.path);
  for (const s of topSections.slice(0, 3)) addRead(s.path);
  if (glossaryHits.length > 0 && seenPaths.size < 4) {
    addRead("/chapters/glossary");
  }

  const currentLoc = pathname ? resolveChapterPath(pathname) : {};
  const currentContext = currentLoc.chapter
    ? `Reader is currently viewing ${
        currentLoc.section
          ? `${currentLoc.section.number} ${currentLoc.section.title} (/chapters/${currentLoc.chapter.slug}/${currentLoc.section.id})`
          : `${currentLoc.chapter.title} (/chapters/${currentLoc.chapter.slug})`
      }.`
    : "";

  const contextBlocks: string[] = [];
  if (currentContext) contextBlocks.push(currentContext);
  if (matchedTopic) {
    contextBlocks.push(`Topic note (${matchedTopic.path}):\n${matchedTopic.answer}`);
  }
  if (topSections.length > 0) {
    contextBlocks.push(
      `Relevant book sections:\n${topSections.map((s) => `- ${s.context}`).join("\n")}`
    );
  }
  if (glossaryHits.length > 0) {
    contextBlocks.push(
      `Glossary definitions:\n${glossaryHits
        .map((g) => `- ${g.term}: ${g.definition}`)
        .join("\n")}`
    );
  }

  const systemPrompt = [
    "You are the interactive AI tutor inside **Master Inference**, an engineering handbook covering generative AI inference in production (prefill vs. decode, roofline bounds, CUDA kernels, serving engines, quantization, speculative decoding, KV caching, parallelism, disaggregation, modalities, and production ops).",
    "Answer concisely, concretely, and accurately for systems/ML engineers.",
    "Formatting rules: use clean Markdown (`**bold**`, `` `code` ``, short paragraphs or bullets). When referencing sections from the context below, write their exact relative paths inline like `/chapters/techniques/quantization` (do not invent paths that are not listed below).",
    contextBlocks.length > 0
      ? `\nReference context from the book:\n${contextBlocks.join("\n\n")}`
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  let fallbackAnswer: string;
  if (matchedTopic) {
    fallbackAnswer = matchedTopic.answer;
  } else if (glossaryHits.length > 0 || topSections.length > 0) {
    const parts: string[] = [];
    for (const g of glossaryHits.slice(0, 3)) {
      parts.push(`**${g.term}** — ${g.definition}`);
    }
    if (topSections.length > 0) {
      parts.push(
        `Relevant sections in the guide: ${topSections
          .slice(0, 3)
          .map((s) => s.path)
          .join(", ")}.`
      );
    }
    fallbackAnswer = parts.join("\n\n");
  } else {
    addRead("/chapters/inference");
    fallbackAnswer =
      "Master Inference covers the full inference stack from model architecture and roofline bottlenecks to hardware, serving engines, optimizations, modalities, and production operations.\n\nStart with /chapters/inference/two-phases for the core split between prefill and decode, or browse terms in /chapters/glossary.";
  }

  return { reads, systemPrompt, fallbackAnswer };
}
