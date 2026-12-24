import type { Metadata } from "next";
import { ArrowRightUpIcon } from "@/components/icons";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Further reading",
  description:
    "Primary sources grouped by area: architecture, developer tools, frontier open models, GPU infrastructure, optimization research, and evaluation.",
  path: "/chapters/reading",
});

interface ReadingItem {
  title: string;
  authors: string;
  note: string;
  url: string;
}

const GROUPS: Array<{
  id: string;
  number: string;
  title: string;
  items: ReadingItem[];
}> = [
  {
    id: "architecture",
    number: "B.1",
    title: "Architecture",
    items: [
      {
        title: "Attention Is All You Need",
        authors: "Vaswani et al., 2017",
        note: "The original transformer paper establishing scaled dot-product self-attention and multi-head blocks.",
        url: "https://arxiv.org/abs/1706.03762",
      },
      {
        title: "RoFormer: Enhanced Transformer with Rotary Position Embedding",
        authors: "Su et al., 2021",
        note: "Rotary positional embeddings (RoPE), used in nearly every modern open-weight LLM.",
        url: "https://arxiv.org/abs/2104.09864",
      },
      {
        title: "GQA: Training Generalized Multi-Query Transformer Models",
        authors: "Ainslie et al., 2023",
        note: "Grouped-query attention reduces KV cache size linearly with the number of query groups per KV head.",
        url: "https://arxiv.org/abs/2305.13245",
      },
      {
        title: "DeepSeek-V2 & Multi-Head Latent Attention (MLA)",
        authors: "DeepSeek-AI, 2024",
        note: "Low-rank key-value joint compression that cuts KV cache footprint further than GQA.",
        url: "https://arxiv.org/abs/2405.04434",
      },
      {
        title: "Scalable Diffusion Models with Transformers (DiT)",
        authors: "Peebles & Xie, 2023",
        note: "Replacing convolutional U-Nets with transformer blocks in image and video diffusion models.",
        url: "https://arxiv.org/abs/2212.09748",
      },
    ],
  },
  {
    id: "developer-tools",
    number: "B.2",
    title: "Developer tools",
    items: [
      {
        title: "vLLM Documentation & PagedAttention",
        authors: "UC Berkeley / vLLM Project",
        note: "The most broadly supported open-source LLM serving engine and its virtual-memory KV allocator.",
        url: "https://docs.vllm.ai/",
      },
      {
        title: "SGLang: Efficient Execution of Structured Language Model Programs",
        authors: "LMSYS Org",
        note: "RadixAttention prefix reuse, zero-overhead CPU scheduler, and large-scale MoE serving.",
        url: "https://docs.sglang.ai/",
      },
      {
        title: "NVIDIA TensorRT-LLM",
        authors: "NVIDIA",
        note: "Compiled engine graphs and fused kernels tuned specifically for NVIDIA datacenter GPUs.",
        url: "https://nvidia.github.io/TensorRT-LLM/",
      },
      {
        title: "NVIDIA Dynamo",
        authors: "NVIDIA",
        note: "Distributed inference framework for disaggregated prefill/decode pools and KV-aware routing.",
        url: "https://github.com/ai-dynamo/dynamo",
      },
    ],
  },
  {
    id: "frontier-models",
    number: "B.3",
    title: "Frontier open models",
    items: [
      {
        title: "Llama 3 Herd of Models",
        authors: "Meta AI, 2024",
        note: "Dense 8B, 70B, and 405B transformers with GQA and long-context RoPE scaling.",
        url: "https://arxiv.org/abs/2407.21783",
      },
      {
        title: "DeepSeek-V3 Technical Report",
        authors: "DeepSeek-AI, 2024",
        note: "671B MoE with 37B active parameters, FP8 mixed-precision training, and multi-token prediction.",
        url: "https://arxiv.org/abs/2412.19437",
      },
      {
        title: "Qwen2.5 & Qwen3 Technical Reports",
        authors: "Qwen Team",
        note: "Dense and MoE open models across coding, reasoning, audio, and vision-language tasks.",
        url: "https://arxiv.org/abs/2412.15115",
      },
    ],
  },
  {
    id: "gpu-infrastructure",
    number: "B.4",
    title: "GPU infrastructure",
    items: [
      {
        title: "NVIDIA Hopper Architecture In-Depth",
        authors: "NVIDIA Technical Blog",
        note: "H100 SM layout, Transformer Engine with FP8, and NVLink 4.0.",
        url: "https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/",
      },
      {
        title: "NVIDIA Blackwell Architecture Technical Brief",
        authors: "NVIDIA",
        note: "Dual-die B200, 8 TB/s HBM3e bandwidth, FP4 microscaling, and NVLink 5.",
        url: "https://resources.nvidia.com/en-us-blackwell-architecture",
      },
      {
        title: "Inference Engineering (The Source Book)",
        authors: "Philip Kiely, Baseten",
        note: "The full book this interactive site accompanies, covering runtime, infrastructure, and tooling.",
        url: "https://www.baseten.co/inference-engineering/",
      },
    ],
  },
  {
    id: "optimization-research",
    number: "B.5",
    title: "Inference optimization research",
    items: [
      {
        title: "FlashAttention-2 & FlashAttention-3",
        authors: "Tri Dao et al., 2023–2024",
        note: "IO-aware exact attention tiling in SRAM that avoids materializing the N×N attention matrix in HBM.",
        url: "https://arxiv.org/abs/2307.08691",
      },
      {
        title: "Efficient Memory Management for Large Language Model Serving with PagedAttention",
        authors: "Kwon et al., 2023",
        note: "Eliminating internal and external KV cache fragmentation via non-contiguous memory blocks.",
        url: "https://arxiv.org/abs/2309.06180",
      },
      {
        title: "Fast Inference from Transformers via Speculative Decoding",
        authors: "Leviathan et al., 2023",
        note: "Rejection-sampling acceptance rule preserving the target distribution exactly while emitting multiple tokens per step.",
        url: "https://arxiv.org/abs/2211.17192",
      },
      {
        title: "EAGLE-2 / EAGLE-3: Speculative Sampling with Feature-Level Extrapolation",
        authors: "Li et al., 2024–2025",
        note: "Lightweight draft heads attached directly to target hidden states for higher acceptance rates.",
        url: "https://arxiv.org/abs/2406.16858",
      },
      {
        title: "DistServe: Disaggregating Prefill and Decoding for Goodput-Optimized LLM Serving",
        authors: "Zhong et al., 2024",
        note: "Separating compute-bound prefill and bandwidth-bound decode onto independent GPU pools.",
        url: "https://arxiv.org/abs/2401.09670",
      },
      {
        title: "AWQ: Activation-aware Weight Quantization",
        authors: "Lin et al., 2023",
        note: "Protecting the small fraction of salient weight channels so INT4 weights retain quality.",
        url: "https://arxiv.org/abs/2306.00978",
      },
    ],
  },
  {
    id: "evaluation",
    number: "B.6",
    title: "Intelligence evaluation",
    items: [
      {
        title: "LLM Math: Worked Inference Math in NumPy",
        authors: "Philip Kiely / AvidLive",
        note: "Interactive mathematical derivations for attention, KV cache sizing, roofline arithmetic intensity, and quantization.",
        url: "https://avidlive.ai/llm-math",
      },
      {
        title: "GPQA: A Graduate-Level Google-Proof Q&A Benchmark",
        authors: "Rein et al., 2023",
        note: "Reasoning benchmark frequently used to measure quantization or distillation quality impact.",
        url: "https://arxiv.org/abs/2311.12022",
      },
      {
        title: "Artificial Analysis: LLM Performance & Latency Leaderboards",
        authors: "Artificial Analysis",
        note: "Independent tracking of TTFT, tokens/sec, price, and quality across inference providers.",
        url: "https://artificialanalysis.ai/",
      },
    ],
  },
];

export default function ReadingPage() {
  return (
    <div className="page-settle">
      <header className="mb-12">
        <div className="label-mono">Appendix B · Pages 231–256</div>
        <h1 className="mt-3 font-serif text-[2.1rem] leading-[1.08] font-medium tracking-[-0.022em] sm:text-[2.5rem]">
          Further reading
        </h1>
        <p className="text-muted-foreground mt-4 max-w-[38rem] font-serif text-[1.0625rem] leading-[1.65] text-pretty">
          The papers and posts worth your time. Primary sources grouped by area:
          architecture, developer tools, frontier open models, GPU
          infrastructure, optimization research, and evaluation.
        </p>
      </header>

      <div className="flex flex-col gap-10">
        {GROUPS.map((group) => (
          <section key={group.id}>
            <h2
              id={group.id}
              className="border-hairline flex scroll-mt-24 items-baseline gap-3 border-b pb-2.5"
            >
              <span className="num text-signal text-[0.6875rem] tracking-[0.08em]">
                {group.number}
              </span>
              <span className="font-serif text-[1.3rem] font-medium tracking-[-0.018em]">
                {group.title}
              </span>
            </h2>
            <ul className="mt-1">
              {group.items.map((item) => (
                <li key={item.title} className="border-hairline border-b last:border-b-0">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-start justify-between gap-6 py-4"
                  >
                    <span className="min-w-0">
                      <span className="group-hover:text-signal block font-serif text-[1.0625rem] leading-snug font-medium tracking-[-0.01em] transition-colors">
                        {item.title}
                      </span>
                      <span className="num text-muted-foreground/70 mt-1 block text-[0.625rem] tracking-[0.07em] uppercase">
                        {item.authors}
                      </span>
                      <span className="text-foreground/70 mt-2 block font-serif text-[0.9375rem] leading-[1.6] text-pretty">
                        {item.note}
                      </span>
                    </span>
                    <ArrowRightUpIcon className="text-muted-foreground/40 group-hover:text-signal mt-1.5 size-3.5 shrink-0 transition-colors" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
