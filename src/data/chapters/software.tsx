import * as React from "react";
import { BodyLink } from "@/components/book/body-link";
import { Term } from "@/components/book/term";
import { EngineSelector } from "@/components/simulators/engine-selector";
import { KernelFusion } from "@/components/simulators/kernel-fusion";
import { defineTerm } from "@/lib/glossary";

export const SOFTWARE_SECTIONS: Record<string, () => React.ReactNode> = {
  cuda: () => (
    <>
      <p>
        Every framework, quantization scheme, and serving runtime ultimately
        executes on <Term definition={defineTerm("CUDA")}>CUDA</Term>—NVIDIA’s
        parallel programming platform and kernel scheduler. Understanding why
        kernels stall on launch latency or global HBM round-trips clarifies why
        dedicated inference engines outperform raw Python code by multiples.
      </p>
      <section>
        <h2
          id="kernels"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          4.1.1 CUDA kernels for inference
        </h2>
        <p>
          A <Term definition={defineTerm("CUDA kernel")}>CUDA kernel</Term> is a
          GPU function launched asynchronously from the host CPU across a grid
          of thread blocks, with each block mapped onto one SM and coordinating
          threads inside warps via fast shared memory. Inference workloads rely
          on two kernel families:
        </p>
        <ul>
          <li>
            <strong>Vendor-tuned Tensor Core primitives:</strong> <code>cuBLAS</code>,{" "}
            <code>CUTLASS</code>, <code>FlashInfer</code>, and{" "}
            <Term definition={defineTerm("FlashAttention")}>FlashAttention</Term>{" "}
            implement tiled GEMMs and online attention with register-level async
            pipeline overlapping.
          </li>
          <li>
            <strong>Memory-bound elementwise & reduction kernels:</strong>{" "}
            RMSNorm, residual additions, RoPE rotary rotations, KV cache page
            writes, and sampling projections perform minimal math per byte and run
            strictly at memory bandwidth limits.
          </li>
        </ul>
      </section>
      <section>
        <h2
          id="kernel-selection"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          4.1.2 CUDA kernel selection
        </h2>
        <p>
          Optimal kernel implementation depends tightly on tensor shape. During
          prefill or large batches (<code>M ≥ 128</code>), large 128×256 tile
          shapes saturate Tensor Core pipelines. During small-batch decode (
          <code>M = 1..16</code>), standard GEMMs leave most SMs idle; engines
          dispatch split-K GEMVs or warp-specialized kernels (`Marlin`,{" "}
          `CUTLASS GEMV`) that parallelize across the reduction dimension{" "}
          <code>K</code>.
        </p>
        <p>
          Just as critical: dispatching thousands of short 5 µs decode kernels
          from Python creates CPU launch bubbles between GPU kernels. Capturing
          static forward shapes into{" "}
          <Term definition={defineTerm("CUDA graph")}>CUDA graphs</Term> lets
          the CPU launch dozens of kernels as one single hardware graph command,
          recovering 10–30% decode throughput at small batch sizes.
        </p>
      </section>
      <section>
        <h2
          id="kernel-fusion"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          4.1.3 Reducing memory accesses with kernel fusion
        </h2>
        <p>
          Without fusion, running LayerNorm → Linear → SiLU → Residual Add writes
          each intermediate tensor out to HBM only to re-read it nanoseconds
          later. <Term definition={defineTerm("Kernel fusion")}>Kernel fusion</Term>{" "}
          chains consecutive operations into one kernel so intermediate tiles
          stay inside registers and SRAM until the final value is produced.
        </p>
        <KernelFusion />
      </section>
    </>
  ),

  frameworks: () => (
    <>
      <p>
        Practitioners rarely hand-write PTX assembly for entire transformers.
        Instead, they layer PyTorch execution models, safe weight formats,
        ahead-of-time graph compilers, and community reference libraries on top
        of CUDA.
      </p>
      <section>
        <h2
          id="pytorch"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          4.2.1 PyTorch
        </h2>
        <p>
          PyTorch eager mode runs one Python dispatch per op—flexible for
          debugging and prototyping, slow during tight decode loops.{" "}
          <Term definition={defineTerm("PyTorch compile (torch.compile)")}>
            torch.compile
          </Term>{" "}
          captures model subgraphs with TorchDynamo and compiles fused Triton
          kernels via TorchInductor automatically, often reclaiming 20–50% of
          eager-mode overhead on custom architectures and diffusion backbones
          without leaving Python.
        </p>
      </section>
      <section>
        <h2
          id="file-formats"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          4.2.2 Model file formats
        </h2>
        <p>
          How checkpoints sit on disk affects both supply-chain safety and container
          boot speed:
        </p>
        <ul>
          <li>
            <strong>Safetensors:</strong> The industry standard for server
            checkpoints. Stores zero executable code (unlike legacy Python{" "}
            <code>pickle</code> <code>.pt</code>/<code>.bin</code> files) and
            lays tensor offsets out linearly so loaders can{" "}
            <code>mmap</code> weights and DMA directly to GPU memory at line
            rate.
          </li>
          <li>
            <strong>GGUF:</strong> Self-contained single-file format packing
            tokenizer metadata, architecture config, and quantized blocks—ideal
            for <code>llama.cpp</code>, Ollama, and edge CPU/unified-memory
            runtimes.
          </li>
        </ul>
      </section>
      <section>
        <h2
          id="onnx-tensorrt"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          4.2.3 ONNX Runtime and TensorRT
        </h2>
        <p>
          <Term definition={defineTerm("ONNX")}>ONNX</Term> serializes model
          computation graphs cleanly out of Python for portable serving in C++
          or edge runtimes. NVIDIA{" "}
          <Term definition={defineTerm("TensorRT")}>TensorRT</Term> goes a step
          further: given target GPU architecture and expected input shape ranges,
          it compiles an architecture-specific engine binary performing deep
          horizontal/vertical layer fusion and INT8/FP8 calibration—delivering
          exceptional speed on embeddings, vision backbones, ASR, and fixed-shape
          pipelines.
        </p>
      </section>
      <section>
        <h2
          id="transformers-diffusers"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          4.2.4 Transformers and Diffusers
        </h2>
        <p>
          Hugging Face Transformers and{" "}
          <Term definition={defineTerm("Diffusers (library)")}>
            Diffusers
          </Term>{" "}
          provide canonical reference implementations on day zero of nearly
          every open-weight release. Use Diffusers (paired with{" "}
          <code>torch.compile</code> and FP8 kernels) directly in production
          image/video pipelines, while treating Transformers primarily as an
          offline evaluation harness and porting production LLMs to dedicated
          engines.
        </p>
      </section>
    </>
  ),

  engines: () => (
    <>
      <p>
        Dedicated <Term definition={defineTerm("Inference engine")}>inference engines</Term>{" "}
        wrap continuous in-flight batching, block-paged KV memory management,
        custom FlashAttention/FlashInfer kernels, prefix caching, tensor
        parallelism, and OpenAI-compatible streaming APIs into one coherent
        serving runtime. Choose your engine around your model family, traffic
        shape, and customization tolerances:
      </p>
      <EngineSelector />
      <section>
        <h2 id="vllm" className="scroll-mt-24 font-serif text-2xl font-medium">
          4.3.1 vLLM
        </h2>
        <p>
          <Term definition={defineTerm("vLLM")}>vLLM</Term> introduced{" "}
          <Term definition={defineTerm("PagedAttention")}>PagedAttention</Term>,
          breaking contiguous KV allocations into virtualized 16- or 32-token
          physical blocks so concurrent requests leave near-zero memory wasted to
          fragmentation. Its strengths are massive open-weight model support on
          day zero, broad quantization (AWQ, GPTQ, FP8, bitsandbytes), LoRA
          multi-tenancy, and active community integrations across GPUs and TPUs.
        </p>
      </section>
      <section>
        <h2 id="sglang" className="scroll-mt-24 font-serif text-2xl font-medium">
          4.3.2 SGLang
        </h2>
        <p>
          <Term definition={defineTerm("SGLang")}>SGLang</Term> is architected
          around <strong>RadixAttention</strong>—storing cached KV blocks inside
          a radix prefix tree shared across requests—alongside a low-overhead
          overlapped CPU scheduler and compressed finite-state-machine decoding
          for structured JSON. It frequently leads open-source benchmarks on
          agentic tool loops, multi-turn chat, and large DeepSeek-style MoE
          clusters.
        </p>
      </section>
      <section>
        <h2
          id="tensorrt-llm"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          4.3.3 TensorRT-LLM
        </h2>
        <p>
          <Term definition={defineTerm("TensorRT-LLM")}>TensorRT-LLM</Term>{" "}
          generates deeply fused C++ / TensorRT engines tuned natively for NVIDIA
          Hopper and Blackwell Tensor Cores (including{" "}
          <Term definition={defineTerm("NVFP4")}>NVFP4</Term> and FP8 GEMMs). On
          established high-volume flagship models (like Llama 70B or 405B),
          TensorRT-LLM often sets raw throughput ceilings—in exchange for
          lengthier engine build steps and narrower architecture flexibility.
        </p>
      </section>
    </>
  ),

  dynamo: () => (
    <>
      <p>
        Single-node engines manage GPUs inside one server cleanly; once models
        or traffic demand multi-node clusters, teams hit orchestration gaps
        between independent replicas.{" "}
        <Term definition={defineTerm("NVIDIA Dynamo")}>NVIDIA Dynamo</Term> sits
        above vLLM, SGLang, and TensorRT-LLM workers as a modular distributed
        inference framework built in Rust and Python.
      </p>
      <ul>
        <li>
          <strong>KV-aware distributed router:</strong> Directs prompts toward
          whichever worker currently holds matching prefix KV blocks, preventing
          round-robin load balancing from trashing prefix cache hit rates across
          large fleets.
        </li>
        <li>
          <strong>NIXL memory transfer library:</strong> Streams non-contiguous
          KV cache pages directly across GPU memory over NVLink, InfiniBand, or
          RoCEv2 as well as CPU host RAM and NVMe tiers.
        </li>
        <li>
          <strong>SLA planner & dynamic disaggregation:</strong> Adjusts how
          many cluster GPUs serve{" "}
          <BodyLink href="/chapters/techniques/disaggregation">
            prefill vs. decode pools
          </BodyLink>{" "}
          on the fly as prompt-to-generation length ratios shift through the day.
        </li>
      </ul>
    </>
  ),

  benchmarking: () => (
    <>
      <p>
        Published headline tokens/sec numbers often assume artificial fixed
        lengths (e.g., 128 input / 128 output tokens), empty queues, or batch
        sizes so huge that TTFT exceeds user patience. Reliable{" "}
        <Term definition={defineTerm("Load testing")}>load testing</Term>{" "}
        measures goodput under your exact prompt distribution and SLA targets.
      </p>
      <section>
        <h2
          id="benchmark-tooling"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          4.5.1 Performance benchmarking tooling
        </h2>
        <p>
          Use open harnesses like <strong>vLLM bench</strong>,{" "}
          <strong>GuideLLM</strong>, or NVIDIA <strong>GenAI-Perf</strong>{" "}
          rather than ad-hoc sequential loops. Sweep request arrival rates
          (Poisson or constant QPS) while streaming over SSE so client clocks
          record TTFT, ITL/TPOT percentiles, and sustained throughput from 1 to
          peak concurrency before queuing collapses latency.
        </p>
      </section>
      <section>
        <h2
          id="benchmark-tips"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          4.5.2 Performance benchmarking tips
        </h2>
        <ul>
          <li>
            <strong>Always run warmup passes:</strong> Exclude initial JIT
            compilation and CUDA graph capture iterations from timed windows.
          </li>
          <li>
            <strong>Match realistic prefix diversity:</strong> Repeating one
            identical prompt inflates numbers via 100% prefix cache hits; vary
            synthetic suffixes around your true system prompt ratio.
          </li>
          <li>
            <strong>Report latency-constrained goodput:</strong> Plot throughput
            at fixed concurrency slices alongside P95/P99 TTFT and ITL so
            saturation cliffs are immediately visible.
          </li>
        </ul>
      </section>
      <section>
        <h2
          id="profiling"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          4.5.3 Profiling performance
        </h2>
        <p>
          When benchmarks fall short of expectations, capture timelines before
          changing flags. <Term definition={defineTerm("PyTorch Profiler")}>PyTorch Profiler</Term>{" "}
          and <strong>NVIDIA Nsight Systems (`nsys`)</strong> expose CPU-bound
          tokenization gaps, Python scheduling delays, NCCL sync bubbles, and
          unintended host-device copies; <strong>Nsight Compute (`ncu`)</strong>{" "}
          zooms into a single slow kernel to report achieved Tensor Core FLOP/s
          and HBM memory stall causes.
        </p>
      </section>
    </>
  ),
};
