export interface Subsection {
  id: string;
  number: string;
  title: string;
}

export interface Section {
  id: string;
  number: string;
  title: string;
  subsections?: Subsection[];
}

export interface Chapter {
  slug: string;
  number: number | null;
  kind: "chapter" | "appendix";
  title: string;
  tagline: string;
  summary: string;
  pages: [number, number];
  status: "ready" | "planned";
  sections: Section[];
}

const sec = (
  id: string,
  number: string,
  title: string,
  subsections?: Subsection[]
): Section => ({ id, number, title, subsections });

const sub = (id: string, number: string, title: string): Subsection => ({
  id,
  number,
  title,
});

export const CURRICULUM: Chapter[] = [
  {
    slug: "inference",
    number: 0,
    kind: "chapter",
    title: "Inference",
    tagline: "The three layers you have to get right",
    summary:
      "Training teaches a model what it knows. Inference is everything that happens afterward, every time someone uses it. Serving a generative model in production means solving three problems at once: runtime, infrastructure, and tooling. None of them can be skipped.",
    pages: [15, 22],
    status: "ready",
    sections: [
      sec("two-phases", "0.1", "Two phases, two disciplines"),
      sec("three-layers", "0.2", "The three layers"),
      sec("runtime-techniques", "0.3", "Six techniques that define the runtime"),
      sec("scale-changes-problem", "0.4", "Scale changes the problem"),
      sec("abstraction", "0.5", "Where to put the abstraction"),
      sec("map", "0.6", "A map of what follows"),
    ],
  },
  {
    slug: "prerequisites",
    number: 1,
    kind: "chapter",
    title: "Prerequisites",
    tagline: "The decisions you make before you optimize anything",
    summary:
      "Every inference optimization is an answer to a question about your product. Before touching a kernel, you need to know what you are building, which model you are serving, and what 'fast enough' means in numbers rather than adjectives.",
    pages: [23, 38],
    status: "ready",
    sections: [
      sec("scale-and-specialization", "1.1", "Scale and specialization"),
      sec("about-your-app", "1.2", "About your app", [
        sub("ai-native", "1.2.1", "AI-native applications"),
        sub("online-offline", "1.2.2", "Online versus offline"),
        sub("consumer-b2b", "1.2.3", "Consumer versus B2B"),
      ]),
      sec("model-selection", "1.3", "Model selection", [
        sub("model-evaluation", "1.3.1", "Model evaluation"),
        sub("fine-tuning", "1.3.2", "Fine-tuning for domain-specific quality"),
        sub("distillation", "1.3.3", "Distillation"),
      ]),
      sec("latency-throughput", "1.4", "Measuring latency and throughput", [
        sub("percentiles", "1.4.1", "Latency percentiles"),
        sub("end-to-end", "1.4.2", "End-to-end metrics"),
      ]),
    ],
  },
  {
    slug: "models",
    number: 2,
    kind: "chapter",
    title: "Models",
    tagline: "Architecture, and where the time actually goes",
    summary:
      "At serving time, a model is a long chain of matrix multiplications. This chapter builds up from a linear layer to a transformer block to a diffusion pipeline, then does the arithmetic that tells you whether your bottleneck is memory bandwidth or compute: the calculation worth doing once to build the intuition.",
    pages: [39, 70],
    status: "ready",
    sections: [
      sec("neural-networks", "2.1", "Neural networks", [
        sub("matmul", "2.1.1", "Linear layers and matmul"),
        sub("activations", "2.1.2", "Activation functions"),
      ]),
      sec("llm-mechanics", "2.2", "LLM inference mechanics", [
        sub("llm-architecture", "2.2.1", "LLM architecture"),
        sub("transformer-blocks", "2.2.2", "Transformer blocks"),
        sub("attention", "2.2.3", "Attention"),
        sub("moe", "2.2.4", "Mixture of Experts models"),
      ]),
      sec("image-mechanics", "2.3", "Image generation inference mechanics", [
        sub("image-architecture", "2.3.1", "Image generation model architecture"),
        sub("few-step", "2.3.2", "Few-step image generation models"),
        sub("video-generation", "2.3.3", "Video generation"),
      ]),
      sec("bottlenecks", "2.4", "Calculating inference bottlenecks", [
        sub(
          "arithmetic-intensity",
          "2.4.1",
          "Ops:byte ratio and arithmetic intensity"
        ),
        sub("llm-bottlenecks", "2.4.2", "LLM inference bottlenecks"),
        sub(
          "image-bottlenecks",
          "2.4.3",
          "Image generation inference bottlenecks"
        ),
      ]),
      sec("optimizing-attention", "2.5", "Optimizing attention"),
    ],
  },
  {
    slug: "hardware",
    number: 3,
    kind: "chapter",
    title: "Hardware",
    tagline: "Reading a GPU spec sheet like it means something",
    summary:
      "Compute, memory, and the bandwidth between them. This chapter takes apart a modern datacenter GPU, disambiguates NVIDIA's architecture names and SKUs, and covers what changes when a model no longer fits on one card.",
    pages: [71, 92],
    status: "ready",
    sections: [
      sec("gpu-architecture", "3.1", "GPU architecture", [
        sub("compute", "3.1.1", "Compute"),
        sub("memory-caches", "3.1.2", "Memory and caches"),
      ]),
      sec("generations", "3.2", "GPU architecture generations", [
        sub("hopper", "3.2.1", "Hopper GPUs"),
        sub("ada", "3.2.2", "Ada Lovelace GPUs"),
        sub("blackwell", "3.2.3", "Blackwell GPUs"),
        sub("rubin", "3.2.4", "Rubin GPUs"),
        sub("grace-vera", "3.2.5", "Grace and Vera CPUs"),
      ]),
      sec("instances", "3.3", "Instances", [
        sub("multi-gpu", "3.3.1", "Multi-GPU instances"),
        sub("mig", "3.3.2", "Multi-instance GPUs"),
      ]),
      sec("other-accelerators", "3.4", "Other datacenter accelerator options"),
      sec("local-inference", "3.5", "Local inference", [
        sub("desktop", "3.5.1", "Desktop inference"),
        sub("mobile", "3.5.2", "Mobile inference"),
      ]),
    ],
  },
  {
    slug: "software",
    number: 4,
    kind: "chapter",
    title: "Software",
    tagline: "From CUDA kernels to inference engines",
    summary:
      "The stack between a model file and a served token: CUDA, PyTorch, the model formats, and the three inference engines that most production deployments actually run on: vLLM, SGLang, and TensorRT-LLM.",
    pages: [93, 116],
    status: "ready",
    sections: [
      sec("cuda", "4.1", "CUDA", [
        sub("kernels", "4.1.1", "CUDA kernels for inference"),
        sub("kernel-selection", "4.1.2", "CUDA kernel selection"),
        sub(
          "kernel-fusion",
          "4.1.3",
          "Reducing memory accesses with kernel fusion"
        ),
      ]),
      sec("frameworks", "4.2", "Deep learning frameworks and libraries", [
        sub("pytorch", "4.2.1", "PyTorch"),
        sub("file-formats", "4.2.2", "Model file formats"),
        sub("onnx-tensorrt", "4.2.3", "ONNX Runtime and TensorRT"),
        sub("transformers-diffusers", "4.2.4", "Transformers and Diffusers"),
      ]),
      sec("engines", "4.3", "Inference engines", [
        sub("vllm", "4.3.1", "vLLM"),
        sub("sglang", "4.3.2", "SGLang"),
        sub("tensorrt-llm", "4.3.3", "TensorRT-LLM"),
      ]),
      sec("dynamo", "4.4", "NVIDIA Dynamo"),
      sec("benchmarking", "4.5", "Performance benchmarking and load testing", [
        sub("benchmark-tooling", "4.5.1", "Performance benchmarking tooling"),
        sub("benchmark-tips", "4.5.2", "Performance benchmarking tips"),
        sub("profiling", "4.5.3", "Profiling performance"),
      ]),
    ],
  },
  {
    slug: "techniques",
    number: 5,
    kind: "chapter",
    title: "Techniques",
    tagline: "The optimizations that move the numbers",
    summary:
      "Quantization, speculative decoding, KV cache re-use, model parallelism, and disaggregation. Each one trades precision, memory, complexity, or hardware for latency or throughput. This chapter is about knowing which trade you are making.",
    pages: [117, 152],
    status: "ready",
    sections: [
      sec("quantization", "5.1", "Quantization", [
        sub("number-formats", "5.1.1", "Number formats"),
        sub("quant-approaches", "5.1.2", "Quantization approaches"),
        sub("quality-impact", "5.1.3", "Measuring quality impact"),
      ]),
      sec("speculative-decoding", "5.2", "Speculative decoding", [
        sub("draft-target", "5.2.1", "Draft-target speculative decoding"),
        sub("medusa", "5.2.2", "Medusa"),
        sub("eagle", "5.2.3", "EAGLE"),
        sub("ngram", "5.2.4", "N-gram speculation and lookahead decoding"),
      ]),
      sec("caching", "5.3", "Caching", [
        sub("prefix-caching", "5.3.1", "Prefix caching and KV cache re-use"),
        sub("cache-storage", "5.3.2", "Where to store the KV cache"),
        sub("cache-aware-routing", "5.3.3", "Cache-aware routing"),
        sub("long-context", "5.3.4", "Long context handling"),
      ]),
      sec("parallelism", "5.4", "Model parallelism", [
        sub("tensor-parallelism", "5.4.1", "Tensor parallelism for lower latency"),
        sub(
          "expert-parallelism",
          "5.4.2",
          "Expert parallelism for higher throughput"
        ),
        sub("multi-node", "5.4.3", "Multi-node inference"),
      ]),
      sec("disaggregation", "5.5", "Disaggregation", [
        sub("how-disagg-works", "5.5.1", "How disaggregation works"),
        sub("when-disagg", "5.5.2", "When to use disaggregation"),
        sub(
          "dynamic-disagg",
          "5.5.3",
          "Dynamic disaggregation with NVIDIA Dynamo"
        ),
      ]),
    ],
  },
  {
    slug: "modalities",
    number: 6,
    kind: "chapter",
    title: "Modalities",
    tagline: "Beyond text: vision, speech, embeddings, pixels",
    summary:
      "Most non-text models are transformer variants, which means the LLM toolkit mostly transfers. Image and video generation are the exception: different architecture, different bottlenecks, different optimizations.",
    pages: [153, 176],
    status: "ready",
    sections: [
      sec("vlms", "6.1", "Vision language models", [
        sub(
          "video-processing",
          "6.1.1",
          "Video processing for vision language models"
        ),
        sub("omni-modal", "6.1.2", "Omni-modal models"),
      ]),
      sec("embeddings", "6.2", "Embedding models", [
        sub("embedding-architecture", "6.2.1", "Embedding model architecture"),
        sub("embedding-inference", "6.2.2", "Embedding model inference"),
      ]),
      sec("asr", "6.3", "ASR models", [
        sub("single-chunk", "6.3.1", "Single-chunk latency optimization"),
        sub("long-file", "6.3.2", "Long file latency optimization"),
        sub("diarization", "6.3.3", "Diarization"),
      ]),
      sec("tts", "6.4", "TTS models", [
        sub("streaming-tts", "6.4.1", "Streaming real-time text to speech"),
        sub("speech-to-speech", "6.4.2", "Speech-to-speech models"),
      ]),
      sec("image-models", "6.5", "Image generation models", [
        sub("image-kernels", "6.5.1", "Image generation kernel optimization"),
        sub(
          "one-weird-trick",
          "6.5.2",
          "One weird trick for faster image generation"
        ),
      ]),
      sec("video-models", "6.6", "Video generation models", [
        sub("video-attention", "6.6.1", "Attention optimization and quantization"),
        sub("context-parallelism", "6.6.2", "Context parallelism"),
      ]),
    ],
  },
  {
    slug: "production",
    number: 7,
    kind: "chapter",
    title: "Production",
    tagline: "The infrastructure around the model",
    summary:
      "Containers, autoscaling, cold starts, multi-cloud capacity, zero-downtime deploys, and the client code on the other end. A perfectly optimized runtime still falls over if the infrastructure around it cannot get GPUs when traffic arrives.",
    pages: [177, 208],
    status: "ready",
    sections: [
      sec("containerization", "7.1", "Containerization", [
        sub("dependencies", "7.1.1", "Dependency management"),
        sub("nims", "7.1.2", "NIMs"),
      ]),
      sec("autoscaling", "7.2", "Autoscaling", [
        sub("concurrency-batching", "7.2.1", "Concurrency and batch sizing"),
        sub("cold-starts", "7.2.2", "Cold starts"),
        sub("routing", "7.2.3", "Routing, load balancing, and queueing"),
        sub("scale-to-zero", "7.2.4", "Scale to zero"),
        sub("component-scaling", "7.2.5", "Independent component scaling"),
      ]),
      sec("multi-cloud", "7.3", "Multi-cloud capacity management", [
        sub("procurement", "7.3.1", "GPU procurement"),
        sub("geo-routing", "7.3.2", "Geo-aware load balancing"),
        sub("reliability", "7.3.3", "Building for reliability"),
        sub("security", "7.3.4", "Security and compliance"),
      ]),
      sec("testing-deployment", "7.4", "Testing and deployment", [
        sub("zero-downtime", "7.4.1", "Zero-downtime deployment"),
        sub("cost-estimation", "7.4.2", "Cost estimation"),
        sub("observability", "7.4.3", "Observability"),
      ]),
      sec("client-code", "7.5", "Client code", [
        sub("client-latency", "7.5.1", "Client latency overhead"),
        sub("async-inference", "7.5.2", "Asynchronous inference"),
        sub(
          "streaming-protocols",
          "7.5.3",
          "Streaming and protocol support"
        ),
      ]),
      sec("closing", "7.6", "Where this leaves you"),
    ],
  },
  {
    slug: "glossary",
    number: null,
    kind: "appendix",
    title: "Glossary",
    tagline: "Every term, defined once",
    summary:
      "A searchable reference for the vocabulary of inference engineering, from arithmetic intensity to voice activity detection.",
    pages: [209, 230],
    status: "ready",
    sections: [],
  },
  {
    slug: "reading",
    number: null,
    kind: "appendix",
    title: "Further reading",
    tagline: "The papers and posts worth your time",
    summary:
      "Primary sources grouped by area: architecture, developer tools, frontier open models, GPU infrastructure, optimization research, and evaluation.",
    pages: [231, 256],
    status: "ready",
    sections: [
      sec("architecture", "B.1", "Architecture"),
      sec("developer-tools", "B.2", "Developer tools"),
      sec("frontier-models", "B.3", "Frontier open models"),
      sec("gpu-infrastructure", "B.4", "GPU infrastructure"),
      sec("optimization-research", "B.5", "Inference optimization research"),
      sec("evaluation", "B.6", "Intelligence evaluation"),
    ],
  },
];

export function getTransitionType(
  fromSlug: string | undefined,
  toSlug: string
): "nav-forward" | "nav-back" {
  const fromIdx = CURRICULUM.findIndex((c) => c.slug === fromSlug);
  const toIdx = CURRICULUM.findIndex((c) => c.slug === toSlug);
  if (fromIdx === -1 || toIdx === -1) return "nav-forward";
  return toIdx < fromIdx ? "nav-back" : "nav-forward";
}

export function resolveChapterPath(pathname: string): {
  chapter?: Chapter;
  section?: Section;
} {
  if (!pathname.startsWith("/chapters/")) return {};
  const [slug, secId] = pathname.slice(10).split("/");
  const chapter = slug ? CURRICULUM.find((c) => c.slug === slug) : undefined;
  if (!chapter) return {};
  return {
    chapter,
    section: secId ? chapter.sections.find((s) => s.id === secId) : undefined,
  };
}

export function chapterKindLabel(chapter: Chapter): string {
  if (chapter.kind === "chapter") return `Chapter ${chapter.number}`;
  if (chapter.kind === "appendix") return "Appendix";
  return "Front matter";
}

export function hasStandaloneSections(chapter: Chapter): boolean {
  return chapter.kind === "chapter";
}

export function sectionHref(slug: string, sectionId: string): string {
  return `/chapters/${slug}/${sectionId}`;
}

export function getAdjacentSections(slug: string, sectionId: string) {
  const chaptersOnly = CURRICULUM.filter((c) => c.kind === "chapter");
  const flat: Array<{
    href: string;
    label: string;
    number: string;
    slug: string;
  }> = [];
  for (const ch of chaptersOnly) {
    for (const s of ch.sections) {
      flat.push({
        href: sectionHref(ch.slug, s.id),
        label: s.title,
        number: s.number,
        slug: ch.slug,
      });
    }
  }
  const idx = flat.findIndex((item) => item.href === sectionHref(slug, sectionId));
  return {
    prev: idx > 0 ? flat[idx - 1] : null,
    next: idx >= 0 && idx < flat.length - 1 ? flat[idx + 1] : null,
  };
}
