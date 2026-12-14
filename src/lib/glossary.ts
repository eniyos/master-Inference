import glossaryData from "@/data/glossary.json";

export interface GlossaryEntry {
  term: string;
  definition: string;
}

export const GLOSSARY: GlossaryEntry[] = glossaryData as GlossaryEntry[];

const BY_TERM = new Map<string, string>();
for (const entry of GLOSSARY) {
  BY_TERM.set(entry.term.toLowerCase(), entry.definition);
}

const TERM_ALIASES: Record<string, string> = {
  "tensor core": "Core (Tensor)",
  "high bandwidth memory (hbm)": "High-Bandwidth Memory (HBM)",
  "static random-access memory (sram)": "L0/L1/L2 caches (GPU)",
  "disaggregated serving": "Disaggregation",
  "matrix multiplication (matmul)": "Matmul",
  "diffusion transformer (dit)": "Denoising model",
  "latency percentiles (p50, p90, p95, p99)": "Latency percentiles",
};

const SUPPLEMENTAL_DEFINITIONS: Record<string, string> = {
  runtime:
    "The inference engine and CUDA kernel stack on each GPU node responsible for scheduling requests, executing layers, and managing KV cache memory.",
  infrastructure:
    "The container, autoscaling, load-balancing, and multi-cloud GPU capacity layer that routes requests to healthy runtimes under latency SLOs.",
  tooling:
    "The observability, benchmarking, CI/CD canary rollout, and client streaming abstractions engineers use to operate models in production.",
  "grouped-query attention (gqa)":
    "An attention variant where multiple query heads share a smaller number of key and value heads, shrinking KV cache memory linearly without matching quality loss.",
  utilization:
    "The fraction of provisioned GPU memory bandwidth or compute cycles actively serving request work over time, determining effective per-token unit cost.",
  goodput:
    "Effective system throughput counting only tokens or requests delivered within target latency SLOs (such as TTFT and ITL), rather than raw capacity at arbitrary queuing delay.",
};

export function defineTerm(term: string): string {
  const key = term.toLowerCase();
  const exact = BY_TERM.get(key);
  if (exact) return exact;

  const alias = TERM_ALIASES[key];
  if (alias) {
    const aliased = BY_TERM.get(alias.toLowerCase());
    if (aliased) return aliased;
  }

  const supplemental = SUPPLEMENTAL_DEFINITIONS[key];
  if (supplemental) return supplemental;

  const fuzzy = GLOSSARY.find((e) => e.term.toLowerCase().startsWith(key));
  return fuzzy?.definition ?? "";
}

export function glossarySlug(term: string): string {
  return term
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
